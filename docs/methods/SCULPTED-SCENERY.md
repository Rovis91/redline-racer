# Bringing a map to the common construction

How `egee`, the reference map, was redone, and how to redo another one. The rules are in `docs/ART-STYLE.md` "Common construction rules"; this page is the order of work. The map keeps its layout, mood, palette, landmarks and concept: only the way things are built changes.

**The driving never changes.** Do not touch in `src/data/maps.js`: the points, widths, walls, jumps, solid boxes, car, grip, speeds, surfaces, camera. Only `th` (the look) moves. No scenery on the roadway or inside the walls, except what collides. Reference laps must stay identical to the bit.

## Order

1. **Look.** `node tools/plan.js <map> lapRun --style=game`, two boards. List what breaks the rules: scale, crossed planes, smooth cones and spheres, stretched rock, blank walls, empty sides, floating objects, ragged markings, wall merging with its foot.
2. **Turn on the shared options** in the map's `th`: `bevel: 1`; `wall: ['capWall', cap, face, joint]` if the map has a low wall (keep a steel guardrail, a kerb, a neon strip where that is the place's identity); `side: 1` on the rock layer of `layerSet`. See `MAP-ENGINE-OPTIONS.md`.
3. **Road.** Clean, straight-edged markings; wear stays inside the paint. No raised or periodic pattern.
4. **Sculpt** what is organic or a landmark: `tools/blender/<map>.py`, with `from kit import *` (`tools/blender/kit.py`: volumes, `fuse`, `bevel`, `outcrop`, `olive` (a forked tree), `person`, `export(SETS, '<map>')`). Generated file `src/maps/<map>/shapes-<map>-blender.js`, wrappers in `src/maps/<map>/shapes-<map>-sculpt.js` (model: `shapes-egee-sculpt.js`), both declared in `src/data/map-assets.js`. Remove the old shape and move every placement to the new one.
5. **Straight things** (buildings, furniture) stay in code: real door, storey and window sizes, a plinth, a cornice, openings on every face the player sees.
6. **Fill** the empty sides with groups that have a reason to be there, seen from the race camera.
7. **Gallery.** The scenery leaves its materials in `h.scene.userData.skin`; `pages/gallery.html?map=<map>` then shows every shape beside a 1.75 m post.
8. **Weight.** `const pack = CELLS(h)` at the top of the scenery function, `pack({ plain, drawn, skip })` at the end, `CELLS.ground(h, g, 500)` for the terrain (header of `src/render/cells.js`): blocks with light versions, chosen by each camera. What the tick moves or dims goes in `skip`. In split screen the GPU time follows the triangles (about 7 µs per 1,000 and per view on the reference laptop), not the draw calls.
9. **Destruction.** `node tools/plan.js <map> inventory`: not fewer pieces than before. A merge done by the map leaves `geometry.userData.parts`, its light copy `twin` (`docs/ARCHITECTURE.md`).
10. **Check**: a sceptical reviewer on the boards, close views (`--view=90,12,4`) of what may float, tests, bench.

## Limits

- Triangles: 60 to 150 for what is repeated by the hundred, with a version of about 50 beyond 30 m from the road; 300 to 800 for a vehicle or a boat; 800 for a landmark.
- Draw calls: no more than before. Tints of one texture share a `material.userData.family`; repeated shapes go through instancing.
- A shape has several zones: draw them all (the cypress of `egee` floated because its trunk was never placed).
- A tree or rock on a slope gets a deep foot (`foot` of `SHAPES.sculpt`).
- Weight: about 60 KB of generated models per map, uncompressed 150 KB at most.
