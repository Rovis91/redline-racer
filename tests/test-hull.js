// node test-hull.js — the footprint of the cars (car.hull, sim.js): no corner of it goes past the edge of the road, whatever the angle: tail out in a held drift, nose in, along a road that widens or bends.
const assert = require('assert'), THREE = require('../vendor/three/three.module.js'); globalThis.window = globalThis;
require('../src/data/maps.js'); require('../src/engine/sim.js');
const H = 1 / 120, MARGIN = 0.3; // m: a corner may poke that far where the edge itself moves (a road that widens)
let worst = -9, where = '', runs = 0, contacts = 0;
for (const M of MAPS) { const T = buildTrack(THREE, { ...M, place: undefined, obst: undefined }), { S, n } = T, [L, W, R] = T.car.hull; // the edges alone: the boxes standing on the road may push a car to the wall
  assert(L > 1.5 && L < 3 && W > 0.7 && W <= L && R <= W, `${M.id}: a hull of ${T.car.hull}`);
  // how far the rounded corners of the footprint go past the edge, each measured beside its own point of the road
  const past = c => { let m = -9; for (const a of [-1, 1]) for (const b of [-1, 1]) { const u = a * (L - R), v = b * (W - R), x = c.x + Math.cos(c.th) * u - Math.sin(c.th) * v, z = c.z + Math.sin(c.th) * u + Math.cos(c.th) * v; let j = 0, bd = 1e9;
    for (let k = -4; k <= 4; k++) { const s = S[(c.idx + k + n) % n], d = (s.x - x) ** 2 + (s.z - z) ** 2; if (d < bd) { bd = d; j = (c.idx + k + n) % n; } } const q = S[j], d = (z - q.z) * q.tx - (x - q.x) * q.tz, al = (x - q.x) * q.tx + (z - q.z) * q.tz, next = S[(j + (al < 0 ? n - 1 : 1)) % n], edge = roadEdge(q, d) + (roadEdge(next, d) - roadEdge(q, d)) * Math.min(1, Math.abs(al) / 2); if ([1, n - 1].every(k => Math.abs(roadEdge(S[(j + k) % n], d) - roadEdge(q, d)) < 1.5)) m = Math.max(m, Math.abs(d) + R - edge); } // where the road closes like a funnel, the edge runs across it: a width says nothing of the distance to it
    return m; };
  if (S.some(s => s.rc)) continue; // rollable walls: the width is measured along the slope
  for (const [turn, hand, angle] of [[-1, true, 0.6], [1, true, 0.3], [0.6, false, 0.1]]) for (let i = 7; i < n; i += Math.ceil(n / 8)) for (const sd of [-1, 1]) { const s = S[i], d = sd * (roadEdge(s, sd) - 4), a = Math.atan2(s.tz, s.tx);
    const c = Object.assign(newCar(T), { idx: i, dist: i, d, x: s.x - s.tz * d, z: s.z + s.tx * d, y: s.y, th: a - Math.sign(turn) * -sd * angle, vx: Math.cos(a + sd * 0.15) * 35, vz: Math.sin(a + sd * 0.15) * 35, gear: 3 }); runs++;
    for (let t = 0; t < 1.5 / H; t++) { step(c, { steer: sd * turn, gas: 1, brake: 0, hand }, T, H); if (c.hop || c.air) break; contacts += c.rub ? 1 : 0; const p = past(c); if (p > worst) { worst = p; where = `${M.id}, sample ${c.idx}`; } assert(p < MARGIN, `${M.id}: a corner goes ${p.toFixed(2)} m past the edge at sample ${c.idx}, steer ${turn}`); } } }
assert(contacts > runs, 'the cars must reach the walls');
console.log(`OK  hulls: ${runs} drifts and slides against the edges of ${MAPS.length} maps, a corner ${worst.toFixed(2)} m past the edge at most (${where})`);
