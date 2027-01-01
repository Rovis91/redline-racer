// node test-real.js: the roads whose surface turns to any angle (M.real, sim.js), on a made-up lap: two straights, a loop on each, and a tube one rides all the way round on the first one.
// node test-real.js opt: prints that road (the fields of a map), to lay it over an existing one and look at it.
const assert = require('assert'), THREE = require('../vendor/three/three.module.js');
require('../src/data/maps.js'); require('../src/engine/sim.js');
const LOOP = 45, BEND = 110, TUBE = 12, STEP = 5, turn = 2 * Math.PI * LOOP, A = 1100, arc = Math.PI * BEND, half = A + turn + arc; // m: radii, then the lengths of a flat straight, of a bend and of half a lap
const ease = f => { f = Math.max(0, Math.min(1, f)); return f * f * (3 - 2 * f); }, from = 300, tube = [580, 700, 900, 1020].map(s => s + turn); // the loop; where the walls rise, meet, part, are flat again
function at(s) { // the plan and the real place at s metres; the second half of the lap is the first one turned over
  const second = s >= half, u = s % half; let x, z, X, Z, Y = 0, nx = 0, ny = 1, k = 0, w = 8, closed = 0;
  if (u < A + turn) { x = X = u; z = 0; const v = u - from; if (v > 0) { const a = Math.min(v, turn) / LOOP; X = Math.min(u, from) + Math.max(0, v - turn) + LOOP * Math.sin(a); Y = LOOP * (1 - Math.cos(a)); Z = 24 * ease(v / turn); nx = -Math.sin(a); ny = Math.cos(a); } else Z = 0;
    if (!second) { const f = ease((u - tube[0]) / (tube[1] - tube[0])) * ease((tube[3] - u) / (tube[3] - tube[2])); k = f / TUBE; w = 8 + f * (Math.PI * TUBE - 8); closed = f === 1 ? 1 : 0; } }
  else { const a = (u - A - turn) / BEND; x = A + turn + BEND * Math.sin(a); z = BEND * (1 - Math.cos(a)); X = x - turn; Z = z + 24; }
  return second ? { p: [A + turn - x, 2 * BEND - z, Y, w], r: [A - X, Y, 2 * BEND + 24 - Z, -nx, ny, 0, k, closed] } : { p: [x, z, Y, w], r: [X, Y, Z, nx, ny, 0, k, closed] };
}
const n0 = Math.round(2 * half / STEP), rows = Array.from({ length: n0 }, (_, i) => at(i * 2 * half / n0)), round = a => a.map(v => +v.toFixed(5)), mid = (tube[1] + tube[2]) / 2;
const ROAD = { sc: 1, W: 8, pts: rows.map(q => round([q.p[0], q.p[1], 0, q.p[3]])), real: rows.map(q => round(q.r)), pull: 0.5, rail: [[[tube[0], 0], [tube[1], 20], [tube[2] - 30, 2 * Math.PI * TUBE]], [[tube[2] - 28, 0], [tube[3], 0]]],
  laps: 2, sprint: null, wide: null, jumps: null, trough: null, shoulder: null, place: null, traffic: 0, truck: null, obst: null, hotList: [1, 20], sect: [150, 300], amb: [], tun: null, segs: null };
if (process.argv[2] === 'opt') { console.log(JSON.stringify(ROAD)); process.exit(); }

const M = { ...MAPS.find(m => m.id === 'steam'), ...ROAD }, T = buildTrack(THREE, M), { S, n, real } = T, ds = 2 * half / n, idx = s => Math.round(s / ds) % n, H = 1 / 120;
const len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), where = c => realCarry(T, c).slice(12).map((v, j, m) => { const o = realCarry(T, c); return v + o[j] * c.x + o[4 + j] * c.y + o[8 + j] * c.z; });
const nose = c => { const o = realCarry(T, c), x = Math.cos(c.th), z = Math.sin(c.th); return [0, 1, 2].map(j => o[j] * x + o[8 + j] * z); };
const put = (s, d, v, e = 0) => { const i = idx(s), q = S[i], c = newCar(T), th = Math.atan2(q.tz, q.tx) + e; return Object.assign(c, { idx: i, x: q.x - q.tz * d, z: q.z + q.tx * d, y: 0, d, th, vx: Math.cos(th) * v, vz: Math.sin(th) * v, vf: v, dist: 200 }); };
const none = { steer: 0, gas: 1, brake: 0, hand: false };

