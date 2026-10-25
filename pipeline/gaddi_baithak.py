"""Reference-informed Gaddi Baithak exterior. Generates independent review assets.
1 u=12m; existing OSM placement; proportions/details inferred from restoration
study and dated facade photographs. Does not modify the Kathmandu master.
Run Blender --background --factory-startup --python this.py -- output-directory
"""
import bpy, math, os, sys, json, bmesh
from mathutils import Vector
if bpy.data.filepath and os.path.basename(bpy.data.filepath)!='gaddi-baithak.blend':
 raise RuntimeError('Run this generator with --factory-startup; never in the Kathmandu master scene.')
OUT=sys.argv[sys.argv.index('--')+1];os.makedirs(OUT,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
ANGLE=math.atan2(-1.925+1.072,6.859-3.151);CX,CY=5.137,-.98
verts=[];faces=[];indices=[];smooth=[]
COLORS=[('GB_LimePlaster',(.79,.77,.71),.9,0),('GB_Trim',(.9,.88,.82),.82,0),('GB_Recess',(.047,.062,.067),.48,0),('GB_WindowFrame',(.19,.22,.21),.62,0),('GB_RoofMetal',(.24,.28,.29),.7,.25),('GB_StoneBase',(.49,.47,.41),.94,0),('GB_DarkIron',(.045,.052,.05),.63,.45)]
def point(p):
 x,y,z=p;return (CX+x*math.cos(ANGLE)-y*math.sin(ANGLE),CY+x*math.sin(ANGLE)+y*math.cos(ANGLE),z)
def poly(points,material=0,rounded=False):
 start=len(verts);verts.extend(point(p) for p in points);faces.append(tuple(range(start,start+len(points))));indices.append(material);smooth.append(rounded)
def box(x,y,z,w,d,h,m=0):
 p=[(x+a*w/2,y+b*d/2,z+c*h/2) for a,b,c in [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]]
 for f in [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]:poly([p[i] for i in f],m)
def lathe(x,y,z,rings,m=1,segments=24,flute=0):
 for j in range(len(rings)-1):
  za,ra=rings[j];zb,rb=rings[j+1]
  for i in range(segments):
   a=i/segments*math.tau;b=(i+1)/segments*math.tau
   def q(t,zz,r):
    rr=r*(1-flute*(.5+.5*math.cos(t*12)));return(x+math.cos(t)*rr,y+math.sin(t)*rr,z+zz)
   poly([q(a,za,ra),q(b,za,ra),q(b,zb,rb),q(a,zb,rb)],m,True)
def arch(x,y,z,w,h,m=2,side=False):
 r=w/2;pts=[(x-r,y,z),(x+r,y,z),(x+r,y,z+h-r)]
 pts += [(x+math.cos(a)*r,y,z+h-r+math.sin(a)*r) for a in [i/16*math.pi for i in range(1,17)]]
 if side:pts=[(-1.658,p[0],p[2]) for p in pts]
 poly(pts,m)
 # Raised archivolt with distinct intrados, not a painted rectangle.
 for i in range(16):
  a=i/16*math.pi;b=(i+1)/16*math.pi
  ps=[(x+math.cos(t)*rr,y-.009,z+h-r+math.sin(t)*rr) for t,rr in [(a,r),(b,r),(b,r+.018),(a,r+.018)]]
  if side:ps=[(-1.675,p[0],p[2]) for p in ps]
  poly(ps,1)
 if not side:
  for sign in [-1,1]:box(x+sign*(r+.009),y-.01,z+(h-r)/2,.018,.028,h-r,1)
  box(x,y-.012,z-.012,w+.055,.04,.025,1)
  for dx in [-w/6,w/6]:box(x+dx,y-.015,z+(h-r)/2,.008,.012,h-r,3)
  for zz in [z+.12,z+.26]:box(x,y-.016,zz,w,.012,.008,3)
def column(x,y,z,height=.79):
 box(x,y,z+.023,.13,.13,.046,1)
 lathe(x,y,z,[(.045,.06),(.055,.061),(.065,.05),(.076,.046),(.09,.044),(.10,.039),(height-.10,.032),(height-.075,.04),(height-.06,.053),(height-.04,.057)],1,48,.035)
 box(x,y,z+height-.022,.135,.135,.044,1)
 # Capital volutes and small stylized acanthus lobes.
 for sign in [-1,1]:
  lathe(x+sign*.043,y,z+height-.075,[(0,.019),(.013,.025),(.028,.018),(.038,.006)],1,12)
 for a in range(8):
  theta=a/8*math.tau;lathe(x+math.cos(theta)*.039,y+math.sin(theta)*.039,z+height-.115,[(0,.008),(.018,.015),(.038,.005)],1,8)
# Rectangular double-height hall, basement and raised loggia.
L,D=3.80,1.40
box(0,0,.165,L,D,.33)
box(.125,.17,.79,L-.25,.98,.91)
# Basement rustication courses and plinth.
for z,w,d,h in [(.035,L+.09,D+.08,.07),(.29,L+.06,D+.06,.025),(.34,L+.10,D+.10,.055)]:box(0,0,z,w,d,h,1)
for z in [.095,.16,.225]:
 box(0,-.708,z,L,.012,.008,5);box(-1.908,0,z,.012,D,.008,5)
# Six pairs of monumental columns on the south face.
for x in [-1.52,-.912,-.304,.304,.912,1.52]:
 for dx in [-.065,.065]:column(x+dx,-.65,.35,.79)
# Return colonnade on west facade.
for y in [-.29,.18,.55]:column(-1.84,y,.35,.79)
for x in [-1.52,-.912,-.304,.304,.912,1.52]:arch(x,-.332,.43,.25,.65)
for y in [-.28,.21]:arch(y,0,.43,.25,.65,side=True)
# Corner piers, layered entablature, dentils and parapet.
for x in [-1.85,1.85]:
 box(x,-.59,.755,.15,.25,.81,1)
 for z in [.48,.63,.78,.93,1.08]:box(x,-.725,z,.15,.012,.006,5)
for z,w,d,h in [(1.15,L+.08,D+.08,.045),(1.19,L+.15,D+.15,.035),(1.235,L+.08,D+.08,.055),(1.28,L+.18,D+.18,.035),(1.345,L+.03,D+.03,.095),(1.40,L+.13,D+.13,.035)]:box(0,0,z,w,d,h,1)
for i in range(58):box(-1.86+i*3.72/57,-.754,1.252,.027,.055,.028,1)
for i in range(20):box(-1.975,-.65+i*1.30/19,1.252,.055,.027,.028,1)
# Parapet piers and sculpted finials above the paired-column bays.
for x in [-1.8,-1.2,-.6,0,.6,1.2,1.8]:
 box(x,-.66,1.43,.11,.13,.045,1)
 lathe(x,-.66,1.45,[(0,.033),(.018,.022),(.04,.028),(.065,.014),(.085,.004)],1,16)
# Restrained roof with seams behind the parapet.
for sign in [-1,1]:poly([(-1.80,sign*.60,1.375),(1.80,sign*.60,1.375),(1.80,0,1.52),(-1.80,0,1.52)],4)
for i in range(38):
 x=-1.78+i*3.56/37
 for sign in [-1,1]:poly([(x-.003,sign*.59,1.38),(x+.003,sign*.59,1.38),(x+.003,0,1.525),(x-.003,0,1.525)],4)
# Basement openings with frames.
for x in [-1.48,-.88,-.28,.32,.92,1.52]:
 box(x,-.715,.17,.115,.02,.16,2)
 for dx in [-.063,.063]:box(x+dx,-.73,.17,.012,.025,.185,1)
 box(x,-.73,.258,.15,.026,.016,1)
# White annex follows the existing northern wing, not a new invented city block.
annex=[(3.43,.37),(3.56,.345),(3.842,1.85),(4.403,1.746),(4.071,.033)]
def uv(x,y):
 dx,dy=x-CX,y-CY;return(dx*math.cos(ANGLE)+dy*math.sin(ANGLE),-dx*math.sin(ANGLE)+dy*math.cos(ANGLE))
pts=[uv(*p) for p in annex]
for i,a in enumerate(pts):
 b=pts[(i+1)%len(pts)]
 poly([(a[0],a[1],0),(b[0],b[1],0),(b[0],b[1],1.15),(a[0],a[1],1.15)],0)
poly([(x,y,1.16) for x,y in pts],4)
for i,a in enumerate(pts):
 b=pts[(i+1)%len(pts)];length=math.dist(a,b);n=max(1,int(length/.3))
 for j in range(n):
  t=(j+.5)/n;x=a[0]+(b[0]-a[0])*t;y=a[1]+(b[1]-a[1])*t
  # Flat window recesses, kept below the main hall's architectural hierarchy.
  nx,ny=(b[1]-a[1])/length*.006,-(b[0]-a[0])/length*.006
  for z in [.27,.72]:
   w=min(.10,length/n*.5);ux,uy=(b[0]-a[0])/length*w/2,(b[1]-a[1])/length*w/2
   poly([(x-ux+nx,y-uy+ny,z-.10),(x+ux+nx,y+uy+ny,z-.10),(x+ux+nx,y+uy+ny,z+.10),(x-ux+nx,y-uy+ny,z+.10)],2)
mesh=bpy.data.meshes.new('GaddiBaithak_ReferenceExterior');mesh.from_pydata(verts,[],faces);mesh.update()
for name,color,rough,metal in COLORS:
 mat=bpy.data.materials.new(name);mat.diffuse_color=(*color,1);mat.use_nodes=True;bsdf=mat.node_tree.nodes.get('Principled BSDF');bsdf.inputs['Base Color'].default_value=(*color,1);bsdf.inputs['Roughness'].default_value=rough;bsdf.inputs['Metallic'].default_value=metal;mesh.materials.append(mat)
for p,index,rounded in zip(mesh.polygons,indices,smooth):
 p.material_index=index;p.use_smooth=rounded
bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free()
obj=bpy.data.objects.new('GaddiBaithak_ReferenceExterior',mesh);bpy.context.scene.collection.objects.link(obj);obj['source_id']='gaddi-baithak-exterior-2026-10-25';obj['reference_status']='reference-informed; unsurveyed';obj.select_set(True);bpy.context.view_layer.objects.active=obj
# Masonry remains flat shaded; lathed shafts, capitals and finials use smooth normals.
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT,'gaddi-baithak.blend'))
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT,'gaddi-baithak.glb'),export_format='GLB',use_selection=True,export_yup=True,export_extras=True,export_animations=False,export_cameras=False,export_lights=False)
report={'name':obj.name,'vertices':len(mesh.vertices),'triangles':sum(len(p.vertices)-2 for p in mesh.polygons),'materials':len(mesh.materials),'bounds_blender':[[min(v.co[i] for v in mesh.vertices) for i in range(3)],[max(v.co[i] for v in mesh.vertices) for i in range(3)]],'sources':['https://seaocc.starchapter.com/images/downloads/gb_paper_1.pdf','https://www.miyamotorelief.org/heritage-restoration/','https://www.enr.com/ext/resources/Issues/National_Issues/2024/15-April/AOE/gaddi-baithak-front-v1.jpg'],'surveyed':False}
json.dump(report,open(os.path.join(OUT,'gaddi-baithak-review.json'),'w'),indent=2);print(json.dumps(report))
