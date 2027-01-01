// Everything you read. Real HTML in the page's own flow: it works with a keyboard, a screen reader and no 3D at all.
import { fest, kinds, events, eventsOf, days, night, rupees, daysLeft } from '../content/fest.js';

const total = events.reduce((a, e) => a + e.prize, 0), left = daysLeft();
const words = { code: 'Build it, break it, outrun it.', machines: 'If it has a motor, bring it.', stage: 'One stage. The whole campus watching.', arts: 'Act, draw, shoot, dress up.', sports: 'Your college against theirs.', games: 'Same rules, louder room.' };

// d = where the gate stands on the road
export const STOPS = [
  { id: 'about', d: 150, board: { tag: 'T8', jp: 'ネオ・ライプル', title: left ? `${left} DAYS` : 'TODAY', line: 'Technovate 8.0 · IIIT Naya Raipur' } },
  ...kinds.map((k, i) => { const ev = eventsOf(k.id); return { id: k.id, kind: k.id, neon: k.neon, d: 245 + i * 95, board: { tag: `E${i + 1}`, jp: k.jp, title: k.name.toUpperCase(), line: `${ev.length} events · ${rupees(ev.reduce((a, e) => a + e.prize, 0))}` } }; }),
  { id: 'schedule', d: 815, board: { tag: '11–13', jp: '時刻表', title: 'SCHEDULE', line: 'Thursday · Friday · Saturday', color: '#123f86' } },
  { id: 'pronight', d: 910, board: { tag: 'SAT', jp: '終点', title: 'PRONIGHT', line: 'Saturday 13 March · 20:00', color: '#7c0e14' } },
];

const when = (e) => e.start ? `${days[e.start.day - 1].name}, ${e.start.time}` : 'All three days';
const stopHTML = (k) => {
  const ev = eventsOf(k.id);
  return `<section class="stop" id="${k.id}" style="--neon:${k.neon};--h:170"><div class="pin mid panel"><div class="all"><p class="jp" lang="ja">${k.jp}</p><h2>${k.name}</h2><p>${words[k.id]}</p>
    <ul class="list">${ev.map((e) => `<li><button data-ev="${e.id}"><i lang="ja">${e.kanji}</i><span>${e.name}</span><b>${rupees(e.prize)}</b></button></li>`).join('')}</ul></div><div class="one" aria-live="polite"></div></div></section>`;
};
const table = (n) => { const m = {}; events.forEach((e) => { if (e.start?.day === n) (m[e.start.time] ??= []).push(e.name); }); if (night.day === n) (m[night.time] ??= []).push(night.name); return Object.entries(m).sort().map(([t, l]) => `<tr><td>${t}</td><td>${l.join(', ')}</td></tr>`).join(''); };

