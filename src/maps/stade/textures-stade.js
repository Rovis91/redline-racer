// Textures specific to "stade" (Grand Vacarme): completes the textures.js catalogue, same conventions. See docs/methods/SCENERY.md.
(() => {
  const plainText = (g, txt, x, y, px, col, align = 'left') => { g.fillStyle = col; g.font = 'bold ' + px + 'px sans-serif'; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(txt, x, y); };
  Object.assign(TEXTURES, {
    // arena floor: trucked-in earth, 20 m per tile (placed with rep 0.5 on 10 m texture coordinates): clods, damp patches, wheel ruts that bend and cross, dry crumbs. No straight band: it would strobe at speed
    terreBeaten: () => [128, 128, (g, o) => {
      const { R, rand, veil } = o; R(g, '#6a4836', 0, 0, 128, 128);
      const blot = (n, c, a, r) => veil(g, a, () => { for (let i = 0; i < n; i++) { const x = rand() * 128 | 0, y = rand() * 128 | 0, w = r * (0.5 + rand()); for (let k = -w | 0; k < w; k++) { const l = Math.sqrt(Math.max(0, w * w - k * k)) * (0.7 + rand() * 0.6) | 0; for (const dy of [0, -128]) for (const dx of [0, -128]) R(g, c, x - l + dx, y + k + dy, l * 2, 1); } } });
      blot(9, '#2a1a12', 0.25, 13); blot(6, '#a07858', 0.22, 11);
      for (let i = 0; i < 1100; i++) R(g, ['#573a2b', '#7c5742', '#5f4131', '#8a6650'][rand() * 4 | 0], rand() * 128 | 0, rand() * 128 | 0, 1 + (rand() * 2 | 0), 1 + (rand() * 2 | 0));
      veil(g, 0.32, () => { for (let i = 0; i < 5; i++) { let x = rand() * 128, y = rand() * 128, a = rand() * 6.28; const bend = (rand() - 0.5) * 0.05; for (let k = 0; k < 90; k++) { a += bend; x += Math.cos(a); y += Math.sin(a); for (const w of [0, 11]) { const u = x - Math.sin(a) * w, v = y + Math.cos(a) * w; if (k % 4 < 3) R(g, '#1c100a', (u + 256) % 128 | 0, (v + 256) % 128 | 0, 3, 2); } } } });
      for (let i = 0; i < 60; i++) { const x = rand() * 126 | 0, y = rand() * 126 | 0; R(g, '#3e281c', x, y + 1, 3, 2); R(g, '#a47c60', x, y, 2, 1); }
    }, 8],
    // roadway of the hall (th.roadTex, same 7 settings as roadwayFine, drawn first: edges, dashes and kerbs in the same places): no puddle under a roof (they flashed white under the floodlights), earth dragged in by the wheels
    roadStade: (...a) => { const [w, h, d, ...r] = TEXTURES.roadwayFine(...a); return [w, h, (g, o) => { const { R, rand, veil } = o; d(g, o); g.globalCompositeOperation = 'destination-over'; R(g, a[0], 0, 0, w, h); g.globalCompositeOperation = 'source-over';
      for (const [x0, l, n, t] of [[15, 16, 700, 0.3], [97, 16, 700, 0.3], [31, 29, 200, 0.22], [68, 28, 200, 0.22]]) veil(g, t, () => { for (let i = 0; i < n; i++) R(g, i & 1 ? '#7c5742' : '#8a6650', x0 + rand() * l | 0, rand() * 512 | 0, 1, 1 + (rand() * 2 | 0)); }); }, ...r]; },
    // rollable walls: gray-blue steel sheets screwed on their frame. game.js lays the plate u on a facet (~1.5 m wide) and v over 16 m: 16 x 128 px keeps roughly square pixels. Sheets of uneven length, no line along the track:
    // sixteen facets side by side turned a seam per facet into a net
    faceArena: () => [16, 128, (g, o) => {
      const { R, rand, veil } = o; R(g, '#4a5266', 0, 0, 16, 128);
      let y = 0; for (const l of [30, 38, 26, 34]) { veil(g, 0.02 + rand() * 0.06, () => R(g, rand() < 0.5 ? '#000' : '#8a9ac0', 0, y, 16, l)); R(g, '#3a4152', 0, y, 16, 1); R(g, '#66708a', 0, y + 1, 16, 1); y += l; }
      for (let i = 0; i < 150; i++) R(g, rand() < 0.5 ? '#424a5c' : '#566076', rand() * 16 | 0, rand() * 128 | 0, 1 + (rand() * 3 | 0), 1);
      veil(g, 0.4, () => { for (let i = 0; i < 4; i++) R(g, '#101014', rand() * 15 | 0, rand() * 128 | 0, 1, 10 + (rand() * 22 | 0)); }); // tyre marks
    }, 8],
    // barrier of the track, 1.8 m from top (left) to foot, 8 m per tile: a continuous yellow cap, dark steel panels of uneven length between posts, one painted with hazard stripes, one red with a white bar, scrapes
    barrierStade: () => [32, 128, (g, o) => {
      const { R, rand, veil } = o; R(g, '#3a3e4c', 0, 0, 32, 128);
      let y = 0; [34, 26, 38, 30].forEach((l, k) => { R(g, ['#3a3e4c', '#444a5a', '#363a48', '#40465a'][k], 6, y, 26, l); if (k === 1) for (let i = 0; i < l; i++) for (let x = 8; x < 20; x++) if ((x + i) % 12 < 6) R(g, '#ffc21a', x, y + i, 1, 1); if (k === 2) R(g, '#e8362a', 9, y + 3, 10, l - 6); R(g, '#8088a0', 5, y, 27, 1); R(g, '#1c1e28', 5, y + l - 1, 27, 1); y += l; });
      R(g, '#f4f0e6', 12, 66, 4, 28); R(g, '#c02820', 16, 66, 1, 28); // a white bar on the red panel, the same read from both sides
      R(g, '#ffc21a', 0, 0, 5, 128); R(g, '#ffe08a', 0, 0, 1, 128); R(g, '#1c1e28', 5, 0, 1, 128);
      veil(g, 0.3, () => { for (let i = 0; i < 40; i++) R(g, rand() < 0.6 ? '#000' : '#fff', 6 + (rand() * 22 | 0), rand() * 124 | 0, 1, 2 + (rand() * 6 | 0)); R(g, '#5a3d2e', 25, 0, 7, 128); });
    }, 8],
    // mural painted on the upper half of a rollable wall, 32 x 8.6 m (8 px per metre): two tones and big letters, worn through to the steel by the tyres (alphaTest)
    muralStade: (t, f, f2, c) => [256, 70, (g, o) => {
      const { R, rand, veil } = o; R(g, f, 0, 0, 256, 70); g.fillStyle = f2; for (const x of [-20, 190]) { g.beginPath(); g.moveTo(x, 70); g.lineTo(x + 40, 0); g.lineTo(x + 86, 0); g.lineTo(x + 46, 70); g.fill(); } R(g, c, 0, 4, 256, 3); R(g, c, 0, 63, 256, 3);
      g.font = 'bold 44px sans-serif'; const w = g.measureText(t).width; g.save(); g.translate(128, 37); g.scale(Math.min(1.15, 232 / w), 1); plainText(g, t, 0, 0, 44, c, 'center'); g.restore();
      veil(g, 0.22, () => { for (let i = 0; i < 260; i++) R(g, '#000', rand() * 256 | 0, rand() * 70 | 0, 1 + (rand() * 5 | 0), 1); }); for (let i = 0; i < 90; i++) { const y = rand() * 70 | 0; g.clearRect(rand() * 256 | 0, y, 2 + (rand() * (y > 40 ? 16 : 7) | 0), 1 + (rand() * 2 | 0)); }
    }],
    // back of the rollable walls: printed tarpaulins laced on a scaffold, 24 m per tile, top at the left; flip for the side of the road where the picture is read from behind
    tarpStade: flip => [64, 128, (g, o) => {
      const { R, rand, veil } = o; R(g, '#22242e', 0, 0, 64, 128); [['#ffc21a', '#16161c', 'VACARME'], ['#1c3fa8', '#f4f0e0', 'TONNERRE']].forEach(([f, c, t], k) => { const y = k * 64; R(g, f, 4, y + 3, 48, 58); veil(g, 0.18, () => { for (let i = 0; i < 9; i++) R(g, '#000', 4 + (rand() * 44 | 0), y + 3 + (rand() * 50 | 0), 1 + (rand() * 3 | 0), 8); R(g, '#000', 30, y + 3, 22, 58); });
        g.save(); g.translate(26, y + 32); g.rotate(Math.PI / 2); g.scale(flip ? -1 : 1, -1); plainText(g, t, 0, 0, 12, c, 'center'); g.restore(); for (let i = 6; i < 60; i += 8) { R(g, '#d8dce8', 2, y + i, 3, 1); R(g, '#d8dce8', 51, y + i, 3, 1); } R(g, '#8a90a0', 0, y, 64, 2); }); R(g, '#8a90a0', 0, 0, 2, 128); R(g, '#8a90a0', 56, 0, 2, 128);
    }, 8],
    // a tier seen as rows of people, 14 m wide, 5 rows of 1.4 m (18 px per metre), cut out (alphaTest). k = sector: 0 yellow and black kop, 1 red, 2 blue, 3 green, 4 all colours. Lower half of the image: seated; upper half: the same people on their feet,
    // arms, scarves and foam hands up. The scenery shifts the image by half its height to raise the crowd (src/render/crowd.js)
    rowsStade: k => [256, 256, (g, o) => {
      const { R, rand } = o, pick = a => a[rand() * a.length | 0], SKIN = ['#f0c8a0', '#d8a070', '#a86a40', '#7a5034', '#f4d8b8'], HAIR = ['#1a1410', '#6a4020', '#e8c060', '#3a2a20', '#2a2430'], ALL = ['#ffc21a', '#e8362a', '#2a56c8', '#f4f0e0', '#2ab84a', '#ff8a1a', '#7a4aa8', '#5ab4e0'];
      const own = [['#ffc21a', '#ffd84a', '#22222c'], ['#e8362a', '#f04a3a', '#f4f0e0'], ['#2a56c8', '#3a70e8', '#f4f0e0'], ['#2ab84a', '#3ac85a', '#f4f0e0'], ALL][k];
      for (let r = 0; r < 5; r++) for (let x = rand() * 3 | 0; x < 249; x += 9 + (rand() * 3 | 0)) { if (rand() < 0.05) continue;
        const skin = pick(SKIN), top = rand() < 0.62 ? pick(own) : pick(ALL), hair = rand() < 0.25 ? pick(own) : pick(HAIR), what = rand(), dy = rand() * 2 | 0, prop = pick(own);
        for (const up of [0, 1]) { const y = (up ? 0 : 128) + r * 25 + (up ? 4 : 9) + dy; R(g, top, x, y + 6, 8, 25 - (up ? 10 : 15) - dy); R(g, '#00000040', x, y + 12, 8, 3); R(g, skin, x + 2, y + 1, 4, 5); R(g, hair, x + 2, y, 4, 2);
          if (!up) { R(g, skin, x + 1, y + 9, 2, 2); R(g, skin, x + 5, y + 9, 2, 2); if (what > 0.9) R(g, prop, x, y + 6, 8, 2); }
          else if (what < 0.5) { R(g, skin, x, y - 2, 1, 8); R(g, skin, x + 7, y - 2, 1, 8); } else if (what < 0.68) { R(g, skin, x + 7, y, 1, 7); R(g, '#ffd02a', x + 6, y - 4, 3, 5); } else if (what < 0.84) R(g, prop, x - 1, y - 4, 10, 3); } }
    }],
    // treads and seats of a tier, one 14 m row: v 0 to 0.5 the concrete tread, 0.5 to 1 the seat backs in the sector's colour
    seatsStade: c => [256, 16, (g, o) => {
      const { R, rand, veil } = o; R(g, '#8a8894', 0, 8, 256, 8); veil(g, 0.25, () => { for (let i = 0; i < 90; i++) R(g, rand() < 0.6 ? '#000' : '#fff', rand() * 256 | 0, 8 + (rand() * 8 | 0), 2, 1); });
      R(g, '#4a4854', 0, 0, 256, 8); for (let x = 1; x < 256; x += 9) { R(g, c, x, 0, 7, 6); veil(g, 0.3, () => R(g, '#000', x, 4, 7, 2)); }
    }],
    // back wall of the hall, 14 x 22 m: ribbed cladding in panels of uneven tone, a lit gallery at its foot with people passing, vents
    claddingStade: () => [112, 176, (g, o) => {
      const { R, rand, veil } = o; R(g, '#3a4056', 0, 0, 112, 176); for (let y = 0; y < 136; y += 34) for (let x = 0; x < 112; x += 28) veil(g, 0.05 + rand() * 0.16, () => R(g, rand() < 0.5 ? '#000' : '#a0b0e0', x, y, 28, 34));
      veil(g, 0.25, () => { for (let x = 3; x < 112; x += 7) R(g, '#000', x, 0, 1, 140); for (let y = 0; y < 140; y += 34) R(g, '#000', 0, y, 112, 1); }); for (const x of [34, 90]) { R(g, '#1c202e', x, 12, 14, 9); for (let y = 13; y < 21; y += 2) R(g, '#5a6484', x + 1, y, 12, 1); }
      R(g, '#5a6484', 0, 140, 112, 3); R(g, '#1a1c28', 0, 143, 112, 33);
    }],
    // the lit gallery behind the top row: 14 x 3.4 m, snack bars, doors, silhouettes at the rail
    galleryStade: () => [112, 28, (g, o) => {
      const { R, rand } = o; R(g, '#241c20', 0, 0, 112, 28); for (const [x, w, c] of [[2, 24, '#ffcf80'], [30, 18, '#f0a050'], [52, 34, '#ffe0a0'], [90, 20, '#ffb860']]) { R(g, c, x, 3, w, 22); R(g, '#fff4d0', x, 3, w, 2); }
      R(g, '#e8362a', 54, 6, 30, 5); plainText(g, 'BUVETTE', 69, 9, 6, '#f4f0e0', 'center'); for (let i = 0; i < 13; i++) { const x = 2 + (rand() * 106 | 0); R(g, '#2a2028', x, 14, 4, 14); R(g, '#2a2028', x + 1, 11, 2, 3); } R(g, '#5a6484', 0, 19, 112, 1);
    }],
    // roof seen from below, 16 m per tile: steel deck lit by the hall, ribs across, purlins, patches of uneven tone, a ventilation grille. The lamps hang from the trusses, not from here
    deckStade: () => [128, 128, (g, o) => {
      const { R, rand, veil } = o; R(g, '#1e2230', 0, 0, 128, 128); for (let y = 0; y < 128; y += 32) for (let x = 0; x < 128; x += 64) veil(g, 0.03 + rand() * 0.08, () => R(g, rand() < 0.5 ? '#000' : '#8090c0', x, y, 64, 32));
      for (let x = 0; x < 128; x += 8) R(g, '#1b1f2b', x, 0, 2, 128); for (const y of [0, 64]) { R(g, '#2c3246', 0, y, 128, 4); R(g, '#12141e', 0, y + 4, 128, 2); } R(g, '#12141e', 74, 84, 30, 18); for (let y = 86; y < 101; y += 3) R(g, '#3c445c', 75, y, 28, 1);
    }, 16],
    // giant painted cloths the kop unrolls on the upper tier, 70 x 24 m: k = 0 the mastiff showing its teeth, 1 the bull and the lightning
    tifoStade: k => [280, 96, (g, o) => {
      const { R, rand, veil } = o, poly = (c, P) => { g.fillStyle = c; g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.fill(); }, both = (c, P) => { poly(c, P); poly(c, P.map(([x, y]) => [280 - x, y])); };
      R(g, k ? '#8a1a1a' : '#ffc21a', 0, 0, 280, 96); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; poly(k ? '#e8362a' : '#ff9a1a', [[140, 52], [140 + 260 * Math.cos(a), 52 + 260 * Math.sin(a)], [140 + 260 * Math.cos(a + 0.22), 52 + 260 * Math.sin(a + 0.22)]]); }
      if (k) { both('#f4f0e0', [[112, 34], [84, 26], [70, 6], [90, 14], [118, 20]]); both('#22222c', [[140, 14], [110, 18], [104, 44], [122, 84], [140, 90]]); both('#ffc21a', [[116, 38], [132, 46], [120, 50]]); both('#5a4a58', [[140, 62], [124, 66], [126, 84], [140, 88]]); both('#0a0a10', [[134, 72], [128, 70], [130, 77]]); R(g, '#ffc848', 132, 82, 16, 3); }
      else { both('#7a4a28', [[104, 22], [86, 16], [80, 52], [98, 60]]); both('#c88a4a', [[140, 10], [112, 14], [98, 40], [104, 74], [140, 90]]); both('#3a241c', [[140, 44], [118, 54], [112, 74], [140, 88]]); R(g, '#16161c', 128, 42, 24, 10); both('#f4f0e0', [[116, 32], [132, 38], [118, 42]]); both('#16161c', [[122, 34], [129, 38], [122, 41]]); R(g, '#8a1a1a', 118, 66, 44, 14); for (let x = 119; x < 160; x += 7) { poly('#f4f0e0', [[x, 66], [x + 6, 66], [x + 3, 74]]); poly('#f4f0e0', [[x, 80], [x + 6, 80], [x + 3, 74]]); } }
      plainText(g, k ? 'TOUT' : 'KOP', 38, 50, 27, k ? '#ffc21a' : '#16161c', 'center'); plainText(g, k ? 'CASSE' : '170', 240, 50, k ? 24 : 32, k ? '#ffc21a' : '#16161c', 'center');
      veil(g, 0.14, () => { for (let x = 0; x < 280; x += 14) R(g, '#000', x + (rand() * 5 | 0), 0, 2 + (rand() * 3 | 0), 96); }); R(g, '#f4f0e0', 0, 0, 280, 2); R(g, '#f4f0e0', 0, 94, 280, 2);
    }],
    // grain shared by everything painted in the hall, nearly white (the tint is in the vertex colours): dust at the foot of things, scratches, chips
    paintStade: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#f4f4f4', 0, 0, 64, 64); veil(g, 0.14, () => { for (let i = 0; i < 260; i++) R(g, '#000', rand() * 64 | 0, rand() * 64 | 0, 1 + (rand() * 2 | 0), 1); for (let i = 0; i < 16; i++) R(g, '#000', rand() * 60 | 0, rand() * 60 | 0, 3 + (rand() * 5 | 0), 2); }); }, 8],
    // contact shadow under an object, black, denser at the centre
    contactStade: () => [32, 32, (g, o) => { for (let k = 0; k < 7; k++) o.R(g, 'rgba(0,0,0,.13)', k * 1.6 + 0.5 | 0, k * 1.6 + 0.5 | 0, 31 - (k * 3.2 | 0), 31 - (k * 3.2 | 0)); }],
    // light shaft of a fixed spotlight, added light: faint, brighter under the lamp
    shaftStade: () => [4, 64, (g, o) => { for (let y = 0; y < 64; y++) { const v = 46 * (1 - y / 63) ** 1.4 | 0; o.R(g, `rgb(${v},${v * 0.95 | 0},${v * 0.8 | 0})`, 0, y, 4, 1); } }],
    // pool of light on the ground, added light, 16 rings
    poolStade: () => [64, 64, (g, o) => { o.R(g, '#000', 0, 0, 64, 64); for (let r = 31; r > 0; r--) { const v = 60 * (1 - r / 32) ** 0.8 | 0; g.fillStyle = `rgb(${v},${v * 0.94 | 0},${v * 0.78 | 0})`; g.beginPath(); g.arc(32, 32, r, 0, 7); g.fill(); } }],
    // stand banners: two invented advertisers per texture, k = the first
    bannerStade: k => [192, 20, (g, o) => {
      const l = [['VOLT COLA', '#e8362a', '#f4f0e0'], ['RADIO KOP 170', '#16161c', '#ffc21a'], ['PNEUS TONNERRE', '#f4f0e0', '#1c3fa8'], ['BRASERO GRILL', '#ffc21a', '#16161c'], ['GRAND VACARME', '#1c3fa8', '#f4f0e0'], ['MASTIFF MOTORS', '#16161c', '#e8362a']];
      for (let j = 0; j < 2; j++) { const [t, f, c] = l[(k + j) % l.length], x = j * 96; o.R(g, f, x, 0, 96, 20); o.R(g, '#08080c', x, 0, 1, 20); plainText(g, t, x + 48, 10.5, 12, c, 'center'); }
    }],
    // hand-painted supporters' banner hanging from the roof: k = which one; plain background, border, stacked words (read vertically)
    bannerSupporter: k => [64, 160, (g, o) => {
      const l = [[['ALLEZ', 'NOUR !'], '#e8362a', '#f4f0e0'], [['ENZO', 'PLEIN', 'GAZ'], '#16161c', '#ffc21a'], [['JADE', 'REINE', 'DU MUR'], '#1c3fa8', '#f4f0e0'],
        [['KOP', '170'], '#ffc21a', '#16161c'], [['ON', 'VEUT', 'DU', 'BRUIT'], '#f4f0e0', '#e8362a'], [['MASTIFF', '4', 'EVER'], '#2ab84a', '#16161c']][k % 6], [words, f, c] = l;
      o.R(g, f, 0, 0, 64, 160); o.R(g, c, 3, 3, 58, 2); o.R(g, c, 3, 155, 58, 2);
      words.forEach((m, j) => plainText(g, m, 32, 80 + (j - (words.length - 1) / 2) * 30, m.length > 5 ? 12 : 20, c, 'center'));
    }],
    // pit bottom mud: nearly black sodden earth, lighter puddles (the reflection comes from the material), tire tracks
    mud: () => [64, 64, (g, o) => {
      const { R, rand, veil } = o; R(g, '#2a1c14', 0, 0, 64, 64);
      for (let i = 0; i < 300; i++) R(g, rand() < 0.5 ? '#22160f' : '#36261a', rand() * 64 | 0, rand() * 64 | 0, 1 + (rand() * 3 | 0), 1);
      for (let i = 0; i < 6; i++) { const x = rand() * 52 | 0, y = rand() * 56 | 0; R(g, '#38281e', x, y, 6 + (rand() * 8 | 0), 3 + (rand() * 4 | 0)); }
      veil(g, 0.35, () => { for (let i = 0; i < 4; i++) { const x = rand() * 58 | 0; R(g, '#000', x, 0, 2, 64); R(g, '#000', x + 4, 0, 2, 64); } });
    }, 6],
    // cube screen: the race standings
    boardStade: () => [256, 160, (g, o) => {
      const { R } = o; R(g, '#08080c', 0, 0, 256, 160); R(g, '#e8362a', 0, 0, 256, 26); plainText(g, 'GRAND VACARME', 128, 14, 18, '#f4f0e0', 'center');
      [['1', 'NOUR', '—', '#ffc21a'], ['2', 'VOUS', '+0.33', '#5ad0ff'], ['3', 'ENZO', '+0.92', '#f4f0e0'], ['4', 'JADE', '+2.10', '#f4f0e0']].forEach(([p, n, e, c], k) => {
        const y = 46 + k * 30; R(g, k & 1 ? '#14121a' : '#1c1a24', 4, y - 13, 248, 27); plainText(g, p, 14, y, 22, '#e8362a'); plainText(g, n, 46, y, 22, c); plainText(g, e, 246, y, 18, '#c8c0b4', 'right');
      });
    }],
    // flamethrower flame, in added light (black does not show): wide tongue at the bottom, tapering at the top, from white-yellow to red
    flame: () => [32, 64, (g, o) => {
      o.R(g, '#000', 0, 0, 32, 64);
      for (let y = 0; y < 64; y++) { const t = y / 63, l = 3 + 13 * Math.sin(Math.PI * Math.min(1, 0.15 + t * 0.85)) * (0.35 + 0.65 * t), c = (dl, col) => { if (l - dl > 0) o.R(g, col, Math.round(16 - l + dl), y, Math.round(2 * (l - dl)), 1); };
        c(0, t < 0.35 ? '#a01808' : '#e8401a'); c(3, t < 0.3 ? '#e8401a' : '#ff8a1a'); c(6, t < 0.45 ? '#ff8a1a' : '#ffd24a'); if (t > 0.6) c(9, '#fff4c8'); }
    }],
    // chase spotlight beam, in added light: bright under the lamp (top of the cone), fading as it reaches the ground
    beam: () => [4, 32, (g, o) => { for (let y = 0; y < 32; y++) { const v = Math.round(40 * (1 - y / 31) ** 2); o.R(g, `rgb(${v * 0.8 | 0},${v * 0.85 | 0},${v})`, 0, y, 4, 1); } }],
    // giant screen: two images on top of each other, the scenery shows one then the other
    screenGiant: () => [256, 128, (g, o) => {
      const { R } = o; R(g, '#08080c', 0, 0, 256, 128);
      R(g, '#e8362a', 0, 0, 256, 64); plainText(g, 'GRAND VACARME', 128, 24, 26, '#f4f0e0', 'center'); plainText(g, 'CE SOIR · COMPLET', 128, 49, 14, '#16161c', 'center');
      for (let x = -32; x < 256; x += 32) { g.fillStyle = '#ffc21a'; g.beginPath(); g.moveTo(x, 64); g.lineTo(x + 16, 64); g.lineTo(x + 48, 128); g.lineTo(x + 32, 128); g.fill(); }
      R(g, '#08080c', 40, 76, 176, 40); plainText(g, 'QUEL SAUT !', 128, 97, 26, '#ffc21a', 'center');
    }],
  });
})();
