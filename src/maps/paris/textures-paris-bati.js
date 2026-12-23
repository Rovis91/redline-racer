// Textures of the "paris" buildings, trees and street furniture: completes textures-paris.js (same conventions). Pale drawings: the shapes carry the tint of each building in their vertex colours. See docs/ASSET-GENERATION.md.
(() => {
  const grain = (g, { R, rand, veil }, n, a, w, h = w) => veil(g, a, () => { for (let i = 0; i < n; i++) R(g, i % 3 ? '#000' : '#fff', rand() * w | 0, rand() * h | 0, 1 + (rand() * 2 | 0), 1); });
  const LIT = [[2, 0], [5, 1], [6, 1], [0, 2], [3, 3]]; // cells of the window sheet with a lamp on, [column, storey]
  Object.assign(TEXTURES, {
    // sheet of the façades, 256 px = 8 bays of 2.67 m. Rows 0 to 3 (32 px each): storeys of 3.15 m, tall French windows, opening between 9 and 23 px across, 7 and 29 px down (shapes-paris-bati.js cuts the stone there);
    // 128 to 181: ground floors of 4.4 m (barred windows, carriage doors); from 192: dormer window (0), louvred shutter (32). lit = the same sheet with only the lamps on black, for the glow
    facadesParis: lit => [256, 256, (g, o) => {
      const { R, rand, veil } = o; R(g, lit ? '#000' : '#f1ebdf', 0, 0, 256, 256);
      if (!lit) { for (let y = 0; y < 192; y += 4) veil(g, 0.07, () => R(g, '#000', 0, y, 256, 1)); grain(g, o, 900, 0.07, 256, 192); }
      const pane = (x, y, w, h, on, kind) => { // one glazed opening: frame, two leaves, small panes, curtains, the sky in the upper glass
        if (lit) { if (on) { R(g, '#e0903a', x + 1, y + 1, w - 2, h - 1); R(g, '#ffd98a', x + 3, y + 2, w - 6, (h * 0.6) | 0); R(g, '#000', x + (w >> 1) - 1, y, 2, h); R(g, '#000', x, y + (h >> 1), w, 1); } return; }
        R(g, '#d9d4c8', x, y, w, h); R(g, '#3c4a5c', x + 1, y + 1, w - 2, h - 2); veil(g, 0.55, () => { R(g, '#8fa0bc', x + 1, y + 1, w - 2, (h * 0.3) | 0); R(g, '#c79aa0', x + 1, y + 1 + ((h * 0.3) | 0), w - 2, 2); });
        if (kind < 4) { R(g, '#cfc8b8', x + 1, y + 2, 2, h - 3); R(g, '#cfc8b8', x + w - 3, y + 2, 2, h - 3); } else if (kind < 6) R(g, '#b9b2a2', x + 1, y + 1, w - 2, h * 0.45 | 0);
        R(g, '#e8e3d6', x + (w >> 1) - 1, y, 2, h); for (const k of [0.3, 0.62]) R(g, '#e8e3d6', x, y + (h * k | 0), w, 1); };
      for (let f = 0; f < 4; f++) for (let c = 0; c < 8; c++) { pane(c * 32 + 9, f * 32 + 7, 14, 22, LIT.some(([a, b]) => a === c && b === f), rand() * 8 | 0); if (!lit) veil(g, 0.25, () => { R(g, '#000', c * 32 + 8, f * 32 + 6, 1, 24); R(g, '#000', c * 32 + 23, f * 32 + 6, 1, 24); }); }
      for (let c = 0; c < 8; c++) { const x = c * 32, door = c === 1 || c === 5; // the opening starts 0.4 m above the ground, a door on it
        if (!lit) for (let y = 128; y < 181; y += 6) veil(g, 0.22, () => R(g, '#000', x, y, 32, 1));
        if (door) { if (lit) continue; R(g, '#8c7f68', x + 3, 136, 26, 45); R(g, c === 1 ? '#23493c' : '#5a2a20', x + 5, 138, 22, 43); veil(g, 0.35, () => { for (const k of [6, 17]) for (const [y, h] of [[140, 11], [154, 11], [168, 10]]) { R(g, '#fff', x + k, y, 9, 1); R(g, '#fff', x + k, y, 1, h); R(g, '#000', x + k, y + h, 9, 1); } R(g, '#000', x + 15, 138, 2, 43); }); R(g, '#d8b050', x + 13, 160, 2, 2); }
        else { pane(x + 7, 140, 18, 32, c === 3, c); if (!lit) { for (let k = x + 9; k < x + 24; k += 4) R(g, '#23262c', k, 152, 1, 20); R(g, '#23262c', x + 7, 152, 18, 1); R(g, '#c9bfa8', x + 5, 172, 22, 2); } } }
      pane(4, 198, 24, 34, 0, 1); if (!lit) { R(g, '#e9e2d2', 0, 192, 4, 40); R(g, '#e9e2d2', 28, 192, 4, 40); R(g, '#e9e2d2', 0, 192, 32, 6); } // dormer
      if (!lit) { R(g, '#ffffff', 32, 192, 16, 48); veil(g, 0.35, () => { for (let y = 194; y < 238; y += 2) if (y !== 214) R(g, '#000', 34, y, 12, 1); }); } // shutter, tinted by the shape
    }],
    // wrought-iron railing, 2 m x 1 m, cut out: scrolls between two rails; more iron than air, so that far away it stays a dark band
    gardeCorpsParis: () => [64, 32, (g, { R }) => { g.clearRect(0, 0, 64, 32); const c = '#23262e'; R(g, c, 0, 0, 64, 4); R(g, c, 0, 28, 64, 4); R(g, c, 0, 7, 64, 2);
      for (let x = 0; x < 64; x += 16) { R(g, c, x, 0, 4, 32); R(g, c, x + 9, 8, 2, 20); g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); g.arc(x + 10, 15, 4, 0, 6.2832); g.stroke(); g.beginPath(); g.arc(x + 10, 23, 4, 0, 6.2832); g.stroke(); } }],
    // pale limestone in 40 cm courses, thin joints, a few stains under the ledges; 4 m per tile
    pierreParis: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#f1ebdf', 0, 0, 64, 64); for (let y = 0, k = 0; y < 64; y += 8, k++) { for (let x = k & 1 ? 0 : 10; x < 64; x += 21) { veil(g, 0.05, () => R(g, rand() < 0.5 ? '#000' : '#fff', x, y, 21, 8)); veil(g, 0.14, () => R(g, '#000', x, y, 1, 8)); } veil(g, 0.2, () => R(g, '#000', 0, y, 64, 1)); }
      grain(g, o, 260, 0.08, 64); }, 4],
    // roof sheets with standing seams every 50 cm, tinted zinc grey, slate blue or tile red by the shape; 4 m per tile
    toitParis: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#e8ebef', 0, 0, 64, 64); for (let x = 0; x < 64; x += 8) { veil(g, 0.1, () => R(g, rand() < 0.5 ? '#000' : '#fff', x, 0, 8, 64)); veil(g, 0.3, () => R(g, '#000', x, 0, 1, 64)); veil(g, 0.5, () => R(g, '#fff', x + 1, 0, 1, 64)); }
      veil(g, 0.14, () => { for (let y = 5; y < 64; y += 13) R(g, '#000', 0, y, 64, 1); for (let i = 0; i < 14; i++) R(g, '#4a3a2a', rand() * 64 | 0, rand() * 50 | 0, 1, 5 + rand() * 12 | 0); }); }, 4],
    // paint, cloth, iron: a white grain that takes any tint; 2 m per tile
    grainParis: () => [32, 32, (g, o) => { o.R(g, '#f4f4f4', 0, 0, 32, 32); grain(g, o, 110, 0.035, 32); }, 2],
    // all the shopfronts on one sheet, two columns of 256 x 88 px: the drawing shopfront (textures-paris.js), one per trade of G = [[trade, sign, woodwork, lettering], …]
    devanturesParis: G => [512, Math.ceil(G.length / 2) * 88, (g, o) => { const t = document.createElement('canvas'); t.width = 256; t.height = 88; const c = t.getContext('2d'); G.forEach((a, k) => { TEXTURES.shopfront(...a)[2](c, o); g.drawImage(t, (k & 1) * 256, (k >> 1) * 88); }); }],
    // foliage of the plane trees: broad leaves catching the light over a darker inside; 2 m per tile
    feuillePlatane: () => [64, 64, (g, { R, rand, veil }) => { R(g, '#566f3e', 0, 0, 64, 64); veil(g, 0.5, () => { for (let i = 0; i < 90; i++) R(g, ['#2f4a26', '#3f5e2e', '#456a30'][i % 3], rand() * 62 | 0, rand() * 62 | 0, 3 + rand() * 4 | 0, 2 + rand() * 3 | 0); });
      veil(g, 0.75, () => { for (let i = 0; i < 80; i++) { const x = rand() * 61 | 0, y = rand() * 61 | 0; R(g, ['#7d9750', '#95a55c', '#6d8a48'][i % 3], x, y, 3, 1); R(g, '#7c9c4c', x + 1, y + 1, 2, 1); } }); }, 3],
    // bark of the plane tree: scales fallen in large patches, cream and olive on grey; 2 m per tile
    ecorcePlatane: () => [32, 32, (g, o) => { const { R, rand } = o; R(g, '#8d8670', 0, 0, 32, 32); for (let i = 0; i < 26; i++) { const x = rand() * 28 | 0, y = rand() * 28 | 0, w = 3 + rand() * 5 | 0, h = 3 + rand() * 6 | 0; R(g, ['#d8cda6', '#b9b184', '#6d6a52', '#a59d7c'][i % 4], x, y, w, h); R(g, '#5d5843', x, y + h, w, 1); } grain(g, o, 60, 0.12, 32); }, 2],
    // rows of second-hand books and prints, spines of every colour; 1 m per tile
    livresParis: () => [32, 32, (g, { R, rand }) => { R(g, '#3a2c20', 0, 0, 32, 32); for (let y = 1; y < 32; y += 8) for (let x = 0; x < 32;) { const w = 2 + (rand() * 3 | 0), h = 5 + (rand() * 2 | 0); R(g, ['#b8402e', '#e8dcc0', '#2f5a86', '#d8a83a', '#4a7a4a', '#7a3a5a', '#efe8d6'][rand() * 7 | 0], x, y + 7 - h, w - 1, h); x += w; } }, 1],
    // embankment wall: large grey-gold blocks of 60 cm x 1.5 m, black joints, soot at the top of each course, a few ferns; 8 m per tile
    quaiParis: () => [128, 128, (g, o) => { const { R, rand, veil } = o; R(g, '#a99c86', 0, 0, 128, 128); for (let y = 0, k = 0; y < 128; y += 10.67, k++) for (let x = k & 1 ? -12 : 0; x < 128; x += 24) { const Y = y | 0; veil(g, 0.13, () => R(g, rand() < 0.5 ? '#000' : '#fff', x, Y, 24, 10)); veil(g, 0.4, () => { R(g, '#2a2418', x, Y, 24, 1); R(g, '#2a2418', x, Y, 1, 11); }); veil(g, 0.25, () => R(g, '#fff', x + 1, Y + 1, 22, 1)); }
      veil(g, 0.16, () => { for (let i = 0; i < 26; i++) R(g, '#1a160e', rand() * 128 | 0, rand() * 90 | 0, 1 + (rand() * 2 | 0), 8 + rand() * 30 | 0); }); grain(g, o, 800, 0.09, 128); }, 8],
  });
})();
