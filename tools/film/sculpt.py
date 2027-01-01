# The film dragon. Takes the parts from export.mjs, sculpts each one smooth, paints it, and bakes the result onto a light mesh.
# /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P tools/film/sculpt.py -- [size]
import bpy, bmesh, json, math, sys, os, time
import numpy as np
from mathutils import Vector
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); OUT = ROOT + '/tools/out/film/'
SIZE = int(sys.argv[sys.argv.index('--') + 1]) if '--' in sys.argv and len(sys.argv) > sys.argv.index('--') + 1 else 1024
T0 = time.time(); say = lambda *a: print('[%5.1fs]' % (time.time() - T0), *a, flush=True)
bpy.ops.wm.read_factory_settings(use_empty=True); scene = bpy.context.scene; rng = np.random.default_rng(8)
D = json.load(open(OUT + 'dragon.json')); N = len(D['pid'])
P = np.array(D['p']).reshape(N, 3, 3); TN = np.array(D['t']).reshape(N, 3, 3); G = np.array(D['g']).reshape(N, 3); UV = np.array(D['uv']).reshape(N, 3, 2)
SI = np.array(D['si']).reshape(N, 3, 4)[:, :, :2]; SW = np.array(D['sw']).reshape(N, 3, 4)[:, :, :2]; PID = np.array([a for a, _ in D['pid']]); KIND = [b for _, b in D['pid']]
HEAD = 51; JAW = 52; EYE = (53, 54); PUP = (55, 56); BROW = (57, 58); MANE = (59, 60, 61); WHISK = range(62, 76); LIMB = 76; PEARL = 112; RING = 113; FLAME = range(114, 122)
TOTAL = float(P[(SI[:, :, 0] < HEAD).all(1)][:, :, 2].max())
def region(b):
    if b < HEAD: return 'body'
    if b < LIMB: return 'head'
    if b < PEARL: k = (b - LIMB) % 9; return ('limb%d' if k < 2 else 'hand%d') % ((b - LIMB) // 9)
    return 'wheel'
IMP = {'head': .85, 'body': .62, 'hand': .95, 'limb': .55, 'wheel': 1.15}      # how many triangles and how much paint each place deserves
TEX = {'head': 1.5, 'body': .62, 'hand': 1.9, 'limb': .8, 'wheel': 1.7}

parts = []                                                                # {name, region, co, quads/tris, tint, glow, uv, w}
def islands(ix):                                                          # split a run of loose triangles into connected, same-coloured pieces
    key = {}; par = list(range(len(ix)))
    def f(a):
        while par[a] != a: a = par[a]
        return a
    for n, i in enumerate(ix):
        c = tuple(np.round(TN[i].mean(0), 1))
        for v in range(3):
            k = (tuple(np.round(P[i, v], 4)), c)
            if k in key: par[f(n)] = f(key[k])
            else: key[k] = n
    out = {}
    for n, i in enumerate(ix): out.setdefault(f(n), []).append(i)
    return list(out.values())
for pid in np.unique(PID):
    ix = np.where(PID == pid)[0]; kind = KIND[ix[0]]; b = int(SI[ix[0], 0, 0]); r = region(b)
    if b in FLAME: continue                                               # fire is drawn live
    if r[:4] in ('limb', 'hand') and int(r[4]) in (1, 3): continue        # the left limbs are the right ones again: same paint, other bones
    for isl in (islands(ix) if kind == 'flat' else [ix]): parts.append(dict(ix=np.array(isl), kind=kind, bone=b, region=r))
say(len(parts), 'parts')

def mesh_of(ix):                                                          # welded bmesh with weights, tint, glow and the old sheet's uv
    bm = bmesh.new(); tl = bm.verts.layers.float_color.new('tint'); ul = bm.verts.layers.float_vector.new('sheet'); dl = bm.verts.layers.deform.new(); seen = {}
    for i in ix:
        vs = []
        for v in range(3):
            k = (tuple(np.round(P[i, v], 4)), )
            if k not in seen:
                q = bm.verts.new(P[i, v]); q[tl] = (*TN[i, v], G[i, v]); q[ul] = (UV[i, v, 0], UV[i, v, 1], 0)
                for a in range(2):
                    if SW[i, v, a] > 0: q[dl][int(SI[i, v, a])] = q[dl].get(int(SI[i, v, a]), 0) + float(SW[i, v, a])
                seen[k] = q
            vs.append(seen[k])
        if len(set(vs)) == 3 and not bm.faces.get(vs):
            try: bm.faces.new(vs)
            except ValueError: pass
    bm.normal_update(); return bm
def to_obj(bm, name):
    me = bpy.data.meshes.new(name); o = bpy.data.objects.new(name, me); scene.collection.objects.link(o)
    for g in range(122): o.vertex_groups.new(name=str(g))
    bm.to_mesh(me); bm.free(); return o
def apply(o, *mods):
    for m, kw in mods:
        q = o.modifiers.new(m, m)
        for k, v in kw.items(): setattr(q, k, v)
    dg = bpy.context.evaluated_depsgraph_get(); dg.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); old = o.data; o.modifiers.clear(); o.data = me; bpy.data.meshes.remove(old); return o
