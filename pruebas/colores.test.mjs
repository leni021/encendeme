// Los cohetes tomaban el color en un cuadro en el que la placa de video no lo recibía, y quedaban negros.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { servir } from '../servidor.mjs';

let servidor, chrome;
before(async () => {
  servidor = await servir({ puerto: 5197 });
  chrome = await chromium.launch({
    ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }),
    args: ['--no-sandbox', '--enable-unsafe-swiftshader']
  });
});
after(async () => {
  await chrome.close();
  servidor.close();
});

test('los cohetes tienen color aparezcan en el cuadro que aparezcan', { timeout: 180000 }, async () => {
  for (const espera of [0, 1, 2]) {
    const pagina = await chrome.newPage({ viewport: { width: 320, height: 480 } });
    // la animación la maneja la prueba, cuadro por cuadro
    await pagina.addInitScript(() => {
      window.requestAnimationFrame = () => 0;
    });
    await pagina.goto('http://localhost:5197/');
    await pagina.waitForFunction(() => motor.mundo, null, { timeout: 60000 });
    const claro = await pagina.evaluate((espera) => {
      const M = motor.mundo;
      let t = 10;
      const cuadro = () => motor.cuadro((t += 0.05));
      motor.medir();
      motor.escena = 'cartel';
      motor.parados = [];
      for (let i = 0; i < 3 + espera; i++) cuadro();
      motor.parados = Object.keys(FORMAS).map((forma) => ({ forma, color: 'celeste' }));
      M.quieto = true;
      cuadro();
      cuadro();
      cuadro();
      const q = document.createElement('canvas');
      q.width = M.lienzo.width;
      q.height = M.lienzo.height;
      const x = q.getContext('2d');
      M.r.render(M.s, M.cam);
      x.drawImage(M.lienzo, 0, 0);
      const d = x.getImageData(0, 0, q.width, q.height).data;
      let celestes = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i + 2] > 170 && d[i + 2] - d[i] > 70 && d[i + 1] > 110) celestes++;
      return celestes;
    }, espera);
    assert.ok(claro > 1500, `con ${espera} cuadros de espera quedaron sin color (${claro} puntos celestes)`);
    await pagina.close();
  }
});
