// Pictures of the film page, several moments in one browser that always closes.
// node tools/film/shots.mjs out.jpg cols "1.5" "2.2" ... [--w=1280 --h=720 --q=&low --eval=code]   each number is a place in the film (shot 3, halfway = 2.5)
import { withPage, root } from './browser.mjs';
const A = process.argv.slice(2), opt = Object.fromEntries(A.filter((a) => a.startsWith('--')).map((a) => { const i = a.indexOf('='); return [a.slice(2, i), a.slice(i + 1)]; })), [out, cols, ...at] = A.filter((a) => !a.startsWith('--')), w = +(opt.w || 1280), h = +(opt.h || 720);
await withPage(async ({ page: p, browser, base }) => {
  const shots = []; for (const a of at) { await p.goto(`${base}/film.html?at=${a}&hold${opt.q || ''}`); await p.waitForFunction(() => window.__ready, null, { timeout: 25000 }); if (opt.eval) console.log(a, await p.evaluate(opt.eval)); await p.waitForTimeout(60); shots.push((await p.screenshot({ type: 'jpeg', quality: 92 })).toString('base64')); }
  const s = await browser.newPage({ viewport: { width: w * +cols, height: 400 } }); await s.setContent(`<body style="margin:0;display:flex;flex-wrap:wrap;background:#222">${shots.map((x) => `<img style="width:${w}px" src="data:image/jpeg;base64,${x}">`).join('')}`); await s.waitForTimeout(200); await s.screenshot({ path: out.startsWith('/') ? out : root + '/tools/out/film/' + out, type: 'jpeg', quality: 88, fullPage: true });
}, { seconds: +(opt.s || 70), viewport: { width: w, height: h }, deviceScaleFactor: 1 });
process.exit(0);
