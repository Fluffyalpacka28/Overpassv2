import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { buildCarrier } from './x9models.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FedForces } from './fedforces.js';

// World Drive's main objective: the Intergalactic Federation Force has parked a hovering aircraft carrier over the city hall of
// every town. Drive into a town and its carrier is there; shoot it down and it falls burning onto the town and stays there as a
// smoking wreck. Every town you free goes in the Liberation Log (saved on this device; Settings can wipe it).
//   - which town you're in comes from the scrapbook's Nominatim lookup
//   - its city hall: the OpenStreetMap amenity=townhall nearest the town's centre (the town centre itself when there isn't one)
const KEY = 'osm.federation.v1';
const MODEL = new URL('../models/federation_carrier.glb', import.meta.url).href;
const LOGO_URL = new URL('../icons/fed_logo.png', import.meta.url).href;
const LOGO = new Image(); LOGO.src = LOGO_URL;
const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
// the VALKYRIE X-9 (built in code, x9models.js): its parked fighters come out ~18 m long at x3, the carrier ~240 m bow to stern
export const SCALE = 3;
const HOVER = 110;           // metres from the ground to the carrier's middle (its keel clears 75 m)
export const MAX_HP = 2600;  // about a minute of machine gun, or 75 rockets
export const KILL_PTS = 5000;
// the weak spot: a glowing reactor core on top of the command island's mast (body units). One direct hit takes half the
// carrier's health, and each carrier only has one.
const WEAK = { x: 10.56, y: 24.4, z: -10.65, r: 10 };
const HB = { x: 17, y0: -5.6, y1: 6, z: 40 }; // hull box in model units (the island, radar and lift turbines stick out of it)
// shield generators: every carrier is wrapped in a blue energy bubble fed by 3-5 pylons planted round the town. Knock them all
// out and the bubble collapses; until then nothing touches the carrier. Which ones you've destroyed is saved per town.
const GEN_KEY = 'osm.fed.gens.v1';
export const GEN_HP = 420;   // a few seconds of machine gun, or 12 rockets
export const GEN_PTS = 750;
const SHIELD_R = 168;        // the bubble's radius round the carrier (it's squashed vertically so it sits on the town like a dome)
const SHIELD_Y = 0.7;
const ANIMATED = /^(MainRadarScanner|TurbineRotor_\d|PlasmaPlume_\d|DefenseTurret_\d)$/;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const flag = cc => cc && /^[a-z]{2}$/i.test(cc) ? String.fromCodePoint(...[...cc.toUpperCase()].map(c => 0x1F1E6 + c.charCodeAt(0) - 65)) : '';
const fmtDate = t => new Date(t).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });

// a carrier this size has to read from far away, so fog only takes part of it (k of the usual amount)
function thinFog(mat, k) {
  if (!mat) return mat;
  mat.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', THREE.ShaderChunk.fog_fragment.replace(/fogColor, fogFactor \)/g, `fogColor, fogFactor * ${k.toFixed(2)} )`)); };
  mat.customProgramCacheKey = () => 'thinfog' + k; return mat;
}
let TEMPLATE = null, CLIPS = [], LOADING = null;
// load once, then bake every part that doesn't move into one mesh per material (200 meshes -> about 30 draw calls)
function loadTemplate() {
  if (LOADING) return LOADING;
  LOADING = Promise.resolve().then(() => {
    const root = buildCarrier();
    root.traverse(o => { if (o.isMesh) { o.frustumCulled = true; thinFog(o.material, 0.4); } });
    TEMPLATE = root; CLIPS = []; let n = 0; root.traverse(o => { if (o.isMesh) n++; }); console.info('[federation] Valkyrie X-9 carrier ready,', n, 'meshes');
    return TEMPLATE;
  });
  return LOADING;
}

function puffTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  for (let i = 0; i < 9; i++) { const px = 20 + Math.random() * 24, py = 20 + Math.random() * 24, r = 12 + Math.random() * 14, g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }
  return new THREE.CanvasTexture(c);
}

