// Textures specific to "lune": completes the textures.js catalogue (same conventions: 8 px per metre, a base tone, grain, joints, wear; `rand` only). See docs/ASSET-GENERATION.md.
// These are the shared materials of the map (docs/proposals/lunar-outpost/AMBIANCE-V2.html): each one is used by several asset families, so each tint is one draw pass for the whole map.
(() => {
  const grain = (g, { R, rand, veil }, n, a = 0.18, s = 64) => veil(g, a, () => { for (let i = 0; i < n; i++) R(g, i % 3 ? '#000' : '#fff', rand() * s | 0, rand() * s | 0, 1 + (rand() * 2 | 0), 1); });
  Object.assign(TEXTURES, {
    // regolith: slate-grey dust, 20 m per tile (12.8 px/m) laid from above: fine grain, soft mottling, craterlets and pebbles lit from the side of the map's sun (th.orb.dir: from the top left of the drawing), so the ground has the same light as the relief
    regolitheLune: (c = '#747988') => [256, 256, (g, o) => { const { R, rand, veil } = o; R(g, c, 0, 0, 256, 256);
      veil(g, 0.05, () => { for (let i = 0; i < 90; i++) R(g, i & 1 ? '#fff' : '#000', rand() * 256 | 0, rand() * 256 | 0, 10 + rand() * 26 | 0, 6 + rand() * 16 | 0); });
      veil(g, 0.13, () => { for (let i = 0; i < 5200; i++) R(g, i % 5 < 3 ? '#000' : '#fff', rand() * 256 | 0, rand() * 256 | 0, 1 + (rand() * 2 | 0), 1); });
      for (let i = 0; i < 46; i++) { const r = 2 + 9 * rand() ** 3, x = 12 + rand() * 232, y = 12 + rand() * 232; // a craterlet: shadow under its near lip, light on its far wall, a pale lip
        for (let py = -r - 2; py <= r + 2; py++) for (let px = -r - 2; px <= r + 2; px++) { const q = Math.hypot(px, py) / r, l = (px + py) / r / 1.41; if (q < 1) veil(g, 0.34 * Math.abs(l) * (0.4 + q), () => R(g, l < 0 ? '#000' : '#fff', x + px | 0, y + py | 0, 1, 1)); else if (q < 1 + 1.6 / r) veil(g, 0.2, () => R(g, l < 0.2 ? '#fff' : '#000', x + px | 0, y + py | 0, 1, 1)); } }
      for (let i = 0; i < 150; i++) { const x = rand() * 250 | 0, y = rand() * 250 | 0, s = 1 + (rand() * 2.4 | 0); veil(g, 0.42, () => R(g, '#000', x + s, y + s, s + 1, s)); veil(g, 0.32, () => R(g, '#fff', x, y, s, s)); } }, 20],
    // rock and dust of the sculpted relief, the tint in the vertices: near white, a mineral grain, short chips, no line; 8 m per tile
    mineralLune: () => [128, 128, (g, o) => { const { R, rand, veil } = o; R(g, '#f2f2f2', 0, 0, 128, 128);
      veil(g, 0.1, () => { for (let i = 0; i < 70; i++) R(g, i % 3 ? '#000' : '#fff', rand() * 128 | 0, rand() * 128 | 0, 4 + rand() * 12 | 0, 3 + rand() * 7 | 0); });
      veil(g, 0.24, () => { for (let i = 0; i < 260; i++) R(g, i % 4 ? '#000' : '#fff', rand() * 128 | 0, rand() * 128 | 0, 1 + (rand() * 4 | 0), 1 + (rand() * 2 | 0)); });
      grain(g, o, 900, 0.1, 128); }, 8],
    // painted sheet metal, cloth and concrete of the colony, the tint in the vertices: near white, panels of 1 and 2 m with a thin joint, rivets, scuffs, dust; 4 m per tile, 16 px/m
    peintureLune: () => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, '#f6f6f6', 0, 0, 64, 64);
      veil(g, 0.07, () => { for (let y = 0; y < 64; y += 16) for (let x = 0; x < 64; x += 32) R(g, rand() < 0.6 ? '#000' : '#fff', x + (y & 16), y, 32, 16); });
      veil(g, 0.34, () => { for (let y = 0; y < 64; y += 32) R(g, '#20242c', 0, y, 64, 1); for (let y = 0; y < 64; y += 32) for (let x = 0; x < 64; x += 32) R(g, '#20242c', x + (y & 32 ? 16 : 0), y, 1, 32); });
      veil(g, 0.16, () => { for (let y = 3; y < 64; y += 32) for (let x = 2; x < 64; x += 8) R(g, '#000', x, y, 1, 1); });
      veil(g, 0.13, () => { for (let i = 0; i < 26; i++) R(g, i % 3 ? '#000' : '#fff', rand() * 62 | 0, rand() * 60 | 0, 1 + (rand() * 3 | 0), 1 + (rand() * 2 | 0)); }); grain(g, o, 120, 0.06); }, 4],
    // what an impact threw out, c = its tint (transparent background, alphaTest): solid along the lip (top of the drawing), then patches, then scattered dabs outward. Laid as a ring round a crater or as a ray
    eclatsLune: (c = '#b4b9c6') => [128, 64, (g, { R, rand, veil }) => { for (let y = 0; y < 64; y++) { const t = y / 64, k = t < 0.12 ? 1 : (1 - t) ** 1.7 * 0.95; for (let x = 0; x < 128; x += 2) { const q = Math.sin(x * 0.147 + Math.sin(y * 0.2)) * 0.5 + Math.sin(x * 0.049 * 7 + 2) * 0.3; if (rand() < k * (0.86 + 0.5 * q)) R(g, c, x, y, 2 + (rand() * 3 | 0), 1 + (rand() * 2 | 0)); } }
      veil(g, 0.12, () => { for (let i = 0; i < 300; i++) R(g, i & 1 ? '#000' : '#fff', rand() * 128 | 0, rand() * 12 | 0, 2, 1); }); }, 16],
    // prints left in the dust (transparent background, alphaTest). A rover's two tracks, 3.2 m wide, 3.2 m per tile: pressed cleats between two thin pushed-up edges. Boot prints, 1 m wide, 2 m per tile: one pace of 1 m
    ornieresLune: () => [32, 32, (g, { R }) => { for (const x of [2, 24]) { for (let y = 0; y < 32; y += 4) { R(g, '#3f444f', x, y, 6, 2); R(g, '#5a5f6b', x, y + 2, 6, 2); } R(g, '#a2a7b4', x + 6, 0, 1, 32); } }, 3.2],
    pasLune: () => [16, 32, (g, { R }) => { for (const [x, y] of [[3, 2], [9, 18]]) { R(g, '#3b404b', x, y, 4, 8); R(g, '#9ea3b0', x + 4, y + 1, 1, 8); R(g, '#565b67', x, y + 3, 4, 1); R(g, '#565b67', x, y + 6, 4, 1); } }, 2],
    // a pane of the greenhouse seen from outside (emissive), 4 panes wide and 4 high on the drawing: the violet light of the lamps, three racks of dark foliage, the lamps themselves in the upper panes
    serreLune: () => [64, 64, (g, { R, rand, veil }) => { R(g, '#5a3a86', 0, 0, 64, 64); veil(g, 0.5, () => { for (let i = 0; i < 90; i++) R(g, i & 1 ? '#7a4fae' : '#40296a', rand() * 64 | 0, rand() * 64 | 0, 4 + rand() * 8 | 0, 2 + rand() * 3 | 0); });
      for (const y of [58, 46, 35]) { R(g, '#2a2140', 0, y + 3, 64, 2); for (let x = 0; x < 64; x += 2) { const k = 3 + rand() * 6 | 0; R(g, rand() < 0.5 ? '#2c4a3a' : '#3c6244', x, y + 3 - k, 3, k); } } for (let x = 4; x < 64; x += 16) { R(g, '#d9a8ff', x, 24, 8, 1); R(g, '#f0d8ff', x + 1, 40, 6, 1); } }],
    // face of the low bank along the road, 1 m high (left of the drawing = top, 8 m along): a pale continuous cap, then dark sintered blocks 1 to 2 m long, dust gathered at their foot
    bordureLune: () => [32, 128, (g, { R, rand, veil }) => { R(g, '#3c414d', 0, 0, 32, 128); for (let k = 0; k < 2; k++) for (let y = k * -9; y < 128;) { const l = 16 + (rand() * 14 | 0); veil(g, 0.16, () => R(g, rand() < 0.5 ? '#000' : '#aab0c0', 7 + k * 12, y, 12, l)); veil(g, 0.6, () => R(g, '#14161c', 7 + k * 12, y, 12, 1)); y += l; }
      veil(g, 0.5, () => R(g, '#14161c', 19, 0, 1, 128)); veil(g, 0.35, () => { for (let y = 0; y < 128; y += 2) R(g, '#7c8292', 28 + (rand() * 2 | 0), y, 4, 2); }); R(g, '#d2ccba', 0, 0, 7, 128); veil(g, 0.2, () => { for (let y = 0; y < 128; y += 32) R(g, '#000', 0, y, 7, 1); }); R(g, '#14161c', 7, 0, 1, 128); }, 8],
    // rock of crater walls and ridges, c = its tint, a = strength of the strata (1 near; 0.4 for the far ridges, a silhouette): uneven horizontal strata, a few vertical cracks, 8 m per tile
    rocheLune: (c = '#5d6472', a = 1) => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, c, 0, 0, 64, 64);
      veil(g, 0.22 * a, () => { for (let y = 0; y < 64;) { const ht = 2 + (rand() * 7 | 0); R(g, rand() < 0.55 ? '#000' : '#fff', 0, y, 64, ht); y += ht + (rand() * 5 | 0); } });
      veil(g, 0.36 * a, () => { for (let y = 0; y < 64; y += 5 + (rand() * 8 | 0)) R(g, '#000', 0, y, 64, 1); for (let i = 0; i < 8; i++) R(g, '#000', rand() * 64 | 0, rand() * 50 | 0, 1, 4 + rand() * 12 | 0); });
      grain(g, o, 240); }, 8],
    // shell of the colony, c = paint (ivory; pale grey for halls): 2 m panels with a dark joint, a rivet at each corner, uneven panel tones, a little grey dust at the foot of each tile; 8 m per tile
    coqueLune: (c = '#e8e2d0') => [64, 64, (g, o) => { const { R, rand, veil } = o; R(g, c, 0, 0, 64, 64);
      veil(g, 0.07, () => { for (let y = 0; y < 64; y += 16) for (let x = 0; x < 64; x += 16) R(g, rand() < 0.5 ? '#000' : '#fff', x, y, 16, 16); });
      veil(g, 0.42, () => { for (let k = 0; k < 64; k += 16) { R(g, '#30343c', k, 0, 1, 64); R(g, '#30343c', 0, k, 64, 1); } });
      veil(g, 0.5, () => { for (let y = 0; y < 64; y += 16) for (let x = 0; x < 64; x += 16) { R(g, '#30343c', x + 2, y + 2, 1, 1); R(g, '#30343c', x + 14, y + 2, 1, 1); R(g, '#30343c', x + 2, y + 14, 1, 1); R(g, '#30343c', x + 14, y + 14, 1, 1); } });
      veil(g, 0.16, () => { R(g, '#747988', 0, 58, 64, 6); for (let i = 0; i < 10; i++) R(g, '#747988', rand() * 64 | 0, 50 + (rand() * 8 | 0), 2 + (rand() * 3 | 0), 2); });
      grain(g, o, 90, 0.08); }, 8],
    // photovoltaic field: matte blue cells 1 m square between pale busbars, a frame every 4 m; 4 m per tile
    solaireLune: () => [32, 32, (g, o) => { const { R, rand, veil } = o; R(g, '#2c4258', 0, 0, 32, 32);
      veil(g, 0.12, () => { for (let y = 0; y < 32; y += 8) for (let x = 0; x < 32; x += 8) R(g, rand() < 0.5 ? '#000' : '#9fc4e6', x, y, 8, 8); });
      veil(g, 0.5, () => { for (let k = 0; k < 32; k += 8) { R(g, '#9aa6b4', k, 0, 1, 32); R(g, '#9aa6b4', 0, k, 32, 1); } }); R(g, '#d8d4c8', 0, 0, 32, 1); R(g, '#d8d4c8', 0, 0, 1, 32); }, 4],
    // lit band (emissive), c = the light: panes between dark mullions, one in six unlit; stretched over the band it is put on. Windows of the colony (warm), ceiling panels of the halls (cold)
    hublotLune: (c = '#ffe9b8') => [64, 8, (g, o) => { const { R, rand } = o; R(g, '#0c0e14', 0, 0, 64, 8); for (let x = 1; x < 64; x += 4) if (rand() > 0.17) R(g, c, x, 1, 3, 6); }],
    // the sky of the Moon (emissive, on the engine's sky sphere): black, no air so no gradient and no haze. The stars are points of one pixel, laid by scenery-lune.js: drawn here they would be squares
    cielLune: () => [8, 8, (g, { R }) => R(g, '#010103', 0, 0, 8, 8)],
    // the Earth (emissive), on a disc, the light from the right as the map's sun: oceans, continents with a broken coast, two ice caps, cloud systems wound by latitude, the night side with a soft edge, a thin blue rim of air
    terreLune: () => [128, 128, (g, o) => { const { R } = o, sm = (a, b, t) => { t = Math.max(0, Math.min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t); }, H = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
      const N = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), a = sm(0, 1, x - i), b = sm(0, 1, y - j); return (H(i, j, s) * (1 - a) + H(i + 1, j, s) * a) * (1 - b) + (H(i, j + 1, s) * (1 - a) + H(i + 1, j + 1, s) * a) * b; }, F = (x, y, s) => N(x, y, s) * 0.55 + N(x * 2.1, y * 2.1, s + 1) * 0.28 + N(x * 4.3, y * 4.3, s + 2) * 0.17;
      for (let py = 0; py < 128; py++) for (let px = 0; px < 128; px++) { const x = (px - 63.5) / 63, y = (63.5 - py) / 63, q = x * x + y * y; if (q > 1) { R(g, '#3a6aa8', px, py, 1, 1); continue; } const z = Math.sqrt(1 - q), Y = y * 0.93 + x * 0.36, X = x * 0.93 - y * 0.36, lat = Math.asin(Math.max(-1, Math.min(1, Y))), lon = Math.atan2(X, z);
        const land = F(lon * 1.5 + 3.1, lat * 1.7 + 1.2, 4), high = F(lon * 5, lat * 5, 9), cloud = F(lon * 2.4 + Math.sin(lat * 5) * 0.6 + 8, lat * 5.5 + Math.sin(lon * 3) * 0.5, 13); let c = [30, 78 + 22 * high, 150 + 30 * high];
        if (land > 0.53) c = Math.abs(lat) < 0.5 && high > 0.5 ? [176, 146, 92] : Math.abs(lat) > 0.95 ? [150, 150, 130] : [84, 112 + 20 * high, 62]; if (Math.abs(lat) > 1.2 - 0.12 * high) c = [232, 238, 244]; const w = sm(0.5, 0.62, cloud); c = c.map((v, i) => v + ([244, 246, 250][i] - v) * w);
        const day = sm(-0.12, 0.42, x * 0.74 + y * 0.36 + z * 0.57), rim = sm(0.72, 1, q) * 0.6; c = c.map((v, i) => (v + ([120, 176, 240][i] - v) * rim) * (0.03 + 0.97 * day)); R(g, 'rgb(' + c.map(v => v | 0).join() + ')', px, py, 1, 1); } }],
  });
})();
