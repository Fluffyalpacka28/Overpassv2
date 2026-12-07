import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// The phone: a little OS drawn into a canvas, shown two ways.
//  - on a screen: the phone button (or ` key) pops it up over the game; tap it with your finger or the mouse
//  - in VR: a real 3D phone on your right hip. Grab it (grip / fist), poke the screen with your other hand's finger.
//    Let go of it gently and it stays where you put it (on the dash, the seat...). Drop or fling it and it springs
//    back to your hip. Squeeze at your hip to call it back from wherever you left it.
// Apps: Messages, Phone, Camera, Travel, Settings, Friends, Overpass, Bank, Maps. What they do is wired up in main.js (api).
export const SW = 540, SH = 1046;
import { PhoneWeb } from './web.js';
const BASE = new URL('../icons/phone/', import.meta.url).href;
const MODEL = new URL('../models/phone.glb', import.meta.url).href;
const APPS = [
  ['msg', 'Messages'], ['call', 'Phone'], ['camera', 'Camera'],
  ['travel', 'Browser'], ['settings', 'Settings'], ['friends', 'Friends'],
  ['overpass', 'Fed Tracker'], ['bank', 'CashYou'], ['maps', 'Maps'],
  ['radio', 'Radio'], ['stash', 'Stash'],
];
const WALLS = ['wall1.jpg', 'wall2.jpg', 'wall3.jpg'];
const QUICK = ['On my way!', 'Race me!', 'Nice one!', 'GG', 'Help!', 'Where are you?'];
export const PLACES = [
  ['Times Square, New York', 40.758, -73.9855], ['Eiffel Tower, Paris', 48.8584, 2.2945], ['Shibuya, Tokyo', 35.6595, 139.7005],
  ['Big Ben, London', 51.5007, -0.1246], ['Sydney Opera House', -33.8568, 151.2153], ['Colosseum, Rome', 41.8902, 12.4922],
  ['Golden Gate, San Francisco', 37.8199, -122.4783], ['Copacabana, Rio', -22.9711, -43.1822], ['Las Vegas Strip', 36.1147, -115.1728],
];
const FONT = 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
const PHOTOS_KEY = 'osm.phone.photos.v1';

