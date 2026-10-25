"""
Kathmandu Valley — web export pipeline (runs in a *background* Blender on a COPY of the master).

  Blender -b kathmandu_web_source.blend --python blender_export.py -- <out_dir> <zones.json> <job> [zone_id]

jobs:
  zone <zone_id>   export one geographic zone: <zone_id>.glb with nodes "<category>_r<i>c<j>"
                   (objects tagged with a "hero" property are left out: they ship in their hero file)
  hero <hero_id>   export the objects tagged hero=<hero_id> as they are (PBR materials, UVs, textures)
                   -> hero-<hero_id>.glb, for the realism pass
  terrain          export the valley terrain (decimated) -> valley-terrain.glb
  vehicles         export vehicle meshes (one node each, at origin) -> vehicles.glb
  data             export routes / sites / materials -> world-data.json

The master scene is never opened or saved by this script.
Coordinates stay in Blender units (1 u = 12 m); glTF export converts Z-up -> Y-up.
"""
import bpy, bmesh, sys, os, json, math, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from heritage_overrides import apply_export_rules, exclude_from_export
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:]
OUT, ZCFG, JOB = argv[0], argv[1], argv[2]
ZONE_ID = argv[3] if len(argv) > 3 else None
os.makedirs(OUT, exist_ok=True)
CFG = json.load(open(ZCFG))
O = CFG["origin"]
T0 = time.time()
EXPORT_RULE_REPORT = apply_export_rules()
print("[heritage-rules]", json.dumps(EXPORT_RULE_REPORT), flush=True)


def log(*a):
    print(f"[web-export {time.time()-T0:6.1f}s]", *a, flush=True)


def geo(lat, lon):
    return ((lon - O["lon"]) * 98560 / 12, (lat - O["lat"]) * 110900 / 12 + O["y_offset"])


# ---------------------------------------------------------------- materials
def mat_info(m):
    col, rough, metal, emis, facade = (0.7, 0.7, 0.7), 0.85, 0.0, None, False
    if m is None:
        return dict(color=col, rough=rough, metal=metal, emissive=None, facade=False)
    if m.use_nodes and m.node_tree:
        nt = m.node_tree
        facade = "WinDetail" in nt.nodes
        p = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        rgb = nt.nodes.get("Color")
        if rgb is not None and rgb.type == 'RGB':
            col = tuple(rgb.outputs[0].default_value[:3])
        elif p is not None:
            bc = p.inputs["Base Color"]
            if bc.is_linked:
                fn = bc.links[0].from_node
                if fn.type == 'RGB':
                    col = tuple(fn.outputs[0].default_value[:3])
                else:
                    col = tuple(m.diffuse_color[:3]) if tuple(m.diffuse_color[:3]) != (0.8, 0.8, 0.8) else tuple(bc.default_value[:3])
            else:
                col = tuple(bc.default_value[:3])
        if p is not None:
            if not p.inputs["Roughness"].is_linked:
                rough = p.inputs["Roughness"].default_value
            metal = p.inputs["Metallic"].default_value if not p.inputs["Metallic"].is_linked else 0.0
            es = p.inputs["Emission Strength"]
            ec = p.inputs["Emission Color"]
            if not es.is_linked and es.default_value > 0 and sum(ec.default_value[:3]) > 0:
                emis = (tuple(ec.default_value[:3]), es.default_value)
    else:
        col = tuple(m.diffuse_color[:3])
    return dict(color=[round(c, 4) for c in col], rough=round(rough, 3), metal=round(metal, 3),
                emissive=[[round(c, 4) for c in emis[0]], round(emis[1], 3)] if emis else None, facade=facade)


_simple = {}


def simple_mat(m):
    key = m.name if m else "_none"
    if key in _simple:
        return _simple[key]
    info = mat_info(m)
    s = bpy.data.materials.new("W_" + key)
    s.use_nodes = True
    p = s.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value = (*info["color"], 1)
    p.inputs["Roughness"].default_value = info["rough"]
    p.inputs["Metallic"].default_value = info["metal"]
    if info["emissive"]:
        p.inputs["Emission Color"].default_value = (*info["emissive"][0], 1)
        p.inputs["Emission Strength"].default_value = min(info["emissive"][1], 4)
    s["src"] = key
    s["facade"] = int(info["facade"])
    _simple[key] = s
    return s


