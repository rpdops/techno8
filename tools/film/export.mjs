// Takes the dragon apart for Blender: every part with its triangles, colours, glow and bone weights.  node tools/film/export.mjs
import { withPage, root } from './browser.mjs'; import { writeFileSync } from 'node:fs';
await withPage(async ({ page, base }) => {
  await page.goto(base + '/dragon.html'); const data = await page.evaluate(async () => {
    const { Build } = await import('/src/dragon/geo.js'), P = Build.prototype, { createDragon } = await import('/src/dragon/dragon.js'); let depth = 0, id = -1, kind = 'flat', stash;
    for (const k of ['part', 'loft', 'tube', 'spike', 'add']) { const f = P[k]; P[k] = function (...a) { if (!depth++) { id++; kind = k; } try { return f.apply(this, a); } finally { if (!--depth) { id++; kind = 'flat'; } } }; }
    const tri = P.tri; P.tri = function (...a) { const n = this.h.length; tri.apply(this, a); if (this.h.length > n && !this._in) { this.pid ??= []; while (this.pid.length < this.h.length / 3) this.pid.push([id, kind]); } };
    const geo = P.geometry; P.geometry = function () { stash = this; return geo.call(this); }; const d = createDragon({ quality: 'high' }); const B = stash, R = (a, k) => Array.from(a, (v) => Math.round(v * k) / k);
    const bones = []; d.object.traverse((o) => { if (o.isSkinnedMesh && o.name === 'body') o.skeleton.boneInverses.forEach((m) => bones.push([-m.elements[12], -m.elements[13], -m.elements[14]])); });
    return { p: R(B.p, 1e5), t: R(B.t, 1e4), g: R(B.g, 1e3), uv: R(B.uv, 1e5), si: B.si, sw: R(B.sw, 1e4), h: B.h, pid: B.pid, bones }; });
  writeFileSync(root + '/tools/out/film/dragon.json', JSON.stringify(data)); const kinds = {}; for (const [i, k] of data.pid) (kinds[k] ??= new Set()).add(i); console.log('tris', data.pid.length, 'bones', data.bones.length, Object.fromEntries(Object.entries(kinds).map(([k, s]) => [k, s.size])));
});
process.exit(0);
