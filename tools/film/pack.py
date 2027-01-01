# Baked sheets and light mesh -> public/film/.   Blender -b --factory-startup -P tools/film/pack.py
import bpy, os, json, struct, numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); OUT = ROOT + '/tools/out/film/'; PUB = ROOT + '/public/film/'; os.makedirs(PUB, exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=OUT + 'sculpt.blend'); J = json.load(open(OUT + 'sculpt.json'))
def save(a, name, q):
    h, w = a.shape[:2]; im = bpy.data.images.new(name, w, h, alpha=False); im.colorspace_settings.name = 'Non-Color'; p = np.ones((h, w, 4), 'f4'); p[..., :3] = np.clip(a, 0, 1)[::-1]; im.pixels.foreach_set(p.ravel()); im.file_format = 'WEBP'; im.save(filepath=PUB + name + '.webp', quality=q); print(name, w, os.path.getsize(PUB + name + '.webp') // 1024, 'KB')
def half(a): return (a[::2, ::2] + a[1::2, ::2] + a[::2, 1::2] + a[1::2, 1::2]) / 4
L = lambda n: np.load(OUT + n + '.npy').astype('f4')
c, n, o, ao = L('color'), L('normal'), L('orm'), L('ao')
if ao.shape != c.shape: k = c.shape[0] // ao.shape[0]; aoc = np.repeat(np.repeat(ao, k, 0), k, 1)
else: aoc = ao
aoc = np.clip(aoc * 1.15, 0, 1); c = c * (.45 + .55 * aoc ** .8); s = np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 1e-6, None) ** (1 / 2.4) - .055); save(s, 'dragon-color', 78)
v = n * 2 - 1; v /= np.maximum(np.linalg.norm(v, axis=2, keepdims=True), 1e-4); save(v * .5 + .5, 'dragon-normal', 78)
o[..., 0] *= aoc[..., 0]; save(half(o), 'dragon-orm', 72)
me = bpy.data.objects['LIGHT'].data; me.calc_loop_triangles(); nl = len(me.loops); nv = len(me.vertices)
def g(n_, k): a = np.empty(nv * k, 'f4'); me.attributes[n_].data.foreach_get('value' if k == 1 else 'vector', a); return a.reshape(-1, k)
rest = g('rest', 3); part = g('part', 1).astype(int)[:, 0]; tag = g('tag', 1).astype(int)[:, 0]; no = np.empty(nv * 3, 'f4'); me.vertices.foreach_get('normal', no); no = no.reshape(-1, 3); uv = np.empty(nl * 2, 'f4'); me.uv_layers[0].uv.foreach_get('vector', uv); uv = uv.reshape(-1, 2); uv[:, 1] = 1 - uv[:, 1]
vi = np.empty(nl, 'i4'); me.loops.foreach_get('vertex_index', vi); tri = np.empty(len(me.loop_triangles) * 3, 'i4'); me.loop_triangles.foreach_get('loops', tri)
bi = np.zeros((nv, 4), 'u1'); bw = np.zeros((nv, 4), 'f4'); names = [int(x.name) for x in bpy.data.objects['LIGHT'].vertex_groups]
for i, q in enumerate(me.vertices):
    gs = sorted(((x.weight, names[x.group]) for x in q.groups), reverse=True)[:4]; t = sum(a for a, _ in gs) or 1
    for k, (a, b) in enumerate(gs): bi[i, k] = b; bw[i, k] = a / t
key = np.column_stack([vi, np.round(uv * 65535).astype('i8')]); uq, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); V = vi[first]; U = uv[first]; I = inv[tri].reshape(-1, 3)
pup = [k for k, x in enumerate(J['info']) if int(x['bone']) in (55, 56)]; I = I[~np.isin(part[V[I[:, 0]]], pup)]      # pupils are drawn by the eye itself
P, N, T, BI, BW = rest[V], no[V], tag[V], bi[V].copy(), bw[V]
for lim in (0, 2):                                                        # left limbs: the right ones again on their own bones
    lo, hi = 76 + lim * 9, 76 + lim * 9 + 9; m = (BI[:, 0] >= lo) & (BI[:, 0] < hi); ids = np.where(m)[0]; mp = np.full(len(P), -1); mp[ids] = np.arange(len(ids)) + len(P); f = m[I[:, 0]]; b2 = BI[ids].copy(); b2[BW[ids] > 0] += 9
    I = np.vstack([I, mp[I[f]]]); P, N, T, U, BW = np.vstack([P, P[ids]]), np.vstack([N, N[ids]]), np.concatenate([T, T[ids]]), np.vstack([U, U[ids]]), np.vstack([BW, BW[ids]]); BI = np.vstack([BI, b2])
used = np.unique(I); mp = np.full(len(P), -1); mp[used] = np.arange(len(used)); I = mp[I]; P, N, T, U, BI, BW = P[used], N[used], T[used], U[used], BI[used], BW[used]
lo, hi = P.min(0), P.max(0); order = np.argsort(T[I[:, 0]] == 99, kind='stable'); I = I[order]; n = len(P); w8 = np.round(BW * 255).astype('i4'); w8[:, 0] += 255 - w8.sum(1)
blob = b''.join([np.round((P - lo) / (hi - lo) * 65535).astype('<u2').tobytes(), np.round(U * 65535).clip(0, 65535).astype('<u2').tobytes(), np.round(N * 127).astype('i1').tobytes(), T.astype('u1').tobytes(), BI.tobytes(), w8.astype('u1').tobytes()]); pad = b'\0' * (-len(blob) % 4)
head = json.dumps(dict(v=n, t=len(I), lo=lo.tolist(), hi=hi.tolist(), tags=J['tags'])).encode(); head += b' ' * (-len(head) % 4); open(PUB + 'dragon.bin', 'wb').write(struct.pack('<I', len(head)) + head + blob + pad + I.astype('<u4' if n > 65535 else '<u2').tobytes()); print('mesh', n, 'verts', len(I), 'tris', os.path.getsize(PUB + 'dragon.bin') // 1024, 'KB')
