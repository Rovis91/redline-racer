// The woods and the rock of "barrage": firs, larches and birches in three distances, undergrowth, rock cuts and their netting, drowned trees, distant ranges. Called by scenery-barrage.js.
(function () {
  const B = window.BARRAGE, hz = v => { const s = Math.sin(v * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
  Object.assign(B, {
    hz,
    // the two materials every sculpted or built-in-code shape of the map shares: the colours are in the vertices
    skins: h => ({ solid: Object.assign(h.mat('grainGES', { vertexColors: true }), { name: 'solid' }), nature: Object.assign(h.mat('dabGES', { vertexColors: true, side: h.THREE.DoubleSide }), { name: 'nature' }) }),
    // the plain materials (paint, sheet metal, cast concrete...) of the box-built parts under `root` pass into the vertices: their mean colour, and SK.solid for all; hues: material → mean colour of its texture
    flatten(h, SK, root, plain, hues, gain = 1) { const { THREE } = h, done = new Map(), mean = m => { if (hues.has(m)) return hues.get(m); const c = new THREE.Color(1, 1, 1), im = m.map && m.map.image; if (im && im.getContext) { const d = im.getContext('2d').getImageData(0, 0, im.width, im.height).data; let r = 0, g = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } const n = d.length / 4 * 255 * 0.94; c.setRGB(r / n, g / n, b / n); } c.multiply(m.color); hues.set(m, c); return c; };
      root.traverse(o => { if (!o.isMesh || !plain.has(o.material) || o.userData.keep) return; const k = o.geometry.uuid + o.material.uuid; let g = done.get(k); if (!g) { g = o.geometry.clone(); const c = mean(o.material), n = g.attributes.position.count, old = g.attributes.color, A = new Float32Array(n * 3); for (let i = 0; i < n; i++) { A[i * 3] = gain * c.r * (old ? old.getX(i) : 1); A[i * 3 + 1] = gain * c.g * (old ? old.getY(i) : 1); A[i * 3 + 2] = gain * c.b * (old ? old.getZ(i) : 1); } g.setAttribute('color', new THREE.BufferAttribute(A, 3)); done.set(k, g); } o.geometry = g; o.material = SK.solid; }); },
    // L: [[x, y, z, ry, sx, sy, sz], ...]; one plain mesh per object, so that the engine merges them by 500 m patches and culls what is off screen; dark = 0: too far for its shadow to be seen
    put: (h, geo, mat, L, dark = 1) => { for (const [x, y, z, r = 0, a = 1, b = a, c = a] of L) { const m = new h.THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = r; m.scale.set(a, b, c); m.receiveShadow = h.TH.sun[1] > 0.6; m.castShadow = m.receiveShadow && !!dark; h.scene.add(m); } },
    // cables that never break into dashes: each span is a ribbon turned to the camera, r m thick but never thinner than two lines of the picture. P = [x, y, z, x, y, z, ...] pairs of points
    WIRES: [], wires: (P, r = 0.05) => { for (let k = 0; k < P.length; k += 6) B.WIRES.push([P.slice(k, k + 3), P.slice(k + 3, k + 6), r]); },
    stringUp: (h, col = 0x2e3230) => { const L = B.WIRES.splice(0), { THREE } = h, n = L.length, R = new Float32Array(n * 4), A = new Float32Array(n * 12), E = new Float32Array(n * 12), D = new Float32Array(n * 4), I = [];
      for (let k = 0; k < n; k++) { const [a, b, r] = L[k]; for (let q = 0; q < 4; q++) { R[k * 4 + q] = r; A.set(q < 2 ? a : b, (k * 4 + q) * 3); E.set(q < 2 ? b : a, (k * 4 + q) * 3); D[k * 4 + q] = (q & 1 ? 1 : -1) * (q < 2 ? 1 : -1); } I.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4 + 1, k * 4 + 3, k * 4 + 2); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(A, 3)); g.setAttribute('other', new THREE.BufferAttribute(E, 3)); g.setAttribute('edge', new THREE.BufferAttribute(D, 1)); g.setAttribute('aR', new THREE.BufferAttribute(R, 1)); g.setIndex(I);
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ fog: true, side: THREE.DoubleSide, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uC: { value: new THREE.Color(col) } },
        vertexShader: `attribute vec3 other; attribute float edge, aR;
          #include <fog_pars_vertex>
          void main() { vec4 mvPosition = modelViewMatrix * vec4(position, 1.), o = modelViewMatrix * vec4(other, 1.); vec3 a = mvPosition.xyz, b = o.xyz;
            if (a.z > -.3 && b.z < -.3) a = mix(a, b, (a.z + .3) / (a.z - b.z)); if (b.z > -.3 && a.z < -.3) b = mix(b, a, (b.z + .3) / (b.z - a.z));
            vec4 p = projectionMatrix * vec4(a, 1.), q = projectionMatrix * vec4(b, 1.); float k = projectionMatrix[1][1] / projectionMatrix[0][0];
            vec2 d = (q.xy / q.w - p.xy / p.w) * vec2(k, 1.); d = length(d) > 1e-6 ? normalize(d) : vec2(1., 0.);
            p.xy += vec2(-d.y / k, d.x) * edge * max(aR * projectionMatrix[1][1] / p.w, .0037) * p.w; gl_Position = p; mvPosition.xyz = a;
            #include <fog_vertex>
          }`,
        fragmentShader: `uniform vec3 uC;
          #include <common>
          #include <fog_pars_fragment>
          void main() { gl_FragColor = vec4(uC, 1.);
            #include <fog_fragment>
          }` })); m.frustumCulled = false; h.scene.add(m); return m; },

    // ---------- rock cuts: where the slope rises steeply beside the road, split ledges stand in front of it; netting over some. Returns a test: is (x, z) on a rock face? ----------
    rockCuts(h, c) { const { S, N } = h, L = [[], [], []], nets = [], held = []; let gap = 0;
      for (let i = 0; i < N; i += 1) for (const sd of [-1, 1]) { if (sd < 0) gap = Math.max(0, gap - 1); const s = S[i], w = roadEdge(s, sd), o = w + 7.6; if (i % 6 || !c.forest(i)) continue; const [x, z] = c.edgePt(s, sd, o), [fx, fz] = c.edgePt(s, sd, w + 16), rise = c.hAt(fx, fz) - s.y; if (rise < 2.8 || c.clear(x, z) < 6.4 || c.taken(x, z)) continue;
        const run = Math.floor(i / 48); if (hz(run * 2 + (sd > 0)) < 0.34) continue; // stretches of rock, stretches of wood
        const v = hz(i + sd) < 0.5 ? 0 : 1, r = h.across(s) + (sd > 0 ? 0 : Math.PI), k = Math.min(1.15, (rise + 2) / 9.5) * (0.85 + hz(i * 1.7 + sd) * 0.35); L[v].push([x, s.y - 0.5, z, r, 1, k, 1.02]); held.push([x, z]); if (hz(run * 5 + sd) < 0.4) nets.push([x, s.y - 0.5, z, r, 1, k, 1]); }
      for (let gx = c.box[0]; gx < c.box[2]; gx += 19) for (let gz = c.box[1]; gz < c.box[3]; gz += 19) { const q = hz(gx * 0.7 + gz * 1.3), x = gx + q * 9, z = gz + hz(gx + gz * 3) * 9, d = c.dAt(x, z); if (c.clear(x, z) < 17 || d > 190) continue; const dx = (c.hAt(x + 6, z) - c.hAt(x - 6, z)) / 12, dz = (c.hAt(x, z + 6) - c.hAt(x, z - 6)) / 12, sl = Math.hypot(dx, dz); if (sl < 0.52 || hz(Math.floor(gx / 45) * 3 + Math.floor(gz / 45) * 7) < (sl > 1 && d < 110 ? 0.1 : 0.38) || c.taken(x, z) || !c.cliff(x, z)) continue; // outcrops on the steep slopes, by groups
        const k = 1.1 + q * 0.9, v = d > 42 ? 2 : q < 0.5 ? 0 : 1; L[v].push([x, c.hAt(x, z) - 2.6 * k, z, Math.atan2(-dz, dx), k, k * (0.8 + hz(gx * 5 + gz) * 0.6), k * 1.2]); held.push([x + dx / sl * 4, z + dz / sl * 4]); }
      L.forEach((l, v) => B.put(h, h.geo('ledgeGES', v), c.SK.nature, l, v < 2));
      { const { THREE } = h, g = new THREE.PlaneGeometry(12.2, 9.6, 1, 1); g.rotateY(-Math.PI / 2); g.translate(-1.6, 5, 0); const p = g.attributes.position, uv = g.attributes.uv; for (let k = 0; k < 4; k++) { if (p.getY(k) > 5) p.setX(k, 1.7); uv.setXY(k, uv.getX(k) * 6, uv.getY(k) * 5); } B.put(h, g, h.mat('netting', { alphaTest: 0.4, side: THREE.DoubleSide }), nets); } // the net hangs from the top of the cut, a little in front of the rock
      return { onRock: (x, z) => held.some(([a, b]) => (a - x) ** 2 + (b - z) ** 2 < 72), n: held.length }; },

    // ---------- trees: T = [[x, y, z, rotation, scale, kind], ...] (foot of the trunk); full model near the road, light one behind, ten triangles far off ----------
    trees(h, SK, T, dAt) { const bins = new Map(); for (const t of T) { const d = dAt(t[0], t[2]), birch = t[5].startsWith('birch'); if (d > 150 && hz(t[0] + t[2]) < 0.6) continue; const far = d < (birch ? 14 : 16.5) ? 0 : d < 68 || birch ? 1 : 2, k = t[5] + '|' + far; (bins.get(k) || bins.set(k, []).get(k)).push(t); }
      for (const [k, L] of bins) { const [kind, far] = k.split('|'), geo = h.geo('treeGES', kind, +far), l = L.map(([x, y, z, r, s]) => [x, y, z, r, s * (0.9 + 0.2 * hz(x + z)), s, s * (0.9 + 0.2 * hz(x - z))]); if (far < 2 && !kind.startsWith('birch')) geo.userData.far = h.geo('treeGES', kind, 2); if (geo.attributes.position.count * l.length > 100000) PLACERS.inst(h, geo, SK.nature, l).castShadow = far < 2; else B.put(h, geo, SK.nature, l, far < 2); } },

    // undergrowth along the road through the woods: bushes, stumps, boulders, at 3.4 to 8 m from the edge
    undergrowth(h, c) { const { S, N } = h, bush = [[], [], []], stump = [], rock = [[], [], []];
      for (let i = 0; i < N; i += 2) { if (!c.forest(i)) continue; for (const sd of [-1, 1]) { const q = hz(i * 3 + sd), s = S[i], [x, z] = c.edgePt(s, sd, roadEdge(s, sd) + 3.6 + hz(i + sd * 7) * 5); if (q > 0.5 || c.clear(x, z) < 3 || c.taken(x, z)) continue; const y = c.hAt(x, z), k = hz(i * 1.3 + sd * 2), r = k * 6;
        if (q < 0.4) bush[i % 3].push([x, y - 0.1, z, r, 0.9 + k * 0.9, 0.7 + k * 0.8, 0.9 + k * 0.7]); else if (q < 0.46) stump.push([x, y, z, r, 0.8 + k * 0.5]); else rock[i % 3].push([x, y, z, r, 1.2 + k * 2, 0.7 + k * 1.4, 1.1 + k * 1.6]); } }
      bush.forEach((l, k) => B.put(h, h.geo('bushGES', [0x5a7040, 0x6e7e44, 0x486038][k]), c.SK.nature, l)); B.put(h, h.geo('stumpGES'), c.SK.nature, stump); rock.forEach((l, k) => B.put(h, h.geo('rockSplitGES', k), c.SK.nature, l)); },

    // ---------- the distance: three ranges of faceted peaks outside the fog, paler and paler; the light side and the shaded side of each ridge, the snow following the facets (nothing beyond 2 350 m from the road: the sky is at 2 500 m) ----------
    ranges(h) { const { THREE } = h, P3 = [], C3 = [], fog = new THREE.Color(h.TH.fog), white = new THREE.Color(0xeef2f4), cx = 0, cz = 450;
      for (const [R, col, h0, h1, snow, n, veil, seed] of [[1380, 0x5f7470, 190, 330, 1e9, 26, 0.42, 1], [1520, 0x7c909a, 310, 500, 400, 20, 0.56, 2], [1660, 0x93a5b0, 430, 660, 450, 16, 0.7, 3]]) {
        const rock = new THREE.Color(col).lerp(fog, veil), sn = white.clone().lerp(fog, 0.25 + veil * 0.6), at = (a, y, r = R) => [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r], st = Math.PI * 2 / n, U = k => (k + n) % n;
        const peak = k => { const q = hz(U(k) * 3.1 + seed); return [(k + (hz(U(k) + seed * 9) - 0.5) * 0.5) * st, h0 + (h1 - h0) * (0.35 + 0.65 * q * (U(k) & 1 ? 0.75 : 1))]; }, pass = k => [(k + 0.5 + (hz(U(k) + seed * 5) - 0.5) * 0.4) * st, h0 * (0.86 + 0.3 * hz(U(k) * 7 + seed))];
        const tri = (a, b, c, light) => { for (const v of [a, b, c]) { P3.push(...v); const isSnow = (a[1] + b[1] + c[1]) / 3 > snow, q = (isSnow ? sn : rock); C3.push(q.r * light, q.g * light, q.b * light); } };
        for (let k = 0; k < n; k++) { const [pa, py] = peak(k), [la, ly] = pass(k - 1), [ra, ry] = pass(k), top = at(pa, py), foot = -80, sp = hz(k + seed * 13); // each peak: two flanks, cut by a spur that comes down from the summit; three heights of facets on each flank
          for (const [ea, ey, L] of [[la, ly, 0.86], [ra, ry, 1.08]]) { const m = f => { const j = (hz(k * 5 + f * 11 + ea) - 0.5); return at(pa + (ea - pa) * f + j * st * 0.1, py + (ey - py) * f + j * (py - ey) * 0.22); }, s1 = at(pa + (ea - pa) * 0.1 * sp, py - (py - h0 * 0.4) * 0.3), s2 = at(pa + (ea - pa) * 0.16, py - (py - h0 * 0.4) * 0.62), c1 = m(0.34), c2 = m(0.68), e = at(ea, ey), b0 = at(pa, foot), b1 = at(ea, foot), i1 = at(pa + (ea - pa) * 0.55, (c2[1] + s2[1]) / 2 - 20);
            tri(top, s1, c1, L * 1.03); tri(c1, s1, i1, L * 0.93); tri(s1, s2, i1, L * 1.01); tri(c1, i1, c2, L * 0.98); tri(c2, i1, e, L * 1.05); tri(i1, s2, b0, L * 0.95); tri(i1, b0, b1, L * 0.92); tri(i1, b1, e, L * 0.97); } } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P3, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C3, 3)); const tx = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); tx.needsUpdate = true; // the white texture dates from the rhythm mode, since removed: it kept the peaks from pulsing with the music
      h.scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tx, vertexColors: true, fog: false, side: THREE.DoubleSide }))); },
  });
})();
