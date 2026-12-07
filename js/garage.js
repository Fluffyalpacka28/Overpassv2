import * as THREE from 'three';
import { idbGet, idbSet, hashStr, imageToSkin } from './custom.js';

// Player-built garages.
//  - Build mode: the camera lifts overhead. Tap the ground to highlight a spot, tap the highlight again (or press Build) to build it.
//  - Costs GARAGE_COST points. Garages are saved on this device and shared with everyone in the multiplayer session.
//  - The ground under the garage is levelled. The building is hollow with open doors: you can drive in. Inside you get the workshop
//    (camera orbits your car, menu for the custom car + lights). Cars collide with the walls and the workshop furniture.

export const GARAGE_COST = 10000, GARAGE_MAX = 3, FLOOR_COST = 1000, FLOORS_MAX = 6;
// a house built onto the side of the garage, and a mailbox at the kerb (where things you order online are delivered)
export const HOUSE_COST = 5000, MAILBOX_COST = 500, HW = 9, HH = 3.3; // (HOUSE_COST: the small house; see HOUSE_SMALL / HOUSE_BIG)
export const PW = 16, PD = 14;           // pad: width x depth in metres (front of the garage faces local +Z)
const BLD_D = 10, BH = 5.4, T = 0.35;    // the building takes the back 10 m of the pad, the front 4 m is the forecourt. T = wall thickness
const ZB0 = -PD / 2, ZF = ZB0 + BLD_D, ZBC = (ZB0 + ZF) / 2; // back wall, front wall and middle of the building (local z)
const DOOR_X = 4.4, DOOR_W = 5.6, DOOR_H = 3.9;               // two open doorways: 5.6 m wide leaves a 3 m lane for a car (collision radius 1.3 m)
const FH = 3.6;                          // height of each floor you add on top of the ground-floor workshop
const floorsOf = r => Math.max(1, Math.min(FLOORS_MAX, ((r && r.f) | 0) || 1));
const heightOf = f => BH + 0.3 + (f - 1) * (FH + 0.3); // top of the roof slab for a building with f floors
const pub = g => ({ i: g.i, n: g.n, la: g.la, lo: g.lo, y: g.y, c: g.c, f: floorsOf(g), h: g.h | 0, hs: g.hs === 2 ? 2 : 1, m: g.m ? 1 : 0 });
const kx = rec => (rec && rec.h === 1 ? houseW(rec) : 0); // the cash machine moves along when the house is on its side
// where the mailbox stands (garage frame): in front of the house, or at the corner of the forecourt
export const mailboxAt = rec => rec.h ? [rec.h * (PW / 2 + houseW(rec) / 2) + rec.h * (houseW(rec) / 2 - 1.2), PD / 2 - 0.35] : [-PW / 2 + 0.7, PD / 2 - 0.35];
const KEY = 'osm.garages.v1', KEY_STORY = 'osm.garages.story.v1';
const OK = '#35d07f', BAD = '#ff4d4d', WAIT = '#ffb02e';
const uid = () => Math.random().toString(36).slice(2, 10);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const snap = (a, q) => Math.round(a / q) * q;

const CSS = `#garageUI{position:fixed;left:0;right:0;bottom:0;z-index:65;display:flex;flex-direction:column;align-items:center;gap:8px;padding:0 10px max(12px,env(safe-area-inset-bottom));pointer-events:none;font:600 14px/1.25 var(--display,system-ui,sans-serif);color:#fff}
#garageUI>*{pointer-events:auto}
.gbar{width:min(520px,100%);background:rgba(16,14,30,.93);border:1px solid rgba(255,255,255,.16);border-radius:18px;padding:12px;display:flex;flex-direction:column;gap:10px;backdrop-filter:blur(8px);box-shadow:0 10px 30px rgba(0,0,0,.45)}
.gbar .gt{display:flex;justify-content:space-between;align-items:center;gap:10px}.gbar .gt b{font-size:16px}.gbar .gc{opacity:.85}
.gbar .gm{min-height:2.5em;opacity:.92}.gbar .gm.bad{color:#ff8d8d}.gbar .gm.ok{color:#7ff0b4}.gbar .gm.wait{color:#ffd28a}
.gbar input{width:100%;box-sizing:border-box;padding:10px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.08);color:#fff;font:inherit;font-weight:600}
.gbar .gr{display:flex;gap:8px;flex-wrap:wrap}.gbar .gr button{flex:1 1 auto;min-height:46px;min-width:64px;border:0;border-radius:12px;padding:8px 12px;font:inherit;font-weight:800;color:#fff;background:#5a5870;cursor:pointer;touch-action:manipulation}
.gbar .gr .go{background:#2fa36b;flex:2 1 120px}.gbar .gr .go[disabled]{background:#4a4860;opacity:.65}.gbar .gr .no{background:#8b3c46}
.gpill{pointer-events:auto;border:1px solid rgba(255,255,255,.16);background:rgba(16,14,30,.92);color:#fff;border-radius:999px;padding:12px 18px;min-height:46px;font:inherit;font-weight:700;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,.35);touch-action:manipulation;margin-bottom:64px}
.gbtn{position:fixed;right:10px;top:calc(50% + 34px);z-index:30;width:62px;padding:6px 4px 5px;border-radius:11px;background:var(--panel,rgba(22,18,44,.8));border:1px solid var(--line-2,rgba(255,255,255,.16));backdrop-filter:blur(8px);display:flex;flex-direction:column;align-items:center;gap:1px;color:var(--muted,#b9b6c9);opacity:.8;pointer-events:auto;touch-action:manipulation;cursor:pointer;font:inherit;transition:opacity .2s,border-color .2s,color .2s,box-shadow .2s}
.gbtn[hidden]{display:none}.gbtn svg{width:24px;height:15px}.gbtn b{font-family:var(--display,inherit);font-size:.62rem;letter-spacing:.08em}.gbtn small{font-size:.56rem;letter-spacing:.03em;opacity:.75}
.gbtn.ready{opacity:1;color:var(--gold,#ffc531);border-color:rgba(255,197,49,.6);box-shadow:0 0 0 1px rgba(255,197,49,.25),0 6px 22px rgba(255,197,49,.18)}.gbtn:active{transform:scale(.95)}
@media (pointer:coarse){.gbtn{top:calc(42% + 34px)}}@media (pointer:coarse) and (max-width:440px){.gbtn{top:calc(36% + 34px)}}
.gcard small{display:block;opacity:.75;margin-top:2px}.gcard .gx{display:flex;gap:8px;align-items:center;margin-top:8px;flex-wrap:wrap}
.gcard input{flex:1 1 140px;min-width:0}
#workshop{position:fixed;z-index:80;top:12px;right:12px;bottom:12px;width:min(400px,92vw);display:flex;flex-direction:column;background:rgba(14,12,28,.94);color:#fff;border:1px solid rgba(255,255,255,.14);border-radius:18px;box-shadow:0 14px 44px rgba(0,0,0,.55);backdrop-filter:blur(10px);overflow:hidden;font:600 14px/1.3 var(--display,system-ui,sans-serif)}
#workshop[hidden]{display:none}
#workshop .ws-head{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px 14px;border-bottom:1px solid rgba(255,255,255,.1)}#workshop .ws-head b{font-size:16px}
#workshop .ws-head button{border:0;border-radius:12px;padding:10px 16px;min-height:44px;font:inherit;font-weight:800;color:#fff;background:#2fa36b;cursor:pointer;touch-action:manipulation}
#workshop .ws-tabs{display:flex;gap:6px;padding:8px 10px;border-bottom:1px solid rgba(255,255,255,.08);overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch;touch-action:pan-x;flex-shrink:0}#workshop .ws-tabs::-webkit-scrollbar{display:none}
#workshop .ws-tabs button{flex:1;border:0;border-radius:10px;padding:10px 6px;min-height:42px;font:inherit;font-weight:700;color:#cfd0dd;background:rgba(255,255,255,.07);cursor:pointer;touch-action:manipulation}
#workshop .ws-tabs button.on{background:#ff5a3c;color:#fff}
#workshop .ws-tabs button{font-size:13px;padding:10px 12px;flex:0 0 auto;white-space:nowrap}
.nsws{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.nsw{position:relative;height:58px;border-radius:12px;border:2px solid rgba(255,255,255,.12);cursor:pointer;touch-action:manipulation;overflow:hidden;box-shadow:inset 0 -18px 18px rgba(0,0,0,.35)}
.nsw span{position:absolute;left:0;right:0;bottom:5px;font:700 12px/1 system-ui,sans-serif;color:#fff;text-shadow:0 1px 3px #000}
.nsw.on{border-color:#fff;box-shadow:0 0 0 2px #ff5a3c,inset 0 -18px 18px rgba(0,0,0,.35)}
.npips{display:flex;gap:6px;margin:6px 0 4px}.npips i{flex:1;height:12px;border-radius:6px;background:rgba(255,255,255,.12)}.npips i.on{background:linear-gradient(90deg,#ff5a3c,#ffb02e);box-shadow:0 0 8px rgba(255,140,40,.6)}
#workshop .ws-body{flex:1;overflow-y:auto;padding:10px 12px 18px;-webkit-overflow-scrolling:touch;touch-action:pan-y}
#workshop .ws-hint{padding:6px 14px 10px;font-size:12px;opacity:.65}
body.in-workshop #hud{visibility:hidden}
@media (max-width:760px){#workshop{top:auto;left:0;right:0;bottom:0;width:auto;height:54vh;border-radius:18px 18px 0 0}}`;

