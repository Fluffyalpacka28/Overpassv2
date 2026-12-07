import * as THREE from 'three';
import { buildDriver, SKINS, HAIRS, HAIR_COLORS, BEARDS, HATS, TOP_COLORS, PANTS_COLORS } from './avatar.js';
import { FACE_SLIDERS, BODY_SLIDERS, ZERO_ONE } from './face.js';
// the dogs are loaded on the side: if dogs.js is missing or fails, people still work (just without dogs) instead of the whole game
// failing to start (this file is imported by the race tracks and the boats too)
let DOGS = null; import('./dogs.js').then(m => { DOGS = m; }).catch(e => console.warn('[overpass] dogs off:', e));
const randomBreed = () => (DOGS ? DOGS.randomBreed() : null), buildDog = b => DOGS.buildDog(b);

const MAX_PEOPLE = 28, MIN_PEOPLE = 7, MAX_PUDDLES = 40;
const SPAWN_NEAR = 35, SPAWN_FAR = 220, DESPAWN = 280;
const WALK_SPEED = 1.15, HIT_RADIUS = 1.85;
// People near you are real 3D people, built exactly like your own driver from the same choices (build, skin, hair and its colour,
// beard, hat, glasses, top and trousers, the simple or the realistic face with its sliders, and the body sliders), picked at random.
// Further off they're the flat cut-outs again (drawn in the same colours), so a busy street stays cheap. Some walk a 3D dog on a lead.
const R3D = 60, CAP3D = 10, DOG_P = 0.22;
const _wa = [new THREE.Vector3(), new THREE.Vector3()], _hp = new THREE.Vector3(), _cp = new THREE.Vector3();
// a random person, the same way the player's look is made (and with the same choices)
export function randomLook(r = Math.random) {
  const pk = a => a[Math.floor(r() * a.length) % a.length], b = r() < 0.5 ? 'f' : 'm';
  const hair = b === 'f' ? pk(['long', 'long', 'pony', 'bun', 'bob', 'bob', 'curly', 'short', 'buzz', 'curly']) : pk(['short', 'short', 'buzz', 'buzz', 'curly', 'bald', 'short', 'long', 'pony']);
  const old = r() < 0.18, hc = old ? pk(['#9a9a9a', '#d8d8d4', '#9a9a9a']) : r() < 0.95 ? pk(HAIR_COLORS.slice(0, 6)) : pk(HAIR_COLORS);
  const L = { b, skin: pk(SKINS)[0], hair, hc, beard: b === 'm' && r() < 0.55 ? pk(BEARDS.slice(1))[0] : 'none', hat: r() < 0.22 ? pk(HATS.slice(1))[0] : 'none', glasses: r() < 0.22 ? 1 : 0,
    top: pk(TOP_COLORS), pants: pk(PANTS_COLORS), style: r() < 0.35 ? 'r' : 's' };
  if (L.style === 'r') { const f = {}; for (const [, k] of FACE_SLIDERS) f[k] = ZERO_ONE.has(k) ? (k === 'age' ? (old ? 0.6 + r() * 0.4 : r() * 0.5) : r() * 0.5) : (r() - 0.5) * 1.3; L.face = f; }
  const bd = {}; for (const [, k] of BODY_SLIDERS) bd[k] = (r() - 0.5) * (k === 'height' || k === 'bulk' ? 1.5 : k === 'belly' ? (old ? 1.4 : 0.9) : 0.6); L.body = bd;
  return L;
}
// the far-off cut-out drawn to match
function designFromLook(L) {
  const hair = { short: 'short', buzz: 'short', curly: 'curly', long: 'long', pony: 'ponytail', bun: 'ponytail', bob: 'long', bald: 'bald' }[L.hair] || 'short';
  const bk = (L.body && L.body.bulk) || 0, ht = (L.body && L.body.height) || 0;
  return { skin: (SKINS.find(s => s[0] === L.skin) || SKINS[2])[2], hairColor: L.hc, hair, hat: L.hat === 'none' ? 'none' : L.hat, hatColor: '#3a3d44', top: L.top, pants: L.pants, outfit: 'trousers', bag: 'none', bagColor: '#333',
    accent: '#eadcc0', pattern: 'plain', glasses: !!L.glasses, broad: bk > 0.25, shoes: '#22242a', height: (L.b === 'f' ? 1.66 : 1.76) + ht * 0.1, width: 0.95 + bk * 0.12, frames: null, gender: L.b };
}
const LOCAL_ROADS = new Set(['residential', 'living_street', 'service', 'unclassified', 'tertiary', 'secondary']);
const pick = (a, r = Math.random) => a[Math.floor(r() * a.length)];
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
}

