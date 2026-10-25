"""Idempotent pre-export rules; called on a disposable Blender source copy.

Does not change global scale or claim surveyed dimensions. Geometry authoring
and reference approval remain separate from material and export correctness.
"""
import bpy
import re

RULE_VERSION = '2026-10-25.3'

def material(name, color, metal, rough):
    result = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    result.use_nodes = True
    shader = result.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (*color, 1)
    shader.inputs['Metallic'].default_value = metal
    shader.inputs['Roughness'].default_value = rough
    result.diffuse_color = (*color, 1)
    result['heritage_rule_version'] = RULE_VERSION
    return result

def exclude_from_export(obj):
    return (obj.get('exclude_from_web', False)
            or re.search(r'_old\d*(?:$|_)', obj.name) is not None
            or (obj.type == 'MESH' and obj.data.materials
                and all(m and 'pigeon' in m.name.lower() for m in obj.data.materials)))

def apply_basantapur_rules():
    # Source rules mirror runtime corrections for the already-compressed release.
    from mathutils import Vector
    paving = material('Basantapur_CutStonePaving', (.371, .323, .242), 0, .95)
    floor = bpy.data.objects.get('Durbar_Paving')
    if floor and floor.type == 'MESH':
        for slot in floor.material_slots:
            slot.material = paving
    fixed = 0
    for obj in bpy.data.objects:
        if (obj.type != 'MESH' or obj.get('hero') != 'majudega'
                or obj.name not in ('Pinnacle0', 'Pinnacle1', 'Pinnacle2', 'Pinnacle3', 'Pinnacle4', 'Pinnacle_Gold')
                or obj.get('majuPinnacleRefined')):
            continue
        obj.data = obj.data.copy()
        inverse = obj.matrix_world.inverted()
        for vertex in obj.data.vertices:
            p = obj.matrix_world @ vertex.co
            if abs(p.x-.027) <= .18 and abs(p.y-1.935) <= .18 and 2.429 <= p.z <= 2.88:
                p = Vector((.027+(p.x-.027)*.55, 1.935+(p.y-1.935)*.55, 2.432+(p.z-2.432)*.55))
                vertex.co = inverse @ p
        obj['majuPinnacleRefined'] = True
        obj['reference_status'] = 'Photo-derived historical silhouette; unsurveyed; ICOMOS Hanuman Dhoka B/K 191'
        fixed += 1
    return fixed

def apply_pashupati_height_rule():
    """Undo legacy 1.35x width / 1.5x height boosts; NTB reports about 24 m.

    The ground anchor stays fixed; the original map-derived footprint is restored. Door/eave ornaments authored
    outside the main hierarchy receive the same vertical correction.
    """
    from mathutils import Matrix, Vector
    root = bpy.data.objects.get('PSP_Main')
    if not root:
        return {'changed': False}
    meshes = [o for o in [root] + list(root.children_recursive) if o.type == 'MESH'
              and not o.hide_render and not exclude_from_export(o) and o.visible_get()]
    points = [o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
    if not points:
        return {'changed': False}
    before = (max(p.z for p in points)-min(p.z for p in points))*12
    if root.get('pashupatiHeightRevision'):
        if not 24 < before < 25:
            raise RuntimeError('Previously corrected temple height changed; inspect source: '+str(before))
        return {'changed': False, 'beforeMetres':round(before,3), 'afterMetres':round(before,3),
                'anchorBlender':list(root.matrix_world.translation), 'transformScale':[1,1,1],
                'source':'https://ntb.gov.np/main-temple-complex',
                'footprintSource':'https://www.openstreetmap.org/way/913170315'}
    if not 35 < before < 37:
        raise RuntimeError('Unexpected Pashupati source height; inspect before scaling: '+str(before))
    anchor=root.matrix_world.translation.copy()
    root.scale.x /= 1.35;root.scale.y /= 1.35;root.scale.z /= 1.5
    ornament = bpy.data.objects.get('PSP_MainOrn')
    if ornament and not ornament.get('pashupatiHeightRevision'):
        ornament.matrix_world = Matrix.Translation(anchor) @ Matrix.Diagonal((1/1.35,1/1.35,1/1.5,1)) @ Matrix.Translation(-anchor) @ ornament.matrix_world
        ornament['pashupatiHeightRevision'] = 'ntb-about-24m-20261025'
    for obj in [root] + list(root.children_recursive):
        obj['pashupatiHeightRevision'] = 'ntb-about-24m-20261025'
        obj['reference_status'] = 'Approximate published height; footprint and details unsurveyed'
    bpy.context.view_layer.update()
    return {'changed': True, 'beforeMetres': round(before, 3), 'afterMetres': round(before/1.5, 3),
            'source': 'https://ntb.gov.np/main-temple-complex',
            'footprintSource': 'https://www.openstreetmap.org/way/913170315',
            'reversedArtisticScale': [1.35,1.35,1.5], 'transformScale':[1/1.35,1/1.35,1/1.5], 'anchorBlender':list(anchor)}

def apply_export_rules():
    gold = material('PSP_GildedCopper_Heritage', (.32, .185, .035), .62, .58)
    silver = material('PSP_Silver_Heritage', (.52, .55, .57), .8, .32)
    plaster = material('PSP_LimePlaster_Heritage', (.74, .68, .53), 0, .92)
    stone = material('PSP_PlatformStone_Heritage', (.26, .25, .22), 0, .9)
    basantapur = apply_basantapur_rules()
    pashupati_height = apply_pashupati_height_rule()
    hidden = 0
    for obj in bpy.data.objects:
        obj['source_id'] = obj.get('source_id') or obj.name
        if exclude_from_export(obj):
            obj['exclude_from_web'] = True
            obj.hide_render = True
            hidden += 1
        if obj.type != 'MESH' or not obj.name.startswith('PSP_Main'):
            continue
        target = (gold if obj.name in ('PSP_Main_Roof0', 'PSP_Main_Roof1')
                  else plaster if obj.name.startswith('PSP_Main_Wall')
                  else stone if obj.name.startswith('PSP_Main_Step') else None)
        if target:
            # Roof undersides retain timber rather than being painted gold.
            slots = list(obj.material_slots)[:1] if 'Roof' in obj.name else obj.material_slots
            for slot in slots:
                slot.material = target
        elif obj.name.endswith('_Door'):
            for slot in obj.material_slots:
                if slot.material and slot.material.name in ('PBR_CarvedWood', 'PBR_PaintedWood'):
                    slot.material = silver
    return {'rule_version': RULE_VERSION, 'excluded_objects': hidden, 'basantapur_finial_parts': basantapur,
            'pashupati_height': pashupati_height}
