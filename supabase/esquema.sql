-- encendeme · base de datos (Supabase / Postgres 15+)
-- Se pega entero en el editor SQL de un proyecto nuevo y se ejecuta una vez.
-- Nadie toca las tablas desde afuera: la web solo puede llamar a las funciones de abajo,
-- y el texto de los mensajes no sale de la base antes de la hora de apertura.

create table if not exists public.cielos (
  id       bigint generated always as identity primary key,
  slug     text not null unique,
  clave    text not null unique,             -- sha256 del código del dueño, nunca el código
  nombre   text not null check (char_length(nombre) between 1 and 24),
  abre     timestamptz not null,
  estilo   jsonb not null default '{}',
  creado   timestamptz not null default now()
);

create table if not exists public.cohetes (
  id       bigint generated always as identity primary key,
  cielo    bigint not null references public.cielos(id) on delete cascade,
  de       text not null check (char_length(de) between 1 and 24),
  mensaje  text not null check (char_length(mensaje) between 1 and 240),
  forma    text not null check (forma in ('flor','sauce','corazon','anillo','estrella','luna','huella',
             'palmera','racimo','espiral','sonrisa','copa','anio')),
  color    text not null check (color in ('plata','celeste','menta','violeta','naranja','azul','verde','uva','rojo','fiesta','rosa')),
  creado   timestamptz not null default now()
);
create index if not exists cohetes_cielo on public.cohetes (cielo, id);

-- Freno anti spam: cuenta usos por hora con la IP hasheada, no guarda la IP.
create table if not exists public.frenos (
  quien text not null, que text not null, hora timestamptz not null, usos int not null default 1,
  primary key (quien, que, hora)
);

alter table public.cielos  enable row level security;
alter table public.cohetes enable row level security;
alter table public.frenos  enable row level security;
revoke all on public.cielos, public.cohetes, public.frenos from public, anon, authenticated;

create or replace function public._hash(t text) returns text
language sql immutable set search_path = '' as $$
  select encode(sha256(convert_to(t, 'UTF8')), 'hex')
$$;

create or replace function public._limpio(t text) returns text
language sql immutable set search_path = '' as $$
  select btrim(regexp_replace(coalesce(t, ''), '[[:cntrl:][:space:]]+', ' ', 'g'))
$$;

