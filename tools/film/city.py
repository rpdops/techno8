# The street behind the dragon: a long-lens night view down the expressway, hazed and painted over.  Blender -b -P tools/film/city.py -- [width] [district]
import bpy, os, sys, math, numpy as np
A = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []; W = int(A[0]) if A else 1024; DIST = A[1] if len(A) > 1 else ''; TAG = '-' + DIST if DIST else ''; KINDS = ['', 'code', 'machines', 'stage', 'arts', 'sports', 'games', 'schedule', 'pronight']; HH = W * 9 // 16
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); OUT = ROOT + '/tools/out/film/'; bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; r = np.random.default_rng(21 + 7 * KINDS.index(DIST))
def mat(name, col=(.02, .02, .03), em=None, k=0, rough=.6):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough
    if em: b.inputs['Emission Color'].default_value = (*em, 1); b.inputs['Emission Strength'].default_value = k
    return m
def wall():                                                               # lit rooms: most dark, a few warm, curtains half drawn
    m = mat('wall', (.035, .032, .045)); t = m.node_tree; N = t.nodes; b = next(n for n in N if n.type == 'BSDF_PRINCIPLED'); L = t.links.new
    tc = N.new('ShaderNodeTexCoord'); sx = N.new('ShaderNodeSeparateXYZ'); L(tc.outputs['Object'], sx.inputs[0]); M = lambda op, a, b_: (lambda x: ([L(v, x.inputs[i]) if hasattr(v, 'links') else setattr(x.inputs[i], 'default_value', v) for i, v in enumerate((a, b_))], x.outputs[0])[1])(N.new('ShaderNodeMath') if True else 0) if False else None
    def mm(op, a, b_=0):
        x = N.new('ShaderNodeMath'); x.operation = op
        for i, v in enumerate((a, b_)):
            if isinstance(v, (int, float)): x.inputs[i].default_value = v
            else: L(v, x.inputs[i])
        return x.outputs[0]
    h = mm('ADD', sx.outputs[0], sx.outputs[2] if False else mm('MULTIPLY', sx.outputs[1], 1.0)); u = mm('DIVIDE', h, 2.3); v = mm('DIVIDE', sx.outputs[2], 3.1); cu, cv = mm('FLOOR', u), mm('FLOOR', v); fu, fv = mm('FRACT', u), mm('FRACT', v)
    c = N.new('ShaderNodeCombineXYZ'); L(cu, c.inputs[0]); L(cv, c.inputs[1]); oi = N.new('ShaderNodeObjectInfo'); L(mm('MULTIPLY', oi.outputs['Random'], 97), c.inputs[2]); wn = N.new('ShaderNodeTexWhiteNoise'); L(c.outputs[0], wn.inputs['Vector']); sc = N.new('ShaderNodeSeparateColor'); L(wn.outputs['Color'], sc.inputs[0])
    inw = mm('MULTIPLY', mm('MULTIPLY', mm('GREATER_THAN', fu, .16), mm('LESS_THAN', fu, .84)), mm('MULTIPLY', mm('GREATER_THAN', fv, .26), mm('LESS_THAN', fv, mm('ADD', .5, mm('MULTIPLY', sc.outputs[2], .32)))))
    on = mm('MULTIPLY', inw, mm('GREATER_THAN', sc.outputs[0], .80)); ramp = N.new('ShaderNodeValToRGB'); e = ramp.color_ramp.elements; e[0].color = (1, .42, .12, 1); e[1].color = (.35, .75, 1, 1); q = e.new(.78); q.color = (1, .72, .36, 1); L(sc.outputs[1], ramp.inputs[0]); L(ramp.outputs[0], b.inputs['Emission Color']); L(mm('MULTIPLY', on, mm('ADD', .22, mm('MULTIPLY', sc.outputs[1], .9))), b.inputs['Emission Strength']); return m
