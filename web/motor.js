// Motor de cohetes: cielo, terraza y explosiones. Todo se calcula en función del
// tiempo (sin estado por partícula), así la misma cuenta sirve para animar y para
// dibujar la imagen de historias.
const COLORES = {
  plata: '#EEF2F8',
  celeste: '#7CCBFF',
  menta: '#74F0C4',
  violeta: '#B197FF',
  naranja: '#FF6B35'
};
const FORMAS = {
  flor: 'Flor',
  sauce: 'Sauce',
  corazon: 'Corazón',
  anillo: 'Anillo',
  estrella: 'Estrella',
  huella: 'Huella'
};
const FIGURAS = new Set(['corazon', 'estrella', 'huella']);
const TAU = Math.PI * 2;

const azar = (semilla) => () => {
  semilla = (semilla + 0x6d2b79f5) | 0;
  let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

function puntos(forma, semilla) {
  const r = azar(semilla),
    p = [];
  const contorno = (n, f) => {
    for (let i = 0; i < n; i++) {
      const [x, y] = f(i / n);
      p.push([x + (r() - 0.5) * 0.03, y + (r() - 0.5) * 0.03]);
    }
  };
  if (forma === 'corazon') {
    contorno(80, (u) => {
      const a = u * TAU;
      return [
        Math.sin(a) ** 3 * 0.95,
        -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 17
      ];
    });
  } else if (forma === 'estrella') {
    const v = Array.from({ length: 11 }, (_, i) => {
      const a = -Math.PI / 2 + (i * Math.PI) / 5,
        d = i % 2 ? 0.42 : 1;
      return [Math.cos(a) * d, Math.sin(a) * d];
    });
    contorno(90, (u) => {
      const k = u * 10,
        i = Math.floor(k),
        f = k - i;
      return [v[i][0] + (v[i + 1][0] - v[i][0]) * f, v[i][1] + (v[i + 1][1] - v[i][1]) * f];
    });
  } else if (forma === 'huella') {
    for (const [cx, cy, rx, ry, n] of [
      [-0.72, -0.2, 0.19, 0.25, 15],
      [-0.27, -0.66, 0.2, 0.27, 16],
      [0.27, -0.66, 0.2, 0.27, 16],
      [0.72, -0.2, 0.19, 0.25, 15]
    ])
      contorno(n, (u) => [cx + Math.cos(u * TAU) * rx, cy + Math.sin(u * TAU) * ry]);
    contorno(40, (u) => {
      const a = u * TAU,
        b = 1 + 0.16 * Math.cos(3 * a + (Math.PI / 2) * 3);
      return [Math.cos(a) * 0.5 * b, 0.42 + Math.sin(a) * 0.4 * b];
    });
  } else if (forma === 'anillo') {
    const g = (r() - 0.5) * 0.7,
      c = Math.cos(g),
      s = Math.sin(g);
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * TAU,
        x = Math.cos(a),
        y = Math.sin(a) * 0.42;
      p.push([x * c - y * s, x * s + y * c]);
    }
    for (let i = 0; i < 26; i++) {
      const a = r() * TAU,
        d = 0.34 * Math.sqrt(r());
      p.push([Math.cos(a) * d, Math.sin(a) * d]);
    }
  } else {
    const n = forma === 'sauce' ? 64 : 120;
    for (let i = 0; i < n; i++) {
      const z = r() * 2 - 1,
        a = r() * TAU,
        q = Math.sqrt(1 - z * z),
        d = forma === 'sauce' ? 0.72 + r() * 0.28 : 0.86 + r() * 0.14;
      p.push([Math.cos(a) * q * d, z * d]);
    }
    if (forma === 'flor')
      for (let i = 0; i < 46; i++) {
        const a = r() * TAU,
          d = 0.3 + r() * 0.28;
        p.push([Math.cos(a) * d, Math.sin(a) * d]);
      }
  }
  if (FIGURAS.has(forma)) {
    const n = p.length;
    for (let i = 0; i < n; i += 2) {
      const d = 0.8 + r() * 0.16;
      p.push([p[i][0] * d, p[i][1] * d]);
    }
  }
  return p;
}

const vida = (forma) => (forma === 'sauce' ? 3.8 : FIGURAS.has(forma) ? 3.2 : 2.6);

