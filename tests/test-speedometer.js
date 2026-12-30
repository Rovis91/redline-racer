// node test-speedometer.js — the speedometer reads a speed that fits the scenery, on every map: over the autopilot's flying lap, the peak is the one declared (M.dial), slow sections read like a village
// or a tight bend, and no bend is read at a speed far beyond what a racing car holds. A failure after a car or layout change: copy the new true peak (node tools/speed.js) into dial[1].
const assert = require('assert'), THREE = require('../vendor/three/three.module.js');
require('../src/data/maps.js'); require('../src/engine/sim.js');
// The reading is in proportion to the speed.
// The gear and the revs shown in automatic go with that reading: a gear a real car would be in, revs under the red zone, no hunting between two gears.
for (const M of MAPS) assert(Math.abs(dialKmh(M, 60) / dialKmh(M, 30) - 2) < 1e-9, `${M.id} : twice the speed must read twice as high`);
const H = 1 / 120, SLOW = 100, pc = (a, p) => a[Math.floor((a.length - 1) * p)], up = (a, b) => a - b; // SLOW: samples of a slow section, 200 m
for (const M of MAPS) {
  const T = buildTrack(THREE, M), n = T.n, c = newCar(T), at = new Float32Array(n), g = []; let peak = 0, gear = 0, since = 1e9, lastDir = 0;
  for (let t = 0; c.dist < 2 * n && t < 900; t += H) {
    step(c, autopilot(c, T), T, H); if (c.dist < n) continue;
    const v = Math.hypot(c.vx, c.vz), shown = dialKmh(M, v); peak = Math.max(peak, v * 3.6); at[c.idx] = shown;
    const was = gear; gear = shownGear(M, v, gear); since += H; if (gear !== was) { const dir = Math.sign(gear - was); assert(dir === lastDir || since > 0.3, `${M.id} : the gear shown hunts at ${shown.toFixed(0)} km/h`); lastDir = dir; since = 0; }
    const rpm = shownRpm(M, v, gear); assert(rpm <= M.car.red, `${M.id} : ${rpm.toFixed(0)} rpm shown at ${shown.toFixed(0)} km/h`); assert((gear > 1 || shown <= 50) && (gear > 2 || shown <= 68) && (gear < 5 || shown > 90), `${M.id} : gear ${gear + 1} shown at ${shown.toFixed(0)} km/h`);
    g.push((shown / 3.6) ** 2 * Math.abs(T.S[c.idx].k) / 9.81);
  }
  for (let i = 1; i < n; i++) at[i] = at[i] || at[i - 1];
  let slow = 1e9; for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < SLOW; j++) s += at[(i + j) % n]; slow = Math.min(slow, s / SLOW); }
  g.sort(up); at.sort();
  assert(Math.abs(peak / M.dial[1] - 1) < 0.03, `${M.id} : true peak ${peak.toFixed(0)} km/h, dial says ${M.dial[1]}`);
  assert(M.dial[0] >= 90 && M.dial[0] <= 220, `${M.id} : peak reading ${M.dial[0]} km/h`);
  assert(slow > 20 && slow < (M.steady ? M.dial[0] : M.grip > 22 || M.dial[0] >= 150 || M.W >= 12 ? 125 : 75), `${M.id} : slowest 200 m read at ${slow.toFixed(0)} km/h`); // city expressway, motorway, speedway, desert, railway yard: 125; village, mountain and track roads: 75; a map driven flat out (M.steady) has no slow section
  assert(pc(g, 0.95) < 2.2, `${M.id} : bends read at ${pc(g, 0.95).toFixed(2)} g, the speedometer is too high for their radius`);
  console.log(`OK  ${M.id.padEnd(9)} slowest 200 m ${slow.toFixed(0)}, typical ${pc(at, 0.5).toFixed(0)}, peak ${M.dial[0]} km/h in gear ${shownGear(M, M.dial[1] / 3.6, 0) + 1}, ${shownRpm(M, M.dial[1] / 3.6, shownGear(M, M.dial[1] / 3.6, 0)).toFixed(0)} rpm of ${M.car.red}`);
}