def quads(bm): bmesh.ops.join_triangles(bm, faces=bm.faces[:], angle_face_threshold=.9, angle_shape_threshold=1.6)
def crease(bm, deg, amount):
    cl = bm.edges.layers.float.get('crease_edge') or bm.edges.layers.float.new('crease_edge')
    for e in bm.edges:
        if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(deg): e[cl] = amount
        elif len(e.link_faces) == 1: e[cl] = 1
def tight(bm, name, lv, it=4):                                                # smooth, but still passing through the drawn points
    o = to_obj(bm, name); n = len(o.data.vertices); a = np.empty(n * 3, 'f4'); o.data.vertices.foreach_get('co', a); goal = a.copy()
    for _ in range(it):
        m = o.modifiers.new('s', 'SUBSURF'); m.levels = 2; dg = bpy.context.evaluated_depsgraph_get(); dg.update(); e = o.evaluated_get(dg).data; q = np.empty(len(e.vertices) * 3, 'f4'); e.vertices.foreach_get('co', q); q = q[:n * 3].copy(); o.modifiers.clear(); a += (goal - q) * .8; o.data.vertices.foreach_set('co', a); o.data.update()
    return apply(o, ('SUBSURF', dict(levels=lv, render_levels=lv)))
def area(o): return sum(p.area for p in o.data.polygons)
def paint_const(o, tint, glow, bone):
    me = o.data; 
    for n, t in (('tint', 'FLOAT_COLOR'), ('sheet', 'FLOAT_VECTOR')):
        if n not in me.attributes: me.attributes.new(n, t, 'POINT')
    me.attributes['tint'].data.foreach_set('color', np.tile([*tint, glow], len(me.vertices)).astype('f4')); o.vertex_groups[bone].add(range(len(me.vertices)), 1, 'REPLACE')

def area_of(ix): a = P[ix]; return float(np.linalg.norm(np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]), axis=1).sum() / 2)
def lock(i0, seed, n=3, curl=.16):                                        # one cut-paper spike becomes a small bundle of curved locks
    r = np.random.default_rng(seed); tri = P[i0]; tip = tri[0, 2]; 
    root = np.unique(np.round(tri[:, :2].reshape(-1, 3), 5), axis=0); c = root.mean(0); far = root[np.argmax(np.linalg.norm(root - c, axis=1))]; side = (far - c); w = np.linalg.norm(side) * 2
    side /= np.linalg.norm(side); ax = tip - c; L = np.linalg.norm(ax); ax /= L; nor = np.cross(ax, side); bm = bmesh.new()
    for k in range(n):
        o = (k - (n - 1) / 2) / max(1, n - 1) if n > 1 else 0; l = L * (1 - abs(o) * .30 - r.random() * .14); base = c + side * o * w * .55 + nor * (r.random() - .5) * w * .16; bend = (r.random() - .5) * 2 * curl + o * .22; lift = (r.random() - .3) * curl; rows = []
        for s in range(9):
            f = s / 8; wid = w * (.36 if n > 1 else .5) * (1 - f ** 1.7) * (.72 + .55 * math.sin(min(1, f * 2.2) * math.pi * .6)); wid = max(wid, .0006)
            p = base + ax * l * f + side * bend * l * f * f * (1.3 - .6 * f) + nor * lift * l * math.sin(f * 2.4)
            rows.append([bm.verts.new(p + side * wid * math.cos(a) * .5 + nor * wid * math.sin(a) * .27) for a in np.arange(6) / 6 * 2 * math.pi])
        for a, b in zip(rows, rows[1:]):
            for j in range(6): bm.faces.new((a[j], a[(j + 1) % 6], b[(j + 1) % 6], b[j]))
        bm.faces.new(rows[-1]); bm.faces.new(rows[0][::-1])
    bm.normal_update(); return bm

