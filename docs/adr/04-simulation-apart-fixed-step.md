# 4. The simulation is apart from rendering, at a fixed step

**Context.** Lap times, medals, ghosts, tests and online play all need the same car on every screen and at every refresh rate.

**Decision.** `src/engine/sim.js` holds the track, the cars and the race. It has no DOM, no rendering, no random number and no global map, and only ever advances by one fixed step. `game.js` calls it as many times as needed, then moves the drawn cars forward by the time left over.

**Consequence.** Races run under Node, without a browser. The simulation reads nothing of what is drawn; from the look of a map it takes only the rain, which changes the grip. A change that moves a reference lap is a decision: it invalidates records, gold ghosts and challenge links, so bump `CHALLENGE_V` in `sim.js` and the `vpr8.` prefix of the saved records (search for it: it is written in several places), then rebuild the gold laps.
