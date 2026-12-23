// Las casas de barrio: losa de cemento, columnas con los hierros de espera y las cosas que hay en toda terraza.
import {
  T,
  PI,
  sin,
  cos,
  mate,
  plano,
  volumen,
  losa,
  torno,
  tubo,
  cil,
  CAJA,
  BOLA,
  BOLITA,
  BLANCO as W,
  CEMENTO as C,
  HOJA as H,
  VIDRIO,
  malla,
  luces,
  aro,
  azarFijo,
  humo
} from './piezas.js';
const K = '#1b2133',
  REJA = '#27304a',
  NARANJA = '#ff7a3c';

const pared = (material) => {
  const m = new T.Mesh(new T.BoxGeometry(5.6, 9, 4), material);
  m.position.y = -4.7;
  m.receiveShadow = true;
  return m;
};
const ladrillos = (color) => {
  const q = document.createElement('canvas');
  q.width = q.height = 256;
  const x = q.getContext('2d'),
    r = azar(3);
  x.fillStyle = '#8b8f98';
  x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8; i++)
    for (let k = -1; k < 4; k++) {
      const v = (200 + r() * 55) | 0;
      x.fillStyle = `rgb(${v},${v},${v})`;
      x.fillRect(k * 64 + (i % 2) * 32 + 2, i * 32 + 2, 60, 28);
    }
  const tx = new T.CanvasTexture(q);
  tx.colorSpace = T.SRGBColorSpace;
  tx.wrapS = tx.wrapT = T.RepeatWrapping;
  tx.anisotropy = 8;
  const m = pared(mate(color, { map: tx, roughness: 0.9 })),
    uv = m.geometry.attributes.uv,
    nn = m.geometry.attributes.normal;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (Math.abs(nn.getX(i)) > 0.5 ? 4 : 5.6), uv.getY(i) * 9);
  return m;
};
// losa, columnas y hierros de espera
const estructura = () => {
  const p = [
    [losa(plano(5.92, 4.32, 0.1), 0.2, -0.2), C],
    [aro(5.92, 4.32, 0.1, 0.12, 0.09, -0.02, 0.015), C]
  ];
  for (const y of [-2.35, -4.55]) p.push([CAJA, C, [0, y, 0], [0, 0, 0], [5.68, 0.2, 4.08]]);
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      p.push([CAJA, C, [2.72 * a, -4.7, 1.93 * b], [0, 0, 0], [0.24, 9, 0.24]]);
      const h = b < 0 ? 0.42 : 0.2;
      p.push([CAJA, C, [2.78 * a, h / 2, 1.98 * b], [0, 0, 0], [0.24, h, 0.24]]);
      for (const c of [-1, 1])
        for (const d of [-1, 1])
          p.push([
            cil(0.012, 0.012, 0.3, 6),
            '#7a4c3c',
            [2.78 * a + c * 0.07, h + 0.15, 1.98 * b + d * 0.07],
            [d * 0.05, 0, c * 0.05]
          ]);
    }
  return p;
};
const ventana = (p, v, X, y, vidrio, reja = true) => {
  p.push(
    [CAJA, W, [X, y, 2], [0, 0, 0], [1.02, 1.02, 0.08]],
    [CAJA, C, [X, y - 0.56, 2.05], [0, 0, 0], [1.16, 0.08, 0.2]]
  );
  v.push([CAJA, vidrio, [X, y, 2.045], [0, 0, 0], [0.88, 0.88, 0.01]]);
  if (!reja) {
    p.push([CAJA, W, [X, y, 2.055], [0, 0, 0], [0.05, 0.9, 0.02]]);
    return;
  }
  for (let k = -3; k <= 3; k++) p.push([CAJA, REJA, [X + k * 0.13, y, 2.1], [0, 0, 0], [0.022, 0.94, 0.022]]);
  for (const h of [-0.3, 0.3]) p.push([CAJA, REJA, [X, y + h, 2.1], [0, 0, 0], [0.9, 0.022, 0.022]]);
};
const alCostado = (p, v, l, y, vidrio) => {
  p.push([CAJA, W, [2.8 * l, y, 0.3], [0, 0, 0], [0.08, 0.9, 0.9]]);
  v.push([CAJA, vidrio, [2.846 * l, y, 0.3], [0, 0, 0], [0.01, 0.76, 0.76]]);
};
const recorte = (pts, h = 0.04, bisel = 0.008) => {
  const s = new T.Shape();
  pts.forEach(([a, b], i) => (i ? s.lineTo(a, b) : s.moveTo(a, b)));
  return volumen(s, h, bisel, 2);
};
// lamparitas colgadas de punta a punta
const guirnalda = (p, v, y0, z, colores) => {
  const cae = (x) => y0 - 0.3 * (1 - (x / 2.6) ** 2);
  for (const l of [-1, 1]) p.push([cil(0.03, 0.035, y0, 10), '#8794b0', [2.6 * l, y0 / 2, z]]);
  p.push([
    tubo(
      Array.from({ length: 11 }, (_, i) => [-2.6 + i * 0.52, cae(-2.6 + i * 0.52), z]),
      0.011,
      40
    ),
    K
  ]);
  for (let k = 0; k < 13; k++) {
    const x = -2.4 + k * 0.4;
    p.push([cil(0.022, 0.022, 0.06, 8), K, [x, cae(x) - 0.03, z]]);
    v.push([BOLITA, colores[k % colores.length], [x, cae(x) - 0.1, z], [0, 0, 0], [0.052, 0.062, 0.052]]);
  }
};
// cartel pintado a mano
const cartelito = (texto, ancho, fondo, tinta) => {
  const q = document.createElement('canvas');
  q.width = 512;
  q.height = Math.round((512 * 0.4) / ancho);
  const x = q.getContext('2d');
  x.fillStyle = fondo;
  x.fillRect(0, 0, q.width, q.height);
  x.strokeStyle = tinta;
  x.lineWidth = 10;
  x.strokeRect(14, 14, q.width - 28, q.height - 28);
  x.fillStyle = tinta;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  let px = 120;
  do {
    x.font = `${px}px Dela, sans-serif`;
    px -= 4;
  } while (x.measureText(texto).width > 430);
  x.fillText(texto, 256, q.height / 2 + 6);
  const tx = new T.CanvasTexture(q);
  tx.colorSpace = T.SRGBColorSpace;
  const lado = mate('#c9d3e6'),
    m = new T.Mesh(new T.BoxGeometry(ancho, 0.4, 0.04), [lado, lado, lado, lado, mate('#fff', { map: tx }), lado]);
  m.castShadow = true;
  return m;
};
// la silla blanca de plástico que está en todos lados
const silla = (x, z, giro, y = 0) => {
  const c = cos(giro),
    s = sin(giro),
    a = (dx, dy, dz) => [x + dx * c + dz * s, y + dy, z - dx * s + dz * c],
    p = [
      [CAJA, W, a(0, 0.36, 0), [0, giro, 0], [0.42, 0.035, 0.4]],
      [CAJA, W, a(0, 0.83, -0.24), [-0.16, giro, 0], [0.42, 0.06, 0.03]]
    ];
  for (let k = -2; k <= 2; k++) p.push([CAJA, W, a(k * 0.09, 0.6, -0.21), [-0.16, giro, 0], [0.05, 0.46, 0.022]]);
  for (const l of [-1, 1])
    p.push(
      [CAJA, W, a(l * 0.2, 0.18, 0.17), [0, giro, l * 0.06], [0.045, 0.37, 0.045]],
      [CAJA, W, a(l * 0.2, 0.18, -0.18), [0, giro, l * 0.06], [0.045, 0.37, 0.045]],
      [CAJA, W, a(l * 0.225, 0.56, -0.02), [0, giro, 0], [0.05, 0.03, 0.4]],
      [CAJA, W, a(l * 0.225, 0.46, 0.16), [0, giro, 0], [0.04, 0.2, 0.04]]
    );
  return p;
};

