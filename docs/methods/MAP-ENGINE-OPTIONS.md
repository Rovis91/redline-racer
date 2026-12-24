# Per-map engine options

Reference for the options a map can switch on. All are off by default: a map that sets none renders exactly as before (same shaders, geometries, textures and number of draw passes).

Options are set in the map's entry in `src/data/maps.js` (`th` = theme), except `layerSet`, which can also be passed to `terrain()` in `src/render/scenery.js`. Implementation lives in `src/engine/game.js` (engine options), `src/render/scenery.js` (terrain layers) and `src/render/textures.js` (textures); `M.wide` is read in `src/engine/sim.js`.

## Trying an option without editing `maps.js`

The `?opt=<JSON>` URL parameter is merged into the map at load (`th` into the theme, other keys into the map, `wide` included). It applies only to the map named by `?map=`; its times, and the Tournée of that page, are stored apart from the real ones. It works in the game, in `tools/captures.html` (`opt=`) and in the bench (`OPT='...' node tools/bench-quick.js <map>`).

```
captures.html?map=chapada&step=10&size=1920x1080&game=1&opt=<URL-encoded JSON>
```

`imgSize=LxH` sets the game page size (960x540 by default); `game=1` pastes the real game render (270 lines, with HUD) on the left and the fine render on the right, at the same height. Captures are not pixel-reproducible from one run to the next (random shake and particles): to prove a map did not change, compare shaders and geometries rather than JPEGs.

## Quick index

| Group | Options |
|---|---|
| Textures and shapes | `th.smooth`, `th.roadTex`, `th.bevel` |
| Terrain | `th.layerSet` |
| Light and sky | `th.shadows`, `th.skySeg`, `th.orb.spokes` |
| Fog | `th.haze`, `th.isFar`, `th.headlightsHaze`, `th.headlightsTunnel` |
| Road | `th.wetVisible`, `th.reflectionWater`, `th.gloss`, `M.wide`, `M.shoulder`, `th.wall`, `M.obst`, `th.chev`, `th.chevTex`, `th.chevExcept`, `th.chevK`, `th.withoutCones` / `th.cones`, `th.small` / `th.withoutSmall`, `th.startLine[3]` |
| Tunnel and hall | `th.tun.h`, `vault`, `opn`, `spokes`, `raysK`, `ambient`, `day`, `without`, `skyDay`, `gloss`, `tex`, `th.eye`, `tick.indoor`, `tick.indoorW`, `tick.indoorH` |
| Water | `h.water(y, o)`, `th.waterMirror` |
| Feedback and particles | `th.graze`, `th.seaSpray`, `th.leaves`, `th.dustBallistic`, `th.vacuum`, `h.emis` |

## Textures

### `th.bevel`: chamfered edges and foot shading

`th.bevel: 1` cuts the edges of every box the scenery poses (15 % of the thinnest side, 0.25 m at most, nothing under 0.35 m) and darkens its foot with vertex colours (`SHAPES.bevelBox`). Off by default. It adds vertices (about 10 % on `egee`), and no draw call as long as the tints of one texture share a `material.userData.family`.

### `th.smooth`, `mat(..., { smooth: 1 })`: linear texture filtering

| | |
|---|---|
| What it does | Switches the named textures to linear filtering with mipmaps (`LinearMipmapLinearFilter`) instead of nearest. Other textures stay sharp. `roadway` is accepted (road and tunnel floor). |
| Default | Off (nearest filtering). The URL parameter `?smooth=1` applies it to every texture, for review. |
| Cost | None (filtering is done by the GPU). |
| Note | Good for water and water curtains. On a sharp-patterned rock such as `rocheStrates` it looks blurry up close and breaks the pixel style: avoid it on nearby walls. |

```js
th: { smooth: ['eauThe', 'waterfall'] }                 // these textures, wherever the map and the engine use them
h.mat('eauThe', { smooth: 1, transparent: true })     // gold a single material
```

### `th.roadTex`: alternative road texture

