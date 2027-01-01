// The map "extravaganza" (The Last Extravaganza 1929): a road from A to B round a bay, and the floors that turn under the cars (M.plates, floorAt in sim.js). node tests/test-extravaganza.js
const THREE = require('../vendor/three/three.module.js'), assert = require('assert'); globalThis.window = globalThis;
require('../src/data/maps.js'); require('../src/engine/sim.js'); require('../src/maps/extravaganza/plan-extravaganza.js');
const M = [...DRAFTS, ...MAPS].find(m => m.id === 'extravaganza'), T = buildTrack(THREE, M), { S, n } = T, H = 1 / 120, per = T.fin / 7092, at = m => Math.round(m * per), kmh = c => Math.hypot(c.vx, c.vz) * 3.6;
const lap = (T, drive = c => autopilot(c, T), from = 0, to = T.fin - 3, c = newCar(T)) => { let t = 0, hits = 0, t0 = null, v = 0; while (c.dist < to && t < 400) { step(c, drive(c), T, H); t += H; if (c.dist >= from) { t0 = t0 ?? t; v = kmh(c); } hits += c.rub ? 1 : 0; assert(Number.isFinite(c.x + c.vf + c.th), `a broken number at sample ${c.idx}`); } return { t, part: t - t0, hits, v, c }; };

const put = (T, i, d = 0) => { const c = newCar(T), s = T.S[i]; return Object.assign(c, { x: s.x - s.tz * d, z: s.z + s.tx * d, y: s.y, th: Math.atan2(s.tz, s.tx), idx: i, d }); }; // a car at rest, d metres to the right of the axis

// the road: bends that link up from the first seconds, real changes of width, no edge that jumps sideways, two stretches never side by side
assert(Math.max(...S.slice(0, T.fin).map(s => Math.abs(s.k))) < 1 / 36, 'a bend is too tight'); M.bends.slice(1, 7).forEach((b, i) => assert(b[1] - M.bends[i][2] < 180, `${b[1] - M.bends[i][2]} m of straight before ${b[0]}`));
{ const w = S.slice(0, T.fin).map(s => s.wl + s.wr).sort((a, b) => a - b); assert(w[0] > 17 && w[0] < 19 && w.at(-1) > 46 && w[Math.round(w.length * 0.9)] - w[Math.round(w.length * 0.1)] > 4, `widths from ${w[0]} to ${w.at(-1)}`);
  for (let i = 1; i < T.fin; i++) assert(Math.abs(S[i].wl - S[i - 1].wl) < 1.2 && Math.abs(S[i].wr - S[i - 1].wr) < 1.2, `the edge jumps at sample ${i}`);
  for (let i = 0; i < T.fin; i += 5) for (let j = i + 120; j < T.fin; j += 5) assert(Math.hypot(S[i].x - S[j].x, S[i].z - S[j].z) > S[i].w + S[j].w + 40, `the road comes back beside itself at samples ${i} and ${j}`); }

// every floor is level, and the road crosses it; what stands on the plan leaves the road free (the open ones let it through)
M.plates.forEach(([x, z, a, b], k) => { const on = S.filter(s => { const r = Math.hypot(s.x - x, s.z - z); return r > a - 14 && r < b + 14; }); assert(on.length > 20, `no road on floor ${k + 1}`); assert(Math.max(...on.map(s => s.y)) - Math.min(...on.map(s => s.y)) < 0.05, `floor ${k + 1} is not level`); });
{ const ids = new Set(), { VOLUMES } = EXTRAVAGANZA_PLAN; for (const [id, x, z, turn, l, w, , fl] of VOLUMES) { assert(!ids.has(id), `${id} twice`); ids.add(id); if (/[oa]/.test(fl) || id === 'S06_DIAMOND_CAR') continue; const c = Math.cos(turn * Math.PI / 180), s = Math.sin(turn * Math.PI / 180);
    for (const q of S) { const dx = q.x - x, dz = q.z - z, d = -dx * -q.tz - dz * q.tx, e = d < 0 ? q.wl : q.wr, u = Math.max(0, Math.abs(dx * c + dz * s) - l / 2), v = Math.max(0, Math.abs(dz * c - dx * s) - w / 2); const gap = /r/.test(fl) ? Math.hypot(dx, dz) - l / 2 : Math.hypot(u, v); assert(gap > e + 1.5, `${id} stands on the road, ${gap.toFixed(1)} m from its axis`); } }
  assert(VOLUMES.length > 700, `${VOLUMES.length} volumes`); }

