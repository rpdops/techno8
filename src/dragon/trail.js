// Above half speed the tail turns to light: a hot sheath over its last stretch, and two long streaks. Plus the sparks of the slide.
import * as THREE from 'three';
export function makeTrail(skeleton, D, from, bones, boneOf, rOf, low) {
  const p = [], si = [], sw = [], a = [], uvx = []; const n = low ? 5 : 7;
  for (let i = from; i < D.length; i++) for (let k = 0; k <= n; k++) { const q = k / n * Math.PI * 2, r = rOf(D[i]) * 1.12 + .012; p.push(Math.cos(q) * r, Math.sin(q) * r, D[i]); si.push(boneOf[i], 0, 0, 0); sw.push(1, 0, 0, 0); a.push((i - from) / (D.length - 1 - from)); uvx.push(k / n); }
  const idx = [], m = n + 1, N = D.length - from; for (let i = 0; i + 1 < N; i++) for (let k = 0; k < n; k++) { const q = i * m + k; idx.push(q, q + 1, q + m, q + 1, q + m + 1, q + m); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setAttribute('a', new THREE.Float32BufferAttribute(a, 1)); g.setAttribute('k', new THREE.Float32BufferAttribute(uvx, 1)); g.setIndex(idx);
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uHot: { value: 0 }, uTime: { value: 0 } },
    vertexShader: `#include <common>
#include <skinning_pars_vertex>
attribute float a, k; varying float vA, vK; void main(){ vA = a; vK = k; vec3 objectNormal = vec3(0.,1.,0.);
#include <skinbase_vertex>
#include <begin_vertex>
#include <skinning_vertex>
gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.); }`,
    fragmentShader: `uniform float uHot, uTime; varying float vA, vK; void main(){
  float on = smoothstep(.0, .32, vA) * pow(1. - vA, .7), line = .62 + .38 * step(.5, fract(vK * 4. + .25 * sin(vA * 9. - uTime * 30.)));
  vec3 c = mix(vec3(3.4, .75, .28), vec3(1.5, .05, .05), smoothstep(.15, .7, vA)); gl_FragColor = vec4(c * on * line * uHot, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
  const mesh = new THREE.SkinnedMesh(g, mat); mesh.bind(skeleton, new THREE.Matrix4()); mesh.frustumCulled = false; mesh.renderOrder = 5; mesh.visible = false; return mesh;
}
export function makeSparks(n) {
  const g = new THREE.BufferGeometry(), s = new Float32Array(n * 2 * 4), e = new Float32Array(n * 2), P = new Float32Array(n * 6); let q = 11; const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { const v = [r(), r(), r(), i % 3]; for (let j = 0; j < 2; j++) { s.set(v, (i * 2 + j) * 4); e[i * 2 + j] = j; } }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('s', new THREE.BufferAttribute(s, 4)); g.setAttribute('e', new THREE.BufferAttribute(e, 1));
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uOn: { value: 0 }, uO: { value: [0, 1, 2].map(() => new THREE.Vector3()) }, uDir: { value: new THREE.Vector3(0, 0, 1) } },
    vertexShader: `uniform float uT, uOn; uniform vec3 uO[3], uDir; attribute vec4 s; attribute float e; varying float vA; void main(){
  float life = .35 + s.y * .4, t = fract(uT / life + s.x), q = max(t - e * .07, 0.) * life; vec3 o = s.w < .5 ? uO[0] : s.w < 1.5 ? uO[1] : uO[2];
  vec3 v = uDir * (3. + 6. * s.z) + vec3(sin(s.x * 40.) * 1.6, 1.2 + 2.6 * s.y, cos(s.x * 40.) * 1.6); vec3 p = o + v * q + vec3(0., -4.9, 0.) * q * q; p.y = max(p.y, .01);
  vA = (1. - t) * uOn; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
    fragmentShader: `varying float vA; void main(){ gl_FragColor = vec4(vec3(4., 1.9, .6) * vA, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
  const o = new THREE.LineSegments(g, mat); o.frustumCulled = false; o.visible = false; return o;
}