for (const m of MAPS) if (!m.real) assert.strictEqual(buildTrack(THREE, m).real, null, m.id + ' drives on its plan'); // (their laps: test-maps.js)
{ // the shape: at the top of the loop the car hangs head down, 2 radii up; the carry is rigid and puts the car where the surface is
  const i = idx(from + turn / 2), o = realCarry(T, put(from + turn / 2, 3, 40)); assert(Math.abs(real[i].p[1] - 2 * LOOP) < 0.5 && o[5] < -0.99, 'top of the loop'); assert(Math.abs(real[i].kn - 1 / LOOP) < 1e-3, 'bending of the loop');
  for (const a of [0, 4, 8]) for (const b of [0, 4, 8]) assert(Math.abs(o[a] * o[b] + o[a + 1] * o[b + 1] + o[a + 2] * o[b + 2] - (a === b)) < 1e-9, 'rigid'); }
{ // round the tube, across the seam: real place, direction and speed go on
  const c = put(tube[1] + 20, 0, 45, 0.6); let p = where(c), t = nose(c), up = 1, far = 0, bent = 0, seam = 0, back = 0;
  for (let k = 0; k < 400 && c.idx < idx(tube[2] - 10); k++) { const d = c.d, v = Math.hypot(c.vx, c.vz); step(c, none, T, H); const q = where(c), u = nose(c); assert(Math.abs(len(p, q) / H / v - 1) < 0.06, 'speed over the real surface ' + (len(p, q) / H).toFixed(1) + ' for ' + v.toFixed(1)); far = Math.max(far, len(p, q)); bent = Math.max(bent, len(t, u));
    if (Math.abs(d - c.d) > TUBE) seam++; up = Math.min(up, realCarry(T, c)[5]); if (seam && Math.abs(c.d) < 6) back = 1; p = q; t = u; assert(!c.hit && !c.rub, 'nothing to touch in a tube'); }
  assert(seam === 1 && back && up < -0.99 && bent < 0.1, 'once round the tube ' + [seam, back, up, bent]); console.log('OK  real: round the tube through the seam, ' + far.toFixed(2) + ' m and ' + bent.toFixed(3) + ' rad a step at most'); }
{ // the weight across: a hands-off car on a wall of the tube is drawn down with the pull, and runs straight without it
  const fall = (pull, d) => { const Q = { ...T, mapDef: { ...M, pull } }, c = put(tube[1] + 5, d, 45); for (let k = 0; k < 120; k++) step(c, none, Q, H); return c.d - d; }, q = TUBE * Math.PI / 2;
  assert(Math.abs(fall(0, q)) < 0.05 && fall(0.5, q) < -1 && fall(0.5, -q) > 1, 'weight across ' + [fall(0, q), fall(0.5, q), fall(0.5, -q)]);
  const climb = pull => { const c = put(from + turn / 4, 0, 45), v = c.vf; for (let k = 0; k < 30; k++) step(c, none, { ...T, mapDef: { ...M, pull } }, H); return (Math.hypot(c.vx, c.vz) - v) * 4; }; assert(Math.abs(climb(0) - climb(1) - 9.81) < 0.3, 'weight along ' + (climb(0) - climb(1))); }
{ // where the tube closes and opens, its edge guides and costs no speed
  let worst = 0; for (const s of [tube[1] - 50, tube[2] - 30]) for (const d of [-0.97, 0.97]) { const c = put(s, d * S[idx(s)].w, 50, Math.sign(d) * 0.15), o = put(s, 0, 50); for (let k = 0; k < 120; k++) { step(c, none, T, H); step(o, none, T, H); assert(real[c.idx].closed || Math.abs(c.d) <= S[c.idx].w, 'let out'); } worst = Math.max(worst, Math.hypot(o.vx, o.vz) - Math.hypot(c.vx, c.vz)); }
  assert(worst < 3, 'speed lost at the mouth ' + worst); }
{ // a wheel held at random: never out of the surface, never held
  let seed = 7, still = 0; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let r = 0; r < 12; r++) { const c = newCar(T); let w = 0, st = 0, max = 0; for (let k = 0; k < 120 * 60; k++) { if (k % 40 === 0) w = rnd() * 2 - 1; const a = autopilot(c, T); step(c, { ...a, steer: k % 400 < 160 ? w : a.steer }, T, H); assert(isFinite(c.x) && Math.abs(c.d) < S[c.idx].w + 0.5, 'outside at ' + c.idx + ': ' + c.d); st = k > 400 && Math.hypot(c.vx, c.vz) < 3 ? st + 1 : 0; max = Math.max(max, st); } still = Math.max(still, max); }
  assert(still < 240, 'held for ' + still / 120 + ' s'); }
{ // the autopilot: a clean lap along the rail, all the way round the tube; then a race, whose rivals meet across the seam and leave each other alone where only the plan crosses itself
  const c = newCar(T); let hits = 0, top = 1, t = 0; while (c.dist < 2 * n && t < 300) { step(c, autopilot(c, T), T, H); t += H; if (c.rub) hits++; if (real[c.idx].closed) top = Math.min(top, realCarry(T, c)[5]); } assert(c.dist >= 2 * n && !hits && top < -0.95, 'autopilot ' + [c.dist, hits, top]);
  const R = newRace(T, 1, AI_LVL); let g = 0; while (R.cars.some(o => !o.ending) && g < 300) { stepRace(R, null, H); g += H; } assert(g < 300 && R.cars.every(o => isFinite(o.x)), 'the race ends');
  const w = Math.PI * TUBE, run = (da, db) => { const Q = newRace(T, 1, AI_LVL), [a, b] = Q.cars; Q.cars.length = 2; Object.assign(a, put(mid, da, 40), { lvl: 1 }); Object.assign(b, put(mid, db, 40), { lvl: 1 }); const x = b.x, z = b.z; stepRace(Q, [none, none], H); return Math.hypot(b.x - x, b.z - z) > 0.4; };
  assert(run(w - 0.5, -w + 0.5), 'two cars on either side of the seam touch'); assert(!run(w - 3, -w + 3), 'further apart they do not');
  console.log('OK  real: a lap by the autopilot ' + (t / 2).toFixed(1) + ' s, a race ' + g.toFixed(0) + ' s'); }
{ // back on track, and the trace of a lap read again through the seam
  const c = put(mid, 30, 20); for (let k = 0; k < 70; k++) backOnTrack(c, { back: true }, T, [], H); assert(Math.abs(c.d) < 0.01 && c.helped, 'put back on the axis');
  const i = idx(mid), s = S[i], w = s.w, P = d => [s.x - s.tz * d, 0, s.z + s.tx * d, 0], g = stretch([...P(w - 1), ...P(1 - w)], 4, seamOf(M)); for (let k = 0; k < g.length; k += 4) assert(Math.abs((g[k] - s.x) * -s.tz + (g[k + 2] - s.z) * s.tx) > w - 1.1, 'the ghost crosses the tube'); }
import('../src/engine/hitbox.js').then(({ watch }) => { // ?hitbox: the walls stand on the real edges, none where the section is closed
  const P = watch(THREE, T, { add() {} }).geometry.attributes.position, open = S.filter(s => !s.closed).length; assert.strictEqual(P.count, open * 2 * 6);
  const q = realPoint(real[0], -(S[0].w - 1.1)); assert(len([P.getX(0), P.getY(0), P.getZ(0)], q) < 1e-3, 'hitbox off the edge'); });
