// The rally life of "terre", called by scenery-terre.js: service park and stands of the start, spectators on the banks behind their tape, straw bales, boards, timing arches, marshals, photographers, parked cars, television helicopter. ctx = the shared context.
(function () {
  window.TERRE = window.TERRE || {};
  TERRE.rallye = ctx => {
    const { h, THREE, S, N, W, g, m, al, hsh, put, solid, board, side, ground, occ, empty, takes, clear, between, MAT, crest, GR, park } = ctx, pick = l => l[al() * l.length | 0];
    const TEAM = [0xe8482a, 0xf4f0e0, 0x2a62c8, 0xf4c020, 0x3a7a3a, 0xf08a2a], SHIRT = [0xe8482a, 0xf4f0e0, 0x2a62c8, 0xf4c020, 0x4a9a5a, 0xe88ab0, 0x8ac0e0, 0x2c3040, 0xb03a5a, 0xf0a040], TROUSERS = [0x3a4658, 0x5a5040, 0x2a2c38, 0xb8a888, 0x4a6a8a], HAT = [0xf0dca0, 0xf4f4f0, 0xc8321c, 0x2a4a8a], SKINS = [0xd29c74, 0xe0b08a, 0x9a6844, 0x6a4630, 0xc88a60];
    const who = () => ({ chemise: pick(SHIRT), pantalon: pick(TROUSERS), chapeau: pick(HAT), peau: pick(SKINS) }), person = (kind, x, y, z, ry, c = who()) => put('@' + kind, x, y, z, ry, { s: 0.94 + al() * 0.12, c, near: 1, flat: 1 });
    const orange = { chemise: 0xf07818, pantalon: 0x2a2c38, chapeau: 0xf07818 }, press = { chemise: 0xf0e060, pantalon: 0x3a4658, chapeau: 0x2c3040 };
    const rally = (x, y, z, ry, c, k) => put('@auto' + (k & 1), x, y, z, ry, { c: { coque: c, bande: c === 0xf4c020 ? 0x1c2a5a : 0xf4c020, blanc: c === 0xf4f0e0 ? 0xe8482a : 0xf4f0e4 }, near: 1 });

    // the stands of the start, left of the road: four steps of seated public; a second row of vans and flags behind
    const JUMP = [[], [], []]; // who jumps for joy: [x, y, z, heading, phase], one batch per colour of shirt
    for (let k = 0; k < 8; k++) { const i = -32 + k * 8.4 + (k > 3 ? 8 : 0), [x, z, ry, s] = side(i, -1, 3.4), y = s.y - 0.1; put('tribuneTerre', x, y, z, ry, { c: { coque: TEAM[k % 6], boue: 0x6a4c30 } }); occ.push([x, z, 8]);
      for (let t = 0; t < 4; t++) for (let q = 0; q < 17; q++) if (al() < 0.9) { const a = (q - 8) * 0.8 + (al() - 0.5) * 0.2, o = -0.55 - t * 0.95, X = x + o * Math.cos(ry) + a * Math.sin(ry), Z = z - o * Math.sin(ry) + a * Math.cos(ry); person('assis', X, y + 0.5 + t * 0.5, Z, ry); }
      const [bx, bz] = side(i, -1, 3.2); board(k % 6, bx, y + 0.55, bz, ry, 13.4, 0.75); }
    for (let k = 0; k < 16; k++) { const [x, z, ry] = side(-40 + k * 6, -1, 9.5 + (k % 2)); put('oriflamme', x, ground(x, z), z, ry, { c: { coque: TEAM[k % 6] }, near: 1 }); }
    // the service park, right of the road: two rows of marquees, a rally car and its mechanics under each, vans and trucks behind, tyres, flags
    for (let k = 0; k < 16; k++) { const tier = k & 1, i = -44 + (k >> 1) * 15 + tier * 7.5, [x, z, ry] = side(i, 1, 7 + tier * 15), y = ground(x, z, -0.05), c = TEAM[(k * 5 + 1) % 6], at = (o, a) => [x + o * Math.cos(ry) + a * Math.sin(ry), z - o * Math.sin(ry) + a * Math.cos(ry)]; occ.push([x, z, 6]);
      put('@barnum', x, y, z, ry, { c: { coque: c } }); rally(x, y + 0.02, z, ry + (k % 3 - 1) * 0.12, c, k); const [tx, tz] = at(1.6, 4.4); put('pileGommes', tx, y, tz, ry, { near: 1 });
      for (const [o, a, e] of [[2.7, 1.5, 3.4], [0.2, -1.7, 1.6], [3.4, -1.4, 2.2]]) { const [X, Z] = at(o, a); person(e > 3 ? 'gens4' : 'gens0', X, y, Z, ry + e, { chemise: c, pantalon: 0x2a2c38, chapeau: 0xf4f4f0 }); }
      const [vx, vz] = at(-7.4, 0); occ.push([vx, vz, 4.5]); if (k % 4 === 1) put('@camion', vx - Math.cos(ry), ground(vx, vz, -0.05), vz + Math.sin(ry), ry + Math.PI / 2, { c: { coque: c, bande: c }, near: 1 }); else put('@fourgon', vx, ground(vx, vz, -0.05), vz, ry + Math.PI / 2 + (al() - 0.5) * 0.3, { c: { coque: pick([0xf4f0e0, 0xe0dcd0, c]), bande: c }, near: 1 });
      const [fx, fz] = at(3.4, 6.9); put('oriflamme', fx, y, fz, ry, { c: { coque: c }, near: 1 }); }
    // cars back from the stage wait nose to tail along the wall for the time control
    for (let k = 0; k < 4; k++) { const [x, z, ry, s] = side(12 + k * 3.2, 1, 2.6); rally(x, ground(x, z), z, h.across(s) + Math.PI / 2, TEAM[(k + 2) % 6], k + 1); }
    { const [x, z, ry] = side(26, 1, 3.4), y = ground(x, z); put('pointageTerre', x, y, z, ry, { near: 1 }); person('gens0', x - 0.8 * Math.cos(ry) + 1.6 * Math.sin(ry), y, z + 0.8 * Math.sin(ry) + 1.6 * Math.cos(ry), ry, orange); board(13, x, y + 3.6, z, ry, 2.2, 0.55); }
    { const [x, z, ry] = side(-46, 1, 3), y = ground(x, z); board(12, x, y + 2.6, z, ry + 0.5, 4.4, 1); }

    // the public on the banks: three rows behind the tape, the front ones sculpted, the third from afar; bales in front where the road bends, banners held up, marshals at the ends, photographers between the bales
    for (const [c, sd, k] of GR) { const n = k * 4, bend = Math.abs(m(c).k) > 0.008;
      for (let j = -n; j <= n; j++) { const i = c + j; for (const [r, o] of [2.6, 4.5, 6.6].entries()) for (const f of [-0.5, 0.5]) { if (al() > [0.62, 0.68, 0.6][r]) continue; const [x, z, ry] = side(i, sd, o + (al() - 0.5) * 0.7, f + (al() - 0.5) * 0.5), y = ground(x, z, -0.03), a = ry + (al() - 0.5) * 0.9; if (!clear(x, z, 0.4)) continue;
          if (r === 0 && al() < 0.09) { JUMP[al() * 3 | 0].push([x, y, z, a, al() * 6]); continue; } person(r === 2 ? 'loin' + (al() < 0.25 ? 1 : 0) : 'gens' + (al() < 0.22 ? 1 : al() < 0.2 ? 3 : al() < 0.15 ? 2 : al() < 0.4 ? 4 : 0), x, y, z, a); }
        if (bend && j % 2 === 0) { const [x, z, ry, s] = side(i, sd, 0.95, 0.4), e = 0.92 + al() * 0.16; put('@botte', x, s.y + 0.32, z, ry + Math.PI / 2 + (al() - 0.5) * 0.25, { s: e, near: 1 }); } }
      for (let a = -n * 2; a < n * 2; a += 6) { const [x, z, ry, s] = side(c + (a + 3) / 2, sd, 1.75); put('rubanTerre', x, ground(x, z, 0.02), z, ry, { near: 1 }); }
      for (const e of [-1, 1]) { const [x, z, ry] = side(c + e * (n + 1.5), sd, 1.9); person(e > 0 ? 'gens3' : 'gens4', x, ground(x, z), z, ry, orange); }
      if (bend) { const [x, z, ry] = side(c - 3, sd, 1.6, 0.8); person('gens2', x, ground(x, z), z, ry + 0.7 * sd, press); }
      const [hx, hz, hr] = side(c + 2, sd, 4.6), hy = ground(hx, hz); board([19, 20, 21][(c + k) % 3], hx, hy + 2.15, hz, hr, 3, 0.62);
      // boards of the advertisers opposite, on the crest of the bank
      if (!park(c)) for (let j = -n; j < n; j += 2) { const [x, z, ry, s] = side(c + j + 1, -sd, 0.42); if (!GR.some(q => q[1] === -sd && between(c + j, q[0] - q[2] * 4 - 1, q[2] * 8 + 2))) board(((j + n) / 2 + c) % 6, x, s.y + 1.42, z, ry, 3.8, 0.8); }
      // their cars, parked behind along the bank
      for (let q = 0; q < k + 1; q++) { const [x, z, ry] = side(c - n + 3 + q * 5, sd, 15 + al() * 4); if (clear(x, z, 3) && takes(x, z, 2.8)) { const col = pick([0xd8c8a0, 0x7a9ab0, 0xb04a34, 0xe8e4d8, 0x8a9a6a, 0x3a5a7a]); put(al() < 0.2 ? '@fourgon' : '@auto2', x, ground(x, z, -0.03), z, ry + Math.PI / 2 * (al() < 0.5 ? 1 : 0) + (al() - 0.5) * 0.5, { c: { coque: col, boue: col, bande: 0xe0d8c8 }, near: 1 }); } } }
    for (let i = -48; i < 82; i += 2) for (const sd of [-1, 1]) { const [x, z, ry, s] = side(i, sd, 0.42); board((i / 2 + (sd > 0 ? 3 : 0) + 60) % 6, x, s.y + 1.42, z, ry, 3.8, 0.8); }
    for (const i of crest) for (let j = -44; j < -4; j += 2) for (const sd of [-1, 1]) { const [x, z, ry, s] = side(i + j, sd, 0.42); if (!park(i + j)) board((j / 2 + 60 + sd) % 6, x, s.y + 1.42, z, ry, 3.8, 0.8); }
    // inflatable arches of the rally, 30 m before each crest: the crest reads from the relief, the arch and the crowd, without ground marking
    crest.forEach((i, k) => { const s = m(i - 15), r = h.across(s), c = [0xe8482a, 0x2a62c8, 0xf4c020][k % 3]; put('archeRallye', s.x, s.y, s.z, r, { a: [W + 2.2], c: { gonfle: c, bande: k % 3 === 2 ? 0x1c2a5a : 0xf4f0e0 } }); for (const e of [-1, 1]) board(k === 1 ? 1 : 0, s.x + s.tx * e * 0.86, s.y + 7.5, s.z + s.tz * e * 0.86, r + Math.PI / 2, 8.4, 1.25, 0); });

    // bales forgotten in the fields
    for (let k = 0, n = 0; k < 400 && n < 60; k++) { const x = g.box[0] + al() * (g.box[2] - g.box[0]), z = g.box[1] + al() * (g.box[3] - g.box[1]), d = g.dAt(x, z); if (d > 30 && d < 120 && takes(x, z, 1.6)) { n++; put('@botte', x, ground(x, z, -0.08), z, al() * 6); } }

    // over pts 18-22, the television helicopter at 26 m above the right edge of the road, nose towards it: it sways, the rotor turns
    const dress = (geo, dyn) => { const me = new THREE.Mesh(geo, MAT.matiere); if (dyn) me.userData.dyn = 1; return me; }, sH = m(PLACERS.pt(h, 20)), [hx, hz] = PLACERS.edgePt(sH, 1, 5), heli = new THREE.Group(), rotor = new THREE.Group(), hy = sH.y + 26; heli.userData.dyn = 1; h.scene.add(heli); // dyn: it moves, outside the fixed scenery merge (game.js)
    heli.position.set(hx, hy, hz); heli.rotation.y = h.across(sH) + Math.PI; rotor.position.set(-0.3, 1.75, 0); heli.add(dress(solid('@helico', { coque: 0xe8482a, blanc: 0xf4f0e0 })), rotor); h.pose('rotorHeli', { rotorBlade: h.mat('matGray'), chassis: h.mat('matGray') }, rotor);
    // the jumpers: three batches that move, a few dozen people in all
    const d = new THREE.Object3D(), batches = JUMP.map((l, k) => { const me = new THREE.InstancedMesh(solid('@gens1', { chemise: [0xe8482a, 0xf4f0e0, 0x2a62c8][k], peau: SKINS[k] }), MAT.matiere, Math.max(1, l.length)); me.count = l.length; me.userData.dyn = 1; me.frustumCulled = false; h.scene.add(me); return me; });
    return (dt, now) => { rotor.rotation.y = now * 0.025; heli.position.y = hy + Math.sin(now * 0.0011) * 0.6; heli.rotation.z = Math.sin(now * 0.0007) * 0.05;
      batches.forEach((me, k) => { JUMP[k].forEach((p, i) => { d.position.set(p[0], p[1] + Math.max(0, Math.sin(now * 0.009 + p[4])) * 0.32, p[2]); d.rotation.set(0, p[3], 0); d.updateMatrix(); me.setMatrixAt(i, d.matrix); }); me.instanceMatrix.needsUpdate = true; }); };
  };
})();