# ---------------------------------------------------------------- helpers
def top_collection_map():
    cat_of = {}
    for cat, names in CFG["categories"].items():
        for n in names:
            cat_of[n] = cat
    obj_cat = {}
    unknown = set()
    for top in bpy.context.scene.collection.children:
        cat = cat_of.get(top.name)
        if cat is None:
            unknown.add(top.name)
            cat = "detail"
        for o in top.all_objects:
            obj_cat.setdefault(o.name, cat)
    if unknown:
        log("collections without category (defaulting to detail):", sorted(unknown))
    return obj_cat


def is_hidden(o):
    if exclude_from_export(o):
        return True
    try:
        return o.hide_get() or o.hide_render or not o.visible_get()
    except Exception:
        return o.hide_render


def bm_to_object(name, bm, mats):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    for m in mats:
        me.materials.append(m)
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def decimate(ob, ratio):
    if ratio >= 0.999:
        return
    md = ob.modifiers.new("dec", 'DECIMATE')
    md.ratio = max(ratio, 0.05)
    md.use_collapse_triangulate = True
    dg = bpy.context.evaluated_depsgraph_get()
    ev = ob.evaluated_get(dg)
    me = bpy.data.meshes.new_from_object(ev)
    old = ob.data
    ob.modifiers.clear()
    ob.data = me
    bpy.data.meshes.remove(old)


def tri_count(me):
    return sum(len(p.vertices) - 2 for p in me.polygons)


def export_glb(objs, path):
    for ob in bpy.context.view_layer.objects:
        ob.select_set(False)
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, use_active_scene=True, export_apply=True,
                              export_extras=True, export_yup=True, export_materials='EXPORT',
                              export_animations=False, export_cameras=False, export_lights=False,
                              export_normals=True)
    report = {"rule_version": EXPORT_RULE_REPORT["rule_version"], "metres_per_unit": 12,
              "objects": [{"name": obj.name, "source_id": obj.get("source_id", obj.name),
                           "triangles": tri_count(obj.data) if obj.type == 'MESH' else None}
                          for obj in objs]}
    with open(path + ".sources.json", "w") as handle:
        json.dump(report, handle, indent=2)
    log("wrote", path, f"{os.path.getsize(path)/1e6:.2f} MB")


