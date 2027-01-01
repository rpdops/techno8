// The red gate that stands at every stop: 24 m wide, 12 m high, its two top beams sweeping up. Colours are in the `tint` attribute.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export function torii() {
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
