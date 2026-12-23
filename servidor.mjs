// Servidor chico para trabajar en la compu. Con "npm start" abre la página en modo prueba:
// datos de ejemplo guardados en el navegador, sin tocar la base de verdad.
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('./web', import.meta.url));
const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2'
};
const PRUEBA = { url: '', anon: '', sitio: 'encendeme.pages.dev' };

// "config" son los datos de conexión que recibe la página; "api" atiende los pedidos a la base (lo usan las pruebas).
export function servir({ puerto = 5173, config = PRUEBA, api } = {}) {
  const servidor = createServer(async (pedido, respuesta) => {
    const ruta = decodeURIComponent(new URL(pedido.url, 'http://x').pathname);
    if (api && ruta.startsWith('/rest/v1/rpc/')) return api(pedido, respuesta, ruta.split('/').pop());
    if (ruta === '/config.js') {
      respuesta.writeHead(200, { 'content-type': TIPOS['.js'] });
      return respuesta.end(`window.ENCENDEME = ${JSON.stringify(config)};`);
    }
    let archivo = join(RAIZ, ruta);
    // Igual que en producción: lo que no es un archivo es el link de una terraza
    if (!archivo.startsWith(RAIZ) || !existsSync(archivo) || statSync(archivo).isDirectory())
      archivo = join(RAIZ, 'index.html');
    respuesta.writeHead(200, { 'content-type': TIPOS[extname(archivo)] || 'application/octet-stream' });
    respuesta.end(readFileSync(archivo));
  });
  return new Promise((listo) => servidor.listen(puerto, () => listo(servidor)));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await servir();
  console.log('encendeme en http://localhost:5173 (modo prueba)');
}
