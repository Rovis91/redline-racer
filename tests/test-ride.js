// node test-ride.js — rideY of sim.js: the height at which every car is drawn (player, rivals, online). At every step, and halfway to the next one as a frame may fall there, it is where the race has the car: up and down the slopes, on the frames of a take-off and of a landing too.
const assert = require('assert'), THREE = require('../vendor/three/three.module.js');
require('../src/data/maps.js'); require('../src/engine/sim.js');
const H = 1 / 120; let worst = 0, up = 0, down = 0;
for (const M of MAPS) { const T = buildTrack(THREE, M), R = newRace(T, 3, undefined, 1, { light: true });
  while (R.t < 60) { const was = R.cars.map(c => { const { x, z, y, air } = c, now = rideY(T, c); c.x += c.vx * H / 2; c.z += c.vz * H / 2; const half = rideY(T, c, H / 2); c.x = x; c.z = z; return { x, z, y, air, now, half, vx: c.vx, vz: c.vz }; });
    stepRace(R, null, H);
    R.cars.forEach((c, i) => { const w = was[i]; if (Math.hypot(c.x - w.x - w.vx * H, c.z - w.z - w.vz * H) > 0.1) return; // hit or put back on the track: nothing foretells it
      const e = Math.max(Math.abs(w.now - w.y), Math.abs(w.half - (w.y + c.y) / 2)); if (c.air && !w.air) up++; if (w.air && !c.air) down++; if (e > worst) worst = e;
      assert(e < 0.15, M.id + (c.air !== w.air ? c.air ? ', take-off' : ', landing' : '') + ': a car is drawn ' + e.toFixed(2) + ' m away from its place in the race'); }); } }
assert(up > 20 && down > 20, 'too few flights to judge: ' + up + ', ' + down);
console.log('OK  ride: the cars are drawn within ' + (worst * 100).toFixed(1) + ' cm of their place in the race, ' + MAPS.length + ' maps, ' + up + ' take-offs, ' + down + ' landings');
