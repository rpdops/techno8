import bpy, sys, os, json, math, numpy as np
from mathutils import Vector
OUT = os.getcwd() + '/tools/out/film/'; which = sys.argv[sys.argv.index('--') + 1]
bpy.ops.wm.open_mainfile(filepath=OUT + 'sculpt.blend'); J = json.load(open(OUT + 'sculpt.json')); s = bpy.context.scene
o = bpy.data.objects[which]; bpy.data.objects['LIGHT' if which == 'HIGH' else 'HIGH'].hide_render = True; me = o.data; n = len(me.vertices)
r = np.empty(n * 3, 'f4'); me.attributes['rest'].data.foreach_get('vector', r); r = r.reshape(-1, 3); p = np.empty(n, 'f4'); me.attributes['part'].data.foreach_get('value', p)
put = {'head': (0, 0, 0), 'body': (0, 0, .15), 'limb0': (1.6, .2, -.4), 'limb2': (2.3, .2, -.4), 'hand0': (1.6, -.8, -.3), 'hand2': (2.3, -.8, -.3), 'wheel': (-1.3, -.2, -.3)}
off = np.array([put[i['region']] for i in J['info']])[p.astype(int)]; co = r + off; me.vertices.foreach_set('co', co.ravel().astype('f4')); me.update()
m = bpy.data.materials.new('c'); m.use_nodes = True; b = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'); a = m.node_tree.nodes.new('ShaderNodeAttribute'); a.attribute_name = 'tint'; g = m.node_tree.nodes.new('ShaderNodeMix'); g.data_type = 'RGBA'; g.inputs[0].default_value = .5; g.inputs[6].default_value = (.5, .5, .5, 1); m.node_tree.links.new(a.outputs[0], g.inputs[7]); m.node_tree.links.new(g.outputs[2], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .4; me.materials.clear(); me.materials.append(m)
w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; next(x for x in w.node_tree.nodes if x.type == 'BACKGROUND').inputs[0].default_value = (.25, .28, .35, 1)
L = bpy.data.lights.new('l', 'AREA'); L.energy = 300; L.size = 2; lo = bpy.data.objects.new('l', L); s.collection.objects.link(lo); lo.location = (-3, 4, -4); lo.rotation_euler = (Vector((0, 0, 0)) - lo.location).to_track_quat('-Z', 'Y').to_euler()
s.render.engine = 'CYCLES'; s.cycles.samples = 24; s.cycles.use_denoising = True; c = bpy.data.cameras.new('c'); co_ = bpy.data.objects.new('c', c); s.collection.objects.link(co_); s.camera = co_; s.render.resolution_x = 900; s.render.resolution_y = 700
pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'METAL'; pr.get_devices(); [setattr(d, 'use', True) for d in pr.devices]; s.cycles.device = 'GPU'
def up(eye, at):                                                          # Y is up here
    z = (Vector(eye) - Vector(at)).normalized(); x = Vector((0, 1, 0)).cross(z).normalized(); y = z.cross(x); from mathutils import Matrix; return Matrix(((x[0], y[0], z[0], eye[0]), (x[1], y[1], z[1], eye[1]), (x[2], y[2], z[2], eye[2]), (0, 0, 0, 1)))
for k, (e, a, f) in {'face': ((-.9, .5, -3.2), (0, .1, -.3), 60), 'side': ((-3, .7, -.6), (0, .15, 0), 45), 'limbs': ((.6, .2, -3.5), (1.9, -.4, -.3), 45), 'wheel': ((-2.3, .3, -1.6), (-1.3, -.2, -.3), 50)}.items():
    co_.matrix_world = up(e, a); c.lens = f; s.render.filepath = OUT + f'clay_{k}.jpg'; s.render.image_settings.file_format = 'JPEG'; bpy.ops.render.render(write_still=True)
