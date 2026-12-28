// The team of the quadriga (M.car.look.team = 'rome'): four horses abreast, their harness, the pole, the reins and the charioteer, for the model "quadriga" of shapes-cars.js (the chariot itself, its two wheels, its damage). Its geometry: SHAPES.teamRome (shapes-rome-sculpt.js).
// One mesh per chariot: the vertex shader moves the legs, necks, tails and the whip arm, so a team costs one draw call and one in the shadows. TEAMS.rome.box: what the team adds to the size of the car; TEAMS.rome(K) returns { crack(group), frame(dt) }, called by game.js once the models of the cars exist.
// The gait is read from the way the model moves on screen, not from the simulation: it works alike for the player, the rivals, the menu and online. Visual only.
// Metres, in the car's frame: x forward, y up, z to the right.
(function (G) {
  const HX = 1.02, ROW = [-0.87, -0.29, 0.29, 0.87]; // middle of the horses; their places across
  const HIP = { fore: [0.56, 1.02], hind: [-0.6, 1.08] }, KNEE = 0.56; // where the legs turn, as they are cut in tools/blender/rome.py

  const VERT = `attribute vec4 aTeam; uniform float uRun, uSpan, uFold, uBob, uBend, uWhip; uniform vec4 uFoot;
    void turnAt(inout vec2 p, vec2 c, float a) { float s = sin(a), k = cos(a); p -= c; p = c + vec2(k * p.x - s * p.y, s * p.x + k * p.y); }
    `, POSE = `#include <begin_vertex>
    { float kd = aTeam.x, t = uRun + aTeam.z * .17 + step(1.5, aTeam.z) * .08; vec2 q = transformed.xy;
      if (kd > 1.5 && kd < 3.5) { int leg = int(aTeam.y + .5); float ph = 6.2832 * (t + uFoot[leg]), a = sin(ph) * uSpan, up = max(0., cos(ph)); vec2 hip = vec2(${HX.toFixed(2)}, 0.) + (aTeam.w > .5 ? vec2(${HIP.fore}) : vec2(${HIP.hind}));
        float kx = hip.x + (aTeam.w > .5 ? .01 : -.1); if (kd > 2.5) turnAt(q, vec2(kx, ${KNEE}), (aTeam.w > .5 ? -1. : -.75) * up * uFold); turnAt(q, hip, a); }
      if (kd > .5 && kd < 5.5) { float b = sin(6.2832 * t + .6); if (kd > 3.5 && kd < 4.5) turnAt(q, vec2(${(HX + 0.55).toFixed(2)}, 1.25), -.35 * smoothstep(.2, .7, uSpan) - .16 * b * uSpan); if (kd > 4.5) turnAt(q, vec2(${(HX - 0.8).toFixed(2)}, 1.34), -1.05 * smoothstep(.1, .8, uSpan) + .12 * b);
        turnAt(q, vec2(${HX.toFixed(2)}, 1.1), b * .07 * uSpan); q.y += uBob * (.5 + .5 * sin(6.2832 * t - .9)); }
      if (kd > 5.5 && kd < 6.5) turnAt(q, vec2(-1.28, 1.58), uWhip);
      if (kd > .5 && kd != 6.) transformed.z += uBend * max(0., q.x + .5) * (.35 + .16 * max(0., q.x + .5));
      transformed.xy = q; }`;
  const WALK = [0.25, 0.75, 0, 0.5], TROT = [0, 0.5, 0.5, 0], RUN = [0.42, 0.55, 0, 0.13]; // when each leg swings, as a share of the stride: fore left, fore right, hind left, hind right
  const mix = (a, b, k) => a + (b - a) * k, unit = v => Math.max(0, Math.min(1, v));

  (G.TEAMS = G.TEAMS || {}).rome = Object.assign(({ models, dial, illuminates, SHDC, shdM }) => { // models: [group, colour of the faction] of each car; dial(v): the reading of the speedometer at v m/s
    const all = models.map(([g, c]) => { const geo = SHAPES.teamRome(c, HX, ROW), U = { uRun: { value: 0 }, uSpan: { value: 0 }, uFold: { value: 0 }, uBob: { value: 0 }, uBend: { value: 0 }, uWhip: { value: 0 }, uFoot: { value: new THREE.Vector4(...WALK) } };
      const graft = m => { const f = m.onBeforeCompile, k = m.customProgramCacheKey; m.onBeforeCompile = (sh, r) => { f.call(m, sh, r); Object.assign(sh.uniforms, U); sh.vertexShader = VERT + sh.vertexShader.replace('#include <begin_vertex>', POSE); }; m.customProgramCacheKey = () => k.call(m) + 'teamRome'; return m; };
      const skin = new THREE.MeshLambertMaterial({ vertexColors: true }); illuminates(skin); const m = new THREE.Mesh(geo, graft(skin)); m.userData.dyn = 1; g.add(m);
      const sh = new THREE.Mesh(geo, graft(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetUnits: -16000 }))); sh.layers.set(SHDC); sh.userData.dyn = 1; g.add(sh); shdM.push(sh); // the shadow, in the same pose (as in damage-car.js)
      return { g, U, x: NaN, z: 0, v: 0, whip: 0 }; });
    return { crack: g => { const t = all.find(t => t.g === g); if (t) t.whip = 1; },
      frame(dt) { if (!(dt > 0)) return; for (const t of all) { if (!t.g.visible) { t.x = NaN; continue; } const p = t.g.position, d = Math.hypot(p.x - t.x, p.z - t.z), now = d / dt; t.x = p.x; t.z = p.z; if (now < 140) t.v += (now - t.v) * Math.min(1, dt * 8); // (a car put back on the track jumps: ignored)
        const U = t.U, s = dial(t.v), go = unit(s / 6), trot = unit((s - 26) / 8), run = unit((s - 46) / 8), far = unit((s - 50) / 45), f = U.uFoot.value;
        U.uRun.value = (U.uRun.value + dt * mix(mix(mix(0, 1, go), 1.6, trot), mix(2, 2.7, far), run)) % 100; U.uSpan.value = mix(mix(0.3 * go, 0.46, trot), mix(0.66, 0.85, far), run); U.uFold.value = mix(mix(0.6 * go, 1, trot), 1.35, run); U.uBob.value = mix(0.05 * trot, 0.13, run);
        WALK.forEach((w, i) => { let a = w, b = TROT[i]; a = mix(a, b, trot); f.setComponent(i, mix(a, RUN[i], run)); });
        const st = -t.g.children[3].rotation.y; U.uBend.value += (0.28 * st - U.uBend.value) * Math.min(1, dt * 7); // the horses lead into the bend, like the front wheels of a car
        t.whip = Math.max(0, t.whip - dt * 1.6); U.uWhip.value = t.whip > 0 ? Math.sin(t.whip * Math.PI) * 1.5 * (t.whip > 0.5 ? 1 : 0.6) : 0; } } };
  }, { box: new THREE.Box3(new THREE.Vector3(-2, 0.05, -1.13), new THREE.Vector3(2.5, 2.1, 1.13)) });
})(window);
