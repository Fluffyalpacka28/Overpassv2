// Billboard light aircraft: when both Live 747s and NPC 747s are switched off, little prop planes and biplanes buzz over
// World Drive instead. Each one is a single camera-facing sprite (side, nose-on or tail-on picture, picked from where you're
// looking from), so they cost next to nothing to draw. Shoot one and it catches fire, trails smoke and spirals down to crash.
import * as THREE from 'three';

const LIVERIES = [
  { body: '#f4f4f0', trim: '#d0262b', wing: '#f4f4f0', kind: 'mono', name: 'Cessna' },
  { body: '#f2c21b', trim: '#1b1b1b', wing: '#f2c21b', kind: 'mono', name: 'Piper Cub' },
  { body: '#f0f3f7', trim: '#1f56b8', wing: '#e8ecf2', kind: 'mono', name: 'Skyhawk' },
  { body: '#c4282a', trim: '#f3e9d2', wing: '#d23a2f', kind: 'bi', name: 'Biplane' },
];
const W_ = 256, H_ = 128, MAXN = 3, HP = 90, PTS = 250, SPEED = [38, 52];
const SIZE = 17; // metres across the sprite (bigger than life so they read from the ground)

function canvas() { const c = document.createElement('canvas'); c.width = W_; c.height = H_; return c; }
function tex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2; return t; }
function rr(x, X, Y, w, h, r) { x.beginPath(); x.roundRect(X, Y, w, h, r); x.fill(); }

// side view, nose to the right
function drawSide(L) {
  const c = canvas(), x = c.getContext('2d'), cy = 70;
  x.lineJoin = 'round';
  // tailplane and fin
  x.fillStyle = L.trim; x.beginPath(); x.moveTo(40, cy - 6); x.lineTo(22, cy - 44); x.lineTo(40, cy - 44); x.lineTo(70, cy - 8); x.closePath(); x.fill();
  x.fillStyle = L.body; rr(x, 20, cy - 4, 42, 7, 3);
  // fuselage
  x.fillStyle = L.body; x.beginPath(); x.moveTo(36, cy - 6); x.quadraticCurveTo(110, cy - 26, 190, cy - 22); x.quadraticCurveTo(214, cy - 18, 218, cy - 2); x.quadraticCurveTo(214, cy + 14, 186, cy + 16); x.quadraticCurveTo(110, cy + 18, 36, cy + 3); x.closePath(); x.fill();
  x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 2; x.stroke();
  // cheat line
  x.fillStyle = L.trim; x.beginPath(); x.moveTo(40, cy - 1); x.quadraticCurveTo(120, cy - 4, 214, cy - 1); x.lineTo(214, cy + 4); x.quadraticCurveTo(120, cy + 2, 40, cy + 3); x.closePath(); x.fill();
  // cabin glass
  x.fillStyle = '#2b4458'; x.beginPath(); x.moveTo(132, cy - 20); x.lineTo(178, cy - 22); x.lineTo(186, cy - 8); x.lineTo(128, cy - 7); x.closePath(); x.fill();
  x.fillStyle = 'rgba(180,220,255,.45)'; x.fillRect(140, cy - 19, 10, 9);
  // wings (edge on)
  x.fillStyle = L.wing; x.strokeStyle = 'rgba(0,0,0,.4)'; x.lineWidth = 2;
  if (L.kind === 'bi') { rr(x, 120, cy - 40, 74, 8, 4); x.stroke(); rr(x, 118, cy + 10, 74, 8, 4); x.stroke(); x.strokeStyle = '#3a2a1a'; x.lineWidth = 3; for (const sx of [134, 176]) { x.beginPath(); x.moveTo(sx, cy - 32); x.lineTo(sx - 4, cy + 10); x.stroke(); } }
  else { rr(x, 122, cy - 30, 78, 8, 4); x.stroke(); x.strokeStyle = 'rgba(40,40,40,.8)'; x.lineWidth = 3; x.beginPath(); x.moveTo(166, cy - 22); x.lineTo(150, cy + 10); x.stroke(); }
  // undercarriage
  x.strokeStyle = '#333'; x.lineWidth = 4; x.beginPath(); x.moveTo(170, cy + 14); x.lineTo(176, cy + 34); x.moveTo(200, cy + 12); x.lineTo(204, cy + 32); x.stroke();
  x.fillStyle = '#151515'; for (const wx of [176, 204]) { x.beginPath(); x.arc(wx, cy + 36, 7, 0, 6.29); x.fill(); }
  // spinner and a blurred prop disc
  x.fillStyle = L.trim; x.beginPath(); x.ellipse(220, cy - 2, 7, 8, 0, 0, 6.29); x.fill();
  const g = x.createLinearGradient(0, cy - 44, 0, cy + 40); g.addColorStop(0, 'rgba(60,60,60,0)'); g.addColorStop(0.5, 'rgba(60,60,60,.45)'); g.addColorStop(1, 'rgba(60,60,60,0)');
  x.fillStyle = g; x.beginPath(); x.ellipse(228, cy - 2, 4, 42, 0, 0, 6.29); x.fill();
  return c;
}
// nose-on (prop) or tail-on view
function drawEnd(L, front) {
  const c = canvas(), x = c.getContext('2d'), cx = 128, cy = 66;
  x.strokeStyle = 'rgba(0,0,0,.4)'; x.lineWidth = 2;
  // tailplane and fin behind / in front
  x.fillStyle = L.body; rr(x, cx - 34, cy - 6 + (front ? -2 : 0), 68, 6, 3);
  x.fillStyle = L.trim; x.beginPath(); x.moveTo(cx - 4, cy - 8); x.lineTo(cx - 3, cy - 46); x.lineTo(cx + 3, cy - 46); x.lineTo(cx + 4, cy - 8); x.closePath(); x.fill();
  // wings
  x.fillStyle = L.wing;
  if (L.kind === 'bi') { rr(x, 10, cy - 34, 236, 8, 4); x.stroke(); rr(x, 14, cy + 12, 228, 8, 4); x.stroke(); x.strokeStyle = '#3a2a1a'; x.lineWidth = 3; for (const sx of [60, 196]) { x.beginPath(); x.moveTo(sx, cy - 26); x.lineTo(sx, cy + 12); x.stroke(); } }
  else { rr(x, 6, cy - 26, 244, 8, 4); x.stroke(); x.fillStyle = L.trim; x.fillRect(6, cy - 26, 14, 8); x.fillRect(236, cy - 26, 14, 8); }
  // fuselage cross-section
  x.fillStyle = L.body; x.beginPath(); x.ellipse(cx, cy - 2, 18, 22, 0, 0, 6.29); x.fill(); x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 2; x.stroke();
  x.fillStyle = L.trim; x.fillRect(cx - 18, cy - 1, 36, 5);
  if (front) { x.fillStyle = '#2b4458'; x.beginPath(); x.ellipse(cx, cy - 13, 13, 7, 0, Math.PI, 0); x.fill(); }
  // undercarriage
  x.strokeStyle = '#333'; x.lineWidth = 4; x.beginPath(); x.moveTo(cx - 8, cy + 16); x.lineTo(cx - 30, cy + 38); x.moveTo(cx + 8, cy + 16); x.lineTo(cx + 30, cy + 38); x.stroke();
  x.fillStyle = '#151515'; for (const wx of [-32, 32]) rr(x, cx + wx - 4, cy + 32, 8, 16, 4);
  if (front) { // prop disc and spinner
    const g = x.createRadialGradient(cx, cy - 2, 6, cx, cy - 2, 44); g.addColorStop(0, 'rgba(70,70,70,.5)'); g.addColorStop(1, 'rgba(70,70,70,0)');
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy - 2, 44, 0, 6.29); x.fill();
    x.fillStyle = L.trim; x.beginPath(); x.arc(cx, cy - 2, 7, 0, 6.29); x.fill();
  }
  return c;
}

