// Vegetation of "touge": which tree grows in each stretch of the lap, the undergrowth of the verges, the tea gardens. Everything shares the material `nature`. See docs/methods/SCENERY.md.
(function () {
  const { near } = PLACERS, H = { sugi: 23, sugiOld: 28, hinoki: 9, pine0: 13, pine1: 8.5, maple: 7, bamboo: 10 }; // height of each model
  // one kind of wood per stretch: [last sample, kinds and their share]
  const WOODS = [[140, { sugi: 7, sugiOld: 3 }], [386, { sugi: 5, sugiOld: 3, hinoki: 2 }], [476, { bamboo: 1 }], [592, { pine0: 5, pine1: 3, hinoki: 1 }], [786, { sugiOld: 5, sugi: 4, hinoki: 1 }], [890, { maple: 4, sugiOld: 4, hinoki: 1 }],
    [1470, { pine0: 4, pine1: 2, hinoki: 4 }], [1611, { maple: 4, hinoki: 2, sugi: 3 }], [1735, { hinoki: 3, sugi: 5 }], [1879, { hinoki: 3, maple: 2, sugi: 4 }], [1e9, { sugi: 7, sugiOld: 3 }]];
  const hsh = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
  Object.assign(window.TOUGE, { hsh,
    // trees = [x, ground, z, heading, size] (size 1 = 18.5 m, the room left by the views and the cable); taken(x, z, margin) = a place of the scenery stands there; open(x, z) = more tall trees may grow here
    forest(h, g, nature, trees, taken, put, open) { const { S, N, W } = h, T = TOUGE, edgePt = T.edge(h), lists = {}, add = (k, p) => (lists[k] || (lists[k] = [])).push(p);
      const lat = (x, z) => { const i = near(h, x, z), s = S[i]; return { i, d: Math.hypot(x - s.x, z - s.z) - s.w + W, side: (z - s.z) * s.tx - (x - s.x) * s.tz > 0 ? 1 : -1 }; }, field = (i, side) => T.FIELDS.some(f => f[2] === side && i > f[0] - 4 && i < f[1] + 4);
      // the forest is thickened behind its first row, and covers the hills of the road cuts
      const more = []; for (let j = 0; j < N; j += 2) for (const sd of [-1, 1]) { const cut = T.cutAt(j, sd), hill = cut && cut[5]; if (j > 392 && j < 474 || cut && !hill) continue; for (let e = 0; e < 2; e++) { if (hsh(j, sd + e * 7) > (hill ? 0.6 : 0.36)) continue; const [x, z] = edgePt(S[j], sd, W + (hill ? 15 : 9) + (e + hsh(e + j, sd)) * (hill ? 17 : 13));
        if (open(x, z) && g.dAt(x, z) > W + 7) more.push([x, g.hAt(x, z), z, hsh(j, e) * 6.28, 0.95 + 0.6 * hsh(j + 5, sd + e)]); } }
      for (const [x, y, z, ry, size] of trees.concat(more)) { const { i, d, side } = lat(x, z), cut = T.cutAt(i, side), a = hsh(x, z), ht = 18.5 * size; if (cut && d < W + (cut[3] === 'rock' ? 17 : 14) || field(i, side) && d < W + 48 || d > 90 && a < 0.5 || taken(x, z, 3)) continue; // the depth of the forest, thinned beyond 90 m
        let W0 = WOODS.find(w => i < w[0])[1]; if (W0.bamboo && d > 34) W0 = WOODS[1][1]; let L = Object.entries(W0); if (ht < 15) { L = L.filter(([k]) => H[k] < 14); if (!L.length) L = [['hinoki', 1]]; }
        let t = a * L.reduce((s, e) => s + e[1], 0), kind = L[0][0]; for (const [k, w] of L) { kind = k; if ((t -= w) < 0) break; } if ((kind === 'pine1' || kind === 'maple') && d < W + 6.5) kind = 'hinoki'; // their crowns would lean over the lane
        const s = ht < 15 ? Math.max(0.6, Math.min(1.25, ht / H[kind])) : H[kind] < 14 ? 0.85 + 0.5 * hsh(z, x) : Math.max(0.6, Math.min(1.25, ht / H[kind])), far = d > 16;
        add(kind + (far ? ':1' : ':0'), [x, y - 0.1, z, ry, s, s * (0.88 + 0.24 * hsh(z, x + 1)), s]); }
      // bamboo: a dense screen on both sides, two more rows behind the first trees
      for (let j = 392; j < 474; j += 2) for (const sd of [-1, 1]) for (const o of [5, 9.5]) { const [x, z] = edgePt(S[j], sd, W + o + 2.4 * hsh(j, o)); if (g.dAt(x, z) > W + 3.6 && !taken(x, z, 2.5) && hsh(o, j + sd) < 0.8) add(o > 6 ? 'bamboo:1' : 'bamboo:0', [x, g.hAt(x, z) - 0.1, z, hsh(j, sd) * 6.28, 0.85 + 0.35 * hsh(j, sd + 9)]); }
      for (let j = 1751; j < 1831; j += 8) { const [x, z] = edgePt(S[j], 1, W + 9 + 7 * hsh(j, 3)); if (g.dAt(x, z) > W + 6.5 && !taken(x, z, 4)) add(j % 3 ? 'maple:0' : 'hinoki:0', [x, g.hAt(x, z) - 0.1, z, j, 0.9 + 0.4 * hsh(j, 4)]); } // facing the convenience store
      // verges: ferns, sasa, stones, a fallen trunk now and then, in clumps (k = how dense this spot is); boulders at the foot of the rock cuts
      const F = [], B = [], St = [], Lo = [], R = [[], [], []];
      for (let j = 0; j < N; j += 2) for (const sd of [-1, 1]) { const cut = T.cutAt(j, sd), k = 0.5 + 0.5 * Math.sin(j * 0.11 + sd * 2) * Math.sin(j * 0.037 + sd); if (field(j, sd)) continue;
        for (let e = 0; e < 2; e++) { const u = hsh(j + e * 0.37, sd * 3.1 + e), o = W + 1.3 + (cut ? 1.7 : 8) * u * u, [x, z] = edgePt(S[j], sd, o), v = hsh(j * 1.7, sd + e * 5); if (v > 0.25 + 0.5 * k || g.dAt(x, z) < W + 1.5 || taken(x, z, 1.6)) continue; const w = hsh(v * 97, j), p = [x, g.hAt(x, z) - 0.08, z, w * 6.28];
          if (cut && cut[3] !== 'rock' && w > 0.8) continue; if (w < 0.36) F.push([...p, 1.3 + u * 0.9]); else if (w < 0.8) B.push([...p, 1 + 0.9 * hsh(w, j), 1.1 + 0.8 * hsh(j, w), 1.2]); else if (w < 0.93) St.push([...p, 0.8 + 1.1 * hsh(w, 3)]); else if (w < 0.96 && !cut && o > W + 3.8) Lo.push(p); else if (!cut && o > W + 2.6) R[j % 3].push([...p, 0.8 + 0.7 * hsh(j, 8)]); }
        if (cut && cut[3] === 'rock' && hsh(j, sd + 40) < 0.22) { const [x, z] = edgePt(S[j], sd, W + 2.9); if (g.dAt(x, z) > W + 2) R[j % 3].push([x, g.hAt(x, z) - 0.2, z, j, 0.55 + 0.5 * hsh(j, 2)]); } }
      // sasa and stones on the bare slopes over the faces of the hairpins, low enough to keep the view of the lane above
      for (const [a, b, sd, , ht, hill] of T.CUTS) if (!hill) for (let j = a + 4; j < b - 4; j += 2) for (const o of [6.5, 9.5, 12.5].map(v => ht * 0.28 + v)) { const v = hsh(j, o), [x, z] = edgePt(S[j], sd, W + o + 2 * v); if (v < 0.55 && g.dAt(x, z) > W + 4) (v < 0.45 ? B : St).push([x, g.hAt(x, z) - 0.1, z, v * 40, 1.3 + v, 1.2 + v, 1.4]); }
      // the open slopes, where no wood grows (the view to the city between points 7 and 9, both sides of the tea gardens): sasa in patches, stones, and low young trees further down, in groups with gaps for the view
      for (const [a, b, sd, o0] of [[474, 612, 1, 5], [1545, 1623, 1, 8], [1478, 1623, -1, 8], [1623, 1731, -1, 21]]) for (let j = a; j < b; j += 2) for (let o = o0; o < 52; o += 3 + o * 0.08) { const v = hsh(j * 1.3, o + sd), u = hsh(o, j + sd), patch = Math.sin(j * 0.21 + o * 0.13) + Math.sin(j * 0.09 - o * 0.24 + 2), [x, z] = edgePt(S[j], sd, W + o + 3 * u);
        if (g.dAt(x, z) < W + Math.min(o, 12) - 0.5 || taken(x, z, 3) || v > 0.44 + 0.28 * patch) continue; const p = [x, g.hAt(x, z) - 0.12, z, u * 6.28], w = hsh(v * 89, j);
        if (o > 17 && w < 0.16) { const s = 0.4 + 0.3 * u; add((u < 0.5 ? 'pine1' : 'hinoki') + ':1', [...p, s, s * (0.9 + 0.3 * v), s]); } else if (w < 0.82) B.push([...p, 1.3 + 1.1 * u, 1 + 0.7 * v, 1.5 + u]); else St.push([...p, 1 + 1.4 * u]); }
      put(h.geo('fernTouge'), nature, F); put(h.geo('bushTouge'), nature, B); put(h.geo('stoneTouge'), nature, St); put(h.geo('logTouge'), nature, Lo); R.forEach((l, v) => put(h.geo('boulderTouge', 2.4, 1.9, 2, v), nature, l));
      for (const k in lists) { const [kind, far] = k.split(':'); put(h.geo('treeTouge', kind, +far), nature, lists[k]); }
      // tea gardens: rows along the slope, 3 m apart, a path across every 50 m
      const tea = []; for (const [a, b, sd] of T.FIELDS) for (let o = W + 5; o < (sd > 0 ? W + 38 : W + 17); o += 3) for (let j = a + 6; j < b - 6; j += 2) { if ((j - a) % 26 < 3) continue; const p = edgePt(S[j], sd, o), q = edgePt(S[j + 2], sd, o), x = (p[0] + q[0]) / 2, z = (p[1] + q[1]) / 2; if (taken(x, z, 2)) continue;
        tea.push([x, Math.min(g.hAt(...p), g.hAt(...q)) - 0.05, z, Math.atan2(q[0] - p[0], q[1] - p[1]), 1, 1.05 + 0.2 * hsh(j, o), Math.hypot(q[0] - p[0], q[1] - p[1]) / 4]); } put(h.geo('teaTouge'), nature, tea);
    },
  });
})();
