-- Métricas para la hoja de cálculo del creador. Con clave (acá solo está su hash) y en solo lectura.
-- Devuelve cuántas terrazas y cohetes hay, cuándo se crearon y el nombre de cada terraza.
-- No devuelve mensajes, ni quién los dejó, ni los links.
-- "hoja" puede ser terrazas, horas o dias. Lo que se agregue después (horas-2) solo sirve para pedir una lectura nueva.
do $$ begin
  create domain public."*/*" as bytea; -- con este nombre, la API entrega el archivo tal cual, sin convertirlo a JSON
exception when duplicate_object then null; end $$;

create or replace function public.metricas(clave text, hoja text default 'terrazas') returns public."*/*"
language plpgsql stable security definer set search_path = '' as $$
declare
  zona constant text := 'America/Argentina/Buenos_Aires';
  paso text := case when hoja like 'horas%' then 'hour' when hoja like 'dias%' then 'day' end;
  r text;
begin
  if public._hash(coalesce(clave, '')) <> '187dbf0e87d6046f41d79a26a62f025d1dac7bf0060c5af0802a55d66902a303' then raise exception 'CLAVE'; end if;
  perform set_config('response.headers', '[{"Content-Type": "text/csv; charset=utf-8"}, {"Cache-Control": "no-store"}]', true);
  if paso is not null then
    with e as (
      select creado at time zone zona cuando, 1 t, 0 c from public.cielos where slug not like 'zzprueba%'
      union all
      select x.creado at time zone zona, 0, 1 from public.cohetes x join public.cielos k on k.id = x.cielo where k.slug not like 'zzprueba%'
    ), g as (
      select generate_series(date_trunc(paso, min(cuando)), date_trunc(paso, now() at time zone zona), ('1 ' || paso)::interval) cuando from e
    ), s as (
      select g.cuando, coalesce(sum(e.t), 0) t, coalesce(sum(e.c), 0) c from g left join e on date_trunc(paso, e.cuando) = g.cuando group by 1
    )
    select string_agg(concat_ws(',', to_char(z.cuando, case paso when 'day' then 'YYYY-MM-DD' else 'YYYY-MM-DD HH24:MI' end), z.t, z.c, z.tt, z.cc), E'\n' order by z.cuando) into r
    from (select s.*, sum(t) over (order by cuando) tt, sum(c) over (order by cuando) cc from s) z;
    return convert_to(case paso when 'day' then 'Día' else 'Hora' end || E',Terrazas nuevas,Cohetes nuevos,Terrazas en total,Cohetes en total\n' || coalesce(r, ''), 'UTF8');
  end if;
  select string_agg(concat_ws(',', q.n, '"' || replace(case when q.nombre ~ '^[=+@-]' then ' ' else '' end || q.nombre, '"', '""') || '"',
      to_char(q.creado at time zone zona, 'YYYY-MM-DD HH24:MI'), q.cohetes,
      coalesce(to_char(q.primero at time zone zona, 'YYYY-MM-DD HH24:MI'), ''),
      coalesce(to_char(q.ultimo at time zone zona, 'YYYY-MM-DD HH24:MI'), ''),
      case when q.n = 1 then to_char(now() at time zone zona, 'YYYY-MM-DD HH24:MI') else '' end), E'\n' order by q.n) into r
  from (select row_number() over (order by k.creado, k.id) n, k.nombre, k.creado, count(x.id) cohetes, min(x.creado) primero, max(x.creado) ultimo
        from public.cielos k left join public.cohetes x on x.cielo = k.id where k.slug not like 'zzprueba%' group by k.id) q;
  return convert_to(E'N.º,Terraza,Creada,Cohetes,Primer cohete,Último cohete,Leído\n' || coalesce(r, ''), 'UTF8');
end $$;

revoke all on function public.metricas(text, text) from public;
grant execute on function public.metricas(text, text) to anon, authenticated;
