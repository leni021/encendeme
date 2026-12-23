const $ = (id) => document.getElementById(id);
const caja = $('caja'),
  motor = new Motor($('cielo')),
  chico = matchMedia('(max-width: 899px)');
let mio = guardado.leer('mio'),
  cielo = null,
  reloj = 0,
  vista = 0,
  repintar = () => {},
  borrador = null;

// h('p', {class:'x'}, 'texto', otroNodo): todo entra como texto, nunca como HTML
function h(tag, at = {}, ...hijos) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(at)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k === 'style') n.style.cssText = v;
    else n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...hijos.filter((x) => x != null && x !== false));
  return n;
}
const boton = (txt, hacer, ico, clase = '') =>
  h(
    'button',
    { type: 'button', class: 'btn ' + clase, onclick: hacer },
    ico && ico !== 'flecha' && icono(ico),
    txt,
    ico === 'flecha' && icono(ico)
  );
const enlace = (txt, hacer) => h('button', { type: 'button', class: 'enlace', onclick: hacer }, txt);
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const SITIO = DEMO ? window.ENCENDEME.sitio : location.host,
  BASE = (DEMO ? 'https:' : location.protocol) + '//' + SITIO + '/';
const link = () => BASE + (mio?.slug || cielo.slug); // cada terraza tiene su dirección: sitio/leni-8ecx6
const hora = (f) => {
  const d = new Date(f),
    F = (o) => new Intl.DateTimeFormat(idioma, o).format(d);
  return tx('fechaHora', {
    d: F({ day: 'numeric', month: 'long' }),
    h: F({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
  });
};
const lindo = (c) => c.replace(/(.{4})(?=.)/g, '$1-');
const ERRORES = ['NOMBRE', 'MENSAJE', 'FRENO', 'NO_EXISTE', 'TARDE', 'LLENO'];
const traducir = (e) => tx('E_' + (ERRORES.find((k) => e.message?.includes(k)) || 'RED'));

let quitaAviso;
function avisar(t) {
  const a = $('aviso');
  a.textContent = t;
  a.classList.add('ya');
  clearTimeout(quitaAviso);
  quitaAviso = setTimeout(() => a.classList.remove('ya'), 2600);
}
async function copiar(t, listo) {
  try {
    await navigator.clipboard.writeText(t);
    avisar(listo);
  } catch {
    const a = h('textarea', { style: 'position:fixed;opacity:0' });
    a.value = t;
    document.body.append(a);
    a.select();
    const ok = document.execCommand('copy');
    a.remove();
    avisar(ok ? listo : tx('noCopia'));
  }
}

// ---------- Marco: qué parte de la pantalla queda libre para la terraza ----------
function enmarcar() {
  const r = $('hueco').getBoundingClientRect(),
    dy = chico.matches && !document.body.classList.contains('teclado') ? scrollY : 0;
  if (r.width && r.height) motor.enmarcar({ x: r.left, y: r.top + dy, w: r.width, h: r.height });
}
new ResizeObserver(enmarcar).observe($('hueco'));
new ResizeObserver(enmarcar).observe($('ui'));
addEventListener('resize', enmarcar);
motor.tapado = () => chico.matches && scrollY > motor.base; // si la hoja tapa todo, no se dibuja

// Con el teclado del celular abierto quedan a la vista la terraza y el campo, nada más
function conTeclado() {
  const v = window.visualViewport;
  if (!v) return;
  const tapa = innerHeight - v.height,
    escribe = /INPUT|TEXTAREA/.test(document.activeElement?.tagName),
    fija = document.body.classList.contains('fija');
  const si = chico.matches && fija && escribe && (tapa > 120 || v.height < 520) && v.scale < 1.05;
  document.body.classList.toggle('teclado', si);
  document.body.classList.toggle('acostado', si && v.height < 200);
  document.body.classList.toggle('bajito', si && v.height < 300); // casi no queda lugar: primero lo que se escribe
  if (si) document.documentElement.style.setProperty('--alto', v.height + 'px');
  else document.documentElement.style.removeProperty('--alto');
  if (si) {
    scrollTo(0, 0);
    requestAnimationFrame(() => {
      document.activeElement.scrollIntoView({ block: 'nearest' });
      enmarcar();
    });
  }
}
window.visualViewport?.addEventListener('resize', conTeclado);
addEventListener('focusin', () => setTimeout(conTeclado, 60));
addEventListener('focusout', () => setTimeout(conTeclado, 60));

// Tocar y arrastrar la terraza
{
  const z = $('hueco');
  let ini = null;
  z.addEventListener('pointerdown', (e) => {
    ini = { x: e.clientX, y: e.clientY, a: motor.mundo?.arrastre || 0 };
  });
  addEventListener('pointermove', (e) => {
    const m = motor.mundo;
    if (!m) return;
    m.punta = { x: (e.clientX / innerWidth) * 2 - 1, y: 1 - (e.clientY / innerHeight) * 2 };
    if (ini && Math.abs(e.clientX - ini.x) > 6) {
      m.agarrado = true;
      m.arrastre = Math.max(-0.75, Math.min(0.75, ini.a - (e.clientX - ini.x) / 260));
    }
  });
  const suelta = (e) => {
    if (motor.mundo) motor.mundo.agarrado = false;
    const p = ini;
    ini = null;
    if (!p || e.type === 'pointercancel' || Math.hypot(e.clientX - p.x, e.clientY - p.y) > 6) return;
    if (!motor.mundo?.tocar(e.clientX, e.clientY))
      motor.lanzar({
        px: e.clientX,
        py: Math.min(e.clientY, motor.marco.y + motor.marco.h * 0.7),
        dur: 0.55,
        R: Math.min(130, motor.marco.w * 0.22)
      });
  };
  addEventListener('pointerup', suelta);
  addEventListener('pointercancel', suelta);
}

// ---------- Armazón de cada pantalla ----------
function pantalla({ clase = '', escena = 'cartel', intro = [], hoja = [], abajo = [], lado = [], ambiente = false }) {
  vista++;
  clearInterval(reloj);
  document.body.className = clase;
  document.documentElement.style.removeProperty('--alto');
  $('intro').replaceChildren(...intro.filter(Boolean));
  $('intro').hidden = !intro.length;
  caja.replaceChildren(...hoja.filter(Boolean));
  caja.scrollTop = 0;
  $('abajo').replaceChildren(...abajo.filter(Boolean));
  $('lado').replaceChildren(
    ...lado.filter(Boolean),
    ...(escena === 'show'
      ? []
      : [
          h(
            'button',
            { type: 'button', class: 'chip solo', 'aria-label': tx('ayuda'), title: tx('ayuda'), onclick: ayudar },
            icono('ayuda', 23)
          ),
          selector()
        ])
  );
  $('marca').setAttribute('aria-label', tx('alInicio'));
  motor.escena = escena;
  motor.ambiente = ambiente;
  motor.prendidos = false;
  motor.fiesta = 0;
  motor.total = 0;
  motor.invita = false;
  motor.limpiar();
  scrollTo(0, 0);
  enmarcar();
  // el segundo toque de un doble toque no aprieta lo que apareció debajo del dedo
  $('ui').style.pointerEvents = 'none';
  clearTimeout(quitaEscudo);
  quitaEscudo = setTimeout(() => ($('ui').style.pointerEvents = ''), 450);
  // el lector de pantalla arranca por el título nuevo
  const t = document.querySelector('.intro h1, .hoja h1');
  if (t && vista > 1) {
    t.tabIndex = -1;
    t.focus({ preventScroll: true });
  }
}
let quitaEscudo;
const chip = (txt, hacer, ico) =>
  h(
    'button',
    { type: 'button', class: ico ? 'chip' : 'chip texto', onclick: hacer, 'aria-label': txt },
    ico && icono(ico, 19),
    h('span', { class: ico && 'corta' }, txt)
  );

// El botón Atrás del celular vuelve a la pantalla anterior en vez de cerrar la página
let alVolver = null,
  capa = false;
const conVuelta = (volver) => {
  alVolver = volver;
  if (!capa) history.pushState(null, '');
  capa = true;
};
const volverA = (hacer) => () => (capa ? history.back() : hacer());
addEventListener('popstate', () => {
  capa = false;
  const v = alVolver;
  alVolver = null;
  if ($('hoja').open) $('hoja').close();
  v?.();
});

// ---------- Idioma y ayuda ----------
function selector() {
  const s = h(
    'select',
    {
      'aria-label': tx('idiomaTxt'),
      onchange: () => {
        guardado.poner('idioma', s.value);
        usarIdioma(s.value);
        repintar();
      }
    },
    ...Object.entries(IDIOMAS).map(([k, [, n]]) => h('option', { value: k, selected: k === idioma }, n))
  );
  return h('label', { class: 'chip solo lengua' }, h('span', { 'aria-hidden': 'true' }, IDIOMAS[idioma][0]), s);
}
function usarIdioma(k) {
  idioma = IDIOMAS[k] ? k : detectarIdioma();
  document.documentElement.lang = idioma;
  document.title = tx('pagina');
  if (DEMO) marcarDemo();
}
function ayudar() {
  const d = $('hoja'),
    temas = tx('temas'),
    lista = h('div', { class: 'preguntas' }),
    filtro = h('div', { class: 'temas', role: 'group', 'aria-label': tx('ayuda') });
  const ver = (tema) => {
    filtro.replaceChildren(
      ...Object.entries(temas).map(([k, n]) =>
        h('button', { type: 'button', 'aria-pressed': String(k === tema), onclick: () => ver(k) }, n)
      )
    );
    lista.replaceChildren(
      ...tx('preguntas')
        .filter(([t]) => tema === 'todo' || t === tema)
        .map(([, p, r], i) =>
          h(
            'details',
            { open: i === 0, name: 'pregunta' },
            h('summary', {}, h('span', {}, p), icono('abajo', 20)),
            h('p', {}, r)
          )
        )
    );
  };
  ver('todo');
  d.setAttribute('aria-label', tx('ayuda'));
  d.replaceChildren(
    h(
      'div',
      { class: 'ayuda' },
      h(
        'div',
        { class: 'cabeza' },
        h('div', {}, h('h1', {}, tx('ayuda')), h('p', { class: 'chico' }, tx('ayudaTxt'))),
        h(
          'button',
          { type: 'button', class: 'cruz', 'aria-label': tx('cerrar'), onclick: () => d.close() },
          icono('cerrar')
        )
      ),
      filtro,
      lista,
      h('div', { class: 'hecha' }, h('b', {}, tx('hechaPor')), redes())
    )
  );
  d.onclose = null;
  d.onclick = (e) => {
    if (e.target === d) d.close();
  };
  d.showModal();
  d.scrollTop = 0;
}
const REDES = [
  ['Instagram', 'camara', 'https://www.instagram.com/leni05555/'],
  ['GitHub', 'codigo', 'https://github.com/leni021'],
  ['X', 'pluma', 'https://x.com/lenningdev'],
  ['web', 'globo', 'https://hidalgosoluciones.dev/']
];
const redes = () =>
  h(
    'nav',
    { class: 'redes', 'aria-label': tx('hechaPor') },
    ...REDES.map(([n, i, u]) =>
      h('a', { href: u, target: '_blank', rel: 'noopener' }, icono(i, 21), n === 'web' ? tx('web') : n)
    )
  );
const firma = () => [redes()];

function cuentaAtras(abre, llegada) {
  const fin = Date.parse(abre),
    b = [0, 1, 2, 3].map(() => h('b')),
    dos = (n) => String(n).padStart(2, '0');
  const tic = () => {
    const s = Math.max(0, Math.ceil((fin - ahora()) / 1000));
    [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60].forEach((n, i) => {
      b[i].textContent = i ? dos(n) : n;
    });
    motor.prendidos = s < 60;
    if (!s) {
      clearInterval(reloj);
      llegada?.();
    }
  };
  $('intro').hidden = false;
  $('intro').replaceChildren(
    h('p', {}, tx('faltan')),
    h(
      'div',
      { class: 'reloj', role: 'timer' },
      ...['dias', 'horas', 'min', 'seg'].map((k, i) => h('div', {}, b[i], h('span', {}, tx(k))))
    )
  );
  tic();
  reloj = setInterval(tic, 500);
  enmarcar();
}

// ---------- Inicio ----------
const EJEMPLO = [
  ['estrella', 'celeste'],
  ['luna', 'menta'],
  ['anillo', 'violeta'],
  ['sauce', 'naranja'],
  ['corazon', 'violeta'],
  ['flor', 'celeste']
].map(([forma, color]) => ({ forma, color }));
const conCodigo = () =>
  h(
    'button',
    { class: 'tengo', type: 'button', onclick: mio ? dueno : entrar },
    icono(mio ? 'cohete' : 'llave', 20),
    h('span', {}, mio ? '' : tx('yaTenes') + ' ', h('b', {}, tx(mio ? 'irMia' : 'entraCodigo')))
  );
function inicio() {
  repintar = inicio;
  motor.sinCaer = true;
  pantalla({
    clase: 'portada fija',
    ambiente: 'calma',
    intro: [h('h1', {}, tx('titulo')), h('p', {}, tx('bajada'))],
    abajo: [boton(tx('armar'), () => personalizar(), 'flecha'), conCodigo()]
  });
  motor.vestir();
  motor.parados = EJEMPLO;
  motor.escribir('2027');
  motor.sinCaer = false;
}

// ---------- Personalizar ----------
const GRUPOS = {
  lugar: ['barrio', 'pileta', 'parrilla', 'edificio', 'torre', 'casa', 'cabana', 'muelle'],
  fachada: ['blanco', 'terracota', 'celeste', 'verde', 'lila', 'rosa', 'grafito'],
  cartel: ['blanco', 'aurora', 'oceano', 'uva', 'rosa', 'bosque', 'fuego'],
  luces: ['lamparitas', 'luminoso', 'neon'],
  piso: ['baldosas', 'damero', 'madera', 'pasto', 'nieve'],
  fondo: ['ciudad', 'montana', 'playa', 'campo', 'cielo']
};
const PESTANAS = {
  lugar: ['casa', ['lugar', 'fachada', 'piso']],
  cartel: ['letra', ['cartel', 'luces']],
  fondo: ['luna', ['fondo']]
};
// al elegir un lugar se acomoda lo que le va; después cada cosa se cambia aparte
const COMBINA = {
  edificio: { piso: 'baldosas', fondo: 'ciudad', fachada: 'blanco' },
  torre: { piso: 'madera', fondo: 'ciudad', fachada: 'blanco' },
  barrio: { piso: 'baldosas', fondo: 'ciudad', fachada: 'terracota' },
  pileta: { piso: 'baldosas', fondo: 'ciudad', fachada: 'celeste' },
  parrilla: { piso: 'baldosas', fondo: 'ciudad', fachada: 'verde' },
  casa: { piso: 'damero', fondo: 'ciudad', fachada: 'terracota' },
  cabana: { piso: 'nieve', fondo: 'montana', fachada: 'blanco' },
  muelle: { piso: 'madera', fondo: 'playa', fachada: 'blanco' }
};
const COLOR_CASA = {
  blanco: '#DDE5F3',
  terracota: '#C8704E',
  celeste: '#7FB2E8',
  verde: '#74B594',
  lila: '#A493DE',
  rosa: '#F29AC4',
  grafito: '#4A5674'
};
const MUESTRAS = {
  blanco: ['#EFF4FF', '#EFF4FF'],
  aurora: ['#35DDAE', '#38ACF0', '#7863F2'],
  oceano: ['#74DDF2', '#3A97EE', '#355CE2'],
  uva: ['#C6B0FF', '#8B67F0', '#5B3BD2'],
  rosa: ['#FFC4E1', '#FF86C3', '#E8559F'],
  bosque: ['#93E5AE', '#38B682', '#1C876E'],
  fuego: ['#FFA06A', '#F1683A', '#D6402C']
};
function personalizar(op = {}) {
  // op: { nombre, estilo, editar }
  const edita = !!op.editar,
    estilo = { ...ESTILO, ...(op.estilo || {}) };
  repintar = () => personalizar({ ...op, nombre: inp.value, estilo });
  const inp = h('input', {
      id: 'nombre',
      maxlength: 24,
      autocomplete: 'given-name',
      autocapitalize: 'words',
      enterkeyhint: 'done',
      spellcheck: 'false',
      placeholder: tx('placeNombre')
    }),
    limpio = () => inp.value.replace(/\s+/g, ' ').trimStart();
  inp.value = op.nombre || '';
  const cartel = () => motor.escribir(limpio().trim() ? limpio() : '2027');
  inp.oninput = () => {
    err.textContent = '';
    cartel();
  };
  const err = h('p', { class: 'error', role: 'alert' }),
    btn = h('button', { class: 'btn' }, tx(edita ? 'guardarCambios' : 'crear'));
  const aplicar = () => motor.vestir(estilo),
    marcas = {},
    secciones = {};
  for (const [k, ops] of Object.entries(GRUPOS)) {
    const cual = h('span', { class: 'cual' }),
      color = k === 'cartel' || k === 'fachada',
      q = radio(
        tx(k),
        color ? 'colores siete' : 'opciones n' + ops.length,
        color ? 'tapa' : 'tecla alta',
        ops,
        estilo[k],
        (v) => {
          estilo[k] = v;
          if (k === 'lugar') Object.assign(estilo, COMBINA[v]);
          pintar();
          aplicar();
        }
      );
    for (const b of q.g.children) {
      const v = b.dataset.k;
      if (!color) b.append(mini(k, v), h('span', {}, tx(v)));
      else if (k === 'fachada') b.style.setProperty('--c', COLOR_CASA[v]);
      else {
        b.style.setProperty('--c', MUESTRAS[v][0]);
        b.style.background = `linear-gradient(120deg, ${MUESTRAS[v].join(',')})`;
      }
    }
    marcas[k] = () => {
      for (const b of q.g.children) {
        const si = b.dataset.k === estilo[k];
        b.setAttribute('aria-checked', si);
        b.tabIndex = si ? 0 : -1;
      }
      cual.textContent = tx(estilo[k]);
    };
    secciones[k] = h('div', {}, h('span', { class: 'rot' }, tx(k), cual), q.g);
  }
  const pintar = () => Object.values(marcas).forEach((f) => f()),
    cuerpo = h('div', { class: 'cuerpo' }),
    barra = h('div', { class: 'pestanas', role: 'tablist' });
  const abrir = (t) => {
    op.pestana = t;
    barra.replaceChildren(
      ...Object.entries(PESTANAS).map(([k, [ico]]) =>
        h(
          'button',
          { type: 'button', role: 'tab', 'aria-selected': String(k === t), onclick: () => abrir(k) },
          icono(ico, 21),
          h('span', {}, tx(k))
        )
      )
    );
    cuerpo.replaceChildren(...PESTANAS[t][1].map((k) => secciones[k]));
  };
  const azarDe = (l) => l[(Math.random() * l.length) | 0],
    sorpresa = h(
      'button',
      {
        type: 'button',
        class: 'cruz',
        'aria-label': tx('sorpresa'),
        title: tx('sorpresa'),
        onclick: () => {
          for (const k in GRUPOS) estilo[k] = azarDe(GRUPOS[k]);
          const c = COMBINA[estilo.lugar];
          estilo.piso = c.piso;
          estilo.fondo = c.fondo;
          pintar();
          aplicar();
          motor.lanzar({ x: 0.2 + Math.random() * 0.6, y: 0.12, dur: 0.4 });
        }
      },
      icono('dado', 24)
    );
  pintar();
  abrir(op.pestana || 'lugar');
  pantalla({
    clase: 'fija panel',
    lado: [chip(tx('volver'), volverA(edita ? dueno : inicio), 'volver')],
    hoja: [
      h(
        'form',
        {
          novalidate: true,
          style: 'gap:19px',
          onsubmit: async (e) => {
            e.preventDefault();
            const n = limpio().trim();
            if (!edita && !n) {
              err.textContent = tx('faltaNombre');
              caja.scrollTop = 0;
              return inp.focus();
            }
            btn.disabled = true;
            err.textContent = '';
            inp.blur();
            try {
              if (edita) {
                await api.vestir(mio.codigo, estilo);
                avisar(tx('cambiosOk'));
                return await dueno();
              }
              btn.textContent = tx('encendiendo');
              festejar();
              const [c] = await Promise.all([api.crear(n, estilo), espera(motor.quieto ? 0 : 1100)]);
              mio = { slug: c.slug, codigo: c.codigo, nombre: c.nombre };
              guardado.poner('mio', mio);
              alVolver = dueno;
              await dueno();
            } catch (x) {
              err.textContent = traducir(x);
              btn.disabled = false;
              btn.textContent = tx(edita ? 'guardarCambios' : 'crear');
            }
          }
        },
        h(
          'div',
          { class: 'titular cabeza' },
          h('div', {}, h('h1', {}, tx('personaliza')), h('p', { class: 'chico' }, tx('personalizaTxt'))),
          sorpresa
        ),
        !edita && h('div', {}, h('label', { for: 'nombre' }, tx('comoTeDicen')), inp),
        barra,
        cuerpo,
        h(
          'div',
          { class: 'pega' },
          err,
          btn,
          !edita && h('p', { class: 'chico', style: 'text-align:center' }, tx('gratis'))
        )
      )
    ]
  });
  conVuelta(edita ? dueno : inicio);
  motor.vestir(estilo);
  motor.parados = edita ? cielo.cohetes : EJEMPLO;
  cartel();
}
// Dibujitos de cada opción. Son constantes de acá, nunca texto de otra persona.
function mini(grupo, v) {
  const piso = (a, b) => `<path d="M3 22 13 8h16l10 14Z" fill="${a}"/>${b}<path d="M3 22h36v4H3Z" fill="#0B0D1233"/>`;
  const D = {
    lugar: {
      edificio:
        '<path d="M9 29V8q0-3 3-3h18q3 0 3 3v21Z" fill="#C3CEE2"/><path d="M7 5h28v3.500H7Z" fill="#8C9BB9"/><path d="M13 12h4v5h-4ZM19 12h4v5h-4ZM25 12h4v5h-4ZM13 20h4v5h-4ZM19 20h4v5h-4ZM25 20h4v5h-4Z" fill="#3E5B96"/>',
      torre:
        '<path d="M12 29V4h18v25Z" fill="#4E7CC4"/><path d="M10 3h22v2.500H10ZM10 9h22v2H10ZM10 15h22v2H10ZM10 21h22v2H10Z" fill="#C3CEE2"/>',
      barrio:
        '<path d="M8 29V12h26v17Z" fill="#C8704E"/><path d="M6 10h30v3H6Z" fill="#A5B0C4"/><path d="M10 10V5M12.500 10V5M30 10V5M32.500 10V5" stroke="#7A4C3C" stroke-width="1.300"/><path d="M16 10V5h6v5Z" fill="#3C74C9"/><path d="M12 17h7v7h-7ZM23 17h7v7h-7Z" fill="#2C426F"/>',
      pileta:
        '<path d="M8 30V15h26v15Z" fill="#7FB2E8"/><path d="M6 13h30v3H6Z" fill="#A5B0C4"/><path d="M19 7h16v6H19Z" fill="#2F6FD0"/><path d="M18 6h18v1.800H18Z" fill="#C3CEE2"/><path d="M12 13V4" stroke="#7F8CA8" stroke-width="1.300"/><path d="M5 6q7-7 14 0Z" fill="#FF7A3C"/><path d="M10 6q2-6 4 0Z" fill="#fff"/><circle cx="28" cy="3.600" r="2.200" fill="#C3CEE2"/><path d="M29.500 3.200h3.200l-3 1.500Z" fill="#FF7A3C"/><path d="M12 19h7v6h-7ZM23 19h7v6h-7Z" fill="#2C426F"/>',
      parrilla:
        '<path d="M8 30V15h26v15Z" fill="#C8704E"/><path d="M8 15h26v6l-4 2-3-2-4 3-4-3-4 2-4-2-3 1Z" fill="#74B594"/><path d="M6 13h30v3H6Z" fill="#A5B0C4"/><path d="M9 13V8l3-3V1h4v4l3 3v5Z" fill="#B9604A"/><path d="M11 8.500h6V11h-6Z" fill="#14161C"/><path d="M11 10h6v1.500h-6Z" fill="#FF7A3C"/><path d="M27 13q0-4 2.500-4t2.500 4Z" fill="#2F6FD0"/><path d="m27.300 8 2.700-5 1.800 5Z" fill="#FF7A3C"/>',
      casa: '<path d="M8 30V13h26v17Z" fill="#C8704E"/><path d="M6 10h30v3H6ZM7 14h28v1.500H7Z" fill="#C3CEE2"/><path d="M9 10V6M14 10V6M19 10V6M24 10V6M29 10V6M33 10V6" stroke="#A5B0C4" stroke-width="1.600"/><path d="M7 4h28v2H7Z" fill="#C3CEE2"/><path d="M12 29v-7a3.500 3.500 0 0 1 7 0v7ZM23 29v-7a3.500 3.500 0 0 1 7 0v7Z" fill="#2C426F"/><path d="M11 26h9M22 26h9" stroke="#14161C" stroke-width="1.400"/>',
      cabana:
        '<path d="M8 30V13h26v17Z" fill="#A9754F"/><path d="M8 17.500h26M8 21.700h26M8 26h26" stroke="#7D5538" stroke-width="1.200"/><path d="M6 10q15-3 30 0v3.500l-3 1.500-3-1.500-4 2-4-2-4 2-4-2-4 1.500-4-1.500Z" fill="#A9BBDD"/><path d="M10 10V3h5v7Z" fill="#7C88A4"/><path d="m29 1 5 9H24Z" fill="#2F7A5E"/><path d="M17 18h8v7h-8Z" fill="#FFB694"/><path d="M21 18v7M17 21.500h8" stroke="#6F4C38" stroke-width="1.200"/>',
      muelle:
        '<path d="M3 27h36v3H3Z" fill="#3A88DE"/><path d="M5 18h32v3H5Z" fill="#A9754F"/><path d="M9 21v7M21 21v7M33 21v7" stroke="#7C5943" stroke-width="2.400"/><path d="M27 18V7" stroke="#7F8CA8" stroke-width="1.600"/><path d="M17 10q10-9 20 0Z" fill="#4F94E0"/><path d="M23.500 10q3.500-9 7 0Z" fill="#C3CEE2"/>'
    },
    luces: {
      lamparitas:
        '<path d="M4 8q17 13 34 0" fill="none" stroke="currentColor" stroke-width="1.800"/><circle cx="10" cy="15" r="3.600" fill="#7CCBFF"/><circle cx="21" cy="18.500" r="3.600" fill="#B197FF"/><circle cx="32" cy="15" r="3.600" fill="#74F0C4"/>',
      neon: '<path d="M9 23V9l11 14V9" fill="none" stroke="#6B3CE0" stroke-width="6" stroke-linejoin="round" stroke-linecap="round" opacity=".35"/><path d="M9 23V9l11 14V9" fill="none" stroke="#8F6BFF" stroke-width="2.600" stroke-linejoin="round" stroke-linecap="round"/><path d="M27 16h8" stroke="#3FA9F5" stroke-width="2.600" stroke-linecap="round"/>',
      luminoso:
        '<path d="M13 25 20 6h2l7 19M16 19h10" fill="none" stroke="#38ACF0" stroke-width="9" stroke-linejoin="round" stroke-linecap="round" opacity=".3"/><path d="M13 25 20 6h2l7 19M16 19h10" fill="none" stroke="#2E9BE6" stroke-width="4.500" stroke-linejoin="round" stroke-linecap="round"/>'
    },
    piso: {
      baldosas: piso(
        '#6B7282',
        '<path d="M8 15h26M21 8v14M15.500 8 11 22M26.500 8 31 22" stroke="#2C313C" stroke-width="1.200"/>'
      ),
      damero: piso('#EEF1F6', '<path d="M13 8h5l-2 7H8ZM24 8h5l5 7h-9ZM16 15h9l1 7h-12ZM3 22l5-7" fill="#14161C"/>'),
      madera: piso(
        '#8A5F45',
        '<path d="M10.500 11.500h21M8 15h26M5.500 18.500h31" stroke="#3B2619" stroke-width="1.300"/>'
      ),
      nieve: piso(
        '#DCE6F8',
        '<path d="M9 17q4-3 8 0M20 13q3-2 6 0M24 19q4-3 8 0" stroke="#A9BBDD" stroke-width="1.400" fill="none"/>'
      ),
      pasto: piso('#3B704B', '<path d="M12 9l1-5 2 5M20 9l1-6 2 6M27 9l2-5 1 5" fill="#4F8A5F"/>')
    },
    fondo: {
      campo:
        '<path d="M2 27q10-14 22-7 8-7 16 0v7Z" fill="#2F7A5E"/><path d="M29 21V9" stroke="#7F8CA8" stroke-width="1.600"/><path d="M29 9 24 5M29 9l5-4M29 9l-5 4M29 9l5 4" stroke="#7F8CA8" stroke-width="2.200"/>',
      cielo:
        '<path d="M29 19A10 10 0 1 1 18 6a8 8 0 0 0 11 13Z" fill="#8FB4F0"/><path d="M30 6v5M27.500 8.500h5M35 14v3M33.500 15.500h3" stroke="#8C9BB9" stroke-width="1.500"/>',
      ciudad:
        '<path d="M4 27V14h8v13M13 27V8h9v19M23 27V12h7v15M31 27V17h7v10" fill="#4A556D"/><path d="M16 12h1.500M16 17h1.500M26 16h1.500M7 18h1.500M34 21h1.500" stroke="#CFE2FF" stroke-width="2"/>',
      montana:
        '<path d="M2 27 15 7l9 14 5-7 11 13Z" fill="#5A667F"/><path d="m15 7 5 8-3-1-2 2-3-2-2 1ZM29 14l4 5-4-1-2 1Z" fill="#fff"/>',
      playa:
        '<circle cx="29" cy="9" r="5" fill="#DCE6FA"/><path d="M2 20h38v7H2Z" fill="#2B5E8E"/><path d="M13 27c0-7 0-10-2-15" stroke="#7A624C" stroke-width="2.400" fill="none"/><path d="M11 12c-5-3-8 0-9 3 4-1 6-1 9-3ZM11 12c4-4 8-2 10 1-4 0-7 0-10-1ZM11 12c0-5-3-7-6-7 2 3 3 5 6 7Z" fill="#2F7A5E"/>'
    }
  };
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 42 32');
  s.setAttribute('aria-hidden', 'true');
  s.innerHTML = D[grupo][v];
  return s;
}
function festejar() {
  motor.fiesta = motor.ahora + 1.3;
  ['corazon', 'luna', 'flor'].forEach((forma, i) =>
    motor.lanzar({
      forma,
      color: ['violeta', 'celeste', 'menta'][i],
      x: [0.5, 0.16, 0.84][i],
      y: [0.12, 0.26, 0.22][i],
      dur: 0.4,
      demora: i * 0.14
    })
  );
}
function entrar() {
  repintar = entrar;
  const inp = h('input', {
      id: 'codigo',
      autocapitalize: 'none',
      autocomplete: 'off',
      spellcheck: 'false',
      placeholder: 'xxxx-xxxx-xxxx-xxxx'
    }),
    err = h('p', { class: 'error', role: 'alert' }),
    btn = h('button', { class: 'btn' }, tx('entrar'), icono('flecha'));
  pantalla({
    clase: 'fija',
    ambiente: true,
    lado: [chip(tx('volver'), inicio, 'volver')],
    hoja: [
      h('h1', {}, tx('tituloCodigo')),
      h('p', {}, tx('bajadaCodigo')),
      h(
        'form',
        {
          onsubmit: async (e) => {
            e.preventDefault();
            btn.disabled = true;
            err.textContent = '';
            const codigo = inp.value.toLowerCase().replace(/[^a-z0-9]/g, '');
            try {
              const c = await api.mio(codigo);
              mio = { slug: c.slug, codigo, nombre: c.nombre };
              guardado.poner('mio', mio);
              await dueno();
            } catch (x) {
              err.textContent = x.message.includes('NO_EXISTE') ? tx('codigoMalo') : traducir(x);
              btn.disabled = false;
            }
          }
        },
        h('div', {}, h('label', { for: 'codigo' }, tx('tuCodigo')), inp),
        err,
        btn
      )
    ]
  });
  motor.vestir();
  motor.parados = EJEMPLO;
  motor.escribir(tx('hola'));
}

// ---------- Mi terraza ----------
async function dueno() {
  repintar = dueno;
  const esta = vista;
  try {
    const r = await api.mio(mio.codigo);
    if (vista !== esta) return; // mientras contestaba, ya pasó a otra pantalla
    cielo = r;
  } catch (x) {
    if (vista !== esta) return;
    if (x.message.includes('NO_EXISTE')) {
      mio = null;
      guardado.poner('mio', null);
      return inicio();
    }
    return pantalla({
      hoja: [h('h1', {}, tx('noTrajo')), h('p', {}, tx('noTrajoTxt')), boton(tx('probar'), dueno, 'recargar')]
    });
  }
  const abierto = ahora() >= Date.parse(cielo.abre),
    n = cielo.cantidad;
  const lista = h(
    'ul',
    { class: 'gente' },
    ...[...cielo.cohetes].reverse().map((c) => {
      const s = h('span'),
        b = h('button', { type: 'button', 'aria-label': tx('borrarDe', { nombre: c.de }) }, s, icono('basura', 20));
      b.onclick = async () => {
        // dos toques, sin ventana emergente
        if (!b.dataset.ya) {
          b.dataset.ya = 1;
          s.textContent = tx('seguro');
          setTimeout(() => {
            delete b.dataset.ya;
            s.textContent = '';
          }, 3500);
          return;
        }
        try {
          await api.borrarCohete(mio.codigo, c.id);
          avisar(tx('borrado'));
          dueno();
        } catch (x) {
          avisar(traducir(x));
        }
      };
      const punto = h('i');
      tenir(punto, c.color);
      return h('li', {}, punto, h('b', {}, c.de), b, abierto && h('p', {}, c.mensaje));
    })
  );
  const act = chip(
    tx('actualizar'),
    async () => {
      await dueno();
      avisar(tx('alDia'));
    },
    'recargar'
  );
  // adentro de Instagram, o si el navegador no guarda nada, el código es la única forma de volver: va primero
  const urge = EN_APP || guardado.leer('mio')?.codigo !== mio.codigo,
    llave = h(
      'section',
      { class: 'sub' },
      h('h2', {}, tx('guardaCodigo')),
      h('p', { class: 'chico' }, tx('guardaTxt')),
      h(
        'div',
        { class: 'codigo' },
        h('output', {}, lindo(mio.codigo)),
        boton(tx('copiar'), () => copiar(lindo(mio.codigo), tx('codigoCopiado')), 'copiar')
      )
    );
  if (abierto) {
    pantalla({
      lado: [act],
      hoja: [
        h('h1', {}, tx('feliz')),
        h('p', {}, n ? tn('abierto', n) : tx('abiertoNada')),
        n ? boton(tx('encender'), medianoche, 'chispa') : boton(tx('historias'), () => compartir(), 'compartir'),
        n > 0 &&
          guardado.leer('visto') === mio.slug &&
          h('section', { class: 'sub' }, h('h2', {}, tx('tusMensajes')), lista)
      ],
      abajo: firma()
    });
    motor.prendidos = n > 0;
  } else {
    pantalla({
      clase: 'pagina',
      lado: [act],
      hoja: [
        h('h1', {}, n ? tn('esperando', n) : tx('vacia')),
        h('p', {}, tx(n ? 'selladoTxt' : 'vaciaTxt')),
        urge && llave,
        tarjetaFoto(),
        MENU ? duo() : boton(tx('historias'), () => compartir(), 'compartir'),
        h(
          'div',
          { class: 'botonera' },
          boton(tx('copiarLink'), () => copiar(link(), tx('linkCopiado')), 'copiar', 'dos'),
          h(
            'a',
            {
              class: 'btn dos',
              target: '_blank',
              rel: 'noopener',
              href: 'https://wa.me/?text=' + encodeURIComponent(tx('waTexto', { link: link() }))
            },
            icono('avion'),
            tx('porChat')
          ),
          h(
            'a',
            {
              class: 'btn dos',
              target: '_blank',
              rel: 'noopener',
              href:
                'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' +
                encodeURIComponent(tx('calTitulo')) +
                '&dates=20261231T235500/20270101T001500&details=' +
                encodeURIComponent(tx('calTexto', { link: link() }))
            },
            icono('campana'),
            tx('recordar')
          )
        ),
        boton(
          tx('cambiar'),
          () => personalizar({ editar: true, nombre: cielo.nombre, estilo: cielo.estilo }),
          'pincel',
          'dos'
        ),
        n > 0 && h('section', { class: 'sub', style: 'gap:4px' }, h('h2', {}, tx('quien')), lista),
        !urge && llave
      ],
      abajo: firma()
    });
    cuentaAtras(cielo.abre, dueno);
  }
  motor.vestir(cielo.estilo);
  motor.parados = cielo.cohetes;
  motor.invita = !cielo.cohetes.length;
  motor.escribir(cielo.nombre);
}

// Llegó con la llave en el link. Lo que ya estaba guardado no se toca hasta saber que la llave sirve,
// y si es de otra terraza se pregunta: nadie pierde la suya por abrir un link ajeno.
async function entrarConLlave(codigo) {
  repintar = () => entrarConLlave(codigo);
  const seguir = () => (mio ? dueno() : inicio());
  if (mio?.codigo === codigo) {
    history.replaceState(null, '', '/');
    return dueno();
  }
  pantalla({ clase: 'fija', hoja: [h('h1', {}, tx('subiendo'))] });
  let otra;
  try {
    otra = await api.mio(codigo);
    history.replaceState(null, '', '/');
  } catch (x) {
    if (x.message.includes('NO_EXISTE')) {
      history.replaceState(null, '', '/');
      seguir();
      return avisar(tx('llaveMala'));
    }
    return pantalla({
      hoja: [
        h('h1', {}, tx('noTrajo')),
        h('p', {}, tx('noTrajoTxt')),
        boton(tx('probar'), () => entrarConLlave(codigo), 'recargar')
      ]
    });
  }
  const cambiar = () => {
    mio = { slug: otra.slug, codigo, nombre: otra.nombre };
    guardado.poner('mio', mio);
    dueno();
  };
  if (!mio) return cambiar();
  pantalla({
    clase: 'fija',
    hoja: [
      h('h1', {}, tx('otraTerraza', { nombre: otra.nombre })),
      h('p', {}, tx('otraTerrazaTxt', { nombre: mio.nombre, codigo: lindo(mio.codigo) })),
      boton(tx('quedarme', { nombre: mio.nombre }), dueno, 'flecha'),
      boton(tx('cambiarA', { nombre: otra.nombre }), cambiar, 'llave', 'dos')
    ]
  });
}

// ---------- Medianoche ----------
async function medianoche() {
  const lista = cielo.cohetes.map((c, lugar) => ({ ...c, lugar })),
    total = lista.length;
  let i = 0;
  pantalla({ clase: 'fija show', escena: 'show', lado: [chip(tx('saltar'), () => final())] });
  const esta = vista;
  motor.total = total;
  motor.escribir(cielo.nombre);
  motor.parados = [...lista];
  motor.prendidos = true;
  const poner = (...x) => {
    caja.replaceChildren(...x);
    enmarcar();
  };
  const uno = () => {
    if (vista !== esta) return;
    const c = lista[i],
      turno = i;
    caja.replaceChildren();
    motor.limpiar();
    motor.parados = lista.slice(i + 1);
    const tiro = (d = 0) =>
      motor.lanzar({
        ...c,
        x: 0.5,
        y: 0.2,
        R: Math.min(motor.marco.w * 0.27, motor.marco.h * 0.24, 210),
        sale: !d,
        demora: d,
        fin: () => {
          if (vista !== esta || i !== turno) return;
          if (!caja.childElementCount) {
            const ult = i === lista.length - 1,
              b = boton(
                tx(ult ? 'todos' : 'siguiente'),
                () => {
                  i++;
                  ult ? final() : uno();
                },
                ult ? 'chispa' : 'flecha'
              );
            poner(
              h('blockquote', { class: 'entra' }, c.mensaje),
              h('p', { class: 'entra' }, h('b', {}, c.de), ` · ${tx('deN', { i: i + 1, n: lista.length })}`),
              b
            );
            b.focus({ preventScroll: true });
          }
          if (!motor.quieto) tiro(2.6);
        }
      });
    tiro();
  };
  const final = () => {
    if (vista !== esta) return;
    i = -1;
    guardado.poner('visto', mio.slug);
    caja.replaceChildren();
    $('lado').replaceChildren();
    motor.limpiar();
    motor.parados = [];
    motor.fiesta = motor.ahora + 4;
    const tanda = lista.length < 9 ? [...lista, ...lista, ...lista].slice(0, 14) : lista.slice(0, 26);
    tanda.forEach((c, k) =>
      motor.lanzar({
        ...c,
        x: 0.1 + Math.random() * 0.8,
        y: 0.06 + Math.random() * 0.4,
        demora: k * 0.24,
        sale: k % 2 === 0,
        R: Math.min(motor.marco.w * 0.22, 170) * (0.7 + Math.random() * 0.5)
      })
    );
    setTimeout(
      () => {
        if (vista !== esta) return;
        motor.ambiente = true;
        poner(
          h('h1', { class: 'entra' }, tn('final', lista.length)),
          boton(tx('compartirCielo'), () => compartir('resumen'), 'compartir'),
          boton(tx('leer'), dueno, 'charla', 'dos')
        );
        $('abajo').replaceChildren(redes());
        enmarcar();
      },
      motor.quieto ? 400 : 3600
    );
  };
  await espera(800);
  if (i === 0) uno();
}

// ---------- Terraza de otro ----------
async function visita(slug) {
  repintar = () => visita(slug);
  borrador = null;
  pantalla({ clase: 'fija', hoja: [h('h1', {}, tx('subiendo'))] });
  try {
    cielo = await api.ver(slug);
  } catch (x) {
    const no = x.message.includes('NO_EXISTE');
    return pantalla({
      clase: 'fija',
      ambiente: no,
      hoja: [
        h('h1', {}, tx(no ? 'noExiste' : 'noAbrio')),
        h('p', {}, tx(no ? 'noExisteTxt' : 'noAbrioTxt')),
        no
          ? boton(
              tx('armar'),
              () => {
                limpiarUrl();
                personalizar();
              },
              'flecha'
            )
          : boton(tx('probar'), () => visita(slug), 'recargar')
      ]
    });
  }
  const abierto = ahora() >= Date.parse(cielo.abre),
    n = cielo.cantidad;
  pantalla({
    clase: 'portada fija',
    ambiente: 'calma',
    lado: [
      mio
        ? chip(tx('miTerraza'), () => {
            limpiarUrl();
            dueno();
          })
        : chip(tx('armarMia'), () => {
            limpiarUrl();
            inicio();
          })
    ],
    intro: [
      h('h1', {}, tx('dejale', { nombre: cielo.nombre })),
      h(
        'p',
        {},
        abierto
          ? `${tn('yaExploto', n)} ${tx('tarde')}`
          : `${tn('tiene', n)} ${tx('dejaleTxt', { fecha: hora(cielo.abre) })}`
      )
    ],
    abajo: [boton(tx('dejarUno'), componer, 'cohete')]
  });
  motor.vestir(cielo.estilo);
  motor.parados = cielo.cohetes;
  motor.escribir(cielo.nombre);
  motor.invita = true;
}
const limpiarUrl = () => {
  if (!DEMO) history.replaceState(null, '', '/');
};

function radio(nombre, clase, tecla, claves, valor, alElegir) {
  const g = h('div', { class: clase, role: 'radiogroup', 'aria-label': nombre });
  const elegir = (k, foco) => {
    valor = k;
    for (const b of g.children) {
      const si = b.dataset.k === k;
      b.setAttribute('aria-checked', si);
      b.tabIndex = si ? 0 : -1;
      if (si && foco) b.focus();
    }
    alElegir(k);
  };
  for (const k of claves)
    g.append(
      h('button', {
        type: 'button',
        class: tecla,
        role: 'radio',
        'data-k': k,
        'aria-label': tx(k),
        title: tx(k),
        onclick: () => elegir(k)
      })
    );
  g.onkeydown = (e) => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (d) {
      e.preventDefault();
      elegir(claves[(claves.indexOf(valor) + d + claves.length) % claves.length], true);
    }
  };
  return { g, elegir };
}
// un color de cohete en un botón o un puntito; "fiesta" son varios a la vez
function tenir(e, color) {
  e.style.setProperty('--c', COLORES[color] || COLORES.plata);
  if (color === 'fiesta') e.classList.add('fiesta');
}
function componer() {
  const anotado = guardado.leer('borrador');
  borrador ||= anotado?.slug === cielo.slug ? anotado : null;
  const c = { forma: borrador?.forma || 'corazon', color: borrador?.color || 'violeta' },
    slug = cielo.slug;
  let listo = false;
  repintar = () => {
    borrador = { ...c, mensaje: msj.value, de: de.value };
    componer();
  };
  const ver = () => {
    motor.grande = { forma: c.forma, color: c.color, de: de.value.trim() || tx('vos') };
  };
  const probar = () => {
    if (listo) {
      motor.limpiar();
      motor.lanzar({ ...c, x: 0.5, y: 0.3, dur: 0.4 });
    }
  };
  const pintar = () => {
    for (const b of formas.g.children) {
      const q = b.firstChild,
        x = q.getContext('2d');
      x.clearRect(0, 0, 140, 140);
      dibujarEstallido(
        x,
        estallido({
          x: 70,
          y: { sauce: 50, palmera: 56 }[b.dataset.k] || 70,
          R: b.dataset.k === 'anio' ? 50 : 58,
          chico: true,
          forma: b.dataset.k,
          color: c.color,
          semilla: 9
        }),
        retrato(b.dataset.k)
      );
    }
  };
  const formas = radio(tx('comoExplota'), 'opciones formas', 'tecla alta', Object.keys(FORMAS), c.forma, (k) => {
    c.forma = k;
    ver();
    probar();
  });
  for (const b of formas.g.children) b.append(h('canvas', { width: 140, height: 140 }), h('span', {}, tx(b.dataset.k)));
  const colores = radio(
    tx('color'),
    'colores muchos',
    'tapa',
    ['violeta', 'celeste', 'menta', 'naranja', 'rosa', 'fiesta', 'uva', 'azul', 'verde', 'rojo', 'plata'],
    c.color,
    (k) => {
      c.color = k;
      ver();
      pintar();
      probar();
    }
  );
  for (const b of colores.g.children) tenir(b, b.dataset.k);
  const msj = h('textarea', { id: 'mensajito', maxlength: 240, rows: 3, placeholder: tx('placeMensaje') }),
    cuantas = h('span', { class: 'chico' }, '240');
  msj.oninput = () => {
    cuantas.textContent = 240 - msj.value.length;
  };
  if (borrador) {
    msj.value = borrador.mensaje;
    msj.oninput();
  }
  const de = h('input', { id: 'de', maxlength: 24, autocomplete: 'given-name', placeholder: tx('placeDe') });
  de.value = borrador?.de ?? guardado.leer('de') ?? mio?.nombre ?? '';
  const anotar = () => guardado.poner('borrador', { slug, ...c, mensaje: msj.value, de: de.value });
  msj.addEventListener('input', anotar);
  de.oninput = () => {
    ver();
    anotar();
  };
  const err = h('p', { class: 'error', role: 'alert' }),
    btn = h('button', { class: 'btn', style: 'margin-bottom:6px' }, icono('cohete'), tx('dejarCohete'));
  pantalla({
    clase: 'fija panel',
    escena: 'cohete',
    lado: [
      chip(
        tx('volver'),
        volverA(() => visita(slug)),
        'volver'
      )
    ],
    hoja: [
      h(
        'form',
        {
          novalidate: true,
          style: 'gap:18px',
          onsubmit: async (e) => {
            e.preventDefault();
            c.mensaje = msj.value.trim();
            c.de = de.value.trim();
            if (!c.mensaje) {
              err.textContent = tx('faltaMensaje');
              return msj.focus();
            }
            if (!c.de) {
              err.textContent = tx('faltaDe');
              return de.focus();
            }
            btn.disabled = true;
            err.textContent = '';
            try {
              const r = await api.dejar(slug, c);
              guardado.poner('de', c.de);
              guardado.poner('borrador', null);
              cielo.cantidad = r.cantidad;
              cielo.cohetes = [...cielo.cohetes, { forma: c.forma, color: c.color }];
              enviado(c);
            } catch (x) {
              err.textContent = traducir(x);
              btn.disabled = false;
            }
          }
        },
        h('h1', { class: 'titular' }, tx('tuCohete', { nombre: cielo.nombre })),
        h('div', {}, h('div', { class: 'fila' }, h('label', { for: 'mensajito' }, tx('tuMensaje')), cuantas), msj),
        h('div', {}, h('label', { for: 'de' }, tx('tuNombre')), de),
        h('div', {}, h('span', { class: 'rot' }, tx('comoExplota')), formas.g),
        h('div', {}, h('span', { class: 'rot' }, tx('color')), colores.g),
        h('div', { class: 'pega' }, err, btn)
      )
    ]
  });
  conVuelta(() => visita(slug));
  motor.parados = [];
  formas.elegir(c.forma);
  colores.elegir(c.color);
  listo = true;
  probar();
}
function enviado(c) {
  repintar = () => enviado(c);
  borrador = null;
  const slug = cielo.slug,
    antes = ahora() < Date.parse(cielo.abre),
    yaTengo = mio && !DEMO;
  pantalla({
    lado: [chip(tx('volver'), () => visita(slug), 'volver')],
    hoja: [
      h('h1', {}, tx('yaEsta', { nombre: cielo.nombre })),
      h('p', {}, tx(antes ? 'noPuede' : 'yaPuede')),
      antes &&
        !yaTengo &&
        h(
          'section',
          { class: 'sub' },
          h('h2', {}, tx('ahoraVos')),
          boton(
            tx(c.de.length <= 11 ? 'armarDe' : 'armar', { nombre: c.de }),
            () => {
              limpiarUrl();
              personalizar({ nombre: c.de });
            },
            'flecha'
          )
        ),
      yaTengo &&
        boton(
          tx('irMia'),
          () => {
            limpiarUrl();
            dueno();
          },
          'flecha'
        ),
      boton(tx('dejarOtro'), componer, 'cohete', 'dos')
    ],
    abajo: firma()
  });
  motor.parados = cielo.cohetes;
  motor.escribir(cielo.nombre);
  motor.lanzar({ ...c, y: 0.16 });
}

// ---------- Arranque ----------
let demoEn = 'inicio';
function marcarDemo() {
  $('demo').replaceChildren(
    h('summary', {}, tx('vistaPrevia')),
    h('p', {}, tx('soloVos')),
    ...['inicio', 'dueno', 'amigo', 'medianoche'].map((k, i) =>
      h('button', { type: 'button', 'data-demo': k, 'aria-pressed': String(k === demoEn) }, tx('demo')[i])
    )
  );
}
$('marca').onclick = () => {
  limpiarUrl();
  inicio();
};
addEventListener('visibilitychange', () => {
  if (!document.hidden && !$('hoja').open && document.body.classList.contains('pagina') && mio && scrollY < 40) dueno();
});
if (DEMO) {
  const antes = Date.parse('2027-01-01T03:00:00Z'),
    barra = $('demo');
  barra.hidden = false;
  document.documentElement.classList.add('condemo');
  barra.onclick = (e) => {
    const q = e.target.dataset.demo;
    if (!q) return;
    demoEn = q;
    marcarDemo();
    barra.open = false;
    desfase = 0;
    if (!prueba.cielo.cohetes.length) prueba.cielo.cohetes = ejemplo();
    const yo = { slug: prueba.cielo.slug, codigo: prueba.cielo.codigo, nombre: prueba.cielo.nombre };
    if (q === 'inicio') {
      mio = null;
      inicio();
    } else if (q === 'amigo') {
      mio = null;
      visita(yo.slug);
    } else {
      mio = yo;
      if (q === 'medianoche') desfase = antes - Date.now() + 1000;
      dueno();
    }
  };
}
usarIdioma(guardado.leer('idioma'));
setTimeout(() => motor.sinMundo(), 9000);
const pedido = !DEMO && location.pathname.match(/^\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/i)?.[1].toLowerCase();
// "Seguí en tu celular" y "Abrir en Chrome" llegan con la llave puesta: se usa y se borra de la barra
const llaveDeEntrada = location.hash.match(/^#k=([a-z0-9]{16})$/)?.[1];
if (llaveDeEntrada && !DEMO) {
  entrarConLlave(llaveDeEntrada); // la llave sale de la dirección recién cuando el servidor contestó
} else if (pedido && mio?.slug === pedido) dueno();
else if (pedido) visita(pedido.slice(0, 40));
else if (mio && !DEMO) dueno();
else inicio();
