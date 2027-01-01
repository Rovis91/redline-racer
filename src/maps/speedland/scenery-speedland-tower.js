// Z03 of "speedland", the Spiral Tower: the walkers at its foot and at those of the rides, what hangs at the high road (terraces more, gulls on the lips, men at work on their ropes), the garden in the middle of the spiral.
(window.SPEEDLAND_ZONES = window.SPEEDLAND_ZONES || []).push(c => {
  const { PI, cos, sin, hypot, atan2, max } = Math, { put, prop, folk, plot, spot, dress, mark, around, hAt, free, take, hash, pt, at, S, R, T, guests, DEG } = c;
  dress(2456, 2700, { folk: 1.2 }); dress(3780, 3900);
  for (const [id, a, b, n, s] of [['TWR_GATE', -22, 15, 7, 6], ['TWR_GATE', 0, 16, 8, 6], ['TWR_GATE', 22, 15, 7, 6], ['TWR_FLOATS', -12, 16, 5, 5], ['TWR_FLOATS', 8, 16, 6, 5], ['TWR_CORE', 0, 32, 6, 5], ['TWR_CORE', 30, 8, 5, 5], ['TWR_CORE', -29, 14, 5, 5], ['TWR_CORE', 6, -32, 5, 5], ['TWR_WHEEL', -14, 15, 6, 5], ['TWR_WHEEL', 12, 15, 7, 6], ['TWR_ROCKET', 0, 19, 6, 6], ['TWR_ROCKET', -18, 6, 4, 4], ['TWR_SKYPYLON', 0, 11, 4, 4]]) { const [x, z, ry] = around(id, a, b); folk(x, z, n, { spread: s, face: ry + PI }); }
  // the garden round the shaft: beds in a ring, palms between them, seen from every turn of the climb
  { const [, X, , Z] = mark('TWR_CORE'); for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * PI, r = 41, x = X + cos(a) * r, z = Z + sin(a) * r; if (!free(x, z, 3, 1)) continue; take(x, z, 4); plot(x, z, -a + PI / 2, 9, 5, ['flowers', 'lawn', 'flowersRed'][i % 3]); if (i % 3 === 1) put('palmSpeedland', [3 + i % 3], x, hAt(x, z) + 0.2, z, i, 1, 1); } }

  // at the edge of the high road: two terraces where the flag towers thin out, people on them
  for (const [m, sd, k] of [[3174, -1, 2], [3198, -1, 5], [3276, -1, 9], [3296, -1, 3]]) { const i = at(m), q = R[i], p = pt(i, sd * (S[i].w + 4.9)), l = hypot(q.r[0], q.r[2]), ry = atan2(sd * q.r[0] / l, sd * q.r[2] / l), e = pt(i, sd * (S[i].w + 0.7)); if (c.held(p[0], e[1], p[2], 9)) continue; put('terraceRowSpeedland', [20, 8, 6, k], p[0], e[1] - 1.15, p[2], ry); guests(p[0], e[1] - 0.25, p[2], ry, 20, k); }
  // gulls on the blue tube of the lips, by twos and threes, and men who paint the beam, each on his rope under the deck
  for (let m = 2860, k = 0; m < 3880; m += 37 + 30 * hash(m, 2), k++) { const i = at(m); if (!c.deck(i)) continue; const sd = hash(k, 3) < 0.5 ? -1 : 1, n = 1 + Math.floor(hash(k, 4) * 3); for (let j = 0; j < n; j++) { const q = i + j, p = pt(q, sd * (S[q].w + 0.32), 2.08); put('gullSpeedland', [3 + (k + j) % 2], ...p, hash(k, j) * 6.28, 1.25); } }
});
