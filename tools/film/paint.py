# Paints the sculpt and bakes one sheet.  Blender -b --factory-startup -P tools/film/paint.py -- color|normal|orm|ao [size] [samples]
import bpy, sys, os, json, math, time, numpy as np
A = sys.argv[sys.argv.index('--') + 1:]; WHAT = A[0]; SIZE = int(A[1]) if len(A) > 1 else 1024; SPP = int(A[2]) if len(A) > 2 else 8
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); OUT = ROOT + '/tools/out/film/'; T0 = time.time()
bpy.ops.wm.open_mainfile(filepath=OUT + 'sculpt.blend'); J = json.load(open(OUT + 'sculpt.json')); TAG = J['tags']; s = bpy.context.scene; H = bpy.data.objects['HIGH']; L = bpy.data.objects['LIGHT']
s.render.engine = 'CYCLES'; pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'METAL'; pr.get_devices(); [setattr(d, 'use', True) for d in pr.devices]; s.cycles.device = 'GPU'; s.cycles.samples = SPP; s.cycles.use_denoising = False
img = bpy.data.images.new('bake', SIZE, SIZE, alpha=False, float_buffer=True); img.colorspace_settings.name = 'Non-Color'
lm = bpy.data.materials.new('L'); lm.use_nodes = True; tn = lm.node_tree.nodes.new('ShaderNodeTexImage'); tn.image = img; lm.node_tree.nodes.active = tn; L.data.materials.clear(); L.data.materials.append(lm)
def get(me, n, k=1):
    a = np.empty(len(me.vertices) * k, 'f4'); me.attributes[n].data.foreach_get('value' if k == 1 else 'vector' if k == 3 else 'color', a); return a.reshape(-1, k) if k > 1 else a

if WHAT == 'ao':                                                          # crevices between parts: put every part back where it lives
    me = L.data; r = get(me, 'rest', 3); p = get(me, 'part').astype(int); at = {'head': 0, 'body': 6, 'limb0': 12, 'limb2': 18, 'hand0': 24, 'hand2': 30, 'wheel': 36}
    keep = np.array([at[i['region']] for i in J['info']])[p]; co = r.copy(); co[:, 0] += keep; me.vertices.foreach_set('co', co.ravel()); me.update(); H.hide_render = True
    w = bpy.data.worlds.new('w'); s.world = w; w.light_settings.distance = .22; bpy.ops.object.select_all(action='DESELECT'); L.select_set(True); bpy.context.view_layer.objects.active = L; s.cycles.samples = max(SPP, 48)
    bpy.ops.object.bake(type='AO', margin=10)
