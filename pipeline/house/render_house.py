import bpy, math
bpy.ops.wm.open_mainfile(filepath='/home/claude/veh/house.blend')
sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.device = 'CPU'
sc.render.resolution_x = 900; sc.render.resolution_y = 700
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.7, .8, .95, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1.0
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 4; sun.rotation_euler = (math.radians(50), 0, math.radians(-40)); sc.collection.objects.link(sun)
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.lens = 14
import sys
v = sys.argv[-1] if sys.argv[-1] in ('a','b') else 'a'
if v == 'a': cam.location = (11.5, -5.5, 1.6); cam.rotation_euler = (math.radians(98), 0, math.radians(68))
else: cam.location = (4.5, -6.5, 1.6); cam.rotation_euler = (math.radians(105), 0, math.radians(0))
g = bpy.data.objects.new('ground', bpy.data.meshes.new('g')); 
import bmesh
bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=30); bm.to_mesh(g.data); sc.collection.objects.link(g)
sc.render.filepath = f'/home/claude/veh/house_{v}.png'
bpy.ops.render.render(write_still=True)
