# Explore Kathmandu — maintained application

This source tree recovers the running application from its production JavaScript artifact. It is readable and buildable. Earlier modular authoring sources are preserved in this repository’s Git history. Third-party code embedded in that artifact remains identifiable by its existing comments and licenses. The recovery does not invent original source history.

## Commands

Requires Node.js 22 or newer. No package installation is needed.

```
npm run check
npm test
npm run build
npm run verify-release
npm run serve
```

After building, the local server defaults to http://127.0.0.1:8001. `PORT` selects a different port. Vercel builds with `npm run build` and serves `dist/`.

## Ownership

- `src/application.js`: recovered application systems, with named traffic, crowd, collision-mask and wildlife classes.
- `src/modules/`: maintained simulation, rendering, accessibility and diagnostics modules.
- `public/`: canonical runtime asset and data snapshot; not historical build backups.
- `pipeline/`: maintained Blender export adapter and explicit heritage overrides.
- `references/`: geometry/content reference register and verification requirements.
- `tests/`: deterministic unit and integration checks.
- `scripts/`: deterministic builds, validation and local serving.

Every build writes content-addressed JavaScript, CSS, GLBs and binary models plus a SHA-256 release manifest. The build does not alter the Blender master. Historical builds are kept outside the release directory.

## Coordinates

Current world convention is **1 unit = 12 metres**, Blender Z-up, renderer Y-up. The legacy offset and projections are centralized in `world-units.js`. Exported game assets retain this intentional convention; a metre-native GLB needs conversion before entering the world. Do not globally rescale a master without migrating terrain, paths, animations, people and cameras together.

## Accuracy

Map-derived footprints, inferred heights and artistic reconstruction are different evidence levels. `references/` and `data/reconstruction-register.json` track them. Do not mark a dimension or position verified without the referenced measurement. This application is not a certified geographic or architectural survey.

## Source history and large authoring files

Earlier modular authoring sources remain available in Git history. This revision records the maintained application used in the local preview. The large Kathmandu Blender master, raw asset libraries and historical backups remain outside this repository; the standalone Gaddi and Nandi sources are included in `source_assets/`. Runtime models and data needed to build the app are included in `public/`.
