# Architecture

An arcade racing game in the browser: solo, split screen, or online peer-to-peer. A static site, no build step. This page says where things live and how they meet; why it is so is in [adr/](adr/README.md). The details are in the comment at the top of each file.

| Read | When |
|---|---|
| [../CONTRIBUTING.md](../CONTRIBUTING.md) | before changing code: commands and rules |
| [ART-STYLE.md](ART-STYLE.md) | before changing what is seen |
| [MAKING-A-MAP.md](MAKING-A-MAP.md) | to make or rework a map |

## Where things live

| Folder | Content |
|---|---|
| `index.html` | the game page: title, then the loader |
| `src/data/` | maps and radio stations, list of scripts to load, generated gold laps and menu cards |
| `src/engine/` | simulation, session, rendering, damage, online, input, language |
| `src/render/` | shared textures, shapes, scenery placers, cars, crowd, menu |
| `src/maps/<map>/` | textures, shapes and scenery of one map |
| `src/audio/` | sound engine, generated samples, the music (`tracks/`) |
| `assets/` | fonts, pictures, menu videos, drum samples and recorded effects |
| `pages/` | web tools: sound bench, music editor, gamepad check, gallery of the shapes of a map |
| `tests/`, `tools/` | Node tests; benches, captures and generators, each with its usage at the top |
| `vendor/` | three.js (patched) and PeerJS |
| `local/`, `captures/` | ignored by git: reference material, tool output |

## Three layers

- **`sim.js`**: the track, the cars, the rivals, the race and its damage. It runs under Node.
- **`session.js`**: the flow of a game on top of it: start, finish, points, records, medals, cups and series. Also runs under Node; storage is passed in.
- **`game.js`**: draws, plays, reads the inputs, and calls the other two. It is one long function, `launchGame(map)`, cut in sections: search for `// ----------`.

Around them: `network.js` replaces the step of the race when online, `devices.js` gives every input device the same form, `destruction.js` and `damage-*.js` show what breaks.

## Loading

1. `index.html` shows the title and loads the list of scripts, the font of the logo, then the loader.
2. The loader fetches the shared scripts in parallel and runs them in order.
3. `launchGame` runs the menus on an empty stand-in map. START adds the scripts of the chosen map, and the few it borrows from others, then `launchGame` builds that map.
4. The videos of the menu load for the row the player rests on, the radio stations with their map. The sampled notes, the recorded effects, PeerJS and the debug tools load when they are first needed.

Changing map puts the current one on standby and builds or resumes the other. Only the last two maps shown stay in memory: nothing global may hold a game instance, or it never leaves. The renderer and the sound engine are shared.

## One frame

Read the inputs, advance the simulation by as many fixed steps as the elapsed time allows, move the drawn cars forward by the remainder, then draw each player's view and its interface.

## Where to tune

The settings of one map are in its entry in `src/data/maps.js`, most of them described at the top of that file; its drift medals are in `game.js` (`GLM`). Handling, nitro, surfaces, rivals and the wear of the cars are constants in `sim.js`; the strength of walls is in `destruction.js` (materials) and `damage-walls.js`. Light and the retro look are at the start of `game.js`.
