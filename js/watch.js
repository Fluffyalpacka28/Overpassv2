import * as THREE from 'three';

// Wristwatches for your driver: bought on the Bespoke Watches site (phone browser), worn and customised in Garage › Driver.
// Built procedurally at real size (metres) with a live dial that shows the real time. One frame for all of them:
//   origin = on top of the wrist, under the middle of the case;  +Y = out of the dial (the back of the wrist);
//   Z = along the forearm (the strap wraps round the Z axis);  the strap's middle (the wrist's middle) is at (0, -ry, 0).
// Your own model can stand in for the built-in one (sized to a watch, then turned / flipped / nudged).

export const WATCHES = [ // id, name, blurb, price, style, default colours [case, strap, dial, accent], strap pattern
  { id: 'brute', name: 'Brute Digi-Ana', desc: 'Chunky, shockproof, hands and a digital window.', price: 400, style: 'rugged', c: ['#1d1f22', '#1b1c1f', '#15171a', '#7cf0a0'], pat: 'plain' },
  { id: 'nightops', name: 'Night Ops', desc: 'Gunmetal case, deep blue dial, blue markers.', price: 600, style: 'rugged', c: ['#4b5054', '#2c3034', '#14284d', '#3c8cff'], pat: 'plain' },
  { id: 'desert', name: 'Desert Camo', desc: 'The rugged one in loud yellow camo.', price: 650, style: 'rugged', c: ['#d9b23a', '#d9b23a', '#1e2024', '#ffd34a'], pat: 'camo' },
  { id: 'field', name: 'Field Khaki', desc: 'Cream numerals on a canvas strap.', price: 350, style: 'field', c: ['#9aa0a6', '#7a7350', '#1f2a1e', '#f2e6c2'], pat: 'canvas' },
  { id: 'diver', name: 'Deep 300 Diver', desc: 'Steel, a turning bezel and a link bracelet.', price: 900, style: 'diver', c: ['#c9cdd3', '#bfc4ca', '#0e2a52', '#e8433a'], pat: 'links' },
  { id: 'dress', name: 'Gold Dress', desc: 'Slim gold case, white dial, black leather.', price: 1200, style: 'dress', c: ['#d8b05a', '#1b1512', '#f4efe4', '#1b1b1b'], pat: 'plain' },
  { id: 'pulse', name: 'Pulse Smart', desc: 'A screen: the time, your speed and your points.', price: 800, style: 'smart', c: ['#2a2d33', '#30343c', '#050608', '#3cd3ff'], pat: 'plain' },
];
export const WATCH_COLORS = ['#1d1f22', '#4b5054', '#c9cdd3', '#d8b05a', '#b87333', '#f2f2f2', '#d9b23a', '#7a7350', '#14284d', '#1f6f4a', '#c43b2f', '#e86fb1', '#3c8cff', '#7cf0a0'];
export const STRAP_PATTERNS = [['plain', 'Plain'], ['camo', 'Camo'], ['canvas', 'Canvas'], ['links', 'Links'], ['carbon', 'Carbon']];
export const watchById = id => WATCHES.find(w => w.id === id) || null;
// case shapes ("frames"): bought once on Bespoke Watches, then any watch can wear any of them ('stock' = the watch's own shape)
export const FRAMES = [
  { id: 'round', name: 'Round', desc: 'The classic circle.', price: 150 },
  { id: 'octagon', name: 'Octagon', desc: 'Eight flat sides, very tough-looking.', price: 200 },
  { id: 'hexagon', name: 'Hexagon', desc: 'Six sides, a bit sci-fi.', price: 200 },
  { id: 'square', name: 'Square', desc: 'Sharp corners, Art Deco vibes.', price: 250 },
  { id: 'cushion', name: 'Cushion', desc: 'A square with soft, rounded corners.', price: 250 },
  { id: 'tonneau', name: 'Tonneau', desc: 'The barrel shape, curved sides.', price: 350 },
];
export const frameById = id => FRAMES.find(f => f.id === id) || null;
export const stockFrame = style => style === 'rugged' ? 'octagon' : style === 'smart' ? 'cushion' : 'round';

