import * as THREE from 'three';

// 3D dogs: a little procedural dog (body, chest, neck, head and muzzle, ears, four two-part legs, a tail and a collar) in a dozen
// breeds and sizes. step(dt, speed) walks it: legs in diagonal pairs, the head nodding, the tail wagging (faster when it's happy).
// Shared geometry and materials (by colour), so a street full of them stays cheap.
export const BREEDS = {
  lab:       { c: '#d9b06a', c2: '#e8c98f', s: 1.0, leg: 1.0, len: 1.0, ear: 'flop', tail: 'straight' },
  blacklab:  { c: '#1d1c1c', c2: '#2a2828', s: 1.0, leg: 1.0, len: 1.0, ear: 'flop', tail: 'straight' },
  choc:      { c: '#5a3725', c2: '#6c4530', s: 1.0, leg: 1.0, len: 1.0, ear: 'flop', tail: 'straight' },
  golden:    { c: '#c98a3e', c2: '#dca863', s: 1.02, leg: 1.0, len: 1.05, ear: 'flop', tail: 'plume' },
  husky:     { c: '#6f747a', c2: '#eeeeec', s: 1.0, leg: 1.0, len: 1.0, ear: 'up', tail: 'curl', mask: true },
  shepherd:  { c: '#7a5028', c2: '#2a221c', s: 1.08, leg: 1.05, len: 1.08, ear: 'up', tail: 'plume', saddle: true },
  dalmatian: { c: '#f2f0ea', c2: '#f2f0ea', s: 1.0, leg: 1.08, len: 1.0, ear: 'flop', tail: 'straight', spots: '#1a1a1a' },
  beagle:    { c: '#b8773a', c2: '#f1ece2', s: 0.72, leg: 0.85, len: 0.95, ear: 'flop', tail: 'up', saddle: true, saddleC: '#2b2420' },
  corgi:     { c: '#cf8a3e', c2: '#f3ede2', s: 0.62, leg: 0.5, len: 1.25, ear: 'up', tail: 'stub' },
  dachshund: { c: '#8a4a26', c2: '#9a5a32', s: 0.55, leg: 0.45, len: 1.55, ear: 'flop', tail: 'straight' },
  pug:       { c: '#d8c09a', c2: '#2a2420', s: 0.5, leg: 0.7, len: 0.8, ear: 'flop', tail: 'curl', flat: true },
  poodle:    { c: '#f1ede4', c2: '#f1ede4', s: 0.8, leg: 1.15, len: 0.85, ear: 'flop', tail: 'up', fluffy: true },
  collie:    { c: '#2a2422', c2: '#f3efe8', s: 0.95, leg: 1.0, len: 1.0, ear: 'flop', tail: 'plume', mask: true },
};
export const BREED_LIST = Object.keys(BREEDS);
const mats = new Map(), geos = new Map();
const mat = c => { let m = mats.get(c); if (!m) { m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 }); mats.set(c, m); } return m; };
const geo = (k, f) => { let g = geos.get(k); if (!g) { g = f(); geos.set(k, g); } return g; };
const sph = (r, a = 14, b = 10) => geo('s' + r + a + b, () => new THREE.SphereGeometry(r, a, b));
const cap = (r, l) => geo('c' + r + l, () => new THREE.CapsuleGeometry(r, l, 4, 10));

