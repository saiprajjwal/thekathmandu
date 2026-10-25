"""Standalone recumbent Nandi study: remesh smooth anatomy, preserve source footprint.
Run with factory-startup in background Blender; never opens or saves the master.
Input geometry comes from nandi-shape.mjs. Dimensions are inherited, not surveyed.
"""
import bpy,json,sys,os
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:];data=json.load(open(args[0]));out=args[1];source=args[2]
if not bpy.app.background or bpy.data.filepath:raise RuntimeError('Use a fresh disposable background scene')
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
positions=data['positions'];colors=data['colors'];buckets={'body':[],'eyes':[]}
for i in range(0,len(positions),9):
 color=colors[i:i+3];kind='eyes' if color[0]<.2 else 'body';buckets[kind].append(i)
for kind,offsets in buckets.items():
 vertices=[];faces=[]
 for offset in offsets:
  start=len(vertices)
  for j in range(3):
   x,y,z=positions[offset+j*3:offset+j*3+3];vertices.append((x,-z,y))
  faces.append((start,start+1,start+2))
 mesh=bpy.data.meshes.new('Nandi_'+kind);mesh.from_pydata(vertices,[],faces);mesh.update();obj=bpy.data.objects.new('Nandi_'+kind,mesh);bpy.context.collection.objects.link(obj)
 material=bpy.data.materials.new('Nandi_'+('Brass' if kind=='body' else 'InlaidEyes'));material.diffuse_color=(.40,.25,.065,1) if kind=='body' else (.06,.04,.022,1);material.use_nodes=True;bs=material.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=material.diffuse_color;bs.inputs['Metallic'].default_value=.72 if kind=='body' else .35;bs.inputs['Roughness'].default_value=.59 if kind=='body' else .48;mesh.materials.append(material)
 bpy.ops.object.select_all(action='DESELECT');obj.select_set(True);bpy.context.view_layer.objects.active=obj
 if kind=='body':
  weld=obj.modifiers.new('Continuous cast sculpture','REMESH');weld.mode='VOXEL';weld.voxel_size=.0018;weld.use_smooth_shade=True;bpy.ops.object.modifier_apply(modifier=weld.name)
  smooth=obj.modifiers.new('Soft anatomical transitions','SMOOTH');smooth.factor=.8;smooth.iterations=12;bpy.ops.object.modifier_apply(modifier=smooth.name)
 if kind=='body':
  decimate=obj.modifiers.new('Web sculpture topology','DECIMATE');decimate.ratio=.45;bpy.ops.object.modifier_apply(modifier=decimate.name)
 for polygon in obj.data.polygons:polygon.use_smooth=True
 obj['source']='Inferred recumbent bull refinement from existing PSP_Nandi footprint; NTB main-temple-complex';obj['dimensionSurveyed']=False
bpy.ops.object.select_all(action='SELECT')
os.makedirs(os.path.dirname(out),exist_ok=True);os.makedirs(os.path.dirname(source),exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=source)
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',use_selection=True,use_active_scene=True,export_yup=True,export_normals=True,export_animations=False,export_extras=True,export_cameras=False,export_lights=False,export_meshopt_compression_enable=True,export_meshopt_extension='EXT_meshopt_compression')
print('NANDI_DETAIL',os.path.getsize(out))
