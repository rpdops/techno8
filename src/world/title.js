// THE TITLE. TECHNOVATE is painted on the road in letters 5 m tall. テクノベイト is written over it in burnt red rubber as the dragon slides
// across. The writing is baked once into a texture: one channel says how much ink, another says WHEN the ink arrives,
// so the whole brush animation is one number (uT) in a shader.
import * as THREE from 'three';
import { LIGHT } from '../look/ink.js';

// our own strokes for the six characters, in writing order, in a 1 x 1 box
const KANA = [
  [[[.20, .17], [.50, .17], [.80, .13]], [[.04, .44], [.5, .42], [.97, .37]], [[.56, .43], [.53, .66], [.40, .84], [.20, .98]]],                 // テ
  [[[.42, .03], [.32, .28], [.08, .54]], [[.34, .25], [.62, .24], [.88, .20], [.76, .56], [.52, .82], [.20, 1.0]]],                                 // ク
  [[[.84, .05], [.72, .44], [.48, .74], [.10, .99]]],                                                                                            // ノ
  [[[.02, .64], [.20, .46], [.36, .32], [.60, .54], [1.0, .84]], [[.64, .12], [.75, .29]], [[.83, .05], [.94, .22]]],                              // ベ
  [[[.84, .03], [.60, .32], [.34, .50], [.04, .64]], [[.57, .38], [.57, .7], [.55, 1.02]]],                                                       // イ
  [[[.36, .01], [.37, .5], [.35, 1.02]], [[.38, .38], [.62, .48], [.90, .66]]],                                                                     // ト
];
export const strokesOf = () => KANA;

/** Draws strokes as a wide dry brush. `put(r)` colours by time when `timed`, else uses `color`. */
export function brush(x, pts, { width, angle = .9, t0 = 0, t1 = 1, timed = false, color = '#d8201a', seed = 1, dry = .5, bristles = 46 }) {
  let sd = seed * 7919 + 13; const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  const curve = new THREE.CatmullRomCurve3(pts.map(([a, b]) => new THREE.Vector3(a, b, 0)), false, 'centripetal'), L = curve.getLength(), n = Math.max(24, Math.round(L / 5)), P = curve.getSpacedPoints(n);
  const ca = Math.cos(angle), sa = Math.sin(angle); x.lineCap = 'round';
  for (let b = 0; b < bristles; b++) {
    const k = (b + .5) / bristles * 2 - 1, edge = Math.abs(k), load = .35 + r() * .65, late = edge * edge * .03 + r() * .03, gap = r() * 9, wob = r() * 6, out = 1 - r() * .10 - edge * .05;
    for (let i = 0; i < n; i++) {
      const u = i / n; if (u < late * .6 || u > out) continue;
      const press = .74 + .30 * Math.sin(Math.min(1, u * 5) * Math.PI / 2) - .20 * u, o = k * width * .5 * press + Math.sin(u * 7 + wob) * width * .012;
      // dry brush: bristles run out of ink towards the end, edges first
      const dryness = dry * (u * .95 + edge * .5) - load * .62, nz = Math.sin(u * 46 + gap * 3.1) * .5 + Math.sin(u * 113 + gap) * .3 + r() * .5;
      if (dryness + nz * .34 > .30) continue;
      const a = P[i], c = P[i + 1]; x.strokeStyle = timed ? `rgb(${Math.round((t0 + (t1 - t0) * u) * 255)},255,${Math.round(load * 255)})` : color;
      x.lineWidth = width / bristles * (1.5 + load * 1.3); x.beginPath(); x.moveTo(a.x + o * ca, a.y + o * sa); x.lineTo(c.x + o * ca, c.y + o * sa); x.stroke();
    }
    if (r() < .30) { const e = P[Math.min(n, Math.round(n * out))]; for (let s = 0; s < 3; s++) { x.fillStyle = timed ? `rgb(${Math.round(t1 * 255)},255,200)` : color; x.beginPath(); x.arc(e.x + k * width * .5 + (r() - .3) * width * .5, e.y + (r() - .3) * width * .6, r() * r() * width * .05, 0, 7); x.fill(); } }
  }
}

export function kanaLayout(W, H, pad = .03) {            // six characters across W x H, slightly uneven like handwriting
  const cw = W * (1 - pad * 2) / 6, jig = [[0, .02], [.02, -.02], [-.03, .03], [0, -.01], [.02, .02], [-.01, -.03]];
  return KANA.map((ch, i) => ch.map((st) => st.map(([a, b]) => [W * pad + cw * (i + jig[i][0]) + a * cw * 1.04 - cw * .02, H * (.07 + jig[i][1]) + b * H * .86])));
}

export function createTitle() {
  const group = new THREE.Group(), W = 2048, H = 840, w = 8.8, h = w * H / W;
  const base = document.createElement('canvas'); base.width = W; base.height = H; const x = base.getContext('2d');
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fontStretch = 'extra-condensed';
  const word = 'TECHNOVATE', fs = 760; x.font = `900 ${fs}px "Archivo Variable"`; x.letterSpacing = '-8px';
  const m = x.measureText(word), tw = m.actualBoundingBoxRight + m.actualBoundingBoxLeft, th = m.actualBoundingBoxAscent;
  x.save(); x.translate(W / 2, H * .90); x.scale(W * .95 / tw, H * .80 / th); x.fillText(word, 0, 0); x.restore();
  const ink = document.createElement('canvas'); ink.width = W; ink.height = H; const y = ink.getContext('2d');
  const all = kanaLayout(W, H), total = all.flat().length; let k = 0;
  all.forEach((ch) => ch.forEach((st) => { brush(y, st, { width: H * .20, t0: k / total, t1: (k + .95) / total, timed: true, seed: k + 3, dry: .62, bristles: 54 }); k++; }));
  const T = (c) => { const t = new THREE.CanvasTexture(c); t.anisotropy = 16; t.premultiplyAlpha = false; return t; };
  const u = { ...LIGHT, tBase: { value: T(base) }, tInk: { value: T(ink) }, uT: { value: 0 }, uHeat: { value: 0 }, uOn: { value: 1 } };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: 'varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform sampler2D tBase, tInk; uniform float uT, uHeat, uOn, uTime; varying vec2 vUv; varying vec3 vW;
      float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      void main(){
        float worn = smoothstep(.20, .46, n(vW.xz * 5.) * .45 + n(vW.xz * 19.) * .35 + n(vW.xz * 1.1) * .2);
        float b = texture2D(tBase, vUv).a * mix(.35, 1., worn);
        vec3 c = vec3(.80, .77, .70) * (.50 + .25 * n(vW.xz * 40.)); float a = b * .96;
        vec4 k = texture2D(tInk, vUv); float on = smoothstep(.35, .65, k.a) * step(k.r, uT);
        float fresh = on * exp(-(uT - k.r) * 9.) * uHeat;
        vec3 red = mix(vec3(.50, .008, .010), vec3(.86, .022, .016), k.b * .7 + .3 * n(vW.xz * 23.));
        red += vec3(1., .30, .08) * fresh * 3.5 + vec3(.5, .03, .02) * .35;                          // rubber still burning where the tail just passed
        c = mix(c, red, on); a = max(a, on);
        gl_FragColor = vec4(c, a * uOn);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mesh.rotation.x = -Math.PI / 2; mesh.position.set(0, .02, -35); group.add(mesh);
  return { group, mesh, u, w, h, z: -35 };
}
