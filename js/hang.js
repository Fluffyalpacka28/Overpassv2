import * as THREE from 'three';

// Things hanging off the rear-view mirror: fuzzy dice, a pine air freshener, a disco ball, or your own model.
// They hang on strings and swing for real: each one is a little pendulum pushed around by the car's acceleration
// (speeding up, braking, cornering, bumps), so they lurch back when you floor it and fling out in turns.
// Car space: +Z forward, +X to the driver's left, +Y up. Sizes in metres.

export const HANGERS = [
  { id: 'dice', name: 'Fuzzy Dice', desc: 'A classic pair, soft and fluffy.', price: 120 },
  { id: 'bigdice', name: 'Big Fuzzy Dice', desc: 'Even bigger. Even fuzzier.', price: 180 },
  { id: 'tree', name: 'Pine Air Freshener', desc: 'Smells like a forest (it doesn\'t).', price: 40 },
  { id: 'disco', name: 'Mini Disco Ball', desc: 'Throws a little sparkle around.', price: 150 },
];
export const DICE_COLORS = [['red', 'Red', '#d8262a', '#ffffff'], ['white', 'White', '#f2f0ea', '#151515'], ['black', 'Black', '#16171a', '#ffffff'], ['pink', 'Pink', '#f07ab0', '#ffffff'], ['green', 'Green', '#2bb05a', '#ffffff'], ['blue', 'Blue', '#2f6fd1', '#ffffff'], ['yellow', 'Yellow', '#f2c21b', '#151515'], ['purple', 'Purple', '#7a4fc9', '#ffffff']];
export const TREE_COLORS = [['pine', 'Pine', '#1f8a3a'], ['cherry', 'Cherry', '#d8262a'], ['vanilla', 'Vanilla', '#f2e2a6'], ['ocean', 'Ocean', '#2f8fd1'], ['black', 'Black ice', '#16171a']];
export const hangerById = id => HANGERS.find(h => h.id === id) || null;

// ---- dice ----
function rounded(size, r, seg = 5) {
  const g = new THREE.BoxGeometry(size, size, size, seg, seg, seg), p = g.attributes.position, v = new THREE.Vector3(), q = new THREE.Vector3(), h = size / 2 - r;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); q.set(Math.max(-h, Math.min(h, v.x)), Math.max(-h, Math.min(h, v.y)), Math.max(-h, Math.min(h, v.z))); v.sub(q).normalize().multiplyScalar(r).add(q); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
}
const texCache = new Map();
function pipTex(n, col, pip) {
  const k = n + col + pip; if (texCache.has(k)) return texCache.get(k);
  const N = 128, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'); let s = 31 + n; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  x.fillStyle = col; x.fillRect(0, 0, N, N);
  for (let i = 0; i < 2600; i++) { x.fillStyle = R() < 0.5 ? 'rgba(0,0,0,.10)' : 'rgba(255,255,255,.10)'; x.fillRect(R() * N, R() * N, 1 + R() * 2, 1 + R() * 2); } // fuzz
  const at = { 1: [[0.5, 0.5]], 2: [[0.28, 0.28], [0.72, 0.72]], 3: [[0.26, 0.26], [0.5, 0.5], [0.74, 0.74]], 4: [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]], 5: [[0.26, 0.26], [0.74, 0.26], [0.5, 0.5], [0.26, 0.74], [0.74, 0.74]], 6: [[0.28, 0.24], [0.72, 0.24], [0.28, 0.5], [0.72, 0.5], [0.28, 0.76], [0.72, 0.76]] }[n];
  x.fillStyle = pip; for (const [u, v] of at) { x.beginPath(); x.arc(u * N, v * N, N * 0.085, 0, 6.283); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; texCache.set(k, t); return t;
}
let furTex = null;
function fur() {
  if (furTex) return furTex; const N = 128, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'); let s = 77; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  x.clearRect(0, 0, N, N); for (let i = 0; i < 3800; i++) { x.fillStyle = `rgba(255,255,255,${0.5 + R() * 0.5})`; x.fillRect(R() * N, R() * N, 1, 1 + R() * 2); }
  furTex = new THREE.CanvasTexture(c); return furTex;
}
function die(size, col, pip) {
  const g = new THREE.Group(), geo = rounded(size, size * 0.24);
  const mats = [1, 6, 2, 5, 3, 4].map(n => new THREE.MeshStandardMaterial({ map: pipTex(n, col, pip), roughness: 1, metalness: 0 }));
  g.add(new THREE.Mesh(geo, mats));
  // a shell of loose fibres just outside, for the fuzz
  const shell = new THREE.Mesh(rounded(size * 1.07, size * 0.27, 4), new THREE.MeshStandardMaterial({ color: col, alphaMap: fur(), transparent: true, depthWrite: false, roughness: 1 }));
  g.add(shell); return g;
}
function tree(col) {
  const s = new THREE.Shape(), w = [0.028, 0.036, 0.046];
  s.moveTo(0, 0); s.lineTo(w[0], -0.03); s.lineTo(w[0] * 0.45, -0.03); s.lineTo(w[1], -0.064); s.lineTo(w[1] * 0.45, -0.064); s.lineTo(w[2], -0.1); s.lineTo(0.007, -0.1); s.lineTo(0.007, -0.118); s.lineTo(-0.007, -0.118); s.lineTo(-0.007, -0.1);
  s.lineTo(-w[2], -0.1); s.lineTo(-w[1] * 0.45, -0.064); s.lineTo(-w[1], -0.064); s.lineTo(-w[0] * 0.45, -0.03); s.lineTo(-w[0], -0.03); s.lineTo(0, 0);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.002, bevelEnabled: false }); geo.translate(0, 0, -0.001);
  const g = new THREE.Group(); g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: col, roughness: 0.9, side: THREE.DoubleSide }))); return g;
}
function disco() {
  const g = new THREE.Group(), m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.034, 2), new THREE.MeshStandardMaterial({ color: '#e8ecf2', metalness: 1, roughness: 0.12, flatShading: true, emissive: '#1a1d22' }));
  m.position.y = -0.034; g.add(m); const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.008, 10), new THREE.MeshStandardMaterial({ color: '#888', metalness: 0.8, roughness: 0.3 })); g.add(cap); return g;
}
const STRING = new THREE.MeshStandardMaterial({ color: '#e6e0d2', roughness: 1 });
function string(len) { const geo = new THREE.CylinderGeometry(0.0011, 0.0011, len, 5); geo.translate(0, -len / 2, 0); return new THREE.Mesh(geo, STRING); }

