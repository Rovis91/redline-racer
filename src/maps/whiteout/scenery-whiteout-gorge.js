// Zone S02 of "whiteout": the gorge. At the foot of the cliffs the fallen rocks, the drifts and the ice; on their faces the anchors, the cables and the icicles; the pipe of 1912 from the dam to the power house, which goes under the piste three times; the people of the bridge, the hut on the rim, and the trees and the broken ground of the upper steps.
// c: the context made by scenery-whiteout.js.
(window.WHITEOUT_ZONES = window.WHITEOUT_ZONES || []).push(c => {
  const { h, put, prop, along, folk, guest, yard, line, rnd, pick, hash, edgeAt, at, STANDS, surface, outAt, tree, free, take, face, metre, sheet, paint, P } = c, { PI, cos, sin, floor, hypot, atan2, min, max } = Math, BOTH = [-1, 1], n = k => floor(rnd() * k);
  const TROD = h.mat('yardWhiteout', { side: h.THREE.DoubleSide, c: 0xbccfe4 }, 0), beside = (id, u, v) => { const q = STANDS[id]; return [q.x + u * cos(q.ry) + v * sin(q.ry), q.z - u * sin(q.ry) + v * cos(q.ry), q.ry]; }, by = (id, u, v, label, args, r, turn = 0, o) => { const [x, z, ry] = beside(id, u, v); return prop(label, args, x, z, r, ry + turn, o); };

  // ---------- the pipe: half out of the bank between the places where one can ride on it ----------
  const PIPE = [[1146, 1170, 1], [1170, 1202, -1], [1286, 1420, -1], [1420, 1438, 1], [1514, 1600, 1], [1600, 1618, -1], [1694, 1786, -1]];
  for (const [a, b, sd] of PIPE) for (let m = a; m < b - 4; m += 48) put('slide', ['pipe', line(m, min(b, m + 48), sd, 1.15, 0.42), { ht: 0.8, wedge: 0 }], 0, 0, 0);
  for (const m of [1170, 1420, 1600]) for (const sd of BOTH) { const q = edgeAt(at(m), sd, 2.8); put('culvert', [], q.x, q.y + 0.1, q.z, q.in); take(q.x, q.z, 2); } // its mouth on each side
  for (const m of [1152, 1320, 1386, 1548, 1738]) { const sd = PIPE.find(p => m > p[0] && m < p[1])[2], q = edgeAt(at(m), sd, 2.9); prop('lanternLow', [], q.x, q.z, 0.3, q.in); }

  // ---------- the foot of the cliffs ----------
  const fallen = (q, k) => { const t = k % 9; return t < 3 ? prop('boulder', [n(4)], q.x, q.z, 1.1, rnd() * 6, { s: 0.28 + rnd() * 0.32, gap: 0.9 }) : t < 5 ? prop('scree', [n(2)], q.x, q.z, 1.1, rnd() * 6, { s: 0.45 + rnd() * 0.3, gap: 0.9 }) : t < 7 ? prop('snowHeap', [], q.x, q.z, 1.1, rnd() * 6, { s: 0.8 + rnd() * 0.5, gap: 0.9 }) : t === 7 ? prop('shrub', [], q.x, q.z, 0.8, rnd() * 6) : prop('iceShard', [], q.x, q.z, 0.6, rnd() * 6, { s: 1.2 + rnd(), y: 0.2 }); };
  along(1060, 2000, 3.6, BOTH, k => 2.2 + hash(k, 7) * 1.3, q => fallen(q, n(9))); along(1064, 2000, 5, BOTH, k => 5 + hash(k, 8) * 9, q => fallen(q, n(7)));
  along(1080, 2000, 23, BOTH, 3.2, q => prop('crag', [q.k % 4], q.x, q.z, 1.6, rnd() * 6, { s: [0.05, 0.1, 0.05], y: -0.3 })); // splinters of rock that stand against the wall

  // ---------- the faces: icicles under the ledges, rings and cables of the rock fall net ----------
  const WALLS = P.VOLUMES.filter(v => /^S02_(WALL_|GATE|BUTTRESS|NOSE)/.test(v[0]));
  WALLS.forEach(([id, , , , l, , ht], k) => { for (let j = 0; j < 3; j++) { const p = face(id, l * (hash(k, j) - 0.5) * 0.8, 5 + hash(k, j, 1) * min(20, ht - 12)); if (p) put('icicles', [], p[0] + sin(p[3]) * 0.12, p[1], p[2] + cos(p[3]) * 0.12, p[3], [1.1 + hash(k, j, 2), 1.5 + 2.4 * hash(k, j, 3), 1.6]); }
    if (k % 3) return; const A = face(id, -l * 0.34, 3.4), B = face(id, l * 0.34, 3.4); if (!A || !B) return; for (const p of [A, B]) put('anchor', [], p[0], p[1], p[2], p[3]); const d = hypot(B[0] - A[0], B[2] - A[2]), ux = (B[0] - A[0]) / d, uz = (B[2] - A[2]) / d, out = max(0, ...[-0.2, -0.1, 0, 0.1, 0.2].map(f => { const p = face(id, l * f, 3.4); return p ? (p[0] - A[0]) * sin(A[3]) + (p[2] - A[2]) * cos(A[3]) : 0; })) + 0.15; if (out > 2.2) return; // a cable along the face, pushed out by its bosses
    const rope = [0, 0.3, 0.7, 1].map((f, i) => [A[0] + ux * d * f + sin(A[3]) * (i % 3 ? out : 0.1), 3.4 + STANDS[id].y - (i % 3 ? 0.25 : 0), A[2] + uz * d * f + cos(A[3]) * (i % 3 ? out : 0.1)]); sheet([0, 0.09].map(y => rope.map(p => [p[0], p[1] + y, p[2]])), paint(0x4a3b34, { side: h.THREE.DoubleSide }), 'cable'); });

  // ---------- the dam, the power house, the basin of the icefall ----------
  { const [x, z, ry] = beside('S02_INTAKE', 0, 5); yard(x, z, 16, TROD, 0.45, ry); } by('S02_INTAKE', -9, 8, 'person', [3, 'shovel'], 0.6, 2); by('S02_INTAKE', 11, 8.4, 'sledge', [], 0.8, 0.4); by('S02_INTAKE', 15.4, 7, 'woodpile', [], 1.7);
  { const [x, z, ry] = beside('S02_POWERHOUSE', 0, 5); yard(x, z, 18, TROD, 0.5, ry); } for (const [u, l, a, r, t] of [[-12, 'person', [0, 'mug'], 0.5, -PI / 2], [-8, 'skisPlanted', [1], 0.7, 0], [7, 'bench', [], 0.9, 0], [10, 'person', [8, 'wave'], 0.5, -PI / 2], [13, 'sledge', [], 0.8, 0.3]]) by('S02_POWERHOUSE', u, 7.9, l, a, r, t, { gap: 0.3 });
  const ICE = h.mat('iceWhiteout', { c: 0x9cc8e0, side: h.THREE.DoubleSide, gloss: 0.3 }); for (const [id, r] of [['S02_ICEFALL', 27], ['S02_ICEFALL2', 12]]) { const [x, z, ry] = beside(id, 0, 9); yard(x, z, r, ICE, 0.24, ry); for (let k = 0; k < r / 2; k++) { const u = (hash(k, r) - 0.5) * r * 2, v = 8.5 + hash(k, r, 1) * 3; k % 3 ? by(id, u, v, 'iceShard', [], 0.6, k, { s: 1.5 + 1.6 * hash(k), y: 0.25 }) : by(id, u, v, 'iceSlab', [], 1, k, { s: 0.3, y: 1 }); } } // the frozen basin and what has fallen in it
  along(1322, 1342, 2.4, [1], k => 2.9 + k % 2 * 1.2, q => folk(q.x, q.z, q.in, 0.4));

  // ---------- the mule bridge: its public leans on both parapets ----------
  for (const v of BOTH) for (let u = -17; u <= 17; u += 1.25) if (hash(u, v) < 0.84) guest('S02_BRIDGE', u, v * 1.5, 40, v > 0 ? 0 : PI, [floor(hash(u, v, 1) * 12), pick(['cheer', 'wave', 'clap', 'camera', 'phone', 'flag'])]);
  { const q = STANDS.S02_BRIDGE, on = (u, v) => { const [x, y, z] = c.deck('S02_BRIDGE', u, v, 40); return [x, y, z]; }; for (const v of BOTH) { const a = on(0, v * 2.2), dx = sin(q.ry) * v, dz = cos(q.ry) * v; put('swissFlag', [1], a[0] + dx * 1.95, a[1] + 0.55, a[2] + dz * 1.95, q.ry + (v > 0 ? 0 : PI), 1.3); for (const u of [-12, 12]) { const b = on(u, v * 2.2); put('pennants', [], b[0] + dx * 1.95, b[1] + 0.6, b[2] + dz * 1.95, q.ry + (v > 0 ? 0 : PI)); } } } // cloth hung from the parapet, well over the piste

  // ---------- the rim: the hut, its public at the edge of the void, the trees and the rocks of the upper step ----------
  { const [x, z, ry] = beside('S02_RIMHUT', 0, 4); yard(x, z, 20, TROD, 0.7, ry); } for (let k = 0; k < 16; k++) { const [x, z, ry] = beside('S02_RIMHUT', -18 + k * 2.4, 9 + k % 3 * 2.4); k % 5 === 2 ? prop('skisPlanted', [k % 3], x, z, 0.7, ry) : folk(x, z, ry, 0.4); } by('S02_RIMHUT', 16, 3, 'woodpile', [], 1.7); by('S02_RIMHUT', -15, 4, 'flagMast', [0], 0.4); by('S02_RIMHUT', 15, 8, 'flagMast', [1], 0.4);
  along(1100, 1960, 8.2, BOTH, k => 46 + hash(k, 11) * 12, q => hash(q.k, q.sd, 12) < 0.72 ? tree(hash(q.k, 13) < 0.15 ? 'deadTree' : hash(q.k, 13) < 0.35 ? 'stonePine' : 'spruce', 8 + 14 * hash(q.k, 14), q.x, q.z) : prop('boulder', [n(4)], q.x, q.z, 3, rnd() * 6, { s: 1, away: 0 }));
  along(1110, 1950, 12.5, BOTH, k => 30 + hash(k, 15) * 11, q => tree(q.k % 3 ? 'spruce' : 'stonePine', 7 + 7 * hash(q.k, 16), q.x, q.z)); // stunted trees on the lower step

  // ---------- the way out: the walls open, boulders under snow, the sun on the last cliff ----------
  along(1960, 2080, 8, BOTH, k => 4 + hash(k, 17) * 9, q => prop('boulder', [q.k % 4], q.x, q.z, 3, rnd() * 6, { s: 0.7 + rnd() * 0.5, y: -0.1 })); by('S02_NOSE', 20, 18, 'photographer', [], 0.8, -PI / 2);
});
