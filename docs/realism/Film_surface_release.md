# Film and physical surfaces — 26 October 2026

Legacy knit metadata now maps to earth, stone, plaster, tile, wood and road detail by physical surface. Genuine flags, textiles, tarps and precious metals retain their existing treatment. Existing maps and water hooks are preserved. Pashupati riverfront paving receives restrained darker stone and a height-dependent damp band near the water.

Revised ghats and aarati trajectories use absolute elevations above the river, with wider framing. Swayambhu eyes clears the roof; its stair shot is an elevated approach instead of clipping the hillside. Changu Garuda and Dakshinkali shots clear roofs and tarps. Pottery Square now looks down over pots instead of passing underneath them.

`scripts/audit-film.mjs` evaluates all 43 original runtime trajectories at 25 samples each (1,075 samples), against decoded static terrain, zone/hero meshes and city proxy boxes with current exclusions. Its flags are review prompts: the opening Boudha dome intentionally fills the foreground while the eyes remain visible. This is not a claim of exhaustive visual review of every frame or moving actor. Browser checks covered revised riverside, night aarati, stair approach, Boudha opening and pottery midpoint. Physical phone testing remains deferred by the owner.

Run `npm run check`, `npm test`, `npm run build`, `npm run verify-release` and `node scripts/audit-film.mjs <report-path>` before publishing.