| | |
|---|---|
| What it does | Replaces the road texture. `'roadwayFine'` is a 128 x 512 drawing instead of 64 x 256: fine soft grain (it blends into one tone at 270 lines), no light patches or cracks, continuous wheel tracks. Edges, dashes, kerbs and puddles keep the same place. It draws its randomness from its own seed (`rand`), so it does not shift the map's scenery. |
| Default | `'roadway'`. Takes the same 7 `th.road` settings. |
| Cost | None in frame time; 256 KB of texture. |
| Combine with | `smooth: ['roadwayFine']`. |

```js
th: { roadTex: 'roadwayFine', road: [ /* same 7 settings as for roadway */ ] }
```

## Terrain

### `th.layerSet` (or `terrain(h, { layerSet })`): multi-material terrain

| | |
|---|---|
| What it does | Up to 4 layers over the terrain material (`o.mat`, which must have a texture), applied in order, each over the previous. A layer's weight is the product of its criteria, each blending smoothly between two bounds. Weights are computed per mesh vertex (every `stepSec` metres) and blended in the shader; the terrain stays **one draw pass**. |
| Default | Off. |
| Cost | One extra texture read per layer, on the terrain only; draw passes unchanged. |

Layer fields:

| Field | Meaning |
|---|---|
| `slope: [a, b]` | 0 to 1 as `1 - normal.y` goes from a to b (0 = flat, 1 = vertical) |
| `edgePt: [a, b]` | 1 within a metres of the road, 0 beyond b |
| `high: [a, b]` | 0 to 1 from altitude a to altitude b |
| `low: [a, b]` | 1 to 0 from altitude a to altitude b |
| `weight: (x, z, y, slope, d) => 0..1` | free criterion |
| `noise` | random offset per vertex, to break edges |
| `rep` | texture scale relative to the terrain's |
| `side: 1` | on steep faces, lays the texture against the face (10 m per tile / `rep`) instead of from above: a cliff keeps its texels instead of stretching them into streaks |
| `tex: [name, ...settings]` | a catalogue texture; or `map:` for an already-built texture |

```js
th: { layerSet: [
  { tex: ['rocheStrates'], slope: [0.22, 0.45], rep: 0.6 },              // rock on slopes
  { tex: ['noise', '#7a5a3a', ['#8a6a48']], edgePt: [7, 18] },             // earth near the road
  { tex: ['sableBlanc'], low: [2, 6] },                                   // sand in hollows
] }
```

Note: keep `noise` under 0.1 and widen the gap between a and b; `noise: 0.25` with an 8 m step gives edges that read as hard patches. Roadside ribbons placed by the scenery cover the terrain, so a layer near the road may barely show.

## Light and sky

### `th.shadows: { imgSize, field, soft }`: shadows

| Field | What it does | Default |
|---|---|---|
| `soft: 1` | Replaces three's `getShadow` with 4 bilinear-blended reads: stair-step shadow edges become gradients. Almost free. | off |
| `field` | Half-side covered by the shadow map, in metres. Smaller is finer (0.24 m per texel at 250) but the shadow stops sooner and the fixed-scenery shadow is recomputed more often (every 64 texels of movement). | `300 * FAR` (390 m) |
| `imgSize` | Shadow map side in texels. **4096 is expensive** (roughly 3x frame time on chapada: the moving square copy and the fixed-shadow recompute are four times larger): avoid. | 2048 |

Background: with `BasicShadowMap` (no filtering) a texel is 2 x 390 m / 2048 = 0.38 m, and under a low sun it stretches along the ground by 1 / sin(sun height), which gives stair-stepped tree shadows. `soft: 1` is the recommended fix.

```js
th: { shadows: { soft: 1 } }                  // recommended
th: { shadows: { soft: 1, field: 250 } }      // finer, shadow range 250 m
```

### `th.skySeg`: sky sphere facets

| | |
|---|---|
| What it does | Number of facets of the sky sphere. On a daytime sky with tight colour steps near the horizon, 16 facets break the steps into a fan. |
| Default | 16 |
| Cost | None. |

### `th.orb.spokes`: sun/moon halo strength

| | |
|---|---|
| What it does | Strength of the celestial body's halo in the final pass. Lower it when a bright ground at midday whitens (plage: 0.3). |
| Default | 1 |

## Fog

### `th.haze`: fog by zone

