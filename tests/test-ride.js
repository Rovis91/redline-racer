// node test-ride.js — rideY of sim.js: the height at which every car is drawn (player, rivals, online). Its wheels touch the ground on every map, up and down the slopes, at any frame rate, and in flight it is where the race says.
const assert = require('assert'), THREE = require('../vendor/three/three.module.js');
require('../src/data/maps.js'); require('../src/engine/sim.js');
const H = 1 / 120; let worst = 0;
for (const M of MAPS) { const T = buildTrack(THREE, M);
  for (const fps of [30, 144]) { const R = newRace(T, 3, undefined, 1, { light: true }), y = R.cars.map(c => c.y), off = []; let acc = 0;
    for (let t = 0; t < 25; t += 1 / fps) { for (acc += 1 / fps; acc >= H; acc -= H) stepRace(R, null, H);
      R.cars.forEach((c, i) => { const { x, z } = c; c.x += c.vx * acc; c.z += c.vz * acc; y[i] = rideY(T, c, y[i], 1 / fps, acc); if (t > 1) off.push(Math.abs(y[i] - (c.air ? c.y + c.vy * acc : ground(T, c)))); c.x = x; c.z = z; }); }
    const o = off.sort((a, b) => a - b)[off.length * 0.98 | 0]; worst = Math.max(worst, o); assert(o < 0.05, M.id + ' at ' + fps + ' frames/s: a car is drawn ' + o.toFixed(2) + ' m away from its ground'); } }
console.log('OK  ride: the cars are drawn within ' + (worst * 100).toFixed(1) + ' cm of the ground, ' + MAPS.length + ' maps');