const hex = (v, d) => (/^#[0-9a-f]{6}$/i.test(v || '') ? v : d);
const num = (v, lo, hi, d) => (Number.isFinite(+v) ? Math.max(lo, Math.min(hi, +v)) : d);
// what you're wearing and how (also what other players are sent: no model data in it)
export function cleanWatchLook(v) {
  if (!v || typeof v !== 'object' || !watchById(v.id)) return null; const W = watchById(v.id);
  return { id: W.id, fr: frameById(v.fr) ? v.fr : 'stock', cs: hex(v.cs, W.c[0]), st: hex(v.st, W.c[1]), dl: hex(v.dl, W.c[2]), ac: hex(v.ac, W.c[3]), pat: STRAP_PATTERNS.some(p => p[0] === v.pat) ? v.pat : W.pat,
    wr: v.wr === 'right' ? 'right' : 'left', x: num(v.x, -0.08, 0.08, 0), y: num(v.y, -0.03, 0.03, 0), tw: num(v.tw, -180, 180, 0), s: num(v.s, 0.6, 1.8, 1) };
}

// ---- textures ----
const texCache = new Map();
function patternTex(pat, col) {
  const k = pat + col; if (texCache.has(k)) return texCache.get(k);
  const N = 128, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'); let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const base = new THREE.Color(col), sh = (k2) => '#' + base.clone().multiplyScalar(k2).getHexString();
  x.fillStyle = col; x.fillRect(0, 0, N, N);
  if (pat === 'camo') { for (const [cc, n] of [[sh(0.55), 9], ['#2a2a22', 7], [sh(1.25), 6]]) for (let i = 0; i < n; i++) { const cx = R() * N, cy = R() * N, r = 10 + R() * 16; x.fillStyle = cc; for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { x.beginPath(); for (let a = 0; a < 6.283; a += 0.5) { const rr = r * (0.6 + R() * 0.6); x.lineTo(cx + ox + Math.cos(a) * rr, cy + oy + Math.sin(a) * rr * 0.7); } x.fill(); } } }
  else if (pat === 'canvas') { for (let i = 0; i < N; i += 2) { x.fillStyle = `rgba(0,0,0,${0.06 + R() * 0.06})`; x.fillRect(0, i, N, 1); x.fillStyle = `rgba(255,255,255,${0.04 + R() * 0.04})`; x.fillRect(i, 0, 1, N); } x.strokeStyle = 'rgba(0,0,0,.35)'; x.setLineDash([4, 3]); x.lineWidth = 2; x.beginPath(); x.moveTo(0, 10); x.lineTo(N, 10); x.moveTo(0, N - 10); x.lineTo(N, N - 10); x.stroke(); }
  else if (pat === 'links') { for (let j = 0; j < N; j += 16) { x.fillStyle = sh(0.7); x.fillRect(0, j, N, 2); for (let i = 0; i < 3; i++) { const g = x.createLinearGradient(i * N / 3, 0, (i + 1) * N / 3, 0); g.addColorStop(0, sh(0.8)); g.addColorStop(0.5, sh(1.25)); g.addColorStop(1, sh(0.8)); x.fillStyle = g; x.fillRect(i * N / 3 + 1, j + 2, N / 3 - 2, 14); } } }
  else if (pat === 'carbon') { const s2 = 8; for (let i = 0; i < N / s2; i++) for (let j = 0; j < N / s2; j++) { const g = x.createLinearGradient(i * s2, j * s2, (i + 1) * s2, (j + 1) * s2); const h = (i + j) % 2; g.addColorStop(0, h ? '#0d0e10' : '#2a2c30'); g.addColorStop(1, h ? '#2a2c30' : '#0d0e10'); x.fillStyle = g; x.fillRect(i * s2, j * s2, s2, s2); } }
  else { for (let i = 0; i < 6; i++) { x.fillStyle = `rgba(0,0,0,${0.08 + R() * 0.05})`; x.fillRect(0, 8 + i * 20, N, 3); } } // moulded ridges
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; texCache.set(k, t); return t;
}
const pad2 = n => String(n).padStart(2, '0');
// the dial: drawn on its own canvas, redrawn every second with the real time
function drawDial(x, N, style, L, extra, sq) {
  const d = new Date(), h = d.getHours(), m = d.getMinutes(), s = d.getSeconds(), cx = N / 2, cy = N / 2, R = N / 2;
  x.clearRect(0, 0, N, N); x.save(); x.beginPath(); if (sq) x.rect(0, 0, N, N); else x.arc(cx, cy, R, 0, 6.283); x.clip();
  x.fillStyle = L.dl; x.fillRect(0, 0, N, N);
  const lum = new THREE.Color(L.dl); const dark = lum.r * 0.3 + lum.g * 0.59 + lum.b * 0.11 < 0.5, ink = dark ? '#eef1f4' : '#15161a';
  if (style === 'smart') {
    x.fillStyle = '#000'; x.fillRect(0, 0, N, N);
    x.fillStyle = L.ac; x.font = `800 ${N * 0.3}px system-ui, Arial`; x.textAlign = 'center'; x.fillText(`${pad2(h)}:${pad2(m)}`, cx, cy - N * 0.02);
    x.fillStyle = '#cfd6de'; x.font = `600 ${N * 0.11}px system-ui, Arial`;
    if (extra) { x.fillText(extra.a || '', cx, cy + N * 0.18); x.fillStyle = L.ac; x.fillText(extra.b || '', cx, cy + N * 0.32); }
    x.fillStyle = L.ac; x.fillRect(N * 0.2, N * 0.12, N * 0.6 * (s / 60), N * 0.03);
    x.restore(); return;
  }
  // markers
  for (let i = 0; i < 60; i++) { const a = i / 60 * 6.283, big = i % 5 === 0, r0 = R * (big ? 0.76 : 0.86), r1 = R * 0.93; x.strokeStyle = big ? (style === 'rugged' ? L.ac : ink) : ink; x.globalAlpha = big ? 1 : 0.55; x.lineWidth = big ? N * 0.03 : N * 0.01; x.beginPath(); x.moveTo(cx + Math.sin(a) * r0, cy - Math.cos(a) * r0); x.lineTo(cx + Math.sin(a) * r1, cy - Math.cos(a) * r1); x.stroke(); }
  x.globalAlpha = 1;
  if (style === 'field' || style === 'dress') { x.fillStyle = style === 'field' ? L.ac : ink; x.font = `${style === 'dress' ? '500' : '800'} ${N * 0.12}px ${style === 'dress' ? 'Georgia, serif' : 'system-ui, Arial'}`; x.textAlign = 'center'; x.textBaseline = 'middle';
    const nums = style === 'dress' ? ['XII', 'III', 'VI', 'IX'] : ['12', '3', '6', '9']; [0, 3, 6, 9].forEach((q, i) => { const a = q / 12 * 6.283; x.fillText(nums[i], cx + Math.sin(a) * R * 0.6, cy - Math.cos(a) * R * 0.6); }); }
  if (style === 'rugged') { // a digital window and a little sub-dial, like the big shockproof ones
    x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(N * 0.25, N * 0.6, N * 0.5, N * 0.17); x.fillStyle = L.ac; x.font = `700 ${N * 0.12}px "Courier New", monospace`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(`${pad2(h)}:${pad2(m)} ${pad2(s)}`, cx, N * 0.69);
    x.strokeStyle = ink; x.globalAlpha = 0.5; x.lineWidth = 2; x.beginPath(); x.arc(cx - R * 0.42, cy - R * 0.05, R * 0.16, 0, 6.283); x.stroke(); x.globalAlpha = 1; }
  if (style === 'diver') { x.fillStyle = ink; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; x.beginPath(); x.arc(cx + Math.sin(a) * R * 0.72, cy - Math.cos(a) * R * 0.72, N * 0.035, 0, 6.283); x.fill(); } }
  // hands
  const hand = (ang, len, w, col) => { x.save(); x.translate(cx, cy); x.rotate(ang); x.fillStyle = col; x.beginPath(); x.moveTo(-w / 2, R * 0.12); x.lineTo(-w / 2, -len * 0.85); x.lineTo(0, -len); x.lineTo(w / 2, -len * 0.85); x.lineTo(w / 2, R * 0.12); x.fill(); x.restore(); };
  const lumeC = style === 'dress' ? '#1b1b1b' : '#e8ffe8';
  hand(((h % 12) + m / 60) / 12 * 6.283, R * 0.5, N * 0.06, lumeC); hand((m + s / 60) / 60 * 6.283, R * 0.75, N * 0.045, lumeC);
  hand(s / 60 * 6.283, R * 0.82, N * 0.015, style === 'dress' ? '#9a1b1b' : L.ac);
  x.fillStyle = '#aab'; x.beginPath(); x.arc(cx, cy, N * 0.03, 0, 6.283); x.fill();
  x.restore();
}

