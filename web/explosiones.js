// Las explosiones. Cada una es una lista de capas de chispas y todo se calcula en función del tiempo
// (sin guardar nada por chispa): la misma cuenta anima, dibuja los botones y arma la foto para historias.
const COLORES = {
  plata: '#EEF2F8',
  celeste: '#7CCBFF',
  azul: '#4A74FF',
  menta: '#74F0C4',
  verde: '#45D97A',
  violeta: '#B197FF',
  uva: '#C04DFF',
  rosa: '#FF86C3',
  naranja: '#FF6B35',
  rojo: '#FF2F2B',
  fiesta: '#DCD2FF'
};
// "fiesta" no es un color sino varios a la vez
const FIESTA = ['#7CCBFF', '#B197FF', '#FF6B35', '#74F0C4', '#EEF2F8'];
// el segundo color que acompaña a cada uno: el centro de la flor, el líquido de la copa…
const ACENTO = {
  plata: '#7CCBFF',
  celeste: '#EEF2F8',
  azul: '#7CCBFF',
  menta: '#EEF2F8',
  verde: '#C9FFE6',
  violeta: '#74F0C4',
  uva: '#7CCBFF',
  rosa: '#EEF2F8',
  naranja: '#EEF2F8',
  rojo: '#FF9A6B',
  fiesta: '#EEF2F8'
};
const FORMAS = {
  flor: 'Flor',
  palmera: 'Palmera',
  sauce: 'Sauce',
  racimo: 'Racimo',
  anillo: 'Anillo',
  espiral: 'Espiral',
  corazon: 'Corazón',
  estrella: 'Estrella',
  luna: 'Luna',
  sonrisa: 'Sonrisa',
  copa: 'Brindis',
  anio: '2027'
};
const TAU = Math.PI * 2;

const azar = (semilla) => () => {
  semilla = (semilla + 0x6d2b79f5) | 0;
  let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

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
  if (document.fonts.check('100px Dela')) letras.set(ch, l); // con la letra provisoria no se guarda
  return l;
}

// ---------- Formas: puntos en un círculo de radio 1. El tercer número dice qué tan pesada es la chispa ----------
const contorno = (r, n, f, tiembla = 0.03) =>
  Array.from({ length: n }, (_, i) => {
    const [x, y] = f(i / n);
    return [x + (r() - 0.5) * tiembla, y + (r() - 0.5) * tiembla, r()];
  });
const quebrada = (v) => (u) => {
  // recorre una línea de vértices a paso parejo
  const largos = v.slice(1).map((p, i) => Math.hypot(p[0] - v[i][0], p[1] - v[i][1]));
  let d = u * largos.reduce((a, b) => a + b, 0),
    i = 0;
  while (i < largos.length - 1 && d > largos[i]) d -= largos[i++];
  const f = d / largos[i];
  return [v[i][0] + (v[i + 1][0] - v[i][0]) * f, v[i][1] + (v[i + 1][1] - v[i][1]) * f];
};
const esfera = (r, n, a, b) =>
  Array.from({ length: n }, () => {
    const z = r() * 2 - 1,
      g = r() * TAU,
      q = Math.sqrt(1 - z * z),
      d = a + r() * (b - a);
    return [Math.cos(g) * q * d, z * d, r()];
  });
