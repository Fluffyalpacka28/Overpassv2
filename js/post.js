import * as THREE from 'three';

// Post-processing ("Visual filter" in Settings): the scene is drawn into an HDR buffer, then finished in a couple of cheap passes.
//  - bloom: bright things (sun glints, headlights, neon, lava, chrome) glow softly. Dual-filter blur over a mip chain at
//    half resolution and below, so it stays fast on phones.
//  - the game's own tone mapping (as with the filter off), then grading: a gentle contrast curve, richer colour, warm highlights and cool shadows
//  - light sharpening, a faint lens colour fringe toward the corners, a soft vignette and fine film grain (which also hides banding)
//  - god rays: shafts of light from the sun when it's on screen, cut by trees, buildings and hills
// Two looks: 'cinematic' (filmic, warm, subtle) and 'vivid' (punchier colour and glow). Not used in VR.

const LOOKS = {
  cinematic: { bloom: 0.3, thr: 0.76, knee: 0.28, contrast: 1.1, sat: 1.14, warm: 0.028, cool: 0.035, vig: 0.2, grain: 0.028, ca: 0.0016, sharp: 0.32, lift: 0.006 },
  // photo mode extras
  warm: { bloom: 0.38, thr: 0.72, knee: 0.3, contrast: 1.08, sat: 1.06, warm: 0.085, cool: 0.0, vig: 0.26, grain: 0.03, ca: 0.0014, sharp: 0.3, lift: 0.012 },
  noir: { bloom: 0.25, thr: 0.78, knee: 0.3, contrast: 1.28, sat: 0.0, warm: 0.0, cool: 0.0, vig: 0.42, grain: 0.06, ca: 0.0, sharp: 0.45, lift: 0.02 },
  vivid: { bloom: 0.42, thr: 0.7, knee: 0.3, contrast: 1.16, sat: 1.28, warm: 0.02, cool: 0.03, vig: 0.15, grain: 0.018, ca: 0.0012, sharp: 0.4, lift: 0.0 },
  // visual styles (Settings > Visual style). st: 1 cel, 2 comic, 3 sketch, 4 retro pixel, 5 neon, 6 noir ink
  //   line: outline width, ink: how dark/strong outlines are, cedge: extra lines from sharp colour changes, bands: shading steps
  cel: { st: 1, bloom: 0.2, thr: 0.8, knee: 0.25, contrast: 1.05, sat: 1.32, warm: 0.02, cool: 0.02, vig: 0.1, grain: 0.0, ca: 0.0, sharp: 0.12, lift: 0.0, line: 1.3, ink: 0.9, cedge: 0.35, bands: 4 },
  comic: { st: 2, bloom: 0.18, thr: 0.8, knee: 0.25, contrast: 1.1, sat: 1.45, warm: 0.03, cool: 0.0, vig: 0.08, grain: 0.0, ca: 0.0, sharp: 0.1, lift: 0.0, line: 1.5, ink: 1.0, cedge: 0.55, bands: 3 },
  sketch: { st: 3, bloom: 0.08, thr: 0.85, knee: 0.25, contrast: 1.12, sat: 0.9, warm: 0.0, cool: 0.0, vig: 0.16, grain: 0.012, ca: 0.0, sharp: 0.0, lift: 0.0, line: 1.1, ink: 0.85, cedge: 0.7, bands: 4 },
  retro: { st: 4, bloom: 0.22, thr: 0.78, knee: 0.3, contrast: 1.08, sat: 1.2, warm: 0.02, cool: 0.03, vig: 0.1, grain: 0.0, ca: 0.0, sharp: 0.0, lift: 0.0, line: 1.0, ink: 0.0, cedge: 0.0, bands: 0 },
  neon: { st: 5, bloom: 0.85, thr: 0.5, knee: 0.3, contrast: 1.18, sat: 1.35, warm: 0.0, cool: 0.0, vig: 0.32, grain: 0.02, ca: 0.0025, sharp: 0.2, lift: 0.0, line: 1.0, ink: 1.0, cedge: 0.25, bands: 0 },
  inknoir: { st: 6, bloom: 0.2, thr: 0.8, knee: 0.3, contrast: 1.2, sat: 0.0, warm: 0.0, cool: 0.0, vig: 0.35, grain: 0.05, ca: 0.0, sharp: 0.3, lift: 0.04, line: 1.0, ink: 0.75, cedge: 0.3, bands: 0 },
};
export const STYLES = [['normal', 'Realistic'], ['cel', 'Cel-shaded'], ['comic', 'Comic book'], ['sketch', 'Pencil sketch'], ['retro', 'Retro pixel'], ['neon', 'Neon / synthwave'], ['inknoir', 'Ink noir']];