const mat = (o) => new THREE.MeshStandardMaterial(o);
// ry / rx: the strap's half-height / half-width round the wrist it sits on
export function buildWatch(look, opts = {}) {
  const L = cleanWatchLook(look); if (!L) return null;
  const W = watchById(L.id), st = W.style, rx = opts.rx || 0.044, ry = opts.ry || 0.04;
  const g = new THREE.Group(); g.name = 'wristwatch';
  const metal = st === 'diver' || st === 'dress' || st === 'field', caseM = mat({ color: L.cs, metalness: metal ? 0.85 : 0.15, roughness: metal ? 0.3 : 0.65 });
  const strapT = patternTex(L.pat, L.st), strapM = mat({ color: '#ffffff', map: strapT, metalness: L.pat === 'links' ? 0.8 : 0.05, roughness: L.pat === 'links' ? 0.35 : 0.85, side: THREE.DoubleSide });
  const accM = mat({ color: L.ac, metalness: 0.3, roughness: 0.5 }), own = [caseM, strapM, accM];
  // strap: an oval band round the wrist (two open cylinders for thickness), lying along Z
  const bw = st === 'dress' ? 0.018 : st === 'rugged' ? 0.026 : 0.021, th = st === 'rugged' ? 0.004 : 0.0025;
  for (const k of [0, 1]) { const cyl = new THREE.CylinderGeometry(1, 1, bw, 40, 1, true); cyl.rotateX(Math.PI / 2); const m = new THREE.Mesh(cyl, strapM); m.scale.set(rx + (k ? th : 0), ry + (k ? th : 0), 1); m.position.y = -ry; g.add(m); }
  strapT.repeat.set(4, 1);
  // case
  const cr = st === 'rugged' ? 0.026 : st === 'dress' ? 0.019 : st === 'field' ? 0.02 : st === 'diver' ? 0.0215 : 0.02, ch = st === 'rugged' ? 0.016 : st === 'dress' ? 0.007 : 0.012;
  const fr = L.fr === 'stock' ? stockFrame(st) : L.fr, sq = fr === 'square' || fr === 'cushion' || fr === 'tonneau';
  let caseMesh, caseW = cr; // caseW: half the case's width across the wrist (where the lugs go)
  if (fr === 'round' || fr === 'octagon' || fr === 'hexagon') { const n = fr === 'round' ? 40 : fr === 'octagon' ? 8 : 6, cg = new THREE.CylinderGeometry(cr, cr * 1.03, ch, n); caseMesh = new THREE.Mesh(cg, caseM); caseMesh.rotation.y = Math.PI / n; caseMesh.position.y = ch / 2 + 0.001; }
  else if (fr === 'square') { caseMesh = new THREE.Mesh(new THREE.BoxGeometry(cr * 1.8, ch, cr * 1.8), caseM); caseMesh.position.y = ch / 2 + 0.001; caseW = cr * 0.9; }
  else { // cushion / tonneau: a flat outline pushed up into a slab with softened edges
    const sh = new THREE.Shape(), a = fr === 'tonneau' ? cr * 1.15 : cr * 0.95, b = fr === 'tonneau' ? cr * 0.8 : cr * 0.95, rr = fr === 'tonneau' ? cr * 0.3 : cr * 0.45;
    if (fr === 'tonneau') { sh.moveTo(-a, -b * 0.8); sh.quadraticCurveTo(0, -b * 1.35, a, -b * 0.8); sh.quadraticCurveTo(a * 1.08, 0, a, b * 0.8); sh.quadraticCurveTo(0, b * 1.35, -a, b * 0.8); sh.quadraticCurveTo(-a * 1.08, 0, -a, -b * 0.8); }
    else { sh.moveTo(-a + rr, -b); sh.lineTo(a - rr, -b); sh.quadraticCurveTo(a, -b, a, -b + rr); sh.lineTo(a, b - rr); sh.quadraticCurveTo(a, b, a - rr, b); sh.lineTo(-a + rr, b); sh.quadraticCurveTo(-a, b, -a, b - rr); sh.lineTo(-a, -b + rr); sh.quadraticCurveTo(-a, -b, -a + rr, -b); }
    const eg = new THREE.ExtrudeGeometry(sh, { depth: ch * 0.8, bevelEnabled: true, bevelThickness: ch * 0.1, bevelSize: 0.0012, bevelSegments: 2, curveSegments: 10 }); eg.rotateX(-Math.PI / 2); eg.translate(0, ch * 0.1 + 0.001, 0);
    caseMesh = new THREE.Mesh(eg, caseM); caseW = a; }
  g.add(caseMesh);
  // lugs to the strap (12 and 6 o'clock, where the strap leaves the case round the wrist)
  for (const sx of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.012, ch * 0.6, bw * 0.95), caseM); l.position.set(sx * (caseW + 0.002), ch * 0.35, 0); g.add(l); }
  // bezel / buttons / crown
  if (st === 'diver' && fr === 'round') { const b = new THREE.Mesh(new THREE.TorusGeometry(cr * 0.93, 0.0022, 8, 40), accM); b.rotation.x = Math.PI / 2; b.position.y = ch + 0.001; g.add(b); }
  if (st === 'rugged') { if (fr === 'octagon') { const b = new THREE.Mesh(new THREE.TorusGeometry(cr * 0.82, 0.0035, 6, 8), caseM); b.rotation.set(Math.PI / 2, 0, Math.PI / 8); b.position.y = ch + 0.0005; g.add(b); }
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 0.007, 8), caseM); p.rotation.x = Math.PI / 2; p.position.set(sx * cr * 0.5, ch * 0.55, sz * (cr + 0.002)); g.add(p); }
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.0013, 0.0013, 0.001, 6), accM); sc.position.set(sx * cr * 0.62, ch + 0.0035, sz * cr * 0.62); g.add(sc); } }
  else if (st !== 'smart') { const cw = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.004, 12), caseM); cw.rotation.x = Math.PI / 2; cw.position.set(0, ch * 0.5, cr + 0.002); g.add(cw); } // crown at 3 o'clock, toward the hand
  else { const cw = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.004, 12), accM); cw.rotation.x = Math.PI / 2; cw.position.set(0.006, ch * 0.5, 0.019); g.add(cw); }
  // dial (live) under a glassy crystal
  const N = 128, cv = document.createElement('canvas'); cv.width = cv.height = N; const cx = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 2;
  const dialM = new THREE.MeshBasicMaterial({ map: tex, toneMapped: st !== 'smart' }); own.push(dialM); tex.userData = { own: 1 };
  const dr = cr * (st === 'rugged' ? 0.7 : 0.86), dsq = sq ? cr * (fr === 'tonneau' ? 1.5 : 1.45) : 0;
  const dial = sq ? new THREE.Mesh(new THREE.PlaneGeometry(dsq, fr === 'tonneau' ? dsq * 0.85 : dsq), dialM) : new THREE.Mesh(new THREE.CircleGeometry(dr, 40), dialM);
  dial.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); dial.position.y = ch + 0.0012; g.add(dial); // 12 o'clock across the wrist, 3 toward the hand
  const glass = new THREE.Mesh(sq ? new THREE.PlaneGeometry(dsq, dsq) : new THREE.CircleGeometry(dr * 1.02, 40), new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: 0.9, roughness: 0.05, transparent: true, opacity: 0.12 }));
  glass.rotation.x = -Math.PI / 2; glass.position.y = ch + 0.0022; g.add(glass); own.push(glass.material);
  g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
  let last = -1;
  const api = {
    g, look: L,
    // redraws the dial once a second (extra: the smartwatch's two lines)
    tick(extra) { const sNow = Math.floor(Date.now() / 1000); if (sNow === last && !extra) return; if (sNow === last && st !== 'smart') return; last = sNow; drawDial(cx, N, st, L, extra, sq); tex.needsUpdate = true; },
    dispose() { for (const m of own) m.dispose(); tex.dispose(); g.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); },
  };
  api.tick();
  return api;
}
// your own model as the watch: fitted to a watch's size (about 5 cm across), sitting on the wrist; turn / flip / size it in the garage
export function buildCustomWatch(tpl, adj = {}, opts = {}) {
  const g = new THREE.Group(); g.name = 'wristwatch-custom';
  const inner = tpl.clone(true); inner.updateMatrixWorld(true);
  const turn = new THREE.Group(); turn.rotation.set(((adj.tilt | 0) & 3) * Math.PI / 2, ((adj.rot | 0) & 3) * Math.PI / 2, adj.flip ? Math.PI : 0, 'YXZ'); turn.add(inner);
  turn.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(turn), size = box.getSize(new THREE.Vector3()), mx = Math.max(size.x, size.y, size.z) || 1, cen = box.getCenter(new THREE.Vector3());
  const k = (opts.size || 0.055) / mx; const norm = new THREE.Group(); norm.scale.setScalar(k);
  turn.position.set(-cen.x, -box.min.y, -cen.z); // its bottom sits on the wrist, centred
  norm.add(turn); norm.position.y = -(opts.sink || 0.012); g.add(norm);
  g.traverse(o => { if (o.isMesh) { o.castShadow = false; } });
  return { g, look: null, tick() { }, dispose() { } };
}
