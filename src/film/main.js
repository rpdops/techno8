// film.html: the opening on its own, for working on it. Scroll plays it. ?at=2.5 is halfway through shot 3, ?hold freezes it there, ?cam=x,y,z&look=x,y,z&fov=30 looks from somewhere else.
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource/yuji-boku/400.css';
import { createFilm } from './film.js';
import { SHOTS, LENGTH, filmAt, unfilm } from './shots.js';
const Q = new URLSearchParams(location.search), clamp = (x) => Math.min(1, Math.max(0, x)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const low = Q.has('low') || matchMedia('(pointer:coarse)').matches, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, story = document.getElementById('story'), cap = document.querySelector('.cap'); story.style.height = `${LENGTH * 100 + 100}vh`;
await Promise.all([document.fonts.load('900 96px "Archivo Variable"', 'TECHNOVATE'), document.fonts.load('96px "Yuji Boku"', '赤龍')]).catch(() => {});
const film = await createFilm(document.getElementById('film'), { low, calm, words: +Q.get('words') || 0 }), size = () => film.size(innerWidth, innerHeight, Math.min(devicePixelRatio, low ? 1.25 : 1.5)); addEventListener('resize', size); size();
if (Q.has('cam')) { const n = (k) => Q.get(k).split(',').map(Number); film.C.debug = (C) => { C.eye.set(...n('cam')); C.at.set(...n('look')); C.cam.fov = +(Q.get('fov') || 30); C.cam.up.set(0, 1, 0); if (!Q.has('dof')) C.P.blur = 0; }; }
const ptr = { x: 0, y: 0, sx: 0, sy: 0 }; addEventListener('pointermove', (e) => { ptr.x = e.clientX / innerWidth * 2 - 1; ptr.y = e.clientY / innerHeight * 2 - 1; }, { passive: true });
if (Q.has('at') && !Q.has('hold')) scrollTo(0, unfilm(+Q.get('at')) * (document.documentElement.scrollHeight - innerHeight));
const want = () => Q.has('hold') ? unfilm(+Q.get('at')) : clamp(scrollY / (document.documentElement.scrollHeight - innerHeight)); let u = want(), t = Q.has('t') ? +Q.get('t') : 2, last = performance.now(), f = 0;
function step(dt, jump) { u = jump ? want() : damp(u, want(), calm ? 30 : 5, dt); ptr.sx = damp(ptr.sx, ptr.x, 4, dt); ptr.sy = damp(ptr.sy, ptr.y, 4, dt); f = filmAt(u); film.frame(f, dt, t += dt, ptr, jump); cap.textContent = `${Math.floor(f) + 1} of ${SHOTS.length}: ${SHOTS[Math.floor(f)][1]}`; }
if (!Q.has('hold')) film.rehearse(); step(.016, true); if (Q.has('hold')) for (let i = 0; i < 20; i++) step(1 / 30); film.draw();
if (!Q.has('hold')) film.R.setAnimationLoop((now) => { const dt = Math.min(.05, (now - last) / 1000); last = now; if (document.hidden) return; step(dt); film.draw(); });
window.__film = film; window.__ready = true; window.__info = () => ({ f: +f.toFixed(3), ...film.info() }); window.__bench = (n = 40) => { const t0 = performance.now(); for (let i = 0; i < n; i++) { step(1 / 60); film.draw(); film.finish(); } return +((performance.now() - t0) / n).toFixed(2); };
