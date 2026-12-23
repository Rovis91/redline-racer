// The built places of "terre", called by scenery-terre.js: the hamlet along the tarmac with its square, its cafe, its church and its fountain; the village perched on the red cliffs; farms, chapel, ruined mill, pasture and shepherd. ctx = the shared context.
(function () {
  window.TERRE = window.TERRE || {};
  TERRE.village = ctx => {
    const { h, THREE, S, g, m, al, put, solid, board, side, ground, occ, empty, takes, clear, nearby, MAT, flatPart, iB, nB, vx, vz } = ctx, pick = l => l[al() * l.length | 0];
    const LIME = [0xeac890, 0xe0a878, 0xf0dcb4, 0xd89060, 0xe8c0a0, 0xdcb474], SHUT = [0x7c98b4, 0x6a8a70, 0x9a5a48, 0x8a9ab8, 0x5a7a88, 0xb8a888], AWN = [0xc8321c, 0x3a6a4a, 0xf0c040, 0x2a5a8a];
    // house(x, y, z, ry, w, d, n, { shop, seed, stone }): a house, its roof, its chimney; front foot at (x, y, z), front towards ry
    const house = (x, y, z, ry, w, d, n, { shop = 0, seed = 1, far = 0, store, lime = LIME } = {}) => { const c = Math.cos(ry), s = Math.sin(ry), H = n * 2.9 + 0.4, crepi = pick(lime), rise = d * 0.2, k = { crepi, volet: pick(SHUT), store: store || pick(AWN), bois: pick([0x7a5434, 0x5a6a5a, 0x6a3a2c]) }; put('maisonTerre', x, y, z, ry, { a: [w, d, n, shop, seed, far], c: k });
      put('toitTerre', x - c * d / 2, y + H, z + s * d / 2, ry, { a: [d, w, Math.round(rise * 10) / 10], c: { crepi, tuile: pick([0xffffff, 0xf0dcd0, 0xffe8d0]) } }); const q = w * 0.28 * (seed & 1 ? 1 : -1), f = -d * 0.68; put('souche', x + f * c + q * s, y + H + rise * 0.55, z - f * s + q * c, ry, { c: { crepi } }); };
    const place = g.dAt(...side(iB + 32, 1, 40).slice(0, 2)) > g.dAt(...side(iB + 32, -1, 40).slice(0, 2)) ? 1 : -1; // the square, on the more open side

    // the hamlet: two rows of houses behind the footways, uneven heights and fronts; shops around the square
    for (const sd of [-1, 1]) { let a = 5, k = 0; while (a < nB * 2 - 8) { if (sd === place && a > 38 && a < 86) { a = 86; continue; } const w = 6.4 + al() * 3.2, d = 7 + al() * 2.5, n = al() < 0.35 ? 3 : 2, shop = [0, 1, 0, 1, 1, 0, 0, 1][k % 8]; if (sd === place && a < 38 && a + w > 40) { a = 86; continue; }
        const i = iB + (a + w / 2) / 2, [x, z, ry, s] = side(i, sd, 3 + al() * 0.5); house(x, s.y, z, ry, w, d, n, { shop, seed: k + 1 }); occ.push([x - Math.cos(ry) * d / 2, z + Math.sin(ry) * d / 2, Math.max(w, d) * 0.72]);
        if (shop) { const [bx, bz] = side(i, sd, 2.86); board([7, 8, 9, 17][(k >> 1) % 4], bx, s.y + 3.05, bz, ry, 3.2, 0.6); }
        a += w + (al() < 0.22 ? 2.6 : 0.05); k++; } 
      for (let j = 6; j < nB; j += 9) { const [x, z, ry, s] = side(iB + j, sd, 1.5); put('potTerre', x, s.y + 0.14, z, ry, { c: { buisson: pick([0x6a8a3c, 0x7a9a44]), rouge: pick([0xd8486a, 0xe8482a, 0xf0c040]) }, near: 1 }); } }
    // the square: paving, plane trees around the fountain, the cafe and its tables on one side, the town hall on the other, the church at the back
    { const sd = place, ic = iB + 31, P = (o, a) => side(ic, sd, o, a), Y = S[(ic) % S.length].y + 0.14, ry0 = P(0, 0)[2], q = Math.PI / 2; const [px, pz] = P(19, 0); put('dalleTerre', px, Y - 0.02, pz, ry0, { a: [33, 47, 1.2], flat: 1 }); occ.push([px, pz, 25]);
      const [fx, fz] = P(12, 0); put('@fontaine', fx, Y, fz, ry0, { c: { jet: 0xe4f0f0 } });
      for (const [o, a] of [[7, -11], [8, 11], [19, -10], [20, 11]]) { const [x, z] = P(o, a); put('@platane', x, Y, z, al() * 6, { s: 0.82 + al() * 0.12 }); put('dalleTerre', x, Y + 0.1, z, ry0, { a: [1.8, 1.8, 0.3], c: { calade: 0xa87850 }, flat: 1 }); }
      // side = +1 or -1 along the road; the fronts look at the middle of the square
      const flank = (o, a, w, d, n, opt) => { const [x, z] = P(o, a); house(x, Y, z, ry0 + (a < 0 ? -q : q) * 1, w, d, n, opt); return [x, z]; };
      flank(9, -19.5, 11, 8, 2, { shop: 1, seed: 3, store: 0xc8321c }); flank(20, -19.5, 9, 8, 3, { seed: 2 }); flank(10, 19.5, 12, 8, 3, { seed: 5 }); flank(21.5, 19.5, 9, 8, 2, { shop: 1, seed: 4, store: 0x3a6a4a });
      { const [x, z] = P(9, -19.35); board(6, x, Y + 3.1, z, ry0 - q, 4.6, 0.75); const [x2, z2] = P(10, 19.35); board(10, x2, Y + 3.2, z2, ry0 + q, 3.6, 0.7); }
      for (let k = 0; k < 6; k++) { const [x, z] = P(5.5 + (k % 3) * 3.1, -15.4 + (k > 2 ? 3 : 0)); put('tableCafe', x, Y, z, ry0 - q, { a: [k % 2 ? 0 : 1], c: { store: k & 2 ? 0xf0dcb0 : 0xc8321c }, near: 1 }); for (const e of [-1, 1]) if (al() < 0.75) { const [X, Z] = P(5.5 + (k % 3) * 3.1 - e * 0.8, -15.4 + (k > 2 ? 3 : 0)); put('@assis', X, Y, Z, ry0 + (e > 0 ? 0 : Math.PI), { c: { chemise: pick([0xf4f0e0, 0x5a8ab0, 0xd8a03a]) }, near: 1 }); } }
      const [cx, cz] = P(36, 2); put('egliseTerre', cx, Y, cz, ry0); const [tx, tz] = P(44.5, 2); put('toitTerre', tx, Y + 8.75, tz, ry0 + q, { a: [9, 17, 2.4], c: { crepi: 0xd8c4a0 } }); occ.push([tx, tz, 12]);
      for (const [o, a, c] of [[27, -8, 0x9ab0b8], [27, -4, 0xd8c08a]]) { const [x, z] = P(o, a); put('@auto2', x, Y, z, ry0, { c: { coque: c, boue: c }, near: 1 }); } }
    // the name of the village at both ends, a gate post beside it
    for (const [j, e] of [[-5, 1], [nB + 4, -1]]) { const [x, z, , s] = side(iB + j, e, 1.6), y = ground(x, z); board(11, x, y + 1.9, z, h.across(s) + e * Math.PI / 2, 2.6, 0.65); for (const k of [-1, 1]) put('borneTerre', x - s.tz * k * 1.15, y, z + s.tx * k * 1.15, h.across(s), { s: [0.35, 2, 0.3], c: { bande: 0xf4f0e4 }, near: 1 }); }
    // garden walls and orchards behind the two ends of the hamlet
    for (const [j0, j1, sd] of [[-24, -3, 1], [-24, -3, -1], [nB + 2, nB + 18, place]]) for (let j = j0; j < j1; j += 3) { const [x, z, ry, s] = side(iB + j, sd, 4.6); put('muretTerre', x, ground(x, z, -0.1), z, ry, { a: [6.15, 1.15, Math.abs(j) % 4], near: 1 }); }
    for (const sd of [-1, 1]) for (let j = -22; j < -4; j += 4) for (const o of [11, 18]) { const [x, z] = side(iB + j, sd, o); if (clear(x, z, 3) && takes(x, z, 2.5)) put('@olivier0', x, ground(x, z, -0.1), z, al() * 6, { s: 0.85 + al() * 0.2 }); }

    // the perched village: rings of houses that step up to the church, all looking outwards, on the red cliffs placed by scenery-terre.js
    occ.push([vx, vz, 50]); { const top = g.hAt(vx, vz); for (const [r, n, up, nh] of [[41, 14, 0, 3], [28, 10, 5, 3], [15, 6, 11, 3]]) for (let k = 0; k < n; k++) { const a = k / n * 6.283 + r, R = r + (al() - 0.5) * 3, x = vx + Math.cos(a) * R, z = vz - Math.sin(a) * R; house(x, top + up - 0.4, z, a, 10 + al() * 5, 9, nh + (al() < 0.35 ? 1 : 0), { seed: k, far: 1, lime: [0xfff0d0, 0xf8e0b8, 0xfff4e0, 0xf4d4b0] }); put('dalleTerre', x - Math.cos(a) * 3, top + up + 0.1, z + Math.sin(a) * 3, a, { a: [12, 15, 8], c: { calade: 0xd8a070 } }); }
      put('egliseTerre', vx + 4, top + 14, vz, 0.6, { s: 1.15 }); put('toitTerre', vx + 4 - Math.cos(0.6) * 9.8, top + 14 + 10, vz + Math.sin(0.6) * 9.8, 0.6 + Math.PI / 2, { a: [9, 17, 2.4], s: 1.15, c: { crepi: 0xd8c4a0 } }); put('dalleTerre', vx - 3, top + 14.2, vz + 3, 0.6, { a: [24, 18, 14], c: { calade: 0xd8a070 } });
      for (let k = 0; k < 9; k++) { const a = k * 0.7 + 0.2, r = 34 + (k % 3) * 5; put('@cypres1', vx + Math.cos(a) * r, top - 1, vz + Math.sin(a) * r, k, { s: 0.9 + al() * 0.4 }); } }

    // farms in the hills: a stone house, its barn at right angles, cypresses, a wall; the first site is the chapel, close to the road
    const farm = (x, z, ry) => { const y = ground(x, z, -0.2), c = Math.cos(ry), s = Math.sin(ry); house(x, y, z, ry, 11, 7.5, 2, { seed: 3 }); house(x - c * 1.5 + s * 9.2, y, z + s * 1.5 + c * 9.2, ry, 7, 6, 1, { seed: 2 }); for (const q of [-8, -11, 15]) put('@cypres0', x + s * q, ground(x + s * q, z + c * q, -0.2), z + c * q, q, { s: 0.8 + al() * 0.3 }); for (const q of [-5, 1, 7]) { const X = x + c * 7 + s * q, Z = z - s * 7 + c * q; put('muretTerre', X, ground(X, Z, -0.1), Z, ry, { a: [6.1, 0.9, 2] }); } };
    { let n = 0; for (const [i, sd, off] of [[1168, -1, 12], [148, -1, 26], [226, 1, 28], [420, -1, 24], [500, 1, 30], [716, -1, 26], [776, 1, 30], [866, -1, 28], [926, 1, 26], [1228, 1, 28], [650, 1, 30], [330, 1, 34]]) for (const di of [0, 8, -8, 16]) { const [x, z, ry, s] = side(i + di, sd, off); if (!clear(x, z, 12) || !takes(x, z, 13)) continue;
        if (n++) farm(x, z, ry + (al() - 0.5) * 0.5); else { const y = ground(x, z, -0.2); put('chapelleTerre', x, y, z, ry); put('toitTerre', x - Math.cos(ry) * 4, y + 3.6, z + Math.sin(ry) * 4, ry + Math.PI / 2, { a: [5, 8, 1.4], c: { crepi: 0xd8c4a0 } }); for (const q of [-5, 5]) put('@cypres0', x + Math.sin(ry) * q, y, z + Math.cos(ry) * q, q); } break; } }

    // before the hamlet, a ruined windmill on the more open side; after it, sheep in their pasture and the shepherd in front of the fence, waving at the cars
    const pt = k => PLACERS.pt(h, k), sideOf = s => g.dAt(...PLACERS.edgePt(s, 1, 40)) > g.dAt(...PLACERS.edgePt(s, -1, 40)) ? 1 : -1;
    { const i = pt(62) + 4, sd = sideOf(m(i)), [x, z, ry] = side(i, sd, 17), y = ground(x, z, -0.3); occ.push([x, z, 9]); put('@moulin', x, y, z, ry, { s: 1.4, c: { seche: 0xd8bc94 } }); put('millRuin', x, y, z, ry, { s: 1.4 }); }
    const iP = pt(68) + 8, dP = sideOf(m(iP)), PL = 21, PA = 28, seg = 7, [, , rP] = side(iP, dP, 0); // the pasture: PL across from 6 m beyond the wall, PA along the road
    const post = (o, a, ry) => { const [x, z] = side(iP, dP, o, a); put('fence', x, ground(x, z, -0.05), z, ry, { a: [seg] }); };
    for (let a = -PA / 2 + seg / 2; a < PA / 2; a += seg) for (const o of [6, 6 + PL]) post(o, a, rP + Math.PI / 2); for (let o = seg / 2; o < PL; o += seg) for (const a of [-PA / 2, PA / 2]) post(6 + o, a, rP);
    for (let k = 0; k < 18; k++) { const [x, z] = side(iP, dP, 8 + al() * (PL - 4), (al() - 0.5) * (PA - 4)); put('@mouton', x, ground(x, z), z, al() * 6, { s: 0.9 + al() * 0.25 }); }
    { const [x, z] = side(iP, dP, 6 + PL / 2); occ.push([x, z, 18]); }
    const [qx, qz] = side(iP, dP, 4.4, -6), shepherd = new THREE.Group(), arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.66, 0.12).translate(0, 0.33, 0), h.mat('paint', { c: 0x3a6ab0 })); shepherd.userData.dyn = 1; h.scene.add(shepherd);
    shepherd.position.set(qx, ground(qx, qz), qz); shepherd.rotation.y = rP; shepherd.scale.setScalar(1.1); arm.position.set(0, 1.4, -0.24); shepherd.add(new THREE.Mesh(solid('@gens5', { chemise: 0x3a6ab0, chapeau: 0xe8d090 }), MAT.matiere), arm);
    return (dt, now) => { arm.rotation.x = -2.6 + Math.sin(now * 0.008) * 0.45; };
  };
})();