function dibujarEstallido(ctx, b, t) {
  const total = vida(b.forma);
  if (t <= 0 || t >= total) return;
  const fig = FIGURAS.has(b.forma),
    sauce = b.forma === 'sauce',
    R = b.R;
  const donde = (p, tt) => {
    tt = Math.max(0, tt);
    const e = 1 - Math.exp(-(sauce ? 2.1 : 3.4) * tt);
    const g = sauce ? 0.13 * tt * tt : fig ? 0.07 * Math.max(0, tt - 1.3) ** 2 : 0.07 * tt * tt;
    return [b.x + p[0] * R * e, b.y + (p[1] * e + g) * R];
  };
  const quieto = fig ? 1.8 : 1;
  const alfa = (b.tenue || 1) * (t < quieto ? 1 : Math.max(0, 1 - (t - quieto) / (total - quieto)));
  const cola = sauce ? 0.6 : fig ? 0.22 : 0.34;
  const u = Math.max(1, R / 95);
  ctx.save();
  ctx.lineCap = 'round';
  if (t < 0.35) {
    const f = 1 - t / 0.35,
      h = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, R * 0.9);
    h.addColorStop(0, '#fff');
    h.addColorStop(0.12, b.hex);
    h.addColorStop(1, b.hex + '00');
    ctx.globalAlpha = f * 0.75 * (b.tenue || 1);
    ctx.fillStyle = h;
    ctx.beginPath();
    ctx.arc(b.x, b.y, R * 0.9, 0, TAU);
    ctx.fill();
  }
  for (let grupo = 0; grupo < 2; grupo++) {
    const titila = t > quieto ? 0.55 + 0.45 * Math.sin(t * 26 + grupo * 3) : 1;
    const largo = new Path2D(),
      corto = new Path2D();
    for (let i = grupo; i < b.pts.length; i += 2) {
      const p = b.pts[i],
        a = donde(p, t),
        m = donde(p, t - cola * 0.35),
        z = donde(p, t - cola);
      largo.moveTo(z[0], z[1]);
      largo.lineTo(m[0], m[1]);
      largo.lineTo(a[0], a[1]);
      corto.moveTo(m[0], m[1]);
      corto.lineTo(a[0], a[1] + 0.01);
    }
    ctx.strokeStyle = b.hex;
    ctx.globalAlpha = alfa * 0.13;
    ctx.lineWidth = 9 * u;
    ctx.stroke(corto);
    ctx.globalAlpha = alfa * 0.55;
    ctx.lineWidth = 1.5 * u;
    ctx.stroke(largo);
    ctx.globalAlpha = alfa * titila;
    ctx.lineWidth = (fig ? 3.2 : 2.3) * u;
    ctx.stroke(corto);
    ctx.strokeStyle = '#fff';
    ctx.globalAlpha = alfa * titila * Math.max(0.25, 1 - t * 0.8);
    ctx.lineWidth = 1.1 * u;
    ctx.stroke(corto);
  }
  ctx.restore();
}

const estallido = (o) => {
  const semilla = o.semilla ?? (Math.random() * 1e9) | 0;
  return { ...o, hex: COLORES[o.color] || COLORES.plata, pts: puntos(o.forma, semilla) };
};

