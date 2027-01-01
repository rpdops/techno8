// THE ROAD. One curve, `pathX(d)`, d = metres travelled. Everything (city, lamps, gates, the dragon, the camera) is placed along it.
// It is wet: a small mirrored picture of the scene lies under the asphalt and the puddles let it through.
import * as THREE from 'three';
import { LIGHT, inkMaterial } from '../look/ink.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const ROAD = { half: 10, start: -40, end: 1010, lamp: 34, lane: -3.1 };
const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const pathX = (d) => ss(95, 260, d) * (26 * Math.sin((d - 95) / 88) + 7 * Math.sin((d - 95) / 41));
/** Position and heading on the road: `side` = metres to the right of the centre line. Forward is -Z at the start. */
export function at(d, side = 0, out = {}) {
  const e = .5, dx = (pathX(d + e) - pathX(d - e)) / (2 * e), l = Math.hypot(dx, 1);
  out.pos = (out.pos || new THREE.Vector3()).set(pathX(d) + side / l, 0, -d + side * dx / l);
  out.yaw = -Math.atan(dx); out.bend = dx;
  return out;
}

export function createRoad({ reflect = true, size = 640 } = {}) {
  const group = new THREE.Group();
  const P = [], U = [], I = [], f = {};
  const N = 420, W = 15;
  for (let i = 0; i <= N; i++) {
    const d = ROAD.start + (ROAD.end - ROAD.start + 200) * i / N;
    for (const s of [-W, W]) { at(d, s, f); P.push(f.pos.x, 0, f.pos.z); U.push(s, d); }
    if (i < N) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);

  const rt = new THREE.WebGLRenderTarget(size, Math.round(size * .5625), { type: THREE.HalfFloatType });
  const head = { pos: { value: new THREE.Vector3(0, -50, 0) }, dir: { value: new THREE.Vector3(0, 0, -1) }, power: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...LIGHT, tMirror: { value: rt.texture }, uMirror: { value: reflect ? 1 : 0 }, uMat: { value: new THREE.Matrix4() },
      uHeadPos: head.pos, uHeadDir: head.dir, uHead: head.power, uTitle: { value: new THREE.Vector2(18, 52) }, uPool: { value: new THREE.Vector4(0, -36, 8, 1) } },
    vertexShader: `uniform mat4 uMat; varying vec2 vUv; varying vec3 vW; varying vec4 vM;
      void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vM = uMat * w; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform sampler2D tMirror; uniform float uMirror, uFog, uHead, uTime; uniform vec3 uFogCol, uHeadPos, uHeadDir, uLampPos, uLampCol; uniform vec2 uTitle; uniform vec4 uPool;
      varying vec2 vUv; varying vec3 vW; varying vec4 vM;
      float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      float box(float x, float a, float b, float e){ return smoothstep(a-e, a+e, x) * (1. - smoothstep(b-e, b+e, x)); }
      void main(){
        float dist = length(cameraPosition - vW), px = clamp(dist * .0016, .004, .2);
        vec2 p = vUv; float half_ = ${ROAD.half.toFixed(1)};
        float grit = n(p * 9.) * .5 + n(p * 31.) * .5;
        float patch_ = n(p * vec2(.22, .09)) * .6 + n(p * vec2(.7, .31) + 7.) * .4;
        vec3 c = mix(vec3(.007,.008,.014), vec3(.017,.017,.026), grit * .28 + patch_ * .5);
        // expansion joints and one long crack: the road is used
        float joint = mod(p.y, 17.); c *= 1. - .55 * box(joint, .0, .10, .02);
        float cr = abs(p.x - 4.6 - n(vec2(p.y * .35, 3.)) * 3. - n(vec2(p.y * 2.1, 9.)) * .5); c *= 1. - .6 * (1. - smoothstep(.015, .05 + px, cr)) * step(.45, n(vec2(p.y * .05, 1.)));
        // street lamps: pools of light, one every ${ROAD.lamp} m, alternating sides
        float li = floor(p.y / ${ROAD.lamp.toFixed(1)}), lf = (fract(p.y / ${ROAD.lamp.toFixed(1)}) - .5) * ${ROAD.lamp.toFixed(1)}, ls = mod(li, 2.) < .5 ? -6. : 6.;
        float pool = exp(-(pow(lf / 7.5, 2.) + pow((p.x - ls) / 6.5, 2.)));
        pool = floor(pool * 5. + (h(floor(gl_FragCoord.xy)) - .5) * .9) / 5.;                 // printed in steps, like everything else
        c += vec3(1., .58, .24) * pool * (.10 + .09 * grit);
        // the stage light: one warm pool on the title, and under your poster
        float stage = exp(-dot(vW.xz - uPool.xy, vW.xz - uPool.xy) / (uPool.z * uPool.z)) * uPool.w; stage = floor(stage * 6. + (h(floor(gl_FragCoord.xy)) - .5) * .9) / 6.;
        c += vec3(1., .52, .26) * stage * (.07 + .11 * grit);
        // markings
        float wear = .55 + .45 * smoothstep(.25, .6, n(p * vec2(6., 1.7)) * .6 + grit * .4);
        float inTitle = box(p.y, uTitle.x, uTitle.y, .5);
        float dash = box(mod(p.y, 12.), 0., 6., px) * box(abs(p.x), -1., .09, px) * (1. - inTitle);
        float edge = box(abs(p.x), half_ - .75, half_ - .58, px);
        vec3 paint = vec3(.72, .70, .64) * (dash + edge) * wear;
        c = mix(c, paint * (.10 + pool * .55), clamp(dash + edge, 0., 1.) * .9);
        // the shoulder beyond the rail
        c *= 1. - .7 * smoothstep(half_ + .4, half_ + .7, abs(p.x));
        // the dragon's eyes are the headlights
        vec3 hv = vW - uHeadPos; float hl = length(hv.xz); float cone = dot(normalize(hv.xz), normalize(uHeadDir.xz));
        float beam = smoothstep(.90, .985, cone) * exp(-hl * .055) * smoothstep(.6, 3., hl) * uHead;
        beam = mix(beam, floor(beam * 6. + grit) / 6., .6);
        c += vec3(1., .82, .5) * beam * (.20 + grit * .22) + paint * beam * .9;
        vec3 L = uLampPos - vW; c += uLampCol * .012 / (1. + dot(L, L) * .05);
        // wet: the mirrored picture, pulled long the way wet asphalt does
        if (uMirror > .5) {
          float wet = smoothstep(.34, .62, n(p * vec2(.16, .07) + 3.) * .7 + n(p * vec2(.9, .35)) * .3);
          vec2 m = vM.xy / vM.w, jit = (vec2(n(p * vec2(5., 2.)), n(p * vec2(4., 2.6) + 4.)) - .5);
          vec3 r = vec3(0.);
          for (int i = 0; i < 5; i++) { float k = float(i) - 1.5; r += texture2D(tMirror, clamp(m + jit * vec2(.010, .03) * (1.6 - wet) + vec2(0., k * .012 * (1.4 - wet)), .002, .998)).rgb; }
          r /= 5.;
          float fr = pow(1. - clamp(normalize(cameraPosition - vW).y, 0., 1.), 3.);
          c += min(r, vec3(3.)) * mix(.10, .62, wet) * (.16 + .84 * fr);
        }
        float fog = 1. - exp(-pow(dist * uFog, 1.6));
        gl_FragColor = vec4(mix(c, uFogCol, fog), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const soil = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400).rotateX(-Math.PI / 2), inkMaterial({ color: '#07080f', rim: 0, grain: .05 })); soil.position.set(0, -.06, -500); group.add(soil);
  const road = new THREE.Mesh(g, mat); road.frustumCulled = false; group.add(road);

  // rails and lamps: two merged meshes for the whole road
  const rails = [], glows = [];
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  const put = (geo, d, side, y, list, extraYaw = 0) => { at(d, side, f); M.compose(f.pos.clone().setY(y), q.setFromAxisAngle(Y, f.yaw + extraYaw), one); geo.applyMatrix4(M); list.push(geo); };
  const box = (x, y, z) => { const b = new THREE.BoxGeometry(x, y, z); b.deleteAttribute('uv'); return b; };
  for (let d = 62; d < ROAD.end + 60; d += 7) for (const s of [-1, 1]) {
    put(box(.12, .34, 7.1), d + 3.5, s * (ROAD.half + .5), .78, rails); put(box(.10, .10, 7.1), d + 3.5, s * (ROAD.half + .5), .38, rails); put(box(.16, .95, .16), d, s * (ROAD.half + .62), .47, rails);
  }
  for (let i = 0; i * ROAD.lamp < ROAD.end + 60; i++) {
    const d = (i + .5) * ROAD.lamp, s = i % 2 ? 1 : -1; if (d < 60) continue;
    put(box(.18, 9, .18), d, s * (ROAD.half + 1), 4.5, rails); put(box(4.2, .14, .14), d, s * (ROAD.half - 1), 8.95, rails); put(box(1.5, .16, .42), d, s * (ROAD.half - 3.2), 8.86, rails);
    put(box(1.3, .05, .34), d, s * (ROAD.half - 3.2), 8.74, glows);
  }
  const railMesh = new THREE.Mesh(mergeGeometries(rails), inkMaterial({ color: '#4a5068', rim: 1.1 })); railMesh.frustumCulled = false; group.add(railMesh);
  const glowMesh = new THREE.Mesh(mergeGeometries(glows), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb060').multiplyScalar(5), fog: false })); glowMesh.frustumCulled = false; group.add(glowMesh);

  // the mirror
  const vcam = new THREE.PerspectiveCamera(), look = new THREE.Vector3(), up = new THREE.Vector3(), dir = new THREE.Vector3();
  const bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
  function mirror(renderer, scene, camera, hide = []) {
    if (!mat.uniforms.uMirror.value) return;
    camera.updateMatrixWorld(); vcam.position.setFromMatrixPosition(camera.matrixWorld); camera.getWorldDirection(dir); up.set(0, 1, 0).transformDirection(camera.matrixWorld);
    vcam.position.y *= -1; look.copy(vcam.position).add(dir.set(dir.x, -dir.y, dir.z)); vcam.up.set(up.x, -up.y, up.z).negate(); vcam.up.negate(); vcam.lookAt(look);
    vcam.projectionMatrix.copy(camera.projectionMatrix); vcam.projectionMatrixInverse.copy(camera.projectionMatrixInverse); vcam.updateMatrixWorld();
    mat.uniforms.uMat.value.copy(bias).multiply(vcam.projectionMatrix).multiply(vcam.matrixWorldInverse);
    const was = hide.map((o) => o.visible); hide.forEach((o) => { o.visible = false; }); road.visible = false;
    renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, vcam); renderer.setRenderTarget(null);
    road.visible = true; hide.forEach((o, i) => { o.visible = was[i]; });
  }
  return { group, road, mirror, head, pool: mat.uniforms.uPool.value, setMirror: (on) => { mat.uniforms.uMirror.value = on ? 1 : 0; } };
}

/** The lamp nearest to distance d: its position and how strongly it shines there. */
export function lampNear(d, pos) {
  const i = Math.max(0, Math.floor(d / ROAD.lamp)), c = (i + .5) * ROAD.lamp, s = i % 2 ? 1 : -1;
  at(c, s * (ROAD.half - 3.2), lampNear.f); pos.copy(lampNear.f.pos).setY(8.6);
  return c < 60 ? 0 : 1;
}
lampNear.f = {};
