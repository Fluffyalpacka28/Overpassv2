import * as THREE from 'three';

// Pooled camera-facing particles for weapon effects: one draw call per pool. Each particle can also be stretched along its
// velocity (sparks, tracers, muzzle jets). Two pools: glowing (additive: flashes, fire, sparks, tracers) and smoke (normal blend).
// Atlas tiles: 0 soft glow, 1 smoke puff, 2 star burst, 3 fire blob.
let ATLAS = null;
function atlas() {
  if (ATLAS) return ATLAS;
  const S = 128, cv = document.createElement('canvas'); cv.width = cv.height = S * 2; const x = cv.getContext('2d');
  let s = 1234; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  // 0: soft glow
  let g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,255,255,.85)'); g.addColorStop(0.45, 'rgba(255,255,255,.28)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  // 1: smoke puff: lumpy blobs
  x.save(); x.translate(S, 0);
  for (let i = 0; i < 26; i++) { const a = R() * 6.283, r = R() * S * 0.26, px = S / 2 + Math.cos(a) * r, py = S / 2 + Math.sin(a) * r, rr = S * (0.1 + R() * 0.16);
    const gg = x.createRadialGradient(px, py, 0, px, py, rr); gg.addColorStop(0, `rgba(255,255,255,${0.35 + R() * 0.3})`); gg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gg; x.beginPath(); x.arc(px, py, rr, 0, 6.283); x.fill(); }
  x.restore();
  // 2: star burst (muzzle flash)
  x.save(); x.translate(0, S); x.translate(S / 2, S / 2);
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + R() * 0.3, L = S * (0.3 + R() * 0.2), w = S * (0.035 + R() * 0.03); x.save(); x.rotate(a);
    const lg = x.createLinearGradient(0, 0, L, 0); lg.addColorStop(0, 'rgba(255,255,255,1)'); lg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = lg; x.beginPath(); x.moveTo(0, -w); x.lineTo(L, 0); x.lineTo(0, w); x.closePath(); x.fill(); x.restore(); }
  g = x.createRadialGradient(0, 0, 0, 0, 0, S * 0.22); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, S * 0.22, 0, 6.283); x.fill();
  x.restore();
  // 3: fire blob: bright core, ragged edge
  x.save(); x.translate(S, S);
  for (let i = 0; i < 40; i++) { const a = R() * 6.283, r = R() * S * 0.22, px = S / 2 + Math.cos(a) * r, py = S / 2 + Math.sin(a) * r, rr = S * (0.06 + R() * 0.14);
    const gg = x.createRadialGradient(px, py, 0, px, py, rr); gg.addColorStop(0, `rgba(255,255,255,${0.45 + R() * 0.4})`); gg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gg; x.beginPath(); x.arc(px, py, rr, 0, 6.283); x.fill(); }
  x.restore();
  ATLAS = new THREE.CanvasTexture(cv); ATLAS.colorSpace = THREE.SRGBColorSpace; return ATLAS;
}

