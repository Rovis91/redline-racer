// Textures specific to "touge" (Karasu-tōge): completes the textures.js catalogue, same conventions. See docs/methods/SCENERY.md.
(() => {
  Object.assign(TEXTURES, {
    // neutral grain of everything that grows and of the small stones: short light and dark dabs; the colour comes from the vertices (shapes-touge-sculpt.js), so the whole forest is one material
    forestTouge: () => [64, 64, (g, { R, rand, veil }) => { R(g, '#d6d6d6', 0, 0, 64, 64);
      veil(g, 0.3, () => { for (let i = 0; i < 420; i++) R(g, rand() < 0.55 ? '#5a5a5a' : '#ffffff', rand() * 64 | 0, rand() * 64 | 0, 1 + (rand() * 4 | 0), 1 + (rand() * 2 | 0)); }); }, 4],
    // forest floor under the moon: needles, moss cushions, fallen leaves (10 m per tile on the terrain)
    floorTouge: (base, dark, light, leaf) => [128, 128, (g, { R, rand, veil }) => { R(g, base, 0, 0, 128, 128);
      veil(g, 0.4, () => { for (let i = 0; i < 90; i++) { const x = rand() * 128 | 0, y = rand() * 128 | 0, r = 3 + rand() * 8; for (let k = 0; k < 7; k++) R(g, i % 5 < 3 ? dark : light, x + (rand() - 0.5) * r * 2 | 0, y + (rand() - 0.5) * r * 2 | 0, 2 + rand() * r | 0, 1 + rand() * 3 | 0); } });
      veil(g, 0.7, () => { for (let i = 0; i < 380; i++) R(g, [dark, light, light, leaf][rand() * 4 | 0], rand() * 128 | 0, rand() * 128 | 0, 1 + (rand() * 2 | 0), 1); }); }],
    // mountain rock: beds a little out of level, broken joints, moss on the ledges
    rockTouge: (base, dark, light, moss) => [64, 64, (g, { R, rand, veil }) => { R(g, base, 0, 0, 64, 64);
      for (let y = 0; y < 64;) { const h = 5 + (rand() * 9 | 0); veil(g, 0.35, () => { for (let x = 0; x < 64;) { const w = 6 + (rand() * 16 | 0); R(g, rand() < 0.5 ? dark : light, x, y, w, h); x += w; } }); veil(g, 0.6, () => { for (let x = 0; x < 64; x += 4) if (rand() < 0.75) R(g, dark, x, y + (rand() * 2 | 0), 4, 1); }); y += h; }
      veil(g, 0.5, () => { for (let i = 0; i < 26; i++) R(g, moss, rand() * 64 | 0, rand() * 64 | 0, 3 + (rand() * 7 | 0), 1 + (rand() * 2 | 0)); for (let i = 0; i < 160; i++) R(g, rand() < 0.5 ? dark : light, rand() * 64 | 0, rand() * 64 | 0, 1 + (rand() * 2 | 0), 1); }); }, 8],
    // retaining wall of squared stones laid on their corner (kenchi masonry): 1.1 m diamonds, mossy joints; 4.5 m per tile
    kenchiTouge: () => [64, 64, (g, { R, rand, veil }) => { R(g, '#6c706a', 0, 0, 64, 64); const T = Array.from({ length: 64 }, () => rand());
      for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const a = (x + y) & 15, b = (x - y + 64) & 15, k = T[((x + y) >> 4 & 3) * 4 + ((x - y + 64) >> 4 & 3)]; R(g, a === 0 || b === 0 ? '#353b35' : a === 1 || b === 15 ? '#8c9288' : ['#5c605a', '#6c7068', '#7c8078', '#646c5e'][k * 4 | 0], x, y, 1, 1); }
      veil(g, 0.4, () => { for (let i = 0; i < 40; i++) R(g, '#3c5a34', rand() * 64 | 0, rand() * 64 | 0, 2 + (rand() * 4 | 0), 1 + (rand() * 3 | 0)); }); }],
    // sprayed concrete behind its wire mesh: pale grey skin, broad diamond mesh pressed into it, rust and water stains; 8 m per tile
    shotcreteTouge: () => [64, 64, (g, { R, rand, veil }) => { R(g, '#5c625c', 0, 0, 64, 64);
      veil(g, 0.3, () => { for (let i = 0; i < 70; i++) R(g, rand() < 0.5 ? '#3a403a' : '#7a807a', rand() * 64 | 0, rand() * 64 | 0, 3 + (rand() * 8 | 0), 2 + (rand() * 5 | 0)); });
      veil(g, 0.4, () => { for (let y = 0; y < 64; y++) for (const s of [1, -1]) for (let k = 0; k < 8; k++) R(g, '#252a28', (k * 8 + s * (y >> 0) + 128) & 63, y, 1, 1); });
      veil(g, 0.35, () => { for (let i = 0; i < 9; i++) R(g, i & 1 ? '#33452c' : '#4a3a2a', rand() * 62 | 0, rand() * 30 | 0, 1 + (rand() * 2 | 0), 12 + (rand() * 22 | 0)); }); }],
    // thick thatch of the farmhouses: layers of straw, moss on the lower ones
    thatchTouge: () => [64, 64, (g, { R, rand, veil }) => { R(g, '#8a7c60', 0, 0, 64, 64); veil(g, 0.4, () => { for (let i = 0; i < 260; i++) R(g, rand() < 0.5 ? '#4a4030' : '#b0a07c', rand() * 64 | 0, rand() * 64 | 0, 1, 3 + (rand() * 6 | 0)); for (let y = 0; y < 64; y += 13) R(g, '#3a3226', 0, y, 64, 1); for (let i = 0; i < 24; i++) R(g, '#4e6a3a', rand() * 60 | 0, rand() * 64 | 0, 3 + (rand() * 6 | 0), 2); }); }, 4],
    // short door curtain of the tea house: indigo cloth in four panels, a white ring on each
    norenTouge: () => [64, 16, (g, { R }) => { R(g, '#2c3f7a', 0, 0, 64, 16); for (let x = 0; x < 64; x += 16) { R(g, '#0c1020', x, 3, 1, 13); R(g, '#e8e6da', x + 5, 5, 7, 7); R(g, '#2c3f7a', x + 7, 7, 3, 3); } }],
    // mist layer: a soft white patch, transparent at the edges (tinted and dosed at placement)
    haze: () => [64, 64, g => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.85)'); r.addColorStop(0.6, 'rgba(255,255,255,.3)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }],
    // diamond warning sign: yellow, black border, black text; outside the diamond transparent (material in alphaTest)
    diamond: txt => [32, 32, g => {
      const l = (c, m) => { g.fillStyle = c; g.beginPath(); g.moveTo(16, m); g.lineTo(32 - m, 16); g.lineTo(16, 32 - m); g.lineTo(m, 16); g.fill(); }; l('#101010', 0); l('#ffd400', 2);
      g.fillStyle = '#101010'; g.font = 'bold 9px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 16, 17, 22);
    }],
    // vermilion lacquered wood of the torii: grain, lacquer worn and flaking in places
    vermilion: () => [64, 64, (g, o) => {
      const { R, rand, veil } = o; R(g, '#c8321c', 0, 0, 64, 64);
      veil(g, 0.25, () => { for (let i = 0; i < 80; i++) R(g, rand() < 0.6 ? '#000' : '#fff', rand() * 64 | 0, rand() * 64 | 0, 1, 4 + rand() * 16 | 0); });
      veil(g, 0.5, () => { for (let i = 0; i < 12; i++) R(g, '#3a2418', rand() * 64 | 0, rand() * 64 | 0, 1 + (rand() * 3 | 0), 1 + (rand() * 2 | 0)); });
    }, 4],
    // mossy stone of the steps and lanterns: gray courses, moss on top
    stoneMoss: () => [64, 64, (g, o) => {
      const { R, rand, veil } = o; R(g, '#7a7c72', 0, 0, 64, 64);
      for (let i = 0; i < 220; i++) R(g, rand() < 0.5 ? '#6a6c64' : '#8a8c82', rand() * 64 | 0, rand() * 64 | 0, 1 + (rand() * 3 | 0), 1);
      veil(g, 0.35, () => { for (let y = 0; y < 64; y += 16) { R(g, '#2a2c26', 0, y, 64, 1); for (let x = (y & 16); x < 64; x += 32) R(g, '#2a2c26', x, y, 1, 16); } });
      veil(g, 0.5, () => { for (let i = 0; i < 50; i++) R(g, '#3e6228', rand() * 64 | 0, rand() * 64 | 0, 2 + (rand() * 6 | 0), 1 + (rand() * 2 | 0)); });
    }, 4],
    // winter coat of the sika deer: gray-brown, dark dorsal stripe, a few pale spots
    furCoat: () => [32, 32, (g, o) => {
      const { R, rand, veil } = o; R(g, '#6a4c34', 0, 0, 32, 32); R(g, '#3a281c', 0, 0, 32, 4);
      veil(g, 0.3, () => { for (let i = 0; i < 90; i++) R(g, rand() < 0.5 ? '#000' : '#a88a6a', rand() * 32 | 0, rand() * 32 | 0, 1, 2); });
      veil(g, 0.4, () => { for (let i = 0; i < 14; i++) R(g, '#d8c8a8', rand() * 32 | 0, 5 + rand() * 12 | 0, 1, 1); });
    }],
    // temple tiles (kawara): rows of round bluish-gray tiles, dark joints, moon glints on the curves
    tileTemple: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#3a4048', 0, 0, 64, 64);
      for (let x = 0; x < 64; x += 6) { R(g, '#4c545e', x, 0, 4, 64); R(g, '#6a7480', x + 1, 0, 1, 64); R(g, '#1c2026', x + 5, 0, 1, 64); } for (let y = 0; y < 64; y += 8) R(g, '#1c2026', 0, y, 64, 1);
      veil(g, 0.2, () => { for (let i = 0; i < 60; i++) R(g, rand() < 0.5 ? '#000' : '#8a949e', rand() * 64 | 0, rand() * 64 | 0, 2, 1); }); }, 4],
    // shōji lit from inside: warm paper, dark wooden lattice
    shoji: () => [64, 32, (g, o) => { const { R } = o; R(g, '#ffd9a0', 0, 0, 64, 32); for (let x = 0; x < 64; x += 8) R(g, '#4a2c1a', x, 0, 1, 32); for (let y = 0; y < 32; y += 6) R(g, '#4a2c1a', 0, y, 64, 1); R(g, '#2a1a10', 0, 0, 64, 2); }, 4],
    // dark wood of the pavilions: vertical boards, grain
    woodTemple: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#3a2418', 0, 0, 64, 64); for (let x = 0; x < 64; x += 8) R(g, '#22140c', x, 0, 1, 64);
      veil(g, 0.25, () => { for (let i = 0; i < 90; i++) R(g, rand() < 0.6 ? '#000' : '#6a4a32', rand() * 64 | 0, rand() * 64 | 0, 1, 4 + rand() * 12 | 0); }); }, 4],
    // raked gravel of the courtyard: pale gray, rake furrows (light crest, dark hollow) that undulate a little
    gravel: () => [64, 64, (g, o) => { const { R, rand } = o; R(g, '#4a4c48', 0, 0, 64, 64); for (let i = 0; i < 300; i++) R(g, rand() < 0.5 ? '#444642' : '#52544e', rand() * 64 | 0, rand() * 64 | 0, 2, 2); for (let y = 0; y < 64; y += 8) for (let x = 0; x < 64; x++) { const d = Math.round(Math.sin(x / 10.2) * 1.5); R(g, '#5c5e58', x, (y + d + 64) % 64, 1, 2); R(g, '#3a3c38', x, (y + d + 3 + 64) % 64, 1, 2); } }, 4], // furrows every 0.5 m, low contrast: no moiré seen from afar
  });
})();
