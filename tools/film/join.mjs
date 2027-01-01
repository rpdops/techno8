// The built site (run `npm run build` first): opening into ride and back again, and the simple version when the film's files are missing. -> tools/out/film/join.jpg
import { withPage, root } from './browser.mjs'; import { preview } from 'vite'; let bad = 0; const ok = (t, n, x = '') => { if (!t) bad++; console.log(t ? 'ok  ' : 'BAD ', n, x); };
await withPage(async ({ page: p, browser }) => {
  const s = await preview({ root, logLevel: 'error', preview: { port: 0, host: '127.0.0.1' } }); try {
    const base = `http://127.0.0.1:${s.httpServer.address().port}`, errs = [], shots = [], snap = async (q) => shots.push((await q.screenshot({ type: 'jpeg', quality: 88 })).toString('base64')), ready = (q) => q.waitForFunction(() => window.__ready, null, { timeout: 30000 }), info = (q) => q.evaluate(() => window.__info()), screen = async () => { const i = await info(p); return i.simple ? 'simple' : 'shot' in i ? 'film' : 'ride'; };
    p.on('pageerror', (e) => errs.push(String(e))); p.on('response', (r) => r.status() > 399 && errs.push(r.status() + ' ' + r.url()));
    const t0 = Date.now(); await p.goto(base + '/'); await ready(p); console.log('     home page ready in ms', Date.now() - t0); await p.waitForTimeout(500); await snap(p); ok((await screen()) === 'film', 'the film is the first thing on screen');
    const h = await p.evaluate(() => innerHeight), to = (y) => p.evaluate((y) => scrollTo(0, y), y); await to(h * 9.1); await p.waitForTimeout(1500); ok((await screen()) === 'film', 'still the film at its last shot', (await info(p)).shot); await snap(p);
    await p.mouse.move(700, 450); for (let i = 0; i < 12; i++) { await p.mouse.wheel(0, h * .06); await p.waitForTimeout(60); } await p.waitForTimeout(900); ok((await screen()) === 'ride' && (await info(p)).st > 2, 'scrolling on cuts to the ride', (await info(p)).st); await snap(p);
    await to(h * 8); await p.waitForTimeout(1600); ok((await screen()) === 'film', 'scrolling back returns to the film', (await info(p)).shot);
    await p.click('header .go'); await p.waitForFunction(() => window.__info().st > 11.9, null, { timeout: 15000 }).catch(() => {}); ok((await info(p)).st > 11.9, 'Register works from inside the film'); ok(!errs.length, 'no errors', errs.join(' | '));
    const q = await (await browser.newContext({ viewport: { width: 1200, height: 750 } })).newPage(); await q.route('**/film/dragon*', (r) => r.abort()); await q.goto(base + '/?at=.1'); await ready(q); ok((await info(q)).simple, 'without the film files the simple version plays'); await snap(q); await q.context().close();
    const m = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage(); await m.goto(base + '/'); await ready(m); await m.waitForTimeout(500); await snap(m);
    const c = await browser.newPage({ viewport: { width: 1500, height: 820 } }); await c.setContent(`<body style="margin:0;display:flex;flex-wrap:wrap;gap:4px;background:#222">${shots.map((x) => `<img style="height:406px" src="data:image/jpeg;base64,${x}">`).join('')}`); await c.screenshot({ path: root + '/tools/out/film/join.jpg', type: 'jpeg', quality: 88 });
  } finally { await s.close?.(); s.httpServer.close(); }
}, { seconds: 70, viewport: { width: 1440, height: 900 } });
console.log(bad ? bad + ' PROBLEM(S)' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
