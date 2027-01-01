# The brush, shared by plate.py and facade.py.
import numpy as np
def blur(a, r):
    for ax in (0, 1):
        for _ in range(3): k = max(1, int(r)); p = np.concatenate([np.repeat(a.take([0], ax), k, ax), a, np.repeat(a.take([-1], ax), k, ax)], ax); c = np.cumsum(p, ax); n = a.shape[ax]; z = np.zeros_like(c.take([0], ax)); c = np.concatenate([z, c], ax); a = (c.take(range(2 * k + 1, 2 * k + 1 + n), ax) - c.take(range(0, n), ax)) / (2 * k + 1)
    return a
# Kuwahara: each spot takes the calmest of its four neighbourhoods, so detail turns into strokes with clean edges
def kuwa(a, r):
    h, w = a.shape[:2]
    g = (np.minimum(a, 1.5)).mean(2, keepdims=True); S = lambda q: np.pad(np.cumsum(np.cumsum(np.pad(q, ((r, r), (r, r), (0, 0)), 'edge'), 0), 1), ((1, 0), (1, 0), (0, 0))); A, G, G2 = S(a.astype('f8')), S(g.astype('f8')), S((g * g).astype('f8')); n = (r + 1) ** 2; best = None
    for dy in (0, r):
        for dx in (0, r):
            q = lambda T: (T[dy + r + 1:dy + r + 1 + h, dx + r + 1:dx + r + 1 + w] - T[dy:dy + h, dx + r + 1:dx + r + 1 + w] - T[dy + r + 1:dy + r + 1 + h, dx:dx + w] + T[dy:dy + h, dx:dx + w]) / n
            m, va = q(A), q(G2) - q(G) ** 2
            if best is None: best, bv = m, va
            else: t = va < bv; best = np.where(t, m, best); bv = np.where(t, va, bv)
    return best.astype('f4')
