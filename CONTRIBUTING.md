# Contributing

No build step, nothing to install except Node 22.12+ and Python 3 (local server). The tools that show or measure the game also need Chrome (`CHROME` gives its path); the generators say at the top what else they use. Issues and pull requests may be written in English or French; code, comments and docs are in English.

## Commands

| Command | Use |
|---|---|
| `python tools/capture.py 8123` | serves the game at <http://localhost:8123/>. A plain `http.server` lets the browser mix old and new scripts. It serves the copy of the game it belongs to, wherever it is started from: one server and one port per worktree |
| `sh tools/check.sh` | all the tests |
| `git config core.hooksPath tools/hooks` | once per clone: the tests run before each commit of code |
| `node tools/plan.js <map> <shot>` | a picture of one place on a map, before and after a change |
| `node tools/audit.js <map>` | what pictures do not show well: things on the road, in the air or buried, faces that flicker, and how empty each side of the lap is, next to four maps to match |
| `node tools/bench-quick.js --points [map]` | cost of a frame, against the budget |
| `node tools/live.js <map>` | the game as the player gets it: smoothness and sound |
| `node tools/render-music.js <ffmpeg> [file…]` | records the scores of the stations into the MP3s the game plays: run it after changing one |
| `node tools/loudness.js [map]` | the level of the stations, all measured the same way: run it after adding or remixing one |
| `node tools/load.js [map]` | loading time |

Every tool explains its options at the top of its file.

## Rules

- **Style**: plain JavaScript, dense, like the code around it. Do not reformat. Each file starts with a comment that says what it does. Comments give the why, the units and the traps, not what the line does.
- **Files**: no JavaScript at the root, and a script name is unique in the whole repo. A new script is declared in `src/data/map-assets.js`.
- **Shortcuts** with a known limit are marked `// shortcut: <limit>, <when to improve>`.
- **Simulation**: nothing random, no DOM, no drawing in `sim.js`. If a reference time in the tests moves, the physics changed: decide it, do not just update the test ([ADR 4](docs/adr/04-simulation-apart-fixed-step.md)).
- **Shared engine**: a new feature is off by default; the other maps must not change ([ADR 13](docs/adr/13-maps-as-data.md)): compare the output of `tests/test-maps.js` and a few pictures before and after. Try a map option with `?opt=<JSON>`.
- **Text on screen** is written in French capitals with their accents, with its English line in `src/engine/lang.js`. After new Japanese text, run `tools/font.py`.
- **Generated files** are not edited by hand: menu cards and previews, gold laps, the classic copy of three.js, instruments, recorded effects, font subset. The tool that makes each is in `tools/`.
- **A map goes on standby**: what must not run behind another map is stopped in `wakeup()` and comes back in `resumes()` (`game.js`). It is freed once two other maps have been shown: hold no reference to it outside `launchGame`.
- **Tests** check what can be seen from outside, not internal state. The look, how it sounds and the split screen display are not covered: look and listen.
- **Docs** say only what the code cannot. No list, count, constant or line number that would go stale. A new lasting choice is a decision in [docs/adr/](docs/adr/README.md).

## Performance

The target is a steady frame rate and sound that never cuts, solo and in split screen, on a laptop without a graphics card. The figures are in `tools/perf.js` and `tools/load.js`.

- Milliseconds drift with the machine: compare two versions back to back. Draw calls do not.
- Static scenery is merged by material, so share materials. Instance what is repeated.
- No detail smaller than a pixel, no shadow nobody sees, no allocation in loops that run every frame.
- Nothing should appear on screen for the first time during a race: shaders compile while loading.
- Too many sound nodes at once is heard as a dropout.
