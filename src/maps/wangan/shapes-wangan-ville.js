// Buildings of "wangan", built face by face with SHAPES.forgeWangan (shapes-wangan-port.js): towers with storeys of 3 m, sheds, restaurants, noise barrier signs. Metres, origin at the foot, Y up. Their drawings are in textures-wangan.js.
(function () {
  const forge = (...a) => SHAPES.forgeWangan(...a), T = 48, REZ = 4.5; // T: metres covered by the drawing of a facade (16 bays, 16 storeys); REZ: height of the ground floor
  Object.assign(SHAPES, {
    // tower w x d (multiples of 6 m), n storeys above the ground floor. kind 0 flats (balconies), 1 offices (glass bands), 2 hotel or old flats (single windows); seed shifts the drawing, so that two neighbours never light the same windows;
    // near = the relief a driver can see: balconies or pilasters, cornice, canopy over the entrance. Zones: facade, rez (ground floor), beton, toit, noir, balise (red lamps)
    tourWangan: (w = 30, d = 30, n = 14, kind = 0, seed = 0, near = 1) => forge(f => {
      const H = REZ + n * 3, ou = (seed % 16) / 16, ov = (seed * 7 % 16) / 16 - REZ / T, wall = (z, x0, x1, z0, z1, y0, y1) => { // four walls between two heights, the drawing aligned on the storeys
        const r = (l, s) => [ou + s, y0 / T + ov, ou + s + l / T, y1 / T + ov]; f.box(z, x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, { skip: 'yY', uv: { x: r(z1 - z0, 0), X: r(z1 - z0, 0.25), z: r(x1 - x0, 0.5), Z: r(x1 - x0, 0.75) } }); };
      const low = kind === 1 || n < 14 ? n : n - 4 - seed % 4, yl = REZ + low * 3; // the top storeys of a tall block are set back by 3 m
      const g = l => [ou, 0, ou + l / 24, 1]; f.box('rez', w, REZ, d, 0, REZ / 2, 0, { skip: 'yY', uv: { x: g(d), X: g(d), z: g(w), Z: g(w) } }); f.box('beton', w + 0.5, 0.5, d + 0.5, 0, REZ, 0, { skip: 'y' });
      wall('facade', -w / 2, w / 2, -d / 2, d / 2, REZ, yl); f.box('toit', w, 0.1, d, 0, yl, 0, { skip: 'xXzZy' }); let rw = w, rd = d;
      if (low < n) { rw = w - 6; rd = d - 6; wall('facade', -rw / 2, rw / 2, -rd / 2, rd / 2, yl, H); f.box('toit', rw, 0.1, rd, 0, H, 0, { skip: 'xXzZy' }); }
      if (near) { const par = (a, b, y) => { for (const s of [-1, 1]) { f.box('beton', a + 0.5, 1.1, 0.35, 0, y + 0.5, s * b / 2); f.box('beton', 0.35, 1.1, b, s * a / 2, y + 0.5, 0); } }; par(w, d, yl); if (low < n) par(rw, rd, H); }
      f.box('beton', rw * 0.45, 3.4, rd * 0.4, rw * 0.12, H + 1.7, 0, { skip: 'y' }); f.box('noir', 0.35, 7, 0.35, rw * 0.2, H + 6, 0); f.box('balise', 0.7, 0.7, 0.7, rw * 0.2, H + 9.7, 0);
      if (near) { f.cyl('beton', [-rw * 0.28, H + 1, rd * 0.2], [-rw * 0.28, H + 3.8, rd * 0.2], 1.6, 1.6, 8); for (let i = 0; i < 3; i++) f.box('beton', 1.8, 1.3, 1.4, -rw * 0.3 + i * 2.6, H + 0.7, -rd * 0.25);
        if (kind === 0) for (let k = 0; k < low; k++) for (const s of [-1, 1]) { const y = REZ + k * 3 + 0.5; f.box('beton', w - 1, 1.05, 0.9, 0, y, s * (d / 2 + 0.45)); if (n < 16) f.box('beton', 0.9, 1.05, d - 1, s * (w / 2 + 0.45), y, 0); }
        if (kind === 1) for (const s of [-1, 1]) { for (let x = -w / 2; x <= w / 2; x += 6) f.box('beton', 0.6, yl - REZ, 0.5, x, (yl + REZ) / 2, s * (d / 2 + 0.2), { skip: 'yY' }); for (let z = -d / 2 + 6; z < d / 2; z += 6) f.box('beton', 0.5, yl - REZ, 0.6, s * (w / 2 + 0.2), (yl + REZ) / 2, z, { skip: 'yY' }); }
        if (kind === 2) for (const s of [-1, 1]) for (const e of [-1, 1]) f.box('beton', 0.9, yl - REZ, 0.9, s * (w / 2 - 0.1), (yl + REZ) / 2, e * (d / 2 - 0.1), { skip: 'yY' });
        for (const s of [-1, 1]) { f.box('beton', 5, 0.3, 2.4, 0, 3.1, s * (d / 2 + 1.2)); f.box('beton', 2.4, 0.3, 5, s * (w / 2 + 1.2), 3.1, 0); } }
    }, { beton: 8, toit: 8 }),
    // shed or hall w x ht x d, its front towards +Z: the front drawing laid whole on it, clad sides, low gable roof with its overhang, two ventilators
    hangarWangan: (w = 40, ht = 9, d = 26) => forge(f => { const r = ht + w * 0.05, R = [0, 0, 1, 1], V = (...a) => new THREE.Vector3(...a);
      f.box('cote', w, ht, d, 0, ht / 2, 0, { skip: 'yY', zone: { Z: 'front' }, uv: { Z: R } });
      for (const s of [-1, 1]) { const P = [V(-w / 2, ht, s * d / 2), V(w / 2, ht, s * d / 2), V(0, r, s * d / 2)]; f.quad('cote', ...(s > 0 ? P : [P[1], P[0], P[2]])); const a = V(s * (w / 2 + 0.6), ht - 0.06, d / 2 + 0.8), b = V(s * (w / 2 + 0.6), ht - 0.06, -d / 2 - 0.8), c = V(0, r + 0.1, -d / 2 - 0.8), e = V(0, r + 0.1, d / 2 + 0.8); f.quad('toit', ...(s > 0 ? [a, b, c, e] : [b, a, e, c]), undefined, [1.1, 1.1, 1.1, 1.1]); }
      f.box('beton', w + 0.3, 0.6, d + 0.3, 0, 0.1, 0); for (const x of [-w * 0.2, w * 0.2]) f.cyl('cote', [x, ht, 0], [x, r + 1.4, 0], 0.7, 0.7, 8); }),
    // restaurant on the quay, 22 x 5.4 x 12 m, front towards +Z: drawn front, flat roof with its parapet, extraction duct, lit sign on the roof
    restoWangan: () => forge(f => { f.box('beton', 22, 5.4, 12, 0, 2.7, 0, { skip: 'yY', zone: { Z: 'front' }, uv: { Z: [0, 0, 1, 1] } }); f.box('toit', 22.8, 0.5, 12.8, 0, 5.6, 0); f.box('beton', 2, 1.4, 2, -7, 6.4, -3); f.cyl('noir', [6, 5.8, -4], [6, 8.6, -4], 0.3, 0.3, 6); for (const x of [-4, 4]) f.box('noir', 0.15, 1, 0.15, x, 6.2, 5); f.box('enseigne', 10, 1.7, 0.3, 0, 7.4, 5, { uv: { Z: [0, 0, 1, 1], z: [0, 0, 1, 1] } }); }),
    // vertical shop sign fixed to a facade, seen along the road (its faces look along Z): sign i of the drawing enseignesWangan, n characters high
    enseigneWangan: (i = 0, n = 2) => forge(f => { const h = n * 1.3 + 0.4, u = [i / 6, 1 - (24 * n + 8) / 104, (i + 1) / 6, 1]; f.box('enseigne', 1.3, h, 0.35, 0, h / 2, 0, { uv: { Z: u, z: u }, zone: { x: 'noir', X: 'noir', y: 'noir', Y: 'noir' } }); for (const y of [0.4, h - 0.4]) f.box('noir', 0.9, 0.12, 0.12, -1, y, 0); }),
    // site offices of the port, 12.2 m: two storeys of cabins, front towards +Z, walkway and stair, aerials
    bureauxWangan: () => forge(f => { f.box('cabin', 12.2, 5.2, 4.9, 0, 2.6, 0, { skip: 'y', zone: { Z: 'front' }, uv: { Z: [0, 0, 1, 1] } }); f.box('machinery', 12.6, 0.2, 5.2, 0, 5.3, 0); f.box('machinery', 12.2, 0.12, 1.2, 0, 2.62, 3.05); f.box('machinery', 12.2, 0.07, 0.07, 0, 3.7, 3.6); for (const x of [-6, -2, 2, 6]) f.box('machinery', 0.1, 3.7, 0.1, x, 1.85, 3.6); f.beam('machinery', [-9.6, 0.1, 3.05], [-6, 2.6, 3.05], 1, 0.14); f.cyl('noir', [4, 5.4, -1], [4, 9.6, -1], 0.06, 0.04, 4); for (const x of [-4, 1]) f.box('machinery', 1.1, 0.8, 0.8, x, 5.8, -1); }),
    // fuel tank of the port, 15 m across, 11 m high: shell, wind girder, roof, spiral stair
    cuveWangan: () => forge(f => { f.cyl('vat', [0, -0.5, 0], [0, 11, 0], 7.5, 7.5, 20, 0); f.cyl('vat', [0, 11, 0], [0, 12.2, 0], 7.6, 0.6, 20); f.cyl('structure', [0, 9.6, 0], [0, 9.9, 0], 7.85, 7.85, 20, 2); for (let i = 0; i < 12; i++) { const a = i * 0.16, p = k => [Math.cos(a + k * 0.16) * 8, i * 0.92 + k * 0.92, Math.sin(a + k * 0.16) * 8]; f.beam('structure', p(0), p(1), 0.9, 0.14); } }, { vat: 6 }),
    // tower under construction, 27 x 27 m: ten bare storeys on their columns, lift core, safety nets on the two top ones, starter bars, site lamps
    chantierWangan: () => forge(f => { for (let k = 0; k <= 10; k++) { const y = k * 3.3; f.box('beton', 27, 0.4, 27, 0, y, 0); if (k === 10) break; for (const x of [-12, -4, 4, 12]) for (const z of [-12, -4, 4, 12]) if (Math.abs(x) > 5 || Math.abs(z) > 5) f.box('beton', 0.8, 2.9, 0.8, x, y + 1.65, z, { skip: 'yY' }); if (k > 1 && k % 2) f.box('lampObj', 0.5, 0.25, 0.5, k % 4 * 4 - 8, y + 2.9, 11); if (k > 7) for (const s of [-1, 1]) { f.box('filet', 27.4, 2.4, 0.08, 0, y + 1.6, s * 13.8); f.box('filet', 0.08, 2.4, 27.4, s * 13.8, y + 1.6, 0); } }
      f.box('beton', 7, 38, 7, 0, 19, 0, { skip: 'y' }); for (const x of [-12, -4, 4, 12]) for (const z of [-12, 12]) for (const k of [-0.25, 0.25]) f.box('noir', 0.08, 1.3, 0.08, x + k, 33.8, z); }),
    // site hoarding, one 4 m panel (X): white sheets with a red band, post, foot, a lamp on top
    palissadeWangan: () => forge(f => { f.box('whiteN', 3.94, 2.3, 0.08, 0, 1.25, 0); f.box('redTone', 3.94, 0.35, 0.1, 0, 0.55, 0); f.box('noir', 0.1, 2.5, 0.14, -2, 1.25, 0); f.box('beton', 0.8, 0.25, 0.8, -2, 0.12, -0.3); f.box('lampObj', 0.24, 0.24, 0.24, -2, 2.6, 0); }),
    // boat cradle: two keel beams, six props (X along the boat); the hull sits 1.3 m above the ground
    berWangan: () => forge(f => { for (const s of [-1, 1]) f.box('structure', 6, 0.25, 0.25, 0, 0.2, s * 0.9); for (const x of [-2.4, 0, 2.4]) { f.box('structure', 0.2, 0.2, 2.2, x, 0.4, 0); for (const s of [-1, 1]) f.beam('structure', [x, 0.4, s * 1.1], [x, 1.9, s * 1.25], 0.14); } }),
  });
})();
