<p align="center"><a href="https://rovis91.github.io/redline-racer/"><img src=".github/images/promo.jpg" alt="Redline Racer: night time attack, an arcade racer for the browser"></a></p>

<p align="center"><b><a href="https://rovis91.github.io/redline-racer/">▶ Play now in your browser</a></b> · no install, no download</p>

<p align="center"><img src=".github/images/circuits.jpg" alt="Twelve of the tracks"></p>

## How to play

Open the [live version](https://rovis91.github.io/redline-racer/) (or `index.html` locally) in a modern browser. Pick a track, the number of players and a mode in the main menu (arrows to move, Enter to confirm and start), then drive.

| Control | Keyboard | Gamepad |
|---|---|---|
| Accelerate / brake / steer | ↑ ↓ ← → or WASD (ZQSD on AZERTY) | ZR / ZL, stick |
| Handbrake (starts a slide) | Space | A |
| Nitro | X or N | X |
| Horn | G | − |
| Shift down / up (manual gearbox, chosen in the pause menu) | Q / E (A / E on AZERTY) | L / R |
| Back on track (hold 0.5 s) | B (split screen: B or Backspace) | right stick click (Joy-Con: Home / Capture) |
| Next radio station | C | left stick click |
| Mute music | M | |
| Copy a challenge link of your last lap | L | |
| Pause | Esc or P | + |
| Restart (one player) | R | |

Two to four players share one screen (two gamepads, two Joy-Cons, or the keyboard split in two: WASD on the left, arrows on the right). On a phone or a tablet, held sideways: slide the left thumb to steer, the right thumb holds BRAKE, DRIFT and NITRO (RESET, held, puts you back on track), and the car accelerates by itself (solo and online). To play online, choose ONLINE on the screen after the title and share the 4-letter room code or the link.

## Features

- **25 tracks**, each with its own layout, car, radio stations, scenery and HUD: a neon highway city, a mountain pass, a bay expressway, Paris at dawn, a Los Angeles canal at sunset, an indoor arena, a snowy pass, a dirt-road rally stage, a Persian bazaar, a dam, a lost jungle city, a beach, a Greek island, a secret desert base, rock pillars above the clouds, a volcanic island, a moon base, a drowned motorway, ancient Rome in a chariot, a river delta in a long-tail boat, the road to Berlin in a tank, a Himalayan railway on a steam engine, a 1973 villa as a robot vacuum, the nine circles of a mine in an ore cart and Victorian London on a steamroller.
- **Game modes**: **Grand Prix** (themed cups of five tracks, with points and a trophy per cup and difficulty) and **Free race** (your track, your laps, with or without AI rivals): race, WRECK (damage and takedowns), elimination or drift; alone without rivals, a time attack against the ghost of the next medal.
- **Up to 4 players** on one screen, or **online** races, peer-to-peer over WebRTC (a relay helps when two networks cannot reach each other): no account.
- **Driving model** inspired by a real Japanese GT: automatic or manual gearbox, drag starts (hold the revs in the green until GO), handbrake slides, nitro (keep filling a full gauge to charge a mega boost), slipstream, scenery and walls that break. In races, damage slows the car a little; in WRECK mode it can put you out.
- **Adaptive soundtrack**: three to five radio stations per track (eurobeat, trance, house, drum and bass, darksynth…), that react to how you drive.
- **Challenge links**: send a lap as a URL and your friend races your ghost.
- **Responsive circuit selection**: local scenery previews and track cards; a new circuit is prepared only after Start.
- Pixel-art 3D with [three.js](https://threejs.org); a static site with no build step.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Credits

- [three.js](https://threejs.org) (MIT), [PeerJS](https://peerjs.com) (MIT).
- Fonts Press Start 2P (with redrawn accents, renamed Redline Arcade) and DotGothic16 (SIL Open Font License).
- Drum samples: Roland TR-808 recordings by Michael Fischer (Technopolis, 1994), freely distributed by their author without a formal license; see `assets/samples/TR808.TXT`.
- Acoustic drums: Versilian Community Sample Library (CC0).
- Blows, tyres, nitro and crowds: recordings of the USC sound libraries given by Craig Smith on archive.org (CC0); see `assets/samples/CREDITS.md`.
- Instruments: FluidR3_GM (CC BY 3.0) and AKWF waveforms (CC0).
- Music of Roomba Rush, Dante's Descent and Black Smoke: generated on our own machine with [ACE-Step 1.5](https://github.com/ace-step/ACE-Step-1.5) (MIT), then chosen by ear, cut and mastered.
- Recorded instruments in the packed tracks: samples from jRhodes3d - https://github.com/sfzinstruments/jlearman.jRhodes3d ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), played and mixed); virtuosity_drums, growlybass and black-and-green-guitars by Versilian Studios and Karoryfer Samples, and "80's Power Snare" by YellowTree on Freesound (CC0).
- Cars have invented names; their specs are inspired by real cars. Tracks, scenery, station names and music are original.

## License

[MIT](LICENSE) for the game code. Third-party components keep their own licenses (see Credits).
