// "area51", the signs of the corners: only where nothing else shows the way. The hangar, the docks and the gallery draw their own curve, a gentle bend or a light S is read off the rail: no board there. Nothing is painted on the ground.
// Left: the tight bends of the open desert, a short row of single chevron boards outside each, behind the rail, turned toward the car that arrives (the engine's own chevrons face the axis of the road: edge on from 200 m away, th.chev is 0). Boards: shapes-area51-perimetre.js.
// The angled exit off runway A is the one bend nobody could guess (the runway goes straight on, 60 m wide): a few bigger chevrons, lead-in lights, and the lit cross that closes a runway, straight ahead.
(window.AREA51 = window.AREA51 || {}).virages = ({ S, N, k, on, set, idx, t1, edgePt, halo51 }) => {
  const at = i => S[(i + N) % N];
  // board(i, dir, size): one chevron board at sample i, outside the bend. dir: 1 = right turn
  const board = (i, dir, size) => { const s = at(i), q = at(i - 35), [x, z] = edgePt(s, -dir, s.w + 0.8 + size / 2); on('virageArea51', x, s.y, z, Math.atan2(q.x - x, q.z - z), { a: [dir, size] }); };
  // the bends, read off the track itself (runs of less than 170 m of radius on the same side), after the way out of the gallery: those of 35° or more that close under 60 m of radius, or turn by 65° or more
  for (let i = t1, a = -1, sum = 0, max = 0; i < N; i++) { const c = S[i].k, turn = Math.abs(c) > 1 / 170; if (a >= 0 && (!turn || c * S[a].k < 0)) { const ang = Math.abs(sum); if (ang > 1.13 || ang > 0.61 && max > 1 / 60) for (let j = a + 4; j <= i; j += 10) board(j, Math.sign(sum), ang > 1.15 ? 4.4 : 3.6); a = -1; } if (turn && a < 0) { a = i; sum = max = 0; } if (turn) { sum += c * 2; max = Math.max(max, Math.abs(c)); } }
  // off runway A: r = where the road leaves the axis of the runway
  { const r = idx(1870, 379), end = idx(2030, 440); for (let i = r + 6; i < end; i += 16) board(i, 1, 7);
    for (let i = r - 60, n = 0; i < end + 20; i += 5, n++) halo51(n % 2 ? 'sodium' : 'green', at(i).x / k, at(i).z / k); // lead-in lights of a high-speed exit: green and amber in turn, down the middle of the way out
    set('croixArea51', 2010, 376, { y: -0.6, ry: -Math.PI / 2 }); }
};
