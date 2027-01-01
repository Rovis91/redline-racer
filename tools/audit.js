// What reviewers of pictures miss on a map, listed with its track sample and side (the sample is a shot: node tools/plan.js <map> @sample).
//   node tools/audit.js <map>      OPT, CHROME, PORT and DBG as in tools/plan.js, whose Chrome and page it shares; about half a minute
//   node tools/audit.js chapada --check    plants one defect of each kind on the map first (on a straight in plain view there), and fails if it does not find them: run it after a change here
// shortcut: judged from the race camera alone, at a hundred places of the lap, and what moves is left out of the defects; a skyline painted in the sky counts as bare horizon: look at those with plan.js
const fs = require('fs'), path = require('path'), { connect, ids } = require('./plan.js');

// Runs in the page. The whole scene is drawn from the race camera as triangle numbers and positions, so only what the player can see is judged.
const inPage = check => {
  const g = __g, { S, n, obst, dent } = g.T, R = g.renderer, W = 480, H = 270, VIEWS = 100, V3 = THREE.Vector3;
  const CAR = [0.35, 1.4], EDGE = 0.9, LOOSE = 0.6, WIDE = 40, SEEN = 40, MIXED = 20, REACH = 60; // m: heights of a car's body, margin kept from the wall, tolerated gap under a foot, size from which a surface is ground or relief (and REACH: farther from the road, a crown without its trunk passes); pixels under which an object does not count, or a flicker
  const near = (x, z) => PLACERS.near({ S }, x, z), lateral = (i, x, z) => (z - S[i].z) * S[i].tx - (x - S[i].x) * S[i].tz, side = d => d < 0 ? 'left' : 'right';
  const up = (o, f) => { for (let p = o; p; p = p.parent) if (f(p)) return p; return null; };

  if (check) { // one defect of each kind, in front of the first view of the second shot
    const i = Math.round(5.5 * n / VIEWS) + 9, put = (shape, d, y, j = 0, c = 0xff00ff, w = 1, h = 2, lean = 0) => { const s = S[i + j], o = new THREE.Mesh(new THREE.BoxGeometry(w, h, 1), new THREE.MeshBasicMaterial({ color: c })); o.geometry.userData.shape = shape; o.position.set(s.x - s.tz * d, s.y + y, s.z + s.tx * d); o.rotation.y = Math.atan2(-s.tx, -s.tz); o.rotateZ(lean); g.scene.add(o); };
    put('plantedFloat', 0, 4); for (const j of [0, 1, 2, 3]) put('plantedPost', 2, 1, j * 3); put('plantedPost', -2, -0.4); put('plantedFace', 4, 1.5, 0, 0xff0000, 2); put('plantedFace', 4.3, 1.6, 0, 0x00ff00, 2.1, 2.5, 0.3); }

  // ---------- every triangle of the scene: which part it belongs to, and where it is if it does not move ----------
  const looks = new Map(), draws = [], parts = [], audit = new THREE.Scene(); let total = 1; // triangle 0 = nothing, the sky
  audit.matrixWorldAutoUpdate = false;
  const light = new Map((g.scene.userData.cells || []).map(e => [e.m, e.lv])); // the blocks of cells.js: shown by layers, each camera for itself
  g.scene.traverse(o => {
    const m = [].concat(o.material)[0]; if (!o.isMesh || !m || !(o.layers.mask & 13 || light.get(o) < 3) || m.userData.hz || m.blending === THREE.AdditiveBlending || up(o, p => p.userData.dmgP)) return; // layers of the race camera; the sky and the cars are left out
    const g0 = o.geometry, k = (g0.index || g0.attributes.position).count / 3 | 0, copies = o.isInstancedMesh ? o.count : 1; if (!k || !copies) return;
    const lk = [m.type, m.map && m.map.uuid, m.color && m.color.getHex(), m.vertexColors].join(); if (!looks.has(lk)) looks.set(lk, looks.size + 1);
    const G = new THREE.BufferGeometry(), flat = g0.index ? g0.toNonIndexed() : g0; for (const a of ['position', 'uv']) if (flat.attributes[a]) G.setAttribute(a, flat.attributes[a]);
    const cut = m.alphaTest > 0 && m.map && G.attributes.uv, mt = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: m.side, blending: THREE.NoBlending, polygonOffset: m.polygonOffset, polygonOffsetFactor: m.polygonOffsetFactor, polygonOffsetUnits: m.polygonOffsetUnits, defines: cut ? { CUT: 1 } : {},
      uniforms: { t: { value: cut ? m.map : null }, uvT: { value: cut ? m.map.matrix : new THREE.Matrix3() }, cutAt: { value: m.alphaTest }, base: { value: total }, per: { value: k }, far: { value: 0 } },
      vertexShader: 'uniform float base, per; uniform mat3 uvT; flat out float id; out vec3 w; out float deep; out vec2 q; void main() { vec4 p = vec4(position, 1.0); id = base + float(gl_VertexID / 3);\n#ifdef USE_INSTANCING\np = instanceMatrix * p; id += per * float(gl_InstanceID);\n#endif\nq = (uvT * vec3(uv, 1.0)).xy; p = modelMatrix * p; w = p.xyz; p = viewMatrix * p; deep = -p.z; gl_Position = projectionMatrix * p; }',
      fragmentShader: 'uniform float cutAt, far; uniform sampler2D t; flat in float id; in vec3 w; in float deep; in vec2 q; out vec4 c; void main() {\n#ifdef CUT\nif (texture(t, q).a < cutAt) discard;\n#endif\nif (deep > far) discard; c = vec4(id, w); }' }); // uv: declared by three, zero where there is none
    let a = new THREE.Mesh(G, mt); if (o.isInstancedMesh) { a = new THREE.InstancedMesh(G, mt, copies); a.instanceMatrix = o.instanceMatrix; }
    a.frustumCulled = false; a.matrixAutoUpdate = false; a.renderOrder = o.renderOrder; audit.add(a);
    const dyn = !g0.userData.parts && up(o, p => p.userData.dyn), /* dyn with named parts: a block of fixed scenery that its map shows and hides */ from = up(o, p => p.userData.originName), d = { o, a, m, look: looks.get(lk), base: total, k, copies, dyn, glass: m.transparent, twin: g0.userData.twin, pos: flat.attributes.position, ver: g0.index && g0.index.version }; draws.push(d); // glass: see-through or a decal; it hides nothing, but it can flicker
    let at = total; const part = (count, src, shape, obj) => { parts.push({ d, t0: at, t1: at + count, src, shape, obj }); at += count; };
    // userData.parts: the named shapes a map welded into this geometry, by vertices, in order
    const flatten = l => l.flatMap(p => p.parts ? flatten(p.parts) : [p]), cuts = (count, src, u, obj) => { const l = u.parts && flatten(u.parts); if (!l) return part(count, src, u.shape, obj);
      const at0 = (at - total) * 3, vtx = j => g0.index ? g0.index.getX(at0 + j) : at0 + j; let v0 = 1e9, j = 0, end; for (let i = 0; i < count * 3; i++) v0 = Math.min(v0, vtx(i)); end = v0;
      for (const p of l) { const from = j; end += p.n; while (j < count * 3 && vtx(j) < end) j += 3; if (j > from) part((j - from) / 3, src, p.shape || p.zone, obj || p.key); } if (j < count * 3) part(count - j / 3, src, undefined, obj); };
    if (o.userData.src) for (const [src, c, u] of o.userData.src) cuts(c / 3, src, u); else for (let j = 0; j < copies; j++) (copies > 1 ? (c, s, u, b) => part(c, s, u.shape, b) : cuts)(k, from ? from.userData.originName : '?', g0.userData, dyn && (copies > 1 ? dyn.parent.uuid + copies + ':' + j : (up(o, p => p.parent && !p.parent.userData.dyn && p.userData.dyn) || o).uuid)); // moving: one object per moving group, or per copy
    total += k * copies;
  });
  const T = new Float32Array(total * 9), body = new Int32Array(total).fill(-1), v = new V3(), m4 = new THREE.Matrix4();
  for (const d of draws) { d.o.updateWorldMatrix(true, false); for (let j = 0; j < d.copies; j++) { m4.copy(d.o.matrixWorld); if (d.o.isInstancedMesh) { const I = new THREE.Matrix4(); d.o.getMatrixAt(j, I); m4.multiply(I); }
    for (let i = 0; i < d.k * 3; i++) v.fromBufferAttribute(d.pos, i).applyMatrix4(m4).toArray(T, (d.base + j * d.k) * 9 + i * 3); } }

  // ---------- bodies: a part, cut into its separate pieces when the map merged many objects into it ----------
  const bodies = [], grow = (b, t) => { for (let c = 0; c < 9; c += 3) for (let a = 0; a < 3; a++) { const q = T[t * 9 + c + a]; if (q < b[a]) b[a] = q; if (q > b[a + 3]) b[a + 3] = q; } return b; }, empty = () => [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], size = b => Math.max(b[3] - b[0], b[5] - b[2]);
  const find = (U, i) => { while (U[i] !== i) i = U[i] = U[U[i]]; return i; }, seq = k => Int32Array.from({ length: k }, (_, i) => i);
  for (const p of parts) {
    const add = (box, tris) => { const id = bodies.length; bodies.push({ p, box, tris }); for (const t of tris) body[t] = id; }, all = seq(p.t1 - p.t0).map(i => i + p.t0), box = empty(); for (const t of all) grow(box, t);
    if (p.d.dyn || size(box) < 15) { add(box, all); continue; }
    const U = seq(all.length), seenAt = new Map(); // welded on 2 cm
    all.forEach((t, i) => { for (let c = 0; c < 9; c += 3) { const k = (Math.round(T[t * 9 + c] * 50 + 131072) * 262144 + Math.round(T[t * 9 + c + 2] * 50 + 131072)) * 65536 + Math.round(T[t * 9 + c + 1] * 50 + 32768), q = seenAt.get(k); if (q === undefined) seenAt.set(k, i); else U[find(U, i)] = find(U, q); } });
    const sets = new Map(); all.forEach((t, i) => { const r = find(U, i); (sets.get(r) || sets.set(r, []).get(r)).push(t); }); for (const l of sets.values()) add(l.reduce(grow, empty()), l);
  }
  // ---------- things: the bodies that stand in one another's footprint (a trunk and its crown, the zones of an assembly) count as one ----------
  const boxOf = i => bodies[i].box, wide = b => size(b.box) > WIDE, fixed = b => !b.p.d.dyn && !b.p.d.twin, U = seq(bodies.length), cells = new Map(), into = (M, k, x) => { const l = M.get(k); if (l) l.push(x); else M.set(k, [x]); }, key = (x, z) => Math.floor(x) * 65536 + Math.floor(z);
  { const same = new Map(); bodies.forEach((b, i) => { if (b.p.obj) { const q = same.get(b.p.obj); if (q === undefined) same.set(b.p.obj, i); else U[find(U, i)] = find(U, q); return; } if (wide(b)) return;
      for (let x = Math.floor(b.box[0] / 8); x <= b.box[3] / 8; x++) for (let z = Math.floor(b.box[2] / 8); z <= b.box[5] / 8; z++) into(cells, key(x, z), i); });
    for (const l of cells.values()) for (let a = 0; a < l.length; a++) for (let b = a + 1; b < l.length; b++) { const A = boxOf(l[a]), B = boxOf(l[b]), ox = Math.min(A[3], B[3]) - Math.max(A[0], B[0]), oz = Math.min(A[5], B[5]) - Math.max(A[2], B[2]); if (ox < 0 || oz < 0 || A[1] > B[4] + 0.1 || B[1] > A[4] + 0.1) continue;
      const area = q => Math.max(0.05, q[3] - q[0]) * Math.max(0.05, q[5] - q[2]), P = bodies[l[a]].p, Q = bodies[l[b]].p; if (Math.max(ox, 0.05) * Math.max(oz, 0.05) >= Math.min(area(A), area(B)) / 2 && (P.shape && P.shape === Q.shape || Math.max(size(A), size(B)) < 10)) U[find(U, l[a])] = find(U, l[b]); } }
  const things = new Map(); bodies.forEach((b, i) => { const r = b.id = find(U, i); if (!things.has(r)) things.set(r, { id: r, list: [], box: empty(), px: 0, at: 0, footPx: 0, footAt: 0 }); const t = things.get(r); t.list.push(b); for (let a = 0; a < 3; a++) { t.box[a] = Math.min(t.box[a], b.box[a]); t.box[a + 3] = Math.max(t.box[a + 3], b.box[a + 3]); } });
  const label = b => (b.p.shape || '') + ' ' + b.p.src, nameOf = t => label(t.list.reduce((a, b) => b.tris.length > a.tris.length || !a.p.shape && b.p.shape ? b : a));

  // ---------- the views ----------
  const target = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), bits = Math.ceil(Math.log2(looks.size + 1)), clear = new THREE.Color(), was = R.getClearColor(new THREE.Color()).clone(), wasA = R.getClearAlpha();
  const shot = (glass, bit, v0) => { for (const d of draws) { const m = d.a.material, on = bit >= 0 && (d.look >> bit & 1) !== v0; d.a.visible = d.shown && (glass || !d.glass); m.polygonOffset = d.m.polygonOffset || !!on; m.polygonOffsetFactor = d.m.polygonOffset ? d.m.polygonOffsetFactor : 0; m.polygonOffsetUnits = (d.m.polygonOffset ? d.m.polygonOffsetUnits : 0) - (on ? 4 : 0); }
    R.setRenderTarget(target); R.setClearColor(clear, 0); R.clear(); R.render(audit, g.cam); const px = new Float32Array(W * H * 4); R.readRenderTargetPixels(target, 0, 0, W, H, px); R.setRenderTarget(null); return px; };
  const na = new V3(), nb = new V3(), e1 = new V3(), e2 = new V3(), normal = (t, o) => { const q = t * 9; e1.set(T[q + 3] - T[q], T[q + 4] - T[q + 1], T[q + 5] - T[q + 2]); e2.set(T[q + 6] - T[q], T[q + 7] - T[q + 1], T[q + 8] - T[q + 2]); return o.crossVectors(e1, e2).normalize(); };
  // some maps fold their light copies away by their index (volcan): read again when it changes
  const fresh = d => { const g0 = d.o.geometry, I = g0.index; if (!I || !d.shown || d.ver === I.version) return; d.ver = I.version; const A = g0.attributes.position, P = d.pos; for (let j = 0; j < P.count; j++) P.setXYZ(j, A.getX(I.getX(j)), A.getY(I.getX(j)), A.getZ(I.getX(j))); P.needsUpdate = true; };
  const sectors = Array.from({ length: 20 }, () => [0, 1].map(() => ({ plain: 0, bare: 0, near: 0, mid: 0, far: 0 }))), flick = new Map();
  for (let q = 0; q < VIEWS; q++) {
    const i = Math.round((q + 0.5) * n / VIEWS) % n, sec = sectors[Math.floor(q * 20 / VIEWS)]; __plan.va(i); const cam = g.cam; cam.updateMatrixWorld();
    g.scene.onBeforeRender(R, g.scene, cam, null); for (const d of draws) { d.shown = (d.o.layers.mask & 13) > 0 && !up(d.o, p => !p.visible); if (d.dyn) d.o.updateWorldMatrix(true, false); d.a.matrixWorld.copy(d.o.matrixWorld); fresh(d); d.a.material.uniforms.far.value = d.m.fog === false ? 1e9 : g.scene.fog.far; }
    const px = shot(false), f = cam.getWorldDirection(v.clone()); f.y = 0; f.normalize(); const level = Math.round((v.copy(cam.position).addScaledVector(f, 1000).project(cam).y + 1) / 2 * H), seen = new Map(), cnt = [0, 0], plain = [0, 0];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = (y * W + x) * 4, t = Math.round(px[o]), h = x < W / 2 ? 0 : 1; if (!t) { cnt[h]++; if (y < level) plain[h]++; continue; }
      const b = bodies[body[t]], X = px[o + 1], Z = px[o + 3], D = Math.hypot(X - cam.position.x, Z - cam.position.z); let ground = false;
      if (!b.p.d.dyn && wide(b)) { ground = Math.abs(normal(t, na).y) > 0.7; if (ground) { const j = near(X, Z), s = S[j]; if (Math.hypot(X - s.x, Z - s.z) < s.a + 0.3 && Math.abs(px[o + 2] - s.y) < 1) continue; } }
      cnt[h]++; if (ground) { plain[h]++; continue; } if (/^moteur game/.test(b.p.src)) continue;
      const k = b.id * 2 + h, e = seen.get(k); if (e) { e[0]++; if (D < e[1]) e[1] = D; } else seen.set(k, [1, D]); }
    const tot = new Map(); for (const [k, [c, D]] of seen) { const h = k & 1, id = k >> 1; if (c >= SEEN) sec[h][D < 40 ? 'near' : D < 150 ? 'mid' : 'far'] += 20 / VIEWS; tot.set(id, (tot.get(id) || 0) + c); } for (const [id, c] of tot) { const t = things.get(id); if (c > t.px) { t.px = c; t.at = i; } if (c <= t.footPx) continue; // the view that shows it best, and the best of those where nothing stands in front of its foot
      const b = t.box, p = v.set((b[0] + b[3]) / 2, b[1] + 0.05, (b[2] + b[5]) / 2), D = Math.hypot(p.x - cam.position.x, p.z - cam.position.z); p.project(cam); const fx = Math.round((p.x + 1) / 2 * W), fy = Math.round((p.y + 1) / 2 * H); if (p.z > 1 || fx < 0 || fx >= W || fy < 0 || fy >= H) continue;
      const o = (fy * W + fx) * 4, u = Math.round(px[o]); if (u && bodies[body[u]].id !== id && Math.hypot(px[o + 1] - cam.position.x, px[o + 3] - cam.position.z) < D - Math.max(1, b[3] - b[0], b[5] - b[2])) continue; t.footPx = c; t.footAt = i; }
    for (const h of [0, 1]) { sec[h].plain += plain[h] / cnt[h] * 2000 / VIEWS; let bare = 0; for (let x = h * W / 2; x < (h + 1) * W / 2; x++) { let any = 0; for (let y = level + 1; y < level + 8 && y < H; y++) if (px[(y * W + x) * 4]) { any = 1; break; } if (!any) bare++; } sec[h].bare += bare / (W / 2) * 2000 / VIEWS; }
    // the same picture, half of the materials pulled towards the eye by a few steps of the depth buffer: where a face takes over the pixel of another in its plane, both ways, the two are mixed on screen and flicker
    const all = shot(true), pairs = new Map(); for (let bit = 0; bit < bits * 2; bit++) { const alt = shot(true, bit >> 1, bit & 1);
      for (let o = 0; o < alt.length; o += 4) { const a = Math.round(all[o]), b = Math.round(alt[o]); if (a === b || !a || !b) continue; const A = bodies[body[a]], B = bodies[body[b]], P = A.p.d, Q = B.p.d; if (P.look === Q.look || !P.m.depthWrite && !Q.m.depthWrite || P.dyn || Q.dyn || P.twin || Q.twin || Math.abs(normal(a, na).dot(normal(b, nb))) < 0.9995) continue;
        const k = [label(A), label(B)].sort().join('  /  ') + '|' + Math.min(P.look, Q.look) + ',' + Math.max(P.look, Q.look), e = pairs.get(k) || pairs.set(k, { won: [new Set(), new Set()], X: all[o + 1], Y: all[o + 2], Z: all[o + 3], D: Math.hypot(all[o + 1] - cam.position.x, all[o + 3] - cam.position.z) }).get(k); e.won[+(P.look < Q.look)].add(o); } }
    for (const [two, { won: [a, b], ...e }] of pairs) { const k = two.split('|')[0], c = a.size + b.size, w = flick.get(k); if (c >= MIXED && Math.min(a.size, b.size) > c / 20 && (!w || c > w.c)) flick.set(k, { ...e, c, at: i }); }
  }
  R.setClearColor(was, wasA);

  // ---------- on the road ----------
  const clip = (t, planes) => { let P = [0, 3, 6].map(c => [T[t * 9 + c], T[t * 9 + c + 1], T[t * 9 + c + 2]]); // what is left of a triangle inside planes [a, b, c, d]: ax + by + cz <= d
    for (const [a, b, c, d] of planes) { const Q = [], D = P.map(p => a * p[0] + b * p[1] + c * p[2] - d); for (let i = 0; i < P.length; i++) { const j = (i + 1) % P.length; if (D[i] <= 0) Q.push(P[i]); if (D[i] < 0 && D[j] > 0 || D[i] > 0 && D[j] < 0) { const f = D[i] / (D[i] - D[j]); Q.push(P[i].map((q, m) => q + (P[j][m] - q) * f)); } } P = Q; if (P.length < 3) return null; } return P; };
  const roads = new Map(), step = g.T.len / n / 2 + 0.05, prisms = S.map((s, i) => { const r = Math.max(roadEdge(s, 1), roadEdge(s, -1)); for (let x = Math.floor((s.x - r) / 8); x <= (s.x + r) / 8; x++) for (let z = Math.floor((s.z - r) / 8); z <= (s.z + r) / 8; z++) into(roads, key(x, z), i);
    const p = S[(i + n - 1) % n], q = S[(i + 1) % n], L = Math.hypot(q.x - p.x, q.z - p.z), sl = L < 10 ? (q.y - p.y) / L : 0, at = d => dent ? dent(s.x - s.tz * d, s.z + s.tx * d) : 0, y = s.y + at(0), lip = Math.abs(p.y + q.y - 2 * s.y) > 0.25 || Math.abs(at(r) - at(0)) + Math.abs(at(-r) - at(0)) > 0.3, // the lip of a jump, the wall of a crater: no flat road to measure from
      nx = -s.tz, nz = s.tx, c = nx * s.x + nz * s.z, u = s.tx * s.x + s.tz * s.z, lim = d => s.rc ? s.pl : roadEdge(s, d) - EDGE; // shortcut: nothing is measured on the wall of a half-pipe
    return { y, lip, planes: [[0, -1, 0, 0], [0, 1, 0, 0]].map(([, b]) => [-b * sl * s.tx, b, -b * sl * s.tz, b * (y - sl * u) + (b > 0 ? CAR[1] : -CAR[0])]).concat([[nx, 0, nz, c + lim(1)], [-nx, 0, -nz, lim(-1) - c], [s.tx, 0, s.tz, u + step], [-s.tx, 0, -s.tz, step - u]]) }; });
  const onRoad = [], pieces = g.scenery.pieces, inside = (b, B) => b[0] < B[3] && b[3] > B[0] && b[1] < B[4] && b[4] > B[1] && b[2] < B[5] && b[5] > B[2];
  for (const b of bodies) { if (!fixed(b) || b.p.d.glass || /^moteur/.test(b.p.src)) continue; const hit = new Map();
    for (const t of b.tris) { const q = grow(empty(), t), c = new Set(); for (let x = Math.floor(q[0] / 8); x <= q[3] / 8; x++) for (let z = Math.floor(q[2] / 8); z <= q[5] / 8; z++) for (const i of roads.get(key(x, z)) || []) c.add(i);
      for (const i of c) { if (prisms[i].lip || q[1] > prisms[i].y + 4 || q[4] < prisms[i].y - 3) continue; const P = clip(t, prisms[i].planes); if (!P) continue; for (const p of P) { const d = lateral(i, p[0], p[2]), e = hit.get(i) || hit.set(i, [d, d, p[1] - prisms[i].y, p[1] - prisms[i].y]).get(i); e[0] = Math.min(e[0], d); e[1] = Math.max(e[1], d); e[2] = Math.min(e[2], p[1] - prisms[i].y); e[3] = Math.max(e[3], p[1] - prisms[i].y); } } }
    if (!hit.size) continue; const [i, e] = [...hit].sort((a, c) => c[1][1] - c[1][0] - a[1][1] + a[1][0])[0], X = (b.box[0] + b.box[3]) / 2, Z = (b.box[2] + b.box[5]) / 2;
    // by design on the road: what has a solid box in M.obst, and what breaks when struck, as long as it stays by the wall
    if (obst && [...hit.keys()].some(j => obst[j].some(o => Math.hypot(o.x - X, o.z - Z) < o.r + 1)) || Math.min(Math.abs(e[0]), Math.abs(e[1])) > roadEdge(S[i], e[0]) - 2.5 && pieces.some(p => Math.hypot(p.x - X, p.z - Z) < 12 && inside(p.box, b.box))) continue;
    onRoad.push({ at: i, k: label(b), side: side(e[0] + e[1]), what: `from ${e[0].toFixed(1)} to ${e[1].toFixed(1)} m of the axis, ${e[2].toFixed(1)} to ${e[3].toFixed(1)} m high` }); }

  // ---------- feet ----------
  const bed = b => !b.p.d.twin && (b.p.d.glass ? size(b.box) > 8 : wide(b) && (!b.p.d.dyn || b.box[4] - b.box[1] < 2)); // what things stand on: ground, relief, water
  const LEVEL = [4, 32, 512], grids = LEVEL.map(() => new Map()), one = empty();
  for (const b of bodies) if (bed(b) || !b.p.d.twin && !b.p.d.glass) for (const t of b.tris) { one.fill(1e9, 0, 3).fill(-1e9, 3); grow(one, t); const w = size(one), l = w < 8 ? 0 : w < 64 ? 1 : 2, c = LEVEL[l]; for (let x = Math.floor(one[0] / c); x <= one[3] / c; x++) for (let z = Math.floor(one[2] / c); z <= one[5] / c; z++) into(grids[l], key(x, z), t); }
  const around = function* (b) { for (let l = 0; l < 3; l++) { const c = LEVEL[l]; for (let x = Math.floor(b[0] / c); x <= b[3] / c; x++) for (let z = Math.floor(b[2] / c); z <= b[5] / c; z++) yield* grids[l].get(key(x, z)) || []; } };
  const boxPlanes = b => [[1, 0, 0, b[3]], [-1, 0, 0, -b[0]], [0, 1, 0, b[4]], [0, -1, 0, -b[1]], [0, 0, 1, b[5]], [0, 0, -1, -b[2]]], X0 = 0.25;
  const surfaces = (x, z, own) => { const Y = []; for (const t of around([x, 0, z, x, 0, z])) { if (bodies[body[t]].id === own) continue; const q = t * 9, ax = T[q], az = T[q + 2], bx = T[q + 3] - ax, bz = T[q + 5] - az, cx = T[q + 6] - ax, cz = T[q + 8] - az, D = bx * cz - bz * cx; if (Math.abs(D) < 1e-6) continue; const u = ((x - ax) * cz - (z - az) * cx) / D, w = ((z - az) * bx - (x - ax) * bz) / D; if (u < 0 || w < 0 || u + w > 1) continue; Y.push([T[q + 1] + u * (T[q + 4] - T[q + 1]) + w * (T[q + 7] - T[q + 1]), t]); } return Y; };
  const held = new Map(), on = new Map(), hold = [], judged = [...things.values()].filter(t => t.px >= SEEN && fixed(t.list[0]) && !t.list.some(b => wide(b) || b.p.d.glass)), wait = [...judged], queued = new Set(judged);
  while (wait.length) { const t = wait.pop(), [x0, y0, z0, x1, y1, z1] = t.box, rests = new Set(); let ground = surfaces((x0 + x1) / 2, (z0 + z1) / 2, t.id).some(q => q[0] > y0 - LOOSE && q[0] < y1 && bed(bodies[body[q[1]]]));
    for (const [lo, hi] of [[y0 - LOOSE, y0 + (y1 - y0) / 3], [y1 - (y1 - y0) / 20, y1 + X0]]) { if (ground) break; const B = [x0 - X0, lo, z0 - X0, x1 + X0, hi, z1 + X0], pl = boxPlanes(B); for (const u of around(B)) { const b = bodies[body[u]]; if (b.id === t.id || rests.has(b.id)) continue; one.fill(1e9, 0, 3).fill(-1e9, 3); if (!inside(grow(one, u), B) || !clip(u, pl)) continue; if (bed(b)) { ground = true; break; } rests.add(b.id); } }
    if (ground) hold.push(t.id); else for (const r of rests) { into(held, r, t.id); into(on, t.id, r); const o = things.get(r); if (!queued.has(o)) { queued.add(o); wait.push(o); } } }
  const ok = new Set(hold); while (hold.length) for (const r of held.get(hold.pop()) || []) if (!ok.has(r)) { ok.add(r); hold.push(r); }
  // what hangs in the air together is one defect, that of its lowest piece; more than 15 m of it is a structure whose own foot is out of sight, and what is fixed to it is fine
  const adrift = t => { const box = [...t.box], all = new Set([t.id]), todo = [t.id]; while (todo.length) { const k = todo.pop(); for (const r of [...held.get(k) || [], ...on.get(k) || []]) if (!ok.has(r) && !all.has(r)) { all.add(r); todo.push(r); const b = things.get(r).box; if (b[1] < t.box[1] || b[1] === t.box[1] && r < t.id) return false; for (let a = 0; a < 3; a++) { box[a] = Math.min(box[a], b[a]); box[a + 3] = Math.max(box[a + 3], b[a + 3]); } if (size(box) > 15) return false; } } return true; };
  const floats = [], sunk = [];
  for (const t of judged) { const [x0, y0, z0, x1, y1, z1] = t.box, x = (x0 + x1) / 2, z = (z0 + z1) / 2, i = near(x, z), d = lateral(i, x, z), where = { at: t.at, side: side(d), k: nameOf(t) };
    if (!ok.has(t.id)) { const Y = surfaces(x, z, t.id).filter(q => q[0] < y0 || q[0] < y1 && bed(bodies[body[q[1]]])).map(q => q[0]), gap = Y.length ? y0 - Math.max(...Y) : 0; if (gap > LOOSE && Math.abs(d) < REACH) { if (t.footPx >= SEEN && adrift(t)) floats.push({ ...where, at: t.footAt, what: `foot ${gap.toFixed(1)} m above what is under it` }); continue; } }
    const D = [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => { const Y = surfaces(x + a * (x1 - x0) / 4, z + b * (z1 - z0) / 4, t.id).filter(q => q[0] < y1 && q[0] > y0 && bed(bodies[body[q[1]]]) && Math.abs(normal(q[1], na).y) > 0.5).map(q => q[0]); return Y.length ? Math.max(...Y) - y0 : 0; }).sort((a, b) => a - b); const tris = t.list.flatMap(b => [...b.tris]), low = tris.filter(u => (T[u * 9 + 1] + T[u * 9 + 4] + T[u * 9 + 7]) / 3 < y0 + D[2]).length; // by triangles: a foot drawn long for the slopes has few
    sunk.push({ ...where, box: t.box, deep: D[2], part: low / tris.length, what: `${D[2].toFixed(1)} m of its ${(y1 - y0).toFixed(1)} under the ground` }); }
  // buried by more than half, when its like are not: rocks, terraces and the posts of a bridge are all laid that way on purpose, and a plant shows no foot (by its material near the road, else by its name, as in damage-scenery.js)
  const like = new Map(); for (const q of sunk) into(like, q.k.split(' ')[0], q.part); for (const l of like.values()) l.sort((a, b) => a - b);
  const buried = sunk.filter(q => { const k = q.k.split(' ')[0], l = like.get(k); return q.part > 0.5 && q.deep > LOOSE && size(q.box) < 10 && !/^(|boxMesh|blk)$|grass|bush|buisson|rock|roch|boulder/i.test(k) && l.length > 3 && q.part > l[l.length >> 1] + 0.4 && !pieces.some(p => p.mat === 'plants' && Math.hypot(p.x - (q.box[0] + q.box[3]) / 2, p.z - (q.box[2] + q.box[5]) / 2) < 1); });
  return { sectors, flick: [...flick].map(([k, { X, Z, ...e }]) => ({ k, ...e, side: side(lateral(near(X, Z), X, Z)) })), onRoad, floats, buried };
};

