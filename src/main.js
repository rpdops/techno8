// TECHNO8. Scroll is the throttle: the page's position IS the place in the story. Nothing scrolls by itself.
//   0 and 1  the opening, nine shots (src/film/shots.js)      2  out of the title, onto the road
//   3 to 11  one held shot per stop, with a close-up of the dragon cut in between (src/film/ride.js)      12  your poster
// One 3D engine draws all of it. If it can't start here, or with ?nofilm, src/simple.js plays the older, lighter version instead.
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource/dela-gothic-one/400.css';
import '@fontsource/yuji-boku/400.css';
import './style.css';
import { buildPage, STOPS } from './ui/page.js';

const Q = new URLSearchParams(location.search), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, low = Q.has('low') || matchMedia('(pointer:coarse)').matches || (navigator.hardwareConcurrency || 8) <= 4;
const page = buildPage(document.getElementById('story')), hint = page.hint;
if (Q.has('noui')) document.body.classList.add('noui'), document.querySelectorAll('main,header').forEach((e) => { e.style.opacity = 0; });

async function start() {
  const canvas = document.getElementById('view'), [{ createFilm }, { SHOTS, LENGTH, filmAt }, { createRide, CUT }] = await Promise.all([import('./film/film.js'), import('./film/shots.js'), import('./film/ride.js')]);
  const film = await createFilm(canvas, { low, calm, words: innerWidth > innerHeight ? 1 : 0 }), ride = await createRide(film, STOPS, { low });
  // the page is as long as the film needs: about one screen of scroll for each shot of the opening
  const A = SHOTS.slice(0, 3).reduce((a, q) => a + q[0], 0), shotAt = (st) => filmAt((st < 1 ? st * A : A + (st - 1) * (LENGTH - A)) / LENGTH), tallness = (i, h) => { page.secs[i].style.height = `calc(${h} * 1dvh)`; };
  tallness(0, A * 100); tallness(1, (LENGTH - A) * 100); STOPS.forEach((s) => tallness(page.index(s.id), 190));
  const first = page.index('about'), iEnd = page.index('register');
  // how far along the road you are: slow up to each gate, quick in between
  const keys = [[first - .5, 40], [first - .11, 106], ...STOPS.map((s, i) => [first + i + .25, s.d - 25]), [iEnd + .3, 965]], dOf = (st) => { let i = 0; while (i < keys.length - 2 && st > keys[i + 1][0]) i++; const [a, da] = keys[i], [b, db] = keys[i + 1], u = clamp((st - a) / (b - a)); return lerp(da, db, lerp(u, ss(0, 1, u), .55)); };

  const ptr = { x: 0, y: 0, hold: false, sx: 0, sy: 0 };
  addEventListener('pointermove', (e) => { ptr.x = e.clientX / innerWidth * 2 - 1; ptr.y = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  canvas.addEventListener('pointerdown', (e) => { if (e.button === 0) ptr.hold = true; }); for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, () => { ptr.hold = false; }); canvas.addEventListener('contextmenu', (e) => e.pointerType === 'touch' && e.preventDefault());
  let dpr = Math.min(devicePixelRatio, low ? 1.25 : 1.5); const size = () => { film.size(innerWidth, innerHeight, dpr); page.measure(); }; addEventListener('resize', size); size();

  // ---- what the dragon is doing: all of it follows from how fast you scroll, where the cursor is, and whether you hold
  const S = { st: 0, d: 40, v: 0, speed: 0, lean: 0, steer: 0, slide: 0, judge: 0, idle: 0, hold: 0 };
  function step(dt, t, jump) {
    const target = page.story(); S.st = jump ? target : damp(S.st, target, calm ? 30 : 4.2, dt); if (Math.abs(S.st - target) < 1e-5) S.st = target; const st = S.st; page.show(st); ptr.sx = damp(ptr.sx, ptr.x, 5, dt); ptr.sy = damp(ptr.sy, ptr.y, 5, dt);
    if (st < 2) { film.frame(shotAt(st), dt, t, ptr, jump); S.d = dOf(st); say(st < .1 ? 'Scroll to wake it' : ''); return; }
    const d = dOf(st), open = !!page.state.open, u = st - first, held = u > -.11 && st < iEnd - .1, cut = u > 0 && u % 1 > CUT[0] && u % 1 < CUT[1]; S.v = damp(S.v, jump ? 0 : Math.abs(d - S.d) / Math.max(dt, .004), 8, dt); S.d = d; S.speed = Q.has('speed') ? +Q.get('speed') : damp(S.speed, clamp(S.v / 42), 5, dt); S.idle = S.v > .6 ? 0 : S.idle + dt;
    S.hold = damp(S.hold, (ptr.hold || open) && held ? 1 : 0, 6, dt); S.slide = damp(S.slide, S.hold, 9, dt); S.judge = damp(S.judge, S.idle > 1.3 || open ? 1 - S.hold * .4 : 0, 2.6, jump ? 9 : dt); S.lean = damp(S.lean, ptr.sx * (.25 + S.speed * .75), 4, dt); S.steer = damp(S.steer, ptr.sx * .6, 4, dt);
    ride.show(u, S, dt, t, ptr, jump); say(!held || cut ? '' : S.hold > .5 && !open ? 'Let go to ride' : 'Scroll to ride. Hold to skid.');
  }
  const say = (s) => { if (s && hint.textContent !== s) hint.textContent = s; hint.style.opacity = s ? 1 : 0; };

  // ---- run
  const { createPoster } = await import('./ui/poster.js'), poster = createPoster((w, h) => { w = Math.round(w); h = Math.round(h); film.size(w, h, 1); for (let i = 0; i < 24; i++) film.play('poster', ride.posterShot(50 + i / 24, 1 / 24), 1 / 24, 50 + i / 24, { sx: 0, sy: 0 }, !i); film.draw(); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(canvas, 0, 0); film.size(innerWidth, innerHeight, dpr); return c; });
  if (Q.has('at')) scrollTo(0, page.yOf(+Q.get('at'))); if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
  let t = Q.has('t') ? +Q.get('t') : 0, last = performance.now(), slow = 0, n = 0, acc = 0;
  film.rehearse(); ride.rehearse(); step(.016, t, true); if (Q.has('at')) for (let i = 0; i < 40; i++) step(1 / 30, t += 1 / 30, true); if (Q.has('ev')) document.querySelector(`[data-ev="${Q.get('ev')}"]`)?.click(); film.draw();
  film.R.setAnimationLoop((now) => {
    if (document.hidden) { last = now; return; } const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt; if (!poster.done && S.st > iEnd - .35) { poster.shoot(); step(dt, t, true); } else step(dt, t, false); film.draw();
    acc += dt; if (++n === 60) { if (acc > 60 / 40) { if (++slow === 2 && dpr > .8) { dpr = Math.max(.8, dpr * .8); film.size(innerWidth, innerHeight, dpr); slow = 0; } } else slow = 0; n = 0; acc = 0; }      // steps down by itself on a machine that can't keep up
  });
  window.__bench = (n = 40) => { film.draw(); film.finish(); const a = performance.now(); for (let i = 0; i < n; i++) { step(.016, t += .016, false); film.draw(); film.finish(); } return +((performance.now() - a) / n).toFixed(2); };
  window.__info = () => ({ st: +S.st.toFixed(3), d: +S.d.toFixed(1), ...(S.st < 2 ? { shot: +shotAt(S.st).toFixed(2) } : {}), ...film.info() }); window.__film = film;
  // jump links ride there instead of teleporting
  document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (!a) return; e.preventDefault(); const i = page.index(a.hash.slice(1)); scrollTo({ top: i <= 0 ? 0 : page.yOf(i + .25), behavior: calm ? 'auto' : 'smooth' }); });
}

