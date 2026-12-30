// What lives in the villa of "roomba" (Roomba Rush): the cat that turns up all along the lap, the mirror ball and the toy train of the games room, soap bubbles in the bathroom, toast and steam in the kitchen.
// Everything runs on the sum of dt: pause freezes it. Nothing here collides. Lengths in metres of the villa; every moving piece hangs from a group scaled by K.
(function () {
  const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), ease = t => t * t * (3 - 2 * t);

  ROOMBA.life = (h, { SKIN, kit, C, K, UP }) => {
    const { THREE, scene, S, N } = h, { ROOF } = VILLA_ROOMBA, TICK = [], SEEN = [], // SEEN: [object, x, z, altitude of the floor or null (seen from both), distance]: drawn for the views whose car is that near
      P3 = (x, y, z) => ({ x: x * K, y: y * K, z: -z * K });
    const group = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.userData.dyn = 1; parent.add(g); return g; }, root = group(scene); // root: metres of the villa, z to the south like three.js
    root.scale.setScalar(K); root.updateMatrixWorld();
    const piece = (parent, ...model) => { for (const [zn, g] of Object.entries(ROOMBA.sculpt(typeof model[0] === 'string' ? add => add(...model) : model[0], 1))) { const m = new THREE.Mesh(g, SKIN[zn]); m.userData.dyn = 1; m.castShadow = !!g.userData.shadows; m.receiveShadow = true; parent.add(m); } return parent; };
    const thin = opacity => h.mat('matterRoomba', { vertexColors: true, emis: 1, transparent: true, opacity, depthWrite: false }); // soap, steam: seen by their own light
    const many = (draw, zone, n, mat = SKIN[zone]) => { const k = kit({ k: 1, foot: 0.01, dim: 1 }); draw(k); const m = new THREE.InstancedMesh(k.done()[zone], mat, n); m.userData.dyn = 1; m.frustumCulled = false; root.add(m); return m; }, D = new THREE.Object3D();

    // ---------- the cat: a Siamese, 26 cm at the shoulder, five times as high as a car ----------
    { const FUR = 0xefdcba, MARK = 0x4a2e22, LEG = 0.122, HIP = 0.25;
      const cat = group(root), body = group(cat), torso = group(body), neck = group(body), head = group(neck);
      piece(torso, 'catTorso'); piece(neck, 'catNeck'); piece(head, 'catHead');
      // four legs of two segments, bent backwards in front and forwards behind; the paw follows the floor
      const legs = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([sx, fr]) => { const a = group(body), b = group(a, 0, -LEG, 0), paw = group(b, 0, -LEG, 0); piece(a, fr > 0 ? 'catArm' : 'catThigh'); piece(b, 'catShin'); piece(paw, 'catPaw'); return { sx, fr, a, b, paw, ph: (sx > 0 ? 0 : 0.5) + (fr > 0 ? 0.25 : 0) }; }); // ph: a walk, the four paws land one after the other
      const tail = []; { let p = torso; for (let i = 0; i < 8; i++) { p = group(p, 0, i ? 0 : 0.02, i ? -0.045 : -0.195); piece(p, 'catTail', 0, 0, 0, { s: [1 - i * 0.053, 1 - i * 0.053, 1], c1: i < 2 ? FUR : MARK }); tail.push(p); } }
      // It lives on the lap itself, a place where nothing stands in its way: a position u (samples) and a distance off the axis. It waits at one of SPOTS, or strolls towards the car; when the car comes it bolts ahead of it, in full view, tires, leaps over it and sits down to watch it go.
      // Once the car is far, it goes to wait further along the lap, never where it was lately: some three meetings a lap, all in different places. [sample, distance off the axis, 1 = strolling]
      const SPOTS = [[45, 0.3], [150, 0.1, 1], [232, 0.35], [275, -0.3, 1], [345, 0.4], [430, 0.15, 1], [508, 0.35], [560, -0.3, 1], [622, 0], [690, 0.2, 1], [742, -0.3], [800, 0.1, 1], [880, -0.15], [960, 0.35, 1]], REST = 60;
      const mod = u => (u % N + N) % N, ahead = (u, i) => mod(u - i + N / 2) - N / 2, on = (u, d) => { u = mod(u); const i = Math.floor(u), f = u - i, a = S[i], b = S[(i + 1) % N], m = (p, q) => mix(p, q, f); return [(m(a.x, b.x) - m(a.tz, b.tz) * d * K) / K, m(a.y, b.y) / K, -(m(a.z, b.z) + m(a.tx, b.tx) * d * K) / K]; };
      const st = { u: SPOTS[1][0], off: SPOTS[1][1], x: 0, y: 0, z: 0, ry: 0, tilt: 0, mode: 'wait', stroll: 1, run: 0, v: 0, sit: 1, ph: 0, leap: -1, scared: 0, look: 0, t: 0, met: 0, last: [1] }; { const p = on(st.u, st.off); st.x = p[0]; st.y = p[1]; st.z = p[2]; }
      TICK.push((dt, car) => { st.t += dt; st.scared = Math.max(0, st.scared - dt); const c = [car.x / K, car.y / K, -car.z / K], sp = Math.hypot(car.vx, car.vz) / K, step = 2 / K, gap = ahead(st.u, car.idx) * step; let dx = c[0] - st.x, dz = c[2] - st.z, dist = Math.hypot(dx, dz), go = 0; const level = Math.abs(c[1] - st.y) < 0.6;
        if (st.mode === 'gone' && (gap < -REST * step || gap > REST * step)) { // out of sight: the next place, 27 % of a lap ahead of the car at least
          const k = SPOTS.map((q, i) => i).filter(i => !st.last.includes(i)).sort((a, b) => mod(SPOTS[a][0] - car.idx - 0.27 * N) - mod(SPOTS[b][0] - car.idx - 0.27 * N))[0], q = SPOTS[k]; st.last = [...st.last, k].slice(-8); Object.assign(st, { u: q[0], off: q[1], stroll: q[2], mode: 'wait', v: 0, sit: q[2] ? 0 : 1, scared: 0, leap: -1 }); const p = on(st.u, st.off); st.x = p[0]; st.y = p[1]; st.z = p[2]; const s = S[q[0]]; st.ry = Math.atan2(-s.tx, -s.tz); dx = c[0] - st.x; dz = c[2] - st.z; dist = Math.hypot(dx, dz); }
        if (st.mode === 'wait') { if (st.stroll && gap > 0 && gap < 9 && dist > 2.4) go = -0.42; if (level && sp > 0.3 && gap > -0.2 && gap < 1.1 + sp * 0.75) { st.mode = 'run'; st.run = 0; st.met++; st.scared = 4; SOUND.brief('meowRoomba', { x: st.x * K, y: (st.y + 0.3) * K, z: -st.z * K }, 0.8, 160); } }
        if (st.mode === 'run') { st.run += dt; go = st.leap >= 0 ? 0 : st.run < 3.6 ? Math.min(2.4, Math.max(0.9, sp * (gap < 1.3 ? 1.08 : 0.85))) : Math.max(0.35, sp * 0.45); if (st.leap < 0 && st.run > 0.8) st.off += clamp(clamp(car.d / K, -0.3, 0.3) - st.off, -0.25 * dt, 0.25 * dt); // it ends up in front of the car, and has to leap
          if (st.leap < 0 && st.run > 0.5 && gap < 0.3 + sp * 0.3 && gap > -0.1) { st.leap = 0; } if (gap < -0.5 && st.leap < 0) st.mode = 'gone'; }
        if (st.leap >= 0) st.off += clamp((car.d > 0 ? -0.43 : 0.43) - st.off, -dt, dt); // it comes down beside the car, not in front of the camera
        if (st.leap >= 0 && (st.leap += dt / 0.95) >= 1) { st.leap = -1; st.mode = 'gone'; }
        const up = st.leap < 0 ? 0 : 4 * st.leap * (1 - st.leap), sitting = st.leap < 0 && !go; st.v += clamp(Math.abs(go) - st.v, -4 * dt, 5 * dt); const way = go < 0 ? -1 : 1, was = [st.x, st.y, st.z]; st.u = mod(st.u + way * st.v * dt / step); [st.x, st.y, st.z] = on(st.u, st.off);
        { const s = S[Math.floor(st.u)], a = sitting && dist < 7 ? Math.atan2(dx, -dz) : Math.atan2(s.tx * way * (sitting ? -1 : 1), s.tz * way * (sitting ? -1 : 1)); st.ry += clamp(wrap(a - st.ry), -dt * 7, dt * 7); const m = Math.hypot(st.x - was[0], st.z - was[2]), fast = clamp((st.v - 0.8) / 0.6, 0, 1); st.fast = fast; st.ph = (st.ph + m / (0.26 + 0.3 * fast)) % 1; st.tilt += ((m > 1e-4 ? -Math.atan2(st.y - was[1], m) : 0) - st.tilt) * Math.min(1, dt * 8); }
        st.sit += clamp((sitting && st.v < 0.05 ? 1 : 0) - st.sit, -dt * 2.4, dt * 1.6);
        const seen = level && dist < 5 ? clamp(wrap(Math.atan2(dx, -dz) - st.ry), -1.25, 1.25) : Math.sin(st.t * 0.45) * 0.35 * st.sit, q = ease(st.sit), walk = clamp(st.v / 0.4, 0, 1); st.look += (seen - st.look) * Math.min(1, dt * 5);
        cat.position.set(st.x, st.y + up * 0.42, -st.z); cat.rotation.set(st.tilt, st.ry, 0, 'YXZ');
        // hips and shoulders: [height, z]; everything else follows from them
        const fast = st.fast, bob = mix(Math.sin(st.ph * PI * 4) * 0.005, Math.sin(st.ph * PI * 2) * 0.03, fast) * walk, rear = [mix(HIP, 0.09, q) + bob, mix(-0.13, -0.1, q)], front = [mix(HIP, 0.262, q) - bob + up * 0.02, mix(0.13, 0.055, q)], pitch = Math.atan2(front[0] - rear[0], front[1] - rear[1]);
        torso.position.set(0, (rear[0] + front[0]) / 2 + up * 0.03, (rear[1] + front[1]) / 2); torso.rotation.x = -pitch; torso.scale.set(1, 1 + up * 0.25, 1 - up * 0.14);
        neck.position.set(0, front[0] + 0.045, front[1] + 0.045); neck.rotation.set(-0.35 * q, st.look * 0.4, 0); head.position.set(0, 0.1, 0.07); head.rotation.set(0.35 * q + (level && dist < 5 ? clamp(0.35 - dist * 0.07, 0, 0.35) : 0) + Math.sin(st.ph * PI * 4) * 0.03 * walk, st.look * 0.75, 0);
        for (const g of legs) { const f = g.fr > 0, H = f ? front : rear, x = g.sx * (f ? 0.042 : mix(0.046, 0.082, q)); g.a.position.set(x, H[0] - (f ? 0.02 : 0.01), H[1]);
          const p = (st.ph + mix(g.ph, (f ? 0.5 : 0) + (g.sx > 0 ? 0 : 0.08), fast)) % 1, duty = mix(0.64, 0.42, fast), l = mix(0.083, 0.13, fast), fz = p < duty ? mix(l, -l, p / duty) : mix(-l, l, ease((p - duty) / (1 - duty))), fy = p < duty ? 0 : Math.sin((p - duty) / (1 - duty) * PI) * 0.045; // on the floor the paw goes back as fast as the cat goes forward
          const Fz = mix(H[1] + fz * walk, f ? 0.09 : 0.0, q) + up * (f ? 0.07 : -0.07), Fy = 0.014 + fy * walk * (1 - q) + up * 0.05, vz = Fz - g.a.position.z, vy = g.a.position.y - Fy, d = clamp(Math.hypot(vz, vy), 0.03, 2 * LEG - 0.001), b = Math.acos(d / 2 / LEG) * (f ? 1 : -1), a = Math.atan2(-vz, vy) + b;
          g.a.rotation.x = a; g.b.rotation.x = -2 * b; g.paw.rotation.x = 2 * b - a; }
        const w = st.t * (st.scared ? 9 : 1.7); tail.forEach((g, i) => { const k = i / 7; g.rotation.x = (i ? mix(mix(0.13, -0.02, k), 0, q) : mix(0.35, pitch * 0.95 - 0.02, q)) + up * 0.12; g.rotation.y = i ? mix(Math.sin(w - i * 0.6) * 0.1, 0.27 + Math.sin(w * 0.6 - i * 0.5) * 0.06, q) : 0; }); });
      SEEN.push([cat, () => st.x, () => st.z, null, 10]); ROOMBA.cat = st; }

    // ---------- games room: the mirror ball and its flecks of light, the toy train round the feet of the billiard ----------
    { const X = 7.75, Z = 13.9, Y = UP + 1.2, B = 0.32, ROOM = [3.49, 9.51, -15.9, -10.78, UP + 0.012], ball = group(root, X, Y, -Z), M = 70, HUES = [0xffd070, 0xff7a90, 0xff9a3c, 0x8ae0d0, 0xfff4d0].map(c => new THREE.Color(c));
      piece(ball, 'mirrorBall'); piece(group(root, X, ROOF, -Z), 'rod', 0, 0, 0, { s: [1.4, ROOF - Y - B, 1.4] });
      // the patches of light it throws: crisp little squares in five colours, sweeping over the walls and the floor of the room, never in mid-air
      const flecks = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.15, 0.15), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }), M), v = new THREE.Vector3(); flecks.userData.dyn = 1; flecks.frustumCulled = false; root.add(flecks); for (let i = 0; i < M; i++) flecks.setColorAt(i, HUES[i % 5]); let a = 0;
      TICK.push((dt, car) => { a += dt * 0.45; ball.rotation.y = -a; if (car.y < 40 || car.x > 300) return;
        for (let i = 0; i < M; i++) { const y = -0.8 + 1.15 * ((i * 0.7549) % 1), r = Math.sqrt(1 - y * y), u = i * 3.58 + a; v.set(Math.cos(u) * r, y, Math.sin(u) * r); const t = [(v.x > 0 ? ROOM[1] : ROOM[0]) - X, v.y > 0 ? 1e9 : ROOM[4] - Y, (v.z > 0 ? ROOM[3] : ROOM[2]) + Z].map((q, j) => Math.abs(v.getComponent(j)) < 1e-4 ? 1e9 : q / v.getComponent(j)), m = Math.min(...t), j = t.indexOf(m), px = X + v.x * m, py = Y + v.y * m;
          D.position.set(px, py, -Z + v.z * m); D.rotation.set(j === 1 ? -PI / 2 : 0, j === 0 ? PI / 2 : 0, j === 1 ? u : 0); D.scale.setScalar(py > ROOF - 0.35 || j === 2 && v.z > 0 && px > 6.7 && px < 9.1 ? 0 : clamp(0.6 + m * 0.2, 0.7, 1.5)); D.updateMatrix(); flecks.setMatrixAt(i, D.matrix); } flecks.instanceMatrix.needsUpdate = true; });
      SEEN.push([flecks, () => X, () => 12, UP, 7], [ball, () => X, () => 12, UP, 7]);
      // the track: two straights and two half-turns; at(s) gives the place and the heading
      const R = 0.27, L = 0.62, len = 4 * L + 2 * PI * R, at = s => { s = (s % len + len) % len; if (s < 2 * L) return [-L + s, R, 0]; s -= 2 * L; if (s < PI * R) { const q = s / R; return [L + Math.sin(q) * R, Math.cos(q) * R, q]; } s -= PI * R; if (s < 2 * L) return [L - s, -R, PI]; s -= 2 * L; const q = s / R; return [-L - Math.sin(q) * R, -Math.cos(q) * R, PI + q]; };
      const g = group(root, 5.8, UP, -12.35); SEEN.push([g, () => 5.8, () => 12.35, UP, 5.5]); piece(g, 'toyTrack');
      const cars = [0, 1, 2, 3].map(i => { const w = group(g); i ? piece(w, 'wagon', 0, 0, 0, { c1: [C.orange, C.mustard, C.avocado][i - 1] }) : piece(w, 'loco'); return w; }); let s = 0;
      TICK.push(dt => { s += dt * 0.42; cars.forEach((w, i) => { const [x, z, q] = at(s - i * 0.19); w.position.set(x, 0.015, z); w.rotation.y = q; }); }); }

    // ---------- bathroom: soap bubbles rise from the bath, a duck bobs in it ----------
    { const n = 26, m = many(k => { k.ball('glass', 0xdff2f0, 1, 0, 0, 0, 12); k.ball('glass', C.white, 0.22, -0.4, 0.5, 0.5, 6); }, 'glass', n, thin(0.45)), r = i => { const v = Math.sin(i * 91.7) * 43758.5; return v - Math.floor(v); }; let t = 0; SEEN.push([m, () => 11.2, () => 14, UP, 5]); const duck = piece(group(root, 11, UP + 0.47, -15.45), 'duck');
      SEEN.push([duck, () => 11.2, () => 14, UP, 5]);
      TICK.push(dt => { t += dt; duck.position.y = UP + 0.47 + Math.sin(t * 1.9) * 0.012; duck.position.x = 11 + Math.sin(t * 0.23) * 0.5; duck.rotation.set(Math.sin(t * 1.7) * 0.07, t * 0.3, Math.sin(t * 2.1) * 0.06);
        for (let i = 0; i < n; i++) { const u = (t * (0.07 + r(i) * 0.05) + r(i + 40)) % 1, s = (0.03 + r(i + 80) * 0.06) * Math.min(1, u * 8, (1 - u) * 30); D.position.set(10.1 + r(i + 9) * 2 + Math.sin(t * 0.6 + i) * 0.16, UP + 0.55 + u * 1.7, -15.6 + u * (0.5 + r(i + 20) * 2.2) + Math.cos(t * 0.5 + i * 2) * 0.12); D.rotation.set(0, 0, 0); D.scale.setScalar(Math.max(1e-4, s)); D.updateMatrix(); m.setMatrixAt(i, D.matrix); } m.instanceMatrix.needsUpdate = true; }); }

    // ---------- kitchen: the toaster on the island, the kettle on the cooker ----------
    { const g = piece(group(root, 15.15, 0.9, -10.85), 'toaster'), toast = [-1, 1].map(s => piece(group(g, 0, 0, s * 0.035), 'toast')); let t = 0; SEEN.push([g, () => 15.1, () => 10.8, 0, 6]);
      TICK.push(dt => { t = (t + dt) % 4.6; toast.forEach((o, i) => { const u = clamp((t - 0.06 * i) / 0.95, 0, 1); o.position.y = 0.07 + 4 * 0.75 * u * (1 - u); o.rotation.x = u * PI * 2; }); });
      const puffs = many(k => k.ball('matter', C.ivory, 1, 0, 0, 0, 8), 'matter', 12, thin(0.5)); puffs.castShadow = false; SEEN.push([puffs, () => 12.3, () => 11, 0, 7]); let q = 0; TICK.push(dt => { q += dt; for (let i = 0; i < 12; i++) { const u = (q * 0.42 + i / 12) % 1, s = (0.02 + u * 0.075) * Math.min(1, (1 - u) * 4); D.position.set(12.27 + u * 0.5, 1.14 + u * 0.5, -(10.98 + Math.sin(i * 4 + u * 3) * 0.05)); D.rotation.set(0, 0, 0); D.scale.setScalar(Math.max(1e-4, s)); D.updateMatrix(); puffs.setMatrixAt(i, D.matrix); } puffs.instanceMatrix.needsUpdate = true; }); }

    const tick = (dt, now, car) => { if (car) for (const f of TICK) f(Math.min(dt, 0.1), car); };
    tick.view = car => { for (const [o, x, z, floor, far] of SEEN) o.visible = Math.hypot(car.x / K - x(), -car.z / K - z()) < far && (floor === null || Math.abs(car.y / K - floor) < 1.6); };
    return tick;
  };
})();
