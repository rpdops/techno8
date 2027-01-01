# Eight painted house fronts, side by side, for the street you ride through: 12 m wide, 24 m high each.  b.sh tools/film/facade.py [width]  -> public/film/facade.webp
# Stored like the city plate (bright-safe): the page undoes it with (x^2.6)*4. Lit windows and shops are brighter than white.
import bpy, os, sys, math, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from brush import blur, kuwa
A = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []; W = int(A[0]) if A else 2048; H = W // 4
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); OUT = ROOT + '/tools/out/film/'; PUB = ROOT + '/public/film/'; bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; r = np.random.default_rng(8)
bpy.ops.mesh.primitive_cube_add(size=1); base = bpy.context.object.data; bpy.data.objects.remove(bpy.context.object); M = {}
def mat(n, col, em=None, k=0, rough=.7):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough
    if em: b.inputs['Emission Color'].default_value = (*em, 1); b.inputs['Emission Strength'].default_value = k
    c = base.copy(); c.materials.append(m); M[n] = c
for i, c in enumerate([(.11, .10, .12), (.15, .10, .085), (.075, .095, .12), (.14, .13, .115), (.10, .075, .075), (.085, .10, .095)]): mat('w%d' % i, c)
mat('dark', (.015, .015, .02)); mat('steel', (.16, .16, .17), rough=.4); mat('slab', (.17, .16, .16)); mat('glass', (.02, .03, .045), rough=.1); mat('red', (.34, .035, .025)); mat('cloth', (.30, .05, .04)); mat('blue', (.04, .09, .20))
mat('warm', (.1, .1, .1), (1, .46, .15), 1.5); mat('pale', (.1, .1, .1), (1, .74, .46), .85); mat('cool', (.1, .1, .1), (.45, .78, 1), 1.3); mat('tube', (.1, .1, .1), (1, .86, .68), 9); mat('low', (.1, .1, .1), (1, .45, .18), .55); mat('tv', (.1, .1, .1), (.35, .55, 1), .8)
def box(x, z, d, sx, sz, sd, m): o = bpy.data.objects.new('b', M[m]); o.location = (x, -d, z); o.scale = (sx, sd, sz); s.collection.objects.link(o); return o      # d = how far it stands out towards the road
P = lambda *a: a[r.integers(len(a))]
for c in range(8):
    X = c * 12; w = 'w%d' % (c % 6); box(X + 6, 12, -.5, 12.02, 24, 1, w); fl = P(3.0, 3.2, 3.4); gz = 4.4
    # ---- the shop at the bottom
    box(X + 6, gz, .25, 12, .35, .9, 'slab'); kind = ['ramen', 'shutter', 'store', 'bar', 'garage', 'store', 'ramen', 'bar'][c]
    if kind == 'store': box(X + 6, 1.9, -.02, 10.4, 3.3, .1, 'pale'); [box(X + 1 + i * 1.72, 1.9, .06, .12, 3.3, .14, 'steel') for i in range(7)]; [box(X + 1.9 + i * 1.72, 1.0 + .5 * (i % 2), .04, 1.2, .9 + .4 * (i % 3), .08, P('dark', 'blue', 'cloth', 'low')) for i in range(6)]; box(X + 6, 3.95, .5, 11, .62, .3, 'red' if c == 2 else 'blue'); box(X + 6, 3.55, .55, 10.6, .07, .1, 'tube')
    if kind == 'ramen': box(X + 6, 1.7, -.02, 8.6, 2.9, .1, 'warm'); [box(X + 2.4 + i * 1.3, 2.75, .5, 1.15, .95, .05, 'cloth') for i in range(6)]; [box(X + 2.2 + i * 1.25, .75, .2, .5, 1.5, .3, 'dark') for i in range(7)]; box(X + 6, 3.55, .9, 10.6, .16, 1.6, 'red'); [box(X + 1.1 + i * 9.8, 2.6, .9, .62, .95, .62, 'warm') for i in (0, 1)]; box(X + 1, 1.4, .1, 1.4, 2.8, .2, 'dark')
    if kind == 'shutter': [box(X + 6, .25 + i * .19, .05 + .03 * (i % 2), 9.6, .17, .1, 'steel') for i in range(18)]; box(X + 6, 3.9, .3, 10, .5, .4, 'dark'); box(X + 10.9, 1.35, .35, 1.1, 1.9, .7, 'red'); box(X + 10.9, 1.7, .72, .9, .9, .05, 'cool'); box(X + 6, 4.1, .8, .8, .08, .1, 'tube')
    if kind == 'bar': box(X + 3.4, 1.4, .0, 1.5, 2.8, .15, 'red'); box(X + 3.4, 2.1, .1, .8, .9, .05, 'warm'); [box(X + 6.6 + i * 1.9, 2.2, -.02, 1.5, 1.5, .1, 'low') for i in range(3)]; [box(X + 6.6 + i * 1.9, 2.2, .06, .07, 1.5, .1, 'dark') for i in range(3)]; box(X + 3.4, 3.2, .6, 2.6, .12, 1.1, 'dark'); box(X + 3.4, 3.1, .7, 2.2, .06, .08, 'tube'); [box(X + 6 + i * .95, .5, .35, .55, 1, .5, 'dark') for i in range(6)]
    if kind == 'garage': box(X + 5, 1.9, .0, 7.6, 3.6, .1, 'low'); [box(X + 2 + i * 1.5, .8 + .3 * (i % 3), -.0, 1.0, 1.6, .4, P('dark', 'steel', 'red')) for i in range(5)]; box(X + 5, 3.5, .1, 6.4, .08, .1, 'tube'); box(X + 10.4, 1.6, .1, 1.5, 3.1, .15, 'steel'); box(X + 5, 3.95, .3, 8.4, .5, .4, 'dark')
    # ---- the floors above: each house has one window rhythm, and people live there
    n = P(3, 4, 5); ww = 12 / n; bal = c in (1, 4, 6); k = 0
    for z in np.arange(gz + .6, 23.4, fl):
        box(X + 6, z - .38, .12, 12, .16, .3, 'slab')
        for i in range(n):
            x = X + ww * (i + .5); g = P('glass', 'glass', 'glass', 'glass', 'warm', 'low', 'pale', 'glass', 'tv', 'low'); hh = fl * .55; box(x, z + fl * .42, .0, ww * .66, hh, .1, g); box(x, z + fl * .42, .08, .07, hh, .1, 'dark'); box(x, z + fl * .42 - hh / 2 - .05, .12, ww * .74, .09, .34, 'slab')
            for q in (-1, 1): box(x + q * ww * .35, z + fl * .42, .06, .08, hh + .1, .16, 'dark')
            if g != 'glass' and r.random() < .6: box(x + P(-1, 1) * ww * .18, z + fl * .42, .065, ww * .26, hh, .03, P('cloth', 'w3', 'dark'))
            if bal: box(x, z + .32, .62, ww * .92, .62, .07, 'steel' if c != 4 else 'w3'); box(x, z - .05, .4, ww * .94, .1, .8, 'slab')
            if r.random() < .45: box(x + ww * .2, z + .12, .42 + .3 * bal, .95, .68, .45, 'slab'); box(x + ww * .2, z + .12, .66 + .3 * bal, .5, .5, .03, 'dark')
            if bal and r.random() < .4: [box(x - ww * .3 + q * .42, z + .95, .6, .34, .6, .03, P('cloth', 'blue', 'w3', 'pale' if False else 'slab')) for q in range(3)]
    for x in (X + .25, X + 11.75): box(x, 14, .14, .16, 19.5, .22, 'dark')
    for _ in range(3): box(X + 1 + r.random() * 10, 14, .2, .09, 19, .12, 'steel')
    for _ in range(3): z = 5.4 + r.random() * 15; o = box(X + 6, z, .5, 12.6, .05, .05, 'dark'); o.rotation_euler = (0, (r.random() - .5) * .05, 0)
