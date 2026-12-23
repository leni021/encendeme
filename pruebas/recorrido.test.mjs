// Recorre la página en un Chrome real, tamaño celular, contra la base en memoria.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { servir } from '../servidor.mjs';
import { atender, crearBase } from './base.mjs';

const SITIO = 'http://localhost:5199';
let db, servidor, chrome, leni, link, codigo;

const celular = async (opciones = {}) => {
  const contexto = await chrome.newContext({ viewport: { width: 390, height: 844 }, locale: 'es-AR', ...opciones });
  return contexto.newPage();
};
// "_plano" usa la versión sin 3D, así la prueba no depende de la placa de video
const abrir = (pagina, ruta = '/') => pagina.goto(SITIO + ruta + '?_plano');

before(async () => {
  db = await crearBase();
  servidor = await servir({ puerto: 5199, config: { url: SITIO, anon: 'x' }, api: atender(db) });
  chrome = await chromium.launch(
    process.env.CHROME ? { executablePath: process.env.CHROME, args: ['--no-sandbox'] } : { channel: 'chrome' }
  );
});
after(async () => {
  await chrome.close();
  servidor.close();
});

test('arma su terraza y copia el link', async () => {
  leni = await celular({ permissions: ['clipboard-read', 'clipboard-write'] });
  await abrir(leni);
  await leni.click('.abajo .btn');
  await leni.fill('#nombre', 'Leni');
  await leni.click('#caja .btn');
  codigo = await leni.textContent('.codigo output');
  await leni.click('text=Copiar link');
  link = await leni.evaluate(() => navigator.clipboard.readText());
  assert.match(link, /\/leni-[a-z2-9]{5}$/);
});

test('un amigo entra por el link y le deja un cohete', async () => {
  const caro = await celular();
  await abrir(caro, new URL(link).pathname);
  await caro.waitForSelector('text=Dejale un cohete a Leni');
  await caro.click('.abajo .btn');
  await caro.fill('#mensajito', 'Feliz año!');
  await caro.fill('#de', 'Caro');
  await caro.click('#caja .btn');
  await caro.waitForSelector('text=Armar la terraza de Caro');
});

test('Leni ve quién fue y entra desde otro celular con su código', async () => {
  const otro = await celular();
  await abrir(otro);
  await otro.click('text=Entrá con tu código');
  await otro.fill('#codigo', codigo);
  await otro.click('#caja .btn');
  assert.match(await otro.textContent('.gente li'), /Caro/);
  assert.ok(!(await otro.textContent('body')).includes('Feliz año!'), 'el mensaje sigue sellado');
});

test('a la medianoche explota y se lee', async () => {
  await db.exec(`update cielos set abre = now() + interval '3 seconds' where nombre = 'Leni'`);
  await leni.reload();
  await leni.click('button:has-text("Encender la mecha")', { timeout: 15000 });
  assert.equal(await leni.textContent('blockquote'), 'Feliz año!');
});

test('nada se sale de la pantalla en ningún idioma', async () => {
  for (const [width, locale] of [320, 390, 768, 1440].flatMap((w) =>
    ['es-AR', 'es-MX', 'en-US', 'pt-BR'].map((l) => [w, l])
  )) {
    const pagina = await celular({ viewport: { width, height: 800 }, locale });
    for (const ruta of ['/', new URL(link).pathname]) {
      await abrir(pagina, ruta);
      await pagina.waitForSelector('h1');
      assert.ok(
        await pagina.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        `${width}px ${locale} ${ruta}`
      );
    }
    await pagina.context().close();
  }
});
