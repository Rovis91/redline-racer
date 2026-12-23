// Shapes specific to "piliers", family "tourist park" (round 4): completes the shapes.js catalogue. Metres, origin on the ground, Y up. Assemblies (lists of boxes [zone, w, h, d, x, y of the centre, z, rotation]) except the roof;
// zones are names of the map's shared materials (MAT in scenery-piliers.js). A building looks toward -X (its front, the road when it is placed beside it) and its length runs along Z; bases go 3 m into the ground, for a slope.
// The tiled roofs are separate (toitTemplePiliers), posed by the helpers of scenery-piliers-tourisme.js. See docs/proposals/sky-pillars/AMBIANCE-V2.html, "The tourist layer": Hunan mountain architecture, not Japanese.
(function () {
  const pair = f => [-1, 1].map(f), row = (n, f) => Array.from({ length: n }, (_, k) => f(n > 1 ? k / (n - 1) * 2 - 1 : 0, k));
  Object.assign(SHAPES, {
    // a tiled hip roof w × d (long axis X), ht high, origin at the level of the eaves; a model { tile, wood, stone }: concave slopes that steepen toward the ridge, the four corners swept up by `lift`, a thick eave with its red-brown soffit,
    // a pale ridge with raised ends when w > d (a finial when square)
    toitTemplePiliers: (w = 12, d = 8, ht = 3, lift = 1) => { const a = w / 2, b = d / 2, r = Math.max(0, a - b), Z = { tile: [], wood: [], stone: [] }, R = 3, U = [-1, -0.6, 0, 0.6, 1];
      const at = (sd, u, t, e = 0) => { const k = 1 - t, A = r + (a - r) * k, B = b * k, y = ht * (0.45 * t + 0.55 * t * t) + lift * Math.abs(u) ** 3 * k ** 3 - e, c = u * (sd & 1 ? B : A), o = (sd & 1 ? A : B) * (1 - 0.05 * (1 - u * u) * k); return sd === 0 ? [c, y, o] : sd === 1 ? [o, y, -c] : sd === 2 ? [-c, y, -o] : [-o, y, c]; };
      const quad = (z, p, q, s, v, c) => { for (const x of [p, q, s, p, s, v]) Z[z].push([...x, c]); };
      for (let sd = 0; sd < 4; sd++) for (let i = 0; i < 4; i++) { const u0 = U[i], u1 = U[i + 1]; for (let k = 0; k < R; k++) quad('tile', at(sd, u0, k / R), at(sd, u1, k / R), at(sd, u1, (k + 1) / R), at(sd, u0, (k + 1) / R), 0.86 + 0.1 * k);
        quad('wood', at(sd, u0, 0, 0.3), at(sd, u1, 0, 0.3), at(sd, u1, 0), at(sd, u0, 0), 1.1); const q = [at(sd, u0, 0, 0.3), at(sd, u1, 0, 0.3)]; quad('wood', q[0], q[1], ...[q[1], q[0]].map(p => [p[0] * 0.6, 0.1, p[2] * 0.6]), 0.55); }
      const bar = (z, x0, x1, y0, y1, e) => { for (const s of [-1, 1]) { quad(z, [x0, y0, s * e], [x1, y0, s * e], [x1, y1, s * e], [x0, y1, s * e], 1); quad(z, [s > 0 ? x1 : x0, y0, -e], [s > 0 ? x1 : x0, y0, e], [s > 0 ? x1 : x0, y1, e], [s > 0 ? x1 : x0, y1, -e], 0.9); } quad(z, [x0, y1, -e], [x1, y1, -e], [x1, y1, e], [x0, y1, e], 1.1); };
      if (r > 0.6) { bar('stone', -r - 0.3, r + 0.3, ht - 0.15, ht + 0.35, 0.18); for (const s of [-1, 1]) bar('stone', s * r - 0.45, s * r + 0.45, ht + 0.2, ht + 0.95, 0.2); } else bar('stone', -0.28, 0.28, ht - 0.3, ht + 0.8, 0.28);
      return Object.fromEntries(Object.entries(Z).map(([z, L]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(L.flatMap(p => p.slice(0, 3)), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(L.flatMap(p => [p[3], p[3], p[3]]), 3)); g.computeVertexNormals();
        const N = g.attributes.normal.array; g.setAttribute('uv', new THREE.Float32BufferAttribute(L.flatMap((p, i) => [(Math.abs(N[i * 3]) > Math.abs(N[i * 3 + 2]) ? p[2] : p[0]) / 2, Math.hypot(p[1], Math.abs(N[i * 3]) > Math.abs(N[i * 3 + 2]) ? p[0] : p[2]) / 2]), 2)); return [z, g]; })); },
    // a hall without its roof, L long and D deep: a stone base 0.8 m high with a step (base = 1), plaster or lacquer walls, a recessed front with a dark door and two lattice windows behind a row of red columns, a ring of beams
    hallePiliers: (L = 20, D = 10, ht = 5, base = 1, wall = 'white') => { const y = base ? 0.8 : 0, n = Math.max(2, Math.round(L / 3.6) + 1);
      return [...(base ? [['stone', D + 2.4, 4, L + 2.4, 0, -1.2, 0], ['stone', 1.4, 0.4, L * 0.45, -D / 2 - 1.9, 0.2, 0]] : []),
        [wall, 0.4, ht, L - 1, D / 2 - 0.6, y + ht / 2, 0], ...pair(sd => [wall, D - 1.2, ht, 0.4, 0, y + ht / 2, sd * (L / 2 - 0.5)]), [wall, 0.4, ht, L - 1, -D / 2 + 1.9, y + ht / 2, 0],
        ['dark', 0.2, ht * 0.72, Math.min(3, L * 0.22), -D / 2 + 1.7, y + ht * 0.36, 0], ...pair(sd => ['red', 0.15, ht * 0.42, L * 0.2, -D / 2 + 1.72, y + ht * 0.55, sd * L * 0.3]),
        ...row(n, t => ['red', 0.55, ht, 0.55, -D / 2 + 0.4, y + ht / 2, t * (L / 2 - 0.4)]),
        ...pair(sd => [['red', D + 0.4, 0.6, 0.5, 0, y + ht + 0.3, sd * (L / 2 - 0.3)], ['red', 0.5, 0.6, L + 0.2, sd * (D / 2 - 0.3), y + ht + 0.3, 0]]).flat()]; },
    // a pagoda without its roofs: n storeys sh high on a stone base, each 12 % narrower than the one below, white with red corner posts, a dark opening on each face, a balcony; a brass finial. The roof of storey k sits at 1 + (k + 1) sh
    pagodePiliers: (w = 7, n = 7, sh = 3.4) => { const o = [['stone', w + 3, 4, w + 3, 0, -1, 0]]; let top = 1;
      for (let k = 0; k < n; k++) { const a = w * 0.88 ** k, y = 1 + k * sh; o.push(['white', a, sh, a, 0, y + sh / 2, 0], ...pair(sx => pair(sz => ['red', 0.4, sh, 0.4, sx * a / 2, y + sh / 2, sz * a / 2])).flat(),
        ['dark', a + 0.1, sh * 0.45, a * 0.28, 0, y + sh * 0.4, 0], ['dark', a * 0.28, sh * 0.45, a + 0.1, 0, y + sh * 0.4, 0]); if (k) o.push(['red', a + 1.5, 0.2, a + 1.5, 0, y + 0.1, 0]); top = y + sh; }
      return [...o, ['brass', 0.5, sh * 1.3, 0.5, 0, top + sh * 0.9, 0], ['brass', 1.3, 0.35, 1.3, 0, top + sh * 0.75, 0], ['brass', 0.9, 0.3, 0.9, 0, top + sh * 1.1, 0]]; },
    // the park gate in the road frame (X across, origin on the axis): a paifang of four red columns on stone plinths, the two inner ones `span` apart (outside the parapets), beams ht above the roadway,
    // a dark name board with brass characters, a lower bay each side. Its three roofs are posed by the scenery
    paifangPiliers: (span = 21, ht = 9) => [...pair(sd => [['stone', 1.8, 2.2, 1.8, sd * span / 2, 0.6, 0], ['red', 1, ht + 2.6, 1, sd * span / 2, (ht + 2.6) / 2, 0], ['stone', 1.5, 1.8, 1.5, sd * (span / 2 + 5.5), 0.5, 0], ['red', 0.8, ht - 0.6, 0.8, sd * (span / 2 + 5.5), (ht - 0.6) / 2, 0],
      ['red', 5.5, 0.9, 0.7, sd * (span / 2 + 2.75), ht - 2.2, 0], ['wood', 5.5, 0.5, 0.5, sd * (span / 2 + 2.75), ht - 3.4, 0]]).flat(),
      ['red', span + 1, 1.1, 0.8, 0, ht + 0.1, 0], ['wood', span + 1, 0.7, 0.6, 0, ht + 2.2, 0], ['dark', 6.4, 1.5, 0.5, 0, ht + 1.25, 0], ['brass', 4.6, 0.8, 0.62, 0, ht + 1.25, 0], ...row(5, t => ['brass', 0.5, 0.5, 0.9, t * span * 0.36, ht + 0.1, 0])],
    // a village house without its roof: dark planks below, plaster above, corner posts, a door, windows, a lantern by the door; on a stone plinth, or on `stilts` metres of posts with a balcony (the stilt house of the valley)
    maisonPiliers: (L = 9, D = 6, ht = 3.4, stilts = 0) => { const y = stilts ? stilts + 0.15 : 0.7;
      return [...(stilts ? [...pair(sx => row(3, t => ['plank', 0.4, stilts + 3, 0.4, sx * (D / 2 - 0.2), (stilts - 3) / 2, t * (L / 2 - 0.2)])).flat(), ['plank', D + 1.8, 0.3, L + 0.4, -0.7, stilts, 0], ['plank', 0.12, 0.9, L + 0.4, -D / 2 - 1.5, stilts + 0.6, 0], ...pair(sz => ['plank', 0.3, stilts + 3, 0.3, -D / 2 - 1.4, (stilts - 3) / 2, sz * L / 2])]
        : [['stone', D + 0.6, 3.7, L + 0.6, 0, -1.15, 0]]),
        ['plank', D, ht * 0.55, L, 0, y + ht * 0.275, 0], ['white', D - 0.1, ht * 0.45, L - 0.1, 0, y + ht * 0.775, 0], ...pair(sx => pair(sz => ['wood', 0.35, ht, 0.35, sx * D / 2, y + ht / 2, sz * L / 2])).flat(),
        ['dark', 0.15, 2.1, 1.2, -D / 2 - 0.03, y + 1.05, L * 0.22], ['dark', 0.15, 0.9, 1.4, -D / 2 - 0.03, y + ht * 0.74, -L * 0.2], ...pair(sz => ['dark', 1.3, 0.9, 0.15, 0, y + ht * 0.74, sz * (L / 2 + 0.03)]), ['lamp', 0.4, 0.55, 0.4, -D / 2 - 0.5, y + ht - 0.5, L * 0.22]]; },
    // the terrace of a tea house, L long: a plank deck, a rail toward the road, three tables with stools under square parasols
    terrassePiliers: (L = 13) => [['plank', 6, 3.5, L, 0, -1.25, 0], ['plank', 0.12, 0.9, L, -2.9, 0.95, 0], ...row(3, (t, k) => { const z = t * L * 0.33; return [['plank', 1.2, 0.1, 1.2, 0, 1.25, z], ['plank', 0.15, 0.75, 0.15, 0, 0.87, z],
      ...pair(sd => ['plank', 0.4, 0.45, 0.4, 0, 0.72, z + sd * 1.1]), ['dark', 0.1, 2.6, 0.1, 0.9, 1.8, z], [k % 2 ? 'cloth' : 'cloth2', 2.8, 0.15, 2.8, 0.9, 3.15, z]]; }).flat()],
    // a market stall 3.4 m wide, open toward -X: a plank counter with goods, four posts, a sloping cloth awning (v: ochre or blue) with its valance, two lanterns
    etalPiliers: (v = 0) => { const c = v % 2 ? 'cloth2' : 'cloth'; return [['plank', 0.9, 1, 3.2, -0.5, 0.5, 0], ...pair(sx => pair(sz => ['plank', 0.15, sx > 0 ? 3.2 : 2.7, 0.15, sx * 1.1, sx > 0 ? 1.6 : 1.35, sz * 1.7])).flat(), [c, 3.4, 0.12, 4, -0.2, 2.95, 0, [0, 0, 0.2]], [c, 0.1, 0.5, 4, -1.85, 2.4, 0],
      ['plank', 0.3, 2, 3.4, 1.1, 1, 0], ['lamp', 0.5, 0.35, 0.5, -0.5, 1.2, -1], ['brass', 0.5, 0.3, 0.6, -0.5, 1.15, 0], ['white', 0.5, 0.4, 0.5, -0.5, 1.2, 1], ...pair(sz => ['lamp', 0.4, 0.5, 0.4, -1.5, 2.1, sz * 1.5])]; },
    // a lantern post 3.6 m high: a stone foot, a dark post, a braced arm toward -X; the lantern (lampionPiliers) hangs at [-1, 3.4, 0]
    lanternePiliers: () => [['stone', 0.5, 2.6, 0.5, 0, -1, 0], ['dark', 0.2, 3.6, 0.2, 0, 1.8, 0], ['dark', 1.4, 0.14, 0.14, -0.55, 3.48, 0], ['dark', 0.7, 0.1, 0.1, -0.28, 3.2, 0, [0, 0, -0.7]], ['brass', 0.3, 0.14, 0.3, 0, 3.66, 0]],
    // the ticket gates of the park: four lanes between steel posts with their arms, a reader on each, under a light red canopy; the visitors go through toward +X, the row runs along Z, 9 m
    portillonsPiliers: () => [...row(5, t => [['steel', 1.3, 1, 0.35, 0, 0.5, t * 3.6], ['jaune', 0.3, 0.12, 0.3, -0.35, 1.06, t * 3.6], ['red', 0.35, 3.2, 0.35, 0.9, 1.6, t * 3.6]]).flat(), ...row(4, t => ['steel', 0.08, 0.08, 1.1, 0.1, 0.9, t * 2.7]), ['red', 0.5, 0.45, 9, 0.9, 3.2, 0], ['white', 0.2, 0.8, 5, 0.6, 3.9, 0], ['dark', 0.22, 0.3, 3.8, 0.52, 3.9, 0], ['tile', 3, 0.2, 10, 0.9, 4.5, 0]],
    // a queue: three rows of posts and red ropes, 6 m along Z
    filePiliers: () => row(3, x => [...row(4, t => ['brass', 0.09, 1, 0.09, x * 1.3, 0.5, t * 3]), ['red', 0.06, 0.07, 6, x * 1.3, 0.88, 0]]).flat(),
    // a folding souvenir rack: umbrellas, hats and toys in bright rows, 2 m
    presentoirPiliers: () => [['plank', 0.7, 0.9, 2, 0, 0.45, 0], ['plank', 0.12, 1.2, 2, 0.32, 1.5, 0], ...row(4, (t, k) => [[['red', 'cloth', 'cloth2', 'jaune'][k], 0.4, 0.22, 0.36, -0.05, 1.02, t * 0.75], [['cloth2', 'jaune', 'red', 'white'][k], 0.16, 0.4, 0.36, 0.2, 1.7, t * 0.75]]).flat()],
    // a park sign on two posts, its board facing ±X
    panneauPiliers: () => [...pair(sz => ['plank', 0.18, 2.8, 0.18, 0, 1.4, sz * 1.1]), ['sign', 0.12, 1.2, 2.4, 0, 2.2, 0]],
    // a bench: two stone feet, a plank seat and back (its back toward +X)
    bancPiliers: () => [...pair(sz => ['stone', 0.5, 0.45, 0.3, 0, 0.22, sz * 0.8]), ['plank', 0.6, 0.1, 2.2, 0, 0.5, 0], ['plank', 0.08, 0.5, 2.2, 0.28, 0.85, 0]],
    // a cable-car station without its roof, +X = the way the cables leave: a stone base, the plaster machine room at the back, two side walls, a steel portal over the open mouth, the bull wheel, a paved platform, a glass ticket box
    gareTelePiliers: () => [['stone', 18, 5, 14, 0, -1, 0], ['white', 6, 7, 12, -5, 5, 0], ...pair(sd => [['white', 10, 6, 0.5, 3, 4.5, sd * 5.7], ['steel', 0.6, 7, 0.6, 7.6, 5, sd * 5.5]]).flat(), ['steel', 0.6, 0.8, 12, 7.6, 8.2, 0], ['dark', 0.3, 5, 10.4, -1.9, 4.5, 0],
      ['steel', 5, 0.4, 5, 3, 7.2, 0, [0, 0.785, 0]], ['steel', 5, 0.4, 5, 3, 7.2, 0], ['steel', 0.6, 1.4, 0.6, 3, 7.9, 0], ['pave', 10, 0.3, 11, 3, 1.6, 0], ['glass', 3, 2.6, 3, 5, 3, -3], ['brass', 0.3, 1.2, 5, 8, 7, 0]],
    // a line pylon ht high, X along the cables, which pass 4 m each side of it: a stone footing, two steel legs with struts, a crossarm, the two sheave trains
    pyloneTelePiliers: (ht = 20) => [['stone', 5, 3, 5, 0, -0.5, 0], ...pair(sd => ['steel', 1.2, ht, 1.2, 0, ht / 2, sd * 1.5]), ...Array.from({ length: Math.floor(ht / 6) }, (_, k) => ['steel', 0.5, 0.5, 3, 0, 4 + k * 6, 0]), ['steel', 1.6, 1.2, 10, 0, ht, 0], ...pair(sd => ['steel', 5, 0.7, 0.6, 0, ht + 0.3, sd * 4])],
    // the glass lift on a cliff face, ht high (the cliff is on the -X side and leans back 12.5 cm per metre): a stone plinth under a steel canopy, three shafts of steel and pale glass 7 m apart with a car in each at a different height,
    // ring beams every 12 m, struts back to the rock every 24 m, an upper hall and a glazed gangway `gang` metres long to the summit
    ascenseurPiliers: (ht = 150, gang = 18) => { const o = [['stone', 8, 4, 26, 3, -1.4, 0], ['steel', 7, 0.5, 26, 3, 5.2, 0], ...pair(sd => ['steel', 0.5, 5, 0.5, 6, 2.7, sd * 12.5])];
      for (let j = -1; j <= 1; j++) { const z = j * 7; o.push(...pair(sx => pair(sz => ['steel', 0.7, ht, 0.7, 3 + sx * 2, ht / 2, z + sz * 2.4])).flat(), ['ice', 3.6, ht - 6, 4.4, 3, ht / 2 + 3, z]); // the cabins are moved by scenery-piliers-vie.js
        for (let y = 12; y < ht; y += 12) o.push(['steel', 4.6, 0.5, 5.4, 3, y, z]); for (let y = 24; y < ht - 8; y += 24) o.push(['steel', y * 0.125 + 1.5, 0.5, 0.5, 0.25 - y * 0.0625, y, z]); }
      return [...o, ['steel', 8, 0.8, 24, 3, ht + 0.4, 0], ['glass', 7, 3.2, 22, 3, ht + 2.4, 0], ['steel', 9, 0.5, 25, 3, ht + 4.2, 0], ['steel', gang, 0.5, 4, 1 - gang / 2, ht + 0.2, 0], ...pair(sd => ['glass', gang, 1.3, 0.1, 1 - gang / 2, ht + 1.1, sd * 2])]; },
    // a viewing platform cantilevered over the void, w wide and reaching d metres out (origin on the cliff edge, +X out): a plank or glass deck on steel beams, two struts back to the rock, a lattice railing with a top rail, a paved landing
    plateformePiliers: (w = 12, d = 10, glass = 0) => { const an = Math.atan2(0.6, 0.9), l = Math.hypot(0.9 * d, 0.6 * d);
      return [[glass ? 'glass' : 'plank', d, 0.25, w, d / 2, 0.1, 0], ...[-1, 0, 1].map(k => ['steel', d + 1, 0.5, 0.4, d / 2 - 0.5, -0.3, k * w / 2]), ['steel', 0.4, 0.5, w, d, -0.3, 0], ...pair(sd => ['steel', l, 0.5, 0.5, 0.45 * d, -0.3 - 0.3 * d, sd * w / 2, [0, 0, an]]),
        ['rail', 0.08, 1.2, w, d, 0.8, 0], ['steel', 0.18, 0.14, w, d, 1.45, 0], ...pair(sd => [['rail', d, 1.2, 0.08, d / 2, 0.8, sd * w / 2], ['steel', d, 0.14, 0.18, d / 2, 1.45, sd * w / 2]]).flat(), ['pave', 4, 2.3, w + 2, -2, -1, 0]]; },
    // a steel bracket under a walkway bolted to a face (origin under the rail, +X toward the rock): a beam and a strut
    consolePiliers: () => [['steel', 6.5, 0.4, 0.4, 3.2, -0.3, 0], ['steel', 4.8, 0.3, 0.3, 1.75, -1.9, 0, [0, 0, -0.74]]],
    // a stone stairway w wide rising `rise` metres toward +X over `run` metres: full-height steps, a low stone string each side
    escalierPiliers: (rise = 8, run = 11, w = 3) => { const n = Math.ceil(rise / 0.6), an = Math.atan2(rise, run);
      return [...Array.from({ length: n }, (_, k) => ['stone', run / n + 0.05, (k + 1) * rise / n + 2, w, (k + 0.5) * run / n, (k + 1) * rise / n / 2 - 1, 0]), ...pair(sd => ['stone', Math.hypot(rise, run), 0.7, 0.35, run / 2, rise / 2 + 0.5, sd * w / 2, [0, 0, an]])]; },
    // a wayside shrine without its roof: a stone base, a red cell open toward -X with a brass figure, an incense burner in front
    oratoirePiliers: () => [['stone', 4.4, 4, 4.4, 0, -1, 0], ['red', 2.6, 2.4, 2.6, 0, 2.2, 0], ['dark', 0.2, 1.6, 1.3, -1.3, 2, 0], ['brass', 0.3, 0.7, 0.5, -1.36, 1.6, 0], ['dark', 0.9, 0.8, 0.9, -3.4, 0.4, 0], ['brass', 1.1, 0.15, 1.1, -3.4, 0.85, 0]],
    // a timber lookout tower without its roof: four posts, a deck half-way and one at ht with lattice rails, cross braces, two flights of stairs
    tourGuetPiliers: (ht = 14) => { const a = 2.4, br = Math.hypot(2 * a, ht / 2), an = Math.atan2(ht / 2, 2 * a);
      return [...pair(sx => pair(sz => ['plank', 0.45, ht + 6.2, 0.45, sx * a, (ht + 0.2) / 2, sz * a])).flat(),
        ...[ht / 2, ht].flatMap(y => [['plank', 2 * a + 1.6, 0.25, 2 * a + 1.6, 0, y, 0], ...pair(sd => [['rail', 2 * a + 1.6, 1.1, 0.08, 0, y + 0.7, sd * (a + 0.8)], ['rail', 0.08, 1.1, 2 * a + 1.6, sd * (a + 0.8), y + 0.7, 0]]).flat()]),
        ...[0, 1].flatMap(k => pair(sd => ['plank', br, 0.22, 0.22, 0, ht / 4 + k * ht / 2, sd * a, [0, 0, (k ? -1 : 1) * sd * an]])), ...[0, 1].map(k => ['plank', br, 0.2, 1.1, 0, ht / 4 + k * ht / 2, (k ? 1 : -1) * 0.6, [0, 0, k ? -an : an]])]; },
  });
})();
