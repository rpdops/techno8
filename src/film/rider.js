// The same rider, in cloth and leather instead of flat ink. Rides the dragon's own grips and pegs, or stands.
// Goggles and a red neck cloth are new: in the head-on charge the face is in the picture, and it was blank.
import * as THREE from 'three';
import { createRider, STAND } from '../rider/rider.js';
import { painted } from './props.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export function createFilmRider(dragon) {
  const r = createRider(), done = new Map(), drop = [];
  r.object.traverse((o) => { if (!o.isMesh) return; if (o.name === 'ink') { drop.push(o); return; } const u = o.material.uniforms; if (!done.has(o.material)) { const c = u.uColor.value, map = u.map.value, spec = u.uSpec.value; done.set(o.material, painted(new THREE.MeshStandardMaterial({ map, color: c, roughness: map ? .62 : spec ? .34 : .55, metalness: spec > .6 ? .9 : 0, envMapIntensity: .8 }), { scale: map ? 26 : 34, tone: map ? .26 : .5, tilt: .30 })); } o.material = done.get(o.material); o.castShadow = o.receiveShadow = true; }); drop.forEach((o) => o.removeFromParent());
  const band = (r0, y, h, bulge, a0, a1, mat) => { const g = new THREE.CylinderGeometry(r0, r0, h, 40, 6, true, a0, a1 - a0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i) / h * 2, k = 1 + bulge * (1 - v * v); p.setXYZ(i, p.getX(i) * k * .90, p.getY(i) + y, p.getZ(i) * k * 1.13); } g.computeVertexNormals(); const o = new THREE.Mesh(g, mat); o.castShadow = true; return o; };
  const cloth = painted(new THREE.MeshStandardMaterial({ color: '#7d1a20', roughness: .7, side: THREE.DoubleSide }), { scale: 40, tone: .4, tilt: .4 }), strap = new THREE.MeshStandardMaterial({ color: '#0e0b10', roughness: .6, side: THREE.DoubleSide }), glass = new THREE.MeshStandardMaterial({ color: '#1a0d08', roughness: .08, metalness: .9, envMapIntensity: 2.6, side: THREE.DoubleSide });
  r.head.add(band(.118, .045, .125, .10, 0, 6.2832, cloth), band(.1215, .155, .030, .03, 0, 6.2832, strap), band(.122, .152, .070, .10, Math.PI - 1.16, Math.PI + 1.16, strap), band(.1255, .152, .050, .11, Math.PI - 1.04, Math.PI + 1.04, glass));
  const A = dragon.anchors, p = { hip: V(), lean: .44, roll: 0, turn: 0, nod: -.52, out: .9, toe: .1, hands: { L: V(), R: V() }, feet: { L: V(), R: V() } }, loc = (o, v, y = 0) => { o.getWorldPosition(v); r.object.worldToLocal(v); v.y += y; };
  const armR = [r.L.faR, r.L.hdR];
  return { object: r.object, armR, STAND,
    stand(pos, yaw, t) { armR.forEach((o) => { o.visible = true; }); r.object.position.copy(pos); r.object.rotation.set(0, yaw, 0); r.object.updateMatrixWorld(true); const b = Math.sin(t * 1.5) * .006; r.solve({ ...STAND, hip: V(0, .93 + b, 0), nod: -.34 }); },
    ride(t, { lean = .44, nod = -.52, turn = 0, roll = 0, tight = 0 } = {}) { armR.forEach((o) => { o.visible = true; }); Object.assign(p, { lean, nod, turn }); r.object.position.copy(dragon.object.position); r.object.rotation.copy(dragon.object.rotation); if (tight) r.object.quaternion.multiply(dragon.film.old.parent.quaternion); r.object.updateMatrixWorld(true); loc(A.seat, p.hip, .12); loc(A.handL, p.hands.L); loc(A.handR, p.hands.R); loc(A.footL, p.feet.L, .1); loc(A.footR, p.feet.R, .1); p.hip.y += Math.sin(t * 31) * .004; p.roll = dragon.pose.lean * .12 + roll; r.solve(p); } };
}
