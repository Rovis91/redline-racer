// The draft "roomba" (Roomba Rush): a closed lap on two floors of a villa. node tests/test-roomba.js
const THREE = require('../vendor/three/three.module.js'), assert = require('assert'); globalThis.window = globalThis; globalThis.SCENERY = {}; globalThis.PLACERS = {};
require('../src/data/maps.js'); require('../src/engine/sim.js'); require('../src/maps/roomba/scenery-roomba.js');
const M = DRAFTS.find(m => m.id === 'roomba'), T = buildTrack(THREE, M), { S, n } = T, H = 1 / 120, { K, FURNITURE, WALLS, FLOORS } = VILLA_ROOMBA;

// a clean lap: no wall touched, the car never changes floor where the road passes over itself
{ const c = newCar(T); let t = 0, hits = 0, last = c.idx; while (c.dist < n && t < 200) { step(c, autopilot(c, T), T, H); t += H; hits += c.hit > 0; const j = Math.abs((c.idx - last + n + n / 2) % n - n / 2); assert(j < 4, `jump of ${j} samples at ${last}`); last = c.idx; }
  assert(t < 70 && !hits, `${t} s, ${hits} hits`); console.log(`OK  roomba: ${t.toFixed(1)} s from standstill, ${T.len.toFixed(0)} m`); }

// nothing of the villa stands in the road, nor hangs lower than ROOM metres over it; what the road climbs on, and the floors, stay under it
const ROOM = 8.4, bad = new Set(), boxes = [...FURNITURE.map(([name, x, z, y, w, d, ht, , round]) => [name || `(${x}, ${z})`, x, z, w / 2, d / 2, y, y + ht, round]),
  ...WALLS.map(([x0, z0, x1, z1, y, ht, t]) => [`wall ${[x0, z0, x1, z1]}`, (x0 + x1) / 2, (z0 + z1) / 2, (Math.abs(x1 - x0) + t) / 2, (Math.abs(z1 - z0) + t) / 2, y, y + ht]), ...FLOORS.map(([y, x0, z0, x1, z1]) => [`floor ${[y, x0, z0]}`, (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, y - 0.2, y - 0.006])];
S.forEach((s, i) => { for (let d = -s.w; d <= s.w; d += s.w / 6) { const x = (s.x - s.tz * d) / K, z = -(s.z + s.tx * d) / K;
  for (const [name, cx, cz, hx, hz, lo, hi, round] of boxes) if ((round ? Math.hypot((x - cx) / hx, (z - cz) / hz) < 1 : Math.abs(x - cx) < hx && Math.abs(z - cz) < hz) && hi * K > s.y - 0.02 && lo * K < s.y + ROOM) bad.add(`${name} at sample ${i}, ${d.toFixed(0)} m from the axis, ${(hi * K - s.y).toFixed(1)} m too high`); } });
assert(!bad.size, [...bad].slice(0, 40).join('\n')); console.log(`OK  roomba: ${boxes.length} walls, floors and pieces of furniture clear of the road`);