# ---------------------------------------------------------------- jobs
def job_zone(zid):
    z = next(z for z in CFG["zones"] if z["id"] == zid)
    la0, lo0, la1, lo1 = z["bbox"]
    x0, y0 = geo(la0, lo0)
    x1, y1 = geo(la1, lo1)
    G = z.get("grid", 2)
    log("zone", zid, "bbox local", round(x0, 1), round(y0, 1), round(x1, 1), round(y1, 1))
    obj_cat = top_collection_map()
    skip_cats = set(CFG["categories"]["_skip"])
    skip_names = set(CFG.get("skip_objects", []))
    skip_objs = set()
    for top in bpy.context.scene.collection.children:
        if top.name in skip_cats:
            skip_objs.update(o.name for o in top.all_objects)

    cats = {}   # cat -> (bm, [mats], {matname:idx})
    dg = bpy.context.evaluated_depsgraph_get()
    n_inst = 0
    for inst in dg.object_instances:
        ev = inst.object
        if ev.type not in ('MESH', 'CURVE', 'FONT', 'SURFACE', 'META'):
            continue
        orig = (inst.parent.original if inst.is_instance and inst.parent else ev.original)
        if orig.name in skip_objs or orig.name in skip_names or any(k in orig.name for k in ("Atmos", "Backdrop", "Sky")):
            continue
        if orig.get("hero"):
            continue
        if is_hidden(orig):
            continue
        cat = obj_cat.get(orig.name)
        if cat is None:
            continue
        mw = inst.matrix_world.copy()
        # quick reject by world bbox
        bb = [mw @ Vector(c) for c in ev.bound_box]
        if (max(v.x for v in bb) < x0 or min(v.x for v in bb) > x1 or
                max(v.y for v in bb) < y0 or min(v.y for v in bb) > y1):
            continue
        try:
            me = ev.to_mesh()
        except Exception:
            continue
        if me is None or len(me.polygons) == 0:
            ev.to_mesh_clear()
            continue
        me.transform(mw)
        if mw.determinant() < 0:
            me.flip_normals()
        if cat not in cats:
            cats[cat] = (bmesh.new(), [], {})
        bm, mats, midx = cats[cat]
        remap = []
        for slot in (me.materials if len(me.materials) else [None]):
            sm = simple_mat(slot)
            if sm.name not in midx:
                midx[sm.name] = len(mats)
                mats.append(sm)
            remap.append(midx[sm.name])
        nf0 = len(bm.faces)
        bm.from_mesh(me)
        bm.faces.ensure_lookup_table()
        kill = []
        for i in range(nf0, len(bm.faces)):
            f = bm.faces[i]
            mi = f.material_index
            f.material_index = remap[mi] if mi < len(remap) else remap[0]
            c = f.calc_center_median()
            if c.x < x0 or c.x > x1 or c.y < y0 or c.y > y1:
                kill.append(f)
        if kill:
            bmesh.ops.delete(bm, geom=kill, context='FACES')
        ev.to_mesh_clear()
        n_inst += 1
        if n_inst % 500 == 0:
            log("instances", n_inst, {k: len(v[0].faces) for k, v in cats.items()})

    log("collected", n_inst, "instances")
    out_objs = []
    stats = {}
    budget = CFG.get("tri_budget", {})
    for cat, (bm, mats, _) in cats.items():
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
        ob = bm_to_object(f"{cat}_all", bm, mats)
        bm.free()
        t = tri_count(ob.data)
        b = budget.get(cat, 10 ** 9)
        if t > b:
            decimate(ob, b / t)
        t2 = tri_count(ob.data)
        stats[cat] = {"tris_source": t, "tris_web": t2, "materials": len(mats)}
        log(cat, "tris", t, "->", t2)
        # split into G x G cells for frustum culling
        if G > 1:
            src = bmesh.new()
            src.from_mesh(ob.data)
            for r in range(G):
                for c in range(G):
                    cx0 = x0 + (x1 - x0) * c / G
                    cx1 = x0 + (x1 - x0) * (c + 1) / G
                    cy0 = y0 + (y1 - y0) * r / G
                    cy1 = y0 + (y1 - y0) * (r + 1) / G
                    cb = src.copy()
                    dead = [f for f in cb.faces if not (cx0 <= (cc := f.calc_center_median()).x <= cx1 and cy0 <= cc.y <= cy1)]
                    bmesh.ops.delete(cb, geom=dead, context='FACES')
                    if len(cb.faces):
                        cell = bm_to_object(f"{cat}_r{r}c{c}", cb, mats)
                        cell["category"] = cat
                        out_objs.append(cell)
                    cb.free()
            src.free()
            bpy.data.objects.remove(ob)
        else:
            ob.name = f"{cat}_r0c0"
            ob["category"] = cat
            out_objs.append(ob)
    path = os.path.join(OUT, f"{zid}.glb")
    export_glb(out_objs, path)
    json.dump({"zone": zid, "bbox_local": [x0, y0, x1, y1], "stats": stats,
               "glb_bytes": os.path.getsize(path), "seconds": round(time.time() - T0, 1)},
              open(os.path.join(OUT, f"{zid}.stats.json"), "w"), indent=1)


def job_terrain():
    t = bpy.data.objects.get("Valley_Terrain")
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(t.evaluated_get(dg))
    me.transform(t.matrix_world)
    me.materials.clear()
    m0 = t.active_material
    me.materials.append(simple_mat(m0))
    ob = bpy.data.objects.new("valley_terrain", me)
    bpy.context.scene.collection.objects.link(ob)
    n = tri_count(me)
    decimate(ob, min(1.0, 60000 / max(n, 1)))
    bb = [Vector(c) for c in ob.bound_box]
    info = {"tris_source": n, "tris_web": tri_count(ob.data),
            "bbox": [min(v.x for v in bb), min(v.y for v in bb), min(v.z for v in bb),
                     max(v.x for v in bb), max(v.y for v in bb), max(v.z for v in bb)]}
    log("terrain", info)
    export_glb([ob], os.path.join(OUT, "valley-terrain.glb"))
    json.dump(info, open(os.path.join(OUT, "valley-terrain.stats.json"), "w"), indent=1)