// ---------- the garage building ----------
let SH = null;
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); } return t;
}
// the bank kiosk's materials (shared by every garage)
let BANKP = null;
function bankParts() {
  if (BANKP) return BANKP;
  const mk = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const scr = mk(256, 192, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0d3b2a'); g.addColorStop(1, '#06231a'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#5dffb0'; x.font = 'bold 34px sans-serif'; x.textAlign = 'center'; x.fillText('POINTS', w / 2, 62); x.fillText('BANK', w / 2, 102); x.font = '20px sans-serif'; x.fillStyle = '#b8ffd9'; x.fillText('Deposit · Withdraw', w / 2, 146); x.strokeStyle = '#5dffb0'; x.lineWidth = 4; x.strokeRect(10, 10, w - 20, h - 20); });
  const sign = mk(256, 96, (x, w, h) => { x.fillStyle = '#0b5d3a'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffffff'; x.font = 'bold 54px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('$ BANK', w / 2, h / 2 + 2); });
  const M = o => new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.3, ...o });
  BANKP = { body: M({ color: '#2f6f55' }), trim: M({ color: '#cfd6dc', metalness: 0.8, roughness: 0.3 }), pad: M({ color: '#202428' }), slot: M({ color: '#0b0d10' }),
    screen: new THREE.MeshStandardMaterial({ map: scr, emissiveMap: scr, emissive: '#ffffff', emissiveIntensity: 0.9, roughness: 0.3 }),
    sign: new THREE.MeshStandardMaterial({ map: sign, emissiveMap: sign, emissive: '#ffffff', emissiveIntensity: 0.6, roughness: 0.5 }) };
  for (const m of Object.values(BANKP)) m.userData.keep = true;
  return BANKP;
}
function shared() {
  if (SH) return SH;
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.05, ...o });
  const floor = canvasTex(512, 512, (x, w, h) => { // epoxy floor: speckle, oil stains, yellow bay lines
    x.fillStyle = '#8c9199'; x.fillRect(0, 0, w, h); for (let i = 0; i < 2400; i++) { x.fillStyle = `rgba(${i % 2 ? 255 : 40},${i % 2 ? 255 : 40},${i % 2 ? 255 : 44},.05)`; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    for (const [px, py, r] of [[150, 210, 38], [330, 330, 30], [260, 140, 22]]) { const g = x.createRadialGradient(px, py, 2, px, py, r); g.addColorStop(0, 'rgba(20,20,24,.35)'); g.addColorStop(1, 'rgba(20,20,24,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); }
    x.strokeStyle = '#e6c229'; x.lineWidth = 6; x.strokeRect(34, 34, w - 68, h - 68); x.setLineDash([26, 18]); x.beginPath(); x.moveTo(w / 2, 40); x.lineTo(w / 2, h - 40); x.stroke();
  });
  const peg = canvasTex(256, 128, (x, w, h) => { x.fillStyle = '#2b2f38'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(0,0,0,.45)'; for (let i = 8; i < w; i += 14) for (let j = 8; j < h; j += 14) x.fillRect(i, j, 3, 3);
    x.strokeStyle = '#c3c8d2'; x.lineWidth = 4; x.lineCap = 'round'; x.beginPath(); x.moveTo(30, 30); x.lineTo(30, 90); x.moveTo(60, 28); x.lineTo(80, 90); x.moveTo(110, 30); x.lineTo(150, 30); x.moveTo(110, 50); x.lineTo(150, 50); x.moveTo(190, 25); x.lineTo(190, 100); x.stroke(); x.fillStyle = '#c94a3d'; x.fillRect(176, 22, 28, 12); });
  const chest = canvasTex(128, 128, (x, w, h) => { x.fillStyle = '#b3261e'; x.fillRect(0, 0, w, h); x.strokeStyle = '#6e1712'; x.lineWidth = 3; for (let i = 1; i < 5; i++) { x.beginPath(); x.moveTo(6, i * 24); x.lineTo(w - 6, i * 24); x.stroke(); } x.fillStyle = '#d9dde4'; for (let i = 0; i < 5; i++) x.fillRect(w / 2 - 16, 6 + i * 24 + 5, 32, 4); });
  const door = canvasTex(256, 256, (x) => { x.fillStyle = '#d3d7de'; x.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 21) { x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(0, y, 256, 3); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(0, y + 3, 256, 2); } });
  SH = {
    box: new THREE.BoxGeometry(1, 1, 1), cone: new THREE.ConeGeometry(0.28, 0.7, 10), drum: new THREE.CylinderGeometry(0.42, 0.42, 0.95, 14), plane: new THREE.PlaneGeometry(1, 1),
    tire: new THREE.TorusGeometry(0.3, 0.13, 10, 18), barrel: new THREE.CylinderGeometry(0.3, 0.3, 1, 16),
    floor: new THREE.MeshStandardMaterial({ map: floor, roughness: 0.5, metalness: 0.1 }), apron: std('#4b4f56', { roughness: 0.95 }), wall: std('#d9dce1'), wains: std('#4d5663'), roof: std('#34373e', { roughness: 0.9 }), dark: std('#1b1d23'),
    frame: std('#2a2d35', { metalness: 0.3 }), shutter: new THREE.MeshStandardMaterial({ map: door, roughness: 0.5, metalness: 0.35 }),
    glass: std('#6fa6c9', { roughness: 0.1, metalness: 0.6, emissive: '#2a4a63', emissiveIntensity: 0.5 }), lamp: std('#fff2c4', { emissive: '#ffe08a', emissiveIntensity: 1.4 }),
    strip: std('#f6fbff', { emissive: '#eef7ff', emissiveIntensity: 2.2, roughness: 0.3 }), peg: std('#ffffff', { map: peg, roughness: 0.8 }), chest: std('#ffffff', { map: chest, roughness: 0.55, metalness: 0.2 }),
    cone2: std('#ff7a1a'), white: std('#f2f2f2'), drumA: std('#2e6bd1', { metalness: 0.4 }), drumB: std('#c94a3d', { metalness: 0.4 }), metal: std('#9aa0a8', { metalness: 0.7, roughness: 0.4 }), rubber: std('#17171b', { roughness: 0.95 }), wood: std('#8a6a47', { roughness: 0.85 }),
  };
  return SH;
}
// ---------- the house beside the garage: small (one storey) or big (two storeys, stairs), and you can walk around inside ----------
// Everything about a house's shape lives in houseLayout(), in the garage's frame: the model, the walls you bump into (with the doors
// left open), the furniture you can't walk through, and the floors you stand on (both storeys and the stairs between) all come from it.
export const HOUSE_SMALL = 5000, HOUSE_BIG = 25000;
const HOUSE_W = { 1: 9, 2: 14 };
const houseSize = rec => (rec && rec.h ? (rec.hs === 2 ? 2 : 1) : 0);
const houseW = rec => HOUSE_W[houseSize(rec)] || 0;
const HCACHE = new Map();
function houseLayout(rec) {
  const hs = houseSize(rec); if (!hs) return null;
  const key = rec.h + ':' + hs; if (HCACHE.has(key)) return HCACHE.get(key);
  const sd = rec.h, W = HOUSE_W[hs], x0 = sd < 0 ? -PW / 2 - W : PW / 2, x1 = x0 + W, z0 = ZB0, z1 = ZF, fy = 0.15, wt = 0.2, S1 = 3.2;
  const up = hs === 2 ? fy + S1 + 0.2 : null, H = hs === 2 ? up + S1 : fy + S1, cx = (x0 + x1) / 2, doorX = hs === 2 ? x0 + W * 0.36 : cx, dw = 1.2;
  const L = { hs, sd, W, x0, x1, z0, z1, fy, wt, H, up, cx, doorX, walls: [], props: [], lamps: [], stairs: null };
  const wl = (a0, a1, b0, b1, y0, y1, kind = 'int') => L.walls.push({ x0: Math.min(a0, a1), x1: Math.max(a0, a1), z0: Math.min(b0, b1), z1: Math.max(b0, b1), y0, y1, kind });
  const pr = (k, a0, a1, b0, b1, y0, y1, solid = false, extra = {}) => L.props.push({ k, x0: Math.min(a0, a1), x1: Math.max(a0, a1), z0: Math.min(b0, b1), z1: Math.max(b0, b1), y0, y1, solid, ...extra });
  // outside walls (the front one with the door)
  wl(x0, x1, z0, z0 + wt, 0, H, 'ext'); wl(x0, x0 + wt, z0, z1, 0, H, 'ext'); wl(x1 - wt, x1, z0, z1, 0, H, 'ext');
  wl(x0, doorX - dw / 2, z1 - wt, z1, 0, H, 'ext'); wl(doorX + dw / 2, x1, z1 - wt, z1, 0, H, 'ext'); wl(doorX - dw / 2, doorX + dw / 2, z1 - wt, z1, 2.35, hs === 2 ? up : H, 'ext');
  if (hs === 2) wl(doorX - dw / 2, doorX + dw / 2, z1 - wt, z1, up, H, 'ext');
  const F = fy, T1 = fy + S1; // ground floor, its ceiling
  if (hs === 1) {
    // back: bedroom (left) and bathroom (right) behind a partition; front: kitchen (left) and living room (right)
    const pz = z0 + 4.2, px = x0 + 5.0;
    wl(x0 + wt, x0 + 1.7, pz, pz + 0.12, 0, T1); wl(x0 + 2.7, x1 - 2.7, pz, pz + 0.12, 0, T1); wl(x1 - 1.7, x1 - wt, pz, pz + 0.12, 0, T1);
    wl(px, px + 0.12, z0 + wt, pz, 0, T1);
    // bedroom
    pr('bed', x0 + 1.4, x0 + 3.1, z0 + wt, z0 + wt + 2.1, F, F + 0.6, true); pr('stand', x0 + 3.2, x0 + 3.7, z0 + wt, z0 + wt + 0.45, F, F + 0.55); pr('wardrobe', x0 + wt, x0 + wt + 0.6, z0 + 0.5, z0 + 1.9, F, F + 2.0, true);
    // bathroom
    pr('tub', x1 - wt - 1.7, x1 - wt, z0 + wt, z0 + wt + 0.8, F, F + 0.55, true); pr('toilet', px + 0.25, px + 0.75, z0 + 1.7, z0 + 2.3, F, F + 0.45); pr('sink', x1 - wt - 0.5, x1 - wt, z0 + 2.4, z0 + 3.0, F, F + 0.85);
    // kitchen along the left wall, a little table
    pr('counter', x0 + wt, x0 + wt + 0.65, pz + 0.6, z1 - 0.6, F, F + 0.9, true, { stove: 0.45, sinkAt: 0.75 }); pr('fridge', x0 + wt, x0 + wt + 0.75, pz + 0.12, pz + 0.85, F, F + 1.85, true);
    pr('table', x0 + 2.0, x0 + 3.1, pz + 1.6, pz + 2.5, F, F + 0.75, true); pr('chair', x0 + 1.5, x0 + 1.9, pz + 1.85, pz + 2.25, F, F + 0.9); pr('chair', x0 + 3.2, x0 + 3.6, pz + 1.85, pz + 2.25, F, F + 0.9);
    // living room: sofa against the partition facing the TV by the front wall
    pr('sofa', x1 - 3.6, x1 - 1.4, pz + 0.12, pz + 1.0, F, F + 0.85, true); pr('coffee', x1 - 3.0, x1 - 2.0, pz + 1.6, pz + 2.2, F, F + 0.42); pr('tv', x1 - 3.3, x1 - 1.7, z1 - wt - 0.45, z1 - wt, F, F + 1.35, true); pr('rug', x1 - 3.9, x1 - 1.1, pz + 1.2, z1 - 0.8, F, F + 0.01);
    pr('lamp', x1 - wt - 0.4, x1 - wt - 0.1, pz + 0.3, pz + 0.6, F, F + 1.6);
    L.lamps.push([x0 + 2.5, T1, z0 + 2.1], [x1 - 2.0, T1, z0 + 2.1], [x0 + 2.5, T1, pz + 2.8], [x1 - 2.5, T1, pz + 2.8]);
  } else {
    // ground floor: open plan. Stairs up the back wall (left), kitchen along the back, a little toilet room (back right), dining, living room with a fireplace
    const sx0 = x0 + wt + 0.2, run = 4.4, sz0 = z0 + wt, sz1 = sz0 + 1.15; L.stairs = { x0: sx0, x1: sx0 + run, z0: sz0, z1: sz1, run };
    wl(sx0 + 1.3, sx0 + run, sz1, sz1 + 0.08, 0, 1.0); // (stair side panel, below the treads; the bottom steps are open so you can walk on)
    const bx = x1 - 2.8, bz = z0 + 2.8;
    wl(bx, bx + 0.12, z0 + wt, z0 + 1.6, 0, T1); wl(bx, bx + 0.12, z0 + 2.6, bz + 0.12, 0, T1); wl(bx, x1 - wt, bz, bz + 0.12, 0, T1);
    pr('toilet', x1 - wt - 0.7, x1 - wt - 0.2, z0 + 0.6, z0 + 1.2, F, F + 0.45); pr('sink', x1 - wt - 0.55, x1 - wt, z0 + 1.6, z0 + 2.2, F, F + 0.85);
    pr('counter', x0 + 5.6, x0 + 10.6, z0 + wt, z0 + wt + 0.65, F, F + 0.9, true, { stove: 0.35, sinkAt: 0.7, along: 'x' }); pr('fridge', x0 + 4.8, x0 + 5.55, z0 + wt, z0 + wt + 0.75, F, F + 1.9, true);
    pr('island', x0 + 6.6, x0 + 9.2, z0 + 2.2, z0 + 3.1, F, F + 0.92, true);
    pr('table', x0 + 1.6, x0 + 3.6, z0 + 3.6, z0 + 4.6, F, F + 0.75, true); for (const [a, b] of [[1.9, 3.15], [2.9, 3.15], [1.9, 4.65], [2.9, 4.65]]) pr('chair', x0 + a, x0 + a + 0.4, z0 + b, z0 + b + 0.4, F, F + 0.9);
    pr('sofa', x1 - 6.0, x1 - 5.1, z1 - 4.6, z1 - 2.2, F, F + 0.85, true, { face: 'x' }); pr('coffee', x1 - 4.6, x1 - 3.8, z1 - 3.9, z1 - 2.9, F, F + 0.42);
    pr('fire', x1 - wt - 0.6, x1 - wt, z1 - 4.2, z1 - 2.6, F, F + 1.2, true); pr('tv', x1 - wt - 0.12, x1 - wt - 0.04, z1 - 4.0, z1 - 2.8, F + 1.45, F + 2.2); pr('rug', x1 - 5.0, x1 - 1.4, z1 - 4.8, z1 - 2.0, F, F + 0.01);
    L.lamps.push([x0 + 2.6, T1, z0 + 4.1], [x0 + 7.9, T1, z0 + 2.6], [x1 - 3.5, T1, z1 - 3.4], [x1 - 1.4, T1, z0 + 1.4]);
    // upstairs (only in your way when you're up there): a hall at the top of the stairs, a bedroom at the back, the main bedroom and a bathroom at the front
    const U = up, U1 = H, hz = z0 + 5, hx = x0 + 5.6, mx = x0 + 9;
    const wu = (a0, a1, b0, b1) => L.walls.push({ x0: Math.min(a0, a1), x1: Math.max(a0, a1), z0: Math.min(b0, b1), z1: Math.max(b0, b1), y0: U, y1: U1, kind: 'int', bot: U });
    wu(x0 + wt, x0 + 2.4, hz, hz + 0.12); wu(x0 + 3.4, x0 + 9.4, hz, hz + 0.12); wu(x0 + 10.4, x1 - wt, hz, hz + 0.12);
    wu(hx, hx + 0.12, sz1 + 0.6, z0 + 3.2); wu(hx, hx + 0.12, z0 + 4.2, hz); wu(mx, mx + 0.12, hz, z1 - wt);
    pr('rail', sx0, sx0 + run - 0.2, sz1 + 0.02, sz1 + 0.1, U, U + 0.95, true, { bot: U });
    pr('bed', x0 + 2.4, x0 + 4.4, z1 - wt - 2.2, z1 - wt, U, U + 0.6, true, { bot: U, head: 'front' }); pr('wardrobe', x0 + wt, x0 + wt + 0.6, hz + 0.6, hz + 2.4, U, U + 2.0, true, { bot: U });
    pr('bed', x1 - wt - 2.2, x1 - wt, z0 + wt + 0.4, z0 + wt + 2.0, U, U + 0.6, true, { bot: U, head: 'side' }); pr('stand', x1 - wt - 0.5, x1 - wt, z0 + wt + 2.1, z0 + wt + 2.6, U, U + 0.55);
    pr('tub', mx + 0.3, x1 - wt, z1 - wt - 0.85, z1 - wt, U, U + 0.55, true, { bot: U }); pr('toilet', x1 - wt - 0.7, x1 - wt - 0.2, hz + 0.5, hz + 1.1, U, U + 0.45); pr('sink', mx + 0.12, mx + 0.62, hz + 0.6, hz + 1.2, U, U + 0.85);
    L.lamps.push([x0 + 3.2, U1, z1 - 2.6], [x1 - 2.6, U1, z1 - 2.4], [x1 - 4.0, U1, z0 + 2.4], [x0 + 3.0, U1, z0 + 2.8]);
  }
  HCACHE.set(key, L); return L;
}
// where your feet are inside a house (garage frame lx/lz, y relative to the garage's base), or null if not in it
function houseFloor(L, lx, lz, ry) {
  if (!L || lx < L.x0 + 0.05 || lx > L.x1 - 0.05 || lz < L.z0 + 0.05 || lz > L.z1 - 0.02) return null;
  const S = L.stairs;
  if (S && lx > S.x0 - 0.1 && lx < S.x1 + 0.25 && lz > S.z0 && lz < S.z1) { const t = Math.max(0, Math.min(1, (lx - S.x0) / S.run)); return L.fy + t * (L.up - L.fy); }
  if (L.up && ry > L.fy + 1.6) return L.up;
  return L.fy;
}
function buildHouse(g, L, rec, put, S, M) {
  const sideM = M(L.hs === 2 ? '#dfe3e6' : '#e9e2d0'), inM = M('#f2ede4'), floorM = M('#a3784d', { roughness: 0.7 }), tileM = M('#d9dcdf', { roughness: 0.4 }), roofM = M('#4a3f3a', { roughness: 0.9 }), trimM = M('#f7f4ee');
  const doorM = M(rec.c || '#7a2a22', { roughness: 0.5 }), brick = M('#9b4b3c'), wood = M('#6b4a2e'), dark = M('#1c1d22'), white = M('#f7f7f5'), counterTop = M('#3b3f46', { roughness: 0.35 }), cab = M('#f4f1ea');
  const fabric = M('#56688a', { roughness: 0.95 }), sheet = M('#ece8df'), blanket = M(rec.c || '#7a2a22', { roughness: 0.9 }), rugM = M('#8a5a4a', { roughness: 1 }), screen = M('#0c0e14', { roughness: 0.15, metalness: 0.4, emissive: '#16203a', emissiveIntensity: 0.6 });
  const B = (m, a0, a1, y0, y1, b0, b1, sh = true) => put(S.box, m, (a0 + a1) / 2, (y0 + y1) / 2, (b0 + b1) / 2, Math.max(0.01, a1 - a0), Math.max(0.01, y1 - y0), Math.max(0.01, b1 - b0), sh);
  const { x0, x1, z0, z1, fy, wt, H, up } = L, cxH = (x0 + x1) / 2, czH = (z0 + z1) / 2, D = z1 - z0;
  B(M('#a9a39a'), x0 - 0.15, x1 + 0.15, -2.0, 0.05, z0 - 0.15, z1 + 0.15); // foundation
  B(floorM, x0 + wt, x1 - wt, 0.05, fy, z0 + wt, z1 - wt, false);
  // walls: outside walls get a painted inside face and the siding outside
  for (const w of L.walls) {
    if (w.kind !== 'ext') { B(inM, w.x0, w.x1, w.y0 + (w.bot != null ? 0 : 0), w.y1, w.z0, w.z1); continue; }
    const alongX = w.x1 - w.x0 > w.z1 - w.z0;
    if (alongX) { const outFront = (w.z0 + w.z1) / 2 > czH, m = (w.z0 + w.z1) / 2; B(sideM, w.x0, w.x1, w.y0, w.y1, outFront ? m : w.z0, outFront ? w.z1 : m); B(inM, w.x0, w.x1, w.y0, w.y1, outFront ? w.z0 : m, outFront ? m : w.z1); }
    else { const outRight = (w.x0 + w.x1) / 2 > cxH, m = (w.x0 + w.x1) / 2; B(sideM, outRight ? m : w.x0, outRight ? w.x1 : m, w.y0, w.y1, w.z0, w.z1); B(inM, outRight ? w.x0 : m, outRight ? m : w.x1, w.y0, w.y1, w.z0, w.z1); }
  }
  // ceiling(s), the upstairs floor with the stairwell left open, the stairs
  B(inM, x0 + wt, x1 - wt, H - 0.02, H + 0.08, z0 + wt, z1 - wt, false);
  if (L.up) {
    const s = L.stairs, uy0 = L.up - 0.2, uy1 = L.up;
    B(floorM, x0 + wt, x1 - wt, uy0, uy1, s.z1, z1 - wt, false); B(floorM, s.x1, x1 - wt, uy0, uy1, z0 + wt, s.z1, false);
    B(inM, x0 + wt, x1 - wt, uy0 - 0.03, uy0, s.z1, z1 - wt, false); B(inM, s.x1, x1 - wt, uy0 - 0.03, uy0, z0 + wt, s.z1, false);
    const n = 16, rise = (L.up - fy) / n, tread = s.run / n;
    for (let i = 0; i < n; i++) B(wood, s.x0 + i * tread, s.x0 + (i + 1) * tread + 0.02, fy, fy + (i + 1) * rise, s.z0, s.z1);
    for (let i = 0; i <= 6; i++) B(dark, s.x0 + i * (s.run - 0.2) / 6 - 0.02, s.x0 + i * (s.run - 0.2) / 6 + 0.02, L.up, L.up + 0.95, s.z1 + 0.04, s.z1 + 0.08); // the landing rail's posts
    B(wood, s.x0, s.x1 - 0.2, L.up + 0.92, L.up + 0.98, s.z1 + 0.02, s.z1 + 0.1);
    B(trimM, x0 - 0.02, x1 + 0.02, up - 0.12, up + 0.05, z1 - 0.03, z1 + 0.06, false); // (a band between the storeys, outside)
  }
  // ceiling lamps
  for (const [lx, ly, lz] of L.lamps) B(S.lamp, lx - 0.25, lx + 0.25, ly - 0.08, ly - 0.02, lz - 0.25, lz + 0.25, false);
  // furniture
  for (const p of L.props) {
    const { x0: a0, x1: a1, z0: b0, z1: b1, y0, y1 } = p, mx = (a0 + a1) / 2, mz = (b0 + b1) / 2;
    if (p.k === 'bed') { B(wood, a0, a1, y0, y0 + 0.3, b0, b1); B(sheet, a0 + 0.05, a1 - 0.05, y0 + 0.3, y0 + 0.52, b0 + 0.05, b1 - 0.05);
      const sideHead = p.head === 'side', frontHead = p.head === 'front';
      if (sideHead) { B(blanket, a0 + 0.05, a1 - 0.55, y0 + 0.52, y0 + 0.58, b0 + 0.04, b1 - 0.04); B(white, a1 - 0.5, a1 - 0.1, y0 + 0.52, y0 + 0.66, b0 + 0.15, b1 - 0.15); B(wood, a1 - 0.06, a1, y0, y0 + 1.1, b0, b1); }
      else if (frontHead) { B(blanket, a0 + 0.04, a1 - 0.04, y0 + 0.52, y0 + 0.58, b0 + 0.05, b1 - 0.55); B(white, a0 + 0.15, a1 - 0.15, y0 + 0.52, y0 + 0.66, b1 - 0.5, b1 - 0.1); B(wood, a0, a1, y0, y0 + 1.1, b1 - 0.06, b1); }
      else { B(blanket, a0 + 0.04, a1 - 0.04, y0 + 0.52, y0 + 0.58, b0 + 0.55, b1 - 0.05); B(white, a0 + 0.15, a1 - 0.15, y0 + 0.52, y0 + 0.66, b0 + 0.1, b0 + 0.5); B(wood, a0, a1, y0, y0 + 1.1, b0, b0 + 0.06); } }
    else if (p.k === 'stand') { B(wood, a0, a1, y0, y1, b0, b1); B(S.lamp, mx - 0.08, mx + 0.08, y1, y1 + 0.3, mz - 0.08, mz + 0.08, false); }
    else if (p.k === 'wardrobe') { B(wood, a0, a1, y0, y1, b0, b1); B(dark, a1, a1 + 0.01, y0 + 0.1, y1 - 0.1, mz - 0.01, mz + 0.01, false); }
    else if (p.k === 'tub') { B(white, a0, a1, y0, y1, b0, b1); B(M('#9fc7d9', { roughness: 0.1, metalness: 0.2 }), a0 + 0.08, a1 - 0.08, y1 - 0.12, y1 - 0.06, b0 + 0.08, b1 - 0.08, false); }
    else if (p.k === 'toilet') { B(white, a0 + 0.05, a1 - 0.05, y0, y0 + 0.4, b0 + 0.1, b1); B(white, a0, a1, y0 + 0.4, y1, b0 + 0.05, b1); B(white, a0, a1, y0 + 0.4, y0 + 0.95, b0, b0 + 0.15); }
    else if (p.k === 'sink') { B(white, a0, a1, y0, y1, b0, b1); B(M('#c9ccd0', { metalness: 0.8, roughness: 0.25 }), mx - 0.03, mx + 0.03, y1, y1 + 0.2, mz - 0.03, mz + 0.03, false); B(M('#bfe0ef', { roughness: 0.05, metalness: 0.6 }), a0, a1, y1 + 0.35, y1 + 1.05, mz - 0.01, mz + 0.01, false); }
    else if (p.k === 'counter') { B(cab, a0, a1, y0, y1 - 0.05, b0, b1); B(counterTop, a0 - 0.02, a1 + 0.02, y1 - 0.05, y1, b0, b1 + 0.02);
      const ax = p.along === 'x', at = t => (ax ? [a0 + (a1 - a0) * t, mz] : [mx, b0 + (b1 - b0) * t]);
      { const [sx, sz] = at(p.stove); B(dark, sx - 0.32, sx + 0.32, y1, y1 + 0.02, sz - 0.28, sz + 0.28, false); }
      { const [sx, sz] = at(p.sinkAt); B(M('#a7adb3', { metalness: 0.8, roughness: 0.3 }), sx - 0.3, sx + 0.3, y1 - 0.01, y1 + 0.005, sz - 0.22, sz + 0.22, false); }
      if (ax) B(cab, a0, a1, y0 + 1.5, y0 + 2.2, b0, b0 + 0.35); else B(cab, a0, a0 + 0.35, y0 + 1.5, y0 + 2.2, b0, b1); }
    else if (p.k === 'fridge') { B(white, a0, a1, y0, y1, b0, b1); }
    else if (p.k === 'island') { B(cab, a0, a1, y0, y1 - 0.05, b0, b1); B(counterTop, a0 - 0.1, a1 + 0.1, y1 - 0.05, y1, b0 - 0.1, b1 + 0.1); }
    else if (p.k === 'table') { B(wood, a0, a1, y1 - 0.05, y1, b0, b1); for (const [u, v] of [[a0 + 0.05, b0 + 0.05], [a1 - 0.1, b0 + 0.05], [a0 + 0.05, b1 - 0.1], [a1 - 0.1, b1 - 0.1]]) B(wood, u, u + 0.05, y0, y1 - 0.05, v, v + 0.05); }
    else if (p.k === 'chair') { B(wood, a0, a1, y0 + 0.42, y0 + 0.47, b0, b1); B(wood, a0, a1, y0 + 0.47, y1, b0, b0 + 0.05); for (const [u, v] of [[a0, b0], [a1 - 0.04, b0], [a0, b1 - 0.04], [a1 - 0.04, b1 - 0.04]]) B(wood, u, u + 0.04, y0, y0 + 0.42, v, v + 0.04, false); }
    else if (p.k === 'sofa') { if (p.face === 'x') { B(fabric, a0, a1, y0, y0 + 0.45, b0, b1); B(fabric, a0, a0 + 0.25, y0, y1, b0, b1); B(fabric, a0, a1, y0, y0 + 0.65, b0, b0 + 0.2); B(fabric, a0, a1, y0, y0 + 0.65, b1 - 0.2, b1); }
      else { B(fabric, a0, a1, y0, y0 + 0.45, b0, b1); B(fabric, a0, a1, y0, y1, b0, b0 + 0.25); B(fabric, a0, a0 + 0.2, y0, y0 + 0.65, b0, b1); B(fabric, a1 - 0.2, a1, y0, y0 + 0.65, b0, b1); } }
    else if (p.k === 'coffee') B(wood, a0, a1, y0, y1, b0, b1);
    else if (p.k === 'tv') { if (y0 > fy + 0.5) B(screen, a0, a1, y0, y1, b0, b1); else { B(dark, a0 + 0.1, a1 - 0.1, y0, y0 + 0.5, b0, b1); B(screen, a0, a1, y0 + 0.55, y1, mz - 0.03, mz + 0.03); } }
    else if (p.k === 'rug') { const r = new THREE.Mesh(S.plane, rugM); r.rotation.x = -Math.PI / 2; r.position.set(mx, y0 + 0.012, mz); r.scale.set(a1 - a0, b1 - b0, 1); g.add(r); }
    else if (p.k === 'lamp') { B(dark, mx - 0.03, mx + 0.03, y0, y1 - 0.3, mz - 0.03, mz + 0.03, false); B(S.lamp, mx - 0.15, mx + 0.15, y1 - 0.3, y1, mz - 0.15, mz + 0.15, false); }
    else if (p.k === 'fire') { B(brick, a0, a1, y0, y1, b0, b1); B(dark, a0 - 0.01, a0 + 0.3, y0 + 0.1, y0 + 0.7, b0 + 0.35, b1 - 0.35, false); B(M('#ff8a3a', { emissive: '#ff6a1a', emissiveIntensity: 1.6 }), a0 + 0.1, a0 + 0.35, y0 + 0.12, y0 + 0.35, b0 + 0.5, b1 - 0.5, false); B(wood, a0 - 0.1, a1, y1, y1 + 0.08, b0 - 0.1, b1 + 0.1); }
  }
  // windows: glass on both faces of the outside walls (ground floor, and upstairs on the big house)
  const glass = S.glass, rows = L.up ? [[1.0, 2.2], [L.up + 0.9, L.up + 2.1]] : [[1.0, 2.2]];
  for (const [y0, y1] of rows) {
    for (const wx of L.hs === 2 ? [x0 + 1.6, x0 + 8.4, x0 + 11.5] : [x0 + 1.6, x1 - 1.6]) if (Math.abs(wx - L.doorX) > 1.4) { B(trimM, wx - 0.85, wx + 0.85, y0 - 0.08, y1 + 0.08, z1 - 0.005, z1 + 0.06, false); B(glass, wx - 0.75, wx + 0.75, y0, y1, z1 + 0.06, z1 + 0.08, false); B(glass, wx - 0.75, wx + 0.75, y0, y1, z1 - wt - 0.02, z1 - wt, false); }
    for (const wx of L.hs === 2 ? [x0 + 7.5, x0 + 11] : [x0 + 2.5]) { B(glass, wx - 0.7, wx + 0.7, y0, y1, z0 - 0.06, z0 - 0.04, false); B(glass, wx - 0.7, wx + 0.7, y0, y1, z0 + wt, z0 + wt + 0.02, false); }
    const outerX = L.sd < 0 ? x0 : x1, inX = L.sd < 0 ? x0 + wt : x1 - wt, o = L.sd < 0 ? -1 : 1;
    for (const wz of [z0 + 2.5, z1 - 2.5]) { B(glass, outerX + o * 0.04, outerX + o * 0.06, y0, y1, wz - 0.75, wz + 0.75, false); B(glass, inX - o * 0.02, inX, y0, y1, wz - 0.75, wz + 0.75, false); }
  }
  // the roof: a gable along the house, overhanging; a chimney
  const sh = new THREE.Shape(); sh.moveTo(-D / 2 - 0.4, 0); sh.lineTo(D / 2 + 0.4, 0); sh.lineTo(0, L.hs === 2 ? 2.8 : 2.3); sh.lineTo(-D / 2 - 0.4, 0);
  const rg = new THREE.ExtrudeGeometry(sh, { depth: L.W + 0.6, bevelEnabled: false }); rg.translate(0, 0, -(L.W + 0.6) / 2); rg.rotateY(Math.PI / 2);
  const roof = new THREE.Mesh(rg, roofM); roof.position.set(cxH, H + 0.08, czH); roof.castShadow = true; g.add(roof); g.userData.houseGeo = rg;
  B(brick, cxH + L.sd * (L.W / 2 - 1.6) - 0.4, cxH + L.sd * (L.W / 2 - 1.6) + 0.4, H, H + (L.hs === 2 ? 3.4 : 2.9), czH - 2.2, czH - 1.4);
  // front door (open, swung in), porch with a little roof on two posts, steps, the path and a lawn
  const dx = L.doorX, door = B(doorM, dx - 0.55, dx + 0.55, fy, 2.3, z1 - wt - 0.04, z1 - wt); door.position.x = dx - 0.55 + 0.03; door.position.z = z1 - wt - 0.55; door.scale.set(0.05, 2.15, 1.1);
  B(trimM, dx - 0.68, dx - 0.6, 0, 2.4, z1 - 0.02, z1 + 0.05, false); B(trimM, dx + 0.6, dx + 0.68, 0, 2.4, z1 - 0.02, z1 + 0.05, false); B(trimM, dx - 0.68, dx + 0.68, 2.33, 2.45, z1 - 0.02, z1 + 0.05, false);
  B(M('#b9b2a6'), dx - 1.7, dx + 1.7, 0, 0.24, z1, z1 + 2.0); B(M('#b9b2a6'), dx - 0.8, dx + 0.8, 0, 0.1, z1 + 2.0, z1 + 2.5);
  for (const px of [-1.5, 1.5]) B(trimM, dx + px - 0.07, dx + px + 0.07, 0.24, 2.75, z1 + 1.78, z1 + 1.92);
  B(roofM, dx - 1.9, dx + 1.9, 2.75, 2.89, z1 - 0.1, z1 + 2.2); B(S.lamp, dx - 1.05, dx - 0.87, 2.0, 2.3, z1 + 0.06, z1 + 0.16, false);
  const lawn = new THREE.Mesh(S.plane, M('#5f8f3e', { roughness: 1 })); lawn.rotation.x = -Math.PI / 2; lawn.position.set(cxH, 0.02, (z1 + PD / 2) / 2 + 0.4); lawn.scale.set(L.W, PD / 2 - z1 + 0.8, 1); g.add(lawn);
  const path = new THREE.Mesh(S.plane, M('#c9c2b4')); path.rotation.x = -Math.PI / 2; path.position.set(dx, 0.03, (z1 + 2.5 + PD / 2) / 2); path.scale.set(1.3, PD / 2 - z1 - 2.5 + 0.4, 1); g.add(path);
}
const WT = new Map(); // wall pictures decoded once per picture
function wallTex(a) {
  let t = WT.get(a.h); if (t) return t;
  t = new THREE.TextureLoader().load(a.data); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; WT.set(a.h, t);
  if (WT.size > 40) { const [k, v] = WT.entries().next().value; WT.delete(k); v.dispose(); }
  return t;
}
function signTexture(name, owner, color) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 192; const x = c.getContext('2d');
  x.fillStyle = '#14161c'; x.fillRect(0, 0, 1024, 192); x.fillStyle = color; x.fillRect(0, 0, 1024, 14); x.fillRect(0, 178, 1024, 14);
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ffffff';
  const t = String(name || 'Garage').toUpperCase(); let size = 96; x.font = `800 ${size}px system-ui, sans-serif`;
  while (x.measureText(t).width > 920 && size > 34) { size -= 4; x.font = `800 ${size}px system-ui, sans-serif`; }
  x.fillText(t, 512, 82); x.font = '600 34px system-ui, sans-serif'; x.fillStyle = '#c9ced8'; x.fillText(`GARAGE  ·  ${String(owner || '').toUpperCase()}`, 512, 148);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; return tex;
}
// Local frame: origin at the pad centre on the ground, front (forecourt, doorways) towards +Z.
// The shell is made of separate thin walls so the inside is visible and open: two doorways lead into one big bay.
export function buildExterior(rec, ownerName, pics = null) {
  const S = shared(), g = new THREE.Group(), F = floorsOf(rec), HT = heightOf(F), own = [], geos = [];
  const pic = a => { if (!a) return null; const m = new THREE.MeshStandardMaterial({ map: wallTex(a), roughness: 0.88, metalness: 0.02 }); own.push(m); return m; };
  const TO = pic(pics && pics.wo), TI = pic(pics && pics.wi); // outside / inside wall pictures
  // a unit box whose UVs tile the picture about every 3 m, whatever the size of the wall
  const uvBox = (sx, sy, sz) => { const gm = S.box.clone(), uv = gm.attributes.uv, d = [[sz, sy], [sz, sy], [sx, sz], [sx, sz], [sx, sy], [sx, sy]]; for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * d[f][0] / 3, uv.getY(i) * d[f][1] / 3); } uv.needsUpdate = true; geos.push(gm); return gm; };
  const put = (geo, mat, x, y, z, sx, sy, sz, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = shadow; g.add(m); return m; };
  // face: which way the wall's outside looks (b back, l left, r right, f front) so the outside and inside pictures go on the right sides
  const wall = (x0, x1, z0, z1, y0, y1, mat = S.wall, face = null) => {
    if (face && mat === S.wall && (TO || TI)) {
      const m = [S.wall, S.wall, S.wall, S.wall, S.wall, S.wall], O = { b: 5, l: 1, r: 0, f: 4 }[face], I = { b: 4, l: 0, r: 1, f: 5 }[face]; if (TO) m[O] = TO; if (TI) m[I] = TI;
      return put(uvBox(x1 - x0, y1 - y0, z1 - z0), m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0);
    }
    return put(S.box, mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0);
  };
  const accent = new THREE.MeshStandardMaterial({ color: rec.c || '#ff5a3c', roughness: 0.5, emissive: rec.c || '#ff5a3c', emissiveIntensity: 0.18 });
  // floors
  const fl = new THREE.Mesh(S.plane, S.floor); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0.03, ZBC); fl.scale.set(PW - 2 * T, BLD_D - 2 * T, 1); g.add(fl);
  const ap = new THREE.Mesh(S.plane, S.apron); ap.rotation.x = -Math.PI / 2; ap.position.set(0, 0.025, (ZF + PD / 2) / 2); ap.scale.set(PW, PD / 2 - ZF, 1); g.add(ap);
  for (const sx of [-6.4, -1.0, 1.0, 6.4]) put(S.box, S.white, sx, 0.05, (ZF + PD / 2) / 2, 0.12, 0.03, PD / 2 - ZF - 0.6, false);
  // walls: back, sides, and a front wall with two doorways (pillars, a centre pier, and a lintel over each doorway)
  wall(-PW / 2, PW / 2, ZB0, ZB0 + T, 0, BH, S.wall, 'b'); wall(-PW / 2, -PW / 2 + T, ZB0, ZF, 0, BH, S.wall, 'l'); wall(PW / 2 - T, PW / 2, ZB0, ZF, 0, BH, S.wall, 'r');
  const px = DOOR_X + DOOR_W / 2, pw = DOOR_X - DOOR_W / 2; // outer / inner edge of a doorway
  wall(-PW / 2, -px, ZF - T, ZF, 0, BH, S.wall, 'f'); wall(px, PW / 2, ZF - T, ZF, 0, BH, S.wall, 'f'); wall(-pw, pw, ZF - T, ZF, 0, BH, S.wall, 'f');
  wall(-px, -pw, ZF - T, ZF, DOOR_H, BH, S.wall, 'f'); wall(pw, px, ZF - T, ZF, DOOR_H, BH, S.wall, 'f');
  // inside: dark wainscot, ceiling lights
  if (!TI) { wall(-PW / 2 + T, PW / 2 - T, ZB0 + T, ZB0 + T + 0.05, 0, 1.25, S.wains); wall(-PW / 2 + T, -PW / 2 + T + 0.05, ZB0 + T, ZF - T, 0, 1.25, S.wains); wall(PW / 2 - T - 0.05, PW / 2 - T, ZB0 + T, ZF - T, 0, 1.25, S.wains); }
  for (const sx of [-4.5, -1.5, 1.5, 4.5]) put(S.box, S.strip, sx, BH - 0.3, ZBC, 0.3, 0.08, 7.0, false);
  for (const z of [ZB0 + 2.2, ZBC, ZF - 2.2]) put(S.box, S.dark, 0, BH - 0.15, z, PW - 2 * T, 0.3, 0.25, false);
  // roof, parapet, air-con
  for (let k = 0; k < F; k++) put(S.box, S.roof, 0, BH + 0.15 + k * (FH + 0.3), ZBC, PW + 0.2, 0.3, BLD_D + 0.2); // the ground-floor ceiling, then a slab above each extra floor
  wall(-PW / 2 - 0.1, PW / 2 + 0.1, ZB0 - 0.1, ZB0 + 0.1, HT, HT + 0.5); wall(-PW / 2 - 0.1, -PW / 2 + 0.1, ZB0, ZF, HT, HT + 0.5); wall(PW / 2 - 0.1, PW / 2 + 0.1, ZB0, ZF, HT, HT + 0.5);
  put(S.box, S.metal, 5.2, HT + 0.45, ZBC - 2, 1.8, 0.9, 1.3); put(S.box, S.dark, 5.2, HT + 0.93, ZBC - 2, 1.2, 0.06, 0.9);
  // extra floors you bought: closed storeys with windows, stacked on top
  for (let k = 1; k < F; k++) {
    const y0 = BH + 0.3 + (k - 1) * (FH + 0.3), y1 = y0 + FH, ym = (y0 + y1) / 2;
    wall(-PW / 2, PW / 2, ZB0, ZB0 + T, y0, y1, S.wall, 'b'); wall(-PW / 2, -PW / 2 + T, ZB0, ZF, y0, y1, S.wall, 'l'); wall(PW / 2 - T, PW / 2, ZB0, ZF, y0, y1, S.wall, 'r'); wall(-PW / 2, PW / 2, ZF - T, ZF, y0, y1, S.wall, 'f');
    for (const sx of [-6, -2, 2, 6]) { put(S.box, S.frame, sx, ym, ZF + 0.01, 1.9, 1.7, 0.08, false); put(S.box, S.glass, sx, ym, ZF + 0.05, 1.7, 1.5, 0.05, false); put(S.box, S.frame, sx, ym, ZB0 - 0.01, 1.9, 1.7, 0.08, false); put(S.box, S.glass, sx, ym, ZB0 - 0.05, 1.7, 1.5, 0.05, false); }
    for (const sx of [-1, 1]) for (const dz of [-2.4, 0.2, 2.8]) { put(S.box, S.frame, sx * (PW / 2 + 0.01), ym, ZBC + dz, 0.08, 1.7, 1.9, false); put(S.box, S.glass, sx * (PW / 2 + 0.05), ym, ZBC + dz, 0.05, 1.5, 1.7, false); }
    put(S.box, S.strip, 0, y1 - 0.25, ZBC, PW - 2, 0.08, 0.3, false); put(S.box, accent, 0, y1 - 0.12, ZF + 0.02, PW + 0.06, 0.2, 0.08, false);
  }
  // doorways: the roll-up doors are rolled up (barrel above each opening), with jambs either side
  for (const s of [-1, 1]) {
    const cx = s * DOOR_X, bar = put(S.barrel, S.shutter, cx, DOOR_H + 0.42, ZF + 0.22, 1, DOOR_W - 0.3, 1); bar.rotation.z = Math.PI / 2;
    for (const e of [-1, 1]) put(S.box, S.frame, cx + e * (DOOR_W / 2 + 0.04), DOOR_H / 2, ZF + 0.02, 0.16, DOOR_H, 0.34);
    put(S.box, S.frame, cx, DOOR_H + 0.05, ZF + 0.02, DOOR_W + 0.3, 0.12, 0.34); put(S.box, S.lamp, cx, DOOR_H + 0.95, ZF + 0.3, 0.7, 0.22, 0.3, false);
  }
  put(S.box, accent, 0, 4.78, ZF + 0.02, PW + 0.06, 0.36, 0.08, false); put(S.box, accent, -PW / 2 - 0.02, 4.78, ZBC, 0.08, 0.36, BLD_D + 0.06, false); put(S.box, accent, PW / 2 + 0.02, 4.78, ZBC, 0.08, 0.36, BLD_D + 0.06, false);
  put(S.box, S.frame, 0, 1.15, ZF + 0.03, 1.3, 2.3, 0.18); put(S.box, S.glass, 0, 1.55, ZF + 0.14, 0.7, 0.9, 0.06, false); // pedestrian door in the centre pier
  for (const sx of [-1, 1]) for (const dz of [-2.2, 1.6]) put(S.box, S.glass, sx * (PW / 2 - 0.02), 2.9, ZBC + dz, 0.1, 1.1, 1.6, false);
  // the points bank: a cash-machine kiosk on the right-hand outside wall (drive up beside it to deposit or withdraw points)
  { const B = bankParts(), bx = PW / 2 + kx(rec) + 0.42, bz = ZF - 3.0;
    put(S.box, B.body, bx, 1.05, bz, 0.7, 2.1, 1.1); put(S.box, B.trim, bx + 0.36, 1.05, bz, 0.04, 2.14, 1.14, false);
    const scr = put(S.box, [B.screen, B.trim, B.trim, B.trim, B.trim, B.trim], bx + 0.37, 1.45, bz, 0.05, 0.62, 0.86, false); void scr;
    put(S.box, B.pad, bx + 0.42, 0.98, bz, 0.12, 0.08, 0.6, false); put(S.box, B.slot, bx + 0.39, 0.78, bz, 0.04, 0.05, 0.5, false);
    put(S.box, [B.sign, B.trim, B.trim, B.trim, B.sign, B.trim], bx + 0.08, 2.45, bz, 0.9, 0.5, 1.4, false); }
  // the house on the side (bought in the workshop's Building tab): small or big, with rooms and furniture inside
  if (rec.h) { const own2 = (c, o = {}) => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o }); own.push(m); return m; }; buildHouse(g, houseLayout(rec), rec, put, S, own2); if (g.userData.houseGeo) geos.push(g.userData.houseGeo); }
  // the mailbox at the kerb: online orders are delivered here (the flag goes up when something's waiting)
  if (rec.m) {
    const [mx, mz] = mailboxAt(rec), MB = new THREE.Group(); MB.position.set(mx, 0, mz); g.add(MB);
    const mb = (c, o = {}) => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, ...o }); own.push(m); return m; };
    const body = mb('#2b2d33', { metalness: 0.5, roughness: 0.4 }), postM = mb('#6b4a2e', { roughness: 0.9 });
    const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; MB.add(o); geos.push(geo); return o; };
    add(new THREE.BoxGeometry(0.1, 1.08, 0.1), postM, 0, 0.54, 0); add(new THREE.BoxGeometry(0.2, 0.04, 0.46), postM, 0, 1.07, 0);
    add(new THREE.BoxGeometry(0.25, 0.15, 0.5), body, 0, 1.165, 0); const top = add(new THREE.CylinderGeometry(0.125, 0.125, 0.5, 14, 1, false, -Math.PI / 2, Math.PI), body, 0, 1.24, 0); top.rotation.x = Math.PI / 2;
    add(new THREE.BoxGeometry(0.2, 0.025, 0.4), mb('#1a1b1f'), 0, 1.1, 0); // (inside floor)
    const door = new THREE.Group(); door.position.set(0, 1.09, 0.255); MB.add(door); // hinged at the bottom, opens down toward you
    const dm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.27, 0.014), body); dm.position.set(0, 0.135, 0); door.add(dm); geos.push(dm.geometry);
    const kn = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.025, 0.03), mb('#c9c9c9', { metalness: 0.8 })); kn.position.set(0, 0.22, 0.015); door.add(kn); geos.push(kn.geometry);
    const flag = new THREE.Group(); flag.position.set(0.135, 1.16, -0.12); MB.add(flag);
    const fp = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.22, 0.015), mb('#d23a2a')), ff = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.08, 0.13), mb('#d23a2a', { emissive: '#7a1008', emissiveIntensity: 0.4 }));
    fp.position.set(0, 0.11, 0); ff.position.set(0, 0.19, 0.06); flag.add(fp, ff); flag.rotation.x = Math.PI / 2; geos.push(fp.geometry, ff.geometry);
    g.userData.mb = { door, flag, x: mx, z: mz };
  }
  // sign on the roof
  const tex = signTexture(rec.n, ownerName, rec.c || '#ff5a3c');
  const face = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 0.5, roughness: 0.6 });
  for (const sx of [-4.6, 4.6]) put(S.box, S.dark, sx, HT + 0.7, ZF - 0.6, 0.18, 1.4, 0.18);
  const sign = new THREE.Mesh(S.box, [S.dark, S.dark, S.dark, S.dark, face, S.dark]); sign.position.set(0, HT + 1.9, ZF - 0.6); sign.scale.set(11, 2, 0.26); sign.castShadow = true; g.add(sign);
  // forecourt dressing
  for (const [x, z] of [[-7.2, ZF + 1.4], [7.2, ZF + 1.4], [-1.2, ZF + 3.2]]) put(S.cone, S.cone2, x, 0.4, z, 1, 1, 1);
  put(S.drum, S.drumA, -7.2, 0.5, ZF + 2.6, 1, 1, 1); put(S.drum, S.drumB, -6.3, 0.5, ZF + 2.8, 1, 1, 1);
  // ---- the workshop inside: tool chest, bench with pegboard, tyre stacks, drums, shelf ----
  put(S.box, S.chest, -5.2, 0.62, ZB0 + T + 0.4, 1.3, 1.2, 0.65);
  put(S.box, S.wood, 4.8, 1.0, ZB0 + T + 0.5, 4.4, 0.1, 0.95); for (const [dx, dz] of [[-2.05, -0.4], [2.05, -0.4], [-2.05, 0.4], [2.05, 0.4]]) put(S.box, S.metal, 4.8 + dx, 0.5, ZB0 + T + 0.5 + dz, 0.1, 1.0, 0.1);
  put(S.box, S.wood, 4.8, 0.4, ZB0 + T + 0.5, 4.2, 0.05, 0.8); put(S.box, S.dark, 3.4, 1.14, ZB0 + T + 0.55, 0.25, 0.18, 0.2); put(S.box, S.peg, 4.8, 2.15, ZB0 + T + 0.04, 4.4, 1.4, 0.05, false);
  for (const [tx, tz] of [[-7.05, ZB0 + T + 0.5], [-6.15, ZB0 + T + 0.5], [-7.05, ZB0 + T + 1.4]]) for (let i = 0; i < 4; i++) { const t = put(S.tire, S.rubber, tx, 0.14 + i * 0.26, tz, 1, 1, 1); t.rotation.x = Math.PI / 2; }
  put(S.drum, S.drumB, -7.15, 0.5, ZBC + 1.2, 1, 1, 1); put(S.drum, S.drumA, -7.15, 0.5, ZBC + 2.2, 1, 1, 1);
  for (const y of [0.5, 1.2, 1.9]) put(S.box, S.metal, -7.35, y, ZBC - 2, 0.5, 0.05, 3.0, false); for (const [y, dz] of [[0.72, -3], [0.72, -1.4], [1.42, -2.2], [1.42, -0.9]]) put(S.box, S.wood, -7.35, y, ZBC + dz + 0.7, 0.4, 0.36, 0.7);
  g.userData = { ...g.userData, tex, face, accent, dispose() { tex.dispose(); face.dispose(); accent.dispose(); own.forEach(m => m.dispose()); geos.forEach(x => x.dispose()); } };
  return g;
}

