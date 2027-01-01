// NEO-RAIPUR. Slabs of lit windows on both sides of the road (one instanced mesh), a painted skyline behind, neon signs that
// carry the real events of the district you are in (one instanced mesh, one atlas), and the light of the Pronight at the end of the road.
import * as THREE from 'three';
import { LIGHT } from '../look/ink.js';
import { at, ROAD } from './road.js';
import { kinds, events } from '../content/fest.js';

let seed = 8; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const JP = '"Dela Gothic One"', EN = '"Archivo Variable"';

const FOGV = 'varying float vFogK; uniform float uFog;';
export function createCity(stops, low) {
  const group = new THREE.Group(), f = {}, M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);

  // ---- towers
  const list = [];
  const rows = low ? [[17, 1]] : [[17, 1], [40, 1.7]];
  for (const [off, k] of rows) for (const s of [-1, 1]) for (let d = -60; d < ROAD.end + 120; ) {
    const w = (9 + rnd() * 9) * k, dep = (8 + rnd() * 8) * k, h = (10 + Math.pow(rnd(), 2.2) * 46) * k * (off < 20 ? 1 : 1.25);
    // the mouth of the road stays open around the opening scene, so the sky is behind the dragon
    const open = d < 70 ? 1 - d / 90 : 0;
    at(d + w / 2, s * (off + dep / 2 + rnd() * 6 + open * 16), f);
    list.push({ p: f.pos.clone(), yaw: f.yaw, s: new THREE.Vector3(dep, h * (1 - open * .35), w), seed: rnd(), d: d + w / 2, side: s, front: off < 20 });
    d += w + .8 + rnd() * 5 * k;
  }
  const bg = new THREE.BoxGeometry(1, 1, 1); bg.translate(0, .5, 0);
  const bm = new THREE.ShaderMaterial({
    uniforms: { ...LIGHT, uBeat: { value: 0 } },
    vertexShader: `attribute float aSeed; varying vec3 vP, vS, vN2; varying float vSeed, vD;
      void main(){ vSeed = aSeed; vS = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vP = position * vS; vN2 = normal;
        vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vD = length(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uFogCol, uRimCol; uniform float uFog, uTime; varying vec3 vP, vS, vN2; varying float vSeed, vD;
      float h(vec2 p){ p = fract(p * vec2(123.34, 456.21) + vSeed * 7.); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      void main(){
        vec2 p = abs(vN2.x) > .5 ? vP.zy : vP.xy; float wide = abs(vN2.x) > .5 ? vS.z : vS.x;
        vec3 base = mix(vec3(.006,.008,.018), vec3(.017,.012,.026), vSeed) * (abs(vN2.x) > .5 ? 1.25 : .8);
        vec3 c = base;
        if (abs(vN2.y) < .5) {
          float style = fract(vSeed * 13.7);
          vec2 cell = style < .35 ? vec2(1.5, 3.1) : style < .7 ? vec2(2.1, 2.9) : vec2(.95, 3.4);
          vec2 g = vec2(p.x + wide * .5, p.y) / cell, id = floor(g), u = fract(g);
          float floorOn = step(.30, h(vec2(id.y, 3.)));
          float on = step(style < .7 ? .62 : .42, h(id)) * floorOn;
          float aa = clamp(vD * .0013, .012, .45);
          float win = smoothstep(.10 - aa, .10 + aa, u.x) * smoothstep(.10 - aa, .10 + aa, 1. - u.x) * smoothstep(.30 - aa, .30 + aa, u.y) * smoothstep(.12 - aa, .12 + aa, 1. - u.y);
          float t = h(id + 9.);
          vec3 wc = t < .62 ? vec3(1., .62, .27) : t < .86 ? vec3(.38, .78, .86) : vec3(1., .26, .22);
          float blink = step(.985, h(id + 21.)) * step(.5, fract(uTime * .37 + t * 9.));
          c += wc * win * on * (1. - blink) * (.12 + .75 * pow(h(id + 5.), 2.)) * mix(.62, 1., smoothstep(15., 90., vD));
          c += base * .8 * (1. - smoothstep(0., .07, u.y)) ;                                        // floor slabs catch a little light
          c += vec3(1., .30, .16) * exp(-vP.y * .20) * .05 + vec3(.1, .3, .4) * exp(-vP.y * .05) * .02;  // street glow climbs the walls
          float edge = min(p.x + wide * .5, wide * .5 - p.x); c += uRimCol * .05 * (1. - smoothstep(.05, .22, edge));
        }
        float top = smoothstep(vS.y - .5, vS.y - .2, vP.y); c += vec3(.9, .12, .08) * top * step(.72, vSeed) * (.4 + .6 * step(.5, fract(uTime * .5 + vSeed)));
        float fog = 1. - exp(-pow(vD * uFog, 1.6)); fog *= mix(1., .86, smoothstep(10., 70., vP.y));
        gl_FragColor = vec4(mix(c, uFogCol * (1. + .5 * exp(-vP.y * .03)), fog), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const towers = new THREE.InstancedMesh(bg, bm, list.length); const seeds = new Float32Array(list.length);
  list.forEach((b, i) => { M.compose(b.p, q.setFromAxisAngle(Y, b.yaw), b.s); towers.setMatrixAt(i, M); seeds[i] = b.seed; });
  bg.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1)); towers.frustumCulled = false; group.add(towers);

  // ---- neon signs: every sign is a real event, hung in its own district
  const CW = 128, CH = 512, cols = 14, cv = document.createElement('canvas'); cv.width = CW * cols; cv.height = CH * 2; const x = cv.getContext('2d');
  events.forEach((e, i) => {
    const ox = (i % cols) * CW, oy = Math.floor(i / cols) * CH, neon = kinds.find((k) => k.id === e.kind).neon, solid = i % 3 === 0;
    x.fillStyle = solid ? neon : '#0a0a14'; x.fillRect(ox + 6, oy + 6, CW - 12, CH - 12);
    x.lineWidth = 7; x.strokeStyle = neon; x.strokeRect(ox + 10, oy + 10, CW - 20, CH - 20);
    x.fillStyle = solid ? '#0a0a14' : neon; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `96px ${JP}`; x.fillText(e.kanji, ox + CW / 2, oy + 76);
    x.save(); x.translate(ox + CW / 2, oy + 318); x.rotate(Math.PI / 2); let fs = 62; do { x.font = `800 ${fs}px ${EN}`; fs -= 2; } while (x.measureText(e.name.toUpperCase()).width > 330); x.fillText(e.name.toUpperCase(), 0, 4); x.restore();
  });
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const signs = [];
  stops.forEach((st) => {
    if (!st.kind) return; const ev = events.map((e, i) => [e, i]).filter(([e]) => e.kind === st.kind);
    for (let n = 0; n < (low ? 8 : 16); n++) {
      const d = st.d - 52 + n * (66 / (low ? 8 : 16)) + rnd() * 3, s = n % 2 ? 1 : -1, i = ev[n % ev.length][1];
      const h = 5.5 + rnd() * 4.5; at(d, s * (13.3 + rnd() * 2.2), f);
      signs.push({ p: f.pos.clone().setY(4.5 + rnd() * 13), yaw: f.yaw + s * -.28, s: new THREE.Vector3(h / 4, h, 1), i });
    }
  });
  const sg = new THREE.PlaneGeometry(1, 1), cells = new Float32Array(signs.length * 2);
  const sm = new THREE.ShaderMaterial({
    uniforms: { ...LIGHT, map: { value: tex } }, side: THREE.DoubleSide,
    vertexShader: `attribute vec2 aCell; varying vec2 vUv; varying float vD; void main(){ vUv = (aCell + vec2(uv.x, uv.y)) / vec2(${cols}., 2.); vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vD = length(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 uFogCol; uniform float uFog; varying vec2 vUv; varying float vD;
      void main(){ vec3 c = texture2D(map, vUv).rgb; c *= 1.5; float fog = 1. - exp(-pow(vD * uFog, 1.6)); gl_FragColor = vec4(mix(c, uFogCol, fog * .9), 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  });
  const sign = new THREE.InstancedMesh(sg, sm, signs.length);
  signs.forEach((b, i) => { M.compose(b.p, q.setFromAxisAngle(Y, b.yaw), b.s); sign.setMatrixAt(i, M); cells[i * 2] = b.i % cols; cells[i * 2 + 1] = 1 - Math.floor(b.i / cols); });
  sg.setAttribute('aCell', new THREE.InstancedBufferAttribute(cells, 2)); sign.frustumCulled = false; group.add(sign);

  // ---- sky: one dome that follows the camera. Low cloud lit from below, far towers, and the Pronight's beams where the road ends
  const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 40, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { ...LIGHT, uEnd: { value: new THREE.Vector3(0, 0, -1) }, uBeams: { value: 0 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 uFogCol, uEnd; uniform float uTime, uBeams; varying vec3 vP;
      float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      float fb(vec2 p){ return n(p) * .5 + n(p * 2.1 + 3.) * .27 + n(p * 4.3 + 7.) * .15 + n(p * 9.) * .08; }
      void main(){
        vec3 d = normalize(vP); float a = atan(d.x, -d.z), y = d.y;
        vec3 c = mix(uFogCol * 1.25, vec3(.006, .009, .026), smoothstep(-.02, .55, y));
        float cl = fb(vec2(a * 3.2 + uTime * .004, y * 9.)); cl = smoothstep(.42, .72, cl);
        c += mix(vec3(.34, .055, .05), vec3(.05, .09, .13), smoothstep(.02, .42, y)) * (floor(cl * 4. + h(gl_FragCoord.xy) * .8) / 4.) * smoothstep(.75, .04, y) * .55;
        // two rows of far towers
        for (int i = 0; i < 2; i++) { float fi = float(i), k = 46. + fi * 34., id = floor(a * k), t = .035 + .10 * pow(h(vec2(id, fi + 2.)), 2.5) * (1.3 - fi * .4) + .05 * smoothstep(.5, 0., abs(a)) * h(vec2(id, 8.));
          float in_ = step(y, t) * step(0., y); vec2 w = vec2(fract(a * k) * 4., y * 230.); float lit = step(.66, h(floor(w) + id * 3.1)) * step(.2, fract(w.y)) * step(.15, fract(w.x));
          c = mix(c, uFogCol * (.55 + fi * .35) + vec3(1., .5, .22) * lit * .24, in_ * (1. - fi * .25)); }
        c += vec3(1., .2, .1) * .16 * exp(-abs(y) * 13.);
        float e = acos(clamp(dot(normalize(vec2(d.x, d.z)), normalize(uEnd.xz)), -1., 1.)) * sign(d.x * uEnd.z - d.z * uEnd.x);
        for (int i = 0; i < 5; i++) { float fi = float(i) - 2., sw = fi * .10 + sin(uTime * (.22 + .05 * fi) + fi * 2.) * .11; float b = abs(e - sw * (y + .02) * 3.); c += mix(vec3(1., .22, .12), vec3(1., .85, .6), h(vec2(fi, 2.))) * uBeams * (1. - smoothstep(.0, .012 + y * .05, b)) * exp(-y * 3.2) * .6 * step(0., y); }
        c += vec3(1., .42, .2) * uBeams * exp(-length(vec2(e, y * 1.6)) * 9.) * .8;
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  sky.renderOrder = -10; sky.frustumCulled = false; group.add(sky);
  return { group, sky, towers };
}
