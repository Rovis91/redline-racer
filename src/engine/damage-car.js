// Damage of the cars: dents, hanging and falling parts, windows, smoke and fire of a dying engine, oil. Purely visual and sound (driving and times know nothing of it: ghosts, medals and network untouched). See destruction.js for the context K.
// The impact model is that of sim.js (wear, docs/PHYSICS.md): only the normal speed breaks things, caps of 0.4 per lap and 0.7 per zone.
// Per model (g.userData.dmgP): z = wear of the zones [front, rear, side z < 0, side z > 0]; z0 = the zones at the start of the lap; the body dents around each impact, all the more as the hit has worn it;
// parts hang, then fall at thresholds of their zone (only one hangs at a time, drawn separately on its hinge); ph / fe = headlight / light fallen on each side [z < 0, z > 0]: its dynamic light goes out (viewFrame of game.js);
// debris stays on the ground for the whole race (at most DEBRIS_MAX, the oldest disappears), pushed by passing cars; hood smoke; cracked window painted on the livery.
// Each model has its own copy of carG's geometries (shapes-cars.js): P0 = the intact shape, d = the accumulated dent.
window.DESTRUCTION.car = K => {
  const { THREE, scene, T, VO, carG, opps, model, ENC, ENCt, ENCc, SHDD, shdM, emit, jit } = K, { fall, FALL } = DESTRUCTION, V3 = THREE.Vector3, [xr, xf, zr, zf] = VO.wheels;
  const DMG_MAX = 0.38, DEBRIS = [], DEBRIS_MAX = 40;
  const shards = (g, { x, y, z }, material, n, vx, vz, ox, oz) => { const c = g.userData.dmgP.c; K.fragments.burst(material, { x, y, z, vx, vz, ox, oz, n, idx: c ? c.idx : -1, y0: g.position.y }); }; // from car g, thrown toward (ox, oz) and with it
  const nose = Math.max(...VO.plan.aboveBody.map(q => q[0])), tail = Math.min(...VO.plan.aboveBody.map(q => q[0])), cabin0 = VO.plan.cab[0][0], cabin3 = VO.plan.cab[3][0];
  const profData = x => { const d = VO.plan.aboveBody; let y = 0; for (let i = 0; i < d.length - 1; i++) { const [x0, y0] = d[i], [x1, y1] = d[i + 1]; if (x0 !== x1 && (x - x0) * (x - x1) <= 0) y = Math.max(y, y0 + (y1 - y0) * (x - x0) / (x1 - x0)); } return y; }; // height of the body top at x
  const hash = (x, y, z) => { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s); }; // same point, same noise: coincident vertices stay welded
  const DMGM = [carG, ...opps].map(g => {
    const D = { z: [0, 0, 0, 0], z0: [0, 0, 0, 0], lap: 0, ph: [0, 0], fe: [0, 0], m: [], p: [], t: -1, fis: null, liv: null, pend: null, c: null };
    g.children[0].traverse(o => { const zn = Object.keys(VO.zones).find(k => VO.zones[k] === o.geometry); if (!zn) return;
      const ge = o.geometry = o.geometry.clone(), P = ge.attributes.position.array; D.m.push({ o, zn, P0: P.slice(), d: new Float32Array(P.length) });
      if (zn === 'carBody') D.liv = o.material; });
    // parts: the triangles that pass their test, in one or several zones; { pend: threshold where it hangs (absent: falls at once), off: threshold where it falls, ch: hinge, glassMat: shards (0 headlight, 1 light), s: side, sg: where it leaves }
    const me = zn => D.m.find(m => m.zn === zn), uvC = me('carBody').o.geometry.attributes.uv.array, unison = i => Math.abs(uvC[i / 3 * 2] - 124 / 128) < 1e-3 && Math.abs(uvC[i / 3 * 2 + 1] - 0.25) < 1e-3; // the flat tint of the livery (plan.tintMat)
    const seek = (label, zi, specs, o) => { const parts = []; for (const [zn, test] of specs) { const m = me(zn); if (!m) continue; const P = m.P0, triIdx = [];
        for (let i = 0; i < P.length; i += 9) { let ok = true; for (let k = 0; k < 9 && ok; k += 3) ok = test(P[i + k], P[i + k + 1], P[i + k + 2], i + k); if (ok) triIdx.push(i); }
        if (triIdx.length) parts.push({ me: m, triIdx }); }
      if (parts.length) D.p.push({ label, zi, parts, curState: 0, ...o }); };
    for (const s of [-1, 1]) {
      seek('retroRefl', s < 0 ? 2 : 3, [['carBody', (x, y, z, i) => unison(i) && z * s > VO.plan.wc / 2 && x > cabin0 - 0.5 && x < cabin0 + 0.3]], { off: 0.25, sg: [0, s], s });
      seek('headlight', 0, [['headlight', (x, y, z) => z * s > 0]], { off: 0.25, sg: [1, s * 0.5], s, glassMat: 0 });
      seek('fire', 1, [['fire', (x, y, z) => z * s > 0]], { off: 0.25, sg: [-1, s * 0.5], s, glassMat: 1 });
    }
    seek('bumpers', 0, [['blackM', (x, y) => x > nose - 0.3 && y < 0.5]], { pend: 0.3, off: 0.45, ch: 'tip', sg: [1, 0] });
    seek('bumpers', 1, [['blackM', (x, y) => x < tail + 0.3 && y < 0.5]], { pend: 0.3, off: 0.45, ch: 'tip', sg: [-1, 0] });
    const wng = (x, y) => x < cabin3 - 0.1 && y > profData(x) + 0.05; seek('tailFin', 1, [['carBody', wng], ['blackM', wng]], { pend: 0.35, off: 0.55, ch: 'tip', sg: [-1, 0] });
    if (D.liv) { const im = D.liv.map.image; D.fis0 = im.getContext('2d').getImageData(0, 0, im.width, im.height); } // the intact livery, read at load: reading it again at the first impact (crack) blocked until the GPU returned the canvas, from 50 ms to nearly a second
    return g.userData.dmgP = D;
  });
  const dmgWritten = (D, me) => { const ge = me.o.geometry, P = ge.attributes.position.array; for (let i = 0; i < P.length; i++) P[i] = me.P0[i] + me.d[i];
    for (const p of D.p) if (p.curState) for (const q of p.parts) if (q.me === me) for (const i of q.triIdx) P.fill(0, i, i + 9); // part that hangs (drawn separately) or fallen: its triangles reduced to a point
    ge.attributes.position.needsUpdate = true; ge.computeVertexNormals(); };
  // an impact on model g: (lx, lz) = where it comes from, unit vector, in the car's frame (x forward); f = its normal speed (m/s); (vx, vz) = car speed, kept by falling parts
  function hit(g, lx, lz, f, vx = 0, vz = 0, type = 'intoWall', zs = null) { // zs: in CASSE mode, the zones sim.js has already computed (c.ca.z), with no cap
    const D = g.userData.dmgP, z0 = D.z[0] + D.z[1] + D.z[2] + D.z[3], du = zs ? (zs.forEach((v, i) => { D.z[i] = v; }), D.z[0] + D.z[1] + D.z[2] + D.z[3] - z0) : wear(D.z, D.z0, lx, lz, f, type);
    const t = Math.min(ENCt.x / 2 / (Math.abs(lx) + 1e-6), ENCt.z / 2 / (Math.abs(lz) + 1e-6)), px = ENCc.x + lx * t, pz = ENCc.z + lz * t;
    if (du > 0.002) { // the dent follows the added wear (nothing more once the cap is reached); a face that lost its bumper bends 1.5 times more
      const nu = lx * lx > 0.5 && D.p.some(p => p.label === 'bumpers' && p.curState === 2 && p.zi === (lx > 0 ? 0 : 1)), R = 0.6 + 1.2 * Math.sqrt(du), pr = (0.06 + 0.6 * du) * (nu ? 1.5 : 1);
      for (const me of D.m) { const P = me.P0, d = me.d;
        for (let i = 0; i < P.length; i += 3) { const r = Math.hypot(P[i] + d[i] - px, (P[i + 1] + d[i + 1] - 0.55) * 1.4, P[i + 2] + d[i + 2] - pz); if (r >= R) continue;
          const w = (1 - r / R) ** 2 * pr * (0.6 + 0.8 * hash(P[i], P[i + 1], P[i + 2])); d[i] -= lx * w; d[i + 1] -= w * 0.3 * hash(P[i + 2], P[i], P[i + 1]); d[i + 2] -= lz * w; // crumpled: each point a bit more or a bit less
          const l = Math.hypot(d[i], d[i + 1], d[i + 2]); if (l > DMG_MAX) for (let c = 0; c < 3; c++) d[i + c] *= DMG_MAX / l; } } }
    for (const p of D.p) { if (p.curState === 2) continue; const z = D.z[p.zi], sideOf = !p.s || pz * p.s > -0.2 || z > 0.6; // mirrors and optics: on the impact side
      if (!zs && p.label === 'headlight' && D.p.some(q => q !== p && q.label === 'headlight' && q.curState)) continue; // outside CASSE, one headlight always stays: at night, otherwise the road can no longer be seen
      if (z >= p.off && sideOf) { if (D.pend && D.pend.p === p) letGo(g, D, vx, vz); else { p.curState = 2; falls(g, p, chunks(p), p.parts[0].me.o.parent, vx, vz); } }
      else if (!p.curState && p.pend != null && z >= p.pend) pend(g, D, p, vx, vz); }
    for (const p of D.p) if (p.curState === 2 && p.glassMat !== undefined) D[p.glassMat ? 'fe' : 'ph'][p.s < 0 ? 0 : 1] = 1;
    for (const me of D.m) dmgWritten(D, me);
    if (f > 14 && lx * lx > 0.4) pane(g, lx > 0 ? 'av' : 'ar', vx, vz); // head-on hit (windshield) or from behind (rear window)
    if (f > DESTRUCTION.MATERIALS.glass.strength && lz * lz > 0.4) pane(g, lz < 0 ? -1 : 1, vx, vz); // side impact: the side window shatters
  }
  const chunks = p => p.parts.map(({ me, triIdx }) => { const A = new Float32Array(triIdx.length * 9), U = new Float32Array(triIdx.length * 6), uv = me.o.geometry.attributes.uv.array, ge = new THREE.BufferGeometry(); // the part as dented, in the model's frame
    triIdx.forEach((i, k) => { for (let j = 0; j < 9; j++) A[k * 9 + j] = me.P0[i + j] + me.d[i + j]; U.set(uv.subarray(i / 3 * 2, i / 3 * 2 + 6), k * 6); });
    ge.setAttribute('position', new THREE.BufferAttribute(A, 3)); ge.setAttribute('uv', new THREE.BufferAttribute(U, 2)); ge.computeVertexNormals(); ge.computeBoundingBox();
    const m = new THREE.Mesh(ge, me.o.material); m.castShadow = true; m.layers.mask = me.o.layers.mask; return m; });
  function debris(m, v, g, D) { m.userData.dyn = 1; m.layers.set(SHDD); shdM.push(m); m.castShadow = true; scene.add(m);
    DEBRIS.push({ m, p: m.position, q: m.quaternion, v, w: new V3(jit(10), jit(10), jit(10)), kind: FALL.part, h: 0.06, r: 0.06, y0: g.position.y, idx: D.c ? D.c.idx : -1, asleep: false });
    while (DEBRIS.length > DEBRIS_MAX) { const o = DEBRIS.shift(); scene.remove(o.m); o.m.geometry.dispose(); } }
  function falls(g, p, ms, parent, vx, vz) { // a part that detaches, thrown outward; an optic also leaves shards
    g.updateMatrixWorld(true); const q = parent.getWorldQuaternion(new THREE.Quaternion()), c = new V3(), D = g.userData.dmgP;
    const fx = Math.cos(g.rotation.y), fz = -Math.sin(g.rotation.y), ox = fx * p.sg[0] - fz * p.sg[1], oz = fz * p.sg[0] + fx * p.sg[1]; // g.rotation.y = -cap
    for (const m of ms) { m.geometry.computeBoundingBox(); m.geometry.boundingBox.getCenter(c); m.geometry.translate(-c.x, -c.y, -c.z); m.position.copy(c).applyMatrix4(parent.matrixWorld); m.quaternion.copy(q);
      debris(m, new V3(vx * 0.8 + ox * 3, 2 + Math.random() * 2, vz * 0.8 + oz * 3), g, D); }
    if (p.glassMat !== undefined) { const q0 = ms[0].position; shards(g, q0, p.glassMat ? 'taillight' : 'glass', 18, vx, vz, ox, oz); } // the optic bursts into glass (clear) or plastic (red) pieces
  }
  function pend(g, D, p, vx, vz) { // the part comes loose on one side: it holds on the less damaged side, the other end falls (and drags on the ground)
    if (D.pend) letGo(g, D, vx, vz);
    const ms = chunks(p), bb = new THREE.Box3(); for (const m of ms) bb.union(m.geometry.boundingBox);
    const c = bb.getCenter(new V3()), s = D.z[2] < D.z[3] ? -1 : 1, h = new V3(c.x, bb.max.y, s < 0 ? bb.min.z : bb.max.z), piv = new THREE.Group();
    piv.position.copy(h); for (const m of ms) { m.geometry.translate(-h.x, -h.y, -h.z); piv.add(m); } p.parts[0].me.o.parent.add(piv);
    p.curState = 1; D.pend = { p, piv, a: -s * 0.22, t: 0, tip: new V3(0, -0.15, (s < 0 ? bb.max.z : bb.min.z) - h.z) }; piv.rotation.x = D.pend.a;
  }
  function letGo(g, D, vx, vz) { const { p, piv } = D.pend; D.pend = null; p.curState = 2; piv.updateMatrix(); const ms = [...piv.children]; // the part that was hanging falls, as it was hanging
    for (const m of ms) { m.geometry.applyMatrix4(piv.matrix); piv.remove(m); } const parent = piv.parent; parent.remove(piv); falls(g, p, ms, parent, vx, vz); }
  function pane(g, w, vx, vz) { // a window that bursts: w = 'av' (windshield), 'ar' (rear window), -1 or 1 (side window on that side); once per window and per race
    const D = g.userData.dmgP; D.panes = D.panes || {}; if (D.panes[w]) return; D.panes[w] = 1;
    const p = VO.plan, [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = p.cab, l = typeof w === 'string' ? (w === 'av' ? [(x0 + x1) / 2, (y0 + y1) / 2, 0, 1, 0] : [(x2 + x3) / 2, (y2 + y3) / 2, 0, -1, 0]) : [(x0 + x3) / 2, (y0 + y1) / 2 + 0.05, w * p.wc / 2, 0, w];
    g.updateMatrixWorld(true); const q = new V3(l[0], l[1], l[2]).applyMatrix4(g.children[0].matrixWorld), fx = Math.cos(g.rotation.y), fz = -Math.sin(g.rotation.y), ox = fx * l[3] - fz * l[4], oz = fz * l[3] + fx * l[4];
    shards(g, q, 'glass', typeof w === 'string' ? 40 : 26, vx, vz, ox, oz); paintedPane(D, w); }
  function paintedPane(D, w) { // the broken window, painted on the livery: a dark hole sprinkled with starred glass (one pixel in three), and a few cracks; reset restores the original image
    if (!D.liv) return; const lv = D.liv.map, g = lv.image.getContext('2d'), p = VO.plan, [[x0, y0], [x1], [x2], [x3, y3]] = p.cab, hw = p.wc / 2 - 0.11, belt = y0, beltR = y3; if (!D.fis) D.fis = D.fis0;
    const zones = w === 'av' ? [[p.above, [[x0, -hw], [x0, hw], [x1 + 0.06, hw], [x1 + 0.06, -hw]]], [p.av, [[-hw, belt], [hw, belt], [hw, 1.5], [-hw, 1.5]]]]
      : w === 'ar' ? [[p.above, [[x2 - 0.06, -hw], [x2 - 0.06, hw], [x3, hw], [x3, -hw]]], [p.ar, [[-hw, beltR], [hw, beltR], [hw, 1.5], [-hw, 1.5]]]]
      : [[p.sideOf, p.cab.map(([x, y], i) => [x + (i < 2 ? -0.1 : 0.1), y + (i === 0 || i === 3 ? 0.06 : -0.08)])]]; // shortcut: both sides share the same side view (plan.sideOf): a broken side window is broken on both sides
    for (const [view, pts] of zones) { const P = pts.map(([a, b]) => view(a, b)), xs = P.map(q => q[0]), ys = P.map(q => q[1]);
      g.save(); g.beginPath(); P.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.closePath(); g.clip(); g.fillStyle = '#05070a'; g.fill();
      g.fillStyle = '#c4dbe6'; for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++) if (Math.random() < 0.33) g.fillRect(x, y, 1, 1);
      g.strokeStyle = 'rgba(235,245,255,0.9)'; g.lineWidth = 1; g.beginPath(); const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
      for (let i = 0; i < 7; i++) { const an = Math.random() * 6.28, l = 3 + Math.random() * 8; g.moveTo(cx, cy); g.lineTo(cx + Math.cos(an) * l, cy + Math.sin(an) * l); } g.stroke(); g.restore(); }
    lv.needsUpdate = true; }
  // pixel particles from damaged engines: crisp squares (like the rest of the game), one colour and one size per age level, no gradient
  //   smokePuff: the grey steam from the front from 0.6 wear; black: smoke from an engine on fire; fire (CASSE mode): it smoulders at 0.7, flares at 0.85, sets the car alight when out of use
  const PXN = 900, pxP = new Float32Array(PXN * 3).fill(-1e4), pxV = new Float32Array(PXN * 3), pxC = new Float32Array(PXN * 3), pxA = new Float32Array(PXN), pxS = new Float32Array(PXN), pxL = new Float32Array(PXN), pxL0 = new Float32Array(PXN), pxK = new Uint8Array(PXN), pxGeo = new THREE.BufferGeometry(); let pxi = 0;
  pxGeo.setAttribute('position', new THREE.BufferAttribute(pxP, 3)); pxGeo.setAttribute('col', new THREE.BufferAttribute(pxC, 3)); pxGeo.setAttribute('al', new THREE.BufferAttribute(pxA, 1)); pxGeo.setAttribute('sz', new THREE.BufferAttribute(pxS, 1));
  const pxMesh = new THREE.Points(pxGeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ech: K.dEch },
    vertexShader: 'attribute vec3 col; attribute float al, sz; varying vec3 c; varying float a; uniform float ech; void main() { c = col; a = al; vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; gl_PointSize = al > 0.0 ? max(1.0, floor(sz * ech * projectionMatrix[1][1] / -p.z)) : 0.0; }',
    fragmentShader: 'varying vec3 c; varying float a; void main() { gl_FragColor = vec4(c, a); }' })); // no disc, no blur: a solid square, in whole pixels
  pxMesh.frustumCulled = false; pxMesh.userData.dyn = 1; scene.add(pxMesh);
  const PXH = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];
  const PXPAL = [ // per kind: 4 levels [colour, opacity, imgSize (m)], rise (m/s²), braking
    { p: [[0xe2e2e0, 0.8, 0.28], [0xb0b0b4, 0.7, 0.42], [0x7a7a80, 0.5, 0.6], [0x4c4c52, 0.28, 0.8]].map(([c, a, t]) => [PXH(c), a, t]), g: 0.6, fr: 1.5 }, // fumee
    { p: [[0x58585c, 0.9, 0.4], [0x3a3a3e, 0.8, 0.6], [0x26262a, 0.6, 0.85], [0x18181b, 0.35, 1.1]].map(([c, a, t]) => [PXH(c), a, t]), g: 1.2, fr: 1.2 }, // noire
    { p: [[0xfff4a8, 1, 0.3], [0xffc23a, 1, 0.28], [0xff6a14, 1, 0.24], [0xa61e0a, 0.9, 0.18]].map(([c, a, t]) => [PXH(c), a, t]), g: 3, fr: 2 }]; // feu
  const pix = (k, x, y, z, vx, vy, vz, vitality) => { const i = pxi++ % PXN; pxP.set([x, y, z], i * 3); pxV.set([vx, vy, vz], i * 3); pxL[i] = pxL0[i] = vitality; pxK[i] = k; };
  function pixStep(dt) { for (let i = 0; i < PXN; i++) { if (pxL[i] <= 0) { if (pxA[i]) pxA[i] = 0; continue; } const j = i * 3, P = PXPAL[pxK[i]]; pxL[i] -= dt;
      const st = P.p[Math.min(3, Math.floor((1 - pxL[i] / pxL0[i]) * 4))], fr = Math.exp(-P.fr * dt); pxV[j] *= fr; pxV[j + 2] *= fr; pxV[j + 1] += P.g * dt;
      for (let q = 0; q < 3; q++) pxP[j + q] += pxV[j + q] * dt; pxC.set(st[0], j); pxA[i] = pxL[i] > 0 ? st[1] : 0; pxS[i] = st[2]; }
    for (const a of ['position', 'col', 'al', 'sz']) pxGeo.attributes[a].needsUpdate = true; }
  // oil: beyond 0.6 wear at the front, the engine drips; round, dark, shiny drops, more and more closely spaced; a ring of HN, one mesh
  const HN = 1200, hP = new Float32Array(HN * 12), hI = new Uint32Array(HN * 6), hGeo = new THREE.BufferGeometry(), hD = new WeakMap(); let hi = 0;
  for (let k = 0; k < HN; k++) hI.set([k * 4, k * 4 + 1, k * 4 + 2, k * 4 + 1, k * 4 + 3, k * 4 + 2], k * 6);
  hGeo.setAttribute('position', new THREE.BufferAttribute(hP, 3)); hGeo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(HN * 12).map((_, i) => i % 3 === 1 ? 1 : 0), 3));
  hGeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(HN * 8).map((_, i) => [0, 0, 0, 1, 1, 0, 1, 1][i % 8]), 2)); hGeo.setIndex(new THREE.BufferAttribute(hI, 1));
  const droplet = K.tex(32, 32, g => { const d = g.createRadialGradient(16, 16, 2, 16, 16, 15); d.addColorStop(0, '#fff'); d.addColorStop(0.6, '#fff'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, 32, 32); });
  const hMesh = new THREE.Mesh(hGeo, K.gloss(new THREE.MeshPhongMaterial({ color: 0x060504, shininess: 90, transparent: true, opacity: 0.85, alphaMap: droplet, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 1));
  hMesh.frustumCulled = false; hMesh.userData.dyn = 1; scene.add(hMesh);
  function oilFrame(c, dt) { const z = model(c).userData.dmgP.z[0]; if (z < 0.6 || c.air) return; const sp = Math.hypot(c.vx, c.vz), dd = (hD.get(c) || 0) + sp * dt + dt * 0.4, stepSec = Math.max(0.35, 1.6 - (z - 0.6) * 4); // also when stopped, more slowly
    if (dd < stepSec) { hD.set(c, dd); return; } hD.set(c, 0);
    const fx = Math.cos(c.th), fz = Math.sin(c.th), xm = VO.wheels[1] * 0.6, x = c.x + fx * xm - fz * jit(0.4), zz = c.z + fz * xm + fx * jit(0.4), y = c.y + 0.02, w = 0.06 + Math.random() * 0.08 + (z - 0.6) * 0.15, a = Math.random() * 3.14, ca = Math.cos(a) * w, sa = Math.sin(a) * w, l = 1 + Math.random() * 0.8;
    hP.set([x - ca * l - sa, y, zz - sa * l + ca, x - ca * l + sa, y, zz - sa * l - ca, x + ca * l - sa, y, zz + sa * l + ca, x + ca * l + sa, y, zz + sa * l - ca], hi * 12);
    hGeo.attributes.position.addUpdateRange(hi * 12, 12); hGeo.attributes.position.needsUpdate = true; hi = (hi + 1) % HN; }
  function reset() { // start of a race: all cars intact, debris cleared, marks erased
    for (const D of DMGM) { if (D.pend) { const { piv } = D.pend; piv.parent.remove(piv); for (const m of piv.children) m.geometry.dispose(); D.pend = null; }
      D.z.fill(0); D.z0.fill(0); D.lap = 0; D.ph.fill(0); D.fe.fill(0); D.t = -1;
      for (const p of D.p) p.curState = 0;
      for (const me of D.m) { me.d.fill(0); dmgWritten(D, me); }
      if (D.fis) { D.liv.map.image.getContext('2d').putImageData(D.fis, 0, 0); D.liv.map.needsUpdate = true; D.fis = null; } }
    for (const d of DEBRIS) { scene.remove(d.m); d.m.geometry.dispose(); } DEBRIS.length = 0;
    for (const D of DMGM) D.panes = {};
    hP.fill(0); hGeo.attributes.position.clearUpdateRanges(); hGeo.attributes.position.needsUpdate = true; }
  // the strongest impact of the step (wall, truck, other car) damages the model of its car
  function impact(m) { const c = m.car, D = model(c).userData.dmgP; if (m.force <= 3 || K.time - D.t < 0.15) return; D.t = K.time; // a contact that lasts counts only once
    const fx = Math.cos(c.th), fz = Math.sin(c.th); hit(model(c), m.dx * fx + m.dz * fz, m.dz * fx - m.dx * fz, m.force, c.vx, c.vz, m.source === 'vehicle' ? 'vehicle' : 'intoWall', c.ca ? c.ca.z : null); } // shortcut: a truck wears the car like a wall (WEAR has a 'lorry' entry: use it when its look must differ)
  function follow(c) { const D = model(c).userData.dmgP, lap = Math.floor(c.dist / T.n); D.c = c; if (lap !== D.lap) { D.lap = lap; D.z0 = D.z.slice(); } } // at each simulation step, before the impacts; new lap: each zone may take 0.4 again
  const level = c => { const z = model(c).userData.dmgP.z; return Math.min(1, z[0] * 0.6 + (z[1] + z[2] + z[3]) * 0.2); }; // for the sound: the front (the engine) counts the most
  function frame(dt, cars) { // debris (which fall, then sleep on the ground until a car chases them away), a hanging part, smoke from a very damaged hood
    for (const d of DEBRIS) { const p = d.m.position;
      for (const c of cars) { const sp = Math.hypot(c.vx, c.vz), dx = p.x - c.x, dz = p.z - c.z, l = Math.hypot(dx, dz); if (l > 2.2 || sp < 3 || p.y > d.y0 + 1.2) continue; // a car drives over it: the debris moves off ahead of it
        d.v.set(c.vx * 0.8 + dx / (l || 1) * 2, 1 + Math.random() * 2 + sp * 0.05, c.vz * 0.8 + dz / (l || 1) * 2); d.w.set(jit(16), jit(16), jit(16)); if (d.asleep) { d.asleep = 0; d.m.castShadow = true; } }
      if (d.asleep) continue;
      if (fall(d, dt, K.ground)) d.m.castShadow = false; } // resting: it no longer casts a shadow (one draw call less)
    // shortcut: a single mesh for the resting debris would save draw calls (docs/PHYSICS.md)
    for (const D of DMGM) { const P = D.pend; if (!P || !D.c) continue; const c = D.c, sp = Math.hypot(c.vx, c.vz); P.t += dt; // the hanging part sways with the speed; a dragging end throws sparks
      P.piv.rotation.x = P.a * (1 + Math.min(1, sp / 15) * 0.3 * Math.sin(P.t * (4 + sp * 0.25)));
      if (sp > 6 && P.piv.parent && Math.random() < dt * 20) { const w = P.piv.localToWorld(P.tip.clone()); emit(w.x, Math.max(w.y, model(c).position.y + 0.05), w.z, c.vx * 0.5 + jit(2), Math.random() * 2, c.vz * 0.5 + jit(2), 0.4, 1, 0.7, 0.3, 22); } }
    for (const g of [carG, ...opps]) { const D = g.userData.dmgP, c = D.c, z = D.z[0]; if (!c || !g.visible || z < 0.6 || c.air || Math.random() > dt * 10 * (z - 0.5)) continue; // grey steam comes out of the front from 0.6 wear, denser after that
      const fx = Math.cos(c.th), fz = Math.sin(c.th), a = ENC.max.x - 0.9; pix(0, c.x + fx * a + jit(0.5), g.position.y + 0.9, c.z + fz * a + jit(0.5), c.vx * 0.55 + jit(0.6), 0.8 + Math.random() * 0.8, c.vz * 0.55 + jit(0.6), 0.9 + Math.random() * 0.6); }
    pixStep(dt);
    if (K.race && K.race.broken) // CASSE: smoke from engines at their limit (black and thick when out of use), sparks from the rims
      for (const c of cars) { const A = c.ca, sp = Math.hypot(c.vx, c.vz), fx = Math.cos(c.th), fz = Math.sin(c.th); if (K.portion(c)) continue;
        if (A.dead || A.z[0] >= 0.7) { const hx = c.x + fx * (ENC.max.x - 1.1), hz = c.z + fz * (ENC.max.x - 1.1), strong = A.dead ? 1.8 : A.z[0] >= 0.85 ? 1.1 : 0.6; // the fire comes out of the hood: it smoulders at 0.7, flares at 0.85, sets the car alight when out of use
          for (let n = Math.floor(dt * (A.dead ? 90 : 20 + 50 * (strong - 0.6)) + Math.random()); n-- > 0;) pix(2, hx + jit(0.7) * strong, c.y + 0.8 + Math.random() * 0.2, hz + jit(0.7) * strong, c.vx * 0.85 + jit(0.5), 0.8 + Math.random() * strong, c.vz * 0.85 + jit(0.5), 0.35 + Math.random() * 0.3 * strong);
          if (Math.random() < dt * (A.dead ? 22 : 8)) pix(1, hx + jit(0.4), c.y + 1.4, hz + jit(0.4), c.vx * 0.3 + jit(0.8), 1 + Math.random(), c.vz * 0.3 + jit(0.8), 1.6 + Math.random()); } // black smoke above the flames
        if (sp > 4 && !c.air) A.pops.forEach((v, i) => { if (!v || Math.random() > dt * 30) return; const x = i >= 2 ? xf : xr, zs = (i & 1 ? 1 : -1) * (i >= 2 ? zf : zr); emit(c.x + fx * x - fz * zs, c.y + 0.05, c.z + fz * x + fx * zs, c.vx * 0.4 + jit(2), Math.random() * 2, c.vz * 0.4 + jit(2), 0.35, 1, 0.75, 0.35, 22); }); }
    for (const c of cars) if (!c.out) oilFrame(c, dt);
  }
  return { impact, follow, hit, frame, reset, pane, level, get debris() { return DEBRIS.length; }, get oil() { return hi; } };
};