const corazonDe = (e) => (u) => {
  const a = u * TAU;
  return [
    Math.sin(a) ** 3 * 0.95 * e,
    (-(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 17) * e
  ];
};
const estrellaDe = (e, hondo = 0.42) =>
  quebrada(
    Array.from({ length: 11 }, (_, i) => {
      const a = -Math.PI / 2 + (i * Math.PI) / 5,
        d = (i % 2 ? hondo : 1) * e;
      return [Math.cos(a) * d, Math.sin(a) * d];
    })
  );
const girar = (p, g, cx = 0, cy = 0) => {
  const c = Math.cos(g),
    s = Math.sin(g);
  return p.map(([x, y, ...z]) => [cx + x * c - y * s, cy + x * s + y * c, ...z]);
};
const elipse = (r, n, alto, g, e = 1) =>
  girar(
    contorno(r, n, (u) => [Math.cos(u * TAU) * e, Math.sin(u * TAU) * alto * e], 0.02),
    g
  );

const FIG = { figura: 1, freno: 5, cola: 0.2, ancho: 3.4, quieto: 1.7, vida: 3.3, cae: 0.16 };
const CAPAS = {
  flor: (r, c, a) => [
    { pts: esfera(r, 132, 0.84, 1), hex: c, brasas: 1 },
    { pts: esfera(r, 44, 0.34, 0.5), hex: a, vida: 2.1, ancho: 2.6 }
  ],
  palmera: (r, c, a) => {
    // cada hoja es una línea que nace en el centro y se dobla por su propio peso
    const hojas = (n, desde, abre) =>
      Array.from({ length: n }, (_, k) => {
        const g = -Math.PI / 2 + (k / (n - 1) - 0.5) * abre + (r() - 0.5) * 0.14,
          d = desde + r() * 0.12;
        return Array.from({ length: 10 }, (_, m) => {
          const e = (d * (m + 1)) / 10;
          return [Math.cos(g) * e, Math.sin(g) * e, e * e];
        });
      }).flat();
    const comun = { freno: 2.7, cae: 0.2, vida: 3.2, quieto: 1.5, brasas: 2, hojas: 10 };
    return [
      {
        pts: contorno(r, 30, (u) => [Math.sin(u * 3) * 0.05, 0.03 + u * 0.98], 0.03),
        hex: a,
        quieta: 1,
        ancho: 2.4,
        cae: 0.02,
        vida: 2.8,
        quieto: 0.9
      },
      { ...comun, pts: hojas(9, 0.92, 4.1), hex: c, ancho: 3.6 },
      { ...comun, pts: hojas(6, 0.6, 3.2), hex: a, ancho: 2.2, nace: 0.1 }
    ];
  },
  sauce: (r, c, a) => [
    { pts: esfera(r, 74, 0.7, 1), hex: c, freno: 2.1, cola: 0.72, cae: 0.13, vida: 4.2, quieto: 1.5, brasas: 2 },
    { pts: esfera(r, 20, 0.2, 0.4), hex: a, vida: 1.8 }
  ],
  racimo: (r, c, a) => {
    const puntas = Array.from({ length: 9 }, (_, k) => {
        const g = (k / 8) * TAU + 0.3,
          d = k < 8 ? 0.6 + (k % 2) * 0.13 : 0;
        return [Math.cos(g) * d, Math.sin(g) * d * 0.92, 0.5];
      }),
      salida = [{ pts: puntas, hex: c, freno: 3, cola: 0.4, ancho: 3.6, quieto: 0.5, vida: 0.95, cae: 0.02 }];
    puntas.forEach(([cx, cy], k) =>
      salida.push({
        pts: esfera(r, 26, 0.3, 0.38),
        hex: k % 2 ? a : c,
        cx: cx * 0.93,
        cy: cy * 0.93 + 0.01,
        nace: 0.62 + ((k * 5) % 9) * 0.075,
        freno: 5,
        cola: 0.2,
        quieto: 0.8,
        vida: 2,
        cae: 0.05,
        ancho: 3,
        brasas: k % 3 === 0,
        chispazo: 0.3
      })
    );
    return salida;
  },
  anillo: (r, c, a) => {
    const g = (r() - 0.5) * 0.7;
    return [
      { pts: elipse(r, 70, 0.4, g), hex: c, ancho: 2.7, cola: 0.26, brasas: 1 },
      { pts: elipse(r, 46, 0.36, g + 1.25, 0.8), hex: a, nace: 0.12, cola: 0.24 },
      { pts: esfera(r, 34, 0.18, 0.34), hex: c, ancho: 2.8 }
    ];
  },
  espiral: (r, c, a) => {
    const brazo = (k) =>
      Array.from({ length: 40 }, (_, i) => {
        const u = i / 39,
          g = (k * TAU) / 4 + u * 2.7,
          d = 0.1 + u * 0.9;
        return [Math.cos(g) * d + (r() - 0.5) * 0.04, Math.sin(g) * d + (r() - 0.5) * 0.04, r()];
      });
    const comun = { freno: 2.6, giro: 2.4, cola: 0.24, ancho: 2.8, quieto: 1.4, vida: 2.9, cae: 0.08, brasas: 1 };
    return [
      { ...comun, pts: [...brazo(0), ...brazo(2)], hex: c },
      { ...comun, pts: [...brazo(1), ...brazo(3)], hex: a }
    ];
  },
  corazon: (r, c, a) => [
    { ...FIG, pts: contorno(r, 88, corazonDe(1)), hex: c, late: 1, brasas: 1 },
    { ...FIG, pts: contorno(r, 46, corazonDe(0.84), 0.06), hex: c, late: 1, ancho: 2 },
    { ...FIG, pts: contorno(r, 34, corazonDe(0.46)), hex: a, late: 1, nace: 0.22, ancho: 2.6 }
  ],
  estrella: (r, c, a) => [
    { ...FIG, pts: contorno(r, 95, estrellaDe(1)), hex: c, giro: 0.35, brasas: 1 },
    { ...FIG, pts: contorno(r, 45, estrellaDe(0.5)), hex: a, giro: -0.5, nace: 0.16, ancho: 2.6 },
    {
      // de cada punta sale un cometa
      pts: Array.from({ length: 25 }, (_, i) => {
        const g = -Math.PI / 2 + (Math.floor(i / 5) * TAU) / 5 + 0.3,
          d = 1.05 + (i % 5) * 0.07;
        return [Math.cos(g) * d, Math.sin(g) * d, 0.5];
      }),
      hex: a,
      nace: 0.42,
      freno: 3,
      cola: 0.16,
      vida: 1.2,
      quieto: 0.4,
      ancho: 2
    }
  ],
  luna: (r, c, a) => {
    const chiquita = (cx, cy, e, nace) => ({
      ...FIG,
      pts: contorno(r, 22, estrellaDe(e, 0.36), 0.01),
      hex: a,
      cx,
      cy,
      nace,
      ancho: 2.2,
      cola: 0.1,
      titila: 1
    });
    return [
      {
        ...FIG,
        hex: c,
        brasas: 1,
        pts: [
          ...contorno(r, 66, (u) => {
            const g = 0.85 + u * (TAU - 1.7);
            return [0.12 + Math.cos(g) * 0.92, Math.sin(g) * 0.92];
          }),
          ...contorno(r, 42, (u) => {
            const g = 1.27 + u * (TAU - 2.54);
            return [0.51 + Math.cos(g) * 0.724, Math.sin(g) * 0.724];
          })
        ]
      },
      chiquita(0.5, -0.3, 0.2, 0.35),
      chiquita(0.86, 0.12, 0.13, 0.5),
      chiquita(0.42, 0.32, 0.11, 0.62)
    ];
  },
  sonrisa: (r, c, a) => {
    const ojo = (cx, guino) => ({
      ...FIG,
      pts: [
        ...contorno(r, 16, (u) => [Math.cos(u * TAU) * 0.09, Math.sin(u * TAU) * 0.16], 0.01),
        ...contorno(r, 7, (u) => [0, (u - 0.43) * 0.22], 0.03)
      ],
      hex: a,
      cx,
      cy: -0.24,
      nace: 0.18,
      cola: 0.08,
      ancho: 3.2,
      guino
    });
    return [
      { ...FIG, pts: contorno(r, 84, (u) => [Math.cos(u * TAU), Math.sin(u * TAU)]), hex: c, brasas: 1 },
      ojo(-0.34),
      ojo(0.34, 1),
      {
        ...FIG,
        hex: a,
        nace: 0.26,
        cola: 0.1,
        ancho: 3.2,
        pts: contorno(r, 38, (u) => {
          const g = 0.32 + u * (Math.PI - 0.64);
          return [Math.cos(g) * 0.6, 0.06 + Math.sin(g) * 0.56];
        })
      }
    ];
  },
  copa: (r, c, a) => {
    // dos copas que se chocan
    const copa = (l) => {
      const pon = (p) => girar(p, l * -0.24, l * 0.46, 0.06);
      const perfil = [
        [-0.27, -0.86],
        [-0.23, -0.2],
        [-0.12, 0.06],
        [0, 0.13],
        [0, 0.7],
        [-0.25, 0.8],
        [0.25, 0.8],
        [0, 0.7],
        [0, 0.13],
        [0.12, 0.06],
        [0.23, -0.2],
        [0.27, -0.86]
      ];
      return [
        { ...FIG, pts: pon(contorno(r, 74, quebrada(perfil), 0.016)), hex: c, cola: 0.14, ancho: 2.5, brasas: 1 },
        {
          ...FIG,
          pts: pon(
            Array.from({ length: 30 }, (_, i) => {
              const y = -0.5 + r() * 0.52,
                w = y < -0.2 ? 0.2 : 0.2 * (1 - (y + 0.2) / 0.36);
              return [i < 10 ? (i / 9 - 0.5) * 0.42 : (r() - 0.5) * 1.7 * w, i < 10 ? -0.53 : y, r()];
            })
          ),
          hex: a,
          nace: 0.25,
          cola: 0.08,
          ancho: 2.2,
          titila: 1
        }
      ];
    };
    return [
      ...copa(-1),
      ...copa(1),
      {
        // el chin chin
        pts: esfera(r, 26, 0.24, 0.4),
        hex: a,
        cy: -0.74,
        nace: 0.7,
        freno: 6,
        cola: 0.16,
        vida: 1.3,
        quieto: 0.4,
        cae: 0.12,
        chispazo: 0.34
      }
    ];
  },
  anio: (r, c, a) => {
    const L = [...'2027'].map(chispasDe),
      total = L.reduce((s, l) => s + l.ancho, 0),
      k = 2.2 / total;
    let x = -1.1;
    return L.map((l, i) => {
      const cx = x + (l.ancho * k) / 2;
      x += l.ancho * k;
      return {
        ...FIG,
        pts: l.pts.map(([p, q]) => [p * k, q * k, r()]),
        hex: i % 2 ? a : c,
        tono: i,
        cx,
        cy: 0,
        nace: i * 0.13,
        cola: 0.07,
        ancho: 2.5,
        quieto: 2.1,
        vida: 3.7,
        brasas: 1
      };
    });
  }
};

const estallido = (o) => {
  const r = azar(o.semilla ?? (Math.random() * 1e9) | 0),
    hex = COLORES[o.color] || COLORES.plata,
    forma = CAPAS[o.forma] ? o.forma : 'flor',
    principal = Symbol(),
    tinta = (c) => {
      if (o.color !== 'fiesta') return [c.hex === principal ? hex : c.hex];
      return c.tono != null ? [FIESTA[c.tono]] : c.hex === principal ? FIESTA : [c.hex];
    },
    capas = CAPAS[forma](r, principal, ACENTO[o.color] || ACENTO.plata).map((c) => ({
      nace: 0,
      freno: 3.4,
      cae: 0.07,
      cola: 0.34,
      ancho: 2.9,
      quieto: 1.15,
      vida: 2.8,
      cx: 0,
      cy: 0,
      ...c,
      // en "fiesta" las figuras cambian de color por tramos, y lo demás, chispa por chispa
      hex: tinta(c)
    }));
  return {
    ...o,
    forma,
    hex,
    capas,
    vida: Math.max(...capas.map((c) => c.nace + c.vida)),
    pulsos: capas
      .filter((c) => c.chispazo)
      .map((c) => c.nace)
      .sort((a, b) => a - b)
  };
};
// el instante en el que cada una se ve más linda quieta: para los botones, la foto y "menos movimiento"
const RETRATO = {
  flor: 0.5,
  anillo: 0.55,
  palmera: 0.95,
  sauce: 1.25,
  racimo: 1.16,
  espiral: 0.95,
  copa: 1,
  anio: 1.1
};
const retrato = (forma) => RETRATO[forma] || 0.95;

function dibujarCapa(ctx, b, c, t) {
  t -= c.nace;
  if (t <= 0 || t >= c.vida) return;
  const R = b.R,
    u = Math.max(0.8, R / 95),
    s = c.giro ? c.giro * (1 - Math.exp(-1.3 * t)) : 0,
    latido = c.late ? 1 + 0.1 * (Math.exp(-(((t - 0.85) / 0.09) ** 2)) + Math.exp(-(((t - 1.12) / 0.09) ** 2))) : 1,
    guino = c.guino ? 1 - 0.88 * Math.exp(-(((t - 1.15) / 0.16) ** 4)) : 1,
    X = b.x + c.cx * R,
    Y = b.y + c.cy * R;
  const donde = (p, tt) => {
    tt = Math.max(0, tt);
    // las figuras se pasan un poquito y vuelven, como un resorte
    const e = c.quieta ? 1 : c.figura ? 1 - Math.exp(-c.freno * tt) * Math.cos(tt * 5.5) : 1 - Math.exp(-c.freno * tt),
      g = c.figura
        ? c.cae * Math.max(0, tt - c.quieto * 0.85) ** 2 * (0.5 + p[2])
        : c.hojas
          ? p[2] * (0.5 * (1 - Math.exp(-1.6 * tt)) + c.cae * tt * tt * 0.5)
          : c.cae * tt * tt,
      k = e * latido;
    let x = p[0],
      y = p[1] * guino;
    if (s) {
      const q = s * Math.min(1, tt / (t || 1)),
        co = Math.cos(q),
        se = Math.sin(q);
      [x, y] = [x * co - y * se, x * se + y * co];
    }
    return [X + (x * k + 0.012 * tt * tt) * R, Y + (y * k + g) * R];
  };
  const alfa = (b.tenue || 1) * (t < c.quieto ? 1 : (1 - (t - c.quieto) / (c.vida - c.quieto)) ** 1.1),
    n = c.hex.length;
  c.hex.forEach((hex, color) => {
    const lejos = new Path2D(),
      medio = new Path2D(),
      cerca = new Path2D();
    let hay = 0;
    for (let i = 0; i < c.pts.length; i++) {
      if (n > 1 && (c.figura ? Math.floor((i / c.pts.length) * n) : i % n) !== color) continue;
      const p = c.pts[i],
        a = donde(p, t);
      hay = 1;
      if (c.hojas) {
        const m = i % c.hojas;
        if (!m) medio.moveTo(X, Y);
        medio.lineTo(a[0], a[1]);
        if (m === c.hojas - 4) cerca.moveTo(a[0], a[1]);
        else if (m > c.hojas - 4) cerca.lineTo(a[0], a[1]);
        continue;
      }
      const m = donde(p, t - c.cola * 0.3),
        z = donde(p, t - c.cola * 0.62),
        w = donde(p, t - c.cola);
      lejos.moveTo(w[0], w[1]);
      lejos.lineTo(z[0], z[1]);
      medio.moveTo(z[0], z[1]);
      medio.lineTo(m[0], m[1]);
      cerca.moveTo(m[0], m[1]);
      cerca.lineTo(a[0], a[1] + 0.01);
    }
    if (!hay) return;
    const titila = c.titila
        ? 0.65 + 0.35 * Math.sin(t * 13 + c.nace * 40)
        : t > c.quieto
          ? 0.7 + 0.3 * Math.sin(t * 27 + color * 2)
          : 1,
      A = alfa * titila;
    ctx.strokeStyle = hex;
    if (!b.simple) {
      ctx.globalAlpha = A * 0.07;
      ctx.lineWidth = 12 * u;
      ctx.stroke(cerca);
      ctx.globalAlpha = A * 0.14;
      ctx.lineWidth = 6.4 * u;
      ctx.stroke(cerca);
    }
    if (!b.simple) {
      ctx.globalAlpha = alfa * 0.24;
      ctx.lineWidth = 1.1 * u;
      ctx.stroke(lejos);
    }
    ctx.globalAlpha = alfa * (c.hojas ? 0.6 * Math.max(0.35, 1 - t * 0.32) : 0.55);
    ctx.lineWidth = c.ancho * 0.6 * u;
    ctx.stroke(medio);
    ctx.globalAlpha = A;
    ctx.lineWidth = c.ancho * u;
    ctx.stroke(cerca);
    // recién nacidas son blancas; después queda solo el corazón de la chispa
    ctx.strokeStyle = '#fff';
    ctx.globalAlpha = A * Math.max(0.2, 1 - t * 1.7);
    ctx.lineWidth = c.ancho * 0.36 * u;
    ctx.stroke(cerca);
  });
  // brasas: puntitos blancos que saltan por las estelas mientras se apaga
  if (c.brasas && !b.simple && t > c.quieto * 0.6) {
    const q = new Path2D(),
      paso = Math.floor(t * 17),
      cuantas = Math.min(c.pts.length, c.brasas > 1 ? 74 : 46);
    for (let i = 0; i < cuantas; i++) {
      const v = Math.sin((i + 1) * 12.9898 + paso * 78.233) * 43758.5453,
        f = v - Math.floor(v);
      if (f < 0.6) continue;
      const a = donde(c.pts[Math.floor((i / cuantas) * c.pts.length)], t - c.cola * (f - 0.6) * 2.6);
      q.moveTo(a[0], a[1]);
      q.lineTo(a[0], a[1] + 0.01);
    }
    ctx.strokeStyle = '#fff';
    ctx.globalAlpha = Math.min(1, alfa * 1.3);
    ctx.lineWidth = 2.5 * u;
    ctx.stroke(q);
  }
}
// Manchas de luz: se pintan una sola vez en un cuadradito y después se estampan del tamaño que haga falta
const manchas = new Map();
const PARADAS = {
  luz: (h) => [
    [0, '#ffffff'],
    [0.14, h],
    [0.5, h + '48'],
    [1, h + '00']
  ],
  cielo: (h) => [
    [0, h + '66'],
    [0.4, h + '22'],
    [1, h + '00']
  ],
  humo: () => [
    [0, 'rgba(150,172,216,.5)'],
    [0.6, 'rgba(130,152,200,.24)'],
    [1, 'rgba(120,140,190,0)']
  ]
};
function resplandor(ctx, tipo, hex, x, y, R, alfa) {
  const clave = tipo + hex;
  let q = manchas.get(clave);
  if (!q) {
    q = document.createElement('canvas');
    q.width = q.height = 128;
    const c = q.getContext('2d'),
      g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [d, color] of PARADAS[tipo](hex)) g.addColorStop(d, color);
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
    manchas.set(clave, q);
  }
  ctx.globalAlpha = Math.max(0, Math.min(1, alfa));
  ctx.drawImage(q, x - R, y - R, R * 2, R * 2);
}
function dibujarEstallido(ctx, b, t) {
  if (t <= 0 || t >= b.vida) return;
  const { x, y, R, hex } = b,
    T = b.tenue || 1,
    u = Math.max(0.8, R / 95);
  ctx.save();
  ctx.lineCap = 'round';
  // humo: queda flotando y se lo lleva el viento
  if (!b.chico && !b.simple && t > 0.25)
    resplandor(
      ctx,
      'humo',
      '',
      x + R * 0.07 * t,
      y - R * 0.03 * t,
      R * (0.7 + 0.16 * t),
      0.2 * Math.min(1, (t - 0.25) * 2) * (1 - t / b.vida) * T
    );
  ctx.globalCompositeOperation = 'lighter'; // la luz se suma: donde se cruzan las chispas, brilla más
  // el cielo se tiñe un instante, en el centro queda un fogonazo y sale una onda
  if (t < 0.75 && !b.chico && !b.simple) resplandor(ctx, 'cielo', hex, x, y, R * 2.4, (1 - t / 0.75) ** 2 * T);
  if (t < 0.3) resplandor(ctx, 'luz', hex, x, y, R * 0.9, (1 - t / 0.3) * T);
  if (t < 0.34 && !b.chico) {
    const f = 1 - t / 0.34;
    ctx.strokeStyle = hex;
    ctx.globalAlpha = f * 0.26 * T;
    ctx.lineWidth = (1 + 5 * f) * u;
    ctx.beginPath();
    ctx.arc(x, y, R * (0.2 + 1.2 * (1 - Math.exp(-6 * t))), 0, TAU);
    ctx.stroke();
  }
  for (const c of b.capas) {
    dibujarCapa(ctx, b, c, t);
    const s = t - c.nace;
    if (c.chispazo && s > 0 && s < 0.22)
      resplandor(ctx, 'luz', c.hex[0], x + c.cx * R, y + c.cy * R, R * c.chispazo, (1 - s / 0.22) * 0.9 * T);
  }
  ctx.restore();
}

