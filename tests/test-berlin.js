// The draft "berlin" (Road to Berlin): a road from A to B (M.sprint in maps.js, buildTrack and step() in sim.js). node tests/test-berlin.js
const THREE = require('../vendor/three/three.module.js'), assert = require('assert'); globalThis.window = globalThis;
require('../src/data/maps.js'); require('../src/engine/sim.js');
const M = DRAFTS.find(m => m.id === 'berlin'), T = buildTrack(THREE, M), { S, n } = T, H = 1 / 120;

// the road: 6.9 km, right angles in Berlin but no bend tighter than 30 m, the first bend to the left (toward -z)
const len = (T.fin) * T.len / n; assert(Math.abs(len - 6870) < 12, `length ${len}`);
const kMax = Math.max(...S.slice(5, T.fin).map(s => Math.abs(s.k))); assert(kMax < 1 / 30 && kMax > 1 / 40, `tightest bend ${1 / kMax} m`);
assert(M.pts[28][1] < -10, 'the map is mirrored'); assert(Math.abs(S[0].w - 8.5) < 0.1 && Math.abs(S[T.fin].w - 13) < 0.1, 'width at the start and at the finish');
for (let i = 0; i < n - 1; i++) if (i !== T.seam) assert(Math.hypot(S[i + 1].x - S[i].x, S[i + 1].z - S[i].z) < 2.2, `a hole in the road at sample ${i}`);

// what stands in the way leaves a passage 6 m wide on one side at least
for (const [x, z, hx, , , , kind] of M.obst) { const i = S.reduce((b, s, i) => Math.hypot(s.x - x, s.z - z) < Math.hypot(S[b].x - x, S[b].z - z) ? i : b, 0), s = S[i], d = (z - s.z) * s.tx - (x - s.x) * s.tz; assert(s.w + Math.abs(d) - hx > 6, `${kind} at sample ${i}: ${s.w + Math.abs(d) - hx} m to pass`); }

// a lap: the autopilot reaches the finish without a wall, the lap counts, and the car is back on the start line, rolling
{ const c = newCar(T); let t = 0, hits = 0, far = 0; while (c.dist < n && t < 400) { step(c, autopilot(c, T), T, H); t += H; hits += c.hit > 0; if (c.dist > 0) far = Math.max(far, c.idx); }
  assert(!hits && t > 120 && t < 160, `lap ${t} s, ${hits} hits`); assert(Math.abs(c.dist - n) <= 3 && c.idx < 3 && c.vf > 5 && far < T.fin, `after the finish: sample ${c.idx}, ${c.vf} m/s`); console.log(`OK  berlin: ${Math.round(len)} m, autopilot ${t.toFixed(1)} s from standstill`); }

// the same lap in drifts and on nitro, the engine past its limiter: faster than the clean one, and no broken number
{ const c = newCar(T), drive = driveSkid(T, 1, 1.2, 0.9, 0.3); let t = 0, drift = 0; while (c.dist < n && t < 400) { step(c, drive(c), T, H); t += H; drift += c.dd ? H : 0; assert(Number.isFinite(c.x + c.vf), `a broken number at sample ${c.idx}`); }
  assert(t < 145 && drift > 15, `drifting lap ${t} s, ${drift} s of drift`); console.log(`OK  berlin: drifting lap ${t.toFixed(1)} s, ${drift.toFixed(0)} s in a drift`); }

// a race: one lap, everybody finishes and stops on the run-out, nobody goes back to the start
{ const R = newRace(T, M.laps, [0.95, 0.92, 0.9], 0, { launch: true, diff: DIFF[1] }); let t = 0; const idle = { steer: 0, gas: 0, brake: 0 };
  while (t < 420 && !(R.cars.every(c => c.ending) && R.cars.every(c => Math.hypot(c.vx, c.vz) < 1))) { stepRace(R, R.cars.map((c, i) => i ? idle : autopilot(c, T)), H); t += H; }
  for (const c of R.cars) assert(c.ending && c.idx >= T.fin && c.idx <= T.seam, `race: a car at sample ${c.idx}, ending ${c.ending}`); console.log(`OK  berlin: race over in ${t.toFixed(0)} s, four cars stopped past the finish`); }
