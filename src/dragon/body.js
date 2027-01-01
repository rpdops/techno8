// THE BODY at rest lies straight along +Z (z = distance from the back of the head), ridge up. The spine joints bend it live.
// Plates overlap like fairing: each one flares at its tail end, and the lip of every plate is a bronze line.
import * as THREE from 'three';
import { K } from './head.js';
import { SHEET_V } from './paint.js';
import { FRONT, TURNS, TIP, TOTAL } from './spine.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const curve = (keys) => (x) => { if (x <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (x <= keys[i][0]) { const t = (x - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]); return mix(keys[i - 1][1], keys[i][1], t * t * (3 - 2 * t)); } return keys[keys.length - 1][1]; };
const F = FRONT, W = FRONT + TURNS;
export const SEAT = [1.28, 1.86];
/** thickness as a motorcycle, and as a loose serpent */
export const rBike = curve([[0, .175], [.25, .23], [.62, .375], [.92, .385], [1.35, .265], [1.6, .25], [2.0, .35], [2.25, .27], [F, .1], [F + .5, .09], [W, .082], [W + TIP * .5, .05], [TOTAL, .012]]);
export const rCoil = curve([[0, .175], [.3, .25], [.8, .385], [1.3, .36], [2.1, .38], [F, .345], [F + TURNS * .5, .25], [W, .12], [TOTAL, .02]]);
const SEC = [[0, 1.1], [.4, .98], [.84, .56], [1, .02], [.82, -.56], [.42, -.96], [0, -1.06]];

