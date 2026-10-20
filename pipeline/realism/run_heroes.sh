#!/bin/bash
# realism pass: export every hero file, then the core zone without them
B="/Applications/Blender.app/Contents/MacOS/Blender"
W="/Users/prajjwalpandey/Documents/Kathmandu_Valley_3D/web_export"
L="$W/export_hero.txt"
: > "$L"
for H in majudega durbar; do
  "$B" -b "$W/kathmandu_web_source.blend" --factory-startup --python "$W/pipeline/blender_export.py" -- "$W/out" "$W/pipeline/zones.json" hero $H >> "$L" 2>&1
done
echo HERODONE >> "$L"
"$B" -b "$W/kathmandu_web_source.blend" --factory-startup --python "$W/pipeline/blender_export.py" -- "$W/out" "$W/pipeline/zones.json" zone kathmandu-core >> "$L" 2>&1
echo ALLDONE >> "$L"