// the only thing on the road stands in the widest place, with a way on both sides; a car that aims for either is not pushed into it
const hall = S.reduce((b, s, i) => Math.hypot(s.x - M.hall[0], s.z - M.hall[1]) < Math.hypot(S[b].x - M.hall[0], S[b].z - M.hall[1]) ? i : b, 0); assert(M.obst.every(o => o[0] === M.hall[0] && o[1] === M.hall[1]) && Math.min(S[hall].wl, S[hall].wr) - 4 * Math.SQRT2 > 16, 'the stand leaves no way');
for (const d of [-12, 12]) { const U = buildTrack(THREE, M); for (let i = hall - 40; i < hall + 40; i++) { const e = Math.min(1, (40 - Math.abs(i - hall)) / 26), f = e * e * (3 - 2 * e); Object.assign(U.S[i], { dl: U.S[i].dl * (1 - f) + d * f, kl: 0 }); } const r = lap(U, undefined, at(6250), at(6600)); assert(!r.hits, `${r.hits} contacts through the hall at ${d} m`); }

// a clean run touches nothing; a drifting one finishes
{ const r = lap(T); assert(!r.hits && r.t > 110 && r.t < 150, `run ${r.t.toFixed(1)} s, ${r.hits} contacts`); const d = lap(T, driveSkid(T, 1, 1.05, 0.9, 0.3)); assert(d.c.dist >= T.fin - 3, 'the drifting run does not finish'); console.log(`OK  extravaganza: ${r.t.toFixed(1)} s on autopilot, no contact; drifting ${d.t.toFixed(1)} s`); }

// the floors: one that turns with the bend throws the car out faster than the same floor at rest; where it turns against it, the outside of the bend is the quick way
const still = buildTrack(THREE, { ...M, plates: null }), first = T => lap(T, undefined, at(225), at(430));
{ const a = first(T), b = first(still); assert(a.v > b.v + 15 && a.part < b.part, `floor 1: ${a.v.toFixed(0)} km/h out, ${b.v.toFixed(0)} at rest`); console.log(`OK  extravaganza: out of the first floor at ${a.v.toFixed(0)} km/h, ${b.v.toFixed(0)} with the floor at rest`); }
for (const [name, m0, m1] of M.bends.filter(b => /cab rank|exchange/.test(b[0]))) { const run = d => { const U = buildTrack(THREE, M), i0 = at(m0), i1 = at(m1), R = Math.abs(M.bends.find(b => b[0] === name)[3]); for (let i = i0 - 45; i <= i1 + 45; i++) { const s = U.S[i], f = Math.min(1, (i - i0 + 45) / 45, (i1 + 45 - i) / 45); s.dl = s.dl * (1 - f) + d * f; if (i >= i0 && i <= i1) s.kl = Math.sign(s.k) / (R + d); const q = floorAt(U, s.x - s.tz * s.dl, s.z + s.tx * s.dl); s.carry = q ? q[0] * s.tx + q[1] * s.tz : 0; } return lap(U, undefined, at(m0 - 90), at(m1 + 90)); };
  const out = run(5), inside = run(-8); assert(!out.hits && out.part < inside.part - 0.8, `${name}: ${out.part.toFixed(1)} s outside, ${inside.part.toFixed(1)} s inside`); console.log(`OK  extravaganza: ${name}, ${out.part.toFixed(1)} s by the outside, ${inside.part.toFixed(1)} s on the floor that turns against it`); }

