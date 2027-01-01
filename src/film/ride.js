// THE RIDE, filmed like the opening. Each stop is its own shot, held while you read, in its district's city and its district's light.
// On the way to the next one the film cuts to a close-up of the dragon, and when it cuts back you are somewhere else.
// Stops: how far you have scrolled is how far you have travelled. Close-ups: the road runs by itself, like in the opening.
import * as THREE from 'three';
import { createStreet } from './street.js';
import { holdGrip } from './shots.js';
import { events } from '../content/fest.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, tmp = V(), tmp2 = V();
const spot = (L, col, k, pos, to, ang) => { L.color.set(col); L.intensity = k; L.position.set(...pos); L.target.position.set(...to); L.angle = ang; };
export const CUT = [.70, .89];                                  // between these, in every section, the close-up is on
// the light at the end of each road (the same colours the city paintings were made with)
const HOT = { about: [1.25, .30, .06], code: [.10, .62, 1.05], machines: [1.35, .44, .07], stage: [1.25, .13, .40], arts: [1.30, .66, .13], sports: [.20, .95, .42], games: [.50, .24, 1.20], schedule: [.16, .38, 1.10], pronight: [1.60, .34, .09] };
// how each stop is framed, from arriving to leaving: [behind, up, side, lens, look height, tilt]. Never the same picture twice in a row
const RIG = [
  [[9.6, 2.9, -1.1, 39, 1.9, .05], [7.2, 2.0, -.7, 41, 1.6, .0]], [[6.4, .62, 1.5, 38, 1.5, -.07], [5.2, .9, 1.1, 40, 1.35, -.03]], [[10.5, 3.5, -2.4, 36, 1.7, .06], [8.6, 2.8, -1.7, 38, 1.6, .02]], [[6.1, .36, -2.0, 42, 2.0, .09], [5.1, .5, -1.6, 44, 1.8, .04]],
  [[15, 2.2, 2.0, 21, 1.9, 0], [12.5, 1.9, 1.5, 22, 1.8, 0]], [[7.8, 2.7, .7, 44, 1.7, -.05], [6.7, 2.1, .4, 46, 1.6, 0]], [[6.0, .9, 1.9, 42, 1.6, -.13], [5.3, 1.1, 1.3, 44, 1.5, -.07]], [[12.5, 3.4, -.9, 35, 2.5, 0], [10.5, 2.6, -.6, 36, 2.3, 0]], [[7.8, .65, -1.8, 40, 2.5, .06], [6.5, .95, -1.4, 42, 2.3, .02]], [[9, 1.1, 1.2, 36, 2.2, 0], [13, 2.4, 2.4, 32, 2.3, 0]],
];

