// Compartir la foto de la terraza.
// Una web no puede elegir la app por la persona: lo más directo que existe es abrir el menú del
// celular con la foto ya cargada. WhatsApp e Instagram van por separado porque el link funciona distinto:
//   - estado de WhatsApp: la foto viaja con el mensaje y el link escritos, y ese link se toca.
//   - historia de Instagram: un link escrito no se toca; se copia y una guía muestra cómo pegarlo con el sticker.
// Donde el menú no anda, se ofrece el mejor camino para ese equipo.
const AGENTE = navigator.userAgent,
  ES_ANDROID = /Android/i.test(AGENTE),
  ES_IOS = /iPhone|iPad|iPod/.test(AGENTE) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const EN_APP = /Instagram|FBAN|FBAV|FB_IAB|musical_ly|Bytedance|TikTok|Snapchat|Pinterest|Line\//i.test(AGENTE); // navegador interno de una red
// ¿Se puede abrir el menú con una foto? En la compu no se usa: las historias se suben desde el celular
const MENU = (() => {
  try {
    const f = new File([''], 'a.jpg', { type: 'image/jpeg' });
    return (ES_ANDROID || ES_IOS) && !!navigator.share && !!navigator.canShare?.({ files: [f] });
  } catch {
    return false;
  }
})();
const bajadas = window.claude?.use?.('downloads'); // solo existe en la vista previa

// ---------- La foto ----------
let foto = null,
  haciendo = null;
const claveFoto = (modo) =>
  [
    modo,
    idioma,
    cielo.slug,
    cielo.nombre,
    JSON.stringify(cielo.estilo || {}),
    cielo.cohetes.map((c) => c.forma + c.color).join()
  ].join('|');
async function hacerFoto(modo = 'invitar') {
  const clave = claveFoto(modo);
  if (foto?.clave === clave) return foto;
  if (haciendo?.clave === clave) return haciendo.p;
  const p = (async () => {
    for (let i = 0; motor.modo === 'espera' && i < 45; i++) await espera(200);
    try {
      await Promise.all([document.fonts.load('40px Dela'), document.fonts.load('600 40px Hanken')]);
    } catch {
      /* sigue con la letra del sistema */
    }
    const lienzo = document.createElement('canvas');
    dibujarHistoria(lienzo, { modo, cohetes: cielo.cohetes, cantidad: cielo.cantidad }, motor);
    const blob = await new Promise((r) => lienzo.toBlob(r, 'image/jpeg', 0.93)),
      nombre = `encendeme-${cielo.slug}.jpg`,
      archivo = new File([blob], nombre, { type: 'image/jpeg' });
    if (foto) URL.revokeObjectURL(foto.url);
    foto = { clave, blob, nombre, archivo, modo, puede: MENU, url: URL.createObjectURL(blob) };
    haciendo = null;
    return foto;
  })();
  haciendo = { clave, p };
  p.catch(() => (haciendo = null)); // si falló, la próxima vez prueba de nuevo
  return p;
}

// ---------- Acciones ----------
// Tiene que correr entera dentro del toque: el navegador no deja abrir el menú después de una espera.
function abrirMenu(f, destino) {
  const solaFoto = { files: [f.archivo] },
    conLink = { ...solaFoto, text: tx('estadoTexto', { link: link() }) };
  let datos = solaFoto;
  copiarCallado(link());
  try {
    if (destino === 'estado' && navigator.canShare(conLink)) datos = conLink;
  } catch {
    /* va la foto sola: el link igual queda copiado */
  }
  navigator.share(datos).then(
    () => avisar(tx(destino === 'historia' ? 'pegaLink' : 'linkCopiado')),
    (e) => {
      if (e.name === 'AbortError') return;
      f.puede = false;
      verFoto(f.modo);
    }
  );
}
function copiarCallado(t) {
  try {
    navigator.clipboard.writeText(t).catch(() => {});
  } catch {
    /* sin portapapeles */
  }
}
function compartir(modo = 'invitar', destino) {
  const lista = foto?.clave === claveFoto(modo) && foto.puede;
  if (!lista) return verFoto(modo); // todavía se está armando, o este equipo va por otro camino
  if (destino === 'historia') return guiaInstagram(foto);
  if (destino === 'estado' || modo === 'resumen') return abrirMenu(foto, destino);
  return verFoto(modo);
}
const duo = (modo = 'invitar') =>
  h(
    'div',
    { class: 'duo' },
    boton(tx('estado'), () => compartir(modo, 'estado'), 'charla'),
    boton(tx('historia'), () => compartir(modo, 'historia'), 'camara')
  );