hi, lo, info = [], [], []
def keep(h, region_, bone, target, tag):
    me = h.data; k = h.copy(); k.data = h.data.copy(); scene.collection.objects.link(k); tris = sum(len(p.vertices) - 2 for p in k.data.polygons)
    if tris > target: apply(k, ('DECIMATE', dict(ratio=target / tris, use_collapse_triangulate=True)))
    else: apply(k, ('TRIANGULATE', {}))
    hi.append(h); lo.append(k); info.append(dict(region=region_, bone=bone, tag=tag))
nose = [q for q in parts if q['kind'] == 'add' and q['bone'] == HEAD and P[q['ix']][:, :, 2].max() < -.78 and len(q['ix']) > 60 and TN[q['ix'][0], 0, 0] > .3]
if nose:                                                                  # three balls melted into one muzzle, nostrils cut in
    bm = mesh_of(np.concatenate([q['ix'] for q in nose])); o = to_obj(bm, 'nose')
    for s_ in (1, -1):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, radius=1, location=(.098 * s_, -.058, -.985)); c = bpy.context.object; c.scale = (.034, .021, .06); c.rotation_euler = (.25, -.35 * s_, .45 * s_); bpy.context.view_layer.update(); apply(o, ('REMESH', dict(mode='VOXEL', voxel_size=.005)), ); apply(o, ('BOOLEAN', dict(operation='DIFFERENCE', object=c, solver='FLOAT'))); bpy.data.objects.remove(c)
    o = apply(o, ('REMESH', dict(mode='VOXEL', voxel_size=.0036)), ('SMOOTH', dict(factor=.5, iterations=10))); paint_const(o, TN[nose[0]['ix'][0], 0], 0, HEAD); keep(o, 'head', HEAD, 700, 'bronze'); say('nose', len(nose), 'balls')
