// Speed balance of maps (sim.js, no browser): node tools/speed.js [map…]   (no argument: all maps in MAPS; CAR='{…}' MAP='{…}' override the first map as in rpm.js)
// Drives the autopilot lap (the fastest clean lap the simulation drives: it brakes to vAllowed, never slides; a drifting player is slower in bends, so a player at the limit spends
// at least as much time at full speed on the straights, never much more) and reports the speed mode (speedMode in sim.js: dial speeds that switch it on / off, and the share of the TIME spent in it on the gold lap, on the medal reference lap
// and on an average one: full throttle, but bends 12 % slower and earlier braking, a gauge of nitro per lap), then, in TIME % / DISTANCE %: within 3 % of the lap's top speed (the car is often drag-limited under vg, its limiter speed in top gear), at the limiter in top gear; then the speedometer reading (M.dial) at p10/p50/p90/max; the last true speed is the one to copy into dial[1].
const THREE = require('../vendor/three/three.module.js'); globalThis.window = globalThis;
require('../src/data/maps.js'); require('../src/data/gold-laps.js'); require('../src/engine/sim.js');
const H = 1 / 120, ids = process.argv.slice(2).length ? process.argv.slice(2) : MAPS.map(m => m.id), rows = [];
const vOf = tr => { const v = []; for (let i = 4; i < tr.length; i += 4) v.push(Math.hypot(tr[i] - tr[i - 4], tr[i + 2] - tr[i - 2]) * 20); return v; };
const within = (v, SM) => { let f = false, k = 0; for (const x of v) if (f = fast(f, x, SM)) k++; return Math.round(100 * k / v.length); };
const average = T => { const c = newCar(T), v = []; let lap = 0; while (c.dist < 2 * T.n && v.length < 1e5) { const a = autopilot(c, T), sp = Math.hypot(c.vx, c.vz), va = vAllowed(T, c.idx, 32) * 0.88; a.gas = sp < va ? 1 : 0; a.brake = sp > va + 3 ? 1 : 0; step(c, a, T, H); if (c.dist >= T.n) { if (!lap) { lap = 1; c.nitro = 1; } v.push(sp); } } return v; };
ids.forEach((id, k) => {
  const M = MAPS.find(m => m.id === id); if (!M) return console.log('unknown map: ' + id);
  if (!k && process.env.CAR) Object.assign(M.car, JSON.parse(process.env.CAR));
  if (!k && process.env.MAP) Object.assign(M, JSON.parse(process.env.MAP));
  const T = buildTrack(THREE, M), n = T.n, c = newCar(T), C = M.car, top = C.ratios.length - 1;
  const vg = C.red / 60 * 2 * Math.PI * C.wheel / (C.ratios[top] * C.final) * 3.6; // limiter in top gear, true km/h
  let t = 0, tl = 0, N = 0, D = 0, nr = 0, nrd = 0, lim = 0, limd = 0, last = c.dist; const sp = [], rec = [];
  while (c.dist < 2 * n && t < 900) {
    step(c, autopilot(c, T), T, H); t += H;
    if (c.dist < n) { last = c.dist; continue; }
    const v = Math.hypot(c.vx, c.vz) * 3.6, dd = Math.max(0, c.dist - last) || 0; last = c.dist; N++; D += dd; sp.push(v);
    rec.push([v, dd]);
    if (c.gear === top && c.rpm > 0.97 * C.red) { lim++; limd += dd; }
  }
  const ref = lapRef(T).trace, gold = challengeRead(TRACES_GOLD[id]).trace || ref, SM = speedMode(T, [ref, gold]);
  const vm = Math.max(...rec.map(r => r[0])); rec.forEach(r => { if (r[0] >= 0.97 * vm) { nr++; nrd += r[1]; } });
  const p = (a, b) => `${(100 * a / N).toFixed(0)}/${(100 * b / D).toFixed(0)}`, q = x => Math.round(sp.slice().sort((a, b) => a - b)[Math.floor(x * (sp.length - 1))]);
  rows.push({ id, dial: M.dial.join('-'), 'mode on/off': SM.dial + '/' + Math.round(dialKmh(M, SM.off)), 'in it, gold/ref/average %': [vOf(gold), vOf(ref), average(T)].map(v => within(v, SM)).join('/'), vg: Math.round(vg), '3% of lap max t/d%': p(nr, nrd), 'limiter t/d%': p(lim, limd), 'disp p10/50/90/max': [q(.1), q(.5), q(.9), q(1)].map(x => Math.round(dialKmh(M, x / 3.6))).join('/'), true: [q(.5), q(.9), q(1)].join('/') });
});
console.table(rows);
