// Un juguete de pirotecnia por cada forma de explotar. Cada uno tiene una parte que toma el color
// elegido (tinte) y otra fija; "mecha" es la punta donde prende la chispa.
import { T, PI, sin, cos, soldar, volumen, torno, tubo, cil, CAJA, BOLA, BOLITA } from './piezas.js';
const W = '#ffffff',
  T1 = '#ffffff',
  T2 = '#c9c9c9',
  T3 = '#9a9a9a',
  K = '#1b2133',
  G = '#cdd6e6';

const figura = (pts) => {
  const s = new T.Shape();
  pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return s;
};
const estrella = (R, r) =>
  figura(
    Array.from({ length: 10 }, (_, i) => {
      const a = PI / 2 + (i * PI) / 5,
        d = i % 2 ? r : R;
      return [cos(a) * d, sin(a) * d];
    })
  );
const corazon = (e) =>
  figura(
    Array.from({ length: 48 }, (_, i) => {
      const a = (i / 48) * PI * 2;
      return [sin(a) ** 3 * e, ((13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a)) / 16) * e];
    })
  );
const mecha = ([x, y, z]) => [
  tubo(
    [
      [x, y, z],
      [x + 0.03, y + 0.07, z + 0.01],
      [x + 0.09, y + 0.1, z + 0.03],
      [x + 0.13, y + 0.16, z + 0.04]
    ],
    0.013,
    12
  ),
  '#e9eefa'
];
const punta = ([x, y, z]) => [x + 0.13, y + 0.16, z + 0.04];
// etiqueta de regalo colgando de un hilo
const etiqueta = (x, y, z) => [
  [
    tubo(
      [
        [x - 0.07, y + 0.13, z - 0.03],
        [x - 0.02, y + 0.1, z],
        [x, y + 0.045, z + 0.01]
      ],
      0.006,
      8
    ),
    G
  ],
  [CAJA, W, [x + 0.02, y - 0.02, z + 0.015], [-0.12, 0.2, -0.22], [0.17, 0.115, 0.012]],
  [CAJA, '#8fa0c4', [x + 0.022, y - 0.01, z + 0.024], [-0.12, 0.2, -0.22], [0.1, 0.014, 0.004]],
  [CAJA, '#8fa0c4', [x + 0.015, y - 0.037, z + 0.022], [-0.12, 0.2, -0.22], [0.07, 0.014, 0.004]]
];

