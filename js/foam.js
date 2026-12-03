import * as THREE from 'three';

// White water on the surface while you drive on it (adds to spray.js's droplets and wake rings):
//  - a foam collar hugging the hull at the waterline: piles up at whichever end is pushing through the water (the nose going
//    forwards, the tail in reverse), streams back along the sides with your speed, and just laps gently when you sit still;
//  - prop wash: churned, bubbly water boiling out from the stern whenever the engine pushes (forwards it trails behind you,
//    in reverse it's shoved out ahead of the stern and you back through it), strongest pulling away from a standstill;
//  - a long fading streak of white water down the middle of your track that spreads out and breaks up as it ages.
// Foam is lit by the scene's light (setLight) so it isn't glowing at night, and it's all pooled: no allocations per frame.
const MAX = 360;

function foamTexture() {
  const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d');
  let s = 9173; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  // clumps of bubbles, denser in the middle and breaking up toward the edge
  for (let i = 0; i < 1500; i++) {
    const a = R() * 6.283, rr = Math.pow(R(), 0.65) * S * 0.47, px = S / 2 + Math.cos(a) * rr, py = S / 2 + Math.sin(a) * rr, e = 1 - rr / (S * 0.47);
    const r = 1.5 + R() * (2 + 6 * e), al = (0.25 + R() * 0.55) * (0.35 + 0.65 * e);
    x.beginPath(); x.arc(px, py, r, 0, 6.283); x.fillStyle = `rgba(255,255,255,${al.toFixed(3)})`; x.fill();
    if (R() < 0.5) { x.lineWidth = 1; x.strokeStyle = `rgba(255,255,255,${(al * 0.8).toFixed(3)})`; x.beginPath(); x.arc(px, py, r + 1.5 + R() * 2, 0, 6.283); x.stroke(); }
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// a seamless streaky foam pattern for the hull collar
function streakTexture() {
  const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d');
  let s = 4411; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) {
    const px = R() * S, py = R() * S, r = 1 + R() * 5, al = 0.2 + R() * 0.6;
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { x.beginPath(); x.ellipse(px + ox, py + oy, r, r * (1.5 + R() * 2), 0, 0, 6.283); x.fillStyle = `rgba(255,255,255,${al.toFixed(3)})`; x.fill(); }
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}

export class WaterFoam {
  constructor(scene) {
    this.scene = scene; this.light = new THREE.Color(1, 1, 1); this.t = 0;
    this.P = Array.from({ length: MAX }, () => ({ life: 0 })); this.head = 0; this.alive = 0;
    // ---- foam patches (prop wash + trail) ----
    const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
    this.aA = new THREE.InstancedBufferAttribute(new Float32Array(MAX), 1); this.aA.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aA', this.aA);
    const mat = new THREE.MeshBasicMaterial({ map: foamTexture(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    mat.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aA; varying float vA;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvA = aA;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vA;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vA;');
    };
    this.mat = mat;
    this.mesh = new THREE.InstancedMesh(geo, mat, MAX); this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.frustumCulled = false; this.mesh.count = 0; this.mesh.renderOrder = 4; this.mesh.name = 'waterFoam';
    scene.add(this.mesh);
    // ---- hull collar ----
    this.collar = null; this.cKey = ''; this.cUni = { uT: { value: 0 }, uK: { value: 0 }, uDir: { value: 1 }, uSlide: { value: 0 }, uLight: { value: this.light }, uMap: { value: streakTexture() }, uOn: { value: 0 } };
    this.trailAt = null; this.washT = 0; this.drip = 0; this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._s = new THREE.Vector3(); this._p = new THREE.Vector3(); this._y = new THREE.Vector3(0, 1, 0);
  }
  setLight(c) { if (c) this.light.setRGB(Math.min(1.05, c.r), Math.min(1.05, c.g), Math.min(1.05, c.b)); }
  clear() { for (const p of this.P) p.life = 0; this.alive = 0; this.mesh.count = 0; this.trailAt = null; if (this.collar) this.collar.visible = false; }
  spawn(x, y, z, vx, vz, size, grow, life, alpha, spin) {
    const p = this.P[this.head]; this.head = (this.head + 1) % MAX;
    p.x = x; p.y = y; p.z = z; p.vx = vx; p.vz = vz; p.s = size; p.g = grow; p.life = p.max = life; p.a = alpha; p.r = Math.random() * 6.283; p.w = spin; p.sx = 0.8 + Math.random() * 0.5;
  }
  // build the collar for this hull size: a band round a rounded rectangle, wider at the ends
  makeCollar(back, half) {
    const key = back.toFixed(2) + half.toFixed(2); if (key === this.cKey && this.collar) return; this.cKey = key;
    if (this.collar) { this.scene.remove(this.collar); this.collar.geometry.dispose(); }
    const N = 72, pos = [], uv = [], side = [], idx = [], rc = Math.min(half, back) * 0.85;
    const outline = t => { // t 0..1 round the rounded rectangle, from the nose clockwise; returns [x, z, nx, nz]
      const a = t * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); // superellipse-ish: squarish with round corners
      const p = 4, ex = Math.sign(s) * Math.pow(Math.abs(s), 2 / p), ez = Math.sign(c) * Math.pow(Math.abs(c), 2 / p);
      const x = ex * half, z = ez * back; let nx = Math.sign(s) * Math.pow(Math.abs(s), 2 - 2 / p) / half, nz = Math.sign(c) * Math.pow(Math.abs(c), 2 - 2 / p) / back; const l = Math.hypot(nx, nz) || 1; return [x, z, nx / l, nz / l];
    };
    let run = 0, prev = null;
    for (let i = 0; i <= N; i++) {
      const [x, z, nx, nz] = outline(i / N); if (prev) run += Math.hypot(x - prev[0], z - prev[1]); prev = [x, z];
      const w0 = -0.08, w1 = 0.55 + 1.4 * Math.abs(nz) ** 2; // inner edge tucked under the body, outer edge reaches further off the ends
      pos.push(x + nx * w0, 0, z + nz * w0, x + nx * w1, 0, z + nz * w1);
      uv.push(run / 3, 0, run / 3, 1); side.push(z / back, z / back);
      if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aEnd', new THREE.Float32BufferAttribute(side, 1)); g.setIndex(idx);
    const m = new THREE.ShaderMaterial({
      uniforms: { ...this.cUni, ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog) }, fog: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, side: THREE.DoubleSide,
      vertexShader: `attribute float aEnd; varying vec2 vUv; varying float vEnd; varying vec2 vW;
        #include <fog_pars_vertex>
        #include <common>
#include <logdepthbuf_pars_vertex>
        void main(){ vUv = uv; vEnd = aEnd; vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xz; vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
        #include <logdepthbuf_vertex>
        #include <fog_vertex>
        }`,
      fragmentShader: `uniform float uT; uniform float uK; uniform float uDir; uniform float uSlide; uniform vec3 uLight; uniform sampler2D uMap; uniform float uOn; varying vec2 vUv; varying float vEnd; varying vec2 vW;
        #include <fog_pars_fragment>
        #include <logdepthbuf_pars_fragment>
        void main(){
          #include <logdepthbuf_fragment>
          float lead = clamp(vEnd * uDir, 0.0, 1.0), trail = clamp(-vEnd * uDir, 0.0, 1.0);
          // foam streams from the leading end back along the sides as fast as you're going
          vec2 st = vec2(vUv.x * uDir - uT * (0.25 + uK * 2.2), vUv.y * 0.9 + uT * 0.05);
          float f = texture2D(uMap, st).r * 0.65 + texture2D(uMap, vW * 0.21 + vec2(uT * 0.03, -uT * 0.02)).r * 0.55;
          float edge = smoothstep(1.0, 0.25, vUv.y) * smoothstep(0.0, 0.12, vUv.y);
          float amt = 0.18 + uK * (0.55 + 0.9 * lead) + uSlide * 0.5 - trail * uK * 0.25;
          float a = clamp(f * edge * amt, 0.0, 0.95) * uOn;
          gl_FragColor = vec4(vec3(0.94, 0.97, 1.0) * uLight, a);
          #include <fog_fragment>
        }`,
    });
    this.collar = new THREE.Mesh(g, m); this.collar.frustumCulled = false; this.collar.renderOrder = 4; this.collar.name = 'hullFoam'; this.scene.add(this.collar);
  }
  // per frame while the car is on the water. car: { x, z, yaw, speed, vx, vz, input }, wy = the water surface height there
  emit(car, dt, wy, hull) {
    const back = (hull && hull.back) || 1.9, half = (hull && hull.half) || 0.95; this.makeCollar(back, half);
    const sp = car.speed || 0, asp = Math.abs(sp), dir = sp >= -0.3 ? 1 : -1, yaw = car.yaw, fx = Math.sin(yaw), fz = Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    const inp = car.input || {}, R = Math.random, y = wy + 0.03;
    const cvx = car.vx ?? fx * sp, cvz = car.vz ?? fz * sp, lat = cvx * rx + cvz * rz, slide = Math.min(1, Math.max(0, Math.abs(lat) - 1) / 6);
    // the collar
    const k = Math.min(1, asp / 18), c = this.collar; c.visible = true; c.position.set(car.x, y + 0.01, car.z); c.rotation.set(0, yaw, 0);
    this.cUni.uK.value += (k - this.cUni.uK.value) * Math.min(1, dt * 4); this.cUni.uDir.value = dir; this.cUni.uSlide.value += (slide - this.cUni.uSlide.value) * Math.min(1, dt * 4); this.cUni.uOn.value = Math.min(1, this.cUni.uOn.value + dt * 3);
    // prop wash: thrust (gas forwards, brake once you're stopped or backing up = reverse)
    const rev = inp.brake > 0.05 && sp < 1.5, thr = rev ? -inp.brake : (inp.throttle || 0), push = Math.abs(thr) * (car.boosting ? 1.5 : 1);
    if (push > 0.05) {
      // most violent pulling away: the boil fades as the car gets up to speed
      const boil = push * (0.45 + 0.55 * Math.max(0, 1 - asp / 16)), sx = car.x - fx * back * 0.9, sz = car.z - fz * back * 0.9, wd = thr >= 0 ? -1 : 1;
      this.washT += dt * (8 + 26 * boil);
      while (this.washT >= 1) {
        this.washT -= 1; const o = (R() - 0.5) * half * 1.4, ws = 2 + R() * 5 * boil;
        this.spawn(sx + rx * o, y, sz + rz * o, fx * wd * ws + rx * (R() - 0.5) * 2 + cvx * 0.25, fz * wd * ws + rz * (R() - 0.5) * 2 + cvz * 0.25,
          0.8 + R() * 0.9, 0.9 + boil * 1.6, 2.4 + R() * 2.6, 0.5 + 0.45 * boil, (R() - 0.5) * 1.2);
      }
    } else this.washT = 0;
    // the white streak down the track, dropped off the trailing end as you move (works the same backing up)
    if (asp > 2.5) {
      const tx = car.x - fx * back * dir, tz = car.z - fz * back * dir, L = this.trailAt, gap = Math.max(0.8, Math.min(2.2, asp * 0.07));
      if (!L || Math.hypot(tx - L[0], tz - L[1]) > 12) this.trailAt = [tx, tz];
      else if (Math.hypot(tx - L[0], tz - L[1]) >= gap) {
        const kk = Math.min(1, asp / 26);
        for (const sd of [-1, 0, 1]) { if (sd && R() < 0.5 - kk * 0.3) continue; const o = sd * half * (0.55 + R() * 0.3);
          this.spawn(tx + rx * o, y, tz + rz * o, rx * sd * (0.4 + kk), rz * sd * (0.4 + kk), (sd ? 1.1 : 1.6) + kk * 1.4, 0.35 + kk * 0.5, 5 + R() * 4 + kk * 4, 0.35 + kk * 0.45, (R() - 0.5) * 0.3); }
        this.trailAt = [tx, tz];
      }
    } else this.trailAt = null;
    // sliding sideways bulldozes a wall of foam off the leading side
    if (slide > 0.1 && asp > 4 && R() < dt * 30 * slide) {
      const sd = Math.sign(lat), along = (R() - 0.5) * back * 1.8;
      this.spawn(car.x + rx * sd * (half + 0.5) + fx * along, y, car.z + rz * sd * (half + 0.5) + fz * along, rx * sd * (2 + 4 * slide) + cvx * 0.3, rz * sd * (2 + 4 * slide) + cvz * 0.3, 1.2 + R(), 1.4, 2.5 + R() * 2, 0.55 + 0.3 * slide, (R() - 0.5));
    }
    this.seen = 2;
  }
  update(dt) {
    this.t += dt; this.cUni.uT.value = this.t;
    if (this.collar && !(this.seen > 0)) { this.cUni.uOn.value = Math.max(0, this.cUni.uOn.value - dt * 2.5); if (this.cUni.uOn.value <= 0) this.collar.visible = false; }
    if (this.seen > 0) this.seen--;
    this.mat.color.copy(this.light);
    let n = 0; const M = this.mesh, A = this.aA.array;
    for (const p of this.P) {
      if (p.life <= 0) continue; p.life -= dt; if (p.life <= 0) continue;
      const age = 1 - p.life / p.max, dr = Math.exp(-dt * 1.6);
      p.vx *= dr; p.vz *= dr; p.x += p.vx * dt; p.z += p.vz * dt; p.s += p.g * dt * (1 - age * 0.6); p.r += p.w * dt;
      // fades in fast, thins out and breaks up as it spreads
      const a = p.a * Math.min(1, age * 8) * Math.pow(1 - age, 1.4);
      this._q.setFromAxisAngle(this._y, p.r); this._s.set(p.s * p.sx, 1, p.s); this._m.compose(this._p.set(p.x, p.y, p.z), this._q, this._s);
      M.setMatrixAt(n, this._m); A[n] = a; n++;
    }
    M.count = n; if (n) { M.instanceMatrix.needsUpdate = true; this.aA.needsUpdate = true; }
  }
}
