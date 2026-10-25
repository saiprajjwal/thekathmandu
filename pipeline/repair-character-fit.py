"""Fit the excluded young-woman shirt on a disposable imported character.
Retains the original rig, weights, skins, and walk/idle clips; never edits the master.
"""
import bpy,sys,os,json,math
from mathutils import Vector
from mathutils.bvhtree import BVHTree
args=sys.argv[sys.argv.index('--')+1:];source,out,report,blend=args
if not bpy.app.background or bpy.data.filepath:raise RuntimeError('Use a disposable factory scene')
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=source)
rig=bpy.data.objects.get('f_young')
if not rig or rig.type!='ARMATURE':raise RuntimeError('Young-woman rig missing')
body=next(o for o in rig.children_recursive if o.type=='MESH' and 'female_generic' in o.name)
shirt=next(o for o in rig.children_recursive if o.type=='MESH' and 'joepal_crude_t-shirt_female' in o.name)
tracks=list(rig.animation_data.nla_tracks);walk=next(t for t in tracks if 'walk' in t.name)
for t in tracks:t.mute=True
rig.data.pose_position='REST';bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get();bvh=BVHTree.FromObject(body,dg)
convert=body.matrix_world.inverted()@shirt.matrix_world;inverse=convert.inverted();directions=[];moved=0
for v in shirt.data.vertices:
 p=convert@v.co;hit=bvh.find_nearest(p)
 if not hit[0]:directions.append(Vector((0,0,1)));continue
 q,n,_,d=hit;signed=(p-q).dot(n);directions.append((inverse.to_3x3()@n).normalized())
 if signed<.005 and d<.04:v.co=inverse@(p+n*(.005-signed));moved+=1
rig.data.pose_position='POSE';walk.mute=False
frames=[0,4,8,12,16,20,24,28,32]
def penetration():
 worst=[0.0]*len(shirt.data.vertices);counts=[]
 for frame in frames:
  bpy.context.scene.frame_set(frame);bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get();tree=BVHTree.FromObject(body,dg);evaluated=shirt.evaluated_get(dg);matrix=body.matrix_world.inverted()@shirt.matrix_world;count=0
  for i,v in enumerate(evaluated.data.vertices):
   p=matrix@v.co;q,n,_,distance=tree.find_nearest(p)
   if q is not None:
    depth=-(p-q).dot(n)
    if depth>.001 and distance<.04:count+=1;worst[i]=max(worst[i],depth)
  counts.append(count)
 return worst,counts
initial,initial_counts=penetration()
for attempt in range(2):
 for i,depth in enumerate(initial):
  if depth>.001:shirt.data.vertices[i].co+=directions[i]*min(.02,depth+.004)
 shirt.data.update();initial,counts=penetration()
rig.name='f_young_fixed'
for t in tracks:t.name='f_young_fixed_walk' if 'walk' in t.name else 'f_young_fixed_idle';t.mute=False
for image in bpy.data.images:
 if image.size[0]>1024 or image.size[1]>1024:
  factor=1024/max(image.size);image.scale(max(1,round(image.size[0]*factor)),max(1,round(image.size[1]*factor)))
for o in bpy.context.view_layer.objects:o.select_set(False)
rig.select_set(True)
for o in rig.children_recursive:
 if o.type=='MESH':o.select_set(True)
bpy.context.view_layer.objects.active=rig;bpy.context.scene.frame_set(0)
accepted=max(counts)/len(shirt.data.vertices)<.005 and max(initial)<.004
os.makedirs(os.path.dirname(report),exist_ok=True)
result={'restVerticesMoved':moved,'vertices':len(shirt.data.vertices),'sampleFrames':frames,'initialPenetratingVertices':initial_counts,'finalPenetratingVertices':counts,'maxRemainingDepthMetres':max(initial),'accepted':accepted}
with open(report,'w') as file:json.dump(result,file,indent=2)
if not accepted:raise RuntimeError('Fit acceptance failed: '+str(result))
bpy.ops.wm.save_as_mainfile(filepath=blend)
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',use_selection=True,use_active_scene=True,export_apply=True,export_animations=True,export_skins=True,export_animation_mode='NLA_TRACKS',export_force_sampling=True,export_frame_range=False,export_image_format='WEBP',export_image_quality=82,export_normals=True,export_cameras=False,export_lights=False,export_meshopt_compression_enable=True,export_meshopt_extension='EXT_meshopt_compression')
print('FIT_REVIEW',json.dumps(result))