Two forms, both a list of zones between track control points (`M.pts` indices). Zones must not straddle the start line. In split screen each view has its own car's fog.

**Four values `[a, b, startMat, ending]`:** between points a and b the map's fog start and end slide to the given distances in metres, with a 180 m fade at zone entry and exit. It is the scene's real fog (no flat texture in the scenery): everything that receives fog disappears in it; things placed outside fog (`fog: false`, distant silhouettes) stay sharp, so a veil of fog colour is stretched 700 m around the camera inside the zone to hide what escapes the fog (sky, sun, far elements). Veil opacity follows the zone's strength, so a tight fog (`[68, 73, 0, 55]`: you see 55 m) has no sharp horizon above. The zone also acts under a tunnel: if it starts at the tunnel exit, its 180 m fade fills the end of the tunnel and the fog is full at the exit.

**Three values `[a, b, k]`:** the fog range is multiplied by k between the control points, faded over 120 m.

| | |
|---|---|
| Default | Off (no veil created). |
| Cost | One draw pass, in the zone only. |

```js
th: { fogD: [70, 1000], haze: [[68, 75, 30, 380]] }        // fog from 30 m, total at 380 m between points 68 and 75
th: { haze: [[1, 4, 0.62], [29, 34, 0.68]] }               // range x k
```

### `th.isFar` (metres): minimum draw range

The camera does not draw beyond 1.5 x the fog end (3000 m at most). `isFar` sets a minimum range for maps whose far elements are placed outside fog (`fog: false`: peaks, halo, silhouettes) beyond that, otherwise they vanish. Default: none.

### `th.headlightsHaze`

Inside a fog bank (`th.haze` with four values), car headlights come on at this strength, in proportion to the bank. Without it, the headlight level is the map's `th.headlights` and night level.

### `th.headlightsTunnel`

Under the engine's tunnel (or a hall the scenery declares, `tick.indoor`), every car's headlights come on at this strength at the mouth and go out at the exit. For an unlit tunnel on a day map (autoroute). Default: none.

## Road

### `th.wetVisible`: visible wet road

| | |
|---|---|
| What it does | `surf` zones of type `'damp'` look like asphalt in rain, even where it does not rain: shinier road (sun, moon, headlights and neon leave stretched reflections), screen-space reflections (ssr) computed there, and darker asphalt (down to 30% for a full wet). The wetness follows `T.surf` from `src/engine/sim.js`: what you see is what you drive, faded over 20 m at the edges. The tunnel floor gets it too (seeping galleries), but not the rain, which is cut under the tunnel as in the physics. |
| Default | Off. Value `1`, or a strength (0.5 = half as marked). |
| Cost | On a map without rain, switches on the reflection pass (with its depth) and the reflection fallback, like a rain map (about +0.3 ms and +5 draw calls on chapada). Free on a map that already rains. |
| Caveat | If the map's scenery lays its own surfaces over the road in the wet zones, those surfaces do not read the wetness and nothing shows. Leave the road visible in wet zones, or give that look to the scenery's own surfaces. |

```js
surf: { zones: [[14, 19, 'damp', 0.5]] },
th: { wetVisible: 1 }
```

### `th.reflectionWater`: standing water

`th: { reflectionWater: 1 }` (or a strength). The screen reflections follow what still water really returns: 2 % seen from above, a mirror at grazing angle (Schlick), and the reflection replaces the surface's colour instead of being added to it. Near the car one sees into the water, far away it mirrors the scenery. The mirror is not still: four scrolling waves tilt its normal (slope `RIDES` each in `game.js`, stronger around the view's car when it moves), and the waves too fine for a pixel smear the reflection taller instead of shimmering. For a map with a real sheet of water (`autoroute`); wet asphalt keeps the default. A scenery surface joins the reflection pass by leaving 0.5 in the target's alpha (see the water material in `scenery-autoroute.js`). Cost: none beyond the reflection pass.

### `th.gloss`: road shine

Road gloss (sun and luminaire reflection). Default 0.08 (0.2 under rain). Lower values mean less sun reflection (chapada: 0.02).

### `M.wide`: width, wider or narrower than `W`

