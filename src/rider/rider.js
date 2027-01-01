// THE RIDER. Seen from behind almost always, so the jacket is the face: worn crimson, plum shoulder panels with steel studs,
// a dark collar plate reading 赤龍 (red dragon), a small valve box with yellow leads, and the Technovate mark on the back.
// Every limb hangs between two points (two-bone reach), so the hands and feet really hold the dragon whatever it does.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { inkMaterial, inkLine } from '../look/ink.js';

export const MARK = 'M0 5 301 101 316 536 341 689 365 537 380 98 682 0 589 326 493 482 557 147 469 178 433 541 342 854 247 533 211 180 130 156 194 494 87 317Z'; // 682 x 854
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** A tube through elliptical rings [y, rx, rz, z offset, x offset]; u runs round it, .5 = the back (+Z). */
function loft(rings, seg = 18, cap = true) {
  const P = [], U = [], I = [], n = rings.length, y0 = rings[0][0], y1 = rings[n - 1][0];
  rings.forEach(([y, rx, rz, oz = 0, ox = 0]) => { for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2 - Math.PI; P.push(ox + Math.sin(a) * rx, y, oz + Math.cos(a) * rz); U.push(i / seg, (y - y0) / (y1 - y0)); } });
  for (let r = 0; r < n - 1; r++) for (let i = 0; i < seg; i++) { const a = r * (seg + 1) + i, b = a + seg + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
  if (cap) for (const [r, f] of [[0, 1], [n - 1, 0]]) { const [y, , , oz = 0, ox = 0] = rings[r], c = P.length / 3; P.push(ox, y, oz); U.push(.5, r ? 1 : 0); for (let i = 0; i < seg; i++) { const a = r * (seg + 1) + i; f ? I.push(c, a + 1, a) : I.push(c, a, a + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  // close the seam's normals
  const N = g.attributes.normal; for (let r = 0; r < n; r++) { const a = r * (seg + 1), b = a + seg, v = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); }
  return g;
}

function scribble(x, w, h, n, col, seed = 3) {             // short broken pen marks, like the drawing
  let s = seed * 991; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; x.strokeStyle = col; x.lineCap = 'round';
  for (let i = 0; i < n; i++) { let a = r() * w, b = r() * h, d = r() * 6.3; x.lineWidth = .8 + r() * 2; x.beginPath(); x.moveTo(a, b); for (let k = 0; k < 3; k++) { d += (r() - .5) * 1.6; x.lineTo(a += Math.cos(d) * (5 + r() * 15), b += Math.sin(d) * (5 + r() * 15)); } x.stroke(); }
}
function paintJacket() {
  const c = document.createElement('canvas'); c.width = 1536; c.height = 768; const x = c.getContext('2d'), W = 1536, H = 768;
  x.fillStyle = '#c03a40'; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(${i % 2 ? '150,34,46' : '214,84,76'},.10)`; x.beginPath(); x.ellipse((i * 397) % W, (i * 263) % H, 40 + i % 70, 16 + i % 40, i, 0, 7); x.fill(); }
  const g = x.createLinearGradient(0, H, 0, H * .55); g.addColorStop(0, 'rgba(70,12,34,.60)'); g.addColorStop(1, 'rgba(70,12,34,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);      // hem in shade
  // plum shoulder panels: both flanks
  for (const s of [-1, 1]) { x.fillStyle = '#86234c'; x.beginPath(); x.moveTo(W / 2 + s * 262, 0); x.lineTo(W / 2 + s * 430, 0); x.lineTo(W / 2 + s * 400, 300); x.lineTo(W / 2 + s * 320, 250); x.closePath(); x.fill(); x.lineWidth = 5; x.strokeStyle = '#2b0a16'; x.stroke();
    for (let i = 0; i < 9; i++) { x.lineWidth = 2; x.beginPath(); x.moveTo(W / 2 + s * (285 + i * 3), 24 + i * 27); x.lineTo(W / 2 + s * (415 - i * 3), 16 + i * 30); x.stroke(); } }
  scribble(x, W, H, 420, 'rgba(58,10,22,.50)'); scribble(x, W, H, 120, 'rgba(240,140,120,.35)', 8);
  // yoke seam and side seams
  x.strokeStyle = '#3a0c18'; x.lineWidth = 6; x.beginPath(); x.moveTo(W * .30, 92); x.quadraticCurveTo(W / 2, 138, W * .70, 92); x.stroke(); for (const s of [-1, 1]) { x.beginPath(); x.moveTo(W / 2 + s * 300, 240); x.quadraticCurveTo(W / 2 + s * 270, 500, W / 2 + s * 290, H); x.stroke(); }
  x.fillStyle = '#4b1122'; x.fillRect(0, H - 74, W, 74); for (let i = 0; i < W; i += 13) { x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(i, H - 70, 5, 70); }
  // the mark, in bone, worn at the edges
  const mh = 400, k = mh / 854; x.save(); x.translate(W / 2 - 341 * k, 172); x.scale(k, k); const p = new Path2D(MARK); x.fillStyle = '#f6ecd6'; x.fill(p); x.lineWidth = 13; x.strokeStyle = '#2b0a16'; x.stroke(p); x.clip(p); x.scale(1 / k, 1 / k); scribble(x, 340, 420, 64, 'rgba(192,58,64,.55)', 5); x.restore();
  // the valve box and its leads, left shoulder
  x.strokeStyle = '#e0913a'; x.lineWidth = 9; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(548 + i * 15, 0); x.quadraticCurveTo(530 + i * 18, 50, 556 + i * 15, 96); x.stroke(); }
  x.fillStyle = '#6f6672'; x.fillRect(520, 88, 104, 92); x.lineWidth = 6; x.strokeStyle = '#1c1018'; x.strokeRect(520, 88, 104, 92); x.fillStyle = '#f6ecd6'; x.beginPath(); x.arc(562, 126, 7, 0, 7); x.fill(); x.fillRect(575, 140, 26, 5);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function paintCollar() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 160; const x = c.getContext('2d');
  x.fillStyle = '#a92f38'; x.fillRect(0, 0, 1024, 160); scribble(x, 1024, 160, 90, 'rgba(58,10,22,.5)');
  x.fillStyle = '#3c0f1c'; x.beginPath(); x.moveTo(322, 80); x.lineTo(352, 26); x.lineTo(672, 26); x.lineTo(702, 80); x.lineTo(672, 134); x.lineTo(352, 134); x.closePath(); x.fill(); x.lineWidth = 6; x.strokeStyle = '#1c060e'; x.stroke();
  x.fillStyle = '#f6ecd6'; x.font = '92px "Yuji Boku"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('赤', 420, 82); x.fillText('龍', 604, 82);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function paintSleeve() {
  const c = document.createElement('canvas'); c.width = c.height = 384; const x = c.getContext('2d'); x.fillStyle = '#b8363d'; x.fillRect(0, 0, 384, 384); scribble(x, 384, 384, 150, 'rgba(58,10,22,.55)', 6);
  for (const y of [70, 150, 236, 318]) { x.strokeStyle = '#4a0f1e'; x.lineWidth = 7; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(120, y + 24, 250, y - 22, 384, y); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function createRider() {
  const root = new THREE.Group(), M = {
    jacket: inkMaterial({ map: paintJacket(), rim: 1 }), collar: inkMaterial({ map: paintCollar(), rim: .8 }), sleeve: inkMaterial({ map: paintSleeve(), rim: 1 }),
    pants: inkMaterial({ color: '#241a2a', rim: 1.2 }), boot: inkMaterial({ color: '#15121b', rim: 1.3, spec: .5 }), glove: inkMaterial({ color: '#1d1822', rim: 1.1 }),
    skin: inkMaterial({ color: '#e0a47c', rim: .7 }), hair: inkMaterial({ color: '#1e0c10', rim: 1.1 }), steel: inkMaterial({ color: '#8b8590', rim: 1, spec: .8 }),
  };
  const mesh = (g, m, w = .012) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; inkLine(o, w); return o; };
  // torso: origin at the hips, back towards +Z
  const torso = new THREE.Group(); root.add(torso);
  torso.add(mesh(loft([[-.04, .205, .165], [.03, .222, .182], [.09, .215, .178], [.22, .248, .198, .012], [.36, .288, .212, .022], [.46, .302, .206, .022], [.535, .272, .186, .012], [.585, .185, .156, 0], [.60, .15, .13, 0]], 26), M.jacket));
  torso.add(mesh(loft([[.555, .172, .152, .004], [.60, .168, .150, .008], [.685, .158, .142, .012], [.69, .140, .124, .012], [.63, .135, .118, .008]], 24, false), M.collar, .009));
  for (const s of [-1, 1]) { const st = new THREE.CylinderGeometry(.045, .052, .03, 12); st.rotateZ(Math.PI / 2); st.translate(s * .318, .44, .05); torso.add(mesh(st, M.steel, .007)); }
  // head
  const head = new THREE.Group(); head.position.set(0, .675, -.005); head.scale.setScalar(1.1); torso.add(head);
  head.add(mesh(loft([[-.06, .060, .062, .012], [.02, .062, .066, .004], [.05, .070, .092, -.022], [.10, .082, .106, -.018], [.17, .090, .112, -.008], [.24, .084, .104, 0], [.285, .05, .066, .004]], 16), M.skin, .007));
  for (const s of [-1, 1]) { const e = new THREE.SphereGeometry(.03, 8, 6); e.scale(.4, 1, .7); e.translate(s * .092, .13, .012); head.add(mesh(e, M.skin, .005)); }
  const hg = [], cap = new THREE.SphereGeometry(.118, 18, 12); cap.scale(1, 1.04, 1.12); cap.translate(0, .185, .012);
  { const p = cap.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) < -.05 && p.getY(i) < .20) { p.setZ(i, -.05); } } hg.push(cap.toNonIndexed());
  const lock = (ax, ay, len, r) => { const c = new THREE.ConeGeometry(r, len, 5); c.translate(0, len * .36, 0); const d = V(Math.sin(ax) * Math.cos(ay), Math.sin(ay), Math.cos(ax) * Math.cos(ay)); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().lerp(V(.15, -.35, .75), .46).normalize())); c.translate(d.x * .088, .185 + d.y * .09, .012 + d.z * .10); hg.push(c.toNonIndexed()); };
  let sd = 5; const rr = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  for (let i = 0; i < 46; i++) { const a = i * 2.4, y = -.35 + 1.8 * (i / 46); lock(a + rr() * .4, Math.min(1.45, y), .070 + rr() * .040, .034 + rr() * .020); }
  hg.forEach((g) => g.deleteAttribute('uv')); const hair = mergeGeometries(hg); head.add(mesh(hair, M.hair, .007));
  // limbs: built along +Y from 0 to 1, stretched between their two points
  const limb = (rings, m, seg = 12) => { const o = mesh(loft(rings, seg), m); o.userData.len = 1; root.add(o); return o; };
  const L = {};
  for (const s of ['L', 'R']) {
    L['ua' + s] = limb([[-.10, .07, .07], [-.02, .108, .108], [.12, .112, .112], [.34, .092, .096], [.52, .096, .100], [.78, .080, .084], [1.02, .074, .076]], M.sleeve);
    L['fa' + s] = limb([[-.06, .072, .072], [.10, .084, .086], [.38, .080, .080], [.62, .068, .070], [.80, .060, .060], [.86, .066, .066], [.97, .060, .060]], M.sleeve);
    L['hd' + s] = limb([[-.3, .030, .032], [.1, .040, .046], [.6, .046, .056], [1.0, .034, .044]], M.glove, 8);
    L['th' + s] = limb([[-.10, .10, .11], [.05, .116, .122], [.40, .102, .106], [.80, .082, .086], [1.05, .074, .080]], M.pants);
    L['sh' + s] = limb([[-.06, .076, .080], [.20, .080, .088], [.44, .070, .078], [.50, .082, .088], [.90, .066, .072], [1.0, .064, .070]], M.pants);
    const b = loft([[-.02, .058, .066, .0], [-.06, .060, .120, -.05], [-.105, .062, .150, -.075], [-.14, .064, .152, -.075]], 12); L['bt' + s] = mesh(b, M.boot, .010); root.add(L['bt' + s]);
  }
  const Y = V(0, 1, 0), d = V(), q = new THREE.Quaternion(), mid = { L: V(), R: V() }, t1 = V(), t2 = V(), t3 = V();
  const span = (o, a, b) => { d.subVectors(b, a); const l = d.length(); o.position.copy(a); o.quaternion.setFromUnitVectors(Y, d.divideScalar(l)); o.scale.set(1, l, 1); };
  function bend(a, c, l1, l2, pole, out) {                     // where the elbow or knee goes
    t1.subVectors(c, a); let l = t1.length(); const m = (l1 + l2) * .999; if (l > m) { c.copy(a).addScaledVector(t1, m / l); l = m; t1.subVectors(c, a); } t1.normalize();
    const k = (l1 * l1 - l2 * l2 + l * l) / (2 * l), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)); t2.copy(pole).addScaledVector(t1, -pole.dot(t1)).normalize();
    return out.copy(a).addScaledVector(t1, k).addScaledVector(t2, h);
  }
  const S = { hip: V(), lean: 0, turn: 0, twist: 0, hL: V(), hR: V(), fL: V(), fR: V() };
  const sh = V(), hp = V(), el = V(), pole = V(), hand = V();
  /** hips, hands and feet in the rider's own space; lean = forward angle of the back, turn = head yaw, roll = sideways */
  function solve({ hip, lean, roll = 0, turn = 0, nod = 0, hands, feet, out = .5, toe = 0 }) {
    torso.position.copy(hip); torso.rotation.set(-lean, 0, -roll, 'YXZ'); torso.updateMatrix(); head.rotation.set(lean * .72 + nod, turn, roll * .6, 'YXZ');
    for (const s of ['L', 'R']) {
      const k = s === 'L' ? -1 : 1;
      sh.set(k * .262, .47, .01).applyMatrix4(torso.matrix); hand.copy(hands[s]); pole.set(k * out, -.55, .55); bend(sh, hand, .30, .29, pole, el); span(L['ua' + s], sh, el); span(L['fa' + s], el, hand);
      t3.subVectors(hand, el).normalize().multiplyScalar(.11).add(hand); span(L['hd' + s], hand, t3);
      hp.set(k * .105, .0, 0).applyMatrix4(torso.matrix); hand.copy(feet[s]); pole.set(k * .38, .25, -1); bend(hp, hand, .44, .44, pole, el); span(L['th' + s], hp, el); span(L['sh' + s], el, hand);
      L['bt' + s].position.copy(hand); L['bt' + s].rotation.set(0, k * -toe, 0);
    }
  }
  return { object: root, solve, head, torso, L };
}
/** Standing with the back to us, weight on one leg, hands loose: the poster's figure. */
export const STAND = { hip: V(0, .93, 0), lean: .03, roll: .03, turn: .22, nod: -.10, out: 1.1, toe: .28,
  hands: { L: V(-.47, .80, -.06), R: V(.45, .78, .06) }, feet: { L: V(-.15, .12, -.10), R: V(.17, .12, .12) } };
