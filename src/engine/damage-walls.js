// Walls that keep the shape of impacts and the paint of the cars (docs/PHYSICS.md): purely visual, the collision of sim.js does not move. See destruction.js for the context K.
// Guardrails: each side (WALL_SIDES) keeps the shape of the impacts, dz[i] = setback of sample i (m). sim.js's collision does not move: a dented rail leaves a hollow behind the car, not ahead.
// Paint: a ring of MN segments on the walls (band in the car's tint + light stripe), re-aligned to the guardrail when it steps back.
window.DESTRUCTION.walls = K => {
  const { THREE, scene, T, S, N, WALL_SIDES, model, OFF } = K, DS = T.len / N;
  const MDZ = { '-1': new Float32Array(N), 1: new Float32Array(N) };
  for (const sg in WALL_SIDES) for (const B of WALL_SIDES[sg]) { B.M.userData.dyn = 1; B.P0 = B.M.geometry.attributes.position.array.slice(); }
  function wallWritten(sg, a, b) { const d = MDZ[sg];
    for (const { M, i0, n, P0 } of WALL_SIDES[sg]) { const P = M.geometry.attributes.position.array;
      for (let j = a; j <= b; j++) { const i = (j + N) % N, k = (i - i0 + N) % N; if (k > n) continue; const s = S[i], nx = -s.tz * sg, nz = s.tx * sg; // beyond n: out of the band (tunnel, structure)
        for (const kk of k === 0 && n >= N ? [0, N] : [k]) for (let v = 0; v < 2; v++) { const q = (kk * 2 + v) * 3; P[q] = P0[q] + nx * d[i]; P[q + 2] = P0[q + 2] + nz * d[i]; } } // a band that loops around: the last sample is the first
      M.geometry.attributes.position.needsUpdate = true; } }
  function wallTwists(i, sg, vn) { if (vn <= 6) return; const d = Math.min(0.3, 0.03 * (vn - 6)), R = Math.max(1, Math.round((1.5 + 0.12 * vn) / DS)), D = MDZ[sg];
    for (let j = -R; j <= R; j++) { const u = 1 - Math.abs(j) / (R + 1), i2 = (i + j + N) % N; D[i2] = Math.min(0.45, D[i2] + d * u * u * (3 - 2 * u)); }
    wallWritten(sg, i - R, i + R); marksFollow(sg); }
  const MN = 2000, mP = new Float32Array(MN * 24), mB = new Float32Array(MN * 24), mC = new Float32Array(MN * 32), mI = new Uint32Array(MN * 12), mK = new Int32Array(MN * 2), mS = new Int8Array(MN), mGeo = new THREE.BufferGeometry(); let mi = 0;
  for (let k = 0; k < MN * 2; k++) mI.set([k * 4, k * 4 + 1, k * 4 + 2, k * 4 + 1, k * 4 + 3, k * 4 + 2], k * 6);
  mGeo.setAttribute('position', new THREE.BufferAttribute(mP, 3)); mGeo.setAttribute('color', new THREE.BufferAttribute(mC, 4)); mGeo.setIndex(new THREE.BufferAttribute(mI, 1));
  const mMesh = new THREE.Mesh(mGeo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); mMesh.frustumCulled = false; mMesh.userData.dyn = 1; scene.add(mMesh);
  const mPut = n => { for (let v = 0; v < 8; v++) { const e = mK[n * 2 + (v & 2 ? 1 : 0)], s = S[e], sg = mS[n], dz = MDZ[sg][e], q = n * 24 + v * 3; // vertices 0-1 and 4-5 at end a, 2-3 and 6-7 at end b
    mP[q] = mB[q] - s.tz * sg * dz; mP[q + 1] = mB[q + 1]; mP[q + 2] = mB[q + 2] + s.tx * sg * dz; } };
  const mSend = () => { mGeo.attributes.position.needsUpdate = mGeo.attributes.color.needsUpdate = true; };
  function marksFollow(sg) { for (let n = 0; n < MN; n++) if (mS[n] == sg) mPut(n); mSend(); } // the guardrail has stepped back: the paint steps back with it
  function mark(c, sg, vn) { // contact of car c with the wall on side sg (+1: z > 0 of the track, to the left of the normal); vn = normal speed, higher band if strong
    const s = S[c.idx], nx = -s.tz, nz = s.tx, o = sg * (OFF(s) - 0.05) - c.d, x = c.x + nx * o, z = c.z + nz * o, L = MK.get(c), t = K.time;
    let a, b, ia, ib; if (L && L.sg === sg && t - L.t < 0.3 && Math.hypot(x - L.x, z - L.z) < 3) { if (Math.hypot(x - L.x, z - L.z) < 0.5) return; a = [L.x, L.z]; b = [x, z]; ia = L.i; ib = c.idx; }
    else { const w = 0.25 + Math.min(0.5, vn * 0.03); a = [x - s.tx * w, z - s.tz * w]; b = [x + s.tx * w, z + s.tz * w]; ia = ib = c.idx; } // a single impact: a spot; a rubbing: a streak
    MK.set(c, { x, z, i: c.idx, sg, t });
    const y0 = c.y + 0.3, h = 0.1 + Math.min(0.3, vn * 0.02), col = model(c).userData.col || BLACKP, n = mi;
    [[y0, y0 + h, [col.r, col.g, col.b], 0.85], [y0 + h + 0.03, y0 + h + 0.05, [0.82, 0.82, 0.8], 0.9]].forEach(([ya, yb, cc, al], k) => {
      mB.set([a[0], ya, a[1], a[0], yb, a[1], b[0], ya, b[1], b[0], yb, b[1]], n * 24 + k * 12); for (let v = 0; v < 4; v++) mC.set([...cc, al], n * 32 + k * 16 + v * 4); });
    mK[n * 2] = ia; mK[n * 2 + 1] = ib; mS[n] = sg; mPut(n); mSend(); mi = (mi + 1) % MN;
  }
  const BLACKP = new THREE.Color(0.3, 0.3, 0.32), MK = new WeakMap(); // MK: the last paint point of each car (outside sim.js's object)
  function reset() { for (const sg in MDZ) { MDZ[sg].fill(0); for (const B of WALL_SIDES[sg]) { B.M.geometry.attributes.position.array.set(B.P0); B.M.geometry.attributes.position.needsUpdate = true; } }
    mB.fill(0); mP.fill(0); mSend(); }
  function impact(m) { if (m.source !== 'wall' || m.force <= 3) return; mark(m.car, m.side, m.force); if (WALL_SIDES[m.side].length) wallTwists(m.idx, m.side, m.force); }
  function frame(dt, cars) { for (const c of cars) if (c.rub && !c.out && Math.hypot(c.vx, c.vz) >= 3) mark(c, Math.sign(c.d) || 1, 0); } // along a wall: a paint trail (head-on hits go through impact)
  return { impact, frame, reset, dz: MDZ, twists: wallTwists, mark, get marks() { return mi; } };
};
