"""Convert cached OpenStreetMap road ways into compact street graphs for the web traffic/pedestrian systems.

  python3 pipeline/build_streets.py <osm_roads.json[,more.json,...]> <zone_id> <out.json>

Output coordinates are Blender units (x east, y north), same mapping as the Blender project.
"""
import json, sys, math

src, zone_id, out = sys.argv[1:4]
cfg = json.load(open(__file__.rsplit("/", 1)[0] + "/zones.json"))
O = cfg["origin"]
z = next(z for z in cfg["zones"] if z["id"] == zone_id)
la0, lo0, la1, lo1 = z["bbox"]


def geo(lat, lon):
    return ((lon - O["lon"]) * 98560 / 12, (lat - O["lat"]) * 110900 / 12 + O["y_offset"])


VEHICLE = {"primary": 3, "primary_link": 3, "secondary": 3, "tertiary": 2, "unclassified": 1, "residential": 1}
WALK = {"pedestrian": 3, "living_street": 3, "footway": 2, "residential": 2, "steps": 1, "service": 1, "path": 1, "tertiary": 1}

roads, walks = [], []
seen = set()
elements = []
for f in src.split(","):
    try:
        elements += json.load(open(f))["elements"]
    except (OSError, ValueError):
        pass
for e in elements:
    if e.get("type") != "way" or "geometry" not in e or e.get("id") in seen:
        continue
    seen.add(e.get("id"))
    hw = e.get("tags", {}).get("highway")
    pts = [g for g in e["geometry"] if la0 <= g["lat"] <= la1 and lo0 <= g["lon"] <= lo1]
    if len(pts) < 2:
        continue
    P = [[round(c, 2) for c in geo(g["lat"], g["lon"])] for g in pts]
    L = sum(math.dist(P[i], P[i + 1]) for i in range(len(P) - 1))
    if L < 2:
        continue
    t = e.get("tags", {})
    name = t.get("name:en") or t.get("name")
    if hw in VEHICLE:
        roads.append({"w": VEHICLE[hw], "oneway": t.get("oneway") == "yes", "name": name, "len": round(L, 1), "pts": P})
    if hw in WALK:
        walks.append({"w": WALK[hw], "len": round(L, 1), "pts": P})

json.dump({"zone": zone_id, "roads": roads, "walks": walks}, open(out, "w"), separators=(",", ":"))
print(zone_id, "roads", len(roads), "walks", len(walks))