// one swinging thing on a string: a pivot at the top that tilts (forward/back about X, side to side about Z) plus a slow twist
function pendulum(len, obj, off) {
  const anchor = new THREE.Group(); anchor.position.set(off, 0, 0);
  const piv = new THREE.Group(); piv.rotation.order = 'XZY'; anchor.add(piv); piv.add(string(len));
  const spin = new THREE.Group(); spin.position.y = -len; spin.add(obj); piv.add(spin);
  return { anchor, piv, spin, len, f: 0, s: 0, vf: 0, vs: 0, tw: Math.random() * 6, vt: 0 };
}

export class MirrorHang {
  constructor() { this.g = new THREE.Group(); this.g.name = 'mirror-hanger'; this.P = []; this.key = ''; }
  // cfg: { id, color, len (string scale), custom } and tpl = your model's template (for 'custom')
  set(cfg, tpl) {
    const key = cfg ? JSON.stringify(cfg) + (tpl ? tpl.uuid : '') : '';
    if (key === this.key) return; this.key = key;
    for (const p of this.P) this.g.remove(p.anchor); this.P = [];
    if (!cfg) return;
    const L = cfg.len || 1, add = (len, obj, off) => { const p = pendulum(len * L, obj, off); this.g.add(p.anchor); this.P.push(p); };
    if (cfg.id === 'dice' || cfg.id === 'bigdice') {
      const c = DICE_COLORS.find(d => d[0] === cfg.color) || DICE_COLORS[0], sz = cfg.id === 'bigdice' ? 0.075 : 0.055;
      for (const [len, off, r] of [[0.13, -0.022, 0.3], [0.165, 0.022, -0.5]]) { const d = die(sz, c[2], c[3]); d.position.y = -sz / 2; d.rotation.set(r, r * 1.7, r * 0.6); add(len, d, off); }
    } else if (cfg.id === 'tree') { const c = TREE_COLORS.find(d => d[0] === cfg.color) || TREE_COLORS[0]; add(0.1, tree(c[2]), 0); }
    else if (cfg.id === 'disco') add(0.12, disco(), 0);
    else if (cfg.id === 'custom' && tpl) {
      const inner = tpl.clone(true), c = cfg.custom || {}; inner.updateMatrixWorld(true);
      const turn = new THREE.Group(); turn.rotation.set(((c.tilt | 0) & 3) * Math.PI / 2, ((c.rot | 0) & 3) * Math.PI / 2, c.flip ? Math.PI : 0, 'YXZ'); turn.add(inner); turn.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(turn), size = box.getSize(new THREE.Vector3()), mx = Math.max(size.x, size.y, size.z) || 1, cen = box.getCenter(new THREE.Vector3());
      turn.position.set(-cen.x, -box.max.y, -cen.z); const norm = new THREE.Group(); norm.scale.setScalar((c.sz || 0.08) / mx); norm.add(turn);
      add(0.12, norm, 0);
    }
    this.g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
  }
  // acc: the car's acceleration in its own frame (x = toward the driver's left, y = up, z = forward), m/s²
  update(dt, acc) {
    if (!this.P.length || dt <= 0) return; dt = Math.min(dt, 0.05);
    const ax = Math.max(-30, Math.min(30, acc.x)), az = Math.max(-30, Math.min(30, acc.z)), g = Math.max(2, 9.8 + Math.max(-8, Math.min(20, acc.y)));
    const n = Math.ceil(dt / 0.008), h = dt / n;
    for (const p of this.P) {
      for (let i = 0; i < n; i++) {
        // speeding up pushes them back (+f tips the bottom toward -Z), turning left flings them right (-s)
        const af = (-g * Math.sin(p.f) + az * Math.cos(p.f)) / p.len - 1.1 * p.vf, as = (-g * Math.sin(p.s) - ax * Math.cos(p.s)) / p.len - 1.1 * p.vs;
        p.vf += af * h; p.vs += as * h; p.f += p.vf * h; p.s += p.vs * h;
        p.f = Math.max(-1.4, Math.min(1.4, p.f)); p.s = Math.max(-1.4, Math.min(1.4, p.s));
      }
      // a lazy twist on the string, stirred up by the swinging
      p.vt += ((Math.abs(p.vf) + Math.abs(p.vs)) * 0.6 * Math.sign(Math.sin(p.tw * 3 + p.f)) - p.tw * 0.8 - p.vt * 0.6) * dt; p.tw += p.vt * dt;
      p.piv.rotation.set(p.f, 0, p.s); p.spin.rotation.y = p.tw;
    }
  }
}