export function barrio(F) {
  // ladrillo a la vista, hierros de espera, tanque y ropa colgada
  const g = new T.Group(),
    p = estructura(),
    v = [];
  g.add(ladrillos(F));
  let n = 0;
  for (const y of [-1.2, -3.45, -5.7]) {
    for (const X of [-1.7, 0, 1.7]) ventana(p, v, X, y, VIDRIO[(n++ * 3 + 1) % 7]);
    for (const l of [-1, 1]) alCostado(p, v, l, y, VIDRIO[(n++ * 3) % 7]);
  }
  // tanque
  p.push(
    [CAJA, C, [-2.05, 0.14, -1.45], [0, 0, 0], [0.8, 0.28, 0.7]],
    [
      torno(
        [
          [0, 0],
          [0.33, 0],
          [0.35, 0.05],
          [0.35, 0.5],
          [0.3, 0.6],
          [0.13, 0.68],
          [0.13, 0.74],
          [0, 0.74]
        ],
        28
      ),
      '#3c74c9',
      [-2.05, 0.28, -1.45]
    ],
    ...[0.14, 0.28, 0.42].map((h) => [
      new T.TorusGeometry(0.35, 0.014, 6, 30),
      '#5c90dd',
      [-2.05, 0.28 + h, -1.45],
      [PI / 2, 0, 0]
    ])
  );
  // soga con ropa
  const y0 = 2.72,
    Z = -1.72,
    cae = (X) => y0 - 0.16 * (1 - (X / 2.5) ** 2);
  for (const l of [-1, 1]) p.push([cil(0.035, 0.035, y0, 10), '#8794b0', [2.5 * l, y0 / 2, Z]]);
  p.push([
    tubo(
      Array.from({ length: 11 }, (_, i) => [-2.5 + i * 0.5, cae(-2.5 + i * 0.5), Z]),
      0.011,
      40
    ),
    W
  ]);
  const f = (pts) => {
    const s = new T.Shape();
    pts.forEach(([a, b], i) => (i ? s.lineTo(a, b) : s.moveTo(a, b)));
    return volumen(s, 0.04, 0.008, 2);
  };
  const remera = f([
      [-0.16, 0],
      [-0.3, -0.09],
      [-0.24, -0.21],
      [-0.17, -0.17],
      [-0.17, -0.5],
      [0.17, -0.5],
      [0.17, -0.17],
      [0.24, -0.21],
      [0.3, -0.09],
      [0.16, 0],
      [0.07, -0.05],
      [-0.07, -0.05]
    ]),
    corto = f([
      [-0.19, 0],
      [-0.21, -0.36],
      [-0.03, -0.36],
      [0, -0.16],
      [0.03, -0.36],
      [0.21, -0.36],
      [0.19, 0]
    ]),
    media = f([
      [-0.05, 0],
      [-0.05, -0.25],
      [-0.04, -0.32],
      [0.09, -0.32],
      [0.1, -0.25],
      [0.05, -0.21],
      [0.05, 0]
    ]);
  const cuelga = (geo, c, X, giro = 0) => {
    p.push([geo, c, [X, cae(X), Z], [0, 0, giro]]);
    for (const d of [-0.1, 0.1])
      p.push([CAJA, '#ffffff', [X + d, cae(X) + 0.01, Z + 0.02], [0, 0, 0], [0.022, 0.07, 0.06]]);
  };
  cuelga(remera, '#7fb2e8', -1.85, 0.03);
  cuelga(corto, '#e9eefa', -1.12, -0.03);
  cuelga(remera, '#f4f7ff', -0.35, 0.02);
  for (const k of [-0.1, 0, 0.1])
    p.push([CAJA, '#7fb2e8', [-0.35 + k, cae(-0.35) - 0.28, Z + 0.04], [0, 0, 0.02], [0.05, 0.4, 0.008]]);
  cuelga(media, '#74c9a4', 0.3);
  cuelga(media, '#74c9a4', 0.52);
  cuelga(
    f([
      [-0.26, 0],
      [-0.26, -0.46],
      [0.26, -0.46],
      [0.26, 0]
    ]),
    '#a493de',
    1.15,
    -0.02
  );
  cuelga(remera, '#ff8a5c', 1.92, -0.03);
  g.add(malla(p, { roughness: 0.8 }), luces(v));
  return { grupo: g, alto: 2.8, piso: [5.72, 4.12, 0.06] };
}

