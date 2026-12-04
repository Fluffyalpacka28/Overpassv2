import * as THREE from 'three';

// Windmills and wind turbines (World Drive). Real ones come from OpenStreetMap (power=generator + wind, man_made=windmill);
// open countryside also gets the odd one scattered in (Settings). Each has a solid 3D base you can crash into, 100 HP with a
// floating health bar, and flat cut-out "billboard" blades turning at the top, all facing into the same wind. Knock one down
// (crash or gunfire) and it topples over with a crash.
const TILE = 400, CELL = 24, HP = 100;
const WIND_YAW = 0.75;                // where the wind blows FROM (radians, 0 = +z), the same for every rotor
const PTS = { turbine: 500, mill: 300 };
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

let SH = null;
function rotorTex(kind) {
  const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), m = N / 2;
  x.translate(m, m);
  if (kind === 'turbine') {
    for (let i = 0; i < 3; i++) {
      x.save(); x.rotate(i * Math.PI * 2 / 3);
      const g = x.createLinearGradient(-14, 0, 14, 0); g.addColorStop(0, '#d9dde0'); g.addColorStop(0.5, '#ffffff'); g.addColorStop(1, '#c4c9cd');
      x.fillStyle = g; x.beginPath(); x.moveTo(-9, -10); x.quadraticCurveTo(-17, -90, -6, -250); x.lineTo(-1, -254); x.quadraticCurveTo(10, -120, 9, -10); x.closePath(); x.fill();
      x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 1.5; x.stroke();
      x.fillStyle = '#c8322a'; x.beginPath(); x.moveTo(-6.4, -228); x.lineTo(-6, -250); x.lineTo(-1, -254); x.lineTo(0.5, -230); x.closePath(); x.fill(); // red tip
      x.restore();
    }
    x.fillStyle = '#eef0f2'; x.beginPath(); x.arc(0, 0, 16, 0, 6.29); x.fill(); x.strokeStyle = 'rgba(0,0,0,.3)'; x.stroke();
  } else {
    // four lattice sails on a wooden cross
    for (let i = 0; i < 4; i++) {
      x.save(); x.rotate(i * Math.PI / 2);
      x.fillStyle = '#5a3c22'; x.fillRect(-6, -250, 12, 250);                              // stock
      x.fillStyle = 'rgba(238,230,210,.92)'; x.fillRect(8, -246, 62, 190);                    // canvas sail
      x.strokeStyle = '#4a3220'; x.lineWidth = 4; x.strokeRect(8, -246, 62, 190);
      x.lineWidth = 2.5; for (let k = 1; k < 10; k++) { x.beginPath(); x.moveTo(8, -246 + k * 19); x.lineTo(70, -246 + k * 19); x.stroke(); }
      x.beginPath(); x.moveTo(39, -246); x.lineTo(39, -56); x.stroke();
      x.restore();
    }
    x.fillStyle = '#3a2716'; x.beginPath(); x.arc(0, 0, 18, 0, 6.29); x.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function shared() {
  if (SH) return SH;
  // wind turbine, hub height 1 (scaled per turbine): tapered tower, nacelle, nose cone
  const tower = new THREE.CylinderGeometry(0.016, 0.028, 1, 16, 1); tower.translate(0, 0.5, 0);
  const nac = new THREE.BoxGeometry(0.045, 0.045, 0.13); nac.translate(0, 1.0, -0.02);
  const nose = new THREE.SphereGeometry(0.028, 14, 8); nose.scale(1, 1, 1.5); nose.rotateX(Math.PI / 2); nose.translate(0, 1.0, 0.06);
  // traditional tower mill, 1 unit = 1 m: octagonal tapered body, a cap, a door and a little gallery
  const body = new THREE.CylinderGeometry(2.7, 4.3, 12, 8, 1); body.translate(0, 6, 0);
  const cap = new THREE.ConeGeometry(3.2, 3.6, 8); cap.translate(0, 13.8, 0);
  const capBase = new THREE.CylinderGeometry(3.2, 3.0, 0.8, 8); capBase.translate(0, 12.2, 0);
  const gallery = new THREE.CylinderGeometry(4.6, 4.6, 0.25, 16); gallery.translate(0, 4.4, 0);
  const door = new THREE.BoxGeometry(1.2, 2.2, 0.2); door.translate(0, 1.1, 4.25);
  const shaft = new THREE.CylinderGeometry(0.35, 0.35, 2.6, 8); shaft.rotateX(Math.PI / 2); shaft.translate(0, 12.6, 2.6);
  SH = {
    tower, nac, nose, body, cap, capBase, gallery, door, shaft,
    plane: new THREE.PlaneGeometry(1, 1),
    white: new THREE.MeshStandardMaterial({ color: 0xf2f3f4, roughness: 0.55, metalness: 0.1 }),
    beacon: new THREE.MeshBasicMaterial({ color: 0xff2a1a, toneMapped: false }),
    millBody: [0xefe9dc, 0x8a4a35, 0x6b6e70, 0xd9cfb8].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 })),
    millCap: new THREE.MeshStandardMaterial({ color: 0x4a3a2c, roughness: 0.85 }),
    wood: new THREE.MeshStandardMaterial({ color: 0x5a3c22, roughness: 0.9 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x2a1d14, roughness: 0.9 }),
    rotorT: new THREE.MeshLambertMaterial({ map: rotorTex('turbine'), alphaTest: 0.45, side: THREE.DoubleSide }),
    rotorM: new THREE.MeshLambertMaterial({ map: rotorTex('mill'), alphaTest: 0.45, side: THREE.DoubleSide }),
  };
  SH.beaconGeo = new THREE.SphereGeometry(0.6, 8, 6);
  return SH;
}

