// The skier of "whiteout": every racer is drawn as one (M.car.look.team = 'skierWhiteout'), over the simple model named in M.car.look.type, which the physics and the damage keep. Orange and black for the player, lime, sky blue and crimson for the rivals.
// Same contract as src/maps/london/roller-london.js: TEAMS.skierWhiteout.box and .fit, and TEAMS.skierWhiteout(K) returning { crack(group), drive(group, nitro, slide), frame(dt) }, plus pose(group, state): what cannot be read from the way he moves. Visual only.
// Metres, in the car's frame: x forward, y up, z to the right; origin on the snow between the feet. Parts modelled in tools/blender/whiteout-vehicle.py. One skinned mesh per skier, one bone per part, never blended: a pose only says where hips, feet and hands go, knees and elbows follow.
(function (G) {
  Object.assign(TEXTURES, { clothWhiteout: () => [16, 16, (g, { R, rand, veil }) => { R(g, '#fff', 0, 0, 16, 16); veil(g, 0.1, () => { for (let i = 0; i < 26; i++) R(g, i % 3 ? '#000' : '#8090b0', rand() * 15 | 0, rand() * 15 | 0, 1 + (rand() * 3 | 0), 1); }); }, 0.5] }); // nearly white: the colours are in the vertices
  const PAINT = [0xff6a1c, 0xa4dc28, 0x3cb4f0, 0xd8243c], HUES = { pants: 0x666a72, pantsDark: 0x3c4048, black: 0x24262c, pack: 0x2c3038, packLight: 0x454b56, lime: 0xb4e83a, helmet: 0x2a2d34, strap: 0xd8dce2, lens: 0xffa040, scarf: 0x5c636e, glove: 0x1e2024, boot: 0xc4cad2, buckle: 0x3a3e46, bind: 0x2e3138, dark: 0x2b3040, white: 0xf2f6fa, sole: 0x3a3e48, steel: 0x9aa4b0, snow: 0xf4f8ff };
  const M = WHITEOUT_VEHICLE_MODELS, { sin, cos, min, max, PI, sign, abs } = Math, V3 = THREE.Vector3, v3 = () => new V3(), mix = (a, b, k) => a + (b - a) * k, sat = v => max(0, min(1, v)), TAU = 2 * PI;
  const BONES = ['pelvis', 'waist', 'chest', 'head', 'snow', ...['upperArm', 'forearm', 'thigh', 'shin', 'ski', 'pole'].flatMap(n => [n, n])], AT = n => BONES.indexOf(n); // pairs: left, then right
  const LEG = [0.44, 0.4], ARM = [0.29, 0.33], ANKLE = new V3(-0.03, 0.165, 0), COM = 0.8; // COM: height he turns round in the air

  // a pose: h, x: height and place of the hips; pp, cp, hp: lean forward of pelvis, chest, head; tw, hy: turn of chest and head to the left; f: foot forward (left, right); w: half the stance; y: feet raised (left, right); sy: skis turned to the left, in: toes inward, ed: on the inner edges, sp: tips up;
  // hands from the small of the back, whatever the lean: forward, up, outward; then where the pole points from the hand: forward, up, outward. Left, then right
  const KEYS = ['h', 'x', 'pp', 'cp', 'hp', 'tw', 'hy', 'fl', 'fr', 'w', 'yl', 'yr', 'sy', 'in', 'ed', 'sp', ...'lr'.split('').flatMap(s => [1, 2, 3, 4, 5, 6].map(i => s + i))], N = KEYS.length;
  const BASE = { h: 0.88, x: -0.03, pp: 0.25, cp: 0.5, hp: 0.15, w: 0.17, l: [0.4, 0.1, 0.36, -0.62, -0.72, 0.3] }, pose = o => { const q = { ...BASE, ...o }; for (const s of 'lr') (q[s] || q.l).forEach((v, i) => q[s + (i + 1)] = v); return Float32Array.from(KEYS, k => q[k] || 0); };
  const P = {
    stand: pose({}), // the wind brakes him
    tuck: pose({ h: 0.7, x: -0.13, pp: 0.68, cp: 1.02, hp: 0.12, w: 0.18, l: [0.56, 0.08, 0.24, -0.93, -0.26, 0.34] }),
    race: pose({ h: 0.6, x: -0.19, pp: 0.95, cp: 1.38, hp: 0.2, w: 0.16, l: [0.74, 0.04, 0.07, -0.97, 0.02, 0.26] }), // nitro: body flat on the thighs, hands before the chin
    plough: pose({ h: 0.72, x: -0.16, pp: 0.3, cp: 0.55, w: 0.42, in: 0.42, ed: 0.38, l: [0.38, 0.02, 0.46, -0.5, -0.72, 0.5] }),
    side: pose({ h: 0.7, x: -0.1, pp: 0.4, cp: 0.62, w: 0.19, sy: 1, l: [0.3, 0.22, 0.52, -0.5, -0.5, 0.7] }), // skis across, to the left here; frame() turns it over
    edge: pose({ h: 0.74, pp: 0.3, cp: 0.45, w: 0.24, sy: 1.2, l: [0.1, 0.42, 0.6, -0.25, -0.45, 0.85] }),
    air: pose({ h: 0.78, x: -0.04, pp: 0.4, cp: 0.7, hp: 0.25, w: 0.16, fl: 0.08, fr: -0.06, yl: 0.1, yr: 0.14, sp: 0.1, l: [0.24, 0.3, 0.56, -0.6, -0.35, 0.72] }),
    cross: pose({ h: 0.8, x: -0.04, pp: 0.35, cp: 0.6, hp: 0.3, w: 0.13, yl: 0.05, yr: 0.17, in: 0.42, sp: 0.12, l: [0.16, 0.44, 0.58, -0.45, -0.1, 0.85] }), // a long flight: skis crossed, one over the other
    spin: pose({ h: 0.72, pp: 0.35, cp: 0.6, w: 0.13, yl: 0.12, yr: 0.12, tw: 0.5, hy: 0.7, l: [0.3, 0.06, 0.26, -0.75, -0.45, 0.45] }), // to the left here
    grab: pose({ h: 0.66, x: -0.08, pp: 0.6, cp: 1.05, hp: 0.3, w: 0.12, yl: 0.2, yr: 0.24, sp: 0.16, l: [0.1, 0.55, 0.55, -0.4, 0.2, 0.9], r: [0.05, -0.42, 0.24, -0.85, 0.1, 0.5] }), // the right hand holds the right ski
    flip: pose({ h: 0.66, pp: 0.5, cp: 0.85, hp: -0.3, w: 0.13, yl: 0.2, yr: 0.2, l: [0.36, 0, 0.3, -0.7, -0.4, 0.55] }),
    back: pose({ h: 0.78, x: 0.02, pp: 0.25, cp: 0.55, tw: 0.55, hy: 1.1, w: 0.2, l: [0.3, 0.14, 0.48, -0.4, -0.65, 0.6] }), // switch: he looks over his shoulder
    joy: pose({ h: 0.92, pp: 0.05, cp: 0.02, hp: -0.15, w: 0.2, l: [0.08, 0.88, 0.34, -0.3, 0.55, 0.75] })
  };

  // ---- placing the parts: a bone lies along -y, its x looks forward
  const X = v3(), Y = v3(), Z = v3(), D = v3(), H = v3(), K = v3(), E = new THREE.Euler(0, 0, 0, 'YZX'), Q = new THREE.Quaternion(), ONE = new V3(1, 1, 1), GRIP = new V3(0.3, 1, 0.2), NAMED = {}, NONE = {}, J = Array.from({ length: 8 }, v3), FEET = [v3(), v3()], SIDES = [-1, 1];
  const limb = (m, a, b, front) => { Y.subVectors(a, b).normalize(); X.copy(front).addScaledVector(Y, -front.dot(Y)).normalize(); Z.crossVectors(X, Y); m.makeBasis(X, Y, Z).setPosition(a); };
  const bend = (a, c, [l1, l2], hint, out) => { D.subVectors(c, a); const d = max(0.12, min(l1 + l2 - 0.004, D.length())); D.normalize(); c.copy(a).addScaledVector(D, d); const k = (l1 * l1 - l2 * l2 + d * d) / (2 * d); H.copy(hint).addScaledVector(D, -hint.dot(D)).normalize(); return out.copy(a).addScaledVector(D, k).addScaledVector(H, Math.sqrt(max(0, l1 * l1 - k * k))); }; // the joint between a and c, on the side of the hint; c comes within reach
  const turn = (m, at, yaw, lean, roll) => m.compose(at, Q.setFromEuler(E.set(roll, yaw, -lean)), ONE);

  // B: the bones; p: a pose; lean: how far he leans to his right (rad), snow: how much of it sticks to him
  const place = (B, p, lean, snow) => { const q = NAMED; for (let i = 0; i < N; i++) q[KEYS[i]] = p[i]; const [hip, back, neck, a, c, j, f, kn] = J, m = n => B[n].matrixWorld, side = SIDES, sl = sin(lean), cl = cos(lean);
    const sky = q.sy, cs = cos(sky), sn = sin(sky), pz = q.h * sl, off = -0.3 * pz, py = mix(0.06, q.h, cl), feet = FEET, half = sky * 0.55; // the feet slide out from under him as the hips come in
    side.forEach((s, i) => { const inner = s * sl, x = (i ? q.fr : q.fl) + 0.16 * inner, z = s * q.w, yaw = sky + s * q.in, M4 = m(AT('ski') + i); // the inner ski goes ahead
      f.set(x * cs + z * sn, i ? q.yr : q.yl, off - x * sn + z * cs); M4.compose(f, Q.setFromEuler(E.set(lean * 1.05 * cs - s * q.ed - sign(sky) * 0.42 * min(1, abs(sky)) * (q.yl ? 0 : 1), yaw, q.sp)), ONE); feet[i].copy(ANKLE).applyMatrix4(M4); });
    hip.set(q.x * 1, py, off + pz); side.forEach((s, i) => { a.set(0, 0, s * 0.1).applyAxisAngle(Y.set(0, 1, 0), half).add(hip); const d = a.distanceTo(feet[i]), L = LEG[0] + LEG[1] - 0.012; if (d > L) hip.addScaledVector(D.subVectors(feet[i], a), 1 - L / d); }); // never further than his legs are long
    const roll = lean * 0.5, P0 = m(AT('pelvis')), C0 = m(AT('chest')); turn(P0, hip, half, q.pp, lean * 0.8); back.set(0, 0.12, 0).applyMatrix4(P0); turn(C0, back, q.tw + half * 0.25, q.cp, roll); turn(m(AT('waist')), back, (half + q.tw) / 2, (q.pp + q.cp) / 2, lean * 0.65);
    neck.set(0.015, 0.5, 0).applyMatrix4(C0); turn(m(AT('head')), neck, q.hy, q.hp, lean * 0.18); m(AT('snow')).copy(C0).scale(K.setScalar(max(1e-3, snow)));
    side.forEach((s, i) => { const S4 = m(AT('ski') + i); kn.set(1, 0.25, s * 0.18).transformDirection(S4); a.set(0, -0.02, s * 0.1).applyMatrix4(P0); c.copy(feet[i]); bend(a, c, LEG, kn, j); limb(m(AT('thigh') + i), a, j, kn); limb(m(AT('shin') + i), j, c, kn);
      const o = i ? 'r' : 'l'; a.set(-0.005, 0.4, s * 0.2).applyMatrix4(C0); c.set(q[o + 1], q[o + 2] - s * 0.1 * sl, s * q[o + 3]).applyAxisAngle(Y.set(0, 1, 0), half * 0.25).add(back); f.set(-0.35, -0.6, s * 0.75); bend(a, c, ARM, f, j); f.negate(); limb(m(AT('upperArm') + i), a, j, f); limb(m(AT('forearm') + i), j, c, f);
      f.set(q[o + 4], q[o + 5], s * q[o + 6]).normalize(); K.copy(c).add(f); limb(m(AT('pole') + i), c, K, GRIP); }); };

  let PARTS = null; // once for all the skiers
  const solid = c => { PARTS = PARTS || BONES.map(n => Object.entries(SHAPES.sculpt(M[n], { s: [0.1, 0.1, 0.1], tile: 0.5 }))); const A = { position: [], normal: [], uv: [], color: [] }, I = [], col = new THREE.Color(), dye = new THREE.Color(c); // every part, in the frame of its bone
    PARTS.forEach((zones, b) => { for (const [z, g] of zones) { col.set(z === 'paint' ? dye : HUES[z]); for (const k of ['position', 'normal', 'uv']) for (const v of g.attributes[k].array) A[k].push(v); const C = g.attributes.color.array; for (let i = 0; i < C.length; i += 3) { A.color.push(C[i] * col.r, C[i + 1] * col.g, C[i + 2] * col.b); I.push(b, 0, 0, 0); } } });
    const geo = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) geo.setAttribute(k, new THREE.Float32BufferAttribute(A[k], n)); geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(I, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(I.map((_, i) => i % 4 ? 0 : 1), 4)); return geo; };
  const bones = () => BONES.map(() => { const b = new THREE.Bone(); b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; return b; }), skinned = (geo, m, B) => { const o = new THREE.SkinnedMesh(geo, m); o.bindMode = 'detached'; o.bind(new THREE.Skeleton(B, B.map(() => new THREE.Matrix4())), new THREE.Matrix4()); o.frustumCulled = false; o.userData.dyn = 1; return o; }; // the bones are out of the scene: their matrixWorld is in the frame of the mesh
  // one still skier, for a page or a podium: figure(material, which pose, lean, colour)
  const figure = (m, name = 'stand', lean = 0, c = PAINT[0], snow = 0) => { const B = bones(); place(B, P[name], lean, snow); return skinned(solid(c), m, B); };

  (G.TEAMS = G.TEAMS || {}).skierWhiteout = Object.assign(({ models, mat, softPuffs, SHDC, shdM }) => {
    const cloth = mat('clothWhiteout', { vertexColors: true }), deep = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetUnits: -16000 }), W = v3(), jit = a => (Math.random() - 0.5) * a;
    const powder = softPuffs(900, [0.9, 0.94, 1], 0.42, 0.55, 1.6, 0.2, 1.2), crystal = softPuffs(420, [1, 1, 1], 0.95, 0.5, 1.2, 0.035), sparks = softPuffs(160, [1, 0.72, 0.3], 1, 0.35, 0.5, 0.03);
    const all = models.map(([g, c], n) => { for (const o of g.children[0].children) { o.layers.mask = 0; o.castShadow = false; } for (const o of g.children) if (o.isInstancedMesh) o.count = 0; // the simple body and its wheels stay for the damage, never drawn
      const B = bones(), geo = solid(PAINT[n] ?? c), body = skinned(geo, cloth, B), sh = skinned(geo, deep, B); g.add(body, sh); sh.layers.set(SHDC); shdM.push(sh); // the shadow, in the same pose (as in chariot-rome.js)
      const t = { n, g, B, body, shade: sh, now: P.stand.slice(), s: NONE, i: NONE, steel: false, done: false, x: NaN, z: 0, y: 0, th: 0, vx: 0, vz: 0, w: 0, lean: 0, across: 1, step: n * 2, jolt: 0, snow: 0, low: 0, up: 0, own: 0, nitro: 0, slide: false, a: 0, b: 0, c: 0 }; place(B, t.now, 0, 0); return t; });
    const find = g => all.find(t => t.g === g), to = Float32Array.from(P.stand), blend = (q, k) => { if (k > 0) for (let i = 0; i < N; i++) to[i] += (q[i] - to[i]) * min(1, k); }, key = Object.fromEntries(KEYS.map((k, i) => [k, i]));
    const mirror = () => { for (const k of ['sy', 'tw', 'hy']) to[key[k]] *= -1; }; // a pose to the left, done to the right
    return { flames: false,
      crack: g => { const t = find(g); if (t) t.a = 20; }, // ice dust when the nitro lights
      drive(g, nitro, slide) { const t = find(g); if (t) { t.nitro = nitro; t.slide = slide; } }, // nitro: 0, 1, or 2 for the mega boost
      // what he is doing: his car (air, on, spin and flip in rad, + to the right and + backwards, grab and wob from 0 to 1: sim.js) and his pedals (gas, brake); steel: the edge under him throws sparks; done: finish line crossed. Kept until said again
      pose(g, car, inp = NONE, steel = false, done = false) { const t = find(g); if (t) { t.s = car; t.i = inp; t.steel = steel; t.done = done; } },
      hit(g, k = 1) { const t = find(g); if (t) { t.jolt = max(t.jolt, k); t.snow = max(t.snow, k); } }, // a shock: he staggers, snow sticks to his jacket
      frame(dt) { for (const t of all) { const { g, s, now } = t; if (!g.visible) { t.x = NaN; continue; } if (!(dt > 0)) continue; dt = min(dt, 0.1);
          const p = g.position, th = -g.rotation.y, c = cos(th), d = sin(th), vx = (p.x - t.x) / dt, vz = (p.z - t.z) / dt, w = Math.atan2(sin(th - t.th), cos(th - t.th)) / dt, soft = min(1, dt * 10); t.x = p.x; t.z = p.z; t.th = th; if (Math.hypot(vx, vz) < 160) { t.vx += (vx - t.vx) * soft; t.vz += (vz - t.vz) * soft; t.w += (max(-3, min(3, w)) - t.w) * soft; } // (put back on the track, he jumps: ignored)
          const v = t.vx * c + t.vz * d, vl = t.vz * c - t.vx * d, fast = sat(abs(v) / 32), steer = -g.children[3].rotation.y / 0.45, air = !!s.air, on = !!s.on, gas = t.i.gas ?? 1, brake = air || on ? 0 : t.i.brake || 0, grab = s.grab || 0; // vl: how fast he goes to his right
          let fell = 0; if (air) { t.up += dt; t.low = 0; } else { if (t.up > 0.25) fell = t.low = min(1, t.up * 1.2); t.up = 0; } t.low *= Math.exp(-dt * 4); t.jolt = max(t.jolt * Math.exp(-dt * 1.6), s.wob || 0); t.snow = max(0, t.snow - dt * 0.14); // landing: he sinks, then rises
          // one rival, always the same, spins off the rolls; down again, he finishes by the shortest way
          if (t.n === 3) { if (air && t.up > 0.12) t.own += dt * 6; else if (!air) t.own += (Math.round(t.own / TAU) * TAU - t.own) * min(1, dt * 9); } const spin = -(s.spin || 0) + t.own, /* shortcut: online, whoever drives the third rival spins too, until the game says who is a machine */ flip = s.flip || 0, turning = abs(sin(spin / 2)) > 0.1, over = abs(sin(flip / 2)) > 0.08, back = !air && !on && cos(spin) < -0.3;
          const want = air ? 0 : on ? steer * 0.3 : max(-0.78, min(0.78, Math.atan(v * t.w / 9.8) * 0.75 + steer * 0.14)) * (1 - 0.5 * brake) * (back ? -1 : 1); t.lean += (want - t.lean) * min(1, dt * 8); if (t.slide && abs(vl) > 1) t.across = sign(vl); else if (on && abs(steer) > 0.25) t.across = -sign(steer); // a slide: nose to the left, he goes to his right
          to.set(P.stand); blend(P.tuck, gas * sat(v / 10)); if (t.nitro) blend(P.race, 1 - 0.5 * sat(abs(t.lean) * 2)); blend(P.plough, brake * sat(v / 3)); { const k = 0.12 * sat(abs(t.lean) / 0.5); to[key.l3] += k; to[key.r3] += k; to[key.w] += 0.3 * k; } if (back) blend(P.back, 1);
          const push = !air && !on && gas > 0.3 ? sat(1.3 - v / 8) * sat(v * 2 + 0.3) : 0; if (push) { blend(P.stand, push); t.step += dt * 7.5; const a = sin(t.step), l = max(0, a) * push, r = max(0, -a) * push, arm = cos(t.step * 2) * push; // the skating start: one leg pushes out and back, both poles
            to[key.in] -= 0.34 * push; to[key.fl] -= 0.34 * l; to[key.fr] -= 0.34 * r; to[key.w] += 0.12 * push; to[key.yl] += 0.08 * r; to[key.yr] += 0.08 * l; to[key.h] -= 0.08 * push; to[key.cp] += 0.14 * arm; for (const o of 'lr') { to[key[o + 1]] += 0.24 * arm; to[key[o + 2]] += 0.1 * arm; } }
          if (t.slide && !air && !on) { blend(P.side, 1); to[key.x] -= 0.14; if (t.across < 0) mirror(); } if (on) { blend(P.edge, 1); if (t.across < 0) mirror(); }
          if (air) { const k = sat(t.up * 6); blend(P.air, k); if (over) blend(P.flip, 1); else if (turning) { blend(P.spin, 1); if (spin < 0) mirror(); } else blend(P.cross, sat((t.up - 0.45) * 3)); blend(P.grab, grab); }
          if (t.done) { blend(P.joy, 1); to[key.l2] += 0.05 * sin(t.step += dt * 9); } to[key.h] -= 0.24 * t.low; to[key.cp] += 0.3 * t.low;
          t.shake = (t.shake || t.n) + dt * 11; if (t.jolt > 0.02) { const a = t.jolt * sin(t.shake), b = t.jolt * sin(t.shake * 0.73 + 1); to[key.l2] += 0.45 * a; to[key.r2] -= 0.45 * a; to[key.tw] += 0.35 * b; to[key.cp] += 0.3 * b; to[key.h] -= 0.1 * t.jolt; to[key.fl] += 0.14 * b; to[key.fr] -= 0.14 * b; } if (!air) to[key.h] += 0.01 * fast * sin(t.shake * 3.1); // the snow under him is never quite flat
          const k = min(1, dt * (t.nitro || air ? 9 : 11)); for (let i = 0; i < N; i++) now[i] += (to[i] - now[i]) * k; place(t.B, now, t.lean + 0.2 * t.jolt * sin(t.shake * 0.9), t.snow);
          const o = t.body; o.quaternion.setFromEuler(E.set(0, spin, flip)); o.position.set(0, COM, 0).sub(W.set(0, COM, 0).applyQuaternion(o.quaternion)); t.shade.position.copy(o.position); t.shade.quaternion.copy(o.quaternion); // he turns round the middle of his body
          // ---- the snow he throws
          g.updateMatrix(); const me = t.n ? 0.4 : 1, off = (pool, x, y, z, share, side, up, j) => { W.set(x, y, z).applyMatrix4(g.matrix); const e = Math.random() * dt; pool.emit(W.x - t.vx * e, W.y, W.z - t.vz * e, t.vx * share - d * side + jit(j), up, t.vz * share + c * side + jit(j)); }, foot = () => (Math.random() < 0.5 ? -1 : 1) * 0.17 - 0.2 * sin(t.lean);
          if (t.nitro || t.a > 1) for (t.a += dt * 70 * t.nitro; t.a > 1; t.a--) off(crystal, -0.5 + jit(0.6), 0.25 + Math.random() * 0.7, jit(0.5), 0.6 + Math.random() * 0.3, jit(3), 0.4 + Math.random() * 1.6, 1.2); // ice dust in his wake
          for (let k = fell * 60 * me; k > 0; k--) { const e = k & 1 ? 1 : -1; off(k % 4 < 3 ? powder : crystal, jit(1.6), 0.08, e * 0.2 + jit(0.4), 0.8, e * (1 + 5 * Math.random()), 0.6 + Math.random() * 2.6, 2); } // the landing: powder thrown out on both sides
          if (on) { for (t.c += dt * (t.steel ? 70 : 40) * me * fast; t.c > 1; t.c--) off(t.steel ? sparks : crystal, jit(0.3), 0.02, jit(0.6), 0.7, jit(2), 0.6 + Math.random() * 1.6, 1.4); continue; }
          if (air || abs(v) < 2) continue; const carve = sat(abs(t.lean) / 0.6), plough = brake * fast, out = -sign(t.lean) || 1;
          if (t.slide) for (t.b += dt * 420 * me * (0.4 + 0.6 * fast); t.b > 1; t.b--) { const q = Math.random(); off(q < 0.75 ? powder : crystal, 0.3 + jit(0.5), 0.1, t.across * 0.25 + jit(1.2), 0.8, t.across * (2 + 3 * q), 1.6 + Math.random() * 3.4, 1.6); } // a wall of snow on the outside
          else for (t.b += dt * (40 + 170 * carve + 220 * plough) * me * fast; t.b > 1; t.b--) off(Math.random() < 0.8 ? powder : crystal, -0.75 + jit(0.4), 0.06, foot(), 0.62, out * carve * (1 + 2.5 * Math.random()), 0.3 + Math.random() * (0.6 + 1.6 * carve + 1.2 * plough), 1); } // a low jet behind the skis
        for (const q of [powder, crystal, sparks]) q.step(dt); } };
  }, { PAINT, figure, box: new THREE.Box3(new V3(-0.9, 0, -0.45), new V3(0.95, 1.7, 0.45)), fit: { rear: [-0.7, 0.17], front: [0.7, 0.17], tail: [-0.9, -60, 0.17], fire: [-0.9, 0.1], shade: [0.4, 1.35, 0.26], ownDust: 1 } }); // shade: his body, without the skis and the poles. tail: far under the snow, a skier has no lamps to leave a trail
})(window);