`M.wide = [[a, b, w], ...]` sets the half-width `w` between track points a and b, blended over 60 m on each side; elsewhere `W`. A half-width below `W` narrows the track between the two points.

```js
{ id: 'plage', W: 8, tun: [26, 34], wide: [[27, 33, 5]] }   // 10 m walkway in the cenote cave
```

Use a value below `W` only under a free-form tunnel (see "Tunnel and hall"), where the engine floor follows `s.w`: in the open, the road ribbon and the engine's guardrails stay at `W` and the scenery would have to cover the extra strip. Check with `node tests/test-maps.js` (autopilot lap, 0 crashes).

### `M.shoulder`: drivable ground between the asphalt and the walls

`M.shoulder = [width, surface]` pushes the walls back by `width` metres on each side of the road. The strip is drivable and slows the car (`surface` is an entry of `SURF` in `sim.js`, `'verge'` by default). The reference lap and the rivals stay on the asphalt, so times do not change. The shoulder closes over 60 m before a tunnel or a rollable wall. `th.shoulder = [texture, ...settings]` draws it.

```js
{ id: 'egee', shoulder: [4], th: { shoulder: ['shoulder', '#c09c72', '#a5845e', '#d6b68c', '#e4d4ae'] } } // base, dark, light, edge line; a sixth value 1 = 2 m slabs
```

A scenery that draws the road itself must lay it at `s.a`, not `s.w`, or it covers the shoulder.

The scenery receives `h.W` with the shoulder included, so what it places from `W` or `s.w` moves back by itself; objects at fixed coordinates do not. The asphalt half-width is `s.a`. Compare two widths with `node tools/novice.js <map>`.

### `th.wall`: material of the walls along the road

`th.wall = [texture, ...settings]` replaces the `guardrail` texture, with the top of the wall on the left of the drawing. `capWall` (`cap, face, joint`) is a low wall with a continuous pale cap and a darker face. Default: `guardrail`. A scenery that draws its own walls (`egee`, `givre`) must read it itself.

```js
th: { wall: ['capWall', '#ffffff', '#5c6c8c', '#3e4a66'] }
```

### `M.obst`: solid boxes on the drivable ground

`M.obst = [[x, z, halfWidth, halfLength, ry, y, ...], ...]` (map metres, like `pts`) declares solid boxes the cars collide with: wrecks, rubble, trees, piers, whole city blocks. `ry` turns the box like a three.js `rotation.y`. `y` is the altitude of its foot: give it where the track passes over or under itself, the box then only counts for the samples within 4 m of that altitude. Entries may carry more values after `y`. Read in `src/engine/sim.js`: `buildTrack` files the boxes per sample (`T.obst`), `step()` pushes a car's two circles out of them like the piers of `M.place`, and the autopilot's path keeps 2.1 m clear of them, in the gap nearest the axis of the road. `?hitbox` draws them. A map without `M.obst` is untouched.

Set `M.prow` with it: `prow: 0.35` turns the push of any face or end that stands across the road to the side the car is on, so that a box puts a car aside and never stops it dead. A box that stands against an edge always sends the car to the middle of the road. Autoroute is the only user: its wrecks lean at 11 to 24 degrees, one corner against the parapet and the whole of them on the road side of it, or stand alone in the middle at a slant. Entries 8 and 9, `rx, rz` (a point on the axis of a pair of boxes: each half then only pushes the cars on its own side) are free for a pointed island. See `lean` and `mid` in `src/data/maps.js`. The bends are drawn on the road's own walls (`M.wide`) by rows of wrecks, and what stands behind that line is listed in `M.decor` (same entries as `obst`, plus a name and a height; the simulation ignores it). `tests/test-maps.js` checks that nothing of the decor reaches into the lane, that the edge has no step, and that cars thrown at the edges from all over the lap are never stopped nor trapped. Beware of two `M.wide` stretches that overlap, one wider than `W` and one narrower: the narrower one cuts the other short, which makes a step.

### `th.chev`, `th.chevTex`, `th.chevExcept`, `th.chevK`: corner chevrons

