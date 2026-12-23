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