export class SkyPlanes {
  constructor(scene, opts = {}) {
    this.scene = scene; this.o = opts; this.list = []; this.spawnT = 2;
    this.tex = LIVERIES.map(L => ({ side: tex(drawSide(L)), front: tex(drawEnd(L, true)), back: tex(drawEnd(L, false)) }));
    this._r = new THREE.Vector3(); this._c = new THREE.Vector3();
  }
  make(P) {
    const R = Math.random, a = R() * 6.283, d = 950 + R() * 300;
    const x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d;
    // aim to pass within a few hundred metres of you
    const tx = P.x + (R() - 0.5) * 600, tz = P.z + (R() - 0.5) * 600, h = Math.atan2(tx - x, tz - z);
    const liv = (R() * LIVERIES.length) | 0, alt = 70 + R() * 150, gy = this.o.ground ? this.o.ground(x, z) : 0;
    const mat = new THREE.SpriteMaterial({ map: this.tex[liv].side, transparent: true, alphaTest: 0.08, depthWrite: true, side: THREE.DoubleSide, fog: true });
    const s = new THREE.Sprite(mat); s.scale.set(SIZE, SIZE / 2, 1); this.scene.add(s);
    const p = { s, mat, liv, desc: LIVERIES[liv].name, x, y: gy + alt, z, alt, h, v: SPEED[0] + R() * (SPEED[1] - SPEED[0]), fx: Math.sin(h), fz: Math.cos(h), hp: HP, dead: false, vy: 0, rot: 0, spin: 0, age: 0, ph: R() * 6.28, fireT: 0 };
    this.list.push(p); return p;
  }
  drop(p) { this.scene.remove(p.s); p.mat.dispose(); const i = this.list.indexOf(p); if (i >= 0) this.list.splice(i, 1); }
  clear() { for (const p of [...this.list]) this.drop(p); this.spawnT = 2; }
  targets() { const out = []; for (const p of this.list) if (!p.dead && p.s.visible) out.push({ id: '', npc: 'skyplane', ref: p, x: p.x, y: p.y, z: p.z, r: 7 }); return out; }
  dots() { return this.list.filter(p => !p.dead).map(p => ({ x: p.x, z: p.z, yaw: p.h })); }
  // a hit: returns the points when it's shot down
  hit(p, dmg) {
    if (!p || p.dead) return 0; p.hp -= dmg; p.flash = 0.12;
    if (p.hp > 0) return 0;
    p.dead = true; p.vy = -2; p.spin = (Math.random() < 0.5 ? -1 : 1) * (1.6 + Math.random() * 1.6);
    try { this.o.onKill && this.o.onKill(p); } catch { }
    return PTS;
  }
  update(dt, P, cam, on) {
    if (!on) { if (this.list.length) this.clear(); return; }
    // keep a few in the sky round you
    if ((this.spawnT -= dt) <= 0) { this.spawnT = 6 + Math.random() * 8; if (this.list.filter(p => !p.dead).length < MAXN) this.make(P); }
    cam.getWorldPosition(this._c); const camR = this._r.setFromMatrixColumn(cam.matrixWorld, 0);
    for (const p of [...this.list]) {
      p.age += dt;
      if (!p.dead) {
        // gentle weaving and climbing like a real light aircraft out for a joyride
        p.h += Math.sin(p.age * 0.25 + p.ph) * 0.05 * dt; p.fx = Math.sin(p.h); p.fz = Math.cos(p.h);
        p.x += p.fx * p.v * dt; p.z += p.fz * p.v * dt;
        const gy = this.o.ground ? this.o.ground(p.x, p.z) : 0, want = gy + p.alt + Math.sin(p.age * 0.4 + p.ph) * 8;
        p.y += (Math.max(want, gy + 40) - p.y) * Math.min(1, dt * 0.6);
        p.rot = Math.sin(p.age * 0.25 + p.ph) * 0.12; // a little bank
        const dd = Math.hypot(p.x - P.x, p.z - P.z), away = (p.x - P.x) * p.fx + (p.z - P.z) * p.fz > 0;
        if ((dd > 1700 && away) || p.age > 160) { this.drop(p); continue; }
      } else {
        // shot down: spiral, fall, burn
        p.vy = Math.max(-45, p.vy - 9.8 * dt); p.y += p.vy * dt; p.v *= 1 - 0.25 * dt; p.h += p.spin * 0.25 * dt; p.fx = Math.sin(p.h); p.fz = Math.cos(p.h);
        p.x += p.fx * p.v * dt; p.z += p.fz * p.v * dt; p.rot += p.spin * dt;
        if ((p.fireT -= dt) <= 0) { p.fireT = 0.05; try { this.o.trail && this.o.trail(p); } catch { } }
        p.mat.color.setRGB(0.45, 0.4, 0.38);
        const gy = this.o.ground ? this.o.ground(p.x, p.z) : 0;
        if (p.y <= gy + 1) { try { this.o.onCrash && this.o.onCrash(p, gy); } catch { } this.drop(p); continue; }
      }
      // which picture: side-on, nose-on or tail-on, from where the camera is
      const tx = p.x - this._c.x, ty = p.y - this._c.y, tz = p.z - this._c.z, tl = Math.hypot(tx, ty, tz) || 1;
      const along = (p.fx * tx + p.fz * tz) / tl; // >0: flying away from you
      const T = this.tex[p.liv], m = along > 0.82 ? T.back : along < -0.82 ? T.front : T.side;
      if (p.mat.map !== m) { p.mat.map = m; p.mat.needsUpdate = true; }
      const right = p.fx * camR.x + p.fz * camR.z; // >0: heading to the right of the screen
      const sx = m === T.side ? (right >= 0 ? 1 : -1) : 1, k = m === T.side ? 1 : 0.95;
      p.s.scale.set(SIZE * k * sx, SIZE * k / 2, 1);
      p.mat.rotation = (m === T.side ? (p.dead ? p.rot * 0.3 - 0.35 * sx : p.rot * 0.4) : p.rot) * (m === T.side ? sx : 1);
      if (!p.dead) { if (p.flash > 0) { p.flash -= dt; p.mat.color.setRGB(1, 0.55, 0.45); } else p.mat.color.setRGB(1, 1, 1); }
      p.s.position.set(p.x, p.y, p.z);
    }
  }
}
