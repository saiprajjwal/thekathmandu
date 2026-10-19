#!/bin/bash
# rebuild the valley house layer (public/assets/valley/city-lod.*) from the OSM tiles and Blender exports.
# SP: where the inputs are unpacked (city_inputs.tgz from web_export: osm_tiles/, web_export/ and q/ from q_all.tgz)
# and landmark_mask_all.json (osm_tiles/landmark_mask*.json plus the masks of the *_grand.json site builds).
SP=${SP:-/tmp/claude-0/-home-claude/7b6bcf7a-edfe-5c16-93c6-59c3a829e130/scratchpad}
U=$SP/in; Q=$SP/q
cd "$(dirname "$0")/.." && python3 pipeline/build_city_lod.py public/assets/valley --prefer-osm \
  --extra pipeline/pashupati/approach_houses.json pipeline/pashupati/fill_houses.json pipeline/sites/bnk_fill.json \
  --blender $U/osm_tiles/blender_houses.json --roads $U/osm_tiles/blender_roadpts.npy --mask $SP/landmark_mask_all.json \
  --tiles $U/osm_tiles/blender_tiles.json --osm-roads $U/osm_tiles/*_r.json $Q/q_*_r.json -- \
  $U/osm_tiles/durbar_full.json $U/osm_tiles/patan_square.json $U/osm_tiles/bhaktapur_square.json $U/osm_tiles/pashupati_full.json \
  $U/web_export/osm_budhanilkantha.json $U/web_export/osm_boudha.json $U/web_export/osm_swayambhu.json $U/web_export/osm_gokarna.json \
  $U/web_export/osm_dakshinkali.json $U/web_export/osm_changunarayan.json $U/web_export/osm_kirtipur.json $U/web_export/osm_thimi.json $U/web_export/osm_bhaktapur_east.json \
  $U/osm_tiles/*_b.json $Q/q_*_b.json