export function pileta(F) {
  // pileta de lona con un pato inflable, manguera, heladerita y cartel de "HAY HIELO"
  const g = new T.Group(),
    p = estructura(),
    v = [];
  g.add(pared(mate(F, { roughness: 0.85 })));
  // zócalo salpicado y manchas de humedad
  const r = azarFijo(5);
  for (const y of [-2.35, -4.55]) p.push([CAJA, W, [0, y - 0.16, 0], [0, 0, 0], [5.66, 0.12, 4.06]]);
  let n = 0;
  for (const y of [-1.2, -3.45, -5.7]) {
    ventana(p, v, -1.75, y, VIDRIO[(n++ * 3 + 1) % 7], y !== -1.2);
    ventana(p, v, 1.75, y, VIDRIO[(n++ * 3 + 2) % 7]);
    for (const l of [-1, 1]) alCostado(p, v, l, y, VIDRIO[(n++ * 3) % 7]);
  }
  // persiana a medio bajar y el aire acondicionado que gotea en un balde
  for (let k = 0; k < 5; k++)
    p.push([CAJA, '#dfe6f2', [-1.75, -0.75 - k * 0.075, 2.08], [0, 0, 0], [0.92, 0.06, 0.04]]);
  p.push(
    [CAJA, W, [0.02, -1.5, 2.2], [0, 0, 0], [0.86, 0.5, 0.36]],
    [new T.TorusGeometry(0.17, 0.012, 6, 26), '#8794b0', [-0.11, -1.5, 2.385]],
    [new T.TorusGeometry(0.1, 0.012, 6, 20), '#8794b0', [-0.11, -1.5, 2.385]],
    ...[-0.4, -0.2, 0, 0.2, 0.4].map((a) => [
      CAJA,
      '#8794b0',
      [-0.11, -1.5, 2.385],
      [0, 0, a * 4],
      [0.33, 0.012, 0.01]
    ]),
    ...[-0.12, 0, 0.12].map((h) => [CAJA, '#c4cfe2', [0.29, -1.5 + h, 2.385], [0, 0, 0], [0.2, 0.03, 0.01]]),
    ...[-0.3, 0.3].map((x) => [CAJA, REJA, [0.02 + x, -1.78, 2.16], [0, 0, 0], [0.04, 0.05, 0.34]])
  );
  for (const h of [-1.86, -2.02, -2.28]) p.push([BOLITA, '#9cd2ff', [-0.2, h, 2.3], [0, 0, 0], [0.022, 0.04, 0.022]]);
  const hielo = cartelito('HAY HIELO', 1.3, '#f4f7ff', '#2456b8');
  hielo.position.set(0, -0.7, 2.05);
  hielo.rotation.z = 0.045;
  g.add(hielo);
  // pileta
  const X = 1.2,
    Z = -1.6,
    w = 2.9,
    d = 0.8,
    h = 0.56,
    LONA = '#3f8fe6';
  p.push(
    [CAJA, LONA, [X, h / 2, Z], [0, 0, 0], [w, h, d]],
    [CAJA, W, [X, h * 0.62, Z], [0, 0, 0], [w + 0.012, 0.09, d + 0.012]]
  );
  for (const l of [-1, 1]) {
    p.push(
      [cil(0.045, 0.045, w + 0.1, 12), W, [X, h, Z + (l * d) / 2], [0, 0, PI / 2]],
      [cil(0.045, 0.045, d + 0.1, 12), W, [X + (l * w) / 2, h, Z], [PI / 2, 0, 0]]
    );
    for (let k = 0; k < 5; k++)
      p.push([
        cil(0.028, 0.028, h, 10),
        W,
        [X - w / 2 + (k * w) / 4, h / 2, Z + l * (d / 2 + 0.03)],
        [l * -0.06, 0, 0]
      ]);
  }
  const agua = new T.Mesh(
    new T.BoxGeometry(w - 0.04, 0.02, d - 0.04),
    new T.MeshPhysicalMaterial({ color: '#63c3f5', roughness: 0.08, clearcoat: 1 })
  );
  agua.position.set(X, h - 0.03, Z);
  g.add(agua);
  for (let k = 0; k < 9; k++)
    p.push([
      BOLITA,
      '#dff3ff',
      [X - 1.2 + k * 0.3, h - 0.018, Z - 0.22 + ((k * 7) % 5) * 0.11],
      [0, 0, 0],
      [0.13, 0.004, 0.016]
    ]);
  // escalerita
  for (const l of [-1, 1])
    p.push([
      tubo(
        [
          [X - 1.1 + l * 0.12, 0, Z + 0.62],
          [X - 1.1 + l * 0.12, 0.72, Z + 0.46],
          [X - 1.1 + l * 0.12, 0.66, Z + 0.24]
        ],
        0.02,
        14
      ),
      '#8794b0'
    ]);
  for (const y of [0.18, 0.36, 0.54])
    p.push([CAJA, '#8794b0', [X - 1.1, y, Z + 0.6 - y * 0.2], [0, 0, 0], [0.25, 0.025, 0.05]]);
  // el pato, con anteojos de sol
  const pato = new T.Group(),
    q = [
      [new T.TorusGeometry(0.21, 0.105, 14, 30), W, [0, 0.02, 0], [PI / 2, 0, 0]],
      [new T.ConeGeometry(0.09, 0.18, 12), W, [-0.27, 0.12, 0], [0, 0, 0.85]],
      [cil(0.075, 0.1, 0.26, 16), W, [0.2, 0.2, 0], [0, 0, -0.12]],
      [BOLA, W, [0.235, 0.39, 0], [0, 0, 0], [0.135, 0.13, 0.125]],
      [BOLA, NARANJA, [0.385, 0.36, 0], [0, 0, 0], [0.085, 0.032, 0.07]],
      [CAJA, K, [0.33, 0.44, 0], [0, 0, 0.1], [0.05, 0.026, 0.24]]
    ];
  for (const l of [-1, 1]) q.push([BOLA, K, [0.35, 0.425, l * 0.062], [0, l * -0.25, 0], [0.026, 0.048, 0.054]]);
  pato.add(malla(q, { roughness: 0.35 }));
  pato.position.set(2.2, h, Z + 0.02);
  pato.scale.setScalar(1.45);
  pato.rotation.y = -1.0;
  g.add(pato);
  // sombrilla, silla, heladerita y salvavidas
  const sx = -2.2,
    sz = -1.45;
  p.push([cil(0.028, 0.028, 2.1, 10), W, [sx, 1.05, sz]], [BOLITA, W, [sx, 2.17, sz], [0, 0, 0], [0.05, 0.06, 0.05]]);
  for (let k = 0; k < 10; k++)
    p.push([
      new T.LatheGeometry(
        [
          [0, 0.36],
          [0.3, 0.3],
          [0.58, 0.16],
          [0.78, 0],
          [0.76, -0.02],
          [0.56, 0.13],
          [0, 0.33]
        ].map(([a, b]) => new T.Vector2(a, b)),
        5,
        (k * PI) / 5,
        PI / 5
      ),
      k % 2 ? W : NARANJA,
      [sx, 1.78, sz],
      [0.1, 0, -0.06]
    ]);
  p.push(...silla(-1.62, -1.5, 0.35));
  p.push(
    [CAJA, '#2f6fd0', [-2.42, 0.17, -0.55], [0, 0.2, 0], [0.5, 0.3, 0.34]],
    [CAJA, W, [-2.42, 0.35, -0.55], [0, 0.2, 0], [0.54, 0.07, 0.38]],
    [cil(0.045, 0.05, 0.2, 14), H[1], [-2.5, 0.48, -0.55]],
    [cil(0.018, 0.03, 0.09, 12), H[1], [-2.5, 0.62, -0.55]],
    [cil(0.045, 0.045, 0.13, 14), W, [-2.32, 0.45, -0.52]]
  );
  for (let k = 0; k < 8; k++) {
    const t = new T.TorusGeometry(0.2, 0.07, 12, 8, PI / 4);
    t.rotateZ((k * PI) / 4);
    p.push([t, k % 2 ? W : NARANJA, [2.68, 0.27, -0.5], [-0.28, -0.75, 0]]);
  }
  // la manguera que quedó abierta
  p.push([
    tubo(
      [
        [2.62, 0.6, -1.3],
        [2.68, 0.1, -0.95],
        [2.5, 0.03, 0.2],
        [2.64, 0.05, 1.2],
        [2.5, 0.16, 2.02],
        [2.42, -0.1, 2.24],
        [2.45, -0.75, 2.22],
        [2.52, -1.05, 2.26]
      ],
      0.028,
      70
    ),
    H[1]
  ]);
  for (let k = 0; k < 6; k++)
    p.push([BOLITA, '#9cd2ff', [2.54 + (k % 2) * 0.02, -1.15 - k * 0.14, 2.28], [0, 0, 0], [0.024, 0.05, 0.024]]);
  for (let k = 0; k < 5; k++)
    p.push([BOLITA, '#a9d8f7', [2.1 + r() * 0.5, 0.012, 0.3 + r() * 1.2], [0, 0, 0], [0.12, 0.006, 0.08]]);
  guirnalda(p, v, 2.75, -2, ['#7ccbff', '#ffffff', '#74f0c4', '#ffb694']);
  g.add(malla(p, { roughness: 0.6 }), luces(v));
  const anima = (t) => {
    pato.position.y = h + sin(t * 1.7) * 0.018;
    pato.position.x = 2.18 + sin(t * 0.35) * 0.12;
    pato.rotation.set(sin(t * 1.3) * 0.05, -1.05 + sin(t * 0.35 + 1) * 0.35, sin(t * 1.7 + 1) * 0.04);
  };
  anima(1.2);
  return { grupo: g, alto: 2.8, piso: [5.72, 4.12, 0.06], anima };
}