// The four maps the author likes, measured by this tool: a lap's mean and its worst side of a shot, and the limit beyond which a side is emptier than nine tenths of theirs.
const KEYS = ['plain', 'bare', 'near', 'mid', 'far', 'all'], EMPTY = { plain: 34, bare: 68, all: 10 }, LIKED = { chapada: ['16/29', '1/5', '16/3', '21/0', '6/0', '44/4'], volcan: ['27/41', '27/90', '7/3', '6/2', '2/0', '15/6'], london: ['11/19', '0/3', '11/5', '10/2', '3/0', '24/12'], egee: ['22/38', '40/100', '6/2', '6/1', '1/0', '13/3'] };

(async () => {
  const map = process.argv[2], check = process.argv.includes('--check'); if (!ids.includes(map)) { console.log('usage: node tools/audit.js <map> [--check]\nmaps: ' + ids.join(', ')); process.exit(2); }
  const { evalExpr, closes, opens, errors } = await connect(fs.readFileSync(path.join(__dirname, 'origins.js'), 'utf8'));
  try {
    await opens(map); const r = await evalExpr(`(${inPage})(${check})`, 600000);
    for (const [title, l] of [['ON THE ROAD, at the height of a car', r.onRoad], ['FOOT ABOVE THE GROUND', r.floats], ['BURIED by more than half, unlike the others of its kind', r.buried], ['TWO MATERIALS IN ONE PLANE, they flicker', r.flick.sort((a, b) => b.c - a.c).map(q => ({ ...q, what: `${q.c} pixels at ${Math.round(q.D)} m` }))]]) {
      const by = new Map(); for (const q of l) (by.get(q.k) || by.set(q.k, []).get(q.k)).push(q); console.log('\n' + title + ': ' + (l.length || 'none'));
      for (const [k, q] of by) console.log('  @' + String(q[0].at).padEnd(5), q[0].side.padEnd(5), k.trim() + ': ' + q[0].what + (q.length > 1 ? '; ' + (q.length - 1) + ' more: ' + q.slice(1, 7).map(x => '@' + x.at + ' ' + x.side).join(', ') : '')); }
    const sides = r.sectors.flat(); for (const q of sides) q.all = q.near + q.mid + q.far; const cell = q => KEYS.map(k => (Math.round(q[k]) + (k in EMPTY && (k === 'all' ? q[k] < EMPTY[k] : q[k] > EMPTY[k]) ? '*' : ' ')).padStart(6)).join('');
    console.log('\nVIEW, by shot and half of the picture: % of plain ground outside the road, % of the horizon with nothing on it, objects near (40 m), at mid distance (150 m), far, in all; * = emptier than nine tenths of the maps below\nshot  left' + ' '.repeat(28) + 'right\n      ' + KEYS.map(k => k.padStart(5) + ' ').join('') + '  ' + KEYS.map(k => k.padStart(5) + ' ').join(''));
    r.sectors.forEach(([a, b], i) => console.log(String(i + 1).padStart(4) + '  ' + cell(a) + '  ' + cell(b)));
    const sum = KEYS.map(k => { const v = sides.map(q => q[k]); return Math.round(v.reduce((a, b) => a + b) / 40) + '/' + Math.round(k === 'plain' || k === 'bare' ? Math.max(...v) : Math.min(...v)); });
    console.log('\nmean of the lap / worst side'.padEnd(30) + KEYS.map(k => k.padStart(8)).join('')); for (const [k, l] of [[map, sum], ...Object.entries(LIKED)]) console.log(k.padEnd(29) + l.map(x => x.padStart(8)).join(''));
    if (errors.length) console.log('page errors: ' + [...new Set(errors)].slice(0, 5).join(' | '));
    if (check) { const miss = [['onRoad', 'plantedPost'], ['floats', 'plantedFloat'], ['buried', 'plantedPost'], ['flick', 'plantedFace']].filter(([l, k]) => !r[l].some(q => q.k.startsWith(k))); console.log(miss.length ? 'FAIL: planted defects not found: ' + miss.join(' ') : 'OK: the planted defects are all found'); await closes(+!!miss.length); }
    await closes(0);
  } catch (e) { console.log('FAIL: ' + e.message.split('\n').slice(0, 3).join(' ') + (errors.length ? ' | ' + errors[0] : '')); await closes(1); }
})();