export class GarageSystem {
  // c: { scene, camera, canvas, world, net(), toast, hudMsg, audio, score(), spend(n), player(), mode(), paused(), spawning(), driverName(), color(), riding(), hudVisible(),
  //      openGarage(), closePause(), place(x,z,yaw), renderGarage(), shake(n), onChange() }
  constructor(c) {
    this.c = c; this.mine = this.load(); this.objs = new Map(); this.building = false; this.shop = null; this.sel = null; this.nameVal = ''; this.lat0 = null; this.lon0 = null;
    this.tgt = new THREE.Vector3(); this.tgtY = 0; this.h = 90; this.camPos = new THREE.Vector3(); this.camLook = new THREE.Vector3(); this.camInit = false;
    this.ptrs = new Map(); this.pinch = 0; this.ray = new THREE.Raycaster(); this.t1 = 0; this.t2 = 0; this.t3 = 0; this.sig = ''; this.delId = null; this.nearId = null; this.insideId = null; this.clock = 0; this.vo = '';
    this.fill = new THREE.PointLight('#fff1dc', 0, 26, 2); c.scene.add(this.fill); // one light, always present (so shaders never recompile), switched on near/inside your garage
    this.walls = { wo: null, wi: null }; this.wallPick = null; this.makeHighlight(); this.makeUI(); this.makeWorkshop(); this.makeFileInput(); this.loadWalls();
    this.onDown = e => this.pointerDown(e); this.onMove = e => this.pointerMove(e); this.onUp = e => this.pointerUp(e); this.onWheel = e => this.wheel(e);
  }
  get busy() { return this.building || !!this.shop; }