WALL, DARK, SLAB, LAMP, RED = wall(), mat('dark', (.012, .012, .018)), mat('slab', (.05, .045, .055)), mat('lamp', em=(1, .55, .2), k=60), mat('red', (.35, .02, .015))
TAIL = mat('tail', em=(1, .05, .02), k=30)
def box(x, y, z, sx, sy, sz, m): bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z)) if False else None; me = CUBE[m.name]; o = bpy.data.objects.new('b', me); o.location = (x, y, z); o.scale = (sx, sy, sz); s.collection.objects.link(o); return o
bpy.ops.mesh.primitive_cube_add(size=1); base = bpy.context.object.data; bpy.data.objects.remove(bpy.context.object); CUBE = {}
for m in (DARK, SLAB, LAMP, RED, TAIL): c = base.copy(); c.materials.append(m); CUBE[m.name] = c
def tower(x, y, w, d, h):                                                 # real size in the mesh, so windows keep their size; ledges, fins, tanks, pipes
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, h / 2)); o = bpy.context.object; o.scale = (w, d, h); bpy.ops.object.transform_apply(location=False, scale=True); o.data.materials.append(WALL)
    for z in np.arange(3.1 * r.integers(2, 5), h, 3.1 * r.integers(2, 6)): box(x, y, z, w + .9, d + .9, .28, SLAB)
    for k in range(r.integers(2, 6)): box(x + (r.random() - .5) * w, y - d / 2 - .3, h * .5, .5, .6, h, SLAB)
    for k in range(r.integers(2, 5)): box(x + (r.random() - .5) * w * .7, y + (r.random() - .5) * d * .7, h + 1.5, 1 + r.random() * 4, 1 + r.random() * 4, 2 + r.random() * 5, DARK)
    if r.random() < .6: box(x + (r.random() - .5) * w * .5, y, h + 9, .25, .25, 18, DARK)
img = bpy.data.images.load(OUT + 'signs%s.png' % TAG); SG = []
for i in range(16):
    m = bpy.data.materials.new('s%d' % i); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); e = t.nodes.new('ShaderNodeEmission'); tx = t.nodes.new('ShaderNodeTexImage'); tx.image = img; t.links.new(tx.outputs[0], e.inputs[0]); e.inputs[1].default_value = .55 + .5 * (i % 3 == 1); o = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(e.outputs[0], o.inputs[0]); SG.append(m)
def sign(x, y, z, w, h, i):
    me = bpy.data.meshes.new('s'); me.from_pydata([(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)], [], [(0, 1, 2, 3)]); u = me.uv_layers.new(); [setattr(u.data[k], 'uv', q) for k, q in enumerate([(i / 16, 0), ((i + 1) / 16, 0), ((i + 1) / 16, 1), (i / 16, 1)])]; me.materials.append(SG[i]); o = bpy.data.objects.new('s', me); o.location = (x, y, z); s.collection.objects.link(o); box(x, y + .25, z, w + .2, .4, h + .2, DARK)
# +Y runs away down the road here
n = 0
for side in (-1, 1):
    y = 40.
    while y < 1500:
        d = 16 + r.random() * 22; w = 16 + r.random() * 16; near = 15 + r.random() * 5 + y * .004; h = (26 + r.random() ** 1.6 * 95) * (1 + y / 1800); tower(side * (near + w / 2), y + d / 2, w, d, h)
        for k in range(r.integers(2, 5) if y < 620 else 1):
            sh = 6 + r.random() * 13; sign(side * (near - 1.2 - r.random() * 1.6), y + r.random() * d, 7 + r.random() * min(h, 46) * .8, sh / 7.2, sh, n % 16); n += 1
        if r.random() < .7: tower(side * (near + w + 14 + r.random() * 26), y, 24, 24, h * (1.2 + r.random() * .9))
        y += d + 2 + r.random() * 9
for i in range(44):                                                       # lamps, rails, and the gates of the ride going away into the haze
    y = 24 + i * 34; sd = -1 if i % 2 else 1; box(sd * 11, y, 4.5, .2, .2, 9, DARK); box(sd * 8.9, y, 9, 4.2, .2, .16, DARK); box(sd * 7.4, y, 8.85, 1.5, .5, .12, LAMP)
for sd in (-1, 1): box(sd * 10.5, 800, .8, .14, 1600, .36, SLAB)
for y in (150, 330, 560, 860):
    for sd in (-1, 1): box(sd * 9.3, y, 6, .9, .9, 12, RED)
    box(0, y, 12.3, 25, 1.2, 1.1, RED); box(0, y, 10, 20, .8, .8, RED)
