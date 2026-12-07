import * as THREE from 'three';
import { FXPool } from './fxpool.js';

// Car weapons bought at Blick's Shooting Goods. One equipped at a time, mounted on the car where you put it in the garage.
// Shots are shared with everyone (so they see your tracers and rockets); hits are decided by the shooter's game against
// where the other cars are on their screen, then sent to the player who was hit.
export const WEAPONS = [
  { id: 'mg', name: 'Twin Machine Gun', price: 1500, cd: 0.09, dmg: 4, speed: 300, life: 1.1, spread: 0.018, desc: 'Fast, steady stream of tracers' },
  { id: 'shot', name: 'Scattergun', price: 2500, cd: 0.75, dmg: 5, pellets: 9, speed: 230, life: 0.32, spread: 0.075, desc: 'Brutal up close, useless far away' },
  { id: 'rocket', name: 'Rocket Pod', price: 4000, cd: 1.1, dmg: 34, splash: 7, speed: 95, life: 3.2, desc: 'Slow rockets with a big blast' },
  { id: 'rail', name: 'Rail Cannon', price: 6000, cd: 1.9, dmg: 46, range: 450, desc: 'Instant hit-scan beam, long reload' },
  { id: 'mine', name: 'Mine Dropper', price: 2000, cd: 1.3, dmg: 32, splash: 6, life: 40, desc: 'Drops proximity mines behind you' },
];
// On-foot weapons: bought at the counter at the back of a Blick's (walk in), carried in your hand. They're nothing to do with the
// car's guns. `fx` = the kind of shot they fire (its look and sound); the bat is a melee weapon (harder, longer hits).
export const HAND_WEAPONS = [
  { id: 'bat', name: 'Baseball Bat', price: 400, melee: true, mult: 1.8, reach: 0.45, desc: 'Swings hit much harder than fists' },
  { id: 'pistol', name: 'Pistol', price: 900, fx: 'mg', cd: 0.34, dmg: 9, speed: 280, life: 0.8, spread: 0.008, desc: 'Reliable, one shot per press' },
  { id: 'smg', name: 'SMG', price: 2200, fx: 'mg', cd: 0.09, dmg: 4, speed: 280, life: 0.7, spread: 0.03, auto: true, desc: 'Hold to spray' },
  { id: 'pump', name: 'Pump Shotgun', price: 2800, fx: 'shot', cd: 0.95, dmg: 5, pellets: 8, speed: 220, life: 0.3, spread: 0.08, desc: 'Devastating close up' },
  { id: 'rifle', name: 'Marksman Rifle', price: 4200, fx: 'mg', cd: 1.0, dmg: 30, speed: 560, life: 1.3, spread: 0.0015, desc: 'Slow, precise, hits hard far away' },
  { id: 'rpg', name: 'Rocket Launcher', price: 7000, fx: 'rocket', cd: 1.8, dmg: 34, splash: 7, speed: 80, life: 3.2, desc: 'On your shoulder. Big bang' },
  // not sold anywhere: only ever turn up in dumpsters
  { id: 'uzi', name: 'Uzi', price: 0, loot: true, fx: 'mg', cd: 0.075, dmg: 3.5, speed: 270, life: 0.65, spread: 0.04, auto: true, desc: 'Found in a dumpster · hold to spray' },
  { id: 'tec9', name: 'TEC-9', price: 0, loot: true, fx: 'mg', cd: 0.11, dmg: 4.5, speed: 270, life: 0.7, spread: 0.035, auto: true, desc: 'Found in a dumpster · hold to fire' },
];
export const handById = id => HAND_WEAPONS.find(w => w.id === id) || null;
export const weaponById = id => WEAPONS.find(w => w.id === id) || HAND_WEAPONS.find(w => w.id === id && !w.melee) || null;
const PACK = 'osm.pack.v1';
export function loadPack() { try { const v = JSON.parse(localStorage.getItem(PACK) || 'null') || {}; const own = Array.isArray(v.own) ? v.own.filter(handById) : []; return { own, eq: own.includes(v.eq) ? v.eq : '' }; } catch { return { own: [], eq: '' }; } }
export function savePack(p) { try { localStorage.setItem(PACK, JSON.stringify(p)); } catch { } }
// a gun in the hand (local +z = forward, grip at the origin)
export function handGunModel(id) {
  const M = mats(), g = new THREE.Group();
  const box = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  const cyl = (r, l, m, x, y, z, seg = 10) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, seg), m); o.rotation.x = Math.PI / 2; o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  if (id === 'bat') { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.014, 0.84, 12), M.wood || (M.wood = new THREE.MeshStandardMaterial({ color: '#b07a45', roughness: 0.6 }))); b.position.set(0, 0.36, 0.06); b.rotation.x = 0.25; b.castShadow = true; g.add(b); }
  else if (id === 'pistol') { box(0.03, 0.1, 0.035, M.dark, 0, -0.04, 0); box(0.03, 0.035, 0.17, M.dark, 0, 0.025, 0.06); cyl(0.007, 0.02, M.hole, 0, 0.03, 0.15); }
  else if (id === 'smg') { box(0.03, 0.1, 0.035, M.dark, 0, -0.04, 0); box(0.045, 0.06, 0.26, M.dark, 0, 0.03, 0.07); box(0.025, 0.14, 0.03, M.steel, 0, -0.06, 0.1); cyl(0.01, 0.08, M.steel, 0, 0.04, 0.24); }
  else if (id === 'pump') { box(0.035, 0.08, 0.03, M.dark, 0, -0.03, 0); box(0.045, 0.06, 0.3, M.dark, 0, 0.02, 0.06); cyl(0.013, 0.5, M.steel, 0, 0.035, 0.38); cyl(0.02, 0.14, M.olive, 0, 0.005, 0.32); box(0.04, 0.06, 0.24, M.olive, 0, -0.01, -0.18); }
  else if (id === 'rifle') { box(0.035, 0.09, 0.03, M.dark, 0, -0.035, 0); box(0.045, 0.06, 0.4, M.olive, 0, 0.02, 0.05); cyl(0.009, 0.42, M.steel, 0, 0.035, 0.45); cyl(0.022, 0.18, M.dark, 0, 0.09, 0.08); box(0.04, 0.07, 0.26, M.olive, 0, -0.005, -0.22); }
  else if (id === 'uzi') { box(0.03, 0.12, 0.035, M.dark, 0, -0.05, 0.02); box(0.04, 0.065, 0.22, M.dark, 0, 0.03, 0.05); cyl(0.008, 0.04, M.steel, 0, 0.035, 0.18); box(0.012, 0.012, 0.18, M.steel, 0, 0.065, 0.03); }
  else if (id === 'tec9') { box(0.028, 0.09, 0.032, M.dark, 0, -0.04, -0.02); box(0.036, 0.055, 0.2, M.dark, 0, 0.025, 0.05); box(0.022, 0.15, 0.03, M.dark, 0, -0.06, 0.08); cyl(0.016, 0.12, M.steel, 0, 0.03, 0.2); for (let k = 0; k < 4; k++) box(0.034, 0.006, 0.012, M.hole, 0, 0.047, 0.16 + k * 0.025); }
  else if (id === 'rpg') { cyl(0.06, 1.0, M.olive, 0, 0.12, 0.12, 14); cyl(0.064, 0.12, M.dark, 0, 0.12, 0.6, 14); box(0.03, 0.1, 0.03, M.dark, 0, 0.03, 0.05); box(0.03, 0.08, 0.03, M.dark, 0, 0.04, 0.3); }
  g.userData.id = id; return g;
}
export const MOUNTS = [['roof', 'Roof'], ['hood', 'Hood'], ['twin', 'Twin sides']];
const num = (v, a, b, d) => { v = +v; return isFinite(v) ? Math.max(a, Math.min(b, v)) : d; };
export function cleanWeaponCfg(c) {
  if (!c || typeof c !== 'object') return { w: '', m: 'roof', dx: 0, dy: 0, dz: 0, s: 1 };
  return { w: WEAPONS.some(w => w.id === c.w) ? c.w : '', m: MOUNTS.some(([k]) => k === c.m) ? c.m : 'roof', dx: num(c.dx, -1.5, 1.5, 0), dy: num(c.dy, -0.8, 1.5, 0), dz: num(c.dz, -2, 2, 0), s: num(c.s, 0.6, 1.6, 1) };
}
const KEY = 'osm.arsenal.v1';
export function loadArsenal() { try { const v = JSON.parse(localStorage.getItem(KEY) || 'null') || {}; return { own: Array.isArray(v.own) ? v.own.filter(id => WEAPONS.some(w => w.id === id)) : [], cfg: cleanWeaponCfg(v.cfg) }; } catch { return { own: [], cfg: cleanWeaponCfg(null) }; } }
export function saveArsenal(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch { } }

