# Reproducible Blender export

`blender_export.py` is recovered from the existing project pipeline. It invokes `heritage_overrides.py` before exporting. Use it on a background copy of the approved master, never overwrite the master with a stripped export scene.

```
/Applications/Blender.app/Contents/MacOS/Blender --background /path/to/source-copy.blend --python pipeline/blender_export.py -- /path/to/export-output pipeline/zones.json hero durbar
```

Other jobs: `zone <zone-id>`, `terrain`, `vehicles`, `data`. The overrides assign stable source IDs, exclude retired variants and baked pigeons, and preserve the reviewed main-temple material assignments.

The historical optimizer command was not found with a pinned dependency lock. Do not silently replace compressed release GLBs with large raw exports. Review an export's object list, triangle count, textures, dimensions and decoded appearance before promoting it into `public/assets/valley`. Rebuild the release manifest afterward.

These rules are not a geometric survey. Reference-derived heights and other inferred geometry must stay labeled as such until measured validation is supplied.

## Pashupatinath review export (Blender 5.2.2)

The Pashupati adapter uses the installed Blender 5.2.2 exporter and its bundled meshopt/WebP libraries; the prior external optimizer is not required for this asset. It reverses the legacy artistic enlargement around the temple's unchanged ground anchor. NTB's approximately 24 m description supports the height; the bundled OSM way supports restoring the earlier footprint. These references do not constitute a field survey.

```
/Applications/Blender.app/Contents/MacOS/Blender --background /path/to/source-copy.blend --python-exit-code 1 --python pipeline/pashupati_review_export.py -- /path/to/review-output
node scripts/promote-pashupati-review.mjs /path/to/review-output
npm run check
npm test
npm run build
npm run verify-release
```

The job never saves the master. It exports only the active scene, preserves a per-object source/bounds sidecar, batches nearby meshes, uses local mesh origins and raises the position-filter precision to 20 bits within this process. The latter is necessary because Blender 5.2's default 12-bit exponential filter displaced fine world-space geometry by more than a metre. Normal/roughness images use 512 px; color images use 1024 px, matching the existing texture budget.

Promotion checks the GLB hash, scene contents, runtime meshopt decoding, position extrema and triangle indices before copying it into canonical assets. It updates matching solid bounds and exact stair-face vertices together, and can be repeated without compounding the transformation. Renderer decoding checks are export checks, not real-world survey tolerances. Revalidate this adapter when upgrading Blender; it configures the bundled exporter's internal precision constant only in the disposable process.

All general export jobs now use `use_active_scene=True` to prevent selected objects in other Blender scenes from leaking into an asset. Other legacy assets still need independent pipeline and appearance review.
