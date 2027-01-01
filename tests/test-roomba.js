// The map "roomba" (Roomba Rush): a closed lap on two floors of a villa. node tests/test-roomba.js
const THREE = require('../vendor/three/three.module.js'), assert = require('assert'); globalThis.window = globalThis; globalThis.SCENERY = {}; globalThis.PLACERS = {};
require('../src/data/maps.js'); require('../src/engine/sim.js'); require('../src/maps/roomba/plan-roomba.js');
const M = MAPS.find(m => m.id === 'roomba'), T = buildTrack(THREE, M), { S, n } = T, H = 1 / 120, { K, FURNITURE, WALLS, FLOORS } = VILLA_ROOMBA;

// a clean lap: no wall touched, the car never changes floor where the road passes over itself
{ const c = newCar(T); let t = 0, hits = 0, last = c.idx; while (c.dist < n && t < 200) { step(c, autopilot(c, T), T, H); t += H; hits += c.hit > 0; const j = Math.abs((c.idx - last + n + n / 2) % n - n / 2); assert(j < 4, `jump of ${j} samples at ${last}`); last = c.idx; }
  assert(t < 70 && !hits, `${t} s, ${hits} hits`); console.log(`OK  roomba: ${t.toFixed(1)} s from standstill, ${T.len.toFixed(0)} m`); }

