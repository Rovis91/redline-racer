// The places around the lap of "canal", one function each, called by scenery-canal.js with its tools (put, folk, person, spot: described there); a function may return a tick (dt, now, car). In lap order, then what is far away and what flies.
window.CANAL_PLACES = (() => {
  const { insts, GLOW } = PLACERS, TEAM = [0xe83f8c, 0x2f5cc8, 0xffc04a, 0x2aa39a];
  const range = (a, b, st, f) => { for (let i = a, k = 0; i < b; i += st, k++) f(i, k); };
  // a camp of the infield: motorhomes nose to tail in short rows, with an awning side of parasols, dome tents and their people; from sample a to b, `off` metres beyond the wall
  const camp = ({ put, folk, hsh, spot, inner, g, TINT }, a, b, off = 17) => range(a, b, 6, (i, k) => { const p = spot(i, 1, off + 8); if (!inner(p.x, p.z) || g.dAt(p.x, p.z) < p.s.w + 14 || k % 7 === 6) return; const t = TINT[(k * 7 + a) % TINT.length], r = hsh(i, 3);
    if (r < 0.6) { put('campingCarCanal', i, 1, off + hsh(i) * 2, { x: 1, ry: Math.PI / 2 + (hsh(i, 1) - 0.5) * 0.25, tint: t }); if (k % 2) put('parasolCanal', i, 1, off - 4, { tint: t }); folk(i, 1, off - 3.2, { along: 1.5 }); if (r < 0.3) { folk(i, 1, off, { dy: 3.1, along: -1 }); folk(i, 1, off, { dy: 3.1, along: 0.6 }); } }
    else { put('tenteDome', i, 1, off - 2, { x: 1, tint: t, ry: hsh(i, 5) - 0.5 }); put('tenteDome', i, 1, off + 2.5, { x: 1, along: 3, tint: TINT[(k + 2) % 6], ry: hsh(i, 6) }); folk(i, 1, off - 4.5, { along: -2 }); folk(i, 1, off - 4.2, { along: 1 }); }
    if (k % 3 === 0) put('berlineCanal', i, 1, off + 9, { x: 1, tint: TINT[(k + 5) % TINT.length], ry: hsh(i, 7) }); });
  // palms in clumps of three with shrubs at their feet, never at a regular step
  const palms = ({ put, hsh, g, spot }, sd, a, b, off, n) => { for (let k = 0; k < n; k++) { const i = a + (k + 0.7 * hsh(k, a)) / n * (b - a), o = off + hsh(a, k) * 5; for (let j = 0; j < 1 + (hsh(k, 9) * 3 | 0); j++) { const u = (hsh(k, j) - 0.5) * 9, f = o + j * 2.6, p = spot(i, sd, f, u); if (g.dAt(p.x, p.z) < p.s.w + 3) continue;
      put('palmierCanal', i, sd, f, { along: u, a: [o > 17 ? 2 : (k + j) % 2], ry: hsh(j, k) * 6.28, s: 0.85 + 0.35 * hsh(k + j, 4) }); put('arbusteCanal', i, sd, f - 1, { along: u + 1.4, s: 0.8 + hsh(j, k + 2) * 0.7, ry: k }); } } };
  const marshals = ({ put, at }, i, sd, off = 3.2) => put('posteCanal', i, sd, off, { y: at(i).y - 0.2 });
  const filming = ({ put }, i, sd, off, ry = 0) => { const p = put('tourCamera', i, sd, off); put('cameraCanal', i, sd, off + 0.6, { x: 1, dy: 7.3, ry }); put('commissaire', i, sd, off + 1.7, { x: 1, dy: 7.3, ry, a: [0], tint: 0x3a3a5c }); return p; };

  // Main straight, infield side: pit lane, timing stands, the garages of eight teams with their cars, crews and lounges, podium, race control, position pylon, trucks behind
  const pits = c => { const { h, N, at, put, folk, hsh } = c, y0 = i => at(i).y + 0.05;
    h.ribbon(N - 110, 204, s => s.w + 0.3, 0.04, s => s.w + 21, 0.04, h.mat('asphalt', { side: c.THREE.DoubleSide }), 8); h.ribbon(N - 104, 192, s => s.w + 15.4, 0.07, s => s.w + 15.7, 0.07, h.mat('paint', { side: c.THREE.DoubleSide, c: 0xf4f0e0 }), 8);
    range(N - 104, N + 86, 6, (i, k) => { const t = TEAM[(k >> 2) % 4], y = y0(i); if (k >= 15 && k < 17) return; // the gap of the podium
      put('garage', i, 1, 21, { a: [(k >> 2) % 4], y, tint: t }); if (k % 2) put('berlineCanal', i, 1, k % 4 === 1 ? 18.4 : 24, { x: 1, y, tint: t, ry: k % 4 === 1 ? 0.25 : 0 });
      for (let j = 0; j < 2; j++) put('commissaire', i, 1, 17.5 + hsh(i, j) * 2.4, { along: -3.4 + j * 6.6, y, x: 1, a: [j ? 2 : 0], tint: t, ry: hsh(j, i) * 2 - 1 }); for (let j = 0; j < 3; j++) folk(i, 1, 20, { y: y + 5.4, along: j * 3.4 - 4 + hsh(i, j + 3) }); if (k % 3 === 0) for (let j = 0; j < 3; j++) folk(i, 1, 20.2, { y: y + 9.2, along: j * 2.6 - 3 + hsh(i, j + 7) });
      if (k % 4 === 2) put('muretCanal', i, 1, 3, { y, tint: t, ry: Math.PI });
      if (k % 4 === 0) put('pilePneus', i, 1, 19.6, { y, along: -5, x: 1, s: 0.8 }); });
    { const i = N - 11, y = y0(i); put('podiumCanal', i, 1, 20, { y, s: 1.35 }); for (const [u, d, t] of [[0, 2.03, 0xffc04a], [4, 1.49, 0xe83f8c], [-4, 1.08, 0x2f5cc8]]) put('commissaire', i, 1, 21.6, { along: u, y: y + d, x: 1, a: [2], tint: t }); }
    put('tourDirection', N - 11, 1, 34); put('pylonScore', 100, 1, 12); for (let i = N - 100, k = 0; i < N + 80; i += 9, k++) put('camionCourse', i, 1, 44, { x: 1, ry: 0.25, tint: TEAM[(k >> 1) % 4] });
    for (let i = N - 100; i < N + 90; i += 40) { const p = c.spot(i, 1, 10); h.emis(i % N, p.x, p.s.y + 14, p.z, 0xfff4e0, 32, 0.45); } }; // the pit lane is lit, but no more

  // Hospitality: white balconies over the parade walkway; opposite, the paddock: transporters, team tents, camera crane
  const hospitality = c => { const { put, folk, hsh, at, TINT } = c; range(112, 292, 7, (i, k) => { if (k === 14) return; const y = at(i).y - 0.4, wide = 1 + Math.max(0, at(i).k) * 13; put('loggiaCanal', i, -1, 13, { y, a: [k % 6], sx: wide });
      for (let j = 0; j < 3; j++) for (let n = 0; n < 4; n++) if (hsh(i + n, j) > 0.25) folk(i, -1, 13.7 + j * 1.7, { y: y + 1.65 + j * 3.5, along: n * 3.2 - 5 + hsh(j, i + n) * 1.6 }); if (k % 2) put('parasolCanal', i, -1, 20, { y: y + 12.1, tint: 0xe83f8c }); else put('palmierCanal', i, -1, 21, { y: y + 12.1, s: 0.42, ry: k }); });
    range(128, 330, 11, (i, k) => { if (k % 5 === 4) return; put('camionCourse', i, 1, 24, { x: 1, ry: 0.5, tint: TEAM[k % 4] }); if (k % 2) put('tentePagode', i, 1, 13, { tint: TINT[k % 3], along: 6 }); });
    marshals(c, 175, 1); marshals(c, 268, -1, 2); put('grueTele', 300, 1, 9, { x: 1, ry: -0.5 }); c.put('ecranGeant', 236, 1, 50, { ry: 0.5 }); };

  // Parade: on a walkway level with the top of the wall, from the balconies to the end of the bank, floats turned the way of the race
  const parade = c => { const { h, S, N, pt, put, add, at, spot, TINT } = c, H = h.TH.wallH, a0 = 113, a1 = 606, slab = c.PAVE;
    h.ribbon(a0, a1 - a0, s => -(s.w + 0.3), H, s => -(s.w + 12.4), H, slab, 8); h.ribbon(a0, a1 - a0, s => -(s.w + 12.4), H, s => -(s.w + 12.4), -3, slab, 8);
    const ahead = (i, off, along) => { const p = spot(i, -1, off, along); return [p.x, p.s.y + H, p.z, Math.atan2(-p.s.tz, p.s.tx)]; };
    range(pt(1) + 6, 590, 58, (i, k) => { const t = TINT[k % 5]; add('charMeeting', [k % 2], [...ahead(i, 5.4, 0), 1, 1, 1, t]); }); };

  // Earth bank over the canal mud: a grass slope full of people sitting and standing, tents and flags on its crest; the road widens there (M.wide) and everything beyond the asphalt is mud (M.surf.wide)
  const bank = c => { const { h, W, IDX, ss, put, folk, at, hsh, TINT, N, pt } = c, HT = s => 11 * ss((IDX.get(s) - 300) / 34) * ss((606 - IDX.get(s)) / 34), soil = h.mat('pelouseCanal', { ...c.DS, rep: [2, 1] }), P = [[12.5, 0], [17, 0.16], [22, 0.45], [28, 0.82], [32, 1], [42, 1], [66, 0]];
    P.slice(1).forEach((q, j) => { const p = P[j], y = f => s => HT(s) * f + (f ? 0.9 * Math.sin(IDX.get(s) * 0.19 + f * 5) * f * (1 - f) * 2.5 : 0) + (f || j ? 0 : 0) - 0.4 + (j === 0 && f === 0 ? 1.2 : f < 0.2 && f > 0 ? 1 : 0); h.ribbon(300, 306, s => -(s.w + p[0]), y(p[1]), s => -(s.w + q[0]), y(q[1]), soil, 10); });
    const ground = (i, off) => { const s = at(i); let j = 0; while (j < P.length - 2 && P[j + 1][0] < off) j++; const t = (off - P[j][0]) / (P[j + 1][0] - P[j][0]), y = f => HT(s) * f + (f ? 0.9 * Math.sin(IDX.get(s) * 0.19 + f * 5) * f * (1 - f) * 2.5 : 0) - 0.4 + (f === 0 && j === 0 ? 1.2 : f < 0.2 && f > 0 ? 1 : 0); return s.y + y(P[j][1]) * (1 - t) + y(P[j + 1][1]) * t; };
    range(318, 592, 1, i => { for (let r = 0; r < 3; r++) if (hsh(i, r) < 0.5) { const off = 15.5 + r * 4.6 + hsh(r, i) * 3.4, p = hsh(i + r, 8); folk(i, -1, off, { y: ground(i, off) - (p < 0.55 ? 0.35 : 0.05), pose: p < 0.55 ? 0 : p < 0.85 ? 1 : 2 }); } });
    range(326, 592, 6, (i, k) => { for (let r = 0; r < 6; r++) { const off = 16.5 + r * 2.7 + hsh(i, r); if (hsh(r, i) > 0.2) put('rangeePublic', i, -1, off, { a: [(k + r * 3) % 8], y: ground(i, off) - 0.25, along: hsh(i, r + 5) * 5 }); } }); // between them, whole rows of people cut out on cards
    range(322, 596, 5, (i, k) => { const off = 34 + hsh(i) * 4, t = TINT[k % 7]; if (k % 4 === 0) put('tentePagode', i, -1, off, { y: ground(i, off), tint: t, s: 0.8, ry: hsh(i) }); else if (k % 4 === 2) put('campingCarCanal', i, -1, off, { x: 1, y: ground(i, off), tint: t, ry: Math.PI / 2 + hsh(i, 2) * 0.5 }); else { put('tenteDome', i, -1, off - 4, { x: 1, y: ground(i, off - 4), tint: t, ry: hsh(i, 1) * 2 }); put('parasolCanal', i, -1, 27, { y: ground(i, 27), tint: TINT[(k + 3) % 7] }); }
      if (k % 5 === 1) put('matChecker', i, -1, 33, { y: ground(i, 33), s: 1.2 }); });
    const b0 = pt(3) - 40, b1 = pt(4) + 40, mud = h.mat('noise', { side: c.THREE.DoubleSide, gloss: 0.3 }, '#4a3b2a', ['#3a2c1e', '#5e4a32', '#2a2016', '#6a5a44']); for (const sd of [-1, 1]) h.ribbon((b0 + N) % N, b1 - b0, s => sd * (W - 0.05), 0.02, s => sd * s.w, 0.02, mud, 6);
    camp(c, 344, 590); filming(c, 432, -1, 13.5, 0.5); marshals(c, 508, 1); filming(c, 612, 1, 12, -0.6); put('ecranGeant', 548, 1, 62, { ry: -0.2 }); };

  // Palm garden: lawns, clumps of palms and agaves around white pavilions, a paved walk, the screen tower at the outside of the bend
  const garden = c => { const { h, put, hsh, TINT } = c; h.ribbon(606, 190, s => -(s.w + 0.3), 0, s => -(s.w + 5), 0, c.PAVE, 8); h.ribbon(606, 190, s => -(s.w + 19), 0, s => -(s.w + 23), 0, c.PAVE, 8);
    palms(c, -1, 610, 792, 8, 17); palms(c, -1, 606, 796, 30, 15); range(616, 790, 22, (i, k) => { if (i > 735 && i < 770) return; put('tentePagode', i, -1, 15, { tint: TINT[k % 3], s: 1.15 }); put('tablePique', i, -1, 15, {}); });
    range(608, 794, 3, i => { if (hsh(i, 4) < 0.6) put('agaveCanal', i, -1, 6 + hsh(i, 3) * 3, { s: 1 + hsh(i, 5), ry: i }); });
    put('tourEcran', 752, -1, 26, { ry: 0.35 }); marshals(c, 690, -1, 2); marshals(c, 772, 1); filming(c, 722, 1, 11, 0.4); camp(c, 628, 770, 20); palms(c, 1, 640, 960, 11, 13); camp(c, 800, 968, 24); put('grueTele', 846, 1, 8, { x: 1, ry: 0.4 }); };

  // Marina: no stand and no fence, a promenade with its palms and railing, the quay wall, pontoons with yachts and moored sailing boats, others under sail, a mole and its lighthouse
  const marina = c => { const { h, THREE, SEA, put, hsh, at, spot, add, TINT } = c, wall = h.mat('stone', c.DS), quay = 17; h.ribbon(985, 203, s => -(s.w + quay), -0.1, s => -(s.w + quay), s => SEA - 4 - s.y, wall, 8); h.ribbon(985, 203, s => -(s.w + quay - 0.5), 0.35, s => -(s.w + quay + 0.3), 0.35, h.mat('concretePart', c.DS), 8); h.ribbon(985, 203, s => -(s.w + quay - 0.5), 0.35, s => -(s.w + quay - 0.5), -0.2, h.mat('concretePart', c.DS), 8);
    range(988, 1186, 1.5, i => { put('poleGrate', i, -1, quay - 0.2, { s: 0.34, y: at(i).y + 0.2 }); }); for (const y of [1.35, 0.85]) h.ribbon(985, 203, s => -(s.w + quay - 0.25), y, s => -(s.w + quay - 0.25), y - 0.1, h.mat('steelMat', c.DS), 4);
    range(994, 1184, 13, (i, k) => { put('palmierCanal', i, -1, 12.5 + hsh(i) * 1.5, { y: at(i).y - 0.1, a: [k % 2], ry: hsh(i, 1) * 6, s: 0.9 + 0.25 * hsh(i, 2) }); if (k % 3 === 1) put('kiosqueCanal', i, -1, 8, { y: at(i).y - 0.1, along: 8, tint: TINT[k % 5] }); if (k % 3 === 0) { put('parasolCanal', i, -1, 8, { y: at(i).y - 0.1, along: 5, tint: TINT[k % 4] }); put('tablePique', i, -1, 8, { y: at(i).y - 0.1, along: 5 }); } });
    if (window.SOUND) SOUND.spots(h.M.id, [{ along: [1002, 1024, 1046, 1100, 1160].map(i => { const p = spot(i, -1, quay + 12); return [p.x, SEA + 8, p.z]; }), hit: 'halyardEgee', every: [0.5, 2], r: 130, vol: 1 }]); // the rigging of the moored boats
    const ORD = [0xf4f0e0, 0x2c4a7a, 0xf4f0e0, 0xe83f8c, 0xf4f0e0, 0x2aa39a]; // hulls
    for (const [i, L] of [[1002, 84], [1024, 84], [1046, 96], [1160, 80]]) { const p = spot(i, -1, quay - 1), ox = p.s.tz, oz = -p.s.tx; add('pontonCanal', [L], [p.x, SEA, p.z, Math.atan2(ox, oz), 1, 1, 1, 0xffffff]);
      for (let d = 16, k = 0; d < L - 4; d += 7.5, k++) for (const sd of [-1, 1]) { if (hsh(i + sd, k) < 0.14) continue; const big = hsh(i, k + sd) < 0.42, off = sd * (big ? 11 : 8), ry = Math.atan2(-sd * -ox, sd * oz) + (hsh(k, i) - 0.5) * 0.08; add(big ? 'yachtCanal' : 'voilierCanal', big ? [] : [0], [p.x + ox * d + oz * off, SEA, p.z + oz * d - ox * off, ry, 1, 1, 1, ORD[(k + i + sd + 6) % 6]]); } }
    for (const [i, s, t] of [[1068, 2.1, 0xf4f0e0], [1098, 2.4, 0x2c4a7a], [1130, 2.1, 0xf4f0e0]]) add('yachtCanal', [], [spot(i, -1, quay + 7).x, SEA, spot(i, -1, quay + 7).z, Math.atan2(-at(i).tz, at(i).tx), s, s, s, t]); // three large yachts alongside, their upper decks above the quay
    for (const [x, z, r, s] of [[2130, 40, 1, 1.5], [2230, -60, 2, 1.7], [2290, 120, 0.6, 1.7], [2180, 210, 2.6, 1.6], [2380, 10, 1.4, 1.9], [2420, 230, 0.4, 1.9], [2080, -120, 1.8, 1.5], [2500, 110, 2.2, 2]]) add('voilierCanal', [1], [x, SEA, z, r, s, s, s, ORD[(x / 10 | 0) % 6]]);
    { const G = new THREE.Group(); h.scene.add(G); h.pose('boxMesh', wall, G, [2010, SEA + 0.2, 146], 9, 5, 139); h.pose('boxMesh', wall, G, [2010, SEA + 0.8, 72], 16, 6, 16); add('phareCanal', [], [2010, SEA + 3.8, 72, 0, 1.25, 1.25, 1.25, 0xe83f8c]); }
    marshals(c, 1060, 1); filming(c, 1010, 1, 12, 0.5); put('ecranGeant', 1106, 1, 74, { ry: 0.2 }); palms(c, 1, 1000, 1190, 9, 12); range(996, 1190, 4, i => { if (hsh(i, 8) < 0.6) put('agaveCanal', i, 1, 4 + hsh(i, 9) * 5, { s: 1.1 + hsh(i, 3), ry: i }); }); };

  // Fun fair behind the fence: a promenade of stalls, the big wheel, the big top, the flying chairs, the roller coaster along the bend
  const fair = c => { const { h, THREE, put, spot, TINT } = c; range(1244, 1476, 9, (i, k) => { put('kiosqueCanal', i, -1, 14.5, { tint: TINT[(k * 3) % 7] }); if (k % 2) put('tentePagode', i, -1, 16, { along: 9, tint: TINT[(k + 1) % 7], s: 0.9 }); });
    for (const [i, off, t] of [[1262, 46, 0xe83f8c], [1448, 62, 0x2aa39a]]) put('chapiteau', i, -1, off, { tint: t }); palms(c, -1, 1236, 1484, 24, 9);
    const W0 = spot(1316, -1, 48), wheel = new THREE.Group(); wheel.userData.dyn = 1; wheel.position.set(W0.x, W0.y + 26, W0.z); wheel.rotation.y = W0.ry + 0.95; h.scene.add(wheel); put('piedRoue', 1316, -1, 48, { ry: 0.95 }); // turned towards the car that arrives
    const turn = new THREE.Group(); wheel.add(turn); c.bake([{ shape: 'roueCanal', l: [[0, 0, 0]] }], turn); const cab = new THREE.InstancedMesh(h.geo('cabineRoue'), h.mat('enduitCanal'), 16), d = new THREE.Object3D(); for (let k = 0; k < 16; k++) { d.position.set(Math.cos(k / 8 * Math.PI + 0.13) * 24.6, Math.sin(k / 8 * Math.PI + 0.13) * 24.6, 0); d.updateMatrix(); cab.setMatrixAt(k, d.matrix); cab.setColorAt(k, new THREE.Color(TINT[k % 5])); } turn.add(cab);
    put('tourVolante', 1384, -1, 46); const V0 = spot(1384, -1, 46), chairs = new THREE.Group(); chairs.userData.dyn = 1; chairs.position.set(V0.x, V0.y, V0.z); h.scene.add(chairs); c.bake([{ shape: 'chaisesVolantes', l: [[0, 0, 0]] }], chairs);
    const q = [[1396, 26, 5], [1412, 24, 25], [1428, 28, 8], [1444, 25, 17], [1462, 30, 5], [1470, 48, 12], [1452, 88, 22], [1430, 92, 7], [1410, 88, 16], [1394, 60, 6]].map(([i, off, y]) => { const p = spot(i, -1, off + 4); return [p.x, p.y + y, p.z]; }), y0 = Math.min(...q.map(p => p[1])) - 5; c.add('grandHuit', [q.map(p => [p[0] - q[0][0], p[1] - y0, p[2] - q[0][2]])], [q[0][0], y0, q[0][2], 0, 1, 1, 1]);
    range(1240, 1480, 6, i => put('guirlande', i, -1, 6)); marshals(c, 1258, 1); marshals(c, 1420, -1, 2); camp(c, 1210, 1470, 18); filming(c, 1376, 1, 12, -0.5); put('ecranGeant', 1300, 1, 66, { ry: 0.3 }); palms(c, 1, 1210, 1490, 10, 9);
    if (window.SOUND) SOUND.spots(h.M.id, [{ along: [1262, 1300, 1340, 1384, 1420, 1460].map(i => { const p = spot(i, -1, 18); return [p.x, p.y + 2, p.z]; }), sound: 'murmurEgee', r: 110, vol: 0.3 }]); // people between the stalls
    return dt => { turn.rotation.z += dt * 0.09; chairs.rotation.y += dt * 0.5; }; };

  // The old lock (pt 16): the ramp of M.jumps rises between its side walls and ends cleanly under the operating footbridge; brick warehouses, quay cranes and the keeper's house stand around it
  const lock = c => { const { h, N, W, pt, at, put, hsh, TINT } = c, i = pt(h.M.jumps[0][0]), s = at(i), road = (j, shape, ...a) => c.add(shape, a, [at(j).x, at(j).y, at(j).z, h.across(at(j)), 1, 1, 1]);
    road(i, 'lock', s.w); [0, 1, 0, 2, 1, 0].forEach((kind, k) => { const q = at(i + 2 - k * 4); c.add('lockWall', [q.w, kind], [q.x, s.y, q.z, h.across(q), 1, 1, 1]); }); h.ribbon((i - 4 + N) % N, 4, -W + 0.6, 0.05, W - 0.6, 0.05, h.mat('bannerJump', { emis: 1, rep: [4, 1] }), 3.5); h.emis(i, s.x, s.y + 11, s.z, 0xffd8a0, 36, 0.5);
    for (const [j, off, w, n] of [[1494, 17, 24, 3], [1511, 19, 32, 4], [1530, 16, 24, 2], [1547, 18, 36, 4], [1568, 17, 24, 3], [1584, 20, 28, 4], [1604, 17, 24, 3], [1622, 18, 28, 3], [1686, 18, 28, 4], [1705, 17, 24, 3]]) put('entrepotBrique', j, -1, off, { a: [w, 14, n] });
    put('grueQuai', 1539, -1, 9, { ry: 0.6 }); put('grueQuai', 1637, -1, 14, { ry: -0.4 }); put('grueQuai', 1700, 1, 14, { ry: 0.7 }); put('maisonEcluse', 1668, 1, 11, { ry: 0.12 }); put('maisonEcluse', 1662, -1, 22, { ry: -0.2 });
    for (const [j, w, n] of [[1540, 24, 2], [1560, 28, 3], [1610, 24, 3]]) put('entrepotBrique', j, 1, 24, { a: [w, 12, n] });
    range(1486, 1722, 5, (j, k) => { if (Math.abs(j - i) < 24) return; if (hsh(j) < 0.4) put('arbusteCanal', j, -1, 13 + hsh(j, 1) * 2, { s: 1.3 }); if (hsh(j, 3) < 0.35) put('berlineCanal', j, 1, 9 + hsh(j, 4) * 6, { x: 1, ry: 1.4, tint: TINT[k % 9] }); }); marshals(c, 1590, 1); marshals(c, 1700, -1, 2); put('grueTele', 1600, -1, 8, { x: 1, ry: 0.5 }); };

  // Return leg, in front of the sails: chequered flags on both sides at uneven steps, a camera tower, the camp; the helicopter pad
  const sails = c => { const { put, hsh, folk } = c; range(1728, 1950, 11, (i, k) => put('matChecker', i + (hsh(i) * 5 | 0), k % 2 ? 1 : -1, 3.5)); camp(c, 1740, 1960, 17); marshals(c, 1790, 1); marshals(c, 1882, -1, 2); filming(c, 1834, 1, 11, 0.4); palms(c, 1, 1740, 1950, 10, 8); put('ecranGeant', 1850, 1, 60, { ry: -0.35 }); put('grueTele', 1935, 1, 8, { x: 1, ry: -0.6 }); };

  // Food village, open on the town and the balloons: low stalls and tables on the lawn, no fence, then the camp opposite
  const village = c => { const { h, put, hsh, TINT } = c; range(1962, 2122, 8, (i, k) => { put(k % 3 === 2 ? 'tentePagode' : 'kiosqueCanal', i, -1, 15 + (k % 2) * 4, { tint: TINT[(k * 3) % 7] }); put('tablePique', i, -1, 8 + hsh(i) * 2, { along: 5, ry: hsh(i, 1) }); if (k % 2) put('parasolCanal', i, -1, 9, { along: 5, tint: TINT[k % 6] }); if (k % 4 === 1) put('camionCourse', i, -1, 34, { x: 1, ry: 1.6, tint: TINT[k % 5] }); });
    range(1960, 2122, 6, i => put('guirlande', i, -1, 6.5)); palms(c, -1, 1960, 2124, 26, 9); palms(c, 1, 1980, 2120, 9, 7); camp(c, 1990, 2120, 19); marshals(c, 2050, 1); };

  // West bend: inside it, a garden with the circuit's name in letters 5 m high, agaves and palms
  const west = c => { const { put, hsh } = c; palms(c, 1, 2140, 2316, 13, 11); range(2136, 2320, 3, i => { if (hsh(i) < 0.6) put('agaveCanal', i, 1, 4 + hsh(i, 1) * 6, { s: 1.1 + hsh(i, 2), ry: i }); if (hsh(i, 4) < 0.35) put('arbusteCanal', i, 1, 5 + hsh(i, 5) * 8, { s: 1.4 }); });
    put('nomCircuit', 2236, 1, 12, { ry: -0.35 }); marshals(c, 2160, 1); marshals(c, 2300, 1); filming(c, 2262, 1, 14, 0.3); };

  // Over the road: two footbridges with people on them, two sponsor gantries
  const over = c => { const { h, at, person } = c, road = (j, shape, ...a) => c.add(shape, a, [at(j).x, at(j).y, at(j).z, h.across(at(j)), 1, 1, 1]); for (const [i, k] of [[308, 0], [1970, 1]]) { road(i, 'passerelleCanal', at(i).w); const s = at(i); for (let n = 0; n < 9; n++) { const u = -12 + n * 2.9 + c.hsh(i, n), v = 1.2; person(s.x - s.tz * u - s.tx * v, s.y + 9.15, s.z + s.tx * u - s.tz * v, Math.atan2(s.tz, -s.tx), 1 + n % 2); } }
    [520, 1560].forEach((i, k) => road(i, 'portiqueCanal', k, at(i).w)); };

  // Behind the stands: parked cars and motorhomes, only where a gap lets them be seen
  const carParks = c => { const { put, hsh, g, inner, bay, add, TINT } = c; for (const [x0, x1, z0, z1] of [[560, 900, -205, -190], [1520, 1690, -110, -90], [-160, 60, 330, 340]]) for (let z = z0; z < z1; z += 7.5) for (let x = x0; x < x1; x += 2.9) { const r = hsh(x, z); if (r > 0.7 || hsh(Math.round(x / 40), z) < 0.25 || inner(x, z) || bay(x, z) || g.dAt(x, z) < 75) continue; add('berlineCanal', [], [x, g.hAt(x, z), z, Math.PI / 2 * (r < 0.3 ? 1 : 3), 1, 1, 1, TINT[(r * 977 | 0) % TINT.length]]); } };

  // Far away: the town to the west, black against the sun; hills and small towns closing the other sides and the far shore of the bay; the meeting's balloons in the sunset ahead of the return leg; the airship and the television helicopter
  const horizon = c => { const { h, THREE, add, hsh, g } = c; for (let i = 0; i < 40; i++) { const ht = 90 + hsh(i) * hsh(i, 1) * 420, w = 40 + hsh(i, 2) * 50, k = i % 6; add('tourVille', [[44, 52, 60, 48, 66, 56][k], [150, 230, 120, 330, 180, 270][k], k], [-1500 - hsh(i, 3) * 800, -10, -620 + i * 36 + hsh(i, 4) * 40, 0, w / 55, ht / 200 + 0.3, w / 55, 0xffffff]); }
    const far = (R, H, base, wood, a0, a1, f, y) => { const n = 90, P = [], U = [], I = []; for (let k = 0; k <= n; k++) { const a = a0 + (a1 - a0) * k / n, e = Math.min(1, Math.min(k, n - k) / 8), t = (0.45 + 0.3 * Math.sin(a * f) + 0.17 * Math.sin(a * f * 2.7 + 1) + 0.08 * Math.sin(a * f * 7.1)) * H * e; P.push(780 + Math.cos(a) * R * 1.25, y, 100 + Math.sin(a) * R, 780 + Math.cos(a) * R * 1.25, y + 8 + t, 100 + Math.sin(a) * R); U.push(k * 0.8, 0, k * 0.8, 1); if (k < n) { const b = k * 2; I.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); } }
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); G.setIndex(I); G.computeVertexNormals(); h.scene.add(new THREE.Mesh(G, h.mat('coteCanal', { emis: 1, fog: false, side: THREE.DoubleSide }, base, wood))); };
    far(1750, 150, '#6a3a5e', '#5a3054', -2.55, 2.35, 5, -16); far(1500, 60, '#4a2a4c', '#3c2242', -2.4, 2.2, 9, -16);
    const Z = Object.fromEntries(Object.entries({ tint: 0xffffff, pale: 0xfff0dc, trunk: 0x7a5238, steel: 0x5a5060 }).map(([k, col]) => [k, h.mat('enduitCanal', { c: col, fog: false, side: THREE.DoubleSide })])), TB = [0xe83f8c, 0xffc04a, 0x2aa39a, 0x2f5cc8, 0xc8202e, 0xff7a3d, 0x7a4a9a], L = [];
    for (let k = 0; k < 17; k++) { const s = 1.7 + hsh(k, 5) * 1.1; L.push([-330 - hsh(k) * 420, 20 + hsh(k, 1) * 150, 120 + hsh(k, 2) * 560, hsh(k, 3) * 6, s, s, s, TB[k % 7]]); } L.push([330, 34, 128, 1, 1.1, 1.1, 1.1, 0xe83f8c], [1240, 40, 96, 2, 1.2, 1.2, 1.2, 0xffc04a], [890, 46, 130, 3, 1.1, 1.1, 1.1, 0x2aa39a]); // the last three, over the infield, are close enough to show their baskets
    insts(h, 'montgolfiere', Z, L, { tintMat: 'tint' });
    const fly = (label, tint) => { const G = new THREE.Group(); G.userData.dyn = 1; h.scene.add(G); c.bake([{ shape: label, l: [[0, 0, 0, 0, 1, 1, 1, tint]] }], G); return G; }, ship = fly('dirigeable', 0xe83f8c), heli = fly('helicoCanal', 0x2aa39a), rotor = new THREE.Group(); rotor.position.y = 3.4; heli.add(rotor); c.bake([{ shape: 'rotorCanal', l: [[0, 0, 0]] }], rotor); // dyn: they fly, outside the merge of the fixed scenery (game.js)
    h.pose('boxMesh', h.mat('written', GLOW, 128, 26, '#1a1420', '#ffc04a', 'SOLAR COLA', 20), ship, [2, 0, 0], 30, 6, 18.3);
    if (window.SOUND) SOUND.spots(h.M.id, [{ p: heli.position, sound: 'chopper', r: 330, vol: 0.45 }]);
    let hx = 0, hz = 0, set = false; // the helicopter follows the race from the infield side, 38 m up, always a little ahead of the car
    return (dt, now, car) => { const t = now * 0.00006; ship.position.set(760 + Math.cos(t) * 520, 125, 110 + Math.sin(t) * 260); ship.rotation.y = -t - Math.PI / 2; rotor.rotation.y = now * 0.03;
      if (!car) return; const s = c.at(car.idx + 75), x = s.x - s.tz * 34, z = s.z + s.tx * 34, k = set ? Math.min(1, dt * 0.9) : 1; hx += (x - hx) * k; hz += (z - hz) * k; set = true; heli.position.set(hx, s.y + 38 + Math.sin(now * 0.0007) * 2, hz); heli.rotation.set(0, Math.atan2(-s.tz, s.tx), -0.12, 'YXZ'); }; };

  return [pits, hospitality, parade, bank, garden, marina, fair, lock, sails, village, west, over, carParks, horizon];
})();
