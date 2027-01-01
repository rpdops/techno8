// Uses the site like a visitor (desktop, then phone) and reports what is wrong. node tools/check.mjs  ->  tools/out/check.jpg
import { chromium } from 'playwright-core'; import { createServer } from 'vite'; import { readdirSync, mkdirSync } from 'node:fs'; import { homedir } from 'node:os'; import { resolve, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), shelf = homedir() + '/Library/Caches/ms-playwright', dir = readdirSync(shelf).filter((d) => /^chromium-\d+$/.test(d)).sort().at(-1);
let browser, server; const close = async () => { try { await browser?.close(); } catch {} try { await server?.close(); } catch {} browser = server = null; };
const bail = (w) => { console.error('STOPPED', w); close().finally(() => process.exit(1)); setTimeout(() => process.exit(1), 4000).unref(); };
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => bail(s)); process.on('uncaughtException', bail); process.on('unhandledRejection', bail); setTimeout(() => bail('time limit'), 80000).unref();
let bad = 0; const ok = (t, n, x = '') => { if (!t) bad++; console.log(t ? 'ok  ' : 'BAD ', n, x); }; const shots = [];
try {
  server = await createServer({ root, logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false } }); await server.listen(); const base = `http://127.0.0.1:${server.httpServer.address().port}`;
  browser = await chromium.launch({ executablePath: `${shelf}/${dir}/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`, headless: true, args: ['--use-angle=metal', '--enable-gpu'] });
  const open = async (o) => { const c = await browser.newContext(o), p = await c.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(String(e))); p.on('console', (m) => m.type() === 'error' && p.errs.push(m.text())); p.on('response', (r) => r.status() > 399 && p.errs.push(r.status() + ' ' + r.url())); return p; };
  const ready = (p) => p.waitForFunction(() => window.__ready, null, { timeout: 25000 }), info = (p) => p.evaluate(() => window.__info()), snap = async (p) => shots.push((await p.screenshot({ type: 'jpeg', quality: 85 })).toString('base64'));
  const p = await open({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 }); await p.goto(base + '/'); await ready(p);
  await p.mouse.move(700, 450); let last = -1, back = 0, moved = 0; for (let i = 0; i < 26; i++) { await p.mouse.wheel(0, 150); await p.waitForTimeout(60); const s = (await info(p)).st; if (s < last - .001) back++; if (s > last) moved++; last = s; if (i === 17 || i === 22) await snap(p); }
  ok(moved > 20 && !back, 'scrolling drives the ride, never backwards', `story ${last}`);
  await p.goto(base + '/?at=6.25'); await ready(p); await p.waitForTimeout(400);
  await p.click('#stage [data-ev="battle-of-bands"]'); await p.waitForTimeout(900); ok((await p.textContent('#stage .one h2')) === 'Battle of Bands', 'an event opens'); await snap(p);
  await p.keyboard.press('Escape'); await p.waitForTimeout(200); ok(!(await p.$('#stage .open')), 'Escape closes it'); ok((await p.evaluate(() => document.activeElement?.dataset?.ev)) === 'battle-of-bands', 'focus goes back to the event');
  await p.mouse.move(1000, 500); await p.mouse.down(); await p.waitForTimeout(800); ok((await p.textContent('.hint')).startsWith('Let go'), 'holding skids'); await snap(p); await p.mouse.up();
  const t = await p.evaluate(() => window.__bench(60)); ok(t < 16.6, 'desktop frame time, ms', `${t} at ${(await info(p)).dpr}x`);
  await p.click('header .go'); await p.waitForFunction(() => window.__info().st > 11.9, null, { timeout: 15000 }).catch(() => {}); ok((await info(p)).st > 11.9, 'Register takes you there', (await info(p)).st);
  await p.waitForTimeout(600); await p.fill('#who', 'Pushpraj'); await p.waitForTimeout(150); ok((await p.inputValue('#kana')) === 'プシュプラジ', 'the name becomes katakana'); const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 8000 }), p.click('#save')]); mkdirSync(root + '/tools/out', { recursive: true }); await dl.saveAs(root + '/tools/out/poster.png'); ok(true, 'the poster saves', dl.suggestedFilename()); await snap(p);
  ok(!p.errs.length, 'no errors on desktop', p.errs.join(' | ')); await p.context().close();
  const m = await open({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }); await m.goto(base + '/?at=1.85'); await ready(m); await m.waitForTimeout(500); await snap(m);
  const over = await m.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(over <= 0, 'nothing wider than the phone', over); ok(!m.errs.length, 'no errors on the phone', m.errs.join(' | ')); const w = await m.evaluate(() => window.__bench(40)); console.log('     phone version on this Mac, ms', w);
  const s = await browser.newPage({ viewport: { width: 1920, height: 1230 } }); await s.setContent(`<body style="margin:0;display:flex;flex-wrap:wrap;background:#333">${shots.map((x) => `<img style="height:400px;margin:2px" src="data:image/jpeg;base64,${x}">`).join('')}`); await s.screenshot({ path: root + '/tools/out/check.jpg', type: 'jpeg' });
} finally { await close(); }
console.log(bad ? `${bad} PROBLEM(S)` : 'ALL GOOD'); process.exit(bad ? 1 : 0);