  // ---------- saved garages ----------
  load() { try { const a = JSON.parse(localStorage.getItem(this.key || KEY) || '[]'); return Array.isArray(a) ? a.filter(g => g && isFinite(g.la) && isFinite(g.lo)).slice(0, GARAGE_MAX) : []; } catch { return []; } }
  save() { try { localStorage.setItem(this.key || KEY, JSON.stringify(this.mine)); } catch { } this.c.net().setGarages(this.mine.map(pub)); this.c.onChange && this.c.onChange(); }

  // ---------- 3D objects (mine and everyone else's) ----------
  ownerName() { return this.c.driverName(); }
  pos(rec) { const [x, z] = this.c.world.proj(rec.la, rec.lo); return [x, z]; }
  baseY(x, z, yaw) {
    const e = this.c.world.elev, s = Math.sin(yaw), co = Math.cos(yaw); let h = -1e9;
    for (const [lx, lz] of [[0, 0], [-PW / 2, -PD / 2], [PW / 2, -PD / 2], [PW / 2, PD / 2], [-PW / 2, PD / 2]]) h = Math.max(h, e.at(x + lx * co + lz * s, z - lx * s + lz * co));
    return isFinite(h) ? h : 0;
  }
  toWorld(o, lx, lz) { const s = Math.sin(o.yaw), co = Math.cos(o.yaw); return [o.x + lx * co + lz * s, o.z - lx * s + lz * co]; }
  toLocal(o, x, z) { const dx = x - o.x, dz = z - o.z, s = Math.sin(o.yaw), co = Math.cos(o.yaw); return [dx * co - dz * s, dx * s + dz * co]; }
  // solid parts of a garage as world-space polygons: the walls (with the doorways left open), the workshop furniture, and the pad (keeps trees away)
  polys(x, z, yaw, rec = null) {
    const s = Math.sin(yaw), co = Math.cos(yaw), toW = (lx, lz) => [x + lx * co + lz * s, z - lx * s + lz * co], rect = (x0, z0, x1, z1) => [toW(x0, z0), toW(x1, z0), toW(x1, z1), toW(x0, z1)], px = DOOR_X + DOOR_W / 2, pw = DOOR_X - DOOR_W / 2;
    return {
      walls: [rect(-PW / 2, ZB0, PW / 2, ZB0 + T), rect(-PW / 2, ZB0, -PW / 2 + T, ZF), rect(PW / 2 - T, ZB0, PW / 2, ZF), rect(-PW / 2, ZF - T, -px, ZF), rect(px, ZF - T, PW / 2, ZF), rect(-pw, ZF - T, pw, ZF)],
      props: [rect(PW / 2 + kx(rec), ZF - 3.6, PW / 2 + kx(rec) + 0.85, ZF - 2.4), rect(-5.85, ZB0 + T, -4.55, ZB0 + T + 0.75), rect(2.6, ZB0 + T, 7.0, ZB0 + T + 1.05), rect(-7.65, ZB0 + T, -5.7, ZB0 + T + 1.9), rect(-7.65, ZBC + 0.7, -6.7, ZBC + 2.7), rect(-7.65, ZBC - 3.5, -7.0, ZBC - 0.5)],
      house: (() => { const L = houseLayout(rec); if (!L) return []; const out = [];
        for (const w of L.walls) out.push({ poly: rect(w.x0, w.z0, w.x1, w.z1), top: w.y1, bot: w.bot ?? null });
        for (const p of L.props) if (p.solid) out.push({ poly: rect(p.x0, p.z0, p.x1, p.z1), top: p.y1, bot: p.bot });
        for (const px of [-1.5, 1.5]) out.push({ poly: rect(L.doorX + px - 0.1, ZF + 1.75, L.doorX + px + 0.1, ZF + 1.95), top: 2.8 });
        return out; })(),
      mbox: rec && rec.m ? (() => { const [mx, mz] = mailboxAt(rec); return [rect(mx - 0.1, mz - 0.1, mx + 0.1, mz + 0.1)]; })() : [],
      pad: [toW(-PW / 2 - 12, -PD / 2 - 12), toW(PW / 2 + 12, -PD / 2 - 12), toW(PW / 2 + 12, PD / 2 + 12), toW(-PW / 2 - 12, PD / 2 + 12)], // the whole levelled area: no trees on it
    };
  }
  addObj(key, rec, own, ownerName, anim = false) {
    this.removeObj(key); const w = this.c.world, [x, z] = this.pos(rec), yaw = rec.y || 0, g = buildExterior(rec, ownerName, this.texOf(rec, own));
    const fl = w.flattenPad(key, x, z, yaw, PW, PD), y = fl ? fl.y : this.baseY(x, z, yaw); // level the ground under it (retried later if the ground hasn't loaded yet)
    g.position.set(x, y, z); g.rotation.y = yaw; if (anim) g.scale.y = 0.02; this.c.scene.add(g);
    const P = this.polys(x, z, yaw, rec), ids = [], hh = heightOf(floorsOf(rec)) + 0.6;
    P.house.forEach((h, i) => { w.addExtra({ id: `${key}:h${i}`, poly: h.poly, top: y + h.top, ...(h.bot != null ? { bot: y + h.bot } : {}) }); ids.push(`${key}:h${i}`); });
    { const L = houseLayout(rec); if (L && w.addInteriorK) { const [hx, hz] = this.toWorld({ x, z, yaw }, (L.x0 + L.x1) / 2, (L.z0 + L.z1) / 2); w.addInteriorK(key + ':house', hx, hz, yaw, L.W - 0.1, L.z1 - L.z0 - 0.1, y + L.fy); } }
    P.mbox.forEach((poly, i) => { w.addExtra({ id: `${key}:m${i}`, poly, top: y + 1.4 }); ids.push(`${key}:m${i}`); }); P.walls.forEach((poly, i) => { w.addExtra({ id: `${key}:w${i}`, poly, top: y + hh }); ids.push(`${key}:w${i}`); });
    P.props.forEach((poly, i) => { w.addExtra({ id: `${key}:p${i}`, poly, top: y + 1.7 }); ids.push(`${key}:p${i}`); });
    w.addExtra({ id: key + ':pad', poly: P.pad, noCollide: true }); ids.push(key + ':pad'); w.addPaved(key, x, z, yaw, PW, PD); w.pruneTreesIn(P.pad);
    this.objs.set(key, { key, rec, own, ownerName, g, x, z, y, yaw, hh, flat: !!fl, ids, anim: anim ? 0 : 1, sigName: this.sigOf(rec, ownerName, own) });
  }
  // pictures on the walls: mine come from this device, other players' arrive over the asset channel
  texOf(rec, own) {
    if (own) return this.walls;
    const n = this.c.net(), get = k => { const v = n.assets && n.assets.get(rec.o + '|' + k); return v && typeof v.data === 'string' && v.data.length < 600000 && /^data:image\/(jpeg|png|webp);base64,/.test(v.data) ? v : null; };
    return { wo: get('wo'), wi: get('wi') };
  }
  sigOf(rec, ownerName, own) { const t = this.texOf(rec, own); return [rec.n, rec.c, ownerName, floorsOf(rec), t.wo ? t.wo.h : '', t.wi ? t.wi.h : '', rec.h | 0, houseSize(rec), rec.m ? 1 : 0].join('|'); }
  // a look change (name, colour, floors, wall pictures): swap the building's model, leave the ground and colliders alone
  rebuildLook(o, rec, ownerName) {
    if ((o.rec.h | 0) !== (rec.h | 0) || houseSize(o.rec) !== houseSize(rec) || !o.rec.m !== !rec.m) { const k = o.key, own = o.own; this.removeObj(k); this.addObj(k, rec, own, ownerName); return; } // (a house or mailbox: new colliders too)
    const w = this.c.world, old = o.g, g = buildExterior(rec, ownerName, this.texOf(rec, o.own));
    g.position.copy(old.position); g.rotation.copy(old.rotation); g.scale.copy(old.scale); g.visible = old.visible; this.c.scene.add(g); this.c.scene.remove(old); old.userData.dispose && old.userData.dispose();
    o.g = g; o.rec = rec; o.ownerName = ownerName; o.hh = heightOf(floorsOf(rec)) + 0.6; o.sigName = this.sigOf(rec, ownerName, o.own);
    for (const id of o.ids) { const ex = w.extraById.get(id); if (ex && !ex.noCollide && !id.includes(':p')) ex.top = o.y + o.hh; }
  }
  removeObj(key) {
    const o = this.objs.get(key); if (!o) return; this.objs.delete(key); this.c.scene.remove(o.g); o.g.userData.dispose && o.g.userData.dispose();
    for (const id of o.ids) this.c.world.removeExtra(id); this.c.world.removePaved(key); this.c.world.unflattenPad(key); if (this.c.world.removeInteriorK) this.c.world.removeInteriorK(key + ':house');
  }
  rebuildAll() { // after the world's origin changed (a different place)
    for (const k of [...this.objs.keys()]) this.removeObj(k);
    this.syncMine(); this.syncRemote(this.c.net().active ? this.c.net().remoteGarages() : [], true);
  }
  syncMine() {
    const want = new Set(this.mine.map(g => 'me:' + g.i));
    for (const k of [...this.objs.keys()]) if (k.startsWith('me:') && !want.has(k)) this.removeObj(k);
    for (const g of this.mine) { const k = 'me:' + g.i, o = this.objs.get(k), nm = this.ownerName(); if (!o) this.addObj(k, g, true, nm); else if (o.sigName !== this.sigOf(g, nm, true)) this.rebuildLook(o, g, nm); else o.rec = g; }
  }
  syncRemote(list, force = false) {
    const want = new Map(); for (const r of list) want.set(r.o + ':' + r.i, r);
    for (const k of [...this.objs.keys()]) if (!k.startsWith('me:') && !want.has(k)) this.removeObj(k);
    for (const [k, r] of want) {
      const o = this.objs.get(k), sg = this.sigOf(r, r.on || '', false), mv = o && (Math.abs(o.rec.la - r.la) > 1e-6 || Math.abs(o.rec.lo - r.lo) > 1e-6 || Math.abs((o.rec.y || 0) - (r.y || 0)) > 1e-3);
      if (!o || force || mv) { const fresh = !o && !force; this.addObj(k, r, false, r.on || '', fresh); } else if (o.sigName !== sg) this.rebuildLook(o, r, r.on || '');
    }
  }
  // standing in one of the houses (yours or a friend's): the floor under you (both storeys and the stairs), or null
  floorAt(x, z, y) {
    for (const o of this.objs.values()) { if (!o.rec.h || Math.abs(o.x - x) > 30 || Math.abs(o.z - z) > 30) continue; const L = houseLayout(o.rec), [lx, lz] = this.toLocal(o, x, z), f = houseFloor(L, lx, lz, y - o.y); if (f != null) return { y: o.y + f, o, L, up: L.up != null && f >= L.up - 0.01 }; }
    return null;
  }
  // which saved garages are in use: World Drive's (solo and multiplayer) or Story mode's (kept apart, so buying in one doesn't touch the other)
  setSlot(slot) {
    const k = slot === 'story' ? KEY_STORY : KEY; if ((this.key || KEY) === k) return;
    if (this.busy) this.cancel(true);
    this.key = k; for (const kk of [...this.objs.keys()]) if (kk.startsWith('me:')) this.removeObj(kk);
    this.mine = this.load(); try { this.c.net().setGarages(this.mine.map(pub)); } catch { } this.syncMine(); this.c.onChange && this.c.onChange(); this.drawUI && this.drawUI();
  }
  insideOf(o, x, z) { const [lx, lz] = this.toLocal(o, x, z); return Math.abs(lx) < PW / 2 - 0.5 && lz > ZB0 + 0.4 && lz < ZF + 0.5; }

