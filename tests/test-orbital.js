// The map "orbital" (Orbital Junk 2186): one lap on the inside of a ring (M.real, M.spin), its live line that fills the nitro (M.live), the three ways of its gardens, its open homes and the jump over its breach. node tests/test-orbital.js
const THREE = require('../vendor/three/three.module.js'), assert = require('assert'); globalThis.window = globalThis;
require('../src/data/maps.js'); require('../src/engine/sim.js'); require('../src/maps/orbital/plan-orbital.js');
const M = [...DRAFTS, ...MAPS].find(m => m.id === 'orbital'), T = buildTrack(THREE, M), { S, n, real } = T, O = M.ring, H = 1 / 120, LEN = O.len, at = m => Math.round(((m % LEN) + LEN) % LEN / LEN * n) % n, metre = i => i / n * LEN, kmh = c => Math.hypot(c.vx, c.vz) * 3.6, { lip, gap } = O.jump;
const lap = (T, drive = c => autopilot(c, T), laps = M.laps, c = newCar(T)) => { let t = 0, rub = 0, slow = 1e9; const where = new Set(); while (c.dist < laps * n && t < 500) { step(c, drive(c), T, H); t += H; if (c.rub) { rub++; where.add(Math.round(metre(c.idx) / 20) * 20); } if (c.dist > 300) slow = Math.min(slow, kmh(c)); assert(Number.isFinite(c.x + c.vf + c.th), `a broken number at ${metre(c.idx).toFixed(0)} m`); } return { t, rub, where: [...where], slow, c }; };

// the ring: the road lies on its floor but for the jump, in one piece, its back never turned to the hub
for (let i = 0; i < n; i++) { const a = real[i], b = real[(i + 1) % n], u = O.uOf(metre(i)), fly = u > lip - 100 && u < lip + gap + 40; assert(fly || Math.abs(Math.hypot(a.p[0], a.p[1] - O.R) - O.R) < 0.3, `off the floor at ${u.toFixed(0)}`); assert(fly || Math.hypot(...a.p.map((v, k) => v - b.p[k])) < 2.3, `the road jumps at ${u.toFixed(0)}`); assert(fly || (a.n[1] * (O.R - a.p[1]) - a.n[0] * a.p[0]) / O.R > 0.97, `leans at ${u.toFixed(0)}`); }
for (const u of [1000, 1300, 1600, 1900, 2200, 2500]) assert(S[at(O.metre(u))].wl + S[at(O.metre(u))].wr > 170, `the ground is not open at ${u}`);

// nothing that does not stop a car stands where one drives
for (const [id, u, y, , l, w] of ORBITAL_PLAN.PROPS) if (y) for (let d = -l / 2; d <= l / 2; d += 4) { const v = ((u + d) % O.TURN + O.TURN) % O.TURN, e = Math.max(O.road(v) + O.EDGE, O.open(v)); const half = l === w ? Math.sqrt(l * l / 4 - d * d) : w / 2; /* as long as wide: round */ assert(Math.abs(y - O.mid(v)) > e + half - 0.5, `${id} stands on the road at ${v.toFixed(0)}`); }

// a clean race touches nothing, and no flat-out stretch turns slow
const race = lap(T); assert(race.c.dist >= M.laps * n && race.t > 170 && race.t < 205, `race of ${race.t.toFixed(1)} s`); assert(!race.rub, `contacts at ${race.where}`); assert(race.slow > 140, `down to ${race.slow.toFixed(0)} km/h`);
console.log(`OK  orbital: two laps in ${race.t.toFixed(1)} s on autopilot, no contact, never under ${race.slow.toFixed(0)} km/h`);

