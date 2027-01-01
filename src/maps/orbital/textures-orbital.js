// Textures of "orbital" (Orbital Junk 2186): the plates of the road, tinted by the vertices, and the Earth seen from low orbit, in large pixels.
Object.assign(TEXTURES, {
  // 4 m of road: a joint across the travel, bolts, grain. No line along it
  plateOrbital: () => [64, 64, (g, { R, veil, rand }) => { R(g, '#f4f4f4', 0, 0, 64, 64); veil(g, 0.07, () => { for (let i = 0; i < 90; i++) R(g, rand() < 0.6 ? '#000' : '#fff', rand() * 62 | 0, rand() * 62 | 0, 1 + rand() * 4 | 0, 1); }); R(g, '#8c8c8c', 0, 61, 64, 3); R(g, '#ffffff', 0, 60, 64, 1); for (let x = 6; x < 64; x += 16) { R(g, '#a4a4a4', x, 56, 2, 2); R(g, '#a4a4a4', x, 4, 2, 2); } }, 4],
  // its middle is straight under the camera, its edge the horizon; the night lies on one side
  earthOrbital: () => [256, 256, (g, { R }) => {
    const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }, noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; }, fbm = (x, y) => noise(x, y) * 0.5 + noise(x * 2.1, y * 2.1) * 0.27 + noise(x * 4.3, y * 4.3) * 0.15 + noise(x * 8.7, y * 8.7) * 0.08;
    const rgb = (c, k) => 'rgb(' + c.map(v => Math.round(v * k)).join() + ')';
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const u = (x - 128) / 128, v = (y - 128) / 128, r = Math.hypot(u, v), land = fbm(u * 3 + 7, v * 3 + 2), sea = [24, 78, 132], c = land > 0.56 ? land > 0.66 ? [150, 130, 88] : [92, 116, 72] : land > 0.54 ? [70, 142, 160] : sea, cloud = fbm(u * 5 + 31 + v, v * 9 + 11), day = Math.max(0.07, Math.min(1, 0.75 - u * 1.1 - v * 0.25)), step = Math.round(day * 10) / 10;
      const q = cloud > 0.6 ? [236, 242, 246] : cloud > 0.55 ? c.map((w, i) => (w + [236, 242, 246][i]) / 2) : c, air = Math.max(0, r - 0.72) / 0.28; R(g, step < 0.12 && land > 0.56 && hash(x, y) > 0.94 ? '#ffce7a' : rgb(q.map((w, i) => w + ([150, 200, 240][i] - w) * air * 0.6), Math.max(0.08, step)), x, y, 1, 1); }
  }, 1]
});