def job_hero(hid):
    objs = [o for o in bpy.context.scene.objects
            if o.get("hero") == hid and o.type == 'MESH' and not is_hidden(o)]
    tris = sum(tri_count(o.data) for o in objs)
    log("hero", hid, len(objs), "objects", tris, "tris")
    for ob in bpy.context.view_layer.objects:
        ob.select_set(False)
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    path = os.path.join(OUT, f"hero-{hid}.glb")
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, use_active_scene=True, export_apply=True,
                              export_extras=True, export_yup=True, export_materials='EXPORT',
                              export_texcoords=True, export_normals=True, export_tangents=False,
                              export_animations=False, export_cameras=False, export_lights=False)
    report = {"rule_version": EXPORT_RULE_REPORT["rule_version"], "metres_per_unit": 12,
              "objects": [{"name": obj.name, "source_id": obj.get("source_id", obj.name),
                           "triangles": tri_count(obj.data) if obj.type == 'MESH' else None}
                          for obj in objs]}
    with open(path + ".sources.json", "w") as handle:
        json.dump(report, handle, indent=2)
    log("wrote", path, f"{os.path.getsize(path)/1e6:.2f} MB")


def job_vehicles():
    objs = []
    for src in list(bpy.data.meshes):
        if src.name.startswith(("Veh_", "BikeMesh")):
            me = src.copy()
            for i, m in enumerate(list(me.materials)):
                me.materials[i] = simple_mat(m)
            ob = bpy.data.objects.new(src.name, me)
            ob["source_id"] = "vehicle:" + src.name
            bpy.context.scene.collection.objects.link(ob)
            objs.append(ob)
    log("vehicles", [o.name for o in objs])
    export_glb(objs, os.path.join(OUT, "vehicles.glb"))


def job_data():
    data = {"routes": {}, "materials": {}}
    dg = bpy.context.evaluated_depsgraph_get()
    for o in bpy.data.objects:
        if o.name.startswith("Route_") and o.type == 'CURVE':
            me = o.evaluated_get(dg).to_mesh()
            pts = [tuple(round(c, 3) for c in (o.matrix_world @ v.co)) for v in me.vertices]
            o.evaluated_get(dg).to_mesh_clear()
            data["routes"][o.name[6:]] = {"cyclic": any(s.use_cyclic_u for s in o.data.splines), "points": pts}
    for m in bpy.data.materials:
        if m.users and not m.name.startswith("W_"):
            data["materials"][m.name] = mat_info(m)
    # vehicle rigs: which mesh, which route, offset
    rigs = []
    for o in bpy.data.objects:
        if o.name.startswith(("Mov_", "Moto_")) and not is_hidden(o):
            fp = next((c for c in o.constraints if c.type == 'FOLLOW_PATH'), None)
            child = next((c for c in o.children_recursive if c.type == 'MESH'), None)
            src = None
            if child is not None and child.data:
                src = child.data.name
            rigs.append({"name": o.name, "route": fp.target.name[6:] if fp and fp.target else None,
                         "offset": round(fp.offset_factor, 4) if fp else 0, "mesh": src})
    data["rigs"] = rigs
    json.dump(data, open(os.path.join(OUT, "world-data.json"), "w"))
    log("data: routes", list(data["routes"]), "materials", len(data["materials"]), "rigs", len(rigs))


if JOB == "zone":
    job_zone(ZONE_ID)
elif JOB == "hero":
    job_hero(ZONE_ID)
elif JOB == "terrain":
    job_terrain()
elif JOB == "vehicles":
    job_vehicles()
elif JOB == "data":
    job_data()
log("done", JOB)