- `th.chev: 1` places chevrons on the outside of corners, every 12 m once the radius is under 167 m.
- `th.chevTex`: catalogue texture used instead of `chevron` (yellow and black). Receives the same setting (0 or 1: the direction). Example: `chevronGES`, red on white.
- `th.chevExcept: [[a, b], ...]`: no chevrons between track points a and b, for a passage the scenery already guides.
- `th.chevK`: curvature threshold above which a chevron is placed. Default 0.006 (radius 167 m); 0.02 keeps signs only in corners under 50 m radius.

```js
th: { chev: 1, chevTex: 'chevronGES', chevExcept: [[27, 33]], chevK: 0.02 }
```

### `th.withoutCones` / `th.cones`: no cones at corner entries

`th.withoutCones: 1` (or `th.cones: 0`): the engine places no cones or bins at corner entries. Default: cones placed (`th.nObjects`, 14 by default, sets how many).

### `th.small` / `th.withoutSmall`: small breakable objects along the edge

`th.small: [[kind, i0?, i1?], …]`: kinds of `src/render/shapes-small.js` that suit the place, everywhere or between two samples. The engine places them in groups of three against the edge, never inside a bend nor on the gold lap. `th.withoutSmall: [[i0, i1], …]`: none there. Choose five or six kinds; a new kind is one line in `shapes-small.js`.

```js
th: { small: [['fish'], ['trap'], ['melons', 400, 700]], withoutSmall: [[750, 900]] }
```

### `th.startLine[3]`: start gantry shape

`th.startLine: [accent, frame, text, 'startJungle']`: the fourth value names another start-gantry shape (same zones as `startLine`). Default: the steel gantry.

## Tunnel and hall

Free-form tunnel: `th.tun.h`, `vault`, `opn`, `spokes`; width comes from `M.wide`.

```js
{ id: 'cenote', tun: [30, 35], wide: [[30, 35, 16]],     // width: M.wide (walls of the physics in src/engine/sim.js)
  th: { tun: { ...usualTunnel,
    h:     [[0, 9], [0.3, 20], [0.55, 26], [0.8, 16], [1, 9]],  // height under the keystone (m)
    vault: [[0, 1], [0.3, 9], [0.55, 13], [0.8, 7], [1, 1]],    // vault rise (m), 0 = flat ceiling
    opn:   [[0.4, 0.46], [0.56, 0.6]],                          // ceiling openings
    spokes: '#fff0c8',                                          // one light column per opening
  } } }
```

`f` is 0 at the tunnel entrance and 1 at the exit. `h` and `vault` accept a number, keys `[[f, value], ...]` that are interpolated, or a function `(f, s) => value`.

