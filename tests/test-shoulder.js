// node test-shoulder.js — the shoulder of a road (M.shoulder, sim.js): off by default, walls pushed back, the clean lap unchanged, a surface that slows, none in a tunnel, and fewer hits for the novice robot.
const assert = require('assert'), THREE = require('../vendor/three/three.module.js'); globalThis.window = globalThis;
require('../src/data/maps.js'); require('../src/engine/sim.js'); require('./novice-robot.js');
const H = 1 / 120, map = id => MAPS.find(m => m.id === id), track = (id, o) => buildTrack(THREE, { ...map(id), ...o });
for (const M of MAPS) assert(!M.shoulder || M.shoulder[0] > 0, M.id + ' : a shoulder has a width');
{ // walls and line
  const A = track('touge', { shoulder: undefined }), B = track('touge', { shoulder: [4] }); assert(A.verge === null && A.S.every(s => s.a === s.w), 'no shoulder unless declared');
  B.S.forEach((s, i) => { assert(s.a === A.S[i].w && Math.abs(s.w - s.a - 4) < 1e-9, 'the wall moves back by 4 m'); assert(s.dl === A.S[i].dl, 'the ideal line stays on the asphalt'); });
  assert(Math.abs(lapRef(A).t - lapRef(B).t) < 1e-9, 'the reference lap does not use the shoulder');
}
{ // the surface: full throttle for 3 s from 40 m/s, on a flat straight without end, on the asphalt then on the shoulder
  const T = track('touge', { shoulder: [4] }), go = d => { const O = { x: 0, y: 0, z: 0, tx: 1, tz: 0, k: 0, sl: 0, w: 10, a: 6, pl: 6, rc: 0 }, L = { ...T, S: [O], n: 1, obst: null, cam: null, surf: null };
    const c = Object.assign(newCar(T), { x: 0, z: d, th: 0, vx: 40, vz: 0, vf: 40, d, idx: 0, gear: 2, lastGear: 2 }); for (let i = 0; i < 3 / H; i++) { O.x = c.x; step(c, { steer: 0, gas: 1, brake: 0, hand: false }, L, H); } return [c.vx, c.ground]; };
  const [v0, g0] = go(0), [v1, g1] = go(8); assert(g0 === SURF.sec && g1 === SURF.verge, 'the ground under the car'); assert(v1 < v0 - 8, `the shoulder slows the car (${v1.toFixed(0)} against ${v0.toFixed(0)} m/s)`);
}
{ // a tunnel keeps its walls: no shoulder inside, and it closes gradually
  const T = track('ville', { shoulder: [4] }), { S, n } = T; for (let i = T.t0; i <= T.t1; i++) assert(S[i].w === S[i].a, 'no shoulder in the tunnel');
  assert(S.some(s => s.w - s.a > 3.99)); S.forEach((s, i) => assert(Math.abs(S[(i + 1) % n].w - s.w) < 0.25, 'the wall does not jump')); }
{ // the point of it: a beginner hits the walls far less
  const o = { laps: 1 }, a = novice(track('egee', { shoulder: undefined }), o), b = novice(track('egee', { shoulder: [4] }), o); assert(a.done && b.done && b.hits < a.hits / 2, `novice: ${b.hits} hits with a shoulder, ${a.hits} without`);
  console.log(`OK  shoulder: novice on egee ${a.hits} hits per lap, ${b.hits} with 4 m on each side`);
}
