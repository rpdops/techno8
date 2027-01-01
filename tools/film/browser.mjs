// One browser and one dev server that always close, whatever happens. with(async ({ page, base, browser }) => { ... }, seconds)
import { chromium } from 'playwright-core'; import { createServer } from 'vite'; import { readdirSync } from 'node:fs'; import { homedir } from 'node:os'; import { resolve, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
export const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export async function withPage(fn, { seconds = 80, ...ctx } = {}) {
  const shelf = homedir() + '/Library/Caches/ms-playwright', dir = readdirSync(shelf).filter((d) => /^chromium-\d+$/.test(d)).sort().at(-1); let browser, server;
  const close = async () => { try { await browser?.close(); } catch {} try { await server?.close(); } catch {} browser = server = null; };
  const bail = (w) => { console.error('STOPPED', w); close().finally(() => process.exit(1)); setTimeout(() => process.exit(1), 4000).unref(); };
  for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => bail(s)); process.on('uncaughtException', bail); process.on('unhandledRejection', bail); setTimeout(() => bail('time limit'), seconds * 1000).unref();
  try {
    server = await createServer({ root, logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false } }); await server.listen();
    browser = await chromium.launch({ executablePath: `${shelf}/${dir}/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`, headless: true, args: ['--use-angle=metal', '--enable-gpu'] });
    const page = await (await browser.newContext(ctx)).newPage(); page.on('pageerror', (e) => console.log('PAGE ERROR', String(e))); page.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.type(), m.text().slice(0, 1200)));
    await fn({ page, browser, base: `http://127.0.0.1:${server.httpServer.address().port}` });
  } finally { await close(); }
}
