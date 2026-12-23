// La terraza en 3D: cartel con el nombre, cohetes en botellas, el perro y la ciudad atrás.
// Los fuegos se dibujan en el canvas de atrás (motor.js); acá iluminan la escena.
import { T, PI, sin, cos, min, max, exp, suave, mate, pintada, soldar, plano, losa, tubo } from './piezas.js';
import { hacerJuguetes, repartir, VISIBLES } from './juguetes.js';
import { hacerLugar } from './lugares.js';

const ALTO = 1 / 726; // las letras miden 1 de alto
const DIST = 9; // distancia de la cámara: fija, así la perspectiva no cambia entre pantallas
const PIE = 0.9; // altura a la que apoya el cartel
// Paletas del cartel: el color avanza de la primera a la última letra
const PALETAS = {
  blanco: ['#EFF4FF', '#EFF4FF'],
  aurora: ['#35DDAE', '#38ACF0', '#7863F2'],
  oceano: ['#74DDF2', '#3A97EE', '#355CE2'],
  uva: ['#C6B0FF', '#8B67F0', '#5B3BD2'],
  bosque: ['#93E5AE', '#38B682', '#1C876E'],
  fuego: ['#FFA06A', '#F1683A', '#D6402C']
};

class Mundo {
  constructor(lienzo, glifos, motor) {
    this.lienzo = lienzo;
    this.glifos = glifos;
    this.motor = motor;
    this.quieto = motor.quieto;
    const r = (this.r = new T.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true }));
    r.outputColorSpace = T.SRGBColorSpace;
    r.toneMapping = T.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.02;
    r.shadowMap.enabled = true;
    r.shadowMap.type = T.PCFSoftShadowMap;
    this.pr = min(1.75, devicePixelRatio || 1);
    this.lentos = 0;
    const s = (this.s = new T.Scene());
    this.cam = new T.PerspectiveCamera(40, 1, 0.5, 90);

    const pm = new T.PMREMGenerator(r);
    s.environment = pm.fromScene(new T.RoomEnvironment(), 0.04).texture;
    s.environmentIntensity = 0.2;
    pm.dispose();
    s.add(new T.HemisphereLight('#a8c0f0', '#1a2440', 0.62));
    const luna = new T.DirectionalLight('#eef3ff', 1.75);
    luna.position.set(4.5, 8.5, 6.5);
    luna.castShadow = true;
    luna.shadow.mapSize.set(1024, 1024);
    luna.shadow.radius = 5;
    luna.shadow.bias = -0.0006;
    luna.shadow.normalBias = 0.03;
    Object.assign(luna.shadow.camera, { left: -6, right: 6, top: 5, bottom: -4, near: 1, far: 24 });
    s.add(luna);
    const atras = new T.DirectionalLight('#86aef5', 1.3);
    atras.position.set(-5, 5, -5);
    s.add(atras);
    this.destellos = [0, 1, 2].map(() => {
      const l = new T.PointLight('#fff', 0, 60, 1.1);
      l.position.set(0, 4, -3);
      s.add(l);
      return l;
    });
    this.letras = [];
    this.bichos = {};
    this.volando = [];
    this.yaw = 0;
    this.pitch = 0;
    this.giro = 0;
    this.arrastre = 0;
    this.mira = { x: 0, y: 0.3 };
    this.punta = { x: 0, y: 0 };
    this.f = null;
    this.t = 0;
    this.rayo = new T.Raycaster();
    this.verCartel = 1;
    this.verGrande = 0;
    this.estilo = {};
    this.fondos = {};
    this.armarSosten();
    this.armarJuguetes();
    this.armarGrande();
  }

  // ---------- lugar ----------
  vestir(e) {
    const a = this.estilo;
    this.estilo = { ...e };
    if (a.lugar !== e.lugar || a.fachada !== e.fachada) this.armarLugar(e);
    if (a.piso !== e.piso) {
      const m = this.piso.material;
      m.map?.dispose();
      m.map = this.textura(e.piso);
      m.roughness = { baldosas: 0.58, damero: 0.3, madera: 0.6, pasto: 1, nieve: 0.9 }[e.piso];
      m.needsUpdate = true;
    }
    if (a.fondo !== e.fondo) {
      for (const k in this.fondos) this.fondos[k].visible = false;
      if (!this.fondos[e.fondo]) {
        this.lote = this.fondos[e.fondo] = new T.Group();
        this.s.add(this.lote);
        this[e.fondo]();
      }
      this.fondos[e.fondo].visible = true;
    }
    for (const q of ['perro', 'gato']) if (a[q] !== e[q]) this.armarBicho(q, e[q], !!a[q]);
    if (a.cartel !== e.cartel || a.luces !== e.luces || a.lugar !== e.lugar) {
      this.pintar();
      if (a.cartel && a.luces !== e.luces)
        this.letras.forEach((l) => {
          l.toco = this.t;
        });
    }
  }
  textura(tipo) {
    const q = document.createElement('canvas');
    q.width = q.height = 256;
    const x = q.getContext('2d'),
      r = azar(7);
    let rep = 0.62;
    if (tipo === 'damero') {
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          x.fillStyle = (i + j) % 2 ? '#14161c' : '#c9ced8';
          x.fillRect(i * 64, j * 64, 64, 64);
        }
    } else if (tipo === 'madera') {
      rep = 0.5;
      for (let i = 0; i < 6; i++) {
        const y = (i * 256) / 6,
          v = r() * 22;
        x.fillStyle = `rgb(${104 + v},${72 + v * 0.8},${52 + v * 0.6})`;
        x.fillRect(0, y, 256, 43);
        x.fillStyle = 'rgba(30,18,12,.22)';
        for (let k = 0; k < 7; k++) x.fillRect(0, y + r() * 42, 256, 1);
        x.fillStyle = '#1d1512';
        x.fillRect(0, y, 256, 2.5);
        x.fillRect(r() * 250, y, 2.5, 43);
      }
    } else if (tipo === 'pasto') {
      rep = 0.8;
      x.fillStyle = '#2f5a3c';
      x.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 2600; i++) {
        const v = r();
        x.strokeStyle = v < 0.5 ? '#264b32' : v < 0.85 ? '#3b704b' : '#4f8a5f';
        x.beginPath();
        const a = r() * 256,
          b = r() * 256;
        x.moveTo(a, b);
        x.lineTo(a + r() * 4 - 2, b - 3 - r() * 5);
        x.stroke();
      }
    } else if (tipo === 'nieve') {
      rep = 0.7;
      x.fillStyle = '#f1f5fd';
      x.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 260; i++) {
        const a = r() * 256,
          b = r() * 256,
          c = 4 + r() * 16;
        const g = x.createRadialGradient(a, b, 0, a, b, c);
        g.addColorStop(0, r() < 0.5 ? 'rgba(200,214,240,.4)' : 'rgba(255,255,255,.8)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g;
        x.fillRect(a - c, b - c, c * 2, c * 2);
      }
    } else {
      x.fillStyle = '#8d9ab6';
      x.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          const v = 176 + ((i * 7 + j * 11) % 5) * 6;
          x.fillStyle = `rgb(${v},${v + 9},${v + 25})`;
          x.fillRect(i * 64 + 2, j * 64 + 2, 60, 60);
        }
    }
    const tx = new T.CanvasTexture(q);
    tx.colorSpace = T.SRGBColorSpace;
    tx.wrapS = tx.wrapT = T.RepeatWrapping;
    tx.repeat.set(rep, rep);
    tx.anisotropy = 8;
    return tx;
  }
  montana() {
    const r = azar(41),
      p = [],
      cono = (R, h, l) => new T.ConeGeometry(R, h, l, 1).toNonIndexed();
    for (const [z, x0, alto, tono, nieve] of [
      [-38, 46, 8.5, '#22345f', '#8ba4d2'],
      [-27, 34, 5.6, '#192950', '#6480b4']
    ])
      for (let x = -x0; x < x0; x += 5 + r() * 3.4) {
        const h = alto * (0.7 + r() * 0.5),
          R = h * (0.75 + r() * 0.2),
          g = r() * 6,
          y = z < -30 ? -6.4 : -6.8;
        p.push(
          [cono(R, h, 5), tono, [x, y + h / 2, z], [0, g, 0]],
          [cono(R * 0.34, h * 0.34, 5), nieve, [x, y + h * 0.832, z + 0.02], [0, g, 0]]
        );
      }
    for (let i = 0; i < 150; i++) {
      const z = -13 - r() * 9,
        x = (r() - 0.5) * (30 - z),
        e = 1 + r() * 1.1,
        y = -6.4 - z * 0.06 + r() * 0.4;
      for (let k = 0; k < 3; k++)
        p.push([
          cono((0.7 - k * 0.17) * e, 1.05 * e, 7),
          ['#101d3b', '#142445', '#0e1934'][i % 3],
          [x, y + (0.5 + k * 0.55) * e, z],
          [0, k, 0]
        ]);
    }
    this.silueta(p);
    const luz = new T.Mesh(new T.PlaneGeometry(140, 12), new T.MeshBasicMaterial({ color: '#0e1934', fog: false }));
    luz.position.set(0, -11.6, -14);
    this.lote.add(luz);
  }
  playa() {
    const r = azar(9),
      mar = new T.Mesh(new T.PlaneGeometry(240, 80), new T.MeshBasicMaterial({ color: '#13254a', fog: false }));
    mar.rotation.x = -PI / 2;
    mar.position.set(0, -4.6, -52);
    this.lote.add(mar);
    const p = [],
      lx = 15;
    p.push([new T.PlaneGeometry(240, 0.12), '#5f86c9', [0, -4.5, -91]]);
    for (let i = 0; i < 70; i++) {
      const z = -16 - i * 1.02,
        a = 2.6 - i * 0.02;
      p.push([
        new T.BoxGeometry(a * (0.25 + r()), 0.01, 0.12),
        i % 3 ? '#8fb4f0' : '#dbe8ff',
        [lx * (-z / 40) + (r() - 0.5) * a, -4.58, z]
      ]);
    }
    for (let i = 0; i < 26; i++)
      p.push([new T.BoxGeometry(1.4 + r() * 3, 0.01, 0.07), '#24457f', [(r() - 0.5) * 60, -4.58, -14 - r() * 45]]);
    for (const [x, z, R, h] of [
      [-17, -58, 7, 3.4],
      [-9, -62, 5, 2.2]
    ])
      p.push([new T.SphereGeometry(1, 20, 10), '#213864', [x, -4.8, z], [0, 0, 0], [R, h, 2]]);
    const q = [];
    for (const [x, z, alto, inc] of [
      [-4.6, -2.6, 6.6, 0.07],
      [4.9, -3.4, 7.4, -0.06],
      [8.4, -6, 6.4, 0.12],
      [-8.6, -6.4, 6.6, -0.09]
    ]) {
      let cx = x,
        cy = -5.2,
        an = inc;
      for (let k = 0; k < 10; k++) {
        const s = alto / 10;
        q.push([
          new T.CylinderGeometry(0.13 - k * 0.005, 0.165 - k * 0.005, s * 1.06, 10),
          k % 2 ? '#7a8297' : '#646c82',
          [cx + (sin(an) * s) / 2, cy + s / 2, z],
          [0, 0, -an]
        ]);
        cx += sin(an) * s;
        cy += cos(an) * s;
        an *= 1.13;
      }
      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * PI * 2 + x;
        let r0 = 0,
          y0 = cy;
        for (let m = 0; m < 5; m++) {
          const c = 0.4 - m * 0.33,
            L = 0.42;
          q.push([
            new T.SphereGeometry(1, 10, 6),
            m % 2 ? '#2f7a5e' : '#3f9474',
            [cx + cos(a) * (r0 + (L / 2) * cos(c)), y0 + (sin(c) * L) / 2, z + sin(a) * (r0 + (L / 2) * cos(c))],
            [0, -a, c],
            [L * 0.64, 0.035, 0.17 - m * 0.025]
          ]);
          r0 += L * cos(c);
          y0 += sin(c) * L;
        }
      }
    }
    this.silueta(p);
    this.lote.add(new T.Mesh(soldar(q), pintada({ roughness: 0.9, fog: false })));
  }
  armarLugar(e) {
    // el lugar elegido, con su color; el piso toma la forma que le toca
    if (this.lugar) {
      this.s.remove(this.lugar.grupo);
      this.lugar.grupo.traverse((m) => {
        m.geometry?.dispose();
        m.material?.map?.dispose();
        m.material?.dispose();
      });
    }
    this.lugar = hacerLugar(e.lugar, e.fachada);
    this.alturaLugar = this.lugar.alto;
    this.s.add(this.lugar.grupo);
    this.pop = this.t;
    if (!this.piso) {
      this.piso = new T.Mesh(undefined, mate('#fff'));
      this.piso.receiveShadow = true;
      this.s.add(this.piso);
    }
    this.piso.geometry?.dispose();
    this.piso.geometry = losa(plano(...this.lugar.piso), 0.06, -0.05, 0);
  }
  cielo() {} // solo estrellas
  campo() {
    // lomas, un molino y una casita con luz
    const p = [],
      loma = (x, z, R, h, c) => p.push([new T.SphereGeometry(1, 40, 20), c, [x, -6.2, z], [0, 0, 0], [R, h, 3]]);
    for (const [x, R, h] of [
      [-26, 17, 7],
      [-4, 20, 6.2],
      [20, 18, 7.4]
    ])
      loma(x, -38, R, h, '#22365f');
    for (const [x, R, h] of [
      [-15, 13, 4.6],
      [6, 14, 3.9],
      [24, 12, 5]
    ])
      loma(x, -28, R, h, '#1a2b4f');
    for (const [x, R, h] of [
      [-9, 11, 2.7],
      [11, 12, 2.4],
      [0, 14, 1.6]
    ])
      loma(x, -19, R, h, '#122040');
    for (let i = 0; i < 16; i++) {
      const x = -18 + i * 2.5 + sin(i * 7) * 1.1,
        e = 0.5 + (i % 3) * 0.16,
        y = -3.4 + sin(i * 3.1) * 0.4;
      p.push(
        [new T.SphereGeometry(1, 12, 8), '#0f1b37', [x, y + e, -18.5], [0, 0, 0], [e, e * 1.1, 0.3]],
        [new T.BoxGeometry(0.1, 1.4, 0.1), '#0f1b37', [x, y - 0.3, -18.5]]
      );
    }
    const mx = 12.6,
      my = 0.1,
      mz = -26,
      C = '#5a75b0';
    p.push([new T.CylinderGeometry(0.1, 0.42, 5, 4), C, [mx, my - 1.4, mz]]);
    for (let k = 0; k < 12; k++)
      p.push([
        new T.BoxGeometry(0.26, 1.05, 0.03),
        k % 2 ? C : '#7e99d2',
        [mx + cos((k * PI) / 6) * 0.72, my + 1.2 + sin((k * PI) / 6) * 0.72, mz + 0.2],
        [0, 0.35, (k * PI) / 6 - PI / 2]
      ]);
    p.push(
      [new T.BoxGeometry(1.5, 0.9, 0.5), '#2a3f70', [-7.6, -2.1, -18.2]],
      [new T.CylinderGeometry(0.02, 1.15, 0.7, 4), '#1c2d55', [-7.6, -1.3, -18.2], [0, PI / 4, 0]],
      [new T.BoxGeometry(0.26, 0.32, 0.02), '#ffb694', [-7.9, -2.1, -17.9]],
      [new T.BoxGeometry(0.26, 0.32, 0.02), '#cfe2ff', [-7.2, -2.1, -17.9]]
    );
    this.silueta(p);
  }
  silueta(p, extra = {}) {
    this.lote.add(new T.Mesh(soldar(p), new T.MeshBasicMaterial({ vertexColors: true, fog: false, ...extra })));
  }
  ciudad() {
    // lejos y más abajo: se insinúa, no compite con la terraza
    const r = azar(2028),
      caja = new T.BoxGeometry(1, 1, 1),
      p = [],
      luces = [];
    for (const [z, x0, bajo, alto, tono, luz, prob] of [
      [-34, 46, -2.4, 1.5, '#22335d', '#4f6da6', 0.08],
      [-25, 36, -3.6, -0.5, '#1a294d', '#6f92cc', 0.1],
      [-17, 26, -4.9, -2.4, '#131f3e', '#6d8cc6', 0.09]
    ]) {
      let x = -x0;
      while (x < x0) {
        const w = 1.9 + r() * 2.6,
          h = bajo + r() * r() * (alto - bajo);
        p.push([caja, tono, [x + w / 2, h - 12, z], [0, 0, 0], [w, 24, 1]]);
        const que = r();
        if (que < 0.22)
          p.push(
            [new T.CylinderGeometry(0.34, 0.34, 0.6, 10), tono, [x + w * 0.5, h + 0.55, z]],
            [new T.ConeGeometry(0.4, 0.22, 10), tono, [x + w * 0.5, h + 0.95, z]],
            [caja, tono, [x + w * 0.5, h + 0.15, z], [0, 0, 0], [0.4, 0.3, 0.4]]
          );
        else if (que < 0.34)
          p.push(
            [new T.SphereGeometry(w * 0.3, 18, 10), tono, [x + w / 2, h, z]],
            [new T.CylinderGeometry(0.03, 0.06, 1, 6), tono, [x + w / 2, h + w * 0.3 + 0.4, z]]
          );
        else if (que < 0.52) {
          p.push([caja, tono, [x + w * 0.35, h + 0.6, z], [0, 0, 0], [0.05, 1.2, 0.05]]);
          for (let k = 0; k < 3; k++)
            p.push([caja, tono, [x + w * 0.35, h + 1.1 - k * 0.16, z], [0, 0, 0], [0.6 - k * 0.13, 0.04, 0.04]]);
        } else if (que < 0.72) p.push([caja, tono, [x + w * 0.55, h + 0.5, z], [0, 0, 0], [w * 0.5, 1, 1]]);
        for (let y = h - 0.5; y > h - 7; y -= 0.6)
          for (let a = x + 0.35; a < x + w - 0.25; a += 0.5)
            if (r() < prob) luces.push([caja, luz, [a, y, z + 0.52], [0, 0, 0], [0.17, 0.25, 0.01]]);
        x += w + (r() < 0.3 ? 0.3 : 0);
      }
    }
    p.push(
      [new T.CylinderGeometry(0.3, 0.46, 9, 4), '#3a4f82', [-9.6, -3.9, -24], [0, PI / 4, 0]],
      [new T.ConeGeometry(0.3, 0.55, 4), '#526aa3', [-9.6, 0.87, -24], [0, PI / 4, 0]]
    ); // Obelisco
    this.silueta([...p, ...luces]);
  }
  // ---------- cartel ----------
  armarSosten() {
    this.cartelG = new T.Group();
    this.cartelG.position.set(0, 0, -0.7);
    this.s.add(this.cartelG);
    const metal = mate('#8b96ad', { roughness: 0.35, metalness: 0.7 }),
      caja = new T.BoxGeometry(1, 1, 1);
    this.vigas = [0, 1].map(() => {
      const v = new T.Mesh(caja, metal);
      v.castShadow = true;
      this.cartelG.add(v);
      return v;
    });
    this.patas = new T.InstancedMesh(new T.CylinderGeometry(0.035, 0.035, 1, 8), metal, 28);
    this.patas.castShadow = true;
    this.patas.frustumCulled = false;
    this.cartelG.add(this.patas);
    this.anchoViga = 1;
    this.formas = new Map();
    this.foquito = new T.SphereGeometry(0.04, 12, 8);
    this.brillo = new T.PointLight('#cfe2ff', 3, 7, 1.6);
    this.brillo.position.set(0, 1.3, 1.5);
    this.cartelG.add(this.brillo);
  }
  forma(ch) {
    // contorno de la letra → volumen con canto redondeado, más el lugar de las lamparitas
    if (this.formas.has(ch)) return this.formas.get(ch);
    const g = this.glifos[ch];
    let f = { w: 0.5 };
    if (g?.p) {
      const s = new T.ShapePath();
      const k = ALTO;
      for (const [, tipo, nums] of g.p.matchAll(/([MLQCZ])([^MLQCZ]*)/g)) {
        const n = nums
          .trim()
          .split(' ')
          .map((v, i) => (i % 2 ? -v * k : v * k));
        if (tipo === 'M') s.moveTo(n[0], n[1]);
        else if (tipo === 'L') s.lineTo(n[0], n[1]);
        else if (tipo === 'Q') s.quadraticCurveTo(...n);
        else if (tipo === 'C') s.bezierCurveTo(...n);
      }
      const geo = new T.ExtrudeGeometry(s.toShapes(), {
        depth: 0.26,
        bevelEnabled: true,
        bevelThickness: 0.035,
        bevelSize: 0.022,
        bevelSegments: 3,
        curveSegments: 6
      });
      geo.translate((-g.w * k) / 2, 0, -0.13);
      {
        const p = geo.attributes.position,
          c = new Float32Array(p.count * 3);
        for (let i = 0; i < p.count; i++) c.fill(0.8 + 0.24 * min(1.1, max(0, p.getY(i))), i * 3, i * 3 + 3);
        geo.setAttribute('color', new T.Float32BufferAttribute(c, 3));
      }
      const tubos = [],
        halos = [];
      for (const sh of s.toShapes())
        for (const c of [sh, ...sh.holes]) {
          const pts = c.getSpacedPoints(Math.max(14, Math.round(c.getLength() / 0.075))).slice(0, -1);
          const via = new T.CatmullRomCurve3(
            pts.map((p) => new T.Vector3(p.x - (g.w * k) / 2, p.y, 0)),
            true,
            'catmullrom',
            0.15
          );
          tubos.push(new T.TubeGeometry(via, pts.length * 2, 0.034, 7, true));
          halos.push(new T.TubeGeometry(via, pts.length, 0.085, 7, true));
        }
      f = {
        w: g.w * k,
        geo,
        luces: this.lamparas(ch, g.w * k),
        neon: tubos.length ? T.mergeGeometries(tubos) : null,
        halo: halos.length ? T.mergeGeometries(halos) : null
      };
    } else if (ch !== ' ') {
      // emojis y letras que no están: una placa con el dibujo
      const q = document.createElement('canvas');
      q.width = q.height = 128;
      const x = q.getContext('2d');
      x.fillStyle = '#10141d';
      x.fillRect(0, 0, 128, 128);
      x.font = '88px Dela, Hanken, sans-serif';
      x.fillStyle = '#fff';
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText(ch, 64, 70);
      const tx = new T.CanvasTexture(q);
      tx.colorSpace = T.SRGBColorSpace;
      const geo = new T.BoxGeometry(1, 1, 0.26);
      geo.translate(0, 0.5, 0);
      f = { w: 1.1, geo, tx };
    }
    this.formas.set(ch, f);
    return f;
  }
  lamparas(ch, w) {
    // una hilera por el medio del trazo: se achica la letra hasta que queda su esqueleto
    const N = 150,
      q = document.createElement('canvas');
    q.width = N * 1.6;
    q.height = N * 1.5;
    const x = q.getContext('2d', { willReadFrequently: true });
    const px = N / 1.24;
    x.font = `${(px * 1000) / 726}px Dela`;
    x.textAlign = 'center';
    x.fillText(ch, q.width / 2, N * 1.12);
    const W = q.width,
      H = q.height,
      d = x.getImageData(0, 0, W, H).data,
      a = new Float32Array(W * H);
    for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3] > 120 ? 1e3 : 0;
    for (let j = 1; j < H - 1; j++)
      for (let i = 1; i < W - 1; i++) {
        const p = j * W + i;
        if (a[p]) a[p] = min(a[p], a[p - 1] + 1, a[p - W] + 1, a[p - W - 1] + 1.41, a[p - W + 1] + 1.41);
      }
    for (let j = H - 2; j > 0; j--)
      for (let i = W - 2; i > 0; i--) {
        const p = j * W + i;
        if (a[p]) a[p] = min(a[p], a[p + 1] + 1, a[p + W] + 1, a[p + W + 1] + 1.41, a[p + W - 1] + 1.41);
      }
    const cand = [];
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) if (a[j * W + i] > px * 0.055) cand.push([i, j, a[j * W + i]]);
    cand.sort((m, n) => n[2] - m[2]);
    const sep = px * 0.155,
      puntos = [];
    for (const c of cand) {
      if (puntos.length > 34) break;
      if (puntos.every((p) => (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 > sep * sep)) puntos.push(c);
    }
    return puntos.map(([i, j]) => [(i - W / 2) / px, (N * 1.12 - j) / px]);
  }
  cartel(texto, golpe = 0.06) {
    const nuevas = [...texto],
      viejas = this.letras.filter((l) => !l.chau);
    let k = 0;
    while (k < nuevas.length && k < viejas.length && viejas[k].ch === nuevas[k]) k++;
    viejas.slice(k).forEach((l) => {
      l.chau = this.t;
    });
    nuevas.slice(k).forEach((ch, i) => this.letras.push(this.crearLetra(ch, k + i, this.t + i * golpe)));
    this.acomodar();
  }
  crearLetra(ch, i, t0) {
    const f = this.forma(ch),
      g = new T.Group(),
      l = {
        ch,
        f,
        g,
        t0,
        y: this.quieto || this.motor.sinCaer ? 0 : 1.9,
        v: 0,
        x: null,
        piso: 0,
        salto: 0,
        gira: (Math.random() - 0.5) * 0.9,
        tinta: new T.Color(),
        mat: []
      };
    if (f.geo) {
      l.cara = f.tx
        ? new T.MeshBasicMaterial({ map: f.tx })
        : new T.MeshStandardMaterial({ emissiveIntensity: 0, roughness: 0.34, metalness: 0, vertexColors: true });
      l.canto = new T.MeshStandardMaterial({ roughness: 0.4, metalness: 0.1 });
      const cuerpo = (l.cuerpo = new T.Mesh(
        f.geo,
        f.tx ? [l.canto, l.canto, l.canto, l.canto, l.cara, l.canto] : [l.cara, l.canto]
      ));
      cuerpo.castShadow = true;
      cuerpo.userData.letra = l;
      g.add(cuerpo);
      l.mat.push(l.cara, l.canto);
      l.brillo = this.sprite('#fff', 2.5);
      l.brillo.position.set(0, 0.5, -0.3);
      g.add(l.brillo);
      l.mat.push(l.brillo.material);
      if (f.luces?.length) {
        l.foco = new T.MeshBasicMaterial({ toneMapped: false });
        l.aro = new T.MeshStandardMaterial({ roughness: 0.5 });
        const a = new T.InstancedMesh(this.foquito, l.foco, f.luces.length),
          b = new T.InstancedMesh(this.foquito, l.aro, f.luces.length),
          o = new T.Object3D();
        f.luces.forEach(([x, y], n) => {
          o.position.set(x, y, 0.182);
          o.scale.setScalar(1);
          o.updateMatrix();
          a.setMatrixAt(n, o.matrix);
          o.position.z = 0.166;
          o.scale.set(1.62, 1.62, 0.45);
          o.updateMatrix();
          b.setMatrixAt(n, o.matrix);
        });
        l.focos = new T.Group();
        l.focos.add(a, b);
        g.add(l.focos);
        l.mat.push(l.foco, l.aro);
      }
      if (f.neon) {
        l.gas = new T.MeshBasicMaterial({ toneMapped: false });
        l.aire = new T.MeshBasicMaterial({
          toneMapped: false,
          transparent: true,
          blending: T.AdditiveBlending,
          depthWrite: false
        });
        l.neon = new T.Group();
        l.neon.add(new T.Mesh(f.neon, l.gas), new T.Mesh(f.halo, l.aire));
        g.add(l.neon);
        l.mat.push(l.gas, l.aire);
      }
    }
    g.visible = false;
    this.cartelG.add(g);
    return l;
  }
  pintar() {
    // el color avanza a lo largo del nombre, así siempre combina
    const L = this.letras.filter((l) => !l.chau && l.ch !== ' '),
      e = this.estilo,
      P = (PALETAS[e.cartel] || PALETAS.blanco).map((c) => new T.Color(c)),
      blanco = !PALETAS[e.cartel] || e.cartel === 'blanco',
      W = new T.Color('#fff');
    L.forEach((l, i) => {
      const u = (L.length > 1 ? i / (L.length - 1) : 0.5) * (P.length - 1),
        k = min(P.length - 2, Math.floor(u));
      l.tinta.copy(P[k]).lerp(P[k + 1], u - k);
      if (!l.cara) return;
      const modo = e.luces || 'lamparitas',
        neon = modo === 'neon' && l.neon;
      l.modo = modo;
      if (l.cara.emissive) {
        l.cara.color.copy(l.tinta);
        l.cara.emissive.copy(l.tinta);
      }
      l.canto.color.set(blanco ? '#7f95c4' : '#ffffff');
      if (!blanco) l.canto.color.lerp(l.tinta, 0.18);
      l.canto.emissive.copy(l.canto.color);
      l.fuerza = modo === 'luminoso' ? 0.72 : blanco ? 0.22 : 0.34;
      l.canto.emissiveIntensity = modo === 'luminoso' ? 0.25 : 0.06;
      l.cuerpo.visible = !neon;
      if (l.focos) l.focos.visible = modo === 'lamparitas';
      if (l.neon) l.neon.visible = !!neon;
      l.aro?.color.copy(l.tinta).multiplyScalar(blanco ? 0.62 : 0.5);
      l.brillo.material.color.copy(blanco ? new T.Color('#9dbcff') : l.tinta);
      const pared = ['casa', 'cabana'].includes(e.lugar);
      l.halo = ({ luminoso: 0.5, neon: 0.42, lamparitas: 0.16 }[modo] ?? 0.16) * (pared ? 0.35 : 1);
      l.nucleo = l.tinta.clone().lerp(W, pared ? 0.9 : 0.62);
      if (l.aire) {
        const b = pared ? T.NormalBlending : T.AdditiveBlending;
        if (l.aire.blending !== b) {
          l.aire.blending = b;
          l.aire.needsUpdate = true;
        }
        l.neon.children[1].position.z = pared ? -0.075 : 0;
        l.plena = pared;
        l.hondo = blanco ? new T.Color('#3E6FD0') : l.tinta.clone().multiplyScalar(0.62);
      }
    });
  }
  acomodar() {
    // reparte las letras en uno o dos renglones y calcula cuánto achicar
    const L = this.letras.filter((l) => !l.chau);
    let filas = [L];
    const angosto = !this.f || this.f.w < 760,
      medio = L.map((l, i) => (l.ch === ' ' ? i : -1))
        .filter((i) => i > 0)
        .sort((a, b) => Math.abs(a - L.length / 2) - Math.abs(b - L.length / 2))[0];
    if (medio && L.length > 9 && angosto) filas = [L.slice(0, medio), L.slice(medio + 1)];
    const ancho = (f) => f.reduce((s, l) => s + l.f.w * 1.04, 0),
      mayor = max(0.9, ...filas.map(ancho));
    this.filas = filas.length;
    this.anchoCartel = mayor;
    this.escala = min(1.2, 3.7 / mayor);
    filas.forEach((f, n) => {
      let x = -ancho(f) / 2;
      for (const l of f) {
        const w = l.f.w * 1.04;
        l.xx = x + w / 2;
        x += w;
        l.piso = (filas.length - 1 - n) * 1.34;
        if (l.x == null) l.x = l.xx;
      }
    });
    this.pintar();
  }

  // ---------- juguetes ----------
  armarJuguetes() {
    this.J = hacerJuguetes();
    this.lisos = pintada({ roughness: 0.36 });
    this.sitios = new Map();
    const h = (g, m, s = true) => {
      const x = new T.InstancedMesh(g, m, VISIBLES);
      x.castShadow = s;
      x.frustumCulled = false;
      x.count = 0;
      this.s.add(x);
      return x;
    };
    this.filas3 = Object.fromEntries(
      Object.entries(this.J).map(([k, j]) => [
        k,
        { a: h(j.tinte, pintada({ roughness: 0.3 })), b: h(j.fijo, this.lisos), n: 0 }
      ])
    );
    this.iChispa = h(new T.SphereGeometry(0.04, 10, 8), new T.MeshBasicMaterial({ color: '#fff' }), false);
    // el lugar que espera al próximo: un aro de luz en el piso y un juguete que se adivina
    this.hueco = new T.Group();
    this.aroLuz = [0, 1].map(() => {
      const m = new T.Mesh(
        new T.TorusGeometry(0.3, 0.016, 10, 60),
        new T.MeshBasicMaterial({ color: '#7CCBFF', transparent: true, toneMapped: false, depthWrite: false })
      );
      m.rotation.x = PI / 2;
      m.position.y = 0.03;
      this.hueco.add(m);
      return m;
    });
    this.fantasma = new T.Mesh(
      T.mergeGeometries([this.J.flor.tinte, this.J.flor.fijo]),
      new T.MeshBasicMaterial({
        color: '#9fd6ff',
        transparent: true,
        opacity: 0.3,
        depthWrite: false,
        toneMapped: false
      })
    );
    this.hueco.add(this.fantasma);
    const b = this.sprite('#7CCBFF', 1.7);
    b.position.y = 0.3;
    b.material.opacity = 0.5;
    this.hueco.add(b);
    this.hueco.visible = false;
    this.s.add(this.hueco);
  }
  suelto(forma, hex) {
    const j = this.J[forma] || this.J.flor,
      g = new T.Group(),
      a = new T.Mesh(j.tinte, pintada({ roughness: 0.3 })),
      b = new T.Mesh(j.fijo, this.lisos);
    a.material.color.set(hex);
    a.castShadow = b.castShadow = true;
    g.add(a, b);
    return g;
  }
  sprite(hex, e) {
    if (!this.halo) {
      const q = document.createElement('canvas');
      q.width = q.height = 64;
      const x = q.getContext('2d'),
        g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, '#fff');
      g.addColorStop(0.25, 'rgba(255,255,255,.6)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g;
      x.fillRect(0, 0, 64, 64);
      this.halo = new T.CanvasTexture(q);
    }
    const s = new T.Sprite(
      new T.SpriteMaterial({
        map: this.halo,
        color: hex,
        blending: T.AdditiveBlending,
        depthWrite: false,
        transparent: true
      })
    );
    s.scale.setScalar(e);
    return s;
  }
  despegar(hex, lugar, forma) {
    // el juguete sale volando; la estela lejana la dibuja motor.js
    if (this.quieto) return;
    const cerca = this.motor.escena === 'cohete',
      p = cerca ? null : this.sitios.get(lugar) || [...this.sitios.values()][0] || { x: 0, z: 0.9, s: 1 };
    const g = this.suelto(forma, hex),
      fuego = this.sprite(hex, 1);
    g.add(fuego);
    g.fuego = fuego;
    if (cerca) {
      g.position.copy(this.grande.position);
      g.scale.setScalar(this.grande.scale.x);
      this.verGrande = 0;
    } else {
      g.position.set(p.x, 0, p.z);
      g.scale.setScalar(p.s);
    }
    this.s.add(g);
    this.volando.push({ g, t0: this.t });
  }
  armarGrande() {
    // el juguete que está armando el amigo, de cerca y con su etiqueta
    this.grande = new T.Group();
    this.grande.position.set(-0.05, 0, 0.75);
    this.s.add(this.grande);
    this.grande.scale.setScalar(0);
    const q = (this.etiqueta = document.createElement('canvas'));
    q.width = 512;
    q.height = 288;
    this.etiquetaTx = new T.CanvasTexture(q);
    this.etiquetaTx.colorSpace = T.SRGBColorSpace;
    this.etiquetaTx.anisotropy = 8;
    const g = (this.tarjeta = new T.Group()),
      lado = mate('#e3e9f5'),
      c = new T.Mesh(new T.BoxGeometry(0.46, 0.26, 0.014), [
        lado,
        lado,
        lado,
        lado,
        mate('#fff', { map: this.etiquetaTx, roughness: 0.6 }),
        lado
      ]);
    c.castShadow = true;
    c.position.y = -0.17;
    g.add(
      c,
      new T.Mesh(
        tubo(
          [
            [-0.16, 0.16, -0.12],
            [-0.1, 0.07, -0.03],
            [-0.17, -0.09, 0.012]
          ],
          0.008
        ),
        mate('#9fb0d0')
      )
    );
    g.position.set(0.31, 0.42, 0.27);
    g.rotation.set(-0.08, -0.12, -0.09);
  }
  rotular() {
    const d = this.motor.grande || {},
      forma = d.forma || 'corazon',
      clave = forma + d.color;
    if (clave !== this.clave) {
      this.clave = clave;
      this.grande.clear();
      this.grande.add((this.cg = this.suelto(forma, COLORES[d.color] || COLORES.plata)), this.tarjeta);
      this.cambio = this.t;
    }
    if (d.de === this.rotulo) return;
    this.rotulo = d.de;
    const x = this.etiqueta.getContext('2d'),
      n = d.de || '?';
    x.fillStyle = '#fff';
    x.fillRect(0, 0, 512, 288);
    x.strokeStyle = '#c4d0e6';
    x.lineWidth = 7;
    x.strokeRect(16, 16, 480, 256);
    x.fillStyle = '#8fa0c4';
    x.beginPath();
    x.arc(70, 66, 17, 0, PI * 2);
    x.fill();
    x.fillStyle = '#0B0D12';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    let px = 112;
    do {
      x.font = `${px}px Dela, sans-serif`;
      px -= 5;
    } while (x.measureText(n).width > 420 && px > 30);
    x.fillText(n, 256, 162);
    this.etiquetaTx.needsUpdate = true;
  }

  // ---------- perro ----------
  armarBicho(cual, tipo, saluda) {
    if (this.bichos[cual]) this.s.remove(this.bichos[cual].g);
    const e = new T.SphereGeometry(1, 28, 20),
      gato = cual === 'gato',
      g = new T.Group(),
      piel = pintada({ roughness: 0.85 }),
      w = (this.bichos[cual] = {
        g,
        gato,
        y: saluda ? 0.01 : 0,
        v: saluda ? 2.4 : 0,
        contento: saluda ? this.t + 1.6 : 0,
        fase: gato ? 2.1 : 0
      });
    // B = pelo, N = manchas y orejas, P = pecho, hocico y patas
    const [B, N, P, C] = (gato
      ? {
          blancoynegro: ['#f7f8fb', '#1b1e27', '#f7f8fb', COLORES.menta],
          gris: ['#8a94a8', '#667085', '#f4f6fa', COLORES.menta],
          naranja: ['#c9743c', '#9c4f22', '#f6ebe1', COLORES.menta],
          negro: ['#252832', '#14161c', '#252832', COLORES.menta]
        }
      : {
          manchas: ['#f7f8fb', '#1b1e27', '#f7f8fb', COLORES.celeste],
          caramelo: ['#b9763f', '#8f5529', '#f1e3d3', COLORES.celeste],
          negro: ['#262932', '#17191f', '#e9ecf2', COLORES.violeta]
        })[tipo] || ['#fff', '#fff', '#fff', '#fff'];
    const malla = (p, m = piel) => {
      const x = new T.Mesh(soldar(p), m);
      x.castShadow = true;
      x.userData.bicho = w;
      return x;
    };
    g.add(
      malla([
        [e, B, [0, 0.42, 0], [-0.22, 0, 0], [0.27, 0.39, 0.25]],
        [e, P, [0, 0.5, 0.1], [0, 0, 0], [0.215, 0.27, 0.19]],
        [e, gato && tipo !== 'blancoynegro' ? B : N, [0.07, 0.4, -0.11], [-0.3, 0, 0.15], [0.225, 0.26, 0.2]],
        [e, B, [-0.21, 0.19, 0.02], [0, 0, 0.1], [0.135, 0.19, 0.2]],
        [e, B, [0.21, 0.19, 0.02], [0, 0, -0.1], [0.135, 0.19, 0.2]],
        [e, P, [-0.22, 0.06, 0.2], [0, 0, 0], [0.09, 0.06, 0.14]],
        [e, P, [0.22, 0.06, 0.2], [0, 0, 0], [0.09, 0.06, 0.14]],
        [new T.CapsuleGeometry(0.068, 0.3, 6, 14), B, [-0.1, 0.23, 0.23]],
        [new T.CapsuleGeometry(0.068, 0.3, 6, 14), B, [0.1, 0.23, 0.23]],
        [e, P, [-0.1, 0.05, 0.28], [0, 0, 0], [0.085, 0.055, 0.115]],
        [e, P, [0.1, 0.05, 0.28], [0, 0, 0], [0.085, 0.055, 0.115]]
      ])
    );
    const collar = new T.Mesh(new T.TorusGeometry(0.17, 0.034, 12, 30), mate(C, { roughness: 0.4 }));
    collar.rotation.x = PI / 2 - 0.12;
    collar.position.set(0, 0.72, 0.03);
    const chapita = new T.Mesh(
      new T.CylinderGeometry(0.05, 0.05, 0.015, 18),
      mate('#fff', { metalness: 0.8, roughness: 0.2 })
    );
    chapita.rotation.x = PI / 2;
    chapita.position.set(0, 0.65, 0.215);
    g.add(collar, chapita);
    const c = (w.cabeza = new T.Group());
    c.position.set(0, 0.8, 0.03);
    g.add(c);
    c.add(
      malla([
        [e, B, [0, 0.15, 0.01], [0, 0, 0], [0.255, 0.235, 0.235]],
        ...(tipo === 'blancoynegro'
          ? [-1, 1].map((l) => [e, N, [0.125 * l, 0.2, 0.015], [0, 0.15 * l, -0.25 * l], [0.14, 0.19, 0.222]])
          : []),
        ...(gato
          ? [
              [e, P, [-0.045, 0.07, 0.2], [0, 0, 0], [0.07, 0.055, 0.06]],
              [e, P, [0.045, 0.07, 0.2], [0, 0, 0], [0.07, 0.055, 0.06]],
              [e, '#e08f8a', [0, 0.11, 0.262], [0, 0, 0], [0.026, 0.018, 0.016]],
              ...(tipo === 'blancoynegro'
                ? []
                : [-0.09, 0, 0.09].map((x) => [e, N, [x, 0.33, 0.1], [0.7, 0, 0], [0.018, 0.012, 0.075]])),
              ...[-1, 1].flatMap((l) =>
                [0, 1].map((n) => [
                  new T.BoxGeometry(0.2, 0.006, 0.006),
                  '#ffffff',
                  [0.17 * l, 0.075 - n * 0.035, 0.22],
                  [0, 0.5 * l, (n ? -0.12 : 0.1) * l]
                ])
              )
            ]
          : [
              ...(tipo === 'manchas' ? [[e, N, [0.115, 0.2, 0.07], [0, 0.2, -0.2], [0.155, 0.17, 0.18]]] : []),
              [e, P, [0, 0.075, 0.2], [0, 0, 0], [0.125, 0.095, 0.16]],
              [e, '#14161c', [0, 0.125, 0.35], [0, 0, 0], [0.048, 0.036, 0.034]],
              [e, '#d98f86', [0, 0.015, 0.29], [0.5, 0, 0], [0.036, 0.014, 0.06]]
            ])
      ])
    );
    w.orejas = [-1, 1].map((l) => {
      const o = new T.Group();
      if (gato) {
        o.position.set(0.14 * l, 0.31, 0);
        o.add(
          malla([
            [
              new T.ConeGeometry(0.095, 0.19, 14),
              tipo === 'blancoynegro' ? N : B,
              [0, 0.06, 0],
              [0, 0, -0.22 * l],
              [1, 1, 0.6]
            ],
            [new T.ConeGeometry(0.055, 0.12, 12), '#d9a09b', [0, 0.05, 0.035], [0, 0, -0.22 * l], [1, 1, 0.5]]
          ])
        );
      } else {
        o.position.set(0.19 * l, 0.27, 0);
        o.add(malla([[e, N, [0.055 * l, -0.12, 0], [0, 0, 0.28 * l], [0.062, 0.17, 0.1]]]));
      }
      c.add(o);
      return o;
    });
    // Orejeras: los cohetes no hacen ruido, pero que se note que están tranquilos
    const vincha = new T.TorusGeometry(gato ? 0.285 : 0.315, 0.026, 10, 36, PI),
      copa = new T.CylinderGeometry(0.115, 0.13, 0.075, 30),
      funda = new T.TorusGeometry(0.106, 0.034, 12, 30),
      lado = gato ? 0.27 : 0.305,
      zo = gato ? 0.05 : 0.03;
    c.add(
      malla(
        [
          [vincha, C, [0, gato ? 0.15 : 0.145, zo], [0, 0, 0], [1, gato ? 1.02 : 0.98, 1]],
          ...[-1, 1].flatMap((l) => [
            [copa, C, [(lado + 0.03) * l, 0.14, zo], [0, 0, (-PI / 2) * l]],
            [funda, '#f7f8fb', [lado * l, 0.14, zo], [0, PI / 2, 0]],
            [new T.CylinderGeometry(0.05, 0.05, 0.012, 24), '#f7f8fb', [(lado + 0.068) * l, 0.14, zo], [0, 0, PI / 2]]
          ])
        ],
        mate('#ffffff', { vertexColors: true, roughness: 0.42 })
      )
    );
    const ojo = mate(gato ? '#0c3b35' : '#05060a', { roughness: 0.05, envMapIntensity: 3 }),
      luz = new T.MeshBasicMaterial({ color: '#fff' });
    w.ojos = [-1, 1].map((l) => {
      const o = new T.Group();
      o.position.set(0.095 * l, 0.185, 0.222);
      const a = new T.Mesh(e, ojo),
        b = new T.Mesh(e, luz);
      a.scale.set(gato ? 0.044 : 0.036, gato ? 0.05 : 0.042, 0.026);
      b.scale.setScalar(0.011);
      b.position.set(-0.01, 0.016, 0.022);
      if (gato || tipo === 'negro' || (tipo === 'manchas' && l === 1)) {
        const aro = new T.Mesh(e, mate(gato ? '#bff0de' : '#4a5163'));
        aro.scale.set(gato ? 0.054 : 0.044, gato ? 0.058 : 0.05, 0.02);
        aro.position.z = -0.004;
        o.add(aro);
      }
      o.add(a, b);
      c.add(o);
      return o;
    });
    w.cola = new T.Group();
    w.cola.position.set(0, 0.16, -0.2);
    w.cola.add(
      gato
        ? malla([
            [
              new T.TubeGeometry(
                new T.CatmullRomCurve3(
                  [
                    [0, 0, 0],
                    [0.16, 0.04, -0.16],
                    [0.3, 0.28, -0.16],
                    [0.24, 0.56, -0.12],
                    [0.34, 0.74, -0.1]
                  ].map((p) => new T.Vector3(...p))
                ),
                30,
                0.043,
                10
              ),
              tipo === 'blancoynegro' ? N : B
            ],
            [e, tipo === 'blancoynegro' ? P : N, [0.34, 0.74, -0.1], [0, 0, 0], [0.05, 0.06, 0.05]]
          ])
        : malla([
            [new T.CapsuleGeometry(0.045, 0.3, 6, 12), B, [0, 0.15, -0.09], [-0.5, 0, 0]],
            [e, N, [0, 0.32, -0.18], [0, 0, 0], [0.052, 0.07, 0.055]]
          ])
    );
    g.add(w.cola);
    g.visible = !/^sin/.test(tipo);
    g.rotation.y = gato ? 0.42 : -0.42;
    g.scale.setScalar(gato ? 0.84 : 1);
    this.s.add(g);
  }

  // ---------- encuadre y dibujo ----------
  encuadrar(dt, W, H, f) {
    if (!this.f) this.f = { ...f };
    const k = this.quieto ? 99 : 7;
    if (Math.abs(this.f.w - f.w) > 60) {
      this.f = { ...f };
      this.acomodar();
    }
    for (const q in f) this.f[q] = suave(this.f[q], f[q], k, dt);
    f = this.f;
    const modo = this.motor.escena,
      c = this.cam,
      V = (x, y, z) => new T.Vector3(x, y, z).project(c);
    const pit = (this.pit = suave(this.pit ?? 0.2, modo === 'cohete' ? 0.14 : 0.2, k, dt)) + this.pitch,
      y = this.yaw + this.giro;
    c.clearViewOffset();
    c.aspect = 1;
    c.fov = 53.13; // a 53.13° y distancia 9, media pantalla son 4.5 unidades
    c.position.set(sin(y) * cos(pit) * DIST, 1 + sin(pit) * DIST, cos(y) * cos(pit) * DIST);
    c.lookAt(0, 1, 0);
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
    // cuánto ocupa la terraza, de la vereda del frente a la punta del arco
    const pie = V(0, -0.32, 2.19).y * 4.5,
      techo =
        (modo === 'cohete'
          ? V(0, 2.3, 0.6)
          : V(
              0,
              (this.techo = suave(
                this.techo ?? 2.3,
                max(this.alturaLugar || 0, PIE + (((this.filas || 1) - 1) * 1.34 + 1.2) * (this.escala || 1)) + 0.12,
                6,
                dt
              )),
              -0.9
            )
        ).y * 4.5,
      lado = modo === 'cohete' ? 2 : 3.3,
      alto = techo - pie;
    const u = max((lado * 2) / (f.w * 0.95), alto / (f.h * (modo === 'show' ? 0.62 : 0.96)));
    this.u = this.u && !this.foteando ? suave(this.u, u, k, dt) : u;
    c.aspect = W / H;
    c.fov = (2 * Math.atan((H * this.u) / 2 / DIST) * 180) / PI;
    c.updateProjectionMatrix();
    const libre = max(0, f.h - alto / this.u),
      base = f.y + f.h - (modo === 'show' ? 8 : libre * 0.42),
      p = V(0, -0.32, 2.19);
    c.setViewOffset(W, H, ((p.x * 0 + 1) / 2) * W - (f.x + f.w / 2), ((1 - p.y) / 2) * H - base, W, H);
    c.updateMatrixWorld();
  }
  destello(b) {
    // b viene en píxeles de pantalla
    const l = this.destellos.reduce((a, x) => (x.intensity < a.intensity ? x : a)),
      f = this.f;
    if (!f) return;
    l.color.set(b.hex);
    l.intensity = 30 * min(1.2, b.R / 110) * (b.tenue ? 0.55 : 1);
    l.position.set((b.x - f.x - f.w / 2) * this.u, 4.2, 1.2);
    this.mira = { x: max(-1, min(1, ((b.x - f.x - f.w / 2) / f.w) * 2)), y: 1, hasta: this.t + 1.6 };
  }
  tocar(px, py) {
    // true si se tocó una letra o el perro
    const r = this.lienzo.getBoundingClientRect(),
      v = new T.Vector2(((px - r.left) / r.width) * 2 - 1, 1 - ((py - r.top) / r.height) * 2);
    this.rayo.setFromCamera(v, this.cam);
    const q = this.rayo
      .intersectObjects(
        [
          ...Object.values(this.bichos)
            .filter((w) => w.g.visible)
            .map((w) => w.g),
          ...this.letras.filter((l) => !l.chau).map((l) => l.g)
        ],
        true
      )
      .find((h) => h.object.userData.letra || h.object.userData.bicho);
    if (!q) return false;
    const l = q.object.userData.letra;
    if (l) {
      l.v = 5.2;
      l.y = max(l.y, 0.01);
      l.vuelta = this.t;
    } else {
      const w = q.object.userData.bicho;
      w.v = 3.4;
      w.contento = this.t + 2.5;
      w.y = max(w.y, 0.01);
    }
    return true;
  }
  medir(W, H) {
    this.W = W;
    this.H = H;
    this.r.setPixelRatio(this.pr);
    this.r.setSize(W, H, false);
  }
  cuadro(t, W, H, foco) {
    const dt = this.t ? min(0.05, max(0, t - this.t)) : 0.016;
    this.t = t;
    if (W !== this.W || H !== this.H) this.medir(W, H);
    this.mover(dt);
    this.encuadrar(dt, W, H, foco);
    this.r.render(this.s, this.cam);
    this.ritmo(t);
  }
  ritmo(t) {
    // si el celular no llega, baja la definición y después las sombras
    if (this.previo && t - this.previo < 0.5) {
      this.lentos = this.lentos * 0.96 + (t - this.previo) * 0.04;
      this.cuantos = (this.cuantos || 0) + 1;
    }
    this.previo = t;
    if ((this.cuantos || 0) < 70 || this.lentos < 0.027) return;
    this.cuantos = 0;
    if (this.pr > 1) {
      this.pr = max(1, this.pr - 0.4);
      this.medir(this.W, this.H);
    } else if (this.r.shadowMap.enabled) {
      this.r.shadowMap.enabled = false;
      this.s.traverse((o) => {
        if (o.material)
          [].concat(o.material).forEach((m) => {
            m.needsUpdate = true;
          });
      });
    } else this.motor.lento = true;
  }
  mover(dt) {
    const t = this.t,
      q = this.quieto,
      M = this.motor,
      modo = M.escena,
      o = (this.aux ||= new T.Object3D()),
      color = (this.auxC ||= new T.Color());
    this.giro = suave(this.giro, this.arrastre, 9, dt);
    if (!this.agarrado) this.arrastre = suave(this.arrastre, 0, 1.6, dt);
    this.yaw = suave(this.yaw, q ? 0 : this.punta.x * 0.16 + sin(t * 0.4) * 0.05, 3, dt);
    this.pitch = suave(this.pitch, q ? 0 : this.punta.y * -0.05, 3, dt);
    for (const l of this.destellos) l.intensity *= exp(-3.1 * dt);
    // cartel
    this.verCartel = suave(this.verCartel, modo === 'cohete' ? 0 : 1, 9, dt);
    const S = this.cartelG;
    S.visible = this.verCartel > 0.02;
    const e = this.escala || 1;
    S.scale.setScalar(max(0.001, e * this.verCartel));
    S.position.x = this.corre = suave(
      this.corre ?? 0,
      this.bichos.gato?.g.visible ? 0 : this.bichos.perro?.g.visible ? -0.42 : 0,
      8,
      dt
    );
    const pie = PIE / e,
      vivas = this.letras.filter((l) => !l.chau && l.ch !== ' ').length;
    this.anchoViga = suave(this.anchoViga, vivas ? this.anchoCartel + 0.16 : 0.6, 10, dt);
    let np = 0;
    const pon = (x, y, z, alto, rx = 0) => {
      o.position.set(x, y, z);
      o.rotation.set(rx, 0, 0);
      o.scale.set(1 / e, alto, 1 / e);
      o.updateMatrix();
      this.patas.setMatrixAt(np++, o.matrix);
    };
    this.vigas.forEach((v, n) => {
      v.visible = n < (this.filas || 1);
      v.scale.set(this.anchoViga, 0.09, 0.34);
      v.position.set(0, pie - 0.045 + n * 1.34, 0);
    });
    const cuantas = max(2, min(7, Math.round((this.anchoViga * e) / 0.95) + 1)),
      H = pie + ((this.filas || 1) - 1) * 1.34;
    for (let i = 0; i < cuantas; i++) {
      const x = (i / (cuantas - 1) - 0.5) * (this.anchoViga - 0.14);
      pon(x, pie / 2, 0.1, pie);
      pon(x, H / 2 + 0.25, -0.42, H + 0.5, 0);
    }
    this.patas.count = np;
    this.patas.instanceMatrix.needsUpdate = true;
    const fiesta = M.fiesta && t < M.fiesta;
    this.letras = this.letras.filter((l) => {
      const g = l.g;
      if (l.chau) {
        const s = 1 - (t - l.chau) / 0.16;
        if (s <= 0 || q) {
          S.remove(g);
          l.mat.forEach((m) => m.dispose());
          return false;
        }
        g.scale.setScalar(s);
        g.rotation.x = (1 - s) * -1.2;
        return true;
      }
      if (t < l.t0) return true;
      g.visible = true;
      l.x = suave(l.x, l.xx, 13, dt);
      l.v -= 30 * dt;
      l.y += l.v * dt;
      if (l.y <= 0) {
        l.y = 0;
        if (l.v < -2.2) {
          l.golpe = t;
          l.v *= -0.16;
        } else l.v = 0;
        l.toco = l.toco || t;
      }
      const g2 = l.golpe ? exp(-9 * (t - l.golpe)) * cos((t - l.golpe) * 26) : 0,
        prende = l.toco ? min(1, (t - l.toco) * 3) : 0,
        titila = l.toco && t - l.toco < 0.45 && !q ? (sin(t * 70) > 0 ? 1 : 0.25) : 1;
      g.position.set(l.x, pie + l.piso + l.y, 0);
      g.scale.set(1 + g2 * 0.1, 1 - g2 * 0.16, 1);
      g.rotation.set(
        0,
        l.vuelta && t - l.vuelta < 0.5 ? ((t - l.vuelta) / 0.5) * PI * 2 : 0,
        l.toco ? g2 * 0.05 * Math.sign(l.gira) : l.gira * min(1, l.y / 3)
      );
      const pulso = fiesta ? (sin(t * 30 + l.x * 4) > 0 ? 1.5 : 0.1) : 1;
      const luz = prende * titila * pulso;
      if (l.cara?.emissive) l.cara.emissiveIntensity = l.fuerza * luz;
      if (l.brillo) l.brillo.material.opacity = l.halo * min(1.2, luz);
      if (l.gas) {
        l.gas.color.copy(l.nucleo).multiplyScalar(0.2 + 0.8 * min(1, luz));
        if (l.plena) l.aire.color.copy(l.hondo);
        else l.aire.color.copy(l.tinta).multiplyScalar(0.55 * min(1.2, luz));
      }
      l.foco?.color.setScalar(0.35 + 0.65 * min(1, luz));
      return true;
    });
    this.brillo.intensity = vivas
      ? (this.estilo.luces === 'lamparitas' ? 2.4 : 5) *
        (['casa', 'cabana'].includes(this.estilo.lugar) ? 0.3 : 1) *
        this.verCartel
      : 0;
    if (vivas)
      this.brillo.color
        .copy(this.letras.find((l) => !l.chau && l.ch !== ' ').tinta)
        .lerp((this.auxB ||= new T.Color('#fff')), 0.3);
    if (this.lugar) {
      const u = this.pop && !q ? exp(-8 * (t - this.pop)) * cos((t - this.pop) * 18) : 0;
      this.lugar.grupo.scale.set(1 + u * 0.035, 1 - u * 0.09, 1 + u * 0.035);
    }
    // juguetes en el piso, como regalos
    const P = M.parados,
      lista = P.slice(-VISIBLES),
      total = min(VISIBLES, max(M.total || 0, lista.length)),
      invita = M.invita && total < VISIBLES ? 1 : 0,
      plan = `${total}|${invita}`;
    if (plan !== this.plan) {
      this.plan = plan;
      this.reparto = repartir(total + invita);
    }
    this.chicos = suave(this.chicos ?? 1, modo === 'cohete' ? 0 : 1, 10, dt);
    const vivos = new Set();
    let ch = 0;
    for (const k in this.filas3) this.filas3[k].n = 0;
    lista.forEach((c, i) => {
      const id = c.lugar ?? i,
        r = this.reparto[(M.total ? total - 1 - id : lista.length - 1 - i) + invita] || this.reparto[0];
      vivos.add(id);
      let p = this.sitios.get(id);
      if (!p)
        this.sitios.set(id, (p = { x: r.x, z: r.z, s: r.s, giro: r.giro, y: q ? 0 : 1.5 + (id % 7) * 0.16, v: 0 }));
      p.x = suave(p.x, r.x, 8, dt);
      p.z = suave(p.z, r.z, 8, dt);
      p.s = suave(p.s, r.s, 8, dt);
      p.giro = suave(p.giro, r.giro, 8, dt);
      p.v -= 15 * dt;
      p.y += p.v * dt;
      if (p.y <= 0) {
        p.y = 0;
        if (p.v < -1.6) {
          p.golpe = t;
          p.v *= -0.28;
        } else p.v = 0;
      }
      const F = this.filas3[c.forma] || this.filas3.flor,
        j = this.J[c.forma] || this.J.flor,
        g2 = p.golpe ? exp(-9 * (t - p.golpe)) * cos((t - p.golpe) * 24) : 0,
        tiembla = M.prendidos && !q ? sin(t * 42 + i * 2) * 0.035 : 0,
        s = p.s * this.chicos;
      o.position.set(p.x, p.y, p.z);
      o.rotation.set(0, p.giro + (q ? 0 : sin(t * 0.9 + i * 1.7) * 0.07), tiembla);
      o.scale.set(max(0.001, s * (1 + g2 * 0.14)), max(0.001, s * (1 - g2 * 0.2)), max(0.001, s * (1 + g2 * 0.14)));
      o.updateMatrix();
      F.a.setMatrixAt(F.n, o.matrix);
      F.b.setMatrixAt(F.n, o.matrix);
      F.a.setColorAt(F.n++, color.set(COLORES[c.color] || COLORES.plata));
      if (M.prendidos) {
        const v = (this.auxV ||= new T.Vector3()).set(...j.mecha).applyMatrix4(o.matrix);
        o.position.copy(v);
        o.scale.setScalar(0.8 + 0.7 * sin(t * 33 + i * 3));
        o.updateMatrix();
        this.iChispa.setMatrixAt(ch++, o.matrix);
      }
    });
    for (const id of this.sitios.keys()) if (!vivos.has(id)) this.sitios.delete(id);
    for (const F of Object.values(this.filas3)) {
      F.a.count = F.b.count = F.n;
      F.a.instanceMatrix.needsUpdate = F.b.instanceMatrix.needsUpdate = true;
      if (F.a.instanceColor) F.a.instanceColor.needsUpdate = true;
    }
    this.iChispa.count = ch;
    this.iChispa.instanceMatrix.needsUpdate = true;
    this.verHueco = suave(this.verHueco || 0, invita && modo !== 'cohete' ? 1 : 0, 6, dt);
    this.hueco.visible = this.verHueco > 0.02;
    if (this.hueco.visible) {
      const r = this.reparto[0] || { x: 0, z: 1.12, s: 1.2 };
      this.hueco.position.set(r.x, 0, r.z);
      this.hueco.scale.setScalar(max(0.001, r.s * this.verHueco));
      this.fantasma.position.y = q ? 0.06 : 0.1 + sin(t * 2.4) * 0.05;
      this.fantasma.rotation.y = q ? 0 : t * 0.8;
      this.fantasma.material.opacity = 0.3 + (q ? 0 : sin(t * 2.4) * 0.1);
      this.aroLuz.forEach((m, i) => {
        const u = q ? 0.2 : (t * 0.55 + i * 0.5) % 1;
        m.scale.setScalar(0.85 + u * 0.75);
        m.material.opacity = (1 - u) * 0.95;
      });
    }
    this.volando = this.volando.filter((v) => {
      const s = t - v.t0;
      if (s > 0.75) {
        this.s.remove(v.g);
        return false;
      }
      v.g.position.y = 1 * s + 26 * s * s;
      v.g.rotation.y += dt * 8;
      v.g.fuego.scale.setScalar(1 + Math.random() * 0.8);
      return true;
    });
    // el que se está armando, en primer plano
    if (modo === 'cohete' || this.verGrande > 0.02) this.rotular();
    this.verGrande = suave(this.verGrande, modo === 'cohete' ? 1 : 0, 8, dt);
    this.grande.visible = this.verGrande > 0.02;
    {
      const u = this.cambio ? exp(-7 * (t - this.cambio)) * cos((t - this.cambio) * 20) : 0,
        s = max(0.001, this.verGrande * 2.35);
      this.grande.scale.set(s * (1 + u * 0.12), s * (1 - u * 0.16), s * (1 + u * 0.12));
    }
    if (this.grande.visible) {
      this.grande.rotation.y = (q ? -0.1 : -0.08 + sin(t * 0.7) * 0.22) + this.giro * 2;
      this.tarjeta.rotation.z = -0.09 + (q ? 0 : sin(t * 1.9) * 0.05);
    }
    // perro y gato
    const arriba = this.mira.hasta > t,
      B = this.bichos,
      dos = B.perro?.g.visible && B.gato?.g.visible;
    for (const w of Object.values(B)) {
      if (w.v || w.y) {
        w.v -= 13 * dt;
        w.y += w.v * dt;
        if (w.y <= 0) w.y = w.v = 0;
      }
      const l = w.gato ? -1 : 1;
      w.g.position.set(
        modo === 'cohete' ? (w.gato ? -1.42 : 1.42) : 2.16 * l,
        w.y,
        modo === 'cohete' ? 0.35 : w.gato ? 1.08 : 1
      );
      if (q) continue;
      const f = w.fase,
        mx = arriba
          ? this.mira.x
          : dos && sin(t * 0.31) > 0.72
            ? -l * 0.9
            : this.punta.x * 0.9 + sin(t * 0.5 + f) * 0.25,
        my = arriba ? 0.42 : this.punta.y * 0.3 + sin(t * 0.8 + f) * 0.04,
        fiestaB = w.contento > t || fiesta;
      w.cabeza.rotation.y = suave(w.cabeza.rotation.y, 0.3 * l + mx * 0.6, 6, dt);
      w.cabeza.rotation.x = suave(w.cabeza.rotation.x, -my, 6, dt);
      w.cabeza.rotation.z = suave(
        w.cabeza.rotation.z,
        arriba ? 0.16 * (mx > 0 ? -1 : 1) : sin(t * 0.37 + f) * 0.08,
        5,
        dt
      );
      w.cola.rotation.z = w.gato
        ? sin(t * (fiestaB ? 6 : 1.7)) * 0.24
        : sin(t * (fiestaB ? 24 : 7)) * (fiestaB ? 0.75 : 0.38);
      w.orejas.forEach((a, i) => {
        a.rotation.z = (i ? 1 : -1) * (w.gato ? 0.4 : 1) * (w.y * 1.3 + (arriba ? 0.12 : 0));
      });
      const parpadea = (t + f) % 3.7 < 0.12 ? 0.1 : 1;
      w.ojos.forEach((a) => {
        a.scale.y = parpadea;
      });
    }
  }
  // Una foto de la escena para la imagen de historias. f = dónde tiene que entrar la terraza.
  foto(w, h, f, ajustes = {}) {
    const antes = {
        W: this.W,
        H: this.H,
        f: this.f,
        u: this.u,
        pr: this.pr,
        yaw: this.yaw,
        giro: this.giro,
        pitch: this.pitch,
        M: { ...ajustes }
      },
      M = this.motor,
      g = {};
    for (const k in ajustes) {
      g[k] = M[k];
      M[k] = ajustes[k];
    }
    const sitios = this.sitios;
    this.sitios = new Map();
    this.foteando = true;
    this.f = null;
    this.yaw = -0.13;
    this.giro = this.pitch = 0;
    this.r.setPixelRatio(1);
    this.r.setSize(w, h, false);
    for (let i = 0; i < 40; i++) {
      this.t += 0.05;
      this.mover(0.05);
    }
    this.yaw = -0.13;
    this.pitch = 0;
    Object.values(this.bichos).forEach((w) => {
      w.cabeza.rotation.set(-0.12, w.gato ? 0.1 : -0.1, 0.08);
      w.ojos.forEach((a) => {
        a.scale.y = 1;
      });
    });
    this.destellos[0].color.set(COLORES.violeta);
    this.destellos[0].position.set(-3, 4, 1);
    this.destellos[0].intensity = 7;
    this.destellos[1].color.set(COLORES.celeste);
    this.destellos[1].position.set(3, 4, 1);
    this.destellos[1].intensity = 7;
    this.encuadrar(1, w, h, f);
    this.r.render(this.s, this.cam);
    this.r.render(this.s, this.cam); // dos veces: la primera sube las posiciones nuevas
    const q = document.createElement('canvas');
    q.width = w;
    q.height = h;
    q.getContext('2d').drawImage(this.lienzo, 0, 0);
    for (const k in g) M[k] = g[k];
    this.foteando = false;
    this.sitios = sitios;
    this.f = antes.f;
    this.u = antes.u;
    this.yaw = antes.yaw;
    this.destellos.forEach((l) => {
      l.intensity = 0;
    });
    this.t = M.ahora;
    this.letras.forEach((l) => {
      l.t0 = min(l.t0, this.t);
      l.toco = min(l.toco || 0, this.t);
      l.golpe = 0;
    });
    if (antes.W) {
      this.W = 0;
      this.medir(antes.W, antes.H);
    }
    return q;
  }
}

try {
  if (/[?&]_plano\b/.test(location.search)) throw new Error('modo plano');
  const [glifos] = await Promise.all([
    fetch(new URL('letras.json', import.meta.url)).then((r) => r.json()),
    document.fonts.load('100px Dela').catch(() => {})
  ]);
  motor.conMundo(new Mundo(document.getElementById('mundo'), glifos, motor));
} catch (e) {
  console.warn('Sin 3D:', e.message);
  motor.sinMundo();
}