const done = () => { document.getElementById('load').classList.add('off'); window.__ready = true; };
// canvases need the letters before they are painted
const jp = '創守知速走造図救球車装音群踊歌輝劇売漫写羽籠蹴排卓戦棋撃ネオ・ライプルコード機械舞台芸術運動遊戯時刻表終点テクノベイト';
await Promise.all([document.fonts.load('96px "Dela Gothic One"', jp), document.fonts.load('900 96px "Archivo Variable"', 'TECHNOVATE₹'), document.fonts.load('96px "Yuji Boku"', '赤龍' + jp)]).catch(() => {});
try { if (Q.has('nofilm')) throw new Error('asked for the simple version'); await start(); done(); }
catch (e) {
  console.warn('Playing the simple version:', e); const v = document.getElementById('view'); v.replaceWith(v.cloneNode()); [210, 330].forEach((h, i) => { page.secs[i].style.height = `calc(${h} * 1dvh)`; }); STOPS.forEach((s) => { page.secs[page.index(s.id)].style.height = 'calc(170 * 1dvh)'; });
  try { await (await import('./simple.js')).startSimple(page); done(); } catch (q) { console.error(q); document.querySelector('#load p').textContent = 'The 3D road could not start here. The events are below.'; document.body.classList.add('flat'); window.__ready = true; }
}