export function buildDog(breed = 'lab') {
  const B = BREEDS[breed] || BREEDS.lab, S = 0.62 * B.s, legL = 0.22 * B.leg, bodyL = 0.34 * B.len;
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); // g: on the ground, facing +Z
  const C = mat(B.c), C2 = mat(B.c2), dark = mat('#141210'), add = (m, p = body) => { m.castShadow = true; p.add(m); return m; };
  const hipY = legL * 2;
  // trunk
  const trunk = add(new THREE.Mesh(cap(0.13, bodyL), C)); trunk.rotation.x = Math.PI / 2; trunk.position.set(0, hipY + 0.1, 0); trunk.scale.set(B.fluffy ? 1.15 : 0.92, 1, 1.05);
  const chest = add(new THREE.Mesh(sph(0.15), C)); chest.position.set(0, hipY + 0.1, bodyL * 0.5); chest.scale.set(0.95, 1.05, 1);
  const belly = add(new THREE.Mesh(cap(0.1, bodyL * 0.8), C2)); belly.rotation.x = Math.PI / 2; belly.position.set(0, hipY + 0.04, 0.03); belly.scale.set(0.85, 1, 0.8);
  if (B.saddle) { const s = add(new THREE.Mesh(cap(0.125, bodyL * 0.7), mat(B.saddleC || B.c2))); s.rotation.x = Math.PI / 2; s.position.set(0, hipY + 0.14, -0.02); s.scale.set(0.95, 1, 0.75); }
  if (B.spots) { const sp = mat(B.spots); for (let i = 0; i < 14; i++) { const a = i * 2.4, m = add(new THREE.Mesh(sph(0.03, 6, 4), sp)); m.position.set(Math.cos(a) * 0.115, hipY + 0.1 + Math.sin(a) * 0.1, -bodyL * 0.5 + (i / 13) * bodyL); m.scale.set(1, 1, 0.4); m.lookAt(0, hipY + 0.1, m.position.z); } }
  // neck + head
  const neck = new THREE.Group(); neck.position.set(0, hipY + 0.16, bodyL * 0.55); body.add(neck);
  add(new THREE.Mesh(cap(0.075, 0.14), C), neck).rotation.x = -0.6;
  const collar = add(new THREE.Mesh(geo('collar', () => new THREE.TorusGeometry(0.08, 0.018, 6, 16)), mat('#c0392b')), neck); collar.rotation.x = Math.PI / 2 - 0.6; collar.position.set(0, -0.02, 0.0);
  const head = new THREE.Group(); head.position.set(0, 0.13, 0.08); neck.add(head);
  add(new THREE.Mesh(sph(0.1), C), head).scale.set(0.95, 0.95, 1.05);
  const mz = add(new THREE.Mesh(cap(0.05, B.flat ? 0.01 : 0.08), B.mask ? C2 : B.flat ? mat(B.c2) : C), head); mz.rotation.x = Math.PI / 2; mz.position.set(0, -0.03, B.flat ? 0.08 : 0.12); mz.scale.set(1, 1, 0.9);
  add(new THREE.Mesh(sph(0.022, 8, 6), dark), head).position.set(0, -0.01, B.flat ? 0.13 : 0.2); // nose
  for (const s of [-1, 1]) { add(new THREE.Mesh(sph(0.016, 8, 6), dark), head).position.set(s * 0.045, 0.03, 0.085); } // eyes
  for (const s of [-1, 1]) {
    if (B.ear === 'up') { const e = add(new THREE.Mesh(geo('earUp', () => new THREE.ConeGeometry(0.035, 0.08, 6)), B.mask ? C : C), head); e.position.set(s * 0.055, 0.1, -0.01); e.rotation.z = -s * 0.25; }
    else { const e = add(new THREE.Mesh(sph(0.05, 8, 6), B.saddleC && breed === 'beagle' ? mat('#8a5a2e') : B.flat ? mat(B.c2) : C), head); e.position.set(s * 0.09, -0.005, -0.01); e.scale.set(0.35, 1.05, 0.75); e.rotation.z = s * 0.25; }
  }
  // legs: hip/shoulder pivot -> upper leg -> knee pivot -> lower leg + paw
  const legs = [];
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const hip = new THREE.Group(); hip.position.set(sx * 0.075, hipY + 0.04, sz * bodyL * 0.45); body.add(hip);
    add(new THREE.Mesh(cap(0.04 * (B.fluffy ? 1.2 : 1), legL * 0.8), sz < 0 ? C : C), hip).position.y = -legL * 0.5;
    const knee = new THREE.Group(); knee.position.y = -legL; hip.add(knee);
    add(new THREE.Mesh(cap(0.03, legL * 0.75), B.mask || breed === 'collie' || breed === 'beagle' || breed === 'corgi' ? C2 : C), knee).position.y = -legL * 0.5;
    const paw = add(new THREE.Mesh(sph(0.035, 8, 6), B.mask || breed === 'collie' || breed === 'beagle' || breed === 'corgi' ? C2 : C), knee); paw.position.set(0, -legL + 0.01, 0.015); paw.scale.set(1, 0.6, 1.3);
    legs.push({ hip, knee, ph: (sx * sz > 0 ? 0 : Math.PI) + (sz < 0 ? 0.25 : 0) });
  }
  // tail
  const tail = new THREE.Group(); tail.position.set(0, hipY + 0.16, -bodyL * 0.55); body.add(tail);
  if (B.tail === 'stub') add(new THREE.Mesh(sph(0.04, 8, 6), C), tail);
  else if (B.tail === 'curl') { const t = add(new THREE.Mesh(geo('curl', () => new THREE.TorusGeometry(0.06, 0.025, 6, 10, 4.2)), B.mask ? C2 : C), tail); t.rotation.set(0, Math.PI / 2, 0); t.position.set(0, 0.06, 0.02); }
  else { const t = add(new THREE.Mesh(cap(B.tail === 'plume' ? 0.04 : 0.025, B.tail === 'plume' ? 0.2 : 0.18), B.tail === 'plume' && breed === 'collie' ? C2 : C), tail); t.position.set(0, 0.09, -0.06); t.rotation.x = B.tail === 'up' ? -0.35 : -0.9; }
  g.scale.setScalar(B.s); void S;
  let ph = Math.random() * 6, wag = Math.random() * 6;
  return {
    g, breed, head, tail, legs,
    // walk: speed in m/s (0 = standing); happy wags faster
    step(dt, speed, happy = 0.5) {
      const sp = Math.max(0, speed), amp = Math.min(0.7, sp * 0.45), rate = 3.2 + sp * 3.4 / Math.max(0.5, B.leg * B.s);
      ph += dt * rate * (sp > 0.05 ? 1 : 0); wag += dt * (6 + happy * 10);
      for (const L of legs) { const a = Math.sin(ph + L.ph); L.hip.rotation.x = a * amp; L.knee.rotation.x = Math.max(0, -Math.cos(ph + L.ph)) * amp * 0.9 * (L.hip.position.z < 0 ? 1 : -1); }
      body.position.y = Math.abs(Math.sin(ph)) * 0.012 * Math.min(1, sp);
      head.rotation.x = Math.sin(ph * 2) * 0.05 * Math.min(1, sp); tail.rotation.y = Math.sin(wag) * (0.25 + happy * 0.45);
    },
    dispose() { /* geometry and materials are shared */ },
  };
}
export function randomBreed(r = Math.random) { return BREED_LIST[Math.floor(r() * BREED_LIST.length)]; }
