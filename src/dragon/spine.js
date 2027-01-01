// ONE curve, three lives. The body always follows a path, head first: wound round the standing mark, swooping out of it, then the
// line of a motorcycle, while the tail rolls itself up from the tip into the rear wheel (like a fern, or a carpet).
// Frames: Z runs towards the tail, Y is the ridge, X the right side.
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const WHEEL = { z: 1.3, y: .475, R: .355 };                    // rear wheel: centre, and radius of the tail's centre line
export const TOP = WHEEL.y + WHEEL.R;

function table(curve, ups, n) {                                        // positions + ridge directions at even distances
  const raw = [], len = [0]; const M = n * 4;
  for (let i = 0; i <= M; i++) { const u = i / M; raw.push({ p: curve.getPoint(u), u }); if (i) len.push(len[i - 1] + raw[i].p.distanceTo(raw[i - 1].p)); }
  const L = len[M], P = [], U = []; let k = 0;
  for (let i = 0; i <= n; i++) { const d = L * i / n; while (k < M - 1 && len[k + 1] < d) k++; const f = (d - len[k]) / (len[k + 1] - len[k] || 1), u = mix(raw[k].u, raw[k + 1].u, f);
    P.push(raw[k].p.clone().lerp(raw[k + 1].p, f)); const q = u * (ups.length - 1), a = Math.min(Math.floor(q), ups.length - 2); U.push(ups[a].clone().lerp(ups[a + 1], q - a)); }
  const at = (d, p, up) => { if (d <= 0) { p.copy(P[0]).addScaledVector(_t.subVectors(P[1], P[0]).normalize(), d); up.copy(U[0]); return; }
    if (d >= L) { p.copy(P[n]).addScaledVector(_t.subVectors(P[n], P[n - 1]).normalize(), d - L); up.copy(U[n]); return; }
    const x = d / L * n, i = Math.floor(x), f = x - i; p.lerpVectors(P[i], P[i + 1], f); up.lerpVectors(U[i], U[i + 1], f); };
  return { at, L };
}
const _t = V(0, 0, 0);

// the line of the bike, from the back of the head to the top of the rear wheel
const bikePts = [[0, 1.2, -1.2], [0, 1.16, -.98], [0, 1.02, -.66], [0, .85, -.25], [0, .7, .14], [0, .7, .5], [0, .79, .86], [0, TOP + .02, 1.14], [0, TOP, WHEEL.z]];
const bike = table(new THREE.CatmullRomCurve3(bikePts.map(p => V(...p)), false, 'centripetal'), [V(0, 1, 0), V(0, 1, 0)], 160);
export const FRONT = bike.L, TURNS = WHEEL.R * Math.PI * 4, TIP = .8, TOTAL = FRONT + TURNS + TIP;

// the way out: tail end on the ground -> two turns up the mark -> head over its shoulder -> swoop at the visitor -> down the road
const pts = [], ups = []; const put = (x, y, z, ux, uy, uz) => { pts.push(V(x, y, z)); ups.push(V(ux, uy, uz).normalize()); };
put(1.9, .16, 2.35, 0, 1, 0); put(1.15, .14, 2.0, 0, 1, 0); put(.2, .17, 1.45, 0, 1, .2);
const A0 = Math.PI * .5, TURN = 1.47, N = 18;                          // angle in plan: 0 = +X, PI/2 = front (+Z); climbs clockwise seen from above
for (let i = 1; i <= N; i++) { const f = i / N, a = A0 + .28 + f * Math.PI * 2 * TURN, y = mix(.3, 3.42, Math.pow(f, .95)), w = mix(.74, 1.52, Math.pow(f, .75)), dz = mix(.66, .8, f); put(Math.cos(a) * w, y, Math.sin(a) * dz, Math.cos(a) * .8, .75, Math.sin(a) * .8); }
const helixEnd = pts.length - 1;
put(.52, 3.82, -.55, .3, 1, -.3); put(.3, 3.97, .2, .1, 1, -.1); put(-.02, 3.74, 1.0, 0, 1, -.3);   // head comes over the top and looks out
const headAt = pts.length - 1;
put(-.1, 3.1, 2.5, .2, 1, -.3); put(1.0, 2.0, 4.1, .7, .8, 0); put(1.9, 1.3, 4.9, .6, 1, 0); put(1.75, 1.0, 5.9, -.6, 1, -.4); put(.75, .93, 6.2, -.4, 1, -.5); put(.1, .9, 5.3, -.1, 1, 0);
put(0, .88, 4.0, 0, 1, 0); put(0, .86, 2.4, 0, 1, 0); put(0, .9, .6, 0, 1, 0); put(0, 1.15, -1.2, 0, 1, 0);
const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
const path = table(curve, ups, 700);
let QCOIL = 0; { let best = 1e9; const p = V(0, 0, 0), u = V(0, 0, 0); for (let d = 0; d < path.L; d += .02) { path.at(d, p, u); const e = p.distanceTo(pts[headAt]); if (e < best) { best = e; QCOIL = d; } } }

