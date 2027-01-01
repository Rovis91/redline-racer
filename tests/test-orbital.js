// The map "orbital" (Orbital Junk 2186): one lap on walls, ceilings and tubes (M.real), its live rail that fills the nitro (M.live) and its dead panels. node tests/test-orbital.js
const THREE = require('../vendor/three/three.module.js'), assert = require('assert'); globalThis.window = globalThis;
require('../src/data/maps.js'); require('../src/engine/sim.js'); require('../src/maps/orbital/plan-orbital.js');
const M = [...DRAFTS, ...MAPS].find(m => m.id === 'orbital'), T = buildTrack(THREE, M), { S, n, real } = T, H = 1 / 120, LEN = ORBITAL_PLAN.len, at = m => Math.round(((m % LEN) + LEN) % LEN / LEN * n) % n, metre = i => i / n * LEN, kmh = c => Math.hypot(c.vx, c.vz) * 3.6;
const lap = (T, drive = c => autopilot(c, T), laps = M.laps, c = newCar(T)) => { let t = 0, rub = 0, slow = 1e9; const where = new Set(); while (c.dist < laps * n && t < 500) { step(c, drive(c), T, H); t += H; if (c.rub) { rub++; where.add(Math.round(metre(c.idx) / 20) * 20); } if (c.dist > 300) slow = Math.min(slow, kmh(c)); assert(Number.isFinite(c.x + c.vf + c.th), `a broken number at ${metre(c.idx).toFixed(0)} m`); } return { t, rub, where: [...where], slow, c }; };

// the road: what the contract asks of the lap, and the overhead road that joins both its ends, head down in its middle
assert(Math.abs(LEN - 7058) < 2 && S.filter(s => s.closed).length / n > 0.2, 'length, or share of the tubes');
for (let i = 0; i < n; i++) { const a = real[i], b = real[(i + 1) % n], d = Math.hypot(...a.p.map((v, k) => v - b.p[k])); assert(d > 1.7 && d < 2.3 && a.t.reduce((v, x, k) => v + x * b.t[k], 0) > 0.995 && a.n.reduce((v, x, k) => v + x * b.n[k], 0) > 0.98, `the road jumps at ${metre(i).toFixed(0)} m: ${d.toFixed(2)} m`); }
assert(real[at(3190)].n[1] < -0.9 && real[at(1400)].closed && real[at(4450)].k > 0 && !real[at(4450)].closed && real[at(5900)].closed, 'overhead road, conduit, trough of the hull, barrel');

// a clean race touches nothing, and no flat-out stretch turns slow
const race = lap(T); assert(race.c.dist >= M.laps * n && race.t > 215 && race.t < 250, `race of ${race.t.toFixed(1)} s`); assert(!race.rub, `contacts at ${race.where}`); assert(race.slow > 100, `down to ${race.slow.toFixed(0)} km/h`);
console.log(`OK  orbital: two laps in ${race.t.toFixed(1)} s on autopilot, no contact, never under ${race.slow.toFixed(0)} km/h`);

// the live rail: at 2 m from its middle the nitro fills, at 4 m it does not; none outside it, and none for a slow car
const put = (i, d, v) => { const c = newCar(T), s = S[i]; return Object.assign(c, { x: s.x - s.tz * d, z: s.z + s.tx * d, y: s.y, th: Math.atan2(s.tz, s.tx), idx: i, d, vx: s.tx * v, vz: s.tz * v, vf: v }); };
const fill = (i, d, v = 45) => { const c = put(i, d, v); for (let k = 0; k < 6; k++) step(c, { steer: 0, gas: 1, brake: 0 }, T, H); return c.nitro / 6 / H; };
for (const m of [620, 1300, 3000, 3300, 3700, 4600, 5700, 6300]) { const i = at(m), a = nearD(T, i, S[i].live, 0); assert(S[i].live !== undefined, `no rail at ${m} m`); for (const d of [a, a - 2 * Math.sign(a || 1)]) assert(Math.abs(fill(i, d) - M.live[1]) < 0.02, `${fill(i, d)} a second at ${m} m, ${(d - a).toFixed(0)} m off the rail`); assert(!fill(i, a - 4 * Math.sign(a || 1)) && !fill(i, a, 8), `it fills off the rail at ${m} m`); }
for (const m of [200, 2200, 4050, 5000, 6700]) assert(S[at(m)].live === undefined && !fill(at(m), 0), `a rail at ${m} m`);

// the rail is worth its detour: faster than staying on the bottom, in each section
{ const time = (U, a, b) => { const c = put(at(a), U.S[at(a)].dl, 45); let t = 0; while (c.dist < at(b) - at(a) && t < 60) { step(c, autopilot(c, U), U, H); t += H; } return t; };
  for (const [name, a, b] of [['conduit', 940, 1990], ['main', 4150, 4850], ['barrel', 5440, 6530]]) { const low = buildTrack(THREE, { ...M, obst: [], rail: [[[a, 0], [b, 0]]] }), u = time(T, a, b), v = time(low, a, b); assert(u < v - (name === 'main' ? 0.3 : 1), `${name}: ${u.toFixed(1)} s on the rail, ${v.toFixed(1)} s on the bottom`); console.log(`OK  orbital: ${name}, ${u.toFixed(1)} s on the rail, ${v.toFixed(1)} s on the bottom`); } }

