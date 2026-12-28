// Shapes sculpted in Blender for "rome" (tools/blender/rome.py), as geometries: the shell and the wheel of the quadriga (model "quadriga" of shapes-cars.js), and its team in one piece (horses, harness, charioteer), ready for the shader of chariot-rome.js.
// Metres, in the frame of the car: x forward, y up, z to the right.
(function () {
  const M = window.ROME_MODELS, GOLD = 0xd9a83a, LEATHER = 0x4a2e1a, SKIN = 0xc08a62, flat = label => Object.values(SHAPES.sculpt(M[label]))[0];
  const KIND = { still: 0, body: 1, thigh: 2, shin: 3, head: 4, tail: 5, whip: 6, rein: 7 };
  const COATS = [[0x8a4e2a, 0x1c1410, 0x2a1a12], [0x4a3222, 0x120e0c, 0x1a120e], [0xc2b8a8, 0x6a645c, 0x8a8478], [0x9c6030, 0x2e1c10, 0xd8ccb8]]; // [coat, mane, lower legs] from left to right
  const bar = (a, b, t) => { const d = [0, 1, 2].map(i => b[i] - a[i]), l = Math.hypot(...d), g = new THREE.BoxGeometry(l, t, t).toNonIndexed(); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), new THREE.Vector3(...d.map(v => v / l)))); g.translate(...a.map((v, i) => v + d[i] / 2)); return g; };

  Object.assign(SHAPES, {
    shellRome: () => flat('shell'),
    wheelRome: r => { const g = flat('wheel'), P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, 0.5 + P.getX(i) / r * 0.42, 0.54 + P.getY(i) / r * 0.42); return g; }, // the painted wheel (textures-cars.js) laid on the carved one
    // team: colour of the faction; HX, ROW: the middle of the horses and their places across. aTeam = [kind, phase of the leg (0, 1 fore left and right, 2, 3 hind), horse, fore (1) or hind (0)]
    teamRome: (team, HX, ROW) => {
      const P = [], N = [], C = [], A = [], col = new THREE.Color();
      const add = (g, c, kind, leg = 0, horse = 0, fore = 0, dx = 0, dz = 0) => { const p = g.attributes.position.array, n = g.attributes.normal.array, s = g.attributes.color && g.attributes.color.array; col.set(c);
        for (let i = 0; i < p.length; i += 3) { const k = s ? s[i] : 1; P.push(p[i] + dx, p[i + 1], p[i + 2] + dz); N.push(n[i], n[i + 1], n[i + 2]); C.push(col.r * k, col.g * k, col.b * k); A.push(kind, leg, horse, fore); } };
      const put = (label, tints, ...a) => { for (const [zn, g] of Object.entries(SHAPES.sculpt(M[label]))) add(g, tints[zn], ...a); };
      ROW.forEach((z, i) => { const [coat, mane, sock] = COATS[i], T = { coat, mane, sock, team, gold: GOLD, leather: 0x2a1c12, dark: 0x0e0a08, pad: 0xe8dcc0, hoof: 0x17120e };
        put('body', T, KIND.body, 0, i, 0, HX, z); put('head', T, KIND.head, 0, i, 0, HX, z); put('tail', T, KIND.tail, 0, i, 0, HX, z);
        [[1, -1], [1, 1], [0, -1], [0, 1]].forEach(([fore, s], leg) => { put(fore ? 'arm' : 'thigh', T, KIND.thigh, leg, i, fore, HX, z + s * 0.14); put(fore ? 'shinFore' : 'shinHind', T, KIND.shin, leg, i, fore, HX, z + s * 0.14); });
        add(bar([-0.98, 1.49, -0.1 + i * 0.03], [HX + 1.27, 1.7, z], 0.02), 0x3a2416, KIND.rein, 1, i); }); // the reins, gathered in the left hand
      put('gear', { wood: 0x5a3a1e, gold: GOLD }, KIND.rein); put('driver', { team, skin: SKIN, leather: LEATHER, gold: GOLD }, KIND.still); put('whip', { team, skin: SKIN, leather: LEATHER }, KIND.whip);
      const g = new THREE.BufferGeometry(); for (const [n, v, k] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['aTeam', A, 4]]) g.setAttribute(n, new THREE.Float32BufferAttribute(v, k)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0.4, 1.1, 0), 2.8); return g;
    }
  });
})();