for n, q in enumerate(parts):
    if any(q is z for z in nose): continue
    ix, kind, b, r = q['ix'], q['kind'], q['bone'], q['region']; t = TN[ix].reshape(-1, 3).mean(0); g = float(G[ix].mean()); rk = r.rstrip('0123'); imp = IMP[rk]; bronze = t[0] > .3 and t[0] > t[2] * 2.2 and t[1] > .15
    if b == RING and kind == 'spike' or kind == 'add' and t.max() < .02 and b in (*BROW, HEAD) and area_of(ix) < .03: continue   # studs, and the black cut-outs: painted instead
    if kind == 'spike':
        if b in MANE or b == JAW or (b < HEAD and ix is not None and P[ix][:, :, 2].max() > TOTAL - .45):
            if b in MANE and bronze: continue                             # the gold lines are painted on now
            big = b in MANE; bm = lock(ix, n, 4 if big else 3); col = TN[ix[0], 0]; o = apply(to_obj(bm, 'hair'), ('SUBSURF', dict(levels=1, render_levels=1))); 
            if b < HEAD:
                o.vertex_groups.clear(); [o.vertex_groups.new(name=str(z)) for z in range(122)]; paint_const(o, col, 0, int(SI[ix[0], 2, 1] if SW[ix[0], 2, 1] > .5 else SI[ix[0], 2, 0]))
            else: paint_const(o, col, 0, b)
            keep(o, r, b, 96 if big else 66, 'hair'); continue
        bm = mesh_of(ix); bmesh.ops.holes_fill(bm, edges=bm.edges[:], sides=6); crease(bm, 60, .55); o = apply(to_obj(bm, 'spike'), ('SUBSURF', dict(levels=3, render_levels=3))); keep(o, r, b, 22, 'horn' if not bronze else 'bronze'); continue
    if kind == 'flat':
        if b in PUP: o = to_obj(mesh_of(ix), 'pupil'); keep(o, r, b, 60, 'eye'); continue
        bm = mesh_of(ix); quads(bm); tooth = b < HEAD and not bronze and t[0] < .1
        if tooth: bmesh.ops.holes_fill(bm, edges=bm.edges[:], sides=8); crease(bm, 50, .5); o = apply(to_obj(bm, 'ridge'), ('SUBSURF', dict(levels=3, render_levels=3))); keep(o, r, b, 26, 'horn'); continue
        if g > .3: o = apply(to_obj(bm, 'mouth'), ('SUBSURF', dict(levels=1, render_levels=1))); keep(o, r, b, 20, 'mouth'); continue
        th = .016 if bronze else .03; o = apply(to_obj(bm, 'strip'), ('SOLIDIFY', dict(thickness=th, offset=-.2)), ('SUBSURF', dict(levels=3, render_levels=3))); keep(o, r, b, int(30 + 620 * math.sqrt(area(o) / 2) * imp * (.55 if bronze else 1)), 'bronze' if bronze else 'leather'); continue
    bm = mesh_of(ix); nv = len(bm.verts); ext = P[ix].reshape(-1, 3).max(0) - P[ix].reshape(-1, 3).min(0); big = float(ext.max())
    if kind == 'add' and big > .05 and nv not in (12, 42, 162) and not (b in EYE):                                          # a cut-out plate: melt it into a carved one
        o = apply(to_obj(bm, 'plate'), ('REMESH', dict(mode='VOXEL', voxel_size=.003)), ('SMOOTH', dict(factor=.5, iterations=12))); paint_const(o, t, g, b); keep(o, r, b, int(60 + 720 * math.sqrt(area(o)) * imp), 'bronze' if bronze else 'ink'); continue
    quads(bm); lv = 3
    if kind == 'part': crease(bm, 46, .62)
    elif kind == 'loft': crease(bm, 80, .35)
    eye = b in EYE
    if eye: bm.free(); bm = mesh_of(ix); lv = 2
    if b == RING and kind == 'loft': lv = 4
    if kind == 'tube': crease(bm, 76, 1)
    if kind == 'tube' and rk == 'hand' and t[2] > .5:                     # claws grow out of the finger, not around it
        cx = sum(v.co.x for v in bm.verts) / nv
        for v in bm.verts: v.co.x = cx + (v.co.x - cx) * .80; v.co.y = v.co.y * .86 - .002; v.co.z -= .016
    o = to_obj(bm, kind) if eye else tight(bm, kind, lv, 4 if kind in ('tube', 'part') or b == RING else 2)
    if b == PEARL: m_ = o.data; c_ = np.empty(len(m_.vertices) * 3, 'f4'); m_.vertices.foreach_get('co', c_); c_ = c_.reshape(-1, 3); c_ *= .088 / np.linalg.norm(c_, axis=1)[:, None]; m_.vertices.foreach_set('co', c_.ravel()); m_.update()
    if b == RING and big > .8:                                            # the tyre: chevrons cut into the tread, a raised bead at the rim
        me = o.data; co = np.empty(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); no = np.empty_like(co).ravel(); me.vertices.foreach_get('normal', no); no = no.reshape(-1, 3)
        ang = np.arctan2(co[:, 2], co[:, 1]); rad = np.hypot(co[:, 1], co[:, 2]); u = (ang / (2 * math.pi) * 36 + np.abs(co[:, 0]) * 11) % 1; groove = np.clip((np.abs(u - .5) - .36) * 16, 0, 1) * np.clip((rad - .395) * 40, 0, 1); rim = np.exp(-((rad - .345) / .008) ** 2) * (np.abs(co[:, 0]) > .05)
        co += no * (-.011 * groove + .007 * rim)[:, None]; me.vertices.foreach_set('co', co.ravel()); me.update()
    tag = 'eye' if eye else 'pearl' if b == PEARL else 'hot' if (b == RING and g > 1) else 'tyre' if b == RING else 'mouth' if g > .3 else 'body' if kind == 'part' else 'bone' if t[2] > .5 else 'bronze' if bronze else 'limb' if rk in ('limb', 'hand') else 'skin'
    tgt = int(20 + 640 * math.sqrt(area(o)) * imp); tgt = {'eye': 220, 'pearl': 240, 'hot': 900, 'tyre': 2100, 'body': 4600, 'skin': tgt * 1.4}.get(tag, tgt); keep(o, r, b, tgt, tag)
