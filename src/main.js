// TECHNO8. Scroll is the throttle: the page's position IS the place on the road. Nothing plays by itself.
//   0 and 1 are the film (src/film/, nine shots) on its own canvas. If it can't load, or with ?nofilm, the older opening below plays instead:
//   0 top: the dragon is wound round the mark   1 slide: it launches, writes テクノベイト across TECHNOVATE and stops side-on
//   2 away: off down the road                   3.. stops: one torii gate each                              last: your poster
import * as THREE from 'three';
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource/dela-gothic-one/400.css';
import '@fontsource/yuji-boku/400.css';
import './style.css';
import { LIGHT, inkMaterial, inkLine } from './look/ink.js';
import { createPost } from './look/post.js';
import { createRoad, at, lampNear } from './world/road.js';
import { createCity } from './world/city.js';
import { createGates } from './world/gates.js';
import { createTitle } from './world/title.js';
import { createRider, STAND, MARK } from './rider/rider.js';
import { createDragon } from './dragon/dragon.js';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { buildPage, STOPS } from './ui/page.js';
import { createPoster } from './ui/poster.js';
import { events, kinds } from './content/fest.js';

const Q = new URLSearchParams(location.search), V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const low = Q.has('low') || matchMedia('(pointer:coarse)').matches || (navigator.hardwareConcurrency || 8) <= 4;

const page = buildPage(document.getElementById('story'));
if (Q.has('noui')) document.body.classList.add('noui'), document.querySelectorAll('main,header').forEach((e) => { e.style.opacity = 0; });

