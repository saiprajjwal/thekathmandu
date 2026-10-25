"""Read-only extraction of modeled stair/bridge/courtyard top faces.
Blender -b master.blend --python this.py -- output.json. Never saves the master.
"""
import bpy,json,sys
wanted={'SWY_Stairs','PSP_Steps','PSP_RiverFront','PSP_Courtyard','PSP_Bridges'}
records=[]
for obj in bpy.context.scene.objects:
 if obj.name not in wanted or obj.type!='MESH' or obj.hide_render:continue
 triangles=[]
 for polygon in obj.data.polygons:
  vertices=[obj.matrix_world@obj.data.vertices[i].co for i in polygon.vertices]
  if polygon.normal.z<.98 or max(v.z for v in vertices)-min(v.z for v in vertices)>.001 or polygon.area<.0008:continue
  material=obj.data.materials[polygon.material_index]
  if not any(s in material.name for s in ['Stone','Paving','Pave','Whitewash']):continue
  for i in range(1,len(vertices)-1):triangles.append([round(v,6) for q in [vertices[0],vertices[i],vertices[i+1]] for v in [q.x,-q.y,q.z]])
 if triangles:records.append({'source':obj.name,'triangles':triangles})
with open(sys.argv[sys.argv.index('--')+1],'w') as file:json.dump({'schema':1,'basis':'Horizontal faces of the existing modeled stairs/courtyards, not a survey','surfaces':records},file,separators=(',',':'))