// Audio lives here, immediately before puddle creation in _hit().
// A gesture unlock is still necessary for browsers that restrict audio playback.
let audioContext = null, noiseBuffer = null, audioListenersAdded = false;
function unlockAudio() {
  try {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    if (!audioContext || audioContext.state === 'closed') {
      audioContext = new C(); noiseBuffer = null;
    }
    if (audioContext.state !== 'running') {
      const result = audioContext.resume();
      if (result && result.catch) result.catch(() => {});
      const b = audioContext.createBuffer(1, 1, audioContext.sampleRate);
      const source = audioContext.createBufferSource(); source.buffer = b;
      source.connect(audioContext.destination);
      source.onended = () => source.disconnect(); source.start();
    }
  } catch (_) { /* Audio failure must not stop the game. */ }
}
function installAudioUnlock() {
  if (audioListenersAdded) return;
  audioListenersAdded = true;
  for (const type of ['pointerdown', 'touchstart', 'touchend', 'keydown']) {
    window.addEventListener(type, unlockAudio, { capture: true, passive: true });
  }
}
function playImpact(system, person) {
  if (!system.soundEnabled) return;
  unlockAudio();
  const c = audioContext;
  if (!c || c.state !== 'running') return;
  try {
    let volume = system.soundVolume;
    if (typeof system.getSoundVolume === 'function') volume *= system.getSoundVolume();
    volume = Math.max(0, Math.min(1, Number(volume) || 0));
    if (!volume) return;
    const t = c.currentTime, out = c.createGain();
    out.gain.value = volume * .6; out.connect(c.destination);
    const nodes = [out], sources = [];
    if (system.splatSound) {
      if (!noiseBuffer) {
        noiseBuffer = c.createBuffer(1, Math.ceil(c.sampleRate * .3), c.sampleRate);
        const data = noiseBuffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      const source = c.createBufferSource(); source.buffer = noiseBuffer;
      const filter = c.createBiquadFilter(); filter.type = 'lowpass'; filter.Q.value = 1.3;
      filter.frequency.setValueAtTime(3200, t);
      filter.frequency.exponentialRampToValueAtTime(250, t + .24);
      const gain = c.createGain(); gain.gain.setValueAtTime(.001, t);
      gain.gain.linearRampToValueAtTime(.9, t + .006);
      gain.gain.exponentialRampToValueAtTime(.001, t + .26);
      source.connect(filter); filter.connect(gain); gain.connect(out);
      source.start(t); source.stop(t + .28);
      nodes.push(source, filter, gain); sources.push(source);
    }
    // a recorded scream in the right voice, if the game gave us one (falls back to the synthesised yelp)
    let voiced = false; if (system.screamSound && typeof system.voice === 'function') { try { voiced = !!system.voice(person && person.design ? person.design.gender : 'm', volume); } catch (_) { } }
    if (system.screamSound && !voiced) {
      const voice = c.createOscillator(), gain = c.createGain(), filter = c.createBiquadFilter();
      const pitch = 430 + Math.random() * 180;
      voice.type = 'sawtooth'; voice.frequency.setValueAtTime(pitch * .85, t);
      voice.frequency.exponentialRampToValueAtTime(pitch * 1.5, t + .07);
      voice.frequency.exponentialRampToValueAtTime(pitch * .65, t + .42);
      filter.type = 'bandpass'; filter.frequency.value = 1350; filter.Q.value = 1.2;
      gain.gain.setValueAtTime(.001, t); gain.gain.linearRampToValueAtTime(.5, t + .025);
      gain.gain.exponentialRampToValueAtTime(.001, t + .46);
      voice.connect(filter); filter.connect(gain); gain.connect(out);
      voice.start(t); voice.stop(t + .48);
      nodes.push(voice, filter, gain); sources.push(voice);
    }
    let pending = sources.length;
    const cleanup = () => { for (const n of nodes) { try { n.disconnect(); } catch (_) {} } };
    if (!pending) cleanup();
    for (const source of sources) source.onended = () => { if (--pending === 0) cleanup(); };
  } catch (e) { console.warn('[overpass] pedestrian sound skipped:', e); }
}
function canvas() {
  const c = document.createElement('canvas'); c.width = c.height = 192;
  const x = c.getContext('2d');
  if (!x) throw new Error('Pedestrian canvas unavailable');
  return { c, x };
}
function texture(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function ellipse(x, color, cx, cy, rx, ry) {
  x.fillStyle = color; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); x.fill();
}
function line(x, color, width, ax, ay, bx, by) {
  x.strokeStyle = color; x.lineWidth = width; x.lineCap = 'round';
  x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke();
}
function round(x, color, a, b, w, h, r = 5) {
  x.fillStyle = color; x.beginPath();
  if (typeof x.roundRect === 'function') x.roundRect(a, b, w, h, r); else x.rect(a, b, w, h);
  x.fill();
}
function personFrames(d) {
  const frames = [];
  for (let f = 0; f < 4; f++) {
    const { c, x } = canvas();
    const swing = Math.sin(f * Math.PI / 2), bob = Math.abs(swing) * 2;
    const cx = 96, headY = 44 - bob, shoulderY = 66 - bob;
    const waist = 110 - bob, feet = 178, w = d.broad ? 21 : 16;
    const leftFoot = cx - 10 + swing * 10, rightFoot = cx + 10 - swing * 10;
    if (d.hair === 'long') round(x, d.hairColor, cx - 20, headY - 15, 40, 59, 14);
    if (d.hair === 'ponytail') {
      ellipse(x, d.hairColor, cx + 17, headY + 5, 10, 15);
      line(x, d.hairColor, 12, cx + 20, headY + 9, cx + 25, headY + 35);
    }
    if (d.bag === 'backpack') round(x, d.bagColor, cx - w - 8, shoulderY + 2, w * 2 + 16, 43, 9);
    const legTop = d.outfit === 'dress' ? waist + 29 : waist;
    const legColor = d.outfit === 'dress' || d.outfit === 'shorts' ? d.skin : d.pants;
    line(x, legColor, 12, cx - 8, legTop, leftFoot, feet - 6);
    line(x, legColor, 12, cx + 8, legTop, rightFoot, feet - 6);
    if (d.outfit === 'shorts') {
      line(x, d.pants, 16, cx - 8, waist - 3, cx - 10 + swing * 3, waist + 25);
      line(x, d.pants, 16, cx + 8, waist - 3, cx + 10 - swing * 3, waist + 25);
    }
    ellipse(x, d.shoes, leftFoot - 2, feet - 2, 11, 5);
    ellipse(x, d.shoes, rightFoot + 2, feet - 2, 11, 5);
    if (d.outfit === 'dress') {
      x.fillStyle = d.top; x.beginPath();
      x.moveTo(cx - w + 3, shoulderY); x.lineTo(cx + w - 3, shoulderY);
      x.lineTo(cx + w + 11 + swing * 2, waist + 35);
      x.lineTo(cx - w - 11 + swing * 2, waist + 35); x.closePath(); x.fill();
      round(x, d.accent, cx - w - 1, waist - 8, w * 2 + 2, 5, 1);
    } else {
      round(x, d.top, cx - w, shoulderY, w * 2, waist - shoulderY + 9, 7);
      if (d.outfit === 'jacket') {
        line(x, d.accent, 3, cx, shoulderY + 4, cx, waist + 6);
        round(x, d.accent, cx - w + 4, waist - 6, 8, 3, 1);
        round(x, d.accent, cx + w - 12, waist - 6, 8, 3, 1);
      }
    }
    if (d.pattern === 'stripes') for (let y = shoulderY + 14; y < waist - 5; y += 10)
      line(x, d.accent, 3, cx - w + 4, y, cx + w - 4, y);
    const leftHand = cx - w - 9 - swing * 7, rightHand = cx + w + 9 + swing * 7, handY = waist + 6;
    line(x, d.top, 11, cx - w + 2, shoulderY + 7, cx - w - 7, shoulderY + 27);
    line(x, d.skin, 8, cx - w - 7, shoulderY + 27, leftHand, handY);
    line(x, d.top, 11, cx + w - 2, shoulderY + 7, cx + w + 7, shoulderY + 27);
    line(x, d.skin, 8, cx + w + 7, shoulderY + 27, rightHand, handY);
    line(x, d.skin, 10, cx, headY + 10, cx, shoulderY + 3);
    ellipse(x, d.skin, cx, headY, 15, 19);
    if (d.hair === 'curly') {
      for (let i = 0; i < 7; i++) {
        const a = Math.PI + i * Math.PI / 6;
        ellipse(x, d.hairColor, cx + Math.cos(a) * 15, headY - 6 + Math.sin(a) * 13, 8, 8);
      }
    } else if (d.hair !== 'bald') {
      ellipse(x, d.hairColor, cx, headY - 12, 16, 9);
      round(x, d.hairColor, cx - 16, headY - 11, 7, 17, 3);
      if (d.hair === 'long') round(x, d.hairColor, cx + 10, headY - 10, 8, 35, 4);
    }
    if (d.hat === 'cap') {
      round(x, d.hatColor, cx - 17, headY - 23, 34, 14, 7);
      round(x, d.hatColor, cx - 18, headY - 12, 45, 5, 2);
    } else if (d.hat === 'beanie') {
      ellipse(x, d.hatColor, cx, headY - 17, 18, 14);
      round(x, d.accent, cx - 18, headY - 13, 36, 7, 2);
      ellipse(x, d.hatColor, cx, headY - 32, 5, 5);
    } else if (d.hat === 'sunhat') {
      round(x, d.hatColor, cx - 14, headY - 27, 28, 18, 5);
      ellipse(x, d.hatColor, cx, headY - 9, 30, 5);
      round(x, d.accent, cx - 14, headY - 15, 28, 4, 1);
    }
    if (d.glasses) {
      round(x, '#252931', cx - 13, headY - 1, 11, 6, 2);
      round(x, '#252931', cx + 2, headY - 1, 11, 6, 2);
      line(x, '#252931', 2, cx - 2, headY + 1, cx + 2, headY + 1);
    }
    if (d.bag === 'purse') {
      line(x, d.bagColor, 3, cx - w + 3, shoulderY + 2, cx + w + 9, waist + 12);
      round(x, d.bagColor, cx + w - 2, waist + 7, 23, 22, 5);
      round(x, d.accent, cx + w + 4, waist + 11, 11, 3, 1);
    } else if (d.bag === 'tote') {
      const bx = rightHand - 9, by = handY + 10;
      x.strokeStyle = d.bagColor; x.lineWidth = 3; x.beginPath();
      x.ellipse(rightHand + 2, by - 3, 7, 10, 0, Math.PI, Math.PI * 2); x.stroke();
      round(x, d.bagColor, bx, by, 23, 28, 3);
    }
    frames.push(texture(c));
  }
  return frames;
}
function puddleTexture() {
  const { c, x } = canvas(), r = rng(42);
  const g = x.createRadialGradient(96, 96, 4, 96, 96, 88);
  g.addColorStop(0, 'rgba(160,12,18,.95)'); g.addColorStop(.4, 'rgba(120,8,14,.85)');
  g.addColorStop(.75, 'rgba(80,5,10,.55)'); g.addColorStop(1, 'rgba(40,0,5,0)');
  x.fillStyle = g; x.beginPath();
  for (let i = 0; i < 20; i++) {
    const a = i / 20 * Math.PI * 2, rad = 73 * (.75 + r() * .35);
    const px = 96 + Math.cos(a) * rad, py = 96 + Math.sin(a) * rad;
    if (i === 0) x.moveTo(px, py); else x.lineTo(px, py);
  }
  x.closePath(); x.fill(); return texture(c);
}
let designs = null, puddle = null, leashMat = null;
function shared() {
  if (!designs) {
    const r = rng(79231);
    const clothes = ['#294d70', '#973f4d', '#38705a', '#785587', '#cf9444', '#4b7076', '#b66e59', '#d2c4a6', '#41464f', '#75954e'];
    designs = Array.from({ length: 48 }, (_, i) => ({
      skin: pick(['#f3d2b4', '#e2b48d', '#c68c60', '#a46c47', '#784b33', '#503326'], r),
      hairColor: pick(['#181615', '#38261f', '#70503a', '#b88748', '#d9c181', '#a9a4a0', '#813b27'], r),
      hair: ['short', 'long', 'ponytail', 'curly', 'bald'][i % 5],
      hat: ['none', 'cap', 'none', 'sunhat', 'none', 'beanie'][i % 6],
      hatColor: pick(clothes, r), top: pick(clothes, r),
      pants: pick(['#25374a', '#27252a', '#625247', '#3b4945', '#62687b'], r),
      outfit: ['trousers', 'dress', 'jacket', 'shorts'][i % 4],
      bag: ['none', 'purse', 'none', 'tote', 'backpack', 'none', 'purse'][i % 7],
      bagColor: pick(['#51362b', '#34313c', '#c3a578', '#894b42', '#405767'], r),
      accent: pick(['#eadcc0', '#d5b76b', '#36343b'], r), pattern: i % 5 === 0 ? 'stripes' : 'plain',
      glasses: i % 7 === 0, broad: i % 3 === 0, shoes: i % 4 === 0 ? '#ddd6c7' : '#22242a',
      height: 1.65 + r() * .4, width: .92 + r() * .22, frames: null,
    }));
    for (const d of designs) d.gender = d.outfit === 'dress' || d.hair === 'long' || d.hair === 'ponytail' ? 'f' : 'm'; // who screams how
  }
  return designs;
}
export class PedestrianSystem {
  constructor(scene, world, opts = {}) {
    this.scene = scene; this.world = world;
    this.people = []; this.puddles = []; this.spawnT = 0;
    this.enabled = true; this.onHit = null; this._noCandidatesWarned = false;
    this.soundEnabled = opts.soundEnabled !== false;
    this.soundVolume = Number.isFinite(opts.soundVolume) ? opts.soundVolume : 1;
    this.splatSound = opts.splatSound !== false; this.screamSound = opts.screamSound !== false;
    this.getSoundVolume = opts.getSoundVolume || null;
    installAudioUnlock();
  }
  _removePerson(p, keepDog = false) {
    if (p.sprite.parent) p.sprite.parent.remove(p.sprite); p.mat.dispose(); if (p.design && p.design.frames) for (const t of p.design.frames) t.dispose();
    this._drop3D(p, keepDog);
  }
  // their 3D body (and dog) on / off
  _build3D(p) {
    try { const d = buildDriver(p.look, { stand: true }); d.g.traverse(o => { if (o.isMesh) o.castShadow = true; }); this.scene.add(d.g); p.d3 = d; } catch (e) { console.warn('[overpass] 3D person', e); p.look.style = 's'; return; }
    if (p.dog && !p.dog.o && DOGS) { const D = buildDog(p.dog.breed); this.scene.add(D.g); p.dog.o = D; p.dog.x = p.x; p.dog.z = p.z;
      const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(6), 3)); p.dog.line = new THREE.Line(lg, leashMat || (leashMat = new THREE.LineBasicMaterial({ color: '#7a1f1f' }))); p.dog.line.frustumCulled = false; this.scene.add(p.dog.line); }
  }
  _drop3D(p, keepDog = false) {
    if (p.d3) { this.scene.remove(p.d3.g); try { p.d3.dispose(); } catch { } p.d3 = null; }
    if (p.dog && p.dog.o && !keepDog) { this.scene.remove(p.dog.o.g); p.dog.o = null; }
    if (p.dog && p.dog.line) { this.scene.remove(p.dog.line); p.dog.line.geometry.dispose(); p.dog.line = null; }
  }
  _removePuddle(d) { if (d.mesh.parent) d.mesh.parent.remove(d.mesh); d.mat.dispose(); d.mesh.geometry.dispose(); }
  clear() {
    for (const p of this.people) this._removePerson(p);
    for (const L of this.loose || []) this.scene.remove(L.o.g); this.loose = [];
    for (const d of this.puddles) this._removePuddle(d);
    this.people.length = 0; this.puddles.length = 0; this.spawnT = 0; this._noCandidatesWarned = false;
  }
  _isWalk(s) { return !!s && (!!s.walk || (!s.bridge && !s.tunnel && LOCAL_ROADS.has(s.type))); }
  _height(s, t, x, z) {
    if (s.bridge && Number.isFinite(s.y0) && Number.isFinite(s.y1)) return s.y0 + (s.y1 - s.y0) * t;
    return this.world.heightAt ? this.world.heightAt(x, z) : 0;
  }
  // How many people to keep around: a handful on ordinary streets, the full crowd only among lots of tall buildings (big-city downtowns).
  // Counts buildings of roughly 6+ floors within 180 m; rechecked every few seconds.
  _cap(player) {
    const now = performance.now(); if (this._capT && now - this._capT < 3000) return this._capV;
    this._capT = now; const cells = this.world.bldCells, R = 180; let tall = 0;
    if (cells && cells.size) {
      const ci = Math.floor(player.x / 24), cj = Math.floor(player.z / 24), n = Math.ceil(R / 24), seen = new Set();
      for (let i = ci - n; i <= ci + n; i++) for (let j = cj - n; j <= cj + n; j++) for (const b of cells.get(i + ',' + j) || []) {
        if (seen.has(b) || !Number.isFinite(b.top)) continue; seen.add(b);
        const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2; if (Math.hypot(cx - player.x, cz - player.z) > R) continue;
        const g = this.world.heightAt ? this.world.heightAt(cx, cz) : 0; if (b.top - (Number.isFinite(g) ? g : 0) >= 18) tall++;
      }
    }
    const busy = Math.max(0, Math.min(1, (tall - 4) / 26)); this.busy = busy;
    this._capV = Math.round(MIN_PEOPLE + (MAX_PEOPLE - MIN_PEOPLE) * busy); return this._capV;
  }
  _spawn(player) {
    if (this.people.length >= this._cap(player)) return;
    const cells = this.world.roadCells;
    if (!cells || !cells.size) return;
    const ci = Math.floor(player.x / 24), cj = Math.floor(player.z / 24);
    const n = Math.ceil(SPAWN_FAR / 24) + 1, seen = new Set(), candidates = [];
    for (let i = ci - n; i <= ci + n; i++) for (let j = cj - n; j <= cj + n; j++) {
      for (const s of cells.get(i + ',' + j) || []) {
        if (seen.has(s)) continue; seen.add(s);
        if (!this._isWalk(s)) continue;
        const dx = s.x1 - s.x0, dz = s.z1 - s.z0, len = Math.hypot(dx, dz);
        if (!Number.isFinite(len) || len < 4) continue;
        const t = Math.max(0, Math.min(1, ((player.x - s.x0) * dx + (player.z - s.z0) * dz) / (len * len)));
        if (Math.hypot(s.x0 + dx * t - player.x, s.z0 + dz * t - player.z) <= SPAWN_FAR + 20) candidates.push({ s, len });
      }
    }
    if (!candidates.length) {
      if (!this._noCandidatesWarned) { this._noCandidatesWarned = true; console.warn('[overpass] pedestrians: no eligible paths nearby'); }
      return;
    }
    for (let attempt = 0; attempt < 18; attempt++) {
      const { s, len } = pick(candidates), t = .1 + Math.random() * .8;
      const dx = (s.x1 - s.x0) / len, dz = (s.z1 - s.z0) / len;
      const hw = Number.isFinite(s.hw) ? Math.max(0, s.hw) : 3;
      const side = (Math.random() < .5 ? 1 : -1) * (s.walk ? Math.min(.6, hw * .35) : hw + .85);
      const x = s.x0 + (s.x1 - s.x0) * t + dz * side, z = s.z0 + (s.z1 - s.z0) * t - dx * side;
      const dist = Math.hypot(x - player.x, z - player.z);
      if (dist < SPAWN_NEAR || dist > SPAWN_FAR) continue;
      if (this.people.some(p => Math.hypot(p.x - x, p.z - z) < 3.5)) continue;
      if (!s.bridge && this.world.water && typeof this.world.water.inside === 'function' && this.world.water.inside(x, z)) continue;
      const y = this._height(s, t, x, z); if (!Number.isFinite(y)) continue;
      const look = randomLook(), design = designFromLook(look); design.frames = personFrames(design);
      const mat = new THREE.SpriteMaterial({ map: design.frames[0], transparent: true, depthWrite: false, alphaTest: .25, fog: true });
      const sprite = new THREE.Sprite(mat), scale = design.height / (163 / 192), lift = scale * (181 / 192 - .5);
      sprite.scale.set(scale * design.width, scale, 1); sprite.position.set(x, y + lift, z); sprite.renderOrder = 2;
      this.scene.add(sprite);
      this.people.push({ sprite, mat, design, look, lift, frame: 0, frameT: Math.random(), x, z, y, seg: s, t, side, d3: null, ph: Math.random() * 6,
        dog: DOGS && Math.random() < DOG_P ? { breed: randomBreed(), o: null, x, z, yaw: 0, line: null } : null,
        dir: Math.random() < .5 ? 1 : -1, speed: WALK_SPEED * (.75 + Math.random() * .5), bobPhase: Math.random() * Math.PI * 2 });
      return;
    }
  }
  _hit(p, player) {
    playImpact(this, p); // Play splat + scream immediately BEFORE creating the red puddle.
    if (!puddle) puddle = puddleTexture();
    const size = 1.6 + Math.random() * 1.4;
    const mat = new THREE.MeshBasicMaterial({ map: puddle, transparent: true, opacity: .92, depthWrite: false, side: THREE.DoubleSide, fog: true });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
    mesh.rotation.x = -Math.PI / 2; mesh.position.set(p.x, p.y + .04, p.z); mesh.renderOrder = 1;
    this.scene.add(mesh);
    this.puddles.push({ mesh, mat, life: 18 + Math.random() * 12, fade: 0, age: 0, seg: p.seg, t: p.t });
    if (p.dog && p.dog.o) { this.loose = this.loose || []; const D = p.dog; this.loose.push({ o: D.o, x: D.x, z: D.z, y: p.y, t: 0, ax: D.x - (player ? player.x : p.x), az: D.z - (player ? player.z : p.z) }); }
    this._removePerson(p, true);
    // Keep optional non-audio callbacks supported.
    if (typeof this.onHit === 'function') {
      try { this.onHit(p.x, p.z); } catch (e) { console.warn('[overpass] pedestrian callback:', e); }
    }
  }
  // hit by a weapon (bullet, rocket blast, mine): same splat as being run over
  shoot(p) { const i = this.people.indexOf(p); if (i < 0) return false; this._hit(p, null); this.people.splice(i, 1); return true; }
  update(dt, player) {
    if (!this.enabled || !player || !Number.isFinite(dt) || dt <= 0) return;
    dt = Math.min(dt, .05); this.spawnT -= dt;
    if (this.spawnT <= 0) {
      this.spawnT = .55 + Math.random() * .7; this._spawn(player);
      // left a busy downtown: let the extra people drift away (only ones well out of sight)
      if (this.people.length > this._cap(player)) { let far = -1, fd = 110; for (let i = 0; i < this.people.length; i++) { const p = this.people[i], d = Math.hypot(p.x - player.x, p.z - player.z); if (d > fd) { fd = d; far = i; } } if (far >= 0) { this._removePerson(this.people[far]); this.people.splice(far, 1); } }
    }
    const speed = Math.hypot(player.vx || 0, player.vz || 0), py = player.y || 0;
    for (let i = this.people.length - 1; i >= 0; i--) {
      const p = this.people[i];
      if (Math.hypot(p.x - player.x, p.z - player.z) > DESPAWN) { this._removePerson(p); this.people.splice(i, 1); continue; }
      const s = p.seg, len = Math.hypot(s.x1 - s.x0, s.z1 - s.z0) || 1;
      p.t += p.speed * p.dir * dt / len;
      if (p.t > .92 || p.t < .08) { p.dir *= -1; p.t = Math.max(.08, Math.min(.92, p.t)); }
      p.x = s.x0 + (s.x1 - s.x0) * p.t + (s.z1 - s.z0) / len * p.side;
      p.z = s.z0 + (s.z1 - s.z0) * p.t - (s.x1 - s.x0) / len * p.side;
      const y = this._height(s, p.t, p.x, p.z); if (Number.isFinite(y)) p.y = y + (!s.bridge && this.world.surfaceLift ? this.world.surfaceLift(p.x, p.z) : 0);
      p.bobPhase += dt * 8; p.sprite.position.set(p.x, p.y + p.lift + Math.sin(p.bobPhase) * .025, p.z);
      if (p.d3) this._pose(p, dt, s, len);
      p.frameT += dt * p.speed / WALK_SPEED * 5.5;
      while (p.frameT >= 1) { p.frameT--; p.frame = (p.frame + 1) % 4; p.mat.map = p.design.frames[p.frame]; }
      if (Math.hypot(p.x - player.x, p.z - player.z) < HIT_RADIUS && Math.abs(py - p.y) < 2.2 && speed > 1.5) {
        this._hit(p, player); this.people.splice(i, 1);
      }
    }
    this._lod(player); this._loose(dt, player);
    for (let i = this.puddles.length - 1; i >= 0; i--) {
      const d = this.puddles[i]; d.age += dt;
      if (d.age > d.life) {
        d.fade += dt * .35; d.mat.opacity = Math.max(0, .92 * (1 - d.fade));
        if (d.fade >= 1) { this._removePuddle(d); this.puddles.splice(i, 1); continue; }
      }
      const y = this._height(d.seg, d.t, d.mesh.position.x, d.mesh.position.z);
      if (Number.isFinite(y)) d.mesh.position.y = y + .04;
    }
    while (this.puddles.length > MAX_PUDDLES) this._removePuddle(this.puddles.shift());
  }
}

