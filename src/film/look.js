// Light for the film shots. The world the lacquer reflects is a tiny made-up night street, drawn once by the graphics card: no download.
import * as THREE from 'three';
export function nightStreet(renderer, { warm = 1, cool = 1, red = 1 } = {}) {
  const s = new THREE.Scene(); s.background = new THREE.Color('#05080f'); const put = (w, h, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  put(3, 1.2, -4, 6, 3, '#ffb56a', 9 * warm); put(3, 1.2, 5, 6.5, -4, '#ffb56a', 7 * warm); put(.5, 7, -9, 3, -3, '#ff2a1c', 7 * red); put(.5, 6, 9, 2, 4, '#ff2a1c', 5 * red); put(8, 10, 0, 5, 14, '#ff6a32', 1.3 * warm); put(.35, 5, 8, 3, -7, '#58d7ff', 6 * cool); put(.35, 6, -7, 2.5, 8, '#58d7ff', 4 * cool); put(26, 5, 0, 13, 0, '#26406a', .9 * cool);
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 11 + i % 4; put(.5, .8, Math.cos(a) * r, .5 + (i * 1.7) % 7, Math.sin(a) * r, i % 3 ? '#ffd9a0' : '#8fc7ff', 2.2); }
  const fl = new THREE.Mesh(new THREE.CircleGeometry(30, 24), new THREE.MeshBasicMaterial({ color: '#06060a' })); fl.rotation.x = -Math.PI / 2; fl.position.y = -1; s.add(fl);
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, .025).texture; p.dispose(); return t;
}
