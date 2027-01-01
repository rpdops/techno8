// node tools/film/sheet.mjs out.jpg cols width img img ...
import { withPage } from './browser.mjs'; import { readFileSync } from 'node:fs'; const [out, cols, w, ...im] = process.argv.slice(2);
await withPage(async ({ page }) => { await page.setViewportSize({ width: cols * w, height: 400 }); await page.setContent(`<body style="margin:0;display:flex;flex-wrap:wrap;background:#222">${im.map((f) => `<img style="width:${w}px" src="data:image/${f.endsWith('png') ? 'png' : f.endsWith('webp') ? 'webp' : 'jpeg'};base64,${readFileSync(f).toString('base64')}">`).join('')}`); await page.waitForTimeout(300); await page.screenshot({ path: out, type: 'jpeg', quality: 88, fullPage: true }); }, { seconds: 30 });
process.exit(0);
