// Textures specific to "area51": completes the textures.js catalogue (same conventions: 8 px per metre, a base tone, grain, joints, wear; `rand` only). See docs/ASSET-GENERATION.md.
// These are the shared materials of the map (docs/proposals/area51/AMBIANCE-V2.html): each one is used by several asset families, so each tint is one draw pass for the whole map.
(() => {
  const grain = (g, { R, rand, veil }, n, a = 0.18) => veil(g, a, () => { for (let i = 0; i < n; i++) R(g, i % 3 ? '#000' : '#fff', rand() * 64 | 0, rand() * 64 | 0, 1 + (rand() * 2 | 0), 1); });
  // desert ground, 128 px = 16 m, c = its base tone: pebbles in loose swarms with their shadow, pale wind-blown sand, short cracks, a few dry tufts; no direction, nothing in rows
  const fan = (c, dark, pale, stones) => [128, 128, (g, o) => { const { R, rand, veil } = o, q = n => rand() * n | 0, spot = (n, a, cs, w, ht) => veil(g, a, () => { for (let i = 0; i < n; i++) { const x = q(128), y = q(128), r = 3 + q(w); for (let j = 0; j < 7; j++) R(g, cs[i % cs.length], x + q(r) - r / 2 | 0, y + q(r) - r / 2 | 0, 2 + q(r), 1 + q(ht)); } });
    R(g, c, 0, 0, 128, 128); spot(26, 0.13, [pale, dark], 22, 5); veil(g, 0.2, () => { for (let i = 0; i < 1300; i++) R(g, i % 3 ? dark : pale, q(128), q(128), 1 + q(2), 1); });
    for (let i = 0; i < 26; i++) { const x = q(128), y = q(128), n = 3 + q(stones); for (let j = 0; j < n; j++) { const a = x + q(16) - 8, b = y + q(12) - 6, w = 1 + q(3); veil(g, 0.55, () => R(g, dark, a, b + 1, w + 1, 1)); veil(g, 0.6, () => R(g, j % 3 ? dark : pale, a, b, w, 1)); } }
    veil(g, 0.4, () => { for (let i = 0; i < 7; i++) { let x = q(128), y = q(128); for (let j = 0; j < 9; j++) { R(g, dark, x, y, 1 + q(2), 1); x += q(3); y += q(3) - 1; } } }); }, 16];
  Object.assign(TEXTURES, {
    // the terrain: the fan (gravel, reddish) and its patches of dark desert varnish, closely packed pebbles
    fanArea51: () => fan('#c98f68', '#6e4630', '#ecc09a', 5), vernisArea51: () => fan('#a8694c', '#4a2a22', '#d8a078', 13),
    // neutral grain for everything whose colour is in its vertices (people, plants, vehicles, furniture): one draw pass for all of them; 4 m per tile
    grainArea51: () => [64, 64, (g, { R, rand }) => { R(g, '#f0f0f0', 0, 0, 64, 64); for (let i = 0; i < 300; i++) R(g, ['#ffffff', '#e4e4e4', '#dadada'][rand() * 3 | 0], rand() * 64 | 0, rand() * 64 | 0, 1 + (rand() * 3 | 0), 1 + (rand() * 2 | 0)); }, 4],
    // cliff, near white (its strata have their colour in the vertices): beds of uneven height, short vertical joints that stop at a bed, chips; 8 m per tile
    falaiseArea51: () => [64, 64, (g, { R, rand, veil }) => { R(g, '#ece8e2', 0, 0, 64, 64); for (let y = 0; y < 64;) { const ht = 3 + (rand() * 8 | 0); veil(g, 0.22, () => R(g, rand() < 0.5 ? '#000' : '#fff', 0, y, 64, ht)); veil(g, 0.4, () => { for (let x = 0; x < 64;) { const w = 5 + (rand() * 14 | 0); R(g, '#3a1c14', x, y + (rand() * 2 | 0), w, 1); x += w + (rand() * 7 | 0); if (rand() < 0.22) R(g, '#3a1c14', x % 64, y, 1, 1 + (rand() * ht | 0)); } }); y += ht; }
      veil(g, 0.3, () => { for (let i = 0; i < 90; i++) R(g, i % 2 ? '#3a1c14' : '#fff', rand() * 64 | 0, rand() * 64 | 0, 1 + (rand() * 3 | 0), 1 + (rand() * 2 | 0)); }); }, 8],
    // the road's low wall (left = top; 3.1 m high, 8 m along): precast blocks 4 m long, a pale worn cap, a painted band broken at every joint, a stencilled mark on one block in two, dust at the foot; cap, face, band, joint = the four tones of the place
    murArea51: (cap, face, band, joint) => [32, 128, (g, { R, rand, veil }) => { const q = n => rand() * n | 0; R(g, face, 0, 0, 32, 128); for (let i = 0; i < 260; i++) veil(g, 0.16, () => R(g, i % 3 ? joint : cap, 3 + q(29), q(128), 1 + q(2), 1 + q(4)));
      for (const y of [0, 64]) { R(g, band, 4, y + 5, 3, 54); veil(g, 0.5, () => { for (let i = 0; i < 26; i++) R(g, face, 4 + q(3), y + 5 + q(54), 1, 1 + q(4)); }); R(g, joint, 0, y, 32, 2); R(g, joint, 3, y + 2, 29, 1); R(g, joint, 8, y + 14, 3, 3); R(g, joint, 8, y + 46, 3, 3); }
      for (const [x, y, w, ht] of [[8, 26, 1, 5], [8, 33, 3, 1], [8, 36, 3, 4]]) R(g, joint, x, y, w, ht); for (const y of [2, 66]) R(g, cap, 0, y, 3, 62); veil(g, 0.3, () => { for (let i = 0; i < 26; i++) R(g, joint, q(3), q(128), 1, 2 + q(5)); }); veil(g, 0.4, () => R(g, '#c98f68', 11, 0, 21, 128)); }],
    // chain-link mesh, to be drawn transparent: a grey haze and its crossed wires; 2 m per tile
    grillageArea51: () => [32, 32, (g, { R, veil }) => { g.clearRect(0, 0, 32, 32); veil(g, 0.22, () => R(g, '#d8d4dc', 0, 0, 32, 32)); veil(g, 0.75, () => { for (let k = 0; k < 32; k++) for (const o of [0, 16]) { R(g, '#e8e4e8', k, (k + o) % 32, 1, 1); R(g, '#8a8690', 31 - k, (k + o) % 32, 1, 1); } }); }, 2],
    // every written board of the map on one sheet, 2 x 8 cells of 128 x 64 px (cell k: column k & 1, row k >> 1): one draw pass. All of it invented
    pancartesArea51: () => [256, 512, (g, { R, rand, veil }) => { const T = (k, bg, fg, L, frame) => { const x = (k & 1) * 128, y = (k >> 1) * 64; R(g, bg, x, y, 128, 64); if (frame) { R(g, fg, x + 3, y + 3, 122, 2); R(g, fg, x + 3, y + 59, 122, 2); R(g, fg, x + 3, y + 3, 2, 58); R(g, fg, x + 123, y + 3, 2, 58); }
        g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [t, px, dy, c] of L) { g.fillStyle = c || fg; g.font = 'bold ' + px + 'px sans-serif'; g.fillText(t, x + 64, y + 33 + dy, 116); } veil(g, 0.14, () => { for (let i = 0; i < 60; i++) R(g, '#3a2418', x + rand() * 127 | 0, y + rand() * 62 | 0, 1 + (rand() * 2 | 0), 1 + (rand() * 3 | 0)); }); };
      T(0, '#f5aa75', '#16181c', [['300', 46, 0]]); T(1, '#f5aa75', '#16181c', [['200', 46, 0]]); T(2, '#f5aa75', '#16181c', [['100', 46, 0]]); T(3, '#e8c040', '#16181c', [['MUNITIONS', 21, -10], ['NO FLAME', 15, 14]], 1);
      T(4, '#f0ece0', '#a8281c', [['RESTRICTED', 21, -14], ['NO ENTRY  NO PHOTOS', 11, 6, '#16181c'], ['TURN BACK NOW', 12, 20, '#16181c']], 1); T(5, '#1c2436', '#ffd070', [['LAST SIGNAL', 20, -14], ['DINER  GAS  BEDS', 13, 8, '#ff8a5a'], ['NEXT ONE: UNKNOWN', 10, 22, '#e8e4d8']], 1);
      T(6, '#28303c', '#e8e2d7', [['THEY ARE', 22, -14, '#7fe0c8'], ['ALREADY HERE', 18, 10]], 0); T(7, '#e8d8b0', '#3a2a24', [['DID YOU SEE', 16, -16], ['THE LIGHT ?', 22, 8, '#b0402c']], 0); T(8, '#e2b838', '#16181c', [['A1  >', 40, 0]]); T(9, '#16181c', '#e2b838', [['B  31', 40, 0]]);
      T(10, '#5c6456', '#e8e2d7', [['HALL 1', 34, 0]]); T(11, '#5c6456', '#e8e2d7', [['HALL 2', 34, 0]]); T(12, '#5c6456', '#e8e2d7', [['HALL 3', 34, 0]]); T(13, '#e8c040', '#16181c', [['LEVEL -4', 22, -10], ['CONTROLLED ZONE', 12, 14]], 1); T(14, '#c8d0d0', '#28303c', [['LISTENING', 20, -10], ['QUIET ZONE', 17, 14]], 1); T(15, '#2c3038', '#ff9a50', [['VACANCY', 26, 0]]); }],
    // desert fan: ochre gravel, 8 m per tile; darker pebbles, a few pale wind-blown patches, no direction
    solArea51: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#c98f68', 0, 0, 64, 64); grain(g, o, 420, 0.16);
      veil(g, 0.1, () => { for (let i = 0; i < 9; i++) R(g, i & 1 ? '#fff' : '#5a2a10', rand() * 52 | 0, rand() * 52 | 0, 6 + rand() * 12 | 0, 4 + rand() * 8 | 0); });
      veil(g, 0.35, () => { for (let i = 0; i < 26; i++) R(g, '#6e4630', rand() * 63 | 0, rand() * 63 | 0, 2, 1); }); }, 8],
    // dry lake bed: pale clay cracked in uneven cells of 1 to 2 m, 8 m per tile
    playaArea51: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#e2d2b0', 0, 0, 64, 64); grain(g, o, 200, 0.1);
      veil(g, 0.32, () => { for (let y = 0; y < 64; y += 8 + (rand() * 7 | 0)) for (let x = 0; x < 64;) { const w = 7 + (rand() * 9 | 0), j = rand() * 3 | 0; R(g, '#8a7458', x, y + j, w, 1); R(g, '#8a7458', x, y + j, 1, 9 + (rand() * 6 | 0)); x += w; } }); }, 8],
    // rock of the basin, c = its tint (red ochre near, violet for the far range), a = strength of the strata (1 near; 0.4 for the far range, a silhouette): uneven horizontal strata, vertical cracks, 8 m per tile
    rocheArea51: (c, a = 1) => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, c, 0, 0, 64, 64);
      veil(g, 0.2 * a, () => { for (let y = 0; y < 64;) { const ht = 2 + (rand() * 7 | 0); R(g, rand() < 0.5 ? '#000' : '#fff', 0, y, 64, ht); y += ht + (rand() * 5 | 0); } });
      veil(g, 0.35 * a, () => { for (let y = 0; y < 64; y += 5 + (rand() * 8 | 0)) R(g, '#000', 0, y, 64, 1); for (let i = 0; i < 9; i++) R(g, '#000', rand() * 64 | 0, rand() * 50 | 0, 1, 4 + rand() * 12 | 0); });
      grain(g, o, 260); }, 8],
    // corrugated steel cladding, c = paint, a = strength of sheets and joints (1 on walls, 0.5 on roofs seen from far): faint ribs every 50 cm (kept weak: strong ribs would strobe along the hall), 2 m sheets of uneven tone, a joint line every 4 m, rust runs; 8 m per tile
    toleArea51: (c, a = 1) => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, c, 0, 0, 64, 64);
      veil(g, 0.1 * a, () => { for (let x = 0; x < 64; x += 16) R(g, rand() < 0.5 ? '#000' : '#fff', x, 0, 16, 64); });
      veil(g, 0.09, () => { for (let x = 0; x < 64; x += 4) { R(g, '#000', x, 0, 1, 64); R(g, '#fff', x + 2, 0, 1, 64); } });
      veil(g, 0.3 * a, () => { R(g, '#000', 0, 0, 64, 1); R(g, '#000', 0, 32, 64, 1); for (let x = 0; x < 64; x += 16) R(g, '#000', x, 0, 1, 64); });
      veil(g, 0.28, () => { for (let i = 0; i < 9; i++) R(g, '#5a2a10', rand() * 64 | 0, (rand() < 0.5 ? 1 : 33) + (rand() * 4 | 0), 1 + (rand() * 2 | 0), 5 + rand() * 16 | 0); });
      grain(g, o, 120, 0.12); }, 8],
    // apron and taxiway surface: concrete slabs 8 m square, lighter than the roadway so the race lane stands apart; sealed joints, tyre and oil stains
    tarmacArea51: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#4c525a', 0, 0, 64, 64); grain(g, o, 380, 0.14);
      veil(g, 0.14, () => { for (let i = 0; i < 6; i++) R(g, '#000', rand() * 50 | 0, rand() * 50 | 0, 6 + rand() * 10 | 0, 4 + rand() * 8 | 0); });
      veil(g, 0.5, () => { R(g, '#14181c', 0, 0, 64, 1); R(g, '#14181c', 0, 0, 1, 64); }); }, 8],
    // worn yellow taxiway paint, 2 m per tile
    jauneArea51: () => [16, 16, (g, o) => { const { R, rand, veil } = o; R(g, '#e2b838', 0, 0, 16, 16); veil(g, 0.4, () => { for (let i = 0; i < 14; i++) R(g, '#4c525a', rand() * 16 | 0, rand() * 16 | 0, 1 + (rand() * 2 | 0), 1); }); }, 2],
    // hazard band, yellow and black at 45°, 4 m per tile
    dangerArea51: () => [32, 32, (g, o) => { const { R, rand, veil } = o; R(g, '#e8c040', 0, 0, 32, 32); for (let k = -32; k < 32; k += 16) for (let i = 0; i < 32; i++) R(g, '#16181c', k + i, i, 8, 1); veil(g, 0.25, () => { for (let i = 0; i < 20; i++) R(g, '#000', rand() * 32 | 0, rand() * 32 | 0, 2, 1); }); }, 4],
    // skin of the black prototypes: near-black radar-absorbing paint, panel lines every 2 m, a few lighter access panels; 8 m per tile
    furtifArea51: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#6e788b', 0, 0, 64, 64);
      veil(g, 0.3, () => { for (let k = 0; k < 64; k += 16) { R(g, '#c4ccdc', 0, k, 64, 1); R(g, '#9aa4b8', k, 0, 1, 64); } });
      veil(g, 0.14, () => { for (let i = 0; i < 7; i++) R(g, '#9aa4b8', rand() * 56 | 0, rand() * 56 | 0, 4 + rand() * 6 | 0, 3 + rand() * 4 | 0); }); grain(g, o, 160, 0.14); }, 8],
    // radiation warning panel: black trefoil on yellow, one panel per face
    trefleArea51: () => [32, 32, (g, o) => { const { R } = o; R(g, '#e8c040', 0, 0, 32, 32); R(g, '#16181c', 0, 0, 32, 2); R(g, '#16181c', 0, 30, 32, 2); R(g, '#16181c', 0, 0, 2, 32); R(g, '#16181c', 30, 0, 2, 32);
      R(g, '#16181c', 14, 14, 4, 4); for (const [x, y, w, ht] of [[12, 4, 8, 3], [11, 7, 10, 3], [13, 10, 6, 2], [4, 19, 4, 7], [6, 17, 5, 6], [10, 17, 3, 3], [24, 19, 4, 7], [21, 17, 5, 6], [19, 17, 3, 3]]) R(g, '#16181c', x, y, w, ht); }],
    // desert brush and bark, c = its tint (sage grey-green, creosote olive, yucca, dry wood): leaf specks light and dark, no direction; 4 m per tile
    brousseArea51: c => [32, 32, (g, o) => { const { R, rand, veil } = o; R(g, c, 0, 0, 32, 32);
      veil(g, 0.3, () => { for (let i = 0; i < 150; i++) R(g, i % 3 ? '#1c2410' : '#f0f0c8', rand() * 32 | 0, rand() * 32 | 0, 1, 1 + (rand() * 2 | 0)); }); }, 4],
    // bed of a dry wash: pale sand and washed pebbles, darker silt in patches; 8 m per tile
    ouedArea51: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#dcc09a', 0, 0, 64, 64); grain(g, o, 300, 0.14);
      veil(g, 0.3, () => { for (let i = 0; i < 70; i++) R(g, i % 4 ? '#8a6a50' : '#fff', rand() * 62 | 0, rand() * 62 | 0, 1 + (rand() * 2 | 0), 1 + (rand() * 2 | 0)); });
      veil(g, 0.12, () => { for (let i = 0; i < 6; i++) R(g, '#6e4630', rand() * 48 | 0, rand() * 48 | 0, 8 + rand() * 10 | 0, 5 + rand() * 8 | 0); }); }, 8],
    // runway A where the race uses its full width: 60 × 32 m at 8 px per metre (the roadway texture, made for 20 m, was stretched three times across it). x = across, y = along.
    // Paving lanes 7.5 m wide with staggered cross joints, rubber in the wheel paths, repair patches, white edge lines and centreline dashes; mark = what this tile carries besides:
    // 1 touchdown-zone bars (three a side), 2 the aiming-point blocks, 0 nothing. Paint is part of the surface, as on the road
    pisteArea51: (mark = 0) => [512, 256, (g, o) => { const { R, rand, veil } = o, P = '#dcd8cc'; R(g, '#313a46', 0, 0, 512, 256);
      veil(g, 0.16, () => { for (let i = 0; i < 5200; i++) R(g, i % 3 ? '#000' : '#fff', rand() * 512 | 0, rand() * 256 | 0, 1, 1); });
      veil(g, 0.1, () => { for (let i = 0; i < 9; i++) R(g, i % 2 ? '#fff' : '#000', rand() * 460 | 0, rand() * 220 | 0, 20 + rand() * 40 | 0, 14 + rand() * 30 | 0); });
      veil(g, 0.3, () => { for (let x = 64; x < 512; x += 64) { R(g, '#000', x, 0, 1, 256); for (let y = rand() * 50 | 0; y < 256; y += 48 + (rand() * 30 | 0)) R(g, '#000', x - 64, y, 64, 1); } });
      veil(g, 0.22, () => { for (let i = 0; i < 260; i++) { const sd = rand() < 0.5 ? -1 : 1; R(g, '#000', 256 + sd * (30 + rand() * 70) | 0, rand() * 256 | 0, 1 + (rand() * 2 | 0), 12 + rand() * 50 | 0); } });
      for (const x of [20, 484]) R(g, P, x, 0, 8, 256); R(g, P, 252, 0, 8, 160);
      if (mark === 1) for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) R(g, P, 256 + sd * (84 + i * 28) - 7, 30, 15, 180);
      if (mark === 2) for (const sd of [-1, 1]) R(g, P, 256 + sd * 104 - 26, 8, 52, 240);
      veil(g, 0.5, () => { for (let i = 0; i < 900; i++) R(g, '#313a46', rand() * 512 | 0, rand() * 256 | 0, 1 + (rand() * 2 | 0), 1); }); }],
    feuVertArea51: 0x58f09a, // runway threshold lights (emit)
    cherenkovArea51: 0x4fb8ff, // the blue light of the reactor pool (emits)
    // light ripples on the pool (emits; made to slide, see scenery-area51-vie.js): a net of wavy pale lines on `base`, each a whole number of waves so the tile repeats. On black it is the caustics thrown on the vault
    ondeArea51: (base = '#2f8fe0') => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, base, 0, 0, 64, 64);
      for (const [w, a, c] of [[5, 0.22, '#58c0ff'], [2, 0.5, '#aee8ff']]) veil(g, a, () => { for (let l = 0; l < 5; l++) { const p = rand() * 6.28, q = rand() * 6.28, n = 1 + (l % 2), o2 = l * 12.8 + 3;
        for (let x = 0; x < 64; x++) { const y = o2 + 4.5 * Math.sin(x / 64 * 6.2832 * n + p), u = o2 + 4.5 * Math.sin(x / 64 * 6.2832 * n + q); for (const yy of [y, y - 64, y + 64]) R(g, c, x, Math.round(yy), 1, w); for (const uu of [u, u - 64, u + 64]) R(g, c, Math.round(uu), x, w, 1); } } }); }],
    // worn white runway paint, 2 m per tile
    blancArea51: () => [16, 16, (g, o) => { const { R, rand, veil } = o; R(g, '#dcd8cc', 0, 0, 16, 16); veil(g, 0.45, () => { for (let i = 0; i < 16; i++) R(g, '#3a4048', rand() * 16 | 0, rand() * 16 | 0, 1 + (rand() * 2 | 0), 1); }); }, 2],
    // lit glazing band (emissive): warm panes between dark mullions, one in six unlit; stretched over the band it is put on
    verriereArea51: () => [64, 8, (g, o) => { const { R, rand } = o; R(g, '#0c0e12', 0, 0, 64, 8); for (let x = 1; x < 64; x += 4) if (rand() > 0.17) R(g, rand() < 0.3 ? '#ffe2a8' : '#fff2d0', x, 1, 3, 6); }],
  });
})();