export class PhoneOS {
  constructor(api) {
    this.api = api; this.c = document.createElement('canvas'); this.c.width = SW; this.c.height = SH; this.g = this.c.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    this.imgs = {}; this.app = 'home'; this.regions = []; this.dirty = true; this.t = 0; this.drawT = 0; this.threads = new Map([['overpass', { name: 'Overpass', msgs: [], unread: 0, sys: true }]]); this.thread = null; this.customWall = null;
    this.call = null; this.view = null; this.photos = []; this.photoIx = -1; this.cursor = null; this.flash = 0; this.toastT = 0; this.toastMsg = '';
    try { this.wall = Math.max(0, Math.min(3, +localStorage.getItem('osm.phone.wall') || 0)); } catch { this.wall = 0; }
    for (const [k] of APPS) this.img(k + '.png'); for (const w of WALLS) this.img(w);
    try { api.loadWall && api.loadWall().then(d => { if (d) this.setCustomWall(d, true); }); } catch { }
    try { api.loadPhotos && api.loadPhotos().then(p => { if (Array.isArray(p)) { this.photos = p.slice(0, 12); this.dirty = true; } }); } catch { }
  }
  img(name) {
    if (this.imgs[name]) return this.imgs[name];
    const im = new Image(); im.onload = () => { this.dirty = true; }; im.src = BASE + name; return this.imgs[name] = im;
  }
  open(app) {
    // on a screen, Maps is the game's full map: pick any spot by hand
    if (app === 'maps' && !this.api.vr() && this.api.openMap) { try { this.api.sound('click'); } catch { } this.api.openMap(); return; }
    this.app = app; this.view = null; this.thread = null; this.dirty = true; try { this.api.sound && this.api.sound('click'); } catch { } }
  home() { this.app = 'home'; this.view = null; this.call = null; this.dirty = true; }
  get unread() { let n = 0; for (const t of this.threads.values()) n += t.unread; return n; }
  th(id, name) { let t = this.threads.get(id); if (!t) { t = { name: name || 'Driver', msgs: [], unread: 0 }; this.threads.set(id, t); } else if (name) t.name = name; return t; }
  push(t, m, banner) {
    t.msgs.push(m); if (t.msgs.length > 40) t.msgs.shift();
    const reading = this.app === 'msg' && this.thread === t; if (!m.me && !reading) t.unread++;
    if (banner && !m.me && !reading) { this.toastMsg = (t.sys ? '' : t.name + ': ') + m.text; this.toastTo = t; this.toastT = 3.2; }
    this.dirty = true;
  }
  // game news goes in the Overpass thread (quietly)
  notify(text, banner = true) { this.push(this.threads.get('overpass'), { text: String(text).slice(0, 160), t: Date.now() }, banner); }
  // a message from another driver, to this phone only
  dm(id, name, text) { this.push(this.th(id, name), { text: String(text).slice(0, 160), t: Date.now() }, true); }
  sendDm(id, text) { const t = this.th(id); this.push(t, { text, t: Date.now(), me: true }); try { this.api.dm(id, text); } catch { } }
  setCustomWall(data, quiet) { const im = new Image(); im.onload = () => { this.customWall = im; this.dirty = true; }; im.src = data; this.customData = data; if (!quiet) { this.wall = 3; try { localStorage.setItem('osm.phone.wall', '3'); } catch { } } }
  // the camera app's live view area (canvas pixels), or null
  get viewRect() { return this.app === 'camera' && !this.view && !this.call ? { x: 20, y: 150, w: 500, h: 720 } : null; }
  preview(src) { // non-VR: draw the game picture into the viewfinder
    const r = this.viewRect; if (!r || !src) return;
    try {
      const g = this.g, sw = src.width, sh = src.height, a = r.w / r.h; let w = sw, h = sw / a; if (h > sh) { h = sh; w = sh * a; }
      g.save(); this.rr(r.x, r.y, r.w, r.h, 24); g.clip(); g.drawImage(src, (sw - w) / 2, (sh - h) / 2, w, h, r.x, r.y, r.w, r.h); g.restore(); this.tex.needsUpdate = true;
    } catch { }
  }
  update(dt) {
    this.t += dt; if (this.flash > 0) { this.flash = Math.max(0, this.flash - dt * 3); this.dirty = true; }
    if (this.toastT > 0) { this.toastT -= dt; if (this.toastT <= 0) this.dirty = true; }
    if ((this.app === 'overpass' && !this.call) || (this.app === 'travel' && this.web && this.web.live())) this.dirty = true; // the radar sweeps, browser animations
    if (this.call) { this.call.t += dt; this.dirty = true; if (!this.call.done && this.call.t > 1.8) { this.call.done = true; try { this.call.fn && this.call.fn(); } catch { } } if (this.call.t > 3.2) this.call = null; }
    this.drawT -= dt; const live = this.app === 'wics' || this.app === 'bank' || this.app === 'stash' ? 0.3 : this.app === 'maps' || (this.app === 'friends') ? 0.5 : 1;
    if (this.drawT <= 0) { this.drawT = live; this.dirty = true; }
    if (this.dirty) { this.dirty = false; this.draw(); }
  }
  // ---------- input ----------
  // pointer: buttons fire on press; drag areas (the map) pan while you drag and act on a tap (press + release without moving)
  down(x, y) {
    for (let i = this.regions.length - 1; i >= 0; i--) { const r = this.regions[i]; if (r.drag && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) { this.drag = { r, x0: x, y0: y, x, y, moved: false }; return true; } }
    return this.tap(x, y);
  }
  move(x, y) { const D = this.drag; if (!D) return; const dx = x - D.x, dy = y - D.y; D.x = x; D.y = y; if (Math.hypot(x - D.x0, y - D.y0) > 14) D.moved = true; if (D.moved) { try { D.r.drag(dx, dy); } catch { } this.dirty = true; } }
  up(x, y) { const D = this.drag; this.drag = null; if (D && !D.moved) { try { this.api.sound('click'); } catch { } try { D.r.fn(D.x0, D.y0); } catch { } this.dirty = true; } }
  tap(x, y) {
    if (y > SH - 70) { this.home(); try { this.api.sound('click'); } catch { } return true; }
    for (let i = this.regions.length - 1; i >= 0; i--) { const r = this.regions[i]; if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) { try { this.api.sound('click'); } catch { } try { r.fn(); } catch (e) { console.warn('[phone]', e); } this.dirty = true; return true; } }
    return false;
  }
  hit(x, y, w, h, fn) { this.regions.push({ x, y, w, h, fn }); }
  dragArea(x, y, w, h, fn, drag) { this.regions.push({ x, y, w, h, fn, drag }); }
  // ---------- drawing helpers ----------
  rr(x, y, w, h, r) { const g = this.g; g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  txt(s, x, y, size = 26, col = '#fff', w = 600, align = 'left', weight = 600) {
    const g = this.g; g.font = `${weight} ${size}px ${FONT}`; g.fillStyle = col; g.textAlign = align; g.textBaseline = 'alphabetic'; s = String(s);
    if (g.measureText(s).width > w) { while (s.length > 1 && g.measureText(s + '…').width > w) s = s.slice(0, -1); s += '…'; } // cut long text off neatly
    g.fillText(s, x, y);
  }
  wrap(s, x, y, maxW, size, col, lh = 1.25, maxLines = 4) {
    const g = this.g; g.font = `500 ${size}px ${FONT}`; g.fillStyle = col; g.textAlign = 'left'; const words = String(s).split(/\s+/); let line = '', n = 0;
    for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y + n * size * lh); n++; line = w; if (n >= maxLines) return n; } else line = t; }
    if (line) { g.fillText(line, x, y + n * size * lh); n++; } return n;
  }
  btn(x, y, w, h, label, fn, col = '#3d7bff', size = 26, on = true) {
    const g = this.g; this.rr(x, y, w, h, Math.min(24, h / 2)); g.fillStyle = on ? col : 'rgba(255,255,255,.08)'; g.fill();
    this.txt(label, x + w / 2, y + h / 2 + size * 0.36, size, on ? '#fff' : 'rgba(255,255,255,.4)', w - 16, 'center', 700); if (on && fn) this.hit(x, y, w, h, fn);
  }
  card(x, y, w, h, a = 0.62) { const g = this.g; this.rr(x, y, w, h, 26); g.fillStyle = `rgba(12,16,30,${a})`; g.fill(); }
  header(title) {
    this.txt('‹', 30, 128, 56, '#fff', 60, 'left', 400); this.hit(0, 70, 130, 80, () => this.home());
    this.txt(title, SW / 2, 122, 34, '#fff', 380, 'center', 800);
  }
  row(y, title, sub, right, fn, rightCol) {
    this.card(20, y, 500, 92, 0.55); this.txt(title, 44, y + 40, 28, '#fff', right ? 320 : 440, 'left', 700); if (sub) this.txt(sub, 44, y + 74, 20, 'rgba(255,255,255,.65)', right ? 320 : 440, 'left', 500);
    if (right) this.btn(370, y + 18, 130, 56, right, fn, rightCol || '#3d7bff', 24); else if (fn) this.hit(20, y, 500, 92, fn);
  }
  // ---------- screens ----------
  draw() {
    const g = this.g; this.regions = [];
    const wall = this.wall === 3 ? this.customWall : this.imgs[WALLS[this.wall]];
    if (wall && wall.complete && wall.naturalWidth) { const s2 = Math.max(SW / wall.naturalWidth, SH / wall.naturalHeight), w = wall.naturalWidth * s2, h = wall.naturalHeight * s2; g.drawImage(wall, (SW - w) / 2, (SH - h) / 2, w, h); } else { g.fillStyle = '#2a5f9e'; g.fillRect(0, 0, SW, SH); }
    if (this.app !== 'home') { g.fillStyle = 'rgba(6,10,22,.55)'; g.fillRect(0, 0, SW, SH); }
    try {
      if (this.call) this.drawCall();
      else if (this.app === 'home') this.drawHome();
      else this['app_' + this.app]?.();
    } catch (e) { console.warn('[phone] draw', e); }
    this.drawStatus();
    // banner
    if (this.toastT > 0 && this.app !== 'msg') { const a = Math.min(1, this.toastT * 3); g.globalAlpha = a; this.card(16, 56, 508, 96, 0.9); const ic = this.imgs['msg.png']; if (ic.complete && ic.naturalWidth) g.drawImage(ic, 30, 70, 64, 64); this.wrap(this.toastMsg, 108, 94, 396, 22, '#fff', 1.2, 2); g.globalAlpha = 1; this.hit(16, 56, 508, 96, () => { const t = this.toastTo; this.toastT = 0; this.open('msg'); if (t) { this.thread = t; t.unread = 0; } }); }
    // home pill
    this.rr(SW / 2 - 80, SH - 26, 160, 10, 5); g.fillStyle = 'rgba(255,255,255,.85)'; g.fill();
    if (this.cursor) { g.beginPath(); g.arc(this.cursor.x, this.cursor.y, 16, 0, 6.283); g.fillStyle = this.cursor.down ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.25)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2; g.stroke(); }
    if (this.flash > 0) { g.fillStyle = `rgba(255,255,255,${this.flash})`; g.fillRect(0, 0, SW, SH); }
    this.tex.needsUpdate = true;
  }
  drawStatus() {
    const d = new Date(), hh = d.getHours() % 12 || 12, mm = String(d.getMinutes()).padStart(2, '0');
    this.txt(`${hh}:${mm}`, 40, 42, 24, '#fff', 100, 'left', 700);
    const g = this.g; g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) g.fillRect(420 + i * 9, 36 - i * 5, 6, 6 + i * 5);
    this.rr(462, 22, 46, 22, 5); g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.stroke(); g.fillRect(466, 26, 34, 14); g.fillRect(509, 28, 4, 10);
  }
  drawHome() {
    const d = new Date(), g = this.g;
    this.txt(d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).replace(/\s?[AP]M/i, ''), SW / 2, 210, 110, '#fff', 500, 'center', 300);
    this.txt(d.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' }), SW / 2, 256, 26, 'rgba(255,255,255,.9)', 480, 'center', 600);
    APPS.forEach(([k, name], i) => {
      // four to a row (there are more apps than fit three across)
      const cx = 72 + (i % 4) * 132, y = 320 + Math.floor(i / 4) * 178, im = this.imgs[k + '.png'];
      this.rr(cx - 56, y, 112, 112, 28); g.fillStyle = 'rgba(255,255,255,.22)'; g.fill();
      if (im.complete && im.naturalWidth) g.drawImage(im, cx - 48, y + 8, 96, 96);
      this.txt(name, cx, y + 146, 21, '#fff', 128, 'center', 700);
      if (k === 'msg' && this.unread) { g.beginPath(); g.arc(cx + 50, y + 6, 18, 0, 6.283); g.fillStyle = '#ff3b30'; g.fill(); this.txt(String(Math.min(99, this.unread)), cx + 50, y + 14, 20, '#fff', 40, 'center', 800); }
      this.hit(cx - 64, y - 6, 128, 166, () => this.open(k));
    });
  }
  drawCall() {
    const C = this.call, g = this.g; g.fillStyle = 'rgba(8,12,26,.82)'; g.fillRect(0, 0, SW, SH);
    const pulse = 1 + Math.sin(C.t * 6) * 0.06 * (C.done ? 0 : 1);
    g.beginPath(); g.arc(SW / 2, 360, 110 * pulse, 0, 6.283); g.fillStyle = 'rgba(120,170,255,.25)'; g.fill();
    g.beginPath(); g.arc(SW / 2, 360, 86, 0, 6.283); g.fillStyle = '#5b7bd6'; g.fill();
    this.txt(C.name.slice(0, 1).toUpperCase(), SW / 2, 392, 90, '#fff', 200, 'center', 700);
    this.txt(C.name, SW / 2, 540, 40, '#fff', 480, 'center', 800);
    this.txt(C.done ? (C.result || 'Connected') : 'calling' + '.'.repeat(1 + Math.floor(C.t * 3) % 3), SW / 2, 590, 28, 'rgba(255,255,255,.75)', 480, 'center', 500);
    g.beginPath(); g.arc(SW / 2, 860, 52, 0, 6.283); g.fillStyle = '#ff3b30'; g.fill(); this.txt('✕', SW / 2, 878, 50, '#fff', 80, 'center', 700);
    this.hit(SW / 2 - 60, 800, 120, 120, () => { this.call = null; });
  }
  dial(name, fn, result) { this.call = { name, fn: () => { const r = fn(); if (typeof r === 'string') this.call && (this.call.result = r); }, t: 0, done: false, result }; try { this.api.sound('ring'); } catch { } }
  // ---------- apps ----------
  app_msg() {
    const A = this.api, g = this.g;
    if (this.thread) return this.chatView();
    this.header('Messages'); let y = 150;
    // a thread for everyone in your game, plus game news
    for (const p of A.players()) this.th(p.id, p.name);
    const live = new Set(A.players().map(p => p.id));
    const list = [...this.threads.entries()].filter(([id, t]) => t.sys || live.has(id) || t.msgs.length);
    if (list.length < 2) this.wrap(A.net().active ? 'Nobody else is in your game yet.' : 'Join a game (Friends app) to message other drivers. Each message only goes to the phone you send it to.', 40, 820, 460, 23, 'rgba(255,255,255,.75)', 1.25, 4);
    for (const [id, t] of list) {
      const last = t.msgs[t.msgs.length - 1];
      this.card(20, y, 500, 100, 0.55);
      g.beginPath(); g.arc(76, y + 50, 32, 0, 6.283); g.fillStyle = t.sys ? '#3d7bff' : live.has(id) ? '#2f9e6a' : '#555d70'; g.fill(); this.txt(t.name.slice(0, 1).toUpperCase(), 76, y + 61, 30, '#fff', 60, 'center', 800);
      this.txt(t.name, 128, y + 42, 27, '#fff', 300, 'left', 800); this.txt(last ? (last.me ? 'You: ' : '') + last.text : (t.sys ? 'Game news' : 'Say hi'), 128, y + 76, 21, 'rgba(255,255,255,.7)', 340, 'left', 500);
      if (t.unread) { g.beginPath(); g.arc(486, y + 50, 18, 0, 6.283); g.fillStyle = '#ff3b30'; g.fill(); this.txt(String(Math.min(99, t.unread)), 486, y + 58, 20, '#fff', 36, 'center', 800); }
      this.hit(20, y, 500, 100, () => { this.thread = t; this.threadId = id; t.unread = 0; }); y += 110; if (y > 860) break;
    }
  }
  chatView() {
    const A = this.api, g = this.g, t = this.thread, id = this.threadId, live = A.players().some(p => p.id === id);
    this.txt('‹', 30, 128, 56, '#fff', 60, 'left', 400); this.hit(0, 70, 130, 80, () => { this.thread = null; });
    this.txt(t.name, SW / 2, 122, 32, '#fff', 340, 'center', 800);
    this.card(20, 150, 500, t.sys ? 820 : 600, 0.35);
    let y = t.sys ? 950 : 730;
    for (let i = t.msgs.length - 1; i >= 0; i--) {
      const m = t.msgs[i]; g.font = `500 23px ${FONT}`; const tw = g.measureText(m.text).width, w = Math.min(420, tw + 36), lines = Math.min(3, Math.ceil(tw / 384)), h = 22 + lines * 28;
      y -= h + 10; if (y < 160) break; const x = m.me ? 500 - w : 40;
      this.rr(x, y, w, h, 20); g.fillStyle = m.me ? '#3d7bff' : t.sys ? 'rgba(255,255,255,.14)' : '#2f9e6a'; g.fill();
      this.wrap(m.text, x + 18, y + 32, w - 30, 23, '#fff', 1.2, 3);
    }
    if (!t.msgs.length) this.wrap(t.sys ? 'Game news shows up here.' : `Messages to ${t.name} only go to their phone.`, 50, 200, 440, 24, 'rgba(255,255,255,.75)');
    if (t.sys) return;
    QUICK.forEach((q, i) => this.btn(20 + (i % 2) * 254, 770 + Math.floor(i / 2) * 68, 246, 58, q, () => this.sendDm(id, q), '#2c4c8f', 23, live));
    if (!live) this.txt(`${t.name} has left the game`, SW / 2, 985, 22, 'rgba(255,255,255,.7)', 480, 'center', 600);
    else if (!A.vr()) { this.btn(400, 82, 120, 52, 'Type', () => { const m = prompt('Message to ' + t.name); if (m && m.trim()) this.sendDm(id, m.trim().slice(0, 120)); }, '#3d7bff', 22); }
  }
  app_call() {
    if (this.view === 'keypad') return this.keypad();
    this.header('Phone'); const A = this.api, g = this.g; let y = 150;
    this.btn(20, y, 500, 68, '⌨  Keypad', () => { this.view = 'keypad'; this.dialNum = this.dialNum || ''; }, '#2f9e6a', 26); y += 82;
    const pl = A.players();
    this.txt(pl.length ? 'Drivers in your game' : 'Your game', 40, y + 30, 24, 'rgba(255,255,255,.7)', 460, 'left', 700); y += 48;
    if (!pl.length) { this.wrap(A.net().active ? 'Nobody else is here yet.' : 'You are not in a game. Host or join one in the Friends app, then everyone in it shows up here.', 40, y + 28, 460, 24, 'rgba(255,255,255,.75)', 1.25, 4); y += 150; }
    for (const p of pl.slice(0, 6)) {
      const st = A.rideState(p.id);
      this.card(20, y, 500, 138, 0.55);
      g.beginPath(); g.arc(70, y + 48, 28, 0, 6.283); g.fillStyle = '#2f9e6a'; g.fill(); this.txt(p.name.slice(0, 1).toUpperCase(), 70, y + 58, 28, '#fff', 60, 'center', 800);
      this.txt(p.name, 114, y + 42, 27, '#fff', 250, 'left', 800); this.txt(st.note || (fmtD(p.d) + ' away'), 114, y + 74, 20, 'rgba(255,255,255,.7)', 380, 'left', 500);
      this.btn(376, y + 22, 124, 52, 'Message', () => { this.app = 'msg'; this.thread = this.th(p.id, p.name); this.threadId = p.id; this.thread.unread = 0; }, '#3d7bff', 21);
      const acts = st.acts || []; let x = 40;
      for (const a of acts) { const w = a.wide ? 300 : 210; this.btn(x, y + 86, w, 44, a.label, () => A.rideAct(p.id, a.act), a.col || '#2f9e6a', 21); x += w + 12; }
      y += 148; if (y > 880) break;
    }
    this.txt('Services', 40, y + 30, 24, 'rgba(255,255,255,.7)', 460, 'left', 700); y += 46;
    if (y < 900) { this.row(y, 'Tow Truck', 'Puts your car back on its wheels', 'Call', () => this.dial('Tow Truck', () => A.tow())); y += 104; }
    if (y < 900 && A.roadside) this.row(y, 'BBB Roadside', 'A crew drives out and repairs your car', 'Call', () => this.dial('BBB Roadside', () => A.roadside()), '#1a5fc0');
  }
  // the keypad: a T9 dial pad (letters under the numbers), the number you've typed, delete, and the green call button
  keypad() {
    this.header('Keypad'); const A = this.api, g = this.g, n = this.dialNum || '';
    const fmt = d => { if (/^\d{10}$/.test(d)) return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`; if (/^1\d{10}$/.test(d)) return `1-${d.slice(1, 4)}-${d.slice(4, 7)}-${d.slice(7)}`; if (/^\d{4,7}$/.test(d)) return `${d.slice(0, 3)}-${d.slice(3)}`; if (/^\d{8,9}$/.test(d)) return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`; return d; };
    this.txt(n ? fmt(n) : 'Enter a number', SW / 2, 232, n.length > 12 ? 40 : 50, n ? '#fff' : 'rgba(255,255,255,.35)', 420, 'center', n ? 600 : 500);
    if (n) { this.txt('⌫', 482, 236, 40, 'rgba(255,255,255,.8)', 70, 'center', 500); this.hit(440, 180, 90, 80, () => { this.dialNum = n.slice(0, -1); }); }
    const KEYS = [['1', ''], ['2', 'ABC'], ['3', 'DEF'], ['4', 'GHI'], ['5', 'JKL'], ['6', 'MNO'], ['7', 'PQRS'], ['8', 'TUV'], ['9', 'WXYZ'], ['*', ''], ['0', '+'], ['#', '']];
    KEYS.forEach(([d, L], i) => {
      const cx = 120 + (i % 3) * 150, cy = 350 + Math.floor(i / 3) * 132, pr = this.keyFlash && this.keyFlash.k === d && performance.now() - this.keyFlash.t < 160;
      g.beginPath(); g.arc(cx, cy, 58, 0, 6.283); g.fillStyle = pr ? 'rgba(255,255,255,.42)' : 'rgba(255,255,255,.14)'; g.fill();
      this.txt(d, cx, cy + (L ? 8 : 16), d === '*' ? 58 : 46, '#fff', 100, 'center', 500); if (L) this.txt(L, cx, cy + 34, 15, 'rgba(255,255,255,.75)', 100, 'center', 700);
      this.hit(cx - 62, cy - 62, 124, 124, () => { if ((this.dialNum || '').length < 15) this.dialNum = (this.dialNum || '') + d; this.keyFlash = { k: d, t: performance.now() }; this.dirty = true; });
    });
    // call
    g.beginPath(); g.arc(SW / 2, 900, 56, 0, 6.283); g.fillStyle = n ? '#2fbf5b' : 'rgba(47,191,91,.4)'; g.fill(); this.txt('📞', SW / 2, 917, 44, '#fff', 90, 'center', 500);
    this.hit(SW / 2 - 62, 838, 124, 124, () => { if (!n) return; const dig = n.replace(/[^\d+*#]/g, ''); this.dial(fmt(n), () => (A.dialNumber ? A.dialNumber(dig) : 'No answer')); });
    this.btn(20, 868, 120, 60, 'Contacts', () => { this.view = null; }, 'rgba(255,255,255,.18)', 20);
  }
  app_camera() {
    this.header('Camera'); const A = this.api, g = this.g;
    if (this.view === 'gallery' || this.view === 'photo') return this.gallery();
    const r = this.viewRect; this.rr(r.x, r.y, r.w, r.h, 24); g.fillStyle = '#000'; g.fill();
    if (!A.vr()) this.txt('Live view', r.x + 20, r.y + 40, 20, 'rgba(255,255,255,.6)', 200, 'left', 600);
    g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 2; for (let i = 1; i < 3; i++) { g.beginPath(); g.moveTo(r.x + r.w * i / 3, r.y); g.lineTo(r.x + r.w * i / 3, r.y + r.h); g.moveTo(r.x, r.y + r.h * i / 3); g.lineTo(r.x + r.w, r.y + r.h * i / 3); g.stroke(); }
    // shutter
    g.beginPath(); g.arc(SW / 2, 950, 52, 0, 6.283); g.fillStyle = '#fff'; g.fill(); g.beginPath(); g.arc(SW / 2, 950, 60, 0, 6.283); g.strokeStyle = '#fff'; g.lineWidth = 5; g.stroke();
    this.hit(SW / 2 - 70, 880, 140, 140, () => this.snap());
    // last photo
    const last = this.photos[0]; this.rr(40, 905, 90, 90, 16); g.fillStyle = 'rgba(255,255,255,.15)'; g.fill();
    if (last) { const im = this.img2(last.id, last.d); if (im.complete && im.naturalWidth) { g.save(); this.rr(40, 905, 90, 90, 16); g.clip(); g.drawImage(im, 40, 905, 90, 90); g.restore(); } this.hit(40, 905, 90, 90, () => { this.view = 'gallery'; }); }
    this.txt(A.vr() ? 'Back of the phone is the lens' : '', SW - 40, 960, 18, 'rgba(255,255,255,.6)', 160, 'right', 500);
  }
  // photos are data URLs: cache their Image objects by id
  img2(id, data) { return this.imgs['__p' + id] || (this.imgs['__p' + id] = Object.assign(new Image(), { onload: () => { this.dirty = true; }, src: data })); }
  gallery() {
    const g = this.g, A = this.api;
    if (this.view === 'photo' && this.photos[this.photoIx]) {
      const p = this.photos[this.photoIx], im = this.img2(p.id, p.d);
      if (im.complete && im.naturalWidth) { const s = Math.min(500 / im.naturalWidth, 680 / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s; g.drawImage(im, (SW - w) / 2, 160 + (680 - h) / 2, w, h); }
      if (!A.vr()) this.btn(30, 870, 230, 70, 'Save', () => A.savePhoto(p.d), '#3d7bff');
      this.btn(A.vr() ? 155 : 280, 870, 230, 70, 'Delete', () => { this.photos.splice(this.photoIx, 1); A.storePhotos && A.storePhotos(this.photos); this.view = 'gallery'; }, '#c0392b');
      this.hit(0, 70, 130, 80, () => { this.view = 'gallery'; }); return;
    }
    if (!this.photos.length) this.wrap('No photos yet.', 40, 220, 460, 26, 'rgba(255,255,255,.75)');
    this.photos.forEach((p, i) => { const x = 20 + (i % 3) * 170, y = 160 + Math.floor(i / 3) * 170, im = this.img2(p.id, p.d); this.rr(x, y, 160, 160, 14); g.fillStyle = 'rgba(255,255,255,.1)'; g.fill(); if (im.complete && im.naturalWidth) { g.save(); this.rr(x, y, 160, 160, 14); g.clip(); const s = Math.max(160 / im.naturalWidth, 160 / im.naturalHeight); g.drawImage(im, x + (160 - im.naturalWidth * s) / 2, y + (160 - im.naturalHeight * s) / 2, im.naturalWidth * s, im.naturalHeight * s); g.restore(); } this.hit(x, y, 160, 160, () => { this.photoIx = i; this.view = 'photo'; }); });
    this.hit(0, 70, 130, 80, () => { this.view = null; });
  }
  snap() {
    const A = this.api; this.flash = 1; try { A.sound('shutter'); } catch { }
    Promise.resolve(A.capture()).then(d => { if (!d) return; this.photos.unshift({ id: Date.now().toString(36), d, t: Date.now() }); if (this.photos.length > 12) this.photos.length = 12; A.storePhotos && A.storePhotos(this.photos); this.dirty = true; }).catch(() => { });
  }
  app_travel() { // the web browser (web.js)
    if (!this.web) this.web = new PhoneWeb(this);
    this.web.draw();
  }
  app_settings() {
    this.header('Settings'); const A = this.api, g = this.g; let y = 150;
    this.txt('Wallpaper', 40, y + 34, 26, '#fff', 400, 'left', 800); y += 54;
    const tiles = [...WALLS.map(w => this.imgs[w]), this.customWall];
    tiles.forEach((im, i) => {
      const x = 28 + i * 124; this.rr(x, y, 108, 190, 16); g.save(); g.clip();
      if (im && im.complete && im.naturalWidth) { const s2 = Math.max(108 / im.naturalWidth, 190 / im.naturalHeight); g.drawImage(im, x + (108 - im.naturalWidth * s2) / 2, y + (190 - im.naturalHeight * s2) / 2, im.naturalWidth * s2, im.naturalHeight * s2); }
      else { g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x, y, 108, 190); this.txt('+', x + 54, y + 110, 60, 'rgba(255,255,255,.6)', 80, 'center', 300); }
      g.restore();
      if (i === this.wall && im) { this.rr(x - 4, y - 4, 116, 198, 18); g.strokeStyle = '#fff'; g.lineWidth = 5; g.stroke(); }
      this.hit(x, y, 108, 190, () => { if (i === 3 && !im) return this.upload(); this.wall = i; try { localStorage.setItem('osm.phone.wall', String(i)); } catch { } });
    });
    y += 220;
    this.btn(20, y, 500, 76, 'Upload your own picture', () => this.upload(), '#3d7bff', 26, !A.vr()); y += 90;
    if (A.vr()) { this.wrap('Uploading pictures works from the phone on a screen (outside VR). Your picture then shows here too.', 40, y + 24, 460, 22, 'rgba(255,255,255,.75)', 1.25, 3); y += 100; }
    if (this.customWall) { this.btn(20, y, 500, 66, 'Remove my picture', () => { this.customWall = null; this.customData = null; if (this.wall === 3) this.wall = 0; try { localStorage.setItem('osm.phone.wall', String(this.wall)); A.storeWall && A.storeWall(null); } catch { } }, '#555d70', 24); y += 80; }
    this.card(20, y + 10, 500, 120, 0.45); this.txt('Overpass OS', 44, y + 58, 26, '#fff', 300, 'left', 800); this.txt('Version 1.0 · all apps up to date', 44, y + 96, 21, 'rgba(255,255,255,.7)', 440, 'left', 500);
  }
  upload() {
    const A = this.api; if (A.vr() || !A.pickImage) return;
    A.pickImage().then(d => { if (!d) return; this.setCustomWall(d); try { A.storeWall && A.storeWall(d); } catch { } }).catch(() => { });
  }
  app_friends() {
    this.header('Friends'); const A = this.api, net = A.net(); let y = 150;
    if (net.active) {
      this.card(20, y, 500, 140); this.txt(net.role === 'host' ? 'Hosting' : 'In a game', 44, y + 46, 26, '#8fe3b0', 300, 'left', 800); this.txt('Code ' + net.code, 44, y + 96, 40, '#fff', 300, 'left', 800); this.btn(360, y + 40, 140, 60, 'Leave', () => A.leave(), '#c0392b', 24); y += 160;
      const pl = A.players(); this.txt(`${pl.length + 1} driver${pl.length ? 's' : ''}`, 40, y + 30, 24, 'rgba(255,255,255,.7)', 460, 'left', 700); y += 46;
      for (const p of pl.slice(0, 6)) { this.row(y, p.name, fmtD(p.d) + ' away', 'Find', () => A.callPlayer(p), '#2f9e6a'); y += 100; }
    } else {
      this.btn(20, y, 500, 80, 'Host a game here', () => A.host(), '#2f9e6a', 30); y += 104;
      this.txt('Open games', 40, y + 30, 24, 'rgba(255,255,255,.7)', 460, 'left', 700); y += 46;
      const L = A.lobby();
      if (!L.length) this.wrap('No open games right now. Host one and your friends will see it here and in Multiplayer.', 40, y + 30, 460, 23, 'rgba(255,255,255,.75)');
      for (const r of L.slice(0, 6)) { this.row(y, r.name, `${r.place || 'Real world'} · ${r.players} driver${r.players === 1 ? '' : 's'}`, 'Join', () => A.join(r.code), '#3d7bff'); y += 100; }
    }
  }
  app_overpass() {
    this.header('Fed Tracker'); const A = this.api, g = this.g, F = A.fedList(), R = 6000;
    // where things stand in this town (this used to be a banner on the game screen)
    { const I = (A.fedStatus && A.fedStatus()) || { kind: 'none' }, t = I.town || 'this area', dd = v => v < 1000 ? `${Math.round(v / 10) * 10} m` : `${(v / 1000).toFixed(1)} km`;
      const [ic, col, title, sub] = I.kind === 'free' ? ['🕊', '#8fe3b0', `${t} is free`, 'Liberated · drive on to the next town'] : I.kind === 'carrier' ? ['🛸', '#ff8a7a', `Federation over ${t}`, `Destroy the carrier · ${dd(I.d)} away · ${Math.round((I.hp || 0) * 100)}% hull`]
        : I.kind === 'shield' ? ['🛡', '#7ab8ff', `Shield up over ${t}`, `${I.sea ? 'Floating pylons' : 'Shield generators'} down ${I.n - I.left}/${I.n} · nearest ${dd(I.d)}`] : I.kind === 'scan' ? ['📡', '#ffd34a', 'Scanning for Federation forces…', t] : I.kind === 'off' ? ['⏻', '#aab', 'Federation is switched off', 'Turn it back on in Settings'] : ['📡', '#aab', 'No Federation activity here', t];
      this.card(20, 152, 500, 92, 0.6); this.txt(ic, 62, 210, 40, '#fff', 60, 'center', 400); this.txt(title, 104, 192, 26, col, 400, 'left', 800); this.txt(sub, 104, 226, 19, 'rgba(255,255,255,.75)', 400, 'left', 600); }
    const cx = SW / 2, cy = 470, rad = 192;
    // radar: you in the middle, facing up; rings every 2 km
    g.beginPath(); g.arc(cx, cy, rad + 10, 0, 6.283); g.fillStyle = 'rgba(6,20,14,.85)'; g.fill();
    g.strokeStyle = 'rgba(80,255,150,.35)'; g.lineWidth = 2; for (let k = 1; k <= 3; k++) { g.beginPath(); g.arc(cx, cy, rad * k / 3, 0, 6.283); g.stroke(); }
    g.beginPath(); g.moveTo(cx - rad, cy); g.lineTo(cx + rad, cy); g.moveTo(cx, cy - rad); g.lineTo(cx, cy + rad); g.stroke();
    const sw = (this.t * 1.6) % 6.283, grd = g.createConicGradient ? g.createConicGradient(sw - 0.6, cx, cy) : null;
    if (grd) { grd.addColorStop(0, 'rgba(80,255,150,0)'); grd.addColorStop(0.095, 'rgba(80,255,150,.35)'); grd.addColorStop(0.1, 'rgba(80,255,150,0)'); g.beginPath(); g.arc(cx, cy, rad, 0, 6.283); g.fillStyle = grd; g.fill(); }
    for (const f of F) {
      if (f.d > R && f.kind !== 'carrier') continue; const k = Math.min(1, f.d / R), x = cx + Math.sin(f.rel) * k * rad, y = cy - Math.cos(f.rel) * k * rad;
      g.fillStyle = f.dead ? '#888' : '#ff3b30'; g.strokeStyle = '#fff'; g.lineWidth = 2;
      if (f.kind === 'carrier') { g.fillRect(x - 12, y - 7, 24, 14); g.strokeRect(x - 12, y - 7, 24, 14); }
      else if (f.kind === 'jet') { g.beginPath(); g.moveTo(x, y - 10); g.lineTo(x + 8, y + 8); g.lineTo(x - 8, y + 8); g.closePath(); g.fill(); g.stroke(); }
      else if (f.kind === 'car') { g.fillRect(x - 6, y - 9, 12, 18); g.strokeRect(x - 6, y - 9, 12, 18); }
      else if (f.kind === 'gen') { g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillStyle = '#3f9bff'; g.fillRect(-7, -7, 14, 14); g.strokeRect(-7, -7, 14, 14); g.restore(); }
      else { g.beginPath(); g.arc(x, y, 7, 0, 6.283); g.fill(); g.stroke(); }
    }
    g.fillStyle = '#7dffb0'; g.beginPath(); g.moveTo(cx, cy - 12); g.lineTo(cx + 9, cy + 9); g.lineTo(cx - 9, cy + 9); g.closePath(); g.fill();
    this.txt('6 km', cx + rad - 4, cy + rad + 4, 18, 'rgba(125,255,176,.8)', 80, 'right', 600);
    // the list
    let y = 690; const live = F.filter(f => !f.dead), car = live.find(f => f.kind === 'carrier');
    const jets = live.filter(f => f.kind === 'jet').length, subs = live.filter(f => f.kind === 'sub').length; const cars = live.filter(f => f.kind === 'car').length;
    this.card(20, y, 500, 110, 0.6);
    const gens = live.filter(f => f.kind === 'gen').length;
    this.txt(car ? (car.shield ? `Carrier · ${fmtD(car.d)} · SHIELDED (${gens} gen${gens === 1 ? '' : 's'})` : `Carrier · ${fmtD(car.d)} · ${Math.round((car.hp || 0) * 100)}% hull`) : 'No carrier in range', 44, y + 44, 26, car ? '#ff8a7a' : '#8fe3b0', 440, 'left', 800);
    this.txt(`${jets} jet${jets === 1 ? '' : 's'} · ${cars} car${cars === 1 ? '' : 's'} · ${subs} sub${subs === 1 ? '' : 's'} on patrol · ${A.stats().liberated} towns freed`, 44, y + 84, 21, 'rgba(255,255,255,.75)', 450, 'left', 600); y += 126;
    this.btn(20, y, 500, 74, car && car.shield ? 'Route to a shield generator' : 'Route to the carrier', () => A.routeCarrier(), '#c0392b', 26, !!car);
    if (!A.vr()) this.btn(20, y + 88, 500, 66, 'Liberation Log', () => A.openLog(), '#555d70', 24);
  }
  app_radio() {
    // the car radio (radio.js) in your pocket: works on foot too (the music is still coming from the car)
    this.header('Radio'); const A = this.api, R = A.radio ? A.radio() : null; let y = 150;
    if (!R) { this.txt('The radio could not load', SW / 2, 300, 26, 'rgba(255,255,255,.7)', 480, 'center', 600); return; }
    this.card(20, y, 500, 150, 0.6);
    const im = this.imgs['radio.png']; if (im && im.complete && im.naturalWidth) this.g.drawImage(im, 34, y + 18, 110, 110);
    this.txt(R.cur ? R.cur.name : 'Radio off', 160, y + 52, 28, R.cur ? '#fff' : 'rgba(255,255,255,.6)', 340, 'left', 800);
    this.txt(R.cur ? R.sub : (R.scanning ? 'Scanning the airwaves…' : R.count ? `${R.count} stations around here` : 'Tap Scan to find stations'), 160, y + 88, 20, 'rgba(255,255,255,.7)', 340, 'left', 600);
    if (R.cur) { for (let i = 0; i < 4; i++) { const h = 8 + i * 7; this.g.fillStyle = R.sig > [0.15, 0.4, 0.65, 0.85][i] ? '#8fe3b0' : 'rgba(255,255,255,.25)'; this.g.fillRect(160 + i * 12, y + 126 - h, 8, h); } if (R.away) this.txt(R.away, 220, y + 124, 18, 'rgba(255,255,255,.55)', 280, 'left', 600); }
    y += 166;
    this.btn(20, y, 116, 74, '◀', () => { A.radioCmd('prev'); this.dirty = true; }, '#3a4560', 30, true);
    this.btn(148, y, 244, 74, R.cur ? 'Turn off' : 'Turn on', () => { A.radioCmd(R.cur ? 'off' : 'on'); this.dirty = true; }, R.cur ? '#7a3550' : '#2f9e6a', 26, true);
    this.btn(404, y, 116, 74, '▶', () => { A.radioCmd('next'); this.dirty = true; }, '#3a4560', 30, true); y += 88;
    this.btn(20, y, 116, 60, 'Vol –', () => { A.radioCmd('vol', -0.1); this.dirty = true; }, '#3a4560', 22, true);
    this.card(148, y, 244, 60, 0.5); this.g.fillStyle = '#8fe3b0'; this.rr(160, y + 24, Math.max(8, 220 * R.vol), 12, 6); this.g.fill();
    this.btn(404, y, 116, 60, 'Vol +', () => { A.radioCmd('vol', 0.1); this.dirty = true; }, '#3a4560', 22, true); y += 76;
    this.btn(20, y, 500, 56, R.scanning ? 'Scanning…' : 'Scan again', () => { A.radioCmd('scan'); this.dirty = true; }, '#555d70', 22, !R.scanning); y += 70;
    for (const st of R.list.slice(0, 5)) {
      const on = R.cur && R.cur.id === st.id;
      this.card(20, y, 500, 76, on ? 0.85 : 0.5); if (on) { this.rr(20, y, 500, 76, 26); this.g.strokeStyle = '#8fe3b0'; this.g.lineWidth = 3; this.g.stroke(); }
      this.txt(st.name, 44, y + 34, 24, '#fff', 330, 'left', 700); this.txt(st.sub, 44, y + 62, 18, 'rgba(255,255,255,.6)', 330, 'left', 500);
      this.txt(st.dist, 496, y + 46, 19, 'rgba(255,255,255,.75)', 110, 'right', 600);
      this.hit(20, y, 500, 76, () => { A.radioCmd('play', st.id); this.dirty = true; }); y += 84;
    }
  }
  app_wics() {
    // Wicdonald's ordering: opened at the counter or a kiosk (not on the home screen); pay with your points
    // (the same app is the shop till at a Båbka or a gas station: A.wic() says which shop you're at)
    const A = this.api, W = A.wic ? A.wic() : null, g = this.g; let y = 146; this.header(W && W.title || "Wicdonald's");
    if (!W) return;
    const bc = W.color || '#d62828';
    this.card(20, y, 500, 118, 0.7);
    this.g.fillStyle = bc; this.rr(36, y + 18, 82, 82, 20); g.fill(); this.txt(W.logo || 'W', 77, y + 82, 60, W.logoCol || '#ffcc33', 80, 'center', 900);
    const where = W.where === 'kiosk' ? 'Order kiosk · collect at the counter' : W.where === 'counter' ? 'At the counter · served right away' : W.where === 'till' ? 'At the till · paid in points' : W.shop ? 'Walk up to the till to buy something' : 'Walk up to the counter or a kiosk to order';
    this.txt(where, 136, y + 46, 21, W.where ? '#fff' : 'rgba(255,255,255,.65)', 370, 'left', 700);
    this.txt(`${W.score.toLocaleString()} points`, 136, y + 84, 26, '#ffcc33', 230, 'left', 800);
    const st = this.wicMsg && performance.now() - this.wicMsg.t < 4000 ? this.wicMsg.s : W.serving ? 'Your order is coming…' : W.pending ? `${W.pending} waiting at the counter` : W.bag ? `${W.bag} in your bag` : '';
    if (st) this.txt(st, 506, y + 84, 18, 'rgba(255,255,255,.75)', 150, 'right', 600);
    y += 132;
    for (const m of W.menu) {
      const can = m.own || (!!W.where && W.score >= m.price);
      this.card(20, y, 500, 88, 0.5); this.txt(m.icon, 54, y + 58, 38, '#fff', 60, 'center', 400);
      this.txt(m.name, 92, y + 38, 23, '#fff', 260, 'left', 800); this.txt(m.desc, 92, y + 68, 17, 'rgba(255,255,255,.6)', 260, 'left', 600);
      this.btn(372, y + 14, 134, 60, m.own ? (m.on ? 'Put away' : 'Hold') : `${m.price}`, () => { this.wicMsg = { s: A.wicBuy(m.id), t: performance.now() }; this.dirty = true; }, bc, 24, can); y += 96;
    }
  }
  // Stash: the cocaine you've taken. Where it is (your bag, the van you're in, your garages), the GPS to the police or your garage,
  // stashing it at / taking it out of a garage you're standing at, and a buyer to sell it to (better money than the police pay)
  app_stash() {
    this.header('Stash'); const A = this.api, g = this.g; let y = 150; const S = A.stash ? A.stash() : null; if (!S) return;
    const msg = this.stMsg && performance.now() - this.stMsg.t < 4000 ? this.stMsg.s : '';
    const op = o => () => { this.stMsg = { s: A.stashOp(o) || '', t: performance.now() }; this.dirty = true; };
    this.card(20, y, 500, 150, 0.7);
    this.txt('🎒 In your bag', 44, y + 44, 24, 'rgba(255,255,255,.75)', 300, 'left', 700); this.txt(String(S.bag), 496, y + 46, 30, '#fff', 120, 'right', 800);
    this.txt('🚐 In this van', 44, y + 88, 24, 'rgba(255,255,255,.75)', 300, 'left', 700); this.txt(S.van == null ? '–' : String(S.van), 496, y + 90, 30, '#fff', 120, 'right', 800);
    this.txt('🏠 At your garages', 44, y + 132, 24, 'rgba(255,255,255,.75)', 300, 'left', 700); this.txt(String(S.stored), 496, y + 134, 30, '#8fe3b0', 120, 'right', 800); y += 164;
    if (msg) { this.txt(msg, SW / 2, y + 10, 20, '#ffd28a', 490, 'center', 700); } y += 26;
    if (S.here) { // standing at one of your garages
      this.txt(`At ${S.here.name} · ${S.here.n} brick${S.here.n === 1 ? '' : 's'} stashed here`, SW / 2, y + 8, 21, '#fff', 490, 'center', 700); y += 24;
      this.btn(20, y, 242, 74, S.carry ? `Stash ${S.carry} here` : 'Nothing to stash', op('store'), '#2f9e6a', 24, S.carry > 0); this.btn(278, y, 242, 74, S.here.n ? `Take ${S.here.n} in bag` : 'Stash is empty', op('take'), '#3a6fc4', 24, S.here.n > 0 && S.onFoot); y += 88;
      if (S.here.n && !S.onFoot) { this.txt('Get out of the car to take it out', SW / 2, y, 19, 'rgba(255,255,255,.6)', 480, 'center', 600); y += 22; }
    }
    this.btn(20, y, 500, 70, `🚓 GPS · Police station · $${S.police}/brick`, op('police'), '#2b4fa8', 24, S.carry > 0); y += 82;
    this.btn(20, y, 500, 70, S.garages ? '🏠 GPS · Stash it at my garage' : '🏠 Build a garage to stash it', op('garage'), '#5a4bb0', 24, S.garages > 0 && S.carry > 0); y += 92;
    if (S.deal) {
      this.card(20, y, 500, 132, 0.7); this.txt(`💬 ${S.deal.name} is waiting`, 44, y + 42, 26, '#fff', 450, 'left', 800);
      this.txt(`$${S.deal.price.toLocaleString()} a brick · ${S.deal.dist} · ${S.deal.left}`, 44, y + 78, 21, '#8fe3b0', 450, 'left', 700);
      this.txt('Bring it in your bag or the van', 44, y + 112, 19, 'rgba(255,255,255,.6)', 450, 'left', 600); y += 146;
      this.btn(20, y, 330, 70, 'GPS · Meet the buyer', op('meet'), '#2f9e6a', 25); this.btn(362, y, 158, 70, 'Cancel', op('cancel'), '#8b3c46', 24); y += 84;
    } else { this.btn(20, y, 500, 74, S.total ? '💬 Find a buyer · street price' : '💬 Find a buyer · you have nothing', op('buyer'), '#2f9e6a', 25, S.total > 0); y += 88; }
    this.wrap('Buyers pay far more than the police, but someone may be watching. The police pay less, and they clear your wanted level.', 30, y + 22, 480, 19, 'rgba(255,255,255,.55)', 1.3, 3);
  }
  app_bank() {
    this.header('CashYou'); const A = this.api, g = this.g; let y = 150;
    // two pots, like GTA Online: cash on you (lost if you quit without banking it) and your CashYou balance (kept for next time).
    // Deposit from here anywhere; withdrawing needs a CashYou ATM (or the cash machine at your garage). Paying uses cash first.
    const on = Math.floor(A.cash ? A.cash() : A.score()), bank = A.banked ? A.banked() : 0, atm = A.atAtm ? A.atAtm() : true;
    this.card(20, y, 242, 170, 0.7); this.card(278, y, 242, 170, 0.7);
    this.txt('Cash on you', 141, y + 46, 24, 'rgba(255,255,255,.7)', 220, 'center', 700); this.txt('$' + on.toLocaleString(), 141, y + 112, on > 99999 ? 38 : 48, '#fff', 220, 'center', 800);
    this.txt('CashYou balance', 399, y + 46, 24, 'rgba(255,255,255,.7)', 220, 'center', 700); this.txt('$' + bank.toLocaleString(), 399, y + 112, bank > 99999 ? 38 : 48, '#8fe3b0', 220, 'center', 800);
    this.txt(atm ? '💳 Card in a cash machine · withdraw below' : 'Banked money is safe and kept for next time', SW / 2, y + 152, 19, atm ? '#8fe3b0' : 'rgba(255,255,255,.6)', 480, 'center', 600); y += 186;
    if (A.bankOp) {
      const op = (o, a) => () => { A.bankOp(o, a); this.dirty = true; };
      this.btn(20, y, 242, 74, 'Deposit all', op('in', 'all'), '#2f9e6a', 25, on > 0); this.btn(278, y, 242, 74, atm ? 'Withdraw all' : 'Withdraw · ATM', op('out', 'all'), '#3a6fc4', atm ? 25 : 22, bank > 0 && atm); y += 86;
      this.btn(20, y, 242, 74, 'Deposit $1,000', op('in', 1000), '#2f9e6a', 25, on > 0); this.btn(278, y, 242, 74, atm ? 'Withdraw $1,000' : 'at a cash machine', op('out', 1000), '#3a6fc4', atm ? 25 : 22, bank > 0 && atm); y += 96;
    }
    const b = A.bonus(); this.btn(20, y, 500, 76, b.ready ? `Collect daily bonus +${b.amount}` : `Daily bonus collected · back ${b.when}`, b.ready ? () => A.collectBonus() : null, '#2f9e6a', 28, b.ready); y += 110;
    this.row(y, 'Scratch-offs saved', `${A.tickets()} ticket${A.tickets() === 1 ? '' : 's'} in your garage`); y += 104;
    this.row(y, 'Teleport fee', A.tpCost() ? `${A.tpCost().toLocaleString()} per trip` : 'Free'); y += 104;
  }
  // a real map you can pan (drag) and zoom; tap a spot to drop a pin, then route there
  app_maps() {
    this.header('Maps'); const A = this.api, g = this.g, me = A.myLatLon(); if (!me) { this.wrap('Maps work in World Drive.', 40, 220, 460, 26, '#fff'); return; }
    const M = this.map || (this.map = { lat: me.lat, lon: me.lon, z: 16, follow: true, pin: null });
    if (M.follow) { M.lat = me.lat; M.lon = me.lon; }
    const X = 20, Y = 150, W = 500, H = 640, n = 256 * Math.pow(2, M.z);
    const wx = lon => (lon + 180) / 360 * n, wy = lat => { const r = lat * Math.PI / 180; return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n; };
    const lonOf = px => px / n * 360 - 180, latOf = py => { const t = Math.PI - 2 * Math.PI * py / n; return 180 / Math.PI * Math.atan(0.5 * (Math.exp(t) - Math.exp(-t))); };
    const cx = wx(M.lon), cy = wy(M.lat), toS = (la, lo) => [X + W / 2 + wx(lo) - cx, Y + H / 2 + wy(la) - cy];
    g.save(); this.rr(X, Y, W, H, 26); g.clip(); g.fillStyle = '#dfe6dc'; g.fillRect(X, Y, W, H);
    if (!this.noTiles) {
      const tx0 = Math.floor((cx - W / 2) / 256), tx1 = Math.floor((cx + W / 2) / 256), ty0 = Math.floor((cy - H / 2) / 256), ty1 = Math.floor((cy + H / 2) / 256), N = Math.pow(2, M.z);
      for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
        if (ty < 0 || ty >= N) continue; const k = `${M.z}/${((tx % N) + N) % N}/${ty}`, im = this.tile(k);
        if (im.complete && im.naturalWidth) g.drawImage(im, X + W / 2 + tx * 256 - cx, Y + H / 2 + ty * 256 - cy, 256, 256);
      }
      try { g.getImageData(X + 2, Y + 2, 1, 1); } catch { this.noTiles = true; this.dirty = true; } // a tile without permission would break the screen: stop using tiles
    }
    // route, pin, carrier, you
    const R = A.routeLL ? A.routeLL() : null;
    if (R && R.length > 1) { g.beginPath(); R.forEach(([la, lo], i) => { const [x, y] = toS(la, lo); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.strokeStyle = 'rgba(40,120,255,.85)'; g.lineWidth = 8; g.lineJoin = 'round'; g.stroke(); }
    const c = A.carrierLL ? A.carrierLL() : null; if (c) { const [x, y] = toS(c.lat, c.lon); g.fillStyle = '#ff3b30'; g.fillRect(x - 14, y - 8, 28, 16); g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(x - 14, y - 8, 28, 16); }
    if (M.pin) { const [x, y] = toS(M.pin.lat, M.pin.lon); g.fillStyle = '#e8384f'; g.beginPath(); g.arc(x, y - 30, 16, Math.PI, 0); g.lineTo(x, y); g.closePath(); g.fill(); g.beginPath(); g.arc(x, y - 30, 6, 0, 6.283); g.fillStyle = '#fff'; g.fill(); }
    { const [x, y] = toS(me.lat, me.lon); g.save(); g.translate(x, y); g.rotate(me.heading); g.beginPath(); g.moveTo(0, -16); g.lineTo(11, 12); g.lineTo(0, 6); g.lineTo(-11, 12); g.closePath(); g.fillStyle = '#1f6bff'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); g.restore(); }
    g.restore();
    this.txt('© OpenStreetMap contributors', X + W - 12, Y + H - 12, 15, 'rgba(0,0,0,.6)', 300, 'right', 600);
    this.dragArea(X, Y, W, H, (px, py) => { M.pin = { lat: latOf(cy + py - (Y + H / 2)), lon: lonOf(cx + px - (X + W / 2)) }; }, (dx, dy) => { M.follow = false; const ncx = cx - dx, ncy = cy - dy; M.lon = lonOf(ncx); M.lat = latOf(ncy); });
    // zoom
    this.btn(X + W - 74, Y + 14, 60, 60, '+', () => { M.z = Math.min(18, M.z + 1); }, 'rgba(20,24,36,.8)', 34);
    this.btn(X + W - 74, Y + 84, 60, 60, '−', () => { M.z = Math.max(5, M.z - 1); }, 'rgba(20,24,36,.8)', 34);
    this.btn(X + 14, Y + 14, 60, 60, '◎', () => { M.follow = true; }, M.follow ? '#1f6bff' : 'rgba(20,24,36,.8)', 30);
    // actions
    const gi = A.gps();
    this.btn(20, 806, 500, 74, M.pin ? 'Route to the pin' : 'Tap the map to drop a pin', () => { A.routeTo(M.pin.lat, M.pin.lon); M.pin = null; }, '#2f9e6a', 25, !!M.pin);
    this.btn(20, 892, 500, 60, gi ? 'Clear route' : 'Drag to move · + / − to zoom', () => A.clearGps(), '#555d70', 22, !!gi);
  }
  tile(k) {
    const T = this.tiles || (this.tiles = new Map()); let im = T.get(k);
    if (!im) { im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => { this.dirty = true; }; im.src = `https://tile.openstreetmap.org/${k}.png`; T.set(k, im); if (T.size > 90) T.delete(T.keys().next().value); }
    return im;
  }
}
const fmtD = d => d == null ? '?' : d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1) + ' km';

// ---------- the phone on a screen (not VR) ----------
export class PhoneScreen {
  constructor(os) {
    this.os = os; const el = this.el = document.createElement('div'); el.className = 'phone-ui'; el.hidden = true;
    el.innerHTML = '<div class="ph-body"><div class="ph-notch"></div></div>'; const body = el.firstChild; body.appendChild(os.c);
    os.c.className = 'ph-screen';
    const pos = e => { const r = os.c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * SW, (e.clientY - r.top) / r.height * SH]; };
    os.c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { os.c.setPointerCapture(e.pointerId); } catch { } os.down(...pos(e)); });
    os.c.addEventListener('pointermove', e => { if (os.drag) os.move(...pos(e)); });
    os.c.addEventListener('pointerup', e => { if (os.drag) os.up(...pos(e)); });
    el.addEventListener('pointerdown', e => { if (e.target === el) this.close(); });
    document.body.appendChild(el);
  }
  get open_() { return !this.el.hidden; }
  open() { this.el.hidden = false; this.os.dirty = true; requestAnimationFrame(() => this.el.classList.add('in')); }
  close() { this.el.classList.remove('in'); setTimeout(() => { if (!this.el.classList.contains('in')) this.el.hidden = true; }, 220); }
  toggle() { this.open_ ? this.close() : this.open(); }
}

