# Background preview render of the proof area from the film camera.
# Blender -b kathmandu_valley.blend --python render_hero.py -- out.png [cam x y z] [look x y z] [lens]
import bpy, sys, math
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]
out = a[0]
cam = Vector(tuple(map(float, a[1:4]))) if len(a) > 3 else Vector((3.015, 1.61, 0.30))
look = Vector(tuple(map(float, a[4:7]))) if len(a) > 6 else Vector((0.03, 1.93, 1.52))
lens = float(a[7]) if len(a) > 7 else 21.8
sc = bpy.context.scene
# only render what is near the camera
for o in sc.objects:
    if o.type in ('MESH', 'CURVE', 'FONT'):
        try:
            p = o.matrix_world.translation
            bb = [o.matrix_world @ Vector(c) for c in o.bound_box]
            cx = sum(v.x for v in bb) / 8; cy = sum(v.y for v in bb) / 8
            big = max(v.x for v in bb) - min(v.x for v in bb) > 40
            if not big and math.hypot(cx - cam.x, cy - cam.y) > 14:
                o.hide_render = True
        except Exception:
            pass
cd = bpy.data.cameras.new('HeroCam'); cd.lens = lens; cd.sensor_width = 36; cd.clip_start = 0.01; cd.clip_end = 2000
co = bpy.data.objects.new('HeroCam', cd); sc.collection.objects.link(co)
co.location = cam
co.rotation_euler = (look - cam).to_track_quat('-Z', 'Y').to_euler()
sc.camera = co
sc.render.engine = 'BLENDER_EEVEE' if 'BLENDER_EEVEE' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE_NEXT'
sc.render.resolution_x = 1280; sc.render.resolution_y = 720; sc.render.resolution_percentage = 100
try:
    sc.eevee.taa_render_samples = 16
except Exception:
    pass
sc.render.filepath = out
try:
    sc.render.image_settings.media_type = 'IMAGE'
except Exception:
    pass
sc.render.image_settings.file_format = 'JPEG'
bpy.ops.render.render(write_still=True)
print('RENDERDONE', out)