async function guardarFoto(f) {
  const d = await Promise.race([Promise.resolve(bajadas), espera(1500)]).catch(() => null);
  if (d) {
    try {
      await d.save({ filename: f.nombre, data: f.blob });
      avisar(tx('fotoGuardada'));
    } catch (e) {
      if (e.code !== 'declined') avisar(tx('apretada'));
    }
    return;
  }
  const a = h('a', { href: f.url, download: f.nombre });
  document.body.append(a);
  a.click();
  a.remove();
  avisar(tx('fotoGuardada'));
}
// Abre la terraza en el navegador de verdad y ya adentro. El código viaja en la parte del link que no
// llega al servidor, y se borra de la barra apenas entra (ver llaveDeEntrada en app.js).
const enNavegador = () => {
  const u = SITIO + '/#k=' + mio.codigo;
  return ES_ANDROID
    ? `intent://${u}#Intent;scheme=https;action=android.intent.action.VIEW;package=com.android.chrome;end`
    : /Instagram/.test(AGENTE)
      ? 'instagram://extbrowser/?url=' + encodeURIComponent('https://' + u)
      : 'x-safari-https://' + u;
};
const CAMARA = ES_ANDROID
  ? 'intent://story-camera#Intent;package=com.instagram.android;scheme=instagram;end'
  : 'instagram://story-camera';

function ponerQR(donde, texto) {
  const pintar = () => {
    const q = window.qrcode(0, 'M');
    q.addData(texto);
    q.make();
    const n = q.getModuleCount(),
      k = 5,
      m = 3,
      c = h('canvas', { width: (n + m * 2) * k, height: (n + m * 2) * k, role: 'img', 'aria-label': tx('celu') }),
      x = c.getContext('2d');
    x.fillStyle = '#fff';
    x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = '#0B0D12';
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) if (q.isDark(i, j)) x.fillRect((j + m) * k, (i + m) * k, k, k);
    donde.replaceChildren(c);
  };
  if (window.qrcode) return pintar();
  const s = h('script', { src: 'qr.min.js', onload: pintar });
  document.head.append(s);
}

// ---------- Hojas ----------
function abrirHoja(titulo, ...partes) {
  const d = $('hoja');
  d.setAttribute('aria-label', titulo);
  d.onclose = null;
  d.onclick = (e) => {
    if (e.target === d) d.close();
  };
  d.replaceChildren(
    h(
      'div',
      { class: 'compartir' },
      h(
        'div',
        { class: 'cabeza' },
        h('h1', {}, titulo),
        h(
          'button',
          { type: 'button', class: 'cruz', 'aria-label': tx('cerrar'), onclick: () => d.close() },
          icono('cerrar')
        )
      ),
      ...partes
    )
  );
  if (!d.open) d.showModal();
  d.scrollTop = 0;
}

// Instagram solo deja tocar un link si va en su sticker: tres pasos, con la foto al lado
function guiaInstagram(f) {
  copiarCallado(link());
  abrirHoja(
    tx('igTitulo'),
    h(
      'div',
      { class: 'guia' },
      h('div', { class: 'foto' }, h('img', { src: f.url, alt: tx('imgAlt') })),
      h('ol', {}, ...[1, 2, 3].map((n) => h('li', {}, tx('igPaso' + n))))
    ),
    h(
      'div',
      { class: 'opcion' },
      boton(tx('igIr'), () => abrirMenu(f, 'historia'), 'camara'),
      h('p', { class: 'chico', style: 'text-align:center' }, tx('igNota'))
    )
  );
}

