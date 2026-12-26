import bpy, sys
bpy.ops.wm.open_mainfile(filepath='/home/claude/veh/vehicles2.blend')
V = bpy.data.materials.new('vehicle'); V.use_nodes = True
nt = V.node_tree; bsdf = nt.nodes['Principled BSDF']; ca = nt.nodes.new('ShaderNodeVertexColor'); ca.layer_name = 'Col'
nt.links.new(ca.outputs['Color'], bsdf.inputs['Base Color']); bsdf.inputs['Roughness'].default_value = .5; bsdf.inputs['Metallic'].default_value = .15
def lin2srgb(c):
    return c  # stored as linear float colour attribute; exporter writes linear COLOR_0
for o in [o for o in bpy.data.objects if o.type == 'MESH' and not o.name.startswith('Parked')]: o.select_set(False)
for o in [o for o in bpy.data.objects if o.type == 'MESH' and o.name.startswith('Parked')]:
    me = o.data
    cols = [tuple(m.diffuse_color) if m else (1,1,1,1) for m in me.materials]
    # brighten emissive lamps a little so they read as lights by day
    for i, m in enumerate(me.materials):
        if m and m.name in ('headlamp',): cols[i] = (1.6, 1.55, 1.4, 1)
        if m and m.name in ('taillamp',): cols[i] = (1.0, .06, .04, 1)
    attr = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
    for p in me.polygons:
        c = cols[p.material_index] if p.material_index < len(cols) else (1,1,1,1)
        for li in p.loop_indices: attr.data[li].color = c
    me.materials.clear(); me.materials.append(V)
    o.scale = (1/12, 1/12, 1/12)
    o.location = (0, 0, 0)
[o.select_set(o.name.startswith('Parked')) for o in bpy.data.objects]
bpy.ops.export_scene.gltf(filepath='/home/claude/veh/parked_raw.glb', use_selection=True, export_format='GLB', export_apply=True, export_attributes=True, export_vertex_color='MATERIAL' if bpy.app.version >= (4,2,0) else None, export_yup=True)
print('exported')
