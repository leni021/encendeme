// Prueba la base de datos de verdad (Postgres en memoria): permisos, mensajes sellados y límites.
import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { crearBase } from './base.mjs';

let db, leni;
const uno = async (sql, valores = []) => (await db.query(sql, valores)).rows[0]?.r;
const ver = (slug) => uno('select ver_cielo($1) r', [slug]);
const dejar = (slug, de, mensaje, forma = 'flor', color = 'plata') =>
  uno('select dejar_cohete($1,$2,$3,$4,$5) r', [slug, de, mensaje, forma, color]);

before(async () => {
  db = await crearBase();
  await db.exec(`set role anon; select set_config('request.headers', '{"cf-connecting-ip":"1.2.3.4"}', false)`);
  leni = await uno(`select crear_cielo('  Ñandú  Pérez ', 'America/Lima') r`);
});

test('el link sale del nombre, sin tildes ni espacios', () => assert.match(leni.slug, /^nandu-perez-[a-z2-9]{5}$/));

test('abre a la medianoche de la ciudad del dueño', async () => {
  assert.equal(new Date(leni.abre).toISOString(), '2027-01-01T05:00:00.000Z');
  const rara = await uno(`select crear_cielo('🔥', 'Marte/Olympus') r`);
  assert.equal(new Date(rara.abre).toISOString(), '2027-01-01T03:00:00.000Z', 'zona desconocida: usa Buenos Aires');
});

test('el mensaje queda sellado hasta la hora', async () => {
  await dejar(leni.slug, 'Caro', 'Que el 2027 te encuentre bien', 'corazon', 'naranja');
  const publico = JSON.stringify(await ver(leni.slug));
  assert.ok(!publico.includes('Caro') && !publico.includes('encuentre'), 'el público no ve quién ni qué');
  const antes = await uno('select mi_cielo($1) r', [leni.codigo]);
  assert.equal(antes.cohetes[0].de, 'Caro');
  assert.equal(antes.cohetes[0].mensaje, null, 'el dueño ve quién, pero no el mensaje');
  await db.exec(`reset role; update cielos set abre = now() - interval '1 minute'; set role anon`);
  const despues = await uno('select mi_cielo($1) r', [leni.codigo]);
  assert.equal(despues.cohetes[0].mensaje, 'Que el 2027 te encuentre bien');
});

test('nadie lee ni escribe las tablas desde afuera', async () => {
  for (const sql of [
    'select * from cohetes',
    'select * from cielos',
    `insert into frenos values ('a','b',now(),1)`,
    `select _hash('a')`
  ])
    await assert.rejects(db.query(sql), /permission denied/);
});

test('rechaza datos inválidos', async () => {
  await assert.rejects(dejar(leni.slug, 'A', 'x'.repeat(241)), /MENSAJE/);
  await assert.rejects(dejar(leni.slug, 'A', '   '), /MENSAJE/);
  await assert.rejects(dejar(leni.slug, 'A', 'x', 'bomba'), /check/);
  await assert.rejects(dejar('no-existe', 'A', 'x'), /NO_EXISTE/);
  await assert.rejects(uno(`select mi_cielo('nada') r`), /NO_EXISTE/);
});

test('del estilo solo guarda opciones conocidas', async () => {
  const c = await uno(`select crear_cielo('Est', 'x', '{"cartel":"aurora","perro":"<script>","otra":1}') r`);
  assert.deepEqual(c.estilo, { cartel: 'aurora' });
});

test('solo el dueño borra', async () => {
  const otro = await uno(`select crear_cielo('Otro', 'x') r`);
  await db.query('select borrar_cohete($1, 1)', [otro.codigo]);
  assert.equal((await ver(leni.slug)).cantidad, 1);
  await db.query('select borrar_cohete($1, 1)', [leni.codigo]);
  assert.equal((await ver(leni.slug)).cantidad, 0);
});

test('frena el abuso por IP', () =>
  assert.rejects(db.query(`select crear_cielo('a', 'x') from generate_series(1, 90)`), /FRENO/));

test('la base acepta todas las formas y colores que ofrece la página', async () => {
  const codigo = await readFile(new URL('../web/explosiones.js', import.meta.url), 'utf8'),
    claves = (n) => [...codigo.match(new RegExp(`const ${n} = {([^}]+)}`))[1].matchAll(/(\w+):/g)].map((m) => m[1]),
    c = await uno(`select crear_cielo('Formas', 'America/Lima') r`);
  for (const forma of claves('FORMAS')) await dejar(c.slug, 'Ana', 'hola', forma);
  for (const color of claves('COLORES')) await dejar(c.slug, 'Ana', 'hola', 'flor', color);
  assert.equal((await uno('select ver_cielo($1) r', [c.slug])).cantidad, 23);
});

test('la base guarda todos los lugares que ofrece la página', async () => {
  const app = await readFile(new URL('../web/app.js', import.meta.url), 'utf8'),
    lugares = [...app.match(/\n  lugar: \[([^\]]+)\]/)[1].matchAll(/'(\w+)'/g)].map((m) => m[1]);
  assert.equal(lugares.length, 8);
  for (const lugar of lugares) {
    const c = (await db.query(`select crear_cielo('Lugar', 'x', $1) r`, [JSON.stringify({ lugar })])).rows[0].r;
    assert.deepEqual(c.estilo, { lugar });
  }
});