// which people are 3D: the nearest few within R3D (one new body built per frame, so nothing hitches)
PedestrianSystem.prototype._lod = function (player) {
  const near = []; for (const p of this.people) { p._d = Math.hypot(p.x - player.x, p.z - player.z); if (p._d < R3D) near.push(p); }
  near.sort((a, b) => a._d - b._d); const want = new Set(near.slice(0, CAP3D)); let built = 0;
  for (const p of this.people) {
    if (want.has(p)) { if (!p.d3 && built < 1) { this._build3D(p); built++; } }
    else if (p.d3 && (p._d > R3D + 10 || near.length > CAP3D + 2)) this._drop3D(p);
    p.sprite.visible = !p.d3;
  }
};
// walking: legs, swinging arms (one holding the lead), facing the way they're going; their dog trotting alongside
PedestrianSystem.prototype._pose = function (p, dt, s, len) {
  const d = p.d3, dx = (s.x1 - s.x0) / len * p.dir, dz = (s.z1 - s.z0) / len * p.dir, yaw = Math.atan2(dx, dz), sp = p.speed;
  p.ph += dt * sp * 3.2; d.walk(p.ph, Math.min(1.65, sp / 1.9));
  const a = Math.sin(p.ph), sw = Math.min(1, sp / 2) * 0.22;
  _wa[0].set(-0.24, -0.72, -a * sw + 0.02); _wa[1].set(0.24, -0.72, a * sw + 0.02);
  if (p.dog) _wa[1].set(0.26, -0.6, 0.2); // (the lead)
  d.setArms(_wa);
  d.g.position.set(p.x, p.y + d.standH + Math.abs(Math.sin(p.ph)) * 0.025, p.z); d.g.rotation.set(0, yaw, 0);
  const D = p.dog; if (!D || !D.o) return;
  const px = s.z1 - s.z0, pz = -(s.x1 - s.x0), pl = Math.hypot(px, pz) || 1, out = Math.sign(p.side) || 1;
  const tx = p.x + dx * 1.15 + px / pl * out * 0.5, tz = p.z + dz * 1.15 + pz / pl * out * 0.5, k = Math.min(1, dt * 4);
  const ox = D.x, oz = D.z; D.x += (tx - D.x) * k; D.z += (tz - D.z) * k; const v = Math.hypot(D.x - ox, D.z - oz) / Math.max(1e-3, dt);
  if (v > 0.1) D.yaw = Math.atan2(D.x - ox, D.z - oz);
  let gy = this.world.heightAt ? this.world.heightAt(D.x, D.z) : p.y; if (!Number.isFinite(gy)) gy = p.y; gy += this.world.surfaceLift ? this.world.surfaceLift(D.x, D.z) : 0;
  D.o.g.position.set(D.x, gy, D.z); D.o.g.rotation.y = D.yaw; D.o.step(dt, v, 0.6);
  // the lead: from their hand to the collar
  if (D.line) { const A = d.arms && d.arms[1] && d.arms[1].hand; if (A) A.getWorldPosition(_hp); else _hp.set(p.x, p.y + 0.9, p.z); D.o.head.parent.getWorldPosition(_cp);
    const P = D.line.geometry.attributes.position; P.setXYZ(0, _hp.x, _hp.y, _hp.z); P.setXYZ(1, _cp.x, _cp.y, _cp.z); P.needsUpdate = true; }
};
// a dog whose person was hit bolts, then is gone
PedestrianSystem.prototype._loose = function (dt, player) {
  if (!this.loose || !this.loose.length) return;
  for (let i = this.loose.length - 1; i >= 0; i--) { const L = this.loose[i]; L.t += dt; const l = Math.hypot(L.ax, L.az) || 1, v = 6.5;
    L.x += L.ax / l * v * dt; L.z += L.az / l * v * dt; let gy = this.world.heightAt ? this.world.heightAt(L.x, L.z) : L.y; if (!Number.isFinite(gy)) gy = L.y;
    L.o.g.position.set(L.x, gy, L.z); L.o.g.rotation.y = Math.atan2(L.ax, L.az); L.o.step(dt, v, 0);
    if (L.t > 5) { this.scene.remove(L.o.g); this.loose.splice(i, 1); } }
};