// Una cañita parada en su botella. (x, y) es el punto de apoyo sobre la pared.
function dibujarCohete(ctx, x, y, e, color, prendido, t = 0) {
  const hex = COLORES[color] || COLORES.plata;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(e, e);
  ctx.strokeStyle = '#8d8576';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -4);
  ctx.lineTo(0, -44);
  ctx.stroke();
  ctx.fillStyle = hex;
  ctx.fillRect(-4.5, -58, 9, 23);
  ctx.fillStyle = 'rgba(8,10,14,.32)';
  ctx.fillRect(1.2, -58, 3.3, 23);
  ctx.fillStyle = 'rgba(255,255,255,.9)';
  ctx.fillRect(-4.5, -49, 9, 3.4);
  ctx.fillStyle = '#F6F7F9';
  ctx.beginPath();
  ctx.moveTo(-6.5, -58);
  ctx.lineTo(0, -70);
  ctx.lineTo(6.5, -58);
  ctx.fill();
  ctx.strokeStyle = '#d6d9df';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-3, -35);
  ctx.quadraticCurveTo(-8, -31, -6, -26);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-3, -30);
  ctx.lineTo(-3, -22);
  ctx.quadraticCurveTo(-8, -18, -8, -13);
  ctx.lineTo(-8, 0);
  ctx.lineTo(8, 0);
  ctx.lineTo(8, -13);
  ctx.quadraticCurveTo(8, -18, 3, -22);
  ctx.lineTo(3, -30);
  ctx.closePath();
  ctx.fillStyle = 'rgba(178,200,214,.42)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(226,238,246,.75)';
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  ctx.fillRect(-5.6, -12, 1.5, 8);
  if (prendido) {
    const f = 5 + Math.sin(t * 31) * 1.6;
    const h = ctx.createRadialGradient(-6, -26, 0, -6, -26, f * 2.4);
    h.addColorStop(0, '#fff');
    h.addColorStop(0.35, hex);
    h.addColorStop(1, hex + '00');
    ctx.fillStyle = h;
    ctx.beginPath();
    ctx.arc(-6, -26, f * 2.4, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function dibujarCielo(ctx, W, H, e = 1, r = azar(2027)) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#060A1A');
  g.addColorStop(0.45, '#0F1C40');
  g.addColorStop(0.8, '#16295A');
  g.addColorStop(1, '#0E1A3B');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const n = Math.min(260, (W * H) / (4300 * e * e));
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = `rgba(226,236,255,${0.12 + r() * r() * 0.8})`;
    const s = (r() < 0.08 ? 1.35 : 0.7) * e;
    ctx.beginPath();
    ctx.arc(r() * W, r() * H * 0.72, s, 0, TAU);
    ctx.fill();
  }
}
// Resplandor y luna, ubicados según dónde quedó la terraza
function dibujarLuz(ctx, m, luna = true) {
  const x = m.x + m.w / 2,
    y = m.y + m.h * 0.52,
    R = Math.max(m.w, m.h) * 0.72,
    g = ctx.createRadialGradient(x, y, 0, x, y, R);
  g.addColorStop(0, 'rgba(98,146,232,.42)');
  g.addColorStop(0.45, 'rgba(70,112,200,.2)');
  g.addColorStop(1, 'rgba(60,100,190,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - R, y - R, R * 2, R * 2);
  if (!luna) return;
  const k = Math.max(15, Math.min(m.w * 0.052, m.h * 0.075, 40)),
    lx = m.x + m.w / 2 + Math.min(m.w * 0.39, m.h * 0.62),
    ly = m.y + Math.max(k * 1.5, m.h * 0.13),
    h = ctx.createRadialGradient(lx, ly, k * 0.8, lx, ly, k * 4.5);
  h.addColorStop(0, 'rgba(190,214,255,.4)');
  h.addColorStop(1, 'rgba(190,214,255,0)');
  ctx.fillStyle = h;
  ctx.beginPath();
  ctx.arc(lx, ly, k * 4.5, 0, TAU);
  ctx.fill();
  const c = ctx.createRadialGradient(lx - k * 0.35, ly - k * 0.35, k * 0.2, lx, ly, k * 1.05);
  c.addColorStop(0, '#fff');
  c.addColorStop(0.7, '#E3ECFD');
  c.addColorStop(1, '#B4C8EC');
  ctx.fillStyle = c;
  ctx.beginPath();
  ctx.arc(lx, ly, k, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(150,175,220,.35)';
  for (const [a, b, d] of [
    [-0.3, 0.1, 0.2],
    [0.25, -0.3, 0.14],
    [0.2, 0.35, 0.17],
    [-0.1, -0.45, 0.1]
  ]) {
    ctx.beginPath();
    ctx.arc(lx + a * k, ly + b * k, d * k, 0, TAU);
    ctx.fill();
  }
}
// Cielo, estrellas y edificios planos (sin 3D). base = altura donde apoya la terraza.
function dibujarCiudad(ctx, W, H, base, e = 1) {
  const r = azar(2027);
  const g = ctx.createLinearGradient(0, 0, 0, base);
  g.addColorStop(0, '#05060A');
  g.addColorStop(0.6, '#0C0F17');
  g.addColorStop(1, '#232834');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const n = Math.min(170, (W * base) / (4200 * e * e));
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.15 + r() * 0.6})`;
    const s = (r() < 0.12 ? 1.9 : 1.1) * e;
    ctx.fillRect(r() * W, r() * base * 0.8, s, s);
  }
  const fila = (color, minimo, extra, ancho, ventanas) => {
    let x = -20 * e * r();
    while (x < W) {
      const w = (ancho + r() * ancho) * e,
        h = (minimo + r() * extra) * e,
        y = base - h;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w + 1, h);
      const que = r();
      if (que < 0.34) {
        // tanque de agua
        const tw = Math.min(w * 0.5, 20 * e),
          tx = x + w * 0.3;
        ctx.fillRect(tx, y - 17 * e, tw, 12 * e);
        ctx.fillRect(tx + 2 * e, y - 6 * e, 2 * e, 7 * e);
        ctx.fillRect(tx + tw - 4 * e, y - 6 * e, 2 * e, 7 * e);
        ctx.fillRect(tx + tw * 0.2, y - 20 * e, tw * 0.6, 4 * e);
      } else if (que < 0.7) {
        // antena
        const ax = x + w * (0.25 + r() * 0.5);
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.5 * e;
        ctx.beginPath();
        ctx.moveTo(ax, y);
        ctx.lineTo(ax, y - 25 * e);
        for (const k of [24, 20, 16]) {
          ctx.moveTo(ax - (k - 11) * 0.6 * e, y - k * e);
          ctx.lineTo(ax + (k - 11) * 0.6 * e, y - k * e);
        }
        ctx.stroke();
      }
      if (ventanas)
        for (let vy = y + 9 * e; vy < base - 8 * e; vy += 13 * e)
          for (let vx = x + 7 * e; vx < x + w - 9 * e; vx += 11 * e)
            if (r() < 0.17) {
              ctx.fillStyle = `rgba(222,232,248,${0.25 + r() * 0.5})`;
              ctx.fillRect(vx, vy, 4 * e, 6 * e);
            }
      x += w + (r() < 0.3 ? 5 * e : 0);
    }
  };
  fila('#1B202B', 44, 62, 26, false);
  // el Obelisco, a lo lejos
  const ox = W * 0.78,
    oh = 142 * e;
  ctx.fillStyle = '#262C39';
  ctx.beginPath();
  ctx.moveTo(ox - 8 * e, base);
  ctx.lineTo(ox - 5.5 * e, base - oh);
  ctx.lineTo(ox, base - oh - 10 * e);
  ctx.lineTo(ox + 5.5 * e, base - oh);
  ctx.lineTo(ox + 8 * e, base);
  ctx.fill();
  fila('#11141C', 22, 48, 40, true);
}

// Una letra convertida en chispas: puntos en unidades de "tamaño de letra", centrados.
const letras = new Map();
function chispasDe(ch) {
  if (letras.has(ch)) return letras.get(ch);
  const q = document.createElement('canvas');
  q.width = q.height = 200;
  const x = q.getContext('2d', { willReadFrequently: true }),
    r = azar(ch.codePointAt(0)),
    pts = [];
  x.font = '100px Dela, Hanken, sans-serif';
  x.textAlign = 'center';
  x.fillText(ch, 100, 136);
  const ancho = x.measureText(ch).width / 100,
    d = x.getImageData(0, 0, 200, 200).data;
  for (let j = 0, y = 2; y < 200; y += 6, j++)
    for (let i = 2 + (j % 2) * 3; i < 200; i += 6)
      if (d[(y * 200 + i) * 4 + 3] > 130)
        pts.push([(i - 100 + (r() - 0.5) * 1.6) / 100, (y - 100 + (r() - 0.5) * 1.6) / 100]);
  const l = { ancho: ancho || 0.35, pts };
  letras.set(ch, l);
  return l;
}
const TINTAS = ['plata', 'menta', 'celeste', 'violeta'];

const ESTILO = {
  lugar: 'edificio',
  fachada: 'blanco',
  cartel: 'blanco',
  luces: 'lamparitas',
  perro: 'manchas',
  gato: 'gris',
  piso: 'baldosas',
  fondo: 'ciudad'
};

class Motor {
  constructor(canvas) {
    this.c = canvas;
    this.ctx = canvas.getContext('2d');
    this.ahora = performance.now() / 1000;
    this.parados = [];
    this.vuelos = [];
    this.estallidos = [];
    this.nombre = [];
    this.cayendo = [];
    this.texto = '';
    this.modo = 'espera'; // 'espera' mientras baja el 3D, después '3d', o '2d' si el equipo no puede
    this.escena = 'cartel'; // 'cartel', 'cohete' (uno en primer plano) o 'show'
    this.estilo = { ...ESTILO };
    this.grande = null;
    this.fiesta = 0;
    this.total = 0;
    this.invita = false; // invita: marca en el piso el lugar del próximo
    this.lento = false;
    this.marco = { x: 0, y: 60, w: 300, h: 300 }; // parte de la pantalla que queda libre para la terraza
    this.ambiente = false;
    this.prendidos = false;
    this.proximo = 0;
    this.alEstallar = null;
    this.quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.fondo = document.createElement('canvas');
    this.ro = new ResizeObserver(() => this.medir());
    this.ro.observe(canvas);
    this.medir();
    const paso = (ms) => {
      if (!this.pausa) this.cuadro(ms / 1000);
      requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  }
  conMundo(m) {
    this.mundo = m;
    this.modo = '3d';
    this.nombre = [];
    this.cayendo = [];
    this.medir();
    m.vestir(this.estilo);
    m.cartel(this.texto, 0.12);
    m.lienzo.classList.add('ya');
  }
  vestir(e) {
    this.estilo = { ...ESTILO, ...(e || {}) };
    this.mundo?.vestir(this.estilo);
  }
  sinMundo() {
    if (this.modo !== 'espera') return;
    this.modo = '2d';
    const n = this.texto;
    this.medir();
    this.texto = '';
    this.escribir(n, 0.1);
  }
  enmarcar(m) {
    const cambio = Math.abs(m.y + m.h - this.marco.y - this.marco.h) > 1;
    this.marco = m;
    if (cambio && this.modo === '2d') this.medir();
  }
  get base() {
    return this.marco.y + this.marco.h;
  }
  medir() {
    const k = Math.min(this.lento ? 1.25 : 2, devicePixelRatio || 1),
      W = this.c.clientWidth,
      H = this.c.clientHeight;
    if (!W || !H) return;
    this.W = W;
    this.H = H;
    this.k = k;
    for (const q of [this.c, this.fondo]) {
      q.width = W * k;
      q.height = H * k;
    }
    const f = this.fondo.getContext('2d');
    f.scale(k, k);
    if (this.modo === '2d') {
      f.fillStyle = '#10131B';
      f.fillRect(0, 0, W, H);
      dibujarCiudad(f, W, this.base, this.base, 1);
    } else dibujarCielo(f, W, H);
  }
  lugares() {
    const w = Math.min(this.marco.w, 900),
      max = Math.min(this.parados.length, Math.floor((w - 24) / 21)),
      paso = Math.min(46, (w - 32) / Math.max(1, max));
    const x0 = this.marco.x + this.marco.w / 2 - (paso * (max - 1)) / 2;
    return this.parados.slice(-max).map((c, i) => ({ ...c, x: x0 + i * paso }));
  }
  // x, y van de 0 a 1 dentro del marco; px, py son píxeles de pantalla
  lanzar(o = {}) {
    const m = this.marco,
      claves = Object.keys(FORMAS),
      cols = Object.keys(COLORES);
    const R =
      o.R || Math.min(m.w * 0.27, m.h * 0.3, 200) * (this.ambiente && !o.forma ? 0.55 + Math.random() * 0.4 : 1);
    const b = estallido({
      forma: o.forma || claves[(Math.random() * claves.length) | 0],
      color: o.color || cols[(Math.random() * cols.length) | 0],
      R,
      x: o.px ?? m.x + (o.x ?? 0.5) * m.w,
      y: o.py ?? Math.max(R * 0.9, m.y + (o.y ?? 0.4) * m.h),
      semilla: o.semilla,
      tenue: o.tenue
    });
    this.vuelos.push({
      b,
      x0: o.x0 ?? b.x + (Math.random() - 0.5) * 60,
      t0: this.ahora + (o.demora || 0),
      dur: this.quieto ? 0.01 : o.dur || 1,
      fin: o.fin,
      sale: o.sale,
      lugar: o.lugar
    });
  }
  limpiar() {
    this.vuelos = [];
    this.estallidos = [];
  }
  // Escribe un nombre con chispas. Las letras que ya estaban se quedan; las nuevas suben y explotan.
  escribir(texto, golpe = 0.05) {
    if (texto === this.texto) return;
    this.texto = texto;
    if (this.modo !== '2d') {
      this.mundo?.cartel(texto, golpe);
      return;
    }
    const nuevas = [...texto],
      viejas = this.nombre;
    let k = 0;
    while (k < nuevas.length && k < viejas.length && viejas[k].ch === nuevas[k]) k++;
    this.soltar(viejas.slice(k));
    this.nombre = viejas
      .slice(0, k)
      .concat(
        nuevas
          .slice(k)
          .map((ch, i) => ({ ch, hex: COLORES[TINTAS[(k + i) % TINTAS.length]], t0: this.ahora + i * golpe }))
      );
  }
  soltar(cuales = this.nombre) {
    if (this.modo !== '2d') return;
    for (const l of cuales) if (l.x != null) this.cayendo.push({ ...l, fin: this.ahora });
    if (cuales === this.nombre) this.nombre = [];
  }
  ubicar() {
    // reparte las letras en uno o dos renglones dentro del hueco libre
    const arriba = this.marco.y + 8,
      abajo = this.base - (this.parados.length ? 84 : 30),
      L = this.nombre,
      alto = Math.max(60, abajo - arriba);
    let filas = [L];
    const medio = L.map((l, i) => (l.ch === ' ' ? i : -1))
      .filter((i) => i > 0)
      .sort((a, b) => Math.abs(a - L.length / 2) - Math.abs(b - L.length / 2))[0];
    if (medio && L.length > 9 && this.marco.w < 900) filas = [L.slice(0, medio), L.slice(medio + 1)];
    const ancho = (f) => f.reduce((s, l) => s + chispasDe(l.ch).ancho, 0);
    const px = Math.min((this.marco.w * 0.88) / Math.max(1.2, ...filas.map(ancho)), alto / (filas.length * 1.02), 190);
    filas.forEach((f, n) => {
      let x = this.marco.x + this.marco.w / 2 - (ancho(f) * px) / 2;
      const y = (arriba + abajo) / 2 + (n - (filas.length - 1) / 2) * px * 0.98;
      for (const l of f) {
        const w = chispasDe(l.ch).ancho * px,
          X = x + w / 2;
        x += w;
        l.x = l.x == null || this.quieto ? X : l.x + (X - l.x) * 0.2;
        l.y = l.y == null || this.quieto ? y : l.y + (y - l.y) * 0.2;
        l.px = l.px == null || this.quieto ? px : l.px + (px - l.px) * 0.2;
      }
    });
  }
  dibujarLetra(ctx, l, t) {
    let s = t - l.t0,
      alfa = 1,
      cae = 0;
    const vuelo = this.quieto ? 0 : 0.32;
    if (l.fin != null) {
      cae = t - l.fin;
      alfa = 1 - cae / 0.8;
      if (alfa <= 0 || this.quieto) return false;
    }
    if (s < 0) return true;
    if (s < vuelo) {
      const p = s / vuelo,
        y = this.base + (l.y - this.base) * (1 - (1 - p) ** 2),
        z = Math.min(this.base, y + 46 * (1 - p) + 8);
      ctx.globalAlpha = alfa;
      ctx.strokeStyle = l.hex;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(l.x, z);
      ctx.lineTo(l.x, y);
      ctx.stroke();
      return true;
    }
    s -= vuelo;
    const e = this.quieto ? 1 : 1 - Math.exp(-6 * s) * Math.cos(s * 7),
      pts = chispasDe(l.ch).pts,
      u = l.px / 100;
    if (s < 0.3 && !this.quieto) {
      const g = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.px * 0.8);
      g.addColorStop(0, '#fff');
      g.addColorStop(0.2, l.hex);
      g.addColorStop(1, l.hex + '00');
      ctx.globalAlpha = (1 - s / 0.3) * 0.7 * alfa;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(l.x, l.y, l.px * 0.8, 0, TAU);
      ctx.fill();
    }
    for (let g = 0; g < 3; g++) {
      const c = new Path2D();
      for (let i = g; i < pts.length; i += 3) {
        const x = l.x + pts[i][0] * l.px * (e + cae * 0.5),
          y = l.y + pts[i][1] * l.px * (e + cae * 0.5) + cae * cae * 150 * (1 + (i % 5) * 0.2);
        c.moveTo(x, y);
        c.lineTo(x, y + 0.01 + cae * 14);
      }
      const brillo = this.quieto ? 1 : 0.8 + 0.2 * Math.sin(t * 5 + g * 2.1 + l.x);
      ctx.strokeStyle = l.hex;
      ctx.globalAlpha = alfa * 0.16;
      ctx.lineWidth = 9 * u;
      ctx.stroke(c);
      ctx.globalAlpha = alfa * brillo;
      ctx.lineWidth = Math.max(1.3, 4 * u);
      ctx.stroke(c);
      ctx.strokeStyle = '#fff';
      ctx.globalAlpha = alfa * brillo * 0.85;
      ctx.lineWidth = Math.max(0.7, 1.9 * u);
      ctx.stroke(c);
    }
    return true;
  }
  cuadro(t) {
    this.ahora = t;
    const { ctx, W, H, k } = this;
    if (!W || document.hidden) return;
    if (this.tapado?.()) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(this.fondo, 0, 0);
    ctx.setTransform(k, 0, 0, k, 0, 0);
    if (this.mundo) {
      const a = this.luzEn,
        b = this.marco;
      this.luzEn = a ? Object.fromEntries(Object.keys(b).map((q) => [q, a[q] + (b[q] - a[q]) * 0.14])) : { ...b };
      dibujarLuz(ctx, this.luzEn);
    }
    if (this.ambiente && !this.quieto && t > this.proximo) {
      this.proximo = t + (this.ambiente === 'calma' ? 2.8 + Math.random() * 2 : 1.1 + Math.random() * 1.1);
      this.lanzar({ x: 0.1 + Math.random() * 0.8, y: 0.02 + Math.random() * 0.36, tenue: 0.8 });
    }
    this.estallidos = this.estallidos.filter((b) => t - b.t0 < vida(b.forma) + (this.quieto ? 3 : 0));
    for (const b of this.estallidos) dibujarEstallido(ctx, b, this.quieto ? 0.9 : t - b.t0);
    const llegaron = [],
      base = this.base;
    this.vuelos = this.vuelos.filter((v) => {
      const p = (t - v.t0) / v.dur;
      if (p < 0) return true;
      if (!v.salio) {
        v.salio = 1;
        if (v.sale) this.mundo?.despegar(v.b.hex, v.lugar, v.b.forma);
      }
      if (p >= 1) {
        v.b.t0 = t;
        this.estallidos.push(v.b);
        llegaron.push(v);
        return false;
      }
      const en = (q) => {
        const e = 1 - (1 - q) ** 2.2;
        return [v.x0 + (v.b.x - v.x0) * e + Math.sin(q * 14) * 2, base - 20 + (v.b.y - base + 20) * e];
      };
      const a = en(p),
        z = en(Math.max(0, p - 0.16)),
        g = ctx.createLinearGradient(z[0], z[1], a[0], a[1]);
      g.addColorStop(0, v.b.hex + '00');
      g.addColorStop(1, v.b.hex);
      ctx.strokeStyle = g;
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(z[0], z[1]);
      ctx.lineTo(a[0], a[1]);
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(a[0], a[1], 2.4, 0, TAU);
      ctx.fill();
      return true;
    });
    for (const v of llegaron) {
      this.mundo?.destello(v.b);
      this.alEstallar?.(v.b);
      v.fin?.();
    } // afuera del filtro: fin() puede lanzar otro
    if (this.mundo) {
      this.mundo.cuadro(t, W, H, this.marco);
      return;
    }
    if (this.modo === 'espera') return;
    if (this.escena === 'cartel' && (this.nombre.length || this.cayendo.length)) {
      ctx.lineCap = 'round';
      this.ubicar();
      this.cayendo = this.cayendo.filter((l) => this.dibujarLetra(ctx, l, t));
      for (const l of this.nombre) this.dibujarLetra(ctx, l, t);
      ctx.globalAlpha = 1;
    }
    this.lugares().forEach((c, i) =>
      dibujarCohete(ctx, c.x, base + 1, W > 700 ? 1.15 : 0.98, c.color, this.prendidos, this.quieto ? 0 : t + i)
    );
  }
}

// ---- Imagen vertical para historias (1080 x 1920) ----
function renglones(ctx, texto, ancho) {
  const salida = [];
  let r = '';
  for (const p of texto.split(' ')) {
    const q = r ? r + ' ' + p : p;
    if (r && ctx.measureText(q).width > ancho) {
      salida.push(r);
      r = p;
    } else r = q;
  }
  return salida.concat(r);
}
function dibujarHistoria(canvas, { nombre, modo, cohetes = [], cantidad = 0, link = '' }, motor) {
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d'),
    resumen = modo === 'resumen',
    fin = 1920,
    piso = 1560; // de ahí para abajo lo tapa Instagram
  const muestra = cohetes.length
    ? cohetes
    : [
        { forma: 'corazon', color: 'violeta' },
        { forma: 'huella', color: 'celeste' },
        { forma: 'flor', color: 'menta' },
        { forma: 'sauce', color: 'plata' },
        { forma: 'estrella', color: 'naranja' }
      ];
  dibujarCielo(ctx, 1080, fin, 2.4);
  if (motor?.mundo) dibujarLuz(ctx, { x: 30, y: 860, w: 1020, h: 660 }, false);
  const sitios = resumen
    ? [
        [170, 690, 130],
        [910, 680, 135],
        [540, 640, 110],
        [130, 215, 100],
        [955, 200, 100]
      ]
    : [
        [165, 770, 120],
        [920, 760, 125],
        [120, 215, 100],
        [965, 200, 100]
      ];
  sitios.forEach(([x, y, R], i) => {
    const c = muestra[i % muestra.length];
    dibujarEstallido(
      ctx,
      estallido({ x, y, R, forma: c.forma, color: c.color, semilla: 77 + i }),
      c.forma === 'sauce' ? 1.25 : FIGURAS.has(c.forma) ? 0.8 : 0.5
    );
  });
  if (motor?.mundo)
    ctx.drawImage(
      motor.mundo.foto(
        1080,
        fin,
        { x: 20, y: 730, w: 1040, h: 700 },
        { escena: 'cartel', parados: cohetes, prendidos: false, fiesta: 0, total: 0, invita: false }
      ),
      0,
      0
    );
  else {
    // sin 3D: terraza plana
    ctx.fillStyle = '#2C313C';
    ctx.fillRect(0, 1400, 1080, 520);
    const f = muestra.slice(-12),
      p = Math.min(92, 940 / f.length);
    f.forEach((c, i) => dibujarCohete(ctx, 540 - (p * (f.length - 1)) / 2 + i * p, 1400, 2.4, c.color));
  }
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const titulo = resumen ? tn('hRes', cantidad) : tx('hTitulo');
  let px = 108;
  do {
    ctx.font = `${px}px Dela, sans-serif`;
    px -= 4;
  } while (ctx.measureText(titulo).width > 960);
  ctx.fillText(titulo, 540, 385);
  ctx.font = '600 44px Hanken, sans-serif';
  const L = renglones(ctx, tx(resumen ? 'hResTxt' : 'hBajada'), 840);
  L.forEach((l, i) => ctx.fillText(l, 540, 462 + i * 57));
  if (!resumen) {
    // el link escrito; en Instagram el sticker va encima
    const y = 462 + L.length * 57 - 4,
      corto = link.replace(/^https?:\/\//, '');
    let t = 40;
    do {
      ctx.font = `700 ${t}px Hanken, sans-serif`;
      t -= 1;
    } while (ctx.measureText(corto).width > 800 && t > 20);
    const w = ctx.measureText(corto).width + 130,
      x = 540 - w / 2;
    ctx.fillStyle = '#9DB4DC';
    ctx.beginPath();
    ctx.roundRect(x, y + 9, w, 100, 34);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.roundRect(x, y, w, 100, 34);
    ctx.fill();
    ctx.strokeStyle = '#1E84D8';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.save();
    ctx.translate(x + 56, y + 50);
    ctx.rotate(-Math.PI / 4);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.roundRect(s * 9 - 14, -8.5, 28, 17, 8.5);
      ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = '#0B0D12';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(corto, x + 92, y + 53);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
  }
  ctx.fillStyle = 'rgba(4,5,10,.72)';
  ctx.font = '650 34px Hanken, sans-serif';
  const pie = tx(resumen ? 'hArma' : 'hGratis', { sitio: SITIO }),
    w = ctx.measureText(pie).width + 64;
  ctx.beginPath();
  ctx.roundRect(540 - w / 2, piso - 26, w, 74, 26);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillText(pie, 540, piso + 23);
}