// ---------- gun models (local +z = forward) ----------
let MAT = null;
const mats = () => MAT || (MAT = {
  steel: new THREE.MeshStandardMaterial({ color: '#9aa3ab', metalness: 0.9, roughness: 0.3 }),
  dark: new THREE.MeshStandardMaterial({ color: '#2b2f35', metalness: 0.75, roughness: 0.45 }),
  olive: new THREE.MeshStandardMaterial({ color: '#4a5240', metalness: 0.4, roughness: 0.6 }),
  hole: new THREE.MeshBasicMaterial({ color: '#050505' }),
  red: new THREE.MeshBasicMaterial({ color: '#ff2a2a', toneMapped: false }),
  cyan: new THREE.MeshBasicMaterial({ color: '#4ff0ff', toneMapped: false }),
});
function gunModel(id) {
  const M = mats(), g = new THREE.Group(), muz = [];
  const box = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  const cyl = (r, l, m, x, y, z, seg = 12) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, seg), m); o.rotation.x = Math.PI / 2; o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  // turret ring all guns sit on
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.12, 16), M.dark); ring.position.y = 0.06; g.add(ring);
  if (id === 'mg') {
    box(0.42, 0.3, 0.7, M.dark, 0, 0.3, 0); box(0.3, 0.22, 0.32, M.olive, 0.3, 0.26, -0.05);
    for (const sx of [-0.09, 0.09]) { cyl(0.045, 0.95, M.steel, sx, 0.33, 0.78); cyl(0.07, 0.2, M.dark, sx, 0.33, 1.2); muz.push(new THREE.Vector3(sx, 0.33, 1.32)); }
  } else if (id === 'shot') {
    box(0.36, 0.28, 0.55, M.dark, 0, 0.28, -0.05);
    for (const sx of [-0.08, 0.08]) cyl(0.07, 0.9, M.steel, sx, 0.33, 0.62);
    cyl(0.085, 0.32, M.olive, 0, 0.2, 0.55); muz.push(new THREE.Vector3(0, 0.33, 1.08));
  } else if (id === 'rocket') {
    box(0.62, 0.48, 0.8, M.olive, 0, 0.36, 0.05); box(0.66, 0.06, 0.84, M.dark, 0, 0.62, 0.05);
    for (const sx of [-0.15, 0.15]) for (const sy of [0.25, 0.47]) { const h = new THREE.Mesh(new THREE.CircleGeometry(0.1, 12), M.hole); h.position.set(sx, sy, 0.46); g.add(h); muz.push(new THREE.Vector3(sx, sy, 0.55)); }
  } else if (id === 'rail') {
    box(0.34, 0.26, 0.5, M.dark, 0, 0.28, -0.2); cyl(0.07, 1.7, M.steel, 0, 0.32, 0.65);
    for (let k = 0; k < 5; k++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.03, 6, 16), M.dark); t.position.set(0, 0.32, 0.15 + k * 0.28); g.add(t); }
    box(0.04, 0.03, 1.2, M.cyan, 0, 0.42, 0.55); muz.push(new THREE.Vector3(0, 0.32, 1.52));
  } else if (id === 'mine') {
    box(0.7, 0.36, 0.5, M.dark, 0, 0.22, 0); box(0.5, 0.06, 0.3, M.olive, 0, 0.42, 0); box(0.42, 0.24, 0.05, M.steel, 0, 0.18, -0.27);
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), M.red); l.position.set(0.25, 0.42, 0.1); g.add(l); muz.push(new THREE.Vector3(0, 0.1, -0.4));
  }
  g.userData.muzzles = muz; return g;
}
// body bounds in the car's own space (ignores lamps and weapons)
const _b = new THREE.Box3(), _m4 = new THREE.Matrix4(), _inv = new THREE.Matrix4();
function bounds(mesh) {
  const ud = mesh.userData, root = ud.customHolder || (ud.body && (ud.body.children[0] || ud.body)) || mesh; mesh.updateWorldMatrix(true, true); _inv.copy(mesh.matrixWorld).invert(); const box = new THREE.Box3();
  root.traverse(o => { if (!o.isMesh || !o.geometry || o.userData.carLights || o.userData.stockLamp || o.userData.weapon) return; if (o.parent && o.parent.userData && (o.parent.userData.weapon || o.parent.userData.carLights)) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); _b.copy(o.geometry.boundingBox).applyMatrix4(_m4.multiplyMatrices(_inv, o.matrixWorld)); box.union(_b); });
  return box;
}
// put (or move, or remove) the weapon on a car to match a config. Cheap when nothing changed.
export function syncWeapon(mesh, cfg) {
  const ud = mesh.userData, c = cleanWeaponCfg(cfg), key = JSON.stringify(c) + '|' + (ud.customKey || '') + '|' + (ud.model || '');
  if (ud.weaponKey === key) return ud.weaponGroup || null; ud.weaponKey = key;
  if (ud.weaponGroup) { ud.weaponGroup.parent && ud.weaponGroup.parent.remove(ud.weaponGroup); ud.weaponGroup.traverse(o => o.geometry && o.geometry.dispose()); ud.weaponGroup = null; }
  if (!c.w) return null;
  const bb = bounds(mesh); if (bb.isEmpty()) bb.set(new THREE.Vector3(-0.9, 0, -2.1), new THREE.Vector3(0.9, 1.4, 2.1));
  const W = bb.max.x - bb.min.x, H = bb.max.y - bb.min.y, L = bb.max.z - bb.min.z, cx = (bb.max.x + bb.min.x) / 2, cz = (bb.max.z + bb.min.z) / 2;
  const grp = new THREE.Group(); grp.userData = { weapon: true, cockpit: true, guns: [] };
  const spots = c.w === 'mine' ? [[cx, bb.min.y + H * 0.3, bb.min.z + 0.15]]
    : c.m === 'hood' ? [[cx, bb.min.y + H * 0.6, bb.max.z - L * 0.24]]
      : c.m === 'twin' ? [[cx - W * 0.36, bb.max.y - 0.04, cz + L * 0.08], [cx + W * 0.36, bb.max.y - 0.04, cz + L * 0.08]]
        : [[cx, bb.max.y - 0.03, cz + L * 0.05]];
  for (const [x, y, z] of spots) { const gm = gunModel(c.w); gm.position.set(x + c.dx, y + c.dy, z + c.dz); gm.scale.setScalar(c.s * (c.m === 'twin' && c.w !== 'mine' ? 0.8 : 1)); gm.traverse(o => { o.userData.weapon = true; }); grp.add(gm); grp.userData.guns.push(gm); }
  mesh.add(grp); ud.weaponGroup = grp; return grp;
}

