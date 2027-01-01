// Screenshots: node tools/shot.mjs out.png "/?at=.2" ["/?at=.4" ...] [--w=1280 --h=720 --wait=1500 --dpr=1 --cols=2]
// Opens one page per address in ONE browser, tiles them into one picture, prints page errors. Always closes what it opened.
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { mkdirSync, readdirSync } from 'node:fs'; import { homedir } from 'node:os'; import { dirname, resolve } from 'node:path'; import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2), opt = Object.fromEntries(args.filter(a => a.startsWith('--')).map(a => a.slice(2).split('=')));
const [out, ...urls] = args.filter(a => !a.startsWith('--'));
const W = +(opt.w || 1280), H = +(opt.h || 720), wait = +(opt.wait || 1500), cols = +(opt.cols || Math.min(2, urls.length));
// use whichever Chromium Playwright already downloaded, so an update never asks for a new one
const shelf = homedir() + '/Library/Caches/ms-playwright', dir = readdirSync(shelf).filter((d) => /^chromium-\d+$/.test(d)).sort().at(-1);
const exe = `${shelf}/${dir}/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
let browser, server;
const close = async () => { try { await browser?.close(); } catch {} try { await server?.close(); } catch {} browser = server = null; };
const bail = (why) => { console.error('STOPPED:', why); close().finally(() => process.exit(1)); setTimeout(() => process.exit(1), 4000).unref(); };
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => bail(s));
process.on('uncaughtException', bail); process.on('unhandledRejection', bail);
setTimeout(() => bail('time limit'), +(opt.limit || 75000)).unref();
try {
  server = await createServer({ root, logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false } });
  await server.listen(); const base = `http://127.0.0.1:${server.httpServer.address().port}`;
  browser = await chromium.launch({ executablePath: exe, headless: true, args: ['--use-angle=metal', '--enable-gpu'] });
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: +(opt.dpr || 1), hasTouch: !!opt.touch, isMobile: !!opt.touch });
  const shots = [], errs = new Set();
  page.on('console', m => { if (['error', 'warning'].includes(m.type())) errs.add(m.text().slice(0, 900)); });
  page.on('pageerror', e => errs.add('PAGE ERROR ' + (e.stack || e).toString().slice(0, 900)));
  for (const u of urls) {
    await page.goto(base + u, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__ready === true, null, { timeout: 25000 }).catch(() => errs.add('never ready: ' + u));
    await page.waitForTimeout(wait);
    shots.push((await page.screenshot({ type: 'jpeg', quality: 88 })).toString('base64'));
    const info = await page.evaluate((b) => { const i = window.__info?.(); if (i && b) i.ms = window.__bench(); return i; }, !!opt.bench); if (info) console.log(u, JSON.stringify(info));
  }
  const rows = Math.ceil(shots.length / cols), sheet = await browser.newPage({ viewport: { width: W * cols, height: H * rows } });
  await sheet.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${cols},${W}px)">${shots.map(s => `<img style="display:block;width:${W}px;height:${H}px" src="data:image/jpeg;base64,${s}">`).join('')}`);
  mkdirSync(dirname(resolve(out)), { recursive: true });
  await sheet.screenshot({ path: resolve(out), type: out.endsWith('.png') ? 'png' : 'jpeg' });
  console.log('saved', resolve(out)); errs.forEach(e => console.log('!', e));
} finally { await close(); }
process.exit(0);
