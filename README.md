# Explore Kathmandu: Experience the Living Valley

An interactive, browser-based 3D experience of the Kathmandu Valley built with **Three.js**. The world is modelled in Blender from real map data (OpenStreetMap footprints and streets, with landmarks at surveyed coordinates). The site streams it in geographic zones.

## Run locally
```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
```

## Deploy on Vercel
Import this repo in Vercel. The framework (Vite), build command and output folder are set in `vercel.json`. No environment variables are needed.

To serve the heavy 3D assets from object storage or a CDN later, upload `public/assets/` there and set `VITE_ASSET_BASE=https://your-cdn/path/`. No code changes are needed.

## Project layout
```
public/
  assets/valley/*.glb     streamed zones + valley terrain (Meshopt compressed)
  assets/props/*.glb      vehicles
  data/*.json             zones manifest, landmarks, discoveries, experiences, tours, quality, streets
src/
  core/        store, quality profiles, coordinates, asset loading
  world/       environment (time of day), terrain, zone streaming, materials, street lights
  camera/      orbit/fly controls and cinematic fly-to
  landmarks/   discovery/   tours/   experiences/
  traffic/     life/ (pedestrians, pigeons, aircraft, clouds)   audio/   ui/
pipeline/      Blender → web export and optimisation scripts
DEVLOG.md      what changed, measurements, what remains
```

## Editing content
Facts live in `public/data/landmarks.json` and `public/data/discoveries.json`. Each entry has `sources` and a `verified` flag. Experiences, including future festivals and the RUDRA realm, are defined in `public/data/experiences.json` and plug into the system registry.

## Exporting a new zone
See `pipeline/`. In short: add or adjust the zone in `pipeline/zones.json`, run `blender_export.py zone <id>` in background Blender on a copy of the master, then `node pipeline/optimize.mjs`, `build_streets.py` and `build_manifest.py`.

Map data © OpenStreetMap contributors (ODbL).