// ---------- grandstand crowd (story mode) ----------
// One texture atlas holding every crowd design in 8 poses, so a whole grandstand is a single instanced draw:
//   0 standing   1 cheering, arms up apart   2 clapping above the head   3 sitting, hands on knees
//   4 sitting, hands apart   5 sitting, clapping   6 booing, hands cupped at the mouth   7 booing, thumbs down
export const CROWD_POSES = 8;
function crowdPerson(x, d, pose) {
  const sit = pose >= 3 && pose <= 5, cx = 96, drop = sit ? 20 : 0, w = d.broad ? 21 : 16;
  const headY = 44 + drop, shoulderY = 66 + drop, waist = 110 + drop;
  // legs
  if (sit) { // seated, seen from the front: short thighs out towards us, shins down
    line(x, d.pants, 14, cx - 8, waist, cx - 14, waist + 16); line(x, d.pants, 14, cx + 8, waist, cx + 14, waist + 16);
    line(x, d.outfit === 'shorts' || d.outfit === 'dress' ? d.skin : d.pants, 11, cx - 14, waist + 16, cx - 14, waist + 46);
    line(x, d.outfit === 'shorts' || d.outfit === 'dress' ? d.skin : d.pants, 11, cx + 14, waist + 16, cx + 14, waist + 46);
    ellipse(x, d.shoes, cx - 16, waist + 49, 10, 5); ellipse(x, d.shoes, cx + 16, waist + 49, 10, 5);
  } else {
    const legC = d.outfit === 'dress' || d.outfit === 'shorts' ? d.skin : d.pants, top = d.outfit === 'dress' ? waist + 29 : waist;
    line(x, legC, 12, cx - 8, top, cx - 11, 172); line(x, legC, 12, cx + 8, top, cx + 11, 172);
    if (d.outfit === 'shorts') { line(x, d.pants, 16, cx - 8, waist - 3, cx - 10, waist + 25); line(x, d.pants, 16, cx + 8, waist - 3, cx + 10, waist + 25); }
    ellipse(x, d.shoes, cx - 13, 176, 11, 5); ellipse(x, d.shoes, cx + 13, 176, 11, 5);
  }
  // body
  if (d.outfit === 'dress' && !sit) { x.fillStyle = d.top; x.beginPath(); x.moveTo(cx - w + 3, shoulderY); x.lineTo(cx + w - 3, shoulderY); x.lineTo(cx + w + 11, waist + 35); x.lineTo(cx - w - 11, waist + 35); x.closePath(); x.fill(); }
  else round(x, d.top, cx - w, shoulderY, w * 2, waist - shoulderY + 9, 7);
  if (d.pattern === 'stripes') for (let y = shoulderY + 14; y < waist - 5; y += 10) line(x, d.accent, 3, cx - w + 4, y, cx + w - 4, y);
  // arms: [elbow, hand] for each side, relative to the shoulder
  const sL = [cx - w + 2, shoulderY + 6], sR = [cx + w - 2, shoulderY + 6];
  const A = {
    0: [[-9, 22], [-12, 44], [9, 22], [12, 44]],
    1: [[-18, -14], [-30, -42], [18, -14], [30, -42]],
    2: [[-16, -16], [-4, -46], [16, -16], [4, -46]],
    3: [[-10, 20], [-8, 40], [10, 20], [8, 40]],
    4: [[-14, 18], [-12, 30], [14, 18], [12, 30]],
    5: [[-14, 18], [2, 24], [14, 18], [-2, 24]],
    6: [[-16, 6], [6, -14], [16, 6], [-6, -14]],
    7: [[-14, 16], [-26, 34], [14, 16], [26, 34]],
  }[pose];
  for (const [s, e, h] of [[sL, A[0], A[1]], [sR, A[2], A[3]]]) {
    const ex = s[0] + e[0], ey = s[1] + e[1], hx = s[0] + h[0], hy = s[1] + h[1];
    line(x, d.top, 11, s[0], s[1], ex, ey); line(x, d.skin, 8, ex, ey, hx, hy); ellipse(x, d.skin, hx, hy, 5, 5);
    if (pose === 7) { line(x, d.skin, 4, hx, hy, hx, hy + 9); } // thumbs down
  }
  // head
  line(x, d.skin, 10, cx, headY + 10, cx, shoulderY + 3);
  ellipse(x, d.skin, cx, headY, 15, 19);
  if (d.hair === 'curly') { for (let i = 0; i < 7; i++) { const a = Math.PI + i * Math.PI / 6; ellipse(x, d.hairColor, cx + Math.cos(a) * 15, headY - 6 + Math.sin(a) * 13, 8, 8); } }
  else if (d.hair !== 'bald') { ellipse(x, d.hairColor, cx, headY - 12, 16, 9); round(x, d.hairColor, cx - 16, headY - 11, 7, 17, 3); if (d.hair === 'long') round(x, d.hairColor, cx + 10, headY - 10, 8, 35, 4); }
  if (d.hat === 'cap') { round(x, d.hatColor, cx - 17, headY - 23, 34, 14, 7); round(x, d.hatColor, cx - 18, headY - 12, 45, 5, 2); }
  else if (d.hat === 'beanie') { ellipse(x, d.hatColor, cx, headY - 17, 18, 14); round(x, d.accent, cx - 18, headY - 13, 36, 7, 2); }
  else if (d.hat === 'sunhat') { round(x, d.hatColor, cx - 14, headY - 27, 28, 18, 5); ellipse(x, d.hatColor, cx, headY - 9, 30, 5); }
  if (d.glasses) { round(x, '#252931', cx - 13, headY - 1, 11, 6, 2); round(x, '#252931', cx + 2, headY - 1, 11, 6, 2); }
  // mouths: open when cheering or booing
  if (pose === 1 || pose === 2 || pose === 5) ellipse(x, '#5a1f1f', cx, headY + 9, 5, 4);
  else if (pose === 6 || pose === 7) ellipse(x, '#3a1414', cx, headY + 9, 4, 5);
}
let CROWD = null;
// returns { tex, designs, cols, rows }: cell for design d, pose p = d * CROWD_POSES + p, laid out left to right, top to bottom
export function crowdAtlas() {
  if (CROWD) return CROWD;
  const all = shared(), designs = all.slice(0, 24), C = 96, cells = designs.length * CROWD_POSES, cols = 16, rows = Math.ceil(cells / cols);
  const c = document.createElement('canvas'); c.width = cols * C; c.height = rows * C; const x = c.getContext('2d');
  designs.forEach((d, di) => { for (let p = 0; p < CROWD_POSES; p++) { const k = di * CROWD_POSES + p; x.save(); x.translate((k % cols) * C, Math.floor(k / cols) * C); x.scale(C / 192, C / 192); crowdPerson(x, d, p); x.restore(); } });
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
  return (CROWD = { tex, designs, cols, rows, canvas: c });
}
