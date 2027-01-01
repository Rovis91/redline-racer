// Textures of what lives and stands about in "extravaganza" (The Last Extravaganza 1929): completes the textures.js catalogue (same conventions: about 8 px per metre, `rand` only). Pale drawings are tinted by their material (shapes-extravaganza-living.js, LIVING_EXTRAVAGANZA.skin).
(() => {
  const grain = (g, { R, rand, veil }, n, a = 0.16, W = 32, H = W) => veil(g, a, () => { for (let i = 0; i < n; i++) R(g, i % 3 ? '#000' : '#fff', rand() * W | 0, rand() * H | 0, 1 + (rand() * 2 | 0), 1); });
  // painted bills, 64 x 96: [paper, ink, second ink, picture, lines]; the names are those of this world
  const BILLS = [['#731f35', '#f4e6ca', '#d4af57', 'sun', 'SOLSTICE', 'REVUE'], ['#161515', '#d4af57', '#a8324a', 'wheel', 'CABARET', 'ROUGE'], ['#101d30', '#f4e6ca', '#d4af57', 'moon', 'MOONLIGHT', 'CLUB'], ['#e8d8b4', '#101d30', '#a83a2a', 'liner', "L'ETOILE", "D'ORNO"], ['#125844', '#f4e6ca', '#d4af57', 'car', 'GRAND PRIX', 'BELLAMY'], ['#d4af57', '#161515', '#731f35', 'diamond', 'DIAMOND', 'EXHIBITION']];
  const PICTURE = {
    sun(g, { R }, a, b) { for (let k = -7; k < 8; k++) for (let r = 10; r < 40; r += 1) { const t = k / 7 * 1.45; R(g, k & 1 ? a : b, 32 + Math.sin(t) * r | 0, 66 - Math.cos(t) * r | 0, 2, 2); } R(g, b, 22, 58, 20, 9); R(g, b, 25, 55, 14, 3); },
    wheel(g, { R }, a, b) { for (let k = 0; k < 24; k++) { const t = k / 24 * 6.2832; R(g, a, 31 + Math.cos(t) * 22 | 0, 44 + Math.sin(t) * 22 | 0, 3, 3); if (k % 3 === 0) for (let r = 4; r < 20; r++) R(g, b, 32 + Math.cos(t) * r | 0, 45 + Math.sin(t) * r | 0, 2, 2); } },
    moon(g, { R }, a, b, paper) { for (let y = -20; y <= 20; y++) { const w = Math.sqrt(400 - y * y) | 0; R(g, b, 32 - w, 44 + y, 2 * w, 1); } for (let y = -17; y <= 17; y++) { const w = Math.sqrt(289 - y * y) | 0; R(g, paper, 40 - w, 41 + y, 2 * w, 1); } for (const [x, y] of [[44, 34], [50, 46], [40, 50]]) R(g, a, x, y, 2, 2); },
    liner(g, { R }, a, b) { for (let y = 0; y < 26; y++) R(g, a, 14 + y * 0.35 | 0, 42 + y, 36 - y * 0.7 | 0, 1); R(g, '#f4e6ca', 18, 36, 28, 6); for (const x of [21, 30, 39]) { R(g, b, x, 24, 5, 12); R(g, a, x, 22, 5, 4); } R(g, b, 8, 68, 48, 2); },
    car(g, { R }, a, b) { R(g, a, 10, 46, 42, 9); R(g, a, 14, 42, 18, 4); R(g, b, 48, 40, 5, 14); R(g, b, 30, 36, 2, 8); for (const x of [18, 46]) { R(g, '#161515', x - 6, 50, 12, 12); R(g, a, x - 3, 53, 6, 6); } for (let i = 0; i < 5; i++) R(g, b, 2, 34 + i * 7, 8 + i % 2 * 5, 1); },
    diamond(g, { R }, a, b) { for (let y = 0; y < 34; y++) { const w = y < 9 ? 12 + y : (34 - y) * 21 / 25; R(g, y < 9 ? '#fff6dc' : b, 32 - w | 0, 28 + y, 2 * w | 0, 1); } for (const k of [-9, 0, 9]) for (let y = 0; y < 25; y++) R(g, a, 32 + k * (1 - y / 25) | 0, 37 + y, 1, 1); R(g, a, 12, 36, 40, 1); }
  };
  const write = (g, s, x, y, w, c) => { const t = PIXEL.text(s, 's', c), k = Math.min(1, w / t.w); g.drawImage(t.c, t.p, 0, t.w, t.c.height, Math.round(x + (w - t.w * k) / 2), y, Math.round(t.w * k), t.c.height); };
  Object.assign(TEXTURES, {
    // painted, woven or cast matter, nearly white, to be tinted; 2 m per tile
    matterLivingExtravaganza: () => [16, 16, (g, o) => { const { R, rand, veil } = o; R(g, '#fff', 0, 0, 16, 16); veil(g, 0.07, () => { for (let i = 0; i < 9; i++) R(g, '#000', rand() * 13 | 0, rand() * 13 | 0, 2 + rand() * 4 | 0, 1 + rand() * 3 | 0); }); grain(g, o, 18, 0.1, 16); }, 2],
    // lacquer of the cars: clean, a broad pale sweep; 3 m per tile
    lacquerExtravaganza: () => [16, 16, (g, o) => { const { R, veil } = o; R(g, '#f4f4f2', 0, 0, 16, 16); veil(g, 0.5, () => R(g, '#fff', 0, 9, 16, 4)); veil(g, 0.06, () => R(g, '#000', 0, 0, 16, 4)); grain(g, o, 8, 0.05, 16); }, 3],
    // leaves, pale: clumps dark below and light above; 2 m per tile
    leavesExtravaganza: () => [32, 32, (g, { R, rand, veil }) => { R(g, '#cfd2c0', 0, 0, 32, 32); veil(g, 0.34, () => { for (let i = 0; i < 80; i++) { const x = rand() * 32 | 0, y = rand() * 32 | 0, d = i % 2 ? 1 : -1; for (let k = 0; k < 3; k++) { R(g, '#0c1608', x + k * d, y + k + 1, 1, 1); if (k < 2) R(g, '#ffffc8', x + k * d, y + k, 1, 1); } } }); veil(g, 0.3, () => { for (let i = 0; i < 40; i++) R(g, '#0c1608', rand() * 32 | 0, rand() * 32 | 0, 2, 2); }); }, 4],
    // needles and clipped box: a finer, tighter grain; 2 m per tile
    yewExtravaganza: () => [32, 32, (g, { R, rand, veil }) => { R(g, '#c6ccba', 0, 0, 32, 32); veil(g, 0.3, () => { for (let i = 0; i < 260; i++) R(g, i % 3 ? '#08120a' : '#f0ffd0', rand() * 32 | 0, rand() * 32 | 0, 1, 1 + (rand() * 2 | 0)); }); }, 3],
    // bark; 2 m per tile
    barkLivingExtravaganza: () => [16, 32, (g, { R, rand, veil }) => { R(g, '#d6cec0', 0, 0, 16, 32); veil(g, 0.4, () => { for (let i = 0; i < 26; i++) R(g, i % 4 ? '#1c120a' : '#fff6e0', rand() * 16 | 0, rand() * 30 | 0, 1, 3 + rand() * 7 | 0); }); }, 2],
    // bark of the plane tree, in flaking patches; 2 m per tile
    planebarkExtravaganza: () => [16, 32, (g, { R, rand }) => { R(g, '#b0a684', 0, 0, 16, 32); for (let i = 0; i < 22; i++) R(g, ['#8c8466', '#d6ceae', '#6e6a50', '#c2b894'][i % 4], rand() * 14 | 0, rand() * 29 | 0, 2 + rand() * 4 | 0, 2 + rand() * 4 | 0); }, 2],
    // bunches of flowers, pale petals over the shade between them; 2 m per tile
    bloomExtravaganza: () => [32, 32, (g, { R, rand }) => { R(g, '#8a8f78', 0, 0, 32, 32); for (let i = 0; i < 70; i++) { const x = rand() * 31 | 0, y = rand() * 31 | 0; R(g, '#c8c4bc', x, y, 3, 3); R(g, '#fff', x, y, 2, 2); } }, 2],
    // planks; 2 m per tile
    plankLivingExtravaganza: () => [32, 32, (g, o) => { const { R, rand, veil } = o; R(g, '#e8e0d0', 0, 0, 32, 32); for (let x = 0; x < 32;) { const w = 4 + (rand() * 3 | 0); veil(g, 0.14, () => R(g, rand() < 0.5 ? '#000' : '#fff', x, 0, w, 32)); veil(g, 0.45, () => R(g, '#1a0e06', x, 0, 1, 32)); x += w; } grain(g, o, 40, 0.14); }, 2],
    // canvas in broad stripes, `c` and ivory; 1 m per pair of stripes
    stripesExtravaganza: (c = '#731f35') => [16, 16, (g, o) => { const { R, veil } = o; R(g, '#f0e4cc', 0, 0, 16, 16); R(g, c, 0, 0, 8, 16); veil(g, 0.14, () => R(g, '#000', 7, 0, 1, 16)); grain(g, o, 10, 0.05, 16); }, 1],
    // pale dressed stone and marble; 4 m per tile
    marbleLivingExtravaganza: () => [32, 32, (g, o) => { const { R, rand, veil } = o; R(g, '#f2ece0', 0, 0, 32, 32); veil(g, 0.16, () => { for (let i = 0; i < 7; i++) { let x = rand() * 32 | 0, y = rand() * 32 | 0; for (let k = 0; k < 9; k++) { R(g, '#4a4438', x & 31, y & 31, 2, 1); x += 1 + (rand() * 2 | 0); y += rand() < 0.5 ? 1 : 0; } } }); grain(g, o, 36, 0.1); }, 4],
    // sea rock, split and wet at the foot; 8 m per tile
    rockExtravaganza: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#b4aea4', 0, 0, 64, 64); veil(g, 0.2, () => { for (let i = 0; i < 26; i++) R(g, i % 2 ? '#000' : '#fff', rand() * 56 | 0, rand() * 60 | 0, 5 + rand() * 12 | 0, 2 + rand() * 4 | 0); }); veil(g, 0.4, () => { for (let i = 0; i < 9; i++) { let x = rand() * 64 | 0, y = rand() * 50 | 0; for (let k = 0; k < 10; k++) { R(g, '#1c1a18', x & 63, y & 63, 1, 2); y += 1; x += rand() < 0.5 ? 1 : 0; } } }); grain(g, o, 240, 0.18, 64); }, 8],
    // newspapers and magazines side by side on a rack, 2 x 1 m
    pressExtravaganza: () => [64, 32, (g, { R, rand }) => { R(g, '#3a2a1c', 0, 0, 64, 32); for (let j = 0; j < 2; j++) for (let i = 0; i < 8; i++) { const x = i * 8 + 1, y = j * 16 + 2, c = ['#f0e6cc', '#a83a2a', '#e8dcc0', '#d4af57', '#f4ead4', '#125844', '#ece0c4', '#24406a'][(i + j * 3) % 8]; R(g, c, x, y, 6, 12); R(g, '#161515', x + 1, y + 1, 4, 2); if (i & 1) R(g, '#f4e6ca', x + 1, y + 5, 4, 5); else for (let k = 5; k < 11; k += 2) R(g, '#6a6050', x + 1, y + k, 3 + (rand() * 2 | 0), 1); } }],
    billExtravaganza: (k = 0) => [64, 96, (g, o) => { const { R, veil } = o, [paper, ink, two, pic, a, b] = BILLS[k % BILLS.length]; R(g, paper, 0, 0, 64, 96); R(g, two, 2, 2, 60, 1); R(g, two, 2, 93, 60, 1); R(g, two, 2, 2, 1, 92); R(g, two, 61, 2, 1, 92); for (let i = 0; i < 4; i++) { R(g, two, 4 + i, 4, 1, 9 - i * 2); R(g, two, 59 - i, 4, 1, 9 - i * 2); } PICTURE[pic](g, o, ink, two, paper); R(g, paper, 3, 70, 58, 23); write(g, a, 5, 71, 54, ink); write(g, b, 8, 81, 48, two); veil(g, 0.1, () => R(g, '#000', 0, 47, 64, 1)); }]
  });
})();
