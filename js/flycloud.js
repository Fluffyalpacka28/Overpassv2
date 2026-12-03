import * as THREE from 'three';

// A layer of low clouds 1,000 ft (305 m) above whatever is underneath them (ground or water), real 3D clumps you can fly into
// and out of. Each clump is a handful of soft camera-facing puffs placed in the world (not projected onto the sky like the high
// clouds in clouds.js). Puffs fade out as you get close so flying through one never shows a flat card, and while you're inside
// one the caller thickens the fog (see .inside).
const ALT = 305;          // metres above the surface under the clump (1,000 ft)
const CELL = 420;         // world grid for clump placement (same clumps over the same places every time)
const RANGE = 2600;       // how far out clumps are drawn
const MAXP = 1400;        // puffs drawn at most
const WIND = [0.94, 0.34], WSPEED = 5;

function hash2(i, j, s) { let h = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263) ^ Math.imul(s | 0, 1442695041); h = Math.imul(h ^ h >>> 13, 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
function vnoise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, s) { let v = 0, a = 0.5, f = 1, n = 0; for (let o = 0; o < 5; o++) { v += a * vnoise(x * f, y * f, s + o * 13); n += a; a *= 0.5; f *= 2.1; } return v / n; }

// one soft puff texture: a lumpy, noisy ball, lighter on top
function puffTexture() {
  const N = 128, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), img = x.createImageData(N, N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const u = i / N - 0.5, v = j / N - 0.5, r = Math.hypot(u, v) * 2, n = fbm(i / N * 5, j / N * 5, 7);
    const d = (1 - r) * 1.25 + (n - 0.5) * 0.9, a = Math.max(0, Math.min(1, (d - 0.12) / 0.5));
    const lit = 0.78 + 0.22 * (0.5 - v) + (n - 0.5) * 0.2, k = (j * N + i) * 4;
    img.data[k] = img.data[k + 1] = img.data[k + 2] = Math.max(0, Math.min(255, 255 * lit)); img.data[k + 3] = 255 * a * a * (3 - 2 * a);
  }
  x.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

const VS = `
attribute vec4 aPuff;   // xyz centre (world), w size
attribute vec2 aInfo;   // x = opacity, y = rotation
uniform float uNear;
varying vec2 vUv; varying float vA; varying float vH;
#include <common>
#include <logdepthbuf_pars_vertex>
void main() {
  vUv = uv;
  vec4 c = viewMatrix * vec4(aPuff.xyz, 1.0);
  float cs = cos(aInfo.y), sn = sin(aInfo.y); vec2 p = position.xy * aPuff.w; p = vec2(p.x * cs - p.y * sn, p.x * sn + p.y * cs);
  c.xy += p;
  float d = length(c.xyz);
  // soft near-fade: the puff dissolves as you reach it, so flying through never shows a flat card
  vA = aInfo.x * smoothstep(aPuff.w * 0.15, aPuff.w * 0.9 + uNear, d);
  vH = position.y; // -0.5 bottom .. 0.5 top
  gl_Position = projectionMatrix * c;
  #include <logdepthbuf_vertex>
}`;
const FS = `
uniform sampler2D uMap; uniform vec3 uTop, uBot, uHaze; uniform float uFar;
varying vec2 vUv; varying float vA; varying float vH;
#include <logdepthbuf_pars_fragment>
void main() {
  #include <logdepthbuf_fragment>
  vec4 t = texture2D(uMap, vUv);
  float a = t.a * vA; if (a < 0.01) discard;
  vec3 col = mix(uBot, uTop, clamp(vH + 0.6, 0.0, 1.0)) * t.r;
  float fd = gl_FragCoord.z / gl_FragCoord.w; col = mix(col, uHaze, smoothstep(uFar * 0.45, uFar, fd) * 0.85); a *= 1.0 - smoothstep(uFar * 0.75, uFar, fd);
  gl_FragColor = vec4(col, a);
  #include <colorspace_fragment>
}`;

