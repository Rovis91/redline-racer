// The recycling hall of "orbital" (zone Z01, over the start line): the return dock, the hall of presses and bales, the freight lock; what is left about along the road, and the line itself. Context c: scenery-orbital.js.
(window.ORBITAL_ZONES = window.ORBITAL_ZONES || []).push(c => {
  const { THREE, P, LEN, Q, plan, across, clearRun, hash, lerp, hall, section, gate, put, spot, unit, onRoad, free, take, PLACE, h } = c, { PI, round, floor, abs, min, max } = Math, SIDES = [-1, 1];
  const REC = { walls: ['mWallRecA', 'mWallRecB', 'mWallRecC', 'mWallRecD'], roofs: ['mRoofA', 'mRoofB', 'mRoofA', 'mRoofC', 'mRoofB'], frame: '', floor: 'rec', back: 'rec', lamp: 0xffc27a }, STEP = 6820; // STEP: where the floor of the dock rises to that of the hall
  const back = hall('H_RETURN', { ...REC, ground: m => m > STEP ? 0 : -12 }), main = hall('H_RECYCLING', REC), lock = hall('H_LOCK', { walls: ['mWallLock'], roofs: ['mRoofB', 'mRoofA'], frame: 'LOCK', floor: 'rec', back: 'lock', lamp: 0xff9a30 });
  const brake = P.HALLS.find(q => q[0] === 'H_BRAKE'), b = section(brake, brake[3] - 1), r = section(back.H, 130), walls = null;
  back.end(1, 1, [b.L, b.R, -99, b.top], { walls }); main.end(1, 1, [r.L, r.R, 0, r.top], { walls }); main.end(-1, -1, gate('REC_LOCKDOOR')); lock.end(-1, -1, gate('MAG_MOUTH'), { walls: ['mWallLock'] });
  // the edge of the dock: a wall 12 m high across the hall where the floor rises, open under the road
  { const q = section(back.H, STEP), e = q.w + 1, at = (x, y) => across(q.p, x, y), Z = [-q.p.rz, 0, q.p.rx], o = { walls: ['mWallRecB', 'mWallRecA'], back: 'rec', key: 'dock' }; for (const [x0, x1] of [[q.L, -e], [e, q.R]]) c.fill(at, [q.p.rx, 0, q.p.rz], Z, x0, x1, -12, 0, o, 1); for (let i = 0; i < 8; i++) { const a = e * (i / 4 - 1), b = a + e / 4, y = x => realPoint(q.p.q, x)[1]; c.fill(at, [q.p.rx, 0, q.p.rz], Z, a, b, -12, min(y(a), y(b)) - 1.5, { ...o, walls }, 0); } } // its top follows the lean of the road

  // what is left about: drums, hoses, brooms, trolleys by the kerb; hooks and nets hanging from the frames; a cat asleep on a warm pipe in the lock
  const ground = m => m > STEP ? 0 : m > 6640 ? -12 : m > 800 ? 8 : 0, LEFT = ['drums0', 'drums1', 'mopBucket', 'trolley', 'broom', 'gasBottles', 'hoseReel', 'stepladder', 'toolBox', 'cableCoil', 'hydrant', 'workLamp'], HANG = ['hookChain', 'plasticNet', 'hookChain'];
  for (const [a, z, e] of [[STEP + 4, LEN + 430, 7], [6650, STEP - 8, 9]]) for (let m = a, k = 0; m < z; m += e, k++) for (const sd of SIDES) { const p = plan(m + hash(k, sd) * 4), g = ground(((m % LEN) + LEN) % LEN); if (abs(p.y - g) > 2.5) continue; const d = sd * (p.q.w + 2.4 + 2.6 * hash(k, sd, 2)), [x, , y] = across(p, d, 0); if (hash(k, sd, 3) < 0.25 || !free(x, y, 0.9, g)) continue; take(x, y, 0.9, g); put([LEFT[(k * 5 + (sd > 0 ? 3 : 0)) % LEFT.length] + 'LivingOrbital'], spot(x, g, y, hash(k, sd, 4) * 2 * PI)); }
  for (let m = 6660, k = 0; m < LEN + 780; m += 23, k++) for (const sd of k % 3 ? [SIDES[k % 2]] : SIDES) { const q = section(m > LEN + 130 ? main.H : back.H, m), [x, y, z] = across(q.p, sd * (q.w + 4 + 16 * hash(k, sd, 5)), q.top - 4.4); if (free(x, z, 1, y - 7, y)) put([HANG[(k + (sd > 0)) % 3] + 'LivingOrbital', {}, 1, 1.3, 1], spot(x, y, z, hash(k, sd) * 6, 0.8 + 0.7 * hash(k, sd, 8))); }
  { const q = section(lock.H, 905); put(['catLivingOrbital'], spot(...across(q.p, q.w + 3, 8), Math.atan2(-q.p.rz, q.p.rx))); }

  // the staff on the stand behind the line; they wave their lamps in turn (the life of the map moves them)
  c.stand = PLACE.REC_TRIBUNE;
});
// what the engine lays at the line (th.startLine[3]): no legs, they would stand on the road. The crane across the hall (REC_GATE, 10 m further on) carries the name of the station, and the three lights hang under it
SHAPES.startLineOrbital = () => [['ground', 22, 0.05, 4, 0, 0.02, 0], ['casing', 6.4, 1.3, 0.4, 0, 8.2, -8], ...[-2.6, 2.6].map(x => ['steelMat', 0.18, 1, 0.5, x, 9.2, -8.2]), ...[-1, 0, 1].map(i => ['light' + (i + 1), 1, 1, 0.1, i * 1.9, 8.2, -7.78])];
