// Placement of the scenery for "ville": adds its function to SCENERY. The shared placers come from scenery.js. See docs/methods/SCENERY.md.
// The expressway runs 60 m above the lower city; an upper street follows it on both sides, on the roofs of the podiums. This file: materials, footprints, towers, horizon, sky traffic, what moves.
// scenery-ville-street.js: pavement, shops, furniture, passers-by, gaps with a view. scenery-ville-landmarks.js: market and its dragon gate, lucky cat, guardian robot, train, footbridges, tunnel mouth and tunnel.
(function () {
  const { near } = PLACERS, GROUND = -60;
  window.VILLE = {};

  Object.assign(SCENERY, {
    ville(h) {
      const { THREE, scene, S, N, W, geo, mat, tx, addMat, box } = h, GLOWI = { emis: 1 }, DS = THREE.DoubleSide;
      let a = 20077; const rnd = () => (a = a * 1664525 + 1013904223 >>> 0) / 4294967296; // the city's own draw: nothing else on the map moves with it
      const facade = (label, k) => mat(label, { emissive: 0xffffff, emissiveMap: tx(label, k, 1) }, k, 0);
      const MAT = { paintV: mat('paintVille', { side: DS }), neonV: mat('paint', { emis: 1, side: DS, vertexColors: true }), shopsV: mat('shopsVille', { emis: 1, vertexColors: true }), signsV: mat('signsVille', { emis: 1, vertexColors: true }),
        mast: h.mat('matGray'), fleur: mat('blossomVille', { emissive: 0x24101e }), pavement: mat('pavementVille', { emissive: 0xffffff, emissiveMap: tx('pavementVille', 1), side: DS }, 0) };
      for (let k = 0; k < 3; k++) MAT['storeys' + k + 'V'] = facade('storeysVille', k); for (let k = 0; k < 4; k++) MAT['tower' + k + 'V'] = facade('towerVille', k);
      scene.userData.skin = MAT; // for pages/gallery.html
      // put(shape, x, y, z, ry, scale, ...settings): a model placed once; its geometry is built once per settings, the merge of game.js does the rest
      const CACHE = new Map(), put = (label, x, y, z, ry = 0, s = 1, ...q) => { const key = label + q.join(), Z = CACHE.get(key) || CACHE.set(key, geo(label, ...q)).get(key); return Object.entries(Z).map(([zn, g]) => { const m = new THREE.Mesh(g, MAT[zn]); m.position.set(x, y, z); m.rotation.y = ry; m.scale.setScalar(s); scene.add(m); return m; }); };
      // footprints already taken: rectangles [x, z, half-width, half-depth, rotation]; free(r) also keeps `clear` metres between the rectangle and the drivable band
      const TAKEN = [], axes = r => { const c = Math.cos(r[4]), s = Math.sin(r[4]); return [[c, -s], [s, c]]; };
      const touch = (p, q) => { const A = axes(p), B = axes(q), dx = q[0] - p[0], dz = q[1] - p[1]; if (Math.hypot(dx, dz) > Math.hypot(p[2], p[3]) + Math.hypot(q[2], q[3])) return false;
        return [...A, ...B].every(([u, v]) => { const R = (r, X) => r[2] * Math.abs(X[0][0] * u + X[0][1] * v) + r[3] * Math.abs(X[1][0] * u + X[1][1] * v); return Math.abs(dx * u + dz * v) < R(p, A) + R(q, B); }); };
      const free = (r, clear) => { if (TAKEN.some(q => touch(r, q))) return false; const [X, Z] = axes(r), nx = Math.ceil(r[2] / 2), nz = Math.ceil(r[3] / 2); // a point every 4 m at most, edges included
        for (let i = -nx; i <= nx; i++) for (let j = -nz; j <= nz; j++) { const u = i / nx * r[2], v = j / nz * r[3], x = r[0] + X[0] * u + Z[0] * v, z = r[1] + X[1] * u + Z[1] * v, s = S[near(h, x, z)]; if (Math.hypot(s.x - x, s.z - z) < W + clear) return false; } return true; };
      const signMats = ['ネオン', 'スピード', '危険', 'ホテル', '電脳', 'BAR', 'NOODLE', '24H'].map((txt, i) => mat('signboard', GLOWI, ['#ff003c', '#00f0ff', '#fcee0a', '#ff4fc8'][i % 4], txt)), beacons = [], ticks = [];
      const ctx = { h, rnd, MAT, put, TAKEN, free, touch, signMats, ticks, GROUND, dir: (s, sd) => Math.atan2(sd * s.tz, -sd * s.tx) }; // dir: rotation that turns the front (+Z) of what stands on side sd towards the road
      VILLE.landmarks(ctx); VILLE.street(ctx);

      box(5000, 1, 5000, mat('streets', { emis: 1, rep: [70, 70] }), 0, GROUND - 0.5, 200); // the lower city: its lit street grid seen from above
      // ---------- towers: six silhouettes at true storey height, taller away from the road; big signs hang on the ones close to it ----------
      for (let gx = -640; gx <= 840; gx += 54) for (let gz = -280; gz <= 800; gz += 54) {
        const x = gx + rnd() * 20 - 10, z = gz + rnd() * 20 - 10, s = S[near(h, x, z)], d = Math.hypot(s.x - x, s.z - z), type = [0, 1, 2, 3, 3, 4, 5, 0, 1, 3][rnd() * 10 | 0], w = 24 + rnd() * 16, dp = type === 2 || type === 5 ? w : 22 + rnd() * 12, ry = (rnd() - 0.5) * 0.5, high = 88 + rnd() * rnd() * 130 + Math.min(40, d * 0.2), seed = 1 + rnd() * 9000 | 0, k = rnd();
        if (!free([x, z, w / 2 + 2, dp / 2 + 2, ry], 15) && !(d > 45 && free([x, z, w / 3, dp / 3, ry], 15))) continue; const shrunk = !free([x, z, w / 2 + 2, dp / 2 + 2, ry], 15), f = shrunk ? 0.62 : 1; TAKEN.push([x, z, w / 2 * f, dp / 2 * f, ry]);
        const parts = put('cityTowerVille', x, GROUND, z, ry, 1, type, w * f, high, dp * f, seed, d > 80 ? 1 : 0), tip = parts.map(m => m.geometry.userData.tip).find(Boolean); if (d < 90) parts[0].castShadow = true;
        const c = Math.cos(ry), sn = Math.sin(ry); if (k < 0.5) beacons.push(x + tip[0] * c, GROUND + tip[1] + 0.6, z - tip[0] * sn);
        if (d < 170 && k > 0.35) { const tall = k > 0.7, sw = tall ? 5 : 14, sh = tall ? 14 : 7, face = Math.abs((s.x - x) * sn + (s.z - z) * c) > Math.abs((s.x - x) * c - (s.z - z) * sn), o = face ? (s.x - x) * sn + (s.z - z) * c > 0 ? 1 : -1 : (s.x - x) * c - (s.z - z) * sn > 0 ? 1 : -1; // on the wall that looks at the road, above the roofs of the upper street
          const e = (face ? dp : w) * f / 2 * (type === 4 && face ? 0.8 : type === 2 ? 0.98 : type === 5 ? 0.9 : 1) + 0.35, y = Math.min(high * 0.52, 60 + s.y + 26) + GROUND, m = box(face ? sw : 0.5, sh, face ? 0.5 : sw, signMats[seed % 8], x + (face ? sn : c) * o * e, y, z + (face ? c : -sn) * o * e); m.rotation.y = ry; }
      }
      { // distant megatowers, out of the fog: silhouettes pricked with windows against the horizon glow; one in three carries a narrower top
        const far = mat('towerFar', { emis: 1, fog: false }, '#0d0820', ['#ffd27a', '#7af0ff', '#ff5ad0'], 70), im = new THREE.InstancedMesh(geo('blk'), far, 60), D = new THREE.Object3D(); let n = 0; const set = (x, y, z, w, hh) => { D.position.set(x, y, z); D.scale.set(w, hh, w); D.updateMatrix(); im.setMatrixAt(n++, D.matrix); };
        for (let i = 0; i < 44; i++) { const t = i / 44 * 6.283 + rnd() * 0.1, rad = 1150 + rnd() * 500, hh = 200 + rnd() * rnd() * 600, w = 60 + rnd() * 90, x = 100 + Math.cos(t) * rad, z = 250 + Math.sin(t) * rad; set(x, hh / 2 - 60, z, w, hh); if (i % 3 === 0) set(x, hh - 60 + hh * 0.14, z, w * 0.5, hh * 0.28); }
        im.count = n; scene.add(im);
      }
      // floodlight beams sweeping the sky (game.js turns them toward the camera of each view)
      h.beams.push(...[[320, 120], [-120, 330], [520, -120], [80, 660], [-420, 60], [700, 420]].map(([x, z], i) => { const b = new THREE.Mesh(geo('beam'), addMat(tx('gradient', ['#5a7cff', '#ff2bd6', '#00f0ff'][i % 3], true), { opacity: 0.5 })); b.position.set(x, -60, z); scene.add(b); return b; }));
      // giant holograms: three signs in pure light, which turn and crackle, and two carps swimming in circles over the roofs
      const holos = [[250, 150, 210], [0, 185, 640], [640, 170, 520]].map(([x, y, z], i) => { const m = new THREE.Mesh(geo('hologram'), addMat(signMats[[0, 3, 4][i]].map, { opacity: 0.6 })); m.position.set(x, y, z); scene.add(m); return m; });
      const kg = geo('koiVille'), kois = [[430, 92, -40, 46, 6.5, 0], [-330, 74, 215, 34, 5, 2.4]].map(([x, y, z, r, s, p]) => { const m = new THREE.Mesh(kg, addMat(tx('hologramVille'), { opacity: 0.75, vertexColors: true, depthWrite: true, side: THREE.FrontSide })); m.scale.setScalar(s); m.userData.dyn = 1; m.userData.swim = [x, y, z, r, p]; scene.add(m); return m; });
      // traffic: points of light between the towers and in the streets below, and a dozen flying taxis near the road
      const MV = 110, mvP = new Float32Array(MV * 3), mvV = new Float32Array(MV * 2), mvC = new Float32Array(MV * 3), mvGeo = new THREE.BufferGeometry();
      for (let i = 0; i < MV; i++) {
        const air = i < 45, ax = rnd() < 0.5, v = (air ? 35 + rnd() * 60 : 14 + rnd() * 22) * (rnd() < 0.5 ? -1 : 1), cell = 5000 / 70, snap = (p, o) => o + Math.round((p - o) / cell) * cell; let x = -700 + rnd() * 1600, z = -350 + rnd() * 1200;
        if (!air) { if (ax) z = snap(z, -2300); else x = snap(x, -2500); } // on the ground: aligned with the street grid
        mvP.set([x, air ? 45 + rnd() * 130 : -59.5, z], i * 3); mvV.set(ax ? [v, 0] : [0, v], i * 2); mvC.set(air ? [[1, 1, 1], [1, 0.1, 0.2], [0.2, 0.9, 1]][i % 3] : [[1, 0.7, 0.3], [1, 1, 0.9]][i % 2], i * 3);
      }
      mvGeo.setAttribute('position', new THREE.BufferAttribute(mvP, 3)); mvGeo.setAttribute('color', new THREE.BufferAttribute(mvC, 3));
      const movers = new THREE.Points(mvGeo, new THREE.PointsMaterial({ size: 2, sizeAttenuation: false, vertexColors: true, fog: false })); movers.frustumCulled = false; scene.add(movers);
      const beaconGeo = new THREE.BufferGeometry(); beaconGeo.setAttribute('position', new THREE.Float32BufferAttribute(beacons, 3)); const beaconPts = new THREE.Points(beaconGeo, new THREE.PointsMaterial({ color: 0xff2030, size: 2, sizeAttenuation: false, fog: false })); scene.add(beaconPts);
      const NT = 14, tg = geo('taxiVille'), taxis = Object.entries(tg).map(([zn, g]) => { const m = new THREE.InstancedMesh(g, MAT[zn], NT); m.userData.dyn = 1; m.frustumCulled = false; scene.add(m); return m; }), TD = new THREE.Object3D(), fleet = Array.from({ length: NT }, (_, i) => ({ u: rnd() * N, v: (i & 1 ? 1 : -1) * (7 + rnd() * 8), off: (i & 1 ? 1 : -1) * (5 + rnd() * 9), y: 21 + rnd() * 16 })); // they follow the expressway, 21 m up at least, one direction per side; u = sample, 2 m each
      return (dt, now) => { // signs that blink, crackle or scroll; holograms, traffic, beacons
        signMats.forEach((m, i) => { m.color.setScalar(i % 3 === 0 ? ((now / 400 + i) & 1 ? 1 : 0.25) : i % 3 === 1 && Math.random() < 0.04 ? 0.3 : 1); if (i % 2) m.map.offset.x += dt * 0.12; });
        holos.forEach((m, i) => { m.rotation.y += dt * 0.25; m.material.opacity = 0.45 + 0.2 * Math.sin(now * 0.004 + i) - (Math.random() < 0.05 ? 0.3 : 0); });
        kois.forEach((m, i) => { const [x, y, z, r, p] = m.userData.swim, t = now * 0.00022 + p; m.position.set(x + Math.cos(t) * r, y + Math.sin(t * 3) * 4, z + Math.sin(t) * r); m.rotation.set(0, -t - Math.PI / 2 + Math.sin(now * 0.002 + i) * 0.18, 0); m.material.opacity = 0.7 - (Math.random() < 0.04 ? 0.35 : 0); });
        fleet.forEach((f, i) => { f.u = (f.u + f.v * dt + N) % N; const s = S[f.u | 0], q = S[((f.u | 0) + 1) % N], t = f.u % 1, y = f.y + s.y * 0.5 + Math.sin(now * 0.001 + i * 2) * 0.8; TD.position.set(s.x + (q.x - s.x) * t - s.tz * f.off, y, s.z + (q.z - s.z) * t + s.tx * f.off); TD.rotation.y = -Math.atan2(s.tz, s.tx) + (f.v < 0 ? Math.PI : 0); TD.updateMatrix(); for (const m of taxis) m.setMatrixAt(i, TD.matrix); }); for (const m of taxis) m.instanceMatrix.needsUpdate = true;
        for (let i = 0; i < MV; i++) { const x = mvP[i * 3] + mvV[i * 2] * dt, z = mvP[i * 3 + 2] + mvV[i * 2 + 1] * dt; mvP[i * 3] = x < -700 ? x + 1600 : x > 900 ? x - 1600 : x; mvP[i * 3 + 2] = z < -350 ? z + 1200 : z > 850 ? z - 1200 : z; }
        mvGeo.attributes.position.needsUpdate = true; beaconPts.visible = (now / 700 & 1) === 1; for (const f of ticks) f(dt, now);
      };
    },
  });
})();
