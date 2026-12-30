# Art style

A late 1990s console racer: low-poly shapes, pixel textures, low resolution, few colours, ordered dithering. Textures are drawn in code; objects are modelled by Blender scripts (`docs/MAKING-A-MAP.md` says what stays in code). The values are in `src/engine/game.js` (look) and `src/data/maps.js` (sky, light and colours of each map).

## The road comes first

At speed and at this resolution, the player must read the road, the next corner and the walls.

1. **The road stands apart** in tone from walls, verges and tunnel sides. Nothing is drawn on it: no decal, no ground texture overlapping it, no translucent plane over it.
2. **No regular stripes along the direction of travel** on large surfaces. They strobe and read as a wave. Boards and joints run across, with uneven widths and tones.
3. **Slopes are continuous.** Steps in altitude make the camera bob.
4. **Square pixels.** The texture fits the size of the surface; the road is the reference for density.
5. **No plain surface**, except what gives light. A base tone, then grain, joints and wear.
6. **Neighbouring surfaces differ in value**, not only in hue: few colours and fog merge close tones.
7. **Corner signs only on tight corners**, never in front of a wall.

## Scenery

- **Judge from the race camera**, never from the top view. What it does not see costs time and brings nothing.
- **The further away, the bigger.** Detail reads at the edge of the road, volumes at mid distance, only silhouettes beyond.
- **The further to the side, the simpler**: bold shape, contrasting colour.
- **Everything is grounded.** Nothing floats; each object has a support.
- **Every wall has a reason** to be there.
- **Zones blend**: ground, colours, light and density change gradually.
- **Geology and water make sense**: plausible slopes, water levels, sources and outlets.
- **One wind per map**: smoke, flags, palms and waves agree.

## Construction

One way of building for all maps: chunky volumes, short painted touches, hard shadows. A map chooses its palette, species, architecture and landmarks, never the construction. `egee` is the reference.

- **True size**, in metres: doors, storeys, people, cars. Only landmarks are exaggerated.
- **Shapes** have chamfered edges, visible facets, and a silhouette that reads in flat black.
- **Volumes** are darker at the foot and lighter on top, contact shadow included.
- **Road**: discrete flecks give the speed; no streaks, no large empty patch.
- **Shoulder**: one flat tone, clearly lighter than the road (`--measure` of `tools/plan.js`); nothing raised on it unless it collides.
- **Walls**: a continuous cap lighter than the face, a face darker than the shoulder.
- **Trees**: a forked trunk whose branches carry a few large faceted masses; no crossed planes near the road.
- **Rocks**: one main block with large split planes, one or two fallen ones.
- **People and statues**: head, shoulders and arms distinct from the road.
- **Night**: pools of light under the lamps, lit windows, ground still visible between two lamps.

## Light

- A tunnel is a dark mouth from outside, too dark for a moment on entry, dazzling at the exit. Always a ramp, never a switch.
- Fog takes the colour of the horizon.
- Weak headlights on snow and at dawn: a full beam washes out the road.
- Water has filtered textures and a mirror image; a wet road mirrors too. Elsewhere, linear filtering breaks the pixel look, above all on near rock and walls; use it only against a pattern that shimmers.
- Glow stays small.
- The effects of speed (tunnel, blur, vibration, camera, wind) grow together with the reading of the speedometer ([ADR 17](adr/17-shown-gearbox.md)). Speed is read in the scenery that rushes past the edges of the image: blur and vignette never hide it. `node tools/speed.js` shows their strength.

## Race interface

The layout never changes: same panels, places, sizes and reading order on every map. A map chooses its colours, the edge of its panels and its rev counter (`hud` in `src/data/maps.js`, pieces in `src/render/hud.js`).

- **The edge says the place, the rev counter says the car** or the one thing the player remembers of the map. One idea per map, found in its scenery or its car; if none fits, a plain style and the right colours.
- **Colours keep their meaning**: `y` the figures, `c` the labels, `r` the alert and the red zone. Tune the shade, never swap the roles.
- **The joke never costs a reading.** Something worn or broken touches the drawing, not the figures nor the red zone. Nothing flickers, and reduced motion freezes what only decorates.
- **Nobody reads while racing.** What announces a corner is a shape and a figure, never a sentence; a map only colours it.
- **A new piece** is a pattern or a face added to the shared lists, never a branch for one map in the engine.

## Avoid

- Modern effects: depth of field, photoreal materials, smooth gradients on large surfaces.
- Patterns that shimmer. Still pictures hide them: check in motion.
- Real brands, real car names, real military markings.
- Using a reference as an asset. Photos, films, games and recorded music are looked at or listened to, never copied into the game or the repo; what is in `local/` stays there.
- Trusting an automatic picture review alone. It misses floating objects, textures on the road and useless walls, and has preferred maps that the author, playing, found worse.
