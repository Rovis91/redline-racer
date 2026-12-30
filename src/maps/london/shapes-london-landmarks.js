// The monuments, works, viaduct and docks of "london" (Black Smoke): the parts of tools/blender/london-landmarks.py, stretched or repeated to the size the layout asks for. In code only: walls seen as one drawing, lattices, pipes from wall to wall, the far skyline.
// Metres, origin at the foot, Y up. The front, when there is one, towards +Z. Bridges: X across the street.
(function () {
  const { shape, hash, FOOT } = LONDON_KIT, { cos, sin, PI, min, max, round } = Math, TAU = 2 * PI, SIDES = [-1, 1];
  const part = (K, n, x = 0, y = 0, z = 0, s, to) => K.part(LONDON_LANDMARKS_MODELS, n, { x, y, z, s, to }), around = (K, n, fn) => { for (let i = 0; i < n; i++) K.at(0, 0, 0, i / n * TAU, () => fn(i)); };
  const pipe = (K, zone, x0, x1, y, z, r) => { const R = x => Array.from({ length: 10 }, (_, i) => [x, y + sin(i / 10 * TAU) * r, z + cos(i / 10 * TAU) * r]); K.loft(zone, R(x0), R(x1), 0); };
  const sheds = (K, w, d, h, zone = 'works') => { // walls drawn as one, m gables side by side on each front
    const F = d / 2, m = max(1, round(w / 20)), s = w / m, k = s / 20; for (const f of [0, 1]) K.at(0, 0, 0, f * PI, () => { K.panel(zone, -w / 2, F, w / 2, F, 0, h, 0, round(w / 3.2) / 4, 0, round(h / 4) / 4); K.box('stoneDark', -w / 2, w / 2, FOOT, 0.8, F - 0.1, F + 0.3, 'kb'); for (let i = 0; i <= m; i++) { if (i < m) part(K, 'shedGable', -w / 2 + (i + 0.5) * s, h, F + 0.05, [k, k, 1]); part(K, 'shedPier', -w / 2 + i * s, 0.8, F, [1, h, 1]); } });
    for (const f of [1, 3]) K.at(0, 0, 0, f * PI / 2, () => { K.panel(zone, -F, w / 2, F, w / 2, 0, h, 0, round(d / 3.2) / 4, 0, round(h / 4) / 4); K.box('stoneDark', -F, F, h - 0.3, h + 0.4, w / 2 - 0.3, w / 2 + 0.3); });
    for (let i = 0; i < m; i++) part(K, 'shedRoof', -w / 2 + (i + 0.5) * s, h, 0, [k, k, d - 1]); };
  Object.assign(window.SHAPES, {
    fontaineLondon: (e = 6) => shape(13, K => part(K, 'fountain', 0, 0, 0, [e / 6, 1, e / 6])), // e = half-width of its base
    kiosqueLondon: () => shape(8, K => { part(K, 'bandstand'); around(K, 8, i => { part(K, 'bandBay'); if (i) K.panel('grille', -1.9, 4.8, 1.9, 4.8, 1.2, 2.2, 0, 1.2, 0, 1); }); }),
    tourHorlogeLondon: () => shape(72, K => { part(K, 'clockTower'); around(K, 4, () => part(K, 'clockSide')); }),
    cathedraleLondon: () => shape(92, K => part(K, 'cathedral')),
    clocherLondon: () => shape(46, K => part(K, 'church')),
    towerBridgeLondon: () => shape(66, K => { for (const s of SIDES) part(K, 'towerBridge', 0, 0, 0, [s, 1, 1]); }), // X along the bridge

    // one bay of the market hall, l m along X; e = half-width between the columns. k: number of the bay, it chooses what is sold under it
    halleLondon: (l = 12, e = 12.4, k = 0) => shape(17, K => { for (const s of SIDES) { part(K, 'hallSide', 0, 0, 0, [l / 12, 1, s]); K.panel('lattice', -l / 2, s * (e - 0.24), l / 2, s * (e - 0.24), 9.15, 12.3, 0, l / 3, 0, 1); K.at(0, 0, s * (e + 13), s > 0 ? PI : 0, () => K.panel('red', -l / 2, 0, l / 2, 0, 0, 7.2, k % 4 / 4, k % 4 / 4 + 1, 0, 0.5));
      for (const x of [-l / 4, l / 4]) K.at(x, 0, s * (e + 5.4), s > 0 ? PI : 0, () => { const t = (k * 2 + (x > 0) + (s > 0)) % 4, M = LONDON_STREET_MODELS; K.part(M, 'stall', { to: { awning: t & 1 ? 'awningR' : 'awningG' } }); for (let i = 0; i < 5; i++) if (t < 2) K.part(M, 'carcass', { x: -1.8 + i * 0.9, y: 1.34, z: 0.2 }); else K.part(M, 'basket', { x: -1.8 + i * 0.8, y: 1, z: i & 1 ? 0.45 : -0.4, to: { fruit: ['leaf', 'maroon', 'gold'][(i + t) % 3] } }); }); } }),
    // the gate at each end of the market hall: X across the road, two domed pavilions, a clock over the arch
    porteHalleLondon: () => shape(27, K => { part(K, 'gateArch'); for (const s of SIDES) K.at(s * 18.8, 0, 0, 0, () => { part(K, 'gateWing'); for (const f of [0, 1]) K.at(0, 0, 0, f * PI, () => part(K, 'gateFace', 0, 0, 1.6)); }); }),

    // ---------- railway ----------
    // a brick arch of the viaduct: l m along Z, its deck at height y; then the deck itself, of brick or of iron over a street
    archeLondon: (l = 12, y = 14) => shape(y, K => { part(K, 'archTop', 0, y - 6.2, 0, [1, 1, l / 12]); part(K, 'archPier', 0, FOOT, 0, [1, y - 6.2 - FOOT, l / 12]); }),
    tablierLondon: (l = 12, y = 14, iron = 0) => shape(y + 2, K => { part(K, iron ? 'deckIron' : 'deck', 0, y, 0, [1, 1, l / 12]); if (iron) for (const s of SIDES) K.at(s * 4.6, 0, 0, PI / 2, () => K.panel('latticeRed', -l / 2, 0, l / 2, 0, y - 0.4, y + 2.1, 0, round(l / 3), 0, 1)); }),
    // the goods station at each end of the viaduct, l m along Z, its mouth towards +Z at the height y of the deck: the trains come out of it
    gareLondon: (l = 104, y = 18) => shape(y + 14, K => { sheds(K, 34, l, y + 9); part(K, 'portal', 0, y, l / 2 + 0.3); }),
    chateauEauLondon: () => shape(16, K => part(K, 'waterTower')),
    // a bridge over the street, L m from wall to wall: k = 0 boarded gangway of the docks, 1 iron footbridge of the railway, 2 the pipes of the gasworks on their towers
    passerelleLondon: (L = 24, k = 0, y = 8.6) => shape(y + 4, K => { const row = (n, l, to) => { const m = max(3, round(L / l)), s = L / m; for (let i = 0; i < m; i++) part(K, n, -L / 2 + (i + 0.5) * s, y, 0, [s / l, 1, 1], to); };
      if (k === 0) { row('bridgeWood', 3.2, { light: 'pane' }); for (const s of SIDES) part(K, 'bridgeBrace', s * L / 2, y, 0, [-s, 1, 1]); }
      else if (k === 1) { row('bridgeIron', 3); for (const s of SIDES) K.panel('latticeRed', -L / 2, s * 1.35, L / 2, s * 1.35, y, y + 1.62, 0, round(L / 3), 0, 1); }
      else { for (const s of SIDES) { part(K, 'pipeTower', s * L / 2, FOOT, 0, [1, y + 3 - FOOT, 1]); part(K, 'pipeCrown', s * L / 2, y + 1.1, 0, [-s, 1, 1]); K.turn('gasGreen', [[0.62, FOOT], [0.62, y - 1.1]], 10, s * (L / 2 + 1.3), 0, 0.6); } pipe(K, 'gasGreen', -L / 2 + 0.3, L / 2 - 0.3, y + 1.1, 0.6, 0.62); pipe(K, 'ironDark', -L / 2, L / 2, y + 0.8, -0.65, 0.34); } }),

    // ---------- gasworks and works ----------
    // a gasholder: r = radius, H = height of its guides, the bell at height f (0 to 1) of them
    gazometreLondon: (r = 80, H = 30, f = 0.7) => shape(H, K => { const q = r / 80, top = 3 + (H - 6) * f; around(K, 20, () => { part(K, 'gasTank', 0, 0, 0, [q, 1, q]); part(K, 'gasFrame', 0, 0, 0, [q, H / 31, q]); part(K, 'gasLift', 0, 2, 0, [q, max(0.1, top - 14), q]); part(K, 'gasTop', 0, top - 12, 0, [q, 1, q]); }); }),
    chemineeLondon: (H = 50, r = 4) => shape(H, K => { const q = r / 4; part(K, 'chimneyFoot', 0, 0, 0, [q, 1, q]); part(K, 'chimneyShaft', 0, 7.8, 0, [q, H - 12.8, q]); part(K, 'chimneyCrown', 0, H - 5, 0, [q, 1, q]); }),
    atelierLondon: (w = 120, d = 80, h = 14, zone = 'works') => shape(h + 6, K => { sheds(K, w, d, h, zone); }), // a works hall of w x d m, h m to the eaves
    tasLondon: (w = 60, d = 40, h = 7) => shape(h, K => { const n = w > 40 ? 5 : 1; for (let i = 0; i < n; i++) n === 1 ? part(K, 'heap', 0, 0, 0, [w / 2, h, d / 2]) : K.at((i % 3 - 1) * w * 0.27, 0, (i > 2 ? 0.2 : -0.16) * d, i * 2.1, () => part(K, 'heap', 0, 0, 0, [w * 0.25, h * (0.7 + 0.3 * hash(i)), w * 0.23])); }), // heaps of coal
    // the retort house, w x d m, front towards +Z: a row of furnace mouths that glow, iron pipes up to a main, a stack at each end
    cornuesLondon: (w = 76, d = 28) => shape(24, K => { const F = d / 2, n = round(w / 5.4), s = w / n; K.panel('worksDark', w / 2, -F, -w / 2, -F, 0, 11, 0, round(w / 13), 0, 0.75); K.box('brickDark', -w / 2, w / 2, FOOT, 11, F - 1, F, 'b');
      for (let i = 0; i < n; i++) part(K, 'retortBay', -w / 2 + (i + 0.5) * s, 0, F, [s / 5.4, 1, 1], { fire: i % 3 === 2 ? 'dark' : 'furnace', light: i % 3 === 1 ? 'dark' : 'pane' });
      part(K, 'retortRoof', 0, 0, 0, [w, 1, d / 28]); for (const e of SIDES) { part(K, 'retortEnd', e * w / 2, 0, 0, [e, 1, d / 28]); part(K, 'retortStack', e * w * 0.42, 11, -F * 0.4); } }),
    tuyauxLondon: (l = 12) => shape(4.4, K => part(K, 'pipes', 0, 0, 0, [l / 12, 1, 1])), // a gas main on its trestle, l m along X

    // ---------- docks ----------
    grueLondon: (H = 21, turns = 0) => shape(H, K => part(K, turns ? 'craneJib' : 'craneTower', 0, 0, 0, [1, H / 21, 1])), // the tower on the quay, or what turns on it, its jib towards +X
    // the skyline of the far bank, l m of it: warehouses and stacks, flat tones only
    horizonLondon: (l = 150, k = 0) => shape(60, K => { let x = -l / 2, i = 0; while (x < l / 2 - 8) { const w = min(l / 2 - x, 16 + hash(k, i) * 26), h = 11 + hash(i, k, 1) * 15; K.box('far', x, x + w - 0.5, -6, h, -14, 14, 'b'); if (hash(i, k, 2) < 0.6) K.prism('far', 'z', [[x, h], [x + w - 0.5, h], [x + w / 2, h + 5]], -14, 14); if (hash(i, k, 3) < 0.4) K.turn('far', [[2.4, 0], [1.5, h + 26], [2, h + 28]], 6, x + w * 0.6); x += w; i++; } })
  });
})();
