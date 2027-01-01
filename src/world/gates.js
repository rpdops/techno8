// THE GATES. At every stop a red torii stands across the road and carries an expressway board, the green kind Japan uses.
// What is on the boards is real: the district, how many events, how much prize money, or how many days are left.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { inkMaterial, LIGHT } from '../look/ink.js';
import { at } from './road.js';

const JP = '"Dela Gothic One"', EN = '"Archivo Variable"';
function torii() {
  const g = [], tint = (b, c) => { const n = b.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); b.setAttribute('tint', new THREE.BufferAttribute(a, 3)); b.deleteAttribute('uv'); return b.index ? b.toNonIndexed() : b; };
  const R = '#d5221b', K = '#15131c';
  for (const s of [-1, 1]) {
    const p = new THREE.CylinderGeometry(.48, .6, 11.4, 14); p.rotateZ(s * .028); p.translate(s * 11.7, 5.7, 0); g.push(tint(p, R));
    const b = new THREE.CylinderGeometry(.78, .86, 1.3, 14); b.translate(s * 11.86, .65, 0); g.push(tint(b, K));
  }
  const nuki = new THREE.BoxGeometry(26.4, .8, .5); nuki.translate(0, 8.9, 0); g.push(tint(nuki, R));
  // the two top beams sweep up at the ends
  const sweep = (w, h, d, y, c, lift) => { const b = new THREE.BoxGeometry(w, h, d, 24, 1, 1), p = b.attributes.position; for (let i = 0; i < p.count; i++) { const k = Math.abs(p.getX(i)) / (w / 2); p.setY(i, p.getY(i) + Math.pow(k, 2.6) * lift); if (p.getY(i) > y) p.setX(i, p.getX(i) * 1.01); } b.translate(0, y, 0); b.computeVertexNormals(); g.push(tint(b, c)); };
  sweep(28.4, .75, .85, 11.35, R, 1.0); sweep(30.4, .5, 1.25, 11.98, K, 1.25);
  const s = new THREE.BoxGeometry(.9, 1.7, .5); s.translate(0, 10.1, 0); g.push(tint(s, R));
  const m = mergeGeometries(g); m.computeVertexNormals(); return m;
}

export function boardTexture(draw, w = 1024, h = 400) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const plate = (x, w, h, green = '#0c6b4a') => { x.fillStyle = '#eef3ea'; x.beginPath(); x.roundRect(0, 0, w, h, 34); x.fill(); x.fillStyle = green; x.beginPath(); x.roundRect(10, 10, w - 20, h - 20, 26); x.fill(); x.fillStyle = '#eef3ea'; };
const fit = (x, s, font, size, max) => { do { x.font = font(size); size -= 4; } while (x.measureText(s).width > max && size > 20); };

export function createGates(stops) {
  const group = new THREE.Group(), geo = torii(), mat = inkMaterial({ tint: true, rim: 1.3, spec: .25 }), f = {};
  const inst = new THREE.InstancedMesh(geo, mat, stops.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  const line = new THREE.InstancedMesh(geo, inkMaterial({ color: '#07060c', hull: .05, side: THREE.BackSide }), stops.length);
  const boards = [];
  stops.forEach((s, i) => {
    at(s.d, 0, f); M.compose(f.pos, q.setFromAxisAngle(Y, f.yaw), one); inst.setMatrixAt(i, M); line.setMatrixAt(i, M);
    const tex = boardTexture((x, w, h) => {
      plate(x, w, h, s.board.color); x.textBaseline = 'alphabetic';
      x.fillStyle = '#ffd24a'; x.beginPath(); x.roundRect(38, 40, 170, 78, 14); x.fill(); x.fillStyle = '#0b0a12'; x.textAlign = 'center'; x.font = `900 52px ${EN}`; x.fillText(s.board.tag, 123, 98);
      x.fillStyle = '#eef3ea'; x.textAlign = 'left'; fit(x, s.board.jp, (z) => `${z}px ${/[ァ-ヶ]/.test(s.board.jp) ? JP : '"Yuji Boku"'}`, 96, w - 290); x.fillText(s.board.jp, 240, 110);
      fit(x, s.board.title, (z) => `900 ${z}px ${EN}`, 150, w - 90); x.fillText(s.board.title, 40, 262);
      fit(x, s.board.line, (z) => `700 ${z}px ${EN}`, 62, w - 90); x.fillText(s.board.line, 42, 350);
    });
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
