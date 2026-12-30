// The draft "dante" (Dante's Descent): a road from A to B with two free falls (M.jumps with an exit, buildTrack in sim.js). node tests/test-dante.js
const THREE = require('../vendor/three/three.module.js'), assert = require('assert'); globalThis.window = globalThis;
require('../src/data/maps.js'); require('../src/engine/sim.js');
const M = DRAFTS.find(m => m.id === 'dante'), T = buildTrack(THREE, M), { S, n } = T, H = 1 / 120;
const near = p => S.reduce((b, s, i) => Math.hypot(s.x - p[0], s.z - p[1]) < Math.hypot(S[b].x - p[0], S[b].z - p[1]) ? i : b, 0), lips = M.jumps.map(([p]) => near(M.pts[p]));
assert(M.pts[60][1] > 0, 'the map is mirrored: it first goes to the right'); assert(Math.max(...S.slice(0, T.fin).map(s => Math.abs(s.k))) < 1 / 38, 'a bend is too tight');

// the walls follow the road on a map from A to B too; each thing in a hall leaves a way 8 m wide between it and one wall at least, and one in the middle leaves a way on both sides
for (const s of S) assert(s.wl > s.a - 0.1 && s.wr > s.a - 0.1, 'a wall stands on the road');
M.obst.forEach((o, k) => { const s = S[near(o)], d = (o[1] - s.z) * s.tx - (o[0] - s.x) * s.tz, L = s.wl + d - o[2], R = s.wr - d - o[2], [m, side] = M.things[k]; assert(Math.abs(side) === 1 ? Math.max(L, R) > 8 : Math.min(L, R) > 8, `thing at ${m}: ${L.toFixed(1)} m on its left, ${R.toFixed(1)} m on its right`); });
// one thing at a time in the middle of the road: after a bend there is time to see the next one
{ const mid = M.obst.filter((_, k) => Math.abs(M.things[k][1]) !== 1).map(near).sort((a, b) => a - b); mid.forEach((i, k) => assert(!k || i - mid[k - 1] >= 60, `two things in the middle ${(i - mid[k - 1]) * 2} m apart, at sample ${i}`)); }

// each fall, from a crawl to flat out: one flight, a landing in the shaft before the next bend, no wall, and the car drives on
for (const lip of lips) for (const v of [18, 25, 33, 40, 48, 56, 62, 68]) { const s = S[lip - 10], c = newCar(T); Object.assign(c, { x: s.x, y: s.y, z: s.z, th: Math.atan2(s.tz, s.tx), vx: s.tx * v, vz: s.tz * v, vf: v, idx: lip - 10, dist: lip - 10 }); let t = 0, flights = 0, at = 0, was = 0, v0 = 0;
  for (; t < 12; t += H) { v0 = Math.hypot(c.vx, c.vz); step(c, { ...autopilot(c, T), nitro: false }, T, H); if (!c.air && was > 0.4) { assert(Math.hypot(c.vx, c.vz) > v0 - 0.5, `the landing at ${v} m/s costs speed`); flights++; at = (c.idx - lip) * 2; } was = c.air ? c.airT : 0; // (a skip of a few tenths over the crest of the landing slope is no flight)
    assert(!c.hit, `a wall in the fall at ${v} m/s`); }
  assert(flights === 1 && at > 20 && at < 280 && c.vf > 20, `fall at sample ${lip}, ${v} m/s: ${flights} flights, lands ${at} m further, then ${c.vf} m/s`); }

// a run: the autopilot reaches the finish without a wall, then is back on the start line
{ const c = newCar(T); let t = 0, hits = 0; while (c.dist < n && t < 400) { step(c, autopilot(c, T), T, H); t += H; hits += c.hit > 0; } assert(!hits && t > 150 && t < 185 && c.idx < 3, `run ${t} s, ${hits} hits, sample ${c.idx}`); console.log(`OK  dante: ${Math.round(T.fin * T.len / n)} m, autopilot ${t.toFixed(1)} s from standstill`); }

// in drifts: it finishes, and no broken number
{ const c = newCar(T), drive = driveSkid(T, 1, 1.2, 0.9, 0.3); let t = 0, drift = 0; while (c.dist < n && t < 500) { step(c, drive(c), T, H); t += H; drift += c.dd ? H : 0; assert(Number.isFinite(c.x + c.vf + c.y), `a broken number at sample ${c.idx}`); } assert(c.dist >= n, 'the drifting run does not finish'); console.log(`OK  dante: drifting run ${t.toFixed(1)} s, ${drift.toFixed(0)} s in a drift`); }

// a race: everybody finishes and stops on the run-out
{ const R = newRace(T, M.laps, [0.95, 0.92, 0.9], 0, { launch: true, diff: DIFF[1] }), idle = { steer: 0, gas: 0, brake: 0 }; let t = 0; while (t < 420 && !(R.cars.every(c => c.ending) && R.cars.every(c => Math.hypot(c.vx, c.vz) < 1))) { stepRace(R, R.cars.map((c, i) => i ? idle : autopilot(c, T)), H); t += H; }
  for (const c of R.cars) assert(c.ending && c.idx >= T.fin && c.idx <= T.seam, `race: a car at sample ${c.idx}, ending ${c.ending}`); console.log(`OK  dante: race over in ${t.toFixed(0)} s, four cars stopped past the finish`); }
