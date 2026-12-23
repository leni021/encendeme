// Los lugares donde se arma la terraza. Cada uno recibe el color elegido y devuelve
// { grupo, alto: hasta dónde llega lo que tiene atrás, piso: [ancho, fondo, radio] }.
import {
  T,
  PI,
  sin,
  cos,
  mate,
  pintada,
  soldar,
  plano,
  volumen,
  losa,
  torno,
  tubo,
  cil,
  CAJA,
  BOLA,
  BOLITA
} from './piezas.js';

export const FACHADAS = {
  blanco: '#DDE5F3',
  terracota: '#C8704E',
  celeste: '#7FB2E8',
  verde: '#74B594',
  lila: '#A493DE',
  grafito: '#4A5674'
};
const W = '#f6f8fc',
  H = ['#2f7a5e', '#3f9474', '#27664f'],
  VIDRIO = ['#22304f', '#9cc4ff', '#ffb694', '#dbe9ff', '#5f86c9', '#22304f', '#ffcdb5'];
const malla = (p, extra, sombra = true) => {
  const m = new T.Mesh(soldar(p), pintada(extra));
  m.castShadow = sombra;
  m.receiveShadow = true;
  return m;
};
const luces = (p) => new T.Mesh(soldar(p), new T.MeshBasicMaterial({ vertexColors: true })); // vidrios encendidos
const en = (x, y, z, giro) => {
  const c = cos(giro),
    s = sin(giro);
  return (dx, dy, dz) => [x + dx * c + dz * s, y + dy, z - dx * s + dz * c];
};
const aro = (w, d, r, borde, h, y, bisel = 0.03) => {
  const f = plano(w, d, r);
  f.holes.push(plano(w - borde * 2, d - borde * 2, Math.max(0.02, r - borde)));
  return losa(f, h, y, bisel);
};
// techo a dos aguas: prisma con la cumbrera a lo largo de x
const dosAguas = (largo, fondo, alto) => {
  const s = new T.Shape();
  s.moveTo(-fondo / 2, 0);
  s.lineTo(fondo / 2, 0);
  s.lineTo(0, alto);
  s.closePath();
  const g = new T.ExtrudeGeometry(s, { depth: largo, bevelEnabled: false });
  g.translate(0, 0, -largo / 2);
  g.rotateY(PI / 2);
  return g;
};
const macetas = () => {
  const v = [];
  for (const l of [-1, 1]) {
    const x = 2.35 * l,
      z = -1.35;
    v.push([cil(0.2, 0.15, 0.3, 20), W, [x, 0.16, z]], [cil(0.215, 0.215, 0.05, 20), '#cfd7e6', [x, 0.3, z]]);
    for (let k = 0; k < 15; k++) {
      const a = k * 2.4,
        d = 0.06 + (k % 3) * 0.06;
      v.push([
        BOLITA,
        H[k % 3],
        [x + cos(a) * d, 0.4 + (k % 5) * 0.09, z + sin(a) * d],
        [0, a, 0.7],
        [0.13, 0.035, 0.07]
      ]);
    }
  }
  return malla(v, { roughness: 0.85 });
};
const isla = (borde, tierra) => [
  [losa(plano(5.98, 4.38, 1.06), 0.2, -0.23, 0.05), borde],
  [losa(plano(5.76, 4.16, 1), 0.5, -0.66, 0.07), tierra[0]],
  [losa(plano(5.1, 3.5, 0.95), 0.46, -1.08, 0.12), tierra[1]],
  [losa(plano(3.9, 2.5, 0.9), 0.44, -1.48, 0.14), tierra[2]],
  [losa(plano(2.4, 1.3, 0.55), 0.4, -1.84, 0.13), tierra[2]]
];

