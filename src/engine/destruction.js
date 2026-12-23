// What breaks, shared by the car, the scenery and the walls (damage-car.js, damage-scenery.js, damage-walls.js): the table of materials, the one solver for loose pieces, the one pool of fragments.
// Visual only: the simulation (sim.js) never reads anything from here. The table and the solver touch neither the DOM nor three.js (tests/test-destruction.js runs them under Node).
// Each damage file adds a factory DESTRUCTION.<name>(K), called once per map by game.js; K = its shared context (see "damage" in game.js). It returns { impact(m)?, frame(dt, cars), reset(), … }.
(function (G) {
  // strength: normal speed (m/s) from which it breaks (side windows and scenery); dust: its tint; sound: played by audio.js when K.sound(<material>) is called: tones [wave, frequencies, duration, volume] and noise [filter, frequency, Q, duration, volume]
  // fragment: shape and size (m; glass: the triangle below), color, lie = resting height of a piece on the ground (m), n = pieces per burst
  const MATERIALS = {
    glass: { strength: 12, dust: [0.8, 0.9, 1], sound: { tones: ['triangle', [3100, 4270, 5600], 0.25, 0.03], noise: ['highpass', 5000, 0.7, 0.3, 0.12] }, fragment: { size: null, color: 0xd8ecf6, lie: 0.01, n: 26 } },
    taillight: { strength: 8, dust: [1, 0.2, 0.1], sound: { noise: ['highpass', 3500, 0.7, 0.15, 0.1] }, fragment: { size: null, color: 0xff2a18, lie: 0.01, n: 18 } },
    wood: { strength: 6, dust: [0.6, 0.45, 0.3], sound: { tones: ['triangle', [190, 310], 0.12, 0.12], noise: ['bandpass', 1400, 1, 0.12, 0.2] }, fragment: { size: [0.32, 0.04, 0.06], color: 0x9a7248, lie: 0.02, n: 16 } },
    metal: { strength: 12, dust: [1, 0.75, 0.35], sound: { tones: ['triangle', [1320, 1985, 2710], 0.6, 0.05] }, fragment: { size: [0.22, 0.02, 0.14], color: 0x9aa0a8, lie: 0.01, n: 12 } },
    concrete: { strength: 16, dust: [0.62, 0.61, 0.58], sound: { tones: ['sine', [70, 110], 0.2, 0.2], noise: ['lowpass', 900, 0.7, 0.35, 0.25] }, fragment: { size: [0.16, 0.12, 0.13], color: 0x9a9892, lie: 0.06, n: 18 } },
    stone: { strength: 20, dust: [0.66, 0.58, 0.46], sound: { tones: ['sine', [90, 150], 0.15, 0.2], noise: ['lowpass', 1500, 0.7, 0.3, 0.22] }, fragment: { size: [0.18, 0.14, 0.16], color: 0x8a7a64, lie: 0.07, n: 16 } },
    fabric: { strength: 3, dust: [0.7, 0.66, 0.6], sound: { noise: ['lowpass', 700, 0.7, 0.18, 0.12] }, fragment: { size: [0.26, 0.015, 0.2], color: 0xb8433a, lie: 0.01, n: 8 } },
    plastic: { strength: 2, dust: [0.6, 0.58, 0.55], sound: { tones: ['triangle', [240, 390], 0.07, 0.12], noise: ['bandpass', 900, 1.2, 0.09, 0.14] }, fragment: { size: [0.14, 0.02, 0.1], color: 0xd8d4c8, lie: 0.01, n: 6 } },
    snow: { strength: 3, dust: [0.92, 0.94, 0.98], sound: { noise: ['lowpass', 1100, 0.7, 0.2, 0.16] }, fragment: { size: [0.16, 0.12, 0.14], color: 0xeef3fa, lie: 0.05, n: 14 } },
    plants: { strength: 2, dust: [0.35, 0.45, 0.2], sound: { noise: ['bandpass', 2600, 0.8, 0.2, 0.1] }, fragment: { size: [0.14, 0.012, 0.07], color: 0x4c7a34, lie: 0.008, n: 20 } }
  };
  const MOVING = 64; // pieces in flight at once, fragments of all materials and scenery bodies (K.busy()) together, half in split screen (budget of the destruction): beyond, the oldest fragment lies down at once, where its flight was taking it

  const KEPT = 640; // fragments kept per mesh, in flight and lying: the oldest is reused

  // How a loose piece falls. g: gravity (m/s²); bounce: share of the vertical speed given back; hit: [share of the sliding speed, of the spin] kept by a bounce;
  // rub: the same once it slides on the ground, as rates (1/s); still: [speed, spin] under which it sleeps
  const FALL = {
    shard: { g: 15, bounce: 0.25, hit: [0.4, 0.3], rub: [55, 72], still: [0.3, Infinity] },
    part: { g: 15, bounce: 0.3, hit: [0.5, 0.5], rub: [42, 42], still: [0.4, Infinity] },
    object: { g: 9.8, bounce: 0.35, hit: null, rub: [9, 5], still: [0.3, 0.5] }
  };
  // One step of a loose piece b = { p, v, w (rad/s), q, kind (FALL), h (half-height when upright), r (half-height on its side), y0, idx }; ground(b) = height under it. Returns true when it has just gone to sleep (b.asleep)
  function fall(b, dt, ground) {
    const { p, v, w, q, kind } = b, spin = Math.hypot(w.x, w.y, w.z);
    v.y -= kind.g * dt; p.x += v.x * dt; p.y += v.y * dt; p.z += v.z * dt;
    if (spin > 1e-3) { const a = spin * dt / 2, s = Math.sin(a) / spin, c = Math.cos(a), x = w.x * s, y = w.y * s, z = w.z * s; // q = turn × q
      q.set(c * q.x + x * q.w + y * q.z - z * q.y, c * q.y + y * q.w + z * q.x - x * q.z, c * q.z + z * q.w + x * q.y - y * q.x, c * q.w - x * q.x - y * q.y - z * q.z); }
    const up = Math.abs(1 - 2 * (q.x * q.x + q.z * q.z)), floor = ground(b) + up * b.h + (1 - up) * b.r; // standing on its base, lying on its side
    if (p.y >= floor) return false;
    const hits = kind.hit && v.y < -2 * kind.g * dt, ks = hits ? kind.hit[0] : Math.exp(-kind.rub[0] * dt), kw = hits ? kind.hit[1] : Math.exp(-kind.rub[1] * dt);
    p.y = floor; if (v.y < 0) v.y *= -kind.bounce; v.x *= ks; v.z *= ks; w.x *= kw; w.y *= kw; w.z *= kw;
    return b.asleep = Math.hypot(v.x, v.y, v.z) < kind.still[0] && Math.hypot(w.x, w.y, w.z) < kind.still[1];
  }
  // The real ground under a piece: that of the cars (ground() of sim.js) while it is above the road, followed sample by sample from b.idx (so a bridge overhead is not mistaken for the road below);
  // off the road, the last height known (b.y0). b.idx < 0: always b.y0 (an object placed on something else than the road)
  const groundUnder = T => { const c = {}, S = T.S, n = T.n, far = (i, x, z) => (S[i].x - x) ** 2 + (S[i].z - z) ** 2; return b => {
    if (b.idx < 0) return b.y0;
    const { x, y, z } = b.p; let i = b.idx, best = far(i, x, z);
    for (let k = 1; k < n; k += n - 2) for (let j = (i + k) % n, d; (d = far(j, x, z)) < best; j = (j + k) % n) { best = d; i = j; } // forward (1), then backward (n - 1)
    b.idx = i; const s = S[i], d = (z - s.z) * s.tx - (x - s.x) * s.tz;
    if (Math.abs(d) <= s.w) { c.x = x; c.y = y; c.z = z; c.idx = i; c.d = d; b.y0 = G.ground(T, c); }
    return b.y0; }; };

  // The fragments: three InstancedMeshes (glass, taillights, and one box for everything opaque, sized and tinted per piece), made at load and never recreated; hidden while empty.
  // shortcut: an opaque material that wants its own shape needs its own mesh, one more draw call per view (budget: 12 in all, two views included; glass costs two, back then front)
  function fragments(K) {
    const { THREE, scene, jit } = K, V3 = THREE.Vector3, ONE = [1, 1, 1], sets = {}, live = [], m4 = new THREE.Matrix4(), sc = new V3(), eu = new THREE.Euler(), col = new THREE.Color();
    const clear = o => new THREE.MeshStandardMaterial({ envMap: K.envMap, transparent: true, side: THREE.DoubleSide, ...o });
    const matte = K.illuminates(new THREE.MeshLambertMaterial()); // one material for everything opaque, the tint is per piece
    const skin = { glass: clear({ color: 0xd8ecf6, emissive: 0x405868, roughness: 0.04, metalness: 0.7, envMapIntensity: 1.8, opacity: 0.75 }), taillight: clear({ color: 0xff2a18, emissive: 0x400800, roughness: 0.15, metalness: 0.3, opacity: 0.85 }) };
    // small thick triangular prism (real thickness, edges that catch the light)
    const triangle = (() => { const a = [0, 0], b = [1, 0.15], c = [0.35, 0.85], e = 0.12, h = 0.17, p = [], add = (...v) => v.forEach(q => p.push(q[0] * h, q[1], q[2] * h)); // triangle 17 cm, 2 cm thick: visible with the race camera (at 9 cm, less than a pixel)
      const T0 = [a, b, c].map(([x, z]) => [x, 0, z]), T1 = [a, b, c].map(([x, z]) => [x, e * h, z]); add(T0[0], T0[2], T0[1]); add(T1[0], T1[1], T1[2]);
      for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; add(T0[i], T0[j], T1[j]); add(T0[i], T1[j], T1[i]); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.translate(-0.4 * h, -e * h / 2, -0.33 * h); g.computeVertexNormals(); return g; })();
    for (const name of ['glass', 'taillight', 'opaque']) { const im = new THREE.InstancedMesh(skin[name] ? triangle : new THREE.BoxGeometry(1, 1, 1), skin[name] || matte, KEPT);
      if (!skin[name]) im.setColorAt(0, col); // (creates the tint buffer at load)
      im.userData.dyn = 1; im.frustumCulled = false; im.visible = false; im.count = 0; scene.add(im); sets[name] = { im, list: [], next: 0 }; }
    const put = e => { const { im } = e.set; im.setMatrixAt(e.k, m4.compose(e.p, e.q, sc.fromArray(e.size || ONE).multiplyScalar(e.s))); im.instanceMatrix.needsUpdate = true; };
    const lies = e => { e.asleep = true; e.q.setFromEuler(eu.set(0, Math.random() * 6.28, 0)); }; // lying flat: glass glints on the ground
    // a burst from (x, y, z), thrown toward (ox, oz), a horizontal unit vector, and with what carries it (vx, vz); idx, y0: track sample and ground height there; color: another tint than the material's (opaque ones); ground(e): height under a fragment, for who knows more than the road
    function burst(material, { x, y, z, vx = 0, vz = 0, ox = 0, oz = 0, idx, y0, n = MATERIALS[material].fragment.n, color, ground = K.ground }) {
      const f = MATERIALS[material].fragment, set = sets[material] || sets.opaque, { im, list } = set;
      while (n--) { const k = set.next, e = list[k] || (list[k] = { set, k, p: new V3(), v: new V3(), q: new THREE.Quaternion(), w: new V3(), kind: FALL.shard }); set.next = (k + 1) % KEPT; e.h = e.r = f.lie; e.size = f.size; im.count = Math.max(im.count, k + 1);
        e.p.set(x + jit(0.4), y + jit(0.2), z + jit(0.4)); e.v.set(vx * 0.6 + ox * (2 + Math.random() * 3) + jit(3), 1 + Math.random() * 3.5, vz * 0.6 + oz * (2 + Math.random() * 3) + jit(3));
        e.q.setFromEuler(eu.set(jit(6), jit(6), jit(6))); e.w.set(jit(30), jit(30), jit(30)); e.s = 0.5 + Math.random() * 1.3; e.idx = idx; e.y0 = e.last = y0; e.ground = ground; e.asleep = false; live.push(e); put(e);
        if (im.instanceColor) { im.setColorAt(k, col.set(color ?? f.color).multiplyScalar(0.7 + Math.random() * 0.5)); im.instanceColor.needsUpdate = true; } }
      im.visible = true;
      while (live.length > Math.max(16, (K.views.length > 1 ? MOVING / 2 : MOVING) - K.busy())) { const e = live.shift(), g = e.kind.g, t = (e.v.y + Math.sqrt(e.v.y ** 2 + 2 * g * Math.max(0, e.p.y - e.ground(e)))) / g; e.p.x += e.v.x * t; e.p.z += e.v.z * t; e.p.y = e.ground(e) + e.h; lies(e); put(e); }
    }
    function frame(dt) { let n = 0; for (const e of live) { if (fall(e, dt, e.ground)) lies(e); else live[n++] = e; put(e); } live.length = n; }
    const reset = () => { live.length = 0; for (const k in sets) { const s = sets[k]; s.next = s.im.count = 0; s.im.visible = false; } };
    return { burst, frame, reset, get moving() { return live.length; } };
  }
  G.DESTRUCTION = { MATERIALS, MOVING, KEPT, FALL, fall, groundUnder, fragments };
})(typeof window !== 'undefined' ? window : globalThis);
