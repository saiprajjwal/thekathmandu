"""Export a review GLB from a disposable background master, never save the master.
Blender -b master.blend --python this.py -- review-output-directory
Uses Blender 5.2's bundled EXT meshopt exporter and WebP encoder.
"""
import bpy, sys, os, json, struct, hashlib, math
from mathutils import Vector, Matrix
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from heritage_overrides import apply_export_rules, exclude_from_export

if not bpy.app.background:
    raise RuntimeError('Run only in a disposable background Blender process')
out=sys.argv[sys.argv.index('--')+1];os.makedirs(out,exist_ok=True)
root=bpy.data.objects.get('PSP_Main')
if not root:raise RuntimeError('Pashupatinath source hierarchy missing')
main=[o for o in [root]+list(root.children_recursive) if o.type=='MESH' and not o.hide_render and not exclude_from_export(o) and o.visible_get()]
orn=bpy.data.objects.get('PSP_MainOrn')
if orn:main.append(orn)
def bounds(obj):
    points=[obj.matrix_world@Vector(c) for c in obj.bound_box]
    return [[min(p[i] for p in points) for i in range(3)],[max(p[i] for p in points) for i in range(3)]]
def step_faces():
    return {o.name:[[[float(v) for v in o.matrix_world@o.data.vertices[i].co] for i in p.vertices]
                    for p in o.data.polygons if p.normal.z>.9]
            for o in main if o.name.startswith('PSP_Main_Step')}
before={o.name:bounds(o) for o in main};steps_before=step_faces()
rules=apply_export_rules()
after={o.name:bounds(o) for o in main};steps_after=step_faces()
objects=[o for o in bpy.context.scene.objects if o.type=='MESH' and o.get('hero')=='pashupatinath'
         and not exclude_from_export(o) and not o.hide_render and o.visible_get()]
if not objects:raise RuntimeError('No visible Pashupati hero objects')
sources=[{'name':o.name,'source_id':o.get('source_id',o.name),'boundsBlender':bounds(o),
          'triangles':sum(len(p.vertices)-2 for p in o.data.polygons)} for o in objects]
images={node.image for o in objects for m in o.data.materials if m and m.use_nodes
        for node in m.node_tree.nodes if node.type=='TEX_IMAGE' and node.image}
for image in images:
    w,h=image.size
    limit=512 if any(k in image.name.lower() for k in ('nor_gl','rough','metallic')) else 1024
    if max(w,h)>limit:
        ratio=limit/max(w,h);image.scale(max(1,round(w*ratio)),max(1,round(h*ratio)))
# Batch nearby static source meshes so distant parts can still be frustum culled.
buckets={}
for obj in objects:
    lo,hi=bounds(obj);key=(math.floor((lo[0]+hi[0])/32),math.floor((lo[1]+hi[1])/32))
    buckets.setdefault(key,[]).append(obj)
joined_objects=[]
for key,parts in sorted(buckets.items()):
    for obj in bpy.context.view_layer.objects:obj.select_set(False)
    name='Pashupati_ReferenceHeight_'+str(key[0])+'_'+str(key[1])
    mesh=bpy.data.meshes.new(name);joined=bpy.data.objects.new(name,mesh)
    bpy.context.scene.collection.objects.link(joined);joined.select_set(True)
    for obj in parts:obj.select_set(True)
    bpy.context.view_layer.objects.active=joined;bpy.ops.object.join()
    lo,hi=bounds(joined);origin=Vector([(lo[i]+hi[i])/2 for i in range(3)])
    joined.data.transform(Matrix.Translation(-origin));joined.location=origin
    joined_objects.append(joined)
for obj in bpy.context.view_layer.objects:obj.select_set(False)
container=bpy.data.objects.new('Pashupati_ReferenceHeight_Web',None);bpy.context.scene.collection.objects.link(container)
container['source_id']='pashupati-reference-height-20261025';container['reference_status']='Published approximate height; unsurveyed footprint/details';container.select_set(True)
for joined in joined_objects:joined.parent=container;joined.select_set(True)
bpy.context.view_layer.objects.active=joined_objects[0]
path=os.path.join(out,'hero-pashupatinath.glb')
# Blender 5.2 defaults to a 12-bit exponential position filter. With large
# world coordinates that can round carved details by more than a metre.
# Local batch origins plus a 20-bit position filter keep sub-centimetre detail.
from io_scene_gltf2.io.exp import meshopt
original_encode_attribute=meshopt.MeshoptEncoder.encode_attribute
def encode_attribute_with_position_precision(name,data,stride,settings):
    previous=meshopt.EXP_FILTER_BITS
    if name in ('POSITION','SK_POSITION'):meshopt.EXP_FILTER_BITS=20
    try:return original_encode_attribute(name,data,stride,settings)
    finally:meshopt.EXP_FILTER_BITS=previous
meshopt.MeshoptEncoder.encode_attribute=staticmethod(encode_attribute_with_position_precision)
bpy.ops.export_scene.gltf(filepath=path,export_format='GLB',use_selection=True,use_active_scene=True,export_apply=True,
    export_extras=True,export_yup=True,export_normals=True,export_animations=False,
    export_cameras=False,export_lights=False,export_image_format='WEBP',export_image_quality=82,
    export_meshopt_compression_enable=True,export_meshopt_extension='EXT_meshopt_compression')
raw=open(path,'rb').read();size=struct.unpack_from('<I',raw,12)[0];document=json.loads(raw[20:20+size])
if len(document.get('scenes',[]))!=1 or any(not n.get('name','').startswith('Pashupati_ReferenceHeight_') for n in document['nodes']):
    raise RuntimeError('Foreign scene objects leaked into the isolated hero export')
report={'glbSha256':hashlib.sha256(raw).hexdigest(),'rules':rules,'sourceMaster':bpy.data.filepath,'glbBytes':os.path.getsize(path),
        'objects':sources,'mainBefore':before,'mainAfter':after,'stepTopFacesBefore':steps_before,'stepTopFacesAfter':steps_after,
        'units':'1 world unit = 12 metres','surveyed':False,
        'toolchain':{'blender':bpy.app.version_string,'compression':'bundled EXT meshopt; local batch origins; 20-bit position filter','textures':'WebP 82; color 1024 px, normal/roughness 512 px','geometryBatches':len(joined_objects)}}
json.dump(report,open(os.path.join(out,'pashupati-height-review.json'),'w'),indent=2)
print(json.dumps({'rules':rules,'objects':len(sources),'bytes':report['glbBytes']}),flush=True)
