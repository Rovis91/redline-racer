// Textures specific to "canal": completes the textures.js catalog (same conventions: flat fill for what emits light, drawing otherwise, randomness per o.rand). See docs/methods/SCENERY.md.
// The canal has become a large American-style oval: terraces full of people, boxes, fences, stands, ranking boards, and around the lap a paddock, a marina, a fun fair, an old lock. Invented sponsors.
// crowd, steps, vipBoxes and streamer are shared with stade and terre.
(() => {
  const SKIN = ['#f0c8a0', '#d8a070', '#a86a40', '#6a4028', '#f4d8b8'], JERSEY = ['#e83f8c', '#ffc04a', '#2aa39a', '#f4f0e0', '#1848c8', '#c8102e', '#ff7a3d', '#1a1420', '#8ad040', '#7a4078'];
  const pick = (a, rand) => a[rand() * a.length | 0];
  const plainText = (g, txt, x, y, px, col, align = 'left') => { g.fillStyle = col; g.font = 'bold ' + px + 'px sans-serif'; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(txt, x, y); };
  Object.assign(TEXTURES, {
    // crowd on the terraces: one row every 0.75 m of slope (people a little larger than life, so they read from the track); a third wear the stand's colour. The upper half and the lower half show the same people,
    // the lower one with raised arms and placards: shifting the texture by half a height moves the crowd without redrawing anything.
    // Drawn upside down: on the top face of a slope, the top of the texture is at the foot of the terraces.
    crowd: (backdrop, section) => [128, 128, (g, o) => {
      const { R, rand } = o; g.translate(0, 128); g.scale(1, -1);
      for (const y0 of [0, 64]) { R(g, backdrop, 0, y0, 128, 64); for (let r = 0; r < 4; r++) { R(g, '#2a2430', 0, y0 + r * 16 + 13, 128, 3); R(g, '#8a8090', 0, y0 + r * 16 + 12, 128, 1); } }
      for (let r = 0; r < 4; r++) for (let x = rand() * 4 | 0; x < 124; x += 8 + (rand() * 3 | 0)) {
        const empty = rand() < 0.1, skin = pick(SKIN, rand), jersey = rand() < 0.35 ? section : pick(JERSEY, rand), hair = rand() < 0.5 ? '#1a1410' : pick(['#6a4020', '#e8c060', '#3a2a20', '#f4f0e0'], rand), gesture = rand(), sign = pick(JERSEY, rand);
        for (const y0 of [0, 64]) {
          const y = y0 + r * 16; if (empty) { R(g, '#e83f8c', x + 1, y + 8, 6, 4); continue; } // free seat
          R(g, jersey, x, y + 6, 7, 7); R(g, skin, x + 2, y + 2, 3, 4); R(g, hair, x + 2, y + 1, 3, 2);
          if (y0 && gesture < 0.4) { R(g, skin, x - 1, y - 1, 1, 6); R(g, skin, x + 7, y - 1, 1, 6); } // arms raised
          else if (y0 && gesture < 0.5) R(g, sign, x - 1, y - 3, 9, 5); // pancarte, drapeau
          else if (!y0 && gesture > 0.92) R(g, sign, x + 1, y + 7, 5, 2); // scarf
        }
      }
    }, 6],
    // lit glazed boxes: 2 m bays, dark uprights, silhouettes
    vipBoxes: () => [64, 64, (g, o) => {
      const { R, rand } = o; R(g, '#2a2030', 0, 0, 64, 64);
      for (let y = 0; y < 64; y += 32) for (let x = 0; x < 64; x += 16) {
        R(g, rand() < 0.3 ? '#f0b070' : '#ffd890', x + 1, y + 4, 14, 22); R(g, '#fff0c8', x + 1, y + 4, 14, 3);
        for (let k = 0; k < 2; k++) if (rand() < 0.6) { const px = x + 2 + (rand() * 10 | 0); R(g, '#3a2a30', px, y + 14, 3, 12); R(g, '#3a2a30', px, y + 11, 3, 3); }
      }
    }, 8],
    // stair treads: pale concrete, nosings every 0.5 m, yellow strip at the edge
    steps: () => [64, 64, (g, o) => {
      const { R, veil } = o; R(g, '#c8c0b4', 0, 0, 64, 64); for (let y = 0; y < 64; y += 4) R(g, '#6a6258', 0, y, 64, 1);
      R(g, '#ffc04a', 0, 0, 2, 64); R(g, '#ffc04a', 62, 0, 2, 64); veil(g, 0.2, () => { for (let i = 0; i < 200; i++) R(g, '#000', o.rand() * 64 | 0, o.rand() * 64 | 0, 1, 1); });
    }, 8],
    // banner of two sponsors (invented) on the parapet of a 14 m stand module, from the k-th one on: stretched across the face, no repetition
    streamer: k => [192, 20, (g, o) => {
      const l = [['SOLAR COLA', '#c8102e', '#f4f0e0'], ['DUSK RADIO 94', '#1a1420', '#ffc04a'], ['PALM TIRES', '#f4f0e0', '#1848c8'], ['RANCHO PARTS', '#ffc04a', '#1a1420'], ['CANAL 6', '#e83f8c', '#f4f0e0'], ['NITRO TACO', '#2aa39a', '#f4f0e0']];
      for (let j = 0; j < 2; j++) { const [t, f, c] = l[(k + j) % l.length], x = j * 96; o.R(g, f, x, 0, 96, 20); o.R(g, '#08080c', x, 0, 1, 20); plainText(g, t, x + 48, 10.5, 13, c, 'center'); }
    }],
    // giant leaderboard screen, readable from both straights
    ranking: () => [256, 160, (g, o) => {
      const { R } = o; R(g, '#08080c', 0, 0, 256, 160); R(g, '#e83f8c', 0, 0, 256, 26); plainText(g, 'CANAL 6 SPEEDWAY', 128, 14, 18, '#f4f0e0', 'center');
      [['1', 'DRE', '—', '#ffc04a'], ['2', 'ROSA', '+0.41', '#f4f0e0'], ['3', 'VOUS', '+1.07', '#2aa39a'], ['4', 'CAL', '+2.88', '#f4f0e0']].forEach(([p, n, e, c], k) => {
        const y = 46 + k * 30; R(g, k & 1 ? '#14121a' : '#1c1a24', 4, y - 13, 248, 27); plainText(g, p, 14, y, 22, '#ff7a3d'); plainText(g, n, 46, y, 22, c); plainText(g, e, 246, y, 18, '#c8c0b4', 'right');
      });
    }],
    // position pylon: car numbers stacked, the first at the top
    pylonTimer: () => [32, 256, (g, o) => {
      const { R } = o; R(g, '#08080c', 0, 0, 32, 256); R(g, '#ffc04a', 0, 0, 32, 20); plainText(g, 'P', 16, 11, 16, '#08080c', 'center');
      ['7', '23', '6', '41', '12', '88', '3', '19', '55', '9'].forEach((n, k) => { const y = 34 + k * 22; R(g, JERSEY[k % JERSEY.length], 2, y - 9, 4, 18); plainText(g, n, 19, y, 16, '#f4f0e0', 'center'); });
    }],
    // people of one stand, cut out (alphaTest): 12.8 m by 1.6 m per row, 20 px per metre. Four rows of seated people, and above them the same four rows with raised arms and boards: half a height of offset makes the stand rise.
    // Each row is a card standing on its own step, so the crowd has depth; seat = colour of the seat backs seen between the people, section = the colour a third of them wear
    publicCanal: (seat, section) => [256, 256, (g, o) => {
      const { R, rand } = o; g.clearRect(0, 0, 256, 256);
      for (let r = 0; r < 4; r++) for (let x = 0; x < 253; x += 11) {
        const no = rand() < 0.09, skin = pick(SKIN, rand), top = rand() < 0.34 ? section : pick(JERSEY, rand), hair = pick(['#1a1410', '#2a1c14', '#6a4020', '#e0b858', '#f4f0e0', '#e83f8c'], rand), arms = rand(), board = pick(JERSEY, rand), dy = rand() * 3 | 0;
        for (const up of [0, 1]) { const y = 256 - (r + up * 4 + 1) * 32 + dy - up * 2;
          R(g, seat, x, 256 - (r + up * 4 + 1) * 32 + 20, 10, 12); if (no) continue;
          R(g, top, x + 1, y + 13, 9, 19 - dy + up * 2); R(g, 'rgba(0,0,0,.28)', x + 1, y + 24, 9, 8 - dy + up * 2); R(g, 'rgba(255,220,160,.25)', x + 1, y + 13, 2, 11);
          R(g, skin, x + 3, y + 6, 5, 7); R(g, hair, x + 3, y + 4, 5, 3); R(g, hair, x + 7, y + 6, 1, 3);
          if (up && arms < 0.62) { R(g, skin, x, y + 2, 2, 12); R(g, skin, x + 9, y + 2, 2, 12); } else if (up && arms < 0.72) { R(g, board, x - 1, y, 13, 7); R(g, '#f4f0e0', x + 1, y + 3, 9, 1); }
          else { R(g, skin, x, y + 15, 1, 7); R(g, skin, x + 10, y + 15, 1, 7); if (arms > 0.9) R(g, board, x + 1, y + 13, 9, 3); } } }
    }],
    // one step of a stand, seen from the front: the riser below, the tread and its row of seat backs above; 8 m wide, a joint every 4 m
    gradinCanal: seat => [128, 32, (g, o) => {
      const { R, rand, veil } = o; R(g, '#b8aca0', 0, 0, 128, 32); R(g, '#8d8278', 0, 20, 128, 12); R(g, '#e2d8ca', 0, 19, 128, 2);
      for (let x = 0; x < 128; x += 8) { R(g, seat, x + 1, 2, 6, 9); R(g, 'rgba(0,0,0,.35)', x + 1, 11, 6, 2); }
      R(g, '#6e645c', 0, 0, 1, 32); R(g, '#6e645c', 64, 0, 1, 32); veil(g, 0.16, () => { for (let i = 0; i < 160; i++) R(g, rand() < 0.6 ? '#000' : '#fff', rand() * 128 | 0, rand() * 32 | 0, 1 + (rand() * 3 | 0), 1); });
    }],
    // catch fence, 4 m high (left of the drawing = top) by 4 m: four continuous cables, and a mesh kept faint: at 270 lines a dense wire turns to noise, a veil and its cables read as a fence
    filetCanal: () => [64, 64, (g, o) => {
      const { R, veil } = o; g.clearRect(0, 0, 64, 64); veil(g, 0.1, () => R(g, '#e8e0e4', 0, 0, 64, 64));
      veil(g, 0.26, () => { for (let i = 0; i < 64; i++) for (let k = 0; k < 64; k += 16) { R(g, '#d8d4dc', (i + k) % 64, i, 1, 1); R(g, '#c0bcc8', (k - i + 128) % 64, i, 1, 1); } });
      veil(g, 0.85, () => { for (const x of [0, 21, 42]) R(g, '#cfccd6', x, 0, 2, 64); R(g, '#8c8894', 62, 0, 2, 64); });
    }],
    // wall of the track (left of the drawing = top, 3.3 m), 16 m long: white cap, one pink and one turquoise line, both continuous, pale precast blocks of uneven length, black rubber marks low down
    murCanal: () => [32, 128, (g, o) => {
      const { R, rand, veil } = o; R(g, '#cbbfb4', 0, 0, 32, 128); for (let y = 0; y < 128;) { const l = 22 + (rand() * 20 | 0); veil(g, 0.3, () => R(g, rand() < 0.5 ? '#a89c94' : '#e4dad0', 0, y, 32, l)); R(g, '#7a7078', 0, y, 32, 1); y += l; }
      R(g, '#fff6e8', 0, 0, 3, 128); R(g, '#8a6a78', 3, 0, 1, 128); R(g, '#e83f8c', 4, 0, 3, 128); R(g, '#2aa39a', 8, 0, 1, 128); veil(g, 0.3, () => { for (let i = 0; i < 16; i++) R(g, '#1a141c', 9 + (rand() * 3 | 0), rand() * 120 | 0, 1, 5 + (rand() * 16 | 0)); });
      veil(g, 0.35, () => R(g, '#2a2028', 12, 0, 20, 128));
    }],
    // ground around the track: short grass in soft uneven patches, no stripe (10 m); the paving of the terraces, 1 m slabs of uneven tone (8 m)
    pelouseCanal: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#5c7434', 0, 0, 64, 64); veil(g, 0.4, () => { for (let i = 0; i < 46; i++) R(g, pick(['#6f8440', '#4c6430', '#7c8a48'], rand), rand() * 64 | 0, rand() * 64 | 0, 5 + rand() * 12 | 0, 3 + rand() * 7 | 0); });
      for (let i = 0; i < 380; i++) R(g, pick(['#728a42', '#486028', '#80904e', '#546c30'], rand), rand() * 64 | 0, rand() * 64 | 0, 1, 1 + (rand() * 2 | 0)); }],
    dalleCanal: (base = '#b4a69c') => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, base, 0, 0, 64, 64); for (let y = 0; y < 64; y += 8) for (let x = (y >> 3 & 1) * 4 - 4; x < 64; x += 8) { veil(g, 0.16, () => R(g, rand() < 0.5 ? '#000' : '#fff', x, y, 8, 8)); veil(g, 0.4, () => { R(g, '#5a4c50', x, y, 8, 1); R(g, '#5a4c50', x, y, 1, 8); }); }
      veil(g, 0.2, () => { for (let i = 0; i < 30; i++) R(g, '#3a2c34', rand() * 62 | 0, rand() * 62 | 0, 2, 1); }); }, 8],
    // painted metal, cloth or skin, tinted by the placement: a fine grain and a few worn edges, so nothing is a flat colour (4 m)
    enduitCanal: (base = '#ffffff') => [32, 32, (g, o) => { const { R, rand, veil } = o; R(g, base, 0, 0, 32, 32); veil(g, 0.1, () => { for (let i = 0; i < 90; i++) R(g, rand() < 0.75 ? '#000' : '#fff', rand() * 32 | 0, rand() * 32 | 0, 1 + (rand() * 2 | 0), 1); }); veil(g, 0.14, () => { for (let i = 0; i < 4; i++) R(g, '#000', rand() * 32 | 0, rand() * 20 | 0, 1, 5 + rand() * 8 | 0); }); }, 4],
    // palm frond and shrub: leaflets in three greens warmed by the sunset (2 m)
    palmeCanal: () => [32, 32, (g, o) => { const { R, rand } = o; R(g, '#ffffff', 0, 0, 32, 32); for (let i = 0; i < 120; i++) R(g, pick(['#d8d8c0', '#b8c0a0', '#fff4c8', '#98a088'], rand), rand() * 32 | 0, rand() * 32 | 0, 1, 3 + rand() * 5 | 0); }, 2],
    // team garage with its shutter up, 11 m by 4.4 m: white lit walls, tool chests, tyre racks, monitors, two mechanics at the bench
    atelierCanal: k => [128, 48, (g, o) => { const { R } = o, c = JERSEY[k]; R(g, '#f0ece4', 0, 0, 128, 48); R(g, '#c8c4c0', 0, 38, 128, 10); R(g, c, 0, 5, 128, 4); for (let x = 0; x < 128; x += 32) R(g, '#a8a4a4', x, 0, 1, 38); for (const x of [10, 52, 94]) R(g, '#fffbe8', x, 0, 24, 3);
      for (const x of [4, 104]) { R(g, c, x, 24, 20, 16); for (const y of [28, 32, 36]) R(g, '#2a2430', x + 1, y, 18, 1); } for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { R(g, '#1a181e', 30 + i * 6, 20 + j * 7, 5, 6); R(g, '#8a8890', 32 + i * 6, 22 + j * 7, 1, 2); }
      R(g, '#1a1c28', 60, 13, 16, 10); R(g, '#2aa39a', 61, 14, 14, 3); R(g, '#ffc04a', 61, 18, 9, 1); R(g, '#1a1c28', 80, 13, 14, 10); R(g, '#e83f8c', 81, 14, 6, 8); for (const x of [62, 84]) { R(g, c, x, 27, 8, 13); R(g, '#d8a070', x + 2, 22, 4, 5); R(g, '#2a2430', x + 1, 38, 6, 6); } }],
    // brick front of a canal warehouse, one bay of 4 m by one storey of 4 m: an arched iron window (lit = 1: the lamps are on), pilasters, a stone sill
    entrepotCanal: lit => [80, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#9a4a3c', 0, 0, 80, 64); for (let y = 0; y < 64; y += 4) { R(g, '#b06a54', 0, y, 80, 1); for (let x = (y & 4) * 1; x < 80; x += 8) { R(g, '#b06a54', x, y, 1, 4); if (rand() < 0.25) R(g, '#7e3a34', x + 1, y + 1, 7, 3); } }
      R(g, '#84403a', 0, 0, 8, 64); R(g, '#b86a50', 8, 0, 1, 64); R(g, '#e0c8a8', 0, 0, 80, 3); R(g, '#7a4a40', 0, 3, 80, 1); R(g, '#d8bc9c', 24, 12, 40, 46); R(g, '#d8bc9c', 28, 9, 32, 4); R(g, '#e8d4b4', 21, 56, 46, 4);
      R(g, lit ? '#ffcf80' : '#3a3450', 27, 14, 34, 42); R(g, lit ? '#ffcf80' : '#3a3450', 31, 12, 26, 2); if (!lit) { R(g, '#d8705a', 27, 14, 17, 12); R(g, '#8a4a6a', 44, 26, 17, 9); } for (const x of [27, 35, 43, 51, 60]) R(g, '#2a2028', x, 13, 1, 43); for (const y of [25, 36, 47]) R(g, '#2a2028', 27, y, 34, 1);
      veil(g, 0.2, () => { for (let i = 0; i < 9; i++) R(g, '#000', rand() * 80 | 0, 4, 1, 8 + rand() * 30 | 0); }); }, 4],
    // rear and side walls of the stands and of the pits: panels of 4 m by 4 m, a window strip, or (door = 1, laid 4 m high at the foot) a door and its sign every 8 m
    dosCanal: door => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#c8bcb0', 0, 0, 64, 64); veil(g, 0.2, () => { for (let i = 0; i < 180; i++) R(g, rand() < 0.6 ? '#000' : '#fff', rand() * 64 | 0, rand() * 64 | 0, 2, 1); }); for (const x of [0, 32]) R(g, '#8a7e78', x, 0, 1, 64); for (const y of [0, 32]) R(g, '#8a7e78', 0, y, 64, 1);
      if (door) { R(g, '#2aa39a', 8, 46, 9, 18); R(g, '#1c6e6a', 12, 46, 1, 18); R(g, '#ffe0a0', 9, 48, 2, 5); R(g, '#ffe0a0', 14, 48, 2, 5); R(g, '#e83f8c', 38, 44, 18, 6); R(g, '#f4f0e0', 40, 46, 14, 2); }
      else for (const y of [0, 32]) { R(g, '#3a3044', 6, y + 9, 22, 11); R(g, '#f0a868', 7, y + 10, 9, 9); R(g, '#a05a60', 17, y + 10, 10, 9); R(g, '#3a3044', 38, y + 9, 20, 11); R(g, '#c8705c', 39, y + 10, 18, 9); R(g, '#eadfd0', 5, y + 20, 54, 1); } }, 8],
    // live picture on the big screens: two cars side by side in a bend, lap counter and LIVE mark
    directCanal: () => [128, 72, (g, o) => { const { R } = o; R(g, '#d85a50', 0, 0, 128, 28); R(g, '#ff9a4a', 0, 18, 128, 10); R(g, '#3d2a5c', 0, 24, 128, 6); for (let x = 0; x < 128; x += 3) R(g, JERSEY[(x * 7) % 10], x, 26, 2, 3); R(g, '#f4f0e0', 0, 30, 128, 3); R(g, '#e83f8c', 0, 33, 128, 2); R(g, '#4c4a50', 0, 35, 128, 37);
      const car = (x, y, c) => { R(g, '#141018', x - 2, y + 13, 46, 5); R(g, c, x, y + 5, 42, 10); R(g, c, x + 11, y, 20, 6); R(g, '#1a1c28', x + 13, y + 1, 16, 4); R(g, '#f4f0e0', x + 18, y, 4, 15); R(g, '#141018', x + 4, y + 10, 8, 8); R(g, '#141018', x + 30, y + 10, 8, 8); R(g, '#fff0c0', x, y + 7, 3, 3); }; car(22, 40, '#1848c8'); car(62, 48, '#e83f8c');
      R(g, '#c8102e', 4, 4, 24, 9); plainText(g, 'LIVE', 16, 9, 8, '#ffffff', 'center'); R(g, '#1a1420', 88, 4, 36, 9); plainText(g, 'LAP 2/3', 106, 9, 8, '#ffc04a', 'center'); }],
    // far shore seen across the bay and beyond the car parks: a dusk-blue slope, darker groves, the first lights of the towns (64 m)
    coteCanal: (base, wood) => [128, 32, (g, o) => { const { R, rand } = o; R(g, base, 0, 0, 128, 32); for (let i = 0; i < 90; i++) R(g, wood, rand() * 128 | 0, rand() * 32 | 0, 3 + rand() * 8 | 0, 1 + (rand() * 2 | 0)); for (let i = 0; i < 26; i++) R(g, rand() < 0.7 ? '#ffc870' : '#ff8a6a', rand() * 128 | 0, 20 + rand() * 11 | 0, 1, 1); }],
    // sheets: several drawings on one image, so that all of them take one draw call. Each entry is [texture, settings, x, y, width, height] in pixels; the placement (SHEET in scenery-canal.js) moves the texture coordinates of each zone into its cell
    plancheCanal: (w, ht, cells) => [w, ht, (g, o) => { for (const [name, a, x, y, cw, ch] of cells) { const [tw, th, draw] = TEXTURES[name](...a); g.save(); g.beginPath(); g.rect(x, y, cw, ch); g.clip(); g.translate(x, y); g.scale(cw / tw, ch / th); draw(g, o); g.restore(); } }],
    aplatCanal: c => [4, 4, (g, o) => o.R(g, c, 0, 0, 4, 4)], // a plain cell of a sheet, for what emits light
  });
})();
