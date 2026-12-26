import bpy
bpy.ops.wm.open_mainfile(filepath='/home/claude/veh/street.blend')
V = bpy.data.materials.new('street'); V.use_nodes = True
nt = V.node_tree; bsdf = nt.nodes['Principled BSDF']; ca = nt.nodes.new('ShaderNodeVertexColor'); ca.layer_name = 'Col'
nt.links.new(ca.outputs['Color'], bsdf.inputs['Base Color']); bsdf.inputs['Roughness'].default_value = .85
for o in [o for o in bpy.data.objects if o.type == 'MESH']:
    me = o.data; cols = [tuple(m.diffuse_color) if m else (1, 1, 1, 1) for m in me.materials]
    attr = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
    for p in me.polygons:
        for li in p.loop_indices: attr.data[li].color = cols[p.material_index]
    me.materials.clear(); me.materials.append(V)
    o.scale = (1 / 12,) * 3; o.select_set(True); bpy.context.view_layer.objects.active = o
bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
bpy.ops.export_scene.gltf(filepath='/home/claude/veh/street_raw.glb', export_format='GLB', use_selection=True, export_vertex_color='MATERIAL', export_yup=True)
print('exported')
