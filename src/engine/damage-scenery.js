// Scenery that a car knocks over: cones, bins, the map's objects (th.objects) and what the scenery declares with h.breakable. Purely visual: the car knows nothing of it. See destruction.js for the context K.
window.DESTRUCTION.scenery = K => {
  const { THREE, scene, T, S, N, M, TH, BREAKABLES, emit, jit, OFF } = K, { fall, FALL } = DESTRUCTION, V3 = THREE.Vector3;
  // cones and bins: on the outer edge of bends (where you run wide on exit), one InstancedMesh per kind; bins only in town
  // th.objects: [[colour, top radius, bottom radius, height], …] replaces cones and bins with the map's objects (Persian: jars and baskets), the second one in three; th.withoutObjects: [[i0, i1], …]: no objects at the bends that start within these intervals
  const urban = ['ville', 'paris', 'canal', 'perse'].includes(M.id), OBJ = [], KINDS = TH.objects ? TH.objects.map(([c, r0, r1, ht, z, shard, sound], i) => ({ label: 'item' + i, geo: new THREE.CylinderGeometry(r0, r1, ht, 8), mat: new THREE.MeshLambertMaterial({ color: c }), r: Math.max(r0, r1), h: ht, z, shard, sound })) : [
    { label: 'cone', geo: new THREE.ConeGeometry(0.22, 0.7, 8), mat: new THREE.MeshLambertMaterial({ color: 0xff6a10 }), r: 0.22, h: 0.7 },
    { label: 'trashcan', geo: new THREE.CylinderGeometry(0.3, 0.26, 0.9, 8), mat: new THREE.MeshLambertMaterial({ color: 0x2c5a34 }), r: 0.3, h: 0.9 }];
  const add = (S, o) => OBJ.push({ S, ...o, yStart: o.y0, iStart: o.idx, kind: FALL.object, h: S.h / 2, r: S.r, p: new V3(), v: new V3(), q: new THREE.Quaternion(), w: new V3(), asleep: true });
  const near = (x, y, z) => { const i = PLACERS.near(K, x, z); return Math.abs(S[i].y - y) < 0.5 ? i : -1; }; // placed on something else than the road (counter, terrace): it keeps its own height
  { let a = 12345; const rand = () => (a = (a * 16807) % 2147483647) / 2147483647, places = []; // fixed draw: the same ones each race
    for (let i = 0; i < N; i += 3) { const k = S[i].k || 0, kp = S[(i + N - 6) % N].k || 0; if (Math.abs(k) > 0.012 && Math.abs(kp) <= 0.012 && ((i - T.t1 + N) % N <= K.cO || TH.objectsTun) && !(TH.withoutObjects || []).some(([a, b]) => i >= a && i < b)) places.push(i); } // the entry of each marked bend
    if (TH.withoutCones) places.length = 0; // th.withoutCones: no cones or bins at the edge of bends (beach: roadwork cones make no sense on a pontoon or in a cenote)
    for (const i of places.slice(0, TH.cones === 0 ? 0 : TH.nObjects || 14)) { const sg = -Math.sign(S[i].k); for (let j = 0; j < 3; j++) { const ii = (i + j * 3) % N, s = S[ii], o = sg * (OFF(s) - 0.7 - rand() * 0.4), here = KINDS.some(q => q.z) ? [...KINDS.filter(q => q.z && (q.z[0] <= q.z[1] ? ii >= q.z[0] && ii < q.z[1] : ii >= q.z[0] || ii < q.z[1])), ...KINDS.filter(q => !q.z)] : KINDS, kind = here[urban && here.length > 1 && rand() < 0.35 ? 1 : 0]; // th.objects, optional elements: [i0, i1] = the kind is reserved for this stretch (it goes in front of the others there), [r, v, b] = shards on impact, sound on impact
      add(kind, { idx: ii, x0: s.x - s.tz * o, z0: s.z + s.tx * o, y0: s.y + (T.vert ? wallFace(s, Math.abs(o)) : 0) }); } } }
  for (const [i, o, k] of TH.objectsEn || []) { const s = S[i]; add(KINDS[k], { idx: i, x0: s.x - s.tz * o, z0: s.z + s.tx * o, y0: s.y }); } // th.objectsEn: [[sample, offset from the axis (positive to the right), kind of th.objects], …], placed by the map in addition to those at bend entries
  // h.breakable(parts, x, y, z, radius, height, shards): a scenery object (stall, jar, cart) that can be knocked over like cones; parts = [[InstancedMesh, instance], …], which leave as one block
  for (const [pieces, x, y, z, r, ht, shard] of BREAKABLES) add({ r, h: ht, shard }, { idx: near(x, y, z), pieces: pieces.map(([im, k]) => { const m = new THREE.Matrix4(); im.getMatrixAt(k, m); im.userData.dyn = im.userData.broken = 1; return [im, k, m]; }), x0: x, z0: z, y0: y });
  for (const So of KINDS) { const l = OBJ.filter(o => o.S === So); So.im = new THREE.InstancedMesh(So.geo, So.mat, Math.max(1, l.length)); So.im.count = l.length; So.im.castShadow = true; So.im.userData.dyn = 1; scene.add(So.im); l.forEach((o, k) => { o.k = k; }); }
  // shortcut: the bend's direction (sign of S.k) gives the outside; if a map defines k backwards, the objects would end up inside: to check map by map on the first pass
  const objWritten = o => { const m = new THREE.Matrix4().compose(o.p, o.q, new V3(1, 1, 1)); if (!o.pieces) { o.S.im.setMatrixAt(o.k, m); o.S.im.instanceMatrix.needsUpdate = true; return; }
    m.multiply(new THREE.Matrix4().makeTranslation(-o.x0, -o.yStart - o.h, -o.z0)); for (const [im, k, m0] of o.pieces) { im.setMatrixAt(k, new THREE.Matrix4().multiplyMatrices(m, m0)); im.instanceMatrix.needsUpdate = true; } }; // scenery parts: the displacement from the starting pose, applied to each
  function reset() { for (const o of OBJ) { o.p.set(o.x0, o.yStart + o.h, o.z0); o.y0 = o.yStart; o.idx = o.iStart; o.v.set(0, 0, 0); o.w.set(0, 0, 0); o.q.identity(); o.asleep = true; objWritten(o); } }
  reset();
  // a shock on object o: m is an impact message like those of sim.js, car = the car that strikes; the object leaves forward and to the side, out of the car's way
  function knock(o, m) { const c = m.car, sp = Math.hypot(c.vx, c.vz), fx = Math.cos(c.th), fz = Math.sin(c.th), sideOf = Math.sign(m.dx * fz - m.dz * fx) || 1, lat = 3 + sp * 0.2;
    o.v.set(c.vx * 1.1 - fz * sideOf * lat, 1.5 + sp * 0.07 + Math.random(), c.vz * 1.1 + fx * sideOf * lat); o.w.set(jit(20), jit(10), jit(20)).multiplyScalar(0.3 + sp / 30);
    if (o.asleep && o.S.shard) for (let q = 0; q < 12; q++) emit(o.p.x, o.p.y + 0.3, o.p.z, c.vx * 0.25 + jit(5), 1.5 + Math.random() * 3.5, c.vz * 0.25 + jit(5), 0.9, ...o.S.shard, 7);
    if (o.asleep && o.S.sound) K.sound(o.S.sound); o.asleep = false; }
  function frame(dt, cars) {
    for (const c of cars) { const sp = Math.hypot(c.vx, c.vz), fx = Math.cos(c.th), fz = Math.sin(c.th); if (c.out || sp < 3) continue;
      for (const o of OBJ) for (const off of [1.3, -1.3]) { const dx = o.p.x - (c.x + fx * off), dz = o.p.z - (c.z + fz * off), d = Math.hypot(dx, dz); if (d > 1 + o.r || o.p.y > c.y + 1.4 || !(o.asleep || o.v.length() < sp * 0.8)) continue;
        knock(o, { car: c, x: o.p.x, y: o.p.y, z: o.p.z, dx: -dx / (d || 1), dz: -dz / (d || 1), force: Math.max(0, (c.vx * dx + c.vz * dz) / (d || 1)), source: 'vehicle', idx: c.idx, side: Math.sign(c.d) || 1 }); } }
    for (const o of OBJ) if (!o.asleep) { fall(o, dt, K.ground); objWritten(o); }
    // shortcut: an object may pass through the wall; off the road it lands at the last road height (or its own), not on the terrain; stop it at OFF(s) the day it shows
  }
  return { frame, reset, knock, objects: OBJ };
};