async function boot() {
  // canvases need the letters before they are painted
  const jp = '創守知速走造図救球車装音群踊歌輝劇売漫写羽籠蹴排卓戦棋撃ネオ・ライプルコード機械舞台芸術運動遊戯時刻表終点テクノベイト';
  await Promise.all([document.fonts.load('96px "Dela Gothic One"', jp), document.fonts.load('900 96px "Archivo Variable"', 'TECHNOVATE₹'), document.fonts.load('96px "Yuji Boku"', '赤龍' + jp)]).catch(() => {});

  const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('view'), antialias: false, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(35, 1, .1, 900);
  const road = createRoad({ reflect: !low, size: 720 }), city = createCity(STOPS, low), gates = createGates(STOPS), title = createTitle(), rider = createRider(), dragon = createDragon({ quality: low ? 'low' : 'high' });
  scene.add(road.group, city.group, gates.group, title.group, dragon.object, rider.object);

  // ---- the film that opens the site. It needs a taller page than the old opening: one screen of scroll is about one shot
  let film = null, filmAt = null, live = false, fdpr = 1;
  if (!Q.has('nofilm')) { const cv = document.createElement('canvas'); cv.id = 'film'; cv.setAttribute('aria-hidden', 'true'); document.getElementById('view').after(cv);
    try { const [F, L] = await Promise.all([import('./film/film.js'), import('./film/shots.js')]), A = L.SHOTS.slice(0, 3).reduce((a, q) => a + q[0], 0); film = await F.createFilm(cv, { low, calm, words: innerWidth > innerHeight ? 1 : 0, titleSource: title }); filmAt = (st) => L.filmAt((st < 1 ? st * A : A + (st - 1) * (L.LENGTH - A)) / L.LENGTH); page.secs[0].style.height = `calc(${A * 100} * 1dvh)`; page.secs[1].style.height = `calc(${(L.LENGTH - A) * 100} * 1dvh)`; }
    catch (e) { console.warn('The film could not start, playing the older opening.', e); film = null; cv.remove(); } }

  // ---- the mark, standing on the road: dark lacquer with a hot edge, 3.3 m tall
  const shape = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${MARK}"/></svg>`).paths[0].toShapes(true), k = 3.3 / 854;
  const mg = new THREE.ExtrudeGeometry(shape, { depth: 70, bevelEnabled: true, bevelSize: 9, bevelThickness: 12, bevelSegments: 2 }); mg.translate(-341, -427, -35); mg.scale(k, -k, k);
  { const i = mg.index, p = mg.attributes.position; if (!i) for (let t = 0; t < p.count; t += 3) { for (const a of [mg.attributes.position, mg.attributes.normal, mg.attributes.uv]) { const s = a.itemSize; for (let c = 0; c < s; c++) { const A = a.array, o = (t + 1) * s + c, q = (t + 2) * s + c, h = A[o]; A[o] = A[q]; A[q] = h; } } } mg.computeVertexNormals(); }
  const markMat = inkMaterial({ color: '#e9dcc4', emissive: '#ff2a18', rim: 1.4 }); const mark = new THREE.Mesh(mg, markMat); mark.position.set(0, 1.95, 0); inkLine(mark, .02); scene.add(mark);

  // ---- the opening's path over the title, and the join to the road
  const launch = new THREE.CatmullRomCurve3([[2.5, 0], [2.2, -5], [-1.6, -14.5], [-6.8, -26], [-7.4, -32], [-4.2, -35.2], [0, -35.1], [4.2, -34.8], [7.6, -36.2], [7.4, -38.9], [4.6, -39.8], [.3, -39.7]].map(([x, z]) => V(x, 0, z)), false, 'centripetal');
  const leave = new THREE.CatmullRomCurve3([[.3, -39.7], [-4.4, -40.5], [-6.6, -45], [-5.8, -56], [-3.9, -70], [-3.1, -84], [-3.1, -96]].map(([x, z]) => V(x, 0, z)), false, 'centripetal');
  launch.arcLengthDivisions = leave.arcLengthDivisions = 400;
  const iAbout = page.index('about'), iEnd = page.index('register'), PARK = 880;
  // distance on the road for a story position: slow past each gate, quick in between
  const keysD = [[iAbout - .15, 96], ...STOPS.map((s, i) => [iAbout + i + .25, s.d - 25]), [iEnd + .3, 965]];
  const dOf = (st) => { let i = 0; while (i < keysD.length - 2 && st > keysD[i + 1][0]) i++; const [a, da] = keysD[i], [b, db] = keysD[i + 1], u = clamp((st - a) / (b - a)); return lerp(da, db, lerp(u, ss(0, 1, u), .55)); };

  const runAt = (st) => { const u = clamp((st - 1.04) / .66), e = u < .12 ? u * u / .12 * .5 : u - .06; return clamp(1 - Math.pow(1 - clamp(e / .94), 1.45)); };
  // the ink follows the back wheel: nothing is written before the dragon has been there
  const inkP = launch.getSpacedPoints(300), i0 = inkP.findIndex((p) => p.z < -34.4 && p.x < 0), i1 = inkP.findIndex((p, i) => i > i0 && p.x > 6);
  const inkAt = (p) => { const i = p * 300; return i <= i0 ? 0 : i >= i1 ? 1.1 : clamp((launch.getPointAt(p).x - 1.2 + 4.4) / 8.4, 0, 1.1); };
  const bike = { pos: V(0, 0, 0), yaw: 0, d: 0 }, tan = V(0, 0, 0), f = {}, tmp = V(0, 0, 0), tmp2 = V(0, 0, 0);
  const yawOf = (t) => Math.atan2(-t.x, -t.z);
  function place(st) {                                         // where the dragon is for this story position, before any easing
    if (st < 1.04) { bike.pos.set(2.5 * ss(.42, .74, st), 0, 0); launch.getTangentAt(0, tan); bike.yaw = yawOf(tan) * ss(.6, .9, st); bike.d = 0; }
    else if (st < 2) { const p = runAt(st); launch.getPointAt(p, bike.pos); launch.getTangentAt(p, tan); bike.yaw = yawOf(tan); bike.d = -bike.pos.z; }
    else if (st < iAbout - .15) { const u = clamp((st - 2) / (iAbout - .15 - 2)), p = lerp(u * u, u, .25); leave.getPointAt(p, bike.pos); leave.getTangentAt(p, tan); bike.yaw = yawOf(tan); bike.d = -bike.pos.z; }
    else { const d = dOf(st); at(d, -3.1, f); bike.pos.copy(f.pos); bike.yaw = f.yaw; bike.d = d; }
  }

  // ---- cameras. Opening shots are in world space; the chase hangs behind the dragon. [story, position, target, lens]
  const OPEN = [
    [0, V(-1.3, 1.45, 10.4), V(.1, 2.42, 0), 32], [.28, V(-1.0, 1.3, 9.6), V(.1, 2.5, 0), 32], [.58, V(-2.6, .9, 10.4), V(.9, 1.6, 1.2), 38], [.84, V(1.6, .8, 7.8), V(1.9, 1.0, 0), 36], [1.03, V(5.6, .7, 3.6), V(2.3, .95, -1), 40],
    [1.10, V(4.5, .6, -8.2), V(2.2, 1.0, -3.6), 42], [1.20, V(3.6, 1.0, -11), V(-1.8, .8, -18), 44], [1.38, V(-.6, 5.2, -23.5), V(-.8, 0, -33.4), 44], [1.60, V(0, 9.9, -25.6), V(0, 0, -37.1), 36], [2.0, V(0, 9.5, -26.2), V(0, 0, -37.3), 35], [2.20, V(3.4, 2.5, -33.5), V(-3.6, .7, -43), 42],
  ];
  const mix3 = (a, b, c, d, t, o) => { for (const q of 'xyz') { const m0 = (c[q] - a[q]) / 2, m1 = (d[q] - b[q]) / 2, t2 = t * t, t3 = t2 * t; o[q] = (2 * t3 - 3 * t2 + 1) * b[q] + (t3 - 2 * t2 + t) * m0 * .7 + (-2 * t3 + 3 * t2) * c[q] + (t3 - t2) * m1 * .7; } return o; };
  const shot = { pos: V(0, 0, 0), at: V(0, 0, 0), fov: 36 }, chase = { pos: V(0, 0, 0), at: V(0, 0, 0), fov: 40, yaw: 0 };
  function opening(st) { let i = 0; while (i < OPEN.length - 2 && st > OPEN[i + 1][0]) i++; const b = OPEN[i], c = OPEN[i + 1], a = OPEN[Math.max(0, i - 1)], d = OPEN[Math.min(OPEN.length - 1, i + 2)], t = ss(0, 1, clamp((st - b[0]) / (c[0] - b[0]))); mix3(a[1], b[1], c[1], d[1], t, shot.pos); mix3(a[2], b[2], c[2], d[2], t, shot.at); shot.fov = lerp(b[3], c[3], t); }
  // every stop has its own distance, height, side and lens: never the same framing twice in a row.  back, up, side, lens, look height
  const RIG = [[7.6, 2.3, -.6, 40, 1.5], [6.0, 1.35, .9, 42, 1.25], [9.2, 3.6, -1.6, 34, 1.3], [5.6, .95, -1.2, 46, 1.6], [8.2, 2.0, 1.6, 36, 1.3], [6.6, 3.0, .2, 42, 1.0], [5.8, 1.15, 1.3, 46, 1.5], [9.6, 4.2, 0, 34, 1.0], [7.0, 1.2, -.5, 42, 2.3], [13, 2.6, 2.6, 34, 2.2]];

  const pointer = { x: 0, y: 0, hold: false, sx: 0, sy: 0 }, hint = page.hint; let held = 0;
  addEventListener('pointermove', (e) => { pointer.x = e.clientX / innerWidth * 2 - 1; pointer.y = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  const cv = renderer.domElement; cv.addEventListener('pointerdown', (e) => { if (e.button === 0) pointer.hold = true; }); for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, () => { pointer.hold = false; });
  cv.addEventListener('contextmenu', (e) => e.pointerType === 'touch' && e.preventDefault());

  const post = createPost(renderer, scene, camera, { low }); let W = 1, H = 1, tall = false, dpr = 1;
  function resize() { W = innerWidth; H = innerHeight; tall = W / H < 1; dpr = Math.min(devicePixelRatio, low ? 1.25 : 1.75); renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); post.size(W, H, dpr); if (film) { fdpr = Math.min(devicePixelRatio, low ? 1.25 : 1.5); film.size(W, H, fdpr); } page.measure(); }
  addEventListener('resize', resize); resize();
  const lensFor = (fov, wide) => tall ? Math.min(100, 2 * Math.atan(Math.tan(fov * Math.PI / 360) * Math.max(1, wide / (W / H))) * 180 / Math.PI) : fov;

  // ---- rider
  const RIDE = { hip: V(0, 0, 0), lean: .8, roll: 0, turn: 0, nod: -.12, out: .9, toe: .1, hands: { L: V(0, 0, 0), R: V(0, 0, 0) }, feet: { L: V(0, 0, 0), R: V(0, 0, 0) } };
  const MIXED = { ...RIDE, hip: V(0, 0, 0), hands: { L: V(0, 0, 0), R: V(0, 0, 0) }, feet: { L: V(0, 0, 0), R: V(0, 0, 0) } };
  const local = (o, out, y = 0) => { o.getWorldPosition(out); rider.object.worldToLocal(out); out.y += y; return out; };
  const standAt = { pos: V(-1.2, 0, 2.7), yaw: -.38 };
  function ride(mount, t, look) {
    const A = dragon.anchors, p = ss(0, 1, mount);
    rider.object.position.lerpVectors(standAt.pos, bike.pos, p); if (mount > 0 && mount < 1) rider.object.position.y += Math.sin(p * Math.PI) * 1.15;
    rider.object.rotation.set(0, lerp(standAt.yaw, dragon.object.rotation.y, p), dragon.object.rotation.z * p); rider.object.updateMatrixWorld(true);
    local(A.seat, RIDE.hip, .12); local(A.handL, RIDE.hands.L); local(A.handR, RIDE.hands.R); local(A.footL, RIDE.feet.L, .1); local(A.footR, RIDE.feet.R, .1);
    const sp_ = S.speed; RIDE.lean = .62 + sp_ * .34 - S.judge * .25; RIDE.turn = -S.leanS * .35 + look * .9; RIDE.roll = S.leanS * .12; RIDE.hip.y += Math.sin(t * 31) * .004 * sp_ + Math.sin(t * 1.7) * .006;
    if (p >= 1) return rider.solve(RIDE);
    const b = Math.sin(t * 1.5) * .006; for (const q of ['lean', 'roll', 'turn', 'nod', 'out', 'toe']) MIXED[q] = lerp(STAND[q], RIDE[q], p); MIXED.hip.lerpVectors(STAND.hip, RIDE.hip, p); MIXED.hip.y += b;
    for (const s of ['L', 'R']) { MIXED.hands[s].lerpVectors(STAND.hands[s], RIDE.hands[s], p); MIXED.feet[s].lerpVectors(STAND.feet[s], RIDE.feet[s], p); } rider.solve(MIXED);
  }

  // ---- the state everything is drawn from
  const S = { st: 0, speed: 0, leanS: 0, steer: 0, slide: 0, judge: 0, idle: 0, px: 0, py: 0, hold: 0, shake: 0, v: 0 }, look = V(0, 2, 8), prev = V(0, 0, 0);
  const rimBase = LIGHT.uRimCol.value.clone(), rimT = new THREE.Color();
  function frame(dt, t, jump) {
    const target = page.story(); S.st = jump ? target : damp(S.st, target, calm ? 30 : 4.2, dt); if (Math.abs(S.st - target) < 1e-5) S.st = target;
    page.show(S.st); const st = film && S.st >= 2 && S.st < 3 ? 2.22 + (S.st - 2) * .78 : S.st;      // the film has already shown the title: come in as the dragon pulls away
    prev.copy(bike.pos); place(st);
    const v = jump ? 0 : bike.pos.distanceTo(prev) / Math.max(dt, .004); S.v = damp(S.v, v, 8, dt);
    S.speed = damp(S.speed, clamp(S.v / 42), 5, dt); S.idle = S.v > .6 ? 0 : S.idle + dt;
    S.px = damp(S.px, pointer.x, 5, dt); S.py = damp(S.py, pointer.y, 5, dt);
    const riding = ss(iAbout - .4, iAbout - .1, st), onRoad = riding > .5, open = !!page.state.open, poster = ss(1.5, 1.66, st) * (1 - ss(2.0, 2.1, st)), coil = 1 - ss(.30, .94, st);
    S.hold = damp(S.hold, (pointer.hold || open) && st > 1.1 && onRoad ? 1 : 0, 6, dt);
    title.u.uT.value = st < 1.04 ? 0 : st >= 1.7 ? 1.1 : inkAt(runAt(st)); title.u.uHeat.value = 1;
    const drift = Math.max(ss(1.27, 1.36, st) * (1 - ss(1.50, 1.60, st)) * .75, poster * .92); S.slide = jump ? Math.max(drift, S.hold) : damp(S.slide, Math.max(drift, S.hold), 9, dt);
    S.judge = damp(S.judge, (S.idle > 1.3 && st > 1.04 || open) ? (poster > .5 ? .22 : 1 - S.hold * .4) : 0, 2.6, jump ? 9 : dt);
    S.leanS = damp(S.leanS, (onRoad ? S.px * (.25 + S.speed * .75) + (f.bend || 0) * .5 * S.speed : 0), 4, dt); S.steer = damp(S.steer, onRoad ? S.px * .6 : 0, 4, dt);

    const P = dragon.pose; P.coil = coil; P.speed = S.speed; P.slide = S.slide; P.lean = S.leanS; P.steer = S.steer; P.judge = S.judge * (1 - coil); P.jaw = clamp(.25 * coil + S.speed * .55 + S.slide * .5 - S.judge * .5);
    dragon.object.position.copy(bike.pos); if (onRoad) dragon.object.position.addScaledVector(tmp.set(Math.cos(bike.yaw), 0, -Math.sin(bike.yaw)), S.px * 1.1 * riding * (1 - S.hold));
    dragon.object.rotation.set(0, bike.yaw + (onRoad ? 0 : lerp(.34 * drift, 0, poster) - S.slide * 1.32), 0, 'YXZ');
    dragon.object.updateMatrixWorld(true);

    // camera
    opening(Math.min(st, 2.2));
    const ri = clamp(st - iAbout, 0, RIG.length - 1.001), r0 = RIG[Math.floor(ri)], r1 = RIG[Math.floor(ri) + 1], ru = ss(.55, 1, ri % 1), R = r0.map((a, i) => lerp(a, r1[i], ru));
    chase.yaw = jump ? bike.yaw : damp(chase.yaw, bike.yaw, 4.5, dt); const sn = Math.sin(chase.yaw), cs = Math.cos(chase.yaw), back = R[0] * (1 + S.speed * .16) * (tall ? 1.25 : 1);
    chase.pos.set(bike.pos.x + sn * back + cs * (R[2] + S.px * .5), R[1] + S.py * -.35 + (tall ? .5 : 0), bike.pos.z + cs * back - sn * (R[2] + S.px * .5)); chase.at.set(bike.pos.x - sn * 7, R[4], bike.pos.z - cs * 7); chase.fov = R[3] + S.speed * 9;
    const c = ss(2.02, 2.72, st); camera.position.lerpVectors(shot.pos, chase.pos, c); camera.position.y += Math.sin(c * Math.PI) * .5; tmp.lerpVectors(shot.at, chase.at, c);
    if (st < 1.3) { const w = 1 - ss(.9, 1.3, st); camera.position.x += S.px * .55 * w; camera.position.y += S.py * -.22 * w; }
    const sh = calm ? 0 : S.speed * .045 * (.4 + c) + S.shake * .12; camera.position.x += Math.sin(t * 37) * sh * .5; camera.position.y += Math.sin(t * 43 + 1) * sh * .5;
    camera.up.set(Math.sin(-S.leanS * .07 * c), 1, 0); camera.lookAt(tmp);
    camera.fov = lensFor(lerp(shot.fov, chase.fov, c), lerp(st > 1.25 ? 1.12 : 1.02, .8, c)); camera.aspect = W / H;
    // words on the left, dragon on the right (on phones: words below, dragon above)
    const hero = 1 - ss(.2, .8, st), push = Math.max(c, hero * .95), sx = tall ? 0 : -(.17 + .04 * hero) * push, sy = tall ? .19 * Math.max(c, hero * .55) : 0; camera.setViewOffset(W, H, W * sx, H * sy, W, H); camera.updateProjectionMatrix(); camera.updateMatrixWorld();

    // the eyes: the visitor's cursor, thrown out in front of the camera
    tmp2.set(pointer.x, -pointer.y, .5).unproject(camera).sub(camera.position).normalize(); look.copy(camera.position).addScaledVector(tmp2, 2.2);
    dragon.update(dt, t, look); dragon.object.updateMatrixWorld(true);
    const mount = ss(.70, .98, st); ride(mount, t, S.judge * .0); rider.object.visible = true;

    // light
    LIGHT.uTime.value = t; const ln = onRoad ? lampNear(bike.d, LIGHT.uLampPos.value) : 0; LIGHT.uLampCol.value.set('#ffb060').multiplyScalar(ln * .9);
    if (st < 1.3) { LIGHT.uLampPos.value.set(0, 1.2, -1.6); LIGHT.uLampCol.value.set('#ff4a2a').multiplyScalar(.16 * (1 - ss(1, 1.3, st))); }
    const si = clamp(Math.round(st - iAbout - .15), 0, STOPS.length - 1), neon = onRoad && STOPS[si].neon; rimT.set(neon || '#ff3b2f').multiplyScalar(1.6); LIGHT.uRimCol.value.lerp(rimT, 1 - Math.exp(-2.5 * dt));
    const em = markMat.uniforms.uEmissive.value; em.set('#ff2a18').multiplyScalar(.10 + .05 * Math.sin(t * 1.3)); mark.visible = st < 2;
    const hp = road.head; dragon.anchors.eyeL.getWorldPosition(hp.pos.value); dragon.anchors.eyeR.getWorldPosition(tmp2); hp.pos.value.add(tmp2).multiplyScalar(.5); const hy = dragon.object.rotation.y + S.slide * 1.32 - S.steer * .25; hp.dir.value.set(-Math.sin(hy), 0, -Math.cos(hy)); hp.power.value = (1 - coil) * (1 - .6 * S.judge);
    city.sky.position.copy(camera.position); city.sky.material.uniforms.uBeams.value = ss(iEnd - 5, iEnd - 1, st) * .9 + .12 * riding; at(1100, 0, f2); city.sky.material.uniforms.uEnd.value.copy(f2.pos).sub(camera.position);

    const say = st < .25 ? 'Scroll to wake it' : onRoad && st < iEnd - .4 ? (S.hold > .5 && !open ? 'Let go to ride' : 'Scroll to ride. Hold to skid.') : ''; if (hint.textContent !== say && say) hint.textContent = say; hint.style.opacity = say ? 1 : 0;
    post.u.uT.value = t; post.u.uSpeed.value = calm ? 0 : S.speed * ss(1.02, 1.1, st) * (1 - poster); post.u.uC.value.set(.5 - sx * .9, tall ? .62 : .5);
  }
  const f2 = {};
  renderer.info.autoReset = false;
  /** one step of whatever is on screen: the film up to story 2, the road after it */
  function step(dt, t, jump) {
    if (film) { const target = page.story(), next = jump ? target : damp(S.st, target, calm ? 30 : 4.2, dt);
      if (next < 2) { S.st = Math.abs(next - target) < 1e-5 ? target : next; page.show(S.st); S.px = damp(S.px, pointer.x, 5, dt); S.py = damp(S.py, pointer.y, 5, dt); film.frame(filmAt(S.st), dt, t, { sx: S.px, sy: S.py }, jump || !live); if (!live) { live = true; document.body.classList.add('film'); } hint.textContent = 'Scroll to wake it'; hint.style.opacity = S.st < .1 ? 1 : 0; return; }
      if (live) { live = false; document.body.classList.remove('film'); jump = true; } }
    frame(dt, t, jump);
  }
  const draw = () => { if (live) return film.draw(); renderer.info.reset(); road.mirror(renderer, scene, camera, [title.group]); post.render(); };

  // ---- the poster: the parked dragon and the rider on an empty road, from above, as a tall picture
  const shade = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 v; void main(){ v = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 v; void main(){ float d = 1. - smoothstep(.25, 1., length(v)); gl_FragColor = vec4(.012, .010, .028, d * .78); }' });   // the dark under the wheels and the boots
  const poster = createPoster((w, h) => {
    w = Math.round(w); h = Math.round(h); const keep = { st: S.st, y: title.u.uOn.value };
    title.u.uOn.value = 0; mark.visible = false; const P = dragon.pose, old = { ...P }; Object.assign(P, { coil: 0, speed: 0, slide: 0, lean: 0, steer: 0, judge: .2, jaw: .1 });
    dragon.object.position.set(0, 0, -40); dragon.object.rotation.set(0, Math.PI / 2, 0); dragon.object.updateMatrixWorld(true);
    const cam = new THREE.PerspectiveCamera(31, w / h, .1, 400); cam.position.set(0, 8.2, -26.2); cam.lookAt(0, .2, -38.4); cam.setViewOffset(w, h, 0, h * .17, w, h); road.pool.set(0, -38, 5.5, 1.5); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    LIGHT.uLampPos.value.set(-3, 6, -34); LIGHT.uLampCol.value.set('#ffb060').multiplyScalar(1.3);
    for (let i = 0; i < 90; i++) dragon.update(1 / 30, 50 + i / 30, cam.position); dragon.object.updateMatrixWorld(true); rider.object.position.set(.15, 0, -35.6); rider.object.rotation.set(0, .06, 0); rider.object.updateMatrixWorld(true); rider.solve(STAND);
    const under = [[.25, -40.1, 4.4, 1.7], [.5, -35.5, 1.5, .8]].map(([a, b, sx, sz]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shade); m.rotation.x = -Math.PI / 2; m.scale.set(sx, sz, 1); m.position.set(a, .012, b); scene.add(m); return m; });
    const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.UnsignedByteType, samples: 4, colorSpace: THREE.SRGBColorSpace }); road.mirror(renderer, scene, cam, [title.group]); renderer.setRenderTarget(rt); renderer.render(scene, cam); const px = new Uint8Array(w * h * 4); renderer.readRenderTargetPixels(rt, 0, 0, w, h, px); renderer.setRenderTarget(null); rt.dispose(); under.forEach((m) => { scene.remove(m); m.geometry.dispose(); });
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), im = x.createImageData(w, h); for (let y = 0; y < h; y++) im.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; x.putImageData(im, 0, 0);
    road.pool.set(0, -36, 8, 1); Object.assign(P, old); title.u.uOn.value = keep.y; return c;
  });

  // ---- run
  if (Q.has('at')) { scrollTo(0, page.yOf(+Q.get('at'))); }
  if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
  const t0 = Q.has('t') ? +Q.get('t') : 0; let last = performance.now(), t = t0;
  if (film) film.rehearse(); frame(.016, t, true); renderer.compile(scene, camera); draw(); step(.016, t, true); if (Q.has('at')) { for (let i = 0; i < 40; i++) step(1 / 30, t += 1 / 30, true); } if (Q.has('ev')) document.querySelector(`[data-ev="${Q.get('ev')}"]`)?.click();
  draw();
  let slow = 0, n = 0, acc = 0;
  renderer.setAnimationLoop((now) => {
    if (document.hidden) { last = now; return; } const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt;
    if (Q.has('speed')) S.speed = +Q.get('speed');
    step(dt, t, false); draw();
    if (!poster.done && S.st > iEnd - .6) poster.shoot();
    // steps down by itself on a machine that can't keep up
    acc += dt; if (++n === 60) { if (acc > 60 / 40) { if (++slow === 2 && live && fdpr > .8) { fdpr = Math.max(.8, fdpr * .8); film.size(W, H, fdpr); slow = 0; } else if (slow === 2 && !live && dpr > 1) { dpr = Math.max(1, dpr * .75); renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); post.size(W, H, dpr); slow = 0; } } else slow = 0; n = 0; acc = 0; }
  });
  window.__bench = (n = 40) => { const gl = renderer.getContext(), px = new Uint8Array(4); draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const a = performance.now(); for (let i = 0; i < n; i++) { step(.016, t += .016, false); draw(); if (live) film.finish(); else gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return +((performance.now() - a) / n).toFixed(2); };
  window.__info = () => live ? { st: +S.st.toFixed(3), shot: +filmAt(S.st).toFixed(2), ...film.info() } : ({ st: +S.st.toFixed(3), d: +bike.d.toFixed(1), calls: renderer.info.render.calls, tris: renderer.info.render.triangles, dpr });
  // jump links ride there instead of teleporting
  document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (!a) return; e.preventDefault(); const i = page.index(a.hash.slice(1)); scrollTo({ top: i <= 0 ? 0 : page.yOf(i + .25), behavior: calm ? 'auto' : 'smooth' }); });
  document.getElementById('load').classList.add('off'); window.__ready = true;
}
boot().catch((e) => { console.error(e); document.querySelector('#load p').textContent = 'The 3D road could not start here. The events are below.'; document.body.classList.add('flat'); window.__ready = true; });