for z_, T_ in ((0, .96), (2, 1.02)):                                         # a bronze cuff where each hand meets its arm
    bpy.ops.mesh.primitive_torus_add(major_segments=56, minor_segments=20, major_radius=.064, minor_radius=.017, location=(0, 0, 0)); o = bpy.context.object; bm = bmesh.new(); bm.from_mesh(o.data); bpy.data.objects.remove(o)
    for v in bm.verts:
        x, y, z = v.co; a_ = math.atan2(y, x); k_ = 1 + .06 * math.cos(a_ * 9) * (abs(z) < .012); v.co = (x * k_, -(T_ - .035) + z * 1.7, y * k_ * 1.06)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); o = to_obj(bm, 'cuff'); paint_const(o, (.631, .288, .068), 0, LIMB + z_ * 9 + 1); keep(o, 'limb%d' % z_, LIMB + z_ * 9 + 1, 260, 'bronze')
_c = {}
for l_, i_ in zip(lo, info): _c[i_['tag']] = _c.get(i_['tag'], 0) + len(l_.data.polygons)
say(_c)
say('sculpted: high', sum(len(o.data.polygons) for o in hi), 'light', sum(len(o.data.polygons) for o in lo))

# ---- lay the parts out far from each other, remember where each one came from
OFF = {}; TAGS = ['body', 'skin', 'limb', 'horn', 'hair', 'bronze', 'bone', 'leather', 'ink', 'tyre', 'eye', 'pearl', 'hot', 'mouth']
for n, (h, l, i) in enumerate(zip(hi, lo, info)):
    off = Vector(((n % 18) * 2.5, (n // 18) * 2.5, 0)); OFF[n] = off; rk = i['region'].rstrip('0123')
    for o in (h, l):
        me = o.data; m = len(me.vertices)
        rest = np.empty(m * 3, 'f4'); me.vertices.foreach_get('co', rest); a = me.attributes.new('rest', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', rest)
        for nm, v in (('part', n), ('tag', TAGS.index(i['tag'])), ('dens', TEX[rk])): a = me.attributes.new(nm, 'FLOAT', 'POINT'); a.data.foreach_set('value', np.full(m, v, 'f4'))
        me.vertices.foreach_set('co', (rest.reshape(-1, 3) + np.array(off)).ravel().astype('f4')); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.update()
def join(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); objs[0].name = name; return objs[0]
H = join(hi, 'HIGH'); L = join(lo, 'LIGHT'); say('joined', len(H.data.polygons), len(L.data.polygons))

# ---- uv: unwrap, scale by importance, pack
bpy.ops.object.select_all(action='DESELECT'); L.select_set(True); bpy.context.view_layer.objects.active = L
if not L.data.uv_layers: L.data.uv_layers.new(name='UVMap')
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.25, island_margin=0, scale_to_bounds=False); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
me = L.data; uv = np.empty(len(me.loops) * 2, 'f4'); me.uv_layers[0].uv.foreach_get('vector', uv); uv = uv.reshape(-1, 2); lv = np.empty(len(me.loops), 'i4'); me.loops.foreach_get('vertex_index', lv); dens = np.empty(len(me.vertices), 'f4'); me.attributes['dens'].data.foreach_get('value', dens); uv *= dens[lv][:, None] * .2; me.uv_layers[0].uv.foreach_set('vector', uv.ravel())
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, scale=True, margin=.0022, margin_method='FRACTION', shape_method='CONVEX'); bpy.ops.object.mode_set(mode='OBJECT'); say('packed')
bpy.ops.wm.save_as_mainfile(filepath=OUT + 'sculpt.blend'); json.dump(dict(tags=TAGS, off=[list(OFF[n]) for n in range(len(info))], info=info, total=TOTAL), open(OUT + 'sculpt.json', 'w'), default=str); say('saved')
