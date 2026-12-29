// Scenery placement for "dante" (Dante's Descent), playable blockout: the road and its lamps, the caverns, the works that carry or cover the road, and the volumes of the plan as named boxes.
// Every place is given in metres of the plan (at(m): track sample there); the layout stretches the plan by M.scale (maps.js), the sizes of the volumes are their own.
(function () {
  const { block, pt, edgePt } = PLACERS;
  // one line per zone: colours of the rock, road, edge stones, lamps
  const TONES = [[0x8d8068, '#7d735f', 0xf0e2c0, 0xffc890], [0x807a76, '#79746c', 0xeadfca, 0xffd0a0], [0x5f6656, '#676a5c', 0xdfe2c8, 0xe8e0b0], [0x84694a, '#7c6c52', 0xf4dca0, 0xffc060], [0x4d4a44, '#5e5a50', 0xe6cfae, 0xffa860], [0x5a4238, '#66544a', 0xf0c8a0, 0xff8a48], [0x3a3030, '#544a46', 0xffc090, 0xff7a30], [0x47444e, '#5a5a62', 0xd4dce4, 0xb8c8e0], [0x54748a, '#64808f', 0xe4f6ff, 0x90d0f0]];
  // the caverns, from a metre on: [metre, wall on the left, on the right (metres beyond the edge of the road), height, depth of the ground below the road on the left, on the right]
  const CAVES = [[-80, 5, 5, 19, 0, 0], [89, 55, 45, 45, 1, 3], [300, 60, 60, 50, 34, 34], [410, 45, 45, 45, 1, 4], [600, 70, 75, 75, 55, 55], [832, 5, 85, 70, 0, 60], [1018, 50, 60, 45, 2, 5], [1120, 62, 80, 42, 9, 9], [1400, 3, 3, 10, 0, 0], [1512, 45, 75, 45, 1, 9], [1640, 55, 60, 60, 1, 1], [1855, 65, 80, 65, 40, 40], [2005, 50, 60, 50, 2, 2], [2250, 5, 100, 50, 0, 9], [2495, 60, 65, 55, 38, 38], [2630, 40, 40, 45, 1, 3],
    [2840, 9, 9, 46, 0, 0], [3045, 50, 45, 45, 1, 1], [3392, 4, 4, 13, 0, 0], [3560, 40, 40, 45, 1, 2], [3678, 60, 6, 50, 26, 0], [3850, 85, 95, 70, 34, 34], [4075, 45, 60, 55, 4, 4], [4300, 50, 45, 50, 5, 5], [4425, 90, 3, 60, 70, 0], [4612, 60, 90, 80, 30, 30], [4780, 90, 70, 75, 65, 65], [5022, 40, 40, 40, 3, 3], [5150, 5, 5, 16, 0, 0], [5310, 24, 24, 40, 4, 4], [5398, 4, 4, 60, 0, 0], [5545, 50, 65, 55, 2, 12], [5920, 24, 24, 45, 2, 2], [5960, 4, 4, 50, 0, 0], [6040, 95, 95, 130, 1, 1]];
  // what carries the road over a void: [from, to, spacing of its piers, half-thickness]; what covers it: [from, to, spacing of its arches, height]
  const DECKS = [[308, 402, 14, 1], [627, 824, 40, 1.5], [1861, 1997, 30, 3], [2505, 2621, 38, 4], [3855, 4067, 44, 4], [4789, 5014, 36, 4]], ARCHES = [[20, 85, 14, 15], [1405, 1508, 18, 9], [2846, 3036, 18, 38], [3399, 3552, 16, 11], [4431, 4605, 18, 14], [5160, 5304, 24, 14]];
  // volumes of the plan: [name, metre, offset from the axis on the plan (left < 0), half-width of the road there on the plan, length along the road, height, depth, foot below the road, colour]
  const VOLUMES = [['BARAQUEMENT MINIER', 151, -26, 6, 28, 9, 15, 0, 0x9a7c58], ['VESTIGE DE VOUTE', 397, 25, 6, 42, 28, 12, 4, 0xc7b9a2], ['PILIER GEANT', 682, -29, 5.5, 15, 95, 15, 55, 0xaaa08c], ['FALAISE ET FISSURE', 951, 75, 5.5, 80, 90, 35, 60, 0x8c8a93], ["ARCHE D'EVACUATION", 1361, -31, 6, 27, 30, 16, 6, 0x77786a],
    ['RESERVES ET NICHES', 1793, -34, 7, 70, 38, 25, 2, 0xaa8e58], ['STATUES ET FILON DORE', 1997, 48, 7, 37, 70, 20, 30, 0xd0a040], ['PILE MONUMENTALE', 2560, 29, 6, 13, 75, 13, 38, 0x6a6458], ['MUR DE QUAI', 2643, -23, 6, 50, 19, 10, 3, 0x7a6e5c], ['TOMBEAUX', 3199, -24, 5.5, 35, 12, 15, 1, 0xa05a40], ['FACADE DE CRYPTES', 3471, 31, 5.5, 45, 28, 18, 1, 0x8a4c38],
    ['FORET PETRIFIEE', 3809, -34, 7, 55, 26, 32, 22, 0x7a6a60], ['ARCHE COLOSSALE', 4113, 30, 7, 23, 85, 21, 20, 0x5a4644], ['CONTREFORTS DE LA FOSSE', 4514, -60, 5, 85, 95, 30, 70, 0x6a626c], ['ARCADES EN FOND', 4697, 56, 5, 64, 100, 30, 30, 0x7d7774], ['FOSSE SECONDAIRE', 4939, -56, 5, 65, 85, 30, 65, 0x5c5866], ['CASCADE GELEE', 5738, 47, 8, 31, 77, 18, 12, 0xa4d5e0]];
  const POOLS = [['BASSIN NOIR', 1192, 47, 6, 130, 56, 7, 0x2c4a48, 0.12], ['BASSIN ET CASCADE', 1519, 42, 6, 78, 35, 7, 0x2c4a48, 0.12], ['FLEUVE NOIR', 2400, 50, 6, 330, 70, 7, 0x24383c, 0.12], ['FLEUVE INCANDESCENT', 3960, 0, 0, 330, 150, 32, 0xe8641c, 0.9]]; // name, metre, offset, half-width, length, breadth, depth below the road, colour, glow

  Object.assign(SCENERY, {
    dante(h) {
      const { THREE, S, N, T, M } = h, K = M.scale, DS = { side: THREE.DoubleSide }, lead = T.seam + 1, hsh = (i, j = 0) => { const v = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; return v - Math.floor(v); }, ss = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
      const P0 = Array.from({ length: M.sprint[1] + 1 }, (_, i) => pt(h, i)), at = m => { if (m < 0) return (N + Math.round(m * K / 2)) % N; const u = Math.min(m / M.step, P0.length - 1.001), i = Math.floor(u); return Math.round(P0[i] + (P0[i + 1] - P0[i]) * (u - i)); };
      const metre = new Float64Array(N); for (let i = 0, j = 0; i < N; i++) { if (i >= lead) { metre[i] = (i - N) * 2 / K; continue; } while (j < P0.length - 2 && P0[j + 1] <= i) j++; metre[i] = M.step * (j + (i - P0[j]) / (P0[j + 1] - P0[j])); } // sample to metre of the plan, for what goes sample by sample
      const zoneAt = m => { let z = 0; while (z < 8 && M.zones[z + 1] <= m) z++; return z; }, order = j => (lead + j) % N; // order: the samples as they are driven, from the run-up to the end of the run-out
      const falls = M.jumps.map(([p], k) => { const lip = P0[p]; return { lip, land: lip + [60, 36][k], end: lip + [135, 105][k] }; }); // land: where the road starts again, on the landing slope

      // ---------- road: one stretch per zone, none over the falls; its pale edges read in the dark ----------
      const road = TONES.map(t => h.mat('roadway', { ...DS, gloss: 0.03 }, t[1], t[1], h.TH.road[2], h.TH.road[3], t[1], t[1], false)), edge = TONES.map(t => h.mat('paint', { ...DS, c: t[2], emis: 0.22 })), side = TONES.map(t => h.mat('paint', { ...DS, c: t[0] })), open = TONES.map(t => h.mat('paint', { ...DS, c: new THREE.Color(t[0]).multiplyScalar(0.95).getHex() }));
      const cuts = [0, ...M.zones.slice(1).map(p => at(p)), T.seam]; const stretches = []; for (let z = 0; z < 9; z++) { let a = z ? cuts[z] : lead - N; for (const f of falls) if (f.lip > a && f.lip < cuts[z + 1]) { stretches.push([z, a, f.lip]); a = f.land; } stretches.push([z, a, cuts[z + 1]]); }
      const E = (s, sg) => sg * roadEdge(s, sg);
      for (const [z, a, b] of stretches) { const i = (a + N) % N, n = b - a; h.ribbon(i, n, s => -s.a, 0, s => s.a, 0, road[z], 32);
        for (const sg of [-1, 1]) h.ribbon(i, n, s => E(s, sg), -0.02, s => sg * s.a, -0.02, open[z], 32); // the floor of a hall, from the road to the wall: the car drives there too
        for (const sg of [-1, 1]) { h.ribbon(i, n, s => E(s, sg) - sg * 1.1, 0.03, s => E(s, sg) - sg * 0.35, 0.03, edge[z], 8); h.ribbon(i, n, s => E(s, sg) - sg * 0.35, 1, s => E(s, sg) - sg * 0.35, -0.2, edge[z], 8); h.ribbon(i, n, s => E(s, sg) - sg * 0.35, 1, s => E(s, sg) + sg * 0.5, 1, side[z], 8); h.ribbon(i, n, s => E(s, sg) + sg * 0.5, 1, s => E(s, sg) + sg * 0.5, -3, side[z], 8); } } // the low wall: its inner face is where the car stops
      const scree = h.mat('paint', { ...DS, c: 0x2e4656 }), ice = h.mat('paint', { ...DS, c: 0x3c5c70 });
      for (const { lip, land, end } of falls) { h.ribbon(lip, land - lip, s => -s.w, 0, s => s.w, 0, scree, 8); // the foot of the cliff: ground for the car that falls short, and no road
        const top = S[lip].y; for (const sg of [-1, 1]) h.ribbon(lip, end - lip, s => E(s, sg), s => Math.max(top - s.y, 0) + 26 - 0.12 * (top - s.y), s => E(s, sg), -3, ice, 8); // the walls of the shaft, where the car meets them
        h.ribbon(lip - 1, 1, s => -s.a, 0.04, s => s.a, 0.04, edge[8], 8); }

      // ---------- caverns: a faceted shell along the road, narrowed inside the bends and between two arms of the road ----------
      const step = 4, count = Math.floor(N / step), ring = Array.from({ length: count }, (_, j) => order(j * step)), cave = m => { let k = CAVES.length - 1; while (k && CAVES[k][0] > m) k--; const a = CAVES[k], b = CAVES[Math.max(0, k - 1)], f = ss((m - a[0]) / 12); return a.map((v, q) => b[q] + (v - b[q]) * f); };
      const shell = ring.map(i => cave(metre[i])), wide = [-1, 1].map((sg, q) => { const lim = ring.map((i, j) => { const s = S[i]; let d = shell[j][1 + q] + roadEdge(s, sg); for (const o of ring) { const away = Math.abs(((o - i + N + N / 2) % N) - N / 2); if (away > 110 && Math.abs(S[o].y - s.y) < 150) d = Math.min(d, Math.hypot(S[o].x - s.x, S[o].z - s.z) / 2 - 2); } if (s.k * sg > 0) d = Math.min(d, 0.85 / Math.abs(s.k)); return Math.max(d, roadEdge(s, sg) + 2.5); });
        return lim.map((_, j) => { let v = 0, n = 0; for (let k = -3; k <= 3; k++) if (lim[j + k]) { v += Math.min(lim[j], lim[j + k]); n++; } return v / n; }); });
      const rock = TONES.map(() => []), quad = (out, a, b, c, d) => out.push(...a, ...b, ...c, ...b, ...d, ...c), profile = (j, q) => { const i = ring[j], s = S[i], sg = q ? 1 : -1, [, , , H, dl, dr] = shell[j], D = wide[q][j], w = roadEdge(s, sg), deep = (q ? dr : dl) * Math.min(1, (D - w) / 20), r = (k, a) => (hsh(j, k + q * 9) - 0.5) * a * Math.min(1, (D - w) / 30), P = (o, y) => [s.x - s.tz * sg * o, s.y + y, s.z + s.tx * sg * o];
        return [P(w + 0.5, -1.2), P(w + Math.min(4, (D - w) * 0.3), -1.2 - deep * 0.55), P(w + Math.min(14, (D - w) * 0.6), -1.2 - deep), P(D + r(1, 5), -1 - deep * 0.9 + r(2, 4)), P(D + r(3, 9), H * 0.45), P(D * 0.72 + r(4, 9), H * 0.85 + r(5, 8)), P(0, H)]; };
      const rings = ring.map((_, j) => [profile(j, 0), profile(j, 1)]);
      for (let j = 0; j < count - 1; j++) for (const q of [0, 1]) for (let k = 0; k < 6; k++) quad(rock[zoneAt(metre[ring[j]])], rings[j][q][k], rings[j + 1][q][k], rings[j][q][k + 1], rings[j + 1][q][k + 1]);
      { const e = S[T.seam], far = rings[count - 1].map(R => R.map(([x, y, z]) => [x + e.tx * 130, y, z + e.tz * 130])); for (const q of [0, 1]) { for (let k = 0; k < 6; k++) quad(rock[8], rings[count - 1][q][k], far[q][k], rings[count - 1][q][k + 1], far[q][k + 1]); quad(rock[8], rings[count - 1][q][0], far[q][0], [e.x, e.y - 1.2, e.z], [e.x + e.tx * 130, e.y - 1.2, e.z + e.tz * 130]); } rings.push(far); ring.push(T.seam); } // the lake goes on past the end of the road, up to the figure in the ice
      for (const [j, z] of [[0, 0], [count, 8]]) for (const q of [0, 1]) { const R = rings[j][q], c = [0, 1, 2].map(a => (rings[j][0][0][a] + rings[j][1][0][a]) / 2); for (let k = 0; k < 6; k++) rock[z].push(...c, ...R[k], ...R[k + 1]); } // both ends are closed
      rock.forEach((l, z) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(l, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(l.length / 3 * 2), 2)); g.computeVertexNormals(); h.scene.add(new THREE.Mesh(g, side[z])); });

      // ---------- lamps on the edges, closer in the bends; the ones of a fall mark its landing ----------
      const post = [], heads = TONES.map(() => []); let next = lead - N + 10, sd = 1;
      for (let i = next; i < T.seam; i++) { if (i < next || falls.some(f => i > f.lip && i < f.land)) continue; const s = S[(i + N) % N], bend = Math.abs(s.k) > 0.005, z = zoneAt(metre[(i + N) % N]); sd = bend ? -Math.sign(s.k) : -sd; next = i + (bend ? 11 : 18); // on the outside of a bend
        const [x, zz] = edgePt(s, sd, roadEdge(s, sd) + 0.9); post.push([x, s.y + 2, zz, 0]); heads[z].push([x, s.y + 4.3, zz, 0]); h.emis((i + N) % N, x - (x - s.x) * 0.12, s.y + 4.4, zz - (zz - s.z) * 0.12, TONES[z][3], 34, 0.8); }
      PLACERS.inst(h, new THREE.BoxGeometry(0.25, 5, 0.25), h.mat('paint', { c: 0x3a342c }), post); heads.forEach((l, z) => l.length && PLACERS.inst(h, new THREE.BoxGeometry(0.7, 0.9, 0.7), h.mat('paint', { c: TONES[z][3], emis: 1 }), l));

      // ---------- what carries and what covers the road ----------
      const piers = TONES.map(() => []), put = (i, x, y, w, ht, d) => { const s = S[i], [X, Z] = edgePt(s, 1, x); piers[zoneAt(metre[i])].push([X, s.y + y, Z, h.across(s), w, ht, d]); };
      for (const [a, b, gap, t] of DECKS) for (let m = a + gap / 2; m < b; m += gap / K * 1.5) { const i = at(m), w = S[i].w; put(i, 0, -1.4 - t / 2, 2 * w + 1, t, 4); for (const x of gap < 20 ? [-w + 1, w - 1] : [0]) put(i, x, -42, gap < 20 ? 1 : w, 80, gap < 20 ? 1 : 4); }
      for (const [a, b, gap, H] of ARCHES) for (let m = a + 4; m < b; m += gap / K) { const i = at(m), w = S[i].w; for (const sg of [-1, 1]) put(i, sg * (w + 1.6), H / 2, 2, H, 2); put(i, 0, H + 0.7, 2 * w + 5.2, 1.4, 2); }
      piers.forEach((l, z) => l.length && PLACERS.inst(h, new THREE.BoxGeometry(1, 1, 1), h.mat('paint', { c: new THREE.Color(TONES[z][0]).lerp(new THREE.Color(0xffffff), 0.18).getHex() }), l));
      const gate = (label, m, H, depth, c) => { const s = S[at(m)], w = s.w + 2, ry = h.across(s); for (const sg of [-1, 1]) { const [x, z] = edgePt(s, sg, w + 4), b = h.pose('boxMesh', h.mat('paint', { c }), h.scene, [x, s.y + H / 2 - 2, z], 8, H + 4, depth); b.rotation.y = ry; } block(h, label, c, 2 * w + 16, H * 0.45, depth, s.x, s.y + H * 0.55, s.z, ry); };
      gate('PORTAIL DE LA MINE', 92, 22, 10, 0xc7b9a2); gate('PORTAIL DE LA CITE', 1674, 42, 18, 0xc0a060); gate('GRANDE NEF', 2846, 48, 6, 0x9a5a44); gate('SEUIL DU PUITS', 5306, 34, 8, 0x8ab0c4);
      for (const [m, d] of [[700, 0], [775, 0], [812, 0]]) { const s = S[at(m)]; block(h, 'DRAPERIES', 0xd8d0c8, 2 * s.w + 14, 9, 0.6, s.x, s.y + 15 + d, s.z, h.across(s)); }

      // ---------- what stands in the halls: the solid boxes of the map (M.obst), a pale band at the foot so that they read from far away ----------
      M.things.forEach(([m, , , , H, label], k) => { const [x, z, hx, hz, ry, y] = M.obst[k], t = TONES[zoneAt(m)], c = new THREE.Color(t[0]).lerp(new THREE.Color(0xffffff), 0.3).getHex(); block(h, label, c, 2 * hx, H + 2, 2 * hz, x, y - 2, z, ry + Math.PI); const b = h.pose('boxMesh', edge[zoneAt(m)], h.scene, [x, y + 0.9, z], 2 * hx + 0.3, 1, 2 * hz + 0.3); b.rotation.y = ry; });

      // ---------- the volumes of the plan ----------
      const beside = (m, off, half) => { const i = at(m), s = S[i], sg = Math.sign(off), [x, z] = edgePt(s, sg || 1, sg && Math.abs(off) - half + roadEdge(s, sg)); return [s, x, z, h.across(s)]; };
      for (const [label, m, off, half, L, H, depth, foot, c] of VOLUMES) { const [s, x, z, ry] = beside(m, off, half); block(h, label, c, depth, H, L, x, s.y - foot, z, ry); }
      for (const [label, m, off, half, L, B, deep, c, glow] of POOLS) { const [s, x, z, ry] = beside(m, off, half), b = h.pose('boxMesh', h.mat('paint', { c, emis: glow }), h.scene, [x, s.y - deep - 1, z], B, 2, L); b.rotation.y = ry; }
      { const s = S[T.seam], k = 62; block(h, 'LUCIFER', 0x7fb4cc, 85, 105, 38, s.x + s.tx * k, s.y - 12, s.z + s.tz * k, h.across(s)); }
    }
  });
})();
