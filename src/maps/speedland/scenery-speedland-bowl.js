// Z02 of "speedland", the Bowl: the walkers on the terraces of concrete, the paddock and its trucks, the crew of the television mast, the flags over the stands, the garden under the Baby Loop, the show cars before the eleven garages.
(window.SPEEDLAND_ZONES = window.SPEEDLAND_ZONES || []).push(c => {
  const { PI, cos, sin, hypot, round, atan2, max } = Math, { put, prop, folk, plot, spot, dress, mark, around, hAt, free, take, hash, buf, beam, mesh } = c;
  dress(1054, 2452, { folk: 1.15 });

  // the paddock: the three trucks of the tour, the cars being made ready, the mechanics, and a dog asleep in the sun
  for (const [k, a, b, r] of [[1, -16, 21, 0.06], [0, 10, 22, -0.05], [2, 25, 21, 0.1]]) { const [x, z, ry] = around('BWL_PADDOCK', a, b); if (free(x, z, 5, 1)) { take(x - cos(ry) * 4, z + sin(ry) * 4, 2); take(x + cos(ry) * 4, z - sin(ry) * 4, 2); take(x, z, 2); put('showTruckSpeedland', [k, 2], x, hAt(x, z), z, ry + r); } }
  for (const [k, q, a, b, r, open] of [[2, -1, -22, 3, 1.2, 1], [5, 3, -8, 4, 1.8, 0], [3, -1, 6, 3, 1.4, 1], [1, 7, 19, 4, 1.7, 1]]) { const [x, z, ry] = around('BWL_PADDOCK', a, b); put('showCarSpeedland', [k, q, open], x, mark('BWL_PADDOCK')[2] + 0.1, z, ry + r, 1, 1); for (const s of [-1, 1]) put(s > 0 ? 'tradeSpeedland' : 'personSpeedland', s > 0 ? [1] : [(k * 5 + 2) % 6, 'stand', ''], x + s * 2.1, mark('BWL_PADDOCK')[2] + 0.1, z + 1.6, ry + s, 1, 1); }
  { const [x, z, ry] = around('BWL_PADDOCK', -2, 12); put('dogSpeedland', [], x, mark('BWL_PADDOCK')[2] + 0.1, z, ry + 2); }

  // who stands at the foot of what one comes to see
  for (const [id, a, b, n, s] of [['BWL_SATURN', 0, 18, 6, 5], ['BWL_SATURN', -17, 4, 4, 4], ['BWL_SATURN', 16, -8, 4, 4], ['BWL_BOARD', -12, 8, 5, 5], ['BWL_BOARD', 14, 9, 4, 4], ['BWL_TVMAST', -2, 11, 4, 3], ['BWL_TVMAST', 10, 6, 3, 3], ['BWL_GARAGES', -30, 13, 5, 5], ['BWL_GARAGES', 4, 13, 6, 6], ['BWL_GARAGES', 30, 13, 4, 5], ['BWL_LOOP1', -12, 24, 6, 5], ['BWL_LOOP1', 14, -25, 6, 5], ['BWL_LOOP1', 14, 26, 5, 5]]) { const [x, z, ry] = around(id, a, b); folk(x, z, n, { spread: s, face: id === 'BWL_LOOP1' ? ry + (b > 0 ? PI : 0) : ry + PI, pose: id === 'BWL_LOOP1' ? 'shade' : undefined }); }
  [[3, -1, 1], [0, -1, 0], [4, -1, 1], [5, 4, 0], [2, 8, 1]].forEach(([k, q, open], i) => { const [x, z, ry] = around('BWL_GARAGES', -32 + i * 16, 10.5); prop('showCar', [k, q, open], x, z, 2.6, ry - PI / 2 + 0.3 - 0.15 * i, { off: 1 }); });

  // flags on tall masts behind the stands, each row in two colours
  for (const [id, n] of [['BWL_STAND_A', 9], ['BWL_STAND_B', 9], ['BWL_STAND_C', 8]]) for (let i = 0; i < n; i++) { const [x, z, ry] = around(id, (i - (n - 1) / 2) * mark(id)[5] / n, -mark(id)[6] / 2 - 3.5); put('pennantRowSpeedland', [1, 1, 11, [3, 9][i % 2]], x, hAt(x, z), z, ry, [1.3, (mark(id)[7] + 9 + c.LIFT[id]) / 11, 1.3]); }

  // the garden under the Baby Loop: rounds of flowers, two oaks, posters of its first summer
  for (const [a, b, L, W, what] of [[-14, 19, 12, 5, 'flowers'], [0, 21, 11, 5, 'flowersRed'], [14, 19, 12, 5, 'flowers'], [-14, -19, 12, 5, 'flowersRed'], [0, -21, 11, 5, 'flowers'], [13, -19, 12, 5, 'flowersRed']]) { const [x, z, ry] = around('BWL_LOOP1', a, b); if (free(x, z, 3)) { take(x, z, 4.5); plot(x, z, ry, L, W, what); } }
  for (const [a, b] of [[-26, 27], [-8, 28], [10, 29], [27, 27], [-24, -28], [6, -28], [25, -28]]) { const [x, z, ry] = around('BWL_LOOP1', a, b); prop('posterStand', [0, (round(a) + 30) % 6], x, z, 0.8, ry + (b > 0 ? 0 : PI)); const [X, Z] = around('BWL_LOOP1', a + 6, b * 1.25); prop('tree', [(round(a) + 31) % 9], X, Z, 2, a, { s: 0.75, away: 1 }); }

  // paper streamers between masts along the long slide, over the heads
  for (let k = 0, m = 1100; m < 2400; m += 61, k++) for (const sd of [-1, 1]) { const A = spot(m, sd * 11), B = spot(m + 14, sd * 11), d = hypot(A[0] - B[0], A[1] - B[1]); if (c.deck(A[3]) || d < 9 || d > 20 || !free(A[0], A[1], 0.4) || !free(B[0], B[1], 0.4)) continue; c.bunting(A, B, k); }
});
