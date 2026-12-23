// "stade", the hall: stands, spectators, roof, floodlights, loudspeakers. Called by scenery-stade.js with its context (hall, tools, materials).
(function () {
  const KOP = 0, RED = 1, BLUE = 2, GREEN = 3, ALL = 4, TINT = [0xffc21a, 0xe8362a, 0x2a56c8, 0x2ab84a, 0xff8a1a], SHIRTS = [[0xffc21a, 0x26262e, 0xffd84a], [0xe8362a, 0xf4f0e6, 0xf04a3a], [0x2a56c8, 0xf4f0e6, 0x5ab4e0], [0x2ab84a, 0xf4f0e6, 0x3ac85a], [0xff8a1a, 0x7a4aa8, 0xf4f0e6]];
  STADE.hall = ({ h, MAT, many, lapRun, HT, X0, X1, Z0, Z1, cx, cz, hAt, hsh }) => {
    const { THREE, S, N } = h, { near, inst, boxMesh, GLOW } = PLACERS, D = THREE.DoubleSide, sharp = m => { m.map.anisotropy = 8; return m; };
    const nearRoad = (x, z) => { const s = S[near(h, x, z)]; return Math.hypot(s.x - x, s.z - z) - s.w; };
    // the sectors: main stand to the south (kop at the start line, red, blue), green to the east, all colours, red and kop to the north, blue and green in the west curve
    const sector = (x, z) => z < Z0 + 20 ? (x < 20 ? KOP : x < 170 ? RED : BLUE) : z > Z1 - 20 ? (x > 230 ? ALL : x > 80 ? KOP : RED) : x > X1 ? GREEN : z < cz - 60 ? GREEN : z < cz + 70 ? BLUE : ALL;
    // one stand module every 14 m; in the arcs it widens to close the fan up to the back wall
    const grad = [], info = [], groups = new Map(), fans = Array.from({ length: 12 }, () => []); let nM = 0;
    for (const [len, R, f] of lapRun) { const n = Math.round(len / 14), stepSec = len / n;
      for (let k = 0; k < n; k++) { const [x, z, nx, nz] = f((k + 0.5) * stepSec), p = [x, Math.min(hAt(x, z), 0) - 0.6, z, Math.atan2(nx, nz), stepSec / 14 * (R ? (R + 54) / R : 1) + 0.02, 1, 1]; grad.push(p);
        const sec = sector(x, z), close = nearRoad(x, z) < 40 && !S[near(h, x, z)].rc, press = !R && (z < cz ? x > 110 && x < 152 : x > 190 && x < 232), kind = press ? 2 : nM % 3 === 1 ? 1 : 0; info.push({ sec, kind, R }); nM++;
        const key = [kind, close ? 1 : 0, sec, nM % 2].join(); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(p);
        if (close) for (const row of [0, 1]) for (let i = 0; i < 13; i++) { const q = hsh(nM * 17 + i, row + 3); if (q < (row ? 0.78 : 0.06)) continue; // the front rows, modelled: the first one full, a few in the second
          const lx = (-5.2 + i * 0.97) * p[4], lz = 2.45 + row, c = Math.cos(p[3]), s = Math.sin(p[3]), pose = [0, 0, 1, 1, 2, 3][hsh(i + row * 20, nM) * 6 | 0], sh = hsh(nM, i * 3 + row) * 3 | 0;
          fans[pose * 3 + sh].push([p[0] + lx * c + lz * s, p[1] + 4 + row * 15 / 26, p[2] - lx * s + lz * c, p[3] + Math.PI / 2 + (hsh(i, nM * 3) - 0.5) * 0.7, 1.06 + hsh(i, nM) * 0.1, 0, 0, sec]); } } }
    const rowsM = SHIRTS.map((_, k) => sharp(h.mat('rowsStade', { alphaTest: 0.38, vertexColors: true }, k))), seatsM = ['#e0a818', '#c83028', '#2a4aa8', '#2a9a42', '#5a4a78'].map(c => sharp(h.mat('seatsStade', { vertexColors: true }, c)));
    const stairs = h.mat('steps', { vertexColors: true }), clad = h.mat('claddingStade', { vertexColors: true }), gallery = h.mat('galleryStade', { ...GLOW }), vipBox = h.mat('vipBoxes', { ...GLOW }), banners = [0, 1, 2, 3, 4].map(k => sharp(h.mat('bannerStade', GLOW, k)));
    for (const [key, list] of groups) { const [kind, close, sec, odd] = key.split(',').map(Number);
      many('bleacherStade', [kind, close ? 1 : 0, TINT[sec], sec * 7 + odd * 3 + 1], list, { paintS: MAT.paintS, glowS: MAT.lamps, rows: rowsM[sec], seats: seatsM[sec], stairs, clad, gallery, vipBox, streamer: banners[(sec + odd * 2) % 5], banner2: banners[(sec + 1 + odd) % 5] }); }
    fans.forEach((l, k) => { for (let sec = 0; sec < 5; sec++) { const L = l.filter(p => p[7] === sec).map(p => p.slice(0, 5)); if (L.length) many('fanStade', [k / 3 | 0, SHIRTS[sec][k % 3], { drapeau: TINT[sec], mousse: 0xffd02a }], L); } });
    // the giant cloths on the upper tier: the mastiff over the start line, the bull over the back straight. A flat sheet laid just above the heads of straight modules
    const cloth = (x, z, r, k) => { const g = new THREE.PlaneGeometry(68, 23), m = new THREE.Mesh(g, h.mat('tifoStade', { ...GLOW, side: D, c: 0xd8d8d8 }, k)); m.rotation.order = 'YXZ'; m.rotation.set(-(Math.PI / 2 - Math.atan2(18, 22)), r + Math.PI, 0); const d = 40.2; m.position.set(x + Math.sin(r) * d, 34, z + Math.cos(r) * d); h.scene.add(m); };
    cloth(-28, Z0, Math.PI, 0); cloth(62, Z1, 0, 1);
    // champions' pennants on the back wall, one module in two, none behind the press; sector letters between them
    { const drapes = Array.from({ length: 5 }, () => []); grad.forEach((p, k) => { if (k % 2 || info[k].kind === 2) return; const c = Math.cos(p[3]), s = Math.sin(p[3]); drapes[(info[k].sec + (k % 4 ? 2 : 0)) % 5].push([p[0] + 51.2 * s, p[1], p[2] + 51.2 * c, p[3], 1]); });
      drapes.forEach((l, k) => many('drapeStade', [TINT[k], k === 0 ? 0x22222c : 0xf4f0e6], l)); }

    // ---------- the roof ----------
    const RW = (Z1 - Z0) / 2, RE = 90, W = X1 + RE - X0 + RW + 120, L = Z1 - Z0 + 120, roofM = h.mat('deckStade', { emis: 1 }); boxMesh(h, roofM, W, 1, L, cx, HT + 0.5, cz);
    const xs = []; for (let x = -240; x <= 390; x += 63) xs.push(x);
    many('trussStade', [L, 13, 0], xs.filter((x, i) => i % 2 === 0).map(x => [x, HT - 3.4, cz, 0, 1])); many('trussStade', [L, 13, 1], xs.filter((x, i) => i % 2).map(x => [x, HT - 3.4, cz, 0, 1]));
    many('trussStade', [W, 14, 0], [cz - 128, cz, cz + 128].map(z => [cx, HT - 5, z, Math.PI / 2, 0.8, 0.8, 1])); // the long ones, across them
    // floodlight rails under the trusses, uneven: they thin out in the middle of the hall; a light shaft and its pool under some of them, never over the track
    const spots = [[], []], shafts = [], pools = []; xs.forEach((x, i) => { for (let j = 0; j < 9; j++) { const z = Z0 + 14 + j * 45 + (i % 2) * 20, q = hsh(i, j); if (z > Z1 + 10 || q < 0.12) continue; spots[q > 0.6 ? 1 : 0].push([x, HT - 7, z, q < 0.3 ? 0.3 : 0, 1]); 
      if (q > 0.35 && nearRoad(x, z) > 9 && z > Z0 + 20 && z < Z1 - 20) { shafts.push([x, HT - 9, z, 0, 1]); pools.push([x, hAt(x, z) + 0.25, z, 0, 8.5, 1, 8.5]); } } });
    many('spotsStade', [4], spots[0]); many('spotsStade', [7], spots[1]);
    const AD = { emis: 1, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }, gc = new THREE.CylinderGeometry(1, 8, HT - 9, 9, 1, true); gc.translate(0, -(HT - 9) / 2, 0);
    const shaftM = h.mat('shaftStade', AD), poolM = h.mat('poolStade', { ...AD, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), gp = new THREE.PlaneGeometry(2, 2); gp.rotateX(-Math.PI / 2); inst(h, gc, shaftM, shafts); inst(h, gp, poolM, pools);
    // loudspeakers in line arrays, a ring of ten above the edge of the field, turned to the stands; ventilation ducts under the deck
    many('arrayStade', [13], [[-20, 12, Math.PI], [90, 12, Math.PI], [215, 12, Math.PI], [330, 40, 2.4], [372, 160, Math.PI / 2], [330, 285, 0.7], [215, 300, 0], [90, 300, 0], [-40, 296, 0], [-170, 160, -Math.PI / 2]].map(([x, z, r]) => [x, HT - 20, z, r, 1.25]));
    { const g = new THREE.CylinderGeometry(1.7, 1.7, W * 0.86, 9); g.rotateZ(Math.PI / 2); const duct = h.mat('paintStade', { c: 0x8a92a8, rep: [6, 30] }); for (const z of [cz - 72, cz + 72]) { const m = new THREE.Mesh(g, duct); m.position.set(cx, HT - 2.4, z); h.scene.add(m); } }
    return { grad, rowsM, roofM, shaftM, poolM, info };
  };
})();
