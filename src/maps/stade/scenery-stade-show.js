// "stade", the show on the field: truck pit, crushed cars, robot, freestyle mounds, kop corner, band, crew and safety along the walls. Called by scenery-stade.js with its context.
// Everything stands outside the walls of the track and outside the open area (put refuses the rest), except what hangs high over the road (inflatable arches).
(function () {
  STADE.show = ({ h, MAT, many, ads, hAt, hsh, insideArea, CX, CZ, wide }) => {
    const { THREE, S, N, W } = h, { near, inst, edgePt } = PLACERS, D = THREE.DoubleSide, PI = Math.PI, batch = new Map(), flames = [], blots = [], out = [];
    // the ground beside the walls is a strip 9 m wide that goes from the road's level down to the terrain (scenery-stade.js): height at any point
    const yAt = (x, z) => { const s = S[near(h, x, z)], d = Math.hypot(s.x - x, s.z - z) - s.w, g = hAt(x, z); return d < wide && !s.rc ? Math.max(g, s.y - 0.1 + (g - s.y + 0.1) * Math.max(0, d) / wide) : g; };
    // put(shape, [settings], x, z, turn, { s: scale, r: radius kept off the road, y: above the ground, rz, rx: tilt, sh: [length, width] of its contact shadow, skin })
    const put = (shape, a, x, z, ry = 0, { s = 1, r = 2, y = 0, rz = 0, rx = 0, sh, skin } = {}) => { const q = S[near(h, x, z)]; if (Math.hypot(q.x - x, q.z - z) < q.w + r + 0.6 || insideArea(x, z, r + 0.6)) { out.push(shape + ' ' + Math.round(x) + ',' + Math.round(z)); return; }
      const Y = yAt(x, z) + y; if (sh) blots.push([x, yAt(x, z) + 0.06, z, ry, sh[0] * s, 1, sh[1] * s]);
      if (rz || rx || skin) { const g = new THREE.Group(); g.position.set(x, Y, z); g.rotation.set(rx, ry, rz, 'YZX'); g.scale.setScalar(s); h.scene.add(g); h.pose(shape, { ...MAT, ...skin }, g, [0, 0, 0], ...a); return; }
      const k = shape + JSON.stringify(a); if (!batch.has(k)) batch.set(k, [shape, a, []]); batch.get(k)[2].push([x, Y, z, ry, s]); };
    const by = (shape, a, i, sd, off, turn = 0, o) => { const s = S[(i + N) % N], [x, z] = edgePt(s, sd, s.w + off); put(shape, a, x, z, h.across(s) + turn, o); }; // beside the road, off metres beyond the wall; turn 0 = +X to the right of the car
    const RUST = [0x9a5a34, 0x5a7a9a, 0xc8a848, 0xa83a30, 0x4a7a4a, 0xb8b8b0, 0x7a5aa0], wreck = (x, z, ry, o = {}) => put('wreckStade', [hsh(x, z) < 0.5 ? 0 : 1, RUST[hsh(z, x) * 7 | 0]], x, z, ry, { r: 2.4, sh: [5, 2.4], ...o });
    const truck = (kind, tints, x, z, ry, o) => put('showTruckStade', [kind, tints], x, z, ry, { r: 3.4, sh: [6.8, 4.6], ...o }), crew = (pose, x, z, ry, c = 0xff8a1a, o) => put('crewStade', [pose, c], x, z, ry, { r: 0.6, sh: [0.9, 0.9], ...o });
    const tyres = (x, z, n = 6, c = 'jaune') => put('tyresStade', [n, c], x, z, hsh(x, z) * 3, { r: 0.6, s: 1.25 }), pile = (x, z, c) => { tyres(x, z, 7, c); tyres(x + 1.1, z + 0.3, 5, c === 'jaune' ? 'blanc' : 'jaune'); tyres(x + 0.4, z + 1.15, 3, c); };
    const flamer = (x, z, wd = 2.4, ht = 6) => { const n = out.length; put('flamerStade', [], x, z, 0, { r: 1, sh: [2.2, 2.2] }); if (out.length === n) flames.push([x, yAt(x, z) + 3.1, z, 0, wd, ht]); };
    const sides = [['MASTIFF', '#e8362a', '#f4f0e0'], ['TONNERRE', '#1c3fa8', '#ffc21a'], ['BRASERO', '#ffc21a', '#16161c'], ['TAUREAU', '#26262e', '#ff8a1a']].map(([t, a, b]) => h.mat('written', { emis: 0, c: 0xffffff }, 128, 34, a, b, t, 22)), PAINT = [0xe8362a, 0x1c3fa8, 0xffc21a, 0x26262e];
    const hauler = (k, x, z, ry) => put('haulerStade', [PAINT[k]], x, z, ry, { r: 7.5, sh: [15, 4], skin: { side: sides[k] } });

    // ---------- the truck pit, inside the first straight: the trucks in line, nose to the road, their haulers behind, the crews at work ----------
    const PIT = { s: 1.15 }; truck('mtDog', {}, 8, 27, PI / 2 + 0.75, PIT); truck('mtBull', {}, 24, 28, PI / 2 + 0.7, PIT); truck('mtPick', {}, 41, 27, PI / 2 + 0.8, PIT); truck('mtPick', { coque: 0x7a3ac8, orange: 0xffc21a, chassis: 0xffc21a }, 58, 28.5, PI / 2 + 0.6, PIT); truck('mtBull', { charbon: 0xb83a2a, rouge: 0x26262e }, 75, 27, PI / 2 + 0.75, PIT);
    hauler(0, 12, 42, 0.06); hauler(3, 36, 46, 0.02); hauler(2, 62, 43, 0.08); hauler(1, 92, 48, -0.05);
    [[14, 24, 1], [15.5, 30, 2.4], [31, 25, 0.6], [33, 32, 3], [48, 25, 1.2], [50, 26.4, 4], [65, 33, 2], [67, 24, 5]].forEach(([x, z, a], k) => crew(0, x, z, a, PAINT[k % 4]));
    for (const [x, z, n] of [[-3, 23, 3], [87, 23, 3]]) put('fenceStade', [n], x, z, 0.03, { r: 1 }); pile(32.5, 22.5, 'jaune'); pile(83, 24, 'rouge'); pile(-10, 24, 'jaune'); pile(1, 34, 'rouge');
    put('craneStade', [], 94, 25, 0.75, { r: 2.4, sh: [3, 2.4] }); crew(2, 90, 23, 1.4, 0x2a56c8);
    // ---------- the car crush, after the jump: two rows of wrecks, a truck climbing on them, the loader clearing up ----------
    for (let k = 0; k < 7; k++) { wreck(212 + k * 2.3, 26 + hsh(k, 1), PI / 2 + (hsh(k, 4) - 0.5) * 0.3); wreck(212 + k * 2.3, 33.5 + hsh(k, 2), PI / 2 + (hsh(k, 5) - 0.5) * 0.3); if (k % 3 === 1) wreck(212.5 + k * 2.3, 26.4, PI / 2 + 0.2, { y: 0.8, sh: undefined }); }
    truck('mtDog', { fauve: 0x7a7a8a, brun: 0x33333d, rouge: 0xffc21a }, 224, 30, PI - 0.12, { y: 0.95, rz: 0.17, sh: undefined }); put('loaderStade', [], 246, 27, 2.6, { r: 4, s: 1.15, sh: [8, 3.4] }); crew(1, 206, 24, 1.2); crew(1, 236, 23, 1.8);
    for (const [x, z, v, s, a] of [[262, 46, 0, 1.3, 0.4], [283, 40, 1, 1.1, 2.1], [240, 58, 1, 1.6, 1], [198, 56, 0, 1.4, 2.6], [306, 60, 0, 1.6, 1.2], [160, 48, 1, 1.5, 0.2], [128, 40, 0, 1.2, 1.9], [118, 74, 1, 1.7, 0.8], [270, 74, 1, 1.8, 0.1]]) put('moundStade', [v], x, z, a, { s, r: 5 * s });
    truck('mtPick', { coque: 0xff8a1a, orange: 0xfff0a0 }, 162, 31, -2.5, { s: 1.15, sh: [6.8, 4.6] }); flamer(200, 24); flamer(256, 22); pile(192, 24, 'jaune'); pile(290, 24, 'rouge'); put('fenceStade', [5], 180, 26, 0, { r: 1 }); put('fenceStade', [4], 270, 25, 0.05, { r: 1 });
    // ---------- outside of the second bend and the west field: the mascot blown up 12 m high, foam hands, trucks facing the bend, haulers, the fire ring ----------
    put('mascotStade', [6.4], -6, 160, 0.05, { r: 6, sh: [11, 9] }); put('handStade', [9, 0xffd02a], 2, 118, 0.3, { r: 4, sh: [3, 5] }); put('handStade', [9, 0xe8362a], 4, 206, -0.4, { r: 4, sh: [3, 5] });
    truck('mtBull', { charbon: 0x4a6ac8, rouge: 0xf4f0e6 }, 14, 138, 0.25); truck('mtDog', {}, 14, 181, -0.2); for (const z of [146, 160, 174]) put('fenceStade', [3], 25, z, PI / 2, { r: 1 }); crew(1, 24, 152, 0); crew(2, 25, 168, 0.3, 0x2a56c8); crew(2, 25, 132, 0.4, 0xf4f0e6); pile(27, 186, 'jaune'); pile(26, 126, 'rouge');
    hauler(1, -52, 62, 0.5); hauler(0, -30, 78, 0.45); hauler(3, -40, 240, -0.5); for (let k = 0; k < 8; k++) { const a = k * PI / 4; flamer(-92 + Math.cos(a) * 15, 150 + Math.sin(a) * 15, 3, 9); } put('moundStade', [0], -92, 150, 0, { s: 1.9, r: 9 }); truck('mtPick', {}, -92, 150, 0.2, { y: 3.3, rz: 0.1, sh: undefined });
    for (const [x, z, s] of [[-60, 110, 1.8], [-120, 210, 2], [-70, 200, 1.6], [-130, 90, 2], [-20, 250, 1.8], [-90, 270, 1.8]]) put('moundStade', [x & 1], x, z, x, { s, r: 5 * s });
    // ---------- the north field: the robot eating cars, wrecks at its feet, the freestyle mounds ----------
    const rx = 128, rz = 262, ra = -0.75, rs = 1.3; put('robotStade', [], rx, rz, ra, { s: rs, r: 9, sh: [11, 8] }); { const c = Math.cos(ra), s = -Math.sin(ra); flames.push([rx + c * 7.4 * rs, yAt(rx, rz) + 10.9 * rs, rz + s * 7.4 * rs, 0, 3, 6, -1]); } // it breathes fire, -1: leaning forward
    for (const [x, z, a] of [[140, 280, 0.4], [146, 276, 1.6], [118, 282, 2.6], [108, 268, 0.9], [150, 258, 2.2], [122, 240, 0.2], [136, 242, 1.2]]) wreck(x, z, a); for (const [x, z] of [[104, 288], [156, 286], [100, 238], [152, 236]]) flamer(x, z, 2.6, 7); for (const x of [112, 128, 144]) put('fenceStade', [5], x, 294, 0, { r: 1 });
    // a pyramid of wrecks 4, 3, 2 and 1 high
    for (let r = 0; r < 4; r++) for (let k = 0; k < 4 - r; k++) wreck(54 + (k + r / 2) * 4.6, 268 + (r & 1) * 0.5, (hsh(k, r) - 0.5) * 0.2, { y: r * 1.0, sh: r ? undefined : [5, 2.4] });
    put('loaderStade', [], 82, 278, 2.8, { r: 4, s: 1.15, sh: [8, 3.4] }); pile(40, 290, 'jaune'); pile(88, 292, 'rouge'); truck('mtBull', {}, 20, 285, -1.2); crew(0, 28, 290, 0.4); crew(1, 36, 296, 0);
    for (const [x, z, v, s, a] of [[214, 262, 0, 2, 0.3], [246, 272, 1, 1.7, 1.4], [272, 252, 0, 1.6, 2.4], [186, 276, 1, 1.5, 0.6], [300, 262, 1, 1.5, 0.2], [192, 240, 0, 1.3, 1.1], [70, 240, 1, 1.5, 0.5], [16, 250, 0, 1.7, 1]]) put('moundStade', [v], x, z, a, { s, r: 5 * s });
    truck('mtPick', { coque: 0xe8362a, orange: 0xffc21a }, 214, 262, -0.35, { y: 3.1, rz: 0.3, sh: undefined }); truck('mtDog', {}, 262, 288, -1.0); crew(2, 250, 298, 1.2, 0x2a56c8); crew(1, 232, 299, 0.4); put('craneStade', [], 176, 294, -0.6, { r: 2.4, sh: [3, 2.4] }); pile(200, 292, 'jaune'); pile(284, 290, 'rouge'); put('fenceStade', [5], 218, 297, 0, { r: 1 });
    // ---------- east of the stage: the winner's corner, trophy between two foam hands ----------
    put('trophyStade', [], 262, 164, 0, { s: 2.6, r: 3, sh: [3, 3] }); put('handStade', [6, 0x2a56c8], 252, 172, 2.6, { r: 3, sh: [3, 5] }); put('handStade', [6, 0x2ab84a], 252, 154, -2.6, { r: 3, sh: [3, 5] }); truck('mtBull', { charbon: 0xc8c8d0 }, 284, 184, 1.1); truck('mtPick', { coque: 0x2a56c8 }, 292, 146, -0.9); hauler(2, 312, 166, PI / 2); pile(240, 190, 'jaune'); pile(306, 138, 'rouge'); for (const [x, z, v] of [[236, 142, 0], [326, 184, 1], [330, 144, 0]]) put('moundStade', [v], x, z, x, { s: 1.2, r: 6 });
    crew(1, 262, 193, 0.4); crew(2, 240, 194, 0.8, 0xf4f0e6); put('fenceStade', [4], 285, 197, 0, { r: 1 });

    // close to the inner walls where the road turns round the field: a truck with its crew and a few wrecks at each spot the car faces
    truck('mtDog', {}, 306, 92, -1.9, PIT); crew(0, 299, 94, -1); for (let k = 0; k < 5; k++) wreck(262 + k * 6.5, 97 - k * 0.6 + hsh(k, 7), 0.3 + hsh(k, 8) * 0.4); pile(316, 90, 'jaune'); flamer(256, 90);
    truck('mtBull', { charbon: 0xe8362a, rouge: 0xf4f0e6 }, 100, 92, -1.2, PIT); crew(0, 93, 96, -1.6); crew(2, 108, 98, -1.4, 0x2a56c8); for (let k = 0; k < 4; k++) wreck(60 + k * 6, 98 + hsh(k, 9) * 2, 0.1 + hsh(k, 3) * 0.4); pile(118, 97, 'rouge'); put('fenceStade', [4], 82, 103, -0.2, { r: 1 });
    truck('mtPick', { coque: 0xf4f0e6, orange: 0xe8362a }, 96, 231, 1.2, PIT); crew(1, 104, 226, 1.2); pile(86, 227, 'jaune'); truck('mtPick', { coque: 0x2ab8c8 }, -24, 288, -1.1, PIT); for (let k = 0; k < 4; k++) wreck(-50 + k * 6, 298 - k * 0.5, 0.2 + hsh(k, 6) * 0.4); pile(-12, 294, 'rouge');
    truck('mtDog', { fauve: 0x8a8a96, brun: 0x3a3a44 }, -62, 30, 1.3, PIT); crew(0, -54, 28, 0.6); for (let k = 0; k < 4; k++) wreck(-46 + k * 6, 27 + hsh(k, 2), 0.2 + hsh(k, 1) * 0.4); pile(-70, 27, 'jaune');

    // ---------- along the outer walls (left of the car): marshals' posts, photographers, flame throwers, rescue, wrecks set out as in a scrapyard. In groups, each stretch its own ----------
    const L = -1, post = (i, c) => { by('postStade', [c], i, L, 4.4, PI / 2, { r: 1.6, sh: [3, 3] }); by('crewStade', [1, 0xff8a1a], i, L, 4.4, 0, { r: 0.6, y: 1.7 }); };
    const photo = (i, n = 3) => { for (let k = 0; k < n; k++) by('crewStade', [k === 1 ? 0 : 2, [0x2a56c8, 0xf4f0e6, 0xe8362a][k]], i + k, L, 2.1 + hsh(i, k), -0.2 + hsh(k, i) * 0.6, { r: 0.6, sh: [0.9, 0.9] }); };
    for (const [i, c] of [[1086, 'jaune'], [52, 'orange'], [132, 'jaune'], [660, 'orange'], [748, 'jaune']]) post(i, c); for (const i of [4, 30, 92, 646, 706, 764]) photo(i);
    by('rescueStade', [], 16, L, 6.5, PI / 2 + 0.2, { r: 3, sh: [6, 2.6] }); by('rescueStade', [], 720, L, 6.5, PI / 2 - 0.15, { r: 3, sh: [6, 2.6] });
    for (const [i0, n] of [[62, 5], [104, 4], [672, 5], [786, 4]]) for (let k = 0; k < n; k++) by('wreckStade', [k & 1, RUST[(k * 3 + i0) % 7]], i0 + k * 1.5 | 0, L, 6 + (k % 2) * 0.5, 0.25 + hsh(k, i0) * 0.2, { r: 2.4, sh: [5, 2.4] });
    for (const i of [1078, 38, 82, 122, 654, 698, 736, 776]) by('tyresStade', [6, 'jaune'], i, L, 2.4, 0, { r: 0.6, s: 1.3 }), by('tyresStade', [4, 'rouge'], i + 1, L, 2.6, 0, { r: 0.6, s: 1.3 });
    by('mascotStade', [1.1], 96, L, 4, 0.3, { r: 1, sh: [1.2, 1.2] }); by('mascotStade', [1.1], 756, L, 4, 0.3, { r: 1, sh: [1.2, 1.2] }); by('handStade', [3.4, 0xffd02a], 110, L, 8, 0.4, { r: 1.6, sh: [1.4, 2] }); by('craneStade', [], 24, L, 4.5, 1.2, { r: 2.4, sh: [3, 2.4] }); by('craneStade', [], 730, L, 4.5, 1.3, { r: 2.4, sh: [3, 2.4] });
    for (const i of [10, 44, 74, 640, 690, 742, 800]) by('fenceStade', [4], i, L, 9.5, PI / 2, { r: 1 });
    // ground hoardings behind the inner wall, in groups of two to four with a gap or a tyre pile, set a little askew; nothing where the trucks are parked right behind
    [[1062, 3], [12, 2], [48, 4], [92, 3], [118, 4], [136, 2], [262, 3], [486, 4], [512, 3], [646, 4], [676, 2], [712, 3], [752, 4], [784, 2]].forEach(([i0, n], g) => { for (let k = 0; k < n; k++) { const s = S[(i0 + k * 4) % N], [x, z] = edgePt(s, 1, s.w + 3 + (hsh(g, k) - 0.5) * 0.7);
      put('hoardStade', [], x, z, h.across(s) - PI / 2 + (hsh(k, g) - 0.5) * 0.14, { r: 1.2, skin: { poster: ads[(g + (k >> 1)) % 4] } }); } by('tyresStade', [5, g & 1 ? 'rouge' : 'jaune'], i0 + n * 4, 1, 2.6, 0, { r: 0.6, s: 1.3 }); });
    // the inside of the return bend and the exit of the curve, which were bare earth: wrecks lined up, tyres, a crew at work, a truck; low things only on the inside of a bend, the road stays in sight over them
    for (const [i0, sd, n, off] of [[352, 1, 4, 5], [384, L, 5, 6], [402, L, 4, 7.5], [1040, 1, 4, 6], [1052, 1, 3, 11]]) for (let k = 0; k < n; k++) by('wreckStade', [k & 1, RUST[(k * 2 + i0) % 7]], i0 + k * 1.5 | 0, sd, off + (k % 2) * 0.6, 0.3 + hsh(k, i0) * 0.4, { r: 2.4, sh: [5, 2.4] });
    for (const [i, sd, off, c] of [[348, 1, 3.8, 'jaune'], [374, 1, 3, 'rouge'], [378, L, 3, 'rouge'], [396, L, 3, 'jaune'], [414, L, 3.2, 'rouge'], [1036, 1, 3, 'jaune'], [1048, 1, 3, 'rouge'], [1058, 1, 3, 'jaune']]) { by('tyresStade', [6, c], i, sd, off, 0, { r: 0.6, s: 1.3 }); by('tyresStade', [4, c === 'jaune' ? 'blanc' : 'jaune'], i + 1, sd, off + 0.5, 0, { r: 0.6, s: 1.3 }); }
    for (const [i, sd, off, c] of [[381, L, 9, 0xff8a1a], [392, L, 4.5, 0x2a56c8], [399, L, 11, 0xf4f0e6], [1044, 1, 9.5, 0xff8a1a], [1050, 1, 8, 0xf4f0e6]]) by('crewStade', [i & 1, c], i, sd, off, hsh(i, 2) * 3, { r: 0.6, sh: [0.9, 0.9] });
    for (const [i0, n] of [[356, 3], [1028, 2], [1044, 1]]) for (let k = 0; k < n; k++) { const s = S[(i0 + k * 4) % N], [x, z] = edgePt(s, 1, s.w + 3); put('hoardStade', [], x, z, h.across(s) - PI / 2, { r: 1.2, skin: { poster: ads[(i0 + k) % 4] } }); }
    for (const [i, sd, off, v, s] of [[390, L, 17, 0, 1.2], [408, L, 16, 1, 1.1], [1036, 1, 20, 1, 1.3], [1056, 1, 24, 0, 1.4]]) by('moundStade', [v], i, sd, off, i, { s, r: 5 * s });
    // gates of the trucks under the stands, a truck coming out of one of them
    const signG = h.mat('written', { emis: 1 }, 160, 24, '#16161c', '#ffc21a', 'ENTREE DES MONSTRES', 13);
    for (const [x, z, r] of [[182, -34, PI], [18, 354, 0]]) { const g = new THREE.Group(); g.position.set(x, hAt(x, z) - 0.05, z); g.rotation.y = r; h.scene.add(g); h.pose('gateStade', { ...MAT, sign: signG }, g); } truck('mtBull', { charbon: 0xd8a020, rouge: 0x26262e }, 18, 345, PI / 2 - 0.25);

    // ---------- over the road: two inflatable arches, 9 m clear, their feet outside the walls ----------
    for (const [i, c0, c1, t, a, b] of [[146, 'jaune', 'noir', 'GRAND VACARME', '#e8362a', '#f4f0e0'], [446, 'rouge', 'blanc', 'PLEIN LES OREILLES', '#16161c', '#ffc21a'], [640, 'bleu', 'jaune', 'TOUT CASSER', '#ffc21a', '#16161c']]) { const s = S[i], g = new THREE.Group(), wd = s.w * 2 + 5; g.position.set(s.x, s.y - 0.4, s.z); g.rotation.y = h.across(s); h.scene.add(g); h.pose('inflatedStade', MAT, g, [0, 0, 0], wd, 9.4, c0, c1);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(wd * 0.62, 2), h.mat('written', { emis: 1 }, 160, 24, a, b, t, 16)); m.position.set(0, 10.9, 1.5); g.add(m); }
    // the band on the stage, 4.5 m up, playing to the first straight and to the return
    { const y = 4.5 + 0.03, g = new THREE.Group(); g.position.set(CX, 0, CZ); h.scene.add(g); h.pose('rigStade', MAT, g); const add = (shape, a, x, yy, z, ry) => { const b = new THREE.Group(); b.position.set(x, yy, z); b.rotation.y = ry; b.scale.setScalar(1.15); g.add(b); h.pose(shape, MAT, b, [0, 0, 0], ...a); };
      add('drumsStade', [], 34.5, 5.25, 0, PI / 2); add('crewStade', [4, 0xe8362a], 29.5, y, 1.7, -PI / 2); add('crewStade', [3, 0x26262e], 25.5, y, 1.5, -PI / 2 + 0.3); add('crewStade', [3, 0xffc21a], 42.5, y, 1.5, -PI / 2 - 0.3); add('crewStade', [4, 0xf4f0e6], 39.5, y, -1.7, PI / 2); add('crewStade', [3, 0x2a56c8], 20.5, y, -1.6, PI / 2); add('mascotStade', [1.2], 15.5, y, 0.4, -PI / 2); }

    for (const [shape, a, l] of batch.values()) many(shape, a, l);
    const gb = new THREE.PlaneGeometry(1, 1); gb.rotateX(-PI / 2); inst(h, gb, h.mat('contactStade', { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), blots);
    if (out.length) console.info('stade: ' + out.length + ' pieces refused, too close to the road: ' + out.join(' | '));
    return { flames };
  };
})();
