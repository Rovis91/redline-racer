// Destruction foundation: the solver of loose pieces, the ground under them, the table of materials, the impact messages of sim.js.
const assert = require('assert'), THREE = require('../vendor/three/three.module.js');
require('../src/data/maps.js'); require('../src/engine/sim.js'); require('../src/engine/destruction.js');
const { MATERIALS, MOVING, KEPT, FALL, fall, groundUnder } = DESTRUCTION, V3 = THREE.Vector3, near = (a, b, e, m) => assert(Math.abs(a - b) <= e, m + ': ' + a + ' against ' + b);
const body = (kind, o = {}) => ({ p: new V3(0, 2, 0), v: new V3(4, 3, 0), w: new V3(3, 1, 2), q: new THREE.Quaternion(), kind, h: 0.35, r: 0.2, y0: 0, idx: -1, asleep: false, ...o });
const drop = (b, dt, ground, max = 20) => { let t = 0; while (t < max && !fall(b, dt, ground)) t += dt; return t; };
for (const k in FALL) { // every kind falls, bounces, slides, then sleeps on the ground, at about the same place whatever the frame rate
  const ends = [30, 60, 144].map(hz => { const b = body(FALL[k]), t = drop(b, 1 / hz, () => 0); assert(b.asleep && t < 20, k + ' never sleeps at ' + hz + ' Hz'); assert(b.p.y > 0.19 && b.p.y < 0.36, k + ' sleeps at ' + b.p.y); near(b.q.length(), 1, 1e-3, k + ': the rotation stays a rotation'); return b.p.x; });
  near(ends[0], ends[1], 0.8, k + ' at 30 and 60 Hz'); near(ends[2], ends[1], 0.8, k + ' at 144 and 60 Hz');
}
{ const b = body(FALL.shard, { v: new V3(), w: new V3() }), q = new THREE.Quaternion().setFromAxisAngle(new V3(0, 0, 1), 0.5); b.w.set(0, 0, 5); fall(b, 0.1, () => -99); near(b.q.angleTo(q), 0, 1e-6, 'turns by speed × time around its axis'); }
{ let up = 0; const b = body(FALL.object); for (let i = 0; i < 200; i++) { const v = b.v.y; fall(b, 1 / 60, () => 0); if (v < -1 && b.v.y > 0) up++; } assert(up >= 1, 'bounces'); }
// real ground: on every map a piece dropped above a slope sleeps on the road where it is; off the road it keeps the last height; an object with no sample keeps its own
for (const id of ['ville', 'perse', 'stade', 'touge']) { const T = buildTrack(THREE, MAPS.find(m => m.id === id)), ground_ = groundUnder(T), S = T.S;
  for (let i = 5; i < T.n; i += 97) { const s = S[i], b = body(FALL.part, { p: new V3(s.x, s.y + 1, s.z), v: new V3(s.tx * 15, 2, s.tz * 15), y0: s.y - 50, idx: i, h: 0.06, r: 0.06 }); drop(b, 1 / 60, ground_);
    let j = 0; S.forEach((q, k) => { if (Math.abs((k - i + T.n + 60) % T.n - 60) <= 60 && Math.hypot(q.x - b.p.x, q.z - b.p.z) < Math.hypot(S[j].x - b.p.x, S[j].z - b.p.z)) j = k; });
    const d = (b.p.z - S[j].z) * S[j].tx - (b.p.x - S[j].x) * S[j].tz; if (Math.abs(d) <= S[j].w - 0.1) near(b.p.y, ground(T, { x: b.p.x, y: b.p.y, z: b.p.z, idx: j, d }) + 0.06, 0.05, id + ' @' + i + ': on the road'); }
  const s = S[40], off = { p: new V3(s.x - s.tz * 500, 0, s.z + s.tx * 500), y0: 7, idx: 40 }; assert.strictEqual(ground_(off), 7, 'off the road: the last height'); assert.strictEqual(ground_({ p: new V3(s.x, 0, s.z), y0: 3.3, idx: -1 }), 3.3, 'its own height'); }
// materials: complete rows; more pieces are kept than may be in flight (the pool reuses only pieces at rest)
assert(KEPT > MOVING);
for (const k of ['glass', 'wood', 'metal', 'concrete', 'stone', 'fabric', 'plants']) assert(MATERIALS[k], 'material ' + k);
for (const [k, m] of Object.entries(MATERIALS)) { assert(m.strength > 0 && m.dust.length === 3 && (m.sound.take ? m.sound.level > 0 : m.sound.tones || m.sound.noise), k + ' is incomplete'); assert(m.fragment.n <= MOVING && m.fragment.lie > 0, k + ': fragments'); }
// impact messages
{ const T = buildTrack(THREE, MAPS.find(m => m.id === 'ville')), s = T.S[30], at = (d, o) => ({ x: s.x - s.tz * d, y: s.y, z: s.z + s.tx * d, d, idx: 30, th: 0, vx: 0, vz: 0, hit: 0, bump: 0, edge: 1, ...o });
  assert.strictEqual(impacts(at(0, {}), T, 5, 0).length, 0, 'nothing happened: no message');
  const edge = T.W - 1.1, [m, ...none] = impacts(at(edge, { hit: 9 }), T, -s.tz * 9, s.tx * 9); assert.strictEqual(none.length, 0); assert.strictEqual(m.source, 'wall'); assert.strictEqual(m.force, 9); assert.strictEqual(m.side, 1); near(m.dx * -s.tz + m.dz * s.tx, 1, 1e-9, 'comes from the wall');
  assert.strictEqual(impacts(at(-edge, { hit: 9 }), T, 9, 0)[0].side, -1); assert.strictEqual(impacts(at(edge - 0.5, { hit: 9, edge: 0 }), T, 9, 0)[0].source, 'obstacle', 'a truck, even hit against the edge of the road');
  assert.deepStrictEqual(impacts(at(edge, { hit: 4, bump: 8 }), T, 9, 0).map(m => m.source + m.force), ['vehicle8', 'wall4'], 'strongest first'); assert.deepStrictEqual(impacts(at(edge, { hit: 8, bump: 4 }), T, 9, 0).map(m => m.source), ['wall', 'vehicle']);
  const both = impacts(at(edge, { hit: 8, bump: 4, who: { x: s.x, z: s.z } }), T, -s.tz * 9, s.tx * 9), out_ = both.map(m => m.dx * -s.tz + m.dz * s.tx); near(out_[0], 1, 1e-9, 'the wall is outside'); near(out_[1], -1, 1e-9, 'the other car is inside'); }
// a real run into the wall gives one message, with the force the simulation measured
{ const T = buildTrack(THREE, MAPS.find(m => m.id === 'ville')), c = newCar(T), s = T.S[c.idx]; c.vx = s.tx * 20 - s.tz * 15; c.vz = s.tz * 20 + s.tx * 15; c.th = Math.atan2(c.vz, c.vx); let got = []; for (let i = 0; i < 240; i++) { const x = c.vx, z = c.vz; step(c, { steer: 0, gas: 0, brake: 0, hand: false }, T, 1 / 120); for (const m of impacts(c, T, x, z)) if (m.force > 3) got.push(m); } assert.strictEqual(got.length, 1); assert.strictEqual(got[0].source, 'wall'); assert(got[0].force > 8); }
console.log('OK  destruction: solver, ground, materials, impact messages');
