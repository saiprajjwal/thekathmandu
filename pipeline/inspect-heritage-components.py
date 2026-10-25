"""Read-only connected-component inventory. Run in background; never saves the master."""
import bpy,json,sys
from mathutils import Vector
if not bpy.app.background:raise RuntimeError('Run in a disposable background process')
names=['PSP_WestGate','SWY_Temples','SWY_Stairs','PSP_Steps','PSP_Bridges','PSP_RiverFront','PSP_Shrines','SWY_Chaityas','PSP_Shivalayas']
result={}
for name in names:
 o=bpy.data.objects.get(name)
 if not o:continue
 pts=[o.matrix_world@Vector(c) for c in o.bound_box]
 result[name]={'bounds':[[min(p[i] for p in pts) for i in range(3)],[max(p[i] for p in pts) for i in range(3)]],'materials':[m.name if m else '' for m in o.data.materials],'verts':len(o.data.vertices)}
 # all disconnected original components, with bounds, for selective sculpture refinement
 edges={i:[] for i in range(len(o.data.vertices))}
 for e in o.data.edges:a,b=e.vertices;edges[a].append(b);edges[b].append(a)
 seen=set();parts=[]
 for v in o.data.vertices:
  if v.index in seen:continue
  todo=[v.index];seen.add(v.index);ids=[]
  while todo:
   i=todo.pop();ids.append(i)
   for j in edges[i]:
    if j not in seen:seen.add(j);todo.append(j)
  points=[o.matrix_world@o.data.vertices[i].co for i in ids];lo=[min(p[k] for p in points) for k in range(3)];hi=[max(p[k] for p in points) for k in range(3)]
  if len(ids)>10:
   idset=set(ids);faces=[f for f in o.data.polygons if f.vertices[0] in idset];mat=o.data.materials[faces[0].material_index].name if faces else ''
   parts.append({'ids':ids,'bounds':[lo,hi],'material':mat,'triangular':all(len(f.vertices)==3 for f in faces)})
 result[name]['parts']=parts
json.dump(result,open(sys.argv[sys.argv.index('--')+1],'w'))
print('HERITAGE',[(k,v['verts'],len(v['parts'])) for k,v in result.items()])
