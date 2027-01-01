// Damage of the cars: the body that bends, the parts that work loose, flap, drag and fall, scratches and bare metal, windows, crooked and flat wheels, smoke and fire of a dying engine, oil, wrecks that roll. Purely visual and sound (driving and times know nothing of it: ghosts, medals and network untouched). See destruction.js for the context K.
// The body, its parts, their fixings and its frame come from damage-body.js. One geometry for all the cars; what differs between them is in uniforms (U below): the nodes of the frame, the pose of each part, the windows, the wear texture.
// A part never leaves the mesh of its car: hanging or lying on the road 300 m behind, it is a pose in the vertex shader, so it costs no draw call, and no mesh is made during a race.
// An impact does two things: it wears the four zones (z = [front, rear, side z < 0, side z > 0], the model of sim.js, wear(), with its caps: engine, oil, fire), and it strikes the body where it lands (frame, fixings, paint, glass, wheels), without cap: hitting again always makes it worse. The bonnet and the bumpers only feel hard blows straight on (spared).
// Per model (g.userData.dmgP): z, z0 = the zones at the start of the lap; ph / fe = headlight / light broken on each side [z < 0, z > 0]: its dynamic light goes out (viewFrame of game.js).
window.DESTRUCTION.car = K => {
  const { THREE, scene, T, VO, carG, opps, model, ENC, ENCt, ENCc, SHDC, shdM, emit, jit, mover = () => {}, moved: onRoad = (...a) => a } = K, { fall, FALL, MATERIALS, KIND, N_PARTS, CAGE_GLSL } = DESTRUCTION, V3 = THREE.Vector3, Q4 = THREE.Quaternion, [xr, xf, zr, zf, rr, tw] = VO.wheels, plan = VO.plan;
  const { zones, parts: PARTS, cage, weight, pose, limit } = DESTRUCTION.breakable(THREE, VO), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), UP = new V3(0, 1, 0);
  const nose = cage.lo[0] + cage.size[0], tail = cage.lo[0], roofY = Math.max(...plan.cab.map(q => q[1])), belt = Math.min(plan.cab[0][1], plan.cab[3][1]), calm = K.calm, TEAM = /^(quadriga|steamloco|rex|skier)$/.test(plan.K), ALIVE = plan.K === 'rex'; // ALIVE: an animal, drawn over the plain model: it wears like a car, but nothing of it bends, comes off or flies in splinters. // steamloco: its own smoke (loco-steam.js); calm: reduced motion, no roll; TEAM: horses, not an engine: neither smoke, fire nor oil

  // ---------- the shader: grafted onto the materials of each car ----------
  // uPq, uPp: rotation and position of each part; uPp.w: 0 hidden, 1 closed, 2 open (what is behind and its inner face show). uPane: [how far the cracks have spread, 1 = broken; the point they start from; draw of chance]
  const VERT = `attribute vec3 dmg; uniform vec4 uPq[${N_PARTS}], uPp[${N_PARTS}]; varying vec3 vRest; varying float vBent, vKind, vPart;
    ${CAGE_GLSL}
    vec3 qRot(vec4 q, vec3 v) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
    `, POINT = `#include <begin_vertex>
    { vec3 cg = cageAt(position, dmg.y); int pi = int(dmg.x + .5); vec4 pp = uPp[pi]; vRest = position; vBent = length(cg); vKind = dmg.z; vPart = dmg.x; transformed += cg; bool still_ = dmg.z == ${KIND.tray}.;
      if (!still_) transformed = qRot(uPq[pi], transformed) + pp.xyz;
      if (pp.w < .5 && !still_ || uPp[0].w < .5 && still_ || dmg.z > 4.5 && pp.w == 1.) transformed = vec3(0.); }`, NORMAL = `#include <beginnormal_vertex>
    { vec3 t1 = normalize(cross(objectNormal, abs(objectNormal.y) < .9 ? vec3(0., 1., 0.) : vec3(1., 0., 0.))) * .06, t2 = cross(objectNormal, t1), c0 = cageAt(position, dmg.y);
      objectNormal = normalize(cross(t1 + cageAt(position + t1, dmg.y) - c0, t2 + cageAt(position + t2, dmg.y) - c0)); if (dmg.z != ${KIND.tray}.) objectNormal = qRot(uPq[int(dmg.x + .5)], objectNormal); }`;
  const FRAG = `uniform vec4 uPane[4]; uniform sampler2D uWear; uniform float uSoot; varying vec3 vRest; varying float vBent, vKind, vPart; float dmgM = 0.;
    float dmgH(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    // what an opened panel uncovers: engine under the bonnet, seat behind a door, spare wheel in the boot, radiator or beam behind a bumper
    vec3 dmgIn(vec3 p, float part, float m) { vec3 q = (floor(p * 24.) + .5) / 24.; float s = abs(q.z), y = q.y; vec3 c = mix(vec3(.03), vec3(.1, .1, .11), step(.7, m));
      if (part < 1.5) { c = mod(floor(p.y * 24.), 2.) < 1. ? vec3(.05) : vec3(.2, .21, .23); if (abs(y - ${(plan.low + 0.3).toFixed(2)}) < .05) c = vec3(.38, .4, .44); }
      else if (part < 2.5) c = abs(y - ${(plan.low + 0.24).toFixed(2)}) < .07 ? vec3(.38, .4, .44) : c;
      else if (part < 3.5) { float x = q.x - ${((plan.cab[0][0] + nose) / 2).toFixed(2)}; if (abs(x) < .42 && s < .26) c = s < .15 ? (mod(floor(p.x * 24.), 3.) < 1. ? vec3(.2, .03, .02) : vec3(.55, .09, .05)) : vec3(.34, .35, .38); else if (abs(s - .42) < .09 && abs(x + .1) < .22) c = vec3(.24, .25, .27); else if (x > .3 && x < .55 && q.z > .3 && q.z < .56) c = vec3(.08, .13, .3); }
      else if (part < 4.5) { float r = length(q.xz - vec2(${((plan.cab[3][0] + tail) / 2).toFixed(2)}, 0.)); c = r < .12 ? vec3(.4, .41, .44) : r < .3 ? vec3(.02) : vec3(.13, .12, .11); }
      else if (part < 6.5) { float x = q.x - ${((plan.doors[0] + plan.doors[1]) / 2).toFixed(2)} + .2, b = x + (y - ${(plan.low + 0.3).toFixed(2)}) * .3; if (b > -.2 && b < .03 && y > ${(plan.low + 0.2).toFixed(2)} || y < ${(plan.low + 0.36).toFixed(2)} && y > ${(plan.low + 0.18).toFixed(2)} && b > -.2 && x < .4) c = mod(floor(p.y * 24.), 4.) < 1. ? vec3(.17, .14, .12) : vec3(.3, .25, .21); else if (y < ${(plan.low + 0.14).toFixed(2)}) c = vec3(.3, .31, .34); }
      return c * (.8 + .35 * m); }
    `, SKIN = `#include <specularmap_fragment>
    { vec2 cell = floor(vMapUv * 128.); float h = dmgH(cell), h2 = dmgH(cell + 57.); // the grain of the damage is the texel of the livery
      if (vKind > 4.5) { vec3 b = floor(vRest * 13.); float m = dmgH(b.xz + b.y * 7.); diffuseColor.rgb = vKind > 5.5 ? vec3(.07) : dmgIn(vRest, vPart, m); specularStrength = 0.; dmgM = 1.; }
      else if (vKind > .5 && specularStrength > .7) { vec4 w = uPane[int(vKind - .5)]; // a window
        vec2 q = (floor((vKind > 2.5 ? vRest.xy : vec2(vRest.z, vRest.y - (vKind < 1.5 ? vRest.x : -vRest.x))) * 55.) + .5) / 55. - w.yz; float r = length(q), a = atan(q.y, q.x) / 6.2832;
        if (w.x >= 1.) { vec2 e = vec2((.8 + 4. * pow(dmgH(floor(cell / 3.) + floor(w.w * 40.)), 2.)) / 128., 0.); float rim = min(min(texture2D(specularMap, vSpecularMapUv + e).r, texture2D(specularMap, vSpecularMapUv - e).r), min(texture2D(specularMap, vSpecularMapUv + e.yx).r, texture2D(specularMap, vSpecularMapUv - e.yx).r));
          bool tooth = rim < .7 && h > .4; bool seat = abs(abs(vRest.z) - .36) < .17 && vRest.y < ${((belt + roofY) / 2 + 0.08).toFixed(2)} && vKind < 2.5; diffuseColor.rgb = tooth ? vec3(.62, .74, .8) : seat ? vec3(.1, .085, .075) : vec3(.012, .014, .018); specularStrength = tooth ? .5 : 0.; dmgM = 1.; } // broken: the dark cabin and its two seats, teeth of glass left in the frame
        else if (w.x > 0. && r < w.x * 1.7) { float n = 11., ray = abs(fract(a * n + w.w + .12 * sin(r * 17. + w.w * 9.)) - .5) * 6.2832 / n * r, ring = abs(fract(r * 6. + .35 * sin(a * 6.2832 * 5. + w.w * 6.)) - .5) / 6.;
          if (ray < .013 || ring < .012 && r < w.x * 1.1 || r < .05 + .05 * w.x) { diffuseColor.rgb = vec3(.72, .82, .88); specularStrength = .3; dmgM = 1.; } } }
      else { vec4 t = texture2D(uWear, vMapUv); float m = max(vRest.z < 0. ? t.r : t.g, smoothstep(.24, .72, vBent + (h - .5) * .2)); // scratched, or creased
        diffuseColor.rgb *= 1. - uSoot * smoothstep(-.2, 1.6, vRest.x) * (.55 + .45 * h2);
        if (m > .55 + .3 * h2) { diffuseColor.rgb = (m > .93 && h > .62 ? vec3(.1, .07, .055) : vec3(.36, .38, .41) * (.65 + .6 * h)) * (1. - .6 * uSoot); specularStrength = .5; dmgM = 1.; } // bare metal, scorched here and there
        else if (m > .12 + .3 * h) { diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.6, .6, .58) * (1. - .7 * uSoot), .6); specularStrength *= .4; dmgM = .6; } } // paint scratched down to the primer
    }`, GLOW = `#include <emissivemap_fragment>
    #ifdef USE_EMISSIVEMAP
      totalEmissiveRadiance = mix(totalEmissiveRadiance, diffuseColor.rgb * .3, dmgM);
    #endif`;
  const LENS = `#include <color_fragment>
    if (vBent > .1) { vec3 q = floor(vRest * 15.); if (dmgH(q.yz + q.x * 5.) < min(.65, vBent * 2.6)) diffuseColor.rgb *= .1; }`; // a bent headlight: its glass goes, piece by piece
  const graft = (m, U, skin) => { const f = m.onBeforeCompile, k = m.customProgramCacheKey;
    m.onBeforeCompile = sh => { f.call(m, sh); Object.assign(sh.uniforms, U); sh.vertexShader = VERT + sh.vertexShader.replace('#include <begin_vertex>', POINT); if (m.userData.lens) sh.fragmentShader = FRAG + sh.fragmentShader.replace('#include <color_fragment>', LENS); if (skin) { sh.vertexShader = sh.vertexShader.replace('#include <beginnormal_vertex>', NORMAL); sh.fragmentShader = FRAG + sh.fragmentShader.replace('#include <specularmap_fragment>', SKIN).replace('#include <emissivemap_fragment>', GLOW); } };
    m.customProgramCacheKey = () => k.call(m) + 'dmg' + plan.K + +skin + !!m.userData.lens; return m; }; // plan.K: the sizes of the model are written in the shader, and programs outlive a change of map

  // ---------- one record per model ----------
  const CARS = [carG, ...opps].map(g => {
    const wear = new THREE.DataTexture(new Uint8Array(128 * 128 * 4), 128, 128), U = { uCage: { value: null }, uCageL: { value: new V3(...cage.lo) }, uCageS: { value: new V3(...cage.size.map(v => 1 / v)) }, uPq: { value: new Float32Array(N_PARTS * 4) }, uPp: { value: new Float32Array(N_PARTS * 4) }, uPane: { value: new Float32Array(16) }, uWear: { value: wear }, uSoot: { value: 0 } };
    const D = { g, U, wear, body: null, S: cage.fresh(), z: [0, 0, 0, 0], z0: [0, 0, 0, 0], lap: 0, ph: [0, 0], fe: [0, 0], t: -1, c: null, shell: true, down: 0, roll: null, wreck: 0, rub: 0, meshes: [],
      p: PARTS.map(s => ({ s, load: s.fix.map(() => 0), n: 0, a: 0, va: 0, lim: -1, off: null, gone: 0, q: new Q4(), at: new V3(), mid: new V3() })),
      w: [0, 1, 2, 3].map(i => ({ st: g.children[1 + i], front: i > 1, s: i & 1 ? 1 : -1, x: i > 1 ? xf : xr, z: (i & 1 ? 1 : -1) * (i > 1 ? zf : zr), load: 0, ry: NaN, ry0: 0, off: null })), pane: [0, 1, 2, 3].map(() => ({ lv: 0, goal: 0 })) };
    U.uCage.value = D.S.u;
    g.children[0].traverse(o => { const zn = Object.keys(VO.zones).find(k => VO.zones[k] === o.geometry); if (!zn) return; D.body = o; D.meshes.push(o); o.geometry = zones[zn];
      if (zn === 'carBody') o.material.wearMap = wear; /* freed with it */ if (zn === 'blackM' || zn === 'headlight') o.material = o.material.clone(); // shared by all the cars until here
      o.material.userData.lens = zn === 'headlight'; K.illuminates(o.material); graft(o.material, U, zn === 'carBody'); });
    // the shadow: the pass of the moving shadows draws everything with one material, which knows nothing of the pose; these doubles, seen by the shadow camera alone (layer SHDC), carry their own
    const deep = graft(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetUnits: -16000 }), U, false);
    for (const o of D.meshes.slice()) if (o.castShadow) { o.castShadow = false; const m = new THREE.Mesh(o.geometry, deep); m.layers.set(SHDC); o.parent.add(m); shdM.push(m); D.meshes.push(m); }
    return g.userData.dmgP = D; });
  const poseOf = (D, p) => { const { uPq, uPp } = D.U, i = p.s.i * 4; p.q.toArray(uPq.value, i); p.at.toArray(uPp.value, i); uPp.value[i + 3] = p.gone || !D.shell && !p.off ? 0 : p.n ? 2 : 1; };
  const moved = [0, 0, 0], bent = (D, q, o) => { const d = cage.at(D.S, q[0], q[1], q[2], weight(q[0], q[1], q[2]), moved); return o.set(q[0] + d[0], q[1] + d[1], q[2] + d[2]); }; // a point of the body where the frame has taken it

  // ---------- an impact on model g ----------
  // (lx, lz) = where it comes from, unit vector, in the car's frame (x forward); f = its normal speed (m/s); (vx, vz) = car speed after the blow, kept by falling parts; zs: in CASSE mode, the zones sim.js has already computed (c.ca.z), with no cap; along: the speed that remains along what was hit
  function hit(g, lx, lz, f, vx = 0, vz = 0, type = 'intoWall', zs = null, along = Math.hypot(vx, vz)) {
    const D = g.userData.dmgP; if (zs) zs.forEach((v, i) => { D.z[i] = v; }); else wear(D.z, D.z0, lx, lz, f, type); if (ALIVE) return;
    let seed = 1 + Math.round(Math.abs(f * 1e3 + vx * 31e3 + vz * 57e3)) % 2147483646; const chance = () => (seed = seed * 16807 % 2147483647) / 2147483647; chance(); // drawn from the blow itself: online, everyone sees the same parts give way
    const e = Math.min(1.3, (Math.max(0, f - 3) / 22) ** 1.5), slip = (chance() - 0.5) * 0.7 * Math.abs(lx * lx - lz * lz); // e: violence, 0.1 at 8 m/s, 0.4 at 15, 1 at 25; slip: a flat blow never lands twice at the same place
    const px = clamp(ENCc.x + ENCt.x / 2 * clamp(lx * 1.5, -1, 1) - lz * slip, ENC.min.x, ENC.max.x), pz = clamp(ENCc.z + ENCt.z / 2 * clamp(lz * 1.5, -1, 1) + lx * slip, ENC.min.z, ENC.max.z); // a slanting blow lands on the corner
    cage.push(D.S, lx, lz, px, pz, Math.min(f, 32)); scrape(D, lx, lz, px, pz, e);
    D.force = f; let left = e > 0.9 ? 3 : 2; // fixings of one part that a single blow may take
    const square = type === 'vehicle' ? Math.abs(lx) : f / Math.hypot(f, along), straight = Math.abs(lx) > 0.5 && square > 0.9, spared = n => n === 'bonnet' ? !(straight && lx > 0 && f > 14) : /^bumper/.test(n) && !(straight && f > 12); // the bonnet and the bumpers only give way to a hard blow straight on, within 26° of the perpendicular. square: 1 = perpendicular; against a wall it is read from the speed that remains along it, because sim.js has already turned the car (hence the wide limits on lx)
    for (const p of D.p) { if (p.off || p.gone || spared(p.s.name)) continue; const board = p.s.name === 'board'; let k = p.s.fix.length > 2 || board ? left : left - 1; // a mirror or a light first comes loose; the straps of a board feel any blow, wherever it lands
      p.s.fix.map((q, i) => [Math.hypot(q[0] - px, (q[2] - pz) * 0.9), i]).sort((a, b) => a[0] - b[0]).forEach(([d, i]) => { if (p.off || p.gone || p.load[i] >= p.s.str[i]) return; p.load[i] += board ? f * 0.1 : e * Math.exp(-d * d) * (0.8 + chance() * 0.4) + e * e * 0.05; if (p.load[i] >= p.s.str[i]) { if (k-- > 0) gives(D, p, i, zs, vx, vz); else p.load[i] = p.s.str[i] * 0.95; } }); }
    for (const w of D.w) w.load += e * Math.exp(-(((w.x - px) / 0.9) ** 2) - ((w.z - pz) / 0.8) ** 2);
    [Math.max(0, lx), Math.max(0, -lx), Math.max(0, -lz), Math.max(0, lz)].forEach((k, i) => { const w = D.pane[i]; if (k < 0.35 || w.lv >= 1) return; if (!w.goal) { const c = plan.cab, m = i < 2 ? [pz * 0.6, (c[i * 3][1] + roofY) / 2 - (i ? -1 : 1) * (c[i * 3][0] + c[1 + i][0]) / 2] : [clamp(px, c[3][0] + 0.4, c[0][0] - 0.4), (belt + roofY) / 2]; D.U.uPane.value.set([0, m[0] + jit(0.3), m[1] + jit(0.15), Math.random()], i * 4); }
      w.goal += k * (f / MATERIALS.glass.strength) ** 2 * 0.3; }); // cracks from two thirds of the strength of glass, broken at about twice it, or little by little
    if (e > 0.25) shards(D, px, 0.6, pz, 'metal', Math.round(2 + e * 5), vx, vz, -lx, -lz);
  }
  const world = (D, lx, lz) => { const a = D.g.rotation.y, fx = Math.cos(a), fz = -Math.sin(a); return [fx * lx - fz * lz, fz * lx + fx * lz]; }; // a direction of the car, in the world (rotation.y = -heading)
  const tmp = new V3(), turned = new THREE.Matrix4(), tq = new Q4(), tq2 = new Q4();
  function shards(D, x, y, z, material, n, vx, vz, lx, lz) { D.g.updateMatrixWorld(true); tmp.set(x, y, z).applyMatrix4(D.g.matrixWorld); const [ox, oz] = world(D, lx, lz), [r, g, b] = MATERIALS[material].dust;
    K.fragments.burst(material, { x: tmp.x, y: tmp.y, z: tmp.z, vx, vz, ox, oz, n, idx: D.c ? D.c.idx : -1, y0: D.g.position.y }); for (let k = 0; k < 5; k++) emit(tmp.x + jit(0.4), tmp.y, tmp.z + jit(0.4), vx * 0.6 + ox * 2 + jit(3), 1 + Math.random() * 2, vz * 0.6 + oz * 2 + jit(3), 0.3, r * 0.4, g * 0.4, b * 0.4, 9); }
  const holds = (p, i) => p.load[i] < p.s.str[i];
  // fixing i of part p gives way: the part comes ajar, then flaps or hangs by the last one; it falls once the two that carry it are gone (a latch alone holds nothing)
  function gives(D, p, i, zs, vx, vz) { const l = p.s.fix.length; p.n++; p.lim = -1; if (holds(p, l - 1) || holds(p, l - 2)) { poseOf(D, p); return; }
    if (p.s.name[0] === 'l' && !zs && D.ph[p.s.side < 0 ? 1 : 0]) { p.n--; p.load[i] = p.s.str[i] * 0.95; return; } // outside CASSE, one headlight always stays: at night, otherwise the road can no longer be seen
    tears(D, p, vx, vz); }
  const loose = (q, w, half) => ({ p: new V3(), v: new V3(), w, q, kind: FALL.part, h: 0, r: 0, y0: 0, idx: -1, fresh: 0.5, half, thin: half.indexOf(Math.min(...half)), asleep: false });
  function sends(D, b, lx, lz, vx, vz, up) { const [ox, oz] = world(D, lx, lz); b.v.set(vx * 0.8 + ox * 3, up + Math.random() * 2, vz * 0.8 + oz * 3); b.y0 = D.g.position.y; b.idx = D.c ? D.c.idx : -1; D.down++; }
  function tears(D, p, vx, vz) { const s = p.s; if (/^lamp|^tail/.test(s.name)) { const front = s.name[0] === 'l', of = front ? 'glass' : 'taillight', c = s.c; p.gone = 1; D[front ? 'ph' : 'fe'][s.side < 0 ? 0 : 1] = 1; poseOf(D, p); shards(D, c[0], c[1], c[2], of, 9, vx, vz, front ? 1 : -1, s.side * 0.5); K.sound(of, D.force || 10, D.g.position.x, D.g.position.z); return; } // a light bursts
    D.g.updateMatrixWorld(true); const b = p.off = loose(new Q4(), new V3(jit(10), jit(10), jit(10)), s.h.map(v => Math.max(v, 0.02))); p.n = s.fix.length;
    b.p.copy(bent(D, s.c, p.mid)).applyQuaternion(p.q).add(p.at).applyMatrix4(D.body.matrixWorld); D.body.getWorldQuaternion(b.q).multiply(p.q);
    const flat = Math.abs(s.c[1] - cage.lo[1]) > 0.4 && s.how !== 'hang' && !s.side; sends(D, b, s.side ? 0.3 * Math.sign(s.c[0]) : Math.sign(s.c[0]) * 0.8, s.side, vx, vz, flat ? 4 : 2);
    if (s.name === 'board' && D.c) { const q = T.S[D.c.idx], k = D.c.d > 0 ? -4 : 4; b.v.x -= q.tz * k; b.v.z += q.tx * k; } // thrown toward the middle of the road: clear of its own car, and of the wall that was hit
    K.sound(s.name === 'board' ? 'wood' : 'metal', D.force || 10, D.g.position.x, D.g.position.z); poseOf(D, p); }

  // ---------- paint: the wear texture, laid out like the livery; red = the side z < 0, green = the side z > 0 (they share one view of it) ----------
  const scratch = (D, view, a, b, side, v) => { const [x, y] = view(a, b), i = ((127 - clamp(y | 0, 0, 127)) * 128 + clamp(x | 0, 0, 127)) * 4 + (side < 0 ? 0 : 1), W = D.wear.image.data; W[i] = Math.min(255, W[i] + v); };
  function scrape(D, lx, lz, px, pz, e, long = 0) { const low = plan.low + 0.06, W = plan.w / 2, n = Math.round(2 + e * 13), px1 = 1 / plan.PX; D.wear.dirty = 1;
    for (let k = 0; k < n; k++) { const v = 70 + Math.min(1, e) * 185 * Math.random();
      if (Math.random() < lz * lz) { const y = low + Math.random() * (belt - low), l = 0.15 + long + Math.random() * (0.3 + e * 1.3), x0 = px + jit(0.6 + e * 1.4) - l / 2; for (let x = Math.max(tail, x0); x < Math.min(nose, x0 + l); x += px1) if (Math.random() < 0.88) scratch(D, plan.sideOf, x, y, lz, v * (0.6 + Math.random() * 0.4)); }
      else { const top = 0.95, y = low + Math.random() * (top - low), l = 0.1 + Math.random() * (0.3 + e * 0.8), z0 = pz + jit(0.5 + e * 1.4) - l / 2, on = Math.random() < 0.3; // three in ten: on the edge of the bonnet or of the boot
        for (let z = Math.max(-W, z0); z < Math.min(W, z0 + l); z += px1) if (Math.random() < 0.88) { if (on) scratch(D, plan.above, (lx > 0 ? nose : tail) - Math.sign(lx) * (0.05 + Math.random() * 0.5 * e), z, z, v); else scratch(D, lx > 0 ? plan.av : plan.ar, z, y, z, v * (0.6 + Math.random() * 0.4)); } } } }

  function pane(g, w, vx, vz) { const D = g.userData.dmgP, i = { av: 0, ar: 1, '-1': 2, 1: 3 }[w], [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = plan.cab; if (D.pane[i].lv >= 1) return; D.pane[i].lv = D.U.uPane.value[i * 4] = 1; // a window that bursts: w = 'av' (windshield), 'ar' (rear window), -1 or 1 (side window on that side)
    const l = [[(x0 + x1) / 2, (y0 + y1) / 2, 0, 1, 0], [(x2 + x3) / 2, (y2 + y3) / 2, 0, -1, 0], [(x0 + x3) / 2, (y0 + y1) / 2, -plan.wc / 2, 0, -1], [(x0 + x3) / 2, (y0 + y1) / 2, plan.wc / 2, 0, 1]][i]; shards(D, l[0], l[1], l[2], 'glass', i < 2 ? 18 : 12, vx, vz, l[3], l[4]); K.sound('glass', D.force || 10, D.g.position.x, D.g.position.z); }

  // pixel particles from damaged engines: crisp squares (like the rest of the game), one colour and one size per age level, no gradient
  //   smokePuff: the grey steam from the front from 0.6 wear; black: smoke from an engine on fire; fire (CASSE mode): it smoulders at 0.7, flares at 0.85, sets the car alight when out of use
  const PXN = 900, pxP = new Float32Array(PXN * 3).fill(-1e4), pxV = new Float32Array(PXN * 3), pxC = new Float32Array(PXN * 3), pxA = new Float32Array(PXN), pxS = new Float32Array(PXN), pxL = new Float32Array(PXN), pxL0 = new Float32Array(PXN), pxK = new Uint8Array(PXN), pxGeo = new THREE.BufferGeometry(); let pxi = 0;
  pxGeo.setAttribute('position', new THREE.BufferAttribute(pxP, 3)); pxGeo.setAttribute('col', new THREE.BufferAttribute(pxC, 3)); pxGeo.setAttribute('al', new THREE.BufferAttribute(pxA, 1)); pxGeo.setAttribute('sz', new THREE.BufferAttribute(pxS, 1));
  const pxMesh = new THREE.Points(pxGeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ech: K.dEch },
    vertexShader: 'attribute vec3 col; attribute float al, sz; varying vec3 c; varying float a; uniform float ech; void main() { c = col; a = al; vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; gl_PointSize = al > 0.0 ? max(1.0, floor(sz * ech * projectionMatrix[1][1] / -p.z)) : 0.0; }',
    fragmentShader: 'varying vec3 c; varying float a; void main() { gl_FragColor = vec4(c, a); }' })); // no disc, no blur: a solid square, in whole pixels
  pxMesh.frustumCulled = false; pxMesh.renderOrder = 1; /* over the tyre smoke, which would hide the dust */ pxMesh.userData.dyn = 1; scene.add(pxMesh);
  const PXH = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];
  const PXPAL = [ // per kind: 4 levels [colour, opacity, imgSize (m)], rise (m/s²), braking
    { p: [[0xe2e2e0, 0.8, 0.28], [0xb0b0b4, 0.7, 0.42], [0x7a7a80, 0.5, 0.6], [0x4c4c52, 0.28, 0.8]].map(([c, a, t]) => [PXH(c), a, t]), g: 0.6, fr: 1.5 }, // fumee
    { p: [[0x58585c, 0.9, 0.4], [0x3a3a3e, 0.8, 0.6], [0x26262a, 0.6, 0.85], [0x18181b, 0.35, 1.1]].map(([c, a, t]) => [PXH(c), a, t]), g: 1.2, fr: 1.2 }, // noire
    { p: [[0xfff4a8, 1, 0.3], [0xffc23a, 1, 0.28], [0xff6a14, 1, 0.24], [0xa61e0a, 0.9, 0.18]].map(([c, a, t]) => [PXH(c), a, t]), g: 3, fr: 2 }, // feu
    { p: [[null, 0.95, 0.1], [null, 0.85, 0.15], [null, 0.6, 0.2], [null, 0.3, 0.25]], g: -1.2, fr: 2.6 }]; // dust: the colour of the ground it was torn from (pxT)
  const pxT = new Float32Array(PXN * 3), dust = (x, y, z, vx, vy, vz, rgb) => { const k = 0.75 + 0.3 * (Math.random() * 3 | 0); pxT.set(rgb.map(v => v * k + 0.04), pxi % PXN * 3); pix(3, x, y, z, vx, vy, vz, 0.45 + Math.random() * 0.4); }; // three shades, darker and lighter than the ground: one alone would melt into it
  const pix = (k, x, y, z, vx, vy, vz, vitality) => { [x, y, z, vx, vy, vz] = onRoad(x, y, z, vx, vy, vz); const i = pxi++ % PXN; pxP.set([x, y, z], i * 3); pxV.set([vx, vy, vz], i * 3); pxL[i] = pxL0[i] = vitality; pxK[i] = k; };
  function pixStep(dt) { for (let i = 0; i < PXN; i++) { if (pxL[i] <= 0) { if (pxA[i]) pxA[i] = 0; continue; } const j = i * 3, P = PXPAL[pxK[i]]; pxL[i] -= dt;
      const st = P.p[Math.min(3, Math.floor((1 - pxL[i] / pxL0[i]) * 4))], fr = Math.exp(-P.fr * dt); pxV[j] *= fr; pxV[j + 2] *= fr; pxV[j + 1] += P.g * dt;
      for (let q = 0; q < 3; q++) pxP[j + q] += pxV[j + q] * dt; if (st[0]) pxC.set(st[0], j); else for (let q = 0; q < 3; q++) pxC[j + q] = pxT[j + q]; pxA[i] = pxL[i] > 0 ? st[1] : 0; pxS[i] = st[2]; }
    for (const a of ['position', 'col', 'al', 'sz']) pxGeo.attributes[a].needsUpdate = true; }
  // oil: beyond 0.6 wear at the front, the engine drips; round, dark, shiny drops, more and more closely spaced; a ring of HN, one mesh
  const HN = 1200, hP = new Float32Array(HN * 12), hI = new Uint32Array(HN * 6), hGeo = new THREE.BufferGeometry(), hD = new WeakMap(); let hi = 0;
  for (let k = 0; k < HN; k++) hI.set([k * 4, k * 4 + 1, k * 4 + 2, k * 4 + 1, k * 4 + 3, k * 4 + 2], k * 6);
  hGeo.setAttribute('position', new THREE.BufferAttribute(hP, 3)); hGeo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(HN * 12).map((_, i) => i % 3 === 1 ? 1 : 0), 3));
  hGeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(HN * 8).map((_, i) => [0, 0, 0, 1, 1, 0, 1, 1][i % 8]), 2)); hGeo.setIndex(new THREE.BufferAttribute(hI, 1));
  const droplet = K.tex(32, 32, g => { const d = g.createRadialGradient(16, 16, 2, 16, 16, 15); d.addColorStop(0, '#fff'); d.addColorStop(0.6, '#fff'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, 32, 32); });
  const hMesh = new THREE.Mesh(hGeo, K.gloss(new THREE.MeshPhongMaterial({ color: 0x060504, shininess: 90, transparent: true, opacity: 0.85, alphaMap: droplet, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 1));
  hMesh.frustumCulled = false; hMesh.userData.dyn = 1; scene.add(hMesh);
  function oilFrame(c, dt) { const z = model(c).userData.dmgP.z[0]; if (TEAM || z < 0.6 || c.air) return; const sp = Math.hypot(c.vx, c.vz), dd = (hD.get(c) || 0) + sp * dt + dt * 0.4, stepSec = Math.max(0.35, 1.6 - (z - 0.6) * 4); // also when stopped, more slowly
    if (dd < stepSec) { hD.set(c, dd); return; } hD.set(c, 0);
    const fx = Math.cos(c.th), fz = Math.sin(c.th), xm = VO.wheels[1] * 0.6, x = c.x + fx * xm - fz * jit(0.4), zz = c.z + fz * xm + fx * jit(0.4), y = c.y + 0.02, w = 0.06 + Math.random() * 0.08 + (z - 0.6) * 0.15, a = Math.random() * 3.14, ca = Math.cos(a) * w, sa = Math.sin(a) * w, l = 1 + Math.random() * 0.8;
    [[x - ca * l - sa, zz - sa * l + ca], [x - ca * l + sa, zz - sa * l - ca], [x + ca * l - sa, zz + sa * l + ca], [x + ca * l + sa, zz + sa * l - ca]].forEach(([u, v], j) => hP.set(onRoad(u, y, v, 0, 0, 0).slice(0, 3), hi * 12 + j * 3));
    hGeo.attributes.position.addUpdateRange(hi * 12, 12); hGeo.attributes.position.needsUpdate = true; hi = (hi + 1) % HN; }
  // ---------- each frame ----------
  // the angle a of a loose part: a spring toward what the wind and the turns ask for, shaken by the speed, stopped by its hinge
  function swings(D, p, dt, sp, turn, bends) { const s = p.s, l = s.fix.length, h = holds(p, l - 1) ? l - 1 : l - 2, hold = bent(D, s.fix[h], tmp); if (bends || p.lim < 0) p.lim = limit(s, D.S, p.n, hold); // h: the last fixing that holds; the limit only moves with the body or the fixings
    const max = Math.max(0.01, Math.min(p.lim, s.max * (l < 3 || !holds(p, 0) ? 1 : 0.35))), wind = clamp((sp - 8) / 32, 0, 1); let to, k = 60;
    if (s.how === 'hang') { to = p.n > l - 2 ? max : max * 0.25; k = 90; }
    else if (s.name === 'bonnet') to = 0.12 + wind * max * 0.85; // the wind gets under it
    else if (s.name === 'boot') to = max * (0.5 - 0.35 * wind);
    else to = max * clamp(0.35 - 0.15 * wind - s.side * turn * 0.04, 0.05, 1); // doors and wings: a turn throws them open
    p.va += ((to - p.a) * k - p.va * 5 + jit(1) * (8 + sp * 2.2)) * dt; p.a += p.va * dt; if (p.a < 0.01 || p.a > max) { p.a = clamp(p.a, 0.01, max); p.va *= -0.35; }
    const end = s.fix[h][2] < s.c[2] ? 1 : -1; // end: on which side the free end is
    pose(s, p.a, p.n, hold, p.q, p.at); poseOf(D, p);
    if (s.how === 'hang' && s.name[0] === 'b' && p.n > 1 && sp > 6 && p.a > max * 0.7 && Math.random() < dt * 45) { const c = D.c; tmp.set(s.c[0], 0.04, s.c[2] + end * s.h[2]).applyMatrix4(D.g.matrixWorld); for (let k = 0; k < 2; k++) K.dust(c, tmp.x, Math.max(tmp.y, D.g.position.y + 0.05), tmp.z, c.vx * 0.5 + jit(3), 0.6 + Math.random() * 1.5, c.vz * 0.5 + jit(3)); } }
  // a piece on its own: falls (solver of destruction.js), lies down on its flat side, leaves when a car drives over it; its pose goes back into the frame of `parent` (q, at)
  function lies(b, dt, cars) { const p = b.p;
    for (const c of cars) { const sp = Math.hypot(c.vx, c.vz), dx = p.x - c.x, dz = p.z - c.z, l = Math.hypot(dx, dz); if (l > 2.2 || sp < 3 || b.fresh > 0 || p.y > b.y0 + 1.2) continue; b.v.set(c.vx * 0.8 + dx / (l || 1) * 2, 1 + Math.random() * 2 + sp * 0.05, c.vz * 0.8 + dz / (l || 1) * 2); b.w.set(jit(16), jit(16), jit(16)); b.asleep = false; }
    if (b.asleep) return; b.fresh -= dt;
    const e = turned.makeRotationFromQuaternion(b.q).elements; b.h = b.r = Math.abs(e[1]) * b.half[0] + Math.abs(e[5]) * b.half[1] + Math.abs(e[9]) * b.half[2]; // how far it reaches below its centre
    const slept = fall(b, dt, K.ground), up = tmp.set(e[b.thin * 4], e[b.thin * 4 + 1], e[b.thin * 4 + 2]), flat = Math.abs(up.y);
    if (p.y - b.y0 < b.r + 0.1) { if (up.y < 0) up.negate(); tq.setFromUnitVectors(up, UP); tq2.identity().slerp(tq, 1 - Math.exp(-dt * 7)); b.q.premultiply(tq2); } // on the ground it topples onto its flat side
    if (slept && flat < 0.995) b.asleep = false; }
  const inv = new THREE.Matrix4();
  const local = (b, parent, q, at) => { parent.getWorldQuaternion(tq); q.copy(tq.invert()).multiply(b.q); at.copy(b.p).applyMatrix4(inv.copy(parent.matrixWorld).invert()); };

  // wrecks: a car out of use, or sent rolling by a takedown. The roll is only in the picture: the simulation parks the car or drives on
  const HULLP = [[0, plan.w / 2], [belt, plan.w / 2], [roofY, plan.wc / 2 - 0.1]];
  function flips(c, wreck) { const D = model(c).userData.dmgP; if (calm.matches || D.roll && !wreck) return; const sp = Math.hypot(c.vx, c.vz); D.roll = { t: 0, T: wreck ? 1.3 : 0.85, turns: wreck ? 1 + (Math.random() * 3 | 0) / 2 : 1, dir: Math.random() < 0.5 ? -1 : 1, hop: Math.min(1.9, 0.7 + sp * 0.03), yaw: 0, spin: wreck ? (Math.random() < 0.5 ? -1 : 1) * (1.5 + sp * 0.08) : 0, wreck }; }
  function rolls(D, dt) { const R = D.roll, g = D.g; R.t += dt; const x = Math.min(1, R.t / R.T); if (x >= 1 && !R.wreck) { D.roll = null; return; }
    R.yaw += R.spin * dt; R.spin *= Math.exp(-dt * 1.1); const a = R.dir * 2 * Math.PI * R.turns * (1 - (1 - x) ** 1.6), s = Math.sin(a), co = Math.cos(a); let y = 0; for (const [h, w] of HULLP) y = Math.min(y, h * co - w * Math.abs(s)); // y: its lowest point, brought back to the ground
    g.rotateY(R.yaw); g.translateY(R.hop * 4 * x * (1 - x) - y); g.translateZ(-0.6 * s); g.rotateX(a);
    if (x < 1 && Math.random() < dt * 60) K.dust(D.c, g.position.x + jit(1.5), g.position.y + 0.1, g.position.z + jit(1.5), D.c.vx * 0.5 + jit(6), Math.random() * 2.5, D.c.vz * 0.5 + jit(6)); }
  function wrecks(c, D) { D.wreck = 1; flips(c, true); D.g.updateMatrixWorld(true); D.U.uSoot.value = 0.75; if (ALIVE) return; const l = [...D.w].sort((a, b) => b.load - a.load); // out of use: the wheel that took the most goes, one time in two a second one
    l.slice(0, Math.random() < 0.5 ? 1 : 2).forEach(w => { const b = w.off = loose(new Q4(), new V3(0, jit(4), 0), [rr, rr, tw / 2]); b.p.set(w.x, rr, w.z).applyMatrix4(D.g.matrixWorld); D.g.getWorldQuaternion(b.q); const [ax, az] = world(D, 0, 1), sp = Math.hypot(c.vx, c.vz); b.w.set(-ax * sp * 1.5, jit(3), -az * sp * 1.5); sends(D, b, 0.4, w.s, c.vx * 1.15, c.vz * 1.15, 3); });
    for (const p of D.p) if (!p.off && !p.gone && p.n) tears(D, p, c.vx, c.vz); shards(D, nose - 0.5, 0.7, 0, 'metal', 12, c.vx, c.vz, 1, 0); K.sound('metal', 30, D.g.position.x, D.g.position.z); }

  function reset() { // start of a race: all cars intact, parts back in place, marks erased
    for (const D of CARS) { for (const a of [D.S.u, D.S.v, D.S.s]) a.fill(0); D.S.t = 0; D.z.fill(0); D.z0.fill(0); D.ph.fill(0); D.fe.fill(0); D.lap = D.down = D.wreck = D.rub = D.U.uSoot.value = 0; D.t = -1; D.c = D.roll = null; D.shell = true; // c: the car of the new race comes with its first step; the old one would be wrecked again
      for (const p of D.p) { p.load.fill(0); p.n = p.a = p.va = p.gone = 0; p.off = null; p.q.identity(); p.at.set(0, 0, 0); poseOf(D, p); } D.U.uPq.value[3] = D.U.uPp.value[3] = 1;
      for (const w of D.w) { w.load = 0; w.off = null; w.st.position.set(w.x, rr, w.z); w.st.rotation.set(0, 0, 0); w.st.scale.set(1, 1, 1); }
      for (const w of D.pane) w.lv = w.goal = 0; D.U.uPane.value.fill(0); D.wear.image.data.fill(0); D.wear.needsUpdate = true; for (const m of D.meshes) m.frustumCulled = true; }
    hP.fill(0); hGeo.attributes.position.clearUpdateRanges(); hGeo.attributes.position.needsUpdate = true; }
  // the strongest impact of the step (wall, truck, other car) damages the model of its car
  function impact(m) { const c = m.car, D = model(c).userData.dmgP; if (m.force <= 3 || K.time - D.t < 0.15) return; D.t = K.time; // a contact that lasts counts only once
    const fx = Math.cos(c.th), fz = Math.sin(c.th); hit(model(c), m.dx * fx + m.dz * fz, m.dz * fx - m.dx * fz, m.force, c.vx, c.vz, m.source === 'vehicle' ? 'vehicle' : 'intoWall', c.ca ? c.ca.z : null, Math.abs(c.vx * m.dz - c.vz * m.dx)); } // shortcut: a truck wears the car like a wall (WEAR has a 'lorry' entry: use it when its look must differ)
  function follow(c) { const D = model(c).userData.dmgP, lap = Math.floor(c.dist / T.n); D.c = c; if (lap !== D.lap) { D.lap = lap; D.z0 = D.z.slice(); } } // at each simulation step, before the impacts; new lap: each zone may take 0.4 again
  const level = c => { const z = model(c).userData.dmgP.z; return Math.min(1, z[0] * 0.6 + (z[1] + z[2] + z[3]) * 0.2); }; // for the sound: the front (the engine) counts the most
  function frame(dt, cars) {
    for (const D of CARS) { const c = D.c, g = D.g; if (!c) continue; const sp = Math.hypot(c.vx, c.vz), fx = Math.cos(c.th), fz = Math.sin(c.th);
      const shown = g.visible; if (!shown && !D.down) continue; if (shown !== D.shell) { D.shell = shown; D.U.uPp.value[3] = +shown; for (const p of D.p) poseOf(D, p); } // a car taken off the track (elimination, out of use) leaves its fallen parts on the road: its mesh stays, without the rest
      if (!shown) { g.visible = true; for (const o of g.children.slice(5, 8)) o.visible = false; }
      if (c.ca && c.ca.dead && !D.wreck) wrecks(c, D); if (D.roll) rolls(D, dt);
      const bends = cage.step(D.S, dt), moves = D.p.some(p => p.n) || D.down; if (moves) { g.updateMatrixWorld(true); for (const m of D.meshes) m.frustumCulled = !D.down; } // its parts may lie far from it
      if (c.rub && sp > 8 && shown && (D.rub -= dt) < 0) { D.rub = 0.09; const s = T.S[c.idx], o = Math.sign(c.d), lz = Math.sign((s.tx * fx + s.tz * fz) * o) || 1; scrape(D, 0, lz, jit(3), 0, 0.02 + sp * 0.0012, 0.4); } // rubbing a wall draws long scratches
      for (const p of D.p) if (p.off) { lies(p.off, dt, cars); local(p.off, D.body, p.q, p.at); if (bends) bent(D, p.s.c, p.mid); p.at.sub(tmp.copy(p.mid).applyQuaternion(p.q)); poseOf(D, p); } else if (p.n && !p.gone && (shown || bends)) swings(D, p, dt, sp, (c.yaw || 0) * sp, bends);
      for (let i = 0; i < 4; i++) { const w = D.w[i], st = w.st, flat = c.ca && c.ca.pops[i], k = Math.min(1, Math.max(0, w.load - 0.2) * 1.4);
        if (w.off) { lies(w.off, dt, cars); local(w.off, g, st.quaternion, st.position); st.children[0].rotation.z = 0; st.scale.set(1, 1, 1); continue; }
        if (k || flat) { st.rotation.x = w.s * -0.24 * k; if (st.rotation.y !== w.ry) w.ry0 = w.front ? st.rotation.y : 0; w.ry = st.rotation.y = w.ry0 + w.s * 0.2 * k; /* a wheel nobody steered since the last frame (remote car) is not turned twice */ st.position.y = rr * (flat ? 0.87 : 1); } // crooked: leaning and out of line, as its corner was hit; flat: squashed
        st.scale.set(1, flat ? 0.87 : 1, 1).multiplyScalar(shown ? 1 : 0); }
      D.pane.forEach((w, i) => { if (w.lv >= 1 || w.goal < 0.12) return; if (w.goal > 0.3) w.goal += sp * dt * 0.0006; w.lv = Math.min(w.lv + dt * 2.2, w.goal, 1); if (w.lv >= 1) { w.lv = 0; pane(g, ['av', 'ar', -1, 1][i], c.vx, c.vz); } else D.U.uPane.value[i * 4] = w.lv; }); // the cracks spread, the road makes them creep, then the window goes
      if (D.wear.dirty) { D.wear.dirty = 0; D.wear.needsUpdate = true; }
      if (!D.wreck) D.U.uSoot.value = c.ca ? clamp((D.z[0] - 0.7) * 1.6, 0, 0.5) : 0;
      const z = D.z[0]; if (TEAM || !shown || z < 0.45 || c.air || Math.random() > dt * 10 * (z - 0.35)) continue; // steam comes out of the front from 0.45 wear, denser after that
      const a = ENC.max.x - 0.9; mover(c); pix(0, c.x + fx * a + jit(0.5), (T.real ? c.y : g.position.y) + 0.9, c.z + fz * a + jit(0.5), c.vx * 0.55 + jit(0.6), 0.8 + Math.random() * 0.8, c.vz * 0.55 + jit(0.6), 0.9 + Math.random() * 0.6); mover(null); }
    pixStep(dt);
    if (K.race && K.race.broken) // CASSE: smoke from engines at their limit (black and thick when out of use), dust from the rims
      for (const c of cars) { const A = c.ca, sp = Math.hypot(c.vx, c.vz), fx = Math.cos(c.th), fz = Math.sin(c.th); if (K.portion(c)) continue; mover(c);
        if (!TEAM && (A.dead || A.z[0] >= 0.7)) { const hx = c.x + fx * (ENC.max.x - 1.1), hz = c.z + fz * (ENC.max.x - 1.1), strong = A.dead ? 1.8 : A.z[0] >= 0.85 ? 1.1 : 0.6; // the fire comes out of the hood: it smoulders at 0.7, flares at 0.85, sets the car alight when out of use
          for (let n = Math.floor(dt * (A.dead ? 90 : 20 + 50 * (strong - 0.6)) + Math.random()); n-- > 0;) pix(2, hx + jit(0.7) * strong, c.y + 0.8 + Math.random() * 0.2, hz + jit(0.7) * strong, c.vx * 0.85 + jit(0.5), 0.8 + Math.random() * strong, c.vz * 0.85 + jit(0.5), 0.35 + Math.random() * 0.3 * strong);
          if (Math.random() < dt * (A.dead ? 22 : 8)) pix(1, hx + jit(0.4), c.y + 1.4, hz + jit(0.4), c.vx * 0.3 + jit(0.8), 1 + Math.random(), c.vz * 0.3 + jit(0.8), 1.6 + Math.random()); } // black smoke above the flames
        if (sp > 4 && !c.air) A.pops.forEach((v, i) => { if (!v || Math.random() > dt * 30) return; const x = i >= 2 ? xf : xr, zs = (i & 1 ? 1 : -1) * (i >= 2 ? zf : zr); K.dust(c, c.x + fx * x - fz * zs, c.y + 0.05, c.z + fz * x + fx * zs, c.vx * 0.4 + jit(2), Math.random() * 1.5, c.vz * 0.4 + jit(2)); }); }
    for (const c of cars) if (!c.out) { mover(c); oilFrame(c, dt); } mover(null);
  }
  reset();
  return { impact, follow, hit, frame, reset, level, flips, dust, get debris() { return CARS.reduce((s, D) => s + D.down, 0); }, get oil() { return hi; } };
};
