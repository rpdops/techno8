// THE DRAGON. See CONTRACT.md for what the site may ask of it.
// One skinned mesh (plus its ink line, the light trail and the sparks). spine.js decides where the body lies, this file hangs the
// head, the limbs, the pearl wheel and the tail on it every frame.
import * as THREE from 'three';
import { inkMaterial } from '../look/ink.js';
import { Build } from './geo.js';
import { bodySheet } from './paint.js';
import { buildHead, JAW, EYE_C, EYE_T, BROW_C, WHISK, WN, WL, GRIP } from './head.js';
import { buildBody, buildPearl, rBike, rCoil, SEAT } from './body.js';
import { shape, joints, smooth, WHEEL, FRONT, TURNS, TOTAL } from './spine.js';
import { makeTrail, makeSparks } from './trail.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const FWHEEL = { z: -1.3, y: .475, R: .47 }, SH = .72, HIP = 1.98, UP = V(0, 1, 0), HS = .9;                              // HS: the head stays smaller than the chest

export function createDragon({ quality = 'high' } = {}) {
  const low = quality === 'low', object = new THREE.Group(), rig = new THREE.Group(); object.add(rig); object.name = 'dragon';
  // ------------------------------------------------------------------ joints
  const bones = [], inv = [];
  const bone = (parent, rest = V()) => { const b = new THREE.Bone(); b.position.copy(rest); parent.add(b); bones.push(b); inv.push(new THREE.Matrix4().makeTranslation(-rest.x, -rest.y, -rest.z)); return bones.length - 1; };
  const nested = (parent, rest, base) => { const i = bone(bones[parent], rest); bones[i].position.sub(base); return i; };      // rest is given in the head's (or hand's) space
  const D = joints(), SP = D.map(d => bone(rig, V(0, 0, d)));
  const head = bone(rig), b = { head }; b.jaw = nested(head, JAW, V()); b.eye = EYE_C.map(p => nested(head, p, V())); b.pupil = EYE_C.map(p => nested(head, p, V())); b.brow = BROW_C.map(p => nested(head, p, V()));
  b.mane = [V(0, .2, -.08), V(0, .15, .05), V(0, .1, .16)].map(p => nested(head, p, V()));
  b.whisk = WHISK.map(w => Array.from({ length: WN }, (_, k) => bone(rig, V(w.x, w.y, w.z + k * WL))));
  const limbs = []; for (const hind of [0, 1]) for (const s of [1, -1]) { const L1 = hind ? .5 : .46, L2 = hind ? .52 : .5, q = { up: bone(rig), lo: bone(rig, V(0, -L1, 0)), hand: bone(rig), fing: [] }, fx = [-.068, 0, .068];
    for (let i = 0; i < 3; i++) { const k = i === 1 ? 1.12 : 1, f1 = nested(q.hand, V(fx[i], .01, -.12), V()), f2 = nested(f1, V(fx[i], .012, -.12 - .15 * k), V(fx[i], .01, -.12)); q.fing.push([f1, f2]); }
    limbs.push({ b: q, L1, L2, hind: !!hind, s, fx }); }
  const pearl = { pearl: bone(rig), ring: bone(rig), flames: Array.from({ length: low ? 5 : 8 }, () => bone(rig)) };
  // ------------------------------------------------------------------ mesh
  const B = new Build(); buildHead(B, b, low); buildBody(B, D, SP, limbs, low); buildPearl(B, pearl, low);
  const sheet = bodySheet(low), skeleton = new THREE.Skeleton(bones, inv), I = new THREE.Matrix4();
  const mat = inkMaterial({ map: sheet, tint: true, glow: true, rim: 1.15, spec: .3, specCol: '#cfc8ff', grain: .13, glowGain: 2.2 });
  const hullMat = inkMaterial({ color: '#07060c', hull: .014, side: THREE.BackSide });
  const mk = (g, m) => { const o = new THREE.SkinnedMesh(g, m); o.bind(skeleton, I); o.frustumCulled = false; rig.add(o); return o; };
  const body = mk(B.geometry(), mat), hull = mk(B.hullGeometry(), hullMat); body.name = 'body'; hull.name = 'ink';
  const hot0 = 13 + 22, trail = makeTrail(skeleton, D, hot0, bones, SP, rBike, low); rig.add(trail);
  const sparks = makeSparks(low ? 40 : 90); rig.add(sparks);
  const tris = body.geometry.attributes.position.count / 3, hullTris = hull.geometry.attributes.position.count / 3;
  // ------------------------------------------------------------------ anchors
  const anchors = {}, at = (k, parent, p) => { const o = new THREE.Object3D(); if (p) o.position.copy(p); parent.add(o); return (anchors[k] = o); };
  const seatD = mix(SEAT[0], SEAT[1], .5); let si = 0; while (D[si + 1] < seatD) si++; at('seat', bones[SP[si]], V(0, rBike(seatD) * .8 * 1.1 + .035, seatD - D[si]));
  at('handR', bones[head], GRIP[0]); at('handL', bones[head], GRIP[1]); at('eyeR', bones[head], EYE_C[0]); at('eyeL', bones[head], EYE_C[1]); at('mouth', bones[head], V(0, -.16, -.95));
  at('footR', bones[limbs[2].b.up], V(.19, -.36, -.06)); at('footL', bones[limbs[3].b.up], V(-.19, -.36, -.06));
  at('tailTip', bones[SP[D.length - 1]]); at('wheelF', rig, V(0, 0, FWHEEL.z)); at('wheelR', rig, V(0, 0, WHEEL.z));

  // ------------------------------------------------------------------ per frame
  const pose = { coil: 0, speed: 0, slide: 0, lean: 0, steer: 0, jaw: 0, judge: 0 };
  const P = D.map(() => V()), U = D.map(() => V()), X = V(), Y = V(), Z = V(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ');
  const a1 = V(), a2 = V(), a3 = V(), a4 = V(), a5 = V(), lookL = V(), piv = V(), inW = new THREE.Matrix4();
  const S = { yaw: 0, pitch: 0, px: 0, py: 0, spin: 0, sway: 0, ps: 0 }, hist = [], last = V(1e9), wk = WHISK.map(() => Array.from({ length: WN }, () => V())); let started = false;
  const frame = (i, fo) => { const a = P[Math.max(i - 1, 0)], c = P[Math.min(i + 1, P.length - 1)]; fo.z.subVectors(c, a).normalize(); fo.x.crossVectors(U[i], fo.z).normalize(); fo.y.crossVectors(fo.z, fo.x); return fo; };
  const fr = { x: V(), y: V(), z: V() }, fs = { x: V(), y: V(), z: V(), p: V() }, fh = { x: V(), y: V(), z: V(), p: V() };
  const along = (d, f) => { let i = 0; while (i < D.length - 2 && D[i + 1] < d) i++; const t = (d - D[i]) / (D[i + 1] - D[i]); frame(i, f); a1.copy(f.x); a2.copy(f.y); a3.copy(f.z); frame(i + 1, f); f.x.lerp(a1, 1 - t); f.y.lerp(a2, 1 - t); f.z.lerp(a3, 1 - t); f.p.lerpVectors(P[i], P[i + 1], t); return f; };
  const basis = (o, x, y, z) => { m.makeBasis(x, y, z); o.quaternion.setFromRotationMatrix(m); };
  const put = (out, f, x, y, z) => out.copy(f.p).addScaledVector(f.x, x).addScaledVector(f.y, y).addScaledVector(f.z, z);
  const root = V(), tgt = V(), pole = V(), elb = V(), dir = V(), aim = V(), palm = V(), pp = V();
  function limb(L, curl) {                                              // root, tgt, pole, aim, palm are set by the caller
    const o = L.b, l1 = L.L1, l2 = L.L2; dir.subVectors(tgt, root); let d = dir.length(); dir.divideScalar(d || 1); d = clamp(d, .12, l1 + l2 - .01); tgt.copy(root).addScaledVector(dir, d);
    const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)); pole.addScaledVector(dir, -pole.dot(dir)).normalize(); elb.copy(root).addScaledVector(dir, a).addScaledVector(pole, h);
    const sg = L.hind ? -1 : 1; for (const [id, p0, p1] of [[o.up, root, elb], [o.lo, elb, tgt]]) { Y.subVectors(p0, p1).normalize(); Z.copy(pole).multiplyScalar(sg).addScaledVector(Y, -Y.dot(pole) * sg).normalize(); X.crossVectors(Y, Z); bones[id].position.copy(p0); basis(bones[id], X, Y, Z); }
    Z.copy(aim).negate().normalize(); Y.copy(palm).negate(); X.crossVectors(Y, Z).normalize(); Y.crossVectors(Z, X); bones[o.hand].position.copy(tgt); basis(bones[o.hand], X, Y, Z);
    o.fing.forEach(([f1, f2], i) => { bones[f1].rotation.set(-curl * .75, (1 - i) * .24 * (1 - curl * .6), 0); bones[f2].rotation.set(-curl * .95, 0, 0); });
  }

  function update(dt, t, look) {
    dt = Math.min(dt || 0, .05); const p = pose, c = clamp(p.coil), ab = smooth(.8, 1, c), ride = 1 - smooth(0, .35, c), sp = clamp(p.speed) * ride, sl = clamp(p.slide) * ride, ju = clamp(p.judge) * ride, k = started ? 1 - Math.exp(-dt * 7) : 1;
    // the whole machine: lean, and the skid (side-on to the right-hand edge of the road ahead, wheels first, top and claws trailing)
    S.ps += (sl - S.ps) * k; e.set(-.05 * sl, sl * 1.32, -p.lean * .62 * ride * (1 - sl * .6) + sl * .36); rig.quaternion.setFromEuler(e); rig.position.y = .03 * sl;
    shape(D, c, P, U);
    // breath, and a live ripple when it is a serpent
    const br = Math.sin(t * 1.7), wave = smooth(.02, .3, c) * (1 - smooth(.85, 1, c)) * .1;
    for (let i = 0; i < D.length; i++) { if (wave > 0) { frame(i, fr); P[i].addScaledVector(fr.x, Math.sin(D[i] * 2.1 - t * 5) * wave * smooth(0, .8, D[i])); } }
    for (let i = 0; i < 13; i++) { const d = D[i], w = Math.sin(d / FRONT * Math.PI); P[i].y += ride * (br * .006 * w - sp * .05 * (1 - d / FRONT) + ju * .2 * (1 - smooth(.2, 1.4, d)) - sl * .03); }

    // ---- head and neck turn towards `look`, mostly when it is judging you
    frame(0, fr); let yaw = 0, pitch = 0, lx = 0, ly = 0;
    if (look) { object.updateWorldMatrix(true, false); rig.updateMatrix(); inW.multiplyMatrices(object.matrixWorld, rig.matrix).invert(); lookL.copy(look).applyMatrix4(inW).sub(P[0]).normalize(); const f = -lookL.dot(fr.z), r = lookL.dot(fr.x), u = lookL.dot(fr.y); yaw = Math.atan2(-r, f); pitch = Math.asin(clamp(u, -1, 1)); lx = yaw; ly = pitch; }
    const lim = mix(mix(.12, .4, smooth(.8, 1, c)), 2.25, ju), want = clamp(yaw * .8, -lim, lim);                    // it stops a little short: the eyes do the rest
    S.yaw += (want - S.yaw) * k * .7; S.pitch += (clamp(pitch * .6, -.35, .3) * Math.max(ju, smooth(.8, 1, c)) - S.pitch) * k * .7;
    const ny = S.yaw - p.steer * .35 * ride - sl * .3 * (1 - ju), B0 = 5; piv.copy(P[B0]);
    for (let i = 0; i < B0; i++) { const w = Math.pow(1 - D[i] / D[B0], .7) * .62 * ny; q.setFromAxisAngle(frame(B0, fh).y, w); P[i].sub(piv).applyQuaternion(q).add(piv); U[i].applyQuaternion(q); }
    // ---- the tail as light: its free end follows the road already travelled
    const hot = smooth(.42, .95, sp), cw = smooth(.05, .6, c);
    { const W = D.length - 8, base = P[W]; object.getWorldPosition(a4); if (last.distanceTo(a4) > 8) hist.length = 0; if (!hist.length || last.distanceTo(a4) > .5) { hist.unshift(a4.clone()); if (hist.length > 26) hist.pop(); last.copy(a4); }
      if (hot > 0 || ride > .5) for (let i = W + 1; i < D.length; i++) { const f = (i - W) / (D.length - 1 - W), L = f * (.0 + hot * 8.5), sway = Math.sin(t * 9 - f * 5) * .05 * f * hot;
        a1.set(0, 0, 0); let used = 0; if (look !== undefined && hist.length > 2 && hot > 0) { const need = L + 1.3; let acc = 0, pr = a4; for (const hp of hist) { const s = pr.distanceTo(hp); if (acc + s >= need) { a2.copy(pr).lerp(hp, (need - acc) / (s || 1)); used = 1; break; } acc += s; pr = hp; }
            if (used) { a2.applyMatrix4(inW.multiplyMatrices(object.matrixWorld, rig.matrix).invert()); a1.set(a2.x, 0, 0); } }
        const wag = (1 - hot) * ride * Math.sin(t * 2.2 - f * 2) * .14 * f * f + Math.sin(S.ps * Math.PI * .5) * f * f * .9 * (1 - hot * .5);
        P[i].x += a1.x * f + sway + wag + p.steer * hot * f * f * 1.5; P[i].z += L; P[i].y = mix(P[i].y, base.y + .05 * f, hot); } }
    // ---- spine joints
    for (let i = 0; i < D.length; i++) { frame(i, fr); const o = bones[SP[i]], s = mix(1, rCoil(D[i]) / rBike(D[i]), cw) * (1 + (i > 2 && i < 12 ? br * .008 : 0)) * (i >= hot0 ? mix(1, mix(.8, .32, smooth(hot0, D.length - 6, i)), hot) : 1); o.position.copy(P[i]); basis(o, fr.x, fr.y, fr.z); o.scale.set(s, s, 1); }
    // head
    { frame(0, fr); const o = bones[head]; basis(o, fr.x, fr.y, fr.z); o.position.copy(P[0]); o.scale.setScalar(HS); e.set(S.pitch * .8 + sp * -.1 + ju * .04 - .06 * ride + p.jaw * .12, ny * .38, ju * .2 * Math.sign(S.yaw || 1) * Math.min(1, Math.abs(S.yaw)) + p.steer * -.1 + Math.sin(t * .9) * .015); o.quaternion.multiply(q.setFromEuler(e));
      if (ab > 0) { e.set(-.08 + S.pitch * .5, Math.PI + S.yaw, 0); o.quaternion.slerp(q.setFromEuler(e), ab * .75); }                              // on the mark: face to face with the visitor
      if (ju > 0) { e.set(S.pitch + .03, S.yaw, .17 * Math.sign(S.yaw || 1) * Math.min(1, Math.abs(S.yaw))); o.quaternion.slerp(q.setFromEuler(e), ju * .92); } }        // judging: chin level, head tipped, straight at you
    bones[b.jaw].rotation.x = -(.1 + clamp(p.jaw) * .55 - ju * .06 + br * .012);
    // ---- eyes: the pupils slide along the lids, the brows do the talking
    const rx = clamp((lx - S.yaw) * 1.1, -1, 1), ry = clamp((ly - S.pitch) * 1.3, -1, 1); S.px += (rx - S.px) * k; S.py += (ry - S.py) * k; const blink = Math.pow(Math.max(0, Math.sin(t * .83 + 1) * Math.sin(t * .31)), 60);
    for (const i of [0, 1]) { const s = i ? -1 : 1, near = ju * (S.yaw * s < 0 ? 1 : 0);                       // positive yaw = its left
      // moving along the eye sheet: EYE_T runs from the nose outwards
      const g = clamp(-S.px * s * .09 - .066, -.112, .062), o = bones[b.pupil[i]]; o.position.copy(EYE_C[i]).addScaledVector(EYE_T[i], g); o.position.y += S.py * .03 - .012 * ju + g * .12; const sq = (1 - blink) * (1 - ju * .12); o.scale.set(1, Math.max(.05, sq), 1); bones[b.eye[i]].scale.set(1, Math.max(.12, (1 - blink * .85) * (1 - ju * .16)), 1);
      const br2 = bones[b.brow[i]]; br2.position.copy(BROW_C[i]); br2.position.y += (near ? .05 : -.012) * ju - blink * .05 - sp * .012 + p.jaw * .02; br2.rotation.set(0, 0, s * ((near ? .16 : -.02) * ju - sp * .05)); }
    for (let i = 0; i < 3; i++) bones[b.mane[i]].rotation.set(-(sp * (.55 - i * .12) * -1) * -1 * .0 + (sp * (.62 - i * .16)) + Math.sin(t * (2 + sp * 14) - i) * (.02 + sp * .035), 0, Math.sin(t * 1.3 + i) * .02);
    bones[head].updateMatrix();
    // ---- whiskers: long ribbons, loose when still, streaming at speed
    for (const i of [0, 1]) { const s = i ? -1 : 1, H = bones[head]; a1.copy(WHISK[i]).applyMatrix4(H.matrix); a2.set(s * .95, .5 - sp * .3, mix(-.15, .5, sp)).applyQuaternion(H.quaternion).normalize();
      for (let j = 0; j < WN; j++) { const o = bones[b.whisk[i][j]], f = j / (WN - 1); wk[i][j].copy(a1); o.position.copy(a1); const u = s * (.95 - f * (1.1 - sp * .2) + Math.sin(t * (1.4 + sp * 10) - j * .8) * (.25 + sp * .12)), v = mix(.75 - f * 2.1 + (f > .6 ? (f - .6) * 3.2 : 0), .15 - f * .25, sp) + Math.cos(t * (1.1 + sp * 8) - j * .7 + i) * .2;
        a3.set(u * mix(1, .35, sp), v, mix(.15 + f * 1.1, 1.4, sp)).normalize().applyQuaternion(H.quaternion); a2.lerp(a3, .55).normalize(); Z.copy(a2); X.crossVectors(UP, Z).normalize(); Y.crossVectors(Z, X); basis(o, X, Y, Z); a1.addScaledVector(a2, WL); } }

    // ---- the pearl, the ring that grows round it, the flames
    along(SH, fs); along(HIP, fh); S.spin += dt * (sp * 34 + (pose.roll || 0)); const grow = 1 - smooth(.06, .42, c);
    put(pp, fs, 0, -.5, -.72); if (ab > 0) pp.lerp(a5.set(-.47, 3.42 + Math.sin(t * 1.3) * .02, .84), ab); a5.set(0, FWHEEL.y, FWHEEL.z); pp.lerp(a5, 1 - smooth(0, .3, c));
    { const o = bones[pearl.pearl], r = bones[pearl.ring]; o.position.copy(pp); o.scale.setScalar(1 + Math.sin(t * 5) * .05 + (1 - grow) * .35); basis(r, fs.x, fs.y, fs.z); q.identity(); r.quaternion.slerp(q, 1 - smooth(0, .3, c)); e.set(0, -p.steer * .42, 0); r.quaternion.multiply(q2.setFromEuler(e));
      pearl.flames.forEach((f, i) => { const fo = bones[f]; fo.position.copy(pp); fo.quaternion.copy(r.quaternion); fo.scale.setScalar(Math.max(.001, mix(.42, 1, grow) * (.93 + .1 * Math.sin(t * (11 + i * 1.7) + i * 2)) * (1 + sp * .08) * (1 - sl * .1))); });
      r.position.copy(pp); r.scale.setScalar(Math.max(.001, grow)); e.set(-S.spin, 0, 0); r.quaternion.multiply(q2.setFromEuler(e)); }

    // ---- limbs: one pair of shoulders, one pair of hips
    for (const L of limbs) { const s = L.s;
      if (!L.hind) { put(root, fs, s * .25, -.03, .02); basis(bones[L.b.hand], fs.x, fs.y, fs.z);
        tgt.copy(pp).addScaledVector(fs.x, s * .2); tgt.addScaledVector(fs.z, .07); pole.copy(fs.z).multiplyScalar(.75).addScaledVector(fs.y, .1).addScaledVector(fs.x, s * .85); aim.copy(fs.z).multiplyScalar(-1).addScaledVector(fs.y, -.35); palm.copy(fs.x).multiplyScalar(-s); let curl = .85; if (ab > 0 && s < 0) { tgt.lerp(a1.set(.62, 3.46, .4), ab); palm.lerp(a2.set(0, -1, -.3), ab).normalize(); aim.lerp(a2.set(.1, -.5, 1), ab); curl = mix(curl, .55, ab); }
        const down = Math.max(ju * (s > 0 ? 1 : .0) * (1 - sl), sl * (s < 0 ? 1 : 0)); if (down > 0) { a1.set(s * mix(.55, .8, sl), .075 - rig.position.y, mix(-.95, -.55, sl)); if (sl) { a1.y = .07 + Math.tan(.36 * sl) * Math.abs(a1.x) - .03; } tgt.lerp(a1, down); aim.lerp(a2.set(s * .25, -.08, -1), down); palm.lerp(a3.set(0, -1, 0), down).normalize(); curl = mix(curl, .18, down); pole.lerp(a4.set(s * .5, .7, .8), down); }
        limb(L, curl);
      } else { put(root, fh, s * .21, -.0, .0); const c1 = smooth(.03, .4, c);
        tgt.set(s * .2, WHEEL.y - .02, WHEEL.z - .17); pole.set(s * .4, -.25, -1); aim.set(-s * .12, -.1, 1); palm.set(-s, 0, 0); let curl = .7;
        if (c1 > 0) { put(a1, fh, s * .52, -.28, .42 + Math.sin(t * 2 + s) * .05); tgt.lerp(a1, c1); a2.copy(fh.z).multiplyScalar(-1).addScaledVector(fh.x, s * .8); pole.lerp(a2, c1); aim.lerp(a3.copy(fh.x).multiplyScalar(s * .5).addScaledVector(fh.z, .6).addScaledVector(fh.y, -.5), c1); palm.lerp(a4.copy(fh.y).negate(), c1).normalize(); curl = mix(.7, .3, c1); }
        const down = Math.max(ju * (1 - sl), sl * (s < 0 ? 1 : 0)); if (down > 0) { a1.set(s * mix(.5, .72, sl), .075, mix(.78, 1.0, sl)); if (sl) a1.y = .07 + Math.tan(.36 * sl) * Math.abs(a1.x) - .03; tgt.lerp(a1, down); aim.lerp(a2.set(s * .35, -.08, -1), down); palm.lerp(a3.set(0, -1, 0), down).normalize(); pole.lerp(a4.set(s * .75, .55, -1), down); curl = mix(curl, .15, down); }
        limb(L, curl); } }

    // ---- heat and sparks
    trail.visible = hot > .002; trail.material.uniforms.uHot.value = hot; trail.material.uniforms.uTime.value = t;
    const so = sparks.material.uniforms; sparks.visible = sl > .08 && (p.sparks ?? 1) > 0; if (sparks.visible) { so.uT.value = t; so.uOn.value = smooth(.08, .5, sl) * (p.sparks ?? 1); so.uO.value[0].copy(bones[limbs[1].b.hand].position); so.uO.value[1].copy(bones[limbs[3].b.hand].position); so.uO.value[2].set(.1, .02, WHEEL.z); so.uDir.value.set(-.95, .1, .25); }
    started = true;
  }
  update(0, 0, null); started = false;
  return { object, pose, anchors, update, size: { wheelbase: WHEEL.z - FWHEEL.z, length: 4.5, height: 1.75, wheelRadius: FWHEEL.R }, stats: { tris, hullTris, trail: trail.geometry.index.count / 3, bones: bones.length },
    dispose() { for (const o of [body, hull, trail, sparks]) { o.geometry.dispose(); o.material.dispose(); } sheet.dispose(); skeleton.dispose(); object.removeFromParent(); } };
}
