// The film: one renderer, one dragon, one street, nine shots. createFilm(canvas) -> { frame(position, dt, t, pointer), draw(), size() }.
import * as THREE from 'three';
import { createFilmDragon } from './skin.js';
import { EYE_C, EYE_T } from '../dragon/head.js';
import { nightStreet } from './look.js';
import { createStage } from './stage.js';
import { createLens } from './lens.js';
import { createFilmRider } from './rider.js';
import { makeMark, makeGlove, makeSparks, makeScrape, makeSmoke, makeTitle } from './props.js';
import { createTitle } from '../world/title.js';
import { SHOTS } from './shots.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), mix = (a, b, t) => a + (b - a) * t;

export async function createFilm(canvas, { low = false, calm = false, words = 0, titleSource = null } = {}) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); R.toneMapping = THREE.NoToneMapping; R.outputColorSpace = THREE.LinearSRGBColorSpace; R.shadowMap.enabled = true; R.shadowMap.autoUpdate = false; R.info.autoReset = false;
  const S = new THREE.Scene(); S.background = new THREE.Color('#020306'); S.environment = nightStreet(R); const cam = new THREE.PerspectiveCamera(30, 1, .1, 700);
  const [d, stage] = await Promise.all([createFilmDragon({ low }), createStage(R, S, { low })]); S.add(d.object); const F = d.film.u; F.tCity.value = stage.city; const rider = createFilmRider(d); S.add(rider.object); const lens = createLens(R, S, { low }), P = lens.P;
  // one hard key for each shot, with a true shadow; the rest is rim, a little sky, and whatever is burning
  const key = new THREE.SpotLight('#fff', 0, 0, .5, .5, 2); key.castShadow = true; key.shadow.mapSize.setScalar(low ? 1024 : 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .012; key.shadow.camera.near = .2; S.add(key, key.target);
  const rim = new THREE.SpotLight('#fff', 0, 0, .6, .6, 2), fill = new THREE.HemisphereLight('#3a5f9a', '#2a0d08', .3), glow = new THREE.PointLight('#ff8a3c', 0, 7, 2); S.add(rim, rim.target, fill, glow);
  const pearl = new THREE.PointLight('#ff6a24', 0, 9, 2); pearl.castShadow = true; pearl.shadow.mapSize.setScalar(256); pearl.shadow.camera.near = .03; pearl.shadow.camera.far = 9; pearl.shadow.bias = -.002; pearl.shadow.normalBias = .01; S.add(pearl);
  const mark = makeMark(), glove = makeGlove(), sparks = makeSparks(low), scrape = makeScrape(), smoke = makeSmoke(low), ttl = makeTitle(titleSource || createTitle()); S.add(mark, glove.object, sparks.object, scrape.object, smoke.object, ttl.object);

  let W = 1, H = 1, dpr = 1, last = -1, warm = false, backdrop = null;
  const C = { d, F, P, S, cam, stage, rider, mark, glove, key, rim, fill, glow, pearl, low, calm, words, eye: V(), at: V(), look: V(), sun: V(), tmp3: V(), EYE_C, EYE_T, ptr: { sx: 0, sy: 0 }, flick: 1, go: 0, tall: false, cut: true, pearlShadow: false,
    sparks: sparks.object, su: sparks.u, scrape: scrape.object, scu: scrape.u, title: ttl.object, tu: ttl.u,
    updateDragon(dt, t) { if (C.cut) for (let i = 0; i < 16; i++) d.update(.05, t, C.look); else d.update(dt, t, C.look); d.object.updateMatrixWorld(true); },      // after a cut the head must already be where it was going
    plateAt(z, sc, y, dim) { backdrop = null; const o = stage.plate; o.visible = true; o.position.set(0, y, z); o.rotation.set(0, z > 0 ? Math.PI : 0, 0); o.scale.setScalar(sc); o.material.uniforms.uK.value = dim; },
    street(dir, dim, zoom = 1, shift = 0) { backdrop = { dir, zoom, shift }; stage.plate.visible = true; stage.plate.material.uniforms.uK.value = dim; stage.road.position.z = dir * 100; stage.haze.rotation.y = dir > 0 ? 0 : Math.PI; stage.haze.visible = true; },
    hideStreet() { backdrop = null; stage.plate.visible = false; stage.haze.visible = false; }, haze(on) { stage.haze.visible = on; }, hazeCol(a, b, c, k) { stage.haze.children.forEach((m, i) => { m.material.uniforms.uC.value.setRGB(...[a, b, c][i]); m.material.uniforms.uA.value = [.20, .36, .5][i] * k; }); },
    fire(on, run, front) { const p = d.film.bones[112].getWorldPosition(stage.flames.position); stage.flames.visible = on > .01; d.film.old.parent.getWorldQuaternion(stage.flames.quaternion); stage.front.visible = front; stage.front.position.copy(p); stage.fu.uOn.value = on; stage.fu.uRun.value = run; },
    smokeAt(x, y, z, size, on) { const g = smoke.object; g.visible = on > .01; smoke.u.uOn.value = on; g.children.forEach((m, i) => { const k = i / g.children.length, s = size * (.55 + k * .9); m.scale.set(s * 1.25, s * .8, 1); m.position.set(x + Math.sin(i * 2.4) * size * .45, y + s * .18, z + Math.cos(i * 2.4) * size * .22); m.quaternion.copy(cam.quaternion); }); },
  };
  function reset() {
    Object.assign(d.pose, { coil: 0, speed: 0, slide: 0, lean: 0, steer: 0, jaw: .1, judge: 0, roll: 0, sparks: 0 }); d.object.position.set(0, 0, 0); d.object.rotation.set(0, 0, 0); d.object.scale.setScalar(1); d.object.visible = true; F.uBlur.value = 0; F.uEye.value = 1; F.uPearl.value = 1; F.uHot.value = 1; F.uMouth.value = .3; F.uLit.value = 1; F.uLid.value = 1; F.uMacro.value = 0; F.uScale.value = 0; F.uCity.value = .5;
    rider.object.visible = mark.visible = glove.object.visible = sparks.object.visible = scrape.object.visible = smoke.object.visible = ttl.object.visible = false; mark.scale.setScalar(1); mark.position.y = 1.95; mark.material.emissiveIntensity = 0;
    stage.flames.visible = stage.front.visible = false; stage.eu.uOn.value = 0; stage.ru.uSmear.value = 0; stage.ru.uWet.value = 1; stage.ru.uLine.value = 1; stage.haze.visible = true; stage.haze.rotation.y = 0; stage.road.position.z = 100; backdrop = null;
    pearl.color.set('#ff7a30'); pearl.intensity = 0; pearl.distance = 9; glow.color.set('#ff8a3c'); glow.intensity = 0; glow.distance = 7; C.pearlShadow = false; fill.color.set('#3a5f9a'); sparks.u.uN.value = .06; stage.eu.uN.value = .08; cam.near = .1; cam.up.set(0, 1, 0); cam.clearViewOffset(); C.off = null; C.street3 && (C.street3.visible = false); stage.ru.uBend.value = stage.ru.uEdge.value = 0; stage.plate.material.uniforms.t.value = stage.city; F.tCity.value = stage.city; key.penumbra = .5;
    Object.assign(P, { focus: 3, blur: 1, max: low ? 7 : 11, rayAmt: 0, bloom: 1, expo: 1, fade: 1, flash: 0, paint: 1, rush: 0, grain: .036 }); C.sun.set(0, 1, 0);
  }
  /** One picture. `id` names the shot: when it changes, that is a cut. `shot(C)` sets the scene and the camera. */
  function play(id, shot, dt, t, ptr, jump = false) {
    C.cut = jump || id !== last; last = id; C.ptr = ptr; C.flick = mix(C.flick, .88 + .24 * Math.random(), 1 - Math.exp(-22 * dt)); stage.fu.uT.value = sparks.u.uT.value = scrape.u.uT.value = smoke.u.uT.value = P.time = t; cam.aspect = W / H; C.tall = W < H;
    reset(); shot(C); if (C.debug) C.debug(C); if (C.off) cam.setViewOffset(W, H, W * C.off[0], H * C.off[1], W, H);
    cam.position.copy(C.eye); cam.lookAt(C.at); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); stage.ru.uGo.value = -C.go % 1000; stage.eu.uO.value.copy(d.film.bones[112].position); stage.eu.uA.value = sparks.u.uA.value = W / H;
    if (backdrop) { const D = 100, sc = 2 * Math.tan(cam.fov * Math.PI / 360) * (D + Math.abs(C.eye.z)) * Math.max(1, cam.aspect * 9 / 16) * 1.4 / 9 * backdrop.zoom, o = stage.plate; o.position.set(C.eye.x * .9 + backdrop.shift, C.eye.y + sc * 1.5, backdrop.dir * D); o.rotation.set(0, backdrop.dir > 0 ? Math.PI : 0, 0); o.scale.setScalar(sc); }
    C.sunP ??= V(); C.sunP.copy(C.sun).project(cam); P.rayPos.set(C.sunP.x * .5 + .5, C.sunP.y * .5 + .5); P.rushC.copy(P.rayPos);
  }
  /** f: 0..9, the shot of the opening and how far into it */
  const frame = (f, dt, t, ptr, jump) => { const i = Math.min(SHOTS.length - 1, Math.floor(f)); play(i, (c) => SHOTS[i][2](f - i, t, dt, c), dt, t, ptr, jump); };
  const KEEP = [stage.embers, sparks.object, scrape.object, ttl.object];
  function draw() { R.info.reset(); R.shadowMap.needsUpdate = true; pearl.shadow.autoUpdate = C.pearlShadow; pearl.shadow.needsUpdate = false; stage.embers.visible = stage.eu.uOn.value > 0; d.film.tyre.geometry.instanceCount = F.uBlur.value > .002 ? 8 : 1; stage.mirror(cam, KEEP); lens.render(cam); }
  function size(w, h, ratio) { W = w; H = h; dpr = ratio; R.setPixelRatio(dpr); R.setSize(W, H, false); lens.size(W, H, dpr); }
  /** every shot drawn once behind the loading screen, so no cut has to wait for the graphics card */
  function rehearse() { for (let i = 0; i < SHOTS.length; i++) { frame(i + .6, .016, 1, { sx: 0, sy: 0 }, true); draw(); } last = -1; }
  return { frame, play, draw, size, rehearse, R, C, P, get dpr() { return dpr; }, info: () => ({ calls: R.info.render.calls, tris: R.info.render.triangles, dpr }), finish() { const g = R.getContext(), px = new Uint8Array(4); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); } };
}