// La subida: cabeza encendida, estela y chispitas que se desprenden. "en" da la posición para cada avance de 0 a 1.
function dibujarSubida(ctx, en, p, hex, simple) {
  const a = en(p),
    z = en(Math.max(0, p - 0.2)),
    g = ctx.createLinearGradient(z[0], z[1], a[0], a[1]);
  g.addColorStop(0, hex + '00');
  g.addColorStop(0.7, hex);
  g.addColorStop(1, '#fff');
  ctx.save();
  ctx.lineCap = 'round';
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = g;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let k = 0; k <= 6; k++) ctx.lineTo(...en(Math.max(0, p - 0.2 + k * (0.2 / 6))));
  ctx.stroke();
  if (!simple) {
    const q = new Path2D();
    for (let k = 0; k < 16; k++) {
      const suelta = p - k * 0.024 - ((p * 7) % 1) * 0.02;
      if (suelta < 0.02) break;
      const [x, y] = en(suelta),
        h = p - suelta,
        l = Math.sin(k * 51.7 + Math.floor(p * 40)) * 9;
      q.moveTo(x + l * h * 6, y + h * h * 90);
      q.lineTo(x + l * h * 6.4, y + h * h * 90 + 2);
    }
    ctx.strokeStyle = hex;
    ctx.globalAlpha = 0.8;
    ctx.lineWidth = 1.7;
    ctx.stroke(q);
    resplandor(ctx, 'luz', hex, a[0], a[1], 20, 0.75);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(a[0], a[1], 2.6, 0, TAU);
  ctx.fill();
  ctx.restore();
}