for y, z in ((250, 21), (700, 30)): box(0, y, z, 400, 9, 2.2, SLAB); [box(x, y, z / 2, 2.4, 4, z, SLAB) for x in (-34, 34)]; [box(x, y - 4.6, z + 1.7, .5, .3, .3, LAMP) for x in range(-90, 91, 12)]
for k in range(26): q = 70 + k * 23 + r.random() * 9; x = -5.5 + r.integers(0, 2) * 3.4; [box(x + dx, q, .8, .34, .1, .13, TAIL) for dx in (-.7, .7)]
# what you see at the end of the road: each district has its own landmark
def lit(name, col, k): m = mat(name, em=col, k=k); c = base.copy(); c.materials.clear(); c.materials.append(m); CUBE[name] = c; return m
NEON = {'code': (.04, .65, 1), 'machines': (1, .25, .03), 'stage': (1, .05, .22), 'arts': (1, .62, .06), 'sports': (.12, 1, .35), 'games': (.45, .2, 1), 'schedule': (.08, .34, 1), 'pronight': (1, .1, .04)}.get(DIST)
if NEON:
    NE, WH, CREAM = lit('neon', NEON, 9), lit('white', (1, .95, .85), 26), lit('cream', (1, .78, .5), 5); lit('dim', (1, .62, .34), 1.0); lit('face', (.72, .86, 1), 1.5)
    if DIST == 'code':                                                    # three masts, ringed with light: the signal towers
        for x, y, h in ((0, 470, 150), (-58, 620, 190), (64, 680, 210)):
            box(x, y, h / 2, 5, 5, h, DARK)
            for k in range(3, 12): z = h * k / 12; q = 26 * (1 - k / 14); box(x, y, z, q, 2, .9, NE); box(x, y, z - 1.6, q * .8, 3, 1.4, SLAB)
            box(x, y, h + 12, .8, .8, 26, RED); box(x, y, h + 26, 2, 2, 2, LAMP)
    if DIST == 'machines':                                                # a dock crane across the road, with its hook down
        y = 190
        for x in (-12.5, 12.5): box(x, y, 17, 1.6, 2, 34, RED); box(x, y, 1.2, 3.4, 4, 2.4, DARK)
        box(0, y, 34, 46, 2.4, 2.6, RED); box(0, y, 30.6, 46, .7, .7, RED); [box(x, y, 32.3, .35, .5, 3, RED) for x in range(-22, 23, 4)]; [box(x, y - 1.6, 32.4, 1.3, .3, .5, LAMP) for x in range(-20, 21, 8)]
        box(3.4, y, 25.6, .22, .22, 10, DARK); box(3.4, y, 20.2, 2.6, 2, 1.8, SLAB); box(3.4, y, 18.3, .5, .5, 2.4, DARK); box(-6, y, 37.4, 6, 4, 4.4, SLAB); box(-6, y - 2.2, 37.6, 4, .2, 1.8, CUBE['dim'].materials[0])
    if DIST in ('stage', 'pronight'):                                     # the stage itself, closing the road
        k = 1.5 if DIST == 'pronight' else 1; y = 330 if DIST == 'pronight' else 420; box(0, y, 3 * k, 74 * k, 12, 6 * k, DARK); box(0, y + 5, 22 * k, 62 * k, 1, 30 * k, NE if DIST == 'stage' else CUBE['dim'].materials[0]); [box(x * k, y - 1, 24 * k, 3, 3, 48 * k, SLAB) for x in (-34, 34)]; box(0, y - 1, 47 * k, 74 * k, 3, 3.5, SLAB); [box(x * k, y - 4, 44 * k, 2.2, .5, 1.6, WH) for x in range(-30, 31, 6)]; [box(x * k, y + 3, 20 * k, 2, 2, 24 * k, DARK) for x in range(-27, 28, 9)]
    if DIST == 'arts':                                                    # paper lanterns strung over the road, row after row
        LA = lit('lantern', (1, .34, .05), 3.4)
        for y in range(70, 560, 38):
            box(0, y, 17.5, 30, .1, .1, DARK)
            for x in np.arange(-13, 13.1, 3.7): z = 16.2 - 1.7 * math.cos(x / 14 * 1.5); box(x, y, z, 1.5, 1.5, 2.0, LA if r.random() < .72 else CREAM)
    if DIST == 'sports':                                                  # floodlights of the ground
        for x, y, h in ((-46, 300, 62), (46, 300, 62), (-70, 520, 84), (70, 520, 84)): box(x, y, h / 2, 2.4, 2.4, h, SLAB); [box(x + a * 4.2, y - 1, h + b * 3.6, 3, .6, 2.2, WH) for a in range(-2, 3) for b in range(3)]
        box(0, 640, 20, 260, 30, 40, DARK); [box(0, 624, z, 250, 1, 1.2, NE) for z in (14, 26, 38)]
    if DIST == 'games':                                                   # one huge screen wall, half its squares lit
        for a in range(-7, 8):
            for b in range(11): 
                if r.random() < .55: box(a * 8.4, 520, 14 + b * 8.4, 7.4, 1, 7.4, NE if r.random() < .6 else (CREAM if r.random() < .5 else RED))
        box(0, 524, 55, 140, 4, 112, DARK)
    if DIST == 'schedule':                                                # the terminus: a long glass roof and its clock
        for x in range(-60, 61, 12): box(x, 400, 16, 1.6, 30, 32, SLAB)
        box(0, 400, 33, 140, 36, 3, SLAB); box(0, 384, 30, 138, .5, 1.1, NE); box(0, 392, 15, 130, 1, 22, CUBE['dim'].materials[0]); [box(x, 389, 15, .9, 1, 24, DARK) for x in range(-64, 65, 6)]; [box(0, 380, 46, 20 * math.cos(q), 2, 20 * math.sin(q), CUBE['face'].materials[0]) for q in (.35, .6, .785, .97, 1.22)]; [box(0, 381, 46, 23 * math.cos(q), 1.6, 23 * math.sin(q), DARK) for q in (.35, .6, .785, .97, 1.22)]; box(0, 378.6, 49, 1.4, .4, 8, DARK); box(2.6, 378.6, 46, 6, .4, 1.4, DARK)