export function parrilla(F) {
  // la parrilla prendida, sillas de plástico apiladas, un enanito y la pintura que no alcanzó
  const g = new T.Group(),
    p = estructura(),
    v = [],
    r = azarFijo(17);
  g.add(ladrillos('#c8704e'));
  // pintaron desde arriba hasta donde dio la lata
  const pintura = F === '#C8704E' ? '#74B594' : F,
    borde = [[-2.6, 0]];
  for (let k = 0; k <= 26; k++) {
    const x = -2.6 + k * 0.2,
      y = -1.05 - (k > 15 ? (k - 15) * 0.07 : 0) - (Math.floor(k / 2) % 2 ? 0.26 : 0) - r() * 0.07;
    borde.push([x, y]);
  }
  borde.push([2.6, 0]);
  p.push([recorte(borde, 0.03, 0.004), pintura, [0, -0.15, 1.99]]);
  // chorreaduras, cada una desde donde termina la pintura
  for (const [k, largo] of [
    [4, 0.34],
    [9, 0.22],
    [15, 0.4],
    [17, 0.2]
  ]) {
    const [x, y] = borde[k + 1],
      y0 = y - 0.13;
    p.push(
      [cil(0.026, 0.026, largo + 0.2, 8), pintura, [x, y0 + 0.1 - largo / 2, 2.015]],
      [BOLITA, pintura, [x, y0 - largo, 2.015], [0, 0, 0], [0.038, 0.055, 0.032]]
    );
  }
  for (const l of [-1, 1]) p.push([CAJA, pintura, [2.805 * l, -0.75, 0], [0, 0, 0], [0.012, 1.1, 3.8]]);
  let n = 0;
  for (const y of [-1.2, -3.45, -5.7]) {
    for (const X of [-1.7, 0]) ventana(p, v, X, y, VIDRIO[(n++ * 3 + 2) % 7], y !== -1.2 || X < 0);
    if (y !== -1.2) ventana(p, v, 1.7, y, VIDRIO[(n++ * 3 + 2) % 7]);
    for (const l of [-1, 1]) alCostado(p, v, l, y, VIDRIO[(n++ * 3) % 7]);
  }
  // andamio colgante con el balde y el rodillo
  for (const l of [-1, 1])
    p.push(
      [cil(0.012, 0.012, 1.5, 6), W, [1.75 + l * 0.62, -0.87, 2.36]],
      [CAJA, REJA, [1.75 + l * 0.62, -0.1, 2.24], [0, 0, 0], [0.05, 0.06, 0.34]]
    );
  p.push(
    [CAJA, '#a9754f', [1.75, -1.62, 2.36], [0, 0, 0], [1.42, 0.07, 0.34]],
    [cil(0.14, 0.115, 0.24, 18), '#c4cfe2', [1.42, -1.46, 2.36]],
    [cil(0.128, 0.128, 0.02, 18), pintura, [1.42, -1.34, 2.36]],
    [new T.TorusGeometry(0.13, 0.009, 6, 20, PI), '#8794b0', [1.42, -1.34, 2.36]],
    [cil(0.055, 0.055, 0.3, 14), pintura, [2.0, -1.24, 2.2], [0, 0, PI / 2]],
    [
      tubo(
        [
          [2.0, -1.58, 2.34],
          [2.0, -1.42, 2.34],
          [2.2, -1.34, 2.26],
          [2.18, -1.24, 2.21]
        ],
        0.012,
        14
      ),
      '#8794b0'
    ],
    [cil(0.022, 0.022, 0.16, 10), NARANJA, [2.0, -1.52, 2.34]]
  );
  // la parrilla
  const X = -2.02,
    Z = -1.52,
    LAD = ['#c06a49', '#b36043', '#cc7855'];
  const muro = (x, y, z, w, h, d) => {
    // hiladas de ladrillo
    const f = Math.round(h / 0.1);
    for (let k = 0; k < f; k++) {
      const m = Math.max(1, Math.round(w / 0.24)),
        L = w / m;
      for (let i = 0; i < m; i++)
        p.push([
          CAJA,
          LAD[(k * 2 + i) % 3],
          [x - w / 2 + (i + 0.5) * L, y + (k + 0.5) * (h / f), z],
          [0, 0, 0],
          [L - 0.014, h / f - 0.014, d]
        ]);
    }
    p.push([CAJA, '#b9a698', [x, y + h / 2, z], [0, 0, 0], [w - 0.03, h - 0.02, d - 0.03]]);
  };
  muro(X, 0, Z, 1.5, 0.6, 0.86);
  p.push([CAJA, '#d5dbe8', [X, 0.64, Z + 0.02], [0, 0, 0], [1.62, 0.08, 0.96]]);
  for (const l of [-1, 1]) muro(X + 0.66 * l, 0.68, Z, 0.2, 0.7, 0.82);
  p.push(
    [CAJA, K, [X, 1.02, Z - 0.38], [0, 0, 0], [1.2, 0.7, 0.05]],
    [CAJA, '#d5dbe8', [X, 1.42, Z], [0, 0, 0], [1.62, 0.09, 0.94]]
  );
  const campana = new T.CylinderGeometry(0.3, 1.02, 0.62, 4);
  campana.rotateY(PI / 4);
  p.push([campana, LAD[0], [X, 1.77, Z], [0, 0, 0], [1.02, 1, 0.6]]);
  muro(X, 2.06, Z, 0.42, 0.55, 0.36);
  p.push([CAJA, '#d5dbe8', [X, 2.65, Z], [0, 0, 0], [0.56, 0.07, 0.5]]);
  // brasas y lo que hay arriba
  for (let k = 0; k < 24; k++)
    v.push([
      BOLITA,
      [NARANJA, '#ff9a5c', '#ff5a2a'][k % 3],
      [X - 0.5 + r() * 1, 0.71, Z - 0.22 + r() * 0.5],
      [r(), r(), 0],
      [0.06, 0.035, 0.05]
    ]);
  for (let k = 0; k < 13; k++)
    p.push([cil(0.011, 0.011, 0.66, 6), '#8794b0', [X - 0.52 + k * 0.087, 0.87, Z + 0.06], [PI / 2 - 0.12, 0, 0]]);
  const chorizo = (x, z, c, giro) =>
    p.push(
      [
        tubo(
          [
            [x - 0.1 * cos(giro), 0.925, z - 0.1 * sin(giro)],
            [x, 0.94, z + 0.02],
            [x + 0.1 * cos(giro), 0.925, z + 0.1 * sin(giro)]
          ],
          0.034,
          10
        ),
        c
      ],
      [BOLITA, c, [x - 0.1 * cos(giro), 0.925, z - 0.1 * sin(giro)], [0, 0, 0], [0.034, 0.034, 0.034]],
      [BOLITA, c, [x + 0.1 * cos(giro), 0.925, z + 0.1 * sin(giro)], [0, 0, 0], [0.034, 0.034, 0.034]]
    );
  for (let k = 0; k < 4; k++) chorizo(X - 0.38 + k * 0.17, Z + 0.24, k === 3 ? '#4a2a34' : '#c65f3c', 1.35);
  p.push(
    [BOLA, '#8a4a34', [X + 0.36, 0.93, Z + 0.17], [0, 0.4, 0], [0.17, 0.035, 0.12]],
    [BOLA, '#e9d3c0', [X + 0.44, 0.94, Z + 0.1], [0, 0.4, 0], [0.05, 0.034, 0.06]]
  );
  // tenedor largo y la pelota que se colgó hace años
  p.push(
    [CAJA, '#8794b0', [X + 0.77, 0.98, Z + 0.45], [0, 0, 0.06], [0.02, 0.5, 0.02]],
    [BOLA, W, [X + 0.56, 1.58, Z + 0.24], [0, 0, 0], [0.13, 0.13, 0.13]]
  );
  for (const [a, b] of [
    [0, 0],
    [1.1, 0.5],
    [-1.1, 0.5],
    [0.4, 1.3],
    [-0.6, -0.9]
  ])
    p.push([
      BOLITA,
      K,
      [X + 0.56 + sin(a) * cos(b) * 0.1, 1.58 + sin(b) * 0.1, Z + 0.24 + cos(a) * cos(b) * 0.1],
      [0, 0, 0],
      [0.042, 0.042, 0.042]
    ]);
  // mesa con mantel a cuadros, sifón y vasos
  const mx = 1.55,
    mz = -1.62;
  for (let i = 0; i < 9; i++)
    for (let k = 0; k < 5; k++)
      p.push([
        CAJA,
        (i + k) % 2 ? W : '#4f94e0',
        [mx - 0.6 + i * 0.15, 0.62, mz - 0.3 + k * 0.15],
        [0, 0, 0],
        [0.15, 0.03, 0.15]
      ]);
  for (let i = 0; i < 9; i++)
    p.push([CAJA, i % 2 ? '#4f94e0' : W, [mx - 0.6 + i * 0.15, 0.53, mz + 0.38], [0, 0, 0], [0.15, 0.2, 0.015]]);
  for (const a of [-0.55, 0.55])
    for (const b of [-0.26, 0.26]) p.push([CAJA, '#a9754f', [mx + a, 0.3, mz + b], [0, 0, 0], [0.06, 0.6, 0.06]]);
  p.push(
    [cil(0.075, 0.075, 0.24, 18), '#a9d8f7', [mx - 0.3, 0.75, mz + 0.05]],
    [cil(0.035, 0.07, 0.08, 16), '#a9d8f7', [mx - 0.3, 0.91, mz + 0.05]],
    [cil(0.03, 0.03, 0.08, 12), '#8794b0', [mx - 0.3, 0.98, mz + 0.05]],
    [CAJA, '#8794b0', [mx - 0.24, 0.98, mz + 0.05], [0, 0, -0.3], [0.13, 0.02, 0.025]],
    [cil(0.13, 0.1, 0.03, 20), W, [mx + 0.1, 0.65, mz + 0.12]],
    [BOLA, H[1], [mx + 0.1, 0.68, mz + 0.12], [0, 0, 0], [0.1, 0.05, 0.1]],
    [cil(0.04, 0.035, 0.1, 14), '#dff3ff', [mx + 0.4, 0.69, mz + 0.05]]
  );
  // cinco sillas apiladas
  for (let k = 0; k < 5; k++) p.push(...silla(2.52, -0.62, -0.5, k * 0.075));
  // enanito de jardín
  const ex = 2.52,
    ez = 0.62;
  p.push(
    [cil(0.17, 0.2, 0.05, 20), H[0], [ex, 0.025, ez]],
    [
      torno(
        [
          [0, 0],
          [0.17, 0],
          [0.185, 0.12],
          [0.13, 0.32],
          [0, 0.36]
        ],
        22
      ),
      '#2f6fd0',
      [ex, 0.05, ez]
    ],
    [new T.TorusGeometry(0.165, 0.02, 8, 24), K, [ex, 0.21, ez], [PI / 2, 0, 0]],
    [CAJA, '#d5dbe8', [ex, 0.21, ez + 0.18], [0, 0, 0], [0.06, 0.05, 0.02]],
    [BOLA, '#ffcdb5', [ex, 0.47, ez], [0, 0, 0], [0.125, 0.125, 0.12]],
    [new T.ConeGeometry(0.12, 0.24, 18), W, [ex, 0.385, ez + 0.075], [PI + 0.24, 0, 0], [1, 1, 0.6]],
    [BOLA, W, [ex, 0.45, ez + 0.085], [0, 0, 0], [0.105, 0.05, 0.05]],
    [BOLITA, '#ffb194', [ex, 0.49, ez + 0.13], [0, 0, 0], [0.034, 0.032, 0.03]],
    [new T.ConeGeometry(0.145, 0.38, 22), NARANJA, [ex + 0.02, 0.73, ez - 0.01], [-0.06, 0, -0.1]],
    [new T.TorusGeometry(0.13, 0.024, 8, 24), NARANJA, [ex, 0.555, ez], [PI / 2, 0, 0]]
  );
  for (const l of [-1, 1])
    p.push(
      [BOLITA, K, [ex + l * 0.045, 0.52, ez + 0.112], [0, 0, 0], [0.015, 0.02, 0.012]],
      [BOLA, '#2f6fd0', [ex + l * 0.175, 0.29, ez + 0.05], [0, 0, l * 0.5], [0.055, 0.11, 0.055]],
      [BOLITA, '#ffcdb5', [ex + l * 0.215, 0.2, ez + 0.11], [0, 0, 0], [0.042, 0.042, 0.042]]
    );
  // el enanito sostiene un chorizo pinchado
  p.push(
    [cil(0.009, 0.009, 0.52, 6), '#8794b0', [ex - 0.235, 0.4, ez + 0.14], [0.05, 0, 0.1]],
    [
      tubo(
        [
          [ex - 0.36, 0.64, ez + 0.15],
          [ex - 0.26, 0.67, ez + 0.16],
          [ex - 0.17, 0.65, ez + 0.15]
        ],
        0.032,
        10
      ),
      '#c65f3c'
    ],
    [BOLITA, '#c65f3c', [ex - 0.36, 0.64, ez + 0.15], [0, 0, 0], [0.032, 0.032, 0.032]],
    [BOLITA, '#c65f3c', [ex - 0.17, 0.65, ez + 0.15], [0, 0, 0], [0.032, 0.032, 0.032]]
  );
  guirnalda(p, v, 2.7, -2, ['#ffffff', '#ffb694', '#ffffff', '#9cc4ff']);
  const sale = humo(X, 2.7, Z, 1);
  g.add(malla(p, { roughness: 0.78 }), luces(v), sale.grupo);
  return { grupo: g, alto: 2.85, piso: [5.72, 4.12, 0.06], anima: sale.mover };
}
