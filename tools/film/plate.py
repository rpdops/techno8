# Haze, glow and brushwork over the rendered street -> public/film/city.webp.  Blender -b -P tools/film/plate.py -- [district]
import bpy, os, sys, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from brush import blur, kuwa
DIST = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv and sys.argv[-1] != '--' else ''; TAG = '-' + DIST if DIST else ''
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); OUT = ROOT + '/tools/out/film/'; PUB = ROOT + '/public/film/'
def load(n): i = bpy.data.images.load(OUT + n); i.colorspace_settings.name = 'Non-Color'; w, h = i.size; a = np.empty(w * h * 4, 'f4'); i.pixels.foreach_get(a); return a.reshape(h, w, 4)[::-1, :, :3].copy()
c, d = load('city%s.exr' % TAG), load('depth%s.exr' % TAG)[..., :1] * 1000; h, w = c.shape[:2]; d = np.minimum(d, 2600); yy, xx = np.mgrid[0:h, 0:w]; u, v = xx / w - .5, yy / h
hz = .66; glow = np.exp(-((u / .15) ** 2 + ((v - hz) / .24) ** 2))[..., None]; wide = np.exp(-((u / .42) ** 2 + ((v - hz) / .42) ** 2))[..., None]
# the air takes the district's colour: [the light at the end of the road], [what it does to the haze]
HOT, WIDE = {'code': ([.10, .62, 1.05], [.012, .070, .135]), 'machines': ([1.35, .44, .07], [.20, .062, .018]), 'stage': ([1.25, .13, .40], [.17, .018, .070]), 'arts': ([1.30, .66, .13], [.17, .070, .018]), 'sports': ([.20, .95, .42], [.016, .095, .050]), 'games': ([.50, .24, 1.20], [.062, .026, .150]), 'schedule': ([.16, .38, 1.10], [.020, .046, .130]), 'pronight': ([1.60, .34, .09], [.28, .040, .030])}.get(DIST, ([1.25, .300, .060], [.20, .036, .024]))
air = np.array([.007, .019, .034]) * (1.15 - .5 * np.abs(v - .55))[..., None] + np.array(HOT) * glow + np.array(WIDE) * wide      # cold air, and one hot light at the end of the road
f = 1 - np.exp(-(d / 300) ** 1.2); f = np.clip(f + .10 * np.clip((v[..., None] - .45) * 2, 0, 1), 0, 1); L = c.max(2, keepdims=True); keep = 1 / (1 + d / 520); c = np.minimum(c, 9) * np.where(L > .35, 1, 1.5); o = c * (1 - f) + np.minimum(c, 7) * f * .26 * keep * (L > .5) + air * f
if DIST in ('stage', 'pronight', 'sports'):                                # searchlights in the haze
    for x0, lean in ([(-.11, -.30), (-.05, .16), (.05, -.14), (.11, .32), (0, .02)] if DIST != 'sports' else [(-.13, .42), (.13, -.42)]):
        t = np.clip((hz - .06 - v) / .6, 0, 1); cx = x0 + lean * t; wd = .006 + .045 * t; b = np.exp(-((u - cx) / wd) ** 2) * (v < hz - .06) * np.exp(-t * 2.1); o += (b[..., None] * np.array(HOT) * .42 + b[..., None] * .10).astype('f4')
k = w / 1024; hot = np.clip(o - .55, 0, 6); o += blur(hot, 3 * k) * .8 + blur(hot, 12 * k) * .7 + blur(hot, 42 * k) * .55
# brushwork: Kuwahara, each spot takes the calmest of its four neighbourhoods, so detail turns into strokes with clean edges
o = kuwa(o, max(2, round(3 * k))); rg = np.random.default_rng(3); o = o * .85 + kuwa(o, max(2, round(2 * k))) * .15
s = o / (1 + o * .16); s = np.clip(s, 0, 4) / 4; s = np.power(s, 1 / 2.6)                  # stored bright-safe: the page undoes (x^2.6)*4
im = bpy.data.images.new('p', w, h, alpha=False); im.colorspace_settings.name = 'Non-Color'; p = np.ones((h, w, 4), 'f4'); p[..., :3] = s[::-1] + (rg.random((h, w, 1)) - .5) / 255; im.pixels.foreach_set(p.ravel()); im.file_format = 'WEBP'; im.save(filepath=PUB + 'city%s.webp' % TAG, quality=82)
q = np.clip(o / (1 + o) * 1.35, 0, 1) ** (1 / 2.2); p[..., :3] = q[::-1]; im.pixels.foreach_set(p.ravel()); im.file_format = 'JPEG'; im.save(filepath=OUT + 'city_look%s.jpg' % TAG, quality=90); print('PLATE', w, h, os.path.getsize(PUB + 'city%s.webp' % TAG) // 1024, 'KB')