const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

// bright parts only, with a soft knee so the glow fades in rather than switching on
const BRIGHT = `uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uThr, uKnee; varying vec2 vUv;
void main() {
  vec3 c = texture2D(tSrc, vUv + uTexel * vec2(-0.5, -0.5)).rgb + texture2D(tSrc, vUv + uTexel * vec2(0.5, -0.5)).rgb
         + texture2D(tSrc, vUv + uTexel * vec2(-0.5, 0.5)).rgb + texture2D(tSrc, vUv + uTexel * vec2(0.5, 0.5)).rgb;
  c *= 0.25; c = min(c, vec3(24.0)); // tame single blown-out pixels so they don't flicker
  // the scene is already tone-mapped (0..1, linear): near-white things glow, lamps and screens that skip tone mapping glow more
  float br = max(c.r, max(c.g, c.b)), k = smoothstep(uThr, uThr + uKnee, br) * (1.0 + max(br - 1.0, 0.0));
  gl_FragColor = vec4(c * k, 1.0);
}`;
// dual-filter (Kawase) blur: downsample ...
const DOWN = `uniform sampler2D tSrc; uniform vec2 uTexel; varying vec2 vUv;
void main() {
  vec2 h = uTexel * 0.5;
  vec3 s = texture2D(tSrc, vUv).rgb * 4.0 + texture2D(tSrc, vUv - h).rgb + texture2D(tSrc, vUv + h).rgb + texture2D(tSrc, vUv + vec2(h.x, -h.y)).rgb + texture2D(tSrc, vUv - vec2(h.x, -h.y)).rgb;
  gl_FragColor = vec4(s / 8.0, 1.0);
}`;
// ... and upsample, adding the level above
const UP = `uniform sampler2D tSrc, tAdd; uniform vec2 uTexel; uniform float uMix; varying vec2 vUv;
void main() {
  vec2 h = uTexel * 0.5;
  vec3 s = texture2D(tSrc, vUv + vec2(-h.x * 2.0, 0.0)).rgb + texture2D(tSrc, vUv + vec2(-h.x, h.y)).rgb * 2.0 + texture2D(tSrc, vUv + vec2(0.0, h.y * 2.0)).rgb
         + texture2D(tSrc, vUv + vec2(h.x, h.y)).rgb * 2.0 + texture2D(tSrc, vUv + vec2(h.x * 2.0, 0.0)).rgb + texture2D(tSrc, vUv + vec2(h.x, -h.y)).rgb * 2.0
         + texture2D(tSrc, vUv + vec2(0.0, -h.y * 2.0)).rgb + texture2D(tSrc, vUv + vec2(-h.x, -h.y)).rgb * 2.0;
  gl_FragColor = vec4(s / 12.0 + texture2D(tAdd, vUv).rgb * uMix, 1.0);
}`;
// god rays: the bright sky right around the sun ...
const RAYMASK = `uniform sampler2D tSrc; uniform vec2 uSun; uniform float uAspect, uThr; varying vec2 vUv;
void main() {
  vec3 c = texture2D(tSrc, vUv).rgb; float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  vec2 d = (vUv - uSun) * vec2(uAspect, 1.0); float near = 1.0 - smoothstep(0.0, 0.55, length(d)); near *= near;
  gl_FragColor = vec4(c * smoothstep(uThr, uThr + 0.35, l) * near, 1.0);
}`;
// ... smeared out along lines from the sun, so trees, buildings and hills cut shafts of light through it
const RAYBLUR = `uniform sampler2D tSrc; uniform vec2 uSun; varying vec2 vUv;
void main() {
  vec2 st = (uSun - vUv) / 40.0 * 0.9; vec2 p = vUv; vec3 acc = vec3(0.0); float w = 1.0, ws = 0.0;
  for (int i = 0; i < 40; i++) { acc += texture2D(tSrc, p).rgb * w; ws += w; w *= 0.955; p += st; }
  gl_FragColor = vec4(acc / ws * 1.6, 1.0);
}`;
const FINAL = `uniform sampler2D tScene, tBloom, tRays; uniform vec3 uRayCol; uniform vec2 uTexel, uRes; uniform float uExposure, uBloom, uContrast, uSat, uWarm, uCool, uVig, uGrain, uCA, uSharp, uLift, uTime, uBlur, uUnder, uDrunk; varying vec2 vUv;
uniform sampler2D tDepth; uniform float uStyle, uLine, uInk, uCEdge, uBands, uHasDepth, uPix;
float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
// outlines: jumps and creases in the (logarithmic) depth buffer, plus sharp colour changes. 0 = none, 1 = full line
float edges(vec2 U, float w) {
  vec2 o = uTexel * w; float e = 0.0;
  if (uHasDepth > 0.5) {
    float d0 = texture2D(tDepth, U).r, dl = texture2D(tDepth, U - vec2(o.x, 0.0)).r, dr = texture2D(tDepth, U + vec2(o.x, 0.0)).r,
          du = texture2D(tDepth, U + vec2(0.0, o.y)).r, dd = texture2D(tDepth, U - vec2(0.0, o.y)).r;
    float dmin = min(d0, min(min(dl, dr), min(du, dd)));
    float lap = abs(dl + dr + du + dd - 4.0 * d0);
    e = smoothstep(0.0022, 0.006, lap) * (1.0 - smoothstep(0.8, 0.93, dmin)); // lines fade out with distance
  }
  if (uCEdge > 0.0) {
    float l0 = lum(texture2D(tScene, U).rgb), lx = lum(texture2D(tScene, U + vec2(o.x, 0.0)).rgb) - lum(texture2D(tScene, U - vec2(o.x, 0.0)).rgb),
          ly = lum(texture2D(tScene, U + vec2(0.0, o.y)).rgb) - lum(texture2D(tScene, U - vec2(0.0, o.y)).rgb);
    e = max(e, smoothstep(0.16, 0.34, length(vec2(lx, ly)) / (l0 + 0.25)) * uCEdge);
  }
  return clamp(e, 0.0, 1.0);
}
float bayer4(vec2 p) { vec2 q = mod(floor(p), 4.0); float i = q.x + q.y * 4.0;
  return (i == 0.0 ? 0.0 : i == 1.0 ? 8.0 : i == 2.0 ? 2.0 : i == 3.0 ? 10.0 : i == 4.0 ? 12.0 : i == 5.0 ? 4.0 : i == 6.0 ? 14.0 : i == 7.0 ? 6.0 : i == 8.0 ? 3.0 : i == 9.0 ? 11.0 : i == 10.0 ? 1.0 : i == 11.0 ? 9.0 : i == 12.0 ? 15.0 : i == 13.0 ? 7.0 : i == 14.0 ? 13.0 : 5.0) / 16.0 - 0.47; }
// shading in flat steps, keeping each colour's hue
vec3 bands(vec3 g, float n) { float l = lum(g), x = l * n, q = (floor(x) + 0.35 + 0.4 * smoothstep(0.0, 0.08, fract(x))) / n; q = mix(q, l, 0.15); return g * (q + 0.04) / (l + 0.04); }
vec3 aces(vec3 x) { // ACES fitted (same curve the game used before)
  const mat3 IN = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
  const mat3 OUT = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
  x = IN * x; vec3 a = x * (x + 0.0245786) - 0.000090537, b = x * (0.983729 * x + 0.4329510) + 0.238081; return clamp(OUT * (a / b), 0.0, 1.0);
}
vec3 toSRGB(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c)); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  // under water: the picture wobbles gently, as if through moving water
  vec2 U = vUv + vec2(sin(vUv.y * 26.0 + uTime * 2.1) + sin(vUv.x * 17.0 - uTime * 1.3) * 0.5, cos(vUv.x * 21.0 + uTime * 1.7)) * 0.0022 * uUnder;
  // Carcohol: the whole picture sways and swims
  U += vec2(sin(uTime * 0.9 + vUv.y * 5.0) * 0.012 + sin(uTime * 1.7) * 0.008, cos(uTime * 1.1 + vUv.x * 4.0) * 0.009) * uDrunk;
  // retro: chunky pixels
  if (uStyle == 4.0) { vec2 px = uRes / uPix; U = (floor(U * px) + 0.5) / px; }
  vec2 d = U - 0.5; float r2 = dot(d, d);
  // a faint colour fringe toward the corners
  vec2 ca = d * uCA * (0.4 + r2 * 4.0);
  vec3 c = vec3(texture2D(tScene, U + ca).r, texture2D(tScene, U).g, texture2D(tScene, U - ca).b);
  if (uDrunk > 0.001) { // seeing double: a ghost copy drifting beside the picture
    vec2 gU = U + vec2(0.018 * sin(uTime * 0.6), 0.006 * cos(uTime * 0.8)) * uDrunk;
    c = mix(c, texture2D(tScene, gU).rgb, 0.38 * uDrunk);
  }
  // motion blur at speed: streaks pointing out from the middle of the screen (where you're heading), sharp in the centre
  if (uBlur > 0.01) {
    vec2 st = d * uBlur * 0.055 * smoothstep(0.02, 0.35, r2 * 4.0); vec3 acc = c; float wsum = 1.0;
    for (int i = 1; i <= 6; i++) { float t = float(i) / 6.0, w = 1.0 - t * 0.6; acc += texture2D(tScene, U - st * t).rgb * w; wsum += w; }
    c = acc / wsum;
  }
  // light sharpening (contrast-adaptive: less where it's already contrasty, so edges don't ring)
  vec3 n = texture2D(tScene, U + vec2(uTexel.x, 0.0)).rgb + texture2D(tScene, U - vec2(uTexel.x, 0.0)).rgb + texture2D(tScene, U + vec2(0.0, uTexel.y)).rgb + texture2D(tScene, U - vec2(0.0, uTexel.y)).rgb;
  vec3 hp = c - n * 0.25; float lc = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = max(c + hp * uSharp / (1.0 + abs(dot(hp, vec3(0.333))) * 6.0 + lc * 0.5), vec3(0.0));
  c += texture2D(tBloom, U).rgb * uBloom;
  c += texture2D(tRays, U).rgb * uRayCol;
  c = clamp(c, 0.0, 1.0);
  // grading in display space
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, uSat);
  vec3 g = pow(max(c, vec3(0.0)), vec3(1.0 / 2.2));
  g = clamp((g - 0.5) * uContrast + 0.5, 0.0, 1.0); g = mix(g, g * g * (3.0 - 2.0 * g), (uContrast - 1.0) * 1.5); // gentle S-curve
  float gl = dot(g, vec3(0.2126, 0.7152, 0.0722));
  g += vec3(uWarm, uWarm * 0.5, -uWarm * 0.2) * smoothstep(0.5, 1.0, gl) * (1.0 - smoothstep(0.75, 1.0, g.b - max(g.r, g.g) + 0.75)); // warm highlights (skies stay blue)
  g += vec3(-uCool * 0.5, uCool * 0.1, uCool) * (1.0 - smoothstep(0.0, 0.45, gl)); // cool shadows
  g = mix(g, g * vec3(0.72, 0.96, 1.02) + vec3(0.0, 0.03, 0.05), uUnder * 0.6); // under water: blue-green
  g = g * (1.0 - uLift) + uLift;
  // ---- visual styles ----
  if (uStyle > 0.5) {
    vec2 P = vUv * uRes; float e = uInk > 0.0 ? edges(U, uLine * max(1.0, uRes.y / 720.0)) : 0.0, l = lum(g);
    if (uStyle == 1.0) { // cel: flat shading steps and dark ink outlines
      g = bands(g, uBands); g = mix(g, g * 0.12, e * uInk);
    } else if (uStyle == 2.0) { // comic book: three tones, halftone dots in the shadows, bold ink
      g = bands(g, uBands);
      float sc = max(5.0, uRes.y / 130.0); vec2 q = mat2(0.7071, -0.7071, 0.7071, 0.7071) * P / sc; vec2 f = fract(q) - 0.5;
      float rad = sqrt(clamp((0.5 - l) / 0.5, 0.0, 1.0)) * 0.5, dotm = 1.0 - smoothstep(rad - 0.07, rad + 0.07, length(f));
      g = g * 1.12 + 0.02; g = mix(g, g * 0.5, dotm * 0.75);
      g = mix(g, vec3(0.04, 0.03, 0.05), e * uInk);
      g = mix(g, g * vec3(1.03, 1.0, 0.94) + vec3(0.02, 0.015, 0.0), 0.5); // a touch of newsprint warmth
    } else if (uStyle == 3.0) { // pencil sketch: paper, graphite lines, cross-hatching for shade and a faint colour wash
      vec3 paper = vec3(0.97, 0.955, 0.91) - (hash(floor(P / 3.0)) - 0.5) * 0.025;
      float t = smoothstep(0.0, 1.0, l * 1.15), sc = max(1.0, uRes.y / 720.0), wob = sin(P.y * 0.07 / sc) * 1.5;
      // strokes: thin, broken into dashes of varying pressure, so it reads as hand hatching rather than a mesh
      float a1 = (P.x + P.y + wob) / (7.0 * sc), a2 = (P.x - P.y - wob) / (7.0 * sc), a3 = (P.y + wob * 0.5) / (6.0 * sc);
      float h1 = (1.0 - smoothstep(0.0, 1.0, abs(fract(a1) - 0.5) * 2.0 * 4.5)) * (0.35 + 0.65 * hash(vec2(floor(a1), floor((P.x - P.y) / (46.0 * sc)))));
      float h2 = (1.0 - smoothstep(0.0, 1.0, abs(fract(a2) - 0.5) * 2.0 * 4.5)) * (0.35 + 0.65 * hash(vec2(floor(a2), floor((P.x + P.y) / (52.0 * sc)) + 7.0)));
      float h3 = (1.0 - smoothstep(0.0, 1.0, abs(fract(a3) - 0.5) * 2.0 * 4.5)) * (0.35 + 0.65 * hash(vec2(floor(a3), floor(P.x / (40.0 * sc)) + 3.0)));
      float shade = h1 * (1.0 - smoothstep(0.32, 0.55, t)) + h2 * (1.0 - smoothstep(0.16, 0.3, t)) + h3 * (1.0 - smoothstep(0.04, 0.12, t));
      vec3 wash = mix(vec3(1.0), g / max(l, 0.05) * 0.85, 0.32);
      g = paper * wash * (1.0 - clamp(shade, 0.0, 1.0) * 0.5) * mix(0.86, 1.0, smoothstep(0.0, 0.5, t));
      g = mix(g, vec3(0.2, 0.2, 0.23), e * uInk * (0.75 + 0.25 * hash(floor(P / 2.0))));
    } else if (uStyle == 5.0) { // neon: night-time synthwave grade with glowing outlines
      g = g * 0.6; float sl = lum(g);
      g = mix(g, vec3(0.16, 0.03, 0.26), (1.0 - smoothstep(0.0, 0.35, sl)) * 0.55);
      g += vec3(0.22, 0.0, 0.18) * smoothstep(0.35, 0.9, sl);
      vec3 neon = mix(vec3(0.15, 0.95, 1.0), vec3(1.0, 0.2, 0.85), clamp(vUv.y * 1.2 - 0.1, 0.0, 1.0));
      g += neon * e * uInk * 0.95;
    } else if (uStyle == 6.0) { // ink noir: hard black-and-white with inked lines
      g = vec3(lum(bands(g, 5.0))); g = mix(g, vec3(0.02), e * uInk);
    }
  }
  g *= 1.0 - (uVig + uUnder * 0.25) * smoothstep(0.2, 0.95, r2 * 2.2);
  c = pow(clamp(g, 0.0, 1.0), vec3(2.2));
  c = toSRGB(c);
  // grain (animated, stronger in the mid-tones), doubles as dither against banding in the sky
  float gr = hash(U * uRes + fract(uTime * 7.31) * 113.0) - 0.5;
  c += gr * uGrain * (0.35 + 0.65 * (1.0 - abs(gl - 0.5) * 2.0)) + (hash(U * uRes.yx + 3.7) - 0.5) / 255.0;
  // retro: a small 16-bit-ish palette with ordered dithering
  if (uStyle == 4.0) { vec2 pp = floor(vUv * uRes / uPix); c = floor(c * 7.0 + 0.5 + bayer4(pp) * 0.6) / 7.0; }
  gl_FragColor = vec4(c, 1.0);
}`;