| Option | What it does | Default |
|---|---|---|
| `tun.h` | Height under the keystone (m). | 8 |
| `tun.vault` | Vault rise (m); 0 = flat ceiling. | 0 |
| `tun.opn` | Ceiling openings `[[fa, fb], ...]`. Under an opening: no vault, no hull (you see the sky), no luminaire. | none |
| `tun.spokes` | Colour of an additive light column per opening, leaning toward the sun and reaching the floor, with a luminaire marking its foot. | off |
| `tun.raysK` | Opacity (so brightness) of the light columns. | 0.55 |
| `tun.ambient` | Share of ambient light on floor, walls and vault (the rest comes from luminaires). City walls (`th.alarm`) keep 0.85. | 0.55 (`TUN_AMB`) |
| `tun.day` | Share of sun and sky kept by what stands in the tunnel (1 = nothing goes dark). For an open cave whose scenery makes the rock (`without: ['walls']`): trees and wood under the porches and shafts stay lit. Without it, anything in the tunnel that is not self-lit keeps a quarter of the sky light and no sun. What is outside is never darkened, wherever the camera is. | 0 |
| `tun.without` | What the engine does not place: `'gates'` (both portals), `'lamps'` (fixture and emergency housings; the lights stay), `'lights'` (no fixture light at all: only the daylight of the openings remains), `'walls'` (free-form tunnel only: no walls, vault or hull; floor, lights, black and light columns remain, and the map's scenery makes the hall). | none |
| `tun.gloss` | Tunnel floor shine. | 0.3 |
| `tun.tex` | Textures of walls and vault, in place of `wallFace` and `ceiling` (they receive the same arguments, free to ignore them): `['rockCave', 'rockCave']`. | `wallFace`, `ceiling` |
| `tun.shard` | The eye adapts to a tunnel this many times lighter than its paint (1.5: the adapted tunnel is shown ×1.5); see `th.eye`. | 1 |

Behaviour once `h`, `vault` or `opn` is set:

- Floor, walls, hull and luminaires follow the drivable half-width `s.w` (the walls of `src/engine/sim.js`, given by `M.wide`) instead of `W`.
- The vault is a 10-facet half-ellipse from the springing (`h - vault`) up to the keystone (`h`).
- Portals scale to the width and height of the entrance.
- Collisions: `src/engine/sim.js` already holds the car inside `s.w`; nothing to add.
- Camera: stays under the ceiling when `h` is at least 6 m (the racing camera is about 3.2 m up). The ceiling has no collision: a jump in a low tunnel goes through it.
- The sun stays off throughout the tunnel, shadow included (light comes from the columns and luminaires). There is no dedicated water-floor option: the map's scenery places its own water.
- Cost: a few extra draw passes (the vault is cut into pieces by the openings and each column is one pass). The vault itself is one pass: fixed-scenery merging already fuses each opaque still facet with the other ribbons of its material, per 500 m tile.

### `tick.indoor(i)`: a hall or underground built by the scenery

A map whose hall or underground is scenery (no engine tunnel, `M.tun` null) can still have it treated as indoors: the tick its scenery returns carries `tick.indoor = i => 0..1` (the level at track sample `i`, 1 = an engine tunnel, with its own ramps at the mouths). The engine takes the larger of this level and its own tunnel: sun and sky light fade, the fog slides to `th.tun.fog` (give `th.tun = { fog }` alone: nothing is built without `M.tun`), the eye adapts (`th.eye`), and the sound takes the tunnel reverb and the `AMBZ { tun: 1 }` bed. The light then comes from the `h.emis` lamps of the scenery. Used by area51 (`scenery-area51-vie.js`), lune and volcan. Default: none.

The light is darkened where the hall is, not when the camera is in it (see "Indoor mask" below), so the engine needs the hall's footprint: `tick.indoorW = i => half-width in metres` at sample `i` (default: the drivable half-width `s.w` + 4 m) and `tick.indoorH` = its height in metres (default: 1.2 × `s.w`, at least 12 m). A wall or a roof left outside the footprint is lit as outdoors: it washes out when the eye is adapted to the hall. Give both for a hall much wider or higher than its road.

### Indoor mask and what the eye sees

The engine draws, once per map, a top-down image of the tunnel (its samples, its width, its height under the vault) and of the `tick.indoor` halls. Every material reads it per pixel. A point under it loses the sun and three quarters of the sky light (`tun.day` keeps them), takes the tunnel fog, and is exposed as indoors; a point outside keeps daylight and the outdoor fog whatever the camera does. The sky always keeps its colour (the old `tun.skyDay` is no longer read). The eye (`th.eye`) then decides how each side is shown:

- from outside, the tunnel is `eye.tun` times darker than its paint: a dark mouth;
- on entering, it stays that dark, then brightens to its painted look as the eye adapts (time constant `blackM`);
- from inside, the exit and anything seen through an opening are shown up to `glare` times brighter: a bright patch;
- on leaving, the whole outside is that bright, then settles (time constant `clair`).

The glare is a veil, not a gain: dark tones are multiplied, light ones are pushed towards white without clipping, so road marks stay readable. A map with no tunnel and no hall has no mask and no extra shader line. Cost: one texture read per pixel on maps that have one.

### `th.eye`: eye adaptation

`th.eye = { tun, blackM, clair, glare }` (none required). Visible without the `net` capture style only (the darkening of what is indoors shows in every style).

| Field | What it does | Default |
|---|---|---|
| `tun` | True tunnel light relative to outside. Closer to 1: the mouth is less dark from outside, the entrance darkens less, the exit dazzles less. | 0.4 |
| `blackM` | Time constant (s) toward dark: how long the tunnel stays too dark after entering (about twice this). | 0.7 |
| `clair` | Time constant (s) toward light: how long the outside dazzles after leaving (about twice this). | 0.8 |
| `glare` | Cap of the dazzle (×). | 2.5 |

A tunnel painted dark whose road is lost on entering: raise `tun` (autoroute: 0.55). A hall that should hardly change anything: `tun: 0.7`. A night map can set `tun` above 1 (the tunnel is the bright place): entering dazzles, leaving is dark.

```js
th: { tun: { ...usualTunnel, raysK: 0.35, ambient: 0.7 },   // quieter columns, lighter vault
      eye: { tun: 0.7 } }
```

## Water

`h.water(y, o)`, called by the map's scenery, lays one horizontal water surface at height `y` and returns its mesh (a `ShaderMaterial`: it has no `map` to slide; wind and flow are options). Per pixel it gives:

- the mirror image of the scenery and the sky (boats, cliffs, facades, lamps), displaced by the ripples;
- a Fresnel term: clear and showing the bed or the road close to the camera, a mirror at grazing angles;
- the sun as a glitter path, and a lit and a dark flank on each ripple;
- ripples from three layers of one filtered normal map that slide across each other and flatten with distance (no shimmer on the 270-line grid; linear filtering is accepted on water);
- depth colour (`shallow` over a bed close under the surface, `deep` beyond) and shore foam where the water meets land, quay walls, hulls and wrecks.

```js
const sea = h.water(SEA, { z: -550, depth: 9, clarity: 3, shallow: 0x35c6c2, deep: 0x0c3f7a, wind: [0.8, 0.5] });                  // egee: sea and harbour
const water = h.water(0, { size: [900, 2000], x: 725, bounds: [275, -1000, 1175, 1000], depth: 1, top: 1, clarity: 0.45, foam: 0.14, rough: 0.1, lift: 8 }); // autoroute: 30 cm of flood over the lane
```

| Option | What it does | Default |
|---|---|---|
| `size`, `x`, `z` | Size of the plane `[width, depth]` and its centre. | `[12000, 12000]`, 0, 0 |
| `shallow`, `deep` | Colour of the water over a close bed, and of deep water. | turquoise, navy |
| `clarity` | Depth (m) at which the bed is two thirds hidden. Low: opaque water; high: the bed shows far out. | 2.5 |
| `depth` | Depth range (m) the bed map records; deeper reads as `deep`. Keep it above anything that lies beneath the water and is not its bed (a tunnel under a flooded street). | 8 |
| `top` | Height (m) over the water above which things are not part of the shore (bridges, tree crowns, lamp heads). | 1.5 |
| `bounds` | `[x0, z0, x1, z1]` of the bed map (2048 px at most on its long side, 0.5 m per pixel at best). Beyond it: deep water. | the track and 500 m around |
| `foam`, `foamCol` | Width of the shore foam, as a water depth in m (0 = none), and its colour. | 2.5, white |
| `ripple`, `rough` | Size of the ripples (m per repeat of the pattern) and their strength. Still water: `rough: 0.1`. | 9, 0.6 |
| `wind`, `flow` | Direction `[x, z]` and speed (repeats per second) of the ripples. | `[0.7, 0.3]`, 0.035 |
| `glitter` | Strength of the sun's glitter. | 1 |
| `sky` | Zenith colour reflected when the mirror is off (the horizon is the fog colour). | fog colour × 0.55 |
| `mirror: 0` | No mirror render for this surface's map: the sky's two colours instead. | on |
| `lift` | Depth offset, for water a few centimetres over a road (it would show through at a distance). | 0 |
| `order` | `renderOrder` of the plane. | 2 |

How it is made, and what it costs:

- **Bed map**, once, on the first frame: the scene is drawn twice from above by a flat camera into one image (from high up, then from `top` over the water), each pixel writing its height. Moving scenery is recorded where it stands at that moment. No cost afterwards.
- **Mirror**, every frame and per view: the scene is drawn once more, seen by the camera reflected under the water, into a target half the size of the view (240 × 135). This is the cost: the draw passes of the scene a second time whenever the camera is above the water and not in a tunnel. Measure a map with `node tools/bench-quick.js <map>` against `OPT='{"th":{"waterMirror":0}}' node tools/bench-quick.js <map>`.
- **The surface itself**: one draw pass, about 8 texture reads per pixel.
- **Switches**: `th.waterMirror: 0` (map) or `?mirror=0` (URL) drop the mirror render and keep everything else; the scenery keeps its old plane by not calling `h.water`.

Limits: one mirror per view, at the height of the map's first water (a map with water at two levels gets the first level's image on both). The engine's dynamic lights (fixtures, headlights) do not light the water; they appear in it through the mirror. The wet-road reflections (`ssr`, rain maps) are separate and unchanged.

