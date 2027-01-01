// Short bright streaks, each on its own clock. dragon.js says where they start and which way they fly.
import * as THREE from 'three';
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
