// node test-shoulder.js — the shoulder of a road (M.shoulder, sim.js): off by default, walls pushed back, the clean lap unchanged, a surface that slows, none in a tunnel, and fewer hits for the novice robot.
const assert = require('assert'), THREE = require('../vendor/three/three.module.js'); globalThis.window = globalThis;
require('../src/data/maps.js'); require('../src/engine/sim.js'); require('./novice-robot.js');
const H = 1 / 120, map = id => MAPS.find(m => m.id === id), track = (id, o) => buildTrack(THREE, { ...map(id), ...o });
for (const M of MAPS) if (M.shoulder) { const [Z] = M.shoulder, k = M.pts.length; assert(Array.isArray(Z) ? Z.every(([a, b, l, r]) => a >= 0 && a < k && b >= 0 && b < k && Math.min(l, r) >= 0 && Math.max(l, r) > 0) : Z > 0, M.id + ' : a shoulder has a width'); }
{ // walls and line
  const A = track('touge', { shoulder: undefined }), B = track('touge', { shoulder: [4] }); assert(A.verge === null && A.S.every(s => s.a === s.w), 'no shoulder unless declared');
  B.S.forEach((s, i) => { assert(s.a === A.S[i].w && Math.abs(s.w - s.a - 4) < 1e-9, 'the wall moves back by 4 m'); assert(s.dl === A.S[i].dl, 'the ideal line stays on the asphalt'); });
  assert(Math.abs(lapRef(A).t - lapRef(B).t) < 1e-9, 'the reference lap does not use the shoulder');
}
{ // the surface: full throttle for 3 s from 40 m/s, on a flat straight without end, on the asphalt then on the shoulder
  const T = track('touge', { shoulder: [4] }), go = (d, on = {}) => { const O = { x: 0, y: 0, z: 0, tx: 1, tz: 0, k: 0, sl: 0, w: 10, a: 6, pl: 6, rc: 0 }, L = { ...T, S: [O], n: 1, obst: null, cam: null, surf: null, ...on };
    const c = Object.assign(newCar(T), { x: 0, z: d, th: 0, vx: 40, vz: 0, vf: 40, d, idx: 0, gear: 2, lastGear: 2 }); for (let i = 0; i < 3 / H; i++) { O.x = c.x; step(c, { steer: 0, gas: 1, brake: 0, hand: false }, L, H); } return [c.vx, c.ground]; };
  const [v0, g0] = go(0), [v1, g1] = go(8); assert(g0 === SURF.sec && g1 === SURF.verge, 'the ground under the car'); assert(v1 < v0 - 8, `the shoulder slows the car (${v1.toFixed(0)} against ${v0.toFixed(0)} m/s)`);
  const snow = { surf: [SURF.snowSurf], verge: SURF.snowDeep }, [v2, g2] = go(0, snow), [v3, g3] = go(8, snow); assert(g2 === SURF.snowSurf && g3 === SURF.snowDeep && v3 < v2 - 5, `deep snow slows the car (${v3.toFixed(0)} against ${v2.toFixed(0)} m/s)`);
  for (const k of ['corner', 'brakes', 'trac', 'gripCoef']) assert(SURF.snowDeep[k] >= SURF.snowSurf[k], 'deep snow never grips better than the packed snow of the road: ' + k);
}
{ // a tunnel keeps its walls: no shoulder inside, and it closes gradually
  const T = track('ville', { shoulder: [4] }), { S, n } = T; for (let i = T.t0; i <= T.t1; i++) assert(S[i].w === S[i].a, 'no shoulder in the tunnel');
  assert(S.some(s => s.w - s.a > 3.99)); S.forEach((s, i) => assert(Math.abs(S[(i + 1) % n].w - s.w) < 0.25, 'the wall does not jump')); }
{ // by zone and by side: the walls differ, the asphalt and the clean lap do not, a car is stopped by the wall of its own side, and a zone over the start line holds
  const A = track('touge', { shoulder: undefined }), T = track('touge', { shoulder: [[[4, 7.5, 6, 0], [7, 9, 0, 3], [46, 1, 2, 2]]] }), { S, n } = T, at = p => { const [x, z] = map('touge').pts[p], k = map('touge').sc; return S.reduce((b, s, i) => Math.hypot(s.x - x * k, s.z - z * k) < Math.hypot(S[b].x - x * k, S[b].z - z * k) ? i : b, 0); };
  const gap = (i, sd) => roadEdge(S[i], sd) - S[i].a, near = (v, w) => Math.abs(v - w) < 1e-9; assert(near(gap(at(5), -1), 6) && near(gap(at(5), 1), 0) && near(gap(at(8), 1), 3) && near(gap(0, -1), 2) && near(gap(at(20), 1), 0) && near(gap(at(20), -1), 0), 'left and right of each zone');
  S.forEach((s, i) => { assert(s.a === A.S[i].w && s.dl === A.S[i].dl && s.w === Math.max(s.wl, s.wr)); for (const sd of [-1, 1]) assert(Math.abs(roadEdge(S[(i + 1) % n], sd) - roadEdge(s, sd)) < 0.35, 'the wall does not jump'); });
  for (const sd of [-1, 1]) { const i = at(5), s = S[i], c = Object.assign(newCar(T), { idx: i, x: s.x - s.tz * sd * 20, z: s.z + s.tx * sd * 20, y: s.y, th: Math.atan2(s.tz, s.tx) }); step(c, { steer: 0, gas: 0, brake: 0, hand: false }, T, H); assert(Math.abs(Math.abs(c.d) - roadEdge(S[c.idx], sd) + T.car.hull[1]) < 0.05, 'held by the wall of its side'); }
  assert(near(lapRef(A).t, lapRef(T).t), 'the reference lap does not change');
}
{ // on a plaza, off the road: the ground of the plaza, not that of the shoulder
  const T = track('paris', { shoulder: [[[20, 22, 2, 2]]] }), i = T.S.findIndex((s, k) => insidePlace(T, s.x, s.z) && insidePlace(T, s.x - s.tz * (s.w + 6), s.z + s.tx * (s.w + 6))), s = T.S[i], d = s.w + 6; assert(i >= 0);
  const c = Object.assign(newCar(T), { idx: i, d, x: s.x - s.tz * d, z: s.z + s.tx * d, y: s.y, th: Math.atan2(s.tz, s.tx) }); step(c, { steer: 0, gas: 0, brake: 0, hand: false }, T, H); assert(c.ground === SURF.cobbles, 'the plaza keeps its ground');
}
{ // the point of it: a beginner hits the walls far less
  const o = { laps: 1 }, a = novice(track('egee', { shoulder: undefined }), o), b = novice(track('egee', { shoulder: [4] }), o); assert(a.done && b.done && b.hits < a.hits / 2, `novice: ${b.hits} hits with a shoulder, ${a.hits} without`);
  console.log(`OK  shoulder: novice on egee ${a.hits} hits per lap, ${b.hits} with 4 m on each side`);
}
