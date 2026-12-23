// Fallas que ya aparecieron una vez: que no vuelvan.
import test, { after, afterEach, before } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { servir } from '../servidor.mjs';
import { atender, crearBase } from './base.mjs';

const SITIO = 'http://localhost:5198';
let db, servidor, chrome;
const celular = async (terraza) => {
  const contexto = await chrome.newContext({ viewport: { width: 390, height: 844 }, locale: 'es-AR' });
  const pagina = await contexto.newPage();
  if (terraza)
    await contexto.addInitScript((mio) => {
      if (!localStorage.getItem('encendeme:mio')) localStorage.setItem('encendeme:mio', JSON.stringify(mio));
    }, terraza);
  return pagina;
};
const crear = async (nombre) => (await db.query(`select crear_cielo($1, 'America/Lima') r`, [nombre])).rows[0].r;
const guardada = (pagina) => pagina.evaluate(() => JSON.parse(localStorage.getItem('encendeme:mio'))?.slug);

before(async () => {
  db = await crearBase();
  servidor = await servir({ puerto: 5198, config: { url: SITIO, anon: 'x' }, api: atender(db) });
  chrome = await chromium.launch(
    process.env.CHROME ? { executablePath: process.env.CHROME, args: ['--no-sandbox'] } : { channel: 'chrome' }
  );
});
// las páginas abiertas siguen animando: si no se cierran, frenan a la prueba siguiente
afterEach(() => Promise.all(chrome.contexts().map((c) => c.close())));
after(async () => {
  await chrome.close();
  servidor.close();
});

test('un nombre de dos palabras no congela la animación', async () => {
  const c = await crear('Maria Laura');
  const pagina = await celular({ slug: c.slug, codigo: c.codigo, nombre: c.nombre });
  const errores = [];
  pagina.on('pageerror', (e) => errores.push(e.message));
  await pagina.goto(SITIO + '/?_plano');
  await pagina.waitForSelector('.codigo output');
  await pagina.waitForTimeout(2500);
  const antes = await pagina.evaluate(() => motor.ahora);
  await pagina.waitForTimeout(500);
  assert.ok((await pagina.evaluate(() => motor.ahora)) > antes, 'la animación sigue corriendo');
  assert.deepEqual(errores, []);
});

test('un link de acceso que no sirve no borra la terraza guardada', async () => {
  const c = await crear('Ana');
  const pagina = await celular({ slug: c.slug, codigo: c.codigo, nombre: c.nombre });
  await pagina.goto(SITIO + '/?_plano#k=aaaaaaaaaaaaaaaa');
  await pagina.waitForSelector('.codigo output');
  assert.equal(await guardada(pagina), c.slug);
});

test('un link con la llave de otra terraza pregunta antes de cambiar', async () => {
  const ana = await crear('Ana');
  const beto = await crear('Beto');
  const pagina = await celular({ slug: ana.slug, codigo: ana.codigo, nombre: ana.nombre });
  await pagina.goto(`${SITIO}/?_plano#k=${beto.codigo}`);
  await pagina.waitForSelector('text=Este link abre otra terraza, la de Beto');
  assert.equal(await guardada(pagina), ana.slug, 'todavía es la de Ana');
  await pagina.click('text=Seguir en la de Ana');
  await pagina.waitForSelector('.codigo output');
  assert.equal(await guardada(pagina), ana.slug);
  await pagina.goto('about:blank');
  await pagina.goto(`${SITIO}/?_plano#k=${beto.codigo}`);
  await pagina.click('text=Cambiar a la de Beto');
  await pagina.waitForSelector('.codigo output');
  assert.equal(await guardada(pagina), beto.slug);
});

