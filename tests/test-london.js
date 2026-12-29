// The draft "london" (Black Smoke): a closed 5 km lap taken from a plan, raced over two laps. node tests/test-london.js
const THREE = require('../vendor/three/three.module.js'), assert = require('assert'); globalThis.window = globalThis;
require('../src/data/maps.js'); require('../src/engine/sim.js');
const M = DRAFTS.find(m => m.id === 'london'), T = buildTrack(THREE, M), { S, n } = T, H = 1 / 120;

// the road is the one of the plan: length, tightest bend, first bend to the right (clockwise), width within what reads and drives well
assert(Math.abs(T.len - 5000) < 10, `length ${T.len}`); const kMax = Math.max(...S.map(s => Math.abs(s.k))); assert(kMax < 1 / 41 && kMax > 1 / 46, `tightest bend ${1 / kMax} m`);
assert(S[50].k > 0, 'the map is mirrored'); assert(S.every(s => s.w > 8.9 && s.w < 11.1), 'width out of range');

// the race lasts the 3 to 4 minutes of the plan, and the autopilot never touches a wall
{ const c = newCar(T); let t = 0, hits = 0; while (c.dist < M.laps * n && t < 400) { step(c, autopilot(c, T), T, H); t += H; hits += c.hit > 0; }
  assert(!hits && t > 180 && t < 215, `race ${t} s, ${hits} hits`); console.log(`OK  london: ${M.laps} laps in ${t.toFixed(1)} s on autopilot, ${hits} hits`); }