export function buildBody(B, D, bones, limbs, low) {
  const skin = (p) => { const z = clamp(p.z, 0, D[D.length - 1] - 1e-4); let i = 0; while (i < D.length - 2 && D[i + 1] <= z) i++; const f = (z - D[i]) / (D[i + 1] - D[i]); return [[bones[i], 1 - f], [bones[i + 1], f]]; };
  const keel = curve([[.2, 1], [.7, 1.28], [1.1, 1.35], [1.5, 1.2], [2.0, 1.05], [F, 1]]), flat = curve([[1.05, 1], [1.35, .78], [1.75, .8], [2.0, 1]]), wide = curve([[.2, 1], [.7, 1.06], [1.1, .95], [1.5, .9], [2.0, 1.05], [F, 1.05], [F + .4, 1]]);
  const ring = (d, k, chev) => { const r = rBike(d) * k, out = []; for (let i = 0; i < 12; i++) { const j = i <= 6 ? i : 12 - i, s = i <= 6 ? 1 : -1, [x, y] = SEC[j], z = d + chev * (1 - j / 6) * rBike(d); out.push(V(x * s * r * wide(d), y * r * (y > 0 ? flat(d) : keel(d)), z)); } return out; };
  const uvs = (i, d) => [(i <= 6 ? i : 12 - i) / 6, d / TOTAL * SHEET_V];
  // plates
  const edges = []; let d = 0; while (d < TOTAL - .05) { edges.push(d); d += d < F ? .2 : d < W ? (low ? .19 : .145) : .12; } edges.push(TOTAL);
  B.part(() => { for (let e = 0; e + 1 < edges.length; e++) { const a = edges[e], b = edges[e + 1], m = (a + b) / 2, big = a < F;
    const c0 = .22, A = ring(a, .95, c0), M = ring(m, 1.02, c0), Z = ring(b, big ? 1.1 : 1.08, c0), N = ring(b, .95, c0);
    for (let i = 0; i < 12; i++) { const j = (i + 1) % 12, o = { skin };
      B.quad(A[j], M[j], M[i], A[i], { ...o, uv: [uvs(j, a), uvs(j, m), uvs(i, m), uvs(i, a)] }); B.quad(M[j], Z[j], Z[i], M[i], { ...o, uv: [uvs(j, m), uvs(j, b), uvs(i, b), uvs(i, m)] });
      if (e + 2 < edges.length) B.quad(Z[j], N[j], N[i], Z[i], { ...o, tint: big || e % 2 ? K.bronze : K.bronzeD, glow: .05 }); }
  } });
  // the long bronze line down each flank, kinked like the drawing
  for (const s of [1, -1]) { const P = [[.18, .35, .0], [.5, .3, .12], [.78, .62, 0], [1.0, .1, .1], [1.4, -.05, 0], [1.75, .2, 0], [1.98, .6, 0], [2.3, .2, 0], [F + .15, .1, 0]];
    for (let i = 0; i + 1 < P.length; i++) { const at = (q, w) => { const r = rBike(q[0]) * 1.13, y = q[1] + w, x = Math.abs(y) < 1 ? 1.03 - .5 * y * y : .5; return V(s * x * r * wide(q[0]), y * r, q[0]); }; B.quad(at(P[i], .05), at(P[i + 1], .05), at(P[i + 1], -.05), at(P[i], -.05), { skin, tint: K.bronze, glow: .1, hull: false, face: V(s, .2, 0) }); } }
  // ridge: torn saw teeth. It opens for the saddle, and becomes the tread of the rear wheel
  const fh = curve([[0, .2], [.5, .25], [.95, .2], [1.2, .08], [1.24, 0], [1.9, 0], [1.96, .17], [2.2, .17], [F, .06], [F + .2, .03], [W, .03], [W + .2, .07], [TOTAL, .05]]);
  for (let q = .05, k = 0; q < TOTAL - .05; k++) { const big = q < F, L = big ? .2 : q > W ? .1 : .115, h = fh(q) * (k % 2 && big ? .62 : 1); if (h > .005) { const r = rBike(q) * flat(q); const a0 = V(0, r * .9, q), b0 = V(0, r * .95, q + L * 1.05), t = V(0, r + h, q + L * (big ? 1.35 : 1.0)), w = big ? .034 : .05;
      for (const s of [1, -1]) { const m = V(s * w, r * .86, q + L * .55); B.tri(a0, m, t, { skin, tint: K.lacHi, face: V(s, .1, 0) }); B.tri(m, b0, t, { skin, tint: K.lac, face: V(s, .1, 0) }); } }
    q += big ? .125 : .115; }
  // saddle
  { const [a, b] = SEAT, n = 7, rows = []; for (let i = 0; i <= n; i++) { const t = i / n, z = mix(a, b, t), r = rBike(z) * flat(z), up = r * 1.1 + .035 * Math.sin(Math.PI * Math.min(1, t * 1.15)) + (t > .8 ? (t - .8) * .28 : 0), w = mix(.11, .2, Math.sin(t * Math.PI * .6)); rows.push([V(-w, up - .09, z), V(-w * .75, up, z), V(0, up + .012, z), V(w * .75, up, z), V(w, up - .09, z)]); }
    for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) B.quad(rows[i][k], rows[i + 1][k], rows[i + 1][k + 1], rows[i][k + 1], { skin, tint: i % 2 ? [.22, .02, .025] : [.3, .028, .03], face: V((k - 1.5) * .6, 1, 0) });
    for (const r of [rows[0], rows[n]]) for (let k = 0; k < 4; k++) B.quad(r[k], r[k + 1], r[k + 1].clone().add(V(0, -.07, 0)), r[k].clone().add(V(0, -.07, 0)), { skin, tint: K.bronze, face: V(0, 0, r === rows[0] ? -1 : 1) }); }
  // tail tuft: torn flames of hair
  for (let k = 0; k < 7; k++) { const a = (k - 3) * .5, L = .42 - Math.abs(k - 3) * .05, z = TOTAL - .3 + (k % 2) * .06; B.spike(V(Math.sin(a) * .02, Math.cos(a) * .02, z), V(Math.sin(a) * L * .32, .03 + Math.cos(a) * L * .32, Math.min(z + L, TOTAL + .1)), V(Math.cos(a), -Math.sin(a), 0), .07, .03, { skin, tint: k % 2 ? K.bronze : K.lac }); }

  // limbs: upper and lower lie along -Y, hand points to -Z with the palm down. Haunches and shoulders are broad plates.
  for (const L of limbs) { const { b, L1, L2, hind } = L, T = L1 + L2;
    const sk = (p) => { const y = -p.y, f = clamp((y - L1 + .07) / .14); return f <= 0 ? [[b.up, 1]] : f >= 1 ? [[b.lo, 1]] : [[b.up, 1 - f], [b.lo, f]]; };
    const prof = hind ? [[-.13, .07, .1], [-.05, .15, .2], [.1, .175, .235], [.26, .14, .19], [L1 - .06, .09, .125], [L1 + .05, .085, .115], [L1 + .18, .075, .1], [T - .12, .05, .06], [T, .05, .055]]
      : [[-.13, .07, .1], [-.05, .14, .19], [.08, .155, .21], [.22, .115, .15], [L1 - .05, .08, .105], [L1 + .06, .09, .115], [L1 + .2, .075, .095], [T - .1, .05, .06], [T, .05, .055]];
    const n = 8, R = prof.map(([y, rx, rz]) => [y, rx * 1.16, rz * 1.2]).map(([y, rx, rz]) => { const r = []; for (let i = 0; i < n; i++) { const a = -(i + .5) / n * Math.PI * 2; r.push(V(Math.cos(a) * rx, -y, Math.sin(a) * rz)); } return r; });
    B.loft(R, { skin: sk, flip: true, tint: (p) => p.z < 0 ? K.lacHi : K.lac }, V(0, .16, 0), V(0, -T - .02, 0));
    // torn points: elbow, and the back edge of the haunch
    for (const [y, l, w] of [[L1, hind ? .1 : .2, .12], [L1 + .13, .1, .09], [.1, .11, .14], [.24, .1, .12]]) { const z0 = hind && y === L1 ? -.1 : (y < L1 ? .16 : .08), dir = hind && y === L1 ? -1 : 1; B.spike(V(0, -y, z0 * (y < L1 ? 1 : 1)), V(0, -y + .1, z0 + dir * l), V(0, 1, 0), w, .05, { skin: sk, tint: K.lac }); }
    // bronze blade down the outside of the limb
    for (const s of [1, -1]) { const x = (y) => { let i = 0; while (i < prof.length - 2 && prof[i + 1][0] < y) i++; const t = clamp((y - prof[i][0]) / (prof[i + 1][0] - prof[i][0])); return mix(prof[i][1], prof[i + 1][1], t) * 1.16 * .935 + .006; };
      const Z = [[.02, -.1, 0], [.2, -.05, .02], [L1, .035, .03], [L1 + .2, -.01, .016], [T - .08, .0, 0]]; for (let i = 0; i + 1 < Z.length; i++) { const A = Z[i], C = Z[i + 1]; B.quad(V(s * x(A[0]), -A[0], A[1] - A[2]), V(s * x(C[0]), -C[0], C[1] - C[2]), V(s * x(C[0]), -C[0], C[1] + C[2]), V(s * x(A[0]), -A[0], A[1] + A[2]), { skin: sk, tint: K.bronze, glow: .1, hull: false, face: V(s, 0, 0) }); } }
    // hand: heavy palm, three long fingers, claws of bone
    const H = [[b.hand, 1]]; B.loft([[.055, .045, .05], [.07, .05, -.03], [.1, .052, -.12], [.085, .035, -.17]].map(([w, h, z]) => [V(w, h * .6, z), V(w * .5, h, z), V(-w * .5, h, z), V(-w, h * .6, z), V(-w, -h * .6, z), V(w, -h * .6, z)]), { skin: H, flip: true, tint: K.lacHi }, V(0, 0, .07), V(0, 0, -.18));
    b.fing.forEach(([f1, f2], i) => { const x = L.fx[i], k = i === 1 ? 1.12 : 1, l1 = .15 * k, l2 = .13 * k;
      B.tube([[x, .01, -.12, .045], [x, .03, -.12 - l1 * .5, .042], [x, .01, -.12 - l1, .05]], 6, { skin: [[f1, 1]], tint: K.lac }); B.tube([[x, .012, -.12 - l1 + .02, .047], [x, .016, -.12 - l1 - l2 * .55, .04], [x, .0, -.12 - l1 - l2, .038]], 6, { skin: [[f2, 1]], tint: K.lacHi });
      B.tube([[x, .012, -.1 - l1 - l2, .038], [x, .01, -.19 - l1 - l2, .032], [x, -.045, -.265 - l1 - l2, .018], [x, -.115, -.29 - l1 - l2, 0]], 5, { skin: [[f2, 1]], tint: K.bone }); B.tube([[x, .05, -.1 - l1, .02], [x, .09, -.07 - l1, 0]], 4, { skin: [[f1, 1]], tint: K.bronze }); });
  }
}

