#!/bin/bash
# realism pass: export every hero file, then the zones without them
B="/Applications/Blender.app/Contents/MacOS/Blender"
W="/Users/prajjwalpandey/Documents/Kathmandu_Valley_3D/web_export"
L="$W/export_hero.txt"
HEROES=${HEROES:-"majudega durbar patan bhaktapur pashupatinath boudha swayambhu"}
ZONES=${ZONES:-"kathmandu-core patan bhaktapur pashupatinath boudha swayambhu"}
: > "$L"
for H in $HEROES; do
  "$B" -b "$W/kathmandu_web_source.blend" --factory-startup --python "$W/pipeline/blender_export.py" -- "$W/out" "$W/pipeline/zones.json" hero $H >> "$L" 2>&1
  echo "HERO $H done" >> "$L"
done
echo HERODONE >> "$L"
for Z in $ZONES; do
  "$B" -b "$W/kathmandu_web_source.blend" --factory-startup --python "$W/pipeline/blender_export.py" -- "$W/out" "$W/pipeline/zones.json" zone $Z >> "$L" 2>&1
  echo "ZONE $Z done" >> "$L"
done
echo ALLDONE >> "$L"