export function buildPage(root) {
  root.innerHTML = `
  <section id="top" style="--h:210"><div class="pin"><h1>Welcome to Neo&#8209;Raipur</h1><p>Technovate 8.0, the techno-cultural fest of IIIT&nbsp;Naya&nbsp;Raipur.<br><strong>11 to 13 March 2027</strong></p></div></section>
  <section id="slide" style="--h:330"></section>
  <section id="away" style="--h:110"></section>
  <section class="stop" id="about" style="--h:170"><div class="pin mid panel"><div><p class="jp" lang="ja">ネオ・ライプル</p><h2>${left ? `${left} days to go` : 'It starts today'}</h2><p>Run by the students of IIIT Naya Raipur since 2016. Three days to build, perform and compete: <strong>${events.length} events</strong> and <strong>${rupees(total)}</strong> in prizes.</p></div></div></section>
  ${kinds.map(stopHTML).join('')}
  <section class="stop" id="schedule" style="--h:170;--neon:#7fb2ff"><div class="pin mid panel"><div><p class="jp" lang="ja">時刻表</p><h2>Schedule</h2><div class="days">${days.map((d, i) => `<button data-day="${d.number}" aria-pressed="${!i}">${d.name} ${d.date.split(' ')[0]}</button>`).join('')}</div><table class="tt"><tbody>${table(1)}</tbody></table><p>Sports and games run through all three days.</p></div></div></section>
  <section class="stop" id="pronight" style="--h:170"><div class="pin mid panel"><div><p class="jp" lang="ja">終点</p><h2>Pronight</h2><p>The road ends at the stage. <strong>Saturday 13 March, 20:00.</strong><br>The artist is still to be announced.</p></div></div></section>
  <section id="register" style="--h:150"><div class="pin mid panel"><div class="maker"><div><h2>Your name on the road</h2><p>${fest.registration ? '' : 'Registration opens soon. Until then, take your poster.'}</p>
    <label>Your first name<input id="who" maxlength="18" autocomplete="given-name" placeholder="Technovate" spellcheck="false"></label><label>In katakana<input id="kana" lang="ja" maxlength="18" spellcheck="false"></label>
    <div class="acts"><button id="save">Save poster</button>${fest.registration ? `<a href="${fest.registration}">Register</a>` : ''}</div></div><canvas id="poster" width="1080" height="1920" role="img" aria-label="Your Technovate 8.0 poster"></canvas></div></div></section>
  <footer><span>${fest.address}</span><a href="mailto:${fest.email}">${fest.email}</a>${fest.social.map((s) => `<a href="${s.url}">${s.name}</a>`).join('')}</footer>`;
  const hint = document.createElement('p'); hint.className = 'hint'; document.body.append(hint);
  const secs = [...root.querySelectorAll('section')]; secs.forEach((s) => { s.style.height = `calc(${s.style.getPropertyValue('--h')} * 1dvh)`; });

  const state = { open: null };
  const shut = () => { if (!state.open) return; const p = state.open.closest('.panel'); p.classList.remove('open'); state.open.focus({ preventScroll: true }); state.open = null; };
  root.addEventListener('click', (ev) => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.ev) { const e = events.find((q) => q.id === b.dataset.ev), p = b.closest('.panel'); state.open = b;
      p.querySelector('.one').innerHTML = `<p class="jp" lang="ja">${e.kanji}</p><h2>${e.name}</h2><p>${e.about}</p><dl><dt>Prizes</dt><dd>${rupees(e.prize)}</dd><dt>Team</dt><dd>${e.team}</dd><dt>When</dt><dd>${when(e)}</dd>${e.place ? `<dt>Where</dt><dd>${e.place}</dd>` : ''}</dl><button class="back">Back to the road</button>`; p.classList.add('open'); p.querySelector('.back').focus({ preventScroll: true }); }
    if (b.classList.contains('back')) shut();
    if (b.dataset.day) { const p = b.closest('.panel'); p.querySelectorAll('[data-day]').forEach((o) => o.setAttribute('aria-pressed', o === b)); p.querySelector('tbody').innerHTML = table(+b.dataset.day); }
  });
  addEventListener('keydown', (e) => e.key === 'Escape' && shut());

  let tops = [];
  const measure = () => { tops = secs.map((s) => s.offsetTop); tops.push(tops.at(-1) + secs.at(-1).offsetHeight); };
  /** Where the visitor is: section number + how far through it. */
  const story = (y = scrollY) => { let i = 0; while (i < secs.length - 1 && y >= tops[i + 1]) i++; return i + Math.min(1, Math.max(0, (y - tops[i]) / (tops[i + 1] - tops[i]))); };
  const yOf = (st) => { const i = Math.min(secs.length - 1, Math.floor(st)); return tops[i] + (st - i) * (tops[i + 1] - tops[i]); };
  /** Panels fade with the eased story position, not the scrollbar, so words and picture stay together. */
  function show(st) {
    secs.forEach((s, i) => { const p = s.firstElementChild; if (!p) return; const u = st - i, last = i === secs.length - 1;
      const o = i === 0 ? 1 - smooth(.16, .34, u) : smooth(-.10, .10, u) * (last ? 1 : 1 - smooth(.52, .70, u));
      p.style.setProperty('--o', o.toFixed(3)); p.style.setProperty('--v', o > .01 ? 'visible' : 'hidden'); if (o < .01 && p.classList.contains('open')) { p.classList.remove('open'); state.open = null; } });
  }
  return { secs, measure, story, yOf, show, state, shut, hint, index: (id) => secs.findIndex((s) => s.id === id) };
}
const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
