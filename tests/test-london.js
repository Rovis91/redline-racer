// The draft "london" (Black Smoke): a closed lap laid over the streets of a city, raced over two laps. node tests/test-london.js
const THREE = require('../vendor/three/three.module.js'), assert = require('assert'); globalThis.window = globalThis;
require('../src/data/maps.js'); require('../src/engine/sim.js');
const M = DRAFTS.find(m => m.id === 'london'), T = buildTrack(THREE, M), { S, n } = T, H = 1 / 120;

// one loop, clockwise, near the 5 km of the plan, every bend drivable, the sectors in order
assert(T.len > 4600 && T.len < 5300, `length ${T.len}`); assert(Math.max(...S.map(s => Math.abs(s.k))) < 1 / 30, 'a bend is too tight');
assert(Math.abs(S.reduce((a, s) => a + s.k * T.len / n, 0) - 2 * Math.PI) < 0.1, 'not a clockwise loop'); assert(M.segs.every(([m], i) => !i || m > M.segs[i - 1][0]), 'sectors out of order');

// streets of different widths: boulevards twice as wide as the lanes; a front never jumps sideways by more than a car can follow
{ const w = S.map(s => s.wl + s.wr).sort((a, b) => a - b); assert(w[0] > 14 && w[0] < 17, `narrowest street ${w[0]}`); assert(w[Math.round(n * 0.8)] > 26, `no wide boulevard ${w[Math.round(n * 0.8)]}`);
  S.forEach((s, i) => { const b = S[(i + 1) % n]; assert(Math.abs(s.wl - b.wl) < 3 && Math.abs(s.wr - b.wr) < 3, `the front jumps at sample ${i}`); }); }

// every circus has a street the race leaves aside and a way through on the left of its monument; at Piccadilly Circus the barrage shuts the right side, from the monument to the fronts
for (const [x, z, r, e] of M.circus) { assert(M.streets.some(([, p]) => p.some(q => Math.hypot(q[0] - x, q[1] - z) < r)), `no side street at ${x}, ${z}`);
  const s = S.reduce((a, b) => (Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z) ? b : a)), d = (z - s.z) * s.tx - (x - s.x) * s.tz, open = r === M.place.r, left = open ? r : s.wl + d, right = open ? r : s.wr - d;
  assert((M.barrage ? left : Math.min(left, right)) - e * Math.SQRT2 > 8, `the monument at ${x}, ${z} leaves ${left} and ${right} m`);
  const gaps = M.barrage.map(([ax, az, bx, bz]) => [[ax, az], [bx, bz]].map(([px, pz]) => { const q = S.reduce((a, b) => (Math.hypot(b.x - px, b.z - pz) < Math.hypot(a.x - px, a.z - pz) ? b : a)); return Math.min(Math.hypot(px - x, pz - z) - e, q.wr - ((pz - q.z) * q.tx - (px - q.x) * q.tz)); })).flat();
  assert(gaps.every(v => v < 3.5), `the barrage leaves a gap: ${gaps.map(v => v.toFixed(1))}`); }

// where the race turns, no closed street carries on straight ahead: the driver would follow it into the hoarding
M.legs.forEach(([m]) => { const i = Math.round(m / T.len * n), a = S[i], b = S[(i + 60) % n], turn = Math.acos(Math.max(-1, Math.min(1, a.tx * b.tx + a.tz * b.tz))); if (turn < 0.5) return;
  for (const [, p] of M.streets) for (const [q, o] of [[p[0], p[1]], [p.at(-1), p.at(-2)]]) { const dx = q[0] - a.x, dz = q[1] - a.z, l = Math.hypot(o[0] - q[0], o[1] - q[1]), ahead = ((o[0] - q[0]) * a.tx + (o[1] - q[1]) * a.tz) / l;
    assert(!(dx * a.tx + dz * a.tz > 0 && Math.abs(dz * a.tx - dx * a.tz) < 40 && Math.hypot(dx, dz) < 110 && ahead > 0.8), `a closed street straight ahead of the bend at ${Math.round(m)} m`); } });

// the race lasts about 3 minutes, and the autopilot never touches a wall
{ const c = newCar(T); let t = 0, hits = 0; while (c.dist < M.laps * n && t < 400) { step(c, autopilot(c, T), T, H); t += H; hits += c.hit > 0; }
  assert(!hits && t > 160 && t < 195, `race ${t} s, ${hits} hits`); console.log(`OK  london: ${M.laps} laps in ${t.toFixed(1)} s on autopilot, ${hits} hits`); }