test('WhatsApp lleva la foto con el link escrito; Instagram, la foto sola y el link copiado', async () => {
  const c = await crear('Leni');
  const contexto = await chrome.newContext({
    viewport: { width: 390, height: 844 },
    locale: 'es-AR',
    userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 Chrome/143.0.0.0 Mobile Safari/537.36',
    permissions: ['clipboard-read', 'clipboard-write']
  });
  await contexto.addInitScript(
    (mio) => {
      localStorage.setItem('encendeme:mio', JSON.stringify(mio));
      navigator.canShare = () => true;
      navigator.share = (d) => {
        window.enviado = {
          fotos: d.files.length,
          tipo: d.files[0].type,
          texto: d.text,
          toque: navigator.userActivation.isActive
        };
        return Promise.resolve();
      };
    },
    { slug: c.slug, codigo: c.codigo, nombre: c.nombre }
  );
  const pagina = await contexto.newPage();
  const link = `${SITIO}/${c.slug}`;
  await pagina.goto(SITIO + '/?_plano');
  await pagina.waitForSelector('.mini img');
  await pagina.click('text=Estado de WhatsApp');
  const wa = await pagina.evaluate(() => window.enviado);
  assert.deepEqual([wa.fotos, wa.tipo, wa.toque], [1, 'image/jpeg', true]);
  assert.equal(wa.texto.split('\n')[0], link);
  await pagina.click('text=Historia de Instagram');
  await pagina.click('text=Elegir Instagram');
  const ig = await pagina.evaluate(() => window.enviado);
  assert.deepEqual([ig.fotos, ig.texto, ig.toque], [1, undefined, true]);
  assert.equal(await pagina.evaluate(() => navigator.clipboard.readText()), link);
});

test('el QR sigue entrando directo en un celular nuevo', async () => {
  const c = await crear('Eva');
  const pagina = await celular();
  await pagina.goto(`${SITIO}/?_plano#k=${c.codigo}`);
  await pagina.waitForSelector('.codigo output');
  assert.equal(await guardada(pagina), c.slug);
});

test('el botón Atrás vuelve a la terraza y no se pierde lo escrito', async () => {
  const c = await crear('Mica');
  const pagina = await celular();
  await pagina.goto(`${SITIO}/${c.slug}?_plano`);
  await pagina.click('text=Dejarle un cohete');
  await pagina.fill('textarea', 'Feliz año, Mica');
  await pagina.goBack();
  await pagina.waitForSelector('text=Dejale un cohete a Mica');
  await pagina.click('text=Dejarle un cohete');
  assert.equal(await pagina.inputValue('textarea'), 'Feliz año, Mica');
  await pagina.reload();
  await pagina.click('text=Dejarle un cohete');
  assert.equal(await pagina.inputValue('textarea'), 'Feliz año, Mica');
});

test('un segundo toque apurado no abre otro formulario ni manda dos', async () => {
  const c = await crear('Tomi');
  const pagina = await celular();
  await pagina.goto(`${SITIO}/${c.slug}?_plano`);
  await pagina.click('text=Dejarle un cohete');
  await pagina.fill('textarea', 'Un abrazo');
  await pagina.fill('#de', 'Ana');
  await pagina.waitForTimeout(600);
  const caja = await pagina.locator('#caja .btn', { hasText: 'Dejar mi cohete' }).boundingBox();
  const [x, y] = [caja.x + caja.width / 2, caja.y + caja.height / 2];
  await pagina.mouse.click(x, y);
  await pagina.waitForFunction(() => !document.querySelector('textarea'));
  await pagina.mouse.click(x, y);
  await pagina.waitForTimeout(900);
  assert.equal(await pagina.locator('textarea').count(), 0);
  const [{ r }] = (await db.query('select ver_cielo($1) r', [c.slug])).rows;
  assert.equal(r.cantidad, 1);
});

test('si se corta la conexión al entrar con la llave, recargar vuelve a probar', async () => {
  const c = await crear('Juli');
  const pagina = await celular();
  await pagina.route('**/rpc/mi_cielo', (r) => r.abort());
  await pagina.goto(`${SITIO}/?_plano#k=${c.codigo}`);
  await pagina.waitForSelector('text=Probar de nuevo');
  await pagina.unroute('**/rpc/mi_cielo');
  await pagina.reload();
  await pagina.waitForSelector('.codigo output');
  assert.equal(await guardada(pagina), c.slug);
  assert.equal(await pagina.evaluate(() => location.hash), '');
});

test('"Saltar" responde desde el primer instante de la medianoche', async () => {
  const c = await crear('Sofi');
  await db.query('select dejar_cohete($1, $2, $3, $4, $5)', [c.slug, 'Ana', 'hola', 'luna', 'menta']);
  await db.query("update cielos set abre = now() - interval '1 minute' where slug = $1", [c.slug]);
  const pagina = await celular({ slug: c.slug, codigo: c.codigo, nombre: c.nombre });
  await pagina.goto(SITIO + '/?_plano');
  await pagina.click('text=Encender la mecha');
  await pagina.evaluate(() => document.querySelector('#lado button').click());
  await pagina.waitForSelector('text=Alguien te encendió la noche', { timeout: 9000 });
});
