# Making a map

For a new map or a deep rework. The author validates three times, each time on something playable; nothing of the next phase starts before.

Why this order: a layout found boring under finished scenery sends all that scenery back to zero.

## 1. The idea

One page, accepted by the author before any code:

- the place, the hour, the light, the palette, and the mood in one phrase ("jungle adventure", not "jungle");
- what the player does at the wheel, and how it differs from the other maps;
- why a road is there;
- the zones in lap order, each with a landmark, a driving role, and how it blends into the next;
- one image the player will remember;
- for each important element, two real references and what it must not look like.

## 2. The playable blockout

The whole map with plain boxes at their final size, each with its name above it (`block` in `src/render/scenery.js`): layout, relief, water, scenery volumes.

- One driving intent leads. Alternate effort and rest; leave room to overtake and to drift.
- Corners can be read early. A blind one must be learnable.
- Relief has a function: a climb prepares, a crest reveals.
- Tune the gearbox so that the car is rarely at the limiter (`node tools/rpm.js <map>`).
- Look at the limits of the road with `?hitbox`: the car must only stop against something it sees. Where the scenery has nothing there, draw it on that very line: `limits` and `fence` in `src/render/scenery.js`.

Until then the map is a draft: its entry goes in `DRAFTS` of `src/data/maps.js`, not in `MAPS`. It opens with `?map=<id>` only, and nobody else sees it.

The author plays it. **Then layout, relief, water and blocks are frozen.**

## 3. The scenery

Each block is replaced within its own footprint, zone by zone, one file per zone so that several people can work at once. Nothing is placed outside a block, except road furniture. The author plays the complete still map.

Three separate things, three kinds of file:

- **textures**: what a surface looks like;
- **shapes**: the geometry, in metres, origin at the foot;
- **scenery**: where to put which shape with which texture.

Reuse a shape of another map before drawing a new one.

Every object a player can name is modelled in Blender: vehicles, people, animals, plants, landmarks, but also buildings, furniture and machines. Code builds what depends on the layout or is computed in the game (road, kerbs, walls along the track, ground, relief, water, smoke, lights, motion, placement), and volumes without detail: far silhouettes, and the blocks of a layout not yet validated. Repeated buildings are Blender modules (front, corner, roof) that code assembles. Older maps keep their shapes built in code until they are reworked.

A Blender script, `tools/blender/<map>.py`, writes the generated `shapes-<map>-blender.js`, and a second `shapes-` file wraps each model (`SHAPES.sculpt`). Then:

- give a repeated shape a light version for what stands far from the road;
- draw every zone of a shape, and give a deep foot to what stands on a slope;
- leave the materials in `h.scene.userData.skin`: `pages/gallery.html?map=<map>` shows every shape beside a person-sized post;
- pack the finished scenery into blocks with light versions (top of `src/render/cells.js`); what the tick moves or dims stays out of them;
- compare `node tools/plan.js <map> inventory` before and after: what breaks must not shrink without a reason.

To rework only the look of a map, change `th` and the scenery, nothing else in its entry: its reference lap must stay identical.

## 4. Life

Water, motion, animals, sound. One strong moment per zone beats ten details. Nothing moves or blinks at a braking point.

- Animate on the `dt` given to the scenery, not on the clock: pause must freeze everything.
- What moves does not collide. If it must, its position depends on race time only, or ghosts and online play disagree.

## 5. Performance

`node tools/bench-quick.js --points <map>`, before and after. Something the player would see disappear is the author's choice.

## Declaring the map

An entry in the `MAPS` array of `src/data/maps.js` (copy the theme of a close map: the engine expects its base fields), with its place in one of the cups (`CUPS`, same file: a map outside them is not in the menus), its files in `src/data/map-assets.js`, an English title in `src/engine/lang.js`, its landscape and surface in `src/render/menu-ui.js`, its small picture in `src/render/map-icons.js`. Then rebuild what is generated from the layout: `node tools/build-gold-laps.js <map>`, `node tools/build-menu-cards.js`, `node tools/build-menu-previews.js <map>`, then the same with `--clips` for the menu video. The tests say what is missing, except the video.

## Looking at it

`node tools/plan.js` shows a place, a zone or a whole lap in seconds, with a before and after. An object is accepted when it is recognised from the race camera at speed (`--burst=6 --step=15`); `--view=` only checks the model. Look at boards, not at single pictures, and use `--burst=6` alone for what flickers.

## Traps

- What moves, or shows and hides, carries `userData.dyn = 1`. Otherwise it is merged into the still scenery and frozen.
- Placement and `h.mat` draw from the same random sequence. Skipping a call moves everything after it; use `rand` inside a new texture.
- Shape and texture names are shared by the whole game: end them with the name of the map.
- Animating a texture moves every object that shares it.
- A surface laid over the road by the scenery hides its wetness.
- One tick serves all the split screen views and follows the first player. What depends on the car being looked at goes in `tick.view`.
- A zone between two points (ambience, haze with four values, spray, no chevrons) must not cross the start line: it would vanish without a word.
- The dynamic light takes `onBeforeCompile` of the materials it lights: a patch set there by a map is lost.
