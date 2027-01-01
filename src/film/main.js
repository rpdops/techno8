// FILM TEST, two shots: the wheel catches fire (5), then the dragon comes straight at you through the haze (6).
// Scroll is the story. ?at=0..2 opens at a moment, ?hold freezes real time there.
import * as THREE from 'three';
import { createFilmDragon } from './skin.js';
import { nightStreet } from './look.js';
import { createStage } from './stage.js';
import { createLens } from './lens.js';
import { createFilmRider } from './rider.js';
const Q = new URLSearchParams(location.search), V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, damp = (a, b, k, dt) => mix(a, b, 1 - Math.exp(-k * dt));
const low = Q.has('low') || matchMedia('(pointer:coarse)').matches, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const R = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); R.toneMapping = THREE.NoToneMapping; R.outputColorSpace = THREE.LinearSRGBColorSpace; R.shadowMap.enabled = true; document.body.prepend(R.domElement); R.info.autoReset = false;
const S = new THREE.Scene(); S.background = new THREE.Color('#020306'); S.environment = nightStreet(R); const cam = new THREE.PerspectiveCamera(30, 1, .1, 700);
const [d, stage] = await Promise.all([createFilmDragon({ low }), createStage(R, S, { low })]); S.add(d.object); const F = d.film.u, rider = createFilmRider(d); S.add(rider.object); const lens = createLens(R, S, { low }), P = lens.P;
// one hard key for each shot, with a true shadow; the pearl is the other lamp
const key = new THREE.SpotLight('#ffffff', 0, 0, .5, .5, 2); key.castShadow = true; key.shadow.mapSize.setScalar(low ? 1024 : 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .012; key.shadow.camera.near = 1; S.add(key, key.target);
const rim = new THREE.SpotLight('#ffffff', 0, 0, .6, .6, 2); S.add(rim, rim.target), rim.castShadow = false; const fill = new THREE.HemisphereLight('#3a5f9a', '#2a0d08', .3); S.add(fill);
const pearl = new THREE.PointLight('#ff6a24', 0, 9, 2); pearl.castShadow = true; pearl.shadow.mapSize.setScalar(256); pearl.shadow.camera.near = .03; pearl.shadow.camera.far = 9; pearl.shadow.bias = -.002; pearl.shadow.normalBias = .01; S.add(pearl);
const glow = new THREE.PointLight('#ff8a3c', 0, 7, 2); S.add(glow);                                // the fire outside the wheel, falling back on the tread and the hand
const C = (h) => new THREE.Color(h), tmp = V(0, 0, 0), eye = V(0, 0, 0), at = V(0, 0, 0), look = V(0, 1, -8); let W = 1, H = 1, dpr = 1, tall = false;
function size() { W = innerWidth; H = innerHeight; tall = W < H; dpr = Math.min(devicePixelRatio, low ? 1.25 : 1.5); R.setPixelRatio(dpr); R.setSize(W, H, false); lens.size(W, H, dpr); } addEventListener('resize', size); size();
const ptr = { x: 0, y: 0, sx: 0, sy: 0 }; addEventListener('pointermove', (e) => { ptr.x = e.clientX / W * 2 - 1; ptr.y = e.clientY / H * 2 - 1; }, { passive: true });
const story = () => { const m = document.documentElement.scrollHeight - innerHeight; return m > 0 ? clamp(scrollY / m) * 2 : 0; };
let st = 0, go = 0, flick = 1; const plate = (z, sc, y, dim) => { const o = stage.plate; o.position.set(0, y, z); o.rotation.y = Math.PI; o.scale.setScalar(sc); o.material.uniforms.uK.value = dim; };

function wheel(a, t, dt) {                                                 // SHOT 5. Dark. Something glows between the claws, breathes, and catches.
  const lit = ss(.30, .62, a), breath = .5 + .5 * Math.sin(t * 2.1), heat = mix(.035 + .05 * breath * ss(0, .3, a) + .10 * ss(.05, .3, a), 1, lit); flick = damp(flick, .86 + .28 * Math.random(), 22, dt);
  const spin = ss(.48, .98, a); Object.assign(d.pose, { coil: 0, slide: 0, lean: 0, steer: 0, judge: 0, jaw: .1 + .25 * lit, speed: .42 * spin, roll: mix(0, 16, spin) }); F.uBlur.value = calm ? 0 : ss(.1, 1, spin) * .85;
  const k = ss(0, 1, a), tr = lit * (1 - .6 * spin) * .006; eye.set(mix(-1.62, -1.16, k), mix(.30, .40, k), mix(-2.42, -2.30, k)); at.set(mix(.02, -.02, k), mix(.47, .50, k), mix(-1.24, -1.30, k)); eye.x += ptr.sx * .05; eye.y -= ptr.sy * .03; eye.x += Math.sin(t * 41) * tr; eye.y += Math.sin(t * 47 + 1) * tr; cam.fov = tall ? 50 : 29; cam.up.set(.10 + .05 * k, 1, 0);
  F.uPearl.value = mix(.25, 5, lit) * flick * (heat + .2); F.uHot.value = 3.2 * lit * flick; F.uLit.value = ss(.30, .56, a); F.uEye.value = .0; F.uMouth.value = .05 + .3 * lit;
  pearl.position.copy(d.film.bones[112].position); pearl.intensity = heat * 9 * flick; pearl.color.set(lit > .5 ? '#ff7a30' : '#ff4a18');
  glow.position.set(-1.0, .95, -2.15); glow.intensity = 2.6 * lit * flick; key.color.set('#8db4ea'); key.intensity = 62; key.position.set(-3.4, 3.4, -3.9); key.target.position.set(0, .5, -1.1); key.angle = .42; rim.color.set('#ff3a22'); rim.intensity = 10; rim.position.set(3.2, 1.2, 1.6); rim.target.position.set(0, .5, -1.2); fill.intensity = .10; S.environmentIntensity = .30 + .1 * lit;
  plate(70, 3.6, 7.5, .22); stage.plate.position.x = 42; stage.plate.rotation.y = -2.62 + Math.PI * 0; stage.haze.visible = false; stage.front.visible = false; stage.flames.visible = lit > .01; stage.flames.position.copy(pearl.position); stage.fu.uOn.value = lit; stage.fu.uRun.value = spin; stage.eu.uOn.value = mix(.06 * ss(.1, .3, a), .8, lit); stage.eu.uRun.value = spin * .5; stage.ru.uSmear.value = spin; go += dt * spin * 9;
  P.focus = eye.distanceTo(tmp.set(-.11, .52, -1.55)); P.blur = 3.4; P.expo = mix(1.25, .95, lit); P.bloom = mix(.7, 1.15, lit); P.rayAmt = .02 + lit * .07; P.rayCol.setRGB(1, .42, .15); P.rush = 0; P.fade = ss(.0, .05, a + .012); P.flash = ss(.93, 1, a) * .9; P.grain = mix(.05, .036, lit);
  rider.object.visible = false; return pearl.position;
}
const back = V(0, 1.5, 60);
function charge(b, t, dt) {                                                // SHOT 6. A long lens. A small fire far down the road, then it is not small.
  const k = b * b * .35 + b * .65, far = 1 / mix(1 / 58, 1 / 5.4, Math.pow(k, 1.25)), near = ss(.55, 1, b); flick = damp(flick, .9 + .2 * Math.random(), 22, dt);
  Object.assign(d.pose, { coil: 0, slide: 0, judge: 0, speed: 1, roll: 0, steer: Math.sin(t * .9) * .05, lean: Math.sin(t * .7) * .10 * (1 - near * .6), jaw: mix(.12, .95, ss(.62, .96, b)) }); F.uBlur.value = calm ? 0 : 1.1; go += dt * 30;
  const sh = calm ? 0 : mix(.004, .012, near); eye.set(-.30 + ptr.sx * .10 + Math.sin(t * 37) * sh, mix(1.30, .74, near) + Math.sin(t * 43) * sh, -far - 1.2); at.set(mix(.0, -.06, near), mix(1.12, .98, near) + .0, 0); cam.fov = tall ? mix(16, 23, near) : mix(9.5, 15.5, near); cam.up.set(.03 + .11 * near, 1, 0);
  glow.position.set(-.5, .12, -2.5); glow.intensity = .9 * flick; F.uPearl.value = 3.5 * flick; F.uHot.value = 3 * flick; F.uLit.value = 1; F.uEye.value = mix(2.0, .55, near) * (1 + 2.6 * ss(.90, 1, b)); F.uMouth.value = mix(.3, .9, near) * flick; pearl.position.copy(d.film.bones[112].position); pearl.intensity = 5 * flick; pearl.color.set('#ff7a30');
  key.color.set('#a8c6ff'); key.intensity = 300; key.position.set(-3.4, 5.4, -3.2); key.target.position.set(0, .9, -1); key.angle = .36; rim.color.set('#ff6a2c'); rim.intensity = 430; rim.position.set(1.8, 4.6, 6.5); rim.target.position.set(0, 1, -.5); fill.intensity = .22; S.environmentIntensity = .55;
  const pz = 190, span = 2 * Math.tan(17 * Math.PI / 180) * (pz + far) / 16; plate(pz, span * .62, span * .62 * 1.50, .85); stage.haze.visible = true; stage.haze.children.forEach((m, i) => { m.material.uniforms.uC.value.setRGB(...[[.30, .085, .06], [.55, .14, .07], [.9, .25, .10]][i]); m.material.uniforms.uA.value = [.20, .36, .5][i]; });
  stage.flames.visible = true; stage.front.visible = true; stage.front.position.copy(d.film.bones[112].position); stage.flames.position.copy(d.film.bones[112].position); stage.fu.uOn.value = 1; stage.fu.uRun.value = 1; stage.eu.uOn.value = .8; stage.eu.uRun.value = 1; stage.ru.uSmear.value = .9;
  P.focus = mix(far + 1.2 - 1.3, far + 1.2 - 1.75, near); P.blur = mix(7, 2.6, ss(0, .8, b)); P.expo = mix(.95, 1.0, near); P.bloom = 1; P.rayAmt = .03; P.rayCol.setRGB(1, .40, .16); P.rush = calm ? 0 : .05 * near; P.grain = .036; P.flash = .9 * (1 - ss(0, .045, b)); P.fade = 1 - ss(.955, .995, b); rider.object.visible = true; return back;
}
function frame(dt, t, jump) {
  const want = Q.has('at') && jump ? +Q.get('at') : story(); st = jump ? want : damp(st, want, calm ? 30 : 5, dt); if (Math.abs(st - want) < 1e-4) st = want; ptr.sx = damp(ptr.sx, ptr.x, 4, dt); ptr.sy = damp(ptr.sy, ptr.y, 4, dt); stage.fu.uT.value = P.time = t; stage.ru.uGo.value = -go % 1000;
  const sun = st < 1 ? wheel(st, t, dt) : charge(clamp(st - 1), t, dt); cam.position.copy(eye); cam.lookAt(at); cam.aspect = W / H; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); stage.eu.uO.value.copy(d.film.bones[112].position); stage.eu.uA.value = W / H;
  look.set(ptr.sx * .9, .9 - ptr.sy * .4, -1).multiplyScalar(1).add(eye); d.update(dt, t, st < 1 ? look : look.lerp(eye, .5)); d.object.updateMatrixWorld(true); if (rider.object.visible) rider.ride(t);
  tmp.copy(sun).project(cam); P.rayPos.set(tmp.x * .5 + .5, tmp.y * .5 + .5); P.rushC.copy(P.rayPos);
}
const KEEP = [stage.embers, stage.haze]; function draw() { R.info.reset(); const h = stage.haze.visible; R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = true; pearl.shadow.autoUpdate = st < 1; d.film.tyre.geometry.instanceCount = F.uBlur.value > .002 ? 8 : 1; stage.mirror(cam, [stage.embers]); stage.haze.visible = h; lens.render(cam); }
let T = Q.has('t') ? +Q.get('t') : 0, last = performance.now(), ms = 0, slow = 0; frame(.016, T, true); if (Q.has('at')) for (let i = 0; i < 46; i++) frame(1 / 30, T += 1 / 30, true); draw();
if (!Q.has('hold')) R.setAnimationLoop((now) => { const raw = now - last; last = now; if (document.hidden) return; const dt = Math.min(.05, raw / 1000); ms = ms ? mix(ms, raw, .05) : raw; if (ms > 22 && dpr > 1 && ++slow > 90) { slow = 0; dpr = Math.max(1, dpr - .25); R.setPixelRatio(dpr); R.setSize(W, H, false); lens.size(W, H, dpr); } frame(dt, T += dt, Q.has('at')); draw(); });
window.__x = { P, stage, key, pearl, d, R }; window.__ready = true; window.__info = () => ({ st: +st.toFixed(3), calls: R.info.render.calls, tris: R.info.render.triangles, dpr }); window.__bench = (n = 40) => { const g = R.getContext(), px = new Uint8Array(4), t0 = performance.now(); for (let i = 0; i < n; i++) { frame(1 / 60, T += 1 / 60, true); draw(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); } return +((performance.now() - t0) / n).toFixed(2); };