const pA = V(0, 0, 0), uA = V(0, 0, 0), pB = V(0, 0, 0), uB = V(0, 0, 0), T = V(0, 0, 0), S = V(0, 0, 0), C = V(0, 0, 0), q1 = V(0, 0, 0), q2 = V(0, 0, 0), dummy = V(0, 0, 0);
/** Body length in the coil is what the path offers from the ground to the head; the dragon is that much longer when it is loose. */
export const STRETCH = QCOIL / TOTAL;
export function shape(D, coil, P, U) {
  const c = clamp(coil), w = smooth(.34, 0, c), lam = mix(1, STRETCH, smooth(0, .55, c)), qh = mix(path.L, QCOIL, smooth(.0, 1, clamp((c - .1) / .9) ) * .55 + clamp((c - .1) / .9) * .45);
  const roll = smooth(.46, .0, c), dc = mix(TOTAL - .9, FRONT, roll);
  const base = (d, p, u) => { path.at(qh - d * lam, pA, uA); if (w > 0) { bike.at(d, pB, uB); p.lerpVectors(pA, pB, w); u.lerpVectors(uA, uB, w); } else { p.copy(pA); u.copy(uA); } };
  const turned = (TOTAL - TIP - dc) * lam, R = WHEEL.R, rolled = roll > .001;
  if (rolled) { base(dc - .03, q1, dummy); base(dc + .03, q2, dummy); T.subVectors(q2, q1).normalize(); base(dc, C, dummy); dummy.addScaledVector(T, -dummy.dot(T)).normalize(); S.crossVectors(dummy, T); C.addScaledVector(dummy, -R); q1.copy(dummy); }
  const X = .078;
  for (let i = 0; i < D.length; i++) { const d = D[i];
    if (!rolled || d <= dc) { base(d, P[i], U[i]); continue; }
    const s = (d - dc) * lam, on = Math.min(s, Math.max(turned, 0)), a = on / R, c1 = Math.cos(a), s1 = Math.sin(a);
    const side = -X * smooth(0, 1.8, a) + 2 * X * smooth(5.2, 7.6, a) - X * smooth(10.6, 12.4, a);
    P[i].copy(C).addScaledVector(q1, c1 * R).addScaledVector(T, s1 * R).addScaledVector(S, side); U[i].copy(q1).multiplyScalar(c1).addScaledVector(T, s1);
    const rest = s - on; if (rest > 0) { P[i].addScaledVector(T, c1 * rest).addScaledVector(q1, -s1 * rest).addScaledVector(U[i], rest * rest * .35); } }
}
/** distances of the spine joints along the body, from the head back: loose in front, tight where it becomes a wheel */
export function joints() { const d = []; for (let i = 0; i < 13; i++) d.push(FRONT * i / 13); for (let i = 0; i < 30; i++) d.push(FRONT + TURNS * i / 30); for (let i = 0; i <= 7; i++) d.push(FRONT + TURNS + TIP * i / 7); return d; }