export class Windmills {
  constructor(scene, world) {
    this.scene = scene; this.world = world; this.tiles = new Map(); this.grid = new Map(); this.list = [];
    this.mode = 'all'; this.dead = new Set(); this.t = 0; this.onHit = null; this.onDown = null; this.onLand = null;
    this._v = new THREE.Vector3();
  }
  // ---- placing them ----
  addTile(t, ways) {
    this.removeTile(t); if (this.mode === 'off' || !ways) return;
    const W = this.world, x0 = t.i * TILE, z0 = t.j * TILE, spots = [];
    const ok = (x, z, r) => x >= x0 && x < x0 + TILE && z >= z0 && z < z0 + TILE && !W.onRoad(x, z, r) && !W.inWater(x, z) && !(W.inBuilding && W.inBuilding(x, z)) && !spots.some(s => Math.hypot(s.x - x, s.z - z) < 60);
    for (const [la, lo, kind, hub, rd] of (ways.winds || [])) {
      const [x, z] = W.proj(la, lo); if (x < x0 || x >= x0 + TILE || z < z0 || z >= z0 + TILE) continue;
      if (spots.some(s => Math.hypot(s.x - x, s.z - z) < 8)) continue;
      spots.push({ x, z, kind, hub, rd, real: true });
    }
    if (this.mode === 'all' && !spots.length) {
      // scattered ones out in open country: tiles with no buildings and hardly any road
      let bld = 0, rd = 0; for (const w of ways) { const tg = w.tags || {}; if (tg.building) bld++; else if (tg.highway) rd++; }
      const h = hash(t.i * 1.37, t.j * 2.11);
      if (!bld && rd < 8 && h < 0.13) {
        if (h < 0.05) { // an old tower mill
          for (let k = 0; k < 8; k++) { const x = x0 + 60 + hash(t.i + k, t.j) * 280, z = z0 + 60 + hash(t.j + k, t.i) * 280; if (ok(x, z, 14)) { spots.push({ x, z, kind: 'mill' }); break; } }
        } else { // a short row of turbines along a ridge line
          const a = hash(t.j, t.i * 3) * Math.PI, n = 2 + Math.floor(hash(t.i * 5, t.j) * 2), cx = x0 + TILE / 2, cz = z0 + TILE / 2;
          for (let k = 0; k < n; k++) { const u = (k - (n - 1) / 2) * 150, x = cx + Math.cos(a) * u, z = cz + Math.sin(a) * u; if (ok(x, z, 30)) spots.push({ x, z, kind: 'turbine' }); }
        }
      }
    }
    if (!spots.length) return;
    const rec = { list: [] };
    for (const s of spots) { const m = this.build(s); if (m) { rec.list.push(m); this.list.push(m); this.gridAdd(m); } }
    this.tiles.set(t.key, rec);
  }
  build(s) {
    const S = shared(), W = this.world, y = W.elev.at(s.x, s.z), key = Math.round(s.x) + ',' + Math.round(s.z);
    const root = new THREE.Group(); root.position.set(s.x, y, s.z); root.rotation.y = WIND_YAW; // +z faces into the wind
    const body = new THREE.Group(); root.add(body); // body tips over when knocked down
    const m = { x: s.x, y, z: s.z, kind: s.kind, key, root, body, hp: HP, dead: false, ang: 0, spin: hash(s.x, s.z) * 6.28, real: !!s.real };
    if (s.kind === 'turbine') {
      const hub = Math.max(30, Math.min(140, s.hub || 62 + hash(s.z, s.x) * 22)), rd = Math.max(20, Math.min(170, s.rd || hub * 0.95));
      const t = new THREE.Mesh(S.tower, S.white); t.scale.setScalar(hub); t.castShadow = true;
      for (const g of [S.nac, S.nose]) { const n = new THREE.Mesh(g, S.white); n.scale.setScalar(hub); n.castShadow = true; body.add(n); }
      body.add(t);
      const b = new THREE.Mesh(S.beaconGeo, S.beacon); b.position.set(0, hub * 1.03 + 0.6, -hub * 0.05); body.add(b); m.beacon = b;
      const r = new THREE.Mesh(S.plane, S.rotorT); r.scale.set(rd, rd, 1); r.position.set(0, hub, hub * 0.085); body.add(r);
      m.rotor = r; m.rate = 1.2 + hash(s.x * 2, s.z) * 0.5; m.R = hub * 0.028 + 0.6; m.top = hub + rd / 2; m.hub = hub; m.barY = Math.min(16, hub * 0.25);
    } else {
      const bm = S.millBody[Math.floor(hash(s.z * 3, s.x) * S.millBody.length)];
      for (const [g, mat] of [[S.body, bm], [S.cap, S.millCap], [S.capBase, S.millCap], [S.gallery, S.wood], [S.door, S.dark], [S.shaft, S.wood]]) { const n = new THREE.Mesh(g, mat); n.castShadow = true; n.receiveShadow = true; body.add(n); }
      const r = new THREE.Mesh(S.plane, S.rotorM); r.scale.set(22, 22, 1); r.position.set(0, 12.6, 3.95); body.add(r);
      m.rotor = r; m.rate = 0.55 + hash(s.x * 2, s.z) * 0.3; m.R = 4.1; m.top = 24; m.hub = 12.6; m.barY = 17;
    }
    if (this.dead.has(key)) { m.dead = true; m.hp = 0; m.ang = Math.PI / 2 - 0.04; m.fall = 2; m.fallYaw = hash(s.x, s.z * 7) * 6.28; this.pose(m); m.root.updateMatrixWorld(true); this.flatten(m); }
    this.world.group.add(root);
    return m;
  }
  gridAdd(m) { const k = Math.floor(m.x / CELL) + ',' + Math.floor(m.z / CELL); let L = this.grid.get(k); if (!L) this.grid.set(k, L = []); L.push(m); }
  removeTile(t) {
    const rec = this.tiles.get(t.key); if (!rec) return;
    for (const m of rec.list) {
      this.world.group.remove(m.root); if (m.flatRotor) this.world.group.remove(m.flatRotor); if (m.bar) { this.scene.remove(m.bar); m.bar.material.map.dispose(); m.bar.material.dispose(); }
      const i = this.list.indexOf(m); if (i >= 0) this.list.splice(i, 1);
      const k = Math.floor(m.x / CELL) + ',' + Math.floor(m.z / CELL), L = this.grid.get(k); if (L) { const j = L.indexOf(m); if (j >= 0) L.splice(j, 1); if (!L.length) this.grid.delete(k); }
    }
    this.tiles.delete(t.key);
  }
  near(x, z, r) {
    const out = [], ci = Math.floor(x / CELL), cj = Math.floor(z / CELL), n = Math.ceil(r / CELL);
    for (let i = ci - n; i <= ci + n; i++) for (let j = cj - n; j <= cj + n; j++) { const L = this.grid.get(i + ',' + j); if (L) for (const m of L) if (Math.hypot(m.x - x, m.z - z) < r) out.push(m); }
    return out;
  }
  // ---- damage ----
  damage(m, dmg, dx, dz, by) {
    if (m.dead || dmg <= 0) return 0;
    m.hp = Math.max(0, m.hp - dmg); m.barT = 5; m.flash = 0.15;
    try { this.onHit && this.onHit(m, dmg, by); } catch { }
    if (m.hp > 0) return 0;
    m.dead = true; m.fall = 0; m.av = 0.12; m.ang = 0.03; this.dead.add(m.key);
    m.fallYaw = Math.atan2(dx || Math.random() - 0.5, dz || Math.random() - 0.5); // topples the way it was pushed
    try { this.onDown && this.onDown(m, by); } catch { }
    return PTS[m.kind] || 300;
  }
  // a bullet or rocket at (x, y, z): true when it hit a windmill's base (or the fallen hulk)
  shoot(x, y, z, w) {
    for (const m of this.near(x, z, 6)) {
      if (m.dead) continue;
      const h = m.kind === 'turbine' ? m.hub : 15, f = Math.max(0, Math.min(1, (y - m.y) / h)), r = m.kind === 'turbine' ? m.hub * (0.028 - 0.012 * f) : 4.3 - 1.6 * f;
      if (y < m.y - 0.5 || y > m.y + h || Math.hypot(x - m.x, z - m.z) > r + 0.35) continue;
      if (w) this.damage(m, w.dmg || 5, m.x - x, m.z - z, 'shot'); // (police bullets just thunk into it)
      return true;
    }
    return false;
  }
  // the car against the bases: pushes the car out, returns the impact speed (and dents the windmill)
  collide(car) {
    let hit = 0; const y = car.y || 0;
    for (const m of this.near(car.x, car.z, 8)) {
      if (m.dead || y > m.y + (m.kind === 'turbine' ? m.hub : 13)) continue;
      const R = (m.kind === 'turbine' ? m.hub * 0.028 : 4.3) + 1.1, dx = car.x - m.x, dz = car.z - m.z, d = Math.hypot(dx, dz);
      if (d > R || d < 0.01) continue;
      const nx = dx / d, nz = dz / d; car.x = m.x + nx * R; car.z = m.z + nz * R;
      const dot = (car.vx || 0) * nx + (car.vz || 0) * nz;
      if (dot < 0) {
        hit = Math.max(hit, -dot); car.vx -= 1.6 * dot * nx; car.vz -= 1.6 * dot * nz;
        if (-dot > 3) this.damage(m, Math.round(-dot * 2.2), -nx, -nz, 'car');
      }
    }
    return hit;
  }
  // once it's down, the blades lie flat on the ground where the hub hit instead of sticking up in the air
  flatten(m) {
    const r = m.rotor; if (!r || r.parent !== m.body) return;
    r.getWorldPosition(this._v); m.body.remove(r); const gy = this.world.heightAt(this._v.x, this._v.z);
    r.position.set(this._v.x, gy + 0.4, this._v.z); r.rotation.set(-Math.PI / 2, 0, m.spin); this.world.group.add(r); m.flatRotor = r;
  }
  pose(m) {
    m.root.rotation.set(0, 0, 0); m.root.updateMatrix();
    // tip the body about its base, toward fallYaw, without turning the root (which keeps the wind heading)
    const q = new THREE.Quaternion().setFromAxisAngle(this._v.set(Math.cos(m.fallYaw), 0, -Math.sin(m.fallYaw)), m.ang);
    const q0 = new THREE.Quaternion().setFromAxisAngle(this._v.set(0, 1, 0), WIND_YAW);
    m.root.quaternion.copy(q.multiply(q0));
  }
  // ---- per frame ----
  update(dt, camera, near) {
    this.t += dt; const blink = (this.t % 2) < 0.9;
    if (SH) SH.beacon.color.setHex(blink ? 0xff2a1a : 0x3a0806);
    for (const m of this.list) {
      if (!m.dead) {
        m.spin += dt * m.rate; m.rotor.rotation.z = m.spin;
        if (m.flash > 0) { m.flash -= dt; m.root.position.x = m.x + (Math.random() - 0.5) * 0.15; } else m.root.position.x = m.x;
      } else if (m.fall < 2) {
        // falling: a tipping pole, faster and faster until it slams into the ground
        m.ft = (m.ft || 0) + dt; m.spin += dt * m.rate * Math.max(0, 1 - m.ft * 0.3); m.rotor.rotation.z = m.spin;
        const L = Math.max(10, m.hub * 0.6); m.av += (1.5 * 9.8 / L) * Math.sin(Math.max(0.03, m.ang)) * dt; m.ang += m.av * dt;
        if (m.ang >= Math.PI / 2 - 0.04) {
          m.ang = Math.PI / 2 - 0.04; m.fall = 2;
          this.flatten(m);
          const d = m.hub * 0.8; try { this.onLand && this.onLand(m, m.x + Math.sin(m.fallYaw) * d, m.y, m.z + Math.cos(m.fallYaw) * d); } catch { }
        }
        this.pose(m);
      }
      // health bar while it's been hit recently
      if (m.barT > 0) {
        m.barT -= dt;
        if (!m.bar) this.makeBar(m);
        if (m.barHp !== m.hp) this.drawBar(m);
        m.bar.visible = m.barT > 0 && !m.dead; m.bar.position.set(m.x, m.y + m.barY, m.z);
      } else if (m.bar) m.bar.visible = false;
    }
  }
  makeBar(m) {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 56;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), depthTest: false, depthWrite: false, transparent: true, sizeAttenuation: false, toneMapped: false, fog: false }));
    s.scale.set(0.28, 0.062, 1); s.renderOrder = 999; m.bar = s; m.barCv = cv; this.scene.add(s);
  }
  drawBar(m) {
    const x = m.barCv.getContext('2d'), k = m.hp / HP; m.barHp = m.hp; x.clearRect(0, 0, 256, 56);
    x.font = '800 17px system-ui, Arial, sans-serif'; x.textAlign = 'center'; x.fillStyle = '#fff'; x.shadowColor = 'rgba(0,0,0,.85)'; x.shadowBlur = 5;
    x.fillText((m.kind === 'turbine' ? 'WIND TURBINE' : 'WINDMILL') + ' · ' + Math.ceil(m.hp), 128, 19); x.shadowBlur = 0;
    x.fillStyle = 'rgba(10,12,18,.85)'; x.beginPath(); x.roundRect(14, 28, 228, 20, 7); x.fill();
    x.fillStyle = k > 0.5 ? '#5fd36a' : k > 0.25 ? '#f2c21b' : '#ff4a3a'; x.beginPath(); x.roundRect(17, 31, Math.max(0.01, 222 * k), 14, 5); x.fill();
    m.bar.material.map.needsUpdate = true;
  }
  clear() { for (const t of [...this.tiles.keys()]) this.removeTile({ key: t }); }
}