export function hacerJuguetes() {
  const J = {},
    poner = (k, tinte, fijo, m) => {
      J[k] = { tinte: soldar(tinte), fijo: soldar([...fijo, mecha(m)]), mecha: punta(m) };
    };
  {
    // flor: cohete de juguete
    const aleta = volumen(
      figura([
        [0, 0],
        [0.15, -0.1],
        [0.15, 0.06],
        [0, 0.24]
      ]),
      0.045,
      0.012
    );
    poner(
      'flor',
      [
        [
          torno([
            [0, 0.12],
            [0.12, 0.12],
            [0.175, 0.27],
            [0.185, 0.42],
            [0.155, 0.58],
            [0.12, 0.66],
            [0, 0.66]
          ]),
          T1
        ],
        ...[0, 1, 2].map((i) => {
          const a = (i * PI * 2) / 3 + PI / 2 + PI / 3;
          return [aleta, T2, [cos(a) * 0.12, 0.14, -sin(a) * 0.12], [0, a, 0]];
        })
      ],
      [
        [
          torno([
            [0.123, 0.655],
            [0.1, 0.75],
            [0.055, 0.84],
            [0, 0.885]
          ]),
          W
        ],
        [cil(0.186, 0.184, 0.055), W, [0, 0.34, 0]],
        [cil(0.09, 0.115, 0.06), K, [0, 0.1, 0]],
        [new T.TorusGeometry(0.062, 0.018, 10, 24), W, [0, 0.5, 0.165], [-0.12, 0, 0]],
        [BOLA, '#22345f', [0, 0.5, 0.158], [-0.12, 0, 0], [0.055, 0.055, 0.02]],
        ...etiqueta(0.2, 0.3, 0.16)
      ],
      [0.02, 0.86, 0]
    );
  }
  {
    // sauce: volcancito con lunares
    const lunar = (a, y, e) => {
      const R = 0.3 - y * 0.36;
      return [BOLITA, W, [cos(a) * R, y, sin(a) * R], [0, -a, 0.34], [0.014, e, e]];
    };
    poner(
      'sauce',
      [
        [
          torno([
            [0, 0.05],
            [0.29, 0.05],
            [0.27, 0.1],
            [0.17, 0.36],
            [0.12, 0.52],
            [0.135, 0.57],
            [0.1, 0.58],
            [0.085, 0.53],
            [0, 0.5]
          ]),
          T1
        ]
      ],
      [
        [
          torno([
            [0, 0.012],
            [0.31, 0.012],
            [0.33, 0.035],
            [0.31, 0.06],
            [0, 0.065]
          ]),
          W
        ],
        ...[0.35, 1.25, 2.15, 3.05, 4, 5].map((a, i) => lunar(a, i % 2 ? 0.27 : 0.15, 0.042)),
        ...[0.8, 1.75, 2.7, 4.5].map((a) => lunar(a, 0.4, 0.03)),
        [new T.TorusGeometry(0.12, 0.02, 10, 26), W, [0, 0.57, 0], [PI / 2, 0, 0]],
        [BOLA, K, [0, 0.53, 0], [0, 0, 0], [0.09, 0.03, 0.09]],
        ...etiqueta(0.27, 0.26, 0.15)
      ],
      [0, 0.55, 0]
    );
  }
  {
    // corazón: cajita con moño
    const c = volumen(corazon(0.27), 0.24, 0.045, 4);
    c.translate(0, 0, -0.075);
    poner(
      'corazon',
      [[c, T1, [0, 0.37, 0]]],
      [
        [CAJA, W, [0, 0.33, 0.002], [0, 0, 0], [0.07, 0.55, 0.262]],
        [cil(0.15, 0.19, 0.06), W, [0, 0.05, 0]],
        [BOLA, W, [-0.085, 0.62, 0.02], [0, 0, 0.5], [0.09, 0.05, 0.05]],
        [BOLA, W, [0.085, 0.62, 0.02], [0, 0, -0.5], [0.09, 0.05, 0.05]],
        [BOLA, G, [0, 0.61, 0.03], [0, 0, 0], [0.04, 0.04, 0.045]],
        ...etiqueta(0.25, 0.33, 0.14)
      ],
      [-0.02, 0.6, -0.03]
    );
  }
  {
    // anillo: molinete
    const aspa = volumen(
        figura([
          [0, 0],
          [0.255, 0.03],
          [0.19, 0.15],
          [0.05, 0.12]
        ]),
        0.035,
        0.01
      ),
      v = (i) => [aspa, i % 2 ? W : i % 4 ? T1 : T2, [0, 0.58, 0.03], [0, 0, (i * PI) / 4]];
    poner(
      'anillo',
      [[new T.TorusGeometry(0.275, 0.032, 12, 44), T1, [0, 0.58, 0.03]], ...[0, 2, 4, 6].map(v)],
      [
        ...[1, 3, 5, 7].map(v),
        [BOLA, W, [0, 0.58, 0.075], [0, 0, 0], [0.055, 0.055, 0.035]],
        [cil(0.022, 0.022, 0.56), W, [0, 0.3, -0.02]],
        [cil(0.15, 0.18, 0.06), W, [0, 0.04, 0]],
        ...etiqueta(0.12, 0.22, 0.06)
      ],
      [0.02, 0.84, 0.02]
    );
  }
  {
    // estrella: bengala
    const a = volumen(estrella(0.235, 0.115), 0.14, 0.035, 4),
      b = volumen(estrella(0.285, 0.145), 0.06, 0.02);
    a.translate(0, 0, -0.035);
    b.translate(0, 0, -0.03);
    poner(
      'estrella',
      [[a, T1, [0, 0.62, 0.02]], ...[0, 1].map((i) => [cil(0.036, 0.036, 0.08), T1, [0, 0.15 + i * 0.16, 0]])],
      [
        [b, W, [0, 0.62, -0.02]],
        [cil(0.032, 0.032, 0.42), W, [0, 0.25, 0]],
        [cil(0.14, 0.17, 0.06), W, [0, 0.04, 0]],
        ...etiqueta(0.12, 0.3, 0.06)
      ],
      [0, 0.86, 0]
    );
  }
  {
    // luna: media luna sobre un pie, con una estrellita colgando
    const luna = (R, corre, r) => {
        const x = (R * R - r * r + corre * corre) / (2 * corre),
          y = Math.sqrt(R * R - x * x),
          a = Math.atan2(y, x),
          b = Math.atan2(y, x - corre),
          arco = (n, c, q, d) =>
            Array.from({ length: n }, (_, i) => {
              const u = d > 0 ? q + (i / (n - 1)) * (2 * PI - 2 * q) : 2 * PI - q - (i / (n - 1)) * (2 * PI - 2 * q);
              return [c + cos(u) * (d > 0 ? R : r), sin(u) * (d > 0 ? R : r)];
            });
        return figura([...arco(40, 0, a, 1), ...arco(28, corre, b, -1).slice(1, -1)]);
      },
      a = volumen(luna(0.27, 0.14, 0.2), 0.15, 0.03, 4),
      b = volumen(estrella(0.07, 0.034), 0.06, 0.014);
    a.translate(0, 0, -0.045);
    b.translate(0, 0, -0.016);
    poner(
      'luna',
      [[a, T1, [0, 0.52, 0], [0, 0, 0.42]]],
      [
        [b, W, [0.15, 0.55, 0.01], [0, 0, 0.12]],
        [cil(0.032, 0.032, 0.26), W, [0, 0.16, 0]],
        [cil(0.15, 0.18, 0.06), W, [0, 0.04, 0]],
        ...etiqueta(-0.16, 0.3, 0.08)
      ],
      [-0.02, 0.8, 0]
    );
  }
  return J;
}