export class Federation {
  constructor(scene, world, opts = {}) {
    this.scene = scene; this.world = world; this.o = opts; this.carriers = []; this.t = 0; this.pending = null; this.town = null; this.enabled = true;
    try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); this.list = Array.isArray(v) ? v : []; } catch { this.list = []; }
    try { const v = JSON.parse(localStorage.getItem(GEN_KEY) || '{}'); this.genDead = v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch { this.genDead = {}; }
    this.tex = puffTex(); this.puffs = [];
    this._v = new THREE.Vector3(); this._w = new THREE.Vector3(); this._q = new THREE.Quaternion();
    this.hud = null; this.hudT = 0;
    this.forces = new FedForces(scene, world, {
      boom: (x, y, z, s, big) => { try { this.o.boom && this.o.boom(x, y, z, s, big); } catch { } },
      shoot: (o, dir, kind, k) => { try { this.o.shoot && this.o.shoot(o, dir, kind, k, true); } catch { } },
      puff: (x, y, z, size, life, col, vy, fire) => this.puff(x, y, z, size, life, col, vy, fire),
      bubble: (x, y, z) => { try { this.o.bubble && this.o.bubble(x, y, z); } catch { } },
      onDown: u => { try { this.o.onUnitDown && this.o.onUnitDown(u); } catch { } },
    });
  }
  get count() { return this.list.length; }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.list)); } catch { } }
  saveGens() { try { localStorage.setItem(GEN_KEY, JSON.stringify(this.genDead)); } catch { } }
  isFree(key) { return this.list.some(e => e.key === key); }
  // wipe the Liberation Log: every town gets its carrier back
  resetProgress() {
    this.list = []; this.save(); this.genDead = {}; this.saveGens();
    for (const c of [...this.carriers]) this.remove(c);
    const t = this.town; this.town = null; if (t) this.setTown(t);
    this.render();
  }
  // the scrapbook tells us where we are
  setTown(here) {
    if (!this.enabled || !here || !here.name || !isFinite(here.lat) || !isFinite(here.lon)) return;
    const key = here.key || `${here.name}|${here.region}|${here.cc}`.toLowerCase();
    if (this.town && this.town.key === key) return;
    this.town = { ...here, key };
    // a town you've already freed stays free: no carrier (and no wreck) comes back
    if (this.isFree(key) || this.carriers.some(c => c.key === key) || this.pending === key) return;
    this.pending = key; const town = this.town;
    Promise.all([loadTemplate(), this.findHall(town)]).then(([, hall]) => {
      if (this.pending === key) this.pending = null;
      if (!this.town || this.town.key !== key || this.carriers.some(c => c.key === key)) return;
      this.spawn(town, hall);
    }).catch(e => { if (this.pending === key) this.pending = null; console.warn('[federation]', e); });
  }
  // open water (Great Lakes, the oceans, Europe's seas and big lakes): main.js finds a deep spot well away from any shore and names
  // the water; the carrier hovers over it and its shield pylons float on pontoons round it. Liberated per ~25 km stretch.
  setSea(sea) {
    if (!this.enabled || !sea || !isFinite(sea.lat)) return;
    const key = sea.key; if (this.isFree(key) || this.carriers.some(c => c.key === key) || this.pending === key) return;
    const town = { name: sea.name, region: sea.region || '', cc: sea.cc || '', lat: sea.lat, lon: sea.lon, key, sea: true };
    this.pending = key;
    loadTemplate().then(() => { if (this.pending === key) this.pending = null; if (this.carriers.some(c => c.key === key)) return; const c = this.spawn(town, { lat: sea.lat, lon: sea.lon, name: sea.name }); if (c) c.sea = true; })
      .catch(e => { if (this.pending === key) this.pending = null; console.warn('[federation]', e); });
  }
  async findHall(town) {
    const q = `[out:json][timeout:12];nwr["amenity"="townhall"](around:7000,${town.lat.toFixed(5)},${town.lon.toFixed(5)});out center tags 40;`;
    for (const url of OVERPASS) {
      try {
        const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 12000);
        const r = await fetch(url, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, signal: ac.signal });
        clearTimeout(tm); if (!r.ok) continue; const j = await r.json();
        const nm = String(town.name).toLowerCase(); let best = null, bs = 1e9;
        for (const el of j.elements || []) {
          const lat = el.lat ?? (el.center && el.center.lat), lon = el.lon ?? (el.center && el.center.lon); if (!isFinite(lat)) continue;
          const t = el.tags || {}, n = String(t.name || '').toLowerCase(), ty = String(t['townhall:type'] || '').toLowerCase();
          let s = Math.hypot(lat - town.lat, (lon - town.lon) * Math.cos(lat * Math.PI / 180)) * 111;
          if (/^(city|town|municipal|municipality|village|council)$/.test(ty)) s -= 3;
          if (/^(community|quarter|district|neighbourhood|suburb|borough|parish|county|state|region|province)$/.test(ty)) s += 2.5;
          if (/county hall|kreishaus|landratsamt|préfecture|prefecture|diputación|provincia|regional|landtag/i.test(n)) s += 1.5; // county / province offices aren't the town's
          if (nm && n.includes(nm)) s -= 2;
          if (/city hall|town hall|village hall|municipal|rathaus|hôtel de ville|hotel de ville|mairie|ayuntamiento|municipio|câmara|stadhuis|raadhuis|gemeentehuis|comune|municipio|palazzo comunale|municipalidad|guildhall|civic cent|council (house|offices)|town council|rådhus|raadhus|rådhuset|raatihuone|ratusz|urząd (miasta|gminy)|radnice|mestský úrad|városháza|polgármesteri|primăria|primaria|δημαρχείο|dimarcheio|ayuntamento|concello|ajuntament|câmara municipal|mairie|gemeindeamt|stadtverwaltung|bürgerhaus|ráðhús|kaupunginta|kommunehus|kommunhus/i.test(n)) s -= 1;
          if (s < bs) { bs = s; best = { lat, lon, name: t.name || 'City hall' }; }
        }
        return best || { lat: town.lat, lon: town.lon, name: 'Town centre' };
      } catch { }
    }
    return { lat: town.lat, lon: town.lon, name: 'Town centre' };
  }
  spawn(town, hall) {
    if (!TEMPLATE) return null;
    const [x, z] = this.world.proj(hall.lat, hall.lon), free = this.isFree(town.key);
    const outer = new THREE.Group(); outer.name = 'federationCarrier';
    const body = TEMPLATE.clone(true); body.scale.setScalar(SCALE); outer.add(body);
    const yaw = (hashStr(town.key) * 6.283) % 6.283;
    outer.position.set(x, this.ground(x, z) + HOVER, z); outer.rotation.y = yaw;
    const c = { key: town.key, town, hall, x, z, yaw, outer, body, hp: MAX_HP, state: free ? 'wreck' : 'alive', vy: 0, pitch: 0, roll: 0, gT: 0, fireT: 3, burst: 0, burstT: 0, rocketT: 6, boomT: 0, smokeT: 0, drift: Math.random() * 6.28, bar: null, barHp: -1, lat0: this.world.lat0 };
    c.turrets = []; body.traverse(o => { if (/^DefenseTurret_\d$/.test(o.name)) c.turrets.push(o); if (/^PlasmaPlume_\d$/.test(o.name)) (c.plumes || (c.plumes = [])).push(o); if (/^Lift_Rotor_\d$/.test(o.name)) (c.rotors || (c.rotors = [])).push(o); if (o.name === 'Rotating_Radar') c.radar = o; });
    c.sea = !!town.sea;
    if (!free) { this.makeCore(c); this.makeGens(c); }
    if (CLIPS.length) { c.mixer = new THREE.AnimationMixer(body); for (const clip of CLIPS) c.mixer.clipAction(clip).play(); c.mixer.update(Math.random() * 4); }
    if (free) this.makeWreck(c, true); else this.makeBar(c);
    this.scene.add(outer); this.carriers.push(c);
    // keep only the nearest few
    if (this.carriers.length > 3) { const far = this.carriers.filter(k => k !== c).sort((a, b) => this.distTo(b) - this.distTo(a))[0]; if (far) this.remove(far); }
    if (!free) try { this.o.onSpawn && this.o.onSpawn(c); } catch { }
    return c;
  }
  ground(x, z) { try { const g = this.world.heightAt(x, z); return isFinite(g) ? g : 0; } catch { return 0; } }
  distTo(c) { const p = this.o.me ? this.o.me() : null; return p ? Math.hypot(c.outer.position.x - p.x, c.outer.position.z - p.z) : 0; }
  remove(c) {
    const i = this.carriers.indexOf(c); if (i >= 0) this.carriers.splice(i, 1);
    this.removeGens(c); this.removeShield(c);
    this.scene.remove(c.outer); if (c.bar) { c.bar.material.map.dispose(); c.bar.material.dispose(); }
    if (c.mats) for (const m of c.mats) m.dispose();
    if (c.core) { c.core.coreMat.dispose(); c.core.cageMat.dispose(); c.core.glow.material.dispose(); }
    try { c.mixer && c.mixer.stopAllAction(); } catch { }
  }
  clear() { this.forces.clear(); for (const c of [...this.carriers]) this.remove(c); this.town = null; this.pending = null; for (const p of this.puffs) this.scene.remove(p.s); this.puffs = []; if (this.hud) this.hud.hidden = true; }

  // ---- the weak spot: a pulsing reactor core on a short pylon above the radar ----
  makeCore(c) {
    if (!this._coreGeo) {
      this._coreGeo = new THREE.SphereGeometry(1.25, 20, 14); this._pylonGeo = new THREE.CylinderGeometry(0.22, 0.4, 2.6, 10);
      this._cageGeo = new THREE.TorusGeometry(1.75, 0.13, 8, 28); this._pylonMat = new THREE.MeshStandardMaterial({ color: 0x2a2d33, metalness: 0.8, roughness: 0.4 });
      const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.22, 'rgba(255,120,60,.9)'); g.addColorStop(0.55, 'rgba(255,40,20,.35)'); g.addColorStop(1, 'rgba(255,0,0,0)');
      x.fillStyle = g; x.fillRect(0, 0, 64, 64); this._glowTex = new THREE.CanvasTexture(cv);
    }
    const k = new THREE.Group(); k.name = 'Weak_Core'; k.position.set(WEAK.x, WEAK.y, WEAK.z);
    const pylon = new THREE.Mesh(this._pylonGeo, this._pylonMat); pylon.position.y = -1.9; k.add(pylon);
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xff4a24, toneMapped: false, fog: false });
    const core = new THREE.Mesh(this._coreGeo, coreMat); k.add(core);
    const cageMat = new THREE.MeshBasicMaterial({ color: 0xffb02e, toneMapped: false, fog: false });
    const cage = new THREE.Group(); k.add(cage); [[Math.PI / 2, 0], [0, 0], [0, Math.PI / 2]].forEach(([rx, ry]) => { const r = new THREE.Mesh(this._cageGeo, cageMat); r.rotation.set(rx, ry, 0); cage.add(r); });
    const glowMat = new THREE.SpriteMaterial({ map: this._glowTex, color: 0xff5a2a, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false, fog: false });
    const glow = new THREE.Sprite(glowMat); glow.scale.setScalar(12); k.add(glow);
    c.body.add(k); c.core = { g: k, coreMat, cageMat, glow, cage };
  }
  coreGone(c) {
    if (!c.core) return; const q = c.core; q.coreMat.color.set(0x1a1412); q.cageMat.color.set(0x2a2522); q.glow.visible = false; q.cage.visible = false;
    q.dead = true;
  }

  // ---- shield generators round the town, and the bubble they hold up ----
  makeGens(c) {
    const h = hashStr(c.key + '#gens'), n = 3 + Math.floor(h * 3), dead = new Set(this.genDead[c.key] || []), base = hashStr(c.key + '#ang') * 6.283;
    c.gens = [];
    for (let i = 0; i < n; i++) {
      const j = hashStr(c.key + '#g' + i);
      let a = base + i * 6.283 / n + (j - 0.5) * (2.2 / n), r = 380 + j * 470, x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r;
      // a town's pylons stand on dry land (walk round the circle out of any lake); a carrier over open water is held up by
      // floating pylons on pontoons, so those walk round until they're on the water instead
      const want = !!c.sea; if (want) { r = 300 + j * 400; x = c.x + Math.sin(a) * r; z = c.z + Math.cos(a) * r; }
      for (let k = 0; k < 10 && this.wet(x, z) !== want; k++) { a += 0.35; r = (want ? 250 + ((j * 7 + k * 0.37) % 1) * 350 : 380 + ((j * 7 + k * 0.37) % 1) * 470); x = c.x + Math.sin(a) * r; z = c.z + Math.cos(a) * r; }
      const g = { isGen: true, c, i, x, z, hp: GEN_HP, dead: dead.has(i), gT: 0, snap: want ? 99 : 0, smokeT: 0, hitT: 0, float: want };
      [g.lat, g.lon] = this.world.unproj(x, z); g.lat0 = this.world.lat0;
      this.buildGen(g); c.gens.push(g);
      if (g.dead) this.genWreck(g, true);
    }
    if (c.gens.some(g => !g.dead)) this.makeShield(c);
  }
  wet(x, z) { try { return !!this.world.inWater(x, z); } catch { return false; } }
  genMats() {
    if (this._gm) return this._gm;
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(120,200,255,.85)'); gr.addColorStop(0.6, 'rgba(40,120,255,.3)'); gr.addColorStop(1, 'rgba(0,60,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    this._gm = {
      metal: thinFog(new THREE.MeshStandardMaterial({ color: 0x30353d, metalness: 0.75, roughness: 0.45 }), 0.6),
      dark: thinFog(new THREE.MeshStandardMaterial({ color: 0x15171a, metalness: 0.6, roughness: 0.7 }), 0.6),
      trim: new THREE.MeshBasicMaterial({ color: 0x3aa0ff, toneMapped: false }),
      glowTex: new THREE.CanvasTexture(cv),
      base: new THREE.CylinderGeometry(8.5, 10, 2.2, 8), deck: new THREE.CylinderGeometry(6, 7, 1.2, 8),
      leg: new THREE.BoxGeometry(1.4, 15, 1.4), mast: new THREE.CylinderGeometry(1.3, 2.2, 16, 8),
      crystal: new THREE.OctahedronGeometry(3.4, 0), ring: new THREE.TorusGeometry(5.2, 0.32, 8, 32), band: new THREE.TorusGeometry(7.2, 0.25, 6, 8),
      beam: new THREE.CylinderGeometry(0.9, 0.9, 1, 8, 1, true),
    };
    return this._gm;
  }
  buildGen(g) {
    const M = this.genMats(), o = new THREE.Group(); o.name = 'fedShieldGen';
    const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); o.add(m); return m; };
    add(M.base, M.dark, 0, 1.1, 0); add(M.deck, M.metal, 0, 2.8, 0);
    const band = add(M.band, M.trim, 0, 2.3, 0); band.rotation.x = Math.PI / 2;
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4, l = add(M.leg, M.metal, Math.sin(a) * 4.2, 9.5, Math.cos(a) * 4.2); l.rotation.set(Math.cos(a) * 0.26, 0, -Math.sin(a) * 0.26); }
    add(M.mast, M.metal, 0, 10, 0);
    if (g.float) { // pontoon ring and hazard-striped float collar so it sits on the water
      if (!M.pont) { M.pont = new THREE.TorusGeometry(10.5, 1.6, 10, 24); M.pontMat = thinFog(new THREE.MeshStandardMaterial({ color: 0xf2b21b, roughness: 0.6, metalness: 0.2 }), 0.6); M.skirt = new THREE.CylinderGeometry(10, 10, 1.6, 16); }
      const pr = add(M.pont, M.pontMat, 0, 0.9, 0); pr.rotation.x = Math.PI / 2; add(M.skirt, M.dark, 0, 0.3, 0);
    }
    g.crystalMat = new THREE.MeshBasicMaterial({ color: 0x7cc8ff, toneMapped: false });
    g.crystal = add(M.crystal, g.crystalMat, 0, 21.5, 0); g.crystal.scale.set(1, 1.6, 1);
    g.rings = [add(M.ring, M.trim, 0, 21.5, 0), add(M.ring, M.trim, 0, 21.5, 0)]; g.rings[1].scale.setScalar(0.8);
    g.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: M.glowTex, color: 0x6ab8ff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false, fog: false }));
    g.glow.scale.setScalar(22); g.glow.position.y = 21.5; o.add(g.glow);
    // the beam up to the carrier's belly
    g.beamMat = new THREE.MeshBasicMaterial({ color: 0x4aa8ff, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide });
    g.beam = new THREE.Mesh(M.beam, g.beamMat); g.beam.frustumCulled = false; this.scene.add(g.beam);
    g.o = o; o.position.set(g.x, this.ground(g.x, g.z), g.z); o.rotation.y = hashStr(g.c.key + g.i) * 6.28; this.scene.add(o);
  }
  genWreck(g, instant) {
    g.dead = true; g.hp = 0; g.crystal.visible = false; g.glow.visible = false; for (const r of g.rings) r.visible = false;
    g.beam.visible = false; g.o.rotation.z = 0.12; g.o.scale.y = 0.75;
    if (!g.wreckMat) { g.wreckMat = true; g.o.traverse(m => { if (m.isMesh) m.material = this._gm.dark; }); }
    if (!instant) {
      const p = g.o.position;
      try { this.o.boom && this.o.boom(p.x, p.y + 14, p.z, 14, true); } catch { }
      for (let i = 0; i < 6; i++) this.puff(p.x + (Math.random() - 0.5) * 12, p.y + 8 + Math.random() * 10, p.z + (Math.random() - 0.5) * 12, 12 + Math.random() * 10, 1 + Math.random() * 0.6, 0x7cc8ff, 5, true);
      for (let i = 0; i < 5; i++) this.puff(p.x, p.y + 10, p.z, 18 + Math.random() * 12, 6 + Math.random() * 3, 0x2c2a28, 6, false);
    }
  }
  removeGens(c) {
    for (const g of c.gens || []) { this.scene.remove(g.o); this.scene.remove(g.beam); g.beamMat.dispose(); g.crystalMat.dispose(); g.glow.material.dispose(); if (g.bar) { this.scene.remove(g.bar); g.bar.material.map.dispose(); g.bar.material.dispose(); } }
    c.gens = [];
  }
  gensLeft(c) { return c && c.gens ? c.gens.filter(g => !g.dead).length : 0; }
  shielded(c) { return !!(c && c.shield && !c.shield.down); }
  // the nearest generator still standing, for the phone's hotline and the objective arrow
  nextGen(x, z) {
    let b = null, bd = 1e18;
    for (const c of this.carriers) if (c.state === 'alive' && this.shielded(c)) for (const g of c.gens) { if (g.dead) continue; const d = Math.hypot(g.o.position.x - x, g.o.position.z - z); if (d < bd) { bd = d; b = { g, c, d, x: g.o.position.x, z: g.o.position.z }; } }
    return b;
  }
  genHit(g, dmg) {
    if (!g || g.dead || g.c.state !== 'alive') return false;
    g.hp = Math.max(0, g.hp - dmg); g.hitT = 0.12;
    if (g.hp > 0) return true;
    this.genWreck(g, false);
    const c = g.c, dead = new Set(this.genDead[c.key] || []); dead.add(g.i); this.genDead[c.key] = [...dead]; this.saveGens();
    const left = this.gensLeft(c);
    try { this.o.onGenDown && this.o.onGenDown(g, left, c.gens.length); } catch { }
    if (!left) this.dropShield(c);
    if (c.bar) this.drawBar(c);
    return 'kill';
  }
  makeShield(c) {
    const mat = new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uA: { value: 1 }, uHit: { value: new THREE.Vector3(0, 1, 0) }, uHitAge: { value: 9 }, uCol: { value: new THREE.Color(0x3f9bff) } },
      vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vP;
        #include <common>
