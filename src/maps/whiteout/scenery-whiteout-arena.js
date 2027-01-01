// Zone S06 of "whiteout": the stadium on the lake. The stands full from top to bottom, the public along the boards, the photographers under the big jump, the stalls and the yards of the hotels behind, the skaters of the rink, the prize stage, the tents and the post buses of the run-out, and the quay with its boats.
// c: the context made by scenery-whiteout.js.
(window.WHITEOUT_ZONES = window.WHITEOUT_ZONES || []).push(c => {
  const { h, M, P, put, prop, along, folk, guest, yard, sheet, by, beside, seats, customers, garland, cord, rnd, pick, hash, edgeAt, at, STANDS, surface, tree, free, take, lake } = c, { PI, cos, sin, floor } = Math, BOTH = [-1, 1], n = k => floor(rnd() * k), END = M.len + 205;
  const TROD = h.mat('yardWhiteout', { side: h.THREE.DoubleSide, c: 0xb8c6de }, 0), round = (id, r, v = 4, e = 0.7) => { const [x, z, ry] = beside(id, 0, v); yard(x, z, r, TROD, e, ry); };

  // ---------- the trodden snow behind the boards, the public against them ----------
  for (const sd of BOTH) { const rows = []; along(5660, END, 3.9, [sd], 0, q => rows.push([1.75, 3.4, 5.5, 8, 11, 15].map((o, j) => { const p = edgeAt(q.i, sd, o); return [p.x, surface(p.x, p.z) + (j === 5 ? -0.2 : 0.09), p.z, o / 8, q.m / 8]; }))); sheet(rows, TROD, 'yard', 60); }
  const PIT = m => m > 5900 && m < 6010; // under the jump the boards are for the photographers
  const rank = (off, full, dark) => along(5716, END - 6, 4.9, BOTH, off, q => { if (PIT(q.m) || hash(q.k, q.sd, off) > full || !free(q.x, q.z, 0.5, 0.3)) return; for (const u of BOTH) take(q.x + cos(q.way) * u * 1.4, q.z - sin(q.way) * u * 1.4, 0.6); put('crowd', [floor(hash(q.k, q.sd, off, 1) * 6), 1], q.x, surface(q.x, q.z), q.z, q.in, 0.98, dark); }); rank(1.5, 0.8, 0); rank(2.9, 0.62, 1);
  along(5900, 6010, 2.7, BOTH, k => 1.6 + k % 3 * 0.9, q => { const t = q.k % 8; t < 3 ? prop('photographer', [t % 2], q.x, q.z, 0.7, q.in - PI / 2) : t === 3 ? prop('tvCamera', [], q.x, q.z, 1, q.in - PI / 2) : t === 4 ? prop('cases', [], q.x, q.z, 1.1, q.way) : folk(q.x, q.z, q.in, 0); });
  along(5712, END, 27, BOTH, 2.3, q => prop('flagMast', [q.k % 2 ? 1 : 0], q.x, q.z, 0.3, q.way, { gap: 0.3 })); along(5725, END, 31, BOTH, 3.6, q => prop('flowerBox', [], q.x, q.z, 0.9, q.in));

  // ---------- the stands ----------
  for (const s of 'LR') { seats('S06_STAND_' + s, 14, [2.05, 0.55, 9, 0.85]); seats('S06_STAND_' + s + '2', 10, [2.05, 0.55, 8, 0.85]); }
  round('S06_TOWER', 11, 4); for (const [u, v, l, a, r] of [[-3, 6.6, 'cases', [], 1.2], [2, 6.4, 'person', [1, 'phone'], 0.5], [4, 7, 'person', [7, 'rest'], 0.5]]) by('S06_TOWER', u, v, l, a, r); if (by('S06_TOWER', 8, 2, 'generator', [], 1.3)) cord(beside('S06_TOWER', 8, 2), beside('S06_TOWER', 3, 1)); for (const u of [-2.6, 1]) guest('S06_TOWER', u, 4, 15.5, 0, [u < 0 ? 4 : 10, 'camera']);

  // ---------- the stalls of the stadium, the yards behind them, the hotels ----------
  customers(/^S06_STALL/, 3, 0.7);
  along(5660, END, 6.4, BOTH, k => 15 + hash(k, 70) * 19, q => { const t = n(11); t < 3 ? folk(q.x, q.z, q.in, 0.5) : t < 5 ? prop('youngFir', [], q.x, q.z, 1.1, rnd() * 6, { s: 1 + rnd() * 0.4 }) : t === 5 ? prop('snowHeap', [], q.x, q.z, 2, rnd() * 6, { s: 1.4 }) : t === 6 ? prop('cases', [], q.x, q.z, 1.2, rnd() * 6) : t === 7 ? prop('bench', [], q.x, q.z, 0.9, q.in) : t === 8 ? prop('skiRack', [], q.x, q.z, 1.5, q.way) : t === 9 ? prop('lanternPost', [], q.x, q.z, 0.4, q.in, { s: 1.35 }) : prop('sledgeKids', [1], q.x, q.z, 1.7, q.way); });
  along(5664, END, 8.3, BOTH, k => 17 + hash(k, 71) * 18, q => tree(hash(q.k, 72) < 0.15 ? 'larch' : 'spruce', 9 + 9 * hash(q.k, q.sd, 73), q.x, q.z)); along(5664, END + 20, 12, BOTH, k => 62 + hash(k, 74) * 60, q => tree('spruce', 11 + 9 * hash(q.k, q.sd, 75), q.x, q.z));
  for (const id of Object.keys(STANDS)) if (/^S06_HOTEL/.test(id)) { const q = STANDS[id]; for (const u of [-0.3, 0.05, 0.34]) rnd() < 0.6 ? folk(...beside(id, u * q.l, q.w / 2 + 3), 0.5) : by(id, u * q.l, q.w / 2 + 3, pick(['cases', 'skiRack', 'snowHeap', 'bench']), [], 1.5); by(id, 0.45 * q.l, q.w / 2 + 2.4, 'youngFir', [], 1, 0, { s: 0.9 }); }
  { const q = STANDS.S06_HALL; round('S06_HALL', 30, 18, 0.35); for (let k = 0; k < 20; k++) folk(...beside('S06_HALL', -27 + k * 2.8, q.w / 2 + 2.6 + k % 3 * 1.4), 0.4); for (const u of [-24, 24]) by('S06_HALL', u, 19, 'flagMast', [1], 0.4, PI); }

  // ---------- the rink and its skaters ----------
  { const q = STANDS.S06_RINK; for (let k = 0; k < 17; k++) { const a = k / 17 * 2 * PI, [x, z] = beside('S06_RINK', cos(a) * (15 + k % 3 * 4), sin(a) * (7 + k % 3 * 2)); put('skater', [k % 12], x, q.y + 0.1, z, q.ry - a - PI / 2 + 0.3 * (k % 3 - 1), 1, 1); } for (const u of [-3, -1.6]) { const [x, z] = beside('S06_RINK', u, 1); put('child', [u < -2 ? 1 : 2, 'wave'], x, q.y + 0.1, z, 1, 1, 1); } for (let k = 0; k < 24; k++) folk(...beside('S06_RINK', -28 + k * 2.4, 16.2 + k % 2), 0.3); }

  // ---------- after the finish: the prizes, the tents, the buses, the festival hall ----------
  round('S06_PODIUM', 24, 12, 0.5); for (const [u, v, a] of [[-1.8, 1.5, [0, 'cheer']], [0, 1.2, [6, 'cheer']], [1.9, 1.5, [4, 'wave']], [-7, 3, [2, 'clap']], [7, 3, [9, 'clap']]]) guest('S06_PODIUM', u, v, 6, 0, a); for (let k = 0; k < 26; k++) { const [x, z, ry] = beside('S06_PODIUM', -14 + k * 6 % 29, 9.6 + k % 4 * 1.3); folk(x, z, ry + PI, 0.3, { pose: pick(['cheer', 'clap', 'wave', 'camera']) }); }
  for (let k = 0; k < 22; k++) { const u = -37 + k * 3.5; folk(...beside('S06_TENTS', u, 8.4 + k % 3 * 0.9).map((w, i) => i === 2 && k % 2 ? w + PI : w), 0.4); }
  for (let k = 0; k < 14; k++) { const u = -30 + k * 4.6; k % 4 === 1 ? by('S06_BUSES', u, 15, 'cases', [], 1.2) : folk(...beside('S06_BUSES', u, 15 + k % 2), 0.5); } for (let k = 0; k < 16; k++) folk(...beside('S06_BARRIER', -22 + k * 2.9, 13.2 + k % 3 * 1.4), 0.4);
  round('S06_SCREEN', 12, 0); if (by('S06_SCREEN', 4, 12, 'generator', [], 1.3)) cord(beside('S06_SCREEN', 4, 12), beside('S06_SCREEN', 2, 8));
  for (const m of [6262, 6300, 6340, 6380, 6418]) for (const sd of BOTH) { const a = edgeAt(at(m - 14), sd, 2.4), b = edgeAt(at(m + 14), sd, 2.4), up = q => [q.x, surface(q.x, q.z) + 5.4, q.z]; for (const q of [a, b]) prop('flagMast', [0], q.x, q.z, 0.25, q.way, { gap: 0.3, s: [1, 0.68, 1] }); garland(up(a), up(b), { lamp: 1, flags: [0xff632c, 0xf4f1ea], sag: 1 }); }

  // ---------- the quay ----------
  for (const [x, z, a] of [[120, 5318, 0.15], [268, 5330, -0.1], [-150, 5335, 0.3]]) if (lake(x, z) > 12) { put('bargePlace', [], x, P.LAKE, z, a); (c.BARGES = c.BARGES || []).push([x, P.LAKE, z]); } // the barges of the fireworks
});
