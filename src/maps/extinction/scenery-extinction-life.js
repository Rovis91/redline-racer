// The animals of "extinction" that move: what grazes and sets off, what sits and flies away. Each zone file writes in c.cast where its animals stand; here they get their legs and their wings.
// Everything is set off by the metre of the car the tick follows, and put back when a new run starts. shortcut: one clock for both halves of a split screen, the first player's; a clock per view the day two players complain of an event already over
(function () {
  const { PI, cos, sin, hypot, atan2, min, max, floor } = Math;
  // ways on the ground, every 2 metres: [x, z]. The track is not read here: tests/test-extinction.js checks that none comes near it
  const WAYS = {
    // the herd follows him round the inside of the great meander: all move like its middle does, on a quarter of a circle of radius R, closed a little round the calves
    herd(x, z, v, n, R = 45) { const T = [-0.903, -0.43], L = [T[1], -T[0]], out = []; for (let k = 0; k < n; k++) { const a = -k * 2 / R, s = 1 - 0.3 * min(1, k / 12), u = R * (cos(a) - 1), w = R * sin(a); out.push([v.x + (x - v.x) * s - L[0] * u + T[0] * -w, v.z + (z - v.z) * s - L[1] * u + T[1] * -w]); } return out; },
    straight(x, z, dx, dz, n) { return Array.from({ length: n }, (_, k) => [x + dx * k * 2, z + dz * k * 2]); },
    // beside the track from sample i, at the distance where he stands: o metres to the right of its line
    beside(S, i, per, o, n) { return Array.from({ length: n }, (_, k) => { const s = S[Math.round(i + k * 2 * per) % S.length]; return [s.x - s.tz * o, s.z + s.tx * o]; }); }
  };
  window.WAYS_EXTINCTION = WAYS;

  (window.EXTINCTION_ZONES = window.EXTINCTION_ZONES || []).push(c => {
    const { h, THREE, S, M, MARKS, cast, living, hash, surface, wet, at, per, ss, say } = c, L = LIVING_EXTINCTION, O = new THREE.Object3D(), ACTS = []; O.rotation.order = 'YZX';
    const crowd = (g, n, name, shadow) => { const o = new THREE.InstancedMesh(g, living.beast, n); o.name = name; o.userData.dyn = 1; o.frustumCulled = false; o.castShadow = !!shadow; o.receiveShadow = !!shadow; o.visible = false; h.scene.add(o); return o; };
    const set = (o, i, x, y, z, ry, s, roll = 0, pitch = 0, sy = s) => { O.position.set(x, y, z); O.rotation.set(roll, ry, pitch); O.scale.set(s, sy, s); O.updateMatrix(); o.setMatrixAt(i, O.matrix); o.instanceMatrix.needsUpdate = true; }, jit = a => (Math.random() - 0.5) * a;

    // ---------- on the ground: list [[x, y, z, turn, size, pose, coat]]; they breathe and look about, then, when the car passes metre go, turn and leave by their way at `speed` ----------
    const troop = (name, shape, list, { kind = shape, far = 0, go = 1e9, wait = 0, speed = 0, way, sound, range = 300, coats = 3 }) => { if (!list.length) return; const mid = [0, 2].map(k => list.reduce((a, b) => a + b[k], 0) / list.length);
      const parts = [0, 1, 2].map(q => { const l = list.filter((_, i) => i % 3 === q); if (!l.length) return null; const still = SHAPES[shape + 'Extinction'](l[0][5], q % coats).beast, G = way && kind ? L.gait(kind, 12, q % coats, far) : null, B = l.map(([x, y, z, ry, s], i) => ({ x, y, z, ry, turn: ry, s, k: hash(q, i), P: way ? way(x, z).map(([a, b]) => [a, wet(a, b), b]) : null }));
        return { q, still: far ? still.userData.far : still, G, B, o: crowd(far ? still.userData.far : still, l.length, name, 1) }; }).filter(Boolean);
      let t = -1, d = 0, ph = 0, clock = 0; const back = () => { t = -1; d = ph = 0; for (const { o, still, B } of parts) { o.geometry = still; for (const b of B) b.turn = b.ry; } }; back();
      ACTS.push({ back, step(dt, m, car) { const near = hypot(car.x - mid[0], car.z - mid[1]) < range; for (const p of parts) p.o.visible = near; if (!near) return; clock += dt; if (t < 0 && m >= go && m < go + 90) { t = 0; if (sound) say(sound, { x: mid[0], y: list[0][1], z: mid[1] }, 2, range); }
        let v = 0; if (t >= 0) { t += dt; v = speed * ss(wait, wait + 1.4, t); d += v * dt; ph += 12 * v / (L.STRIDE[kind] || 4) * dt; }
        for (const { q, G, B, o, still } of parts) { o.geometry = v > 0.3 && G ? G[floor(ph + q * 4) % 12] : still;
          B.forEach((b, i) => { let { x, y, z } = b; if (t >= 0) { const f = min(b.P.length - 1.01, d / 2), k = floor(f), u = f - k, [A, C] = [b.P[k], b.P[k + 1]]; x = A[0] + (C[0] - A[0]) * u; y = A[1] + (C[1] - A[1]) * u; z = A[2] + (C[2] - A[2]) * u; const to = atan2(A[2] - C[2], C[0] - A[0]), e = atan2(sin(to - b.turn), cos(to - b.turn)); b.turn += max(-2.4 * dt, min(2.4 * dt, e)); if (!G) y += 0.14 * Math.abs(sin(ph + i)) * min(1, v); } // (the calves have no image of their own: they skip)
            const idle = 1 - min(1, v); set(o, i, x, y, z, b.turn + idle * 0.07 * sin(clock * (0.4 + 0.3 * b.k) + b.k * 9), b.s, 0, idle * 0.014 * sin(clock * 1.5 + b.k * 7)); }); } } }); };
    const v = { x: MARKS.Z02_HERD.x + 21, z: MARKS.Z02_HERD.z - 67 }, dirAt = m => { const s = S[at(m)]; return [s.tx, s.tz]; }, side = (x, z, m0) => { let b = at(m0), e = 1e18; for (let i = at(m0 - 120); i < at(m0 + 120); i++) { const q = (S[i].x - x) ** 2 + (S[i].z - z) ** 2; if (q < e) { e = q; b = i; } } const s = S[b]; return [b, (z - s.z) * s.tx - (x - s.x) * s.tz]; };
    troop('mothers', 'edmontosaurus', cast.mothers, { range: 200 });
    troop('armoured', 'ankylosaurus', cast.ankylo, { go: 1060, speed: 1.1, coats: 2, range: 190, way: (x, z) => WAYS.straight(x, z, ...dirAt(1272), 14) });
    troop('herd', 'triceratops', cast.herd, { far: 1, go: 1930, wait: 0.5, speed: 7.5, range: 420, sound: 'hoovesExtinction', way: (x, z) => WAYS.herd(x, z, v, 44) });
    troop('calves', 'triceratopsCalf', cast.calves, { kind: null, go: 1930, wait: 0.6, speed: 7.5, range: 420, way: (x, z) => WAYS.herd(x, z, v, 44) });
    troop('duckbills', 'edmontosaurus', cast.ducks, { kind: 'edmontosaurusWalking', go: 2470, wait: 0.6, speed: 2.6, range: 260, sound: 'hootExtinction', way: (x, z) => WAYS.straight(x, z, ...dirAt(2630), 24) });
    // (moved up from their box of the plan, where the trunks hid them: a file a few metres behind the bank, which he overtakes)
    const file = cast.runners.map(([, , , , s, ...q], k) => { const m = 7474 + 6 * k, e = S[at(m)], o = e.wr + 9.5 + 7 * hash(k, 77), x = e.x - e.tz * o, z = e.z + e.tx * o; return [x, wet(x, z), z, atan2(-e.tz, e.tx), s, ...q]; });
    troop('runners', 'edmontosaurus', file, { go: 7330, speed: 14, range: 340, sound: 'hoovesExtinction', way: (x, z) => { const [i, o] = side(x, z, 7500); return WAYS.beside(S, i, per, o, 50); } });

    // ---------- in the air: sitting, then gone. sit [[x, y, z, turn, size]]; fly(i, t, p): where the i-th is t seconds after it left, into p = [x, y, z] ----------
    const flock = (name, n, { sit, fly, go, life = 14, late = 2, shape = 'pterosaurSmall', size = 1.4, sound, place, range = 420 }) => { const down = sit && crowd(SHAPES.pterosaurPerchedExtinction().beast, n, name), up = crowd(SHAPES[shape + 'Extinction']().beast, n, name + ' in the air'), a = [0, 0, 0], b = [0, 0, 0]; let t = -1;
      const gone = (o, i) => set(o, i, 0, -500, 0, 0, 0.001), back = () => { t = -1; for (let i = 0; i < n; i++) { if (sit) set(down, i, ...sit[i]); gone(up, i); } up.visible = false; }; back();
      ACTS.push({ back, step(dt, m, car) { if (t > life) { up.visible = false; if (down) down.visible = false; return; } const d = hypot(car.x - place[0], car.z - place[2]); if (down) down.visible = d < range; if (t < 0) { if (!go(m, d, car)) return; t = 0; up.visible = true; say(sound || 'wingsExtinction', { x: place[0], y: place[1], z: place[2] }, 2.2, 260); }
        t += dt; for (let i = 0; i < n; i++) { const e = t - late * hash(i, 71); if (e < 0) continue; if (down) gone(down, i); fly(i, e, a); fly(i, e + 0.1, b); set(up, i, ...a, atan2(a[2] - b[2], b[0] - a[0]), size * (0.8 + 0.4 * hash(i, 72)), 0, 0, size * (1 + 4.5 * sin(e * (15 + 5 * hash(i, 73)) + i))); } } }); };
    const WEST = atan2(-0.66, -0.75), leave = (sit, v0) => (i, t, p) => { const a = WEST + (hash(i, 74) - 0.5) * 0.9, r = v0 * (0.8 + 0.5 * hash(i, 75)) * t * min(1, 0.35 + t * 0.4), q = sit[i]; p[0] = q[0] + cos(a) * r + sin(t * 1.7 + i) * 1.4; p[1] = q[1] + 1 + (2.4 + 2.6 * hash(i, 76)) * t - 1.6 * sin(min(1, t) * PI); p[2] = q[2] + sin(a) * r + cos(t * 1.4 + i) * 1.4; }; // all to the north-west, away from the star
    { const v = MARKS.Z03_LEDGES, sit = cast.ledges; if (sit.length) flock('colony', sit.length, { sit, fly: leave(sit, 19), go: m => m >= 3400 && m < 3600, late: 3, place: [v.x, v.y0 + 22, v.z], size: 1.5 }); }
    // what slept in the leaning giant goes ahead of him between the trunks
    { const v = MARKS.Z01_LEANER, road = (i, t, p, v0) => { const s = S[at(676 + 26 * hash(i, 81) + v0 * (0.85 + 0.3 * hash(i, 82)) * t)], sd = i % 2 ? 1 : -1, o = sd * (2 + 9 * hash(i, 83) + t * (1.2 + 2 * hash(i, 84))) + sin(t * 2 + i) * 1.2; p[0] = s.x - s.tz * o; p[1] = s.y + 7.5 + 8 * hash(i, 85) + 1.1 * t + sin(t * 3 + i * 2) * 0.8; p[2] = s.z + s.tx * o; }, go = m => m >= 596 && m < 700, place = [v.x, S[at(690)].y + 14, v.z];
      flock('birds', 70, { shape: 'bird', size: 2.6, go, late: 0.9, life: 9, place, fly: (i, t, p) => road(i, t, p, 33) }); flock('leaner', 26, { go, late: 1.3, life: 9, size: 1.9, place, sound: 'callExtinction', fly: (i, t, p) => road(i + 200, t, p, 29) }); }
    // a dozen on each jam, that leave when he comes: here is something that breaks
    M.jams.forEach(([x, z, hx, , ry, y], k) => { const g = Object.values(SHAPES['jam' + PLACES_EXTINCTION.BREACHES[k][0] + 'PlaceExtinction']()), n = 13, sit = Array.from({ length: n }, (_, i) => { const a = ((i + 0.3 + 0.4 * hash(i, k)) / n - 0.5) * 2 * (hx - 0.6); let top = 0, b = 0; for (const { attributes: { position: p } } of g) for (let j = 0; j < p.count; j++) if (Math.abs(p.getX(j) - a) < 0.5 && p.getY(j) > top) { top = p.getY(j); b = p.getZ(j); } return [x + cos(ry) * a + sin(ry) * b, y + top - 0.05, z - sin(ry) * a + cos(ry) * b, hash(i, k, 2) * 6.3, 1.5 + 0.5 * hash(i, k, 3)]; });
      flock('jam birds ' + k, n, { sit, fly: leave(sit, 15), go: (m, d) => d < 90, late: 0.5, life: 9, size: 1.7, place: [x, y + 4, z] }); });

    // ---------- the giants: three on their rock until the impact, then over his head; others turn high above the first lap ----------
    { const FLY = L.gait('pterosaurFlying', 12, 0, 0), sit = cast.roost.map(([x, y, z, ry, s], k) => { const o = new THREE.Mesh(SHAPES.pterosaurExtinction(k, k).beast, living.beast); o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); o.castShadow = true; o.userData.dyn = 1; o.name = 'giant'; h.scene.add(o); return o; }), up = crowd(FLY[0], 3, 'giants in the air', 1), a = [0, 0, 0], b = [0, 0, 0]; let t = -1;
      const back = () => { t = -1; up.visible = false; for (const o of sit) o.visible = true; }; back();
      // metres ahead of him, aside and up; they come from behind, pass over, then bear away from the star
      const over = (k, e, m, p) => { const q = cast.roost[k], s = S[at(min(5000, max(4408, m + 23 * (e - 1.9) - 7 * k)))], o = [-6, 5, 0][k], u = max(0, e - 4.6), f = ss(0, 2, e), x = s.x - s.tz * o - 0.87 * 9 * u * u, z = s.z + s.tx * o - 0.49 * 9 * u * u, y = s.y + [15, 20, 26][k] + 2.4 * u * u; p[0] = q[0] + (x - q[0]) * f; p[1] = q[1] + (y - q[1]) * f - 3 * sin(min(1, e / 1.4) * PI); p[2] = q[2] + (z - q[2]) * f; };
      ACTS.push({ back, step(dt, m, car) { if (t < 0) { if (m < 4480 || m > 4560) { if (m > 4560) for (const o of sit) o.visible = false; return; } t = 0; say('sailExtinction', car, 2, 300); } if (t > 12) { up.visible = false; return; } t += dt; up.visible = true; up.geometry = FLY[floor(t * (t < 2.5 ? 17 : 10)) % 12];
        for (let k = 0; k < 3; k++) { const e = t - 0.3 - 0.35 * k; sit[k].visible = e < 0; if (e < 0) { set(up, k, 0, -500, 0, 0, 0.001); continue; } over(k, e, m, a); over(k, e + 0.15, m + 7, b); set(up, k, ...a, atan2(a[2] - b[2], b[0] - a[0]), 1.9 * (0.55 + 0.45 * min(1, e / 0.5)), 0.12 * sin(t * 1.3 + k)); } } });
      const RING = [[-1010, 62, 430, 90], [-1060, 78, 380, 62], [-960, 90, 520, 110], [-330, 84, 820, 75], [-280, 96, 900, 52], [230, 128, 420, 95], [170, 112, 300, 70], [-560, 88, -160, 85]], ring = crowd(FLY[0], RING.length, 'giants far up'); let k = 0;
      ACTS.push({ back() { }, step(dt, m) { ring.visible = m < 4600; if (!ring.visible) return; k += dt; ring.geometry = FLY[floor(k * 7) % 12]; RING.forEach(([x, y, z, r], i) => { const e = i % 2 ? 1 : -1, w = e * (k * 11 / r + i); set(ring, i, x + cos(w) * r, y + 5 * sin(k * 0.2 + i), z + sin(w) * r, -w - e * PI / 2, 1.3, e * 0.3); }); } }); }

    // ---------- the ash that falls on the second lap, round the first player ----------
    const ash = L.ash(h, 600); let was = 0;
    return (dt, now, car) => { if (!car) return; const m = c.metre(car.idx); if (m < was - 400) for (const a of ACTS) a.back(); was = m; for (const a of ACTS) a.step(dt, m, car); ash.step(dt, car.x, car.y, car.z, ss(4740, 5100, m) * (0.55 + 0.45 * ss(7500, 7800, m))); };
  });
})();