#include <logdepthbuf_pars_vertex>
        void main(){ vP = normalize(position); vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = -mv.xyz; gl_Position = projectionMatrix * mv;
        #include <logdepthbuf_vertex>
        }`,
      fragmentShader: `uniform float uT; uniform float uA; uniform vec3 uHit; uniform float uHitAge; uniform vec3 uCol; varying vec3 vN; varying vec3 vV; varying vec3 vP;
        float hexEdge(vec2 p){ p *= vec2(1.0, 1.1547); vec2 a = mod(p, vec2(1.0, 1.7320508)) - vec2(0.5, 0.8660254); vec2 b = mod(p - vec2(0.5, 0.8660254), vec2(1.0, 1.7320508)) - vec2(0.5, 0.8660254);
          vec2 q = dot(a, a) < dot(b, b) ? a : b; q = abs(q); float d = max(dot(q, normalize(vec2(1.0, 1.7320508))), q.x); return smoothstep(0.44, 0.5, d); }
        #include <logdepthbuf_pars_fragment>
        void main(){
          #include <logdepthbuf_fragment>
          float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); float fres = pow(f, 2.4);
          vec2 uv = vec2(atan(vP.x, vP.z) * 7.0, vP.y * 11.0);
          float hx = hexEdge(uv);
          float scan = smoothstep(0.92, 1.0, sin(vP.y * 22.0 - uT * 1.6) * 0.5 + 0.5);
          float rip = 0.0; if (uHitAge < 1.6) { float d = distance(vP, uHit); rip = exp(-pow((d - uHitAge * 0.9) * 9.0, 2.0)) * (1.0 - uHitAge / 1.6) + exp(-d * 9.0) * max(0.0, 0.4 - uHitAge) * 3.0; }
          float a = 0.045 + fres * 0.6 + hx * (0.05 + fres * 0.25) + scan * 0.05 + rip * 0.9;
          vec3 col = mix(uCol, vec3(0.75, 0.92, 1.0), clamp(fres * 0.6 + rip, 0.0, 1.0));
          gl_FragColor = vec4(col * a * uA, 1.0);
        }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false,
    });
    if (!this._shGeo) this._shGeo = new THREE.SphereGeometry(1, 48, 32);
    const m = new THREE.Mesh(this._shGeo, mat); m.name = 'fedShield'; m.scale.set(SHIELD_R, SHIELD_R * SHIELD_Y, SHIELD_R); m.renderOrder = 5;
    this.scene.add(m); c.shield = { m, mat, down: false, fall: 0 };
  }
  // a bullet splashes off the bubble: ripple out from where it struck
  shieldRipple(c, x, y, z) {
    const s = c.shield; if (!s) return; const p = s.m.position;
    s.mat.uniforms.uHit.value.set((x - p.x) / SHIELD_R, (y - p.y) / (SHIELD_R * SHIELD_Y), (z - p.z) / SHIELD_R).normalize(); s.mat.uniforms.uHitAge.value = 0;
  }
  dropShield(c) {
    const s = c.shield; if (!s || s.down) return; s.down = true; s.fall = 0;
    const p = c.outer.position; for (let i = 0; i < 14; i++) { const a = Math.random() * 6.28, b = Math.random() * 1.2; this.puff(p.x + Math.sin(a) * Math.cos(b) * SHIELD_R, p.y + Math.sin(b) * SHIELD_R * SHIELD_Y, p.z + Math.cos(a) * Math.cos(b) * SHIELD_R, 30 + Math.random() * 20, 1.2, 0x5ab0ff, 0, true); }
    try { this.o.onShieldDown && this.o.onShieldDown(c); } catch { }
  }
  removeShield(c) { if (!c.shield) return; this.scene.remove(c.shield.m); c.shield.mat.dispose(); c.shield = null; }
  updateGens(c, dt, d, me) {
    // the bubble follows the carrier; flickers and blows outward when the last generator goes
    const s = c.shield;
    if (s) {
      const p = c.outer.position; s.m.position.copy(p); s.mat.uniforms.uT.value = this.t; s.mat.uniforms.uHitAge.value += dt;
      const far = Math.max(0, Math.min(1, (6500 - d) / 2500));
      if (s.down) { s.fall += dt; const k = s.fall / 1.4; s.mat.uniforms.uA.value = (1 - k) * (Math.sin(s.fall * 40) > -0.2 ? 1.6 : 0.2) * far; s.m.scale.set(SHIELD_R * (1 + k * 0.25), SHIELD_R * SHIELD_Y * (1 + k * 0.25), SHIELD_R * (1 + k * 0.25)); if (k >= 1) this.removeShield(c); }
      else s.mat.uniforms.uA.value = far * (0.92 + 0.08 * Math.sin(this.t * 2.3)); if (c.shield) s.m.visible = far > 0.01;
    }
    if (!c.gens) return;
    for (const g of c.gens) {
      if (g.lat0 !== this.world.lat0) { const [x, z] = this.world.proj(g.lat, g.lon); g.x = x; g.z = z; g.o.position.x = x; g.o.position.z = z; g.lat0 = this.world.lat0; g.gT = 0; }
      const gd = me ? Math.hypot(g.o.position.x - me.x, g.o.position.z - me.z) : 0;
      if ((g.gT -= dt) <= 0) {
        g.gT = 1.5;
        // once the roads round it have loaded, stand it beside one so you can drive up to it (only while it's out of sight)
        if (g.snap < 6 && gd > 450) { g.snap++; let r = null; try { r = this.world.nearestRoadPoint(g.x, g.z, 260); } catch { }
          if (r) { const side = (g.i % 2 ? 1 : -1), off = (r.seg && r.seg.hw ? r.seg.hw : 4) + 16; for (const sd of [side, -side]) { const nx = r.x + Math.cos(r.yaw) * off * sd, nz = r.z - Math.sin(r.yaw) * off * sd; if (!this.wet(nx, nz)) { g.x = nx; g.z = nz; [g.lat, g.lon] = this.world.unproj(nx, nz); g.o.position.x = nx; g.o.position.z = nz; g.snap = 99; break; } } } }
        else if (gd <= 450) g.snap = 99;
        g.o.position.y = this.ground(g.o.position.x, g.o.position.z) - (g.float ? 1.15 : 0); g.baseY = g.o.position.y;
      }
      if (g.dead) { if (gd < 2500 && (g.smokeT -= dt) <= 0) { g.smokeT = 0.6; const p = g.o.position; this.puff(p.x + (Math.random() - 0.5) * 6, p.y + 10, p.z + (Math.random() - 0.5) * 6, 10 + Math.random() * 8, 5 + Math.random() * 2, 0x33302d, 5, false); } if (g.bar) g.bar.visible = false; continue; }
      if (gd > 7000) { g.o.visible = g.beam.visible = false; continue; } g.o.visible = true;
      if (g.float && g.dead && g.baseY != null) { g.sinkY = (g.sinkY || 0) + dt * 2.2; g.o.position.y = g.baseY - g.sinkY; g.o.rotation.z = Math.min(0.5, 0.12 + g.sinkY * 0.02); if (g.sinkY > 45) g.o.visible = false; }
      else if (g.float && g.baseY != null) { g.o.position.y = g.baseY + Math.sin(this.t * 0.9 + g.i * 1.7) * 0.35; g.o.rotation.x = Math.sin(this.t * 0.7 + g.i) * 0.04; g.o.rotation.z = Math.cos(this.t * 0.8 + g.i * 2) * 0.04; }
      const pz = 0.5 + 0.5 * Math.sin(this.t * 3 + g.i);
      g.crystal.rotation.y += dt * 1.2; g.rings[0].rotation.set(this.t * 0.9, this.t * 0.6, 0); g.rings[1].rotation.set(-this.t * 0.7, 0, this.t * 1.1);
      g.glow.scale.setScalar(20 + pz * 8); g.crystalMat.color.setRGB(g.hitT > 0 ? 1 : 0.45 + pz * 0.2, g.hitT > 0 ? 1 : 0.75 + pz * 0.15, 1); if (g.hitT > 0) g.hitT -= dt;
      // beam: from the crystal to the carrier's keel
      const a = this._v.set(g.o.position.x, g.o.position.y + 21.5, g.o.position.z), b = this._w.copy(c.outer.position); b.y -= 14;
      const len = a.distanceTo(b); g.beam.visible = c.state === 'alive' && this.shielded(c);
      if (g.beam.visible) { g.beam.position.copy(a).add(b).multiplyScalar(0.5); g.beam.scale.set(1 + pz * 0.5, len, 1 + pz * 0.5); g.beam.quaternion.setFromUnitVectors(this._up || (this._up = new THREE.Vector3(0, 1, 0)), b.sub(a).normalize()); g.beamMat.opacity = 0.22 + pz * 0.2; }
      // a little health bar when you're close and it's been hurt
      if (gd < 900 && g.hp < GEN_HP) { if (!g.bar) this.makeGenBar(g); if (g.barHp !== g.hp) this.drawGenBar(g); g.bar.position.set(g.o.position.x, g.o.position.y + 33, g.o.position.z); g.bar.visible = true; } else if (g.bar) g.bar.visible = false;
    }
  }
  makeGenBar(g) {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 56;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), depthTest: false, depthWrite: false, transparent: true, sizeAttenuation: false, toneMapped: false, fog: false }));
    s.scale.set(0.2, 0.044, 1); s.renderOrder = 999; g.bar = s; g.barCv = cv; this.scene.add(s);
  }
  drawGenBar(g) {
    const x = g.barCv.getContext('2d'), k = g.hp / GEN_HP; g.barHp = g.hp; x.clearRect(0, 0, 256, 56);
    x.font = '800 17px system-ui, Arial, sans-serif'; x.textAlign = 'center'; x.fillStyle = '#9fd4ff'; x.shadowColor = 'rgba(0,0,0,.85)'; x.shadowBlur = 5; x.fillText('SHIELD GENERATOR', 128, 19); x.shadowBlur = 0;
    x.fillStyle = 'rgba(10,12,18,.85)'; rr(x, 14, 28, 228, 20, 7); x.fill(); x.fillStyle = '#3f9bff'; rr(x, 17, 31, Math.max(0.01, 222 * k), 14, 5); x.fill();
    g.bar.material.map.needsUpdate = true;
  }

  // ---- health bar floating over the carrier ----
  makeBar(c) {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 112;
    const mat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), depthTest: false, depthWrite: false, transparent: true, sizeAttenuation: false, toneMapped: false, fog: false });
    const s = new THREE.Sprite(mat); s.scale.set(0.42, 0.092, 1); s.renderOrder = 999; s.center.set(0.5, 0.5); c.bar = s; c.barCv = cv; this.scene.add(s); c.outer.userData.bar = s;
    this.drawBar(c);
  }
  drawBar(c) {
    const cv = c.barCv; if (!cv) return; const x = cv.getContext('2d'), k = Math.max(0, c.hp / MAX_HP); c.barHp = c.hp;
    x.clearRect(0, 0, 512, 112);
    const lw = LOGO.complete && LOGO.naturalWidth ? 96 : 0; if (lw) { try { x.drawImage(LOGO, 4, 6, lw, lw * LOGO.naturalHeight / LOGO.naturalWidth); } catch { } } else LOGO.onload = () => { for (const k of this.carriers) if (k.bar) this.drawBar(k); };
    const tx = lw ? 300 : 256;
    x.font = '800 23px system-ui, Arial, sans-serif'; x.textAlign = 'center'; x.fillStyle = '#fff'; x.shadowColor = 'rgba(0,0,0,.85)'; x.shadowBlur = 6;
    x.fillText('INTERGALACTIC FEDERATION FORCE', tx, 30);
    x.font = '700 19px system-ui, Arial, sans-serif'; const nl = this.gensLeft(c);
    if (this.shielded(c) && nl) { x.fillStyle = '#7cc4ff'; x.fillText(`SHIELDED · ${nl} generator${nl === 1 ? '' : 's'} left`, tx, 56); }
    else { x.fillStyle = '#ffd36b'; x.fillText(`Carrier over ${String(c.town.name).toUpperCase()}`.slice(0, 40), tx, 56); } x.shadowBlur = 0;
    const bx = 36, by = 70, bw = 440, bh = 26;
    x.fillStyle = 'rgba(10,12,18,.85)'; rr(x, bx - 4, by - 4, bw + 8, bh + 8, 9); x.fill();
    const col = this.shielded(c) ? '#3f9bff' : k > 0.5 ? '#3fd26b' : k > 0.25 ? '#ffb02e' : '#ff3b3b', gr = x.createLinearGradient(0, by, 0, by + bh); gr.addColorStop(0, col); gr.addColorStop(1, shade(col));
    x.fillStyle = gr; rr(x, bx, by, Math.max(0.01, bw * k), bh, 6); x.fill();
    x.strokeStyle = 'rgba(255,255,255,.25)'; x.lineWidth = 2; for (let i = 1; i < 10; i++) { x.beginPath(); x.moveTo(bx + bw * i / 10, by + 3); x.lineTo(bx + bw * i / 10, by + bh - 3); x.stroke(); }
    x.font = '800 17px system-ui, Arial, sans-serif'; x.fillStyle = '#fff'; x.fillText(`${Math.ceil(c.hp)} / ${MAX_HP}`, 256, by + 19);
    c.bar.material.map.needsUpdate = true;
  }

  // ---- what the guns can hit: a double row of spheres along the hull ----
  targets() {
    const out = [];
    for (const c of this.carriers) {
      if (c.state !== 'alive') continue; c.outer.updateMatrixWorld();
      if (!c.weakHit && c.core) { this._v.set(WEAK.x, WEAK.y, WEAK.z); c.body.localToWorld(this._v); out.push({ id: '', npc: 'fed', ref: c, weak: true, x: this._v.x, y: this._v.y - 0.7, z: this._v.z, r: WEAK.r }); }
      for (let zz = -36; zz <= 36; zz += 12) for (const xx of [-6, 6]) { this._v.set(xx, 0, zz); c.body.localToWorld(this._v); out.push({ id: '', npc: 'fed', ref: c, x: this._v.x, y: this._v.y - 0.7, z: this._v.z, r: 34 }); }
      this._v.set(10, 12, -8.3); c.body.localToWorld(this._v); out.push({ id: '', npc: 'fed', ref: c, x: this._v.x, y: this._v.y - 0.7, z: this._v.z, r: 24 });
      for (const [tx, tz] of [[-22, 20.5], [20.6, 20.5], [-22.9, -21.4], [21.5, -21.4]]) { this._v.set(tx, 1.6, tz); c.body.localToWorld(this._v); out.push({ id: '', npc: 'fed', ref: c, x: this._v.x, y: this._v.y - 0.7, z: this._v.z, r: 26 }); } // lift turbines
    }
    for (const c of this.carriers) if (c.state === 'alive' && c.gens) for (const g of c.gens) { if (g.dead || !g.o.visible) continue; const p = g.o.position; out.push({ id: '', npc: 'fed', ref: g, gen: true, x: p.x, y: p.y + 12, z: p.z, r: 11 }); }
    this.forces.targets(out);
    return out;
  }
  // nearest live hull point in front of the car, for the guns' aim assist
  aimAt(px, py, pz, fx, fz, maxD = 640, cone = 0.5) {
    let best = null, bd = maxD;
    const all = this.targets();
    // pointing (nearly) straight at a carrier's reactor core locks onto it instead of the nearest bit of hull
    for (const t of all) { if (!t.weak || this.shielded(t.ref)) continue; const dx = t.x - px, dz = t.z - pz, dh = Math.hypot(dx, dz), d = Math.hypot(dh, t.y - py); if (d < maxD * 1.3 && dh > 1 && (dx * fx + dz * fz) / dh > Math.cos(Math.min(cone, 0.14))) return t; }
    for (const t of all) { if (t.ref.kind === 'sub' && !this.diving) continue; if (!t.ref.kind && !t.gen && this.shielded(t.ref)) continue; const dx = t.x - px, dz = t.z - pz, dh = Math.hypot(dx, dz), d = Math.hypot(dh, t.y - py); if (d > bd || dh < 1 || (dx * fx + dz * fz) / dh < Math.cos(cone)) continue; bd = d; best = t; }
    return best;
  }
  hit(c, dmg, t) {
    if (c && c.kind) return this.forces.hit(c, dmg);
    if (c && c.isGen) return this.genHit(c, dmg);
    if (!c || c.state !== 'alive') return false;
    // the bubble soaks it up
    if (this.shielded(c)) { if (t) this.shieldRipple(c, t.x, t.y, t.z); try { this.o.onShieldHit && this.o.onShieldHit(c); } catch { } return 'shield'; }
    if (t && t.weak) {
      if (c.weakHit) return false; // only once per carrier
      c.weakHit = true; dmg = Math.max(dmg, MAX_HP * 0.5); this.coreGone(c);
      this._v.set(WEAK.x, WEAK.y, WEAK.z); c.body.localToWorld(this._v); const p = this._v.clone();
      try { this.o.boom && this.o.boom(p.x, p.y, p.z, 16, true); } catch { }
      for (let i = 0; i < 5; i++) this.puff(p.x + (Math.random() - 0.5) * 10, p.y + Math.random() * 6, p.z + (Math.random() - 0.5) * 10, 14 + Math.random() * 12, 1 + Math.random() * 0.6, 0xff6a1a, 4, true);
      for (let i = 0; i < 4; i++) this.puff(p.x, p.y + 4, p.z, 20 + Math.random() * 14, 6 + Math.random() * 3, 0x2c2a28, 7, false);
      c.coreSmokeT = 0;
      try { this.o.onWeakHit && this.o.onWeakHit(c); } catch { }
    }
    c.hp = Math.max(0, c.hp - dmg); c.hitT = 0.12;
    if (c.hp <= 0) { this.destroy(c); return 'kill'; }
    return true;
  }
  destroy(c) {
    this.removeShield(c);
    c.state = 'falling'; c.vy = -2; c.pr = -(0.05 + Math.random() * 0.05); c.rr = (Math.random() < 0.5 ? -1 : 1) * (0.03 + Math.random() * 0.04); c.boomT = 0;
    if (c.bar) { this.scene.remove(c.bar); }
    this.darken(c, 0.55);
    const e = { key: c.key, name: c.town.name, region: c.town.region || '', country: c.town.country || '', cc: c.town.cc || '', hall: c.hall.name || '', t: Date.now(), lat: +(+c.hall.lat).toFixed(5), lon: +(+c.hall.lon).toFixed(5) };
    if (!this.isFree(c.key)) { this.list.unshift(e); this.save(); }
    const p = c.outer.position; try { this.o.boom && this.o.boom(p.x, p.y, p.z, 24, true); } catch { }
    try { this.o.onDestroyed && this.o.onDestroyed(c, e); } catch { }
    this.render();
  }
  // engines out, burnt paint
  darken(c, k) {
    if (!c.mats) { c.mats = []; const map = new Map(); c.body.traverse(o => { if (!o.isMesh) return; if (!map.has(o.material)) { const m = thinFog(o.material.clone(), 0.4); map.set(o.material, m); c.mats.push(m); } o.material = map.get(o.material); }); }
    for (const m of c.mats) { if (m.color) m.color.multiplyScalar(k); if (m.emissive) m.emissive.multiplyScalar(0.12); if (m.emissiveIntensity != null) m.emissiveIntensity *= 0.3; }
    if (c.plumes) for (const p of c.plumes) p.visible = false;
  }
  makeWreck(c, instant) {
    c.state = 'wreck'; if (c.mixer) { c.mixer.stopAllAction(); c.mixer = null; }
    if (instant) { this.darken(c, 0.4); c.pitch = -0.07; c.roll = 0.05; }
    else { c.pitch = Math.max(c.pitch, -0.09); c.roll = Math.sign(c.roll || 1) * Math.min(0.07, Math.abs(c.roll)); }
    const gy = this.ground(c.outer.position.x, c.outer.position.z); c.outer.position.y = gy + 14; c.outer.rotation.set(c.pitch, c.yaw, c.roll, 'YXZ'); c.gT = 0;
  }

  // keep a car out of the hull (flying into it, or driving into the wreck)
  collide(car) {
    let hit = 0;
    // generator pylons: a 9 m round base
    for (const c of this.carriers) for (const g of c.gens || []) {
      const p = g.o.position, dx = car.x - p.x, dz = car.z - p.z, dd = Math.hypot(dx, dz), R = 9.5;
      if (dd > R || dd < 0.01 || g.sinkY > 10 || (car.y || 0) > p.y + (g.dead ? 14 : 24)) continue;
      car.x = p.x + dx / dd * R; car.z = p.z + dz / dd * R; const dot = ((car.vx || 0) * dx + (car.vz || 0) * dz) / dd;
      if (dot < 0) { hit = Math.max(hit, -dot); car.vx -= 1.5 * dot * dx / dd; car.vz -= 1.5 * dot * dz / dd; }
    }
    for (const c of this.carriers) {
      const v = this._v.set(car.x, (car.y || 0) + 0.6, car.z); c.body.worldToLocal(v);
      const m = 1.2 / SCALE; if (Math.abs(v.x) > HB.x + m || Math.abs(v.z) > HB.z + m || v.y < HB.y0 - m || v.y > HB.y1 + m) continue;
      const px = HB.x + m - Math.abs(v.x), pz = HB.z + m - Math.abs(v.z), pyT = HB.y1 + m - v.y, pyB = v.y - (HB.y0 - m);
      const mn = Math.min(px, pz, pyT, pyB);
      if (mn === px) v.x = Math.sign(v.x || 1) * (HB.x + m); else if (mn === pz) v.z = Math.sign(v.z || 1) * (HB.z + m); else if (mn === pyT) v.y = HB.y1 + m; else v.y = HB.y0 - m;
      c.body.localToWorld(v); const sp = Math.hypot(car.vx || 0, car.vz || 0, car.vy || 0);
      car.x = v.x; car.z = v.z; if (mn === pyT || mn === pyB) { car.y = v.y - 0.6; if (car.vy != null) car.vy = mn === pyT ? Math.max(0, car.vy) : Math.min(0, car.vy); }
      else { const nx = car.x - c.outer.position.x, nz = car.z - c.outer.position.z, nl = Math.hypot(nx, nz) || 1; const dot = ((car.vx || 0) * nx + (car.vz || 0) * nz) / nl; if (dot < 0) { car.vx -= 1.6 * dot * nx / nl; car.vz -= 1.6 * dot * nz / nl; } }
      hit = Math.max(hit, sp);
    }
    return hit;
  }

  // ---- smoke and fire ----
  puff(x, y, z, size, life, col, vy, fire) {
    if (this.puffs.length > 220) { const o = this.puffs.shift(); this.scene.remove(o.s); o.s.material.dispose(); }
    const m = new THREE.SpriteMaterial({ map: this.tex, color: col, transparent: true, depthWrite: false, opacity: fire ? 0.95 : 0.7, blending: fire ? THREE.AdditiveBlending : THREE.NormalBlending, fog: true }); thinFog(m, 0.5);
    const s = new THREE.Sprite(m); s.position.set(x, y, z); s.scale.setScalar(size * 0.4); s.material.rotation = Math.random() * 6.28; this.scene.add(s);
    this.puffs.push({ s, life, max: life, size, vy, fire, dx: (Math.random() - 0.5) * 3, dz: (Math.random() - 0.5) * 3 });
  }
  hullPoint(c, top = true) { this._w.set((Math.random() - 0.5) * 30, top ? 5 + Math.random() * 3 : -5 + Math.random() * 8, (Math.random() - 0.5) * 76); c.body.localToWorld(this._w); return this._w; }

  update(dt, ctx = {}) {
    this.t += dt; const me = this.o.me ? this.o.me() : null; this.diving = !!ctx.diving;
    for (const c of [...this.carriers]) {
      // the world re-centred: put it back over its city hall
      if (c.lat0 !== this.world.lat0) { const [x, z] = this.world.proj(c.hall.lat, c.hall.lon); c.outer.position.x = c.x = x; c.outer.position.z = c.z = z; c.lat0 = this.world.lat0; }
      const d = me ? Math.hypot(c.x - me.x, c.z - me.z) : 0;
      if (d > 9000 && c.key !== (this.town && this.town.key)) { this.remove(c); continue; }
      if (c.mixer && d < 4000) c.mixer.update(dt);
      this.updateGens(c, dt, d, me);
      if (d < 4000 && c.state !== 'wreck') { const k = c.state === 'alive' ? 1 : 0.3; if (c.rotors) for (const r of c.rotors) r.rotation.y += r.userData.dir * dt * 9 * k; if (c.radar) c.radar.rotation.y += dt * 1.4 * k; }
      // the reactor core pulses until it's shot out, then smokes
      if (c.core && d < 5000) { const q = c.core; if (!q.dead && c.state === 'alive') { const pz = 0.5 + 0.5 * Math.sin(this.t * 5); q.glow.scale.setScalar(12 + pz * 7); q.coreMat.color.setRGB(1, 0.2 + pz * 0.35, 0.1); q.cage.rotation.y += dt * 1.6; } else if (q.dead && c.state === 'alive' && (c.coreSmokeT -= dt) <= 0) { c.coreSmokeT = 0.4; this._v.set(WEAK.x, WEAK.y, WEAK.z); c.body.localToWorld(this._v); this.puff(this._v.x, this._v.y + 3, this._v.z, 10 + Math.random() * 8, 5, 0x262422, 6, false); if (Math.random() < 0.4) this.puff(this._v.x, this._v.y, this._v.z, 6, 0.6, 0xff7a2a, 3, true); } }
      // ground under it (tiles load in after we spawn)
      if ((c.gT -= dt) <= 0 && c.state !== 'falling' && c.state !== 'sinking') { c.gT = 1.5; const gy = this.ground(c.x, c.z); if (c.state === 'alive') c.baseY = gy + HOVER; else c.outer.position.y = gy + 14; }
      if (c.state === 'alive') {
        c.drift += dt * 0.05; const p = c.outer.position;
        p.x = c.x + Math.sin(c.drift) * 40; p.z = c.z + Math.cos(c.drift * 0.7) * 40; p.y += ((c.baseY ?? p.y) - p.y) * Math.min(1, dt * 0.5);
        c.outer.rotation.set(0, c.yaw + Math.sin(c.drift * 0.5) * 0.15, Math.sin(this.t * 0.4) * 0.01, 'YXZ');
        if (c.bar) { c.bar.position.set(p.x, p.y + 26 * SCALE, p.z); c.bar.visible = d < 5000 && ctx.show !== false; if (c.barHp !== c.hp) this.drawBar(c); }
        // hurt: smoke pours out of it
        const k = 1 - c.hp / MAX_HP; if (k > 0.3 && d < 3000 && (c.smokeT -= dt) <= 0) { c.smokeT = 0.5 / k; const q = this.hullPoint(c); this.puff(q.x, q.y, q.z, 14 + 18 * k, 4 + 2 * k, 0x2c2a28, 6, false); if (k > 0.6) this.puff(q.x, q.y + 2, q.z, 8, 0.7, 0xff7a2a, 3, true); }
        if (c.hitT > 0) c.hitT -= dt;
        // its turrets shoot back when you're close
        if (me && ctx.hostile !== false && this.o.shoot) this.turretFire(c, me, dt, d);
      } else if (c.state === 'falling') {
        const p = c.outer.position; c.vy = Math.max(-48, c.vy - 7 * dt); p.y += c.vy * dt;
        c.pitch = Math.max(-0.26, c.pitch + c.pr * dt); c.roll = Math.max(-0.2, Math.min(0.2, c.roll + c.rr * dt)); c.outer.rotation.set(c.pitch, c.yaw, c.roll, 'YXZ');
        if (c.mixer) c.mixer.update(dt * 0.3);
        if ((c.boomT -= dt) <= 0) { c.boomT = 0.25 + Math.random() * 0.4; const q = this.hullPoint(c, Math.random() < 0.6); try { this.o.boom && this.o.boom(q.x, q.y, q.z, 8 + Math.random() * 10, false); } catch { } }
        for (let i = 0; i < 3; i++) { const q = this.hullPoint(c); this.puff(q.x, q.y, q.z, 22 + Math.random() * 20, 6 + Math.random() * 3, 0x1e1c1b, 3, false); }
        { const q = this.hullPoint(c); this.puff(q.x, q.y, q.z, 14 + Math.random() * 10, 0.8, 0xff6a1a, 2, true); }
        const gy = this.ground(p.x, p.z);
        {
          if (c.sea && p.y < gy + 14) { c.state = 'sinking'; c.sinkT = 0; c.vy = Math.min(c.vy, -6); c.wy = gy; if (c.mixer) { c.mixer.stopAllAction(); c.mixer = null; }
            try { this.o.boom && this.o.boom(p.x, gy + 6, p.z, 40, true); this.o.onImpact && this.o.onImpact(c); this.o.onSink && this.o.onSink(c, p.x, gy, p.z); } catch { }
            for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, r = 40 + Math.random() * 140; this.puff(p.x + Math.cos(a) * r, gy + 3, p.z + Math.sin(a) * r, 26 + Math.random() * 26, 4 + Math.random() * 3, 0xe8eef2, 5, false); } }
          else if (p.y < gy + 14) { p.y = gy + 14; this.makeWreck(c, false); try { this.o.boom && this.o.boom(p.x, gy + 10, p.z, 40, true); this.o.onImpact && this.o.onImpact(c); } catch { }
            for (let i = 0; i < 30; i++) { const a = Math.random() * 6.28, r = 60 + Math.random() * 160; this.puff(p.x + Math.cos(a) * r, gy + 4, p.z + Math.sin(a) * r, 30 + Math.random() * 30, 5 + Math.random() * 3, 0x8a7a66, 4, false); } }
        }
      } else if (c.state === 'sinking') {
        // a sea carrier goes under: it noses down and slides below the surface in a boil of steam, then it's gone for good
        const p = c.outer.position; c.sinkT += dt; c.vy += (-5 - c.vy) * Math.min(1, dt * 0.8); p.y += c.vy * dt;
        c.pitch = Math.max(-0.5, c.pitch - 0.05 * dt); c.roll += c.rr * dt * 0.5; c.outer.rotation.set(c.pitch, c.yaw, c.roll, 'YXZ');
        if (d < 4000 && (c.smokeT -= dt) <= 0) { c.smokeT = 0.18; const a = Math.random() * 6.28, r = Math.random() * 110; this.puff(p.x + Math.cos(a) * r, c.wy + 2, p.z + Math.sin(a) * r, 18 + Math.random() * 22, 3 + Math.random() * 3, c.sinkT < 6 ? 0xdfe6ea : 0x9aa4a8, 4, false); }
        if (p.y < c.wy - 160 || c.sinkT > 30) { this.remove(c); continue; }
      } else if (c.state === 'wreck') {
        // the wreck smoulders for a while, then collapses down into the ground in a cloud of dust and is gone for good
        c.wreckT = (c.wreckT || 0) + dt;
        if (c.wreckT > 25) {
          const p = c.outer.position, gy = this.ground(p.x, p.z), k = c.wreckT - 25; p.y -= dt * (1.5 + k * 0.9); c.pitch -= dt * 0.012; c.outer.rotation.set(c.pitch, c.yaw, c.roll, 'YXZ');
          if (d < 3500 && (c.dustT = (c.dustT || 0) - dt) <= 0) { c.dustT = 0.12; const a = Math.random() * 6.28, r = 30 + Math.random() * 120; this.puff(p.x + Math.cos(a) * r, gy + 2, p.z + Math.sin(a) * r, 22 + Math.random() * 20, 3 + Math.random() * 3, 0x8a8174, 4, false); }
          if (p.y < gy - 70 || k > 25) { this.remove(c); continue; }
        }
        if (d < 3500 && (c.smokeT -= dt) <= 0) { c.smokeT = 0.35; const q = this.hullPoint(c); this.puff(q.x, q.y, q.z, 20 + Math.random() * 16, 8 + Math.random() * 4, 0x33302d, 5, false); if (Math.random() < 0.3) this.puff(q.x, q.y, q.z, 9, 0.9, 0xff7a2a, 2, true); }
      }
    }
    for (let i = this.puffs.length - 1; i >= 0; i--) {
      const p = this.puffs[i]; p.life -= dt; if (p.life <= 0) { this.scene.remove(p.s); p.s.material.dispose(); this.puffs.splice(i, 1); continue; }
      const k = 1 - p.life / p.max; p.s.position.y += p.vy * dt * (1 - k * 0.5); p.s.position.x += p.dx * dt; p.s.position.z += p.dz * dt;
      p.s.scale.setScalar(p.size * (0.4 + k * (p.fire ? 0.6 : 1.4))); p.s.material.opacity = (p.fire ? 0.95 : 0.7) * (k < 0.1 ? k * 10 : 1 - k);
    }
    try { if (ctx.show !== false) this.forces.muster(this.carriers, dt); this.forces.update(dt, me, ctx); } catch (e) { if (!this.fFail) { this.fFail = 1; console.warn('[federation] patrols:', e); } }
    this.updateHud(dt, ctx);
  }
  turretFire(c, me, dt, d) {
    const dz3 = Math.hypot(d, (me.y || 0) - c.outer.position.y);
    // turn the turrets to face you
    for (const t of c.turrets) { t.getWorldPosition(this._w); const a = Math.atan2(me.x - this._w.x, me.z - this._w.z) - c.outer.rotation.y, da = wrapA(a - t.rotation.y); t.rotation.y += Math.max(-dt * 1.5, Math.min(dt * 1.5, da)); }
    if (dz3 > 360) { c.burst = 0; return; }
    const pick = () => { let b = null, bd = 1e9; for (const t of c.turrets) { t.getWorldPosition(this._w); const dd = this._w.distanceToSquared(this._v.set(me.x, me.y || 0, me.z)); if (dd < bd) { bd = dd; b = this._w.clone(); } } return b || c.outer.position.clone(); };
    if ((c.fireT -= dt) <= 0) { c.fireT = 2.6 + Math.random() * 1.6; c.burst = 6; c.burstT = 0; }
    if (c.burst > 0 && (c.burstT -= dt) <= 0) {
      c.burst--; c.burstT = 0.11; const o = pick(), tgt = new THREE.Vector3(me.x + (me.vx || 0) * 0.5, (me.y || 0) + 0.7, me.z + (me.vz || 0) * 0.5), dir = tgt.sub(o).normalize();
      o.addScaledVector(dir, 6); try { this.o.shoot(o, dir, 'mg'); } catch { }
    }
    if ((c.rocketT -= dt) <= 0) { c.rocketT = 7 + Math.random() * 5; const o = pick(), dir = new THREE.Vector3(me.x, (me.y || 0) + 0.5, me.z).sub(o).normalize(); o.addScaledVector(dir, 6); try { this.o.shoot(o, dir, 'rocket'); } catch { } }
  }
  dots() {
    const out = this.carriers.map(c => ({ x: c.outer.position.x, z: c.outer.position.z, yaw: c.outer.rotation.y, dead: c.state !== 'alive', hp: c.hp / MAX_HP, kind: 'carrier', shield: this.shielded(c) }));
    for (const c of this.carriers) if (c.state === 'alive' && c.gens) for (const g of c.gens) if (!g.dead) out.push({ x: g.o.position.x, z: g.o.position.z, yaw: 0, dead: false, hp: g.hp / GEN_HP, kind: 'gen' });
    return out.concat(this.forces.dots());
  }

  // ---- the objective line at the top of the screen ----
  updateHud(dt, ctx) {
    if ((this.hudT -= dt) > 0) return; this.hudT = 0.25;
    // (no on-screen banner any more: the status goes to the Fed Tracker phone app through this.info)
    if (!this.hud) { this.hud = document.createElement('div'); this.hud.className = 'fedobj'; this.hud.hidden = true; }
    const me = this.o.me ? this.o.me() : null; let c = null, bd = 1e9;
    if (me && ctx.show !== false) for (const k of this.carriers) { if (k.state !== 'alive') continue; const d = Math.hypot(k.outer.position.x - me.x, k.outer.position.z - me.z); if (d < bd) { bd = d; c = k; } }
    let html = '', sh = false;
    const ng = c && this.shielded(c) ? this.nextGen(me.x, me.z) : null;
    if (ng) {
      sh = true; const n = c.gens.length, left = this.gensLeft(c), dd = ng.d;
      const a = Math.atan2(ng.x - me.x, ng.z - me.z) - (me.yaw || 0), deg = -a * 180 / Math.PI, dist = dd < 1000 ? `${Math.round(dd / 10) * 10} m` : `${(dd / 1000).toFixed(1)} km`;
      html = `<i class="fo-logo"></i><b>SHIELD UP</b><span>${c.sea ? "Sink the floating shield pylons on" : "Destroy the shield generators round"} ${esc(c.town.name)} · ${n - left}/${n}</span><i class="fo-arrow" style="transform:rotate(${deg.toFixed(0)}deg)">▲</i><em>${dist}</em><s style="--k:${(left / n).toFixed(3)}"></s>`;
    } else if (c) {
      const a = Math.atan2(c.outer.position.x - me.x, c.outer.position.z - me.z) - (me.yaw || 0), deg = -a * 180 / Math.PI;
      const dist = bd < 1000 ? `${Math.round(bd / 10) * 10} m` : `${(bd / 1000).toFixed(1)} km`, k = c.hp / MAX_HP;
      html = `<i class="fo-logo"></i><b>OBJECTIVE</b><span>Destroy the Federation carrier over ${esc(c.town.name)}</span><i class="fo-arrow" style="transform:rotate(${deg.toFixed(0)}deg)">▲</i><em>${dist}</em><s style="--k:${k.toFixed(3)}"></s>`;
    } else if (me && ctx.show !== false && this.town && this.isFree(this.town.key)) html = `<b>LIBERATED</b><span>${esc(this.town.name)} is free · drive on to the next town</span>`;
    else if (me && ctx.show !== false && this.pending) html = `<b>OBJECTIVE</b><span>Scanning for Federation forces…</span>`;
    const town = (c && c.town && c.town.name) || (this.town && this.town.name) || '';
    this.info = ng ? { kind: 'shield', town, n: c.gens.length, left: this.gensLeft(c), d: ng.d, sea: !!c.sea } : c ? { kind: 'carrier', town, d: bd, hp: c.hp / MAX_HP, sea: !!c.sea } : (me && this.town && this.isFree(this.town.key)) ? { kind: 'free', town: this.town.name } : this.pending ? { kind: 'scan', town } : { kind: 'none', town };
    if (this.hud.dataset.h !== html) { this.hud.dataset.h = html; this.hud.innerHTML = html; }
    else if (c) { const ar = this.hud.querySelector('.fo-arrow'), tg = ng || c.outer.position; if (ar) { const a = Math.atan2(tg.x - me.x, tg.z - me.z) - (me.yaw || 0); ar.style.transform = `rotate(${(-a * 180 / Math.PI).toFixed(0)}deg)`; } }
    this.hud.classList.toggle('sh', sh); this.hud.hidden = true;
  }

  // ---- the Liberation Log ----
  ensure() {
    if (this.el) return;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const el = this.el = document.createElement('div'); el.className = 'fl-wrap'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Liberation log');
    el.addEventListener('click', ev => { if (ev.target === el || ev.target.closest('[data-fl-close]')) this.close(); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && this.open_) this.close(); });
    document.body.appendChild(el);
  }
  open() { this.ensure(); this.el.hidden = false; this.open_ = true; this.render(); requestAnimationFrame(() => this.el.classList.add('in')); }
  close() { if (!this.el) return; this.el.classList.remove('in'); this.open_ = false; try { this.o.onClose && this.o.onClose(); } catch { } setTimeout(() => { if (!this.open_) this.el.hidden = true; }, 220); }
  render() {
    try { this.o.onCount && this.o.onCount(this.count); } catch { }
    if (!this.el || !this.open_) return;
    const L = this.list, countries = new Set(L.map(e => e.cc).filter(Boolean)).size;
    const rows = L.map((e, i) => `<li><span class="fl-n">${L.length - i}</span><div><h3>${esc(e.name)}</h3><p>${flag(e.cc)} ${esc([e.region, e.country].filter(Boolean).join(', '))}</p><p class="fl-hall">Carrier downed over ${esc(e.hall || 'city hall')}</p></div><time>${fmtDate(e.t)}</time><b class="fl-stamp">LIBERATED</b></li>`).join('');
    this.el.innerHTML = `<div class="fl-book"><header><img class="fl-logo" src="${LOGO_URL}" alt=""><div><h2>Liberation Log</h2><p>${L.length ? `${L.length} ${L.length === 1 ? 'town' : 'towns'} freed from the Intergalactic Federation Force · ${countries} ${countries === 1 ? 'country' : 'countries'}` : 'The Intergalactic Federation Force holds every town'}</p></div><button class="fl-x" data-fl-close aria-label="Close">✕</button></header>
      ${L.length ? `<ol class="fl-list">${rows}</ol>` : `<div class="fl-empty"><p><img src="${LOGO_URL}" alt="Federation carrier" width="220"></p><p>In World Drive, a Federation aircraft carrier hovers over every town's city hall. Shoot one down (fit a weapon at Blick's Shooting Goods) and the town shows up here.</p></div>`}
      <p class="fl-foot">Reset this in Settings › Federation progress.</p></div>`;
  }
}
const wrapA = a => ((a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; }
function rr(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
function shade(hex) { const n = parseInt(hex.slice(1), 16); return '#' + [16, 8, 0].map(s => Math.round(((n >> s) & 255) * 0.62).toString(16).padStart(2, '0')).join(''); }
const CSS = `
.fl-wrap{position:fixed;inset:0;z-index:120;display:grid;place-items:center;background:rgba(4,6,12,.72);opacity:0;transition:opacity .2s;font-family:system-ui,sans-serif}
.fl-wrap.in{opacity:1}.fl-wrap[hidden]{display:none}
.fl-book{width:min(640px,94vw);max-height:88vh;overflow:auto;padding:20px 22px;border-radius:18px;background:linear-gradient(180deg,#141a24,#0d1118);border:1px solid #2a3344;color:#e9eef6;box-shadow:0 24px 70px rgba(0,0,0,.6)}
.fl-book header{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px}
.fl-book header>div{flex:1}.fl-logo{width:92px;height:auto;flex:none}
.fl-book h2{margin:0;font-size:1.5rem;letter-spacing:.04em;text-transform:uppercase}
.fl-book header p{margin:4px 0 0;color:#9aa6ba;font-size:.85rem}
.fl-x{border:0;background:#222a38;color:#fff;width:36px;height:36px;border-radius:10px;font-size:1rem}
.fl-list{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.fl-list li{position:relative;display:grid;grid-template-columns:auto 1fr auto;gap:12px;align-items:center;padding:12px 14px;border-radius:12px;background:#1a2130;border:1px solid #273042;overflow:hidden}
.fl-n{display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:#2b3548;font-weight:800;color:#ffd36b}
.fl-list h3{margin:0;font-size:1.05rem}.fl-list p{margin:2px 0 0;color:#9aa6ba;font-size:.8rem}.fl-list .fl-hall{color:#7f8aa0;font-size:.74rem}
.fl-list time{color:#cfd6e2;font-size:.8rem;white-space:nowrap}
.fl-stamp{position:absolute;right:92px;top:50%;transform:translateY(-50%) rotate(-12deg);border:2px solid rgba(80,220,120,.55);color:rgba(80,220,120,.6);padding:2px 8px;border-radius:6px;font-size:.78rem;letter-spacing:.12em;pointer-events:none}
.fl-empty{text-align:center;color:#aab4c4;padding:20px 8px}.fl-empty p:first-child{font-size:2.6rem;margin:0}
.fl-foot{margin:14px 0 0;color:#6f7a8e;font-size:.75rem;text-align:center}
@media (max-width:520px){.fl-stamp{display:none}}
`;