export class Post {
  constructor(renderer) {
    this.r = renderer; this.w = 0; this.h = 0; this.q = null; this.t = 0; this.blur = 0; this.under = 0;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.sc = new THREE.Scene();
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.sc.add(this.quad);
    const mk = (frag, u) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false });
    this.mBright = mk(BRIGHT, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() }, uThr: { value: 1 }, uKnee: { value: 0.5 } });
    this.mDown = mk(DOWN, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() } });
    this.mUp = mk(UP, { tSrc: { value: null }, tAdd: { value: null }, uTexel: { value: new THREE.Vector2() }, uMix: { value: 1 } });
    this.mFinal = mk(FINAL, { tScene: { value: null }, tBloom: { value: null }, uTexel: { value: new THREE.Vector2() }, uRes: { value: new THREE.Vector2() }, uExposure: { value: 1 }, uBloom: { value: 0.5 },
      uContrast: { value: 1 }, uSat: { value: 1 }, uWarm: { value: 0 }, uCool: { value: 0 }, uVig: { value: 0 }, uGrain: { value: 0 }, uCA: { value: 0 }, uSharp: { value: 0 }, uLift: { value: 0 }, uTime: { value: 0 }, uBlur: { value: 0 }, uUnder: { value: 0 }, uDrunk: { value: 0 },
      tDepth: { value: null }, uStyle: { value: 0 }, uLine: { value: 1 }, uInk: { value: 0 }, uCEdge: { value: 0 }, uBands: { value: 4 }, uHasDepth: { value: 0 }, uPix: { value: 4 } });
    this.mRayMask = mk(RAYMASK, { tSrc: { value: null }, uSun: { value: new THREE.Vector2() }, uAspect: { value: 1 }, uThr: { value: 0.62 } });
    this.mRayBlur = mk(RAYBLUR, { tSrc: { value: null }, uSun: { value: new THREE.Vector2() } });
    this.mFinal.uniforms.tRays = { value: null }; this.mFinal.uniforms.uRayCol = { value: new THREE.Color(0, 0, 0) };
    this.sun = { x: 0.5, y: 0.5, k: 0, col: new THREE.Color(1.0, 0.86, 0.62) }; // where the sun is on screen (0..1) and how strongly to draw its rays
    this._v = new THREE.Vector2();
  }
  // render targets: the scene (HDR, multisampled) at full size; the bloom chain from half size down
  alloc(w, h, low, depth) {
    this.dispose(); this.w = w; this.h = h; this.q = low; this.dq = depth;
    const hf = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, colorSpace: THREE.LinearSRGBColorSpace, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
    this.rtScene = new THREE.WebGLRenderTarget(w, h, { ...hf, depthBuffer: true, samples: this.r.capabilities.isWebGL2 ? (low ? 2 : 4) : 0 });
    // three tone-maps materials only when drawing to the screen (or an XR target). Flagging the scene buffer as one makes every
    // material come out exactly as it would on screen (skies, lamps and screens that skip tone mapping still do), just kept linear
    this.rtScene.isXRRenderTarget = true;
    // the styles that draw outlines read the depth buffer
    if (depth && !this.noDepth) { try { const dt = new THREE.DepthTexture(w, h); dt.type = THREE.UnsignedIntType; this.rtScene.depthTexture = dt; } catch { this.noDepth = true; } }
    this.chain = []; let cw = Math.max(1, w >> 1), ch = Math.max(1, h >> 1);
    const levels = low ? 4 : 5;
    const qw = Math.max(1, w >> 2), qh = Math.max(1, h >> 2); this.rayA = new THREE.WebGLRenderTarget(qw, qh, hf); this.rayB = new THREE.WebGLRenderTarget(qw, qh, hf);
    for (let i = 0; i < levels; i++) { this.chain.push({ down: new THREE.WebGLRenderTarget(cw, ch, hf), up: new THREE.WebGLRenderTarget(cw, ch, hf) }); cw = Math.max(1, cw >> 1); ch = Math.max(1, ch >> 1); }
  }
  pass(mat, target) { this.quad.material = mat; this.r.setRenderTarget(target); this.r.render(this.sc, this.cam); }
  render(scene, camera, look = 'cinematic', low = false, dt = 0.016) {
    const r = this.r, L = LOOKS[look] || LOOKS.cinematic;
    r.getDrawingBufferSize(this._v); const w = this._v.x | 0, h = this._v.y | 0;
    const wantD = !!(L.st && L.ink > 0);
    if (w !== this.w || h !== this.h || low !== this.q || wantD !== this.dq || !this.rtScene) this.alloc(w, h, low, wantD);
    const prevRT = r.getRenderTarget(), prevAuto = r.autoClear;
    // 1. the scene, untouched, into the HDR buffer (no tone mapping yet)
    r.setRenderTarget(this.rtScene); r.clear(); r.render(scene, camera);
    r.autoClear = true;
    // 2. bloom: bright pass, blur down the chain, then back up
    const C = this.chain;
    this.mBright.uniforms.tSrc.value = this.rtScene.texture; this.mBright.uniforms.uTexel.value.set(1 / w, 1 / h); this.mBright.uniforms.uThr.value = L.thr; this.mBright.uniforms.uKnee.value = L.knee;
    this.pass(this.mBright, C[0].down);
    for (let i = 1; i < C.length; i++) { const s = C[i - 1].down; this.mDown.uniforms.tSrc.value = s.texture; this.mDown.uniforms.uTexel.value.set(1 / s.width, 1 / s.height); this.pass(this.mDown, C[i].down); }
    let src = C[C.length - 1].down;
    for (let i = C.length - 2; i >= 0; i--) {
      this.mUp.uniforms.tSrc.value = src.texture; this.mUp.uniforms.tAdd.value = C[i].down.texture; this.mUp.uniforms.uTexel.value.set(1 / src.width, 1 / src.height); this.mUp.uniforms.uMix.value = 1;
      this.pass(this.mUp, C[i].up); src = C[i].up;
    }
    // 2b. god rays when the sun is in view
    const sun = this.sun, rays = sun.k > 0.01 && look !== 'off';
    if (rays) {
      this.mRayMask.uniforms.tSrc.value = this.rtScene.texture; this.mRayMask.uniforms.uSun.value.set(sun.x, sun.y); this.mRayMask.uniforms.uAspect.value = w / h; if (this.mRayMask.uniforms.uThr) this.mRayMask.uniforms.uThr.value = sun.thr ?? 0.62; this.pass(this.mRayMask, this.rayA);
      this.mRayBlur.uniforms.tSrc.value = this.rayA.texture; this.mRayBlur.uniforms.uSun.value.set(sun.x, sun.y); this.pass(this.mRayBlur, this.rayB);
    }
    this.mFinal.uniforms.tRays.value = rays ? this.rayB.texture : src.texture; this.mFinal.uniforms.uRayCol.value.copy(sun.col || new THREE.Color(1.0, 0.86, 0.62)).multiplyScalar(rays ? sun.k * (sun.mul ?? 1) * (look === 'vivid' ? 0.3 : 0.24) : 0);
    // 3. finish to the screen
    this.t += dt; const F = this.mFinal.uniforms;
    F.tScene.value = this.rtScene.texture; F.tBloom.value = src.texture; F.uTexel.value.set(1 / w, 1 / h); F.uRes.value.set(w, h);
    F.uBloom.value = L.bloom; F.uContrast.value = L.contrast; F.uSat.value = L.sat; F.uWarm.value = L.warm; F.uCool.value = L.cool;
    F.uVig.value = L.vig; F.uGrain.value = L.grain; F.uCA.value = L.ca; F.uSharp.value = low ? L.sharp * 0.6 : L.sharp; F.uLift.value = L.lift; F.uTime.value = this.t % 100; F.uBlur.value = this.blur; F.uUnder.value = this.under; if (F.uDrunk) F.uDrunk.value = this.drunk || 0;
    F.uStyle.value = L.st || 0; F.uLine.value = L.line || 1; F.uInk.value = L.ink || 0; F.uCEdge.value = L.cedge || 0; F.uBands.value = L.bands || 4;
    F.tDepth.value = this.rtScene.depthTexture || null; F.uHasDepth.value = this.rtScene.depthTexture ? 1 : 0; F.uPix.value = Math.max(2, Math.round(h / 180));
    if (L.st === 4) F.uCA.value = 0;
    this.pass(this.mFinal, null);
    r.setRenderTarget(prevRT); r.autoClear = prevAuto;
  }
  dispose() { if (this.rtScene && this.rtScene.depthTexture) this.rtScene.depthTexture.dispose(); if (this.rayA) { this.rayA.dispose(); this.rayB.dispose(); } if (this.rtScene) this.rtScene.dispose(); if (this.chain) for (const c of this.chain) { c.down.dispose(); c.up.dispose(); } this.rtScene = null; this.chain = null; }
}
