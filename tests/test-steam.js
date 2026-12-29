// The draft "steam" (Indian Steam): a wide closed lap that passes under itself. node tests/test-steam.js
const THREE = require('../vendor/three/three.module.js'), assert = require('assert'); globalThis.window = globalThis;
require('../src/data/maps.js'); require('../src/engine/sim.js');
const M = DRAFTS.find(m => m.id === 'steam'), T = buildTrack(THREE, M), { S, n } = T, H = 1 / 120;

// the road is the one of the plan: length, tightest bend, width everywhere, first bend to the right
assert(Math.abs(T.len - 5118) < 12, `length ${T.len}`); const kMax = Math.max(...S.map(s => Math.abs(s.k))); assert(kMax < 1 / 42 && kMax > 1 / 50, `tightest bend ${1 / kMax} m`);
assert(Math.min(...S.map(s => s.w)) > 10.5, 'the road is too narrow'); assert(S[5].k > 0, 'the map is mirrored');

// a clean lap, then one in drifts: no wall for the autopilot, and the spiral never swaps its two levels (the sample moves on step by step, the car stays on its road)
for (const [name, make] of [['autopilot', () => c => autopilot(c, T)], ['drifting', () => driveSkid(T, 1, 1.2, 0.9, 0.3)]]) { const c = newCar(T), drive = make(); let t = 0, hits = 0, last = c.idx, drift = 0, top = 0;
  while (c.dist < n && t < 400) { step(c, drive(c), T, H); t += H; hits += c.hit > 0; drift += c.dd ? H : 0; top = Math.max(top, c.vf); const j = Math.abs((c.idx - last + n + n / 2) % n - n / 2); assert(j < 4, `${name}: jump of ${j} samples at ${last}`); last = c.idx; assert(Math.abs(c.y - S[c.idx].y) < 1.5, `${name}: ${c.y} m high at sample ${c.idx}`); }
  assert(t < (name === 'autopilot' ? 85 : 260) && (name !== 'autopilot' || !hits), `${name}: ${t} s, ${hits} hits`); console.log(`OK  steam: ${name} ${t.toFixed(1)} s from standstill, top ${(top * 3.6).toFixed(0)} km/h, ${hits} hits, ${drift.toFixed(0)} s in a drift`); }

// the race with the trains: what stands on the road is a solid box each, the moving trains keep their spacing on their track, and nobody is held up behind one
{ assert.strictEqual(M.things.length, M.obst.length); const q = traffic(T, 40).filter((k, i) => i % (T.trucks.length / T.trucks.filter(t => !t.rank).length) < 5); assert(T.trucks.every(k => k.rank < M.truck.cars));
  for (const k of q) assert(Math.abs(Math.abs((k.x - S[k.idx].x) * -S[k.idx].tz + (k.z - S[k.idx].z) * S[k.idx].tx) - 5.5) < 0.6, 'a train off its track');
  const R = newRace(T, 1); let t = 0; while (R.cars.some(c => c.dist < n) && t < 130) { stepRace(R, null, H); t += H; } assert(t < 110, `the last car takes ${t} s`); console.log(`OK  steam: four cars and the trains, all in after ${t.toFixed(1)} s`); }

// the events of the lap: each one once per lap, the fireworks on the last one only, nothing left on screen once it is over
{ require('../src/maps/steam/scenery-steam-events.js'); const pools = [], heard = [{}, {}, {}]; let lap = 0; window.SOUND = { brief: label => { heard[lap][label] = (heard[lap][label] || 0) + 1; }, cheers() { } };
  const tick = STEAM.events({ h: { THREE, M, T, scene: { add: m => pools.push(m) }, lapCount: () => 3, softPuffs: () => ({ emit() { }, step() { } }) }, S, N: n, at: m => Math.round(m / T.len * n) % n, hsh: () => 0.5 }), car = { idx: 0, dist: 0 };
  for (; car.dist < 3 * n; car.dist += 0.5) { lap = Math.floor(car.dist / n); car.idx = Math.floor(car.dist) % n; tick(1 / 60, car); if (car.idx === 1800) assert(pools.every(m => !m.visible), 'birds or papers never leave'); }
  delete window.SOUND; const { burstSteam: a, ...once } = heard[0], { burstSteam: b, ...again } = heard[1], { burstSteam: c, ...end } = heard[2]; assert.deepStrictEqual(once, { whistleSteam: 2, wings: 2, gull: 1, hornSteam: 2, furnaceSteam: 1 }); assert.deepStrictEqual(again, once); assert.deepStrictEqual(end, once); assert(a > 10 && a === b && c > b + 10, `cannons and fireworks ${[a, b, c]}`); console.log('OK  steam: every sector has its event, once per lap, fireworks on the last'); }