// ---------- shots, projectiles and explosions ----------
function rng(seed) { let s = (seed >>> 0) || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const BMAX = 320;
export class WeaponFX {
  // ctx: { scene, groundAt(x,z), solid(x,y,z), targets() -> [{ id, x, y, z }], me() -> { x, y, z } | null, onHit(id, dmg, w), audio, ear() -> listener pos, onCopHit(dmg, w) }
  constructor(ctx) {
    this.c = ctx; this.list = []; this.cd = 0; this.burst = []; this.t = 0;
    const scene = ctx.scene;
    // all the flashes, sparks, tracers, fire and smoke are pooled billboards (fxpool.js): two draw calls however busy it gets
    this.glow = new FXPool(scene, true, 1800); this.smoke = new FXPool(scene, false, 800);
    const rgeo = new THREE.RingGeometry(0.55, 1, 40); rgeo.rotateX(-Math.PI / 2); this.ringGeo = rgeo;
    this.bullets = { count: 0, instanceMatrix: {} }; // (old tracer mesh, kept so nothing else trips over it)
    const rg = new THREE.CylinderGeometry(0.09, 0.09, 0.9, 8); rg.rotateX(Math.PI / 2); const nose = new THREE.ConeGeometry(0.09, 0.25, 8); nose.rotateX(Math.PI / 2); nose.translate(0, 0, 0.57);
    this.rocketGeo = rg; this.noseGeo = nose; this.rocketMat = new THREE.MeshStandardMaterial({ color: '#c9ccd0', metalness: 0.6, roughness: 0.35 });
    this.flameMat = new THREE.MeshBasicMaterial({ color: '#ffb347', toneMapped: false, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
    this.puffMat = new THREE.MeshBasicMaterial({ color: '#d9d9d9', transparent: true, opacity: 0.5, depthWrite: false });
    this.puffGeo = new THREE.SphereGeometry(0.35, 6, 5); this.boomGeo = new THREE.SphereGeometry(1, 14, 10);
    this.beamGeo = new THREE.CylinderGeometry(0.1, 0.1, 1, 8, 1, true); this.beamGeo.rotateX(Math.PI / 2); this.beamGeo.translate(0, 0, 0.5);
    this.mineGeo = new THREE.CylinderGeometry(0.42, 0.48, 0.16, 14); this.mineMat = new THREE.MeshStandardMaterial({ color: '#30353b', metalness: 0.7, roughness: 0.4 });
    this.group = new THREE.Group(); scene.add(this.group);
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._v = new THREE.Vector3(); this._z = new THREE.Vector3(0, 0, 1); this._s = new THREE.Vector3(1, 1, 1); this._d = new THREE.Vector3();
  }
  // how loud something at (x, y, z) is for us (0..1), from the listener's distance
  vol(x, y, z, far = 320) { let e = null; try { e = this.c.ear ? this.c.ear() : this.c.me(); } catch { } if (!e) return 0.6; const d = Math.hypot(x - e.x, y - e.y, z - e.z); const k = Math.max(0, 1 - d / far); return k * k; }
  // a police car shooting at us: o = muzzle position, dir = aim, dmgK scales the damage
  copFire(wid, o, dir, vx = 0, vz = 0, dmgK = 1) {
    const d = dir.clone().normalize();
    this.spawn({ w: wid, x: o.x, y: o.y, z: o.z, dx: d.x, dy: d.y, dz: d.z, vx, vz, n: (Math.random() * 1e9) | 0, k: 1 }, false, null, dmgK);
  }
  // world position of each muzzle of the gun(s) on a car mesh
  muzzles(mesh) {
    const g = mesh.userData.weaponGroup; if (!g) return []; const out = [];
    for (const gun of g.userData.guns) for (const m of gun.userData.muzzles) { const p = m.clone(); gun.localToWorld(p); out.push(p); }
    return out;
  }
  // try to fire the local player's weapon. Returns a shot description to share with others (or null)
  fire(w, mesh, car, pitch, aim) {
    if (this.cd > 0 || !w) return null; const mz = this.muzzles(mesh); if (!mz.length) return null;
    this.cd = w.cd;
    const yaw = car.yaw, fx = Math.sin(yaw), fz = Math.cos(yaw), seed = (Math.random() * 1e9) | 0;
    let dir = new THREE.Vector3(fx * Math.cos(pitch), Math.sin(pitch), fz * Math.cos(pitch));
    if (w.id === 'mine') dir.set(-fx, 0, -fz);
    else if (aim) { const o = mz[0], t = aim; const lead = w.speed ? o.distanceTo(t.p) / (w.speed + Math.max(0, car.speed || 0)) : 0; const tp = t.p.clone().addScaledVector(t.v, lead); const d = tp.sub(o); if (d.lengthSq() > 1) dir = d.normalize(); }
    const shot = { w: w.id, x: mz.reduce((a, p) => a + p.x, 0) / mz.length, y: mz.reduce((a, p) => a + p.y, 0) / mz.length, z: mz.reduce((a, p) => a + p.z, 0) / mz.length, dx: dir.x, dy: dir.y, dz: dir.z, vx: car.vx || 0, vz: car.vz || 0, n: seed, k: mz.length };
    this.spawn(shot, true, mz);
    return shot;
  }
  // create the projectiles of a shot (own = fired by this player: it can hurt others)
  spawn(s, own, mzList = null, cop = 0) {
    const w = weaponById(s.w); if (!w) return; const R = rng(s.n), A = this.c.audio;
    const muzzles = mzList || (s.k > 1 ? [-1, 1].map(sd => new THREE.Vector3(s.x - s.dz * 0.6 * sd, s.y, s.z + s.dx * 0.6 * sd)) : [new THREE.Vector3(s.x, s.y, s.z)]);
    const base = new THREE.Vector3(s.dx, s.dy, s.dz).normalize();
    const jit = (sp) => { const v = base.clone(); v.x += (R() - 0.5) * 2 * sp; v.y += (R() - 0.5) * 2 * sp * 0.6; v.z += (R() - 0.5) * 2 * sp; return v.normalize(); };
    const fx = w.fx || w.id; // (hand guns fire one of the car guns' kinds of shot)
    try { if (A && A.gun) A.gun(fx, own ? 1 : this.vol(s.x, s.y, s.z)); } catch { }
    if (fx === 'rail') {
      const o = muzzles[0], d = base.clone(); let len = w.range, hit = null;
      if (own) { let best = w.range; for (const t of this.c.targets()) { const tp = new THREE.Vector3(t.x, t.y + 0.7, t.z), rel = tp.clone().sub(o), along = rel.dot(d); if (along < 0 || along > best) continue; if (rel.addScaledVector(d, -along).length() < (t.r || 2.2)) { best = along; hit = t; } } len = best; if (hit) this.c.onHit(hit.id, w.dmg, w.id, hit); }
      else { const me = this.c.me(); if (me) { const rel = new THREE.Vector3(me.x - o.x, me.y + 0.7 - o.y, me.z - o.z), along = rel.dot(d); if (along > 0 && along < len && rel.addScaledVector(d, -along).length() < 2.2) len = along; } }
      for (let k = 2; k < len; k += 2) { const p = o.clone().addScaledVector(d, k); if (p.y < this.c.groundAt(p.x, p.z) - 0.2 || this.c.solid(p.x, p.y, p.z, own ? w : null)) { len = k; break; } }
      const beam = new THREE.Mesh(this.beamGeo, new THREE.MeshBasicMaterial({ color: '#7ff6ff', transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      beam.position.copy(o); beam.lookAt(o.clone().add(d)); beam.scale.set(1, 1, len); this.group.add(beam);
      this.list.push({ kind: 'beam', mesh: beam, life: 0.35, max: 0.35 });
      // a white-hot core inside the cyan beam, glittering sparks hanging along it, and a crackle of energy where it lands
      const core = new THREE.Mesh(this.beamGeo, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      core.position.copy(o); core.lookAt(o.clone().add(d)); core.scale.set(0.35, 0.35, len); this.group.add(core); this.list.push({ kind: 'beam', mesh: core, life: 0.18, max: 0.18, thin: 0.35 });
      for (let k = 1; k < len && k < 220; k += 1.6 + R() * 1.6) { const q = o.clone().addScaledVector(d, k), a = R() * 6.283, sp = 0.4 + R() * 1.4;
        this.glow.add({ x: q.x, y: q.y, z: q.z, vx: Math.cos(a) * sp, vy: (R() - 0.3) * sp, vz: Math.sin(a) * sp, life: 0.35 + R() * 0.5, s0: 0.12 + R() * 0.1, s1: 0.02, c0: [0.55, 0.95, 1, 0.9], c1: [0.2, 0.5, 1, 0], drag: 1.5 }); }
      this.glow.add({ x: o.x, y: o.y, z: o.z, life: 0.12, s0: 1.4, s1: 2.2, c0: [0.7, 1, 1, 1], c1: [0.2, 0.6, 1, 0], tile: 2 });
      const e = o.clone().addScaledVector(d, len); this.boom(e, 1.4, '#9ff8ff');
      return;
    }
    if (fx === 'mine') {
      const o = muzzles[0], y = this.c.groundAt(o.x, o.z) + 0.08, m = new THREE.Mesh(this.mineGeo, this.mineMat); m.position.set(o.x, y, o.z); this.group.add(m);
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), new THREE.MeshBasicMaterial({ color: '#ff2020', toneMapped: false })); led.position.y = 0.12; m.add(led);
      this.list.push({ kind: 'mine', mesh: m, led, x: o.x, y, z: o.z, life: w.life, arm: 1.0, own, w }); return;
    }
    const n = fx === 'shot' ? w.pellets : 1;
    for (const o of muzzles) for (let i = 0; i < n; i++) {
      const d = jit(w.spread || 0), sp = w.speed, p = { kind: fx === 'rocket' ? 'rocket' : 'bullet', x: o.x, y: o.y, z: o.z, vx: d.x * sp + s.vx, vy: d.y * sp, vz: d.z * sp + s.vz, life: w.life * (0.85 + R() * 0.3), own, w, cop };
      if (p.kind === 'rocket') { const m = new THREE.Group(); m.add(new THREE.Mesh(this.rocketGeo, this.rocketMat), new THREE.Mesh(this.noseGeo, this.rocketMat)); const f = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.7, 8), this.flameMat); f.rotation.x = -Math.PI / 2; f.position.z = -0.75; m.add(f); m.position.set(o.x, o.y, o.z); this.group.add(m); p.mesh = m; p.puffT = 0; }
      this.list.push(p);
    }
    if (fx === 'mg' || fx === 'shot' || fx === 'rocket') for (const o of muzzles) this.muzzle(o, base, fx, s.vx || 0, s.vz || 0, R);
  }
  // ---- muzzle flash: a star of flame, a jet thrown forward, side flares, a wisp of smoke; the MG spits brass ----
  muzzle(o, d, id, vx, vz, R = Math.random) {
    const big = id === 'shot' ? 1.8 : id === 'rocket' ? 1.3 : 1, G = this.glow;
    G.add({ x: o.x + d.x * 0.15, y: o.y + d.y * 0.15, z: o.z + d.z * 0.15, vx, vz, life: 0.045 + R() * 0.03, s0: (0.55 + R() * 0.35) * big, s1: 0.9 * big, c0: [1, 0.86, 0.55, 1], c1: [1, 0.45, 0.12, 0], tile: 2, fadeIn: 0 });
    G.add({ x: o.x, y: o.y, z: o.z, vx: d.x * 26 * big + vx, vy: d.y * 26 * big, vz: d.z * 26 * big + vz, life: 0.05, s0: 0.22 * big, s1: 0.1, c0: [1, 0.8, 0.45, 1], c1: [1, 0.4, 0.1, 0], stretch: 0.03, fadeIn: 0 });
    G.add({ x: o.x, y: o.y, z: o.z, vx, vz, life: 0.06, s0: 1.1 * big, s1: 1.4 * big, c0: [1, 0.6, 0.25, 0.35], c1: [1, 0.4, 0.1, 0], fadeIn: 0 });
    for (const sd of [-1, 1]) if (R() < 0.7) G.add({ x: o.x, y: o.y, z: o.z, vx: (d.z * sd * 9 + d.x * 6) * big + vx, vy: (R() - 0.5) * 3, vz: (-d.x * sd * 9 + d.z * 6) * big + vz, life: 0.04, s0: 0.12, s1: 0.05, c0: [1, 0.75, 0.4, 0.9], c1: [1, 0.4, 0.1, 0], stretch: 0.025, fadeIn: 0 });
    if (id === 'shot') for (let i = 0; i < 6; i++) G.add({ x: o.x, y: o.y, z: o.z, vx: d.x * (18 + R() * 14) + (R() - 0.5) * 8 + vx, vy: d.y * 20 + (R() - 0.5) * 6, vz: d.z * (18 + R() * 14) + (R() - 0.5) * 8 + vz, life: 0.15 + R() * 0.15, s0: 0.05, s1: 0.02, c0: [1, 0.8, 0.45, 1], c1: [1, 0.3, 0.05, 0], stretch: 0.03, grav: 6, fadeIn: 0 });
    this.smoke.add({ x: o.x + d.x * 0.4, y: o.y + d.y * 0.4, z: o.z + d.z * 0.4, vx: d.x * 3 * big + vx * 0.85, vy: 0.4 + d.y * 3, vz: d.z * 3 * big + vz * 0.85, life: 0.7 + R() * 0.5, s0: 0.18 * big, s1: (0.9 + R() * 0.5) * big, c0: [0.82, 0.8, 0.78, 0.32], c1: [0.85, 0.85, 0.85, 0], tile: 1, drag: 2.5, rise: 0.6, spin: (R() - 0.5) * 2, ease: 1, fadeIn: 0.04 });
    if (id === 'mg' && R() < 0.8) { const sd = R() < 0.5 ? 1 : -1, gy = this.c.groundAt(o.x, o.z);
      this.smoke.add({ x: o.x, y: o.y, z: o.z, vx: d.z * sd * (2 + R() * 2) + vx * 0.9, vy: 2 + R() * 1.5, vz: -d.x * sd * (2 + R() * 2) + vz * 0.9, life: 0.9, s0: 0.07, s1: 0.07, c0: [1.0, 0.78, 0.32, 1], c1: [0.8, 0.6, 0.25, 1], tile: 0, grav: 12, spin: 20, floor: gy + 0.03, fadeIn: 0 }); }
  }
  // ---- a bullet hitting something: sparks, a pinprick flash, and dust / smoke / a spurt of water depending on what it hit ----
  impact(x, y, z, vx, vy, vz, what = 'ground', R = Math.random) {
    const G = this.glow, S = this.smoke, sp = Math.hypot(vx, vy, vz) || 1, bx = -vx / sp, by = -vy / sp, bz = -vz / sp;
    if (what === 'water') {
      for (let i = 0; i < 9; i++) { const a = R() * 6.283, h = 3 + R() * 6; S.add({ x, y, z, vx: Math.cos(a) * (0.6 + R() * 1.4), vy: h, vz: Math.sin(a) * (0.6 + R() * 1.4), life: 0.5 + R() * 0.4, s0: 0.07, s1: 0.04, c0: [0.95, 0.98, 1, 0.9], c1: [0.9, 0.95, 1, 0.3], grav: 14, stretch: 0.02, fadeIn: 0 }); }
      S.add({ x, y: y + 0.2, z, vy: 0.6, life: 0.6, s0: 0.3, s1: 1.1, c0: [0.95, 0.97, 1, 0.45], c1: [0.95, 0.97, 1, 0], tile: 1, ease: 1, fadeIn: 0 }); return;
    }
    const n = what === 'car' ? 10 : 6;
    for (let i = 0; i < n; i++) { const v = 6 + R() * 12; G.add({ x, y, z, vx: (bx + (R() - 0.5) * 1.6) * v, vy: (by + R() * 0.9) * v, vz: (bz + (R() - 0.5) * 1.6) * v, life: 0.18 + R() * 0.3, s0: 0.05 + R() * 0.03, s1: 0.02, c0: [1, 0.88, 0.55, 1], c1: [1, 0.35, 0.05, 0], stretch: 0.025, grav: 14, fadeIn: 0 }); }
    G.add({ x: x + bx * 0.1, y: y + by * 0.1, z: z + bz * 0.1, life: 0.05, s0: what === 'car' ? 0.7 : 0.45, s1: 0.2, c0: [1, 0.9, 0.65, 1], c1: [1, 0.5, 0.15, 0], tile: 2, fadeIn: 0 });
    const col = what === 'car' ? [0.25, 0.24, 0.23, 0.55] : what === 'wall' ? [0.62, 0.6, 0.57, 0.5] : [0.52, 0.46, 0.36, 0.55];
    S.add({ x: x + bx * 0.2, y: y + 0.1, z: z + bz * 0.2, vx: bx * 1.2, vy: 0.5, vz: bz * 1.2, life: 0.8 + R() * 0.5, s0: 0.2, s1: 1.2 + R() * 0.5, c0: col, c1: [col[0], col[1], col[2], 0], tile: 1, drag: 1.5, rise: 0.3, spin: (R() - 0.5) * 1.5, ease: 1, fadeIn: 0.03 });
    if (what === 'ground') for (let i = 0; i < 3; i++) S.add({ x, y, z, vx: (bx + (R() - 0.5)) * 4, vy: 3 + R() * 3, vz: (bz + (R() - 0.5)) * 4, life: 0.6, s0: 0.06, s1: 0.06, c0: [0.32, 0.27, 0.2, 1], c1: [0.32, 0.27, 0.2, 1], grav: 14, floor: y, fadeIn: 0 });
  }
  flash(p, s) { this.impact(p.x, p.y, p.z, 0, -1, 0, 'ground'); }
  // ---- explosions: white flash, rolling fireball, shockwave ring, embers and debris, then a column of smoke.
  // a pale blue / white colour means a water blast (a white column of spray instead of fire); cyan = an energy burst (rail) ----
  boom(p, s, col = '#ff9a3c') {
    const R = Math.random, G = this.glow, S = this.smoke, c = new THREE.Color(col), sz = Math.max(0.6, Math.min(16, s)), cnt = Math.min(1.6, 0.6 + sz / 5);
    const water = c.b > 0.85 && c.r > 0.55 && c.g > 0.8, energy = !water && c.b > 0.85 && c.r < 0.7;
    if (water) {
      for (let i = 0; i < 60 * cnt; i++) { const a = R() * 6.283, r = R() * sz * 0.35, h = (6 + R() * 10) * Math.sqrt(sz) * 0.7; S.add({ x: p.x + Math.cos(a) * r, y: p.y, z: p.z + Math.sin(a) * r, vx: Math.cos(a) * (0.5 + R() * 2.5), vy: h, vz: Math.sin(a) * (0.5 + R() * 2.5), life: 1 + R() * 0.8, s0: 0.12 + R() * 0.15, s1: 0.1, c0: [0.95, 0.98, 1, 0.9], c1: [0.9, 0.95, 1, 0.2], grav: 11, stretch: 0.015, fadeIn: 0 }); }
      for (let i = 0; i < 10 * cnt; i++) S.add({ x: p.x + (R() - 0.5) * sz, y: p.y + R() * sz, z: p.z + (R() - 0.5) * sz, vx: (R() - 0.5) * 3, vy: 1 + R() * 3, vz: (R() - 0.5) * 3, life: 1.6 + R(), s0: sz * 0.4, s1: sz * 1.4, c0: [0.95, 0.97, 1, 0.5], c1: [0.95, 0.97, 1, 0], tile: 1, drag: 1.2, ease: 1, spin: (R() - 0.5), fadeIn: 0.1 });
      this.ring(p, sz * 2.4, [0.9, 0.96, 1]); return;
    }
    const cr = energy ? [c.r, c.g, c.b] : [1, 0.62, 0.24];
    // flash
    G.add({ x: p.x, y: p.y, z: p.z, life: 0.14, s0: sz * 2.2, s1: sz * 3.4, c0: [1, 0.96, 0.85, 1], c1: [cr[0], cr[1], cr[2], 0], fadeIn: 0 });
    G.add({ x: p.x, y: p.y, z: p.z, life: 0.08, s0: sz * 1.6, s1: sz * 2.4, c0: [1, 1, 1, 1], c1: [1, 0.8, 0.5, 0], tile: 2, fadeIn: 0 });
    // fireball
    for (let i = 0; i < (8 + sz * 2) * cnt; i++) { const a = R() * 6.283, u = R() * 2 - 1, v = (1 + R() * 2.2) * sz * 0.9, q = Math.sqrt(1 - u * u);
      G.add({ x: p.x + (R() - 0.5) * sz * 0.4, y: p.y + (R() - 0.3) * sz * 0.3, z: p.z + (R() - 0.5) * sz * 0.4, vx: Math.cos(a) * q * v, vy: Math.abs(u) * v * 0.7 + sz * 0.4, vz: Math.sin(a) * q * v, life: 0.45 + R() * 0.5, s0: sz * (0.35 + R() * 0.3), s1: sz * (0.9 + R() * 0.7), c0: energy ? [0.8, 1, 1, 1] : [1, 0.85, 0.5, 1], c1: energy ? [cr[0] * 0.4, cr[1] * 0.6, cr[2], 0] : [0.7, 0.16, 0.04, 0], tile: 3, drag: 3.2, rise: 2.5, spin: (R() - 0.5) * 2, ease: 1, fadeIn: 0.02 }); }
    // embers
    for (let i = 0; i < (14 + sz * 4) * cnt; i++) { const a = R() * 6.283, v = (8 + R() * 16) * Math.sqrt(sz) * 0.75;
      G.add({ x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * v * (0.4 + R() * 0.6), vy: (0.3 + R()) * v * 0.8, vz: Math.sin(a) * v * (0.4 + R() * 0.6), life: 0.5 + R() * 0.9, s0: 0.08 + R() * 0.06, s1: 0.03, c0: energy ? [0.8, 1, 1, 1] : [1, 0.85, 0.45, 1], c1: energy ? [cr[0], cr[1], cr[2], 0] : [1, 0.3, 0.04, 0], stretch: 0.035, grav: 12, drag: 0.6, fadeIn: 0 }); }
    if (!energy) {
      // smoke column and flying debris
      for (let i = 0; i < (7 + sz * 1.6) * cnt; i++) S.add({ x: p.x + (R() - 0.5) * sz * 0.6, y: p.y + R() * sz * 0.4, z: p.z + (R() - 0.5) * sz * 0.6, vx: (R() - 0.5) * sz * 0.8, vy: (0.6 + R() * 1.5) * Math.sqrt(sz), vz: (R() - 0.5) * sz * 0.8,
        life: 1.8 + R() * 2, s0: sz * 0.5, s1: sz * (1.6 + R() * 1.2), c0: [0.16, 0.15, 0.14, 0.75], c1: [0.42, 0.41, 0.4, 0], tile: 1, drag: 1.4, rise: 0.9, spin: (R() - 0.5) * 0.8, ease: 1, fadeIn: 0.18 });
      const gy = this.c.groundAt(p.x, p.z);
      for (let i = 0; i < Math.min(18, 4 + sz * 2); i++) { const a = R() * 6.283, v = 6 + R() * 10;
        S.add({ x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * v, vy: 4 + R() * 9, vz: Math.sin(a) * v, life: 1 + R() * 0.8, s0: 0.1 + R() * 0.15, s1: 0.1, c0: [0.12, 0.11, 0.1, 1], c1: [0.12, 0.11, 0.1, 0.6], grav: 14, spin: 10, floor: gy + 0.05, fadeIn: 0 }); }
    }
    this.ring(p, sz * (energy ? 1.6 : 2.6), energy ? cr : [1, 0.7, 0.4]);
    // the old core sphere, kept small and short: gives the blast a solid centre
    const m = new THREE.Mesh(this.boomGeo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    m.position.copy(p); this.group.add(m); this.list.push({ kind: 'fx', mesh: m, life: 0.18, max: 0.18, s0: sz * 0.25, s1: sz * 0.7 });
  }
  // a flat shockwave ring racing out across the ground (or water)
  ring(p, r, rgb) {
    const gy = this.c.groundAt(p.x, p.z); if (p.y - gy > r * 0.8) return;
    const m = new THREE.Mesh(this.ringGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(rgb[0], rgb[1], rgb[2]), transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
    m.position.set(p.x, gy + 0.15, p.z); this.group.add(m); this.list.push({ kind: 'ring', mesh: m, life: 0.45, max: 0.45, s0: r * 0.15, s1: r });
  }
  // damage everyone near a blast (only for our own shots)
  splash(x, y, z, w, own, direct = null, cop = 0) {
    this.boom(new THREE.Vector3(x, y, z), w.splash ? w.splash * 0.55 : 1, '#ff8a2a'); try { this.c.audio && this.c.audio.boom && this.c.audio.boom(w.splash ? w.splash / 7 : 0.6, this.vol(x, y, z, 450)); } catch { }
    if (cop) { const me = this.c.me(); if (me && this.c.onCopHit) { const d = Math.hypot(me.x - x, me.y + 0.6 - y, me.z - z); if (direct || d < (w.splash || 0)) this.c.onCopHit(cop * (direct ? w.dmg : w.dmg * Math.max(0.25, 1 - d / w.splash)), w.id); } return; }
    if (!own) return;
    for (const t of this.c.targets()) { if (t.weak && t !== direct) continue; const d = Math.hypot(t.x - x, t.y + 0.6 - y, t.z - z); if (t === direct || d < (w.splash || 0)) this.c.onHit(t.id, t === direct ? w.dmg : w.dmg * Math.max(0.25, 1 - d / w.splash), w.id, t); }
  }
  update(dt) {
    this.t += dt; this.cd = Math.max(0, this.cd - dt); let nb = 0; const M = this._m, targets = this.c.targets(), me = this.c.me();
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i]; p.life -= dt; let dead = p.life <= 0;
      if (p.kind === 'bullet' || p.kind === 'rocket') {
        const ox = p.x, oy = p.y, oz = p.z; if (p.kind === 'rocket') p.vy -= 1.5 * dt; else p.vy -= 4 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        // hit a car? (segment against a sphere around each car)
        let hit = null; const cand = p.own ? targets : (me ? [{ id: '__me', ...me }] : []);
        for (const t of cand) { const ax = t.x - ox, ay = t.y + 0.7 - oy, az = t.z - oz, sx = p.x - ox, sy = p.y - oy, sz = p.z - oz, l2 = sx * sx + sy * sy + sz * sz || 1, k = Math.max(0, Math.min(1, (ax * sx + ay * sy + az * sz) / l2)); if (Math.hypot(ax - sx * k, ay - sy * k, az - sz * k) < (t.r || (p.kind === 'rocket' ? 2.2 : 1.9))) { hit = t; break; } }
        const ground = p.y < this.c.groundAt(p.x, p.z) - 0.1, wall = !hit && this.c.solid(p.x, p.y, p.z, p.own ? p.w : null);
        if (hit || ground || wall || dead) {
          if (p.kind === 'rocket') this.splash(p.x, p.y, p.z, p.w, p.own, hit && (hit.id !== '__me' || p.cop) ? hit : null, p.cop);
          else { if (hit && p.own && hit.id !== '__me') this.c.onHit(hit.id, p.w.dmg, p.w.id, hit); if (hit && p.cop && hit.id === '__me' && this.c.onCopHit) this.c.onCopHit(p.w.dmg * p.cop, p.w.id); if (hit || ground || wall) this.impact(p.x, p.y, p.z, p.vx, p.vy, p.vz, hit ? 'car' : wall ? 'wall' : (this.c.water && this.c.water(p.x, p.z)) ? 'water' : 'ground'); }
          dead = true;
        } else if (p.kind === 'bullet' && nb < BMAX) {
          // a hot tracer streak with a glowing head (pellets are shorter and dimmer)
          nb++; const pel = (p.w.fx || p.w.id) === 'shot', k = pel ? 0.006 : 0.011;
          this.glow.once(p.x, p.y, p.z, -p.vx * k, -p.vy * k, -p.vz * k, pel ? 0.05 : 0.07, 1, 0.82, 0.5, pel ? 0.7 : 1);
          if (!pel) this.glow.once(p.x, p.y, p.z, 0, 0, 0, 0.32, 1, 0.6, 0.25, 0.55);
        } else if (p.kind === 'rocket') {
          // exhaust: a flickering flame and a fat smoke trail that hangs in the air
          const sp = Math.hypot(p.vx, p.vy, p.vz) || 1, bx = -p.vx / sp, by = -p.vy / sp, bz = -p.vz / sp, R = Math.random;
          this.glow.once(p.x + bx * 0.8, p.y + by * 0.8, p.z + bz * 0.8, bx * 1.4, by * 1.4, bz * 1.4, 0.18 + R() * 0.08, 1, 0.75, 0.35, 1);
          this.glow.once(p.x + bx * 0.8, p.y + by * 0.8, p.z + bz * 0.8, 0, 0, 0, 0.8 + R() * 0.4, 1, 0.55, 0.2, 0.5);
          p.trailT = (p.trailT || 0) - dt; if (p.trailT <= 0) { p.trailT = 0.016; this.smoke.add({ x: p.x + bx, y: p.y + by, z: p.z + bz, vx: (R() - 0.5) * 0.6, vy: 0.3, vz: (R() - 0.5) * 0.6, life: 1.4 + R() * 0.8, s0: 0.3, s1: 1.4 + R() * 0.8, c0: [0.9, 0.88, 0.85, 0.5], c1: [0.8, 0.8, 0.8, 0], tile: 1, drag: 1, rise: 0.25, spin: (R() - 0.5), ease: 1, fadeIn: 0.05 }); }
        }
        if (p.mesh) { if (dead) { this.group.remove(p.mesh); } else { p.mesh.position.set(p.x, p.y, p.z); p.mesh.lookAt(p.x + p.vx, p.y + p.vy, p.z + p.vz); } }
      } else if (p.kind === 'mine') {
        p.arm -= dt; p.led.visible = (this.t * 3) % 1 < 0.5;
        if (p.arm <= 0) { const cand = p.own ? targets : (me ? [{ id: '__me', ...me }] : []); for (const t of cand) if (Math.hypot(t.x - p.x, t.z - p.z) < 3.4 && Math.abs(t.y - p.y) < 3) { this.splash(p.x, p.y + 0.4, p.z, p.w, p.own, t.id !== '__me' ? t : null); dead = true; break; } }
        if (dead) this.group.remove(p.mesh);
      } else if (p.kind === 'ring') { const k = 1 - p.life / p.max, e = 1 - (1 - k) * (1 - k); p.mesh.scale.setScalar(p.s0 + (p.s1 - p.s0) * e); p.mesh.material.opacity = 0.7 * (1 - k); if (dead) { this.group.remove(p.mesh); p.mesh.material.dispose(); } }
      else if (p.kind === 'beam') { p.mesh.material.opacity = 0.95 * (p.life / p.max); p.mesh.scale.x = p.mesh.scale.y = (p.thin || 1) * (0.4 + p.life / p.max); if (dead) { this.group.remove(p.mesh); p.mesh.material.dispose(); } }
      else if (p.kind === 'fx') { const k = 1 - p.life / p.max; p.mesh.scale.setScalar(p.s0 + (p.s1 - p.s0) * k); p.mesh.material.opacity = 0.95 * (1 - k); if (dead) { this.group.remove(p.mesh); p.mesh.material.dispose(); } }
      else if (p.kind === 'puff') { const k = 1 - p.life / p.max; p.mesh.position.y += p.vy * dt; p.mesh.scale.setScalar(0.4 + p.s * k); p.mesh.material.opacity = 0.45 * (1 - k); if (dead) { this.group.remove(p.mesh); p.mesh.material.dispose(); } }
      if (dead) this.list.splice(i, 1);
    }
    let L = null; try { L = this.c.light ? this.c.light() : null; } catch { } this.glow.update(dt, null); this.smoke.update(dt, L);
    if (this.list.length > 600) for (const p of this.list.splice(0, this.list.length - 600)) if (p.mesh) this.group.remove(p.mesh);
  }
  clear() { for (const p of this.list) if (p.mesh) this.group.remove(p.mesh); this.list = []; this.glow.clear(); this.smoke.clear(); }
}
