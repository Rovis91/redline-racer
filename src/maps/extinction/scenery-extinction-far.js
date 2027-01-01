// Extinction '66, the far distance seen from the whole lap: the woods beyond the rows, the groves inside both loops, the woods of the south bank, wooded hills, and the ring of escarpments that opens where the river goes and on the sea.
(window.EXTINCTION_ZONES = window.EXTINCTION_ZONES || []).push(c => {
  const { put, h, THREE, rnd, noise, ss, mesh } = c, { PI, cos, sin, hypot, abs } = Math;
  for (const [id, kind, gap] of [['FAR_WOOD_N', 'forest', 16], ['FAR_WOOD_W', 'delta', 17], ['FAR_WOOD_E', 'pine', 16], ['FAR_SHORE', 'slope', 17]]) c.row(id, v => c.wood(v, kind, gap, { away: 2 }));
  c.row('IN_GROVE_A', (v, i) => c.wood(v, i % 2 ? 'slope' : 'forest', 11, { floor: 'fern' })); c.row('IN_GROVE_B', v => c.wood(v, 'pine', 11));
  const SEA = d => abs(((d + 3 * PI) % (2 * PI)) - PI), open = a => Math.min(ss(0.24, 0.42, SEA(a - 0.51)), ss(0.08, 0.2, SEA(a + 2.45))); // the sea in the east-south-east, the river coming in from the north-west
  // wooded hills in two rows, lower in front
  [[1700, 1500, 34, 3], [2050, 1800, 62, 8]].forEach(([A, B, H, q], r) => { const P = { p: [], u: [], c: [], i: [] }, n = 180, K = [[-0.16, -14, 0.82], [-0.05, 0.62, 0.94], [0, 1, 1.06], [0.16, 0.4, 0.9]]; for (let j = 0; j <= n; j++) { const a = j / n * 2 * PI, e = H * open(a) * (0.35 + 0.95 * noise(j / 5.5, q)) * (0.8 + 0.4 * noise(j / 1.7 + 50, q)), k = 1 + 0.12 * (noise(j / 9, q + 4) - 0.5); K.forEach(([o, y, t], m) => { const R = k + o, x = cos(a) * A * R, z = 300 + sin(a) * B * R; P.p.push(x, m ? e * y + 4 * (e > 1) - 8 * (e <= 1) : y, z); P.u.push(a * A / 120, (m * 0.9) * H / 60); P.c.push(t, t, t); if (j && m) { const b = P.p.length / 3 - 1; P.i.push(b - 5, b - 1, b - 4, b - 4, b - 1, b); } }); }
    mesh(P, h.mat('farWoodsExtinction', { vertexColors: true, side: THREE.DoubleSide, c: r ? 0xe4ece8 : 0xffffff }), 'far woods').userData.minor = 1; });
  // the ring of escarpments, flat tops and pale bands
  for (let i = 0; i < 17; i++) { const a = (i + 0.3 * rnd()) / 17 * 2 * PI; if (open(a) < 0.9) continue; const k = 1 + 0.07 * (i % 3), L = 360 + 20 * (i * 7 % 13), H = 75 + 9 * (i * 5 % 8); put('escarpmentPlace', [L, 190, H, i + 1], cos(a) * 2260 * k, -4, 300 + sin(a) * 2060 * k, PI / 2 - a + (rnd() - 0.5) * 0.4); }
});
