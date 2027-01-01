// Oil puddles (M.oil, Canal 6): on the road, off the line of the autopilot, and a car that drives into one swerves then recovers. node tests/test-oil.js
const THREE = require('../vendor/three/three.module.js'), assert = require('assert'); globalThis.window = globalThis;
require('../src/data/maps.js'); require('../src/engine/sim.js');
const H = 1 / 120; let seen = 0;
for (const M of MAPS.filter(m => m.oil)) { const T = buildTrack(THREE, M), { S, n } = T; seen++;
  for (const o of T.oil) assert(Math.abs(o.d) + o.w < S[o.i].a, `${M.id}: oil off the road at sample ${o.i}`);
  { const c = newCar(T); let t = 0; while (c.dist < 2 * n && t < 400) { step(c, autopilot(c, T), T, H); t += H; assert(!(c.oilT > 0), `${M.id}: oil on the racing line at sample ${c.idx}`); } }
  for (const o of T.oil) { const run = oil => { const i = (o.i - 20 + n) % n, s = S[i], c = newCar(T); Object.assign(c, { idx: i, d: o.d, x: s.x - s.tz * o.d, z: s.z + s.tx * o.d, y: s.y, th: Math.atan2(s.tz, s.tx), vx: s.tx * 50, vz: s.tz * 50 }); let yaw = 0, slip = 0;
      for (let k = 0; k < 240; k++) { step(c, { steer: 0, gas: 1, brake: 0 }, oil ? T : { ...T, oil: null }, H); yaw = Math.max(yaw, Math.abs(c.yaw)); slip += c.oilT > 0; } return { yaw, slip, left: c.oilT }; };
    const a = run(1), b = run(0); if (!a.slip) continue; // the road bends before it: a car that goes straight on misses it
    assert(a.yaw > b.yaw + 0.1 && a.left <= 0, `${M.id}: the oil at sample ${o.i} does nothing (${a.yaw.toFixed(2)} against ${b.yaw.toFixed(2)} rad/s)`); } }
assert(seen, 'no map with oil'); console.log(`OK  oil: ${seen} map, off the racing line, the car swerves on it and recovers`);
