# One square of wet asphalt that repeats: rg = slope of the stones, b = height.  CPU only.
import bpy, os, numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); PUB = ROOT + '/public/film/'; S = 768; r = np.random.default_rng(5)
def stones(n, seed):                                                      # jittered cells that wrap round the edges
    g = np.random.default_rng(seed); j = g.random((n, n, 2)); hh = g.random((n, n)); y, x = np.mgrid[0:S, 0:S] / S * n; cx, cy = np.floor(x).astype(int), np.floor(y).astype(int); d1 = np.full((S, S), 9.); d2 = d1.copy(); hv = np.zeros((S, S))
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1): a, b = cx + dx, cy + dy; px, py = a + j[b % n, a % n, 0], b + j[b % n, a % n, 1]; d = np.hypot(x - px, y - py); m = d < d1; d2 = np.where(m, d1, np.minimum(d2, d)); hv = np.where(m, hh[b % n, a % n], hv); d1 = np.where(m, d, d1)
    e = np.clip((d2 - d1) * 2.4, 0, 1); return e ** .5 * (.45 + .55 * hv), hv
a, ha = stones(46, 1); b, _ = stones(104, 2); h = np.where(ha > .32, a * .9, b * .38); f = np.fft.fft2(r.random((S, S))); k = np.hypot(*np.meshgrid(np.fft.fftfreq(S) * S, np.fft.fftfreq(S) * S)); low = np.real(np.fft.ifft2(f * np.exp(-(k / 7) ** 2))); low = (low - low.min()) / np.ptp(low); h = h * .8 + low * .5
gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 3.2; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 3.2; p = np.ones((S, S, 4), 'f4'); p[..., 0] = np.clip(.5 - gx * .5, 0, 1); p[..., 1] = np.clip(.5 - gy * .5, 0, 1); p[..., 2] = h / h.max()
im = bpy.data.images.new('a', S, S, alpha=False); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(p[::-1].ravel()); im.file_format = 'WEBP'; im.save(filepath=PUB + 'asphalt.webp', quality=72); print('asphalt', os.path.getsize(PUB + 'asphalt.webp') // 1024, 'KB')
