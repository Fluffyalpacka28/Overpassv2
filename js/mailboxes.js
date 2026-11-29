import * as THREE from 'three';

// Mailboxes on posts at the end of house driveways (World Drive). Each house in a map tile gets one at the kerb of the nearest
// street, facing the road. Hit one (car or gunfire) and it bursts: the box flies off, the post snaps, and a cloud of white letters
// and envelopes flutters down (camera-facing paper billboards that flip as they fall).
const TILE = 400;            // must match world.js
const CELL = 24;             // world.js road-cell size
const HOUSE = new Set(['house', 'detached', 'semidetached_house', 'bungalow', 'terrace', 'cabin', 'farm', 'villa', 'static_caravan']);
const STREETS = new Set(['residential', 'unclassified', 'living_street', 'tertiary', 'secondary', 'service', 'road']);
const TINTS = [0x2a2c30, 0x2a2c30, 0x9aa2ab, 0xe8e6e0, 0x1f3a6b, 0x2f5a35, 0x7a2a22, 0x9aa2ab];
const MAX_PAPER = 420, MAX_DEBRIS = 14, HIT_R = 0.45, CAR_R = 1.25;

let SH = null;
function shared() {
  if (SH) return SH;
  const post = new THREE.BoxGeometry(0.11, 1.05, 0.11); post.translate(0, 0.525, 0);
  const plank = new THREE.BoxGeometry(0.2, 0.04, 0.44); plank.translate(0, 1.07, 0);
  const pg = mergeSimple([post, plank]);
  // a classic rounded-top box, 0.5 m long, its door end toward the road (+z)
  const base = new THREE.BoxGeometry(0.26, 0.15, 0.52); base.translate(0, 1.165, 0);
  const top = new THREE.CylinderGeometry(0.13, 0.13, 0.52, 14, 1, false, -Math.PI / 2, Math.PI); top.rotateX(Math.PI / 2); top.translate(0, 1.24, 0);
  const door = new THREE.BoxGeometry(0.22, 0.2, 0.012); door.translate(0, 1.2, 0.262);
  const bg = mergeSimple([base, top, door]);
  const pole = new THREE.BoxGeometry(0.015, 0.2, 0.015); pole.translate(0.142, 1.24, -0.08);
  const flag = new THREE.BoxGeometry(0.012, 0.07, 0.13); flag.translate(0.142, 1.33, -0.03);
  const fg = mergeSimple([pole, flag]);
  // paper: envelopes and folded letters
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64; const x = cv.getContext('2d');
  x.fillStyle = '#fbfaf6'; x.fillRect(0, 0, 64, 64); x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = 2; x.beginPath(); x.moveTo(1, 1); x.lineTo(32, 30); x.lineTo(63, 1); x.stroke();
  x.fillStyle = '#d23a2a'; x.fillRect(48, 40, 11, 13); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(16, 42, 24, 3); x.fillRect(16, 49, 18, 3);
  x.fillStyle = '#ffffff'; x.fillRect(66, 0, 62, 64); x.fillStyle = 'rgba(40,60,120,.3)'; for (let i = 0; i < 7; i++) x.fillRect(72, 8 + i * 7.5, 30 + ((i * 17) % 20), 2);
  x.strokeStyle = 'rgba(0,0,0,.12)'; x.strokeRect(65, 0.5, 62, 63);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 2;
  const paperGeo = new THREE.PlaneGeometry(1, 1);
  const uvA = paperGeo.attributes.uv; // instances pick a half of the atlas through a per-instance attribute
  SH = {
    pg, bg, fg, paperGeo, uvA,
    postMat: new THREE.MeshStandardMaterial({ color: 0x6e5238, roughness: 0.9 }),
    boxMat: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45, metalness: 0.35 }),
    flagMat: new THREE.MeshStandardMaterial({ color: 0xd8261c, roughness: 0.5, emissive: 0x220000 }),
    paperMat: new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, color: 0xe9e9e9, transparent: true, alphaTest: 0.05 }),
  };
  SH.paperMat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aKind;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = vec2(uv.x * 0.5 + aKind * 0.5, uv.y);');
  };
  return SH;
}
function mergeSimple(geos) {
  const pos = [], nor = [], idx = []; let off = 0;
  for (const g of geos) { const gi = g.index ? g : g.toNonIndexed(); const p = gi.attributes.position.array, n = gi.attributes.normal.array; for (let i = 0; i < p.length; i++) { pos.push(p[i]); nor.push(n[i]); } if (gi.index) for (const v of gi.index.array) idx.push(v + off); off += p.length / 3; g.dispose(); }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); if (idx.length) out.setIndex(idx); out.computeBoundingSphere(); return out;
}
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

