const DEMO = !window.ENCENDEME.url;
let desfase = 0; // diferencia entre el reloj del servidor y el del teléfono
const ahora = () => Date.now() + desfase;

const guardado = {
  leer(k) {
    try {
      return JSON.parse(localStorage.getItem('encendeme:' + k));
    } catch {
      return null;
    }
  },
  poner(k, v) {
    try {
      v == null ? localStorage.removeItem('encendeme:' + k) : localStorage.setItem('encendeme:' + k, JSON.stringify(v));
    } catch {
      /* navegador sin memoria */
    }
  }
};

// La página antes se llamaba Mecha: pasa lo guardado al nombre nuevo para que nadie pierda su terraza
try {
  for (const k of Object.keys(localStorage))
    if (k.startsWith('mecha:')) {
      const nueva = k.replace('mecha:', 'encendeme:');
      if (localStorage.getItem(nueva) == null) localStorage.setItem(nueva, localStorage.getItem(k));
      localStorage.removeItem(k);
    }
} catch {
  /* navegador sin memoria */
}

async function rpc(fn, datos) {
  const corte = new AbortController(),
    reloj = setTimeout(() => corte.abort(), 25000);
  let r, txt;
  try {
    r = await fetch(`${window.ENCENDEME.url}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      signal: corte.signal,
      headers: { apikey: window.ENCENDEME.anon, 'Content-Type': 'application/json' },
      body: JSON.stringify(datos)
    });
    txt = await r.text(); // acá adentro: la conexión también se puede cortar a mitad de la respuesta
  } catch {
    throw new Error('RED');
  } finally {
    clearTimeout(reloj);
  }
  let j = null;
  try {
    j = JSON.parse(txt);
  } catch {
    /* sin cuerpo */
  }
  if (!r.ok) throw new Error(j?.message || 'RED');
  if (j?.ahora) desfase = Date.parse(j.ahora) - Date.now();
  return j;
}

// Una pestaña que quedó abierta con la versión anterior todavía puede mandar "huella", que ahora es "luna"
const alDia = (r) => {
  r?.cohetes?.forEach((c) => {
    if (c.forma === 'huella') c.forma = 'luna';
  });
  return r;
};
const real = {
  crear: (nombre, estilo) =>
    rpc('crear_cielo', {
      p_nombre: nombre,
      p_estilo: estilo,
      p_zona: Intl.DateTimeFormat().resolvedOptions().timeZone || ''
    }),
  ver: async (slug) => {
    const r = await rpc('ver_cielo', { p_slug: slug });
    if (!r) throw new Error('NO_EXISTE');
    return alDia(r);
  },
  dejar: (slug, c) =>
    rpc('dejar_cohete', { p_slug: slug, p_de: c.de, p_mensaje: c.mensaje, p_forma: c.forma, p_color: c.color }),
  mio: async (codigo) => alDia(await rpc('mi_cielo', { p_codigo: codigo })),
  vestir: (codigo, estilo) => rpc('vestir_cielo', { p_codigo: codigo, p_estilo: estilo }),
  borrarCohete: (codigo, id) => rpc('borrar_cohete', { p_codigo: codigo, p_id: id }),
  borrarCielo: (codigo) => rpc('borrar_cielo', { p_codigo: codigo })
};

// --- modo prueba: mismo comportamiento, sin servidor ---
const ejemplo = () =>
  [
    ['Caro', 'Que el 2027 te agarre viajando. Y si es conmigo, mejor.', 'corazon', 'naranja'],
    ['Nico', 'Gracias por bancarme todo el año, hermano. Te debo un asado.', 'flor', 'celeste'],
    ['La Tana', 'Te deseo menos lunes y más viernes.', 'sauce', 'plata'],
    ['Mamá', 'Estoy orgullosa de vos. Comé bien y abrigate, aunque sea enero.', 'estrella', 'menta'],
    ['Fede', 'El año que viene la rompemos. Ya vas a ver.', 'anillo', 'violeta'],
    ['Juli', 'Que este año nos veamos más seguido, aunque sea para un mate.', 'luna', 'celeste']
  ].map(([de, mensaje, forma, color], i) => ({ id: i + 1, de, mensaje, forma, color }));
const prueba = {
  cielo: alDia(guardado.leer('demo2')) || {
    slug: 'leni-ejem',
    codigo: 'demo1234demo1234',
    nombre: 'Leni',
    abre: '2027-01-01T03:00:00Z',
    cohetes: ejemplo()
  },
  fijar() {
    guardado.poner('demo2', this.cielo);
  },
  publico() {
    const c = this.cielo;
    return {
      slug: c.slug,
      nombre: c.nombre,
      abre: c.abre,
      estilo: c.estilo,
      cantidad: c.cohetes.length,
      cohetes: c.cohetes.map(({ forma, color }) => ({ forma, color }))
    };
  },
  async crear(nombre, estilo) {
    this.cielo = {
      slug:
        nombre
          .toLowerCase()
          .normalize('NFD')
          .replace(/[^a-z0-9]+/g, '')
          .slice(0, 16) + '-demo',
      codigo: 'demo1234demo1234',
      nombre,
      estilo,
      abre: '2027-01-01T03:00:00Z',
      cohetes: []
    };
    this.fijar();
    return this.cielo;
  },
  async ver() {
    return this.publico();
  },
  async dejar(slug, c) {
    this.cielo.cohetes.push({ id: Date.now(), ...c });
    this.fijar();
    return { cantidad: this.cielo.cohetes.length };
  },
  async mio() {
    const a = ahora() >= Date.parse(this.cielo.abre);
    return {
      ...this.cielo,
      cantidad: this.cielo.cohetes.length,
      cohetes: this.cielo.cohetes.map((c) => ({ ...c, mensaje: a ? c.mensaje : null }))
    };
  },
  async vestir(_, estilo) {
    this.cielo.estilo = estilo;
    this.fijar();
  },
  async borrarCohete(_, id) {
    this.cielo.cohetes = this.cielo.cohetes.filter((c) => c.id !== id);
    this.fijar();
  },
  async borrarCielo() {
    guardado.poner('demo2', null);
    this.cielo.cohetes = [];
  }
};
const api = DEMO ? prueba : real;
