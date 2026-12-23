// Herramientas para modelar: materiales y formas que usan la escena, los juguetes y los lugares.
import * as T from './tres.min.js';
export { T };
export const { PI, sin, cos, min, max, exp } = Math;
export const suave = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt));
export const mate = (color, extra = {}) =>
  new T.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0.02, ...extra });
export const pintada = (extra = {}) => mate('#ffffff', { vertexColors: true, ...extra });
export const CAJA = new T.BoxGeometry(1, 1, 1),
  BOLA = new T.SphereGeometry(1, 28, 20),
  BOLON = new T.SphereGeometry(1, 18, 12),
  BOLITA = new T.SphereGeometry(1, 10, 7);
export const cil = (a, b, h, n = 24) => new T.CylinderGeometry(a, b, h, n);
export const torno = (pts, n = 32) =>
  new T.LatheGeometry(
    pts.map(([x, y]) => new T.Vector2(x, y)),
    n
  );
export const tubo = (pts, r, n = 16) =>
  new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), n, r, 7);
// Junta piezas [geometría, color, posición, rotación, escala] en una sola malla, con el color en los vértices.
export function soldar(piezas) {
  const o = new T.Object3D();
  return T.mergeGeometries(
    piezas.map(([geo, color, p = [0, 0, 0], r = [0, 0, 0], e = [1, 1, 1]]) => {
      const g = geo.index ? geo.toNonIndexed() : geo.clone();
      g.deleteAttribute('uv');
      o.position.set(...p);
      o.rotation.set(...r);
      o.scale.set(...e);
      o.updateMatrix();
      g.applyMatrix4(o.matrix);
      const c = new T.Color(color),
        n = g.attributes.position.count,
        a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
      g.setAttribute('color', new T.Float32BufferAttribute(a, 3));
      return g;
    })
  );
}
// Rectángulo de puntas redondeadas y su versión con volumen, acostada
export const plano = (w, d, r) => {
  const c = new T.Shape(),
    x = w / 2,
    y = d / 2;
  c.moveTo(-x + r, -y);
  c.lineTo(x - r, -y);
  c.absarc(x - r, -y + r, r, -PI / 2, 0);
  c.lineTo(x, y - r);
  c.absarc(x - r, y - r, r, 0, PI / 2);
  c.lineTo(-x + r, y);
  c.absarc(-x + r, y - r, r, PI / 2, PI);
  c.lineTo(-x, -y + r);
  c.absarc(-x + r, -y + r, r, PI, PI * 1.5);
  return c;
};
export const volumen = (f, h, bisel = 0.03, seg = 3) =>
  new T.ExtrudeGeometry(f, {
    depth: h - bisel * 2,
    bevelEnabled: bisel > 0,
    bevelThickness: bisel,
    bevelSize: bisel,
    bevelSegments: seg,
    curveSegments: 18
  });
export const losa = (f, h, y, bisel = 0.03) => {
  const g = volumen(f, h, bisel);
  g.rotateX(-PI / 2);
  g.translate(0, y + bisel, 0);
  return g;
};

// ---------- Para armar los lugares ----------
export const BLANCO = '#f6f8fc',
  CEMENTO = '#b6bfce',
  HOJA = ['#2f7a5e', '#3f9474', '#27664f'],
  VIDRIO = ['#22304f', '#9cc4ff', '#ffb694', '#dbe9ff', '#5f86c9', '#22304f', '#ffcdb5'];
export const malla = (p, extra, sombra = true) => {
  const m = new T.Mesh(soldar(p), pintada(extra));
  m.castShadow = sombra;
  m.receiveShadow = true;
  return m;
};
export const luces = (p) => new T.Mesh(soldar(p), new T.MeshBasicMaterial({ vertexColors: true })); // vidrios encendidos
export const en = (x, y, z, giro) => {
  const c = cos(giro),
    s = sin(giro);
  return (dx, dy, dz) => [x + dx * c + dz * s, y + dy, z - dx * s + dz * c];
};
export const aro = (w, d, r, borde, h, y, bisel = 0.03) => {
  const f = plano(w, d, r);
  f.holes.push(plano(w - borde * 2, d - borde * 2, Math.max(0.02, r - borde)));
  return losa(f, h, y, bisel);
};
// números al azar pero siempre los mismos
export const azarFijo = (n) => () => {
  n = (n * 16807) % 2147483647;
  return n / 2147483647;
};
// humo de chimenea: nubecitas que suben y se deshacen
export const humo = (x, y, z, e = 1) => {
  const g = new T.Group(),
    N = 8,
    q = document.createElement('canvas');
  q.width = q.height = 64;
  const c = q.getContext('2d'),
    d = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  d.addColorStop(0, 'rgba(226,234,250,.9)');
  d.addColorStop(0.45, 'rgba(206,218,242,.5)');
  d.addColorStop(1, 'rgba(196,210,240,0)');
  c.fillStyle = d;
  c.fillRect(0, 0, 64, 64);
  const map = new T.CanvasTexture(q);
  for (let i = 0; i < N; i++) g.add(new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthWrite: false })));
  const mover = (t) =>
    g.children.forEach((m, i) => {
      const u = (t * 0.13 + i / N) % 1;
      m.position.set(x + sin(u * 5 + i) * 0.06 * e + u * u * 0.5 * e, y + u * 1.4 * e, z);
      m.scale.setScalar((0.24 + u * 0.75) * e);
      m.material.opacity = 0.75 * min(1, u * 6) * (1 - u);
    });
  mover(0.8);
  return { grupo: g, mover };
};