// the live line: at 2 m from its middle the nitro fills, at 4 m it does not; none outside it, and none for a slow car
const put = (i, d, v) => { const c = newCar(T), s = S[i]; return Object.assign(c, { x: s.x - s.tz * d, z: s.z + s.tx * d, y: s.y, th: Math.atan2(s.tz, s.tx), idx: i, d, vx: s.tx * v, vz: s.tz * v, vf: v }); };
const fill = (i, d, v = 45) => { const c = put(i, d, v); for (let k = 0; k < 6; k++) step(c, { steer: 0, gas: 1, brake: 0 }, T, H); return c.nitro / 6 / H; };
for (const u of [1000, 1400, 2000, 2300, 3000, 3400, 4800, 5200]) { const i = at(O.metre(u)), a = S[i].live; assert(a !== undefined, `no line at ${u}`); for (const d of [a, a - 2 * Math.sign(a || 1)]) assert(Math.abs(fill(i, d) - M.live[1]) < 0.02, `${fill(i, d)} a second at ${u}, ${(d - a).toFixed(0)} m off the line`); assert(!fill(i, a - 4 * Math.sign(a || 1)) && !fill(i, a, 8), `it fills off the line at ${u}`); }
for (const u of [300, 1745, 2690, 3900, 5600]) assert(S[at(O.metre(u))].live === undefined && !fill(at(O.metre(u)), 0), `a line at ${u}`);

// the three ways of the gardens: all open from end to end, the middle one the fastest, the others not far behind
{ const ease = e => (e = Math.max(0, Math.min(1, e)), e * e * (3 - 2 * e)), drive = mm => { const U = buildTrack(THREE, mm), end = at(O.metre(1760)), c = Object.assign(newCar(U), put(at(O.metre(600)), 0, 58)); let t = 0; while (c.idx < end && t < 60) { step(c, { ...autopilot(c, U), nitro: false }, U, H); t += H; } return t; };
  const mid = drive(M), sides = O.ways.map(f => { const L = []; for (let u = 700; u <= 1740; u += 8) L.push([O.metre(u), f(u) * ease(Math.min(u - 700, 1740 - u) / 110)]); return drive({ ...M, live: undefined, rail: [L, ...M.rail.slice(1)] }); });
  for (const t of sides) assert(t > mid && t < mid + 4, `ways of ${mid.toFixed(1)}, ${sides.map(t => t.toFixed(1))} s`); console.log(`OK  orbital: gardens, ${mid.toFixed(1)} s by the middle without its nitro, ${sides.map(t => t.toFixed(1)).join(' and ')} s by the sides`); }

// the jump: at any speed the car comes back to the road and goes on
for (const v of [25, 40, 60, 80, 95]) { const c = put(at(O.metre(lip - 90)), 0, v), end = at(O.metre(lip + gap + 120)); let t = 0, air = 0; while (c.idx < end && t < 20) { step(c, autopilot(c, T), T, H); t += H; if (c.air) air += H; } assert(c.idx >= end && air > 1 && air < 5, `jump at ${v} m/s: ${air.toFixed(1)} s in the air, out in ${t.toFixed(1)} s`); }

// among the houses and the beds, whoever arrives anywhere across the ground goes on; nowhere does the gas held down leave a car standing
{ let worst = 0; for (let u = 760; u < 2660; u += 65) for (const f of [-0.85, -0.5, -0.2, 0.2, 0.5, 0.85]) { const i = at(O.metre(u)), d = f * S[i].wl; if (M.obst.some(([x, z, hx, hz]) => Math.hypot(x - (S[i].x - S[i].tz * d), z - (S[i].z + S[i].tx * d)) < Math.hypot(hx, hz) + 2)) continue; const c = put(i, d, 5); let t = 0; while (c.idx - i < 40 && t < 30) { step(c, autopilot(c, T), T, H); t += H; } worst = Math.max(worst, t); } assert(worst < 20, `a car left aside takes ${worst.toFixed(1)} s to leave`); console.log(`OK  orbital: a car left anywhere among the houses leaves in ${worst.toFixed(1)} s at most`); }

// the rivals stay off the walls at the three difficulties, and a whole race arrives
for (const D of DIFF) { const R = newRace(T, 1, AI_LVL.map(l => l * D.k), D.el, { launch: true, diff: D }), hits = R.cars.map(() => 0); let t = 0; while (t < 250 && !R.cars.slice(1).every(c => c.ending)) { stepRace(R, null, H); t += H; R.cars.forEach((c, i) => { if (i && !c.ending && c.hit > 3) hits[i]++; }); } assert(t < 250 && Math.max(...hits) < 5, `${D.label}: ${t.toFixed(0)} s, the rivals hit something ${hits.slice(1)} times`); console.log(`OK  orbital: ${D.label}, the rivals in ${t.toFixed(0)} s, hard contacts ${hits.slice(1)}`); }