else:
    me = H.data; n = len(me.vertices); tag = get(me, 'tag').astype(int); rest = get(me, 'rest', 3); part = get(me, 'part').astype(int); sheet = get(me, 'sheet', 3); reg = np.array([i['region'].rstrip('0123') for i in J['info']])[part]
    def put(name, v): a = me.attributes.new(name, 'FLOAT', 'POINT'); a.data.foreach_set('value', np.asarray(v, 'f4').ravel())
    T = lambda *k: np.isin(tag, [TAG.index(q) for q in k]).astype('f4')
    put('m_lac', T('body', 'skin', 'limb', 'horn', 'ink', 'tyre')); put('m_hair', T('hair')); put('m_bone', T('bone')); put('m_lea', T('leather')); put('m_tyre', T('tyre')); put('m_eye', T('eye')); put('m_hot', T('pearl', 'hot', 'mouth')); put('m_body', T('body')); put('m_ax', np.isin(reg, ['limb']).astype('f4'))
    # fish scales on the back and flanks, drawn as a height picture over the body's own sheet: each row as tall as the body is thick there
    SW, SH = 1024, 4096; v = np.linspace(0, 1, SH) * J['total'] / .965; keys = [[0, .175], [.25, .23], [.62, .375], [.92, .385], [1.35, .265], [1.6, .25], [2.0, .35], [2.25, .27], [2.7, .1], [7.2, .082], [8, .04]]; rr = np.interp(v, *zip(*keys)); K = 9; ph = np.cumsum(np.gradient(v) / (rr * math.pi / K * .80)); uu = np.linspace(0, 1, SW) * K; hgt = np.zeros((SH, SW), 'f4')
    for o in range(3):                                                    # nearer rows lie over the ones behind
        row = np.floor(ph) + 1 - o; f = ph - row + 1; cu = uu[None, :] - .5 * (row[:, None] % 2); cx = (cu - np.floor(cu)) - .5; fy = f[:, None]; d = np.sqrt((cx * 1.25) ** 2 + (np.clip(fy - .45, 0, 9) * 1.05) ** 2); inside = (d < .62) & (fy > -.1) & (fy < 1.2); z = np.where(inside, (.35 + .65 * np.clip(fy, 0, 1.1)) * (1 - .35 * np.abs(cx) * 2) - .9 * np.clip((d - .5) / .12, 0, 1) ** 2, -1); hgt = np.maximum(hgt, z * (o < 3))
    fade = np.clip(1 - (np.linspace(0, 1, SW) - .70) / .12, 0, 1); hgt *= fade[None, :]; si = bpy.data.images.new('scales', SW, SH, float_buffer=True); si.colorspace_settings.name = 'Non-Color'; px = np.ones((SH, SW, 4), 'f4'); px[..., :3] = hgt[..., None]; si.pixels.foreach_set(px.ravel())
    m = bpy.data.materials.new('H'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N = nt.nodes; LK = nt.links
    def nd(t, **k):
        x = N.new(t)
        for a, b in k.items(): setattr(x, a, b)
        return x
    def inp(x, i, v): LK.new(v, x.inputs[i]) if hasattr(v, 'links') or hasattr(v, 'is_output') else setattr(x.inputs[i], 'default_value', v)
    def M(op, a, b=0., c=0., cl=False):
        x = nd('ShaderNodeMath', operation=op, use_clamp=cl); inp(x, 0, a); inp(x, 1, b)
        if op in ('MULTIPLY_ADD', 'SMOOTH_MIN', 'WRAP'): inp(x, 2, c)
        return x.outputs[0]
    def VM(op, a, b=(0, 0, 0), sc=None):
        x = nd('ShaderNodeVectorMath', operation=op); inp(x, 0, a)
        if op != 'NORMALIZE' and sc is None: inp(x, 1, b)
        if sc is not None: inp(x, 3, sc)
        return x.outputs[1] if op in ('DOT_PRODUCT', 'LENGTH') else x.outputs[0]
    def mix(f, a, b): x = nd('ShaderNodeMix', data_type='RGBA'); inp(x, 0, f); inp(x, 6, a); inp(x, 7, b); return x.outputs[2]
    def ss(a, b, v): x = nd('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); inp(x, 0, v); inp(x, 1, a); inp(x, 2, b); return x.outputs[0]
    def att(n_): return nd('ShaderNodeAttribute', attribute_name=n_)
    def C(h): c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]; return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)
    f_ = lambda n_: att(n_).outputs['Fac']; rest_ = att('rest').outputs['Vector']; tint = att('tint').outputs['Color']
    lac, hair, bone_, lea, tyre, eye, hot, body, ax = [f_('m_' + k) for k in ('lac', 'hair', 'bone', 'lea', 'tyre', 'eye', 'hot', 'body', 'ax')]
    def noise(sc, det=4, v=rest_, ro=.55): x = nd('ShaderNodeTexNoise'); inp(x, 'Vector', v); inp(x, 'Scale', sc); inp(x, 'Detail', det); inp(x, 'Roughness', ro); return x
    # --- brush dabs: cells stretched along the limb or the body; each cell carries one tone and one tilt
    def dabs(size, long, warp):
        w = VM('ADD', rest_, VM('SCALE', VM('SUBTRACT', noise(1 / size * .5, 2).outputs['Color'], (.5, .5, .5)), sc=size * warp))
        a = VM('MULTIPLY', w, (1 / size, 1 / size, 1 / size / long)); b = VM('MULTIPLY', w, (1 / size, 1 / size / long, 1 / size)); x = nd('ShaderNodeMix', data_type='VECTOR'); inp(x, 0, ax); inp(x, 4, a); inp(x, 5, b); q = nd('ShaderNodeTexVoronoi', feature='F1'); inp(q, 'Vector', x.outputs[1]); inp(q, 'Scale', 1); return q.outputs['Color']
    d1 = dabs(.022, 3.2, 1.2); d2 = dabs(.009, 4, 1.4); sep = nd('ShaderNodeSeparateColor'); inp(sep, 0, d1); r1, g1, b1 = sep.outputs; sep2 = nd('ShaderNodeSeparateColor'); inp(sep2, 0, d2); r2, g2, b2 = sep2.outputs
    col = nd('ShaderNodeSeparateColor'); inp(col, 0, tint); bronze = M('MULTIPLY', M('MULTIPLY', ss(.09, .2, M('SUBTRACT', col.outputs[0], col.outputs[2])), M('SUBTRACT', 1, M('MAXIMUM', hot, lea))), ss(.02, .1, col.outputs[1])); bronze = M('MULTIPLY', bronze, M('SUBTRACT', 1, M('MAXIMUM', bone_, eye)))
    # --- relief
    def bump(h, dist, n0=None, st=1.): x = nd('ShaderNodeBump'); inp(x, 'Strength', st); inp(x, 'Distance', dist); inp(x, 'Height', h); (n0 is not None) and inp(x, 'Normal', n0); return x.outputs[0]
    bev = nd('ShaderNodeBevel', samples=6); inp(bev, 'Radius', .006); geo = nd('ShaderNodeNewGeometry')
    st = nd('ShaderNodeTexImage', image=si, extension='EXTEND'); inp(st, 0, att('sheet').outputs['Vector']); scale_h = M('MULTIPLY', st.outputs[0], body)
    vor = nd('ShaderNodeTexVoronoi', feature='SMOOTH_F1'); inp(vor, 'Vector', rest_); inp(vor, 'Scale', 48); ham = vor.outputs[0]; grain = noise(260, 3).outputs[0]; wr = noise(34, 5).outputs[0]
    strand = noise(1, 3, VM('MULTIPLY', rest_, (420, 420, 30))).outputs[0]; crack = noise(1, 4, VM('MULTIPLY', rest_, (150, 40, 26))).outputs[0]
    hh = M('ADD', M('MULTIPLY', scale_h, .0062), M('MULTIPLY', M('MULTIPLY', ham, bronze), .0035)); hh = M('ADD', hh, M('MULTIPLY', M('MULTIPLY', strand, hair), .0045)); hh = M('ADD', hh, M('MULTIPLY', M('MULTIPLY', crack, bone_), .0022)); hh = M('ADD', hh, M('MULTIPLY', M('MULTIPLY', wr, lea), .012)); hh = M('ADD', hh, M('MULTIPLY', grain, .00035)); hh = M('ADD', hh, M('MULTIPLY', M('MULTIPLY', wr, M('SUBTRACT', lac, body)), .0035))
    nrm = bump(hh, 1.0, bev.outputs[0]); tilt = M('SUBTRACT', 1, M('MAXIMUM', eye, hot)); amt = M('MULTIPLY', tilt, .20)
    nrm2 = VM('NORMALIZE', VM('ADD', nrm, VM('ADD', VM('SCALE', VM('SUBTRACT', d1, (.5, .5, .5)), sc=amt), VM('SCALE', VM('SUBTRACT', d2, (.5, .5, .5)), sc=M('MULTIPLY', amt, .55)))))
    # --- where it is worn, and where the dirt sits
    edge = M('SUBTRACT', 1, VM('DOT_PRODUCT', bev.outputs[0], geo.outputs['Normal'])); pt = geo.outputs['Pointiness']; hg = ss(.52, .60, M('ADD', pt, M('MULTIPLY', M('SUBTRACT', r2, .5), .05))); worn = M('MAXIMUM', ss(.01, .10, M('ADD', edge, M('MULTIPLY', M('SUBTRACT', g2, .5), .05))), hg); cav = ss(.49, .40, M('ADD', pt, M('MULTIPLY', M('SUBTRACT', b2, .5), .03))); worn = M('MULTIPLY', worn, ss(.34, .62, M('ADD', noise(7, 3).outputs[0], M('MULTIPLY', r1, .18))))
    ao = nd('ShaderNodeAmbientOcclusion', samples=4); inp(ao, 'Distance', .035); occ = ao.outputs[1]
    up = nd('ShaderNodeSeparateXYZ'); inp(up, 0, nrm2); top = ss(-.5, .95, M('ADD', up.outputs[1], M('MULTIPLY', M('SUBTRACT', r1, .5), .5)))
    if WHAT == 'color':
        # black lacquer over red lacquer: cold in the shade, violet on top, red where hands and stones have worn it through
        lq = mix(top, C('#0a090f'), C('#2c2936')); lq = mix(M('MULTIPLY', r1, .55), lq, C('#151a26')); lq = mix(M('MULTIPLY', ss(.72, .95, g1), .6), lq, C('#453a48')); lq = mix(M('MULTIPLY', ss(.25, .9, scale_h), .45), lq, C('#3c3643')); lq = mix(M('MULTIPLY', worn, M('SUBTRACT', 1, tyre)), lq, mix(r2, C('#8f1713'), C('#d8452a'))); lq = mix(M('MULTIPLY', cav, .8), lq, C('#07050c'))
        ty = mix(ss(.3, .9, r1), C('#121016'), C('#2a2630')); ty = mix(M('MULTIPLY', cav, .92), ty, C('#c07a33')); lq = mix(tyre, lq, ty)
        bz = mix(top, C('#7a4420'), C('#c98b46')); bz = mix(M('MULTIPLY', r1, .5), bz, C('#a35f2c')); bz = mix(ss(.78, .97, b1), bz, C('#5d6a5a')); bz = mix(M('MULTIPLY', worn, .9), bz, C('#ffdc97')); bz = mix(M('MULTIPLY', cav, .85), bz, C('#2a1213'))
        hr = mix(M('MULTIPLY', strand, top), C('#0b0912'), C('#4a4263')); hr = mix(M('MULTIPLY', ss(.60, .66, strand), .85), hr, C('#c08244')); hr = mix(M('MULTIPLY', ss(.70, .95, r1), .5), hr, C('#5f1420'))
        bn = mix(top, C('#b08c62'), C('#f7ead0')); bn = mix(M('MULTIPLY', r1, .4), bn, C('#e0bd88')); bn = mix(M('MULTIPLY', ss(.58, .68, crack), .7), bn, C('#6b4326'))
        le = mix(top, C('#2b0710'), C('#8e2420')); le = mix(M('MULTIPLY', r1, .5), le, C('#4c0d16')); le = mix(worn, le, C('#c8633c')); ho = mix(r1, tint, C('#ff5a1c')); ey = mix(M('MULTIPLY', r1, .35), C('#f5e6c8'), C('#d9a768'))
        c = mix(bronze, lq, bz); c = mix(hair, c, hr); c = mix(M('MULTIPLY', bone_, M('SUBTRACT', 1, 0)), c, bn); c = mix(lea, c, le); c = mix(hot, c, ho); c = mix(eye, c, ey); c = mix(M('MULTIPLY', M('SUBTRACT', 1, occ), .7), c, mix(bronze, C('#08060e'), C('#2a0d10'))); out = c
    elif WHAT == 'normal': out = VM('ADD', VM('SCALE', nrm2, sc=.5), (.5, .5, .5))
    else:                                                                 # r = small crevices, g = roughness, b = metal
        ro = M('ADD', .20, M('MULTIPLY', r1, .22)); ro = M('ADD', ro, M('MULTIPLY', worn, .25)); ro = M('ADD', ro, M('MULTIPLY', hair, .22)); ro = M('ADD', ro, M('MULTIPLY', tyre, .30)); ro = M('ADD', ro, M('MULTIPLY', lea, .25)); ro = M('ADD', ro, M('MULTIPLY', cav, .25)); ro = M('ADD', ro, M('MULTIPLY', M('SUBTRACT', r2, .5), .14)); ro = M('MULTIPLY', ro, M('SUBTRACT', 1, M('MULTIPLY', eye, .75)))
        mt = M('MAXIMUM', bronze, M('MULTIPLY', tyre, M('MULTIPLY', cav, .9))); mt = M('MULTIPLY', mt, M('SUBTRACT', 1, M('MULTIPLY', cav, M('MULTIPLY', bronze, .6)))); x = nd('ShaderNodeCombineColor'); inp(x, 0, M('MULTIPLY', occ, M('SUBTRACT', 1, M('MULTIPLY', cav, .4)))); inp(x, 1, M('ADD', ro, 0, cl=True)); inp(x, 2, M('ADD', mt, 0, cl=True)); out = x.outputs[0]
    em = nd('ShaderNodeEmission'); inp(em, 0, out); o = nd('ShaderNodeOutputMaterial'); LK.new(em.outputs[0], o.inputs[0]); me.materials.clear(); me.materials.append(m)
    bpy.ops.object.select_all(action='DESELECT'); H.select_set(True); L.select_set(True); bpy.context.view_layer.objects.active = L
    bpy.ops.object.bake(type='EMIT', use_selected_to_active=True, cage_extrusion=.02, max_ray_distance=.06, margin=10)
a = np.empty(SIZE * SIZE * 4, 'f4'); img.pixels.foreach_get(a); np.save(OUT + WHAT + '.npy', a.reshape(SIZE, SIZE, 4)[::-1, :, :3].astype('f2')); print('BAKED', WHAT, round(time.time() - T0, 1), 's', a.reshape(-1, 4)[:, :3].mean(0))
