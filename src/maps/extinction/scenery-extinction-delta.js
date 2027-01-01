// Extinction '66, the delta: reeds, levees and gravel bars beside the track, arms of water, islands of swamp cypress, the herd inside the great meander, the river beyond.
(window.EXTINCTION_ZONES = window.EXTINCTION_ZONES || []).push(c => {
  const { put, rnd, surface, wet, roadAway, pick, grade, LEE } = c, { PI, max, round } = Math, W = ['Delta'], H = v => Math.round(v * 2) / 2;
  const palms = (v, n) => { for (let k = 0; k < n; k++) { const q = k % 3, [x, z] = v.on((rnd() - 0.5) * v.l * 0.8, (rnd() - 0.5) * v.w * 0.8); put('palm', [q, 0], x, wet(x, z) - 0.2, z, rnd() * 6, v.ht / [16, 13, 11][q] * (0.72 + 0.3 * rnd()), grade(v.d)); } };
  const swamp = (v, n) => { for (let k = 0; k < n; k++) { const q = k % 3, [x, z] = v.on(((k + 0.3 + 0.4 * rnd()) / n - 0.5) * v.l, (rnd() - 0.5) * v.w * 0.7); if (roadAway(x, z) < 3) continue; put('cypress', [q, 0], x, wet(x, z) - 0.4, z, rnd() * 6, v.ht / [28, 23, 18][q] * (0.75 + 0.27 * rnd()), grade(v.d)); put('cypressKnees', [0], x + 3, wet(x + 3, z + 1) - 0.1, z + 1, rnd() * 6, 1, grade(v.d)); } };
  c.lay('Z02_LEVEE'); c.lay('Z02_PEN_ROCK'); c.lay('Z02_BLUFF'); c.lay('Z02_DRIFTPILE');
  { const v = c.MARKS.Z02_PEN_ROCK; for (let k = 0; k < 6; k++) { const [x, z] = v.on(-10 + k * 2.7, 8.4); if (roadAway(x, z) > 1.5) put('turtle', [k % 2], x, wet(x, z), z, v.ry + 0.3 * k, 1); } }
  // the herd stands round its two calves, heads outward; duckbills along the water, crocodiles asleep on their bank
  c.BARE.push([-1035, 215, 82], [-955, 188, 42], [-1040, 440, 46]);
  c.mark('Z02_HERD', v => { const at = (a, b, to, [pose, k], t, s = 1) => { const [x, z] = v.on(a, b).map((p, i) => p + [21, -67][i]); /* (its box of the plan is too deep in the bend: nobody saw it. Here it stands ahead of him as he comes in, and its way is clear of trunks) */ to.push([x, wet(x, z), z, t, s, pose, k]); };
    at(-2, 1, c.cast.calves, [0, 0], 1); at(3, -2, c.cast.calves, [0, 0], 3.4); for (let k = 0; k < 14; k++) { const t = k / 14 * 2 * PI + 0.2 * rnd(), e = k % 2 ? 0.58 : 0.94; at(Math.cos(t) * 40 * e, Math.sin(t) * 24 * e, c.cast.herd, [[0, 1, 3][k % 3], k % 3], -t - v.t + (rnd() - 0.5) * 1.6, 0.9 + 0.2 * rnd()); } c.fill(v, 'dry', 120, 0.8); });
  c.mark('Z02_DUCKBILLS', v => c.herd(v, 10, 6.5, k => ['edmontosaurus', [[2, 0, 4][k % 3], k % 3], v.ry + (k % 2 ? 1.2 : 2) + rnd(), 0.9 + 0.2 * rnd()], c.cast.ducks));
  c.mark('Z02_CROCS', v => { for (let k = 0; k < 7; k++) { const [x, z] = v.on(-19 + k * 6.3, (k % 2 ? 1 : -1) * 2.4); put('crocodile', [k % 3, k % 2], x, wet(x, z) + 0.05, z, v.ry + k * 1.1, 1.2); } const [x, z] = v.on(0, 0); put('gravelBar', [1, H(v.l), 1, H(v.w)], x, wet(x, z) - 0.7, z, v.ry); });
  c.mark('Z02_TWINCYPRESS', v => { put('cypressTwin', [0, 0], v.x, wet(v.x, v.z) - 0.4, v.z, v.ry, v.ht / 29); for (let k = 0; k < 5; k++) { const [x, z] = v.on((rnd() - 0.5) * 20, (rnd() - 0.5) * 12); put('cypressKnees', [0], x, wet(x, z) - 0.1, z, rnd() * 6, 1.1); } c.fill(v, 'reed', 14, 0.8); });
  c.mark('Z02_CYPRESS', v => { swamp({ ...v, w: v.w * 0.55 }, 9); swamp(v, 9); for (let k = 0; k < 7; k++) { const [x, z] = v.on((rnd() - 0.5) * 100, (rnd() - 0.5) * 30); put('snag', [k % 3, 0], x, wet(x, z) + 0.2, z, rnd() * 6, 0.9, 1); } });
  c.mark('Z02_RIBS', v => { put('jam3Place', [], v.x, surface(v.x, v.z) - 0.4, v.z, v.ry); c.fill(v, 'reed', 12, 0.7); });
  c.mark('Z02_ISLET', v => { palms(v, 9); swamp(v, 4); c.fill(v, 'reed', 46, 1); });
  c.row('Z02_REED', v => c.fill(v, 'reed', v.l * v.w / 5 | 0, 0.5 + v.ht * 0.2));
  c.row('Z02_BAR', (v, i) => { put('gravelBar', [i % 2, H(v.l), H(v.ht + 0.5), H(v.w)], v.x, wet(v.x, v.z) - 0.5, v.z, v.ry, 1, grade(v.d)); if (i % 3 === 0) { const [x, z] = v.on(v.l * 0.2, 0); put('turtle', [i % 2], x, wet(x, z) + v.ht * 0.5, z, i); } if (i % 4 === 1) { const [x, z] = v.on(-v.l * 0.25, 1); put('log', [i % 3, 0], x, wet(x, z) + v.ht * 0.5, z, v.ry + 0.4, 0.7); } });
  c.row('Z02_PALM', v => { palms(v, max(3, round(v.l / 2.8))); c.fill(v, 'reed', 6, 0.7); });
  c.row('Z02_SNAG', (v, i) => { const big = v.l > 13; put(big ? 'snag' : 'log', [i % 3, 0], v.x, wet(v.x, v.z) + 0.1, v.z, v.ry + (i % 2 ? PI : 0), v.l / (big ? [17, 14, 21] : [13, 11, 14])[i % 3], grade(v.d)); c.fill(v, 'reed', 4, 0.6); });
  c.row('Z02_CYPRESSES', v => swamp(v, max(2, round(v.l / 7))));
  c.row('Z02_MEADOW', v => c.fill(v, 'meadow', v.l * v.w / 13 | 0, 1.1));
  c.row('Z02_GROVE', v => c.wood(v, 'delta', 11, { floor: 'meadow', wet: 6 }));
  c.along(1640, 3270, 1.7, () => 0.5 + rnd() * 2.2, (x, z, i, sd, k) => { if (c.hash(i >> 3, sd + 3) < 0.25) return; if (k % 11 === 5) put('pebbles', [k % 2], x, surface(x, z), z, rnd() * 6); else if (k % 37 === 9) put('shell', [], x, surface(x, z), z, rnd() * 6); else c.low(c.hash(i >> 4, sd) < 0.5 ? 'reed' : 'dry', x, z, 0.6); });
  const B = [-1400, -60, -380, 900];
  c.scatter(B, 2600, W, 8, 260, 3, (x, z, d, k) => { if (c.noise(x / 52, z / 52) > 0.56) c.tree(k % 5 ? 'delta' : 'palm', x, z, 13 + rnd() * 12); else if (k % 6 === 0) put(k % 12 ? 'snag' : 'log', [k % 3, 0], x, surface(x, z) + 0.1, z, rnd() * 6, 0.9, grade(d)); else for (let j = 0; j < 5; j++) c.low(k % 3 ? 'meadow' : 'reed', x + rnd() * 6 - 3, z + rnd() * 6 - 3, 1.1); });
  c.scatter(B, 6500, W, 2.6, 75, 1.3, (x, z, d, k) => k % 31 === 0 ? put('print', [], x, surface(x, z) + 0.02, z, rnd() * 6) : k % 37 === 0 ? put('skull', [k % 2], x, surface(x, z), z, rnd() * 6) : [0, 1].forEach(j => c.low(k % 4 ? 'meadow' : 'reed', x + j * 1.3, z + rnd() * 2 - 1, 1.05)));
});