// the dead panels: off the rail, and whoever runs into one, anywhere across it, is put aside and goes on; nowhere does the gas held down leave a car standing
for (const [id, s, a, w, l] of M.panels) { for (let m = s - 6; m < s + l + 2 * M.nose(w); m += 4) { const q = S[at(m)]; if (q.live !== undefined) assert(Math.abs(nearD(T, at(m), q.live, a) - a) > w + 1.5, `the rail runs into ${id} at ${m} m`); }
  for (const f of [-0.8, -0.3, 0, 0.3, 0.8]) { const c = put(at(s - 70), a + f * w, 48); let t = 0; while (c.dist < (l + 2 * M.nose(w) + 90) / 2 && t < 20) { const q = S[c.idx], la = S[(c.idx + 8) % n], tx = la.x - la.tz * c.d, tz = la.z + la.tx * c.d; step(c, { steer: Math.max(-1, Math.min(1, 3 * Math.atan2(Math.sin(Math.atan2(tz - c.z, tx - c.x) - c.th), Math.cos(Math.atan2(tz - c.z, tx - c.x) - c.th)))), gas: 1, brake: 0 }, T, H); t += H; } assert(t < 9, `${id} holds a car that arrives at ${f} of its width, ${t.toFixed(1)} s`); } }
{ let worst = 0; for (let m = 0; m < LEN; m += 90) for (const e of [-0.9, 0.9]) { const i = at(m); if (M.panels.some(([, q, a, w, l]) => m > q - 10 && m < q + l + 2 * M.nose(w) + 4 && Math.abs(nearD(T, i, a, e * S[i].w) - e * S[i].w) < w + 3)) continue; const c = put(i, e * S[i].w, 5); let t = 0; while (c.dist < 40 && t < 30) { step(c, autopilot(c, T), T, H); t += H; } worst = Math.max(worst, t); } assert(worst < 15, `a car left against the edge takes ${worst.toFixed(1)} s to leave`); }

// the mouths of the tubes cost nothing, whatever the side one comes out by
for (const [m0, m1] of [[1800, 1975], [4710, 4850], [6330, 6525]]) for (const a of [0, 0.5, 0.95]) { const i = at(m0), c = put(i, a * S[i].w, 45); let hit = 0, t = 0; while (metre(c.idx) < m1) { assert((t += H) < 15, `a car stands before the mouth at ${m1} m`); const q = S[c.idx], la = S[(c.idx + 6) % n], d = Math.sign(c.d) * Math.min(Math.abs(c.d), la.w), h = Math.atan2(la.z + la.tx * d - c.z, la.x - la.tz * d - c.x) - c.th; step(c, { steer: Math.max(-1, Math.min(1, 3 * Math.atan2(Math.sin(h), Math.cos(h)))), gas: 1, brake: 0 }, T, H); if (!real[c.idx].k) break; hit = Math.max(hit, c.hit); } assert(hit < 2, `the mouth at ${m1} m hits a car by ${hit.toFixed(0)} m/s`); }

// the rivals stay off the walls at the three difficulties, and a whole race arrives
for (const D of DIFF) { const R = newRace(T, 1, AI_LVL.map(l => l * D.k), D.el, { launch: true, diff: D }), hits = R.cars.map(() => 0); let t = 0; while (t < 250 && !R.cars.slice(1).every(c => c.ending)) { stepRace(R, null, H); t += H; R.cars.forEach((c, i) => { if (i && !c.ending && c.hit > 3) hits[i]++; }); } assert(t < 250 && Math.max(...hits) < 5, `${D.label}: ${t.toFixed(0)} s, the rivals hit something ${hits.slice(1)} times`); console.log(`OK  orbital: ${D.label}, the rivals in ${t.toFixed(0)} s, hard contacts ${hits.slice(1)}`); }

// what stands on the plan leaves the road and what rides on it free: 3 m over the surface in the open, all the inside of a hollow one; the frames over the road ('o') are open
{ const { VOLUMES } = ORBITAL_PLAN, ids = new Set(); assert(VOLUMES.length > 1000, `${VOLUMES.length} volumes`);
  const pts = []; for (let i = 0; i < n; i += 2) { const s = S[i], q = real[i]; for (let a = -s.w; a <= s.w; a += s.w / 6) for (const o of [0.6, 2.6]) pts.push(realPoint(q, a, o)); } const cell = new Map(), key = (x, z) => Math.floor(x / 40) + ',' + Math.floor(z / 40); for (const p of pts) { const k = key(p[0], p[2]); (cell.get(k) || cell.set(k, []).get(k)).push(p); }
  for (const [id, , , x, y, z, turn, L, W, h, flag] of VOLUMES) { assert(!ids.has(id), `${id} twice`); ids.add(id); if (/[oi]/.test(flag)) continue; const c = Math.cos(turn * Math.PI / 180), s = Math.sin(turn * Math.PI / 180), R = Math.hypot(L, W) / 2;
    for (let X = Math.floor((x - R) / 40); X <= Math.floor((x + R) / 40); X++) for (let Z = Math.floor((z - R) / 40); Z <= Math.floor((z + R) / 40); Z++) for (const p of cell.get(X + ',' + Z) || []) { const dx = p[0] - x, dz = p[2] - z, in2 = /r/.test(flag) ? Math.hypot(dx, dz) < L / 2 : Math.abs(dx * c + dz * s) < L / 2 && Math.abs(dz * c - dx * s) < W / 2; assert(!(in2 && p[1] > y && p[1] < y + h), `${id} stands on the road at ${p.map(Math.round)}`); } }
  console.log(`OK  orbital: ${VOLUMES.length} volumes clear of the road`); }
