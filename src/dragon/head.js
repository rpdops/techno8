// THE FACE. The brows, eyes, lips, nose folds and cheek fur are the user's approved drawing (ref/side-eye.svg), cut out as plates and
// bent round an angular skull. Head space: nose at -Z, origin at the joint with the neck. Metres.
import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { col } from './geo.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), mix = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const K = { lac: col('#221e31'), lacHi: col('#3a3450'), ink: col('#0d0b14'), bronze: col('#d0924a'), bronzeD: col('#8d5a2a'), bone: col('#fff3da'), red: col('#d3221f'), redD: col('#6d0c14'), mint: col('#abf1bb') };

const BROW = 'M388 570Q384 451 504 428Q465 471 515 463Q562 458 579 394Q604 426 585 463Q653 462 708 377C707 516 571 571 433 550Q411 547 388 570Z';
const BROW_CUT = 'M450 512Q566 508 667 443Q588 551 450 512Z';
const EYE = 'M397 552Q440 541 500 538Q575 530 640 474C650 641 421 692 397 552Z';
const LIP = 'M607 800C730 705 641 640 570 688S431 809 318 837C447 782 480 692 558 648C618 606 651 646 668 628Q739 769 607 800Z';
const FUR = 'M700 760L690 690L754 657L904 590L866 644L980 666L884 675L969 759L867 734L907 816L797 776L834 855L727 789Z';
const FOLD1 = 'M330 492Q327 394 415 353Q352 423 330 492Z', FOLD2 = 'M378 445Q405 381 477 364Q424 395 378 445Z';
const WR1 = 'M198 649Q236 614 302 658Q335 684 380 677Q335 704 287 672Q237 640 198 649Z', WR2 = 'M185 702Q226 664 287 701Q319 721 353 719Q314 742 270 719Q226 693 185 702Z';
const NOS1 = 'M213 831Q247 783 269 798Q290 818 252 820Z';
const loader = new SVGLoader();
const shapeOf = (d) => loader.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`).paths[0].toShapes()[0];
const plate = (d, seg = 5, bevel = 5) => { const g = new THREE.ExtrudeGeometry(shapeOf(d), { depth: 1, steps: 1, curveSegments: seg, bevelEnabled: bevel > 0, bevelSegments: 1, bevelSize: bevel, bevelOffset: -bevel, bevelThickness: .45 }); return g; };   // z: -.45 .. 1.45

// the bent sheet the eye and the brow sit on: u, v are the drawing's own coordinates
const E0 = V(.072, 0, -.60), E1 = V(.215, 0, -.53), E2 = V(.272, 0, -.235);
function eyeSheet(u, v, off, out) {
  const a = (u - 388) / 320, b = 1 - a, x = b * b * E0.x + 2 * a * b * E1.x + a * a * E2.x, z = b * b * E0.z + 2 * a * b * E1.z + a * a * E2.z;
  let tx = 2 * b * (E1.x - E0.x) + 2 * a * (E2.x - E1.x), tz = 2 * b * (E1.z - E0.z) + 2 * a * (E2.z - E1.z); const l = Math.hypot(tx, tz); tx /= l; tz /= l;
  const y = .155 - (v - 560) * .00128 + .085 * a, lean = Math.max(0, y - .12) * .2 - Math.max(0, y - .27) * .7;   // it hangs over the eye, then folds back onto the skull
  return out.set(x + tz * off + lean * tz, y, z - tx * off - lean * tx);
}
const sideSheet = (u, v, off, out) => { const z = mix(-.86, -.185, (u - 318) / 372), y = .035 - (v - 628) * .00088; return out.set(sideX(z, y) + off, y, z); };
// skull sections: z, then half profile from the crown to the palate
const SK = [[-.93, [0, -.02], [.04, -.02], [.075, -.045], [.085, -.09], [.075, -.135], [0, -.14]], [-.76, [0, .045], [.045, .042], [.085, .01], [.118, -.05], [.118, -.125], [0, -.135]], [-.62, [0, .125], [.05, .12], [.09, .07], [.15, -.03], [.152, -.115], [0, -.125]],
  [-.52, [0, .225], [.06, .225], [.1, .17], [.18, .0], [.178, -.1], [0, -.115]], [-.38, [0, .31], [.13, .3], [.2, .21], [.225, .0], [.215, -.085], [0, -.11]], [-.22, [0, .345], [.16, .33], [.24, .22], [.262, .01], [.245, -.1], [0, -.14]],
  [-.06, [0, .315], [.12, .305], [.225, .2], [.258, .01], [.22, -.15], [0, -.2]], [.1, [0, .22], [.1, .215], [.18, .13], [.205, -.01], [.16, -.17], [0, -.22]], [.2, [0, .14], [.07, .13], [.12, .08], [.14, -.02], [.1, -.13], [0, -.16]]];
function sideX(z, y) { let i = 0; while (i < SK.length - 2 && SK[i + 1][0] < z) i++; const f = clamp((z - SK[i][0]) / (SK[i + 1][0] - SK[i][0]), 0, 1); const at = (s) => { for (let k = 1; k < 6; k++) if (y >= s[k + 1]?.[1]) { const A = s[k], B = s[k + 1]; return mix(A[0], B[0], clamp((A[1] - y) / (A[1] - B[1] || 1), 0, 1)); } return s[5][0]; }; return mix(at(SK[i]), at(SK[i + 1]), f); }

export const JAW = V(0, -.1, -.17), EYE_C = [1, -1].map(s => { const p = eyeSheet(520, 600, .012, V(0, 0, 0)); p.x *= s; return p; });
export const EYE_T = [1, -1].map(s => { const a = eyeSheet(460, 600, 0, V(0, 0, 0)), b = eyeSheet(580, 600, 0, V(0, 0, 0)), t = b.sub(a).setY(0).normalize(); t.x *= s; return t; });
export const BROW_C = [1, -1].map(s => { const p = eyeSheet(540, 500, 0, V(0, 0, 0)); p.x *= s; return p; });
export const WHISK = [1, -1].map(s => V(.13 * s, -.06, -.87)), WN = 7, WL = .2;
export const GRIP = [1, -1].map(s => V(.41 * s, .19, .46));

/** bones: { head, jaw, eye:[r,l], pupil:[r,l], brow:[r,l], mane:[a,b,c], whisk:[[..],[..]] } as indexes. Positions of each bone at rest are the constants above */
export function buildHead(B, b, low) {
  const seg = low ? 3 : 5, H = [[b.head, 1]], one = (i) => [[i, 1]];
  // skull
  const ring = (s) => { const r = []; for (let k = 1; k <= 6; k++) r.push(V(s[k][0], s[k][1], s[0])); for (let k = 5; k >= 2; k--) r.push(V(-s[k][0], s[k][1], s[0])); return r; };
  const R = SK.map(ring);
  B.loft(R, { skin: H, tint: (p) => p.y < -.115 && p.z < -.2 ? K.redD : p.y > .2 ? K.lacHi : K.lac }, V(0, -.08, -.95), V(0, 0, .22));
  // palate and tongue glow red in the open mouth
  for (const s of [1, -1]) { const f = s < 0;
    const M = (sheet, lift, th) => (p) => { const w = p.z; sheet(p.x, p.y, lift + w * th, p); if (f) p.x = -p.x; return p; };
    const P = (d, sheet, lift, th, tint, skin, more = {}) => B.add(plate(d, more.seg || seg, more.bevel ?? 5), { map: M(sheet, lift, th), flip: !f, tint, skin, ...more });
    const i = f ? 1 : 0, face = V(s * .8, .1, -.55);
    // socket: a dark bed behind the eye
    P(EYE, eyeSheet, -.012, .016, K.ink, H, { bevel: 0 });
    // the eye: domed, drawn in rings so it can bulge
    const sh = shapeOf(EYE).getPoints(seg + 3), cx = 515, cy = 590, rings = [1, .8, .5, .2].map((q, j) => sh.map(o => { const p = eyeSheet(cx + (o.x - cx) * q, cy + (o.y - cy) * q, .012 + [0, .018, .03, .034][j], V(0, 0, 0)); if (f) p.x = -p.x; return p; }));
    B.loft(rings, { skin: one(b.eye[i]), tint: K.bone, glow: .55, face, hull: false }, null, (() => { const p = eyeSheet(cx, cy, .047, V(0, 0, 0)); if (f) p.x = -p.x; return p; })());
    // pupil: a slit, with the mint glint of the drawing
    const disc = (ru, rv, off, du, dv, tint, glow) => { const c = eyeSheet(cx + du, cy + dv, off, V(0, 0, 0)); if (f) c.x = -c.x; const pts = []; for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, p = eyeSheet(cx + du + Math.cos(a) * ru, cy + dv + Math.sin(a) * rv, off - .004, V(0, 0, 0)); if (f) p.x = -p.x; pts.push(p); } for (let k = 0; k < 12; k++) B.tri(c, pts[k], pts[(k + 1) % 12], { skin: one(b.pupil[i]), tint, glow, hull: false, face }); };
    disc(25, 50, .056, 0, 0, K.ink, 0); disc(5.5, 19, .062, 4, -12, K.mint, .25);
    // brow: thick, flame-shaped, hanging over the eye
    P(BROW, eyeSheet, .03, .042, K.bronze, one(b.brow[i])); P(BROW_CUT, eyeSheet, .088, .006, K.ink, one(b.brow[i]), { bevel: 0, hull: false });
    // lip, rising from the nose and curling at the corner of the mouth
    P(LIP, sideSheet, .004, .03, K.bronze, H);
    // cheek fur, flaring out
    P(FUR, (u, v, o, p) => { const z = mix(-.26, .3, (u - 690) / 290), y = .04 - (v - 690) * .00125; return p.set(.235 + (z + .26) * .34 + o, y, z); }, 0, .026, K.bronze, H);
    // wrinkles over the muzzle, and the folds that climb the forehead: bronze strokes lying on the skull
    const stroke = (pts, w, sk = H) => { const n = pts.length; B.tube(pts.map((p, k) => [p[0] * s, p[1], p[2], w * Math.sin(Math.PI * (k + .25) / (n - .4)) + .002]), 4, { tint: K.bronze, skin: sk, hull: false }); };
    const on = (z, y, o = .006) => [sideX(z, y) + o, y, z];
    for (const [z, y0, y1] of [[-.73, .05, -.035], [-.64, .1, -.005]]) { const r = []; for (let k = 0; k <= 5; k++) { const a = k / 5, zz = z + a * .17 - Math.sin(a * Math.PI) * .03, y = mix(y0, y1, a) + Math.sin(a * Math.PI * 2) * .012; const q = on(zz, y); q[0] = mix(.022, q[0], Math.min(1, a * 2.2)); q[1] += a < .45 ? .012 : 0; r.push(q); } stroke(r, .017); }
    stroke([[.03, .2, -.545], [.034, .255, -.475], [.055, .318, -.385], [.1, .352, -.28], [.15, .362, -.2]], .02); stroke([[.085, .3, -.41], [.125, .325, -.33], [.185, .315, -.25]], .015);
    // nose: wing and nostril
    const ball = (c, r, tint, d = 1, hull = true) => B.add(new THREE.IcosahedronGeometry(1, d), { map: (p) => p.set(p.x * r[0] + c[0] * s, p.y * r[1] + c[1], p.z * r[2] + c[2]), tint, skin: H, hull });
    ball([.088, -.062, -.90], [.083, .07, .082], K.bronze, low ? 1 : 2); if (!f) ball([0, -.005, -.9], [.082, .068, .1], K.bronze, low ? 1 : 2);
    P(NOS1, (u, v, o, p) => { const a = (u - 213) / 77; p.set(.022 + a * .115, -.045 - (v - 812) * .0016 + a * .012, 0); const q = (p.x - .088) / .083, w = (p.y + .062) / .07; p.z = -.9 - .1 * Math.sqrt(Math.max(.06, 1 - Math.min(1, q * q * .8) - w * w * .4)) * .96 - o; return p; }, .0, .008, K.ink, H, { hull: false, bevel: 0 });
    // freckles on the muzzle
    for (const [u, v, r] of [[357, 751, 8], [372, 731, 6], [388, 708, 5], [372, 772, 5]]) { const p = V(0, 0, 0); sideSheet(mix(330, 520, (u - 331) / 60), v - 20, .012, p); B.add(new THREE.OctahedronGeometry(r * .0016), { map: (q) => q.add(V(p.x * s, p.y, p.z)), tint: K.bronze, skin: H, hull: false }); }
    // teeth. The big crooked fang is on his left; the right one is broken short
    const tooth = (x, y, z, L, r, bend, j, up) => B.tube([[x * s, y, z, r], [x * s * 1.03, y + up * L * .5, z + bend * .35, r * .72], [x * s * 1.0, y + up * L, z + bend, 0]], 5, { tint: K.bone, skin: one(j), glow: .12 }, .8);
    tooth(.2, -.07, -.43, f ? .3 : .17, f ? .046 : .038, f ? .11 : .05, b.head, -1); if (f) tooth(.145, -.1, -.66, .1, .028, .01, b.head, -1); tooth(.055, -.125, -.86, .065, .022, -.01, b.head, -1);
    tooth(f ? .075 : .05, -.2, -.79, f ? .15 : .1, .027, f ? .02 : -.01, b.jaw, 1); tooth(.125, -.185, -.6, f ? .06 : .09, .024, .01, b.jaw, 1);
    // antlers: they sweep back and out, so that hands can hold them like handlebars
    const A = { tint: (p) => p.length() > .74 ? K.bone.map((v, k) => mix(v, K.bronze[k], .55)) : K.bronze, skin: H };
    B.tube([[.1 * s, .26, -.16, .05], [.18 * s, .39, -.08, .046], [.31 * s, .38, .08, .04], [.38 * s, .28, .26, .035], [.41 * s, .19, .44, .031], [.43 * s, .15, .58, .024], [.46 * s, .22, .74, 0]], low ? 5 : 6, A);
    B.tube([[.2 * s, .43, -.05, .036], [.25 * s, .58, -.07, .03], [.24 * s, .72, .0, .024], [.3 * s, .88, .08, 0]], 5, A); B.tube([[.25 * s, .6, -.06, .026], [.34 * s, .7, -.12, .018], [.37 * s, .8, -.1, 0]], 5, A); B.tube([[.3 * s, .44, .08, .03], [.43 * s, .53, .1, .02], [.52 * s, .66, .2, 0]], 5, A);
    // beard: torn triangles hanging from the jaw
    const bd = [[.03, -.76, .2, -.02], [.075, -.66, .17, .05], [.11, -.54, .15, .08], [.14, -.42, .13, .09], [.16, -.3, .12, .1]];
    for (const [x, z, L, back] of bd) B.spike(V(x * s, -.235, z), V(x * s * 1.1, -.25 - L, z + back + .03), V(.25 * s, 0, 1), .15, .05, { tint: K.ink.map((v, k) => mix(v, K.lac[k], .6)), skin: one(b.jaw) });
    B.spike(V(.05 * s, -.24, -.72), V(.07 * s, -.37, -.67), V(.3 * s, 0, 1), .07, .07, { tint: K.bronze, skin: one(b.jaw) });
    // whiskers
    const W = WHISK[i], w = []; for (let k = 0; k <= WN; k++) w.push([W.x + k * .0001 * s, W.y, W.z + k * WL, mix(.017, .004, k / WN)]);
    B.tube(w, 4, { tint: K.bronze, skin: (p) => { const q = clamp((p.z - W.z) / WL, 0, WN - 1.001), k = Math.floor(q), fr = q - k; return [[b.whisk[i][k], 1 - fr], [b.whisk[i][Math.min(k + 1, WN - 1)], fr]]; } });
  }
  // brow dots
  for (const [u, v, r] of [[0, .0, 9], [-.026, .02, 6], [.024, .016, 5], [.0, .042, 4]]) B.add(new THREE.OctahedronGeometry(r * .0017), { map: (p) => p.add(V(u, .315 + v * .5, -.33 + v * 1.6)), tint: K.bronze, skin: H, hull: false });
  // lower jaw: a wedge, red inside
  const J = [[-.12, .17, -.13, -.25], [-.3, .165, -.16, -.26], [-.5, .125, -.185, -.265], [-.68, .09, -.2, -.265], [-.8, .05, -.2, -.25]].map(([z, x, t, m]) => [V(0, t - .015, z), V(x * .7, t, z), V(x, t + .012, z), V(x * .8, m, z), V(0, m - .02, z), V(-x * .8, m, z), V(-x, t + .012, z), V(-x * .7, t, z)]);
  B.loft(J, { skin: one(b.jaw), flip: true, tint: (p) => p.y > -.212 && Math.abs(p.x) < .8 * mix(.05, .17, (p.z + .8) / .68) ? K.redD : K.lac }, V(0, -.19, -.1), V(0, -.215, -.85));
  B.tube([[0, -.16, -.2, .07], [0, -.15, -.42, .062], [.02, -.14, -.6, .045], [.05, -.16, -.74, 0]], 6, { skin: one(b.jaw), tint: K.red, glow: .5, hull: false }, 1.1);
  B.quad(V(-.1, -.139, -.8), V(.1, -.139, -.8), V(.2, -.13, -.25), V(-.2, -.13, -.25), { skin: H, tint: K.red, glow: .35, hull: false });
  B.quad(V(.1, -.139, -.8), V(-.1, -.139, -.8), V(-.2, -.13, -.25), V(.2, -.13, -.25), { skin: H, tint: K.red, glow: .35, hull: false });
  // mane: a torn fan standing up behind the brow, then layers laid back over the neck
  let sd = 3; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const lock = (ang, z, rad, L, out, back, w, j) => { const sx = Math.sin(ang), cy = Math.cos(ang), a = V(sx * rad, .05 + cy * rad * .95, z), t = V(sx * (rad + out * L), .05 + cy * (rad * .95 + out * L), z + back * L), side = V(cy, -sx, 0);
    const pull = one(j); B.spike(a, t, side, w, w * .3, { tint: K.lac, skin: pull });
    const n = low ? 1 : 3; for (let k = 0; k < n; k++) { const f = (k + 1) / (n + 1) - .5, o = V(0, 0, 0).subVectors(t, a).cross(side).normalize().multiplyScalar(w * .13 * (1 - Math.abs(f)) + .004); for (const g of [1, -1]) { const q0 = a.clone().lerp(t, .08).addScaledVector(side, f * w * .9).addScaledVector(o, g), q1 = a.clone().lerp(t, .8).addScaledVector(side, f * w * .2).addScaledVector(o, g * .35); B.spike(q0, q1, side, .007, .003, { tint: K.bronze, skin: pull, hull: false }); } } };
  for (let k = -3; k <= 3; k++) lock(k * .36, -.08, .2, .5 - Math.abs(k) * .04 + r() * .12, .86 - Math.abs(k) * .02, .5, .21, b.mane[0]);
  for (let k = -4; k <= 4; k++) lock(k * .38 + .12, .05, .18, .54 + r() * .2 - Math.abs(k) * .025, .55, .85, .21, b.mane[1]);
  for (let k = -4; k <= 4; k++) lock(k * .42, .16, .15, .6 + r() * .26 - Math.abs(k) * .03, .34, .95, .2, b.mane[2]);
}