// Reparte n juguetes en el piso como regalos, en filas parejas y desde el medio; si son muchos, se achican.
export const VISIBLES = 42;
export function repartir(n) {
  let s, dx, dz, por;
  for (s of [1.36, 1.2, 1.04, 0.88, 0.74, 0.62]) {
    dx = 0.7 * s;
    dz = 0.47 * s;
    por = Math.floor(3.7 / dx) + 1;
    if (por * (Math.floor(1.32 / dz) + 1) >= n) break;
  }
  const filas = Math.ceil(n / por),
    salida = [];
  let faltan = n;
  for (let f = 0; f < filas; f++) {
    const m = Math.ceil(faltan / (filas - f)),
      // dos filas con la misma cantidad se corren un poco, así una no tapa a la otra
      corre = m % 2 === Math.ceil(n / filas) % 2 ? (f % 2 ? 0.25 : -0.25) * (filas > 1) : 0;
    faltan -= m;
    for (let k = 0; k < m; k++) {
      const i = salida.length,
        lugar = (k % 2 ? -1 : 1) * Math.ceil(k / 2) + (m % 2 ? 0 : 0.5);
      salida.push({
        x: (lugar + corre) * dx + sin(i * 5.1) * 0.035,
        z: (filas === 1 ? 1.12 : 1.42) - f * dz + cos(i * 3.7) * 0.03,
        s,
        giro: sin(i * 2.3) * 0.32
      });
    }
  }
  return salida;
}