/** the flaming pearl, and the ring that runs round it: the front wheel */
export function buildPearl(B, b, low) {
  const P = { skin: [[b.pearl, 1]] }, R = { skin: [[b.ring, 1]] };
  B.add(new THREE.IcosahedronGeometry(.088, low ? 1 : 2), { ...P, tint: [1, .2, .03], glow: 1.25 });
  const torus = (r, t, w, n, m, o, sq = 1) => { const rings = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, g = []; for (let k = 0; k < m; k++) { const q = (k + .5) / m * Math.PI * 2, rr = r + Math.cos(q) * t; g.push(V(Math.sin(q) * w, Math.cos(a) * rr, Math.sin(a) * rr)); } rings.push(g); } rings.push(rings[0]); B.loft(rings, o); };
  torus(.365, .088, .115, low ? 20 : 30, 8, { ...R, tint: (p) => Math.abs(p.x) > .1 && p.length() < .37 ? K.bronzeD : K.lac });
  torus(.272, .018, .05, low ? 20 : 30, 4, { ...R, tint: [1, .1, .012], glow: 1.5, hull: false });
  const n = low ? 10 : 15; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, c = V(0, Math.cos(a), Math.sin(a)), t = V(0, -Math.sin(a), Math.cos(a)); for (const s of [1, -1]) { const q = c.clone().multiplyScalar(.455).addScaledVector(V(1, 0, 0), s * .045); B.spike(q.clone().addScaledVector(t, -.05), q.clone().addScaledVector(t, .05).addScaledVector(c, .012), V(1, 0, 0), .08, .03, { ...R, tint: K.bronze, hull: false });
      const e = c.clone().multiplyScalar(.37).addScaledVector(V(1, 0, 0), s * .116); B.spike(e.clone().addScaledVector(c, -.05), e.clone().addScaledVector(c, .05).addScaledVector(t, .05), t, .03, .01, { ...R, tint: K.bronze, glow: .15, hull: false }); } }
  // flames: cut-paper licks thrown back off the top of the ring
  b.flames.forEach((f, i) => { const n = b.flames.length, a = mix(-.75, 1.25, i / (n - 1)), c = V(0, Math.cos(a), Math.sin(a)), t = V(0, -Math.sin(a), Math.cos(a)), L = .26 + .16 * Math.sin(i * 2.4) ** 2, x = (i % 2 ? 1 : -1) * .07;
    const q = (r, k) => c.clone().multiplyScalar(.43 + r).addScaledVector(t, k).setX(x), pts = [[0, -.06], [.05, 0], [.085, .08], [.12, L], [.055, .11], [.01, .08]].map(([r, k]) => q(r, k));
    for (const s of [0, 1]) for (let k = 1; k + 1 < pts.length; k++) B.tri(pts[0], pts[k], pts[k + 1], { skin: [[f, 1]], tint: i % 3 ? [1, .08, .01] : [1, .17, .02], glow: 1.4, hull: false, flip: !!s }); });
}