// nothing of the villa stands in the road, nor hangs lower than ROOM metres over it; what the road climbs on, and the floors, stay under it
const ROOM = 8.4, bad = new Set(), boxes = [...FURNITURE.map(([name, x, z, y, w, d, ht, , round]) => [name || `(${x}, ${z})`, x, z, w / 2, d / 2, y, y + ht, round]),
  ...WALLS.map(([x0, z0, x1, z1, y, ht, t]) => [`wall ${[x0, z0, x1, z1]}`, (x0 + x1) / 2, (z0 + z1) / 2, (Math.abs(x1 - x0) + t) / 2, (Math.abs(z1 - z0) + t) / 2, y, y + ht]), ...FLOORS.map(([y, x0, z0, x1, z1]) => [`floor ${[y, x0, z0]}`, (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, y - 0.2, y - 0.02])]; // 2 cm: what the curve of the road may dip at the foot of a level
S.forEach((s, i) => { for (let d = -s.a; d <= s.a; d += s.a / 6) { const x = (s.x - s.tz * d) / K, z = -(s.z + s.tx * d) / K;
  for (const [name, cx, cz, hx, hz, lo, hi, round] of boxes) if ((round ? Math.hypot((x - cx) / hx, (z - cz) / hz) < 1 : Math.abs(x - cx) < hx && Math.abs(z - cz) < hz) && hi * K > s.y - 0.02 && lo * K < s.y + ROOM) bad.add(`${name} at sample ${i}, ${d.toFixed(0)} m from the axis, ${(hi * K - s.y).toFixed(1)} m too high`); } });
assert(!bad.size, [...bad].slice(0, 40).join('\n')); console.log(`OK  roomba: ${boxes.length} walls, floors and pieces of furniture clear of the road`);

// what the cars meet is what the plan says: maps.js is up to date with it
const bare = buildTrack(THREE, { ...M, obst: null, pts: M.pts.map(p => p.slice(0, 4)) }), old = 'run node tools/build-roomba-limits.js';
assert.deepStrictEqual(M.obst, VILLA_ROOMBA.obst(), old); assert.deepStrictEqual(M.pts.map(p => p.slice(4)), VILLA_ROOMBA.limits(bare), old);

// the cars fly where the floor drops away at speed, and come down before the next bend
{ const c = newCar(T), lips = new Set(); let t = 0, longest = 0, high = 0; while (c.dist < 2 * n && t < 200) { step(c, autopilot(c, T), T, H); t += H; if (!c.air) continue; longest = Math.max(longest, c.airT); high = Math.max(high, c.y - S[c.idx].y); if (c.airT > 0.3) lips.add(Math.round((c.idx - c.airT * 17) / 40)); }
  assert(lips.size >= 3 && longest < 0.8 && high < 2.5, `${lips.size} jumps, ${longest.toFixed(2)} s, ${high.toFixed(1)} m high`); console.log(`OK  roomba: the longest jump lasts ${longest.toFixed(2)} s, ${high.toFixed(1)} m over the floor`); }

// what hangs on a wall has that wall behind its whole width and height, and a lamp beside the stairs hangs above the steps
{ const { ON, UP, DEEP } = VILLA_ROOMBA, LOOK = [[0, -1], [1, 0], [0, 1], [-1, 0]]; for (const [shape, x, z, y, turn, w, h] of ON) { const [a, b] = { sconce: [0.1, 0.31], clock: [0.5, 0.5], print: [w / 2, h / 2], headboard: [1.21, 0.1], towels: [0.3, 0.55] }[shape] || []; if (!a) continue; const q = LOOK[turn];
  const wall = WALLS.some(([x0, z0, x1, z1, y0, ht, t, door]) => { const along = z0 === z1; if (door || along !== !q[0]) return false; const [m, at, lo, hi, mid, s] = along ? [x, z, x0, x1, z0, q[1]] : [z, x, z0, z1, x0, q[0]], gap = (at - mid) * s - t / 2; return m - a >= lo && m + a <= hi && gap > -0.005 && gap < 0.03 && y - b >= y0 && y + b <= y0 + ht; });
  assert(wall, `${shape} at ${x}, ${z}: no wall behind it`); if (shape === 'sconce' && y < UP && z > 10) assert(y - b > (z - 9.98) / 0.27 * UP / 17 + 0.4, `the lamp at ${x}, ${z} is down in the stairs`); } }

// in the kitchen the arrow says right, round the island then out of the room, at the speed of a careful driver
assert(T.calls.length === 2 && T.calls.every(i => [24, 12, 2].every(j => alertCorner(T, i - j, 25) === 2 * j)), 'the arrow of the kitchen');

// before the climb nothing invisible stops the cars: on the outside of the hairpin the floor is open up to the walls
S.forEach((s, i) => { if (s.y > 0.1 || s.x < 21.2 * K || s.z < -5.4 * K || s.z > 0) return; const far = 90, wall = far * Math.min(1, ...VILLA_ROOMBA.SOLID.filter(b => b.kind === 'wall' && Math.abs(b.o[5]) < 4).map(b => VILLA_ROOMBA.cross(b, s.x, s.z, s.x - s.tz * far, s.z + s.tx * far))); assert(s.wr >= wall, `an invisible wall at sample ${i}: ${s.wr.toFixed(0)} m of ${wall.toFixed(0)}`); });

// anywhere on the open floor: cars driven at random never enter a wall nor a piece of furniture, and slide along the limits instead of being thrown aside
{ let seed = 7, steps = 0, worst = 0, off = 0, jolts = 0; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, SOLID = VILLA_ROOMBA.SOLID;
  for (let k = 0; k < 160; k++) { const i = k * n / 160 | 0, s = S[i], c = Object.assign(newCar(T), { x: s.x, y: s.y, z: s.z, idx: i, dist: i, d: 0, th: Math.atan2(s.tz, s.tx) + (rnd() - 0.5) * 2, vx: 0, vz: 0 }); let steer = 0;
    for (let t = 0; t < 1500; t++) { if (t % 90 === 0) steer = (rnd() - 0.5) * 1.6; const x = c.x, z = c.z, v = Math.hypot(c.vx, c.vz); step(c, { steer, gas: 1, brake: 0, hand: false }, T, H); steps++; const j = Math.hypot(c.x - x, c.z - z) - v * H; if (j > worst) worst = j; jolts += j > 1; assert(j < 6, `thrown ${j.toFixed(1)} m at sample ${c.idx}, ${c.x.toFixed(0)}, ${c.z.toFixed(0)}`); if (Math.abs(c.d) > S[c.idx].a) off++;
      const b = SOLID.find(b => Math.abs(b.o[5] - S[c.idx].y) < 4 && VILLA_ROOMBA.inside(b, c.x, c.z)); assert(!b, b && `inside ${b.kind} at ${c.x.toFixed(0)}, ${c.z.toFixed(0)}, sample ${c.idx}`); } }
  assert(off > steps * 0.1, 'the floor is not open'); assert(jolts < steps * 5e-4, jolts + ' jolts against the limits'); console.log(`OK  roomba: 160 cars at random, ${(off / steps * 100).toFixed(0)} % of the time beside the ideal road, worst push ${worst.toFixed(2)} m`); }

// the cat: it meets the car once in each lap, never at the same place, and never stands in the scenery
{ globalThis.THREE = THREE; require('../src/render/shapes.js'); for (const f of ['shapes-roomba-base', 'shapes-roomba-blender', 'shapes-roomba-sculpt', 'cat-roomba', 'scenery-roomba-life']) require('../src/maps/roomba/' + f + '.js'); globalThis.SOUND = { brief() { } };
  // the box of a piece is the piece itself at the height of the car (its plinth, its leg), to 6 cm of the villa (the billiard stands on six boxes, the bed is driven over)
  for (const [shape, , , , w, d, h, turn, , ...more] of FURNITURE) { if (!shape || shape === 'billiard' || shape === 'bed') continue; const odd = Math.round(turn) & 1, W = odd ? d : w, D = odd ? w : d, box = [Infinity, -Infinity, Infinity, -Infinity], P = [0, 1, 2].map(() => new THREE.Vector3());
    for (const g of Object.values(SHAPES[shape + 'Roomba'](W, h, D, ...more))) { const p = g.attributes.position; for (let i = 0; i < p.count; i += 3) { P.forEach((v, k) => v.fromBufferAttribute(p, i + k)); for (let k = 0; k < 3; k++) { const a = P[k], b = P[(k + 1) % 3]; for (const y of [0.4, 0.7, 1.1]) if ((a.y - y) * (b.y - y) < 0) { const f = (y - a.y) / (b.y - a.y), x = a.x + (b.x - a.x) * f, z = a.z + (b.z - a.z) * f; box[0] = Math.min(box[0], x); box[1] = Math.max(box[1], x); box[2] = Math.min(box[2], z); box[3] = Math.max(box[3], z); } } } }
    const [a, b] = VILLA_ROOMBA.FEET[shape] || [0, 0], over = [W - a - (box[1] - box[0]) / K, D - b - (box[3] - box[2]) / K]; assert(over.every(v => Math.abs(v) < 0.06), `the box of ${shape} ${W} x ${D} is off its model by ${over.map(v => v.toFixed(2))} m`); }
  const any = new THREE.MeshBasicMaterial(), life = ROOMBA.life({ THREE, S, N: n, scene: new THREE.Scene(), mat: () => any }, { SKIN: new Proxy({}, { get: () => any }), kit: ROOMBA.kit, C: ROOMBA.C, K, UP: VILLA_ROOMBA.UP }), cat = ROOMBA.cat, c = newCar(T), met = [], laps = []; let last = 0, near = 0, t = 0;
  for (; c.dist < 3 * n && t < 250; t += H) { step(c, autopilot(c, T), T, H); if (Math.round(t / H) % 2) continue; const x = cat.x, z = cat.z, m = cat.mode; life(2 * H, 0, c); if (cat.met > last) { last = cat.met; met.push(Math.round(cat.u)); laps.push(Math.floor(c.dist / n)); } const g = (cat.u - c.idx + 1.5 * n) % n - n / 2; near += g > -2 && g < 45 && Math.abs(c.y / K - cat.y) < 0.6 ? 2 * H : 0;
    assert(m === 'gone' || Math.hypot(cat.x - x, cat.z - z) < 0.12, 'the cat jumps from place to place in sight'); assert(!VILLA_ROOMBA.SOLID.some(b => Math.abs(b.o[5] - cat.y * K) < 4 && VILLA_ROOMBA.inside(b, cat.x * K, -cat.z * K)), `the cat is in the furniture at ${cat.x.toFixed(1)}, ${cat.z.toFixed(1)}`); }
  assert(laps.join() === '0,1,2' && met.every((a, i) => met.every((b, j) => i === j || Math.abs((a - b + 1.5 * n) % n - n / 2) > 15)), 'the cat: ' + met); console.log(`OK  roomba: the cat meets the car at ${met.join(', ')}, in front of it for ${near.toFixed(0)} s of ${t.toFixed(0)}`); }