  // ---------- per-frame ----------
  update(dt) {
    const c = this.c, w = c.world; this.clock += dt;
    { // the on-screen Garage button: only while driving in World Drive
      const show = c.mode() === 'world' && !c.spawning() && !c.paused() && !this.busy && c.hudVisible() && !(c.riding && c.riding()) && this.mine.length < GARAGE_MAX;
      if (show !== this.btnShow || this.btn.hidden === show) { this.btnShow = show; this.btn.hidden = !show; }
      if (show) { const ready = this.afford(); if (ready !== this.btnReady) { this.btnReady = ready; this.btn.classList.toggle('ready', ready); this.btn.setAttribute('aria-disabled', String(!ready)); } }
    }
    if (w.lat0 == null || !isFinite(w.lat0)) return; // no place loaded yet
    const vis = c.mode() === 'world'; // garages only exist in World Drive (not in story races or the menu)
    for (const o of this.objs.values()) if (o.g.visible !== vis) o.g.visible = vis;
    if (w.lat0 !== this.lat0 || w.lon0 !== this.lon0) { this.lat0 = w.lat0; this.lon0 = w.lon0; this.rebuildAll(); }
    this.t1 -= dt; if (this.t1 <= 0) { this.t1 = 1; this.syncMine(); this.syncRemote(c.net().active ? c.net().remoteGarages() : []); c.net().setGarages(this.mine.map(pub)); }
    this.t2 -= dt; if (this.t2 <= 0) { // the ground may load after a garage appears: level it then, and keep the garage sitting on it
      this.t2 = 2;
      for (const o of this.objs.values()) {
        if (!o.flat) { const fl = w.flattenPad(o.key, o.x, o.z, o.yaw, PW, PD); if (fl) { o.flat = true; w.pruneTreesIn(this.polys(o.x, o.z, o.yaw).pad); } }
        const y = o.flat ? w.elev.at(o.x, o.z) : this.baseY(o.x, o.z, o.yaw);
        if (Math.abs(y - o.y) > 0.02) { o.y = y; o.g.position.y = y; for (const id of o.ids) { const ex = w.extraById.get(id); if (ex && !ex.noCollide) ex.top = y + (id.includes(':p') ? 1.7 : o.hh); } }
      }
    }
    for (const o of this.objs.values()) if (o.anim < 1) { o.anim = Math.min(1, o.anim + dt / 1.4); const e = 1 - Math.pow(1 - o.anim, 3); o.g.scale.y = Math.max(0.02, e); }
    // am I inside / near one of my garages? (drives the interior light and the pill)
    this.t3 -= dt; if (this.t3 <= 0) {
      this.t3 = 0.2; let near = null, inside = null, best = 1e9; const p = c.player(); this.nearO = null;
      if (c.mode() === 'world' && !c.spawning()) for (const o of this.objs.values()) if (o.own) { const d = Math.hypot(o.x - p.x, o.z - p.z); if (d < best) { best = d; this.nearD = d; this.nearO = o; } if (this.insideOf(o, p.x, p.z)) inside = o.key; else if (d < 26) near = near || o.key; }
      { let bank = null; if (c.mode() === 'world' && !c.spawning() && !this.busy) for (const o of this.objs.values()) if (o.own) { const [bx, bz] = this.toWorld(o, PW / 2 + kx(o.rec) + 2.3, ZF - 3.0); if (Math.hypot(bx - p.x, bz - p.z) < 4.2) { bank = o.key; break; } } this.bankNear = bank; }
      if (this.shop) inside = this.shop.id;
      if (inside && c.mode() === 'world' && !c.spawning() && c.repair && c.repair()) { c.toast && c.toast('Your garage crew fixed up your car', 2200); }
      if (inside !== this.insideId || near !== this.nearId) { this.insideId = inside; this.nearId = near; this.drawUI(); }
    }
    // interior light: bright while you are inside, a soft glow while you are close
    const o = this.nearO && this.objs.get(this.nearO.key); let target = 0;
    if (o && c.mode() === 'world') { target = this.insideId === o.key ? 150 : (this.nearD < 30 ? 40 : 0); const [fx, fz] = this.toWorld(o, 0, ZBC); this.fill.position.set(fx, o.y + BH - 0.9, fz); }
    { const me = c.me ? c.me() : c.player(), hf = me && c.mode() === 'world' ? this.floorAt(me.x, me.z, me.y ?? 0) : null; // in a house: light it
      if (hf) { const L = hf.L, [fx, fz] = this.toWorld(hf.o, (L.x0 + L.x1) / 2, (L.z0 + L.z1) / 2); this.fill.position.set(fx, hf.y + 2.5, fz); target = 110; } }
    this.fill.intensity += (target - this.fill.intensity) * Math.min(1, dt * 5);
    if (this.busy && c.mode() !== 'world') this.cancel(true);
  }

