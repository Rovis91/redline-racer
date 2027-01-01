// Debug: ?hitbox shows in transparent red the collision limits of sim.js (road walls, plaza circle and piers, central reservation, solid boxes of M.obst). Keep aligned with the "walls" section of sim.js: the red is where the outline of the car (car.hull) stops, so it must stand on what is drawn.
// Does not show: bumpable objects nor car-to-car impacts.
export function watch(THREE, T, scene) {
  const { S, n } = T, P = T.mapDef.place, pos = [], lineSegs = [], intoWall = (ax, ay, az, bx, by, bz, h) => (lineSegs.push(ax, ay + h, az, bx, by + h, bz, ax, ay, az, bx, by, bz), pos.push(ax, ay, az, bx, by, bz, bx, by + h, bz, ax, ay, az, bx, by + h, bz, ax, ay + h, az));
  if (T.real) for (let i = 0; i < n; i++) for (const sd of [-1, 1]) { // M.real: on the real surface, and none where its section is closed
    const j = (i + 1) % n, [A, B, C, D] = [[i, 0], [j, 0], [j, 3], [i, 3]].map(([k, h]) => realPoint(T.real[k], sd * (roadEdge(S[k], sd) - 1.1), h)); if (!S[i].closed) { lineSegs.push(...D, ...C, ...A, ...B); pos.push(...A, ...B, ...C, ...A, ...C, ...D); } }
  else for (const l of PLACERS.limits({ S, M: T.mapDef, T }, i => i !== T.seam)) for (let k = 1; k < l.length; k++) { const [ax, ay, az] = l[k - 1], [bx, by, bz] = l[k]; intoWall(ax, ay, az, bx, by, bz, 3); }
  if (P) {
    const y = S.reduce((a, s) => Math.hypot(s.x - P.c[0], s.z - P.c[1]) < Math.hypot(a.x - P.c[0], a.z - P.c[1]) ? s : a).y;
    const cs = Math.cos(P.a), sn = Math.sin(P.a);
    for (const [px, pz, hx, hz] of P.piers || []) { const C = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]].map(([u, v]) => { const lx = px + u, lz = pz + v; return [P.c[0] + lx * cs + lz * sn, P.c[1] - lx * sn + lz * cs]; });
      for (let k = 0; k < 4; k++) { const p = C[k], q = C[(k + 1) % 4]; intoWall(p[0], y, p[1], q[0], y, q[1], 19); } }
    if (P.island) for (let j = 0; j < 96; j++) { const a = j * Math.PI / 48, b = (j + 1) * Math.PI / 48, r = P.island[0]; if (Math.abs(r * (Math.cos((a + b) / 2) * cs - Math.sin((a + b) / 2) * sn)) > P.island[1]) intoWall(P.c[0] + Math.cos(a) * r, y, P.c[1] + Math.sin(a) * r, P.c[0] + Math.cos(b) * r, y, P.c[1] + Math.sin(b) * r, 3); }
  }
  // the solid boxes of the map (M.obst of sim.js), each at the altitude of the nearest sample that counts it
  for (const [x, z, hx, hz, ry = 0, oy] of [...T.mapDef.obst || [], ...T.mapDef.jams || []]) { let y = oy; if (y == null) { let m = 1e9; for (const s of S) { const d = (s.x - x) ** 2 + (s.z - z) ** 2; if (d < m) { m = d; y = s.y; } } }
    const c = Math.cos(ry), sn = Math.sin(ry), C = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]].map(([u, v]) => [x + u * c + v * sn, z - u * sn + v * c]);
    for (let k = 0; k < 4; k++) { const p = C[k], q = C[(k + 1) % 4]; intoWall(p[0], y, p[1], q[0], y, q[1], 2); }
    if (T.real) { const i = S.reduce((b, s, i) => Math.abs(s.y - y) < 4 && (s.x - x) ** 2 + (s.z - z) ** 2 < (S[b].x - x) ** 2 + (S[b].z - z) ** 2 ? i : b, 0), m = new THREE.Matrix4().fromArray(realCarry(T, { x, z, idx: i })), v = new THREE.Vector3(); for (const [A, l] of [[pos, 72], [lineSegs, 48]]) for (let k = A.length - l; k < A.length; k += 3) v.fromArray(A, k).applyMatrix4(m).toArray(A, k); } } // carried to the real road
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xff1030, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthTest: false, depthWrite: false, fog: false }));
  m.frustumCulled = false; m.renderOrder = 999; scene.add(m);
  const gl = new THREE.BufferGeometry(); gl.setAttribute('position', new THREE.Float32BufferAttribute(lineSegs, 3)); // yellow edges: the hitbox reads on every background
  const l = new THREE.LineSegments(gl, new THREE.LineBasicMaterial({ color: 0xffee00, depthTest: false, fog: false })); l.frustumCulled = false; l.renderOrder = 1000; scene.add(l); return m;
}
