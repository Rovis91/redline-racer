// Mekong Rush: a closed channel on flat water, at the centre line and widths of its plan (maps.js). node tests/test-mekong.js
const THREE = require('../vendor/three/three.module.js'), assert = require('assert'); globalThis.window = globalThis;
require('../src/data/maps.js'); require('../src/engine/sim.js');
const M = MAPS.find(m => m.id === 'mekong'), T = buildTrack(THREE, M), { S, n } = T, H = 1 / 120;

// the channel is the one of the plan: 5.6 km, flat, 22 to 64 m wide, no bend under 40 m, first bend to the north (toward -z); in the town (points 75 to 108), canals under 10 m from quay to quay, whose corners can still be steered through
assert(Math.abs(T.len - 5600) < 10, `length ${T.len}`); assert(S.every(s => Math.abs(s.y) < 1e-6), 'the water is flat');
const town = i => i >= 750 && i <= 1080, out = S.filter((s, i) => i < 690 || i > 1160), w = out.map(s => 2 * s.a), kMax = Math.max(...out.map(s => Math.abs(s.k))); assert(S.every((s, i) => !town(i) || s.wl + s.wr < 10 && s.wl + s.wr > 9), 'the canals of the town are narrow'); assert(S.every(s => Math.abs(s.k) < 1 / 20), 'a corner of the town is too sharp');
assert(Math.min(...w) > 20 && Math.max(...w) < 64.5 && Math.max(...w) > 63, `width ${Math.min(...w)} to ${Math.max(...w)}`); assert(kMax < 1 / 40, `tightest bend ${1 / kMax} m`);
assert(M.pts[13][1] < -10, 'the map is mirrored');
// two parts of the lap never share water, bank to bank: each point stays in its own channel
for (let i = 0; i < n; i += 5) for (let j = i + 100; j < n - 100 + i && j < n; j += 5) assert(Math.hypot(S[i].x - S[j].x, S[i].z - S[j].z) > S[i].w + S[j].w, `the river meets itself at samples ${i} and ${j}`);
assert(out.every(s => Math.min(s.wl, s.wr) > s.a + 5), 'open water on both sides of the channel');

// what stands in the water leaves the channel free: nothing solid within 1 m of it
{ const low = M.obst.filter(([x, z, hx, hz, a]) => S.some(s => { for (const [u, v] of [[1, 1], [1, -1], [-1, 1], [-1, -1], [0, 1], [0, -1]]) { const px = x + Math.cos(a) * u * hx + Math.sin(a) * v * hz - s.x, pz = z - Math.sin(a) * u * hx + Math.cos(a) * v * hz - s.z; if (Math.abs(px * s.tx + pz * s.tz) < 1.1 && Math.hypot(px, pz) < s.a + 1) return true; } return false; }));
  assert(low.length === 0, 'in the channel: ' + JSON.stringify(low)); }

// a flying lap of the autopilot, which keeps to the channel: no wall, at the pace asked for (under twice the first version, 173 s)
{ const c = newCar(T); let t = 0, t0 = 0, hits = 0; while (c.dist < 2 * n && t < 600) { step(c, autopilot(c, T), T, H); t += H; hits += c.hit > 0; if (c.dist >= n && !t0) t0 = t; }
  assert(!hits && t - t0 > 87 && t - t0 < 110, `lap ${t - t0} s, ${hits} hits`); console.log(`OK  mekong: ${Math.round(T.len)} m, flying lap ${(t - t0).toFixed(1)} s`); }

// the boat turns without drifting: at full lock and full speed, a radius of less than 75 m
{ const c = newCar(T); c.vx = Math.cos(c.th) * 55; c.vz = Math.sin(c.th) * 55; for (let k = 0; k < 60; k++) step(c, { steer: 1, gas: 1, brake: 0 }, T, H); const r = Math.hypot(c.vx, c.vz) / c.yaw; assert(r < 75, `radius ${r} m`); }

// crocodiles: one that comes straight at its place is bitten once and slowed; one that swerves after it has taken aim is not, nor one that passes out of reach
for (const k of T.crocs) { const run = (d0, swerve) => { const s = S[(k.i - 68 + n) % n], c = newCar(T); Object.assign(c, { idx: (k.i - 68 + n) % n, vx: 0, vz: 0 }); let bites = 0;
    for (let u = -134; u < 60; u += 0.45) { const i = (k.i + Math.round(u / 2) + n) % n, q = S[i], d = swerve && u > -50 ? d0 - Math.sign(k.d) * Math.min(12, (u + 50) * 0.3) : d0; Object.assign(c, { idx: i, d, x: q.x - q.tz * d, z: q.z + q.tx * d, vx: q.tx * 54, vz: q.tz * 54, hit: 0 }); bite(c, T, H); if (c.hit) { bites++; assert(Math.hypot(c.vx, c.vz) < 40, 'slowed'); } } return bites; };
  const near = k.d - Math.sign(k.d) * 10; assert.strictEqual(run(near), 1, `crocodile at ${k.i} bites`); assert.strictEqual(run(near, 1), 0, `crocodile at ${k.i} can be dodged`); assert.strictEqual(run(k.d - Math.sign(k.d) * 24), 0, `crocodile at ${k.i} out of reach`); }
