"""Write public/data/zones.json (the runtime streaming manifest) from pipeline/zones.json + exported files.

  python3 pipeline/build_manifest.py

A zone gets a 'url' only if public/assets/valley/<id>.glb exists. URLs are relative to the asset base,
which the app reads from VITE_ASSET_BASE (default: same origin), so assets can move to a CDN later.
"""
import json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
cfg = json.load(open(os.path.join(ROOT, "pipeline", "zones.json")))
O = cfg["origin"]


def geo(lat, lon):
    return ((lon - O["lon"]) * 98560 / 12, (lat - O["lat"]) * 110900 / 12 + O["y_offset"])


zones = []
for z in cfg["zones"]:
    la0, lo0, la1, lo1 = z["bbox"]
    x0, y0 = geo(la0, lo0)
    x1, y1 = geo(la1, lo1)
    glb = os.path.join(ROOT, "public", "assets", "valley", z["id"] + ".glb")
    e = {"id": z["id"], "name": z["name"], "subtitle": z["subtitle"],
         "bbox_geo": z["bbox"], "bbox_blender": [round(x0, 2), round(y0, 2), round(x1, 2), round(y1, 2)]}
    if os.path.exists(glb):
        e["url"] = f"assets/valley/{z['id']}.glb"
        e["bytes"] = os.path.getsize(glb)
    zones.append(e)

out = {"origin": O, "terrain": {"url": "assets/valley/valley-terrain.glb"},
       "vehicles": {"url": "assets/props/vehicles.glb"}, "zones": zones}
json.dump(out, open(os.path.join(ROOT, "public", "data", "zones.json"), "w"), indent=1)
print("zones:", [(z["id"], "url" in z) for z in zones])
