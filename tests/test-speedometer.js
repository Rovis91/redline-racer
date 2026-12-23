// node test-speedometer.js — the speedometer reads a speed that fits the scenery, on every map: over the autopilot's flying lap, the peak is the one declared (M.dial), slow sections read like a village
// or a tight bend, and no bend is read at a speed a real car could not hold. A failure after a car or layout change: copy the new true peak (node tools/speed.js) into dial[1].
const assert = require('assert'), THREE = require('../vendor/three/three.module.js');
require('../src/data/maps.js'); require('../src/engine/sim.js');
const H = 1 / 120, SLOW = 100, pc = (a, p) => a[Math.floor((a.length - 1) * p)], up = (a, b) => a - b; // SLOW: samples of a slow section, 200 m
for (const M of MAPS) {
  const T = buildTrack(THREE, M), n = T.n, c = newCar(T), at = new Float32Array(n), g = []; let peak = 0;
  for (let t = 0; c.dist < 2 * n && t < 900; t += H) {
    step(c, autopilot(c, T), T, H); if (c.dist < n) continue;
    const v = Math.hypot(c.vx, c.vz), shown = dialKmh(M, v); peak = Math.max(peak, v * 3.6); at[c.idx] = shown;
    g.push((shown / 3.6) ** 2 * Math.abs(T.S[c.idx].k) / 9.81);
  }
  for (let i = 1; i < n; i++) at[i] = at[i] || at[i - 1];
  let slow = 1e9; for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < SLOW; j++) s += at[(i + j) % n]; slow = Math.min(slow, s / SLOW); }
  g.sort(up); at.sort();
  assert(Math.abs(peak / M.dial[1] - 1) < 0.03, `${M.id} : true peak ${peak.toFixed(0)} km/h, dial says ${M.dial[1]}`);
  assert(M.dial[0] >= 90 && M.dial[0] <= 220, `${M.id} : peak reading ${M.dial[0]} km/h`);
  assert(slow > 20 && slow < (M.grip > 22 || M.dial[0] >= 150 || M.dial[0] === M.dial[1] ? 115 : 70), `${M.id} : slowest 200 m read at ${slow.toFixed(0)} km/h`); // city expressway, motorway, speedway, desert, or a map that shows true speeds: 115; village, mountain and track roads: 70
  assert(pc(g, 0.95) < 1.8, `${M.id} : bends read at ${pc(g, 0.95).toFixed(2)} g, the speedometer is too high for their radius`);
  console.log(`OK  ${M.id.padEnd(9)} slowest 200 m ${slow.toFixed(0)}, typical ${pc(at, 0.5).toFixed(0)}, peak ${M.dial[0]} km/h`);
}