def light(t, loc, e, col, size, aim): l = bpy.data.lights.new('l', t); l.energy = e; l.color = col; o = bpy.data.objects.new('l', l); o.location = loc; s.collection.objects.link(o); o.rotation_euler = aim; (setattr(l, 'size', size) if t == 'AREA' else None)
for x in range(4, 96, 11): light('AREA', (x, -5.5, 9.5), 150, (1, .55, .26), 1.2, (math.radians(62), 0, 0))      # street lamps across the pavement
light('SUN', (0, 0, 40), .55, (.45, .62, 1), 0, (math.radians(38), math.radians(-28), 0))
w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; bg = next(x for x in w.node_tree.nodes if x.type == 'BACKGROUND'); bg.inputs[0].default_value = (.05, .08, .15, 1); bg.inputs[1].default_value = .55
g = bpy.data.objects.new('g', M['dark']); g.location = (48, -10, -.5); g.scale = (120, 20, 1); s.collection.objects.link(g)
c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = 96; o = bpy.data.objects.new('c', c); o.location = (48, -60, 12); o.rotation_euler = (math.radians(90), 0, 0); s.collection.objects.link(o); s.camera = o
s.render.resolution_x = W; s.render.resolution_y = H; s.render.engine = 'CYCLES'; pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'METAL'; pr.get_devices(); [setattr(d, 'use', True) for d in pr.devices]; s.cycles.device = 'GPU'; s.cycles.samples = 64; s.cycles.use_denoising = True; s.cycles.max_bounces = 3
im = s.render.image_settings; im.file_format = 'OPEN_EXR'; im.color_depth = '16'; s.view_settings.view_transform = 'Standard'; s.render.filepath = OUT + 'facade.exr'; bpy.ops.render.render(write_still=True)
i = bpy.data.images.load(OUT + 'facade.exr'); i.colorspace_settings.name = 'Non-Color'; a = np.empty(W * H * 4, 'f4'); i.pixels.foreach_get(a); a = np.minimum(a.reshape(H, W, 4)[::-1, :, :3].copy(), 8)
k = W / 2048; hot = np.clip(a - .7, 0, 5); a += blur(hot, 3 * k) * .35 + blur(hot, 14 * k) * .35; a = kuwa(a, max(2, round(3 * k))) * .7 + kuwa(a, 1) * .3; rg = np.random.default_rng(3)
q = np.power(np.clip(a / (1 + a * .16), 0, 4) / 4, 1 / 2.6); im = bpy.data.images.new('p', W, H, alpha=False); im.colorspace_settings.name = 'Non-Color'; p = np.ones((H, W, 4), 'f4'); p[..., :3] = q[::-1] + (rg.random((H, W, 1)) - .5) / 255; im.pixels.foreach_set(p.ravel()); im.file_format = 'WEBP'; im.save(filepath=PUB + 'facade.webp', quality=82)
q = np.clip(a / (1 + a) * 1.5, 0, 1) ** (1 / 2.2); p[..., :3] = q[::-1]; im.pixels.foreach_set(p.ravel()); im.file_format = 'JPEG'; im.save(filepath=OUT + 'facade_look.jpg', quality=90); print('PLATE facade', W, H, os.path.getsize(PUB + 'facade.webp') // 1024, 'KB')
