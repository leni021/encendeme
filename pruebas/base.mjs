import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

// Postgres en memoria con el mismo esquema que producción
export async function crearBase() {
  const db = new PGlite();
  await db.exec('create role anon; create role authenticated; grant usage on schema public to anon;');
  await db.exec(readFileSync(new URL('../supabase/esquema.sql', import.meta.url), 'utf8'));
  return db;
}

// Atiende los pedidos de la página como lo hace la API de Supabase
export const atender = (db) => async (pedido, respuesta, funcion) => {
  let cuerpo = '';
  for await (const trozo of pedido) cuerpo += trozo;
  const datos = JSON.parse(cuerpo),
    claves = Object.keys(datos);
  const contestar = (estado, x) => {
    respuesta.writeHead(estado, { 'content-type': 'application/json' });
    respuesta.end(JSON.stringify(x ?? null));
  };
  try {
    await db.exec('set role anon');
    const sql = `select ${funcion}(${claves.map((k, i) => `${k} => $${i + 1}`)}) r`;
    contestar(200, (await db.query(sql, Object.values(datos))).rows[0].r);
  } catch (e) {
    contestar(400, { message: e.message });
  } finally {
    await db.exec('reset role');
  }
};