  // ---------- build mode ----------
  canStart() {
    const c = this.c;
    if (c.mode() !== 'world' || c.spawning()) { c.toast('Start a World Drive to build a garage'); return false; }
    if (this.mine.length >= GARAGE_MAX) { c.toast(`You can have up to ${GARAGE_MAX} garages. Demolish one to build another.`, 3200); return false; }
    if (c.riding && c.riding()) { c.toast('Get out of the car you\'re riding in first'); return false; }
    return true;
  }
  listen(on) {
    const f = on ? 'addEventListener' : 'removeEventListener';
    window[f]('pointerdown', this.onDown, true); window[f]('pointermove', this.onMove, true); window[f]('pointerup', this.onUp, true); window[f]('pointercancel', this.onUp, true);
    window[f]('wheel', this.onWheel, on ? { passive: false, capture: true } : { capture: true });
  }
  start() {
    if (this.busy || !this.canStart()) return;
    const c = this.c; c.closePause && c.closePause(); const p = c.player();
    this.building = true; this.sel = null; this.camInit = false; this.tgt.set(p.x, 0, p.z); this.h = 85; this.ptrs.clear();
    const nm = (c.driverName() || 'Driver'); this.nameVal = (nm.length <= 9 ? `${nm}'s Garage` : 'My Garage').slice(0, 18);
    this.listen(true); this.hl.visible = false; this.sig = ''; this.drawUI(); c.hudMsg && c.hudMsg('BUILD MODE', 900);
  }
  cancel(quiet) {
    if (this.shop) { this.leaveShop(quiet); return; }
    if (!this.building) return; this.building = false; this.sel = null; this.hl.visible = false; this.ptrs.clear(); this.listen(false);
    this.drawUI(); if (!quiet) this.c.toast('Garage building cancelled');
  }
  step(dt) { // runs instead of driving while building / in the workshop
    if (this.shop) { const p = this.c.player(); p.vx = 0; p.vz = 0; if (p.input) { p.input.throttle = 0; p.input.brake = 0; p.input.steer = 0; } p.sync && p.sync(0, 0, 0); return; }
    if (!this.building) return; const w = this.c.world;
    this.tgtY += (w.tileReady(this.tgt.x, this.tgt.z) ? w.elev.at(this.tgt.x, this.tgt.z) - this.tgtY : 0) * Math.min(1, dt * 5);
    if (this.sel) { this.sel.t = (this.sel.t || 0) - dt; if (this.sel.t <= 0) { this.sel.t = 0.5; this.validate(); } }
    this.updateHL(); const sig = this.uiSig(); if (sig !== this.sig) { this.sig = sig; this.drawUI(); }
  }
  // overhead camera while building, orbit camera inside the workshop; returns true while it owns the camera
  cameraStep(camera, dt) {
    if (this.shop) return this.shopCam(camera, dt);
    if (!this.building) return false;
    const a = 1.22, d = this.h, want = new THREE.Vector3(this.tgt.x, this.tgtY + d * Math.sin(a), this.tgt.z + d * Math.cos(a)), look = new THREE.Vector3(this.tgt.x, this.tgtY, this.tgt.z);
    if (!this.camInit) { this.camPos.copy(camera.position); this.camLook.copy(look); this.camInit = true; }
    const k = 1 - Math.exp(-dt * 7); this.camPos.lerp(want, k); this.camLook.lerp(look, k);
    camera.position.copy(this.camPos); camera.lookAt(this.camLook);
    if (camera.fov !== 55 || camera.near !== 0.5) { camera.fov = 55; camera.near = 0.5; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld(); return true;
  }

  // ---------- the workshop (inside your garage) ----------
  enter(key) { // park the car in the bay and open the workshop
    const o = this.objs.get(key || this.insideId || (this.nearO && this.nearO.key)), c = this.c;
    if (!o || !o.own) { c.toast('Drive to your garage first'); return; }
    if (c.mode() !== 'world' || c.spawning()) { c.toast('Start a World Drive first'); return; }
    if (c.riding && c.riding()) { c.toast('Get out of the car you\'re riding in first'); return; }
    if (this.busy) this.cancel(true); c.closePause && c.closePause();
    const [x, z] = this.toWorld(o, 0, ZBC); c.place(x, z, o.yaw); // nose towards the doorways
    this.shop = { id: o.key, a: 0.75, el: 0.2, r: 5.4, tab: this.shopTab || 'lights' }; this.camInit = false; this.vo = ''; this.ptrs.clear(); this.listen(true);
    document.body.classList.add('in-workshop'); this.ws.hidden = false; this.syncTabs(); this.c.renderGarage && this.c.renderGarage(); this.drawUI();
    c.hudMsg && c.hudMsg('YOUR GARAGE', 900);
  }
  leaveShop(quiet) {
    if (!this.shop) return; this.shop = null; this.ptrs.clear(); this.listen(false); this.ws.hidden = true; document.body.classList.remove('in-workshop');
    try { this.c.camera.clearViewOffset(); } catch { } this.vo = ''; this.drawUI(); if (!quiet) this.c.toast('Drive out when you are ready');
  }
  setTab(t) { if (!this.shop) return; this.shop.tab = this.shopTab = t; this.syncTabs(); this.c.renderGarage && this.c.renderGarage(); }
  syncTabs() { this.ws.querySelectorAll('[data-ws-tab]').forEach(b => { const on = b.dataset.wsTab === (this.shop && this.shop.tab); b.classList.toggle('on', on); if (on) try { b.scrollIntoView({ inline: 'nearest', block: 'nearest' }); } catch { } }); }
  shopCam(camera, dt) {
    const s = this.shop, o = this.objs.get(s.id); if (!o) { this.leaveShop(true); return false; }
    const p = this.c.player(), [cx, cz] = this.toLocal(o, p.x, p.z);
    const lx = Math.max(-PW / 2 + 0.9, Math.min(PW / 2 - 0.9, cx + s.r * Math.sin(s.a))), lz = Math.max(ZB0 + 0.9, Math.min(ZF - 0.6, cz + s.r * Math.cos(s.a))); // never outside the walls
    const [wx, wz] = this.toWorld(o, lx, lz), wy = Math.min(o.y + BH - 0.5, (p.y || o.y) + 0.9 + s.r * Math.sin(s.el)), look = new THREE.Vector3(p.x, (p.y || o.y) + 0.7, p.z), want = new THREE.Vector3(wx, wy, wz);
    if (!this.camInit) { this.camPos.copy(camera.position); this.camLook.copy(look); this.camInit = true; }
    const k = 1 - Math.exp(-dt * 8); this.camPos.lerp(want, k); this.camLook.lerp(look, k); camera.position.copy(this.camPos); camera.lookAt(this.camLook);
    // keep the car clear of the side panel: shift the picture left on wide screens, up on tall ones
    const W = window.innerWidth, H = window.innerHeight, narrow = W <= 760, sig = `${W}x${H}`;
    if (camera.fov !== 48 || camera.near !== 0.1 || this.vo !== sig) { camera.fov = 48; camera.near = 0.1; this.vo = sig; if (narrow) camera.setViewOffset(W, H, 0, H * 0.2, W, H); else camera.setViewOffset(W, H, W * 0.17, 0, W, H); camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld(); return true;
  }
  makeWorkshop() {
    const ws = document.createElement('div'); ws.id = 'workshop'; ws.hidden = true;
    ws.innerHTML = `<div class="ws-head"><b>Your garage</b><button data-ws="exit">Done</button></div>
      <div class="ws-tabs"><button data-ws-tab="lights">Lights</button><button data-ws-tab="custom">Custom</button><button data-ws-tab="orn">Ornaments</button><button data-ws-tab="nitro">Nitro</button><button data-ws-tab="wings">Wings</button><button data-ws-tab="float">Floaties</button><button data-ws-tab="sub">Submarine</button><button data-ws-tab="tickets">Scratch-offs</button><button data-ws-tab="stunt">Stunts</button><button data-ws-tab="interior">Cockpit</button><button data-ws-tab="driver">Driver</button><button data-ws-tab="weapon">Weapon</button><button data-ws-tab="build">Building</button><button data-ws-tab="car">Car</button><button data-ws-tab="frame">Frame</button></div>
      <div class="ws-body" data-garage data-variant="workshop"></div><div class="ws-hint">Drag to look around · pinch or scroll to zoom · drive out when you are done</div>`;
    document.body.appendChild(ws); this.ws = ws; let last = -1e9;
    const h = e => {
      const b = e.target.closest && e.target.closest('[data-ws],[data-ws-tab]'); if (!b) return; e.preventDefault(); e.stopPropagation();
      if (e.type === 'click' && performance.now() - last < 700) return; if (e.type === 'pointerdown') last = performance.now();
      if (b.dataset.ws === 'exit') this.leaveShop(); else if (b.dataset.wsTab) this.setTab(b.dataset.wsTab);
    };
    ws.addEventListener('pointerdown', h); ws.addEventListener('click', h); ws.addEventListener('keydown', e => e.stopPropagation());
  }

  // ---------- pointer handling (mouse and touch) ----------
  ignore(e) { return !!(e.target && e.target.closest && e.target.closest('#garageUI,#workshop,#rideUI,#pause,button,input,textarea,select,a')); }
  pointerDown(e) {
    if (!this.busy || this.ignore(e)) return; e.preventDefault(); e.stopPropagation();
    this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: performance.now(), moved: false });
    if (this.ptrs.size === 2) { const [a, b] = [...this.ptrs.values()]; this.pinch = Math.hypot(a.x - b.x, a.y - b.y); for (const p of this.ptrs.values()) p.moved = true; }
  }
  pointerMove(e) {
    const p = this.ptrs.get(e.pointerId); if (!this.busy || !p) return; e.preventDefault();
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (Math.hypot(p.x - p.x0, p.y - p.y0) > 8) p.moved = true;
    if (this.ptrs.size >= 2) { const [a, b] = [...this.ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (this.pinch > 0 && d > 0) this.zoom(this.pinch / d); this.pinch = d; return; }
    if (!p.moved) return;
    if (this.shop) { this.shop.a -= dx * 0.008; this.shop.el = Math.max(0.02, Math.min(0.9, this.shop.el + dy * 0.005)); return; } // drag = orbit the car
    const mpp = 2 * this.h * Math.tan(THREE.MathUtils.degToRad(55) / 2) / Math.max(1, window.innerHeight); // metres per pixel at the target
    this.pan(-dx * mpp, -dy * mpp / Math.sin(1.22));
  }
  pointerUp(e) {
    const p = this.ptrs.get(e.pointerId); if (!p) return; this.ptrs.delete(e.pointerId); if (this.ptrs.size < 2) this.pinch = 0;
    if (this.building && !p.moved && performance.now() - p.t0 < 700 && !this.ignore(e)) this.tap(e.clientX, e.clientY);
  }
  wheel(e) { if (!this.busy || this.ignore(e)) return; e.preventDefault(); this.zoom(Math.exp(e.deltaY * 0.0012)); }
  pan(dx, dz) { // keep the camera within reach of the player so the streets stay loaded
    const p = this.c.player(); this.tgt.x += dx; this.tgt.z += dz; const ox = this.tgt.x - p.x, oz = this.tgt.z - p.z, d = Math.hypot(ox, oz), R = 230;
    if (d > R) { this.tgt.x = p.x + ox / d * R; this.tgt.z = p.z + oz / d * R; }
  }
  zoom(f) { if (this.shop) { this.shop.r = Math.max(3.2, Math.min(7.5, this.shop.r * f)); return; } this.h = Math.max(28, Math.min(190, this.h * f)); }

  // ---------- picking and validity ----------
  pick(cx, cy) {
    const cam = this.c.camera, r = this.c.canvas.getBoundingClientRect(), ndc = new THREE.Vector2((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height * 2 - 1));
    cam.updateMatrixWorld(); this.ray.setFromCamera(ndc, cam);
    const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), p = new THREE.Vector3(); let y = this.tgtY;
    for (let k = 0; k < 3; k++) { pl.constant = -y; if (!this.ray.ray.intersectPlane(pl, p)) return null; y = this.c.world.elev.at(p.x, p.z); if (!isFinite(y)) y = 0; }
    return { x: p.x, z: p.z, y };
  }
  inside(sel, x, z) { const dx = x - sel.x, dz = z - sel.z, s = Math.sin(sel.yaw), c = Math.cos(sel.yaw), lx = dx * c - dz * s, lz = dx * s + dz * c; return Math.abs(lx) <= PW / 2 && Math.abs(lz) <= PD / 2; }
  tap(cx, cy) {
    const p = this.pick(cx, cy); if (!p) return;
    if (this.sel && this.inside(this.sel, p.x, p.z)) { this.confirm(); return; } // tap the highlight again = build
    const w = this.c.world, x = snap(p.x, 1), z = snap(p.z, 1); let yaw = this.sel ? this.sel.yaw : 0;
    const rp = w.nearestRoadPoint(x, z, 90); if (rp) yaw = snap(Math.atan2(rp.x - x, rp.z - z), Math.PI / 12); // doors face the nearest road
    this.sel = { x, z, yaw, t: 0.5 }; this.validate(); this.c.audio && this.c.audio.click && this.c.audio.click();
  }
  validate() { const s = this.sel; if (!s) return; s.res = this.c.world.padFree(s.x, s.z, s.yaw, PW, PD); if (s.res.ok) { for (const o of this.objs.values()) if (Math.hypot(o.x - s.x, o.z - s.z) < 30) { s.res = { ok: false, reason: 'Too close to another garage' }; break; } } }
  rotate() { if (!this.sel) { this.c.toast('Tap the ground to pick a spot first'); return; } this.sel.yaw += Math.PI / 2; this.validate(); }
  afford() { return this.c.score() >= GARAGE_COST; }
  confirm() {
    const s = this.sel, c = this.c; if (!this.building) return;
    if (!s) { c.toast('Tap the ground to pick a spot first'); return; }
    this.validate(); if (!s.res.ok) { c.toast(s.res.reason, 2600); c.audio && c.audio.beep && c.audio.beep(false); return; }
    if (!this.afford()) { c.toast(`You need ${GARAGE_COST.toLocaleString()} points. You have ${c.score().toLocaleString()}.`, 3000); c.audio && c.audio.beep && c.audio.beep(false); return; }
    const [la, lo] = c.world.unproj(s.x, s.z), name = (this.nameVal || '').trim().slice(0, 18) || 'My Garage';
    const rec = { i: uid(), n: name, la: Math.round(la * 1e7) / 1e7, lo: Math.round(lo * 1e7) / 1e7, y: Math.round(s.yaw * 1000) / 1000, c: c.color(), t: Date.now() };
    c.spend(GARAGE_COST); this.mine.push(rec); this.save(); this.cancel(true); this.addObj('me:' + rec.i, rec, true, this.ownerName(), true);
    c.audio && c.audio.chime && c.audio.chime(6); c.shake && c.shake(0.3); c.hudMsg && c.hudMsg(`GARAGE BUILT · −${GARAGE_COST.toLocaleString()}`, 2200); c.toast(`${name} is open. Drive in to customize your car. Everyone in your session can see it.`, 3800);
  }
  addFloor(id) {
    const g = this.mine.find(x => x.i === id), c = this.c; if (!g) return;
    if (c.mode() !== 'world' || c.spawning()) { c.toast('Start a World Drive to add a floor'); return; }
    const f = floorsOf(g); if (f >= FLOORS_MAX) { c.toast(`${g.n} already has the most floors (${FLOORS_MAX})`); return; }
    if (c.score() < FLOOR_COST) { c.toast(`A floor costs ${FLOOR_COST.toLocaleString()} points. You have ${c.score().toLocaleString()}.`, 3000); c.audio && c.audio.beep && c.audio.beep(false); return; }
    c.spend(FLOOR_COST); g.f = f + 1; this.save(); this.syncMine();
    c.audio && c.audio.chime && c.audio.chime(5); c.shake && c.shake(0.2); c.hudMsg && c.hudMsg(`FLOOR ADDED · −${FLOOR_COST.toLocaleString()}`, 1800); c.toast(`${g.n} now has ${g.f} floors`, 2600); c.renderGarage && c.renderGarage();
  }
  // the house on the side of the garage: left if there's room, otherwise right
  // the house on the side of the garage: small (5k, one storey) or big (25k, two storeys); left if there's room, otherwise right.
  // A small one can be swapped for a big one later (it's rebuilt bigger on the same side, if there's room).
  addHouse(id, big = false) {
    const g = this.mine.find(x => x.i === id), c = this.c, o = this.objs.get('me:' + id); if (!g || !o) return;
    const size = big ? 2 : 1, cost = big ? HOUSE_BIG : HOUSE_SMALL, W = HOUSE_W[size];
    if (g.h && (houseSize(g) >= size)) { c.toast(`${g.n} already has ${houseSize(g) === 2 ? 'a big' : 'a'} house`); return; }
    if (c.mode() !== 'world' || c.spawning()) { c.toast('Drive to your garage to build the house'); return; }
    if (c.score() < cost) { c.toast(`The ${big ? 'big' : 'small'} house costs ${cost.toLocaleString()}. You have ${c.score().toLocaleString()}.`, 3000); c.audio && c.audio.beep && c.audio.beep(false); return; }
    let side = 0, why = '';
    // check the strip beside the garage with the garage itself (and any old house) set aside for the check
    const w = c.world, at = { x: o.x, z: o.z, yaw: o.yaw }; this.removeObj('me:' + id);
    try {
      for (const sd of g.h ? [g.h] : [-1, 1]) {
        const g0 = 0.6, lx = sd * (PW / 2 + g0 + (W - g0) / 2), [x, z] = this.toWorld(at, lx, (ZB0 + PD / 2) / 2), r = w.padFree(x, z, at.yaw, W - g0, PD / 2 - ZB0);
        if (r.ok) { side = sd; break; } why = why || r.reason;
      }
    } finally { if (!side) this.syncMine(); }
    if (!side) { c.toast(`No room for a ${big ? 'big' : 'small'} house beside ${g.n}: ${why || 'something is in the way'}`, 3400); c.audio && c.audio.beep && c.audio.beep(false); return; }
    c.spend(cost); g.h = side; g.hs = size; this.save(); this.syncMine();
    c.audio && c.audio.chime && c.audio.chime(7); c.shake && c.shake(0.3); c.hudMsg && c.hudMsg(`${big ? 'BIG HOUSE' : 'HOUSE'} BUILT · −${cost.toLocaleString()}`, 2200); c.toast(`Your ${big ? 'two-storey ' : ''}house is up on the ${side < 0 ? 'left' : 'right'} of ${g.n} · walk in the front door`, 3200); c.renderGarage && c.renderGarage();
  }
  addMailbox(id) {
    const g = this.mine.find(x => x.i === id), c = this.c; if (!g) return; if (g.m) { c.toast(`${g.n} already has a mailbox`); return; }
    if (c.mode() !== 'world' || c.spawning()) { c.toast('Start a World Drive to put up a mailbox'); return; }
    if (c.score() < MAILBOX_COST) { c.toast(`A mailbox costs ${MAILBOX_COST.toLocaleString()}. You have ${c.score().toLocaleString()}.`, 3000); return; }
    c.spend(MAILBOX_COST); g.m = 1; this.save(); this.removeObj('me:' + id); this.syncMine();
    c.audio && c.audio.chime && c.audio.chime(5); c.hudMsg && c.hudMsg(`MAILBOX PUT UP · −${MAILBOX_COST.toLocaleString()}`, 2000); c.toast("Things you order online (like guns from Blick's website) are delivered to it", 3200); c.renderGarage && c.renderGarage();
  }
  // your mailboxes in the world: { id, name, x, z, y, o }
  mailboxes() {
    const out = []; for (const g of this.mine) { if (!g.m) continue; const o = this.objs.get('me:' + g.i); if (!o) continue; const [mx, mz] = mailboxAt(g), [x, z] = this.toWorld(o, mx, mz); out.push({ id: g.i, name: g.n, x, z, y: o.y, yaw: o.yaw, o }); } return out;
  }
  hasMailbox() { return this.mine.some(g => g.m); }
  // the flag (mail waiting) and the door (0 shut .. 1 open) of one of your mailboxes
  mailLook(id, flagUp, open) { const o = this.objs.get('me:' + id), u = o && o.g.userData.mb; if (!u) return; u.flag.rotation.x += ((flagUp ? 0 : Math.PI / 2) - u.flag.rotation.x) * 0.2; u.door.rotation.x = open * 1.45; }
  async loadWalls() {
    for (const k of ['wo', 'wi']) { try { const a = await idbGet('wall:' + k); if (a && typeof a.data === 'string' && a.h) { this.walls[k] = a; this.c.net().setAsset(k, a); } } catch { } }
    this.c.renderGarage && this.c.renderGarage(); // the garages pick the pictures up on their next sync
  }
  makeFileInput() {
    const f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*'; f.hidden = true; document.body.appendChild(f); this.fileEl = f;
    f.addEventListener('change', async () => { const file = f.files[0], k = this.wallPick; f.value = ''; if (!file || !k) return; try { await this.setWall(k, file); } catch (e) { this.c.toast(String(e && e.message || e)); } });
  }
  async setWall(k, file) {
    const data = await imageToSkin(file, 512), a = { h: hashStr(data), m: {}, data };
    this.walls[k] = a; idbSet('wall:' + k, a); this.c.net().setAsset(k, a); this.syncMine();
    this.c.audio && this.c.audio.chime && this.c.audio.chime(4); this.c.toast(k === 'wo' ? 'Outside walls updated' : 'Inside walls updated'); this.c.renderGarage && this.c.renderGarage();
  }
  clearWall(k) { this.walls[k] = null; idbSet('wall:' + k, null); this.c.net().setAsset(k, null); this.syncMine(); this.c.renderGarage && this.c.renderGarage(); }
  floorsHtml(g) {
    const f = floorsOf(g), can = this.c.mode() === 'world' && !this.c.spawning(), full = f >= FLOORS_MAX;
    return `<div class="gx"><small>${f} floor${f > 1 ? 's' : ''} · ${full ? 'fully built' : `next floor ${FLOOR_COST.toLocaleString()} pts (you have ${this.c.score().toLocaleString()})`}</small></div>
      <div class="gx"><button class="ghost sm" data-gar-floor="${esc(g.i)}" ${full || !can ? 'disabled' : ''}>Add a floor · ${FLOOR_COST.toLocaleString()}</button></div>`;
  }
  wallsHtml() {
    const row = (k, title, sub) => { const a = this.walls[k]; return `<div class="cl-card"><div class="ic" ${a ? `style="background-image:url('${a.data}')"` : ''}>${a ? '' : '+'}</div><div class="tx"><b>${title}</b><small>${a ? 'On all your garages. Other players see it too.' : sub}</small>
      <div class="av-actions"><button class="ghost sm" data-gar-wall="${k}">${a ? 'Change picture' : 'Upload picture'}</button>${a ? `<button class="ghost sm" data-gar-wall-clear="${k}">Remove</button>` : ''}</div></div></div>`; };
    return `<div class="gsec"><h4>Wall pictures</h4>${row('wo', 'Outside walls', 'A photo or pattern for the outside of your garages')}${row('wi', 'Inside walls', 'A photo or pattern for the inside of your garages')}
      <p class="note">The picture repeats across the walls, about every 3 metres. It applies to all your garages.</p></div>`;
  }
  buildHtml() { // the workshop's Building tab
    const g = this.shop && this.mine.find(x => 'me:' + x.i === this.shop.id); if (!g) return '<p class="note">Drive into your garage to change the building.</p>';
    const can = this.c.mode() === 'world' && !this.c.spawning(), pts = this.c.score();
    const hz = houseSize(g), house = `<div class="cl-card gcard"><div class="ic">⌂</div><div class="tx"><b>House</b><small>${hz === 2 ? `A big two-storey house on the ${g.h < 0 ? 'left' : 'right'}: open-plan kitchen, dining and living room with a fireplace, stairs up to two bedrooms and a bathroom. Walk in the front door.` : hz === 1 ? `A small house on the ${g.h < 0 ? 'left' : 'right'}: kitchen, living room, bedroom and bathroom. Walk in the front door.` : `Built onto the side of the garage (left, or right if there's no room), and you can walk around inside. Small: one storey, kitchen, living room, bedroom, bathroom. Big: two storeys with stairs, open-plan downstairs, two bedrooms and a bathroom up.`}</small>
      ${hz === 2 ? '' : `<div class="gx">${hz ? '' : `<button class="ghost sm" data-gar-house="${esc(g.i)}" ${!can || pts < HOUSE_SMALL ? 'disabled' : ''}>Small house · ${HOUSE_SMALL.toLocaleString()}</button>`}<button class="ghost sm" data-gar-house="${esc(g.i)}" data-big="1" ${!can || pts < HOUSE_BIG ? 'disabled' : ''}>${hz ? 'Swap for a big house' : 'Big house'} · ${HOUSE_BIG.toLocaleString()}</button></div>`}</div></div>`;
    const mbox = `<div class="cl-card gcard"><div class="ic">📬</div><div class="tx"><b>Mailbox</b><small>${g.m ? "At the kerb. Things you order online (guns from Blick's website) are delivered here: the red flag goes up, walk over and open it" : `At the kerb${g.h ? ' in front of the house' : ''}. Things you order online get delivered to it · ${MAILBOX_COST.toLocaleString()}`}</small>
      ${g.m ? '' : `<div class="gx"><button class="ghost sm" data-gar-mbox="${esc(g.i)}" ${!can || pts < MAILBOX_COST ? 'disabled' : ''}>Put up a mailbox · ${MAILBOX_COST.toLocaleString()}</button></div>`}</div></div>`;
    return `<div class="gsec"><h4>Floors <small>${floorsOf(g)} of ${FLOORS_MAX}</small></h4><div class="cl-card gcard"><div class="ic">+</div><div class="tx"><b>${esc(g.n)}</b>${this.floorsHtml(g)}</div></div>
      <p class="note">Each floor you add grows the building one storey upwards, and everyone in your session sees it.</p></div><div class="gsec"><h4>House &amp; mailbox</h4>${house}${mbox}</div>` + this.wallsHtml();
  }
  rename(id, name) { const g = this.mine.find(x => x.i === id); if (!g) return; g.n = String(name || '').trim().slice(0, 18) || 'My Garage'; this.save(); this.syncMine(); }
  demolish(id) { const i = this.mine.findIndex(x => x.i === id); if (i < 0) return; if (this.shop && this.shop.id === 'me:' + id) this.leaveShop(true); const [g] = this.mine.splice(i, 1); this.save(); this.removeObj('me:' + id); this.c.toast(`${g.n} was demolished`); }

  // ---------- highlight ----------
  makeHighlight() {
    const g = new THREE.Group(), mat = col => new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    this.hlFill = new THREE.Mesh(new THREE.PlaneGeometry(PW, PD), mat(OK)); this.hlFill.rotation.x = -Math.PI / 2; g.add(this.hlFill);
    const pts = [[-PW / 2, -PD / 2], [PW / 2, -PD / 2], [PW / 2, PD / 2], [-PW / 2, PD / 2]].map(([x, z]) => new THREE.Vector3(x, 0.05, z));
    this.hlLine = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: OK })); g.add(this.hlLine);
    const ghost = new THREE.Mesh(new THREE.BoxGeometry(PW, BH, BLD_D), mat(OK)); ghost.material.opacity = 0.16; ghost.position.set(0, BH / 2, ZBC); g.add(ghost); this.hlGhost = ghost;
    this.hlEdges = new THREE.LineSegments(new THREE.EdgesGeometry(ghost.geometry), new THREE.LineBasicMaterial({ color: OK })); this.hlEdges.position.copy(ghost.position); g.add(this.hlEdges);
    this.hlArrow = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.0, 3), new THREE.MeshBasicMaterial({ color: OK, transparent: true, opacity: 0.9, depthWrite: false })); this.hlArrow.rotation.x = Math.PI / 2; this.hlArrow.position.set(0, 0.5, PD / 2 + 1.4); g.add(this.hlArrow);
    g.visible = false; g.renderOrder = 5; this.hl = g; this.c.scene.add(g);
  }
  updateHL() {
    const s = this.sel; if (!s) { this.hl.visible = false; return; }
    const y = (s.res && s.res.ok ? s.res.y : this.baseY(s.x, s.z, s.yaw)) + 0.25, col = !s.res ? WAIT : !s.res.ok ? BAD : this.afford() ? OK : WAIT, pulse = 0.28 + 0.1 * Math.sin(this.clock * 5);
    this.hl.visible = true; this.hl.position.set(s.x, y, s.z); this.hl.rotation.y = s.yaw;
    for (const m of [this.hlFill.material, this.hlLine.material, this.hlGhost.material, this.hlEdges.material, this.hlArrow.material]) m.color.set(col);
    this.hlFill.material.opacity = pulse;
  }

  // ---------- UI ----------
  makeUI() {
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    this.ui = document.createElement('div'); this.ui.id = 'garageUI'; document.body.appendChild(this.ui);
    let last = -1e9;
    const handle = e => {
      const b = e.target.closest && e.target.closest('[data-g]'); if (!b) return;
      e.preventDefault(); e.stopPropagation(); if (e.type === 'click' && performance.now() - last < 700) return; if (e.type === 'pointerdown') last = performance.now();
      ({ ok: () => this.confirm(), cancel: () => this.cancel(), rot: () => this.rotate(), zin: () => this.zoom(0.75), zout: () => this.zoom(1.33), shop: () => this.enter(this.insideId), enter: () => this.enter(this.nearId) })[b.dataset.g]?.(); if (this.building) { this.sig = ''; }
    };
    this.ui.addEventListener('pointerdown', handle); this.ui.addEventListener('click', handle);
    this.ui.addEventListener('keydown', e => e.stopPropagation()); this.ui.addEventListener('input', e => { if (e.target.matches('[data-gname]')) this.nameVal = e.target.value.slice(0, 18); });
    // tap-to-build button on the right edge of the screen, under the bridge button
    const b = document.createElement('button'); b.className = 'gbtn'; b.hidden = true; b.id = 'garageBtn'; b.setAttribute('aria-label', `Build your own garage for ${GARAGE_COST.toLocaleString()} points`); b.title = 'Build a garage (H)';
    b.innerHTML = `<img class="bicon" src="icons/btn/build_garage.png" alt="" aria-hidden="true" draggable="false"><b>GARAGE</b><small>${GARAGE_COST.toLocaleString()} pts</small>`;
    let lastB = -1e9;
    const press = e => { e.preventDefault(); e.stopPropagation(); if (e.type === 'click' && performance.now() - lastB < 700) return; if (e.type === 'pointerdown') lastB = performance.now(); this.c.audio && this.c.audio.init && this.c.audio.init(); this.start(); };
    b.addEventListener('pointerdown', press); b.addEventListener('click', press); document.body.appendChild(b); this.btn = b; this.btnShow = false; this.btnReady = null;
  }
  uiSig() { const s = this.sel; return [this.building, s ? (s.res ? (s.res.ok ? 1 : s.res.reason) : 0) : -1, this.afford(), this.c.score() >= GARAGE_COST ? 0 : this.c.score(), this.nearId].join('|'); }
  drawUI() {
    const c = this.c; let h = '';
    if (this.building) {
      const s = this.sel, ok = s && s.res && s.res.ok, pts = c.score(), can = this.afford();
      let msg, cls = '';
      if (!s) msg = 'Tap the ground to highlight a spot. Drag to look around, pinch or scroll to zoom.';
      else if (!s.res) msg = 'Checking the ground…';
      else if (!ok) { msg = s.res.reason; cls = 'bad'; }
      else if (!can) { msg = `Good spot, but you need ${(GARAGE_COST - pts).toLocaleString()} more points.`; cls = 'wait'; }
      else { msg = 'Looks good. The ground will be levelled to fit. Tap the highlight again, or press Build.'; cls = 'ok'; }
      h = `<div class="gbar"><div class="gt"><b>Build your garage</b><span class="gc">${pts.toLocaleString()} / ${GARAGE_COST.toLocaleString()} pts</span></div>
        <div class="gm ${cls}">${esc(msg)}</div>
        <input data-gname maxlength="18" placeholder="Garage name" value="${esc(this.nameVal)}" autocomplete="off">
        <div class="gr"><button data-g="rot">Rotate</button><button data-g="zin" aria-label="Zoom in">+</button><button data-g="zout" aria-label="Zoom out">−</button><button class="no" data-g="cancel">Cancel</button><button class="go" data-g="ok" ${ok && can ? '' : 'disabled'}>Build · ${GARAGE_COST.toLocaleString()}</button></div></div>`;
    } else if (this.shop) h = '';
    else if (this.insideId) h = `<button class="gpill" data-g="shop">Customize your car</button>`;
    else if (this.nearId) h = `<button class="gpill" data-g="enter">Enter your garage</button>`;
    const typing = this.ui.querySelector('[data-gname]') === document.activeElement;
    if (typing && this.building) { // don't rebuild the form under someone who is typing: only refresh the message and the buttons
      const m = this.ui.querySelector('.gm'), tmp = document.createElement('div'); tmp.innerHTML = h; const nm = tmp.querySelector('.gm'), nb = tmp.querySelector('.gr'), ob = this.ui.querySelector('.gr'), gt = tmp.querySelector('.gc');
      if (m && nm) { m.className = nm.className; m.textContent = nm.textContent; } if (nb && ob) ob.innerHTML = nb.innerHTML; const oc = this.ui.querySelector('.gc'); if (oc && gt) oc.textContent = gt.textContent; return;
    }
    this.ui.innerHTML = h;
  }

  // ---------- the Garage section of the pause menu ----------
  panelHtml() {
    const c = this.c, inWorld = c.mode() === 'world' && !c.spawning(), pts = c.score();
    let h = `<div class="gsec"><h4>Your garage</h4>`;
    for (const g of this.mine) {
      h += `<div class="cl-card gcard"><div class="ic">G</div><div class="tx"><b>${esc(g.n)}</b><small>${g.la.toFixed(4)}, ${g.lo.toFixed(4)} · drive in to customize · everyone in your session can see it</small>
        <div class="gx"><input data-gar-name="${esc(g.i)}" maxlength="18" value="${esc(g.n)}" aria-label="Garage name"></div>
        ${this.floorsHtml(g)}<div class="gx"><button class="ghost sm" data-gar-enter="${esc(g.i)}" ${inWorld && this.objs.has('me:' + g.i) ? '' : 'disabled'}>Enter garage</button><button class="ghost sm" data-gar-del="${esc(g.i)}">${this.delId === g.i ? 'Tap again to demolish' : 'Demolish'}</button></div></div></div>`;
    }
    if (this.mine.length < GARAGE_MAX) {
      const sub = inWorld ? `${pts.toLocaleString()} of ${GARAGE_COST.toLocaleString()} points this drive` : 'Start a World Drive, earn the points, then build it from here';
      h += `<div class="cl-card gcard"><div class="ic">+</div><div class="tx"><b>Build a garage · ${GARAGE_COST.toLocaleString()} pts</b><small>${esc(sub)}</small>
        <div class="av-actions"><button class="ghost sm" data-gar-build ${inWorld ? '' : 'disabled'}>Pick a spot</button></div></div></div>`;
    }
    return h + `<p class="note">You choose the spot: the camera goes overhead, you tap the ground to highlight it, then tap again to build. The ground is levelled and the garage is open: drive in to customize your custom car and its lights. Garages are saved on this device and show to every player in your session. You can own up to ${GARAGE_MAX}. Driving into your garage repairs your car.</p></div>` + (this.mine.length ? this.wallsHtml() : '');
  }
  bindPanel(el, rerender) {
    el.querySelectorAll('[data-gar-build]').forEach(b => b.onclick = () => this.start());
    el.querySelectorAll('[data-gar-floor]').forEach(b => b.onclick = () => this.addFloor(b.dataset.garFloor));
    el.querySelectorAll('[data-gar-house]').forEach(b => b.onclick = () => this.addHouse(b.dataset.garHouse, b.dataset.big === '1'));
    el.querySelectorAll('[data-gar-mbox]').forEach(b => b.onclick = () => this.addMailbox(b.dataset.garMbox));
    el.querySelectorAll('[data-gar-wall]').forEach(b => b.onclick = () => { this.wallPick = b.dataset.garWall; this.fileEl.click(); });
    el.querySelectorAll('[data-gar-wall-clear]').forEach(b => b.onclick = () => this.clearWall(b.dataset.garWallClear));
    el.querySelectorAll('[data-gar-enter]').forEach(b => b.onclick = () => this.enter('me:' + b.dataset.garEnter));
    el.querySelectorAll('[data-gar-name]').forEach(i => { i.addEventListener('keydown', e => e.stopPropagation()); i.onchange = () => { this.rename(i.dataset.garName, i.value); rerender(); }; });
    el.querySelectorAll('[data-gar-del]').forEach(b => b.onclick = () => { const id = b.dataset.garDel; if (this.delId === id) { this.delId = null; this.demolish(id); rerender(); } else { this.delId = id; clearTimeout(this.delT); this.delT = setTimeout(() => { this.delId = null; rerender(); }, 4000); rerender(); } });
  }
  reset() { this.cancel(true); }
}
