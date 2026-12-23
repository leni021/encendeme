// Corre en Cloudflare delante de la página. Hace dos cosas:
// 1. Cuando WhatsApp, Instagram u otra app pide la vista previa de un link, le pone el nombre del dueño.
// 2. Deja las terrazas afuera de Google.
const BASE_DE_DATOS = 'https://immequcwvfszvysplqwc.supabase.co',
  LLAVE = 'sb_publishable_EDU7mxOBtWACG0nifeBhLw_fEn-VMaV';
const VISTA_PREVIA =
  /whatsapp|facebook|instagram|twitterbot|telegram|discord|slack|linkedin|skype|pinterest|reddit|applebot/i;

async function duenio(slug, env) {
  try {
    const r = await fetch((env.BASE_DE_DATOS || BASE_DE_DATOS) + '/rest/v1/rpc/ver_cielo', {
      method: 'POST',
      signal: AbortSignal.timeout(2500),
      headers: { apikey: LLAVE, 'content-type': 'application/json' },
      body: JSON.stringify({ p_slug: slug })
    });
    return r.ok ? (await r.json())?.nombre : null;
  } catch {
    return null;
  }
}

export default {
  async fetch(pedido, env) {
    const url = new URL(pedido.url),
      slug = url.pathname.match(/^\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/i)?.[1];
    if (slug && url.pathname.endsWith('/')) return Response.redirect(url.origin + '/' + slug + url.search, 301);
    let r = await env.ASSETS.fetch(pedido);
    if (!(r.headers.get('content-type') || '').includes('text/html')) return r;
    if (slug) {
      r = new Response(r.body, r);
      r.headers.set('x-robots-tag', 'noindex');
    }
    // Un navegador avisa que está abriendo una página; las apps que arman la vista previa no. A las personas no se las hace esperar.
    if (
      pedido.headers.get('sec-fetch-dest') === 'document' ||
      (pedido.headers.has('sec-fetch-dest') && !VISTA_PREVIA.test(pedido.headers.get('user-agent') || ''))
    )
      return r;
    const nombre = slug && (await duenio(slug, env)),
      poner = (v) => ({
        element(e) {
          e.setAttribute('content', v);
        }
      });
    const w = new HTMLRewriter().on('meta[property="og:image"]', poner(url.origin + '/portada.jpg?v=2'));
    if (nombre)
      w.on('meta[property="og:title"]', poner(`Dejale un cohete a ${nombre}`)).on('title', {
        element(e) {
          e.setInnerContent(`Dejale un cohete a ${nombre}`);
        }
      });
    return w.transform(r);
  }
};
