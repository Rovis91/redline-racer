// Scenery placement for "steam" (Indian Steam): ground, gorge, road and rails, works of the line, the buildings of the plan, the vegetation; then what stands on the road and what moves (scenery-steam-life.js).
// PLACES and the metres of WORKS come from the plan, in the axes of the game. at(m): track sample at m metres from the start line; never by nearest point where the road passes over itself.
(function () {
  const { near, terrain, inst, indexed, edgePt } = PLACERS, D2R = Math.PI / 180;
  // name: [x, z, length along the front, depth, turn in degrees (the front, local +Z, looks at the road)]
  const PLACES = { gare: [-400.5, -371.2, 72, 17, 9.4], colis: [-231.9, -314.5, 42, 18, 177], chateauEau: [-103.8, -351.9, 12, 12, -17.2], tea1: [46, -380.6, 90, 35, 19.3], fabrique: [221.3, -243, 44, 21, 140.1], tea2: [385.8, -264.3, 80, 40, -34.5], belvedere: [617.7, 59.1, 24, 16, 110.6], signaux: [480.1, 296.4, 13, 9, -174.7],
    mur: [301.3, 93.6, 36, 4, -95.6], bosquet: [536.7, -314.7, 60, 28, 34.4], tete: [892.7, -189.3, 18, 12, -67], rochers: [790.5, 118.4, 45, 24, 72.1], garde: [649.7, 388.3, 16, 10, -153.6], cascade: [949.2, 19.1, 24, 20, -105.6], boutiques: [202.9, 358.1, 44, 15, 144.7], negoce: [73.7, 318.5, 36, 18, -16.7], marchands: [-117.2, 331.1, 36, 20, -165.7],
    facades: [-243.4, 204.6, 49, 15, -34.9], charbon: [-427.6, 182.9, 48, 22, 145.2], remise: [-533.3, 91.9, 64, 18, 130.9], tour: [-549.2, -34.8, 12, 12, -46.9], materiel: [-621.9, -184.3, 44, 16, 59.9] };
  const WORKS = { station: [75, 219], bridge: [981, 1082], viaduct: [2842, 3042], cutting: [3125, 3215], footbridge: 4157, hall: [4650, 4770] }, TEA = [560, 960], FOREST = [2560, 3760], TOWN = [3770, 4500];
  const RIVER = [[730, -170], [780, -90], [815, -38], [900, -10], [975, 70], [970, 250], [880, 440]], WATER = -8, LOW = 19.5; // LOW: altitude of the road that passes under the bridge
  // the slopes that hold the line, [from metre, height on the left, on the right, metres from the axis where the left and the right one start]: a flank above, a drop below, never a flat field
  const SLOPES = [[0, 34, 5, 64, 60], [235, 34, 12, 26, 46], [380, 44, -14, 17, 20], [960, 26, 10, 22, 30], [1130, 30, 8, 20, 30], [2140, 8, 8, 30, 30], [2320, 26, 24, 22, 24], [2760, 6, 6, 40, 40], [3060, 38, 34, 19, 19], [3740, 30, 20, 40, 40], [4540, 26, 8, 40, 46], [5000, 30, 5, 50, 60]];
  const ss = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, hsh = (i, j = 0) => { const v = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; return v - Math.floor(v); }; // hsh: fixed pseudo-random, the scenery never calls the shared one
  const toRiver = (x, z) => { let m = 1e9; for (let i = 1; i < RIVER.length; i++) { const [ax, az] = RIVER[i - 1], [bx, bz] = RIVER[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); m = Math.min(m, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return m; };
  const FAR = new Set('gare colis halleBay arbreOmbrage chataignier cryptomeria rhododendron bambou fougereArbre bosquet rocher falaise viaducBay pontSpirale atelierBay depotCharbon remise tourEau hangarMateriel boutique facade hangarNegoce fabriqueThe terrasseThe monastere stupa village temple maisonHaute banian arbreGeant paroi'.split(' ').map(n => n + 'Steam')); // shapes whose `far` setting gives cells.js its light version

  const SMALL = /^(voyageur|villageois|ouvrier|banc|bagages|horloge|lampadaire|etal|sacs|jarres|charrette|lanterne|paniers|caissesThe|caisseOutils|etabli|forge|roues|tourMeca|aiguillage|butoir|borneKm|semaphore|panneauGare|drapeaux|poteauTelegraphe|banniere|cueilleuse|elephant|drapeauxRoute|velum|pyloneThe|galerieMoulins|rocherMani|coulee)Steam$/; // people and furniture: one batch per shape, in the single material, instead of one per zone

  Object.assign(SCENERY, {
    steam(h) {
      const pack = CELLS(h), { THREE, S, N, T } = h, DS = { side: THREE.DoubleSide }, skin = SKIN_STEAM(h); h.scene.userData.skin = skin; // read by pages/gallery.html and loco-steam.js
      const at = m => Math.round(m / T.len * N) % N, idx = new Map(S.map((s, i) => [s, i])), [b0, b1] = WORKS.bridge.map(at), [v0, v1] = WORKS.viaduct.map(at), over = (i, a, b) => i >= a && i <= b, inZone = (i, [a, b], r = 40) => { const m = i / N * T.len; return ss((m - a + r) / r) * ss((b - m + r) / r); };

      // ---------- ground, gorge, river, range ----------
      const M0 = i => i / N * T.len, slope = S.map((s, i) => { const m = M0(i); let k = SLOPES.length - 1; while (SLOPES[k][0] > m) k--; return SLOPES[k]; }), mean = [1, 2, 3, 4].map(q => S.map((s, i) => { let v = 0; for (let j = -30; j <= 30; j += 5) v += slope[(i + j + N) % N][q]; return v / 13; })); // smoothed along the road
      const LOOP = S.slice(at(1060), at(2210)), HILL = [LOOP.reduce((v, s) => v + s.x, 0) / LOOP.length, LOOP.reduce((v, s) => v + s.z, 0) / LOOP.length], pads = Object.values(PLACES).map(([x, z, w, d, t]) => [x, z, w / 2, d / 2, Math.cos(t * D2R), Math.sin(t * D2R)]); // HILL: the middle of the spiral
      const off = (x, z) => { let m = 1e9; for (const [X, Z, hw, hd, c, sn] of pads) { const dx = x - X, dz = z - Z; m = Math.min(m, Math.hypot(Math.max(0, Math.abs(dx * c - dz * sn) - hw), Math.max(0, Math.abs(dx * sn + dz * c) - hd))); } return m; }; // metres to the nearest building
      const flank = (x, z, i, d) => { const s = S[i], q = (z - s.z) * s.tx - (x - s.x) * s.tz > 0 ? 1 : 0, H = mean[q][i], from = mean[2 + q][i]; let d2 = 1e9; for (let j = 160; j < N - 160; j += 6) { const o = S[(i + j) % N]; d2 = Math.min(d2, (o.x - x) ** 2 + (o.z - z) ** 2); } // the other arm of the road: between two arms the slope dies out
        return H * ss((d - from) / (Math.abs(H) * 1.5 + 14)) * ss((Math.sqrt(d2) - d) / 70) * ss((off(x, z) - 3) / 34) * ss((toRiver(x, z) - 60) / 60); };
      const knoll = (x, z, d) => 34 * ss((150 - Math.hypot(x - HILL[0], z - HILL[1])) / 105) * ss((d - 24) / 50); // the hill of the monastery
      const wave = (x, z) => Math.sin(x * 0.011 + 1.3) * Math.sin(z * 0.013 + 0.4) + 0.5 * Math.sin(x * 0.027 - z * 0.021);
      let lx, lz, lk; const by = (x, z) => x === lx && z === lz ? lk : (lx = x, lz = z, lk = near(h, x, z)); // the layers ask for the same vertex one after the other
      const g = terrain(h, { stepSec: 9, margin: 480, under: 1, mat: h.mat('groundForestSteam'), ground: s => { const i = idx.get(s); return over(i, b0, b1) ? LOW : over(i, v0, v1) ? s.y - 26 * ss(Math.min(i - v0, v1 - i) / 14) : s.y; },
        hollow: (x, z, y) => { const i = near(h, x, z), d = Math.hypot(x - S[i].x, z - S[i].z), free = over(i, v0 + 6, v1 - 6) ? 1 : ss((d - 26) / 45); // the river digs its bed, except under a road laid on the ground
          return -flank(x, z, i, d) - knoll(x, z, d) + free * Math.max(0, y - (WATER - 4)) * ss((75 - toRiver(x, z)) / 55) - ss((d - 60) / 220) * (26 + 22 * wave(x, z)) * ss((toRiver(x, z) - 70) / 120); }, // and far from the road the hills rise
        layerSet: [{ tex: ['groundTeaSteam'], weight: (x, z) => Math.max(inZone(by(x, z), TEA, 80), 0.5 * ss(wave(x * 2.3, z * 2.3))) }, { tex: ['groundEarthSteam'], weight: (x, z, y, p, d) => (1 - ss((d - 17) / 14)) * (0.45 + 0.55 * Math.max(inZone(by(x, z), TOWN), 1 - inZone(by(x, z), [200, 4400], 60))) }, { tex: ['rockFaceSteam'], slope: [0.16, 0.34], side: 1 }] });
      h.water(WATER, { size: [700, 900], x: 930, z: 130, depth: 4, clarity: 1.4, shallow: 0x6f949a, deep: 0x3a5a60, foam: 0.6, mirror: 0 }); // no mirror render: it would draw the whole map a second time for a river seen from high above
      { const p = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), h.mat('paint', { c: 0x68784e })); p.rotation.x = -Math.PI / 2; p.position.y = WATER - 8; h.scene.add(p); }

      // ---------- road, rails: three tracks set flush in the road ----------
      const flat = { ...DS, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, paving = h.mat('pavingSteam', flat), ballast = h.mat('ballastSteam', { ...flat, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
      const paved = [WORKS.station, WORKS.bridge, [2830, 3055], [3860, 4440], WORKS.hall].map(z => z.map(at)); // the ballast is drawn for the width of the lane, the setts for a third of it
      h.ribbon(0, N, s => -s.a, 0.01, s => s.a, 0.01, ballast, 24); for (const [a, b] of paved) for (const k of [-1, -1 / 3, 1 / 3]) h.ribbon(a, (b - a + N) % N, s => k * s.a, 0.01, s => (k + 2 / 3) * s.a, 0.01, paving, 8, 16); // ballast all along, the setts lie over it and thin out at their ends
      { const wood = h.mat('sleeperSteam', { ...DS, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); let last = 0; for (const [a, b] of [...paved, [N, N]]) { for (const c of [-5.5, 0, 5.5]) h.ribbon(last, a - last, c - 1.25, 0.018, c + 1.25, 0.018, wood, 8); last = b; } }
      { const steel = h.mat('railSteam', { ...DS, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); for (const c of [-5.5, 0, 5.5]) for (const e of [-0.62, 0.62]) h.ribbon(0, N, c + e - 0.12, 0.025, c + e + 0.12, 0.025, steel, 8); }

      // ---------- placing ----------
      const PUT = new Map(), put = (label, x, y, z, ry = 0, { s = 1, sx = 1, sy = 1, sz = 1, a = [], over = 0 } = {}) => { label += 'Steam'; const k = label + a.join() + over; (PUT.get(k) || PUT.set(k, { label, a, over, l: [] }).get(k)).l.push([x, y, z, ry, s * sx, s * sy, s * sz]); }; // over: allowed over the road
      const taken = [], take = (x, z, w, d, ry) => taken.push([x, z, w / 2, d / 2, Math.cos(ry), Math.sin(ry)]), free = (x, z, r) => !taken.some(([X, Z, hw, hd, c, sn]) => { const dx = x - X, dz = z - Z; return Math.abs(dx * c - dz * sn) < hw + r && Math.abs(dx * sn + dz * c) < hd + r; }); // the footprints of the buildings
      const dist = (x, z) => { const s = S[near(h, x, z)]; return Math.hypot(x - s.x, z - s.z) - s.a; }; // metres behind the wall
      // a building on the highest ground under it, a stone plinth down to the lowest; F(label, local x, local z, { t: further turn, dy }) places in its frame
      const site = (name, { y } = {}) => { const [x, z, w, d, t] = PLACES[name], ry = t * D2R, c = Math.cos(ry), sn = Math.sin(ry); let lo = 1e9, hi = -1e9; for (const a of [-0.5, 0, 0.5]) for (const b of [-0.5, 0, 0.5]) { const v = g.hAt(x + a * w * c + b * d * sn, z - a * w * sn + b * d * c); lo = Math.min(lo, v); hi = Math.max(hi, v); } const Y = y ? y(lo, hi) : hi; take(x, z, w, d, ry);
        if (Y - lo > 1 && !y) { const H = Y - lo + 1, m = h.pose('boxMesh', skin.stone, h.scene, [x, Y - H / 2 - 0.02, z], w + 0.8, H, d + 0.8); m.rotation.y = ry; }
        return (label, lx = 0, lz = 0, o = {}) => put(label, x + lx * c + lz * sn, Y + (o.dy || 0), z - lx * sn + lz * c, ry + (o.t || 0), o); };
      // a thing `off` metres behind the wall on side sd, its front (+Z, or +X with x: 1) towards the road
      const along = (label, m, sd, off, o = {}) => { const i = (at(m) + N) % N, s = S[i], [x, z] = edgePt(s, sd, s.a + off); if (!o.any && dist(x, z) < off - 1) return; const y = o.level ? s.y : Math.min(g.hAt(x, z), s.y + 6); put(label, x, y + (o.dy || 0), z, Math.atan2(s.tz * sd, -s.tx * sd) - (o.x ? Math.PI / 2 : 0) + (o.t || 0), o); };
      // a piece that spans or carries the road, at m metres; k = 1 turns it round
      const span = (label, m, k = 0, o = {}) => { const s = S[at(m)]; put(label, s.x, s.y + (o.dy || 0), s.z, h.across(s) + k * Math.PI, { over: 1, ...o }); };
      const bend = (m, k = 0) => { const i = at(m), s = S[i], a = S[(i - 5 + N) % N], b = S[(i + 5) % N], sg = k ? -1 : 1; return [Math.abs(s.k) > 1 / 2500 ? +(sg / s.k).toFixed(0) : 0, +(sg * (a.y - b.y) / 20).toFixed(4)]; }; // radius and climb towards +Z, which looks back down the road

      // ---------- the works of the line ----------
      { const [a, b] = WORKS.station; for (let m = a + 6; m < b; m += 12) span('halleBay', m, 0, { sz: 1.06 }); span('halleGable', a - 0.4); span('halleGable', b + 0.4, 1); }
      { const [a, b] = WORKS.hall; for (let m = a + 6; m < b; m += 12) span('atelierBay', m, 0, { sz: 1.04 }); span('atelierPignon', a - 0.6); span('atelierPignon', b + 0.6, 1); span('pontRoulant', a + 42); span('pontRoulant', a + 90); for (let m = a + 18; m < b; m += 24) for (const x of [-7, 7]) { const s = S[at(m)], [X, Z] = edgePt(s, 1, x); put('lampeAtelier', X, s.y + 11, Z, 0, { over: 1 }); } }
      span('pontSpirale', 1031.5, 0, { a: [0, ...bend(1031.5)] }); for (const d of [25, 35, 45]) for (const sd of [-1, 1]) span('pontCulee', 1031.5 + sd * d, 0, { a: bend(1031.5 + sd * d) });
      { const [a, b] = WORKS.viaduct, deep = m => { const s = S[at(m)]; return Math.ceil(Math.max(15, s.y - g.hAt(s.x, s.z) + 3)); }; span('viaducCulee', a + 6, 1, { a: [deep(a + 6), ...bend(a + 6, 1)] }); span('viaducCulee', b - 6, 0, { a: [deep(b - 6), ...bend(b - 6)] }); for (let m = a + 23; m < b - 12; m += 22) span('viaducBay', m, 0, { a: [deep(m), 0, ...bend(m)] }); }
      { const [a, b] = WORKS.cutting; for (let m = a + 4.5, k = 0; m < b; m += 9, k++) for (const sd of [-1, 1]) { const s = S[at(m)], [x, z] = edgePt(s, sd, s.a + 1.6); put(k % 4 === 1 ? 'trancheeMur' : 'tranchee', x, s.y, z, h.across(s) + (sd < 0 ? Math.PI : 0), { a: k % 4 === 1 ? [] : [(k + (sd > 0)) % 3], sz: 1.06, over: 1 }); take(x + (sd * -s.tz) * 5, z + (sd * s.tx) * 5, 14, 10, h.across(s)); } span('portail', a - 1); span('portail', b + 1, 1); }
      span('passerelle', WORKS.footbridge);
      span('portiqueBazar', 3795); span('portiqueBazar', 4425, 1);

      // ---------- the buildings of the plan ----------
      { let F = site('gare'); F('gare'); F = site('colis'); F('colis'); site('chateauEau')('chateauEau'); F = site('fabrique'); F('fabriqueThe'); site('belvedere')('belvedere'); site('signaux')('cabineSignaux', -0.5); site('bosquet'); site('tete')('teteViaduc'); site('garde')('cabaneGarde'); site('negoce')('hangarNegoce'); site('marchands')('courMarchands'); site('tour')('tourEau'); site('materiel')('hangarMateriel');
        for (const [n, nx] of [['tea1', 4], ['tea2', 4]]) { const F = site(n, { y: (lo, hi) => lo + (hi - lo) * 0.4 + 0.4 }), W = PLACES[n][2] / nx; for (let i = 0; i < nx; i++) for (const j of [0, 1]) F('terrasseThe', (i - (nx - 1) / 2) * W, 8.5 - j * 16.6, { dy: j * 2.6, sx: W / 22 }); }
        F = site('mur', { y: lo => lo }); for (const x of [-12, 0, 12]) F('murSoutenement', x); F = site('rochers', { y: lo => lo - 1 }); F('falaise'); F = site('cascade', { y: () => WATER - 0.3 }); F('cascade', 0, 0, { sy: 1.25 });
        { const [x, z, , , t] = PLACES.bosquet; for (const [a, b, r] of [[-19, 5, 0], [1, -5, 2.4], [19, 5, 1.2]]) { const c = Math.cos(t * D2R), sn = Math.sin(t * D2R), X = x + a * c + b * sn, Z = z - a * sn + b * c; put('bosquet', X, g.hAt(X, Z), Z, r); } }
        F = site('boutiques'); for (let i = 0; i < 4; i++) F('boutique', -16.5 + i * 11, 0, { a: [i] }); F = site('facades'); for (let i = 0; i < 4; i++) F('facade', -18.3 + i * 12.2, 0, { a: [i] });
        F = site('charbon'); F('depotCharbon'); F('tasCharbon', -30, 4); F('grue', 30, 5, { t: 2.2 }); F = site('remise'); F('remise'); F('cheminee', -26, -14); }

      const moves = STEAM.soul({ h, g, S, N, T, at, skin, put, along, span, take, hsh, dist, free, WORKS, TOWN, WATER, PLACES, HILL });

      // ---------- the vegetation: a jittered grid, the kind of each plant by zone and by large blots ----------
      const X = S.map(s => s.x), Z = S.map(s => s.z), x0 = Math.min(...X) - 170, x1 = Math.max(...X) + 170, z0 = Math.min(...Z) - 170, z1 = Math.max(...Z) + 170, blot = (x, z, f, p) => Math.sin(x * f + p) * Math.sin(z * f * 1.27 + p * 1.7) + 0.55 * Math.sin(x * f * 2.3 - z * f * 1.9 + p * 0.6);
      for (let i = 0; x0 + i * 15 < x1; i++) for (let j = 0; z0 + j * 15 < z1; j++) { const x = x0 + (i + hsh(i, j)) * 15, z = z0 + (j + hsh(j, i + 7)) * 15, d = dist(x, z), k = near(h, x, z), r = hsh(i + 31, j), u = hsh(i, j + 57), ry = u * 6.28, y = g.hAt(x, z); if (d < 5.5 || d > 165 || d > 90 && (i + j) % 2 || y < WATER + 1.5 || !free(x, z, 5) || over(k, v0 - 4, v1 + 4) && d < 24 || over(k, b0 - 6, b1 + 6) && d < 14) continue;
        const forest = inZone(k, FOREST, 120), tea = inZone(k, TEA, 40), town = Math.max(inZone(k, TOWN, 20), 1 - inZone(k, [330, 4500], 40)), wood = 0.36 + 0.4 * forest + 0.28 * ss(blot(x, z, 0.021, 1.1)) * (1 - town) + 0.12 * ss((d - 50) / 60) - 0.1 * tea, s = (0.8 + 0.45 * u) * (d > 90 ? 1.3 : 1), low = d < 11; // low: nothing wide against the wall
        if (r < wood) { const q = hsh(i + 5, j + 11), kind = tea > 0.5 ? 'arbreOmbrage' : forest > 0.4 ? (low ? ['fougereArbre', 'rhododendron'] : ['chataignier', 'cryptomeria', 'chataignier', 'fougereArbre', 'bambou', 'cryptomeria']) : low ? ['rhododendron', 'bambou'] : ['chataignier', 'arbreOmbrage', 'rhododendron', 'cryptomeria', 'bambou'], n = Array.isArray(kind) ? kind[q * kind.length | 0] : kind;
          put(n, x, y - 0.2, z, ry, { s, a: [.../chataignier|arbreOmbrage/.test(n) ? [u * 3 | 0] : [], ...(d > 34 ? [1] : [])] }); } // the light version from the second row on
        else if (d < 60 && r < wood + 0.3 && tea < 0.5) { const q = hsh(i + 9, j + 3); if (q < 0.18 + 0.25 * forest) put('rocher', x, y, z, ry, { a: [u * 3 | 0], s: 0.5 + 0.7 * u }); else put('buisson', x, y, z, ry, { a: [u * 2 | 0], s: 0.9 + 0.8 * u }); } }
      // the plantations: rows of tea that follow the road, a gap for the pickers now and then
      for (let m = TEA[0]; m < TEA[1]; m += 8.1) for (const sd of [-1, 1]) for (let r = 0; r < 15; r++) { if (r % 6 === 5 || (m / 8.1 | 0) % 9 === 8) continue; const s = S[at(m)], [x, z] = edgePt(s, sd, s.a + 4 + r * 1.75); if (s.k * sd > 0 && 1 / Math.abs(s.k) < s.a + 40 || dist(x, z) < 3 || !free(x, z, 3)) continue; const e = [-4, 4].map(l => g.hAt(x + s.tx * l, z + s.tz * l)); if (Math.abs(e[0] - e[1]) > 1.1) continue; put('rangThe', x, Math.min(...e) - 0.05, z, Math.atan2(-s.tz, s.tx), { over: 1 }); }
      // the horizon: forested hills, then the snowy range to the north
      for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283 + 0.25 * Math.sin(k * 5.1), R = 1080 + 130 * Math.sin(k * 2.7), sc = 1.5 + 0.6 * hsh(k, 2); put('colline', 150 + Math.cos(a) * R * 1.15, -12, Math.sin(a) * R, k * 1.9, { a: [k % 2], s: sc, over: 2 }); }
      for (let k = 0; k < 9; k++) { const a = -Math.PI / 2 + (k - 4) * 0.36, R = 2350 + 160 * (k & 1), x = 150 + Math.cos(a) * R, z = Math.sin(a) * R; put('himalaya', x, -40, z, Math.atan2(150 - x, -z), { a: [k % 2], s: 1.15 + 0.35 * hsh(k, 5), over: 2 }); }

      // the sea of clouds: the line runs above it, the far hills stand in it
      { const puff = new THREE.IcosahedronGeometry(1, 2).toNonIndexed(), P = puff.attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) < -0.25) P.setY(i, -0.25); puff.computeVertexNormals(); const l = []; for (let k = 0; k < 120; k++) { const a = k * 2.39996, R = 980 + 1250 * Math.sqrt(hsh(k, 21)), w = 90 + 150 * hsh(k, 22); l.push([200 + Math.cos(a) * R * 1.12, -26 + 30 * hsh(k, 23), Math.sin(a) * R, k * 1.7, w, w * (0.2 + 0.12 * hsh(k, 24)), w * 0.7]); }
        const m = inst(h, puff, h.mat('paint', { c: 0xffe6cc, emis: 0.45 }), l); m.castShadow = m.receiveShadow = false; }

      const tick = STEAM.life({ h, g, S, N, T, at, skin, put, along, span, site, hsh, dist, free, WORKS, TEA, FOREST, TOWN, WATER, PLACES, HILL, LOOP });

      // everything placed, one batch per shape and zone. Nothing reaches over the road, whatever placed it, but for what is said to (over)
      { const out = new Map(), B = new THREE.Box3(); for (const { label, a, over, l } of PUT.values()) { const O = h.zones(label, skin, ...a), k = /viaducBay/.test(label) ? 1 : /pontSpirale/.test(label) ? 0 : /^(arbreOmbrage|chataignier|rocher|boutique|facade|village|maisonHaute|arbreGeant|paroi)/.test(label) ? 1 : 0, b = [...a]; if (k > b.length) b.push(0); b[k] = 1; const light = FAR.has(label) && !a[k] ? h.zones(label, skin, ...b) : {}; B.makeEmpty(); for (const q of Object.values(O)) { q.computeBoundingBox(); B.union(q.boundingBox); }
          const keep = over ? l : l.filter(([x, y, z, ry, sx, sy, sz]) => { const c = Math.cos(ry), sn = Math.sin(ry), w = (B.max.x - B.min.x) * sx, d = (B.max.z - B.min.z) * sz, A = Math.ceil(w / 4), D = Math.ceil(d / 4); for (let i = 0; i <= A; i++) for (let j = 0; j <= D; j++) { const p = B.min.x * sx + w * i / A, q = B.min.z * sz + d * j / D, X = x + p * c + q * sn, Y = z - p * sn + q * c, s = S[near(h, X, Y)]; if (Math.hypot(X - s.x, Y - s.z) < s.a + 0.3 && y + B.max.y * sy > s.y - 1 && y + B.min.y * sy < s.y + 9) { out.set(label, (out.get(label) || 0) + 1); return false; } } return true; });
          if (SMALL.test(label)) { inst(h, SKIN_STEAM.solid(O, skin), SKIN_STEAM.mat(h), keep); continue; }
          for (const [zn, G] of Object.entries(O)) { const q = indexed(h, G); if (light[zn]) q.userData.far = light[zn]; const m = inst(h, q, skin[zn], keep); if (over === 2) m.castShadow = m.receiveShadow = false; } }
        if (out.size) console.info('steam: left out, over the road: ' + [...out].map(([k, n]) => n + ' ' + k).join(', ')); }
      pack({ plain: /matter|leaf|board|cloth|bark|tea|jute|rust|coal|plates/, drawn: /stone|brick|plaster|rock|tin|slate|window|hill/, breaks: false }); CELLS.ground(h, g, 400, y => y > WATER - 6);
      const passing = STEAM.events({ h, S, N, at, hsh });
      return (dt, now, car) => { tick(dt); moves(dt); passing(dt, car); };
    }
  });
})();
