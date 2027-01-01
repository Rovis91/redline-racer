// Z04 of "speedland", from the plunge to the Great Launcher: the grounds of the Big Dare and its stand, the giant and the spindle, and the yard under the three rings, where the cars one flies over stand in line before the crowd.
(window.SPEEDLAND_ZONES = window.SPEEDLAND_ZONES || []).push(c => {
  const { PI, atan2, hypot, floor, round, abs } = Math, { put, prop, folk, plot, spot, dress, mark, around, hAt, free, take, hash, deck, pt, at, S, F } = c;
  dress(4232, 4298, { folk: 1.3 }); dress(4622, 4902, { folk: 1.25 });

  // ---------- the yard of the jump: eleven rows of four cars, three trucks of the tour, four more cars; ropes of paper on both sides, and who looks up behind them ----------
  const on = (u, o) => [F.x + F.tx * u - F.tz * o, F.z + F.tz * u + F.tx * o], across = atan2(-F.tx, -F.tz), along = atan2(-F.tz, F.tx);
  for (let i = 0; i < 11; i++) for (const o of [-8.9, -3.1, 3.1, 8.9]) { const q = i * 4 + round(o + 9), [x, z] = on(42 + i * 2.75, o + 0.6 * (hash(i, o) - 0.5)), show = abs(o) > 5 && (i + (o > 0 ? 1 : 0)) % 2; put(show ? 'showCarSpeedland' : 'auto' + 'ABCD'[q * 3 % 4] + 'PlaceSpeedland', show ? [(i * 2 + (o > 0 ? 3 : 0)) % 6, i % 3 ? (i * 5 + 2) % 12 : -1, 0] : [1, 1, 1, q], x, hAt(x, z), z, across + (o > 0 === abs(o) > 5 ? PI : 0), 1, 1); } // nose to nose in the middle and, outside, tails to the crowd
  [[84, -7.4, 0], [84, 7.4, 2], [90.5, 0, 1]].forEach(([u, o, k], i) => { const [x, z] = on(u, o); put('showTruckSpeedland', [k, 2], x, hAt(x, z), z, across + (i % 2 ? PI : 0), 1, 1); });
  [[97, -8, 2, 6], [100, -2.6, 0, 1], [97, 2.8, 5, 2], [100, 8.4, 3, 4]].forEach(([u, o, k, q], i) => { const [x, z] = on(u, o); put('showCarSpeedland', [k, q, 0], x, hAt(x, z), z, across + i * PI, 1, 1); });
  for (const sd of [-1, 1]) { for (let u = 40, k = 0; u < 104; u += 16, k++) { const A = on(u, sd * 13.4), B = on(u + 14, sd * 13.4); c.bunting(A, B, k + (sd > 0 ? 1 : 0)); }
    for (let u = 41, k = 0; u < 110; u += 4.5, k++) { const [x, z] = on(u, sd * (16.4 + 2.5 * hash(k, sd + 4))); folk(x, z, 2 + floor(hash(k, sd + 7) * 3), { spread: 1.8, face: along + (sd > 0 ? PI : 0), pose: k % 3 ? 'shade' : undefined }); }
    for (const u of [37, 111]) { const [x, z] = on(u, sd * 11); prop('popgun', [u > 40 ? 3 : 4], x, z, 0.9, along + (u > 40 ? PI : 0) - sd * 0.5); } }
  // the gardens beyond the yard, before and after it
  for (const [u, o, L, W, what] of [[20, 20, 12, 6, 'flowersRed'], [20, -24, 12, 6, 'flowers'], [124, -14, 12, 6, 'flowers'], [124, 20, 11, 6, 'flowersRed'], [60, 31, 13, 6, 'flowers'], [84, 31, 13, 6, 'flowersRed'], [60, -31, 13, 6, 'flowers'], [86, -31, 13, 6, 'flowersRed']]) { const [x, z] = on(u, o); if (free(x, z, 5)) { take(x, z, 6); plot(x, z, along, L, W, what); } }
  for (let k = 0; k < 16; k++) { const [x, z] = on(22 + (k >> 1) * 14, (k & 1 ? 1 : -1) * (25 + 14 * hash(k, 12))); prop(k % 3 ? 'parasol' : 'tree', [k % 3 ? (k * 5) % 10 : 3 + k % 8], x, z, k % 3 ? 1.7 : 2.6, k, { away: 1, s: k % 3 ? 1 : 0.8 }); }

  // ---------- who stands at the foot of what one comes to see ----------
  for (const [id, a, b, n, s, pose] of [['DAR_BOARDCAR', -14, 9, 5, 4], ['DAR_BOARDCAR', 12, 10, 5, 4], ['DAR_CHUTE', -24, 15, 7, 5], ['DAR_CHUTE', -10, 15, 5, 4], ['DAR_CHUTE', 22, 15, 5, 5], ['DAR_GIANT', -5, 11, 6, 4], ['DAR_GIANT', 9, 9, 5, 4], ['DAR_SPINDLE', 0, 12, 6, 5, 'shade'], ['DAR_SPINDLE', -12, 3, 5, 4], ['DAR_SPINDLE', 12, -4, 5, 4], ['DAR_RING', -20, 15, 7, 5], ['DAR_RING', 0, 15, 8, 6], ['DAR_RING', 20, 15, 7, 5], ['DAR_RING', -12, -15, 6, 5], ['DAR_RING', 14, -15, 6, 5], ['DAR_ORANGE', 0, 19, 6, 5], ['DAR_ORANGE', 18, 6, 5, 4], ['DAR_ORANGE', -18, 5, 5, 4]]) { const [x, z, ry] = around(id, a, b); folk(x, z, n, { spread: s, face: ry + (b > 0 ? PI : 0), pose }); }
  // under the ring of the Big Dare, a fairground of its own: beds, tables in the shade, the cars that looped it, the crowd that looks up
  for (const [a, b, L, W, what] of [[-36, 24, 14, 6, 'flowersRed'], [0, 27, 14, 6, 'flowers'], [34, 24, 14, 6, 'flowersRed'], [-34, -24, 14, 6, 'flowers'], [2, -30, 14, 6, 'lawn'], [36, -26, 13, 6, 'flowers']]) { const [x, z, ry] = around('DAR_LOOP2', a, b); if (free(x, z, 4)) { take(x, z, 6); plot(x, z, ry, L, W, what); } }
  for (let i = 0; i < 26; i++) { const sd = i % 2 ? 1 : -1, [x, z, ry] = around('DAR_LOOP2', -46 + (i >> 1) * 7.6, sd * (17 + 20 * hash(i, 21))), q = i % 5; if (q === 1) prop('showCar', [(i * 7) % 6, (i * 5) % 12, i % 3 ? 0 : 1], x, z, 2.9, i); else if (q === 3) prop('parasol', [i % 10], x, z, 1.7, i); else folk(x, z, 4, { spread: 3, face: ry + (sd > 0 ? PI : 0), pose: q ? 'shade' : undefined }); }
  // flags behind the stand, by twos of one colour, and a poster at every door of it
  { const id = 'DAR_STAND2', [, , , , , l, w, ht] = mark(id); for (let i = 0; i < 9; i++) { const [x, z, ry] = around(id, (i - 4) * l / 9, -w / 2 - 3.5); put('pennantRowSpeedland', [1, 1, 11, [3, 6, 9, 12][(i >> 1) % 4]], x, hAt(x, z), z, ry, [1.3, (ht + 9 + c.LIFT[id]) / 11, 1.3]); } }

  // gulls on the blue tube of the plunge, and two flags of the giant's colours where its second bend opens
  for (let m = 3912, k = 0; m < 4200; m += 41 + 26 * hash(m, 2), k++) { const i = at(m), sd = hash(k, 23) < 0.5 ? -1 : 1; if (!deck(i)) continue; for (let j = 0; j <= k % 3; j++) { const p = pt(i + j, sd * (S[i + j].w + 0.32), 2.08); put('gullSpeedland', [3 + (k + j) % 2], ...p, hash(k, j) * 6.28, 1.25); } }
  // paper streamers over the pavements between the two bends of the giant
  for (let k = 0, m = 4640; m < 4890; m += 43, k++) for (const sd of [-1, 1]) { const A = spot(m, sd * 9), B = spot(m + 13, sd * 9), d = hypot(A[0] - B[0], A[1] - B[1]); if (d > 20 || d < 8 || !free(A[0], A[1], 0.4) || !free(B[0], B[1], 0.4)) continue; c.bunting(A, B, k); }
});