-- Solo pasan opciones conocidas; lo que no está en la lista se descarta.
create or replace function public._estilo(j jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select coalesce(jsonb_object_agg(o.k, j->>o.k), '{}'::jsonb) from (values
    ('lugar',   array['edificio','torre','barrio','pileta','parrilla','casa','cabana','muelle']),
    ('fachada', array['blanco','terracota','celeste','verde','lila','rosa','grafito']),
    ('cartel',  array['blanco','aurora','oceano','uva','rosa','bosque','fuego']),
    ('luces',   array['lamparitas','luminoso','neon']),
    ('perro',   array['manchas','caramelo','negro','sinPerro']),
    ('gato',    array['blancoynegro','gris','naranja','negro','sinGato']),
    ('piso',    array['baldosas','damero','madera','pasto','nieve']),
    ('fondo',   array['ciudad','montana','playa','campo','cielo'])) as o(k, v)
  where jsonb_typeof(j) = 'object' and j->>o.k = any (o.v)
$$;

-- Los celulares comparten IP dentro de la misma operadora: por eso los topes son altos.
create or replace function public._freno(p_que text, p_tope int) returns void
language plpgsql set search_path = '' as $$
declare h json; ip text; n int; hora_actual timestamptz := date_trunc('hour', now());
begin
  h := nullif(current_setting('request.headers', true), '')::json;
  ip := coalesce(h->>'cf-connecting-ip', split_part(h->>'x-forwarded-for', ',', 1), 'sin-ip');
  insert into public.frenos as f (quien, que, hora) values (public._hash('mecha:' || hora_actual::text || ip), p_que, hora_actual)
  on conflict (quien, que, hora) do update set usos = f.usos + 1 returning usos into n;
  if n > p_tope then raise exception 'FRENO'; end if;
  if random() < 0.01 then delete from public.frenos where hora < now() - interval '3 hours'; end if;
end $$;

-- Las 00:00 del 1 de enero en la zona del celular. Si la zona no existe o es rara, usa la de Buenos Aires.
create or replace function public._medianoche(p_zona text) returns timestamptz
language plpgsql stable set search_path = '' as $$
declare a timestamptz; comun constant timestamptz := timestamp '2027-01-01 00:00' at time zone 'America/Argentina/Buenos_Aires';
begin
  if p_zona is null or char_length(p_zona) > 64 or p_zona !~ '^[A-Za-z]' then return comun; end if;
  a := timestamp '2027-01-01 00:00' at time zone p_zona;
  if a < timestamptz '2026-12-31 10:00+00' or a > timestamptz '2027-01-01 12:00+00' then return comun; end if;
  return a;
exception when others then return comun;
end $$;

create or replace function public.crear_cielo(p_nombre text, p_zona text, p_estilo jsonb default '{}') returns json
language plpgsql security definer set search_path = '' as $$
declare
  n text := public._limpio(p_nombre); base text; s text; c text; a timestamptz;
begin
  if char_length(n) not between 1 and 24 then raise exception 'NOMBRE'; end if;
  perform public._freno('crear', 80);
  a := public._medianoche(p_zona);
  if now() > a then raise exception 'TARDE'; end if;
  base := left(btrim(regexp_replace(translate(lower(n), 'áéíóúüñàèìòùâêôãõç', 'aeiouunaeiouaeoaoc'), '[^a-z0-9]+', '-', 'g'), '-'), 16);
  loop
    s := concat_ws('-', nullif(base, ''), substr(translate(replace(gen_random_uuid()::text, '-', ''), '01', 'xz'), 1, 5));
    exit when not exists (select 1 from public.cielos where slug = s);
  end loop;
  c := substr(public._hash(gen_random_uuid()::text || gen_random_uuid()::text), 1, 16);
  insert into public.cielos (slug, clave, nombre, abre, estilo) values (s, public._hash(c), n, a, public._estilo(p_estilo));
  return json_build_object('slug', s, 'codigo', c, 'nombre', n, 'abre', a, 'estilo', public._estilo(p_estilo), 'ahora', now());
end $$;

create or replace function public.ver_cielo(p_slug text) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object('slug', k.slug, 'nombre', k.nombre, 'abre', k.abre, 'estilo', k.estilo, 'ahora', now(),
    'cantidad', (select count(*) from public.cohetes where cielo = k.id),
    'cohetes', coalesce((select json_agg(json_build_object('forma', x.forma, 'color', x.color) order by x.id)
                from (select id, forma, color from public.cohetes where cielo = k.id order by id desc limit 40) x), '[]'::json))
  from public.cielos k where k.slug = lower(p_slug)
$$;

create or replace function public.dejar_cohete(p_slug text, p_de text, p_mensaje text, p_forma text, p_color text) returns json
language plpgsql security definer set search_path = '' as $$
declare k public.cielos; d text := public._limpio(p_de); m text := public._limpio(p_mensaje); n int;
begin
  if char_length(d) not between 1 and 24 then raise exception 'NOMBRE'; end if;
  if char_length(m) not between 1 and 240 then raise exception 'MENSAJE'; end if;
  perform public._freno('cohete', 300);
  select * into k from public.cielos where slug = lower(p_slug) for update;
  if not found then raise exception 'NO_EXISTE'; end if;
  if now() > k.abre + interval '5 days' then raise exception 'TARDE'; end if;
  select count(*) into n from public.cohetes where cielo = k.id;
  if n >= 400 then raise exception 'LLENO'; end if;
  insert into public.cohetes (cielo, de, mensaje, forma, color) values (k.id, d, m, p_forma, p_color);
  return json_build_object('cantidad', n + 1);
end $$;

-- El dueño ve quién le dejó cohetes; el mensaje viene vacío hasta que sea la hora.
create or replace function public.mi_cielo(p_codigo text) returns json
language plpgsql security definer set search_path = '' as $$
declare k public.cielos;
begin
  perform public._freno('entrar', 1500);
  select * into k from public.cielos where clave = public._hash(regexp_replace(lower(coalesce(p_codigo, '')), '[^a-z0-9]', '', 'g'));
  if not found then raise exception 'NO_EXISTE'; end if;
  return json_build_object('slug', k.slug, 'nombre', k.nombre, 'abre', k.abre, 'estilo', k.estilo, 'ahora', now(),
    'cantidad', (select count(*) from public.cohetes where cielo = k.id),
    'cohetes', coalesce((select json_agg(json_build_object('id', x.id, 'de', x.de, 'forma', x.forma, 'color', x.color,
        'mensaje', case when now() >= k.abre then x.mensaje end) order by x.id) from public.cohetes x where x.cielo = k.id), '[]'::json));
end $$;

create or replace function public.vestir_cielo(p_codigo text, p_estilo jsonb) returns void
language sql security definer set search_path = '' as $$
  update public.cielos set estilo = public._estilo(p_estilo) where clave = public._hash(regexp_replace(lower(coalesce(p_codigo, '')), '[^a-z0-9]', '', 'g'))
$$;

create or replace function public.borrar_cohete(p_codigo text, p_id bigint) returns void
language sql security definer set search_path = '' as $$
  delete from public.cohetes x using public.cielos k where x.id = p_id and x.cielo = k.id
    and k.clave = public._hash(regexp_replace(lower(coalesce(p_codigo, '')), '[^a-z0-9]', '', 'g'))
$$;

create or replace function public.borrar_cielo(p_codigo text) returns void
language sql security definer set search_path = '' as $$
  delete from public.cielos where clave = public._hash(regexp_replace(lower(coalesce(p_codigo, '')), '[^a-z0-9]', '', 'g'))
$$;

revoke all on function public._hash(text), public._limpio(text), public._estilo(jsonb), public._freno(text, int), public._medianoche(text) from public, anon, authenticated;
revoke all on function public.crear_cielo(text, text, jsonb), public.vestir_cielo(text, jsonb), public.ver_cielo(text), public.dejar_cohete(text, text, text, text, text),
  public.mi_cielo(text), public.borrar_cohete(text, bigint), public.borrar_cielo(text) from public;
grant execute on function public.crear_cielo(text, text, jsonb), public.vestir_cielo(text, jsonb), public.ver_cielo(text), public.dejar_cohete(text, text, text, text, text),
  public.mi_cielo(text), public.borrar_cohete(text, bigint), public.borrar_cielo(text) to anon, authenticated;
