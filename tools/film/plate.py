# Haze, glow and brushwork over the rendered street -> public/film/city.webp.  Blender -b -P tools/film/plate.py
import bpy, os, numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); OUT = ROOT + '/tools/out/film/'; PUB = ROOT + '/public/film/'
def load(n): i = bpy.data.images.load(OUT + n); i.colorspace_settings.name = 'Non-Color'; w, h = i.size; a = np.empty(w * h * 4, 'f4'); i.pixels.foreach_get(a); return a.reshape(h, w, 4)[::-1, :, :3].copy()
def blur(a, r):
    for ax in (0, 1):
        for _ in range(3): k = max(1, int(r)); p = np.concatenate([np.repeat(a.take([0], ax), k, ax), a, np.repeat(a.take([-1], ax), k, ax)], ax); c = np.cumsum(p, ax); n = a.shape[ax]; z = np.zeros_like(c.take([0], ax)); c = np.concatenate([z, c], ax); a = (c.take(range(2 * k + 1, 2 * k + 1 + n), ax) - c.take(range(0, n), ax)) / (2 * k + 1)
    return a
c, d = load('city.exr'), load('depth.exr')[..., :1] * 1000; h, w = c.shape[:2]; d = np.minimum(d, 2600); yy, xx = np.mgrid[0:h, 0:w]; u, v = xx / w - .5, yy / h
hz = .66; glow = np.exp(-((u / .15) ** 2 + ((v - hz) / .24) ** 2))[..., None]; wide = np.exp(-((u / .42) ** 2 + ((v - hz) / .42) ** 2))[..., None]
air = np.array([.007, .019, .034]) * (1.15 - .5 * np.abs(v - .55))[..., None] + np.array([1.25, .300, .060]) * glow + np.array([.20, .036, .024]) * wide      # cold air, and one hot light at the end of the road
f = 1 - np.exp(-(d / 300) ** 1.2); f = np.clip(f + .10 * np.clip((v[..., None] - .45) * 2, 0, 1), 0, 1); L = c.max(2, keepdims=True); keep = 1 / (1 + d / 520); c = np.minimum(c, 9) * np.where(L > .35, 1, 1.5); o = c * (1 - f) + np.minimum(c, 7) * f * .26 * keep * (L > .5) + air * f
k = w / 1024; hot = np.clip(o - .55, 0, 6); o += blur(hot, 3 * k) * .8 + blur(hot, 12 * k) * .7 + blur(hot, 42 * k) * .55
# brushwork: Kuwahara, each spot takes the calmest of its four neighbourhoods, so detail turns into strokes with clean edges
def kuwa(a, r):
    g = (np.minimum(a, 1.5)).mean(2, keepdims=True); S = lambda q: np.pad(np.cumsum(np.cumsum(np.pad(q, ((r, r), (r, r), (0, 0)), 'edge'), 0), 1), ((1, 0), (1, 0), (0, 0))); A, G, G2 = S(a.astype('f8')), S(g.astype('f8')), S((g * g).astype('f8')); n = (r + 1) ** 2; best = None
    for dy in (0, r):
        for dx in (0, r):
            q = lambda T: (T[dy + r + 1:dy + r + 1 + h, dx + r + 1:dx + r + 1 + w] - T[dy:dy + h, dx + r + 1:dx + r + 1 + w] - T[dy + r + 1:dy + r + 1 + h, dx:dx + w] + T[dy:dy + h, dx:dx + w]) / n
            m, va = q(A), q(G2) - q(G) ** 2
            if best is None: best, bv = m, va
            else: t = va < bv; best = np.where(t, m, best); bv = np.where(t, va, bv)
    return best.astype('f4')
o = kuwa(o, max(2, round(3 * k))); rg = np.random.default_rng(3); o = o * .85 + kuwa(o, max(2, round(2 * k))) * .15
s = o / (1 + o * .16); s = np.clip(s, 0, 4) / 4; s = np.power(s, 1 / 2.6)                  # stored bright-safe: the page undoes (x^2.6)*4
im = bpy.data.images.new('p', w, h, alpha=False); im.colorspace_settings.name = 'Non-Color'; p = np.ones((h, w, 4), 'f4'); p[..., :3] = s[::-1] + (rg.random((h, w, 1)) - .5) / 255; im.pixels.foreach_set(p.ravel()); im.file_format = 'WEBP'; im.save(filepath=PUB + 'city.webp', quality=82)
q = np.clip(o / (1 + o) * 1.35, 0, 1) ** (1 / 2.2); p[..., :3] = q[::-1]; im.pixels.foreach_set(p.ravel()); im.file_format = 'JPEG'; im.save(filepath=OUT + 'city_look.jpg', quality=90); print('PLATE', w, h, os.path.getsize(PUB + 'city.webp') // 1024, 'KB')
