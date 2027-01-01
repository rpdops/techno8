// Posters for a few names, side by side. node tools/posters.mjs Name Name ...  ->  tools/out/posters.jpg
import { chromium } from 'playwright-core'; import { createServer } from 'vite'; import { readdirSync, mkdirSync } from 'node:fs'; import { homedir } from 'node:os'; import { resolve, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), shelf = homedir() + '/Library/Caches/ms-playwright', dir = readdirSync(shelf).filter((d) => /^chromium-\d+$/.test(d)).sort().at(-1), names = process.argv.slice(2);
let browser, server; const close = async () => { try { await browser?.close(); } catch {} try { await server?.close(); } catch {} browser = server = null; };
const bail = (w) => { console.error('STOPPED', w); close().finally(() => process.exit(1)); setTimeout(() => process.exit(1), 4000).unref(); };
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => bail(s)); process.on('uncaughtException', bail); process.on('unhandledRejection', bail); setTimeout(() => bail('time limit'), 60000).unref();
try {
  server = await createServer({ root, logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false } }); await server.listen();
  browser = await chromium.launch({ executablePath: `${shelf}/${dir}/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`, headless: true, args: ['--use-angle=metal', '--enable-gpu'] });
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } }); p.on('pageerror', (e) => console.log('PAGE ERROR', String(e)));
  await p.goto(`http://127.0.0.1:${server.httpServer.address().port}/?at=12`); await p.waitForFunction(() => window.__ready, null, { timeout: 25000 }); await p.waitForTimeout(900);
  const shots = []; for (const n of names) { const kana = /[\u3040-\u9fff]/.test(n); await p.fill('#who', kana ? 'Test' : n); if (kana) await p.fill('#kana', n); console.log(n, await p.inputValue('#kana')); shots.push(await p.evaluate(() => document.getElementById('poster').toDataURL('image/jpeg', .9))); }
  mkdirSync(root + '/tools/out', { recursive: true }); await p.setViewportSize({ width: 450 * Math.min(4, names.length), height: 800 * Math.ceil(names.length / 4) }); await p.setContent(`<body style="margin:0;display:flex;flex-wrap:wrap">${shots.map((s) => `<img style="width:450px;height:800px" src="${s}">`).join('')}`); await p.screenshot({ path: root + '/tools/out/posters.jpg', type: 'jpeg', quality: 88 });
} finally { await close(); }
process.exit(0);
