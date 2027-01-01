// node test-trucks.js: a car that runs into a truck of the traffic gets past it. From behind, or along its side with the nose kept towards it, throttle held: it is neither dragged along nor hit at every step.
const assert = require('assert'), THREE = require('../vendor/three/three.module.js');
require('../src/data/maps.js'); require('../src/engine/sim.js');
const H = 1 / 120; let worst = 0, blows = 0, runs = 0;
for (const M of MAPS.filter(m => m.traffic)) { const T = buildTrack(THREE, M);
  for (const t0 of [0, 9]) traffic(T, t0).map(k => ({ ...k })).forEach((k, i) => { if (i % 3 !== (t0 ? 1 : 0)) return;
    for (const [lon, lat] of [[-k.half - 3, 0], [-k.half - 3, 1.5], [-k.half - 3, -1.5], [0, 2.6], [0, -2.6], [k.half - 2, 2.6]]) for (const aim of lon < -k.half ? [0] : [0, 0.3]) { // (from behind, straight on: aiming at the tail only follows it)
      const s = T.S[k.idx], c = newCar(T), d = k.d + lat; if (Math.abs(d) > Math.min(s.wl ?? s.w, s.wr ?? s.w) - 1.1) continue; // no room between it and the edge
      const kx = Math.cos(k.th), kz = Math.sin(k.th), v = Math.hypot(k.vx, k.vz) + 12; Object.assign(c, { x: k.x + kx * lon - kz * lat, z: k.z + kz * lon + kx * lat, y: k.y, th: k.th - Math.sign(lat) * aim, idx: k.idx, vx: kx * v, vz: kz * v, gear: 2 });
      let t = 0, hits = 0, past = false; while (t < 8 && !past) { const l = traffic(T, t0 + t), q = l[i], a = Math.cos(q.th), b = Math.sin(q.th), w = (c.z - q.z) * a - (c.x - q.x) * b;
        step(c, { steer: Math.max(-1, Math.min(1, -Math.atan2(Math.sin(c.th - q.th + Math.sign(w) * aim), Math.cos(c.th - q.th + Math.sign(w) * aim)) * 3)), gas: 1, brake: 0 }, T, H); hitTraffic(c, T, t0 + t, H, l); if (c.hit > 0 && !c.edge) hits++; t += H;
        past = (c.x - q.x) * a + (c.z - q.z) * b > Math.max(q.half, q.nose) + 2.5; }
      runs++; worst = Math.max(worst, t); blows = Math.max(blows, hits); assert(past, `${M.id}: ${lon.toFixed(0)}, ${lat} m from truck ${i} at ${t0} s, aim ${aim}: still behind it after 8 s, ${hits} blows`); assert(hits < 30, `${M.id}: ${hits} blows from one truck`); } }); }
assert(runs > 50); console.log(`OK  trucks: ${runs} collisions, past the truck in ${worst.toFixed(1)} s at most, ${blows} blows at most`);
