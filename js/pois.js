import * as THREE from 'three';

// Points of interest placed where they really are in OpenStreetMap:
//  - gas stations (amenity=fuel) get a canopy, pump islands, a shop and a price sign
//  - McDonald's locations become the totally unrelated "Wicdonald's" restaurant chain
//  - Burger King spots become "Burger Queen", Domino's become "Slice Street Pizza"
// Everything is merged into a few meshes per tile (one per material) so it is cheap to draw.

export function poiKind(t) {
  if (!t) return null;
  if (t.amenity === 'fuel') return 'fuel';
  // Designer Outlet Kraków -> the unrelated "Bougie Outlet Krakow" (its own name, black-and-gold signs, made-up boutiques)
  if (/designer\s*outlet\s*krak/i.test((t.name || '') + ' ' + (t['name:en'] || '') + ' ' + (t.brand || '')) && !(t.shop && !/^(mall|outlet|department_store)$/.test(t.shop)) && !t.amenity) return 'bougie';
  // Dick's Sporting Goods locations -> the unrelated "Blick's Shooting Goods" (own name, colours and crosshair logo): drive in and buy car weapons
  if (t['brand:wikidata'] === 'Q5272601' || /dick'?s\s+sporting/i.test((t.brand || '') + ' ' + (t.name || ''))) return 'blicks';
  // mechanics: free repairs (car_repair / tyre shops / mechanic workshops)
  if (t.shop === 'car_repair' || t.shop === 'tyres' || t.craft === 'mechanic' || t.amenity === 'car_repair') return 'repair';
  // Market 32 / Price Chopper supermarkets -> the unrelated "Store32" chain (own name, colours and logo)
  if (t.shop && /price\s*chopper|market\s*32/i.test((t.brand || '') + ' ' + (t.name || '') + ' ' + (t.operator || ''))) return 'store32';
  // Żabka convenience stores -> the unrelated "Båbka" corner shop (cocoa-and-cream colours, a babka cake for a logo)
  if (t.shop && (t['brand:wikidata'] === 'Q2589061' || /[żz]abka/i.test((t.brand || '') + ' ' + (t.name || '')))) return 'babka';
  const food = t.amenity === 'fast_food' || t.amenity === 'restaurant' || (t.shop && /domino/i.test((t.brand || '') + ' ' + (t.name || ''))), nm = (t.brand || '') + ' ' + (t.name || ''), q = t['brand:wikidata'];
  if (!food) return null;
  if (q === 'Q38076' || /mc\s*donald/i.test(nm)) return 'wic';     // -> Wicdonald's
  if (q === 'Q177054' || /burger\s*king/i.test(nm)) return 'bq';    // -> Burger Queen
  if (q === 'Q839466' || /domino'?s/i.test(nm)) return 'pizza';      // -> Slice Street Pizza
  return null;
}

function signTexture(draw, w = 512, h = 128) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function drawW(x, cx, cy, s, col) {
  // the Wicdonald's "double valley" W — two golden bumps pointing down
  x.strokeStyle = col; x.lineWidth = s * 0.26; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath();
  x.moveTo(cx - s, cy - s * 0.7); x.quadraticCurveTo(cx - s * 0.75, cy + s * 0.9, cx - s * 0.5, cy + s * 0.75);
  x.quadraticCurveTo(cx - s * 0.2, cy + s * 0.55, cx, cy - s * 0.35);
  x.quadraticCurveTo(cx + s * 0.2, cy + s * 0.55, cx + s * 0.5, cy + s * 0.75);
  x.quadraticCurveTo(cx + s * 0.75, cy + s * 0.9, cx + s, cy - s * 0.7); x.stroke();
}
// an open-end spanner with a ring at the other end, drawn on a sign
function drawWrench(x, cx, cy, s, ang, col, bg) {
  x.save(); x.translate(cx, cy); x.rotate(ang); x.fillStyle = col;
  const r = (a, b, w, h, rad) => { x.beginPath(); x.moveTo(a + rad, b); x.arcTo(a + w, b, a + w, b + h, rad); x.arcTo(a + w, b + h, a, b + h, rad); x.arcTo(a, b + h, a, b, rad); x.arcTo(a, b, a + w, b, rad); x.fill(); };
  r(-s * 0.13, -s * 0.62, s * 0.26, s * 1.24, s * 0.12);                                    // handle
  x.beginPath(); x.arc(0, -s * 0.72, s * 0.34, 0, Math.PI * 2); x.fill();                  // open-end head
  x.beginPath(); x.arc(0, s * 0.72, s * 0.27, 0, Math.PI * 2); x.fill();                   // ring end
  x.fillStyle = bg; x.fillRect(-s * 0.13, -s * 1.12, s * 0.26, s * 0.42);                  // the jaw opening
  x.beginPath(); x.arc(0, -s * 0.72, s * 0.13, 0, Math.PI * 2); x.fill();
  x.beginPath(); x.arc(0, s * 0.72, s * 0.13, 0, Math.PI * 2); x.fill();                   // the ring's hole
  x.restore();
}
let MATS = null;
export function poiMaterials() {
  if (MATS) return MATS;
  const wic = signTexture((x, w, h) => {
    x.fillStyle = '#c8261d'; x.fillRect(0, 0, w, h);
    drawW(x, 70, h / 2, 38, '#ffc72c');
    x.fillStyle = '#fff'; x.font = '800 66px Satoshi, Arial, sans-serif'; x.textBaseline = 'middle'; x.fillText("Wicdonald's", 128, h / 2 + 4, w - 140);
  });
  const wicSq = signTexture((x, w, h) => {
    x.fillStyle = '#c8261d'; x.fillRect(0, 0, w, h); drawW(x, w / 2, h * 0.42, w * 0.3, '#ffc72c');
    x.fillStyle = '#fff'; x.font = '800 44px Satoshi, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('WICDONALD\'S', w / 2, h * 0.86, w - 20);
  }, 256, 256);
  const crown2d = (x, cx, cy, s, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(cx - s, cy + s * 0.55); x.lineTo(cx - s, cy - s * 0.35); x.lineTo(cx - s * 0.5, cy + s * 0.05); x.lineTo(cx, cy - s * 0.65); x.lineTo(cx + s * 0.5, cy + s * 0.05); x.lineTo(cx + s, cy - s * 0.35); x.lineTo(cx + s, cy + s * 0.55); x.closePath(); x.fill(); [-1, 0, 1].forEach(k => { x.beginPath(); x.arc(cx + k * s * (k ? 1 : 0), cy - s * (k ? 0.42 : 0.72), s * 0.13, 0, 7); x.fill(); }); };
  const slice2d = (x, cx, cy, s) => { x.fillStyle = '#ffb703'; x.beginPath(); x.moveTo(cx, cy + s); x.lineTo(cx - s * 0.75, cy - s * 0.6); x.quadraticCurveTo(cx, cy - s * 0.95, cx + s * 0.75, cy - s * 0.6); x.closePath(); x.fill(); x.fillStyle = '#c1121f'; [[-0.25, -0.35], [0.22, -0.3], [0, 0.15], [-0.05, -0.62], [0.32, -0.62]].forEach(([a, b]) => { x.beginPath(); x.arc(cx + a * s, cy + b * s, s * 0.12, 0, 7); x.fill(); }); x.fillStyle = '#b5651d'; x.beginPath(); x.moveTo(cx - s * 0.78, cy - s * 0.62); x.quadraticCurveTo(cx, cy - s * 1.0, cx + s * 0.78, cy - s * 0.62); x.lineTo(cx + s * 0.7, cy - s * 0.5); x.quadraticCurveTo(cx, cy - s * 0.85, cx - s * 0.7, cy - s * 0.5); x.closePath(); x.fill(); };
  const bq = signTexture((x, w, h) => {
    x.fillStyle = '#1f5fa8'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#f7a400'; x.beginPath(); x.ellipse(64, h / 2, 50, 42, 0, 0, 7); x.fill(); crown2d(x, 64, h / 2 + 4, 30, '#c8102e');
    x.fillStyle = '#fff3d6'; x.font = '900 60px Satoshi, Arial, sans-serif'; x.textBaseline = 'middle'; x.fillText('Burger Queen', 128, h / 2 + 4, w - 140);
  });
  const bqSq = signTexture((x, w, h) => {
    x.fillStyle = '#1f5fa8'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#f7a400'; x.beginPath(); x.ellipse(w / 2, h * 0.42, w * 0.4, h * 0.3, 0, 0, 7); x.fill(); crown2d(x, w / 2, h * 0.44, w * 0.2, '#c8102e');
    x.fillStyle = '#fff3d6'; x.font = '900 34px Satoshi, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('BURGER QUEEN', w / 2, h * 0.86, w - 20);
  }, 256, 256);
  const pizza = signTexture((x, w, h) => {
    x.fillStyle = '#0e7c47'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.fillRect(0, h - 14, w, 7); x.fillStyle = '#d62828'; x.fillRect(0, h - 7, w, 7);
    slice2d(x, 64, h / 2 + 4, 46);
    x.fillStyle = '#fff'; x.font = '900 56px Satoshi, Arial, sans-serif'; x.textBaseline = 'middle'; x.fillText('Slice Street', 124, h / 2 - 2, w - 134);
  });
  const pizzaSq = signTexture((x, w, h) => {
    x.fillStyle = '#0e7c47'; x.fillRect(0, 0, w, h); slice2d(x, w / 2, h * 0.4, w * 0.3);
    x.fillStyle = '#fff'; x.font = '900 36px Satoshi, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('SLICE STREET', w / 2, h * 0.8, w - 20);
    x.fillStyle = '#ffd6d6'; x.font = '700 22px Satoshi, Arial'; x.fillText('PIZZA · CARRYOUT', w / 2, h * 0.92, w - 20);
  }, 256, 256);
  // Båbka: cocoa brown and cream with a swirled babka cake (nothing like a green frog)
  const babka2d = (x, cx, cy, r) => {
    x.fillStyle = '#c98a45'; x.beginPath(); x.ellipse(cx, cy, r, r * 0.62, 0, 0, 7); x.fill();
    x.strokeStyle = '#5a2e14'; x.lineWidth = r * 0.16; x.beginPath(); for (let a = 0; a < 6.2; a += 0.1) { const rr = r * (0.2 + a / 6.2 * 0.65); x.lineTo(cx + Math.cos(a * 1.6) * rr, cy + Math.sin(a * 1.6) * rr * 0.6); } x.stroke();
    x.fillStyle = '#4a2c1a'; x.beginPath(); x.ellipse(cx, cy, r * 0.2, r * 0.12, 0, 0, 7); x.fill();
    x.strokeStyle = '#fff6e6'; x.lineWidth = r * 0.1; x.lineCap = 'round'; for (const k of [-0.6, -0.15, 0.3, 0.7]) { x.beginPath(); x.moveTo(cx + k * r, cy - r * 0.55); x.quadraticCurveTo(cx + k * r + r * 0.08, cy - r * 0.2, cx + k * r - r * 0.04, cy + r * 0.05); x.stroke(); }
  };
  const babka = signTexture((x, w, h) => {
    x.fillStyle = '#6b3a1f'; x.fillRect(0, 0, w, h); x.fillStyle = '#e8b04a'; x.fillRect(0, h - 10, w, 10);
    babka2d(x, 70, h / 2 - 2, 48);
    x.fillStyle = '#f3e6cf'; x.font = 'italic 900 78px Georgia, serif'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText('Båbka', 140, h / 2 - 2, w - 160);
  });
  const babkaSq = signTexture((x, w, h) => {
    x.fillStyle = '#6b3a1f'; x.fillRect(0, 0, w, h); babka2d(x, w / 2, h * 0.38, w * 0.3);
    x.fillStyle = '#f3e6cf'; x.font = 'italic 900 54px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Båbka', w / 2, h * 0.75, w - 20);
    x.fillStyle = '#e8b04a'; x.font = '700 20px Satoshi, Arial'; x.fillText('CORNER SHOP · OPEN LATE', w / 2, h * 0.9, w - 20);
  }, 256, 256);
  // Store32: navy and orange, a round "32" badge — nothing like the real chain's look
  const badge = (x, cx, cy, r) => { x.fillStyle = '#ff8a1f'; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.fillStyle = '#14305f'; x.font = `900 ${Math.round(r * 1.15)}px Satoshi, Arial, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('32', cx, cy + r * 0.06, r * 1.6); };
  const store32 = signTexture((x, w, h) => {
    x.fillStyle = '#14305f'; x.fillRect(0, 0, w, h); x.fillStyle = '#ff8a1f'; x.fillRect(0, h - 10, w, 10);
    badge(x, 66, h / 2 - 3, 46);
    x.fillStyle = '#fff'; x.font = '900 74px Satoshi, Arial, sans-serif'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText('Store', 128, h / 2 - 2, 230); x.fillStyle = '#ff8a1f'; x.fillText('32', 360, h / 2 - 2, 130);
  });
  const store32Sq = signTexture((x, w, h) => {
    x.fillStyle = '#14305f'; x.fillRect(0, 0, w, h); badge(x, w / 2, h * 0.4, w * 0.27);
    x.fillStyle = '#fff'; x.font = '900 40px Satoshi, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('STORE32', w / 2, h * 0.78, w - 20);
    x.fillStyle = '#ffd9b0'; x.font = '700 20px Satoshi, Arial'; x.fillText('FRESH · LOCAL · FAIR', w / 2, h * 0.91, w - 20);
  }, 256, 256);
  const gas = signTexture((x, w, h) => {
    x.fillStyle = '#12704a'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffd23f'; x.fillRect(0, h - 18, w, 18);
    x.fillStyle = '#fff'; x.font = '800 70px Satoshi, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('GAS · FOOD · NITRO', w / 2, h / 2 - 6, w - 30);
  }, 1024, 128);
  const price = signTexture((x, w, h) => {
    x.fillStyle = '#12704a'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = '800 46px Satoshi, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('GAS', w / 2, 40);
    x.fillStyle = '#111'; [0, 1, 2].forEach(i => x.fillRect(18, 80 + i * 56, w - 36, 46));
    x.fillStyle = '#ff5a3c'; x.font = '700 38px Chakra Petch, monospace'; ['3.49', '3.89', 'NOS'].forEach((p, i) => { x.textAlign = 'left'; x.fillStyle = '#ddd'; x.font = '600 22px Satoshi, Arial'; x.fillText(['REG', 'PREM', 'FREE'][i], 28, 104 + i * 56); x.textAlign = 'right'; x.fillStyle = i === 2 ? '#7cf3ff' : '#ff8a3c'; x.font = '700 38px Chakra Petch, monospace'; x.fillText(p, w - 28, 104 + i * 56); });
  }, 256, 256);
  const mart = signTexture((x, w, h) => { x.fillStyle = '#f4f1ea'; x.fillRect(0, 0, w, h); x.fillStyle = '#12704a'; x.font = '800 74px Satoshi, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('QUIK MART', w / 2, h / 2 + 4); });
  const repair = signTexture((x, w, h) => {
    const bg = '#123f8c'; x.fillStyle = bg; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#ffd23f'; x.lineWidth = 10; x.strokeRect(9, 9, w - 18, h - 18);
    drawWrench(x, 100, h / 2, 66, Math.PI / 4, '#ffd23f', bg); drawWrench(x, w - 100, h / 2, 66, -Math.PI / 4, '#ffd23f', bg);
    x.fillStyle = '#fff'; x.font = '900 104px Satoshi, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('REPAIR SHOP', w / 2, h / 2 + 6, w - 420);
  }, 1024, 256);
  const crosshair = (x, cx, cy, r, col) => { x.strokeStyle = col; x.lineWidth = r * 0.16; x.beginPath(); x.arc(cx, cy, r * 0.72, 0, 7); x.stroke(); x.beginPath(); x.arc(cx, cy, r * 0.22, 0, 7); x.stroke(); x.lineCap = 'round'; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { x.beginPath(); x.moveTo(cx + a * r * 0.45, cy + b * r * 0.45); x.lineTo(cx + a * r * 1.05, cy + b * r * 1.05); x.stroke(); } };
  const blicks = signTexture((x, w, h) => {
    x.fillStyle = '#17181b'; x.fillRect(0, 0, w, h); x.fillStyle = '#ff5a1f'; x.fillRect(0, h - 16, w, 16);
    crosshair(x, 120, h / 2 - 6, 78, '#ff5a1f');
    x.fillStyle = '#fff'; x.font = '900 104px Satoshi, Arial, sans-serif'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText("BLICK'S", 230, h / 2 - 8, 400);
    x.fillStyle = '#ff5a1f'; x.font = '800 62px Satoshi, Arial, sans-serif'; x.fillText('SHOOTING GOODS', 640, h / 2 - 4, w - 660);
  }, 1536, 256);
  const blicksSq = signTexture((x, w, h) => {
    x.fillStyle = '#17181b'; x.fillRect(0, 0, w, h); crosshair(x, w / 2, h * 0.38, w * 0.26, '#ff5a1f');
    x.fillStyle = '#fff'; x.font = '900 46px Satoshi, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText("BLICK'S", w / 2, h * 0.76, w - 20);
    x.fillStyle = '#ff5a1f'; x.font = '800 22px Satoshi, Arial'; x.fillText('SHOOTING GOODS · DRIVE IN', w / 2, h * 0.9, w - 20);
  }, 256, 256);
  // police: a white-on-blue POLICE sign, and the words painted in the drop-off bay
  const police = signTexture((x, w, h) => {
    x.fillStyle = '#123a8c'; x.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#123a8c' : '#f4f4f4'; x.fillRect(i * w / 16, h - 22, w / 16, 22); }
    x.fillStyle = '#fff'; x.font = '900 110px Satoshi, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('POLICE', w / 2, h / 2 - 10, w - 60);
  }, 1024, 256);
  const policeBay = signTexture((x, w, h) => {
    x.clearRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = '900 120px Satoshi, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('POLICE', w / 2, h * 0.34, w - 40); x.font = '800 70px Satoshi, Arial, sans-serif'; x.fillText('DROP-OFF', w / 2, h * 0.74, w - 40);
  }, 1024, 512);
  // Bougie Outlet Krakow: the big sign, and a sheet of made-up boutique names (2 columns x 6 rows) for the shop fronts
  const bougie = signTexture((x, w, h) => {
    x.fillStyle = '#111114'; x.fillRect(0, 0, w, h); x.strokeStyle = '#c9a54c'; x.lineWidth = 10; x.strokeRect(14, 14, w - 28, h - 28); x.lineWidth = 3; x.strokeRect(30, 30, w - 60, h - 60);
    x.fillStyle = '#e8c868'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'italic 700 150px Didot, "Bodoni MT", "Playfair Display", Georgia, serif'; x.fillText('Bougie', w / 2, h * 0.36, w - 120);
    x.font = '600 74px Didot, "Bodoni MT", Georgia, serif'; x.fillText('O U T L E T   K R A K O W', w / 2, h * 0.72, w - 110);
    x.fillStyle = '#c9a54c'; for (const s of [-1, 1]) { x.beginPath(); x.arc(w / 2 + s * 330, h * 0.36, 9, 0, 6.283); x.fill(); }
  }, 1024, 512);
  const BOUT = ['MAISON BOUGIE', 'LUXE & CO.', 'POSH KICKS', 'HAUTE MESS', 'FANCY PANTS', 'VELVET ROPE', 'SPENDY', 'LE CHIC', 'GILDED', 'SWANKY', 'CASHMERE CLUB', 'OH LA LA'];
  const BCOL = [['#111114', '#e8c868'], ['#f4efe4', '#1c1c20'], ['#1d2b44', '#f1e6c8'], ['#5b1e2c', '#f3dcc0'], ['#f4efe4', '#8a6a2a'], ['#0f3b34', '#efe2b8']];
  const bougieShops = signTexture((x, w, h) => {
    const cw = w / 2, ch = h / 6;
    BOUT.forEach((n, i) => { const cx = (i % 2) * cw, cy = Math.floor(i / 2) * ch, [bg, fg] = BCOL[i % BCOL.length]; x.fillStyle = bg; x.fillRect(cx, cy, cw, ch); x.strokeStyle = fg; x.globalAlpha = 0.6; x.lineWidth = 4; x.strokeRect(cx + 10, cy + 10, cw - 20, ch - 20); x.globalAlpha = 1;
      x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = (i % 3 === 0 ? 'italic 700 ' : i % 3 === 1 ? '600 ' : '800 ') + (n.length > 11 ? 52 : 64) + 'px ' + (i % 3 === 2 ? '"Helvetica Neue", Arial, sans-serif' : 'Didot, "Bodoni MT", Georgia, serif'); x.fillText(n, cx + cw / 2, cy + ch / 2 + 2, cw - 50); });
  }, 1024, 768);
  MATS = {
    bougie: new THREE.MeshBasicMaterial({ map: bougie, side: THREE.DoubleSide }), bougieShops: new THREE.MeshBasicMaterial({ map: bougieShops }),
    police: new THREE.MeshBasicMaterial({ map: police, side: THREE.DoubleSide }), policeBay: new THREE.MeshBasicMaterial({ map: policeBay, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }),
    blicks: new THREE.MeshBasicMaterial({ map: blicks, side: THREE.DoubleSide }), blicksSq: new THREE.MeshBasicMaterial({ map: blicksSq, side: THREE.DoubleSide }),
    repair: new THREE.MeshBasicMaterial({ map: repair, side: THREE.DoubleSide }),
    solid: new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.62, metalness: 0.08 }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
    wic: new THREE.MeshBasicMaterial({ map: wic }), wicSq: new THREE.MeshBasicMaterial({ map: wicSq }),
    bq: new THREE.MeshBasicMaterial({ map: bq }), bqSq: new THREE.MeshBasicMaterial({ map: bqSq }),
    pizza: new THREE.MeshBasicMaterial({ map: pizza }), pizzaSq: new THREE.MeshBasicMaterial({ map: pizzaSq }),
    babka: new THREE.MeshBasicMaterial({ map: babka }), babkaSq: new THREE.MeshBasicMaterial({ map: babkaSq }),
    store32: new THREE.MeshBasicMaterial({ map: store32 }), store32Sq: new THREE.MeshBasicMaterial({ map: store32Sq }),
    gas: new THREE.MeshBasicMaterial({ map: gas }), price: new THREE.MeshBasicMaterial({ map: price }), mart: new THREE.MeshBasicMaterial({ map: mart }),
  };
  return MATS;
}

// ---------- geometry accumulation ----------
const _c = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(1, 1, 1), _p = new THREE.Vector3();
function push(acc, key, geo, color, M, px, py, pz, rx = 0, ry = 0, rz = 0) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone(); if (geo.index) geo.dispose();
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  _c.set(color || '#ffffff'); const n = g.attributes.position.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  _e.set(rx, ry, rz); _q.setFromEuler(_e); _p.set(px, py, pz); _m.compose(_p, _q, _s); g.applyMatrix4(_m); g.applyMatrix4(M);
  (acc[key] = acc[key] || []).push(g);
}
const B = (acc, key, M, w, h, d, x, y, z, color, ry = 0, rz = 0) => push(acc, key, new THREE.BoxGeometry(w, h, d), color, M, x, y, z, 0, ry, rz);
const AW = (acc, M, w, h, d, x, y, z, color) => push(acc, 'solid', new THREE.BoxGeometry(w, h, d), color, M, x, y, z, 0.35, 0, 0); // an awning, sloping down and out
const PL = (acc, key, M, w, h, x, y, z, ry = 0, rx = 0) => push(acc, key, new THREE.PlaneGeometry(w, h), '#ffffff', M, x, y, z, rx, ry);
function wLogo(acc, key, M, cx, cy, cz, s, color, ry = 0) {
  // a W made of four bars (3D, for rooftops and pylons)
  const pts = [[-1, 0.8], [-0.5, -0.8], [0, 0.35], [0.5, -0.8], [1, 0.8]];
  for (let i = 0; i < 4; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], L = Math.hypot(bx - ax, by - ay) * s, ang = Math.atan2(by - ay, bx - ax);
    const mx = (ax + bx) / 2 * s, my = (ay + by) / 2 * s, ox = Math.cos(ry) * mx, oz = -Math.sin(ry) * mx;
    push(acc, key, new THREE.BoxGeometry(L + s * 0.22, s * 0.32, s * 0.3), color, M, cx + ox, cy + my, cz + oz, 0, ry, ang);
  }
}

function crownLogo(acc, key, M, cx, cy, cz, s, color, ry = 0) {
  // a 3D crown: band + three points
  const ox = k => [Math.cos(ry) * k, -Math.sin(ry) * k];
  push(acc, key, new THREE.BoxGeometry(s * 2, s * 0.5, s * 0.3), color, M, cx, cy, cz, 0, ry, 0);
  [-0.8, 0, 0.8].forEach((k, i) => { const [dx, dz] = ox(k * s); push(acc, key, new THREE.BoxGeometry(s * 0.55, s * 0.55, s * 0.28), color, M, cx + dx, cy + s * (i === 1 ? 0.55 : 0.4), cz + dz, 0, ry, Math.PI / 4); });
}
function sliceLogo(acc, M, cx, cy, cz, s, ry = 0) {
  // a 3D pizza slice standing upright: cheese wedge, crust, pepperoni
  const sh = new THREE.Shape(); sh.moveTo(0, -s); sh.lineTo(-s * 0.75, s * 0.6); sh.quadraticCurveTo(0, s * 0.95, s * 0.75, s * 0.6); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: s * 0.2, bevelEnabled: false }); g.translate(0, 0, -s * 0.1);
  push(acc, 'glow', g, '#ffb703', M, cx, cy, cz, 0, ry, 0);
  push(acc, 'solid', new THREE.BoxGeometry(s * 1.6, s * 0.22, s * 0.3), '#b5651d', M, cx, cy + s * 0.68, cz, 0, ry, 0);
  const ox = (a, b) => [Math.cos(ry) * a, -Math.sin(ry) * a, b];
  [[-0.25, 0.3], [0.22, 0.25], [0, -0.2]].forEach(([a, b]) => { const [dx, dz] = ox(a * s); for (const sd of [1, -1]) { const zz = s * 0.11 * sd; push(acc, 'glow', new THREE.CylinderGeometry(s * 0.12, s * 0.12, 0.02, 10), '#d62828', M, cx + dx + Math.sin(ry) * zz, cy + b * s, cz + dz + Math.cos(ry) * zz, Math.PI / 2, ry, 0); } });
}
function babkaLogo(acc, M, cx, cy, cz, s) {
  // a 3D babka: a fat ring cake with a chocolate swirl band and white icing drizzled on top
  push(acc, 'glow', new THREE.TorusGeometry(s * 0.62, s * 0.36, 10, 22), '#c98a45', M, cx, cy, cz, Math.PI / 2, 0, 0);
  push(acc, 'glow', new THREE.TorusGeometry(s * 0.62, s * 0.37, 6, 22, Math.PI * 1.2), '#5a2e14', M, cx, cy - s * 0.05, cz, Math.PI / 2, 0, 0.8);
  push(acc, 'glow', new THREE.TorusGeometry(s * 0.62, s * 0.2, 8, 22), '#fff6e6', M, cx, cy + s * 0.26, cz, Math.PI / 2, 0, 0);
}
const BRANDS = {
  wic:   { wall: '#efe2c9', base: '#7b4a2e', band: '#c8261d', trim: '#ffc72c', pylon: '#c8261d', glass: '#20303e', door: '#33414e', board: '#3a2a22', window: '#ffe9b0', thru: true },
  bq:    { wall: '#f1e2c4', base: '#5a3a24', band: '#1f5fa8', trim: '#f7a400', pylon: '#1f5fa8', glass: '#1d2a36', door: '#2c3a48', board: '#2a2f45', window: '#fff1c9', thru: true },
  pizza: { wall: '#f4f1ea', base: '#2f2f33', band: '#0e7c47', trim: '#d62828', pylon: '#0e7c47', glass: '#1c2733', door: '#d62828', board: '#0b5d36', window: '#ffe2b0', thru: false },
  babka: { wall: '#f3e6cf', base: '#4a2c1a', band: '#6b3a1f', trim: '#e8b04a', pylon: '#6b3a1f', glass: '#1f2a30', door: '#6b3a1f', board: '#4a2c1a', window: '#ffe6b0', thru: false },
};
export const FOOD = new Set([...Object.keys(BRANDS), 'store32', 'repair', 'blicks']); // buildings that replace the mapped building (brands + repair shops)
function logo(acc, M, kind, x, y, z, s) {
  if (kind === 'bq') crownLogo(acc, 'glow', M, x, y, z, s * 0.9, '#f7a400');
  else if (kind === 'babka') babkaLogo(acc, M, x, y, z, s);
  else if (kind === 'pizza') sliceLogo(acc, M, x, y + s * 0.2, z, s * 1.1);
  else wLogo(acc, 'glow', M, x, y, z, s, '#ffc72c');
}
// Fast-food restaurant for one of the brands. Local frame: front faces +Z, footprint W (x) by D (z), ground at y=0.
export function restaurant(acc, M, kind = 'wic', W = 16, D = 11, full = true, roofY = 6) {
  const b = BRANDS[kind] || BRANDS.wic, sign = BRANDS[kind] ? kind : 'wic', sq = sign + 'Sq', H = 4.2;
  let inside = null;
  if (full && kind === 'wic' && W >= 10 && D >= 8) inside = wicInterior(acc, M, b, sq, W, D, H); // a Wicdonald's you can walk into
  else if (full) {
    B(acc, 'solid', M, W, H, D, 0, H / 2, 0, b.wall);                           // walls
  }
  if (full) {
    if (!inside) B(acc, 'solid', M, W + 0.1, 0.5, D + 0.1, 0, 0.25, 0, b.base);  // base
    if (!inside) { B(acc, 'solid', M, W * 0.86, 2.0, 0.12, 0, 1.9, D / 2 + 0.02, b.glass);       // front windows
      for (let k = -3; k <= 3; k++) B(acc, 'solid', M, 0.12, 2.1, 0.16, k * W * 0.12, 1.9, D / 2 + 0.05, '#d9d6d0'); }
    else { const dc = W * 0.32, gl = dc - 0.85 - 0.4 - (-W * 0.43); B(acc, 'solid', M, gl, 2.0, 0.12, -W * 0.43 + gl / 2, 1.9, D / 2 + 0.02, b.glass); // windows either side of the open door
      for (const x of [dc - 0.9, dc + 0.9]) B(acc, 'solid', M, 0.14, 2.45, 0.2, x, 1.22 + 0.3, D / 2 + 0.05, '#d9d6d0'); }
    B(acc, 'solid', M, 0.12, 2.0, D * 0.6, W / 2 + 0.02, 1.9, 0, b.glass);        // side windows
    B(acc, 'solid', M, 0.12, 2.0, D * 0.6, -W / 2 - 0.02, 1.9, 0, b.glass);
    if (!inside) B(acc, 'solid', M, 1.4, 2.4, 0.14, W * 0.32, 1.2, D / 2 + 0.06, b.door);      // door (a walk-in one stands open)
    if (kind === 'pizza') { for (let k = 0; k < 9; k++) AW(acc, M, W / 9 - 0.05, 0.25, 1.2, -W / 2 + (k + 0.5) * W / 9, 3.3, D / 2 + 0.6, k % 2 ? '#ffffff' : b.trim); } // striped awning
    B(acc, 'solid', M, W + 1.0, 1.3, D + 1.0, 0, H + 0.65, 0, b.band);           // roof band
    B(acc, 'solid', M, W + 1.1, 0.22, D + 1.1, 0, H + 0.1, 0, b.trim);
    B(acc, 'solid', M, W - 0.4, 0.3, D - 0.4, 0, H + 1.35, 0, '#8d8a86');          // flat roof
    PL(acc, sign, M, Math.min(W * 0.7, 9), Math.min(W * 0.7, 9) / 4, 0, H + 0.65, D / 2 + 0.52);   // front sign
    PL(acc, sign, M, Math.min(D * 0.8, 7), Math.min(D * 0.8, 7) / 4, -W / 2 - 0.52, H + 0.65, 0, -Math.PI / 2);
    PL(acc, sign, M, Math.min(D * 0.8, 7), Math.min(D * 0.8, 7) / 4, W / 2 + 0.52, H + 0.65, 0, Math.PI / 2);
    // drive-thru (or carryout) window + menu board on the side
    B(acc, 'glow', M, 0.1, 1.0, 1.4, W / 2 + 0.05, 1.6, -D * 0.25, b.window);
    if (b.thru) { B(acc, 'solid', M, 0.3, 2.2, 1.8, W / 2 + 4, 1.1, -D * 0.5 + 1, b.board); PL(acc, sq, M, 1.6, 1.6, W / 2 + 3.84, 1.4, -D * 0.5 + 1, -Math.PI / 2); }
    else if (kind === 'pizza') { // delivery scooters out front
      for (const k of [-1, 1]) { const x = -W * 0.3 + k * 1.1, z = D / 2 + 2; B(acc, 'solid', M, 0.5, 0.6, 1.5, x, 0.55, z, b.trim); B(acc, 'solid', M, 0.6, 0.5, 0.6, x, 1.1, z - 0.4, '#ffffff'); B(acc, 'solid', M, 0.12, 0.7, 0.12, x, 1.0, z + 0.6, '#333'); }
    }
  }
  logo(acc, M, kind, 0, full ? H + 2.4 : roofY + 1.4, 0, 1.3);
  // pylon sign at the front corner, near the road
  const px = W / 2 + 2, pz = D / 2 + 3.5;
  push(acc, 'solid', new THREE.CylinderGeometry(0.22, 0.28, 9, 8), '#9aa0a8', M, px, 4.5, pz);
  B(acc, 'solid', M, 4.2, 3.0, 0.6, px, 9.8, pz, b.pylon);
  PL(acc, sq, M, 2.9, 2.9, px, 9.8, pz + 0.31); PL(acc, sq, M, 2.9, 2.9, px, 9.8, pz - 0.31, Math.PI);
  logo(acc, M, kind, px, 12.4, pz, 1.0);
  return inside;
}
// Inside a Wicdonald's (frame: front wall at z = D/2 facing +Z, door near x = W * 0.32; the floor sits 0.3 above the origin, at ground
// level). Hollow walls with a door gap, a tiled floor, ceiling lights, the counter with two tills and menu boards behind it, a pickup
// shelf, two order kiosks on the left wall and a few tables. Returns { walls: [[x, z, w, d]...] (solid, for collision), shop: {...} }.
function wicInterior(acc, M, b, sq, W, D, H) {
  const T = 0.25, fy = 0.3, dc = W * 0.32, dw = 1.7, walls = [], fz = D / 2, bz = -D / 2;
  const wall = (w, d, x, z, col = b.wall) => { B(acc, 'solid', M, w, H, d, x, H / 2, z, col); walls.push([x, z, w, d]); };
  wall(W, T, 0, bz + T / 2); wall(T, D, -W / 2 + T / 2, 0); wall(T, D, W / 2 - T / 2, 0);
  const l0 = -W / 2, l1 = dc - dw / 2, r0 = dc + dw / 2, r1 = W / 2;
  wall(l1 - l0, T, (l0 + l1) / 2, fz - T / 2); wall(r1 - r0, T, (r0 + r1) / 2, fz - T / 2);
  B(acc, 'solid', M, dw, H - 2.4, T, dc, 2.4 + (H - 2.4) / 2, fz - T / 2, b.wall);                     // over the door
  for (const s of [-1, 1]) B(acc, 'solid', M, W / 2 + 0.1 - 0.05, 0.3, 0.12, s * (W / 4), 0.15, fz + 0.04, b.base); // kick plate outside
  B(acc, 'solid', M, W - 2 * T, 0.06, D - 2 * T, 0, fy + 0.03, 0, '#e9e1d2');                          // floor
  for (let x = -W / 2 + 1; x < W / 2; x += 1) B(acc, 'solid', M, 0.03, 0.065, D - 2 * T, x, fy + 0.035, 0, '#d6cdbd');
  PL(acc, 'glow', M, W - 2, D - 2, 0, H - 0.03, 0, 0, Math.PI / 2);                                    // ceiling lights
  // counter across the back, two tills, the kitchen pass and menu boards
  const cz = bz + 2.3, cx0 = -W / 2 + 1.4, cx1 = W / 2 - 3.2, cw = cx1 - cx0, ccx = (cx0 + cx1) / 2;
  B(acc, 'solid', M, cw, 1.05, 0.75, ccx, fy + 0.52, cz, b.trim); walls.push([ccx, cz, cw, 0.75]);
  B(acc, 'solid', M, cw + 0.08, 0.06, 0.85, ccx, fy + 1.07, cz, '#f4f1ea');
  const tills = [ccx - cw * 0.22, ccx + cw * 0.12];
  for (const tx of tills) { B(acc, 'solid', M, 0.42, 0.26, 0.34, tx, fy + 1.23, cz - 0.1, '#1d2029'); B(acc, 'glow', M, 0.34, 0.2, 0.02, tx, fy + 1.32, cz + 0.08, '#8fe3ff'); }
  B(acc, 'solid', M, 1.6, 0.06, 0.6, cx1 - 0.9, fy + 1.4, cz, '#c9ced6');                              // pickup shelf (heat lamps)
  B(acc, 'glow', M, 1.4, 0.05, 0.3, cx1 - 0.9, fy + 1.95, cz, '#ffb060');
  B(acc, 'solid', M, cw * 0.9, 1.6, 0.4, ccx, fy + 1.8, bz + 0.45, '#b8bec6');                          // kitchen back
  for (let k = 0; k < 3; k++) PL(acc, sq, M, 1.3, 1.3, ccx + (k - 1) * 1.9, fy + 2.9, bz + T + 0.02);   // menu boards
  // order kiosks against the left wall (screens facing into the room)
  const kz = [0.2, 1.6], kx = -W / 2 + T + 0.3;
  for (const z of kz) { B(acc, 'solid', M, 0.35, 1.85, 0.7, kx, fy + 0.93, z, '#2a2d35'); B(acc, 'glow', M, 0.03, 0.9, 0.55, kx + 0.19, fy + 1.35, z, '#fff3d0'); walls.push([kx, z, 0.35, 0.7]); }
  // tables and stools (out of the walkway from the door)
  const tabs = [[-W / 2 + 3.4, fz - 1.8], [-W / 2 + 6.0, fz - 1.8], [-W / 2 + 4.7, fz - 4.0]].filter(([x]) => x < dc - 1.8);
  for (const [x, z] of tabs) {
    push(acc, 'solid', new THREE.CylinderGeometry(0.45, 0.45, 0.05, 16), '#f4f1ea', M, x, fy + 0.75, z); push(acc, 'solid', new THREE.CylinderGeometry(0.06, 0.08, 0.75, 8), '#666', M, x, fy + 0.37, z); walls.push([x, z, 0.8, 0.8]);
    for (const s of [-1, 1]) push(acc, 'solid', new THREE.CylinderGeometry(0.2, 0.2, 0.06, 12), b.trim, M, x + s * 0.75, fy + 0.48, z);
  }
  return { walls, shop: { x: 0, z: 0, w: W - 2 * T, d: D - 2 * T, h: H - 0.15, fy, door: [dc, fz], till: tills.map(tx => [tx, cz + 1.0]), clerk: tills.map(tx => [tx, cz - 0.75]), pickup: [cx1 - 0.9, cz + 1.0], kiosks: kz.map(z => [kx + 0.8, z]), kioskScreens: kz.map(z => [kx + 0.2, fy + 1.35, z]) } };
}
// A shop front for one of the brands on the face of a building that's already drawn (a Slice Street Pizza unit in a strip of shops):
// sign band with the logo sign, shop window, door, awning and (pizza) delivery scooters. Local frame: the wall is at z = fz facing +Z,
// the unit is centred on x0 and uw wide, H = the building's height.
export function storefront(acc, M, kind, x0, fz, uw = 9, H = 4) {
  const b = BRANDS[kind] || BRANDS.wic, sign = BRANDS[kind] ? kind : 'wic', sy = Math.max(3, Math.min(H - 0.5, 3.9)), sw = Math.min(uw * 0.85, 8);
  B(acc, 'solid', M, uw, 1.2, 0.32, x0, sy, fz + 0.16, b.band);                                   // sign band
  B(acc, 'solid', M, uw + 0.1, 0.12, 0.36, x0, sy - 0.6, fz + 0.18, b.trim);
  PL(acc, sign, M, sw, sw / 4, x0, sy, fz + 0.33);                                                // the lit sign
  B(acc, 'solid', M, uw * 0.84, 2.1, 0.08, x0, 1.3, fz + 0.04, b.glass);                          // shop window
  for (let k = -2; k <= 2; k++) B(acc, 'solid', M, 0.1, 2.2, 0.12, x0 + k * uw * 0.2, 1.3, fz + 0.06, '#d9d6d0');
  B(acc, 'solid', M, 1.3, 2.3, 0.12, x0 + uw * 0.3, 1.15, fz + 0.08, b.door);                      // door
  B(acc, 'glow', M, uw * 0.6, 0.18, 0.06, x0 - uw * 0.1, 2.2, fz + 0.09, b.window);               // warm light strip inside
  B(acc, 'solid', M, uw, 0.3, 0.4, x0, 0.15, fz + 0.2, b.base);                                   // kick plate
  if (kind === 'pizza') {
    const n = Math.max(5, Math.round(uw / 1.1)); for (let k = 0; k < n; k++) AW(acc, M, uw / n - 0.04, 0.22, 1.3, x0 - uw / 2 + (k + 0.5) * uw / n, sy - 1.05, fz + 0.65, k % 2 ? '#ffffff' : b.trim); // striped awning
    for (const k of [-1, 1]) { const x = x0 - uw * 0.25 + k * 1.1, z = fz + 2; B(acc, 'solid', M, 0.5, 0.6, 1.5, x, 0.55, z, b.trim); B(acc, 'solid', M, 0.6, 0.5, 0.6, x, 1.1, z - 0.4, '#ffffff'); B(acc, 'solid', M, 0.12, 0.7, 0.12, x, 1.0, z + 0.6, '#333'); } // delivery scooters
    PL(acc, 'pizzaSq', M, 1.2, 1.2, x0 - uw * 0.3, 1.5, fz + 0.1);                                 // poster in the window
  } else AW(acc, M, uw, 0.22, 1.2, x0, sy - 1.05, fz + 0.6, b.band);
}
// A CashYou cash machine (ATM). Frame: on the ground, the screen facing +Z, the back at z = -0.28 (flush with a wall when it's on one).
// Returns where the card slot, the cash slot and the keypad are (local), for the card / cash animations.
export function atmModel(acc, M) {
  B(acc, 'solid', M, 0.78, 1.62, 0.56, 0, 0.81, 0, '#2d3b36');                     // the cabinet
  B(acc, 'solid', M, 0.82, 0.06, 0.6, 0, 1.65, 0, '#1b2622');                      // top
  B(acc, 'glow', M, 0.8, 0.26, 0.04, 0, 1.86, -0.2, '#2ecc71'); B(acc, 'solid', M, 0.84, 0.3, 0.06, 0, 1.86, -0.24, '#16211d'); // the green CashYou sign
  B(acc, 'solid', M, 0.7, 0.05, 0.08, 0, 1.73, -0.2, '#16211d');
  B(acc, 'solid', M, 0.66, 0.52, 0.06, 0, 1.3, 0.29, '#16211d');                   // bezel
  B(acc, 'glow', M, 0.5, 0.36, 0.02, 0, 1.31, 0.325, '#bdeed6');                   // screen
  B(acc, 'solid', M, 0.5, 0.05, 0.22, 0, 1.0, 0.36, '#3c4a45');                    // shelf with the keypad
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) B(acc, 'solid', M, 0.045, 0.012, 0.04, -0.06 + c * 0.06, 1.03, 0.3 + r * 0.05, r === 3 && c === 2 ? '#2ecc71' : '#d8dee0');
  B(acc, 'solid', M, 0.14, 0.05, 0.03, 0.2, 1.1, 0.3, '#0c0f0e'); B(acc, 'glow', M, 0.1, 0.008, 0.02, 0.2, 1.1, 0.315, '#2ecc71'); // card slot (lit green)
  B(acc, 'solid', M, 0.34, 0.05, 0.03, 0, 0.82, 0.3, '#0c0f0e');                   // cash slot
  B(acc, 'solid', M, 0.86, 0.06, 0.62, 0, 0.03, 0, '#7d8481');                     // plinth
  return { card: [0.2, 1.1, 0.31], cash: [0, 0.82, 0.31], pad: [0, 1.04, 0.36] };
}
// Inside a Båbka corner shop (a room of its own: you step through the shop door into it). Frame: floor at y = 0, front wall at
// z = D/2 facing +Z with the door at x = 0. Counter with the till on the right, cigarettes behind it, crisp shelves down the
// middle, a drinks fridge on the left wall. Returns { walls: [[x, z, w, d]...] (solid: counter, shelves, fridge), till, clerk, door }.
export function babkaRoom(acc, M, W = 8, D = 6.5, H = 3) {
  const b = BRANDS.babka, walls = [], T = 0.2, fz = D / 2, bz = -D / 2;
  B(acc, 'solid', M, W + 2 * T, 0.2, D + 2 * T, 0, -0.1, 0, '#d9cdb8');                                  // floor
  for (let i = -2; i <= 2; i++) B(acc, 'solid', M, W, 0.005, 0.04, 0, 0.002, i * D / 5, '#c4b69c');       // tile lines
  B(acc, 'glow', M, W + 2 * T, 0.2, D + 2 * T, 0, H + 0.1, 0, '#c9c2b4');                                // ceiling
  for (const [x, z] of [[-W / 4, -D / 5], [W / 4, -D / 5], [-W / 4, D / 5], [W / 4, D / 5]]) B(acc, 'glow', M, 1.4, 0.04, 0.35, x, H - 0.03, z, '#fff7e6');
  B(acc, 'solid', M, W + 2 * T, H, T, 0, H / 2, bz - T / 2, b.wall); B(acc, 'solid', M, T, H, D, -W / 2 - T / 2, H / 2, 0, b.wall); B(acc, 'solid', M, T, H, D, W / 2 + T / 2, H / 2, 0, b.wall);
  // the front: shop windows and the glass door, bright with the street outside
  const dw = 1.2; B(acc, 'solid', M, (W - dw) / 2, H, T, -(W + dw) / 4, H / 2, fz + T / 2, b.band); B(acc, 'solid', M, (W - dw) / 2, H, T, (W + dw) / 4, H / 2, fz + T / 2, b.band);
  for (const sx of [-1, 1]) B(acc, 'glow', M, (W - dw) / 2 - 0.6, 1.7, 0.03, sx * (W + dw) / 4, 1.45, fz - 0.01, '#dfe9f2');
  B(acc, 'solid', M, dw, H - 2.3, T, 0, (H + 2.3) / 2, fz + T / 2, b.band); B(acc, 'glow', M, dw - 0.14, 2.2, 0.03, 0, 1.12, fz - 0.01, '#eef4fa');
  B(acc, 'solid', M, 0.05, 2.25, 0.06, 0, 1.12, fz - 0.03, '#3a2a1f'); B(acc, 'solid', M, 0.05, 0.4, 0.06, 0.4, 1.1, fz - 0.05, '#c9c9c9'); // door frame + handle
  B(acc, 'solid', M, W, 0.12, 0.05, 0, 0.06, bz + 0.03, b.base); B(acc, 'solid', M, 0.05, 0.12, D, -W / 2 + 0.03, 0.06, 0, b.base); B(acc, 'solid', M, 0.05, 0.12, D, W / 2 - 0.03, 0.06, 0, b.base);
  // counter with the till, and the cigarette wall behind it
  const cx = W / 2 - 1.55, cz = -0.75; B(acc, 'solid', M, 2.6, 1.0, 0.7, cx, 0.5, cz, b.band); B(acc, 'solid', M, 2.7, 0.05, 0.8, cx, 1.02, cz, '#f3e6cf'); walls.push([cx, cz, 2.6, 0.7]);
  B(acc, 'solid', M, 0.4, 0.28, 0.3, cx + 0.5, 1.18, cz, '#2a2d35'); B(acc, 'glow', M, 0.3, 0.16, 0.02, cx + 0.5, 1.3, cz + 0.16, '#9fe3ff'); // till + screen
  B(acc, 'solid', M, 0.5, 0.3, 0.3, cx - 0.7, 1.2, cz, '#20232a'); B(acc, 'glow', M, 0.44, 0.22, 0.02, cx - 0.7, 1.2, cz + 0.16, '#c9a2ff'); // vape cabinet
  { const n = 8, m = 5, sx = cx, sz = bz + 0.18, pal = ['#d62828', '#f4f1ea', '#1f5fa8', '#e8b04a', '#2a9d8f', '#111111', '#f7a400', '#8e44ad'];
    B(acc, 'solid', M, 2.8, 1.5, 0.3, sx, 1.75, sz, '#5a3a24');
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) B(acc, 'solid', M, 0.26, 0.2, 0.08, sx - 1.2 + i * 0.343, 1.15 + j * 0.27, sz + 0.17, pal[(i * 3 + j * 5) % pal.length]); }
  PL(acc, 'babkaSq', M, 1.0, 1.0, cx, 2.72, bz + 0.02);
  // crisp shelves down the middle
  for (const gx of [-1.0]) { B(acc, 'solid', M, 0.8, 1.5, 3.2, gx, 0.75, -0.2, '#bfb3a0'); walls.push([gx, -0.2, 0.8, 3.2]);
    const pal = ['#ffcc33', '#d62828', '#2a9d8f', '#1f5fa8', '#f7a400', '#7bc043'];
    for (const sd of [-1, 1]) for (let r = 0; r < 3; r++) for (let k = 0; k < 7; k++) B(acc, 'solid', M, 0.12, 0.3, 0.36, gx + sd * 0.44, 0.35 + r * 0.45, -1.6 + k * 0.45, pal[(k + r * 2 + (sd > 0 ? 3 : 0)) % pal.length]); }
  // the drinks fridge on the left wall
  { const fx = -W / 2 + 0.4; B(acc, 'solid', M, 0.75, 2.1, 3.0, fx, 1.05, -0.8, '#e6e9ee'); walls.push([fx, -0.8, 0.75, 3.0]); B(acc, 'glow', M, 0.03, 1.8, 2.7, fx + 0.39, 1.1, -0.8, '#dff3ff');
    const pal = ['#d62828', '#1f5fa8', '#7bc043', '#f7a400', '#ffffff', '#111111'];
    for (let r = 0; r < 4; r++) for (let k = 0; k < 9; k++) push(acc, 'glow', new THREE.CylinderGeometry(0.05, 0.05, 0.16, 8), pal[(k + r) % pal.length], M, fx + 0.3, 0.45 + r * 0.42, -2.0 + k * 0.29); }
  // a cash machine by the door, on the left wall, facing into the shop
  { const ax = -W / 2 + 0.3, az = fz - 1.1, A = M.clone().multiply(new THREE.Matrix4().makeTranslation(ax, 0, az)).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)); atmModel(acc, A); walls.push([ax, az, 0.6, 0.8]); }
  return { walls, till: [cx + 0.5, cz + 0.85], clerk: [cx + 0.5, cz - 0.75], door: [0, fz - 0.6], w: W, d: D, h: H, atm: [-W / 2 + 0.3, fz - 1.1, Math.PI / 2] };
}
// Where a Store32's front door is (its frame), for the walk-in: the glass doors at the foot of the entrance tower, or the middle of
// the front when only the signs are added to a mapped building.
export function store32Door(W, D, full) {
  if (!full) return [0, D / 2];
  const tw = Math.min(Math.max(W * 0.26, 8), 16), tx = -W / 2 + tw / 2 + Math.min(W * 0.1, 6); return [tx, D / 2 + 3.45];
}
// A dumpster behind a building: green steel bin, its lids flipped back open (so you can see the bags, and rummage), on castors.
// Frame: on the ground, the open front facing +Z, the back at z = -0.6 (against the wall).
export function dumpsterModel(acc, M, h = 0) {
  // (an open-topped bin: the lids, the bags inside and anything under them are separate, moving pieces, drawn by the game when you're near)
  const G = ['#2e6b3a', '#1f5b8f', '#3a3d44'][h % 3], D = '#1b1e22', T = 0.05;
  B(acc, 'solid', M, 1.9, 0.08, 1.1, 0, 0.12, 0, '#141517');                          // the floor of the bin
  B(acc, 'solid', M, 1.9, 1.05, T, 0, 0.62, 0.55 - T / 2, G); B(acc, 'solid', M, 1.9, 1.05, T, 0, 0.62, -0.55 + T / 2, G); // front, back
  B(acc, 'solid', M, T, 1.05, 1.1, -0.95 + T / 2, 0.62, 0, G); B(acc, 'solid', M, T, 1.05, 1.1, 0.95 - T / 2, 0.62, 0, G); // sides
  for (const [w, d, x, z] of [[1.98, 0.08, 0, 0.55], [1.98, 0.08, 0, -0.55], [0.08, 1.18, -0.99, 0], [0.08, 1.18, 0.99, 0]]) B(acc, 'solid', M, w, 0.08, d, x, 1.17, z, D); // the rim
  B(acc, 'solid', M, 0.08, 0.5, 1.12, -1.03, 0.75, 0, D); B(acc, 'solid', M, 0.08, 0.5, 1.12, 1.03, 0.75, 0, D); // side pockets
  B(acc, 'solid', M, 1.9, 0.1, 0.1, 0, 1.17, -0.6, D);                                  // the hinge bar the lids hang from
  for (const x of [-0.8, 0.8]) for (const z of [-0.4, 0.4]) push(acc, 'solid', new THREE.CylinderGeometry(0.07, 0.07, 0.06, 10), '#111', M, x, 0.07, z, 0, 0, Math.PI / 2);
  B(acc, 'solid', M, 1.4, 0.18, 0.02, 0, 0.75, 0.56, '#e8e2d0');                       // a label plate
}
// A police station: two storeys, white with a blue band, a POLICE sign, blue lamps by the door and a flag. Frame: centred on the origin
// on the ground, its front (and doors) facing +Z. W x D footprint.
export function policeStation(acc, M, W = 16, D = 11) {
  const H = 6.6, BL = '#123a8c', WH = '#e9ecef';
  B(acc, 'solid', M, W, H, D, 0, H / 2, 0, WH); B(acc, 'solid', M, W + 0.3, 0.35, D + 0.3, 0, H + 0.17, 0, '#8d939b'); // the building + roof edge
  B(acc, 'solid', M, W + 0.04, 0.5, D + 0.04, 0, 3.3, 0, BL);                                       // blue band between the floors
  for (const fl of [1.6, 4.9]) for (let k = 0; k < 5; k++) { const x = -W / 2 + 1.8 + k * (W - 3.6) / 4; if (fl < 3 && Math.abs(x) < 2) continue; B(acc, 'glow', M, 1.5, 1.3, 0.04, x, fl, D / 2 + 0.01, '#bcd3ea'); B(acc, 'solid', M, 1.6, 0.1, 0.1, x, fl - 0.72, D / 2 + 0.05, '#c3c7cc'); }
  B(acc, 'solid', M, 3.4, 2.9, 0.2, 0, 1.45, D / 2 + 0.06, BL); B(acc, 'glow', M, 2.4, 2.3, 0.04, 0, 1.17, D / 2 + 0.17, '#dfeefa'); // the doors
  B(acc, 'solid', M, 4.4, 0.2, 1.8, 0, 3.0, D / 2 + 0.9, '#2a2f38');                                // the canopy over them
  for (const x of [-1.9, 1.9]) { B(acc, 'solid', M, 0.14, 2.9, 0.14, x, 1.45, D / 2 + 1.7, '#2a2f38'); B(acc, 'glow', M, 0.35, 0.35, 0.35, x, 3.3, D / 2 + 1.7, '#3d7bff'); } // posts + the blue lamps
  PL(acc, 'police', M, 8, 2, 0, 4.75, D / 2 + 0.03);                                                 // POLICE
  B(acc, 'solid', M, 6, 0.3, 2.2, 0, 0.15, D / 2 + 1.1, '#b8bcc2');                                  // the step
  push(acc, 'solid', new THREE.CylinderGeometry(0.06, 0.08, 8, 8), '#c9ced6', M, W / 2 - 1, 4, D / 2 + 2.5); // flagpole + flag
  B(acc, 'solid', M, 0.02, 1.0, 1.6, W / 2 - 1, 7.4, D / 2 + 3.3, '#1f5fa8');
}
// The drop-off bay in front of a police station: painted blue with a white border and POLICE DROP-OFF on it, a blue light on a post.
// Frame: centred on the origin, flat on the ground, the long side along X.
export function policeBay(acc, M, w = 8, d = 5) {
  B(acc, 'glow', M, w, 0.03, d, 0, 0.03, 0, '#1d3f8f');
  for (const [bw, bd, x, z] of [[w, 0.25, 0, d / 2], [w, 0.25, 0, -d / 2], [0.25, d, w / 2, 0], [0.25, d, -w / 2, 0]]) B(acc, 'glow', M, bw, 0.04, bd, x, 0.035, z, '#f4f4f4');
  PL(acc, 'policeBay', M, w * 0.8, d * 0.8, 0, 0.06, 0, 0, -Math.PI / 2);
  push(acc, 'solid', new THREE.CylinderGeometry(0.07, 0.07, 3, 8), '#3a3f48', M, w / 2 + 0.6, 1.5, -d / 2);
  B(acc, 'glow', M, 0.4, 0.4, 0.4, w / 2 + 0.6, 3.15, -d / 2, '#3d7bff'); PL(acc, 'police', M, 1.6, 0.4, w / 2 + 0.6, 2.6, -d / 2 + 0.06);
}
// ---------- Bougie Outlet Krakow ----------
// a boutique name sign: one cell (0..11) of the bougieShops sheet on a w x h plane, facing +Z
export function bougieSign(acc, M, w, h, x, y, z, ry, idx) {
  const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv, i = ((idx % 12) + 12) % 12, u0 = (i % 2) / 2, v1 = 1 - Math.floor(i / 2) / 6, v0 = v1 - 1 / 6;
  for (let k = 0; k < uv.count; k++) uv.setXY(k, u0 + uv.getX(k) * 0.5, v0 + uv.getY(k) * (v1 - v0));
  push(acc, 'bougieShops', g, '#ffffff', M, x, y, z, 0, ry);
}
// a shop front on a wall: a black awning, the name above it, two brass lamps. Frame: on the wall, +Z out of it, y = the ground
export function bougieFront(acc, M, w, idx) {
  const sw = Math.min(7.5, Math.max(3, w * 0.62));
  B(acc, 'solid', M, sw + 0.4, 1.15, 0.1, 0, 4.5, 0.05, '#17171a'); { const nw = Math.min(sw, 4.2); bougieSign(acc, M, nw, nw / 4, 0, 4.5, 0.11, 0, idx); }
  AW(acc, M, sw, 0.08, 1.2, 0, 3.55, 0.5, idx % 2 ? '#1b1b1f' : '#efe7d4');
  for (const s of [-1, 1]) { B(acc, 'solid', M, 0.08, 0.08, 0.35, s * (sw / 2 + 0.35), 3.3, 0.18, '#b8923f'); B(acc, 'glow', M, 0.22, 0.3, 0.22, s * (sw / 2 + 0.35), 3.1, 0.35, '#ffe3a3'); }
  for (const s of [-1, 1]) B(acc, 'solid', M, 0.7, 0.55, 0.7, s * (sw / 2 - 0.2), 0.28, 0.75, '#2a2a2e'); // planters
  for (const s of [-1, 1]) push(acc, 'solid', new THREE.SphereGeometry(0.42, 8, 6), '#3d6b3a', M, s * (sw / 2 - 0.2), 0.85, 0.75);
}
// the big sign out by the road: a black-and-gold slab on two legs, flags either side. Frame: facing +Z (the road), y = ground
export function bougiePylon(acc, M) {
  for (const s of [-1, 1]) B(acc, 'solid', M, 0.35, 6.2, 0.35, s * 2.3, 3.1, 0, '#17171a');
  B(acc, 'solid', M, 5.4, 2.9, 0.4, 0, 6.6, 0, '#111114'); B(acc, 'solid', M, 5.6, 0.14, 0.5, 0, 8.1, 0, '#c9a54c'); B(acc, 'solid', M, 5.6, 0.14, 0.5, 0, 5.1, 0, '#c9a54c');
  PL(acc, 'bougie', M, 5.0, 2.5, 0, 6.6, 0.21); PL(acc, 'bougie', M, 5.0, 2.5, 0, 6.6, -0.21, Math.PI);
  B(acc, 'solid', M, 6.2, 0.4, 1.4, 0, 0.2, 0, '#d9d2c4'); for (let k = 0; k < 5; k++) push(acc, 'solid', new THREE.SphereGeometry(0.38, 8, 6), k % 2 ? '#e0b4c8' : '#3d6b3a', M, -2.4 + k * 1.2, 0.62, 0.35);
  for (const s of [-1, 1]) { push(acc, 'solid', new THREE.CylinderGeometry(0.06, 0.08, 9, 8), '#d7d9dc', M, s * 4.4, 4.5, 0); B(acc, 'solid', M, 0.03, 1.1, 1.8, s * 4.4, 8.2, 0.9, s > 0 ? '#c9a54c' : '#111114'); }
  B(acc, 'glow', M, 5.2, 0.06, 0.1, 0, 5.0, 0.3, '#ffe3a3');
}
// a stand-alone boutique (when the outlet isn't mapped with buildings): cream walls, glass front, flat roof. Frame: front +Z, y = ground
export function bougieBoutique(acc, M, w, d, idx) {
  const H = 6.2; B(acc, 'solid', M, w, H, d, 0, H / 2, 0, '#efe9dc'); B(acc, 'solid', M, w + 0.3, 0.35, d + 0.3, 0, H + 0.17, 0, '#2d3138');
  B(acc, 'glow', M, w - 1.4, 3.0, 0.05, 0, 1.6, d / 2 + 0.01, '#cfe0ea'); for (let k = 0; k <= 3; k++) B(acc, 'solid', M, 0.1, 3.0, 0.08, -(w - 1.4) / 2 + k * (w - 1.4) / 3, 1.6, d / 2 + 0.04, '#17171a');
  const F = new THREE.Matrix4().makeTranslation(0, 0, d / 2).premultiply(M); bougieFront(acc, F, w, idx);
}
// paving for the outlet's square / walks: pale stone with darker bands, lamps and benches round the edge. Frame: centred, y = ground
export function bougieGround(acc, M, w, d) {
  B(acc, 'solid', M, w, 0.08, d, 0, 0.04, 0, '#ddd6c8');
  for (let k = -Math.floor(w / 6); k <= Math.floor(w / 6); k++) B(acc, 'solid', M, 0.25, 0.085, d, k * 6, 0.045, 0, '#c4bcac');
  if (d > 10) for (const [x, z] of [[-w / 2 + 2, -d / 2 + 2], [w / 2 - 2, -d / 2 + 2], [-w / 2 + 2, d / 2 - 2], [w / 2 - 2, d / 2 - 2], [0, 0]]) {
    push(acc, 'solid', new THREE.CylinderGeometry(0.07, 0.09, 4, 8), '#17171a', M, x, 2, z); B(acc, 'glow', M, 0.34, 0.45, 0.34, x, 4.1, z, '#ffe3a3');
    if (x) B(acc, 'solid', M, 1.8, 0.45, 0.6, x * 0.82, 0.25, z * 0.82, '#5a4632');
  }
  if (d > 10) { push(acc, 'solid', new THREE.CylinderGeometry(2.2, 2.4, 0.6, 20), '#cfc8b8', M, 0, 0.3, 4); push(acc, 'glow', new THREE.CylinderGeometry(1.9, 1.9, 0.05, 20), '#7fc6e8', M, 0, 0.58, 4); } // a fountain
}
// The Store32 front doors, so you can see where to walk in: lit glass double doors in a navy frame, an orange canopy with the sign,
// a mat and two bollards. Frame: the doors stand at z = 0 facing +Z, centred on x = 0, ground at y = 0.
export function store32Entrance(acc, M) {
  const NAVY = '#14305f', ORG = '#ff8a1f';
  B(acc, 'solid', M, 3.4, 3.3, 0.35, 0, 1.65, -0.05, NAVY);                         // the frame around the doors
  B(acc, 'glow', M, 1.2, 2.5, 0.05, -0.62, 1.27, 0.15, '#d9efff'); B(acc, 'glow', M, 1.2, 2.5, 0.05, 0.62, 1.27, 0.15, '#d9efff'); // lit glass doors
  B(acc, 'solid', M, 0.06, 2.55, 0.08, 0, 1.27, 0.17, '#c9ced6'); for (const x of [-0.12, 0.12]) B(acc, 'solid', M, 0.04, 0.5, 0.06, x, 1.15, 0.22, '#e8e8e8'); // middle bar + handles
  B(acc, 'solid', M, 2.6, 0.06, 0.06, 0, 2.55, 0.17, '#c9ced6');
  B(acc, 'solid', M, 4.2, 0.22, 2.2, 0, 3.45, 1.0, ORG); B(acc, 'glow', M, 3.9, 0.04, 1.9, 0, 3.33, 1.0, '#fff1c9'); // canopy, lit underneath
  PL(acc, 'store32', M, 3.2, 0.8, 0, 3.95, 0.12);                                   // the sign over the doors
  B(acc, 'solid', M, 2.6, 0.02, 1.4, 0, 0.01, 0.9, '#2b2f36');                       // the mat
  for (const x of [-1.9, 1.9]) { push(acc, 'solid', new THREE.CylinderGeometry(0.12, 0.12, 0.9, 10), '#ffcc33', M, x, 0.45, 1.5); }
}
// Inside a Store32: a room of its own (you step through the front doors into it, like a Båbka). Frame: floor at y = 0, front wall at
// z = D/2 facing +Z, the doors at x = DOOR_X. Nine grocery aisles, five checkout lanes along the front, a cash machine by the lanes,
// fridges along the back. Returns { walls, till: [[x, z] x5], clerk: [[x, z] x5], door, atm: [x, z, yaw], w, d, h }.
export function store32Room(acc, M, W = 36, D = 26, H = 5) {
  const NAVY = '#14305f', ORG = '#ff8a1f', walls = [], T = 0.25, fz = D / 2, bz = -D / 2, DX = -W / 2 + 4;
  B(acc, 'solid', M, W + 2 * T, 0.2, D + 2 * T, 0, -0.1, 0, '#e8e4dc');                                  // floor
  for (let i = -6; i <= 6; i++) B(acc, 'solid', M, 0.04, 0.005, D, i * W / 13, 0.002, 0, '#d4cfc5');     // tile lines
  B(acc, 'glow', M, W + 2 * T, 0.2, D + 2 * T, 0, H + 0.1, 0, '#bdb9b1');                                // ceiling (lit by the strip lights)
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) B(acc, 'glow', M, 3.2, 0.05, 0.4, -W / 2 + 3 + i * (W - 6) / 5, H - 0.03, bz + 3 + j * (D - 6) / 3, '#fffaf0');
  B(acc, 'solid', M, W + 2 * T, H, T, 0, H / 2, bz - T / 2, '#e9e4da'); B(acc, 'solid', M, T, H, D, -W / 2 - T / 2, H / 2, 0, '#e9e4da'); B(acc, 'solid', M, T, H, D, W / 2 + T / 2, H / 2, 0, '#e9e4da');
  B(acc, 'solid', M, W, 0.9, 0.06, 0, H - 0.6, bz + 0.04, NAVY); B(acc, 'solid', M, W, 0.12, 0.07, 0, H - 1.1, bz + 0.05, ORG); // navy and orange band
  // the front: big windows bright with the car park, and the glass doors
  const dw = 2.2; B(acc, 'solid', M, (DX - dw / 2) + W / 2, H, T, (-W / 2 + DX - dw / 2) / 2, H / 2, fz + T / 2, NAVY); B(acc, 'solid', M, W / 2 - (DX + dw / 2), H, T, (W / 2 + DX + dw / 2) / 2, H / 2, fz + T / 2, NAVY);
  for (let k = 0; k < 7; k++) { const x = DX + 3.2 + k * 4.0; if (x + 1.6 > W / 2 - 0.5) break; B(acc, 'glow', M, 3.4, 2.4, 0.03, x + 1.0, 1.6, fz - 0.01, '#e3edf5'); }
  B(acc, 'glow', M, dw - 0.2, 2.6, 0.03, DX, 1.32, fz - 0.01, '#eef4fa'); B(acc, 'solid', M, 0.06, 2.7, 0.08, DX, 1.35, fz - 0.03, '#c9c9c9');
  // fridges along the back wall (dairy, drinks, frozen)
  B(acc, 'solid', M, W - 2, 2.3, 0.9, 0, 1.15, bz + 0.45, '#dde2e7'); walls.push([0, bz + 0.45, W - 2, 0.9]);
  for (let k = 0; k < 11; k++) B(acc, 'glow', M, (W - 3) / 11 - 0.15, 1.9, 0.03, -W / 2 + 1.5 + (k + 0.5) * (W - 3) / 11, 1.2, bz + 0.92, k % 3 === 0 ? '#e6f6ff' : k % 3 === 1 ? '#fff6e0' : '#dff7ec');
  // nine aisles between ten rows of shelving
  const pal = ['#d62828', '#f77f00', '#fcbf49', '#2a9d8f', '#1f5fa8', '#7bc043', '#8e44ad', '#f4f1ea', '#e76f51', '#264653'], z0 = bz + 2.6, z1 = 3.2, L = z1 - z0, zc = (z0 + z1) / 2;
  for (let k = 0; k < 10; k++) {
    const x = -W / 2 + 1.0 + k * (W - 2) / 9, gw = k === 0 || k === 9 ? 0.6 : 1.1, gx = k === 0 ? x - 0.25 : k === 9 ? x + 0.25 : x;
    B(acc, 'solid', M, gw, 2.0, L, gx, 1.0, zc, '#c9c3b8'); walls.push([gx, zc, gw, L]);
    B(acc, 'solid', M, gw + 0.06, 0.06, L + 0.06, gx, 2.03, zc, '#9d978c');
    for (const sd of k === 0 ? [1] : k === 9 ? [-1] : [-1, 1]) for (let r = 0; r < 4; r++) for (let q = 0; q < Math.floor(L / 0.55); q++)
      B(acc, 'solid', M, 0.22, 0.32, 0.42, gx + sd * (gw / 2 + 0.08), 0.3 + r * 0.45, z0 + 0.3 + q * 0.55, pal[(k * 3 + r * 5 + q) % pal.length]);
    if (k < 9) { const ax = x + (W - 2) / 18; B(acc, 'solid', M, 0.03, 0.9, 0.03, ax, H - 0.45, zc, '#555'); B(acc, 'glow', M, 1.6, 0.55, 0.06, ax, H - 1.1, zc, k % 2 ? '#ffe4c4' : '#dfe9ff'); B(acc, 'solid', M, 1.7, 0.65, 0.04, ax, H - 1.1, zc - 0.05, NAVY); }
  }
  // five checkout lanes along the front (counter + belt, the till, a lane light), the cashier on the right of each
  const till = [], clerk = [];
  for (let i = 0; i < 5; i++) {
    const x = -W / 2 + 13 + i * 4.2, z = fz - 5.0;
    B(acc, 'solid', M, 0.9, 0.95, 3.2, x, 0.475, z, NAVY); B(acc, 'solid', M, 0.7, 0.04, 2.4, x, 0.97, z - 0.3, '#22262d'); walls.push([x, z, 0.9, 3.2]);
    B(acc, 'solid', M, 0.38, 0.3, 0.32, x, 1.12, z + 1.1, '#2a2d35'); B(acc, 'glow', M, 0.3, 0.16, 0.02, x - 0.17, 1.24, z + 1.1, '#9fe3ff');
    B(acc, 'solid', M, 0.08, 2.2, 0.08, x + 0.35, 1.1, z + 1.55, '#555'); B(acc, 'glow', M, 0.5, 0.4, 0.1, x + 0.35, 2.35, z + 1.55, i % 2 ? '#ffd27a' : '#9fffd2');
    B(acc, 'solid', M, 0.5, 1.4, 0.4, x - 0.85, 0.7, z + 1.4, '#e9e4da'); for (let r = 0; r < 3; r++) B(acc, 'solid', M, 0.44, 0.08, 0.3, x - 0.85, 0.5 + r * 0.4, z + 1.62, pal[(i + r) % pal.length]); // the candy rack
    till.push([x - 0.95, z + 0.4]); clerk.push([x + 0.95, z + 0.6]);
  }
  // the cash machine, by the lanes, against the front wall
  const ax = -W / 2 + 8.2, az = fz - 0.35;
  { const A = M.clone().multiply(new THREE.Matrix4().makeTranslation(ax, 0, az)).multiply(new THREE.Matrix4().makeRotationY(Math.PI)); atmModel(acc, A); walls.push([ax, az, 0.8, 0.6]); }
  // carts by the door
  for (let i = 0; i < 4; i++) B(acc, 'solid', M, 0.75, 0.9, 1.1, -W / 2 + 1.2, 0.5, fz - 1.4 - i * 0.45, '#aab2bd');
  walls.push([-W / 2 + 1.2, fz - 2.1, 0.8, 2.4]);
  PL(acc, 'store32', M, 8, 2, 0, H - 1.0, bz + 0.12);
  return { walls, till, clerk, door: [DX, fz - 0.8], atm: [ax, az, Math.PI], w: W, d: D, h: H, dx: DX };
}
// Store32 supermarket. Local frame: front faces +Z, footprint W (x) by D (z), ground at y=0. `full` false = the walls are already drawn, add only signs.
export function supermarket(acc, M, W = 56, D = 38, full = true, roofY = 8) {
  const H = 7.5, NAVY = '#14305f', ORG = '#ff8a1f', tw = Math.min(Math.max(W * 0.26, 8), 16), tx = -W / 2 + tw / 2 + Math.min(W * 0.1, 6), sw = tw - 1.4;
  if (full) {
    B(acc, 'solid', M, W, H, D, 0, H / 2, 0, '#ece7dc');                              // walls
    B(acc, 'solid', M, W + 0.1, 0.9, D + 0.1, 0, 0.45, 0, '#4a5568');                  // base
    B(acc, 'solid', M, W + 0.8, 1.0, D + 0.8, 0, H + 0.5, 0, NAVY);                     // parapet band
    B(acc, 'solid', M, W + 0.9, 0.22, D + 0.9, 0, H + 1.05, 0, ORG);                    // orange trim
    B(acc, 'solid', M, W - 0.6, 0.3, D - 0.6, 0, H + 0.95, 0, '#8d8a86');               // roof
    for (const [a, b, c] of [[0.25, 0.2, 5], [-0.05, -0.15, 4], [0.38, -0.2, 3.4]]) B(acc, 'solid', M, c, 1.5, c * 0.8, W * a, H + 1.9, D * b, '#9aa0a8'); // rooftop units
    B(acc, 'solid', M, W * 0.5, 2.6, 0.12, W * 0.18, 2.3, D / 2 + 0.04, '#1c2733');      // shop-front windows
    for (let k = -4; k <= 4; k++) B(acc, 'solid', M, 0.14, 2.7, 0.16, W * 0.18 + k * W * 0.055, 2.3, D / 2 + 0.06, '#d9d6d0');
    B(acc, 'solid', M, W * 0.58, 0.25, 2.6, W * 0.18, 4.2, D / 2 + 1.3, ORG);           // canopy over the sidewalk
    B(acc, 'solid', M, tw, H + 3.6, 3.4, tx, (H + 3.6) / 2, D / 2 + 1.7, NAVY);          // entrance tower
    B(acc, 'solid', M, tw + 0.5, 0.35, 3.8, tx, H + 3.75, D / 2 + 1.7, ORG);
    B(acc, 'solid', M, tw - 1.6, 3.4, 0.14, tx, 1.9, D / 2 + 3.45, '#1c2733');           // glass doors
    B(acc, 'solid', M, 0.14, 3.4, 0.18, tx, 1.9, D / 2 + 3.5, '#d9d6d0');
    B(acc, 'glow', M, tw - 2.2, 0.3, 0.1, tx, 3.8, D / 2 + 3.5, '#fff1c9');
    PL(acc, 'store32', M, sw, sw / 4, tx, H + 1.2, D / 2 + 3.43);                        // sign on the tower
    PL(acc, 'store32', M, Math.min(D * 0.5, 14), Math.min(D * 0.5, 14) / 4, -W / 2 - 0.45, H - 0.8, D * 0.2, -Math.PI / 2); // side signs
    PL(acc, 'store32', M, Math.min(D * 0.5, 14), Math.min(D * 0.5, 14) / 4, W / 2 + 0.45, H - 0.8, D * 0.2, Math.PI / 2);
    for (const k of [0, 1]) { const x = tx + tw / 2 + 2.2 + k * 2.4; for (let i = 0; i < 4; i++) B(acc, 'solid', M, 0.9, 0.9, 1.3, x, 0.55 + i * 0.02, D / 2 + 2.6 + i * 0.5, '#aab2bd'); } // shopping carts
  } else {
    const sh = Math.min(D * 0.6, 16) / 4; B(acc, 'solid', M, sh * 4 + 0.6, sh + 0.5, 0.5, 0, roofY + sh / 2 + 0.3, D / 2 - 0.4, NAVY); PL(acc, 'store32', M, sh * 4, sh, 0, roofY + sh / 2 + 0.3, D / 2 - 0.12);
  }
  // pylon sign at the front corner, near the road
  const px = W / 2 + 2.5, pz = D / 2 + 3.5;
  push(acc, 'solid', new THREE.CylinderGeometry(0.25, 0.3, 10, 8), '#9aa0a8', M, px, 5, pz);
  B(acc, 'solid', M, 4.4, 4.4, 0.6, px, 11.5, pz, NAVY);
  PL(acc, 'store32Sq', M, 4.0, 4.0, px, 11.5, pz + 0.31); PL(acc, 'store32Sq', M, 4.0, 4.0, px, 11.5, pz - 0.31, Math.PI);
}
// the right building for a brand kind
export function brandBuilding(acc, M, kind, W, D, full, roofY) { if (kind === 'repair') return repairShop(acc, M, W, D, full, roofY); if (kind === 'blicks') return blicksStore(acc, M, W, D); return kind === 'store32' ? supermarket(acc, M, W, D, full, roofY) : restaurant(acc, M, kind, W, D, full, roofY); }
export const wicdonalds = (acc, M, W, D, full, roofY) => restaurant(acc, M, 'wic', W, D, full, roofY);

// Gas station. Local frame: front (road side) faces +Z. Canopy is centered at the origin.
export function gasStation(acc, M, withShop = true) {
  const cw = 15, cd = 9.5, ch = 5.0;
  B(acc, 'solid', M, cw + 6, 0.6, cd + 8, 0, -0.22, 0, '#b9b6ae');               // concrete apron
  B(acc, 'solid', M, cw, 0.7, cd, 0, ch + 0.35, 0, '#f4f4f2');                    // canopy slab
  B(acc, 'solid', M, cw + 0.2, 0.18, cd + 0.2, 0, ch + 0.78, 0, '#ffd23f');
  PL(acc, 'glow', M, cw - 0.6, cd - 0.6, 0, ch - 0.02, 0, 0, Math.PI / 2);        // lit underside
  PL(acc, 'gas', M, cw - 0.4, 0.62, 0, ch + 0.36, cd / 2 + 0.02);                 // fascia signs
  PL(acc, 'gas', M, cw - 0.4, 0.62, 0, ch + 0.36, -cd / 2 - 0.02, Math.PI);
  for (const ix of [-3.6, 3.6]) {
    B(acc, 'solid', M, 1.4, 0.3, 6, ix, 0.15, 0, '#d9d6cf');                      // island
    for (const iz of [-2.6, 2.6]) B(acc, 'solid', M, 0.32, 0.32, 0.32, ix, 0.4, iz, '#ffd23f'); // bollards
    B(acc, 'solid', M, 0.45, ch, 0.45, ix, ch / 2, 0, '#e8e8e6');                  // column
    for (const pz of [-1.6, 1.6]) {
      B(acc, 'solid', M, 0.9, 1.75, 0.55, ix, 1.17, pz, '#f8f8f6');               // pump
      B(acc, 'solid', M, 0.92, 0.25, 0.57, ix, 2.0, pz, '#12704a');
      B(acc, 'glow', M, 0.5, 0.32, 0.58, ix, 1.55, pz, '#9fe8ff');                // screen
      B(acc, 'solid', M, 0.08, 0.6, 0.08, ix + 0.5, 1.0, pz, '#1d2029');          // nozzle
    }
  }
  const walls = [];
  if (withShop) {
    // the mini-mart: hollow, so you can walk in through the door (on foot). Walls, shelves, coolers and the till counter are
    // solid (walls lists them as [x, z, w, d] in this frame for the collision cells). Front faces +Z, towards the pumps.
    const sz = -cd / 2 - 7, W2 = 6.5, fz = sz + 3.25, bz = sz - 3.25, H = 3.8, T = 0.25, dx0 = 1.75, dx1 = 3.25; // door from x 1.75 to 3.25
    const wall = (w, d, x, z, h = H, y = h / 2, col = '#e9e4d8') => { B(acc, 'solid', M, w, h, d, x, y, z, col); walls.push([x, z, w, d]); };
    B(acc, 'solid', M, 13 - 0.2, 0.06, 6.5 - 0.2, 0, 0.03, sz, '#d8d4cc');                 // tiled floor
    for (let i = -6; i <= 6; i += 1.5) B(acc, 'solid', M, 0.04, 0.065, 6.3, i, 0.035, sz, '#bdb8ae');
    wall(13, T, 0, bz + T / 2);                                                            // back
    wall(T, 6.5, -W2 + T / 2, sz); wall(T, 6.5, W2 - T / 2, sz);                           // sides
    wall(dx0 + W2, T, (-W2 + dx0) / 2, fz - T / 2); wall(W2 - dx1, T, (W2 + dx1) / 2, fz - T / 2); // front, either side of the door
    B(acc, 'solid', M, dx1 - dx0, H - 2.35, T, (dx0 + dx1) / 2, 2.35 + (H - 2.35) / 2, fz - T / 2, '#e9e4d8'); // over the door
    B(acc, 'solid', M, 13.3, 0.6, 6.8, 0, 4.0, sz, '#12704a');                              // roof + fascia (its underside is the ceiling)
    B(acc, 'solid', M, 7.6, 1.9, 0.06, -2.4, 1.55, fz + 0.01, '#22323f');                   // shop window
    B(acc, 'solid', M, 2.0, 1.9, 0.06, 4.85, 1.55, fz + 0.01, '#22323f');
    B(acc, 'solid', M, 0.1, 2.35, 0.1, dx0, 1.17, fz + 0.03, '#33414e'); B(acc, 'solid', M, 0.1, 2.35, 0.1, dx1, 1.17, fz + 0.03, '#33414e'); // door frame
    PL(acc, 'mart', M, 6, 0.75, 0, 3.05, fz + 0.02);
    B(acc, 'solid', M, 1.4, 1.0, 0.8, -5.6, 0.5, fz + 0.45, '#5b8fd1');                    // ice chest outside
    PL(acc, 'glow', M, 10.5, 4.2, 0, 3.66, sz, 0, Math.PI / 2);                             // ceiling lights
    // inside: three aisles of shelves, drinks coolers on the back wall, the till counter by the door
    const goods = ['#d23a2f', '#f2c21b', '#2f6fd1', '#3fa34d', '#e07a2a', '#8a4ab0'];
    for (const [k, ax] of [-4.6, -2.7, -0.8].entries()) {
      B(acc, 'solid', M, 0.7, 1.55, 3.0, ax, 0.78, sz - 0.3, '#c9c4ba'); walls.push([ax, sz - 0.3, 0.7, 3.0]);
      for (let r = 0; r < 3; r++) for (const sd of [-1, 1]) B(acc, 'solid', M, 0.08, 0.22, 2.8, ax + sd * 0.36, 0.42 + r * 0.45, sz - 0.3, goods[(k * 3 + r + (sd > 0 ? 2 : 0)) % goods.length]);
    }
    B(acc, 'solid', M, 6.2, 2.2, 0.75, -3.0, 1.1, bz + T + 0.38, '#cfd6dc'); walls.push([-3.0, bz + T + 0.38, 6.2, 0.75]); // coolers
    B(acc, 'glow', M, 5.9, 1.7, 0.05, -3.0, 1.15, bz + T + 0.77, '#bfefff');
    for (let i = 0; i < 6; i++) B(acc, 'solid', M, 0.05, 1.75, 0.07, -5.9 + i * 1.18, 1.15, bz + T + 0.79, '#8a959e');
    B(acc, 'solid', M, 0.75, 1.05, 3.2, 3.9, 0.53, sz - 0.2, '#7a4a2a'); walls.push([3.9, sz - 0.2, 0.75, 3.2]);           // counter
    B(acc, 'solid', M, 0.82, 0.06, 3.3, 3.9, 1.08, sz - 0.2, '#e8e2d4');
    B(acc, 'solid', M, 0.45, 0.28, 0.4, 3.85, 1.25, sz + 0.6, '#1d2029'); B(acc, 'glow', M, 0.36, 0.2, 0.02, 3.62, 1.36, sz + 0.6, '#7dffb0', -Math.PI / 2); // till
    B(acc, 'solid', M, 0.35, 1.9, 2.6, W2 - 0.45, 0.95, sz - 0.2, '#3a3f4a'); B(acc, 'solid', M, 0.3, 1.5, 2.4, W2 - 0.47, 1.0, sz - 0.2, '#e0b030'); // cigarettes / lottery wall behind
    walls.push([W2 - 0.45, sz - 0.2, 0.35, 2.6]);
  }
  // price sign by the road
  const px = cw / 2 + 2.5, pz = cd / 2 + 3;
  B(acc, 'solid', M, 0.3, 4.5, 0.3, px, 2.25, pz, '#9aa0a8');
  B(acc, 'solid', M, 2.6, 2.6, 0.4, px, 5.6, pz, '#0e5a3b');
  PL(acc, 'price', M, 2.4, 2.4, px, 5.6, pz + 0.21); PL(acc, 'price', M, 2.4, 2.4, px, 5.6, pz - 0.21, Math.PI);
  // shop: the room inside (for the camera and robbing the till: you stand at tillX..; the cashier stands behind at clerk)
  return { shop: withShop ? { x: 0, z: -cd / 2 - 7, w: 13, d: 6.5, h: 3.6, door: [2.5, -cd / 2 - 3.75], till: [3.0, -cd / 2 - 7 + 0.4], clerk: [4.75, -cd / 2 - 7 + 0.2] } : null, walls };
}

// Mechanic's workshop. Local frame: front faces +Z (towards the road), footprint W (x) by D (z), ground at y=0.
// Block building with roll-up bay doors, a blue fascia, tyre stacks and a two-sided "REPAIR SHOP" billboard with wrenches on the roof.
export function repairShop(acc, M, W = 18, D = 12, full = true, roofY = 5) {
  W = Math.max(10, Math.min(60, W)); D = Math.max(8, Math.min(40, D)); const H = Math.max(5, Math.min(9, roofY || 5)), F = D / 2;
  if (full) {
    B(acc, 'solid', M, W, H, D, 0, H / 2, 0, '#d8d3c6');                               // block walls
    B(acc, 'solid', M, W + 0.3, 0.35, D + 0.3, 0, H + 0.17, 0, '#5b5f66');             // roof edge
    B(acc, 'solid', M, W - 0.6, 0.12, D - 0.6, 0, H + 0.36, 0, '#8d9096');             // roof
    B(acc, 'solid', M, W + 0.06, 0.5, D + 0.06, 0, 0.25, 0, '#9b958a');                // plinth
  }
  // roll-up bay doors along the front, office with glass door at one end
  const bays = Math.max(1, Math.min(5, Math.floor((W - 4) / 4.4))), bw = 3.3, bh = Math.min(3.6, H - 1.2), span = bays * 4.4, x0 = -W / 2 + 1.2 + (W - 4 - span) / 2;
  for (let i = 0; i < bays; i++) {
    const cx = x0 + 2.2 + i * 4.4;
    B(acc, 'solid', M, bw + 0.36, bh + 0.2, 0.16, cx, (bh + 0.2) / 2, F + 0.06, '#33363b');           // frame
    B(acc, 'solid', M, bw, bh, 0.1, cx, bh / 2, F + 0.14, i % 2 ? '#c8ccd1' : '#d4d8dc');               // door
    for (let k = 1; k < 9; k++) B(acc, 'solid', M, bw, 0.05, 0.03, cx, (bh / 9) * k, F + 0.2, '#9fa5ab'); // slats
    B(acc, 'glow', M, bw - 0.4, 0.06, 0.03, cx, bh * 0.62, F + 0.21, '#bfe3ff');                       // window strip in the door
  }
  const ox = W / 2 - 1.6;
  B(acc, 'solid', M, 1.2, 2.3, 0.1, ox, 1.15, F + 0.1, '#2e4a5f'); B(acc, 'glow', M, 1.0, 1.0, 0.03, ox, 1.6, F + 0.17, '#ffe8b0'); // office door
  // fascia band across the top of the front
  B(acc, 'solid', M, W + 0.2, 0.85, 0.3, 0, H - 0.45, F + 0.16, '#123f8c'); B(acc, 'solid', M, W + 0.2, 0.16, 0.32, 0, H - 0.95, F + 0.17, '#ffd23f');
  // rooftop billboard: two posts, a frame, the sign on both faces (lit by its own colours, so it reads at night too)
  const sw = Math.min(W - 1, 11), sh = sw / 4, sy = H + 0.5 + 1.1 + sh / 2, sz = F - 1.4;
  for (const sx of [-sw * 0.35, sw * 0.35]) B(acc, 'solid', M, 0.22, sy - H, 0.22, sx, H + (sy - H) / 2, sz - 0.12, '#3a3d42');
  B(acc, 'solid', M, sw + 0.3, sh + 0.3, 0.18, 0, sy, sz - 0.12, '#1d2026');
  PL(acc, 'repair', M, sw, sh, 0, sy, sz - 0.02); PL(acc, 'repair', M, sw, sh, 0, sy, sz - 0.22, Math.PI);
  for (const sx of [-sw / 2 + 0.6, 0, sw / 2 - 0.6]) B(acc, 'glow', M, 0.5, 0.12, 0.3, sx, sy + sh / 2 + 0.2, sz + 0.1, '#fff2c4'); // sign lamps
  // tyre stack, oil drums and a tool chest by the front corner
  for (let k = 0; k < 4; k++) push(acc, 'solid', new THREE.TorusGeometry(0.34, 0.14, 6, 12), '#1b1c1e', M, -W / 2 - 0.6, 0.14 + k * 0.29, F + 1.1, Math.PI / 2, 0, 0);
  for (let k = 0; k < 3; k++) push(acc, 'solid', new THREE.TorusGeometry(0.34, 0.14, 6, 12), '#1b1c1e', M, -W / 2 - 1.55, 0.14 + k * 0.29, F + 0.4, Math.PI / 2, 0, 0);
  for (const [dx, c] of [[0, '#c62828'], [0.7, '#1f6fb2']]) push(acc, 'solid', new THREE.CylinderGeometry(0.29, 0.29, 0.9, 10), c, M, W / 2 + 0.6 + dx, 0.45, F + 0.8);
  B(acc, 'solid', M, 0.9, 1.0, 0.5, W / 2 - 3.6, 0.5, F + 0.6, '#b3261e');
}

// Blick's Shooting Goods: a big-box store you can drive into. Local frame: front faces +Z, ground at y=0.
// Returns its layout (size, door, wall and rack rectangles) so the world can give it matching colliders.
export const BLICKS_DOOR = 10;
export function blicksLayout(W, D) {
  W = Math.max(34, Math.min(70, W)); D = Math.max(28, Math.min(55, D));
  const T = 0.5, dw = BLICKS_DOOR, walls = [[0, -D / 2 + T / 2, W, T], [-W / 2 + T / 2, 0, T, D], [W / 2 - T / 2, 0, T, D], [-(W / 2 + dw / 2) / 2, D / 2 - T / 2, W / 2 - dw / 2, T], [(W / 2 + dw / 2) / 2, D / 2 - T / 2, W / 2 - dw / 2, T]];
  const racks = []; for (const sd of [-1, 1]) for (let x = 9; x < W / 2 - 3; x += 6) racks.push([sd * x, -2, 1.2, D - 16]);
  const counter = [0, -D / 2 + 4.5, 9, 1.4];
  return { W, D, H: 9, walls, racks, counter, shop: [0, 0, BLICKS_DOOR - 1, D - 10] }; // shop = the drive lane where the menu opens
}
export function blicksStore(acc, M, W0 = 50, D0 = 40) {
  const L = blicksLayout(W0, D0), { W, D, H } = L, F = D / 2, dw = BLICKS_DOOR, dh = 5.6;
  const wall = '#3a3c40', trim = '#ff5a1f';
  for (const [x, z, w, d] of L.walls) B(acc, 'solid', M, w, H, d, x, H / 2, z, wall);
  B(acc, 'solid', M, dw, H - dh, 0.5, 0, dh + (H - dh) / 2, F - 0.25, wall);           // over the door
  B(acc, 'solid', M, W + 0.4, 0.45, D + 0.4, 0, H + 0.22, 0, '#26272b');                // roof
  B(acc, 'solid', M, W - 1, 0.1, D - 1, 0, 0.05, 0, '#b8b3a7');                          // polished concrete floor
  for (let x = -dw / 2 + 0.6; x < dw / 2; x += 2.2) B(acc, 'solid', M, 0.25, 0.02, D - 4, x + 0.5, 0.11, 0, '#d8d2c2');   // lane markings
  // orange entrance portal + storefront glass either side of the door
  B(acc, 'solid', M, dw + 1.2, 0.7, 0.8, 0, dh + 0.35, F + 0.15, trim); for (const sx of [-1, 1]) B(acc, 'solid', M, 0.6, dh, 0.8, sx * (dw / 2 + 0.3), dh / 2, F + 0.15, trim);
  for (const sx of [-1, 1]) for (let x = dw / 2 + 2.5; x < W / 2 - 2; x += 4.2) B(acc, 'glow', M, 3.6, 3.2, 0.06, sx * x, 2.1, F + 0.03, '#2a3a48');
  // the big sign over the entrance (front) + a pylon by the road
  const sw = Math.min(W * 0.62, 30), sh = sw / 6; PL(acc, 'blicks', M, sw, sh, 0, H - sh / 2 - 0.3, F + 0.06);
  B(acc, 'solid', M, 0.5, 7, 0.5, W / 2 + 3, 3.5, F + 4, '#26272b'); PL(acc, 'blicksSq', M, 3.4, 3.4, W / 2 + 3, 7.4, F + 4.27); PL(acc, 'blicksSq', M, 3.4, 3.4, W / 2 + 3, 7.4, F + 3.73, Math.PI);
  // inside: ceiling light panels, racks of gear, wall displays, the counter at the back
  for (let x = -W / 2 + 5; x < W / 2 - 3; x += 7) for (let z = -F + 5; z < F - 3; z += 7) B(acc, 'glow', M, 3, 0.08, 1.2, x, H - 0.3, z, '#fff4dc');
  for (const [x, z, w, d] of L.racks) {
    B(acc, 'solid', M, w, 2.4, d, x, 1.2, z, '#5a5d62');
    for (let y = 0.6; y < 2.4; y += 0.6) B(acc, 'solid', M, w + 0.1, 0.06, d, x, y, z, '#8e9196');
    for (let k = -d / 2 + 1; k < d / 2 - 1; k += 1.6) B(acc, 'solid', M, w + 0.12, 0.3, 0.9, x, 1.0 + ((k * 7) % 3) * 0.55, z + k, ['#4a5240', '#2b2f35', '#ff5a1f', '#7a6a50'][Math.abs(Math.round(k)) % 4]);
  }
  for (let z = -F + 6; z < F - 4; z += 3.2) for (const sx of [-1, 1]) { B(acc, 'solid', M, 0.1, 2.2, 2.6, sx * (W / 2 - 0.6), 3.2, z, '#24262a'); B(acc, 'solid', M, 0.14, 0.2, 2.1, sx * (W / 2 - 0.66), 3.4, z, '#9aa3ab'); B(acc, 'solid', M, 0.14, 0.32, 0.5, sx * (W / 2 - 0.66), 3.2, z - 0.5, '#2b2f35'); }
  const [cx, cz, cw, cd] = L.counter; B(acc, 'solid', M, cw, 1.1, cd, cx, 0.55, cz, '#2b2d31'); B(acc, 'solid', M, cw + 0.2, 0.08, cd + 0.2, cx, 1.14, cz, trim);
  PL(acc, 'blicks', M, 9, 1.5, 0, 4.2, -F + 0.3);
}