me = bpy.data.meshes.new('g'); me.from_pydata([(-400, -20, 0), (400, -20, 0), (400, 1800, 0), (-400, 1800, 0)], [], [(0, 1, 2, 3)]); me.materials.append(mat('wet', (.012, .012, .018), rough=.16)); s.collection.objects.link(bpy.data.objects.new('g', me))
w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; bg = next(x for x in w.node_tree.nodes if x.type == 'BACKGROUND'); bg.inputs[0].default_value = (.03, .05, .09, 1); bg.inputs[1].default_value = .5
c = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', c); s.collection.objects.link(co); s.camera = co; co.location = (0, -8, 1.3); co.rotation_euler = (math.radians(90 + 3.2), 0, 0); c.sensor_width = 36; c.lens = 18 / math.tan(math.radians(17)); c.clip_end = 4000
s.render.resolution_x = W; s.render.resolution_y = HH; s.render.engine = 'CYCLES'; pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'METAL'; pr.get_devices(); [setattr(d, 'use', True) for d in pr.devices]; s.cycles.device = 'GPU'; s.cycles.samples = 48; s.cycles.use_denoising = True; s.cycles.max_bounces = 3
im = s.render.image_settings; im.file_format = 'OPEN_EXR'; im.color_depth = '16'; s.view_settings.view_transform = 'Standard'; s.render.filepath = OUT + 'city%s.exr' % TAG; bpy.ops.render.render(write_still=True)
z = bpy.data.materials.new('z'); z.use_nodes = True; t = z.node_tree; t.nodes.clear(); cd = t.nodes.new('ShaderNodeCameraData'); mu = t.nodes.new('ShaderNodeMath'); mu.operation = 'DIVIDE'; mu.inputs[1].default_value = 1000; e = t.nodes.new('ShaderNodeEmission'); o = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(cd.outputs['View Distance'], mu.inputs[0]); t.links.new(mu.outputs[0], e.inputs[0]); t.links.new(e.outputs[0], o.inputs[0])
s.view_layers[0].material_override = z; bg.inputs[0].default_value = (9, 9, 9, 1); bg.inputs[1].default_value = 1; s.cycles.samples = 12; s.cycles.use_denoising = False; s.render.filepath = OUT + 'depth%s.exr' % TAG; bpy.ops.render.render(write_still=True); print('DONE', len(s.objects))