export class Mailboxes {
  constructor(scene, world) {
    this.scene = scene; this.world = world; this.tiles = new Map(); this.grid = new Map(); this.enabled = true;
    this.onSmash = null; this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._s = new THREE.Vector3(); this._p = new THREE.Vector3(); this._e = new THREE.Euler();
    this.papers = []; this.debris = []; this.paperMesh = null;
  }
  // ---- placing them ----
  nearestStreet(x, z) {
    let best = null; const ci = Math.floor(x / CELL), cj = Math.floor(z / CELL);
    for (let i = ci - 2; i <= ci + 2; i++) for (let j = cj - 2; j <= cj + 2; j++) for (const s of (this.world.roadCells.get(i + ',' + j) || [])) {
      if (s.walk || s.bridge || !STREETS.has(s.type)) continue;
      const dx = s.x1 - s.x0, dz = s.z1 - s.z0, l2 = dx * dx + dz * dz || 1, u = Math.max(0, Math.min(1, ((x - s.x0) * dx + (z - s.z0) * dz) / l2)), px = s.x0 + dx * u, pz = s.z0 + dz * u, d = Math.hypot(px - x, pz - z);
      if (!best || d < best.d) best = { d, px, pz, seg: s };
    }
    return best;
  }
  addTile(t, ways) {
    this.removeTile(t); if (!this.enabled || !ways) return;
    const W = this.world, x0 = t.i * TILE, z0 = t.j * TILE, spots = [];
    for (const w of ways) {
      const tg = w.tags; if (!tg || !tg.building || !w.geom || w.geom.length < 4) continue;
      if (tg.shop || tg.amenity || tg.office || tg.tourism) continue;
      const pts = w.geom.map(([la, lo]) => W.proj(la, lo)); pts.pop();
      let a = 0, cx = 0, cz = 0; for (let i = 0; i < pts.length; i++) { const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length]; a += ax * bz - bx * az; cx += ax; cz += az; }
      a = Math.abs(a) / 2; cx /= pts.length; cz /= pts.length;
      const lv = +(tg['building:levels'] || 0);
      const house = HOUSE.has(tg.building) || (tg.building === 'yes' && a > 45 && a < 230 && (!lv || lv <= 2));
      if (!house || cx < x0 || cx >= x0 + TILE || cz < z0 || cz >= z0 + TILE) continue;
      const r = this.nearestStreet(cx, cz); if (!r || r.d > 45 || r.d < r.seg.hw + 3) continue;
      const nx = (cx - r.px) / r.d, nz = (cz - r.pz) / r.d, off = r.seg.hw + 1.25;
      // a little along the frontage so it's beside the driveway, not dead centre
      const ex = (r.seg.x1 - r.seg.x0), ez = (r.seg.z1 - r.seg.z0), el = Math.hypot(ex, ez) || 1, sl = (hash(cx, cz) - 0.5) * 5;
      const x = r.px + nx * off + ex / el * sl, z = r.pz + nz * off + ez / el * sl;
      if (W.onRoad(x, z, 0.3) || W.inWater(x, z)) continue;
      if (spots.some(s => Math.abs(s.x - x) < 5 && Math.abs(s.z - z) < 5)) continue;
      spots.push({ x, z, yaw: Math.atan2(-nx, -nz), y: W.elev.at(x, z), tint: TINTS[Math.floor(hash(cz, cx) * TINTS.length)], dead: false });
      if (spots.length >= 260) break;
    }
    if (!spots.length) return;
    const S = shared(), n = spots.length;
    const mk = (geo, mat) => { const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = true; m.receiveShadow = true; m.name = 'mailboxes'; W.group.add(m); return m; };
    const rec = { spots, post: mk(S.pg, S.postMat), box: mk(S.bg, S.boxMat), flag: mk(S.fg, S.flagMat), key: t.key }, c = new THREE.Color();
    spots.forEach((s, i) => { s.rec = rec; s.i = i; this.place(rec, i); rec.box.setColorAt(i, c.setHex(s.tint)); const k = Math.floor(s.x / CELL) + ',' + Math.floor(s.z / CELL); let L = this.grid.get(k); if (!L) this.grid.set(k, L = []); L.push(s); });
    for (const m of [rec.post, rec.box, rec.flag]) { m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); }
    rec.box.instanceColor.needsUpdate = true;
    this.tiles.set(t.key, rec);
  }
  place(rec, i) {
    const s = rec.spots[i]; this._q.setFromAxisAngle(this._p.set(0, 1, 0), s.yaw); this._s.setScalar(s.dead ? 0 : 1);
    this._m.compose(this._p.set(s.x, s.y, s.z), this._q, this._s);
    rec.post.setMatrixAt(i, this._m); rec.box.setMatrixAt(i, this._m); rec.flag.setMatrixAt(i, this._m);
  }
  removeTile(t) {
    const rec = this.tiles.get(t.key); if (!rec) return;
    for (const m of [rec.post, rec.box, rec.flag]) { this.world.group.remove(m); m.dispose(); }
    for (const s of rec.spots) { const k = Math.floor(s.x / CELL) + ',' + Math.floor(s.z / CELL), L = this.grid.get(k); if (L) { const j = L.indexOf(s); if (j >= 0) L.splice(j, 1); if (!L.length) this.grid.delete(k); } }
    this.tiles.delete(t.key);
  }
  near(x, z, r, fn) {
    const ci = Math.floor(x / CELL), cj = Math.floor(z / CELL);
    for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) { const L = this.grid.get(i + ',' + j); if (!L) continue; for (const s of L) if (!s.dead && Math.abs(s.x - x) < r && Math.abs(s.z - z) < r && Math.hypot(s.x - x, s.z - z) < r) { if (fn(s)) return s; } }
    return null;
  }
  // a bullet or rocket at (x, y, z): true when it hit a mailbox (which bursts)
  shoot(x, y, z, vx = 0, vz = 0) {
    const s = this.near(x, z, 0.75, s => y > s.y - 0.1 && y < s.y + 1.45); if (!s) return false;
    this.smash(s, vx, vz, 'shot'); return true;
  }
  smash(s, vx, vz, by) {
    if (s.dead) return; s.dead = true; const rec = s.rec; this.place(rec, s.i); for (const m of [rec.post, rec.box, rec.flag]) m.instanceMatrix.needsUpdate = true;
    const sp = Math.hypot(vx, vz), S = shared(), c = new THREE.Color(s.tint);
    // the box flies off, the post cartwheels after it
    const parts = [[S.bg, new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, metalness: 0.35 }), 1], [S.fg, S.flagMat, 0], [S.pg, S.postMat, 0]];
    const g = new THREE.Group(); g.position.set(s.x, s.y, s.z); g.rotation.y = s.yaw;
    const box = new THREE.Group(); box.add(new THREE.Mesh(parts[0][0], parts[0][1]), new THREE.Mesh(parts[1][0], parts[1][1])); box.position.set(0, -1.15, 0);
    const bw = new THREE.Group(); bw.position.set(s.x, s.y + 1.15, s.z); bw.rotation.y = s.yaw; bw.add(box); this.scene.add(bw);
    const post = new THREE.Mesh(S.pg, S.postMat); post.position.set(s.x, s.y, s.z); post.rotation.y = s.yaw; this.scene.add(post);
    const kick = Math.min(1.6, 0.5 + sp / 18);
    this.debris.push({ o: bw, mat: parts[0][1], vx: vx * 0.9 * kick + (Math.random() - 0.5) * 2, vy: 4 + Math.random() * 3 + sp * 0.12, vz: vz * 0.9 * kick + (Math.random() - 0.5) * 2, wx: (Math.random() - 0.5) * 14, wy: (Math.random() - 0.5) * 10, wz: (Math.random() - 0.5) * 14, life: 5, r: 0.15 });
    this.debris.push({ o: post, vx: vx * 0.5 + (Math.random() - 0.5), vy: 2 + Math.random() * 2, vz: vz * 0.5 + (Math.random() - 0.5), wx: (Math.random() - 0.5) * 8, wy: 0, wz: (Math.random() - 0.5) * 8, life: 5, r: 0.05 });
    while (this.debris.length > MAX_DEBRIS) this.dropDebris(this.debris.shift());
    // the mail
    const n = 34 + Math.floor(Math.random() * 18);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, u = Math.random() * 2 - 1, k = 2.5 + Math.random() * 5;
      this.addPaper(s.x, s.y + 1.2, s.z, Math.cos(a) * Math.sqrt(1 - u * u) * k + vx * 0.45, Math.abs(u) * k * 0.8 + 3 + Math.random() * 3, Math.sin(a) * Math.sqrt(1 - u * u) * k + vz * 0.45);
    }
    try { this.onSmash && this.onSmash(s, sp, by); } catch { }
  }
  dropDebris(d) { this.scene.remove(d.o); if (d.mat) d.mat.dispose(); }
  addPaper(x, y, z, vx, vy, vz) {
    if (!this.paperMesh) {
      const S = shared(), geo = S.paperGeo.clone(), kind = new Float32Array(MAX_PAPER); for (let i = 0; i < MAX_PAPER; i++) kind[i] = i % 3 === 0 ? 1 : 0;
      geo.setAttribute('aKind', new THREE.InstancedBufferAttribute(kind, 1));
      const m = new THREE.InstancedMesh(geo, S.paperMat, MAX_PAPER); m.frustumCulled = false; m.count = 0; m.name = 'mailPaper'; this.scene.add(m); this.paperMesh = m;
    }
    if (this.papers.length >= MAX_PAPER) this.papers.shift();
    const big = Math.random() < 0.35;
    this.papers.push({ x, y, z, vx, vy, vz, life: 7 + Math.random() * 4, spin: Math.random() * 6.28, ws: (Math.random() - 0.5) * 7, fl: Math.random() * 6.28, fs: 5 + Math.random() * 7, w: big ? 0.3 : 0.24, h: big ? 0.21 : 0.15, ground: false, sway: Math.random() * 6.28 });
  }
  clear() {
    for (const d of this.debris) this.dropDebris(d); this.debris = []; this.papers = []; if (this.paperMesh) this.paperMesh.count = 0;
  }
  // car: { x, z, y, vx, vz, speed }; returns the mailboxes it flattened this frame
  update(dt, car, on, camera) {
    let hits = null;
    if (on && car && dt > 0 && Math.abs(car.speed || 0) > 1.5 && !car.air) {
      const y = car.y || 0;
      this.near(car.x, car.z, CAR_R + HIT_R, s => { if (Math.abs(y - s.y) < 1.6) (hits || (hits = [])).push(s); return false; });
      if (hits) for (const s of hits) this.smash(s, car.vx || 0, car.vz || 0, 'car');
    }
    // debris
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i]; d.life -= dt; const o = d.o;
      if (d.life <= 0) { this.dropDebris(d); this.debris.splice(i, 1); continue; }
      const gy = this.world.heightAt(o.position.x, o.position.z);
      d.vy -= 9.8 * dt; o.position.x += d.vx * dt; o.position.y += d.vy * dt; o.position.z += d.vz * dt;
      o.rotation.x += d.wx * dt; o.rotation.y += d.wy * dt; o.rotation.z += d.wz * dt;
      if (o.position.y < gy + d.r) { o.position.y = gy + d.r; if (d.vy < -1.5) { d.vy = -d.vy * 0.3; } else d.vy = 0; d.vx *= 0.6; d.vz *= 0.6; d.wx *= 0.5; d.wy *= 0.5; d.wz *= 0.5; }
      if (d.life < 0.6) o.scale.setScalar(Math.max(0.01, d.life / 0.6));
    }
    // paper billboards: face the camera, flip (squash x) and swing as they flutter down
    const m = this.paperMesh; if (!m) return hits;
    if (!this.papers.length) { m.count = 0; return hits; }
    const cq = camera ? camera.quaternion : new THREE.Quaternion(), rz = new THREE.Quaternion(), Z = this._p.set(0, 0, 1), sc = this._s, pos = new THREE.Vector3();
    let n = 0;
    for (let i = this.papers.length - 1; i >= 0; i--) {
      const p = this.papers[i]; p.life -= dt; if (p.life <= 0) { this.papers.splice(i, 1); continue; }
      if (!p.ground) {
        const dr = Math.exp(-dt * 2.2); p.vx *= dr; p.vz *= dr; p.sway += dt * 2.2;
        p.vy = Math.max(p.vy - 9.8 * dt, -1.1 - Math.sin(p.fl) * 0.3); if (p.vy < 0) p.vy *= Math.exp(-dt * 1.2);
        p.x += (p.vx + Math.sin(p.sway) * 0.9) * dt; p.y += p.vy * dt; p.z += (p.vz + Math.cos(p.sway * 0.8) * 0.9) * dt;
        p.spin += p.ws * dt; p.fl += p.fs * dt;
        const gy = this.world.heightAt(p.x, p.z) + 0.03; if (p.y < gy) { p.y = gy; p.ground = true; p.life = Math.min(p.life, 3.5); }
      }
      const fade = Math.min(1, p.life / 0.8), flip = p.ground ? 0.35 : 0.25 + 0.75 * Math.abs(Math.cos(p.fl));
      rz.setFromAxisAngle(Z, p.spin); this._q.copy(cq).multiply(rz);
      sc.set(p.w * flip * fade, p.h * fade, 1); this._m.compose(pos.set(p.x, p.y, p.z), this._q, sc); m.setMatrixAt(n++, this._m);
    }
    m.count = n; m.instanceMatrix.needsUpdate = true;
    return hits;
  }
}