// La foto en grande, con lo que se puede hacer en cada equipo
async function verFoto(modo = 'invitar') {
  const invita = modo !== 'resumen',
    marco = h('div', { class: 'foto espera' }),
    lado = h('div', { class: 'opcion' });
  abrirHoja(tx('fotoLista'), marco, lado);
  await espera(60);
  const f = await hacerFoto(modo).catch(() => null);
  if (!f) {
    marco.remove();
    return lado.replaceChildren(boton(tx('copiarLink'), () => copiar(link(), tx('linkCopiado')), 'copiar'));
  }
  marco.classList.remove('espera');
  marco.replaceChildren(h('img', { src: f.url, alt: tx('imgAlt') }));
  const guardar = (clase = 'dos') => boton(tx('guardarFoto'), () => guardarFoto(f), 'bajar', clase),
    copia = () => boton(tx('copiarLink'), () => copiar(link(), tx('linkCopiado')), 'copiar', 'dos'),
    par = (...x) => h('div', { class: 'par' }, ...x),
    t = (k, v) => h('p', {}, tx(k, v));
  const irA = (txt, u, ico, clase = '') => h('a', { class: 'btn ' + clase, href: u }, icono(ico), txt);
  if (f.puede)
    lado.replaceChildren(
      invita ? duo(modo) : boton(tx('historias'), () => abrirMenu(f), 'compartir'),
      t(invita ? 'fotoTxt' : 'fotoTxtRes'),
      par(guardar(), copia())
    );
  else if (EN_APP && (ES_ANDROID || ES_IOS) && mio) {
    const nav = ES_ANDROID ? 'Chrome' : 'Safari';
    lado.replaceChildren(t('enAppTxt', { nav }), irA(tx('abrirNav', { nav }), enNavegador(), 'globo'), copia());
  } else if (ES_ANDROID || ES_IOS)
    lado.replaceChildren(
      t('guardaSube'),
      guardar(''),
      par(irA('Instagram', CAMARA, 'camara', 'dos'), copia()),
      h('p', { class: 'chico' }, tx('apretada'))
    );
  else {
    // compu: las historias se suben desde el celular
    const qr = h('div', { class: 'qr' });
    lado.replaceChildren(
      h(
        'div',
        { class: 'celu' },
        qr,
        h(
          'div',
          {},
          h('h2', {}, tx('celu')),
          h('p', {}, tx('celuTxt')),
          h('p', { class: 'chico' }, tx(DEMO ? 'qrDemo' : 'celuPriv'))
        )
      ),
      par(guardar(), copia())
    );
    ponerQR(qr, mio ? BASE + '#k=' + mio.codigo : link());
  }
}

// ---------- Tarjeta en "mi terraza": la foto se ve antes de tocar nada ----------
function tarjetaFoto() {
  const mini = h('button', {
      type: 'button',
      class: 'mini espera',
      'aria-label': tx('verFoto'),
      onclick: () => verFoto()
    }),
    esta = vista + 1; // la pantalla que se está por mostrar
  const preparar = async () => {
    if (vista !== esta || document.hidden) return;
    const f = await hacerFoto();
    if (vista !== esta) return;
    mini.classList.remove('espera');
    mini.replaceChildren(h('img', { src: f.url, alt: '' }));
  };
  setTimeout(preparar, foto?.clave === claveFoto('invitar') ? 0 : 1500);
  return h(
    'section',
    { class: 'lista' },
    mini,
    h(
      'div',
      {},
      h('h2', {}, tx('fotoLista')),
      h('p', {}, tx('fotoTxt')),
      h('button', { type: 'button', class: 'enlace', onclick: () => verFoto() }, tx('verFoto'))
    )
  );
}
