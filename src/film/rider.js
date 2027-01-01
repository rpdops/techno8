// The same rider, in cloth and leather instead of flat ink. Rides the dragon's own grips and pegs.
import * as THREE from 'three';
import { createRider } from '../rider/rider.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export function createFilmRider(dragon) {
  const r = createRider(), done = new Map(), drop = [];
  r.object.traverse((o) => { if (!o.isMesh) return; if (o.name === 'ink') { drop.push(o); return; } const u = o.material.uniforms; if (!done.has(o.material)) { const c = u.uColor.value, map = u.map.value, spec = u.uSpec.value; done.set(o.material, new THREE.MeshStandardMaterial({ map, color: c, roughness: map ? .62 : spec ? .34 : .55, metalness: spec > .6 ? .9 : 0, envMapIntensity: .8 })); } o.material = done.get(o.material); o.castShadow = o.receiveShadow = true; }); drop.forEach((o) => o.removeFromParent());
  const A = dragon.anchors, p = { hip: V(), lean: .44, roll: 0, turn: 0, nod: -.80, out: .9, toe: .1, hands: { L: V(), R: V() }, feet: { L: V(), R: V() } }, loc = (o, v, y = 0) => { o.getWorldPosition(v); r.object.worldToLocal(v); v.y += y; };
  return { object: r.object, ride(t) { r.object.position.copy(dragon.object.position); r.object.rotation.copy(dragon.object.rotation); r.object.updateMatrixWorld(true); loc(A.seat, p.hip, .12); loc(A.handL, p.hands.L); loc(A.handR, p.hands.R); loc(A.footL, p.feet.L, .1); loc(A.footR, p.feet.R, .1); p.hip.y += Math.sin(t * 31) * .004; p.roll = dragon.pose.lean * .12; r.solve(p); } };
}
