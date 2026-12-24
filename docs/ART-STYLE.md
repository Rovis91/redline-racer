# Art style

A late 1990s console racer: low-poly shapes, pixel textures, low resolution, few colours, ordered dithering. Everything is drawn in code. The values are in `src/engine/game.js` (look) and `src/data/maps.js` (sky, light and colours of each map).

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

## Light

- A tunnel is a dark mouth from outside, too dark for a moment on entry, dazzling at the exit. Always a ramp, never a switch.
- Fog takes the colour of the horizon.
- Weak headlights on snow and at dawn: a full beam washes out the road.
- Water has filtered textures and a mirror image; a wet road mirrors too. Elsewhere, linear filtering breaks the pixel look, above all on near rock and walls; use it only against a pattern that shimmers.
- Glow stays small.

## Avoid

- Modern effects: depth of field, photoreal materials, smooth gradients on large surfaces.
- Patterns that shimmer. Still pictures hide them: check in motion.
- Real brands, real car names, real military markings.
- Using a reference as an asset. Photos, films, games and recorded music are looked at or listened to, never copied into the game or the repo; what is in `local/` stays there.
- Trusting an automatic picture review alone. It misses floating objects, textures on the road and useless walls, and has preferred maps that the author, playing, found worse.
