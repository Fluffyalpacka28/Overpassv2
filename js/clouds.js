import * as THREE from 'three';

// Clouds at their real-world altitudes above the ground you are driving over:
//   cumulus        ~1.8 km  (6,000 ft)   puffy fair-weather clouds
//   altocumulus    ~4.5 km  (15,000 ft)  patchy cloudlets
//   cirrus         ~9 km    (30,000 ft)  thin wind-blown streaks
// Cloud positions live on a world-anchored grid (the same clouds are over the same places every time) and drift with the wind.
//
// A cloud 15 km away is far outside the camera's draw distance, so it would be clipped and look "unloaded". Instead every cloud is
// slid along its own line of sight onto a shell just inside the draw distance and scaled by the same factor. A perspective camera
// can't tell the difference, so angles, size and parallax are exactly those of the real altitude, and nothing is ever culled.
// Clouds don't depend on map tiles at all.

const WIND = [0.94, 0.34];            // direction the clouds drift (x, z)
const CAP = 900;                      // most clouds collected per layer per frame
const LAYERS = [
  { name: 'cirrus',  alt: 9000, altJit: 0.10, cell: 7000, range: 42000, occ: 0.40, size: [6000, 12000], aspect: 0.2,  wind: 28, order: 1, variants: 2, align: true,  seed: 11, tex: cirrusCanvas },
  { name: 'alto',    alt: 4500, altJit: 0.10, cell: 3200, range: 30000, occ: 0.35, size: [2000, 4200],  aspect: 0.44, wind: 16, order: 2, variants: 2, align: false, seed: 23, tex: altoCanvas },
  { name: 'cumulus', alt: 1800, altJit: 0.15, cell: 1500, range: 22000, occ: 0.30, size: [1000, 2100],  aspect: 0.5,  wind: 7,  order: 3, variants: 4, align: false, seed: 37, tex: cumulusCanvas },
];

