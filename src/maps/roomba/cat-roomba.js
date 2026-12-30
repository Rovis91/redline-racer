// The cat of "roomba": one skin over a skeleton, its colours, its gaits. ROOMBA.cat3d(skin) returns { group, pose }; where the cat is and what it is up to is decided in scenery-roomba-life.js.
// The model (ROOMBA_MODELS.cat, tools/blender/roomba.py) stands straight on its four legs; the joints below are the ones it was drawn round, in metres of the villa: x to its left, y up, z forward.
(function () {
  const PI = Math.PI, { sin, cos, atan2, hypot, max, min, abs, acos, exp } = Math, clamp = (v, a, b) => max(a, min(b, v)), mix = (a, b, t) => a + (b - a) * t, step = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, bump = (p, a, b) => p > a && p < b ? sin((p - a) / (b - a) * PI) : 0;
  const EYE = [0.0265, 0.3536, 0.2701], EAR = [0.0331, 0.383, 0.2195], HEAD = [0, 0.328, 0.212], TAILS = 11;
  // [name, parent, x, y, z, radius of the flesh round it, end of the bone if it is not its child]
  const BONES = [['hips', null, 0, 0.235, -0.125, 0.05, [0, 0.235, -0.16]], ['loin', 'hips', 0, 0.24, -0.045, 0.045], ['back', 'loin', 0, 0.24, 0.035, 0.05], ['chest', 'back', 0, 0.235, 0.11, 0.055, [0, 0.215, 0.15]], ['neck', 'chest', 0, 0.25, 0.165, 0.042], ['head', 'neck', ...HEAD, 0.04, [0, 0.35, 0.24]], ['jaw', 'head', 0, 0.32, 0.232],
    ...[1, -1].flatMap(s => { const n = s > 0 ? 'L' : 'R'; return [['ear' + n, 'head', s * EAR[0], EAR[1], EAR[2]], ['eye' + n, 'head', s * EYE[0], EYE[1], EYE[2]], ['pupil' + n, 'eye' + n, s * EYE[0], EYE[1], EYE[2]], ['lid' + n, 'head', s * EYE[0], EYE[1], EYE[2]],
      ['arm' + n, 'chest', s * 0.038, 0.205, 0.135, 0.03], ['fore' + n, 'arm' + n, s * 0.04, 0.135, 0.1, 0.018], ['paw' + n, 'fore' + n, s * 0.04, 0.045, 0.112, 0.014, [s * 0.04, 0.012, 0.145]],
      ['thigh' + n, 'hips', s * 0.038, 0.215, -0.115, 0.04], ['shin' + n, 'thigh' + n, s * 0.044, 0.14, -0.07, 0.022], ['hock' + n, 'shin' + n, s * 0.042, 0.072, -0.135, 0.013], ['foot' + n, 'hock' + n, s * 0.042, 0.018, -0.108, 0.014, [s * 0.042, 0.012, -0.075]]]; }),
    ...Array.from({ length: TAILS }, (_, i) => ['tail' + i, i ? 'tail' + (i - 1) : 'hips', 0, 0.25, -0.18 - i * 0.0315, 0.016, i === TAILS - 1 ? [0, 0.25, -0.53] : null])];
  const at = Object.fromEntries(BONES.map(b => [b[0], b.slice(2, 5)])), index = Object.fromEntries(BONES.map((b, i) => [b[0], i]));
  // the bones that carry the skin, each a segment to its child
  const FLESH = BONES.filter(b => b[5]).map(([name, , x, y, z, r, end]) => { const next = BONES.find(b => b[1] === name && b[5] && name.slice(0, 3) !== 'hip'); return { name, i: index[name], a: [x, y, z], b: end || (next ? next.slice(2, 5) : [x, y, z]), r, side: /[LR]$/.test(name) ? Math.sign(x) : 0, tail: /^tail/.test(name), leg: /^(arm|fore|paw|thigh|shin|hock|foot)/.test(name) }; });
  const RIGID = { head: 'head', nose: 'head', line: 'head', mouth: 'jaw', jaw: 'jaw', earIn: 'ear', ear: 'ear', whisker: 'head', eye: 'eye', iris: 'eye', ring: 'eye', glint: 'eye', pupil: 'pupil', lid: 'lid', collar: 'neck', bell: 'neck' }, PAIR = /^(ear|eye|pupil|lid)$/, SHINY = { eye: 'gaze', iris: 'gaze', ring: 'gaze', glint: 'gaze', pupil: 'gaze' };
  const INK = { nose: 0xb87468, line: 0x1a0e0a, mouth: 0x9a3a40, eye: 0x140c0a, iris: 0x6cb8ec, ring: 0x2c6cb0, pupil: 0x06060a, glint: 0xffffff, whisker: 0xfff6e4, collar: 0xa8283c, bell: 0xe8b440, lid: 0x4a3024 };

  // weight of each bone at a point of the skin: the nearer, measured in thicknesses of flesh, the stronger; the four strongest are kept
  const weigh = (x, y, z) => { const W = []; for (const f of FLESH) { if (f.side && f.side * x < -0.004 || f.tail && z > -0.165 || f.leg && y > 0.25) continue; const d = [0, 1, 2].map(k => f.b[k] - f.a[k]), l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, t = l ? clamp(((x - f.a[0]) * d[0] + (y - f.a[1]) * d[1] + (z - f.a[2]) * d[2]) / l, 0, 1) : 0, q = hypot(x - f.a[0] - d[0] * t, y - f.a[1] - d[1] * t, z - f.a[2] - d[2] * t) / f.r; W.push([f.i, exp(-3.2 * q * q)]); }
    W.sort((a, b) => b[1] - a[1]); W.length = min(4, W.length); while (W.length < 4) W.push([0, 0]); const s = W.reduce((a, w) => a + w[1], 0) || 1; return W.map(([i, w]) => [i, w / s]); };

  ROOMBA.cat3d = SKIN => {
    const col = c => new THREE.Color(c), CREAM = col(0xf4e4c6), SAND = col(0xd9bd92), BELLY = col(0xfff6e2), SEAL = col(0x38221a), BROWN = col(0x7c5a40), out = new THREE.Color(), group = new THREE.Group();
    const bones = BONES.map(() => new THREE.Bone()), B = Object.fromEntries(BONES.map((b, i) => [b[0], bones[i]])); BONES.forEach(([name, parent, x, y, z], i) => { const p = parent ? at[parent] : [0, 0, 0]; bones[i].position.set(x - p[0], y - p[1], z - p[2]); (parent ? B[parent] : group).add(bones[i]); }); group.updateMatrixWorld(true);
    // a Siamese is cream, sand along the back, and seal brown wherever the body is cool: mask, ears, paws, tail
    const fur = (zone, x, y, z) => { const hx = x, hy = y - HEAD[1], hz = z - HEAD[2], face = hypot(hx * 0.95, (hy - 0.006) * 0.9, hz - 0.082), mask = zone === 'jaw' ? 1 : zone === 'head' ? 1 - step(0.036, 0.074, face) : 0, tail = 1 - step(-0.31, -0.2, z), paw = y < 0.16 && z > -0.2 ? 1 - step(0.035, 0.115, y) : 0, dark = max(mask, tail, paw);
      out.copy(CREAM).lerp(SAND, zone === 'fur' ? step(0.21, 0.27, y) * 0.75 : step(0.02, 0.07, hy) * 0.5).lerp(BELLY, zone === 'fur' ? 1 - step(0.15, 0.2, y) : 0); return dark < 0.5 ? out.lerp(BROWN, dark * 2) : out.lerp(BROWN, 1).lerp(SEAL, dark * 2 - 1); };
    const acc = {}, model = ROOMBA_MODELS.cat;
    for (const [key, { v, s: shade, f }] of Object.entries(model.z)) { const zone = key.split('#')[0], o = acc[SHINY[zone] || 'fur'] || (acc[SHINY[zone] || 'fur'] = { P: [], C: [], U: [], I: [], W: [], X: [] }), base = o.P.length / 3, n = v.length / 3;
      for (let i = 0; i < n; i++) { const [x, y, z] = [0, 1, 2].map(k => v[i * 3 + k] / model.u / 100), r = RIGID[zone], rigid = r && index[PAIR.test(r) ? r + (x > 0 ? 'L' : 'R') : r]; o.P.push(x, y, z); o.U.push(abs(x) * 7 + z * 7, y * 7);
        const c = zone === 'ear' ? out.copy(SEAL) : zone === 'earIn' ? out.copy(SEAL).lerp(col(0xb98274), 0.75 * (1 - step(0.004, 0.02, abs(abs(x) - EAR[0] - (y - EAR[1]) * 0.32)))) : INK[zone] === undefined ? fur(zone, x, y, z) : out.set(INK[zone]), l = SHINY[zone] || zone === 'whisker' ? 1 : mix(1, min(1.05, shade[i] / 100), zone === 'fur' ? 0.7 : 0.45); o.C.push(c.r * l, c.g * l, c.b * l);
        for (const [j, w] of rigid === undefined ? weigh(x, y, z) : [[rigid, 1], [0, 0], [0, 0], [0, 0]]) { o.X.push(j); o.W.push(w); } }
      for (const i of f) o.I.push(base + i); }
    const skeleton = new THREE.Skeleton(bones); group.userData.dyn = 1;
    for (const [mat, o] of Object.entries(acc)) { const g = new THREE.BufferGeometry(); for (const [name, A, k] of [['position', o.P, 3], ['color', o.C, 3], ['uv', o.U, 2], ['skinWeight', o.W, 4]]) g.setAttribute(name, new THREE.Float32BufferAttribute(A, k)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(o.X, 4)); g.setIndex(o.I); g.computeVertexNormals(); // smooth: the only shape of the house without facets
      const m = new THREE.SkinnedMesh(g, SKIN[mat]); m.frustumCulled = false; m.userData.dyn = 1; m.castShadow = mat === 'fur'; m.receiveShadow = true; group.add(m); m.bind(skeleton, new THREE.Matrix4()); }

    // ---------- the skeleton seen from the side: a point is [y, z], an angle turns y towards z (0 = as drawn, positive = nose down) ----------
    const turn = ([y, z], a) => [y * cos(a) - z * sin(a), y * sin(a) + z * cos(a)], slope = (y, z) => atan2(-z, -y), len = (a, b) => hypot(at[b][1] - at[a][1], at[b][2] - at[a][2]), rest = (a, b) => slope(at[b][1] - at[a][1], at[b][2] - at[a][2]);
    const FRONT = { l1: len('armL', 'foreL'), l2: len('foreL', 'pawL'), r1: rest('armL', 'foreL'), r2: rest('foreL', 'pawL') }, REAR = { l1: len('thighL', 'shinL'), l2: len('shinL', 'hockL'), l3: len('hockL', 'footL'), r1: rest('thighL', 'shinL'), r2: rest('shinL', 'hockL'), r3: rest('hockL', 'footL') };
    const reach = (S, T, l1, l2, bend, lo, hi) => { const y = T[0] - S[0], z = T[1] - S[1], d = clamp(hypot(y, z), abs(l1 - l2) + 0.004, l1 + l2 - 0.0008), a = clamp(slope(y, z) + bend * acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), lo, hi), Y = S[0] - cos(a) * l1, Z = S[1] - sin(a) * l1, e = slope(S[0] + y / (hypot(y, z) || 1) * d - Y, S[1] + z / (hypot(y, z) || 1) * d - Z); return [a, e]; }; // lo, hi: how far the upper bone may swing, so that no knee comes out of the back
    // one paw through its stride: p = phase (it touches the floor at 0), duty = share of the time on the floor, l = half the way it covers there. Returns [height, z, how far the paw rolls on its toes]
    const stride = (p, duty, l, lift) => { if (p < duty) { const t = p / duty; return [0, mix(l, -l, t), step(0.6, 1, t)]; } const t = (p - duty) / (1 - duty), e = t * t * (3 - 2 * t); return [lift * sin(PI * min(1, t * 1.15) ** 0.8) * (t < 0.87 ? 1 : 1), mix(-l, l, e), 1 - step(0, 0.75, t)]; };
    const S = {}, ease = (k, v, dt, rate) => (S[k] = S[k] === undefined ? v : S[k] + (v - S[k]) * min(1, dt * rate)); // S: what the body does with some inertia
    let clock = 0, blink = 2, twitch = 0, tw = 1, near = 0;

    // q: { ph: phase of the stride, walk: 0 to 1, fast: 0 walking to 1 galloping, sit: 0 to 1, leap: -1 or 0 to 1, look: yaw of the gaze, down: how far below its eyes what it looks at is (radians), scared: 0 to 1, meow: 0 to 1 }
    const pose = (dt, q) => { clock += dt; near = q.scared; const { ph, walk, fast, sit } = q, w2 = ph * PI * 2, go = walk * (1 - sit), gal = go * fast, trot = go * (1 - fast), leap = q.leap, air = leap < 0 ? 0 : step(0.06, 0.22, leap) * (1 - step(0.8, 0.96, leap)), breath = sin(clock * (near ? 7 : 2.3)) * (near ? 0.012 : 0.007);
      // the spine: in a gallop it opens when the legs stretch and arches when they gather
      const flex = gal * cos(w2 - 0.35), crouch = leap >= 0 ? bump(leap, -0.12, 0.14) + bump(leap, 0.86, 1.12) : 0, tilt = leap < 0 ? 0 : mix(-0.5, 0.42, step(0.12, 0.88, leap)) * air;
      const P = ['hips', 'loin', 'back', 'chest'].map((n, i) => ease(n, mix([-0.36, -0.12, 0.14, 0.3][i] * flex + tilt + air * [-0.12, -0.04, 0.04, 0.1][i] + gal * 0.02, [-0.98, -0.98, -0.84, -0.6][i], sit) + (i === 3 ? breath : 0), dt, leap >= 0 ? 18 : 14));
      const hy = ease('hy', mix(at.hips[1] - 0.016 * go - 0.018 * gal - crouch * 0.05 + sin(w2 * 2) * 0.004 * trot + sin(w2 + 0.6) * 0.02 * gal, 0.074, sit), dt, 16), hz = ease('hz', mix(at.hips[2], -0.07, sit), dt, 9), sway = sin(w2) * 0.007 * trot;
      const seat = {}; let p = [hy, hz]; const chain = ['hips', 'loin', 'back', 'chest', 'neck']; chain.forEach((n, i) => { seat[n] = p; if (i < 4) { const m = chain[i + 1], o = turn([at[m][1] - at[n][1], at[m][2] - at[n][2]], P[i]); p = [p[0] + o[0], p[1] + o[1]]; } });
      B.hips.position.set(sway, hy, hz); B.hips.rotation.set(P[0], 0, sin(w2) * 0.05 * trot); ['loin', 'back', 'chest'].forEach((n, i) => B[n].rotation.set(P[i + 1] - P[i], -q.look * 0.05 * sit, -sin(w2) * 0.03 * trot)); B.chest.scale.set(1 + breath * 1.6, 1 + breath, 1);
      // the head stays level and still whatever the body does under it
      const nod = sin(w2 * 2 + 0.8) * 0.03 * trot, up = ease('neck', mix(mix(0.18, 0.62, gal), -0.1, sit) + nod - air * 0.15, dt, 9), face = ease('face', q.down * mix(0.6, 1, sit) + gal * 0.12 + nod * 0.5 - q.meow * 0.22, dt, 9), yaw = ease('yaw', q.look, dt, 7), lean = ease('lean', sit * sin(clock * 0.37) * 0.14 * step(0.3, 0.9, sin(clock * 0.21) + 0.5), dt, 3);
      B.neck.rotation.set(up - P[3], yaw * 0.38, 0, 'YXZ'); B.head.rotation.set(face - up, yaw * 0.62, lean, 'YXZ'); B.jaw.rotation.x = q.meow * 0.36;
      // eyes, lids, ears: what makes it look alive
      blink -= dt; if (blink < -0.32) blink = near ? 3 : 1.6 + (sin(clock * 7.3) + 1) * 2.2; const shut = blink < 0 ? sin(-blink / 0.32 * PI) : 0, lids = ease('lids', near ? 0 : 0.1 + 0.12 * sit, dt, 6); twitch -= dt; if (twitch < 0) { twitch = 1.4 + (sin(clock * 5.1) + 1) * 1.7; tw = -tw; } const flick = twitch < 0.22 ? sin(twitch / 0.22 * PI * 2) * 0.3 : 0, back = ease('ears', gal * 0.9 + q.meow * 0.35 + near * 0.15, dt, 8);
      for (const s of [1, -1]) { const n = s > 0 ? 'L' : 'R'; B['lid' + n].rotation.set(mix(lids * 1.35, 2.2, shut), 0, s * 0.3 * (1 - shut)); /* the outer corner higher: a cat, not a hound */ B['eye' + n].rotation.set(clamp(q.down * 0.25, -0.2, 0.2), clamp((q.look - yaw) * 0.8 + yaw * 0.1, -0.25, 0.25), 0); { const wide = ease('pupil' + n, near ? 2.1 : 1, dt, 5); B['pupil' + n].scale.x = wide; B['pupil' + n].position.x = -s * 0.005 * (wide - 1); } /* it widens round the line of sight, which points outwards */ B['ear' + n].rotation.set(-back * 0.7, s * (back * 0.8 + (s === tw ? flick : 0)), -s * back * 0.35); }

      // ---------- legs ----------
      for (const s of [1, -1]) { const n = s > 0 ? 'L' : 'R', o = s > 0 ? 0 : 0.5;
        // front: the shoulder blade slides under the skin, the elbow points backwards, the wrist gives before the paw leaves the floor
        { const A = stride((ph + o + 0.25) % 1, 0.62, 0.088, 0.042), G = stride((ph + (s > 0 ? 0.5 : 0.6)) % 1, 0.3, 0.125, 0.05), f = [0, 1, 2].map(k => mix(A[k], G[k], fast) * go);
          const slide = turn([at.armL[1] - at.chest[1] + 0.006 * sin(w2 + o * 2 * PI) * trot, at.armL[2] - at.chest[2] + f[1] * 0.2], P[3]), J = [seat.chest[0] + slide[0], seat.chest[1] + slide[1]];
          let y = f[0], z = mix(0.135 + 0.02 * gal + f[1], J[1] + 0.032, sit), roll = f[2] * 0.95; if (air) { const fwd = mix(0.2, 0.17, step(0.4, 0.9, leap)); y = mix(y, mix(0.13, 0.0, step(0.35, 0.95, leap)), air); z = mix(z, J[1] + fwd * 0.75, air); roll = mix(roll, 0.5, air); }
          y = ease('fy' + n, y, dt, 40); z = ease('fz' + n, z, dt, 40); roll = ease('fr' + n, roll, dt, 30); const w = turn([0.033, -0.023], roll), T = [y + 0.012 + w[0], z + w[1]], [a, e] = reach(J, T, FRONT.l1, FRONT.l2, 1, P[3] - 1.6, P[3] + 1), wa = a - FRONT.r1, we = e - FRONT.r2;
          B['arm' + n].position.set(s * at.armL[0], at.armL[1] - at.chest[1] + 0.006 * sin(w2 + o * 2 * PI) * trot, at.armL[2] - at.chest[2] + f[1] * 0.2); B['arm' + n].rotation.x = wa - P[3]; B['fore' + n].rotation.x = we - wa; B['paw' + n].rotation.x = roll - we; }
        // rear: hip, knee forwards, hock backwards; sitting, the whole foot lies on the floor
        { const A = stride((ph + o) % 1, 0.62, 0.088, 0.036), G = stride((ph + (s > 0 ? 0 : 0.09)) % 1, 0.3, 0.135, 0.045), f = [0, 1, 2].map(k => mix(A[k], G[k], fast) * go);
          const k = turn([at.thighL[1] - at.hips[1], at.thighL[2] - at.hips[2]], P[0]), J = [hy + k[0], hz + k[1]]; let y = f[0], z = mix(-0.1 + 0.03 * gal + f[1], 0.045, sit), roll = f[2] * 0.8, foot = mix(REAR.r3 + f[2] * 0.75 - bump((ph + o) % 1, 0.7, 1) * 0.2 * go, 1.42, sit);
          if (air) { y = mix(y, mix(0.05, 0.1, step(0.25, 0.7, leap)), air); z = mix(z, J[1] + mix(-0.17, -0.05, step(0.35, 0.9, leap)), air); roll = mix(roll, 0.9, air); foot = mix(foot, mix(0.9, 0.2, step(0.4, 0.9, leap)), air); }
          y = ease('ry' + n, y, dt, 40); z = ease('rz' + n, z, dt, 40); roll = ease('rr' + n, roll, dt, 30); foot = ease('rf' + n, foot, dt, 26); const F = [y + 0.018, z], K = [F[0] + cos(foot) * REAR.l3, F[1] + sin(foot) * REAR.l3], [a, e] = reach(J, K, REAR.l1, REAR.l2, -1, P[0] - mix(1.25, 2.4, sit), P[0] + 1.4), wa = a - REAR.r1, we = e - REAR.r2, wf = foot - REAR.r3;
          B['thigh' + n].rotation.set(wa - P[0], 0, s * 0.3 * S.sit2, 'ZXY'); B['shin' + n].rotation.x = we - wa; B['hock' + n].rotation.x = wf - we; B['foot' + n].rotation.x = roll - wf; } }
      ease('sit2', sit, dt, 9);

      // ---------- the tail: a wave that runs down it; round the feet when it sits, streaming when it runs, up when it strolls ----------
      const flap = near ? 5.5 : 1.5; for (let i = 0; i < TAILS; i++) { const k = i / (TAILS - 1), wave = sin(clock * flap - i * 0.55), x = i ? mix(mix(mix(0.17, -0.22, k), 0.03 + 0.04 * sin(w2 - i * 0.5), gal), i < 3 ? -0.05 : 0, sit) : mix(mix(0.62, 0.1, gal), 0.02, sit) - P[0] + 0.0, y = mix(wave * mix(0.05, 0.1, k), (i > 1 ? 0.29 : 0.12) + (k > 0.6 ? max(0, wave) * 0.22 * k : 0), sit); B['tail' + i].rotation.set(ease('tx' + i, x + air * 0.05, dt, 14 - i * 0.6), ease('ty' + i, y, dt, 10 - i * 0.4), 0, 'YXZ'); } };
    return { group, pose, bones: B };
  };
})();