A shipped map opts in by replacing the line that creates its water plane with `h.water(level, { … })` and removing what animated the old texture (`flows(sea.material, …)`, a second translucent layer): plage, barrage, wangan, chapada and touge would each take one or two lines. Map-made foam strips can stay; set `foam: 0` if they double up.

## Feedback and particles

### `th.graze`: wall-scrape feedback

`th: { graze: 1 }`. When the car scrapes the wall above 15 m/s (the moment `src/engine/sim.js` fills the gauge, `NI.intoWall`), the HUD nitro gauge brightens and the segment being filled turns white, slightly raised, during the scrape and 0.3 s after. Scrape sparks exist on every map regardless. The sim calculation is not touched. Cost: none. At low fill the brightened gauge stays dull.

### `th.seaSpray`: lens spray

`th: { seaSpray: [[a, b, force], ...] }`. Between these track points, drops land on the lens as under rain of that force (spray from a waterfall or river). Reuses the rain's lens drops (final pass): same drops, same wind. 60 m fade at zone entry and exit. Default: off.

### `th.leaves`: dead leaves

`th: { leaves: [[r, g, b], ...] }`. Colours of the dead leaves each car lifts behind it outside water and tunnel (small sharp squares, 260 at most, one draw pass). Requires `th.dust` (it lives in its per-car loop); on a map without dust surfaces, `th.dust` only turns on the water spray of wet zones.

