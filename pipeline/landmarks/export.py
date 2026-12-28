# Bake each material's colour into a vertex-colour attribute, keep two materials (matte, gilt metal), scale to
# world units (1 = 12 m) and export as GLB. Usage: python export.py <blend> <out.glb> <object> [<object> ...]
import bpy, sys
blend, out, names = sys.argv[1], sys.argv[2], sys.argv[3:]
bpy.ops.wm.open_mainfile(filepath=blend)
def vmat(name, rough, metal):
    V = bpy.data.materials.new(name); V.use_nodes = True
    nt = V.node_tree; b = nt.nodes['Principled BSDF']; ca = nt.nodes.new('ShaderNodeVertexColor'); ca.layer_name = 'Col'
    nt.links.new(ca.outputs['Color'], b.inputs['Base Color']); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    return V
M, G = vmat('lm', .82, 0), vmat('lm_gold', .35, .85)
bpy.ops.object.select_all(action='DESELECT')
for n in names:
    o = bpy.data.objects[n]; me = o.data
    cols = [(tuple(m.diffuse_color), m.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value > .5) if m else ((1, 1, 1, 1), False) for m in me.materials]
    attr = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
    for p in me.polygons:
        c, g = cols[p.material_index]
        for li in p.loop_indices: attr.data[li].color = c
    gold = [cols[p.material_index][1] for p in me.polygons]
    me.materials.clear(); me.materials.append(M); me.materials.append(G)
    for p, g in zip(me.polygons, gold): p.material_index = 1 if g else 0
    o.scale = (1 / 12,) * 3; o.select_set(True); bpy.context.view_layer.objects.active = o
bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_vertex_color='MATERIAL', export_yup=True)
