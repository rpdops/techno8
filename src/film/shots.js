// THE OPENING: nine shots, cut like a film. Scroll is the only clock for the story; fire, breath, haze and sparks run in real time so a held frame is never dead.
// [length in screen-heights, name, draw(a, t, dt, C)]   a = 0..1 through the shot. Every shot starts from C.reset(), so nothing leaks over a cut.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, tmp = V(), tmp2 = V();
const spot = (L, col, k, pos, to, ang) => { L.color.set(col); L.intensity = k; L.position.set(...pos); L.target.position.set(...to); L.angle = ang; };

// 1. Almost black. A seam of light opens, and it is an eye, with the city in it.
function eyeOpens(a, t, dt, C) {
  const { d, F, P, eye, at, cam, ptr, tall } = C, open = ss(.06, .52, a), E = d.film.eyePoint; Object.assign(d.pose, { coil: 1 }); C.look.set(ptr.sx * 1.4, 3.9 - ptr.sy * .5, 6); C.updateDragon(dt, t);
  const k = ss(0, 1, a); E(mix(.05, .010, k) + ptr.sx * .012, mix(.030, .012, k), mix(.60, .43, k), eye); { const w = 1 - ss(.15, .6, a); E(C.words * .088 * w, tall ? -.045 * w : .004 * C.words * w, 0, at); } cam.fov = tall ? 34 : 21; cam.near = .02; cam.up.set(mix(-.16, .05, k), 1, 0);
  F.uMacro.value = 1; F.uLid.value = mix(.27, 1, open) - .10 * Math.pow(Math.max(0, Math.sin(t * .9)), 40); F.uEye.value = mix(.55, .30, open); F.uCity.value = 1.1; { const dart = Math.sin(Math.floor(t * .55) * 12.9) * .010, g = .004 + dart + ptr.sx * .014; F.uPupR.value.copy(C.EYE_C[0]).addScaledVector(C.EYE_T[0], g); F.uPupR.value.y += .004 - ptr.sy * .006 + g * .19; } F.uMouth.value = 0; F.uPearl.value = .5;
  E(.5, .55, .6, tmp); C.key.position.copy(tmp); E(0, 0, 0, tmp); C.key.target.position.copy(tmp); C.key.color.set('#9cc0f4'); C.key.intensity = 5.5; C.key.angle = .5; E(-.9, -.35, .35, tmp); C.rim.position.copy(tmp); E(0, 0, 0, tmp); C.rim.target.position.copy(tmp); C.rim.color.set('#ff5426'); C.rim.intensity = 5; C.rim.angle = .8; C.fill.intensity = .2; C.S.environmentIntensity = .5;
  E(0, 0, .02, tmp); P.focus = eye.distanceTo(tmp); P.blur = 5; P.max = C.low ? 8 : 13; P.expo = 1.05; P.bloom = .8; P.grain = .046; C.hideStreet(); C.plateAt(-60, 3, 9, .25);
}
// 2. Something slides past the lens, scale after scale. Step back: it is wound round the mark.
function scales(a, t, dt, C) {
  const { d, F, P, eye, at, cam, ptr, tall } = C, out = ss(.42, 1, a), slip = ss(0, .85, a); Object.assign(d.pose, { coil: mix(.93, 1, slip) }); C.look.set(1.5, 2.2, 8); C.updateDragon(dt, t); C.mark.visible = true;
  // the lens runs along the body, an arm's length off it, then falls back
  const jn = mix(23.5, 15.5, slip), j0 = Math.floor(jn), B = d.film.bones; tmp.lerpVectors(B[j0].position, B[j0 + 1].position, jn - j0); tmp2.set(tmp.x, .12, tmp.z).normalize(); const r = .98; eye.copy(tmp).addScaledVector(tmp2, r).add({ x: 0, y: .10, z: 0 }); at.copy(tmp); C.tmp3.copy(tmp);
  eye.lerp(tmp2.set(-1.5 + ptr.sx * .3, 1.0, tall ? 13.5 : 9.6), out * out * .6 + out * .4); at.lerp(tmp2.set(0, 2.45, 0), ss(0, .8, out)); cam.fov = mix(tall ? 44 : 32, tall ? 42 : 34, out); cam.near = .03; cam.up.set(mix(.42, .0, out), 1, 0);
  F.uMacro.value = 1 - out; F.uScale.value = 1 - .75 * out; F.uEye.value = 1.2; F.uMouth.value = .3; F.uPearl.value = 2.6; C.mark.material.emissiveIntensity = .05; C.pearl.position.copy(d.film.bones[112].position); C.pearl.intensity = 3.2; C.glow.position.set(-1.9, 1.3, 1.1); C.glow.color.set('#ff3a1c'); C.glow.intensity = 3.5;
  spot(C.key, '#9cc0f4', mix(210, 260, out), [2.6, 4.6, 7.4], [0, 2.1, 0], .5); spot(C.rim, '#ff5a2a', 120, [-4.5, 3.4, -3.2], [0, 2, 0], .7); C.fill.intensity = .2; C.S.environmentIntensity = .5;
  P.focus = mix(eye.distanceTo(C.tmp3) - .34, eye.distanceTo(tmp.set(0, 2.2, .5)), ss(0, .5, out)); P.blur = mix(3.0, 2.4, out); P.max = C.low ? 8 : 13; P.bloom = .9; C.street(-1, .55); C.hazeCol([.16, .05, .06], [.28, .07, .06], [.5, .13, .08], .5);
}
// 3. From the road. The rider is small. It is not.
function meeting(a, t, dt, C) {
  const { d, F, P, eye, at, cam, ptr, tall } = C, k = ss(0, 1, a); d.object.scale.setScalar(2.3); d.object.position.set(0, 0, 0); C.mark.visible = true; C.mark.scale.setScalar(2.3); C.mark.position.y = 1.95 * 2.3; Object.assign(d.pose, { coil: 1, jaw: .15 + .55 * ss(.5, .95, a) }); C.look.set(.2, 1.2, 10.2); C.updateDragon(dt, t);
  C.rider.object.visible = true; C.rider.stand(tmp.set(mix(-.95, -.75, k), 0, 8.2), -.10, t); eye.set(mix(1.9, 1.15, k) + ptr.sx * .15, mix(.28, .42, k), mix(tall ? 17.5 : 13.6, tall ? 16.2 : 12.2, k)); at.set(mix(.0, -.05, k), mix(4.0, 5.3, k), 0); cam.fov = tall ? 58 : 54; cam.up.set(-.05, 1, 0);
  F.uScale.value = .5; F.uEye.value = 2.6; F.uMouth.value = .3 + 1.2 * ss(.5, .95, a); F.uPearl.value = 4; C.mark.material.emissiveIntensity = .05; C.pearl.position.copy(d.film.bones[112].position).multiplyScalar(2.3); C.pearl.intensity = 16; C.pearl.distance = 14;
  spot(C.key, '#a8c6ff', 1500, [6.5, 9, 15], [0, 3.4, 2], .62); spot(C.rim, '#ff5a2a', 900, [-7, 7, -8], [0, 4, 0], .7); C.glow.position.set(0, 2.5, -2.2); C.glow.color.set('#ff3a1c'); C.glow.intensity = 24; C.glow.distance = 16; C.fill.intensity = .3; C.S.environmentIntensity = .5;
  P.focus = eye.distanceTo(tmp.set(.3, 1.2, 8)) * mix(1, 2.2, ss(.35, .8, a)); P.blur = 1.0; P.expo = 1.05; P.rayAmt = .03; P.rayCol.setRGB(1, .4, .2); C.sun.set(0, 4, -3); C.street(-1, 1.1, 1.3); C.hazeCol([.20, .06, .06], [.42, .10, .07], [.8, .2, .1], .75);
}
/** The glove on the right-hand grip, open (0) to shut (1). Gives back a way to place things relative to the head. */
export function holdGrip(C, c) {
  const d = C.d, B = d.film.bones[51], h = (x, y, z, o) => o.set(x, y, z).applyMatrix4(B.matrixWorld), G = C.glove; G.object.visible = true; G.close(c); tmp.set(.406, .202, .41); const ax = V(.03, -.05, .28).normalize(), Y = V(.55, .83, 0), Z = V().crossVectors(ax, Y).normalize(); Y.crossVectors(Z, ax); G.object.matrix.makeBasis(ax, Y, Z); G.object.quaternion.setFromRotationMatrix(G.object.matrix); G.object.position.copy(tmp).addScaledVector(Y, .012 + .07 * (1 - c)).addScaledVector(Z, .05 * (1 - c)); G.object.scale.setScalar(1.16); G.object.position.applyMatrix4(B.matrixWorld); G.object.quaternion.premultiply(B.quaternion);
  return h;
}
// 4. A hand closes.
function grip(a, t, dt, C) {
  const { d, F, P, eye, at, cam, ptr, tall } = C, c = ss(.12, .78, a); Object.assign(d.pose, { coil: 0 }); C.look.set(0, 1.5, -9); C.updateDragon(dt, t); C.rider.object.visible = true; C.rider.ride(t, { lean: .55 }); C.rider.armR.forEach((o) => { o.visible = false; });
  const h = holdGrip(C, c);
  const k = ss(0, 1, a), q = a > .78 ? Math.exp(-(a - .78) * 26) * .004 : 0; h(mix(1.02, .96, k) + ptr.sx * .02, mix(.40, .33, k), mix(.02, .10, k), eye); h(.39, mix(.24, .225, k) + q, mix(.44, .42, k), at); cam.fov = tall ? 34 : 24; cam.near = .02; cam.up.set(.16, 1, 0);
  F.uMacro.value = 1; F.uEye.value = 1; F.uPearl.value = .5; F.uHot.value = 0; F.uLit.value = 0; h(1.1, 1.1, -.35, tmp); C.key.position.copy(tmp); h(.4, .2, .42, tmp); C.key.target.position.copy(tmp); C.key.color.set('#a8c6ff'); C.key.intensity = 13; C.key.angle = .5; h(.1, .75, 1.35, tmp); C.rim.position.copy(tmp); h(.4, .2, .42, tmp); C.rim.target.position.copy(tmp); C.rim.color.set('#ff5a2a'); C.rim.intensity = 22; C.fill.intensity = .25; C.S.environmentIntensity = .55;
  h(.43, .25, .42, tmp); P.focus = eye.distanceTo(tmp); P.blur = 4.2; P.max = C.low ? 8 : 13; P.expo = 1.1; C.street(1, .5); C.haze(false); C.plateAt(42, 2.6, 6, .5); C.S.getObjectByName('plate').rotation.y = Math.PI;
}
// 5. Dark. Something glows between the claws, breathes, and catches.
function wheel(a, t, dt, C) {
  const { d, F, P, eye, at, cam, ptr, tall, stage } = C, lit = ss(.30, .62, a), breath = .5 + .5 * Math.sin(t * 2.1), heat = mix(.035 + .05 * breath * ss(0, .3, a) + .10 * ss(.05, .3, a), 1, lit), flick = C.flick;
  const spin = ss(.48, .98, a); Object.assign(d.pose, { jaw: .1 + .25 * lit, speed: .42 * spin, roll: mix(0, 16, spin) }); C.look.set(ptr.sx * .9, .9 - ptr.sy * .4, -1).add(eye); C.updateDragon(dt, t); F.uBlur.value = C.calm ? 0 : ss(.1, 1, spin) * .85;
  const k = ss(0, 1, a), tr = lit * (1 - .6 * spin) * .006; eye.set(mix(-1.62, -1.16, k), mix(.30, .40, k), mix(-2.42, -2.30, k)); at.set(mix(.02, -.02, k), mix(.47, .50, k), mix(-1.24, -1.30, k)); eye.x += ptr.sx * .05; eye.y -= ptr.sy * .03; eye.x += Math.sin(t * 41) * tr; eye.y += Math.sin(t * 47 + 1) * tr; cam.fov = tall ? 50 : 29; cam.up.set(.10 + .05 * k, 1, 0);
  F.uPearl.value = mix(.25, 5, lit) * flick * (heat + .2); F.uHot.value = 3.2 * lit * flick; F.uLit.value = ss(.30, .56, a); F.uEye.value = 0; F.uMouth.value = .05 + .3 * lit;
  C.pearl.position.copy(d.film.bones[112].position); C.pearl.intensity = heat * 9 * flick; C.pearl.color.set(lit > .5 ? '#ff7a30' : '#ff4a18'); C.pearlShadow = true;
  C.glow.position.set(-1.0, .95, -2.15); C.glow.intensity = 2.6 * lit * flick; spot(C.key, '#8db4ea', 62, [-3.4, 3.4, -3.9], [0, .5, -1.1], .42); spot(C.rim, '#ff3a22', 10, [3.2, 1.2, 1.6], [0, .5, -1.2], .6); C.fill.intensity = .10; C.S.environmentIntensity = .30 + .1 * lit;
  C.plateAt(70, 3.6, 7.5, .22); stage.plate.position.x = 42; stage.plate.rotation.y = -2.62; C.haze(false); C.fire(lit, spin, false); stage.eu.uOn.value = mix(.06 * ss(.1, .3, a), .8, lit); stage.eu.uRun.value = spin * .5; stage.ru.uSmear.value = spin; C.go += dt * spin * 9;
  P.focus = eye.distanceTo(tmp.set(-.11, .52, -1.55)); P.blur = 3.4; P.expo = mix(1.25, .95, lit); P.bloom = mix(.7, 1.15, lit); P.rayAmt = .02 + lit * .07; P.rayCol.setRGB(1, .42, .15); P.flash = ss(.93, 1, a) * .9; P.grain = mix(.05, .036, lit); C.sun.copy(C.pearl.position);
}
// 6. A long lens. A small fire far down the road, then it is not small.
function charge(b, t, dt, C) {
  const { d, F, P, eye, at, cam, ptr, tall, stage } = C, k = b * b * .35 + b * .65, far = 1 / mix(1 / 58, 1 / 5.4, Math.pow(k, 1.25)), near = ss(.55, 1, b), flick = C.flick;
  Object.assign(d.pose, { speed: 1, steer: Math.sin(t * .9) * .05, lean: Math.sin(t * .7) * .10 * (1 - near * .6), jaw: mix(.12, .95, ss(.62, .96, b)) }); C.look.set(ptr.sx * .45, .95, -.5).lerp(eye, .5); C.updateDragon(dt, t); F.uBlur.value = C.calm ? 0 : 1.1; C.go += dt * 30;
  const sh = C.calm ? 0 : mix(.004, .012, near); eye.set(-.30 + ptr.sx * .10 + Math.sin(t * 37) * sh, mix(1.30, .74, near) + Math.sin(t * 43) * sh, -far - 1.2); at.set(mix(.0, -.06, near), mix(1.12, .98, near), 0); cam.fov = tall ? mix(16, 23, near) : mix(9.5, 15.5, near); cam.up.set(.03 + .11 * near, 1, 0);
  C.glow.position.set(-.5, .12, -2.5); C.glow.intensity = .9 * flick; F.uPearl.value = 3.5 * flick; F.uHot.value = 3 * flick; F.uEye.value = mix(2.0, .55, near) * (1 + 2.6 * ss(.90, 1, b)); F.uMouth.value = mix(.3, .9, near) * flick; C.pearl.position.copy(d.film.bones[112].position); C.pearl.intensity = 5 * flick;
  spot(C.key, '#a8c6ff', 300, [-3.4, 5.4, -3.2], [0, .9, -1], .36); spot(C.rim, '#ff6a2c', 430, [1.8, 4.6, 6.5], [0, 1, -.5], .6); C.fill.intensity = .22; C.S.environmentIntensity = .55;
  const pz = 190, span = 2 * Math.tan(17 * Math.PI / 180) * (pz + far) / 16; C.plateAt(pz, span * .62, span * .62 * 1.50, .85); C.haze(true); C.hazeCol([.30, .085, .06], [.55, .14, .07], [.9, .25, .10], 1); C.fire(1, 1, true); stage.eu.uOn.value = .8; stage.eu.uRun.value = 1; stage.ru.uSmear.value = .9;
  P.focus = mix(far + 1.2 - 1.3, far + 1.2 - 1.75, near); P.blur = mix(7, 2.6, ss(0, .8, b)); P.expo = mix(.95, 1.0, near); P.rayAmt = .03; P.rayCol.setRGB(1, .40, .16); P.rush = C.calm ? 0 : .05 * near; P.flash = .9 * (1 - ss(0, .045, b)); C.rider.object.visible = true; C.rider.ride(t); C.sun.set(0, 1.5, 60);
  // both tyres throw sparks
  C.sparks.visible = true; const s = C.su; s.uOn.value = .9; d.anchors.wheelF.getWorldPosition(s.uO.value[0]).setY(.02); d.anchors.wheelR.getWorldPosition(s.uO.value[1]).setY(.02); s.uO.value[2].copy(s.uO.value[0]); s.uV.value.set(0, 1.1, 5); s.uS.value = 1.5; s.uW.value = 1.5; s.uL.value = .9;
}
// 7. The lens is lying on the road. A claw comes down in front of it.
function claw(a, t, dt, C) {
  const { d, F, P, eye, at, cam, ptr, tall, stage } = C, come = ss(0, .40, a), hit = ss(.34, .42, a), sl = ss(.16, .42, a), run = 1 - ss(.5, 1, a) * .5; d.object.position.z = mix(9, 0, come) - ss(.4, 1, a) * 1.1; Object.assign(d.pose, { speed: .8, slide: sl, jaw: .3 + .4 * hit, sparks: 0 }); C.look.set(-6, 1, 0); C.updateDragon(dt, t); C.rider.object.visible = true; C.rider.ride(t, { tight: 1, lean: .6 }); C.go += dt * 22 * run;
  d.film.bones[87].getWorldPosition(tmp); const cx = -.72, cz = .68 - ss(.4, 1, a) * 1.1, sh = C.calm ? 0 : .010 * hit * run; eye.set(mix(-1.16, -1.36, a) + ptr.sx * .04 + Math.sin(t * 53) * sh, .075 + Math.abs(Math.sin(t * 61)) * sh, cz + mix(1.42, 1.0, a)); at.set(mix(-.92, -1.0, a), mix(.24, .20, a), cz + .05); cam.fov = tall ? 56 : 38; for (let i = 0; i < 3; i++) { d.film.bones[88 + i * 2].rotation.x = .42; d.film.bones[89 + i * 2].rotation.x = -.80; } d.object.updateMatrixWorld(true); cam.near = .03; cam.up.set(-.14, 1, 0);
  C.sparks.visible = true; const s = C.su; s.uOn.value = hit * mix(1, .7, a); [89, 91, 93].forEach((b, i) => d.film.bones[b].getWorldPosition(s.uO.value[i]).setY(.015)); for (const o of s.uO.value) o.x -= .07; s.uV.value.set(.35, 1.2, 3.6 * run); s.uS.value = .7; s.uW.value = .8; s.uL.value = 1; C.fire(1, run, false); C.scrape.visible = true; C.scrape.position.set(s.uO.value[1].x, .006, s.uO.value[1].z); C.scu.uOn.value = hit; C.scu.uGo.value = C.go;
  F.uBlur.value = C.calm ? 0 : .9 * run; F.uHot.value = 3 * C.flick; F.uPearl.value = 3; F.uScale.value = .8; F.uEye.value = 1.4; F.uMouth.value = .6; C.pearl.position.copy(d.film.bones[112].getWorldPosition(tmp)); C.pearl.intensity = 2.2; C.glow.position.copy(s.uO.value[0]).add(tmp2.set(.1, .16, .25)); C.glow.color.set('#ff8a3c'); C.glow.intensity = .35 * hit * C.flick; C.glow.distance = 4;
  spot(C.key, '#a8c6ff', 330, [-3.2, 4.2, 5.5], [-.6, .3, .4], .5); spot(C.rim, '#ff6a2c', 170, [-4, 3.6, -7], [0, .8, 0], .6); C.fill.intensity = .2; C.S.environmentIntensity = .5; stage.ru.uSmear.value = .8 * run; C.street(-1, 1); C.hazeCol([.30, .085, .06], [.55, .14, .07], [.9, .25, .10], .9); C.smokeAt(s.uO.value[1].x + .3, .35, s.uO.value[1].z + .1, 1.8, .6 * hit, 0);
  P.focus = eye.distanceTo(s.uO.value[0]); P.blur = 1.8; P.rush = C.calm ? 0 : .03 * run; P.bloom = 1.1; P.flash = .05 * ss(.345, .37, a) * (1 - ss(.37, .46, a)); C.sun.set(-1, .6, -8); P.rayAmt = .03;
}
// 8. THE SLIDE, side-on and tilted. It comes to rest, and the frame holds.
function slide(a, t, dt, C) {
  const { d, F, P, eye, at, cam, ptr, tall, stage } = C, stop = ss(.0, .72, a), run = 1 - stop, hold = ss(.66, .8, a); Object.assign(d.pose, { speed: mix(.42, 0, stop), slide: 1, jaw: mix(.7, .2, hold), sparks: 0, judge: .0 }); C.look.copy(eye); C.updateDragon(dt, t); C.rider.object.visible = true; C.rider.ride(t, { tight: 1, lean: mix(.62, .5, stop), turn: -.5 * hold, nod: -.45 }); C.go -= dt * 26 * run * run;
  const sd = -1, k = ss(0, 1, a), sh = C.calm ? 0 : .012 * run; eye.set(mix(-2.3, -.7, k) + ptr.sx * .12 + Math.sin(t * 39) * sh, mix(.22, .34, k) + Math.sin(t * 47) * sh, sd * mix(tall ? 8.5 : 3.9, tall ? 10.2 : 5.3, k)); at.set(mix(-.35, .05, k), mix(.78, .84, k), 0); cam.fov = tall ? 44 : mix(33, 31, k); cam.up.set(mix(.26, .17, k), 1, 0); if (tall) { eye.set(mix(-4.7, -4.4, k), mix(.30, .45, k), mix(-3.4, -4.4, k)); at.set(-.75, mix(.72, .82, k), .1); }
  C.sparks.visible = run > .02; const s = C.su; s.uOn.value = run; d.anchors.wheelF.getWorldPosition(s.uO.value[0]).setY(.02); d.film.bones[105].getWorldPosition(s.uO.value[1]).setY(.02); d.anchors.wheelR.getWorldPosition(s.uO.value[2]).setY(.02); s.uV.value.set(1.6, 1.5, sd * 2.6 * run); C.fire(1, .35 + .65 * run, false); s.uS.value = 1.1; s.uW.value = 1.5; s.uL.value = 1.1;
  F.uBlur.value = C.calm ? 0 : .9 * run; F.uHot.value = 3 * C.flick; F.uPearl.value = 3.5; F.uScale.value = .6; F.uEye.value = 1.8; F.uMouth.value = .7; C.pearl.position.copy(d.film.bones[112].getWorldPosition(tmp)); C.pearl.intensity = 6 * C.flick;
  spot(C.key, '#a8c6ff', 330, [3.4, 5.2, sd * 4.6], [0, .8, 0], .5); spot(C.rim, '#ff6a2c', 900, [-2.5, 5, -sd * 7], [0, .9, 0], .6); C.fill.intensity = .22; C.S.environmentIntensity = .55; C.glow.position.set(.6, .3, sd * .8); C.glow.intensity = 1.5 * C.flick; C.street(-sd, 1.05); C.hazeCol([.30, .085, .06], [.55, .14, .07], [.95, .27, .10], 1); stage.ru.uSmear.value = .8 * run; C.smokeAt(1.3, .55, -sd * .9, 3.4, .35 + .5 * ss(.1, .5, a), sd);
  P.focus = eye.distanceTo(tall ? tmp.set(-1.3, .8, -.5) : tmp.set(0, .8, sd * .3)); P.blur = 1.5; P.rush = C.calm ? 0 : .022 * run; C.sun.set(0, 1.2, -sd * 30); P.rayAmt = .05; P.rayCol.setRGB(1, .4, .16);
}
// 9. Straight down. It writes its name on the road.
function title(a, t, dt, C) {
  const { d, F, P, eye, at, cam, ptr, tall, stage } = C, go = ss(0, .70, a), x = mix(-7.5, 15, Math.pow(a / .78, 1.15)), on = a < .9; d.object.rotation.y = -Math.PI / 2; d.object.position.set(x, 0, -.25); d.object.visible = C.rider.object.visible = on; Object.assign(d.pose, { speed: .42, lean: Math.sin(a * 9) * .3, sparks: 0 }); C.look.set(x + 9, 1, 0); C.updateDragon(dt, t); if (on) C.rider.ride(t);
  C.title.visible = true; C.tu.uT.value = clamp((x - 1.9 + 4.4) / 8.8, 0, 1.1); C.tu.uTime.value = t; C.tu.uOld.value = ss(.72, 1, a) * 1.1; C.tu.uL.value.set(mix(-2, 0, go), 0, 0); const k = ss(0, 1, a), W = tall ? 9.9 : 11.2; cam.fov = 34; const hgt = W / (2 * Math.tan(17 * Math.PI / 180) * cam.aspect); eye.set(ptr.sx * .18, Math.max(tall ? 0 : 9.5, hgt) * mix(1.12, 1, k), .02 - ptr.sy * .12); at.set(0, 0, 0); cam.up.set(mix(-.16, .0, k), 0, -1);
  F.uBlur.value = C.calm ? 0 : 1; F.uHot.value = 3 * C.flick; F.uPearl.value = 3; F.uEye.value = 2; C.pearl.position.copy(d.film.bones[112].getWorldPosition(tmp)); C.pearl.intensity = on ? 9 : 0; C.glow.position.set(clamp(x - 1.6, -5, 5), .5, 0); C.glow.intensity = on ? 12 : 0; C.glow.color.set('#ff7a30'); C.glow.distance = 7;
  spot(C.key, '#ffd2a0', 900, [-11, 6, -8], [0, 0, 0], .6); spot(C.rim, '#8db4ea', 420, [12, 6, 8], [0, 0, 0], .6); C.fill.intensity = .18; C.S.environmentIntensity = .4; C.hideStreet(); C.haze(false); stage.ru.uWet.value = .7; stage.ru.uLine.value = 0;
  C.sparks.visible = true; const s = C.su, fx = clamp(x - 1.5, -6, 9); s.uOn.value = on ? .55 * (1 - ss(5, 9, fx)) : 0; s.uO.value.forEach((o) => o.set(fx, .02, -.25)); s.uV.value.set(-3.4, 1, 0); s.uS.value = 1.5; s.uW.value = 2.6; s.uL.value = 1.2; P.focus = eye.y; P.blur = 2.5; P.bloom = 1; P.expo = 1.1;
}
export const SHOTS = [[1.05, 'the eye', eyeOpens], [1.0, 'the scales', scales], [1.05, 'the meeting', meeting], [.75, 'the grip', grip], [1.1, 'the wheel', wheel], [1.1, 'the charge', charge], [.9, 'the claw', claw], [1.15, 'the slide', slide], [1.3, 'the title', title]];
export const LENGTH = SHOTS.reduce((a, s) => a + s[0], 0);
/** 0..1 through the whole film -> shot number and how far into it, as one number (2.5 = halfway through shot 3) */
export const filmAt = (u) => { let x = clamp(u) * LENGTH; for (let i = 0; i < SHOTS.length; i++) { if (x < SHOTS[i][0] || i === SHOTS.length - 1) return i + Math.min(.9999, x / SHOTS[i][0]); x -= SHOTS[i][0]; } };
/** and back, for links and tests */
export const unfilm = (f) => { let x = 0; for (let i = 0; i < SHOTS.length; i++) { if (f < i + 1 || i === SHOTS.length - 1) return (x + (f - i) * SHOTS[i][0]) / LENGTH; x += SHOTS[i][0]; } };
