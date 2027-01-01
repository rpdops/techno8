// THE GATES. At every stop a red torii stands across the road and carries an expressway board, the green kind Japan uses.
// What is on the boards is real: the district, how many events, how much prize money, or how many days are left.
import * as THREE from 'three';
import { torii } from './torii.js';
import { inkMaterial, LIGHT } from '../look/ink.js';
import { at } from './road.js';
import { boardTexture } from './signs.js';

export function createGates(stops) {
  const group = new THREE.Group(), geo = torii(), mat = inkMaterial({ tint: true, rim: 1.3, spec: .25 }), f = {};
  const inst = new THREE.InstancedMesh(geo, mat, stops.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  const line = new THREE.InstancedMesh(geo, inkMaterial({ color: '#07060c', hull: .05, side: THREE.BackSide }), stops.length);
  const boards = [];
  stops.forEach((s, i) => {
    at(s.d, 0, f); M.compose(f.pos, q.setFromAxisAngle(Y, f.yaw), one); inst.setMatrixAt(i, M); line.setMatrixAt(i, M);
    const tex = boardTexture(s.board);
    const b = new THREE.Mesh(new THREE.PlaneGeometry(10.2, 4), new THREE.ShaderMaterial({ uniforms: { ...LIGHT, map: { value: tex } }, transparent: true, side: THREE.DoubleSide,
      vertexShader: 'varying vec2 vUv; varying float vD; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.); vD = length(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform sampler2D map; uniform vec3 uFogCol; uniform float uFog; varying vec2 vUv; varying float vD; void main(){ vec4 t = texture2D(map, vUv); if (t.a < .3) discard; float fog = 1. - exp(-pow(vD * uFog, 1.6));
        vec3 c = gl_FrontFacing ? t.rgb * (.62 + .25 * vUv.y) : vec3(.02,.022,.035); gl_FragColor = vec4(mix(c, uFogCol, fog * .8), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
    b.position.copy(f.pos); b.rotation.y = f.yaw; b.translateX(1.2); b.translateZ(.6); b.position.y = 6.75; group.add(b); boards.push(b);
  });
  inst.frustumCulled = line.frustumCulled = false; group.add(inst, line);
  return { group, boards };
}