// ---------- the phone in VR ----------
const PH_SCALE = 0.0507;            // the model is 3.16 units tall: a 16 cm phone
const GRAB_R = 0.13;               // metres from the grip point that a hand can grab from
const SCR = { x0: -0.675, x1: 0.675, y0: -1.17, y1: 1.445, z: 0.1115 };
export class PhoneVR {
  constructor(scene, os, renderer) {
    this.scene = scene; this.os = os; this.renderer = renderer; this.root = new THREE.Group(); this.root.name = 'phone'; this.root.visible = false; scene.add(this.root);
    this.state = 'hip'; this.local = new THREE.Matrix4(); this.vel = new THREE.Vector3(); this.t = 0; this.hist = []; this.holder = null; this.ready = false;
    this._m = new THREE.Matrix4(); this._m2 = new THREE.Matrix4(); this._p = new THREE.Vector3(); this._q = new THREE.Quaternion(); this._s = new THREE.Vector3(); this._v = new THREE.Vector3();
    new GLTFLoader().loadAsync(MODEL).then(g => {
      const m = g.scene; m.scale.setScalar(PH_SCALE); this.model = m; this.root.add(m);
      m.traverse(o => { if (o.isMesh) { o.castShadow = false; if (o.name === 'Touchscreen_Display') o.visible = false; } });
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(SCR.x1 - SCR.x0, SCR.y1 - SCR.y0), new THREE.MeshBasicMaterial({ map: os.tex, toneMapped: false }));
      scr.position.set((SCR.x0 + SCR.x1) / 2, (SCR.y0 + SCR.y1) / 2, SCR.z); m.add(scr); this.screen = scr;
      // the camera app's live view: a render from the lens on the back
      this.rt = new THREE.WebGLRenderTarget(300, 432); this.cam = new THREE.PerspectiveCamera(62, 500 / 720, 0.05, 1500);
      const lens = m.getObjectByName('Camera_Lens_Primary'); this.lens = lens || m;
      this.vf = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.rt.texture, toneMapped: false })); this.vf.visible = false; m.add(this.vf);
      // grab handle: a see-through ball behind the phone, centred on the grip point (where your palm goes). It glows when a hand can grab.
      this.gripPt = new THREE.Object3D(); this.gripPt.position.set(0, -0.02, -0.048); this.root.add(this.gripPt); // a little off the back, so the holding hand wraps it instead of passing through the screen
      this.ball = new THREE.Mesh(new THREE.SphereGeometry(GRAB_R * 0.6, 20, 14), new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
      this.ball.renderOrder = 5; this.gripPt.add(this.ball);
      // its own copy of the body material, so a case can tint it
      m.traverse(o => { if (o.isMesh && o.material && /Chassis|Accent/.test(o.material.name || '')) { o.material = o.material.clone(); (this.caseMats = this.caseMats || []).push({ m: o.material, base: o.material.color.clone(), r: o.material.roughness, met: o.material.metalness, accent: /Accent/.test(o.material.name) }); } });
      this.ready = true; if (this.caseCol !== undefined) this.setCase(this.caseCol, this.caseClear);
    }).catch(e => console.warn('[phone] model:', e));
  }
  // a phone case: tint the body (col '' = no case)
  setCase(col, clear) {
    this.caseCol = col; this.caseClear = clear; if (!this.caseMats) return;
    for (const c of this.caseMats) {
      if (!col) { c.m.color.copy(c.base); c.m.roughness = c.r; c.m.metalness = c.met; }
      else { c.m.color.copy(c.base).lerp(new THREE.Color(col), clear ? 0.35 : c.accent ? 0.7 : 0.85); if (c.accent) c.m.color.multiplyScalar(0.8); c.m.roughness = clear ? 0.15 : 0.55; c.m.metalness = clear ? c.met : 0.05; }
      c.m.needsUpdate = true;
    }
  }
  // where the phone rides: on your right hip (car frame: the driver faces +Z, their right is -X)
  hipLocal(headL, out) {
    if (this.hipY == null || Math.abs(headL.y - this.hipY) > 0.6) this.hipY = headL.y; else this.hipY += (Math.max(this.hipY, headL.y) - this.hipY) * 0.02; // only creeps up, never chases you down
    this._p.set(headL.x, this.hipY, headL.z).add(this._v.set(-0.24, -0.55, 0.12));
    this._q.setFromEuler(new THREE.Euler(-1.2, 0, 0.25, 'YXZ'));
    return out.compose(this._p, this._q, this._s.set(1, 1, 1));
  }
  update(dt, ctx) {
    const { vr, camera, car, on } = ctx; this.root.visible = !!(on && this.ready); if (!this.root.visible) { this.release(); this.state = 'hip'; return; }
    car.updateMatrixWorld(); const carW = car.matrixWorld, carInv = this._m2.copy(carW).invert();
    const headW = camera.getWorldPosition(new THREE.Vector3()), headL = headW.clone().applyMatrix4(carInv), hip = this.hipLocal(headL, new THREE.Matrix4());
    const phoneW = this.root.getWorldPosition(new THREE.Vector3());
    // ---- grabbing ----
    // any part of the hand (palm, controller, wrist or fingertip) inside the grab ball + grip button / trigger / fist / pinch = grab.
    // holding only needs a light grip, and a brief flicker of the button or tracking doesn't drop it
    const gpW = this.gripPt.getWorldPosition(new THREE.Vector3()); let hover = false;
    if (this.holder && !this.holder.src) this.drop(vr);
    for (const h of vr.hands || []) {
      if (!h.src) continue;
      const g = this.gripVal(h), was = h._phSq || 0; h._phSq = g;
      if (h === this.holder) {
        if (g > 0.15) this.letGo = 0; else { this.letGo = (this.letGo || 0) + dt; if (this.letGo > 0.12) this.drop(vr); }
        continue;
      }
      const d = this.handDist(h, gpW, vr), inRange = d < GRAB_R;
      if (inRange && this.holder == null) { hover = true; if (!h._phHover) { h._phHover = true; try { vr.pulse(0.15, 12, h.src.handedness); } catch { } } } else h._phHover = false;
      const start = g > 0.45 && was <= 0.45;
      if (g > 0.45 && this.holder == null && inRange && (start || (!h.grabbed && !h.stick && !h.mir))) this.grab(h, vr);
      else if (g > 0.45 && this.holder == null && this.state === 'placed') {
        const hp = new THREE.Vector3().setFromMatrixPosition(hip).applyMatrix4(carW); if (this.handDist(h, hp, vr) < 0.18) { this.summonT = (this.summonT || 0) + dt; if (this.summonT > 0.35) { this.summonT = 0; this.startReturn(); try { vr.pulse(0.3, 25); } catch { } } } else this.summonT = 0;
      }
    }
    if (this.ball) { const want = this.holder ? 0 : hover ? 0.32 : 0.07; const m = this.ball.material; m.opacity += (want - m.opacity) * Math.min(1, dt * 14); m.color.setHex(hover ? 0x7dffb0 : 0x9fd8ff); this.ball.visible = m.opacity > 0.01; }
    // ---- move ----
    if (this.state === 'held' && this.holder) {
      const A = this.anchor(this.holder);
      if (A !== this.anchorObj) { // tracking switched (hands <-> controllers): re-seat without a jump
        A.updateMatrixWorld(true); this.offset = new THREE.Matrix4().copy(A.matrixWorld).invert().multiply(this.root.matrixWorld); this.anchorObj = A;
      }
      A.updateMatrixWorld(true); const w = this._m.multiplyMatrices(A.matrixWorld, this.offset);
      this.local.multiplyMatrices(carInv, w);
      const p = new THREE.Vector3().setFromMatrixPosition(this.local); this.hist.push({ p, t: performance.now() }); while (this.hist.length > 8) this.hist.shift();
    } else if (this.state === 'hip') this.local.copy(hip);
    else if (this.state === 'fall') {
      this.t += dt; const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); this.local.decompose(p, q, s);
      this.vel.y -= 9.8 * dt; p.addScaledVector(this.vel, dt); q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(dt * 4, dt * 2, 0))); this.local.compose(p, q, s);
      if (this.t > 0.3) this.startReturn();
    } else if (this.state === 'return') {
      this.t += dt; const k = Math.min(1, this.t / 0.45), e = 1 - Math.pow(1 - k, 3);
      const p0 = new THREE.Vector3(), q0 = new THREE.Quaternion(), s0 = new THREE.Vector3(), p1 = new THREE.Vector3(), q1 = new THREE.Quaternion(); this.from.decompose(p0, q0, s0); hip.decompose(p1, q1, s0);
      this.local.compose(p0.lerp(p1, e), q0.slerp(q1, e), s0.set(1, 1, 1));
      if (k >= 1) { this.state = 'hip'; try { vr.pulse(0.25, 20); } catch { } }
    } else if (this.state === 'placed') {
      const p = new THREE.Vector3().setFromMatrixPosition(this.local); if (p.distanceTo(headL) > 1.8) this.startReturn(); // left behind somewhere silly
    }
    this._m.multiplyMatrices(carW, this.local); this._m.decompose(this.root.position, this.root.quaternion, this.root.scale);
    this.root.updateMatrixWorld(true);
    // ---- poking the screen ----
    if (this.screen) this.touch(vr);
  }
  // closest any part of this hand gets to a world point
  handDist(h, pt, vr) {
    let d = Infinity; const q = new THREE.Vector3(), J = h.tracked && h.hand && h.hand.joints;
    const pts = [];
    if (vr.palmPos) pts.push(vr.palmPos(h, new THREE.Vector3()));
    if (!h.tracked) pts.push(h.grip.getWorldPosition(new THREE.Vector3()));
    if (J) for (const n of ['wrist', 'middle-finger-phalanx-proximal', 'index-finger-tip', 'middle-finger-tip', 'thumb-tip']) if (J[n] && J[n].visible) pts.push(J[n].getWorldPosition(new THREE.Vector3()));
    if (vr.poke) pts.push(vr.poke(h, q.clone()));
    for (const p of pts) d = Math.min(d, p.distanceTo(pt));
    return d;
  }
  // take the phone: it keeps the angle it had, and its grip point drops into your palm
  grab(h, vr) {
    h.grabbed = false; h.stick = false; h.mir = null; h.phone = true; this.holder = h; this.letGo = 0; this.summonT = 0;
    const A = this.anchor(h); A.updateMatrixWorld(true); this.root.updateMatrixWorld(true); this.anchorObj = A;
    const inv = new THREE.Matrix4().copy(A.matrixWorld).invert();
    this.offset = new THREE.Matrix4().multiplyMatrices(inv, this.root.matrixWorld);
    const palm = (vr.palmPos ? vr.palmPos(h, new THREE.Vector3()) : A.getWorldPosition(new THREE.Vector3())).applyMatrix4(inv), gp = this.gripPt.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv);
    this.offset.premultiply(new THREE.Matrix4().makeTranslation(palm.x - gp.x, palm.y - gp.y, palm.z - gp.z));
    this.state = 'held'; this.hist = [];
    try { vr.pulse(0.5, 35, h.src.handedness); } catch { }
  }
  // what the phone rides on: the controller's grip, or with tracked hands the wrist joint (three.js never moves the grip for tracked hands)
  anchor(h) {
    const J = h.tracked && h.hand && h.hand.joints, w = J && J['wrist'];
    return w && w.visible ? w : h.grip;
  }
  // how hard a hand is gripping, 0..1 (controller grip button, or a fist / pinch with tracked hands)
  gripVal(h) {
    if (h.tracked) return Math.max(h.fist || 0, (h.pinch || 0) * 0.9);
    const gp = h.src && h.src.gamepad; if (!gp) return 0; const v = i => { const b = gp.buttons[i]; return b ? Math.max(b.value || 0, b.pressed ? 0.6 : 0) : 0; };
    return Math.max(v(1), v(0)); // grip button or trigger
  }
  // is a world point within `pad` metres of the phone's body? (its box, not just its centre)
  near(pw, pad) {
    if (!this.model) return false; if (!this._box) { this._box = new THREE.Box3(); this._inv = new THREE.Matrix4(); }
    if (!this._lbox) { this.root.updateMatrixWorld(true); this._lbox = new THREE.Box3().setFromObject(this.model); this._lbox.applyMatrix4(this._inv.copy(this.root.matrixWorld).invert()); }
    const l = pw.clone().applyMatrix4(this._inv.copy(this.root.matrixWorld).invert()); return this._lbox.distanceToPoint(l) < pad;
  }
  drop(vr) {
    const h = this.holder; if (!h) return; h.phone = false; this.holder = null;
    // how fast was the hand going (in the car's frame)? a gentle let-go places it; a drop or a fling sends it home
    let v = new THREE.Vector3(); const H = this.hist.filter(q => performance.now() - q.t < 260); if (H.length > 2) { const a = H[0], b = H[H.length - 1], dtt = Math.max(0.016, (b.t - a.t) / 1000); v.subVectors(b.p, a.p).divideScalar(dtt); }
    if (v.length() > 1.1) { this.state = 'fall'; this.t = 0; this.vel.copy(v); }
    else { this.state = 'placed'; try { vr.pulse(0.2, 15, h.src && h.src.handedness); } catch { } }
  }
  release() { if (this.holder) { this.holder.phone = false; this.holder = null; } }
  startReturn() { this.release(); this.state = 'return'; this.t = 0; this.from = this.local.clone(); }
  touch(vr) {
    let best = null;
    for (const h of vr.hands || []) {
      if (!h.src || h === this.holder) continue; const tip = vr.poke ? vr.poke(h, new THREE.Vector3()) : h.grip.getWorldPosition(new THREE.Vector3());
      const l = this.screen.worldToLocal(tip.clone()); // plane units: model units (1 = 5 cm)
      const W = SCR.x1 - SCR.x0, H = SCR.y1 - SCR.y0; if (Math.abs(l.x) > W / 2 + 0.1 || Math.abs(l.y) > H / 2 + 0.1 || l.z > 1.2 || l.z < -0.8) continue;
      if (!best || l.z < best.l.z) best = { h, l };
    }
    const os = this.os;
    if (!best) { if (os.cursor) { os.cursor = null; os.dirty = true; } if (this.down) os.up(-1, -1); this.down = false; return; }
    const W = SCR.x1 - SCR.x0, H = SCR.y1 - SCR.y0, x = (best.l.x / W + 0.5) * SW, y = (0.5 - best.l.y / H) * SH;
    const pressed = this.down ? best.l.z < 0.5 : best.l.z < 0.32; // presses about 1.5 cm above the glass, so your finger doesn't sink into the phone
    os.cursor = { x, y, down: pressed }; os.dirty = true;
    if (pressed && !this.down) { os.down(x, y); try { vr.pulse(0.35, 18, best.h.src.handedness); } catch { } }
    else if (pressed) os.move(x, y);
    else if (this.down) os.up(x, y);
    this.down = pressed;
  }
  // the camera app's live view, rendered from the lens on the back (called before the main render)
  renderView(scene) {
    if (!this.ready || !this.root.visible) return; const r = this.os.viewRect; this.vf.visible = !!r; if (!r) return;
    const W = SCR.x1 - SCR.x0, H = SCR.y1 - SCR.y0;
    this.vf.position.set(SCR.x0 + (r.x + r.w / 2) / SW * W, SCR.y1 - (r.y + r.h / 2) / SH * H, SCR.z + 0.004); this.vf.scale.set(r.w / SW * W, r.h / SH * H, 1);
    this.vfT = (this.vfT || 0) + 1; if (this.vfT % 2) return;
    this.lens.getWorldPosition(this.cam.position); this.root.getWorldQuaternion(this.cam.quaternion); this.cam.rotateY(Math.PI); // look out of the back
    this.cam.updateMatrixWorld();
    const R = this.renderer, xr = R.xr.enabled, prev = R.getRenderTarget(), su = R.shadowMap.autoUpdate;
    this.root.visible = false; R.xr.enabled = false; R.shadowMap.autoUpdate = false;
    try { R.setRenderTarget(this.rt); R.clear(); R.render(scene, this.cam); } finally { R.setRenderTarget(prev); R.xr.enabled = xr; R.shadowMap.autoUpdate = su; this.root.visible = true; }
  }
  // a photo from the lens, as a JPEG data URL
  capture() {
    if (!this.rt) return null; const w = this.rt.width, h = this.rt.height, buf = new Uint8Array(w * h * 4);
    try { this.renderer.readRenderTargetPixels(this.rt, 0, 0, w, h, buf); } catch { return null; }
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), id = g.createImageData(w, h);
    for (let y = 0; y < h; y++) id.data.set(buf.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
    g.putImageData(id, 0, 0); return c.toDataURL('image/jpeg', 0.85);
  }
}