const LUGARES = {
  edificio(F) {
    const g = new T.Group(),
      p = [
        [aro(5.98, 4.38, 1.06, 0.19, 0.17, -0.02), W],
        [losa(plano(5.98, 4.38, 1.06), 0.16, -0.2), W],
        [losa(plano(5.78, 4.18, 0.98), 0.13, -0.33), W],
        [losa(plano(5.6, 4, 0.92), 9, -9.3, 0), F],
        [losa(plano(5.7, 4.1, 0.95), 0.09, -2.13), W],
        [losa(plano(5.7, 4.1, 0.95), 0.09, -4.23), W]
      ],
      v = [],
      h = [];
    const ventana = (x, y, z, giro, n) => {
      const a = en(x, y, z, giro),
        R = [0, giro, 0];
      p.push(
        [CAJA, W, a(0, 0, 0.01), R, [0.62, 0.96, 0.07]],
        [CAJA, W, a(0, -0.52, 0.06), R, [0.76, 0.07, 0.17]],
        [CAJA, W, a(0, 0, 0.058), R, [0.035, 0.84, 0.02]],
        [CAJA, W, a(0, 0.12, 0.058), R, [0.5, 0.03, 0.02]]
      );
      v.push([CAJA, VIDRIO[(n * 5) % 7], a(0, 0, 0.047), R, [0.5, 0.84, 0.01]]);
      if (n % 3 === 1) {
        p.push([CAJA, '#56617a', a(0, -0.43, 0.15), R, [0.6, 0.13, 0.15]]);
        for (let k = 0; k < 7; k++)
          h.push([
            BOLITA,
            H[k % 3],
            a(-0.25 + k * 0.083, -0.33 + (k % 3) * 0.025, 0.15),
            [0, 0, 0],
            [0.075, 0.075, 0.075]
          ]);
      }
    };
    let n = 0;
    for (let f = 0; f < 4; f++) {
      const y = -1.24 - f * 1.05;
      for (let k = -2; k <= 2; k++) ventana(k * 0.86, y, 2, 0, n++);
      for (const l of [-1, 1]) for (let k = -1; k <= 1; k++) ventana(2.8 * l, y, k * 0.95, (l * PI) / 2, n++);
    }
    g.add(malla([...p, ...h], { roughness: 0.8 }, false), luces(v), macetas());
    return { grupo: g, alto: 0, piso: [5.72, 4.12, 0.95] };
  },
  torre(F) {
    // vidriada, con baranda transparente
    const g = new T.Group(),
      p = [],
      v = [];
    let n = 0;
    for (let f = 0; f < 8; f++) {
      const y = -0.18 - f * 1.02;
      p.push([losa(plano(5.98, 4.38, 0.6), 0.17, y), F], [losa(plano(5.62, 4.02, 0.5), 0.86, y - 0.86, 0), '#1d2c50']);
      for (let k = 0; k <= 8; k++)
        p.push([CAJA, '#e6ecf8', [-2.32 + k * 0.58, y - 0.43, 2.02], [0, 0, 0], [0.035, 0.86, 0.03]]);
      for (let k = 0; k < 8; k++)
        v.push([
          CAJA,
          ['#27406f', '#9cc4ff', '#27406f', '#6f98da', '#ffb694', '#27406f', '#cfe2ff'][(n++ * 3 + f) % 7],
          [-2.03 + k * 0.58, y - 0.43, 2.012],
          [0, 0, 0],
          [0.53, 0.82, 0.01]
        ]);
      for (const l of [-1, 1])
        for (let k = 0; k < 5; k++) {
          if (k < 5) p.push([CAJA, '#e6ecf8', [2.82 * l, y - 0.43, -1.45 + k * 0.725], [0, 0, 0], [0.03, 0.86, 0.035]]);
          if (k < 4)
            v.push([
              CAJA,
              ['#27406f', '#6f98da', '#27406f', '#cfe2ff'][(n++ + f) % 4],
              [2.812 * l, y - 0.43, -1.09 + k * 0.725],
              [0, 0, 0],
              [0.01, 0.82, 0.67]
            ]);
        }
    }
    const baranda = new T.Mesh(
      aro(5.9, 4.3, 0.58, 0.035, 0.26, 0.0, 0),
      new T.MeshPhysicalMaterial({
        color: '#a9d2ff',
        transparent: true,
        opacity: 0.28,
        roughness: 0.05,
        clearcoat: 1,
        depthWrite: false
      })
    );
    p.push([aro(5.94, 4.34, 0.6, 0.07, 0.045, 0.25, 0.01), W]);
    // antena parabólica
    p.push(
      [cil(0.035, 0.035, 0.5, 10), '#aab6cd', [-2.2, 0.25, -1.45]],
      [
        torno(
          [
            [0, 0],
            [0.16, 0.03],
            [0.3, 0.12],
            [0.31, 0.13],
            [0.16, 0.05],
            [0, 0.02]
          ],
          28
        ),
        W,
        [-2.2, 0.52, -1.42],
        [1.1, 0.5, 0]
      ],
      [BOLITA, '#8794b0', [-2.12, 0.66, -1.22], [0, 0, 0], [0.035, 0.035, 0.035]]
    );
    g.add(malla(p, { roughness: 0.55 }, false), luces(v), baranda, macetas());
    g.children[3].position.set(0.0, 0, 0);
    return { grupo: g, alto: 0, piso: [5.8, 4.2, 0.52] };
  },
  barrio(F) {
    // ladrillo a la vista, hierros de espera, tanque y ropa colgada
    const g = new T.Group(),
      C = '#b6bfce',
      q = document.createElement('canvas');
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
    const casa = new T.BoxGeometry(5.6, 9, 4),
      uv = casa.attributes.uv,
      nn = casa.attributes.normal;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (Math.abs(nn.getX(i)) > 0.5 ? 4 : 5.6), uv.getY(i) * 9);
    const muro = new T.Mesh(casa, mate(F, { map: tx, roughness: 0.9 }));
    muro.position.y = -4.7;
    muro.receiveShadow = true;
    g.add(muro);
    const p = [
        [losa(plano(5.92, 4.32, 0.1), 0.2, -0.2), C],
        [aro(5.92, 4.32, 0.1, 0.12, 0.09, -0.02, 0.015), C]
      ],
      v = [];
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
    let n = 0;
    for (const y of [-1.2, -3.45, -5.7]) {
      for (const X of [-1.7, 0, 1.7]) {
        p.push(
          [CAJA, W, [X, y, 2], [0, 0, 0], [1.02, 1.02, 0.08]],
          [CAJA, C, [X, y - 0.56, 2.05], [0, 0, 0], [1.16, 0.08, 0.2]]
        );
        v.push([CAJA, VIDRIO[(n++ * 3 + 1) % 7], [X, y, 2.045], [0, 0, 0], [0.88, 0.88, 0.01]]);
        for (let k = -3; k <= 3; k++)
          p.push([CAJA, '#27304a', [X + k * 0.13, y, 2.1], [0, 0, 0], [0.022, 0.94, 0.022]]);
        for (const h of [-0.3, 0.3]) p.push([CAJA, '#27304a', [X, y + h, 2.1], [0, 0, 0], [0.9, 0.022, 0.022]]);
      }
      for (const l of [-1, 1]) {
        p.push([CAJA, W, [2.8 * l, y, 0.3], [0, 0, 0], [0.08, 0.9, 0.9]]);
        v.push([CAJA, VIDRIO[(n++ * 3) % 7], [2.846 * l, y, 0.3], [0, 0, 0], [0.01, 0.76, 0.76]]);
      }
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
  },
  casa(F) {
    // casa con jardín, sobre una isla de pasto
    const g = new T.Group(),
      p = isla('#4c9a6b', ['#8a6650', '#6f5142', '#5a4237']),
      v = [],
      Z = -1.66,
      T1 = '#41507a';
    p.push(
      [CAJA, F, [0, 0.86, Z], [0, 0, 0], [4.5, 1.72, 0.94]],
      [CAJA, W, [0, 0.08, Z], [0, 0, 0], [4.58, 0.16, 1.02]],
      [dosAguas(4.95, 1.42, 0.95), T1, [0, 1.7, Z]],
      [CAJA, W, [0, 1.71, Z + 0.7], [0, 0, 0], [4.98, 0.07, 0.07]]
    );
    for (let k = 1; k < 5; k++)
      p.push([CAJA, '#53648f', [0, 1.7 + k * 0.19, Z + 0.715 - k * 0.142], [0.93, 0, 0], [4.95, 0.03, 0.04]]);
    for (const l of [-1, 1]) p.push([CAJA, W, [2.48 * l, 2.175, Z + 0.355], [0.929, 0, 0], [0.05, 0.07, 1.2]]);
    p.push(
      [CAJA, '#b9654a', [1.55, 2.62, Z - 0.12], [0, 0, 0], [0.34, 0.7, 0.34]],
      [CAJA, W, [1.55, 2.98, Z - 0.12], [0, 0, 0], [0.42, 0.08, 0.42]]
    );
    // mansarda con ventana redonda
    p.push(
      [CAJA, F, [-0.25, 2.2, Z + 0.42], [0, 0, 0], [0.8, 0.55, 0.5]],
      [
        (() => {
          const d = dosAguas(0.72, 0.98, 0.36);
          d.rotateY(PI / 2);
          return d;
        })(),
        T1,
        [-0.25, 2.46, Z + 0.36]
      ],
      [new T.TorusGeometry(0.17, 0.035, 10, 28), W, [-0.25, 2.25, Z + 0.68]]
    );
    v.push([cil(0.16, 0.16, 0.02, 24), '#ffb694', [-0.25, 2.25, Z + 0.67], [PI / 2, 0, 0]]);
    for (const X of [-1.86, 1.86]) {
      p.push(
        [CAJA, W, [X, 1.02, Z + 0.48], [0, 0, 0], [0.56, 0.82, 0.07]],
        [CAJA, W, [X, 1.02, Z + 0.525], [0, 0, 0], [0.03, 0.72, 0.02]],
        [CAJA, W, [X, 1.06, Z + 0.525], [0, 0, 0], [0.46, 0.03, 0.02]],
        [CAJA, '#56617a', [X, 0.57, Z + 0.56], [0, 0, 0], [0.56, 0.12, 0.14]]
      );
      v.push([CAJA, X < 0 ? '#ffb694' : '#cfe2ff', [X, 1.02, Z + 0.515], [0, 0, 0], [0.45, 0.7, 0.01]]);
      for (let k = 0; k < 6; k++)
        p.push([
          BOLITA,
          k % 2 ? '#a493de' : H[1],
          [X - 0.22 + k * 0.09, 0.66 + (k % 3) * 0.02, Z + 0.57],
          [0, 0, 0],
          [0.065, 0.065, 0.065]
        ]);
    }
    for (const l of [-1, 1]) {
      for (let k = 0; k < 9; k++)
        p.push(
          [CAJA, W, [2.74 * l, 0.2, -0.86 + k * 0.23], [0, 0, 0], [0.035, 0.4, 0.1]],
          [new T.ConeGeometry(0.07, 0.08, 4), W, [2.74 * l, 0.43, -0.86 + k * 0.23], [0, PI / 4, 0], [0.35, 1, 1]]
        );
      for (const h of [0.13, 0.29]) p.push([CAJA, '#dfe6f2', [2.76 * l, h, 0.06], [0, 0, 0], [0.025, 0.05, 1.98]]);
    }
    // árbol y arbustos
    p.push(
      [cil(0.07, 0.1, 1.1, 10), '#6f5142', [-2.42, 0.5, -1.02]],
      ...[
        [-2.42, 1.45, -1.02, 0.46],
        [-2.68, 1.2, -0.94, 0.3],
        [-2.16, 1.24, -0.9, 0.3],
        [-2.4, 1.78, -1.05, 0.3]
      ].map(([a, b, c, e], i) => [BOLA, H[i % 3], [a, b, c], [0, i, 0], [e, e * 0.92, e]]),
      ...[
        [2.42, 0.2, -1.12, 0.27],
        [2.1, 0.16, -1.02, 0.2],
        [-1.2, 0.16, -1.05, 0.2],
        [1.2, 0.15, -1.04, 0.19]
      ].map(([a, b, c, e], i) => [BOLA, H[(i + 1) % 3], [a, b, c], [0, 0, 0], [e, e * 0.85, e]])
    );
    g.add(malla(p, { roughness: 0.85 }), luces(v));
    return { grupo: g, alto: 2.95, piso: [5.5, 3.9, 0.86] };
  },
  cabana(F) {
    // cabaña de troncos en la nieve
    const g = new T.Group(),
      p = isla('#f2f6fe', ['#cad7ee', '#7c88a4', '#5f6a86']),
      v = [],
      Z = -1.66,
      N = '#f7faff',
      M = F === FACHADAS.blanco ? '#a9754f' : F;
    p.push([CAJA, M, [0, 0.85, Z - 0.03], [0, 0, 0], [4.1, 1.66, 0.84]]);
    for (let k = 0; k < 8; k++) {
      p.push([cil(0.112, 0.112, 4.5, 14), M, [0, 0.13 + k * 0.205, Z + 0.42], [0, 0, PI / 2]]);
      for (const l of [-1, 1])
        p.push(
          [cil(0.113, 0.113, 0.9, 14), M, [2.05 * l, 0.23 + k * 0.205, Z], [PI / 2, 0, 0]],
          [cil(0.08, 0.08, 0.02, 14), '#e3c3a4', [2.255 * l, 0.13 + k * 0.205, Z + 0.42], [0, 0, PI / 2]],
          [cil(0.08, 0.08, 0.02, 14), '#e3c3a4', [2.05 * l, 0.23 + k * 0.205, Z + 0.455], [PI / 2, 0, 0]]
        );
    }
    p.push([dosAguas(4.7, 1.5, 1.1), '#5b4438', [0, 1.72, Z]]);
    for (const l of [-1, 1]) p.push([CAJA, N, [0, 2.36, Z + 0.4 * l], [0.972 * l, 0, 0], [4.95, 0.15, 1.42]]);
    p.push([cil(0.13, 0.13, 4.95, 14), N, [0, 2.87, Z], [0, 0, PI / 2]]);
    for (let k = 0; k < 12; k++)
      p.push([BOLITA, N, [-2.36 + k * 0.43, 1.82 - (k % 3) * 0.03, Z + 0.8], [0, 0, 0], [0.25, 0.1, 0.1]]);
    p.push(
      [CAJA, '#8b95ab', [1.45, 2.75, Z - 0.1], [0, 0, 0], [0.38, 0.9, 0.38]],
      [BOLA, N, [1.45, 3.21, Z - 0.1], [0, 0, 0], [0.25, 0.09, 0.25]]
    );
    for (const X of [-1.86, 1.86]) {
      p.push(
        [CAJA, '#6f4c38', [X, 0.98, Z + 0.54], [0, 0, 0], [0.58, 0.72, 0.07]],
        [CAJA, '#6f4c38', [X, 0.98, Z + 0.585], [0, 0, 0], [0.035, 0.6, 0.02]],
        [CAJA, '#6f4c38', [X, 1, Z + 0.585], [0, 0, 0], [0.46, 0.035, 0.02]],
        [BOLA, N, [X, 0.63, Z + 0.6], [0, 0, 0], [0.32, 0.06, 0.09]]
      );
      v.push([CAJA, '#ffb694', [X, 0.98, Z + 0.575], [0, 0, 0], [0.46, 0.6, 0.01]]);
    }
    const pino = (x, z, e) => {
      p.push([cil(0.07, 0.09, 0.4, 8), '#5b4438', [x, 0.15 * e, z]]);
      for (let k = 0; k < 4; k++) {
        const R = (0.52 - k * 0.11) * e,
          y = (0.55 + k * 0.4) * e;
        p.push(
          [new T.ConeGeometry(R, 0.62 * e, 12), H[k % 3], [x, y, z]],
          [new T.ConeGeometry(R * 0.62, 0.37 * e, 12), N, [x, y + 0.135 * e, z]]
        );
      }
    };
    pino(-2.48, -0.78, 1.05);
    pino(2.5, -0.9, 1.22);
    for (const [x, z, e] of [
      [-1.2, -1.02, 0.3],
      [1.05, -1, 0.26],
      [2.42, 0.1, 0.2],
      [-2.5, 0.12, 0.18]
    ])
      p.push([BOLA, N, [x, 0.02, z], [0, 0, 0], [e, e * 0.5, e * 0.7]]);
    g.add(malla(p, { roughness: 0.88 }), luces(v));
    return { grupo: g, alto: 3.1, piso: [5.5, 3.9, 0.86] };
  },
  muelle(F) {
    // muelle de madera con sombrilla
    const g = new T.Group(),
      p = [
        [losa(plano(5.94, 4.34, 0.14), 0.14, -0.17, 0.025), '#94694c'],
        [CAJA, '#6f4e3b', [0, -0.24, 1.75], [0, 0, 0], [5.7, 0.2, 0.2]],
        [CAJA, '#6f4e3b', [0, -0.24, -1.75], [0, 0, 0], [5.7, 0.2, 0.2]]
      ],
      C = F === FACHADAS.blanco ? '#4f94e0' : F;
    for (const x of [-2.6, -0.88, 0.88, 2.6])
      for (const z of [1.78, -1.78]) {
        p.push(
          [cil(0.14, 0.16, 2.4, 14), '#7c5943', [x, -1.35, z]],
          ...[-0.62, -0.69, -0.76].map((y) => [new T.TorusGeometry(0.158, 0.028, 8, 22), W, [x, y, z], [PI / 2, 0, 0]])
        );
      }
    // baranda de sogas atrás
    for (const x of [-2.75, -1.4, 0, 1.4, 2.75])
      p.push(
        [cil(0.065, 0.075, 0.72, 12), '#94694c', [x, 0.34, -1.98]],
        [BOLITA, W, [x, 0.72, -1.98], [0, 0, 0], [0.085, 0.06, 0.085]]
      );
    for (let k = 0; k < 4; k++) {
      const x = -2.75 + k * 1.375;
      p.push([
        tubo(
          [
            [x, 0.58, -1.98],
            [x + 0.69, 0.42, -1.98],
            [x + 1.375, 0.58, -1.98]
          ],
          0.025,
          12
        ),
        W
      ]);
    }
    // sombrilla
    const X = 2.18,
      Z = -1.25;
    p.push([cil(0.035, 0.035, 2.7, 10), W, [X, 1.35, Z]], [BOLITA, W, [X, 2.86, Z], [0, 0, 0], [0.06, 0.07, 0.06]]);
    for (let k = 0; k < 10; k++)
      p.push([
        new T.LatheGeometry(
          [
            [0, 0.5],
            [0.32, 0.42],
            [0.68, 0.24],
            [0.98, 0],
            [0.96, -0.02],
            [0.66, 0.2],
            [0, 0.46]
          ].map(([a, b]) => new T.Vector2(a, b)),
          5,
          (k * PI) / 5,
          PI / 5
        ),
        k % 2 ? W : C,
        [X, 2.32, Z],
        [-0.08, 0, 0.1]
      ]);
    // reposera
    const a = en(-2.12, 0, -1.12, 0.5);
    for (const l of [-0.27, 0.27])
      p.push(
        [CAJA, '#c99a72', a(l, 0.33, 0.1), [0.62, 0.5, 0], [0.045, 0.05, 0.95]],
        [CAJA, '#c99a72', a(l, 0.3, -0.05), [-0.62, 0.5, 0], [0.045, 0.05, 0.8]],
        [CAJA, '#c99a72', a(l, 0.56, -0.42), [1.05, 0.5, 0], [0.045, 0.05, 0.75]]
      );
    for (let k = 0; k < 5; k++)
      p.push(
        [CAJA, k % 2 ? W : C, a(-0.2 + k * 0.1, 0.3, 0.12), [0.16, 0.5, 0], [0.1, 0.02, 0.75]],
        [CAJA, k % 2 ? W : C, a(-0.2 + k * 0.1, 0.6, -0.4), [1.08, 0.5, 0], [0.1, 0.02, 0.72]]
      );
    // salvavidas
    for (let k = 0; k < 8; k++) {
      const t = new T.TorusGeometry(0.31, 0.095, 12, 8, PI / 4);
      t.rotateZ((k * PI) / 4);
      p.push([t, k % 2 ? W : '#ff6b35', [0, -0.72, 2.12]]);
    }
    const agua = new T.Mesh(
      cil(3.45, 3.45, 0.12, 72),
      new T.MeshPhysicalMaterial({ color: '#2f7fd6', roughness: 0.12, clearcoat: 1, transparent: true, opacity: 0.9 })
    );
    agua.position.y = -2.1;
    const e = [[new T.TorusGeometry(3.42, 0.05, 8, 90), W, [0, -2.03, 0], [PI / 2, 0, 0]]];
    for (const x of [-2.6, -0.88, 0.88, 2.6])
      for (const z of [1.78, -1.78])
        e.push([new T.TorusGeometry(0.26, 0.028, 6, 26), '#e4f1ff', [x, -2.03, z], [PI / 2, 0, 0], [1, 1, 0.4]]);
    for (let k = 0; k < 9; k++)
      e.push([
        BOLITA,
        '#8fc4ff',
        [cos(k * 2.4) * (1 + k * 0.22), -2.035, 1 + sin(k * 2.4) * (0.6 + k * 0.12)],
        [0, k, 0],
        [0.3, 0.008, 0.04]
      ]);
    g.add(malla(p, { roughness: 0.78 }), agua, malla(e, { roughness: 0.6 }, false));
    return { grupo: g, alto: 2.85, piso: [5.8, 4.2, 0.1] };
  }
};
export const hacerLugar = (cual, color) => (LUGARES[cual] || LUGARES.edificio)(FACHADAS[color] || FACHADAS.blanco);