/** film: from createFilm. stops: from the page. Gives back show(s, dt, t, ptr, jump), where s says where you are and what the dragon is doing. */
export async function createRide(film, stops, { low = false } = {}) {
  const C = film.C, { d, F, P, stage } = C, PUB = import.meta.env.BASE_URL + 'film/', loader = new THREE.TextureLoader();
  const plates = await Promise.all(stops.map(async (s) => { if (s.id === 'about') return stage.city; const t = await loader.loadAsync(`${PUB}city-${s.id}.webp`); t.colorSpace = THREE.NoColorSpace; t.wrapS = THREE.MirroredRepeatWrapping; film.R.initTexture(t); return t; }));
  const street = await createStreet(C.S, { low, stops }); C.street3 = street.object;
  const zones = stops.map((s, i) => { const h = HOT[s.id], m = Math.max(...h), n = new THREE.Color(...h.map((x) => x / m)), ev = events.map((e, k) => (e.kind === s.kind ? k : -1)).filter((k) => k >= 0); return { ...s, plate: plates[i], hot: h, neon: n, hex: '#' + n.getHexString(), air: new THREE.Color(...h.map((x, k) => x * .085 + [.006, .013, .022][k])), ev: ev.length ? [ev[0], ev.length] : [0, 28] }; });
  const Y = V(0, 1, 0), white = new THREE.Color('#fff'); let run = 0;

  /** the city of stop i, seen down the road (dir -1) or back along it (+1) */
  function city(i, dist, dir, bend, dim = 1, zoom = 1.25, k = 1) {
    const z = zones[i], h = z.hot; stage.plate.material.uniforms.t.value = z.plate; F.tCity.value = z.plate; C.street(dir, dim, zoom, bend * 72 * 72); C.hazeCol(h.map((x) => x * .20), h.map((x) => x * .38), h.map((x) => x * .66), k);
    street.set(dist, i, bend, z.air, z.neon, z.ev); stage.ru.uBend.value = bend; stage.ru.uEdge.value = 1; C.go = dist; P.rayCol.setRGB(...h.map((x) => x * .8)); return z;
  }
  /** sparks off both tyres: the faster it goes, the more there are and the further they fly */
  function tyres(k, v = 1) {
    const s = C.su, on = ss(.10, .75, k); C.sparks.visible = on > .01; s.uOn.value = on * .85; d.anchors.wheelF.getWorldPosition(s.uO.value[0]).setY(.02); d.anchors.wheelR.getWorldPosition(s.uO.value[1]).setY(.02); s.uO.value[2].copy(s.uO.value[1]); s.uV.value.set(0, .75, mix(3, 10, k) * v); s.uS.value = .8; s.uW.value = .9; s.uL.value = .95; s.uN.value = 1.0;
  }
  function burn(k) { C.fire(mix(.42, 1, k), k, false); stage.eu.uOn.value = mix(.25, .7, k); stage.eu.uRun.value = k; stage.eu.uN.value = 1.1; F.uBlur.value = C.calm ? 0 : ss(.05, .8, k); F.uHot.value = 3 * C.flick; F.uPearl.value = 3.2 * C.flick; C.pearl.position.copy(d.film.bones[112].getWorldPosition(tmp)); C.pearl.intensity = 4.5 * C.flick; stage.ru.uSmear.value = C.calm ? 0 : .85 * k; }

  // ---------------------------------------------------------------- held shots: you, the road, the gate
  function chase(i, a, s, t, dt) {
    const { eye, at, cam, tall } = C, sp = s.speed, bend = Math.sin(s.d * .013 + i) * .0011 * ss(0, 1, Math.min(1, Math.abs(s.d - 30) / 60)), L0 = RIG[i], R = L0[0].map((x, k) => mix(x, L0[1][k], ss(0, 1, a))), px = C.ptr.sx, py = C.ptr.sy;
    Object.assign(d.pose, { speed: sp, slide: s.slide, lean: clamp(s.lean + bend * 260 * sp, -1, 1), steer: s.steer, judge: s.judge, jaw: clamp(.08 + sp * .5 + s.slide * .5 - s.judge * .4), sparks: 0 }); d.object.position.set(px * 1.1 * (1 - s.hold), 0, 0);
    const back = R[0] * (1 + sp * .12) * (tall ? 1.3 : 1), sh = C.calm ? 0 : sp * .020; eye.set(R[2] + px * .5 + Math.sin(t * 37) * sh, R[1] - py * .3 + (tall ? .4 : 0) + Math.sin(t * 43 + 1) * sh, back); eye.y = Math.max(.16, eye.y); at.set(bend * 90, R[4], -7); cam.up.set(R[5] - s.lean * .07, 1, 0);
    const wide = R[3] + sp * 8; cam.fov = tall ? Math.min(78, 2 * Math.atan(Math.tan(wide * Math.PI / 360) * Math.max(1, .86 / cam.aspect)) * 180 / Math.PI) : wide; C.off = tall ? [0, .20] : [-.18, 0];
    C.look.copy(eye).lerp(tmp.set(px * 3, 1.5 - py, back * .4), .25); C.updateDragon(dt, t); C.rider.object.visible = true; C.rider.ride(t, { lean: .62 + sp * .30 - s.judge * .22, nod: -.12, turn: -s.lean * .35, tight: s.slide > .02 ? 1 : 0, roll: s.lean * .05 });
    const z = city(i, s.d, -1, bend, 1.05, 1.3, .8), L = street.lampAt(s.d), k = L.k; burn(sp); F.uScale.value = .55; F.uEye.value = 1.6; F.uMouth.value = .4;
    if (s.slide > .05) { tyres(Math.max(sp, s.slide * .8), .6); const q = C.su; d.film.bones[105].getWorldPosition(q.uO.value[2]).setY(.02); q.uOn.value = s.slide * .9; q.uV.value.set(-1.4, 1.1, mix(1.2, 6, sp)); C.smokeAt(.6, .4, 1.2, 2.2, .35 * s.slide * ss(.05, .4, sp + .1)); } else tyres(sp);
    // the street lamps do the lighting: each one comes over, throws a shadow across the road and goes. The colour of the place comes from in front
    spot(C.key, '#ffbf85', mix(190, 620, k), [L.side * 7.2, 8.8, mix(3.5, L.z, .75) + 1.5], [0, .6, 0], .5); C.key.penumbra = .8; spot(C.rim, z.hex, 420, [-L.side * 4.5, 4.2, -9], [0, .9, 0], .55); C.fill.intensity = .42; C.fill.color.copy(z.neon).lerp(white, .5); C.S.environmentIntensity = .62; C.glow.position.set(-2.6, 2.4, back * .55); C.glow.color.set('#9fbcf0'); C.glow.intensity = 7; C.glow.distance = 12;
    C.su.uN.value = back * .28; C.su.uW.value = 1.7; C.su.uS.value = 1.15; stage.eu.uN.value = back * .45; const park = 1 - ss(.03, .3, sp); P.focus = mix(back - .8, back + 2.5, park); P.blur = mix(.62, .26, park); P.max = low ? 6 : 9; P.rush = C.calm ? 0 : .028 * sp; P.rayAmt = .035; P.bloom = 1; P.expo = 1.08; C.sun.set(bend * 5200 * .6, 3, -72);
  }

  // ---------------------------------------------------------------- the cuts. a = 0..1 through the close-up, i = the stop it is taking you to
  const drive = (t, o = {}) => { Object.assign(d.pose, { speed: 1, slide: 0, jaw: .35, lean: Math.sin(t * .8) * .14, steer: Math.sin(t * 1.1) * .05, sparks: 0, ...o }); }, sh = (t, k) => (C.calm ? 0 : Math.sin(t * 41) * k);
  const lit = (i, key = 300, rim = 420) => { const z = zones[i]; spot(C.key, '#ffc592', key, [-3.6, 5.2, -3.0], [0, .9, -.6], .5); spot(C.rim, z.hex, rim, [3.4, 3.6, -4.5], [0, .9, -.4], .7); C.fill.intensity = .30; C.fill.color.copy(z.neon).lerp(white, .35); C.S.environmentIntensity = .6; };
  const CUTS = {
    code(a, i, t, dt) {                                          // the eye, with the new city running across it
      const E = d.film.eyePoint; drive(t, { jaw: .2 }); C.look.set(-1.2, 1.1, -12); C.updateDragon(dt, t); E(mix(.03, .012, a) + sh(t, .0006), mix(.030, .014, a), mix(.60, .47, a), C.eye); E(0, .004, 0, C.at); C.cam.fov = C.tall ? 36 : 25; C.cam.near = .02; C.cam.up.set(-.14, 1, 0); city(i, run, 1, 0, .6); F.uMacro.value = 1; burn(1); F.uBlur.value = 0; F.uEye.value = .5; F.uCity.value = 1.3; F.uLid.value = .80; F.uMouth.value = .2; { const g = .004 + C.ptr.sx * .014; F.uPupR.value.copy(C.EYE_C[0]).addScaledVector(C.EYE_T[0], g); F.uPupR.value.y += .004 - C.ptr.sy * .006 + g * .19; }
      lit(i); E(.9, .7, .55, tmp); C.key.position.copy(tmp); E(0, 0, 0, tmp); C.key.target.position.copy(tmp); C.key.intensity = 15; E(-.6, .6, -.4, tmp2); C.rim.position.copy(tmp2); C.rim.target.position.copy(tmp); C.rim.intensity = 18; C.rim.angle = .9; P.focus = C.eye.distanceTo(tmp); P.blur = 4; P.max = low ? 8 : 12; P.grain = .042; C.sun.set(0, 2, 60);
    },
    machines(a, i, t, dt) {                                      // the front tyre, throwing sparks
      drive(t); C.look.set(0, 1, -12); C.updateDragon(dt, t); C.rider.object.visible = true; C.rider.ride(t, { lean: .8 }); C.eye.set(mix(-1.75, -1.35, a) + sh(t, .006), .17 + Math.abs(sh(t * 1.3, .008)), mix(-.35, -.05, a)); C.at.set(0, mix(.42, .46, a), mix(-1.05, -1.15, a)); C.cam.fov = C.tall ? 52 : 34; C.cam.near = .04; C.cam.up.set(.14, 1, 0); city(i, run, -1, 0, 1, 1.3, .6); burn(1); tyres(1, 1.1); C.su.uO.value[2].copy(C.su.uO.value[0]); C.su.uO.value[1].copy(C.su.uO.value[0]); C.su.uW.value = 1.2; C.su.uN.value = .45; lit(i, 330, 420); F.uScale.value = .8; P.focus = 1.7; P.blur = 2.0; P.rush = C.calm ? 0 : .02; C.sun.set(0, 2, -60); P.rayAmt = .03;
    },
    stage(a, i, t, dt) {                                         // the jacket
      drive(t); C.look.set(0, 1, -12); C.updateDragon(dt, t); C.rider.object.visible = true; C.rider.ride(t, { lean: .58, turn: .1 }); C.eye.set(mix(-.95, -.55, a) + sh(t, .006), mix(1.95, 1.72, a), mix(2.6, 2.15, a)); C.at.set(0, 1.33, .05); C.cam.fov = C.tall ? 40 : 27; C.cam.up.set(.08, 1, 0); city(i, run, -1, 0, 1, 1.3, .6); burn(1); stage.eu.uN.value = 2.4; lit(i, 200, 620); C.key.position.set(-2.6, 4.6, 3.4); C.key.target.position.set(0, 1.2, .1); P.focus = C.eye.distanceTo(tmp.set(0, 1.35, .25)); P.blur = 1.7; C.sun.set(0, 2, -60); P.rayAmt = .05;
    },
    arts(a, i, t, dt) {                                          // the head, side-on, through a long lens, with the houses flying past behind it
      drive(t, { jaw: .5 + .2 * Math.sin(t * 1.3) }); C.look.set(-3, 1.2, -9); C.updateDragon(dt, t); C.rider.object.visible = true; C.rider.ride(t); d.film.bones[51].getWorldPosition(tmp2); C.eye.set(-5.6, 1.15 + sh(t, .006), mix(-3.3, -2.6, a)); C.at.set(0, tmp2.y - .02, tmp2.z + mix(.05, .25, a)); C.cam.fov = C.tall ? 30 : 17.5; C.cam.up.set(.05, 1, 0); city(i, run, -1, 0, 1, 1.3, .4); burn(1); tyres(1); lit(i, 420, 520); C.key.position.set(-4.5, 4.6, -5); F.uScale.value = .8; F.uEye.value = 1.1; F.uMouth.value = .8; P.focus = 5.5; P.blur = 2.2; C.sun.set(6, 2, -60);
    },
    sports(a, i, t, dt) {                                        // straight down
      drive(t, { lean: Math.sin(t * 1.1) * .32 }); C.look.set(0, 1, -12); C.updateDragon(dt, t); C.rider.object.visible = true; C.rider.ride(t, { lean: .8 }); d.object.position.x = Math.sin(t * 1.1 - .6) * .35; C.eye.set(.4, mix(7.2, 8.8, a), .6); C.at.set(.4, 0, -.2); C.cam.fov = C.tall ? 52 : 40; C.cam.up.set(mix(-.9, -.5, a), 0, -1); city(i, run, -1, 0, 1, 1.3, 0); C.hideStreet(); street.object.visible = true; burn(1); tyres(1, 1.1); C.su.uW.value = 2.2; lit(i, 420, 700); C.key.position.set(-6, 6.5, -3); C.rim.position.set(6, 4, -7); stage.ru.uWet.value = .8; P.focus = C.eye.y - .9; P.blur = .8; P.expo = 1.35; P.rush = C.calm ? 0 : .012;
    },
    games(a, i, t, dt) {                                         // the hand on the grip
      drive(t, { lean: 0, steer: 0 }); C.look.set(0, 1.5, -12); C.updateDragon(dt, t); C.rider.object.visible = true; C.rider.ride(t, { lean: .55 }); C.rider.armR.forEach((o) => { o.visible = false; }); const h = holdGrip(C, 1 - .12 * Math.pow(Math.max(0, Math.sin(t * 2.2)), 6)); h(mix(1.15, 1.02, a), .44 + sh(t, .004), mix(.30, .18, a), C.eye); h(.38, .23, .40, C.at); C.cam.fov = C.tall ? 36 : 25; C.cam.near = .02; C.cam.up.set(.16, 1, 0); city(i, run, 1, 0, .8, 1.3, .2); burn(1); F.uMacro.value = 1; F.uHot.value = 0;
      const z = zones[i]; h(1.2, 1.1, .1, tmp); h(.4, .2, .42, tmp2); C.key.position.copy(tmp); C.key.target.position.copy(tmp2); C.key.color.set('#ffc592'); C.key.intensity = 15; C.key.angle = .5; h(.0, .8, 1.4, tmp); C.rim.position.copy(tmp); C.rim.target.position.copy(tmp2); C.rim.color.set(z.hex); C.rim.intensity = 40; C.rim.angle = .7; C.fill.intensity = .3; C.S.environmentIntensity = .6; h(.43, .25, .42, tmp); P.focus = C.eye.distanceTo(tmp); P.blur = 3.4; P.max = low ? 8 : 12; C.sun.set(0, 2, 60);
    },
    schedule(a, i, t, dt) {                                      // the lens is on the road, and it goes by
      const zz = mix(15, -13, Math.pow(a, .9)); drive(t, { lean: .05 }); d.object.position.set(.5, 0, zz); C.look.set(-1.9, .3, 0); C.updateDragon(dt, t); C.rider.object.visible = true; C.rider.ride(t, { lean: .8 }); const near = Math.exp(-zz * zz * .07), pan = clamp(zz * .8, -9, 9); C.eye.set(-2.5, .15 + Math.abs(sh(t, .02)) * near, 0); C.at.set(.3, .62, pan); C.cam.fov = C.tall ? 58 : mix(34, 46, near); C.cam.up.set(.12, 1, 0); const fwd = C.at.z > 0 ? 1 : -1; city(i, run * .0 + 812 - 40, fwd, 0, 1, 1.3, .7); street.gate.visible = false; C.go = 0; burn(1); tyres(1, 1.4); lit(i, 420, 620); C.key.position.set(-5, 5, zz * .6 - 2); C.key.target.position.set(.4, .8, zz); C.rim.position.set(4, 4, zz - 6 * fwd); C.rim.target.position.set(.4, .9, zz); stage.ru.uSmear.value = 0; P.focus = Math.max(1.6, C.eye.distanceTo(tmp.set(.4, .8, zz)) - .6); P.blur = 1.4; P.rush = C.calm ? 0 : .012 * near; C.sun.set(0, 2, fwd * 60);
    },
    pronight(a, i, t, dt) {                                      // straight at you
      const r = ss(.15, .7, a); drive(t, { jaw: mix(.3, 1, r), lean: Math.sin(t * .7) * .06 }); C.eye.set(-.55 + sh(t, .010), mix(1.15, .72, a), mix(-9.5, -6.0, a)); C.at.set(0, .98, -.5); C.look.copy(C.eye); C.updateDragon(dt, t); C.rider.object.visible = true; C.rider.ride(t); C.cam.fov = C.tall ? 30 : 19; C.cam.up.set(-.10, 1, 0); city(i, run, 1, 0, 1.1, 1.3, 1); burn(1); C.fire(1, 1, true); tyres(1); F.uScale.value = .6; F.uEye.value = mix(1.4, 2.6, r); F.uMouth.value = mix(.4, 1.3, r); lit(i, 330, 520); C.key.position.set(-3.6, 5.2, -4.6); C.rim.position.set(2.4, 4.6, 6.5); P.focus = C.eye.distanceTo(tmp.set(0, 1, -1.9)); P.blur = 1.8; P.rush = C.calm ? 0 : .035; P.rayAmt = .04; C.sun.set(0, 2, 60);
    },
  };
  /** Out of the title and onto the road: low behind the back tyre, sparks coming at the lens. */
  function away(a, t, dt) { drive(t); C.look.set(0, 1, -12); C.updateDragon(dt, t); C.rider.object.visible = true; C.rider.ride(t, { lean: .85 }); C.eye.set(mix(1.35, .95, a) + sh(t, .008), mix(.16, .30, a) + Math.abs(sh(t * 1.2, .008)), mix(3.9, 4.7, a)); C.at.set(mix(.1, 0, a), mix(.58, .8, a), 0); C.cam.fov = C.tall ? 50 : 32; C.cam.near = .04; C.cam.up.set(-.12, 1, 0); city(0, run, -1, 0, 1.05, 1.3, .7); street.gate.visible = false; burn(1); tyres(1, .9); C.su.uO.value[0].copy(C.su.uO.value[1]); C.su.uW.value = 1.5; C.su.uN.value = .9; stage.eu.uN.value = 1.7; C.su.uS.value = 1.0; lit(0, 300, 560); C.key.position.set(-4, 5, 4); C.rim.position.set(2.5, 3.8, -6); F.uScale.value = .6; P.focus = C.eye.z - 1.4; P.blur = 1.3; P.rush = C.calm ? 0 : .03; C.sun.set(0, 2, -60); P.rayAmt = .04; }

  /** u = sections since the first stop (-1 = just after the title). s = { d, speed, lean, steer, slide, judge, hold } */
  function show(u, s, dt, t, ptr, jump) {
    run = (run + dt * 31) % 9000; const n = Math.floor(u), f = u - n;
    if (u < -.5) return film.play('away', () => away((u + 1) * 2, t, dt), dt, t, ptr, jump);
    if (n >= 0 && n < stops.length - 1 && f > CUT[0] && f < CUT[1]) { const i = n + 1; return film.play('cut' + i, () => CUTS[stops[i].id]((f - CUT[0]) / (CUT[1] - CUT[0]), i, t, dt), dt, t, ptr, jump); }
    const i = clamp(f >= CUT[1] ? n + 1 : n, 0, stops.length), a = i >= stops.length ? clamp(u - i) : clamp((u - i + .11) / (CUT[0] + .11)), L = Math.min(i, stops.length - 1); film.play(i >= stops.length ? 'hold' + L : 'hold' + i, () => { if (i >= stops.length) { const keep = RIG[L]; RIG[L] = RIG[stops.length]; chase(L, a, s, t, dt); RIG[L] = keep; } else chase(i, a, s, t, dt); }, dt, t, ptr, jump);
  }
  /** The poster's picture: the dragon parked across an empty road, you in front of it, from above. */
  const posterShot = (t, dt) => () => {
    Object.assign(d.pose, { speed: 0, judge: .2, jaw: .12, sparks: 0 }); d.object.rotation.y = Math.PI / 2; d.object.position.set(0, 0, 0); C.look.set(0, 8, 13); C.updateDragon(dt, t); C.rider.object.visible = true; C.rider.stand(tmp.set(.15, 0, 4.4), .06, t); C.eye.set(0, 8.2, 13.8); C.at.set(0, .2, 1.6); C.cam.fov = 31; C.off = [0, .17]; C.hideStreet(); C.haze(false); burn(0); C.fire(.8, .1, false); stage.eu.uOn.value = .5; stage.ru.uLine.value = 0; F.uScale.value = .5; F.uEye.value = 2;
    spot(C.key, '#ffc592', 1300, [-6, 9, 5], [0, .4, 1.2], .6); spot(C.rim, '#ff4a2a', 900, [6, 5, -7], [0, .6, 0], .7); C.fill.intensity = .3; C.S.environmentIntensity = .6; C.glow.position.set(0, .6, .2); C.glow.intensity = 5; P.focus = C.eye.distanceTo(tmp2.set(0, .8, 1.5)); P.blur = .4; P.grain = .02; P.expo = 1.1;
  };
  const rest = { d: 125, speed: .6, lean: 0, steer: 0, slide: .3, judge: 0, hold: 0 };
  return { show, posterShot, zones, street, rehearse() { for (let i = 0; i < stops.length - 1; i++) for (const f of [.2, .8]) { show(i + f, rest, .016, 1, { sx: 0, sy: 0 }, true); film.draw(); } show(-.8, rest, .016, 1, { sx: 0, sy: 0 }, true); film.draw(); } };
}
