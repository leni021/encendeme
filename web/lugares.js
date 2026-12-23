// Los lugares donde se arma la terraza. Cada uno recibe el color elegido y devuelve
// { grupo, alto: hasta dónde llega lo que tiene atrás, piso: [ancho, fondo, radio], anima(t): lo que se mueve }.
// Las casas de barrio están en casas.js.
import {
  T,
  PI,
  sin,
  cos,
  pintada,
  soldar,
  plano,
  losa,
  torno,
  tubo,
  cil,
  CAJA,
  BOLON,
  BOLITA,
  BLANCO as W,
  HOJA as H,
  VIDRIO,
  malla,
  luces,
  en,
  aro,
  azarFijo,
  humo
} from './piezas.js';
import { barrio, pileta, parrilla } from './casas.js';
const K2 = '#1b2133';

export const FACHADAS = {
  blanco: '#DDE5F3',
  terracota: '#C8704E',
  celeste: '#7FB2E8',
  verde: '#74B594',
  lila: '#A493DE',
  rosa: '#F29AC4',
  grafito: '#4A5674'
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
const LUGARES = {
  barrio,
  pileta,
  parrilla,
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
  casa(F) {
    // casona antigua: balcones de hierro, balaustrada, pérgola con glicinas y dos naranjos
    const g = new T.Group(),
      p = [
        [aro(5.98, 4.38, 0.16, 0.15, 0.1, -0.02, 0.02), W],
        [losa(plano(5.98, 4.38, 0.14), 0.12, -0.15), W],
        [losa(plano(5.84, 4.24, 0.12), 0.1, -0.26), '#e3e9f4'],
        [CAJA, F, [0, -4.75, 0], [0, 0, 0], [5.6, 9, 4]]
      ],
      v = [],
      K = '#27304a',
      r = azarFijo(11);
    for (let k = 0; k < 22; k++) p.push([CAJA, W, [-2.73 + k * 0.26, -0.35, 2.06], [0, 0, 0], [0.12, 0.13, 0.12]]);
    p.push([CAJA, W, [0, -0.45, 2.02], [0, 0, 0], [5.72, 0.05, 0.12]]);
    // balaustrada: atrás y a los costados
    const balaustre = torno(
      [
        [0, 0],
        [0.05, 0],
        [0.05, 0.03],
        [0.028, 0.06],
        [0.05, 0.14],
        [0.022, 0.26],
        [0.045, 0.3],
        [0.045, 0.33],
        [0, 0.33]
      ],
      10
    );
    for (let k = 0; k < 19; k++) p.push([balaustre, W, [-2.52 + k * 0.28, 0.06, -2.08]]);
    for (const l of [-1, 1]) {
      for (let k = 0; k < 6; k++) p.push([balaustre, W, [2.88 * l, 0.06, -1.78 + k * 0.28]]);
      p.push(
        [CAJA, W, [2.88 * l, 0.42, -1.05], [0, 0, 0], [0.15, 0.07, 1.98]],
        [CAJA, W, [2.86 * l, 0.27, -2.06], [0, 0, 0], [0.24, 0.5, 0.24]],
        [CAJA, W, [2.88 * l, 0.27, -0.12], [0, 0, 0], [0.22, 0.5, 0.22]],
        [BOLON, W, [2.86 * l, 0.63, -2.06], [0, 0, 0], [0.13, 0.13, 0.13]],
        [BOLON, W, [2.88 * l, 0.62, -0.12], [0, 0, 0], [0.12, 0.12, 0.12]]
      );
    }
    p.push([CAJA, W, [0, 0.42, -2.08], [0, 0, 0], [5.6, 0.07, 0.15]]);
    // fachada: puertas altas con arco y balcón
    const puerta = (X, y, n) => {
      p.push(
        [CAJA, W, [X, y, 2.01], [0, 0, 0], [0.92, 1.5, 0.06]],
        [cil(0.46, 0.46, 0.06, 32), W, [X, y + 0.75, 2.01], [PI / 2, 0, 0]],
        [CAJA, W, [X, y + 1.2, 2.05], [0, 0, 0], [0.16, 0.24, 0.1]],
        [CAJA, W, [X, y - 0.05, 2.062], [0, 0, 0], [0.045, 1.4, 0.02]],
        [CAJA, W, [X, y + 0.68, 2.062], [0, 0, 0], [0.76, 0.05, 0.02]],
        [CAJA, W, [X, y - 0.8, 2.16], [0, 0, 0], [1.24, 0.08, 0.36]]
      );
      const c = VIDRIO[(n * 3 + 1) % 7];
      v.push(
        [CAJA, c, [X, y, 2.045], [0, 0, 0], [0.76, 1.44, 0.01]],
        [cil(0.38, 0.38, 0.01, 32), c, [X, y + 0.72, 2.045], [PI / 2, 0, 0]]
      );
      for (let k = -4; k <= 4; k++) p.push([cil(0.011, 0.011, 0.42, 6), K, [X + k * 0.135, y - 0.55, 2.32]]);
      for (const h of [-0.34, -0.44, -0.74]) p.push([CAJA, K, [X, y + h, 2.32], [0, 0, 0], [1.14, 0.022, 0.022]]);
      for (let k = -3; k <= 3; k += 2)
        p.push([new T.TorusGeometry(0.055, 0.009, 5, 14), K, [X + k * 0.135, y - 0.6, 2.32]]);
      for (const l of [-1, 1]) p.push([CAJA, K, [X + 0.56 * l, y - 0.34, 2.19], [0, 0, 0], [0.022, 0.022, 0.26]]);
      if (n % 2 === 0)
        for (let k = 0; k < 9; k++)
          p.push([
            BOLITA,
            k % 3 === 1 ? '#a493de' : H[k % 3],
            [X - 0.42 + k * 0.105, y - 0.3 - (k % 2) * 0.09, 2.34],
            [0, k, 0],
            [0.09, 0.08, 0.075]
          ]);
    };
    let n = 0;
    for (const y of [-1.95, -4.6]) {
      for (const X of [-1.8, 0, 1.8]) puerta(X, y, n++);
      for (const X of [-2.7, -0.9, 0.9, 2.7])
        p.push(
          [CAJA, W, [X, y - 0.1, 2.02], [0, 0, 0], [0.17, 2.4, 0.07]],
          [CAJA, W, [X, y + 1.14, 2.04], [0, 0, 0], [0.26, 0.12, 0.13]]
        );
      p.push([CAJA, W, [0, y - 1.34, 2.01], [0, 0, 0], [5.72, 0.12, 0.14]]);
      for (const l of [-1, 1]) {
        p.push([CAJA, W, [2.8 * l, y, 0.2], [0, 0, 0], [0.06, 1.5, 0.9]]);
        v.push([CAJA, VIDRIO[(n++ * 3) % 7], [2.835 * l, y, 0.2], [0, 0, 0], [0.01, 1.36, 0.74]]);
      }
    }
    // pérgola
    for (const x of [-2.5, 2.5])
      for (const z of [-1.92, -1.25]) p.push([CAJA, W, [x, 1.2, z], [0, 0, 0], [0.09, 2.4, 0.09]]);
    for (const z of [-1.92, -1.25]) p.push([CAJA, W, [0, 2.4, z], [0, 0, 0], [5.4, 0.09, 0.08]]);
    for (let k = 0; k < 12; k++) p.push([CAJA, W, [-2.53 + k * 0.46, 2.48, -1.58], [0, 0, 0], [0.05, 0.07, 1.05]]);
    for (let k = 0; k < 74; k++) {
      const x = -2.65 + r() * 5.3,
        borde = Math.abs(x) > 2 ? 0.5 * r() : 0;
      p.push([
        BOLITA,
        H[k % 3],
        [x, 2.5 + r() * 0.12 - borde, -1.95 + r() * 0.75],
        [r(), r() * 3, r()],
        [0.15 + r() * 0.08, 0.075, 0.12]
      ]);
    }
    for (let k = 0; k < 17; k++) {
      // racimos de glicina
      const x = -2.5 + k * 0.312,
        z = k % 2 ? -1.24 : -1.6,
        l = 3 + ((k * 5) % 3);
      for (let m = 0; m < l; m++)
        p.push([
          BOLITA,
          m % 2 ? '#b7a6ee' : '#9480d8',
          [x + sin(m * 2 + k) * 0.02, 2.37 - m * 0.085, z],
          [0, 0, 0],
          [0.085 - m * 0.013, 0.06, 0.085 - m * 0.013]
        ]);
    }
    // naranjos
    for (const l of [-1, 1]) {
      const x = 2.42 * l,
        z = -0.72;
      p.push(
        [cil(0.21, 0.15, 0.3, 20), '#c8704e', [x, 0.16, z]],
        [cil(0.23, 0.23, 0.06, 20), '#d98563', [x, 0.31, z]],
        [cil(0.025, 0.035, 0.5, 8), '#6f5142', [x, 0.55, z]]
      );
      for (const [a, b, c, e] of [
        [0, 0.98, 0, 0.27],
        [0.15, 0.86, 0.08, 0.17],
        [-0.15, 0.88, 0.05, 0.18],
        [0.02, 1.14, -0.02, 0.18]
      ])
        p.push([BOLON, H[((e * 100) % 3) | 0], [x + a, b, z + c], [0, 0, 0], [e, e * 0.95, e]]);
      for (let k = 0; k < 8; k++) {
        const a = k * 2.4;
        p.push([
          BOLITA,
          '#ff7a3c',
          [x + cos(a) * 0.235, 0.84 + (k % 4) * 0.1, z + 0.08 + Math.abs(sin(a)) * 0.17],
          [0, 0, 0],
          [0.05, 0.05, 0.05]
        ]);
      }
    }
    g.add(malla(p, { roughness: 0.78 }), luces(v));
    return { grupo: g, alto: 2.75, piso: [5.72, 4.12, 0.08] };
  },
  cabana(F) {
    // refugio de montaña: troncos, piedra, nieve en la terraza y un muñeco con gorro de fiesta
    const g = new T.Group(),
      N = '#f7faff',
      M = F === FACHADAS.blanco ? '#a9754f' : F,
      T3 = '#6f4c38',
      p = [
        [losa(plano(6, 4.4, 0.3), 0.2, -0.26, 0.05), T3],
        [aro(6.04, 4.44, 0.5, 0.26, 0.2, -0.08, 0.08), N],
        [CAJA, M, [0, -4.8, 0], [0, 0, 0], [5.2, 9, 3.7]]
      ],
      v = [],
      r = azarFijo(23);
    // nieve amontonada en el borde y carámbanos
    for (let k = 0; k < 26; k++) {
      const x = -2.75 + k * 0.22;
      p.push([BOLITA, N, [x, -0.07 - r() * 0.05, 2.14], [0, 0, 0], [0.2, 0.1 + r() * 0.05, 0.12]]);
    }
    for (let k = 0; k < 24; k++) {
      const h = 0.13 + r() * 0.34;
      p.push([
        new T.ConeGeometry(0.035, h, 7),
        '#d5e5ff',
        [-2.75 + k * 0.24 + r() * 0.06, -0.24 - h / 2, 2.16],
        [PI, 0, 0]
      ]);
    }
    // troncos
    const alto = 0.34;
    for (let k = 0; k < 15; k++) {
      const y = -0.46 - k * alto,
        tono = new T.Color(M).multiplyScalar(k % 2 ? 1 : 0.9).getStyle();
      p.push([cil(0.182, 0.182, 5.9, 14), tono, [0, y, 1.84], [0, 0, PI / 2]]);
      for (const l of [-1, 1])
        p.push(
          [cil(0.182, 0.182, 4.1, 14), tono, [2.62 * l, y - alto / 2, 0.1], [PI / 2, 0, 0]],
          [cil(0.14, 0.14, 0.02, 16), '#e3c3a4', [2.955 * l, y, 1.84], [0, 0, PI / 2]],
          [cil(0.14, 0.14, 0.02, 16), '#e3c3a4', [2.62 * l, y - alto / 2, 2.155], [PI / 2, 0, 0]]
        );
    }
    let n = 0;
    for (const y of [-1.42, -3.6])
      for (const X of [-1.55, 0, 1.55]) {
        p.push(
          [CAJA, T3, [X, y, 2.02], [0, 0, 0], [0.96, 1.04, 0.1]],
          [CAJA, T3, [X, y, 2.085], [0, 0, 0], [0.05, 0.86, 0.02]],
          [CAJA, T3, [X, y + 0.06, 2.085], [0, 0, 0], [0.78, 0.05, 0.02]],
          [CAJA, T3, [X, y - 0.56, 2.1], [0, 0, 0], [1.1, 0.07, 0.24]],
          [BOLITA, N, [X, y - 0.5, 2.12], [0, 0, 0], [0.54, 0.07, 0.13]],
          [BOLITA, N, [X, y + 0.55, 2.06], [0, 0, 0], [0.52, 0.06, 0.09]]
        );
        v.push([CAJA, ['#ffb694', '#ffcdb5', '#ffa27c'][n++ % 3], [X, y, 2.075], [0, 0, 0], [0.78, 0.86, 0.01]]);
        for (const l of [-1, 1]) {
          p.push([CAJA, H[0], [X + 0.6 * l, y, 2.04], [0, 0, 0], [0.24, 1, 0.05]]);
          for (const h of [-0.3, 0, 0.3])
            p.push([CAJA, H[1], [X + 0.6 * l, y + h, 2.07], [0, 0, 0], [0.17, 0.05, 0.02]]);
        }
      }
    // chimenea de piedra
    const X = -2.2,
      Z = -1.5;
    for (let f = 0; f < 11; f++)
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * 4,
          c = Math.floor(a),
          u = a - c - 0.4,
          q = 0.34,
          pos = [
            [u * 2 * q, q],
            [q, -u * 2 * q],
            [-u * 2 * q, -q],
            [-q, u * 2 * q]
          ][c];
        p.push([
          BOLITA,
          ['#8b95ab', '#a3adc2', '#78829a', '#959fb5'][(r() * 4) | 0],
          [X + pos[0] + (f % 2 ? 0.05 : -0.03), 0.1 + f * 0.185, Z + pos[1]],
          [r(), r(), r()],
          [0.15 + r() * 0.03, 0.115, 0.12]
        ]);
      }
    p.push(
      [CAJA, '#6b7590', [X, 1, Z], [0, 0, 0], [0.68, 2, 0.68]],
      [CAJA, '#8b95ab', [X, 2.1, Z], [0, 0, 0], [0.94, 0.12, 0.94]],
      [BOLON, N, [X, 2.17, Z], [0, 0, 0], [0.5, 0.1, 0.5]],
      [cil(0.16, 0.16, 0.24, 16), '#5b657f', [X, 2.28, Z]]
    );
    const pino = (x, z, e) => {
      p.push([cil(0.07, 0.09, 0.4, 8), '#5b4438', [x, 0.15 * e, z]]);
      for (let k = 0; k < 4; k++) {
        const R = (0.5 - k * 0.11) * e,
          y = (0.52 + k * 0.38) * e;
        p.push(
          [new T.ConeGeometry(R, 0.6 * e, 14), H[k % 3], [x, y, z]],
          [new T.ConeGeometry(R * 0.64, 0.37 * e, 14), N, [x, y + 0.125 * e, z]]
        );
        for (let m = 0; m < 5; m++) {
          const a = m * 1.26 + k * 0.6;
          v.push([
            BOLITA,
            ['#9cc4ff', '#ffb694', '#b9f7de', '#ffffff'][(m + k) % 4],
            [x + cos(a) * R * 0.86, y - 0.21 * e, z + sin(a) * R * 0.86],
            [0, 0, 0],
            [0.034, 0.034, 0.034]
          ]);
        }
      }
    };
    pino(2.3, -1.45, 1.22);
    pino(-2.55, -0.45, 0.62);
    // esquíes clavados en la nieve
    for (const l of [-1, 1])
      p.push(
        [CAJA, l < 0 ? '#ff7a3c' : '#4f94e0', [1.42 + l * 0.05, 0.8, -1.86], [0.05, 0, l * -0.13], [0.11, 1.6, 0.025]],
        [CAJA, K2, [1.42 + l * 0.05, 0.72, -1.84], [0.05, 0, l * -0.13], [0.1, 0.16, 0.05]]
      );
    // muñeco de nieve
    const mx = 2.45,
      mz = 0.2;
    p.push(
      [BOLON, N, [mx, 0.2, mz], [0, 0, 0], [0.29, 0.25, 0.28]],
      [BOLON, N, [mx, 0.56, mz], [0, 0, 0], [0.215, 0.2, 0.21]],
      [BOLON, N, [mx, 0.86, mz], [0, 0, 0], [0.165, 0.16, 0.16]],
      [new T.TorusGeometry(0.155, 0.045, 8, 22), '#ff7a3c', [mx, 0.725, mz], [PI / 2, 0, 0]],
      [CAJA, '#ff7a3c', [mx - 0.1, 0.59, mz + 0.19], [-0.15, 0, 0.12], [0.08, 0.26, 0.03]],
      [new T.ConeGeometry(0.03, 0.17, 10), '#ff6b35', [mx - 0.02, 0.86, mz + 0.22], [PI / 2, 0, 0]],
      [new T.ConeGeometry(0.12, 0.3, 20), '#4f94e0', [mx + 0.03, 1.13, mz], [0, 0, -0.16]],
      [BOLITA, W, [mx + 0.055, 1.28, mz], [0, 0, 0], [0.042, 0.042, 0.042]]
    );
    for (const l of [-1, 1])
      p.push(
        [BOLITA, K2, [mx - 0.01 + l * 0.055, 0.91, mz + 0.147], [0, 0, 0], [0.02, 0.024, 0.014]],
        [
          tubo(
            [
              [mx + l * 0.18, 0.6, mz],
              [mx + l * 0.36, 0.72, mz + 0.03],
              [mx + l * 0.46, 0.92, mz + 0.05]
            ],
            0.016,
            10
          ),
          T3
        ],
        [
          tubo(
            [
              [mx + l * 0.41, 0.8, mz + 0.04],
              [mx + l * 0.52, 0.85, mz + 0.05]
            ],
            0.012,
            4
          ),
          T3
        ]
      );
    for (let k = 0; k < 5; k++)
      p.push([
        BOLITA,
        K2,
        [mx - 0.07 + k * 0.034, 0.8 - (k % 4 ? 0.014 : 0), mz + 0.15],
        [0, 0, 0],
        [0.011, 0.011, 0.009]
      ]);
    for (const h of [0.5, 0.6]) p.push([BOLITA, K2, [mx, h, mz + 0.207], [0, 0, 0], [0.02, 0.02, 0.012]]);
    for (const [x, z, e] of [
      [-1.25, -1.86, 0.4],
      [0.3, -1.9, 0.46],
      [2.55, -0.72, 0.24],
      [-2.6, 0.5, 0.22]
    ])
      p.push([BOLON, N, [x, 0.02, z], [0, 0, 0], [e, e * 0.42, e * 0.6]]);
    const h = humo(X, 2.4, Z, 1);
    g.add(malla(p, { roughness: 0.86 }), luces(v), h.grupo);
    return { grupo: g, alto: 2.9, piso: [5.6, 4, 0.3], anima: h.mover };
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