export class FlyClouds {
  constructor(scene) {
    const geo = new THREE.InstancedBufferGeometry(); const q = new THREE.PlaneGeometry(1, 1);
    geo.index = q.index; geo.setAttribute('position', q.getAttribute('position')); geo.setAttribute('uv', q.getAttribute('uv'));
    this.aPuff = new THREE.InstancedBufferAttribute(new Float32Array(MAXP * 4), 4); this.aInfo = new THREE.InstancedBufferAttribute(new Float32Array(MAXP * 2), 2);
    this.aPuff.setUsage(THREE.DynamicDrawUsage); this.aInfo.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aPuff', this.aPuff); geo.setAttribute('aInfo', this.aInfo); geo.instanceCount = 0;
    this.mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false,
      uniforms: { uMap: { value: puffTexture() }, uTop: { value: new THREE.Color('#ffffff') }, uBot: { value: new THREE.Color('#aab4c6') }, uHaze: { value: new THREE.Color('#cfe3f5') }, uFar: { value: RANGE }, uNear: { value: 4 } } });
    this.mesh = new THREE.Mesh(geo, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; scene.add(this.mesh);
    this.geo = geo; this.on = true; this.ox = 0; this.oz = 0; this.t = 0; this.inside = 0; this.cover = 0.4;
    this.P = []; this.cache = new Map(); this._v = new THREE.Vector3(); this.sortT = 0;
  }
  // colours follow the sky: base = the high clouds' tint (white by day, orange at sunset, dark at night), haze = horizon fog
  setColors(base, haze) { this.mat.uniforms.uTop.value.copy(base); this.mat.uniforms.uBot.value.copy(base).multiplyScalar(0.72).lerp(haze, 0.15); this.mat.uniforms.uHaze.value.copy(haze); }
  // heightAt(x, z) -> surface height (ground or water); ready(x, z) -> is the map there yet
  update(dt, camera, heightAt, ready, overcast = 0) {
    this.mesh.visible = this.on; if (!this.on) { this.inside = 0; return; }
    this.t += dt; this.ox += WIND[0] * WSPEED * dt; this.oz += WIND[1] * WSPEED * dt;
    const cp = camera.getWorldPosition(this._v), far = Math.min(RANGE, camera.far * 0.95); this.mat.uniforms.uFar.value = far;
    this.sortT -= dt;
    if (this.sortT <= 0) { // rebuild + sort the puff list a few times a second (far to near so they blend right)
      this.sortT = 0.12; const P = this.P; P.length = 0;
      const ci = Math.floor((cp.x - this.ox) / CELL), cj = Math.floor((cp.z - this.oz) / CELL), n = Math.ceil(far / CELL), cover = Math.min(0.85, 0.28 + overcast * 0.6);
      for (let i = ci - n; i <= ci + n; i++) for (let j = cj - n; j <= cj + n; j++) {
        const field = vnoise(i * 0.22, j * 0.22, 5); if (hash2(i, j, 41) > cover * (0.35 + 1.3 * field)) continue;
        const key = i + ',' + j; let C = this.cache.get(key);
        if (!C) { // a clump: its puffs are fixed relative to the cell; height is decided once the ground under it has loaded
          const bx = (i + 0.5 + (hash2(i, j, 42) - 0.5) * 0.7) * CELL, bz = (j + 0.5 + (hash2(i, j, 43) - 0.5) * 0.7) * CELL, k = 7 + (hash2(i, j, 44) * 9 | 0), sz = 0.7 + hash2(i, j, 45) * 0.8, puffs = [];
          for (let p = 0; p < k; p++) { const a = hash2(i * 7 + p, j, 46) * 6.283, r = Math.sqrt(hash2(i, j * 7 + p, 47)) * 120 * sz;
            puffs.push([Math.cos(a) * r, (hash2(i + p, j - p, 48) - 0.35) * 40 * sz, Math.sin(a) * r * 0.75, (60 + hash2(p, i + j, 49) * 70) * sz * (1 - r / (200 * sz) * 0.4), hash2(i - p, j + p, 50) * 6.283]); }
          C = { bx, bz, puffs, y: null }; this.cache.set(key, C);
        }
        const wx = C.bx + this.ox, wz = C.bz + this.oz;
        if (C.y == null || C.yT == null || this.t - C.yT > 3) { if (ready(wx, wz)) { C.y = heightAt(wx, wz) + ALT; C.yT = this.t; } else if (C.y == null) continue; }
        const dx = wx - cp.x, dz = wz - cp.z, hd = Math.hypot(dx, dz); if (hd > far + 200) continue;
        for (const [px, py, pz, s, rot] of C.puffs) { const x = wx + px, y = C.y + py, z = wz + pz; P.push([x, y, z, s, rot, (x - cp.x) ** 2 + (y - cp.y) ** 2 + (z - cp.z) ** 2]); }
      }
      if (this.cache.size > 1500) for (const k of this.cache.keys()) { this.cache.delete(k); if (this.cache.size < 900) break; }
      P.sort((a, b) => b[5] - a[5]); if (P.length > MAXP) P.splice(0, P.length - MAXP);
      const A = this.aPuff.array, I = this.aInfo.array;
      P.forEach((p, k) => { A[k * 4] = p[0]; A[k * 4 + 1] = p[1]; A[k * 4 + 2] = p[2]; A[k * 4 + 3] = p[3]; I[k * 2] = 0.92; I[k * 2 + 1] = p[4]; });
      this.geo.instanceCount = P.length; this.aPuff.needsUpdate = true; this.aInfo.needsUpdate = true;
    }
    // how deep inside a cloud the camera is (0 clear .. 1 in the thick of it): drives the white-out fog
    let k = 0; for (const p of this.P) { const d = Math.sqrt((p[0] - cp.x) ** 2 + (p[1] - cp.y) ** 2 + (p[2] - cp.z) ** 2); if (d < p[3] * 0.62) k = Math.max(k, 1 - d / (p[3] * 0.62)); }
    this.inside += (Math.min(1, k * 1.6) - this.inside) * Math.min(1, dt * 3);
  }
}
