// node test-hairpins.js — plage: the end of the pier, that the author could not take, goes round in the middle of the road at 132 km/h true. touge: every tight bend goes round without touching a wall and without a drift, at speeds a player really arrives with (true speeds here: the dial reads half of them).
//   from the outer half of the road, light throttle, wheel at full lock from a turn-in point until the car faces the exit. What counts is how early or late one may turn in: the length of road over which it works.
//   slower, the car turns tighter than any of these bends: the wheel follows the middle of the road, on light throttle.
const assert = require('assert'), THREE = require('../vendor/three/three.module.js');
require('../src/data/maps.js'); require('../src/engine/sim.js');
const H = 1 / 120, M = MAPS.find(m => m.id === 'touge'), T = buildTrack(THREE, M), { S, n } = T, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dial = kmh => Math.round(dialKmh(M, kmh / 3.6)), SPEEDS = [115, 133]; // km/h true
// the bends: stretches curved tighter than 90 m that turn the road by 60° or more and close under 40 m
const bends = []; for (let i = 0; i < n; i++) { if (Math.abs(S[i].k) < 1 / 90 || Math.abs(S[(i - 1 + n) % n].k) >= 1 / 90) continue; let j = i, a = 0, k = 0; while (Math.abs(S[j % n].k) >= 1 / 90) { a += S[j % n].k * 2; if (Math.abs(S[j % n].k) > Math.abs(k)) k = S[j % n].k; j++; } if (Math.abs(a) > 1.05 && Math.abs(k) > 1 / 40) bends.push({ i, j, sg: Math.sign(a), r: 1 / Math.abs(k), a: Math.abs(a) * 57.3 }); }
assert(bends.filter(b => b.a > 150).length === 4 && bends.length === 6, 'touge: 4 hairpins and 2 other tight bends expected: ' + JSON.stringify(bends));
const follow = (c, d) => { const la = S[(c.idx + 3 + Math.floor(Math.hypot(c.vx, c.vz) * 0.1)) % n]; return clamp(3 * wrap(Math.atan2(la.z + la.tx * d - c.z, la.x - la.tz * d - c.x) - c.th), -1, 1); };
const drive = (b, v, at) => { const i0 = (b.i - 30 + n) % n, s = S[i0], w = b => S[b % n].w, side = -b.sg, d0 = side * (w(b.i) - 1.1) * 0.6, c = newCar(T);
  Object.assign(c, { idx: i0, dist: i0, x: s.x - s.tz * d0, z: s.z + s.tx * d0, y: s.y, th: Math.atan2(s.tz, s.tx), vx: s.tx * v, vz: s.tz * v, vf: v }); while (c.gear < 4 && v * M.car.final * 30 / Math.PI / M.car.wheel * M.car.ratios[c.gear] > M.car.up) c.gear++; c.lastGear = c.gear;
  const out = S[(b.j + 6) % n], exit = Math.atan2(out.tz, out.tx), entry = Math.atan2(S[(b.i - 3 + n) % n].tz, S[(b.i - 3 + n) % n].tx); let phase = at === null ? 2 : 0, turned = 0;
  for (let t = 0; t < 30 && (c.idx - b.j - 12 + n) % n > n / 2; t += H) { if (!phase && (c.idx - b.i + n + n / 2) % n - n / 2 >= at) phase = 1;
    if (phase === 1 && (turned += b.sg * c.yaw * H) > 1 && b.sg * wrap(exit - c.th) < 0.1) phase = 2;
    step(c, { steer: phase === 1 ? b.sg : !phase && (b.i - c.idx + n) % n > n / 2 ? clamp(3 * wrap(entry - c.th), -1, 1) : follow(c, at === null ? 0 : phase ? clamp(c.d, -4, 4) : d0), gas: phase ? 0.3 : 0.5, brake: 0, hand: false }, T, H); if (c.rub) return false; }
  return !c.drift; };
const report = [];
for (const b of bends) { const name = `touge, bend at sample ${b.i} (${b.r.toFixed(0)} m, ${b.a.toFixed(0)}°): `; for (const v of [45 / 3.6, 95 / 3.6]) assert(drive(b, v, null), name + `touches at ${Math.round(v * 3.6)} km/h true`);
  const room = SPEEDS.map(d => { let k = 0; for (let at = -20; at < 30; at++) if (drive(b, d / 3.6, at)) k++; return k * 2; }); report.push([b.i, b.r.toFixed(1), room.join(' / ')]);
  if (!process.env.SHOW) assert(Math.min(...room) >= (b.a > 150 ? 12 : 6), name + `turn-in room ${room} m at ${SPEEDS.join(' and ')} km/h true`); }
console.log(`OK  hairpins (touge): ${SPEEDS.join(' and ')} km/h true, ${SPEEDS.map(dial).join(' and ')} on the dial; turn-in room at full lock: ` + report.map(r => `@${r[0]} R ${r[1]} m: ${r[2]} m`).join(', '));
// plage: the head of the pier, the wheel following the middle of the road, throttle only to hold the speed, no brake
{ const M = MAPS.find(m => m.id === 'plage'), T = buildTrack(THREE, M), { S, n } = T, v = 132 / 3.6, i0 = 200, s = S[i0], c = newCar(T); Object.assign(c, { idx: i0, dist: i0, x: s.x, z: s.z, y: s.y, th: Math.atan2(s.tz, s.tx), vx: s.tx * v, vz: s.tz * v, vf: v, gear: 2, lastGear: 2 }); let t = 0;
  for (; t < 30 && c.idx < 330; t += H) { const sp = Math.hypot(c.vx, c.vz), a = S[(c.idx + 3 + Math.floor(sp * 0.1)) % n]; step(c, { steer: clamp(3 * wrap(Math.atan2(a.z - c.z, a.x - c.x) - c.th), -1, 1), gas: sp < v ? 0.6 : 0, brake: 0, hand: false }, T, H); assert(!c.rub, `plage, end of the pier: touches at sample ${c.idx} at ${Math.round(sp * 3.6)} km/h true`); }
  assert(t < 30, 'plage, end of the pier: not crossed'); console.log(`OK  hairpin (plage, end of the pier): ${Math.round(v * 3.6)} km/h true, ${Math.round(dialKmh(M, v))} on the dial, held in the middle of the road`); }
