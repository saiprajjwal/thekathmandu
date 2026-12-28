import bpy, math, sys
bpy.ops.wm.open_mainfile(filepath='/home/claude/veh/dharahara.blend')
sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.samples = 20; sc.cycles.device = 'CPU'
sc.render.resolution_x = 700; sc.render.resolution_y = 900
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.7, .8, .95, 1)
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 4; sun.rotation_euler = (math.radians(50), 0, math.radians(-40)); sc.collection.objects.link(sun)
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
v = sys.argv[-1]
bpy.data.objects['OldStump'].location = (24, 10, 0)
if v == 'a': cam.data.lens = 28; cam.location = (70, -75, 30); cam.rotation_euler = (math.radians(82), 0, math.radians(43))
else: cam.data.lens = 50; cam.location = (14, -18, 62); cam.rotation_euler = (math.radians(85), 0, math.radians(38))
sc.render.filepath = f'/home/claude/veh/dh_{v}.png'
bpy.ops.render.render(write_still=True)