```js
th: { dust: [r, g, b], leaves: [[0.6, 0.4, 0.12], [0.4, 0.24, 0.1]] }
```

### `th.dustBallistic`: grains on parabolas instead of the dust plume

`th: { dust: [r, g, b], dustBallistic: { grav, rate, size, up } }` (lune: no air). Each car throws small opaque grains from its rear wheels; they fly with no drag, fall back, bounce once, lie still a moment and are reused (700 at most, one draw pass). `grav`: their gravity as a share of the map's (0.4); `rate`: grains per second for a followed car at full speed (50), twice as many in a slide, a third for the other cars; `size` in metres (0.2), capped on screen so a grain near the lens stays a grain; `up`: highest launch speed in m/s (3.5). A grain thrown while its car is in the air keeps the car's velocity and gravity: it stays beside the car down a jump. A landing after more than a quarter of a second in the air throws a ring. None in the engine tunnel nor where the scenery's `tick.indoor` is above 0.5. With the option the engine's three soft effects are off for the map: the dust plume, the tyre smoke of a slide and the puff of a landing. Requires `th.dust` (the grains' tint). Default: off.

### `th.vacuum`: no air for the sound

`th: { vacuum: 1 }` (lune). In `src/audio/audio.js`: the wind roar is silent at any speed, and once a car has been in the air for a quarter of a second its engine drops to a murmur until it lands (the tyres are already cut in the air). The engine is otherwise untouched. Default: off.

### `h.emis` returns its luminaire

`const l = h.emis(i, x, y, z, colour, range, strength);` returns the luminaire, and the engine rereads `l.c` (a `THREE.Color`) every frame: a campfire or brazier can flicker with its flame from the scenery's tick. Do not change `l.x`, `l.y`, `l.z`: distance sorting uses them.

### Splash on landing

`c.waterT` (time in water, scenery only) resets when the car is airborne, so landing in a fully flooded zone replays the bow-wave splash. Applies to any map with a jump into a full `damp` zone.

## Pitfalls

- An `InstancedMesh` that does not move is merged into the fixed scenery (a copy of each instance stays at rest). A batch whose instances are moved with `setMatrixAt` must carry `userData.dyn = 1`.
- Draw-pass counts vary by about 30 from one measurement to the next with the same code; do not read them as exact when benchmarking.
