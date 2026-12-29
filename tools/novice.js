// The simulated beginner (tests/novice-robot.js) on a map, against the clean autopilot: node tools/novice.js <map…>      (no argument: all the maps)
//   OPT='{"shoulder":[4]}' node tools/novice.js egee   → the same map with fields merged into it, as ?opt= does in the game
// It compares two versions of a map; its figures say nothing about how many times a real player hits a wall.
const THREE = require('../vendor/three/three.module.js'); globalThis.window = globalThis;
require('../src/data/maps.js'); require('../src/engine/sim.js'); require('../tests/novice-robot.js');
const merge = (a, b) => { const o = { ...a }; for (const k in b) o[k] = b[k] && b[k].constructor === Object ? merge(a[k] || {}, b[k]) : b[k]; return o; }, ids = process.argv.slice(2);
for (const id of ids.length ? ids : MAPS.map(m => m.id)) {
  const T = buildTrack(THREE, merge([...MAPS, ...DRAFTS].find(m => m.id === id), JSON.parse(process.env.OPT || '{}'))), a = novice(T, { laps: 1, pilot: 'auto' }), b = novice(T);
  console.log(`${id.padEnd(9)} autopilot ${a.done ? `${a.t} s, peak ${a.peak} km/h, ${a.hits} hits` : 'does not finish'} | novice ${b.done ? `${b.t} s, ${b.hits} hits (${b.perKm} per km), ${b.wall} s against a wall, ${b.off} s on the shoulder` : 'does not finish'}`);
}