const VERT = `
attribute vec3 iPos; attribute vec3 iDir; attribute vec4 iCol; attribute vec3 iMisc; // size, rotation, tile
varying vec2 vUv; varying vec4 vCol;
#include <fog_pars_vertex>
#include <common>
#include <logdepthbuf_pars_vertex>
void main(){
  vec4 mvPosition = viewMatrix * vec4(iPos, 1.0);
  vec2 c = position.xy; float sz = iMisc.x;
  float L = length(iDir);
  vec2 off;
  if (L > 0.001) { // stretched along its motion, in screen space
    vec3 d = (viewMatrix * vec4(iDir, 0.0)).xyz; vec2 a = d.xy; float la = length(a);
    a = la > 1e-4 ? a / la : vec2(0.0, 1.0); vec2 b = vec2(-a.y, a.x);
    off = a * c.y * (sz + la) + b * c.x * sz;
  } else { float r = iMisc.y; float cs = cos(r), sn = sin(r); off = vec2(c.x * cs - c.y * sn, c.x * sn + c.y * cs) * sz; }
  mvPosition.xy += off;
  gl_Position = projectionMatrix * mvPosition;
  #include <logdepthbuf_vertex>
  float t = iMisc.z; vUv = (position.xy + 0.5) * 0.5 + vec2(mod(t, 2.0), 1.0 - floor(t / 2.0)) * 0.5; vCol = iCol;
  #include <fog_vertex>
}`;
const FRAG = (add) => `
uniform sampler2D uMap; varying vec2 vUv; varying vec4 vCol;
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
void main(){
  #include <logdepthbuf_fragment>
  vec4 t = texture2D(uMap, vUv); float a = t.a * vCol.a; if (a < 0.004) discard;
  vec3 col = vCol.rgb * mix(1.0, t.r, 0.5);
  ${add ? `#ifdef USE_FOG
  float ff = smoothstep(fogNear, fogFar, vFogDepth); a *= 1.0 - ff;
  #endif
  gl_FragColor = vec4(col * a, a);` : `gl_FragColor = vec4(col, a);
  #include <fog_fragment>`}
}`;

export class FXPool {
  constructor(scene, additive, max) {
    this.max = max; this.n = 0; this.P = [];
    const base = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.attributes.position);
    this.pos = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); this.dir = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
    this.col = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.misc = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
    for (const a of [this.pos, this.dir, this.col, this.misc]) a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iPos', this.pos); g.setAttribute('iDir', this.dir); g.setAttribute('iCol', this.col); g.setAttribute('iMisc', this.misc); g.instanceCount = 0;
    const m = new THREE.ShaderMaterial({ uniforms: { uMap: { value: atlas() }, ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog) }, vertexShader: VERT, fragmentShader: FRAG(additive), fog: true,
      transparent: true, depthWrite: false, blending: additive ? THREE.CustomBlending : THREE.NormalBlending, toneMapped: false });
    if (additive) { m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneFactor; m.blendEquation = THREE.AddEquation; m.premultipliedAlpha = true; }
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = additive ? 8 : 7; this.mesh.name = additive ? 'gunGlow' : 'gunSmoke'; scene.add(this.mesh);
    this.g = g; this.light = new THREE.Color(1, 1, 1); this.additive = additive;
  }
  // o: { x,y,z, vx,vy,vz, life, s0, s1, c0:[r,g,b,a], c1, tile, rot, spin, grav, drag, rise, stretch (s of velocity to smear over), fadeIn }
  add(o) {
    if (this.P.length >= this.max) this.P.shift();
    o.age = 0; o.max = o.life; o.rot = o.rot ?? Math.random() * 6.283; o.spin = o.spin ?? 0; o.grav = o.grav ?? 0; o.drag = o.drag ?? 0; o.rise = o.rise ?? 0;
    o.vx = o.vx || 0; o.vy = o.vy || 0; o.vz = o.vz || 0; o.c1 = o.c1 || o.c0; o.s1 = o.s1 ?? o.s0; o.tile = o.tile ?? 0; o.fadeIn = o.fadeIn ?? 0.05;
    this.P.push(o); return o;
  }
  // a one-frame instance (tracers): drawn this frame only
  once(x, y, z, dx, dy, dz, size, r, g, b, a, tile = 0) { (this.tmp || (this.tmp = [])).push([x, y, z, dx, dy, dz, size, r, g, b, a, tile]); }
  clear() { this.P = []; this.tmp = []; this.g.instanceCount = 0; }
  update(dt, light) {
    const P = this.P, pos = this.pos.array, dir = this.dir.array, col = this.col.array, misc = this.misc.array; let n = 0;
    const lr = this.additive || !light ? 1 : Math.min(1.1, light.r * 1.05 + 0.05), lg = this.additive || !light ? 1 : Math.min(1.1, light.g * 1.05 + 0.05), lb = this.additive || !light ? 1 : Math.min(1.1, light.b * 1.05 + 0.05);
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i]; p.age += dt; if (p.age >= p.max) { P.splice(i, 1); continue; }
      if (p.drag) { const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy *= d; p.vz *= d; }
      p.vy += (p.rise - p.grav) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.spin * dt;
      if (p.floor != null && p.y < p.floor) { p.y = p.floor; p.vy *= -0.3; p.vx *= 0.5; p.vz *= 0.5; }
    }
    const lim = this.max;
    for (let i = 0; i < P.length && n < lim; i++) {
      const p = P[i], k = p.age / p.max, s = p.s0 + (p.s1 - p.s0) * (p.ease ? 1 - (1 - k) * (1 - k) : k), a0 = p.c0[3] + (p.c1[3] - p.c0[3]) * k, fin = p.fadeIn > 0 ? Math.min(1, p.age / p.fadeIn) : 1;
      const j3 = n * 3, j4 = n * 4;
      pos[j3] = p.x; pos[j3 + 1] = p.y; pos[j3 + 2] = p.z;
      const st = p.stretch || 0; dir[j3] = p.vx * st; dir[j3 + 1] = p.vy * st; dir[j3 + 2] = p.vz * st;
      col[j4] = (p.c0[0] + (p.c1[0] - p.c0[0]) * k) * lr; col[j4 + 1] = (p.c0[1] + (p.c1[1] - p.c0[1]) * k) * lg; col[j4 + 2] = (p.c0[2] + (p.c1[2] - p.c0[2]) * k) * lb; col[j4 + 3] = a0 * fin;
      misc[j3] = s; misc[j3 + 1] = p.rot; misc[j3 + 2] = p.tile; n++;
    }
    if (this.tmp) { for (const t of this.tmp) { if (n >= lim) break; const j3 = n * 3, j4 = n * 4; pos[j3] = t[0]; pos[j3 + 1] = t[1]; pos[j3 + 2] = t[2]; dir[j3] = t[3]; dir[j3 + 1] = t[4]; dir[j3 + 2] = t[5]; misc[j3] = t[6]; misc[j3 + 1] = 0; misc[j3 + 2] = t[11]; col[j4] = t[7]; col[j4 + 1] = t[8]; col[j4 + 2] = t[9]; col[j4 + 3] = t[10]; n++; } this.tmp.length = 0; }
    this.g.instanceCount = n;
    if (n) for (const a of [this.pos, this.dir, this.col, this.misc]) { a.needsUpdate = true; a.addUpdateRange ? (a.clearUpdateRanges(), a.addUpdateRange(0, n * a.itemSize)) : 0; }
  }
}