// a car at rest is carried at the speed of the floor and turned with it; left there, it is never wedged against an edge; off the floors, and on a map without any, nothing moves
let carried = 0; M.plates.forEach(([x, z, a, b, w], k) => { const park = { steer: 0, gas: 0, brake: 0 }, [p] = S.flatMap((_, i) => [0, -7, 7].map(d => put(T, i, d))).filter(c => { const e = Math.hypot(c.x - x, c.z - z); return e > a + 3 && e < b - 3 && (!a || Math.abs(S[c.idx].k) > 0.018); }); // on a ring, in the bend it goes round: there the motion of the floor is the true one
  assert(p, `floor ${k + 1} is not under the road`); { const f = floorAt(T, p.x, p.z); if (f[0] * Math.cos(p.th) + f[1] * Math.sin(p.th) < 0) p.th += Math.PI; } const t0 = p.th; /* nose in the sense of the floor: the other way it slides under wheels that roll */ for (let j = 0; j < 30; j++) step(p, park, T, H); assert(Math.abs(p.th - t0 - w * 0.25) < 0.03, `floor ${k + 1} turns a car by ${(p.th - t0).toFixed(3)}`);
  for (let j = 0; j < 130; j++) step(p, park, T, H); const f = floorAt(T, p.x, p.z); if (f && f[2] === w && p.wallT < -1.2) { carried++; const v = (p.vx * f[0] + p.vz * f[1]) / (f[0] ** 2 + f[1] ** 2); assert(v > 0.7 && v < 1.4, `floor ${k + 1} carries a car at ${v.toFixed(2)} of its speed`); }
  let top = 0; for (let j = 0; j < 3600; j++) { step(p, park, T, H); top = Math.max(top, kmh(p)); } assert(top < 90, `a car nobody drives reaches ${top.toFixed(0)} km/h from floor ${k + 1}`); const d0 = p.dist; let t = 0; while (p.dist < d0 + 60 && t < 40) { step(p, autopilot(p, T), T, H); t += H; } assert(p.dist >= d0 + 60, `a car left on floor ${k + 1} stays stuck at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`); });
assert(carried > 5, `only ${carried} floors measured`);
{ const park = { steer: 0, gas: 0, brake: 0 }, c = put(still, at(300)), x = c.x, z = c.z; for (let j = 0; j < 240; j++) step(c, park, still, H); assert(Math.hypot(c.x - x, c.z - z) < 0.01 && !still.plates && floorAt(still, x, z) === null, 'a car moves on a floor at rest'); }

// drifting, the way the map is meant to be driven: the floors pay there too, and no more than a brush against a wall per two kilometres; what throws the car at the inner balustrade shows here
for (const a of [[1, 1, 0.9, 0.3], [1, 1.05, 0.9, 0.3], [1, 1.15, 0.8, 0.3]]) { const run = T => { const c = newCar(T), drive = driveSkid(T, ...a); let t = 0, hits = 0, worst = 0; while (c.dist < T.fin - 3 && t < 400) { step(c, drive(c), T, H); t += H; if (c.hit > 1) { hits++; worst = Math.max(worst, c.hit); } } return { t, hits, worst }; }, r = run(T), q = run(still);
  assert(r.hits <= 4 && r.worst < 12 && r.t < q.t - 1.5, `drifting ${a}: ${r.hits} contacts up to ${r.worst.toFixed(0)} m/s, ${r.t.toFixed(1)} s, ${q.t.toFixed(1)} s with the floors at rest`); console.log(`OK  extravaganza: drifting ${r.t.toFixed(1)} s, ${q.t.toFixed(1)} s with the floors at rest, ${r.hits} contacts`); }

// the rivals, at the three difficulties, stay off the walls
for (const D of DIFF) { const R = newRace(T, 1, AI_LVL.map(l => l * D.k), D.el, { launch: true, diff: D }), hits = R.cars.map(() => 0); let t = 0; while (t < 200 && !R.cars.slice(1).every(c => c.ending)) { stepRace(R, null, H); t += H; R.cars.forEach((c, i) => { if (i && !c.ending && c.hit > 1) hits[i]++; }); } assert(Math.max(...hits) < 3, `${D.label}: the rivals touch the walls ${hits.slice(1)} times`); }

// a whole race: everyone arrives and stops before the end of the terrace
{ const R = newRace(T, M.laps, [0.95, 0.92, 0.9], 0, { launch: true, diff: DIFF[1] }), idle = { steer: 0, gas: 0, brake: 0 }; let t = 0; while (t < 300 && !R.cars.every(c => c.ending && Math.hypot(c.vx, c.vz) < 1)) { stepRace(R, R.cars.map((c, i) => i ? idle : autopilot(c, T)), H); t += H; } assert(t < 300, 'a car does not arrive'); console.log(`OK  extravaganza: a race of four, all parked at ${t.toFixed(0)} s`); }
