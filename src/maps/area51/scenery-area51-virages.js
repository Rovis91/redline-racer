// "area51", the signs of the corners, all round the lap: every corner that turns 23° or more is announced before the car reaches it. The placers are described in scenery-area51.js; the boards are in shapes-area51-perimetre.js.
// Outside each bend, behind the rail: a row of single chevron boards, turned toward the car that arrives (the engine's own chevrons face the axis of the road: edge on from 200 m away, th.chev is 0). On the ground before it: painted arrows.
// The angled exit off runway A is the one bend nobody could guess (the runway goes straight on, 60 m wide): distance boards, bigger chevrons, a yellow edge line, lead-in lights, and the lit cross that closes a runway, straight ahead.
(window.AREA51 = window.AREA51 || {}).virages = ({ h, S, N, k, MAT, on, set, side, idx, pk, t0, t1, room, edgePt, halo51 }) => {
  const at = i => S[(i + N) % N], flat = { side: 2, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }, arrows = [0, 1].map(f => h.mat('flecheSolArea51', flat, f)), edge = h.mat('jauneArea51', { side: 2, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  // board(i, dir, size, sd): one chevron board at sample i, outside the bend (sd: on that side). dir: 1 = right turn. Underground the gallery leaves 2 m behind the rail: smaller, against the wall
  const board = (i, dir, size, sd = -dir) => { const s = at(i), deep = i >= t0 - 4 && i <= t1 + 4, tight = deep && Math.min(room(i - 6)[dir > 0 ? 2 : 3], room(i + 6)[dir > 0 ? 2 : 3]) < 16, w = tight ? 2 : size, q = at(i - 35), [x, z] = edgePt(s, sd, s.w + (tight ? 1 : 0.8 + w / 2));
    on('virageArea51', x, s.y, z, Math.atan2(q.x - x, q.z - z), { a: [dir, w] }); };
  const paint = (i, dir, lat = 0, w = 4, len = 7) => h.ribbon((i + N) % N, len, lat - w / 2, 0.02, lat + w / 2, 0.02, arrows[dir > 0 ? 0 : 1], len * 2);
  // the bends, read off the track itself: runs of less than 170 m of radius on the same side. Left out: the long sweeper round the dish, open and seen whole from its entry
  const seen = [idx(429, 1056), idx(612, 875)], bends = []; for (let i = 0, a = -1, sum = 0; i < N; i++) { const c = S[i].k, turn = Math.abs(c) > 1 / 170; if (a >= 0 && (!turn || c * S[a].k < 0)) { if (Math.abs(sum) > 0.4 && !(a > seen[0] - 8 && a < seen[1] - 8)) bends.push([a, i, Math.sign(sum), Math.abs(sum)]); a = -1; } if (turn && a < 0) { a = i; sum = 0; } if (turn) sum += c * 2; }
  // A bend that comes after 120 m of straight or more is announced 110 m ahead by a pair of boards, one on each side: 3 s before the bend, its own row is still 6 pixels high
  bends.forEach(([a, b, dir, ang], n) => { const hard = ang > 1.15, prev = n ? bends[n - 1][1] : bends[bends.length - 1][1] - N; if (a - prev > 60) for (const sd of [-1, 1]) board(a - 55, dir, 4.4, sd);
    for (let i = a + 4; i <= b; i += hard ? 7 : 6) board(i, dir, hard ? 4.4 : 3.6); for (const d of hard ? [75, 50, 25] : [35]) paint(a - d, dir); });
  // off runway A: r = where the road leaves the axis of the runway
  { const r = idx(1870, 379), end = idx(2030, 440); for (let i = r - 6; i < end; i += 6) board(i, 1, 7);
    for (const d of [125, 75]) for (const sd of [-1, 1]) board(r - d, 1, 7, sd);
    for (const d of [130, 90, 50]) for (const lat of [-15, 15]) paint(r - d, 1, lat, 7, 12);
    for (let i = 0; i < 3; i++) for (const sd of [-1, 1]) side('panneauArea51', pk(1870, 379) - 300 + i * 100, sd, 2, 2.6, { keep: 1, a: [i, 5, 2.5] });
    h.ribbon(r - 100, end - r + 100, s => -s.w + 1, 0.02, s => -s.w + 2.2, 0.02, edge, 2); h.ribbon(r - 100, end - r + 100, s => s.w - 2.2, 0.02, s => s.w - 1, 0.02, edge, 2);
    for (let i = r - 60, n = 0; i < end + 20; i += 5, n++) halo51(n % 2 ? 'sodium' : 'green', at(i).x / k, at(i).z / k); // lead-in lights of a high-speed exit: green and amber in turn, down the middle of the way out
    set('croixArea51', 2010, 376, { y: -0.6, ry: -Math.PI / 2 }); }
};