// ---------- procedural cloud textures ----------
function rng(seed) { let a = seed * 2654435761 >>> 0; return () => { a += 0x6D2B79F5; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hash2(i, j, s) { let h = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263) ^ Math.imul(s | 0, 1442695041); h = Math.imul(h ^ h >>> 13, 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
function vnoise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function newCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function blob(x, bx, by, r, inner, mid) { const g = x.createRadialGradient(bx, by, 0, bx, by, r); g.addColorStop(0, inner); g.addColorStop(0.55, mid); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(bx - r, by - r, r * 2, r * 2); }

// ---- soft, painterly clouds (the look of early-2000s open-world skies): built from fractal noise rather than round blobs ----
function fbm(x, y, s, oct = 5) { let v = 0, a = 0.5, f = 1, n = 0; for (let o = 0; o < oct; o++) { v += a * vnoise(x * f, y * f, s + o * 17); n += a; a *= 0.5; f *= 2.03; } return v / n; }
// turn a density field into a lit RGBA image: bright where light reaches the top, grey-blue in its own shadow, wispy at the edges
function shade(W, H, dens, lo, hi, opts = {}) {
  const [c, x] = newCanvas(W, H), img = x.createImageData(W, H), D = new Float32Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) D[j * W + i] = dens(i / W, j / H);
  const sh = opts.shadow ?? 9, top = opts.top || [255, 255, 255], bot = opts.bot || [150, 160, 180], g = opts.grain ?? 10;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i, d = D[k], al = smooth(lo, hi, d); if (al <= 0.003) continue;
    // self-shadow: how much cloud sits between this point and the sky above it
    let occ = 0; for (let t = 1; t <= 4; t++) { const jj = j - t * sh; if (jj >= 0) occ += Math.max(0, D[jj * W + Math.min(W - 1, i + t * 2)] - lo); }
    const lit = Math.max(0, Math.min(1, 1 - occ * (opts.occK ?? 0.55) + (1 - j / H) * 0.25)), nz = (hash2(i, j, 99) - 0.5) * g;
    const o = k * 4; img.data[o] = bot[0] + (top[0] - bot[0]) * lit + nz; img.data[o + 1] = bot[1] + (top[1] - bot[1]) * lit + nz; img.data[o + 2] = bot[2] + (top[2] - bot[2]) * lit + nz;
    img.data[o + 3] = 255 * al * (opts.alpha ?? 1);
  }
  x.putImageData(img, 0, 0); return c;
}
// cumulus: a wide, soft heap with a flatter, greyer base and a lumpy sunlit top
export function cumulusCanvas(seed = 1) {
  const W = 320, H = 160, s = seed * 31, r = rng(seed), lumps = [];
  for (let i = 0; i < 5; i++) lumps.push([0.22 + 0.56 * r(), 0.18 + 0.22 * r(), 0.14 + 0.12 * r()]);
  return shade(W, H, (u, v) => {
    const base = 1 - smooth(0.6, 0.8, v + (fbm(u * 6, 0, s + 5, 3) - 0.5) * 0.08); // fairly flat bottom
    let dome = Math.max(0, 1 - Math.pow((u - 0.5) / 0.44, 2) - Math.pow((v - 0.74) / 0.5, 2)); // a wide half-ellipse sitting on the base
    for (const [lx, ly, lr] of lumps) dome = Math.max(dome, Math.max(0, 1 - Math.hypot((u - lx) / lr, (v - ly - 0.22) / (lr * 1.25)))); // lumpy towers on top
    const n = fbm(u * 5 + 3, v * 3.4, s, 5);
    return (dome * 0.9 + (n - 0.5) * 0.85) * base;
  }, 0.22, 0.62, { shadow: 7, occK: 0.42, top: [255, 253, 250], bot: [142, 150, 168], grain: 5 });
}
// altocumulus: a broad, mottled sheet of small cloudlets
export function altoCanvas(seed = 2) {
  const W = 288, H = 128, s = seed * 41;
  return shade(W, H, (u, v) => {
    const env = Math.max(0, 1 - Math.hypot((u - 0.5) / 0.5, (v - 0.5) / 0.48));
    const cells = fbm(u * 14, v * 7, s, 3), big = fbm(u * 3, v * 2, s + 9, 3);
    return env * 1.7 * (cells * 0.7 + big * 0.5) - 0.1;
  }, 0.24, 0.6, { shadow: 3, occK: 0.5, top: [250, 251, 255], bot: [176, 184, 200], alpha: 0.75, grain: 4 });
}
// cirrus: thin streaks combed along the wind
export function cirrusCanvas(seed = 3) {
  const W = 320, H = 72, s = seed * 53;
  return shade(W, H, (u, v) => {
    const env = Math.max(0, 1 - Math.pow((u - 0.5) / 0.5, 2)) * Math.max(0, 1 - Math.pow((v - 0.5) / 0.5, 2));
    const streak = fbm(u * 2.5, v * 9 + fbm(u * 2, 0, s + 3, 2) * 3, s, 5), breakup = fbm(u * 7, v * 3, s + 11, 3);
    return env * (streak * 1.2 + breakup * 0.5 - 0.42);
  }, 0.18, 0.58, { shadow: 1, occK: 0.2, top: [255, 255, 255], bot: [220, 226, 238], alpha: 0.65, grain: 3 });
}

// ---------- scratch (no per-frame allocation) ----------
const _cp = new THREE.Vector3(), _cq = new THREE.Quaternion(), _qi = new THREE.Quaternion(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _m = new THREE.Matrix4();
const _v0 = new THREE.Vector3(), _v1 = new THREE.Vector3(), _z = new THREE.Vector3(0, 0, 1), _UP = new THREE.Vector3(0, 1, 0), _col = new THREE.Color();
const CX = new Float32Array(CAP), CY = new Float32Array(CAP), CZ = new Float32Array(CAP), CD = new Float32Array(CAP), CH = new Float32Array(CAP), CS = new Float32Array(CAP), CV = new Float32Array(CAP);

export class Clouds {
  constructor(scene) {
    this.group = new THREE.Group(); scene.add(this.group);
    this.on = true; this.ground = null; this.reach = 1; this.density = 1; this.overcast = 0; // 0 fair .. 1 completely overcast (real weather)
    this.base = new THREE.Color('#ffffff'); this.haze = new THREE.Color('#cfe3f5'); this.idx = []; this._cmp = (a, b) => CD[b] - CD[a];
    const plane = new THREE.PlaneGeometry(1, 1);
    this.layers = LAYERS.map(d => {
      const L = { ...d, ox: 0, oz: 0, meshes: [] };
      for (let v = 0; v < d.variants; v++) {
        const tex = new THREE.CanvasTexture(d.tex(d.seed + v * 7)); tex.colorSpace = THREE.SRGBColorSpace;
        const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide });
        const mesh = new THREE.InstancedMesh(plane, mat, CAP); mesh.frustumCulled = false; mesh.renderOrder = d.order; mesh.count = 0;
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.setColorAt(0, _col.set('#ffffff')); mesh.instanceColor.setUsage(THREE.DynamicDrawUsage); // instanceColor exists from the start so the material compiles with it
        this.group.add(mesh); L.meshes.push(mesh);
      }
      return L;
    });
  }
  // sky colours of the current theme: clouds fade into the horizon haze, and go dark at night
  setTheme(th) {
    this.base.set(th.cloudTint || (th.night ? '#4a5278' : '#ffffff')); // the day/night cycle passes a smoothly changing tint
    this.haze.set(th.fog).convertSRGBToLinear(); // the sky shader writes its colours as-is, so match what it really shows
  }
  setQuality(low) { this.reach = low ? 0.6 : 1; this.density = low ? 0.7 : 1; }
  update(dt, camera, groundY) {
    this.group.visible = this.on; if (!this.on) return;
    camera.getWorldPosition(_cp); camera.getWorldQuaternion(_cq);
    // face the camera but stay level: drop any roll (a VR head tilting, a car rolling over), so the clouds don't tilt with you
    _v0.set(0, 0, -1).applyQuaternion(_cq); _m.lookAt(_v1.set(0, 0, 0), _v0, _UP); _cq.setFromRotationMatrix(_m); _qi.copy(_cq).invert();
    this.ground = this.ground == null ? groundY : this.ground + (groundY - this.ground) * Math.min(1, dt * 0.3); // follow the land underneath, smoothly
    const RV = Math.min(2400, camera.far * 0.8);
    for (const L of this.layers) this._layer(L, dt, RV);
  }
  _layer(L, dt, RV) {
    L.ox += WIND[0] * L.wind * dt; L.oz += WIND[1] * L.wind * dt;
    const range = L.range * this.reach, cell = L.cell, ci = Math.floor((_cp.x - L.ox) / cell), cj = Math.floor((_cp.z - L.oz) / cell), n = Math.ceil(range / cell), s8 = L.seed * 8;
    let m = 0;
    for (let i = ci - n; i <= ci + n; i++) for (let j = cj - n; j <= cj + n; j++) {
      const cover = vnoise(i * 0.16, j * 0.16, L.seed); // big-scale weather: cloudy fields and clear gaps
      if (hash2(i, j, s8 + 1) > Math.min(0.97, L.occ * (0.1 + 1.8 * cover) * (1 + 2.5 * this.overcast) + 0.55 * this.overcast) * this.density) continue;
      const x = (i + 0.5 + (hash2(i, j, s8 + 2) - 0.5) * 0.8) * cell + L.ox, z = (j + 0.5 + (hash2(i, j, s8 + 3) - 0.5) * 0.8) * cell + L.oz;
      const dx = x - _cp.x, dz = z - _cp.z, hd = Math.hypot(dx, dz); if (hd > range || m >= CAP) continue;
      const dy = this.ground + L.alt * (1 + (hash2(i, j, s8 + 4) - 0.5) * 2 * L.altJit) - _cp.y; // real height above the ground
      CX[m] = dx; CY[m] = dy; CZ[m] = dz; CH[m] = hd; CD[m] = Math.hypot(hd, dy); CS[m] = hash2(i, j, s8 + 5); CV[m] = hash2(i, j, s8 + 6); m++;
    }
    const idx = this.idx; idx.length = m; for (let k = 0; k < m; k++) idx[k] = k; idx.sort(this._cmp); // far to near, so the blending layers correctly
    for (const mesh of L.meshes) mesh.count = 0;
    for (let q = 0; q < m; q++) {
      const k = idx[q], f = RV / CD[k], e = CH[k] / range, fade = 1 - smooth(0.78, 1, e); if (fade <= 0.02) continue; // shrinks away at the far edge instead of popping
      const mesh = L.meshes[Math.min(L.meshes.length - 1, Math.floor(CV[k] * L.meshes.length))], slot = mesh.count++;
      let roll = (CV[k] * 7.3 % 1 - 0.5) * 0.25;
      if (L.align) { // streak along the wind as seen on screen
        _v0.set(CX[k], CY[k], CZ[k]).applyQuaternion(_qi); _v1.set(CX[k] + WIND[0] * 3000, CY[k], CZ[k] + WIND[1] * 3000).applyQuaternion(_qi);
        roll = _v0.z < -1 && _v1.z < -1 ? Math.atan2(_v1.y / -_v1.z - _v0.y / -_v0.z, _v1.x / -_v1.z - _v0.x / -_v0.z) : 0;
      }
      const sw = (L.size[0] + (L.size[1] - L.size[0]) * CS[k]) * f * fade;
      _p.set(_cp.x + CX[k] * f, _cp.y + CY[k] * f, _cp.z + CZ[k] * f);       // same line of sight, pulled in to the shell
      _q.setFromAxisAngle(_z, roll).premultiply(_cq);                          // always faces the camera
      _s.set(CS[k] > 0.5 ? -sw : sw, sw * L.aspect, 1);                        // mirrored half the time for variety
      mesh.setMatrixAt(slot, _m.compose(_p, _q, _s));
      mesh.setColorAt(slot, _col.copy(this.base).lerp(this.haze, smooth(0.2, 0.95, e) * 0.85)); // distant clouds melt into the haze
    }
    for (const mesh of L.meshes) { mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; }
  }
}
