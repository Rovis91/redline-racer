// Redline Racer — rendering, effects, HUD, controls and game loop. The track and physics are in sim.js.
// File outline (search for "// ----------"): rendering and final pass · the three scenery entities (textures.js, shapes.js, placement) · track · city · horizon · car and effects · damage (wiring of destruction.js and damage-*.js) ·
// game state and controls · HUD · loopSec.
window.launchGame = async (MAP_DEF = window.MAP_DEF, backdrop = false) => {
  // One instance per map, the last two kept in memory (window.__maps, see resumes): switching back shows the instance already built (sleeps / resumes), without rebuilding anything.
  // A map not yet seen is built in chunks behind the current menu (backdrop = true), then resumes() displays it.
  // loader.js loads the selected catalogue before calling this function; GAME_READY resolves once the first map is displayed.
  const whoosh = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); // not setTimeout: throttled to 1 per second in the background
  const buildStep = (...bar) => { if (!backdrop || GAME_LOADER.raceLoading && window.__wanted === M.id) GAME_LOADER.progress(...bar); return whoosh(); }; // the bar moves at the end of each long blocked stretch, for the map awaited only
  let active = false; // only the displayed instance listens to keyboard, mouse and window
  const halt = new AbortController(), addEventListener = (ev, f) => window.addEventListener(ev, e => { if (active) f(e); }, { signal: halt.signal }); // all listeners in this file are removed at once on stop
  { // try map options without touching maps.js: ?opt={"th":{"smooth":["waterGES"]}} merged into the map; review tool, nothing is kept
    const o = new URLSearchParams(location.search).get('opt'), fu = (a, b) => { for (const k in b) a[k] = b[k] && b[k].constructor === Object && a[k] && a[k].constructor === Object ? fu({ ...a[k] }, b[k]) : b[k]; return a; };
    // only on the map the address names: another one chosen from the menu is the real one. The map changes in place (the menu finds it in MAPS) and keeps M.trial, a short code of the options, for its own records
    if (o && !MAP_DEF.trial && new URLSearchParams(location.search).get('map') === MAP_DEF.id) { Object.assign(MAP_DEF, fu({ ...MAP_DEF }, JSON.parse(o))); MAP_DEF.trial = [...o].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7).toString(36); window.__trial = 1; }
  }
  const T = buildTrack(THREE, MAP_DEF), CARD = T.car, S = T.S, N = T.n, W = T.W, WS = W + (T.verge && +MAP_DEF.shoulder[0] || 0), V3 = THREE.Vector3, M = MAP_DEF, TH = M.th, HOME = M.host || M; // active map and its theme: see maps.js. HOME: the map the menus name; behind the title it is the one chosen, not the empty stand-in (see loader.js)
  const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const AUTO = /[?&]auto(?![a-z])/.test(location.search); // debug: the autopilot drives (the parameter ?auto alone: ?map=autoroute must not switch it on)
  // 0 outside the sector, 1 inside, linear ramps of `ramp` samples (2 m) before the entry / after the exit
  const span = (a0, a1, on) => (i, ramp) => { if (!on) return 0; const a = (i - a0 + N) % N, L = a1 - a0; return a < L ? 1 : Math.max(0, 1 - (a - L) / ramp, 1 - (N - a) / ramp); };
  const zone = span(T.t0, T.t1, T.tun), hot = span(T.h0, T.h1, true); // zone = tunnel (light, scenery); hot = hot sector (music)
  // ambient sound zones (amb field of the map, between two points of the track): 0 outside, 1 inside, 120 m fade at entry and exit
  const nearS = p => { if (M.twice) return T.at(M.pts.indexOf(p)); let b = 0, bd = 1e18; for (let i = 0; i < N; i++) { const d = (S[i].x - p[0] * M.sc) ** 2 + (S[i].z - p[1] * M.sc) ** 2; if (d < bd) { bd = d; b = i; } } return b; };
  const ambZ = (M.amb || []).map(([a, b]) => span(nearS(M.pts[a]), nearS(M.pts[b]), true)), ambAt = i => Math.max(0, ...ambZ.map(z => z(i, 60)));
  // th.seaSpray: [[point a, point b, strength], …]: between these track points, droplets land on the lens as in rain (spray from a fall, a river); absent: nothing
  const embZ = (TH.seaSpray || []).map(([a, b, k]) => [span(nearS(M.pts[a]), nearS(M.pts[b]), true), k]), embAt = i => Math.max(0, ...embZ.map(([z, k]) => k * z(i, 30)));
  // haze by zone (th.haze: [[point a, point b, start, end in metres], …]): between these two track points, the map's haze tightens, 180 m fade at entry and exit
  const hazeZ = (TH.haze || []).filter(z => z.length > 3).map(([a, b, n0, n1]) => [span(nearS(M.pts[a]), nearS(M.pts[b]), true), n0, n1]);
  const chevExcept = (TH.chevExcept || []).map(([a, b]) => span(nearS(M.pts[a]), nearS(M.pts[b]), true)); // th.chevExcept: [[point a, point b], …], no corner chevrons between these track points
  // rain (theme): strength per sample computed in sim.js (T.rainFx: zones [point a, point b, strength], 120 m fade); cut in tunnels at draw time
  const rainAt = i => T.rainFx[i];
  let tTraffic = 0; // time elapsed since the start: traffic clock (in a race it follows race.t, the clock the simulation places the trucks by)
  let seed = 7;
  const rnd = () => { seed = seed * 1664525 + 1013904223 >>> 0; return seed / 4294967296; };

  // ---------- light and retro rendering settings (everything is tuned here) ----------
  const NL = 20;        // light fixtures computed at the same time around the car (cost per pixel)
  const BRIGHT_GAIN = 0.75;   // strength of all light fixtures, headlights included
  const BRIGHT_STEP = 5;    // tunnels: one light fixture every BRIGHT_STEP samples (2 m), staggered left / right
  const QUANT = 32;     // final pass: levels per channel (a 15-bit console has 32); 0 = no quantisation
  const WEFT = 0.8;     // strength of the ordered Bayer dithering, 0 to 1
  const TUN_AMB = 0.55; // tunnels: share of ambient light on floor, walls and ceiling; the rest comes from the light fixtures
  const FAR = 1.3;     // view distance: each map's fog (maps.js, fogD) and the shadow range recede by as much
  const SHAKES = 0;    // vertex wobble like the first 3D consoles: pixel steps of the grid, 0 = none

  // ---------- visual styles to compare: ?style=<name> (no parameter: current rendering, unchanged) ----------
  // h: lines of the internal target (0 = those of the screen); z: the pass reads the depth (outlines); shakes / affine: vertices and textures like 32-bit consoles
  // pre / fx / ending: GLSL of the final pass — before reading (u = coordinate), on the scene's colour c, then after the HUD. No blur, no halo.
  const STYLES = {
    ending: { h: 540, fx: 'c = floor(c * 64. + bayer(v / px) * .35 + .5) / 64.;' },
    net: { h: 0, rawVal: 1 }, // the scene and the HUD, nothing else: not even the vignette
    ink: { h: 0, z: 1, fx: 'c = aplat(pow(c, vec3(.72)), 6.) + .03; c *= 1. - .95 * smoothstep(.007, .018, arete(u, px * 1.5));' },
    halftint: { h: 540, fx: `float l = sqrt(lum(c)) * 3.2, i = min(floor(l), 2.); vec2 g = mat2(.707, -.707, .707, .707) * v * ecr / (ecr.y / 200.);
      float pt = smoothstep(-.08, .08, l - i - length(fract(g) - .5) * 1.414);
      vec3 enc = mix(i < .5 ? pal[0] : i < 1.5 ? pal[1] : pal[2], i < .5 ? pal[1] : i < 1.5 ? pal[2] : pal[3], pt);
      c = c.r - max(c.g, c.b) > .22 ? pal[4] * (.55 + .45 * pt) : enc;` },
    cathodic: { h: 360, pre: 'u = u * 2. - 1.; u *= 1. + .028 * u.yx * u.yx; u = u * .5 + .5;',
      ending: `c *= 1.45 * (1. - .55 * smoothstep(.22, .5, abs(fract(u.y / px.y) - .5)));
      c *= mix(vec3(.72), vec3(1.2), vec3(equal(vec3(mod(floor(v.x * ecr.x), 3.)), vec3(0., 1., 2.))));
      if (u != clamp(u, 0., 1.)) c = vec3(0.);` },
    console32: { h: 360, shakes: 1, affine: .3, fx: 'c = floor(c * 32. + bayer(v / px) * .5 + .5) / 32.;' },
    piping: { h: 0, z: 1, fx: `float e = smoothstep(.007, .018, arete(u, px * 1.5)); c = aplat(c, 9.);
      c = mix(c, min(c * 2.6 + vec3(.1, .2, .26), 1.), e * (.4 + .6 * smoothstep(0., .012, W(u))));` },
  };
  // ingredients to dose one by one, alone or on top of a style: ?lines=540 (0 = screen) &aa=2 (supersampling, not a blur) &smooth=1 (filtered textures)
  // &levels=32&dither=.5 &outline=.9 (ink) &rim=.8 &shadows=.5 (0 to 1, lifts the darks) &contrast=1.2 &sharpen=.3 &shake=1 &blur=1&halo=1 (those of the current rendering)
  const Q = new URLSearchParams(location.search), P = k => +Q.get(k) || 0, G = k => P(k).toFixed(3);
  const ING = ['lignes', 'aa', 'smooth', 'levels', 'weft', 'contour', 'piping', 'shades', 'contrast', 'affine', 'shakes', 'softPuffs', 'halo'];
  const ST = STYLES[Q.get('style')] || ING.some(k => Q.has(k)) ? Object.assign({ h: 0 }, STYLES[Q.get('style')]) : null;
  if (ST) {
    for (const [k, c] of [['lignes', 'h'], ['affine', 'affine'], ['shakes', 'shakes']]) if (Q.has(k)) ST[c] = P(k);
    ST.aa = ST.h ? 1 : Math.max(1, Math.min(3, P('aa'))); // at full resolution only: enlarged, a smoothed target would be blurry
    ST.z = ST.z || P('contour') || P('piping'); const nv = P('levels') || (P('weft') ? 32 : 0);
    ST.fx = (P('softPuffs') || P('halo') ? `{ vec2 c0 = vec2(.5, .42), dd = u - c0; float ll = length(dd); vec3 a = vec3(0.);
        for (int i = 0; i < 8; i++) a += texture2D(t, c0 + dd * (1. - amt * ${G('softPuffs')} * ll * float(i) * .026)).rgb; c = a / 8.;
        for (int i = 0; i < 12; i++) { float an = float(i) * .5236, rr = 2. + 2.5 * mod(float(i), 3.); c += max(texture2D(t, u + vec2(cos(an), sin(an)) * rr * px).rgb - .5, 0.) * ${(P('halo') * TH.bloom).toFixed(3)}; } }` : '')
      + (ST.fx || '')
      + (P('shades') ? `c = pow(c, vec3(${(1 - 0.5 * P('shades')).toFixed(3)}));` : '')
      + (P('contrast') ? `c = clamp((c - .5) * ${G('contrast')} + .5, 0., 1.);` : '')
      + (nv ? `c = floor(c * ${nv.toFixed(1)} + bayer(v / px) * ${G('weft')} + .5) / ${nv.toFixed(1)};` : '')
      + (P('contour') ? `c *= 1. - ${G('contour')} * smoothstep(.007, .018, arete(u, px * 1.5));` : '')
      + (P('piping') ? `c = mix(c, min(c * 2.6 + vec3(.1, .2, .26), 1.), ${G('piping')} * smoothstep(.007, .018, arete(u, px * 1.5)));` : '');
  }
  // halftone: four inks from darkest to lightest, and one signal ink (lights, red neons), per map
  const PAL = { ville: [0x0a0614, 0x3a1a6a, 0xff3a8a, 0xfff0c8, 0xff2a3a], touge: [0x06100c, 0x1c4a3a, 0x7ab890, 0xfff2c8, 0xff5030], wangan: [0x060a16, 0x1a3a6a, 0xf0a040, 0xfff4d8, 0xff3030],
    orbital: [0x101820, 0x455762, 0xff962e, 0xeef4f6, 0x00d9ed],
    extinction: [0x262625, 0x5a4a38, 0xa9b97e, 0xf2e6c8, 0xe0562c], whiteout: [0x18212b, 0x264563, 0x88c3e5, 0xf4f1ea, 0xff632c],
    speedland: [0x263a48, 0x236e99, 0xe96b27, 0xeee3ca, 0xb73a35], extravaganza: [0x101d30, 0x5b3a5a, 0xd4af57, 0xf4e6ca, 0xe0384a], london: [0x161a1a, 0x4d6058, 0xc89a58, 0xf0e2c0, 0xe0482e],
    dante: [0x100c0e, 0x4a3430, 0xc87a40, 0xf0e4c8, 0x90d0f0],
    roomba: [0x2a160e, 0x613b28, 0xe96a19, 0xf3e9d1, 0xe8482e], steam: [0x14181a, 0x36533c, 0xb48b50, 0xf2e4c0, 0xe8482e], mekong: [0x10201e, 0x3a5a52, 0xc89a5a, 0xfff0cc, 0xe0482e], berlin: [0x14160f, 0x4a4c3a, 0xa9a088, 0xf2ecd8, 0xe0482e], paris: [0x100c14, 0x4a3a5a, 0xd89a70, 0xfff0d8, 0xe83a30], canal: [0x0c0a12, 0x5a2a4a, 0xf08a50, 0xfff0c0, 0xff3a40], stade: [0x0a0a14, 0x3a3060, 0xe8a030, 0xfff4d8, 0xe8362a], givre: [0x080e22, 0x2c4478, 0x8fb4e8, 0xf4f8ff, 0xe8482a], terre: [0x140c08, 0x6a3a1c, 0xe8903a, 0xfff0d0, 0xe8482a], perse: [0x141a3a, 0x5a3a78, 0xf08a3a, 0xfff0d0, 0xc8323c], barrage: [0x0e1012, 0x4a5a5a, 0xe8761e, 0xf4f0e0, 0xb5483c], chapada: [0x08140c, 0x1f5a2c, 0xe8b83a, 0xf2ecd0, 0xff5a3a], plage: [0x0a2a30, 0x0a7fa8, 0x19c7c9, 0xfff4e0, 0xff3d7f], rome: [0x1c1a26, 0x5a2a24, 0xc88d50, 0xf2e8d2, 0xb8231c], attempt: [0x06100c, 0x1c4a3a, 0x7ab890, 0xfff2c8, 0xff5030], egee: [0x0b2a40, 0x0b4970, 0x45abb4, 0xf7efe0, 0xd74e92], area51: [0x182431, 0x4d428d, 0xd69a72, 0xe8e9df, 0xf5aa75], piliers: [0x162e39, 0x30484b, 0x70c9df, 0xf0e8d8, 0xed8f89], volcan: [0x23292d, 0x194b72, 0xd88d72, 0xe8d9ac, 0xb75d43], lune: [0x0a0d16, 0x303c49, 0x526c80, 0xe8e2d0, 0xd78a40], autoroute: [0x0a2731, 0x264143, 0x29c0c4, 0xf0e6c8, 0xe97e56] }[M.id];

  // ---------- low-definition rendering: scene → 270p target → final pass (speed blur, HUD, scanlines) ----------
  const renderer = window.__rendered || (window.__rendered = new THREE.WebGLRenderer({ antialias: false })); // a single one for the whole session: it keeps the shaders from one map to the next
  renderer.debug.checkShaderErrors = AUTO; // reading the log of each shader held the page up while a map loads: only the tools read it
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.BasicShadowMap;
  // three r152+ converts colours (sRGB ↔ linear): the whole game is tuned by eye without conversion, so we turn it off to keep the same image
  THREE.ColorManagement.enabled = false; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  document.body.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  const FOG_OUT = new THREE.Color(TH.fog), FOG_IN = new THREE.Color(TH.tun ? TH.tun.fog : TH.fog), WHITE = new THREE.Color(0xffffff);
  scene.fog = new THREE.Fog(TH.fog, TH.fogD[0] * FAR, TH.fogD[1] * FAR);
  // th.haze = [[point a, point b, k], …]: between these control points, the fog range is multiplied by k (120 m fade); without it, nothing changes
  const HAZE = (TH.haze || []).some(z => z.length === 3) && (() => { const pi = k => { if (M.twice) return T.at(k); const [x, z] = M.pts[k]; let b = 0, bd = 1e18; S.forEach((q, i) => { const d = (q.x - x * M.sc) ** 2 + (q.z - z * M.sc) ** 2; if (d < bd) { bd = d; b = i; } }); return b; };
    const Z = TH.haze.filter(z => z.length === 3).map(([a, b, k]) => [pi(a), (pi(b) - pi(a) + N) % N, k]); return Float32Array.from({ length: N }, (_, i) => Z.reduce((f, [a, L, k]) => { const d = (i - a + N) % N, w = d < L ? 1 : Math.max(0, 1 - (d - L) / 60, 1 - (N - d) / 60); return Math.min(f, 1 - (1 - k) * w); }, 1)); })();
  // One "view" per player (just one in solo): everything specific to a camera. The scene, the renderer and the final-pass shader stay shared.
  // Each frame, the simulation advances once; then, for each view, viewFrame() sets the camera, light, fog and rain, draws its HUD, the scene into its target, and runs its final pass.
  // One more view = one call to freshView() (after the scenery is built: it copies the list of light fixtures and the rain seeds); frees() gives back the target and texture of each to the GPU.
  // The number of views is the number of players; it is set by players(n), further down (removeView() removes the last). With two, the views are stacked, player 1 on top, each on its 270-line grid: the canvas makes 540 of them.
  // A view is a player: its place (rank n, device, image input, lap count, "arrived"), its car (self) and its animated model (hu), plus what its camera looks at (car: self, unless eliminated in two-player).
  // VIEWS[0] is player 1: VIEWS[0].self is the game's car outside a race (there is no other "player's car" variable).
  // th.wetVisible (1, or a strength): the "damp" surf zones are seen like rain (MOTOR, ssr reflections), darker. MV = equivalent rain strength per sample (3 = full SURF.damp, as in sim.js)
  const MV = TH.wetVisible ? Float32Array.from(T.surf, q => 3 * (+TH.wetVisible) * Math.min(1, q.aq / 0.1)) : null, mouAt = i => MV ? Math.max(T.tun && (i - T.t0 + T.n) % T.n <= T.t1 - T.t0 ? 0 : T.rainFx[i], MV[i]) : T.rainFx[i]; // under the tunnel, rain does not wet the floor
  const SSR = T.rainFx.some(p => p > 0) || !!MV && MV.some(p => p > 0); // map where it rains somewhere: each view has its own depth and reflection pass (ssr)
  const WATER = 0.5; // alpha of the road in the target: 1 - WATER × wetness (written by illuminates, read by ssr); any other opaque writes 1
  const VIEWS = [], AA = ST ? ST.aa : 1, two = () => VIEWS.length > 1;
  const follows = (vu, c) => { vu.self = vu.car = c; vu.hu.hist.length = vu.hu.gR[0].length = vu.hu.gR[1].length = vu.hu.gOn[0] = vu.hu.gOn[1] = 0; vu.cth = c.th; vu.carY = S[c.idx].y; vu.result = null; vu.finished = vu.spec = false; vu.lap0 = [0, 0, 0]; }; // the view sits behind car c, race counters at zero: at the start, on return to the menu
  const freshView = () => {
    const rt = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, type: ST ? THREE.UnsignedByteType : THREE.HalfFloatType }); // without a style, the scene keeps what exceeds white: the final pass exposes it (eye adaptation)
    if (ST && ST.aa > 1) rt.texture.minFilter = rt.texture.magFilter = THREE.LinearFilter; // supersampling: the target is aa times finer, the final pass averages it
    if (SSR || !ST || ST.z) { rt.depthTexture = new THREE.DepthTexture(1, 1); rt.depthTexture.type = THREE.UnsignedIntType; } // without a style: the depth cuts the light rays (and serves reflections)
    // the HUD is drawn on a 2D canvas at the same resolution as the game, then composed in the final pass: a single pixel grid
    const rs = SSR ? new THREE.WebGLRenderTarget(1, 1, { minFilter: rt.texture.minFilter, magFilter: rt.texture.magFilter, depthBuffer: false, type: rt.texture.type }) : null; // the scene + its reflections computed on screen (see ssr)
    const hudC = document.createElement('canvas'), hudT = new THREE.CanvasTexture(hudC);
    hudT.minFilter = hudT.magFilter = THREE.NearestFilter;
    const hb = ST ? null : new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false, type: THREE.HalfFloatType }); // halo and rays, on the HUD grid (see halo)
    const vu = { cam: Object.assign(new THREE.PerspectiveCamera(70, 1, 0.5, 3000), { layers: Object.assign(new THREE.Layers(), { mask: 1 | 1 << 2 | 1 << 3 }) }), rt, rs, hb, eye: 0, hudC, hg: hudC.getContext('2d'), hudT, w: 480, rw: 480, // w: width of the HUD grid; rw: that of the target (the same without a style)
      self: null, hu: HUM[VIEWS.length], car: null, cth: 0, carY: 0, pitch: 0, roll: 0, // followed car; camera heading, height, pitch and roll smoothed
      lookA: 0, lookP: 0, lookT: 0, // free mouse camera: angle around the car, extra height, delay before it returns
      hit: 0, bump: 0, land: 0, stun: 0, push: 0, surge: 0, nit: 0, mg: 0, lm: 0, rc: 0, ru: 0, climb: 0, // impacts on the followed car during the frame; shake, nitro fade, mega boost fade, tunnel fade
      gear: 0, shiftT: 0, rpm: 0.3, load: 0, spool: 0, up: 0, peak: new Float32Array(EQN), // gear and rpm shown (drivetrain), gauge peaks
      result: null, splitMsg: null, // HUD banners: lap completed, gap to the sector
      n: VIEWS.length, periph: '', inp: null, gas: 0, rev: 0, // player's rank (0 = top); their device ('' = solo: whole keyboard and the retained controller), their input of the frame; revs held on the grid (LAUNCH, sim.js)
      finished: false, spec: false, lap0: null, // race: arrived or exited; spec: eliminated, the view looks at the leader (vu.car is no longer the player's car, which stays vu.self); counters at the start of the lap (skids, nitro uses, walls) — reset by follows()
      brightIdx: -1, brights: BRIGHTS.map(l => ({ l, d: 0 })), // light fixtures sorted by distance to the followed car
      rainO: [0, 0, 0], splP: new Float32Array(SN * 3), splA: splA.slice(), splD: new Float32Array(SN) }; // drops (their cumulative offset, see rain) and impacts: same starting draws for all views, rnd is not drawn
    follows(vu, VIEWS.length ? VIEWS[0].self : newCar(T)); VIEWS.push(vu); resize(); return vu; // a view added (in the menu) follows player 1's car, like all views outside a race
  };
  const renderView = vu => { vu.rt.dispose(); if (vu.wr) vu.wr.dispose(); if (vu.rs) vu.rs.dispose(); if (vu.hb) vu.hb.dispose(); if (vu.rt.depthTexture) vu.rt.depthTexture.dispose(); vu.hudT.dispose(); if (vu.shadows) { vu.shadows.C.dispose(); if (sun.shadow.map === vu.shadows.map) sun.shadow.map = null; if (vu.shadows.map) { vu.shadows.map.depthTexture.dispose(); vu.shadows.map.dispose(); } } }; // what a view holds on the GPU (its HUD canvas is not in the page)
  const removeView = () => { const vu = VIEWS.pop(); vu.hu.tr.visible = false; renderView(vu); resize(); }; // its trails are no longer held by any view
  let COM = false; // split screen: several views share the window (see players)
  // M.real (sim.js): what stands or flies near a car is worked out on the plan, as on any map, then carried to the real road with that car. REAL null: nothing of this runs
  const REAL = T.real, moveOf = (c, m = new THREE.Matrix4()) => m.fromArray(realCarry(T, c)), carried = (g, c) => { if (REAL) g.applyMatrix4(moveOf(c)); }, MOVER = new THREE.Matrix4(); let moving = false;
  const mover = c => { moving = !!(REAL && c); if (moving) moveOf(c, MOVER); }; // from here on, what is emitted goes with c; mover(null): it stays where it is said
  const moved = (x, y, z, vx, vy, vz) => { const e = MOVER.elements; return [0, 1, 2].map(j => e[j] * x + e[4 + j] * y + e[8 + j] * z + e[12 + j]).concat([0, 1, 2].map(j => e[j] * vx + e[4 + j] * vy + e[8 + j] * vz)); };
  const spotOf = c => REAL ? model(c).position : c; // where a car is in the world
  let hg = null; // 2D context of the HUD being drawn (the view's), for txt, panel, tag
  // air in front of the lens, common to both final passes: read offset of the image (xy) and darkening (z)
  // gt[i] = droplet on the lens (centre, radius in screen height, vertical stretch): it shows the image behind it flipped and shrunk, dark edge
  const AIR = `uniform vec4 gt[8];
      vec3 air(vec2 v, vec2 px){ vec3 o = vec3(0., 0., 1.); vec2 as = vec2(px.y / px.x, 1.);
        for (int i = 0; i < 8; i++) { vec4 g = gt[i]; if (g.z <= 0.) continue; vec2 q = (v - g.xy) * as / g.z; q.y /= g.w; float r2 = dot(q, q);
          if (r2 < 1.) { o.xy += -(v - g.xy) * (1.6 + .4 * r2); o.z *= 1. - .3 * r2 * r2; } }
        return o; }`;
  // exposure of the final pass. Above 1 (the eye still adapted to the dark: tunnel exit, the outside seen from inside) it is a veil rather than a gain (1 - (1 - c)^e): dark tones are multiplied by e, light ones are pushed towards white without clipping, so the road keeps its marks in the glare. Identity at e = 1.
  const EXPO = 'vec3 expo(vec3 c, float e){ return e > 1. ? 1. - pow(1. - min(c, 1.), vec3(e)) : min(c * e, 1.); }';
  const post = new THREE.ShaderMaterial({
    uniforms: { t: { value: null }, h: { value: null }, hb: { value: null }, dz: { value: null }, ex: { value: 1 }, amt: { value: 0 }, ab: { value: 0 }, vig: { value: 0 }, res: { value: 270 }, bloom: { value: TH.bloom }, scan: { value: TH.scan }, px: { value: new THREE.Vector2(1 / 480, 1 / 270) },
      gt: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) },
      ray: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, rayC: { value: [0, 1, 2, 3].map(() => new THREE.Color(0)) } }, // rays: screen position (xy), source depth (z), 1 / halo radius² (w); colour × strength
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform sampler2D t, h, hb; uniform float amt, ab, vig, res, scan, ex; uniform vec2 px; varying vec2 v; ${AIR} ${EXPO}
      float b2(vec2 a){ a = floor(a); return fract(a.x / 2. + a.y * a.y * .75); } // 4×4 Bayer matrix, built recursively
      void main(){
        float e = ex; // exposure: the eye (see TUN and renderView)
        vec3 ai = air(v, px); vec2 w = v + ai.xy, c0 = vec2(.5, .42), d = w - c0; float l = length(d); vec3 c = vec3(0.);
        // radial blur: zero at the centre, strong at the edges, proportional to speed; as many samples as texels crossed (8 at most): a blur of less than one pixel
        // (at the centre, below 130 km/h) read the same texel 8 times, a third of the cost of the pass
        float nf = clamp(ceil(length(d * amt * l * .182 / px)) + 1., 1., 8.), pas = nf > 1. ? amt * l * .182 / (nf - 1.) : 0.;
        for (int i = 0; i < 8; i++) { if (float(i) >= nf) break;
          vec2 u = c0 + d * (1. - pas * float(i));
          c += expo(vec3(texture2D(t, u + d * ab).r, texture2D(t, u).g, texture2D(t, u - d * ab).b), e); // + chromatic aberration; exposed and clipped to white, sample by sample like the old 8-bit target
        }
        c /= nf;
        c += texture2D(hb, v).rgb; // halo and rays, computed once per cell of the grid (see halo)
        c *= ai.z; // darkened under the drops
        ${QUANT ? `vec2 q = v / px; c = floor(c * ${QUANT}. + (b2(.5 * q) * .25 + b2(q) - .5) * ${WEFT.toFixed(2)} + .5) / ${QUANT}.; // colours reduced and dithered, on the game's pixel grid` : ''}
        vec4 hd = texture2D(h, v); c = mix(c, hd.rgb, hd.a);
        c *= 1. - scan * mod(floor(v.y * res), 2.); // scanlines aligned on the grid
        c *= max(0., 1. - (.9 + .7 * vig) * l * l);  // vignette, tightened by speed and nitro
        gl_FragColor = vec4(c, 1.);
      }`,
  });
  const postScene = new THREE.Scene(), postCam = new THREE.Camera(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post);
  quad.frustumCulled = false; postScene.add(quad);
  // halo and light rays: they do not change from one scene line to the next within a cell of the 270 grid; computed here once per cell (a quarter of the pixels), the final pass reads them back (th.bloom, rays: see post)
  const halo = new THREE.ShaderMaterial({ uniforms: post.uniforms, vertexShader: post.vertexShader, depthTest: false, depthWrite: false,
    fragmentShader: `uniform sampler2D t, dz; uniform float bloom, ex; uniform vec2 px; uniform vec4 ray[4]; uniform vec3 rayC[4]; varying vec2 v; ${AIR} ${EXPO}
      void main(){
        float e = ex; vec3 ai = air(v, px); vec2 w = v + ai.xy;
        vec3 bl = vec3(0.); // halo: adds what exceeds a brightness threshold, sampled in a ring
        for (int i = 0; i < 12; i++) { float a = float(i) * .5236, rr = 2. + 2.5 * mod(float(i), 3.); bl += max(expo(texture2D(t, w + vec2(cos(a), sin(a)) * rr * px).rgb, e) - .5, 0.); }
        vec3 ry = vec3(0.); float j = fract(52.98 * fract(dot(v / px, vec2(.0671, .0058)))); // light rays: a halo around each source, masked by what is in front of it, stretched towards the pixel; per-pixel offset, grain rather than steps
        for (int k = 0; k < 4; k++) if (rayC[k] != vec3(0.)) {
          vec2 s = ray[k].xy, dd = (s - v) / 12., q; float f = 0.;
          for (int i = 0; i < 12; i++) { vec2 u = v + dd * (float(i) + j); q = (u - s) * vec2(px.y / px.x, 1.); f += step(ray[k].z, texture2D(dz, u).x) * exp(-dot(q, q) * ray[k].w); }
          q = (v - s) * vec2(px.y / px.x, 1.); ry += rayC[k] * f * max(0., 1. - 1.4 * length(q)); // range: a little more than half the screen height
        }
        gl_FragColor = vec4(bl * bloom + ry * e / 12., 1.);
      }` });
  const haloScene = new THREE.Scene(); haloScene.add(Object.assign(new THREE.Mesh(quad.geometry, halo), { frustumCulled: false }));
  // reflections of the wet road computed on screen: between the scene and the final pass. The road writes into the target's alpha how wet it is
  // (1 = dry, 0.5 = soaked, see illuminates); for each of its pixels the reflected ray is followed through the view's depth, and the colour it meets is added:
  // cars, neons, tail lights. What the ray does not find on screen (the sky, what is out of frame) stays with the ribbons and stretched reflections of the dynamic light.
  const RIDES = '.011'; // slope of each of the four ripple waves on standing water (th.reflectionWater)
  const ssr = new THREE.ShaderMaterial({
    uniforms: { t: { value: null }, dz: { value: null }, P: { value: new THREE.Matrix4() }, Pi: { value: new THREE.Matrix4() }, up: { value: new V3() }, px: { value: new THREE.Vector2() }, pe: { value: TH.reflectionSlope ? 1 : 0 }, fz: { value: +TH.reflectionWater || 0 }, cw: { value: new THREE.Matrix4() }, ri: { value: new THREE.Vector4() } },
    vertexShader: post.vertexShader,
    fragmentShader: `uniform sampler2D t, dz; uniform mat4 P, Pi; uniform vec3 up; uniform vec2 px; uniform float pe, fz; uniform mat4 cw; uniform vec4 ri; varying vec2 v;
      vec3 vpos(vec2 u){ vec4 p = Pi * vec4(u * 2. - 1., texture2D(dz, u).x * 2. - 1., 1.); return p.xyz / p.w; } // position in the camera's frame
      vec3 ride(vec2 x, vec2 d, float f, float om){ float ph = dot(x, d) * f + ri.x * om, k = smoothstep(.7, 2., fwidth(ph)); return vec3(d * cos(ph) * (1. - k), k); } // one wave's slope; where a pixel spans too much of its phase it fades instead of shimmering, and z says by how much
      vec2 ecran(vec3 q){ vec4 c = P * vec4(q, 1.); return c.xy / c.w * .5 + .5; }
      void main(){
        vec4 c = texture2D(t, v); float w = c.a > ${(0.95 - WATER).toFixed(2)} && c.a < .99 ? (1. - c.a) / ${WATER.toFixed(2)} : 0., trouve = 0.;
        if (w > 0.) {
          vec3 p = vpos(v), e = normalize(p), nn = up; float et = 2.; // th.reflectionSlope: the mirror is the road surface itself (normal taken from depth) and not the horizontal plane; far away, where depth lacks precision, it falls back to vertical
          if (pe > 0.) { vec3 g = normalize(cross(dFdx(p), dFdy(p))); if (dot(g, up) < 0.) g = -g; if (dot(g, up) > .93) nn = normalize(mix(g, up, smoothstep(30., 90., -p.z))); }
          if (fz > 0.) { // th.reflectionWater: ripples of a light wind tilt the mirror (cw: the camera's world matrix; ri: time, then x, z and strength of the wake around the view's car)
            vec2 x = (cw * vec4(p, 1.)).xz; vec3 sl = ride(x, vec2(.87, .5), 4.6, 1.9) + ride(x, vec2(-.34, .94), 2.9, 1.4) + ride(x, vec2(.64, -.77), 1.7, 1.) + ride(x, vec2(-.98, -.17), .9, .7);
            et += sl.z * 1.2; sl.xy *= ${RIDES} * (1. + ri.w * exp(-dot(x - ri.yz, x - ri.yz) / 30.)); nn = normalize(vec3(sl.x, 1., sl.y) * mat3(cw)); // the waves too fine to draw smear the reflection taller instead (et)
          }
          vec3 r = reflect(e, nn), q = p; float s = .4, a = 0., b = 0.; vec2 h = vec2(-1.);
          for (int i = 0; i < 22; i++) { // steps that grow longer: 0.4 m at the start, over 300 m at the end
            b = a; a += s; s *= 1.28; q = p + r * a; vec2 u = ecran(q);
            if (q.z > -.5 || u.x < 0. || u.x > 1. || u.y < 0. || u.y > 1.) break;
            float z = vpos(u).z;
            if (q.z < z && q.z > z - max(1.2, s * 2.)) { // the ray has just passed behind a surface, within one thickness: tighten between the last two steps
              for (int j = 0; j < 5; j++) { float m = (a + b) * .5; vec2 um = ecran(p + r * m); if (p.z + r.z * m < vpos(um).z) a = m; else b = m; }
              h = ecran(p + r * a); break;
            }
          }
          if (h.x >= 0.) {
            vec3 f = vec3(0.); for (int k = -2; k < 2; k++) f += texture2D(t, h + vec2(0., (float(k) + .5) * et * px.y)).rgb; // stretched vertically, like a reflection on water
            vec2 bd = min(h, 1. - h); trouve = smoothstep(0., .08, min(bd.x, bd.y)) * (1. - smoothstep(60., 320., a)); // fades out at the edge of the image and in the distance
            float fr = .25 + .75 * pow(1. - max(dot(-e, up), 0.), 3.); // Fresnel: seen at grazing angle, the road is a mirror
            // th.reflectionWater (standing water, strength): what still water really returns (Schlick, 2 % seen from above, a mirror at grazing angle), in place of the surface's own colour instead of added to it
            if (fz > 0.) c.rgb = mix(c.rgb, f * .25, min(1., fz * (.02 + .98 * pow(1. - max(dot(-e, nn), 0.), 5.))) * w * trouve);
            else c.rgb += f * .12 * w * fr * trouve;
          }
        }
        gl_FragColor = vec4(c.rgb, 1. - trouve); // alpha: 0 where the reflection is found; the fallback ribbons add nothing there (see fallback)
      }`,
  });
  // fallback ribbons: drawn after ssr in the same target, weighted by its alpha, hidden by what is in front of them in the scene's depth
  const FALLBACK = { rDz: { value: null }, rRes: { value: new THREE.Vector2() } }, fallbackScene = new THREE.Scene();
  const ssrScene = new THREE.Scene(), ssrQuad = new THREE.Mesh(quad.geometry, ssr); ssrQuad.frustumCulled = false; ssrScene.add(ssrQuad);
  // eye adaptation (without a style): tunnels are painted as seen by an eye already adapted to the dark; the "true" light there is TUN times weaker.
  // vu.eye = log of the light the view's eye is adapted to (0 outside, log TUN adapted to the tunnel). What is outdoors is shown × 1 / eye light, what is indoors (indoor mask) × TUN / eye light:
  // from outside the tunnel is a dark mouth; on entry it stays too dark, then the eye adjusts and it becomes the painted scene; from inside the exit is a bright patch; on leaving, the outside dazzles (at most × GLARE, soft knee: see EXPO) then settles. Always a ramp of 1 to 2 s.
  const TUN = 0.4, EYE_N = 0.7, EYE_C = 0.8, GLARE = 2.5; // true light of tunnels; eye time constants (s) towards dark, towards bright; cap of the dazzle; th.eye = { tun, blackM, clair, glare } replaces them for a map
  if (ST) { // final pass for styles: the scene as is, the style's effect, the HUD (always on its 270-line grid), a light vignette
    Object.assign(post.uniforms, { dz: { value: null }, scr: { value: new THREE.Vector2(1, 1) }, pallet: { value: PAL.map(c => new THREE.Color(c)) } });
    post.fragmentShader = `uniform sampler2D t, h, dz; uniform float amt, vig; uniform vec2 px, ecr; uniform vec3 pal[5]; varying vec2 v; ${AIR}
      float b2(vec2 a){ a = floor(a); return fract(a.x / 2. + a.y * a.y * .75); }
      float bayer(vec2 q){ return b2(.5 * q) * .25 + b2(q) - .5; }
      float lum(vec3 c){ return dot(c, vec3(.3, .59, .11)); }
      vec3 aplat(vec3 c, float n){ float g = sqrt(max(lum(c), 1e-4)), a = (floor(g * n) + .5) / n; return c * (a * a / (g * g)); } // brightness steps, hue kept
      float W(vec2 u){ return 1. - texture2D(dz, u).x; } // proportional to 1 / distance: affine on screen over a flat facet
      float arete(vec2 u, vec2 e){ float w = W(u); // curvature of W: zero on a facet, strong at a silhouette or a fold
        return (abs(W(u + vec2(e.x, 0.)) + W(u - vec2(e.x, 0.)) - 2. * w) + abs(W(u + vec2(0., e.y)) + W(u - vec2(0., e.y)) - 2. * w)) / max(w, 1e-6); }
      void main(){
        vec3 ai = air(v, px); vec2 u = v; ${ST.pre || ''} vec2 uh = u; u += ai.xy; // the HUD stays sharp: only the scene passes through the air
        vec3 c = texture2D(t, u).rgb * ai.z; ${ST.fx || ''}
        vec4 hd = texture2D(h, uh); c = mix(c, hd.rgb, hd.a); ${ST.ending || ''}
        ${ST.rawVal ? '' : 'vec2 d = v - vec2(.5, .42); c *= max(0., 1. - (.35 + .7 * vig) * dot(d, d));'}
        gl_FragColor = vec4(c, 1.);
      }`;
  }
  const grid = n => n > 2 ? [2, 2] : [1, n]; // columns × rows of views; at 3, the bottom-right cell stays black
  let RH = 270; const HH = 270, KL = ST ? 1 : 2; // KL: scene lines per HUD grid line (540 lines; the HUD and final-pass effects stay on the 270 grid)
  // vu.w × HH: HUD grid of a view; vu.rw × RH: its target (the same without a style); all views have the same lines
  const resize = () => {
    const OW = Math.round(innerWidth * devicePixelRatio), OH = Math.round(innerHeight * devicePixelRatio), k = ST ? (ST.h || OH) / HH * AA : KL, n = VIEWS.length; RH = Math.round(HH * k);
    const [cols, rows] = grid(n);
    for (const vu of VIEWS) { // each view takes a cell of the grid (at 2: stacked strips; at 3 or 4: 2 × 2): its grid width follows that cell's aspect, within the solo bounds, the height multiplied by the cell's elongation (a strip is n times more elongated than the screen: capped at 960, it stretched as soon as the screen went past 16/9)
      vu.w = clamp(Math.round(HH * rows / cols * innerWidth / (innerHeight || 1)), 360, 960 * rows / cols); vu.rw = Math.round(vu.w * k); vu.ox = 0; vu.hw = vu.w;
      vu.rt.setSize(vu.rw, RH); if (vu.rs) vu.rs.setSize(vu.rw, RH); if (vu.hb) vu.hb.setSize(vu.w, HH); if (vu.hudC.width !== vu.w) vu.hudT.dispose(); vu.hudC.width = vu.w; vu.hudC.height = HH; vu.hg.f_ = null; vu.cam.aspect = vu.w / HH; vu.cam.updateProjectionMatrix(); // three.js allocates the texture once at its first size: a wider or narrower HUD needs a new one, or the old image stays on the right
    }
    if (ST) { renderer.setSize(OW, OH, false); post.uniforms.scr.value.set(OW, OH); } else if (n) renderer.setSize(VIEWS[0].w * cols * KL, HH * rows * KL, false);
    renderer.setScissorTest(n > 1); // with two players, each view's final pass only touches its own strip (see viewFrame)
    if (n === 1) touchLayout(VIEWS[0]);
  };
  addEventListener('resize', resize); addEventListener('orientationchange', resize); // the second for a half turn: same size, the notch on the other side
  // Touch (devices.js): where the controls are, solo view. Between the minimap and the speed panel, on the right: NITRO above GLISSE, close enough for one thumb to hold both, FREIN apart on their left;
  // RESET (back on track, held 0.5 s) above FREIN, smaller. PAUSE beside the minimap, under it on a 4:3 screen, where the buttons shrink to stay clear of it. TL: HUD units from the notch's edge, to draw them; TZ: the same in CSS pixels, for devices.js.
  const SAFE = [0, 0], TL = [], TZ = { half: 0, buttons: [] }, TZP = { half: 0, buttons: [] }; // SAFE: notch, left and right, in CSS pixels · TZP: PAUSE alone, once the player has finished
  const touchLayout = vu => {
    const css = getComputedStyle(document.documentElement), kx = innerWidth / vu.w, k = innerHeight / HH; ['--safe-l', '--safe-r'].forEach((p, i) => { SAFE[i] = parseFloat(css.getPropertyValue(p)) || 0; });
    vu.ox = Math.round(SAFE[0] / kx); vu.hw = vu.w - vu.ox - Math.round(SAFE[1] / kx);
    const HW = vu.hw, wide = HW >= 440, d = Math.min(wide ? 44 : 26, 72 / k), x = HW - 6 - d / 2, y = 173 - d / 2; // 44 units: 52 to 70 px on a phone; no larger than a thumb on a tablet
    TL.length = 0; TL.push({ k: 'nitro', s: 'NITRO', x, y: y - d - 6, r: d / 2 }, { k: 'hand', s: 'GLISSE', x, y, r: d / 2 }, { k: 'brake', s: 'FREIN', x: x - d - 18, y, r: d / 2 }, { k: 'back', s: 'RESET', x: x - d - 18, y: y - d - 6 - d * 0.09, r: d * 0.41 }, { k: 'pause', s: '', x: wide ? HW - 122 : HW - 88, y: wide ? 20 : 92, r: 14 });
    TZ.buttons = TL.map(b => ({ k: b.k, x: (vu.ox + b.x) * kx, y: b.y * k, r: b.r * k })); TZ.half = TZP.half = (vu.ox + HW / 2) * kx; TZP.buttons = TZ.buttons.filter(b => b.k === 'pause');
  };

  const smooth = t => { t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; return t; }; // linear filtering and mipmaps: ?smooth=1 everywhere, th.smooth or mat(…, { smooth: 1 }) for one map
  const tex = (w, h, draw, label) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d', { willReadFrequently: label === 'livery' || label === 'wheelCar' }));
    const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); // MipmapLinear: blends between two mipmap levels, no more step lines moving across the ground with the camera; anisotropy at the graphics card's maximum: without it, the mipmap steps of the ground seen at grazing angles move with the car, at 10-100 m (you think you see the textures loading); never linear filtering, except ?smooth=1
    if (P('smooth') || label && TH.smooth && TH.smooth.includes(label)) smooth(t);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  };
  const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };

  // ---------- the three scenery entities: textures.js (the look), shapes.js (the geometry), and placement — here for the track and city, scenery-<map>.js for the other maps ----------
  const speckle = (g, n, c, h = 1, H = 64) => { for (let i = 0; i < n; i++) R(g, c, rnd() * 64 | 0, rnd() * H | 0, 1, h); };
  const veil = (g, a, f) => { g.globalAlpha = a; f(); g.globalAlpha = 1; }; // draws in transparency: grime and wear on top of any tint
  // texture name → its name before the English rename: the noise seed stays the same, so every texture looks exactly as it did
  const SEED_NAME = { paint: 'peinture', neonYellow: 'neonJaune', lampObj: 'lampe', lightRed: 'feuRouge', reflector: 'catadioptre', blinker: 'clignotant', lantern: 'lanterne', lampCanal: 'lampeCanal', concreteDark: 'betonSombre', concretePart: 'beton', concreteGray: 'betonGris', whiteBridge: 'blancPont', chalk: 'craie', stone: 'pierre', steelMat: 'acier', matGray: 'matGris', gantryGray: 'portiqueGris', castiron: 'fonte', iron: 'fer', pylonMat: 'pylone', asphalt: 'bitume', plain: 'plaine', trunk: 'tronc', trunkPalmtree: 'troncPalmier', cedar: 'cedre', foliage: 'feuillage', frond: 'palme', paneDark: 'vitreSombre', tin: 'tole', bodywork: 'carrosserie', lacquer: 'laque', warehouse: 'entrepot', metalPale: 'metalClair', wheelPart: 'roue', tire: 'pneu', radiator: 'calandre', stainless: 'inox', boards: 'planches', coil: 'bobine', strap: 'sangle', cargo: 'cargaison', lattice: 'treillis', shutters: 'persiennes', gondola: 'nacelle', lightsLane: 'feuxVoie', park: 'parc', stucco: 'crepi', brick: 'brique', tinRoof: 'toleToit', skyDef: 'ciel', orb: 'astre', roadway: 'chaussee', roadwayFine: 'chausseeFine', wallFace: 'paroi', ceiling: 'plafond', guardrail: 'glissiere', checker: 'damier', gradient: 'degrade', screenAd: 'ecranPub', streets: 'rues', casements: 'fenetres', casementsLit: 'fenetresAllumees', signboard: 'enseigne', towerFar: 'tourLoin', noise: 'bruit', written: 'ecrit', showcase: 'vitrine', dispenser: 'distributeur', pumpPetrol: 'pompeEssence', striping: 'rayures', signRoad: 'panneauRoute', towerWindows: 'tourFenetres', sidewalk: 'trottoir', slabConcrete: 'dalleBeton', mural: 'fresque', latticeGantry: 'treillisPortique', checkerStripe: 'damierBande', bannerLabel: 'bandeauNom', waterVivid: 'eauVive', rockSnow: 'rocNeige', bannerJump: 'banderoleSaut', cobbles: 'paves', slabs: 'dalles', granite: 'granit', posters: 'affiches', shopfront: 'devanture', clothStriped: 'toileRayee', kiosk: 'kiosque', pink: 'rose', lead: 'plomb', wallGothic: 'murGothique', wallFaceParis: 'paroiParis', ceilingParis: 'plafondParis', crowd: 'foule', vipBoxes: 'loges', steps: 'marches', streamer: 'banderole', grating: 'grillage', lawn: 'gazon', garageOpen: 'garageOuvert', ranking: 'classement', pylonTimer: 'pyloneChrono', terreBeaten: 'terreBattue', faceArena: 'paroiArene', bannerStade: 'banderoleStade', roofArena: 'toitArene', bannerSupporter: 'banderoleSupporter', mud: 'boue', boardStade: 'tableauStade', flame: 'flamme', beam: 'faisceau', screenGiant: 'ecranGeant', snowVirgin: 'neigeVierge', iceVivid: 'glaceVive', rockSnowFar: 'rocNeigeLoin', firSnow: 'sapinNeige', rockGivre: 'rocGivre', terreOchre: 'terreOcre', cliffOchre: 'falaiseOcre', straw: 'paille', tilesCanal: 'tuilesCanal', waterGue: 'eauGue', foam: 'ecume', mudGue: 'boueGue', terreCircuit: 'terrePiste', embankCircuit: 'talusPiste', lavender: 'lavande', bannerRallye: 'banderoleRallye', roadwayTerre: 'chausseeTerre', haze: 'brume', diamond: 'losange', vermilion: 'vermillon', stoneMoss: 'pierreMousse', furCoat: 'pelage', tileTemple: 'tuileTemple', woodTemple: 'boisTemple', gravel: 'gravier', slabsQuay: 'dallesQuai', groundPort: 'solPort', streetVille: 'rueVille', rockGES: 'rocheGES', groundGES: 'solGES', signK: 'panneauK', signKbright: 'panneauKlum', vatGroup: 'cuveGroupe', barkB: 'ecorceB', leavesB: 'feuillesB', needles: 'aiguilles', concretePO2: 'betonPO2', foamGES: 'ecumeGES', netting: 'filet', stripeOrange: 'bandeOrange', signSpd: 'panneauVit', bollardGES: 'borneGES', groundHangar: 'solHalle', concreteGES: 'betonGES', baysHangar: 'baiesHalle', mosaic: 'mosaique', letters: 'lettres', waterGES: 'eauGES', burst: 'gerbe', laneGES: 'voieGES', hazeGES: 'brumeGES', tinOrange: 'toleOrange', conifer: 'conifere', railing: 'gardeCorps', muralBarrage: 'fresqueBarrage', doorStar: 'porteEtoile', roadwayGES: 'chausseeGES', rugEdge: 'tapisBord', rugAlley: 'tapisAllee', paving: 'dallage', slabsPerse: 'dallesPerse', nichesGarden: 'nichesJardin', wallTerre: 'murTerre', frieze: 'frise', ceramic: 'faience', fluting: 'cannelure', sculpts: 'sculpte', wings: 'ailes', awning: 'auvent', stepsPerse: 'marchesPerse', palace: 'palais', cliff: 'falaise', equipment: 'appareil', facadeRaw: 'facadeCrue', strata: 'strates', lionBull: 'lionTaureau', brickRaw: 'briqueCrue', wallHall: 'murSalle', doorStone: 'portePierre', ceilingCedar: 'plafondCedre', vault: 'voute', rug: 'tapis', field: 'champ', flowerbed: 'parterre', tent: 'tente', leafShade: 'feuilleOmbre', leafCanopy: 'feuilleCanopee', leafSun: 'feuilleSoleil', leafFar: 'feuilleLoin', palmJungle: 'palmeJungle', barkJungle: 'ecorceJungle', litterMoss: 'litiereMousse', rockMoss: 'rocheMousse', siltPebbles: 'vaseGalets', waterJade: 'eauJade', waterMarsh: 'eauMarais', dropWire: 'chuteFil', rockCave: 'rocheGrotte', vaultCave: 'vouteGrotte', waterDrop: 'eauChute', foamBasin: 'ecumeBassin', sparkles: 'paillettes', slabsJungle: 'dallesJungle', slabsEdge: 'dallesBord', curbMoss: 'bordureMousse', stoneCity: 'pierreCite', stonePale: 'pierreClaire', stoneShade: 'pierreOmbre', plinthBlack: 'socleNoir', clothTent: 'toileTente', boardsBridge: 'planchesPont', bamboo: 'bambou', noiseFine: 'bruitFin', sandDry: 'sableSec', sandHard: 'sableDur', seaTurquoise: 'merTurquoise', seaWide: 'merLarge', foamSea: 'ecumeMer', slabsStreet: 'dallesRue', tiling: 'carrelage', thatch: 'chaume', limestone: 'calcaire', waterCenote: 'eauCenote', vines: 'lianes', groundGarrigue: 'solGarrigue', arcRadius: 'rayon', sandDamp: 'sableMouille', seaEdge: 'merBord', sandTraces: 'tracesSable', waterLagoon: 'eauLagune', riprap: 'enrochement', faceCave: 'paroiGrotte', waterCave: 'eauGrotte', roots: 'racines', rayCone: 'rayonCone', stain: 'tache', leavesMangrove: 'feuillesMangle', nettingVolley: 'filetVoley', rayStrong: 'rayonFort', raySoft: 'rayonDoux', streamerPlage: 'banderolePlage', bulbs: 'ampoules', pavingQuinta: 'dallageQuinta', boardsQuay: 'planchesMuelle', stuccoPale: 'crepiClair', foamWide: 'ecumeLarge', caustic: 'caustique', livery: 'livree', wheelCar: 'roueVoiture', carTrim: 'garniture', bakery: 'boulangerie', bookshop: 'librairie', pharmacy: 'pharmacie', florist: 'fleuriste', cheeseShop: 'fromagerie', butcher: 'boucherie' };
  const tx = (label, ...a) => { // one catalogue drawing, drawn fresh on each call; rand = the texture's own randomness, seeded by its name: it does not shift rnd, so not the scenery
    if (typeof TEXTURES[label] !== 'function') throw new Error('Missing texture: ' + label);
    const [w, h, d, tile] = TEXTURES[label](...a); let s = 7; for (const ch of (SEED_NAME[label] || label) + a.map(x => SEED_NAME[x] || x)) s = Math.imul(s ^ ch.charCodeAt(0), 16777619) >>> 0;
    const t = tex(w, h, g => d(g, { R, rnd, veil, speckle, rand: () => (s = s * 1664525 + 1013904223 >>> 0) / 4294967296 }), label); t.tile = tile; return t;
  };
  // a material: a catalogue texture (flat colour or drawing) and the way renderClip draws it. Options: emis = self-lit, c = tint,
  // retro / gloss = retroreflective / glossy (dynamic light), rep = repeat, net = without mipmaps, and all those of three's materials
  const mat = (label, o = {}, ...a) => {
    const { emis: lu, c, retroRefl: re, gloss: gl, rep, net, smooth: li, ...three } = o, e = TEXTURES[label], p = typeof e === 'number' ? { color: c === undefined ? e : c } : { map: tx(label, ...a) };
    if (p.map && c !== undefined) p.color = c; if (rep) p.map.repeat.set(...rep); if (li && p.map) smooth(p.map); if (net) p.map.minFilter = THREE.NearestFilter;
    const m = new THREE[lu ? 'MeshBasicMaterial' : 'MeshLambertMaterial'](Object.assign(p, three));
    m.userData.label = label; if (p.map) m.userData.tile = p.map.tile; if (re) retroRefl(m, re); if (gl) gloss(m, gl); return m; // label: tells the destruction what it is made of (damage-scenery.js)
  };
  // density: on a box, a tiled texture repeats every `tile` metres instead of stretching over each face (BoxGeometry faces: ±x, ±y, ±z)
  const clothe = (g, m) => {
    const t = m && m.userData.tile, dm = g.userData.dim;
    if (t && dm && !g.userData.dressed) { g.userData.dressed = 1; const uv = g.attributes.uv, [w, h, d] = dm; for (let i = 0; i < uv.count; i++) { const f = i >> 3; uv.setXY(i, uv.getX(i) * (f ? w : d) / t, uv.getY(i) * (f === 1 ? d : h) / t); } }
    return g;
  };
  const geo = (label, ...a) => PLACERS.named(label, SHAPES[label](...a)); // the geometry of a shape, or of each zone of a model
  // places a shape at (x, y, z) in parent. skin = one material (simple shape, returns the Mesh) or { zone: material } (assembly, returns its Meshes)
  const shaded = m => m && m.isMeshLambertMaterial && !m.transparent; // th.bevel: which materials take the vertex shading of the shapes
  const pose = (label, skin, parent = scene, [x, y, z] = [0, 0, 0], ...a) => {
    const f = SHAPES[label](...a);
    if (f.isBufferGeometry) { const d = TH.bevel && label === 'boxMesh' && a[1], m = new THREE.Mesh(d ? SHAPES.bevelBox(clothe(f, skin), d / 2, shaded(skin) ? d : undefined) : clothe(f, skin), skin); m.geometry.userData.shape = label; m.position.set(x, y, z); parent.add(m); return m; }
    return Object.entries(zones(f, skin)).map(([zn, g]) => { g.userData.shape = label; const m = new THREE.Mesh(g, skin[zn]); m.position.set(x, y, z); m.castShadow = !!g.userData.shadows; parent.add(m); return m; });
  };
  // an assembly merged into one geometry per zone (a single draw pass per zone); f = shape name + settings, or the list of boxes already computed
  const EUL = new THREE.Euler(), QUA = new THREE.Quaternion(), M4 = new THREE.Matrix4(), UN = new V3(1, 1, 1);
  const zones = (f, skin, ...a) => {
    if (typeof f === 'string' && typeof SHAPES[f] !== 'function') throw new Error('Missing shape: ' + f);
    const via = {}, L = typeof f === 'string' ? SHAPES[f](...a) : f; if (!Array.isArray(L)) { for (const zn in L) Object.assign(L[zn].userData, { shape: f, zone: zn }); return L; } // a model: already one geometry per zone, named for the destruction
    const top = TH.bevel && Math.max(...L.map(b => b[5] + b[2] / 2));
    for (const [zn, w, h, d, px, py, pz, r, shadows] of L) {
      const q = clothe(geo('boxMesh', w, h, d), skin[zn]), g = TH.bevel ? SHAPES.bevelBox(q, py, shaded(skin[zn]) ? top : undefined) : q.toNonIndexed(); M4.compose(new V3(px, py, pz), QUA.setFromEuler(EUL.set(...(r || [0, 0, 0]))), UN); g.applyMatrix4(M4);
      (via[zn] = via[zn] || { l: [], shadows: 0 }).l.push(g); if (shadows) via[zn].shadows = 1;
    }
    const out = {};
    for (const zn in via) {
      const l = via[zn].l, n = l.reduce((s, g) => s + g.attributes.position.count, 0), g = new THREE.BufferGeometry();
      for (const [k, sz] of [['position', 3], ['normal', 3], ['uv', 2], ...(l[0].attributes.color ? [['color', 3]] : [])]) { const A = new Float32Array(n * sz); let o = 0; for (const p of l) { A.set(p.attributes[k].array, o); o += p.attributes[k].array.length; } g.setAttribute(k, new THREE.BufferAttribute(A, sz)); }
      g.userData.shadows = via[zn].shadows; g.userData.zone = zn; if (typeof f === 'string') g.userData.shape = f; out[zn] = g;
    }
    return out;
  };
  const GLOWI = { emis: 1 }, BRIGHT2 = { emis: 1, side: THREE.DoubleSide }; // self-lit; likewise, visible from both sides

  // sky in bands (night, dawn or dusk depending on the map), stars, moon or sun
  const skyMat = mat('skyDef', { emis: 1, side: THREE.BackSide, fog: false, net: 1 }, TH.sky, TH.stars); skyMat.userData.noIn = 1;
  const sky = new THREE.Mesh(new THREE.SphereGeometry(2500, TH.skySeg || 48, 12), skyMat); sky.userData.dyn = 1; scene.add(sky); skyMat.userData.hz = 1; // the sky takes the sun's tint of the haze (HZ_F)
  const SD = new V3(...TH.orb.dir).normalize();
  const sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ fog: false, transparent: true, alphaTest: 0.5, depthWrite: false, map: tx('orb', TH.orb.col, TH.orb.shadows) }));
  sunDisc.scale.set(TH.orb.imgSize, TH.orb.imgSize, 1); scene.add(sunDisc);
  // th.haze: a veil of the fog's colour, 700 m around the camera, hides what escapes the fog (sky, orb, distant objects placed outside the fog); opacity = zone strength
  const veilHaze = hazeZ.length ? new THREE.Mesh(new THREE.SphereGeometry(700, 16, 10), new THREE.MeshBasicMaterial({ color: TH.fog, side: THREE.BackSide, fog: false, transparent: true, depthWrite: false, opacity: 0 })) : null;
  if (veilHaze) { veilHaze.renderOrder = 50; veilHaze.visible = false; veilHaze.frustumCulled = false; veilHaze.userData.dyn = 1; scene.add(veilHaze); }

  const hemi = new THREE.HemisphereLight(TH.hemi[0], TH.hemi[1], TH.hemi[2] * Math.PI); scene.add(hemi); // blue from above, magenta bounce of the city
  const sun = new THREE.DirectionalLight(TH.sun[0], TH.sun[1] * Math.PI); sun.castShadow = true; const SHDD = 2, SHDI = 3, SHDF = 4, SHDC = 5, shdM = []; // SHDC: the shadow of the cars, drawn with their own material (damage-car.js); shdM: the objects of the SHDD and SHDI layers (see shadows) // moonlight; SHDD, SHDI: layers of the moving objects that cast a shadow, simple and instanced (see shadows)
  // th.shadows = { imgSize, field, soft }: side of the shadow map in texels (2048), half-side covered in m (390), bilinear edge filtering (4 reads instead of one: the cure for the stairs of a low sun). A larger imgSize costs far more than soft: the moving copy and the redraw of the fixed shadows grow with it
  const SHDO = TH.shadows || {}, OTX = SHDO.imgSize || 2048, OCH = SHDO.field || 300 * FAR;
  sun.shadow.mapSize.set(OTX, OTX); sun.shadow.bias = -0.0015; sun.shadow.normalBias = 0.5;
  Object.assign(sun.shadow.camera, { left: -OCH, right: OCH, top: OCH, bottom: -OCH, near: 10, far: 800 * FAR });
  scene.add(sun, sun.target);

  // ---------- dynamic light: a single calculation, added to the shader of all the scene's materials (onBeforeCompile) ----------
  // Sky and moon/sun stay as three's (with their shadow). Everything else is computed here, per pixel, with the facet's normal:
  // NL point light fixtures (the nearest along the track + car lights), the headlight beam with a hard cut-off,
  // the shadow of the view's car and of its two nearest vehicles by ray tracing on their boxes (it sweeps the road and walls at each light fixture passed; the two others also cut the headlight beam),
  // and on shiny surfaces (wet road, puddles = texture alpha, bodywork) the stretched reflection of each source.
  const BRIGHTS = [], emis = (i, x, y, z, col, r, k = 1, tun = 0) => { const l = { i, x, y, z, c: new THREE.Color(col).multiplyScalar(k), r, tun }; BRIGHTS.push(l); return l; }; // renders the light: a scenery piece can make its colour (l.c) breathe in its tick (Chapada campfire)
  const NIGHT_COL = TH.headlights / 2.6; // strength of car lights: full at night, weak at dawn and dusk
  let headlightsV = TH.headlights, nightV = NIGHT_COL; // th.headlightsHaze: inside a haze bank (th.haze with four values), the cars' lights come on at this strength, in proportion to the bank; th.headlightsTunnel: the same under the tunnel; without them, headlightsV = TH.headlights and nightV = NIGHT_COL
  const SUNC = new THREE.Color(TH.sun[0]).multiplyScalar(TH.sun[1]);
  // th.after = { from, to, sky, fog, fogD, hemi, sun }: a second light that takes over between two metres of the run, read from the car of each view (extinction: the sky after the impact); warm: { from, to, k, col }: before that, the light leans by k towards a colour; dust: the colour of the dust once it has changed; afterLight(car) returns its share and sets the lights. Without it nothing changes
  const AF = TH.after, LIT = AF && [[FOG_OUT, AF.fog], [hemi.color, AF.hemi[0]], [hemi.groundColor, AF.hemi[1]], [sun.color, AF.sun[0]], [SUNC, new THREE.Color(AF.sun[0]).multiplyScalar(AF.sun[1])]].map(([c, b]) => [c, c.clone(), new THREE.Color(b), AF.warm && c.clone().lerp(new THREE.Color(AF.warm.col).multiplyScalar(Math.max(c.r, c.g, c.b)), AF.warm.k)]);
  const skyAfter = AF && new THREE.Mesh(sky.geometry, new THREE.MeshBasicMaterial({ map: mat('skyDef', { emis: 1, side: THREE.BackSide, fog: false }, AF.sky, 0).map, side: THREE.BackSide, fog: false, transparent: true, depthWrite: false })); if (AF) { skyAfter.scale.setScalar(0.99); skyAfter.renderOrder = -1; sky.add(skyAfter); }
  const afterLight = car => { if (!AF) return 0; const m = car.idx > T.seam ? 0 : car.idx * T.len / N, f = clamp((m - AF.from) / (AF.to - AF.from), 0, 1), k = f * f * (3 - 2 * f), w = AF.warm ? clamp((m - AF.warm.from) / (AF.warm.to - AF.warm.from), 0, 1) : 0; for (const [c, a, b, warm] of LIT) { c.copy(a); if (w) c.lerp(warm, w); c.lerp(b, k); } if (AF.dust && POUS) POUS.d.material.uniforms.col.value.setRGB(lerp(TH.dust[0], AF.dust[0], k), lerp(TH.dust[1], AF.dust[1], k), lerp(TH.dust[2], AF.dust[2], k));
    sun.intensity = Math.PI * lerp(TH.sun[1], AF.sun[1], k); skyAfter.visible = k > 0; skyAfter.material.opacity = k; sunDisc.material.opacity = 1 - k; return k; };
  let FARL = null; // the lights beyond the pool, laid once and for all on a top-down image (see there)
  let INDOOR = null, tunHW = null; // the indoor mask (built once the scenery is there, see below) and the engine tunnel's (height, half-width) at a sample
  const LUX = { uLP: { value: Float32Array.from({ length: NL * 4 }, (_, i) => i % 4 === 3 ? 1 : 0) }, uLC: { value: new Float32Array(NL * 3) }, // flat: three is passed the array as-is instead of copying 20 vectors at each draw pass
   
    uHP: { value: new V3() }, uHD: { value: new V3(1, 0, 0) }, uHC: { value: new THREE.Color(0xfff2d0).multiplyScalar(TH.headlights * 1.1 * BRIGHT_GAIN) }, uBox: { value: new Float32Array(48) }, uNB: { value: 1 }, // uBox: 3 shadow boxes (the view's car, then its two nearest cars), uNB of them in use
    uOP: { value: new Float32Array(6) }, uOD: { value: new Float32Array(6) }, uOC: { value: new Float32Array(6) }, uNO: { value: 0 }, // headlight beams of the two nearest vehicles (origin, direction, colour), uNO of them in use
   
    uSunD: { value: SD }, uCam: { value: new V3() }, uSunC: { value: new THREE.Color() }, uSky: { value: new THREE.Color() }, uHz: { value: new THREE.Color() }, uInT: { value: null }, uInB: { value: new THREE.Vector4() }, uInP: { value: new THREE.Vector4(0, 1, 1, 1) }, uFaT: { value: null }, uFaB: { value: new THREE.Vector4() }, uFaC: { value: new V3(0, 0, 1) }, uFaH: { value: new THREE.Vector3() }, uFogOC: { value: new THREE.Color() }, uFogOR: { value: new THREE.Vector2() }, uN: { value: 0 }, uRes: { value: new THREE.Vector2() } };
  const LU_V = `{ vec4 lw = vec4(transformed, 1.);
    #ifdef USE_INSTANCING
      lw = instanceMatrix * lw;
    #endif
    #ifdef USE_BATCHING
      lw = batchingMatrix * lw;
    #endif
    vLw = (modelMatrix * lw).xyz;
    if (uRes.x > 0.) gl_Position.xy = floor(gl_Position.xy / gl_Position.w * uRes + .5) / uRes * gl_Position.w;
    #ifdef USE_MAP
      vAf = vec3(vMapUv, 1.) * gl_Position.w;
    #endif
    }
    `;
  const LU_H = `#define NL ${NL}
    #ifdef MOUILLE
      uniform sampler2D uMo; varying vec2 vMo;
    #endif
    uniform vec4 uLP[NL]; uniform vec3 uLC[NL]; uniform vec3 uHP, uHD, uHC, uSunD, uSunC, uSky, uCam, uHz; uniform vec3 uOP[2], uOD[2], uOC[2]; uniform mat4 uBox[3]; uniform float uGloss, uRetro; uniform int uN, uNB, uNO; varying vec3 vLw;
    #ifdef INDOOR
      // indoor mask (see INDOOR): how much the point is under a tunnel or in a hall, whatever the camera does. uInP = (base height, light the eye gives indoors, exposure of the final pass, share of sun and sky kept indoors)
      uniform sampler2D uInT; uniform vec4 uInB, uInP; uniform vec3 uFogOC; uniform vec2 uFogOR;
      float luIn(vec3 p) { vec4 t = texture2D(uInT, (p.xz - uInB.xy) * uInB.zw); float y = p.y - uInP.x; return t.r * step(y, t.g) * step(t.b, y); }
      vec3 luEye(vec3 c, float k) { vec3 t = min(c * uInP.y, 1.); return mix(c, uInP.z > 1. ? 1. - pow(1. - t, vec3(1. / uInP.z)) : t / uInP.z, k); } // the final pass exposes the whole image for the outside (expo): undone here for what is indoors
    #endif
    #ifdef FAR_LIT
      uniform sampler2D uFaT; uniform vec4 uFaB; uniform vec3 uFaC, uFaH; // (corner, 1 / size) of the image; circle of the pool (centre, radius); (lowest ground, range of heights, gain)
      vec3 luFar(vec3 p) { vec4 t = texture2D(uFaT, (p.xz - uFaB.xy) * uFaB.zw); float y = p.y - uFaH.x - t.a * uFaH.y; // y: height above the ground of the lamps
        return t.rgb * t.rgb * (uFaH.z * smoothstep(.55, .95, distance(p.xz, uFaC.xy) / uFaC.z) * smoothstep(-6., -2., y) * smoothstep(13., 7., y)); }
    #endif
    float luOmbre(vec3 p, vec3 d, int i0) { // 0 if a car's box (from box i0 on: 0 = the view's car, then its two nearest cars) cuts the segment p → p + d, up to 1 where it only grazes the box: a soft edge. A point inside a box or on its surface is not shadowed
      float s = 1.;
      for (int k = i0; k < uNB; k++) {
        vec3 o = (uBox[k] * vec4(p, 1.)).xyz, iv = 1. / (mat3(uBox[k]) * d + 1e-5), t0 = (-1. - o) * iv, t1 = (1. - o) * iv, mn = min(t0, t1), mx = max(t0, t1);
        float a = max(max(mn.x, mn.y), mn.z), b = min(min(mx.x, mx.y), mx.z);
        if (a < b && a > .005 && b < 1.) { vec3 q = abs(o + mat3(uBox[k]) * d * (a + b) * .5); s *= smoothstep(.35, 0., 1. - max(max(q.x, q.y), q.z)); } // b < 1: a light inside a box shines out of it (the headlights of a nearby vehicle). q: middle of the crossing
      }
      return s;
    }
    vec3 luPhare(vec3 n, vec3 o, vec3 hd, vec3 c, float retro, int i0) { // a headlight beam on the pixel: wide, horizontal cut-off (dipped beam); retro: share returned by reflectors and signs, even above the cut-off; i0: first shadow box that cuts it
      vec3 hv = vLw - o; float f = dot(hv, hd);
      if (f <= 0.) return vec3(0.);
      vec3 hr = normalize(vec3(-hd.z, 0., hd.x));
      float m = smoothstep(1.4, .3, abs(dot(hv, hr)) / (f + 5.)) * smoothstep(0., 6., f) / (1. + f * f * .0003), lo = m * // wide from the bumper on, with no edge: a sharp cone read as ground being loaded ahead of the car
        smoothstep(.3, .02, dot(hv, cross(hr, hd)) / f) * smoothstep(140., 40., f) * luOmbre(vLw, -hv, i0); // softened cutoff: a road going uphill no longer makes a hard line
      return c * (lo * (.45 + .55 * max(dot(n, -normalize(hv)), 0.)) + m * retro);
    }
    `;
  const LU_F = `{
      vec3 n = normalize(cross(dFdx(vLw), dFdy(vLw))), v = normalize(uCam - vLw); // uCam rather than cameraPosition: three does not supply it for Basic and Lambert materials (it stays at the world origin)
      if (dot(n, v) < 0.) n = -n;
      float g = uGloss + (1. - diffuseColor.a) * 2., plat = step(.8, n.y), inL = 0.;
      #ifdef INDOOR
        inL = luIn(vLw);
        #ifdef IN_LIT
          gl_FragColor.rgb *= 1. - (1. - uInP.w) * inL; // sun and sky do not reach indoors
        #endif
      #endif
      #ifdef MOUILLE
        vec4 mo = texture2D(uMo, vec2(vMo.x, fract(vMo.y))); mo.r = smoothstep(.15, .85, mo.r); // r = race wetness, g = rain (see MOTOR); half dry, it already shows
        g = mix(g, mix(0., max(g, .25), mo.r), mo.g); // under rain: the dry line is matte, the rest shines
      #endif
      vec3 dif = vec3(0.), spe = vec3(0.); vec2 rh = normalize(reflect(-v, n).xz + 1e-4);
      for (int i = 0; i < NL; i++) {
        if (i >= uN) break; // only the lights that are on
        vec3 d = uLP[i].xyz - vLw; float a = 1. - dot(d, d) / (uLP[i].w * uLP[i].w);
        if (a <= 0.) continue;
        if (uLP[i].w > 0.) a *= luOmbre(vLw, d, 0); vec3 l = normalize(d); // negative range: light carried by the car, which does not cast the shadow of its own box
        dif += uLC[i] * (a * a * max(dot(n, l), 0.));
        if (g > 0.) spe += uLC[i] * (a * mix(pow(max(dot(n, normalize(l + v)), 0.), 24.), pow(max(dot(rh, normalize(l.xz + 1e-4)), 0.), 40.), plat));
      }
      #ifdef FAR_LIT
        dif += luFar(vLw);
      #endif
      if (g > 0.) { float so = 1.; // the sun's streak stops in the shade (same shadow read as three's own lighting)
      #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0 && (defined(LAMBERT) || defined(PHONG))
        if (plat > 0.) so = // even on a mesh that takes no shadow itself (a water plane over the road)
getShadow(directionalShadowMap[0], directionalLightShadows[0].shadowMapSize, directionalLightShadows[0].shadowIntensity, directionalLightShadows[0].shadowBias, directionalLightShadows[0].shadowRadius, vDirectionalShadowCoord[0]);
      #endif
        spe += plat * (uSunC * so * (1. - inL) * pow(max(dot(rh, normalize(uSunD.xz)), 0.), 50.) * 3.5 + uSky * .18); }
      dif += luPhare(n, uHP, uHD, uHC, uRetro, 1); // the view's car: the nearest cars cut its beam
      for (int i = 0; i < 2; i++) { if (i >= uNO) break; dif += luPhare(n, uOP[i], uOD[i], uOC[i], 0., 0); } // the two nearest vehicles: the view's car cuts theirs too
      if (uRetro > 0.) gl_FragColor.rgb *= .3;
      gl_FragColor.rgb *= .55 + .45 * diffuseColor.a; // water darkens the ground
      #ifdef MOUILLE
        gl_FragColor.rgb *= 1. - .35 * mo.g * (1. - mo.r); // and the dry line, rubber and dust, darker still
      #endif
      #ifdef MOUVIS
        gl_FragColor.rgb *= 1. - .3 * mo.g * mo.r; // th.wetVisible: wet asphalt is darker (rain alone does not darken it: rendering of rain maps unchanged)
      #endif
      ${T.real ? '' : 'if (n.y > .5) '}for (int k = 0; k < uNB; k++) { // contact shadow: the ground just under a shadow box is darker, fading out around its footprint and as the car leaves the ground. Before the dynamic light: the car's own lights still reach under it
        vec3 o = (uBox[k] * vec4(vLw, 1.)).xyz; // box space: the footprint is |x|, |z| < 1, the underside y = -1 (above it, the car itself)
        gl_FragColor.rgb *= 1. - .6 * step(o.y, -1.) * smoothstep(-2.4, -1.3, o.y) * smoothstep(1.3, .8, abs(o.x)) * smoothstep(1.4, .7, abs(o.z));
      }
      gl_FragColor.rgb += 1. - exp(-1.3 * (diffuseColor.rgb + .07) * dif) + spe * (g * (.12 + pow(1. - max(dot(n, v), 0.), 3.))); // even dark asphalt responds; light tones saturate gently
      #ifdef INDOOR
        gl_FragColor.rgb = luEye(gl_FragColor.rgb, inL);
      #endif
    }
    `;
  // haze tinted by the sun: toward the sun, fog and sky slide to the orb's colour; uHz = (orb colour - fog colour) × strength, zero at night, under a tunnel and in a haze bank
  const HZ_F = '(pow(max(dot(normalize(vLw - uCam), uSunD), 0.), 4.) - .2)', FOG_F = THREE.ShaderChunk.fog_fragment.replace('fogColor,', `fogColor + uHz * ${HZ_F},`);
  const SHD_SOFT = THREE.ShaderChunk.shadowmap_pars_fragment.replace(/float depth = texture2D\( shadowMap, shadowCoord\.xy \)\.r;[\s\S]*?#endif/, `vec2 tp = shadowCoord.xy * shadowMapSize - .5, fp = fract(tp), b0 = (floor(tp) + .5) / shadowMapSize, dt = 1. / shadowMapSize;
        shadow = mix(mix(step(shadowCoord.z, texture2D(shadowMap, b0).r), step(shadowCoord.z, texture2D(shadowMap, b0 + vec2(dt.x, 0.)).r), fp.x),
          mix(step(shadowCoord.z, texture2D(shadowMap, b0 + vec2(0., dt.y)).r), step(shadowCoord.z, texture2D(shadowMap, b0 + dt).r), fp.x), fp.y);`); // getShadow of BasicShadowMap in bilinear (non-inverted depth, the game's own)
  const illuminates = m => { // attaches a material to the dynamic light (replaces its onBeforeCompile, without chaining); userData.gloss = glossiness, userData.retroRefl = retroreflective
    if (m.userData.lu || !(m.isMeshBasicMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial)) return;
    m.userData.lu = 1;
    const readQ = m.fog !== false && m.blending === THREE.NormalBlending; // the sky and additive planes receive nothing, but shake with the rest
    // alpha of the target, read by ssr: the road writes into it how wet it is (rain of the sample, puddles on top), any other opaque writes 1 (otherwise a holed texture would look like water)
    const limp = SSR && m.userData.limp ? 1 : 0, opaque = SSR && !m.transparent ? 1 : 0;
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, LUX, { uGloss: { value: m.userData.gloss || 0 }, uRetro: { value: m.userData.retroRefl || 0 } });
      if (m.userData.mo) { // the open-air road: vMo = (across, sample) in MOTOR; uv.y = sample / 16 from T.t1 (ribbon, vLen 32)
        Object.assign(sh.uniforms, { uMo: { value: MOTOR }, uMoN: { value: new THREE.Vector2((m.userData.mo0 ?? T.t1) + 0.5, N) } });
        sh.vertexShader = '#define MOUILLE\nuniform vec2 uMoN; varying vec2 vMo;\n' + sh.vertexShader.replace('#include <fog_vertex>', 'vMo = vec2(uv.x, (uv.y * 16. + uMoN.x) / uMoN.y);\n#include <fog_vertex>');
      }
      sh.vertexShader = 'varying vec3 vLw, vAf; uniform vec2 uRes;\n' + sh.vertexShader.replace('#include <fog_vertex>', LU_V + '#include <fog_vertex>');
      const ind = INDOOR && !m.userData.noIn; // the fog of an outdoor point stays the outdoor fog when the camera is under the tunnel (and the reverse); additive planes only take the eye
      if (readQ) sh.fragmentShader = LU_H + sh.fragmentShader.replace(`#include <fog_fragment>`, LU_F + (ind ? `vec3 inC0 = gl_FragColor.rgb;
#include <fog_fragment>
#ifdef USE_FOG
gl_FragColor.rgb = mix(mix(inC0, uFogOC, smoothstep(uFogOR.x, uFogOR.y, vFogDepth)), gl_FragColor.rgb, luIn(vLw));
#endif
` : `#include <fog_fragment>`));
      else if (ind) sh.fragmentShader = LU_H + sh.fragmentShader.replace(`#include <fog_fragment>`, `gl_FragColor.rgb = luEye(gl_FragColor.rgb, luIn(vLw));
#include <fog_fragment>`);
      if (ind) sh.fragmentShader = `#define INDOOR
` + (m.isMeshBasicMaterial ? `` : `#define IN_LIT
`) + sh.fragmentShader;
      if (FARL && readQ) sh.fragmentShader = '#define FAR_LIT\n' + sh.fragmentShader;
      if (limp) { sh.vertexShader = 'attribute float mou; varying float vMou;\n' + sh.vertexShader.replace('#include <fog_vertex>', 'vMou = mou;\n#include <fog_vertex>'); sh.fragmentShader = 'varying float vMou;\n' + sh.fragmentShader; }
      if (opaque) sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', (limp ? `gl_FragColor.a = 1. - ${WATER.toFixed(2)} * clamp(vMou * .3 + (1. - diffuseColor.a) * min(vMou, 1.), 0., 1.);` : 'gl_FragColor.a = 1.;') + '\n#include <fog_fragment>');
      // textures without perspective correction: vAf = uv × w, interpolated then divided by interpolated w, gives back the affine interpolation on screen
      if (ST && ST.affine) sh.fragmentShader = 'varying vec3 vAf;\n' + sh.fragmentShader.replace('#include <map_fragment>', THREE.ShaderChunk.map_fragment.replace('vMapUv', `mix(vMapUv, vAf.xy / vAf.z, ${ST.affine.toFixed(3)})`));
      if (SHDO.soft) sh.fragmentShader = sh.fragmentShader.replace('#include <shadowmap_pars_fragment>', SHD_SOFT); // th.shadows.soft: filtered shadow edges (4 reads) instead of stair-stepped texels
      const co = m.userData.layerSet; if (co) { // multi-material terrain (scenery.js, terrain: o.layerSet or th.layerSet): up to 4 textures blended per vertex, weights in the layer attribute
        sh.uniforms.uCr = { value: new THREE.Vector4(...[0, 1, 2, 3].map(i => co[i] ? co[i].rep : 1)) }; co.forEach((c, i) => sh.uniforms['uC' + i] = { value: c.map });
        sh.vertexShader = 'attribute vec4 layer; varying vec4 vCo;\n' + sh.vertexShader.replace('#include <fog_vertex>', 'vCo = layer;\n#include <fog_vertex>');
        sh.fragmentShader = 'varying vec4 vCo; uniform vec4 uCr;\n' + co.map((c, i) => 'uniform sampler2D uC' + i + ';\n').join('') + sh.fragmentShader.replace('#include <map_fragment>', THREE.ShaderChunk.map_fragment)
          .replace('diffuseColor *= sampledDiffuseColor;', (co.some(c => c.side) ? 'vec3 sN = abs(cross(dFdx(vLw), dFdy(vLw))); vec2 sUv = sN.y > 1.2 * max(sN.x, sN.z) ? vMapUv : (sN.x > sN.z ? vLw.zy : vLw.xy) / 10.;\n' : '') + co.map((c, i) => `sampledDiffuseColor = mix(sampledDiffuseColor, texture2D(uC${i}, ${c.side ? 'sUv' : 'vMapUv'} * uCr[${i}]), vCo[${i}]);\n`).join('') + 'diffuseColor *= sampledDiffuseColor;');
      }
      if (readQ) sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', FOG_F);
      if (m.userData.hz) sh.fragmentShader = 'uniform vec3 uHz, uSunD, uCam; varying vec3 vLw;\n' + sh.fragmentShader.replace('#include <fog_fragment>', `{ vec3 hd = normalize(vLw - uCam); float hh = 1. - clamp(hd.y, 0., 1.); gl_FragColor.rgb += uHz * (${HZ_F} * hh * hh); }`); // on the sky: full at the horizon (where it meets the fogged scenery), gone at the zenith
      if (m.userData.mo) sh.fragmentShader = '#define MOUILLE\n' + (MV ? '#define MOUVIS\n' : '') + sh.fragmentShader; // at the top, before LU_H which uses it
      sh.fragmentShader = '#undef OPAQUE\n' + sh.fragmentShader; // r151+ forces the alpha of opaques to 1 before fog_fragment: the puddles (texture alpha) and the wetness read it
    };
    m.customProgramCacheKey = () => 'lu' + (T.real ? 're' : '') + readQ + opaque + limp + (m.userData.hz ? 'hz' : '') + (INDOOR && !m.userData.noIn ? 'in' : '') + (FARL ? 'fa' : '') + (m.userData.mo ? 'mo' + (MV ? 'mv' : '') + (m.userData.mo0 ?? '') : '') + (SHDO.soft ? 'od' : '') + (m.userData.layerSet ? 'c' + m.userData.layerSet.map(c => c.side ? 's' : 'h').join('') : '');
  };
  const gloss = (m, g) => { m.userData.gloss = g; return m; }, retroRefl = (m, r = 1.5) => { m.userData.retroRefl = r; return m; };

  // ---------- additive materials (reflections, beams, holograms) ----------
  const addMat = (map, o = {}) => new THREE.MeshBasicMaterial(Object.assign({ map, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, o));
  const adMasts = [];
  // fallback reflection (under rain only): taken out of the scene, drawn after ssr (see FALLBACK) where the computed reflection found nothing, instead of adding to it there
  const fallback = o => {
    if (!SSR) return o;
    scene.remove(o); fallbackScene.add(o); if (o.isInstancedMesh) o.frustumCulled = false;
    const m = o.material; illuminates(m); const f = m.onBeforeCompile, k = m.customProgramCacheKey;
    Object.assign(m, { blending: THREE.CustomBlending, blendSrc: THREE.DstAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
    m.onBeforeCompile = sh => { f(sh); Object.assign(sh.uniforms, FALLBACK);
      sh.fragmentShader = 'uniform sampler2D rDz; uniform vec2 rRes;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\n  if (texture2D(rDz, gl_FragCoord.xy / rRes).x < gl_FragCoord.z - 1e-6) discard;')
        .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n  gl_FragColor.rgb *= gl_FragColor.a;'); }; // the old additive blend multiplied by the texture's alpha: it is done here
    m.customProgramCacheKey = () => k() + 'fallback'; return o;
  };

  backdrop && await whoosh();
  // ---------- track geometry (heights relative to the road's altitude) ----------
  // fade: a ground laid over another one crumbles at its two ends over so many metres, or [start, end], in half-metre squares that thin out: without it, the surface of the road changes along a straight line
  function ribbon(i0, cnt, oa, ya, ob, yb, mat, vLen = 8, fade = 0) { // oa, ya, ob, yb: constants, or functions of the sample (variable width and height)
    const pos = [], uv = [], idx = [], f = (o, s) => typeof o === 'function' ? o(s) : o, [fa, fb] = fade.length ? fade : [fade, fade], hash = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
    const share = k => Math.min(fa ? k * 2 / fa : 1, fb ? (cnt - k) * 2 / fb : 1); // share of the squares laid at k samples from the start
    if (REAL) { // on the real surface: a facet every 2.5 m across where the section is curved; cut where the offset jumps (the seam of a closed section)
      let m = 1; for (let k = 0; k <= cnt; k++) { const i = (i0 + k) % N; if (REAL[i].k) m = Math.max(m, Math.ceil(Math.abs(f(ob, S[i]) - f(oa, S[i])) / 2.5)); }
      for (let k = 0; k <= cnt; k++) { const i = (i0 + k) % N, s = S[i], q = S[(i + 1) % N], a = f(oa, s), b = f(ob, s);
        for (let j = 0; j <= m; j++) { pos.push(...realPoint(REAL[i], lerp(a, b, j / m), lerp(f(ya, s), f(yb, s), j / m))); uv.push(j / m, k * 2 / vLen); if (j < m && k < cnt && i !== T.seam && Math.abs(f(oa, q) - a) < 12) { const v = k * (m + 1) + j, w = v + m + 1; idx.push(v, v + 1, w, v + 1, w + 1, w); } } } }
    else for (let k = 0; k <= cnt; k++) {
      const s = S[(i0 + k) % N], nx = -s.tz, nz = s.tx;
      pos.push(s.x + nx * f(oa, s), s.y + f(ya, s), s.z + nz * f(oa, s), s.x + nx * f(ob, s), s.y + f(yb, s), s.z + nz * f(ob, s)); uv.push(0, k * 2 / vLen, 1, k * 2 / vLen);
      if (k < cnt && (i0 + k) % N !== T.seam && share(k) >= 1 && share(k + 1) >= 1) { const a = k * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    if ((fa || fb) && !REAL) for (let k = 0; k < cnt; k++) { if (share(k) >= 1 && share(k + 1) >= 1 || (i0 + k) % N === T.seam) continue;
      const a = k * 6, nw = Math.max(1, Math.round(Math.hypot(pos[a + 3] - pos[a], pos[a + 5] - pos[a + 2]) / 0.5)), put = (u, v) => { for (let c = 0; c < 3; c++) pos.push(lerp(lerp(pos[a + c], pos[a + 3 + c], u), lerp(pos[a + 6 + c], pos[a + 9 + c], u), v)); uv.push(u, (k + v) * 2 / vLen); };
      for (let i = 0; i < 4; i++) for (let j = 0; j < nw; j++) { const l = k * 4 + i; if (0.55 * hash(l >> 2, j >> 2) + 0.45 * hash(l, j + 99) > share(k + i / 4)) continue; // patches of 2 m, frayed by the squares
        const o = pos.length / 3; put(j / nw, i / 4); put((j + 1) / nw, i / 4); put(j / nw, (i + 1) / 4); put((j + 1) / nw, (i + 1) / 4); idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m); return m;
  }
  // wetness for drawing: texture MO.nbr × N (bands across from -W to W × samples), red = race wetness (R.mo, see MO in sim.js; 1 off-race), green = rain of the sample (0 to 1)
  // A shader that wants to know if the road is wet reads MOTOR: wetness = red × green. Refreshed every 8 frames (moMaj).
  const SELF = new Uint8Array(N * MO.nbr * 4).fill(255), MOTOR = new THREE.DataTexture(SELF, MO.nbr, N, THREE.RGBAFormat); MOTOR.magFilter = MOTOR.minFilter = THREE.LinearFilter; MOTOR.k = 0;
  for (let k = 0; k < N * MO.nbr; k++) SELF[k * 4 + 1] = Math.min(1, mouAt(k / MO.nbr | 0)) * 255; MOTOR.needsUpdate = true;
  const moMaj = () => { const mo = race && race.mo; if (!mo && !MOTOR.dirty || ++MOTOR.k & 7) return; for (let k = 0; k < N * MO.nbr; k++) SELF[k * 4] = mo ? mo[k] * 255 : 255; MOTOR.dirty = !!mo; MOTOR.needsUpdate = true; }; // every 8 frames: the dry road slowly dries, and each upload is the whole texture
  const across = s => Math.atan2(-s.tx, -s.tz); // Y rotation that puts the local X axis across the road
  const box = (w, h, d, mat, x, y, z, parent = scene) => { const m = new THREE.Mesh(clothe(geo('boxMesh', w, h, d), mat), mat); m.position.set(x, y, z); parent.add(m); return m; };

  const cT = T.t1 - T.t0, cO = N - cT; // no tunnel: cT = 0, the open-air road goes all the way round
  // road: wet, it returns the lights, neons, moon or sun as stretched reflections (dynamic light)
  const road = ribbon(T.t1, cO, T.fit ? s => -s.a : -W, 0, T.fit ? s => s.a : W, 0, mat(TH.roadTex || 'roadway', { // th.roadTex: another roadway drawing, same th.road settings (roadwayFine: textures.js)
    side: THREE.DoubleSide, gloss: TH.gloss ?? (TH.road[6] ? 0.2 : 0.08) }, ...TH.road), 32); /* th.gloss: another gloss of the roadway (reflection of the sun and of the light fixtures) */ road.material.userData.mo = 1; if (TH.withoutRoad) road.visible = false; // th.withoutRoad: the track is a channel, the scenery lays its water
  if (SSR && !REAL) { road.material.userData.limp = 1; road.geometry.setAttribute('limp', new THREE.Float32BufferAttribute(Array.from({ length: (cO + 1) * 2 }, (_, j) => mouAt((T.t1 + (j >> 1)) % N)), 1)); } // rain per sample: ssr only reflects where it rains
  const barrier = TH.wall ? mat(TH.wall[0], { side: THREE.DoubleSide }, ...TH.wall.slice(1)) : mat('guardrail', { emis: TH.tubes, side: THREE.DoubleSide }, TH.intoWall); // city: neon edge strip, self-lit; elsewhere the guardrail takes the light
  if (T.verge && !(TH.withoutRoad && T.fit)) { // M.shoulder: the ground between the asphalt and the wall, and the guardrail pushed back with it (th.shoulder = its texture and settings)
    const [tex, ...tones] = TH.shoulder || ['shoulder', '#a88a66', '#8e7253', '#bb9c76', '#c4ae88'], m = mat(tex, { side: THREE.DoubleSide }, ...tones);
    for (const sg of [-1, 1]) ribbon(T.t1, cO, s => sg * s.a, 0, s => sg * roadEdge(s, sg), 0, m, 4); }
  const atEdge = T.verge || T.fit; // the guardrail and the corner signs stand at the real edge of the road, not at W
  if (!T.vert) for (const sg of [-1, 1]) { const o = atEdge ? s => sg * roadEdge(s, sg) : sg * W; ribbon(T.t1, cO, o, REAL ? s => s.closed ? 0 : TH.wallH : TH.wallH, o, REAL ? s => s.closed ? 0 : -2 : -2, barrier); } // (M.real: no edge where the section is closed)
  else { // relief map: the guardrail follows the top of the drivable walls, and each wall is a quarter tube in 16 facets, from the foot of the flat to the wall
    const high = s => wallFace(s, s.w), tube = mat(TH.wallFace || 'concretePart', { side: THREE.DoubleSide });
    for (const sg of [-1, 1]) {
      if (TH.guardM ?? 1) ribbon(T.t1, cO, s => sg * roadEdge(s, sg), s => high(s) + TH.wallH, s => sg * roadEdge(s, sg), s => high(s) - 2, barrier); // th.guardM = 0: the scenery places its own guardrails (stadium: not on the central area), this one would double its own
      for (let i = 0; i < N; i++) if (!T.fit /* its scenery draws the road, walls included */ && S[i].rc && !S[(i - 1 + N) % N].rc) { let c = 0; while (S[(i + c + 1) % N].rc) c++;
        for (let j = 0; j < 16; j++) { const o = k => s => sg * (W + (s.w - W) * k / 16), y = k => s => wallFace(s, W + (s.w - W) * k / 16); ribbon(i, c, o(j), y(j), o(j + 1), y(j + 1), tube, 16); } } // 16 facets: with 6, the chord passed up to 0.7 m above the wall of sim.js, the car sank into it
    }
  }
  const concrete = mat('concreteDark', { side: THREE.DoubleSide }), glowY = mat('neonYellow', GLOWI), glowC = mat('neonCyan', GLOWI), glowM = mat('neonMagenta', GLOWI);
  // tunnel: dark interior, lit by its light fixtures (on the city: interchange in red alarm pulsing with the music), dark hull
  const tunMats = [];
  if (T.tun) {
    const u = TH.tun;
    // tunnel shape: th.tun.h (height under vault, 8 m), th.tun.vault (vault arc, 0 = flat ceiling), th.tun.opn (ceiling openings [[f0, f1], …]),
    // th.tun.spokes (colour of the light columns under the openings). h and vault: a number, keys [[f, value], …] or a function (f, s); f = 0 at entry, 1 at exitAt.
    // With one of them, walls and floor follow the drivable half-width s.w (M.wide of sim.js: the physics walls) instead of W. Without them, nothing changes.
    let ground; const FT = u.h != null || !!u.vault || !!u.opn, FI = new Map(); for (let k = 0; k <= cT; k++) FI.set(S[(T.t0 + k) % N], k / cT);
    const val = (v, d) => s => { const f = FI.get(s) ?? 0; if (v == null) return d; if (typeof v === 'number') return v; if (typeof v === 'function') return v(f, s);
      let j = 0; while (j < v.length - 1 && v[j + 1][0] < f) j++; const [fa, a] = v[j], [fb, b] = v[Math.min(j + 1, v.length - 1)]; return fb > fa ? a + (b - a) * clamp((f - fa) / (fb - fa), 0, 1) : a; };
    const tw = FT ? s => s.w : () => W, hh = val(u.h, 8), vt = val(u.vault, 0), hm = s => hh(s) - vt(s); tunHW = s => [hh(s), tw(s)]; const ceilingFn = (s, x) => hm(s) + vt(s) * Math.sqrt(Math.max(0, 1 - (x / tw(s)) ** 2));
    const WITHOUT = new Set(u.without || []); // th.tun.without: what the engine does not place: 'gates', 'lamps' (the lights stay, without their housings); 'lights': no fixture light, only the daylight from the openings; 'walls': neither walls, vault nor hull, the map's scenery makes them
    const isOpen = k => (u.opn || []).some(([a, b]) => k >= a * cT && k <= b * cT), facets = [] /* ceiling: pieces [start, length] outside the openings */;
    for (let k = 0, a = -1; k <= cT; k++) { const o = isOpen(k) || k === cT; if (!o && a < 0) a = k; if (o && a >= 0) { facets.push([a, k - a + (k === cT && !isOpen(k))]); a = -1; } }
    tunMats.push(mat('roadway', { emis: 1, side: THREE.DoubleSide, gloss: u.gloss ?? 0.3 }, ...u.ground), mat((u.tex || [])[0] || 'wallFace', BRIGHT2, u.wallMeshes[0], u.wallFace, u.tiles), mat((u.tex || [])[0] || 'wallFace', BRIGHT2, u.wallMeshes[1], u.wallFace, u.tiles), mat((u.tex || [])[1] || 'ceiling', BRIGHT2, u.ceiling)); /* th.tun.tex: other textures of the walls and vault (chapada: the cave rock) */
    tunMats.forEach((m, i) => m.color.setScalar(m.userData.amb = TH.alarm && (i === 1 || i === 2) ? 0.85 : u.ambient ?? TUN_AMB)); // th.tun.ambient: other ambient under the vault; city: the walls keep their vivid neon bands
    { // light fixtures staggered, one left, one right: the car's light and shadow switch sides at each fixture passed
      const d = new THREE.Object3D(), fx = u.neons.map(c => new THREE.InstancedMesh(geo('fixtureTunnel'), mat('paint', { emis: 1, c, fog: false }), Math.ceil(cT / BRIGHT_STEP))), nf = [0, 0], fallbackMat = mat('paint', { emis: 1, c: u.portal }); // fallback: one material for all the boxes (one per box left them out of the merge, one draw pass each)
      for (let i = T.t0 + 2, k = 0; i < T.t1 - 1; i += BRIGHT_STEP, k++) {
        const s = S[i % N], sd = k & 1 ? 1 : -1, x = s.x - s.tz * sd * (tw(s) - 1.7), z = s.z + s.tx * sd * (tw(s) - 1.7), yl = FT ? ceilingFn(s, tw(s) - 1.7) - 0.15 : 7.85;
        if (FT && isOpen(i - T.t0)) continue;
        if (!WITHOUT.has('lights')) emis(i % N, x, s.y + yl - 0.65, z, u.neons[k & 1], 21, 3, 1);
        if (WITHOUT.has('lamps')) continue;
        d.position.set(x, s.y + yl, z); d.rotation.set(0, across(s), 0); d.updateMatrix(); fx[k & 1].setMatrixAt(nf[k & 1]++, d.matrix);
        if (k % 6 === 3) pose('casingRescue', fallbackMat, scene, [s.x - s.tz * (tw(s) - 0.1), s.y + 2.6, s.z + s.tx * (tw(s) - 0.1)]).rotation.y = across(s); // illuminated emergency housing on the right wall
      }
      fx.forEach((m, c) => { m.count = nf[c]; scene.add(m); });
    }
    if (!FT) {
      ground = ribbon(T.t0, cT, -W, 0, W, 0, tunMats[0], 32);
      ribbon(T.t0, cT, -W, 8, -W, 0, tunMats[1]); ribbon(T.t0, cT, W, 8, W, 0, tunMats[2]); ribbon(T.t0, cT, -W, 8, W, 8, tunMats[3]);
      for (const [oa, ya, ob, yb] of [[-W - 1.5, 10, -W - 1.5, -u.hull], [W + 1.5, 10, W + 1.5, -u.hull], [-W - 1.5, 10, W + 1.5, 10]]) ribbon(T.t0, cT, oa, ya, ob, yb, concrete).castShadow = true;
    } else {
      const ng = s => -tw(s), ps = tw, dh = s => hh(s) + 2, NV = 10; // vault: NV facets of a half-ellipse, from the springings (hm) to the keystone (hh)
      ground = ribbon(T.t0, cT, ng, 0, ps, 0, tunMats[0], 32);
      if (!WITHOUT.has('walls')) { ribbon(T.t0, cT, ng, hm, ng, 0, tunMats[1]); ribbon(T.t0, cT, ps, hm, ps, 0, tunMats[2]); }
      if (!WITHOUT.has('walls')) for (const sg of [-1, 1]) ribbon(T.t0, cT, s => sg * (tw(s) + 1.5), dh, s => sg * (tw(s) + 1.5), -u.hull, concrete).castShadow = true;
      if (!WITHOUT.has('walls')) for (const [a, n] of facets) { // (each facet is a separate ribbon, merged afterwards with those of its material: see "fixed scenery merge")
        for (let j = 0; j < NV; j++) { const x = q => s => -tw(s) * Math.cos(Math.PI * q / NV), y = q => s => hm(s) + vt(s) * Math.sin(Math.PI * q / NV); ribbon(T.t0 + a, n, x(j), y(j), x(j + 1), y(j + 1), tunMats[3]); }
        ribbon(T.t0 + a, n, s => -tw(s) - 1.5, dh, s => tw(s) + 1.5, dh, concrete).castShadow = true;
      }
      if (u.spokes) for (const [fa, fb] of u.opn || []) { // one light column per opening, leaning towards the orb, and the light patch it casts on the ground
        const ka = Math.ceil(fa * cT), kb = Math.floor(fb * cT), s = S[(T.t0 + (ka + kb >> 1)) % N], ax = new V3(0, 1, 0).lerp(SD, 0.35).normalize(), h = hh(s), L = h / ax.y;
        const r = Math.max(1, Math.min(tw(s) * 0.7, Math.hypot(S[(T.t0 + kb) % N].x - S[(T.t0 + ka) % N].x, S[(T.t0 + kb) % N].z - S[(T.t0 + ka) % N].z) * 0.45));
        const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.25, L, 16, 1, true), addMat(tx('gradient', u.spokes, 1), { opacity: u.raysK ?? 0.55, polygonOffset: false }));
        m.quaternion.setFromUnitVectors(new V3(0, -1, 0), ax.clone().negate()); m.position.set(s.x, s.y + h, s.z).addScaledVector(ax, -L / 2); m.scale.y = -1; scene.add(m); // scale.y = -1: the bright gradient at the top, fading out at the ground
        const foot = new V3(s.x, s.y + h, s.z).addScaledVector(ax, -L); emis((T.t0 + (ka + kb >> 1)) % N, foot.x, s.y + 2.5, foot.z, u.spokes, r * 2.5, 2); // the foot of the column, at ground level
      }
    }
    if (MV) { tunMats[0].userData.mo = 1; tunMats[0].userData.mo0 = T.t0; if (SSR) { tunMats[0].userData.limp = 1; ground.geometry.setAttribute('limp', new THREE.Float32BufferAttribute(Array.from({ length: (cT + 1) * 2 }, (_, j) => mouAt((T.t0 + (j >> 1)) % N)), 1)); } } // th.wetVisible: the tunnel floor also reads MOTOR
    const pm = mat('paint', { emis: 1, c: u.portal });
    if (!WITHOUT.has('gates')) for (const i of [T.t0, T.t1]) { // portails lumineux
      const s = S[i], g = new THREE.Group(); g.position.set(s.x, s.y, s.z); g.rotation.y = across(s); scene.add(g);
      pose('portalTunnel', { portal: pm }, g, [0, 0, 0], tw(s)); if (FT) g.scale.y = hh(s) / 8;
    }
  }
  const LIGHTS = []; // the three gantry lights, one per countdown digit
  { // start line and gantry
    const s = S[0], g = new THREE.Group(); g.position.set(s.x, s.y, s.z); g.rotation.y = across(s); scene.add(g);
    const half = T.fit ? s.a : WS, out = Math.max(roadEdge(s, 1), roadEdge(s, -1)); // a start wider than the road has its legs at the wall, not in the way; on an open field (more than 10 m further) they stay by the road
    const css = n => '#' + n.toString(16).padStart(6, '0'), acc = css(TH.startLine[0]), framework = css(TH.startLine[1]);
    pose(TH.startLine[3] || 'startLine', { // th.startLine[3]: other gantry shape, same zones (chapada: bamboo); without it, the steel gantry
      ground: mat('checkerStripe', { emis: 1, net: 1 }, TH.startLine[2], 1), checker: mat('checkerStripe', { emis: 1, net: 1 }, TH.startLine[2], 0.45),
      concretePart: mat('concretePart'), steelMat: mat('steelMat', { c: TH.startLine[1] }), lattice: mat('latticeGantry', { alphaTest: 0.5, side: THREE.DoubleSide }, framework),
      label: mat('bannerLabel', { emis: 1, net: 1 }, acc, M.label, TH.startLine[2]), casing: mat('matGray'), ...Object.fromEntries([0, 1, 2].map(i => ['light' + i, LIGHTS[i] = mat('paint', { emis: 1, vertexColors: !!TH.startLine[4] })])), lampObj: mat('lampObj', { emis: 1 }),
    }, g, [0, 0, 0], TH.startLine[3] || out > half + 10 ? half : Math.max(half, out));
    emis(0, s.x, s.y + 8, s.z, 0xfff2d0, 18, 0.5); // gantry lighting: subdued, otherwise the start dazzles
  }
  { // chevrons on the outside of corners, viaduct piers, neon tubes on the roadside (speed markers)
    const dummy = new THREE.Object3D(), move = new THREE.Matrix4(), lay = (m, n) => m.setMatrixAt(n, REAL ? dummy.matrix.premultiply(move) : dummy.matrix);
    const sg = [0, 1].map(f => new THREE.InstancedMesh(geo('chevron'), mat(TH.chevTex || 'chevron', { emis: 1, side: THREE.DoubleSide, retroRefl: 1.5 }, f), 600)), cnt = [0, 0]; // retroreflectors: they light up in the headlights
    const poles = new THREE.InstancedMesh(geo('boxMesh', 0.14, 5.4, 0.14), mat('matGray'), 1200); let npo = 0; // two posts under each corner sign: it is a real sign, not an interface marker (in a tunnel, it is fixed to the wall)
    const piers = new THREE.InstancedMesh(clothe(geo('pierViaduct'), concrete), concrete, Math.ceil(N / 30) + 1); let np = 0; // one pier every 30 samples at most (60 places spilled over onto wangan: the extra piers became NaN pieces in the merge)
    const tubes = [glowM, glowC].map(m => new THREE.InstancedMesh(geo('tubeNeon'), m, 200)), nt = [0, 0];
    const streaks = ['#ff2bd6', '#00f0ff'].map(c => new THREE.InstancedMesh(geo('reflectionTube'), addMat(tx('gradient', c)), 200));
    for (let i = 0; i < N; i++) {
      const s = S[i], nx = -s.tz, nz = s.tx, inT = zone(i, 0) === 1;
      dummy.scale.set(1, 1, 1); dummy.rotation.set(0, across(s), 0); if (REAL) moveOf({ idx: i, x: s.x, y: s.y, z: s.z, d: 0 }, move); if (s.closed) continue;
      if (TH.tubes && i % 10 === 0 && !inT) { const k = i / 10, sd = (k >> 1) & 1 ? 1 : -1; emis(i, s.x + nx * sd * (W - 0.5), s.y + 3, s.z + nz * sd * (W - 0.5), [0xff2bd6, 0x00f0ff][(k & 1) ^ (sd > 0 ? 1 : 0)], 17, 0.8); } // one tube in two really lights: magenta, cyan, one side then the other
      if (TH.tubes && i % 10 === 0 && !inT) for (const sd of [-1, 1]) {
        const c = (i / 10 & 1) ^ (sd > 0 ? 1 : 0);
        dummy.position.set(s.x + nx * sd * (WS + 0.9), s.y + 3.5, s.z + nz * sd * (WS + 0.9)); dummy.updateMatrix(); lay(tubes[c], nt[c]);
        dummy.rotation.order = 'YXZ'; dummy.rotation.set(-Math.PI / 2, across(s), 0); dummy.scale.set(sd > 0 ? -1 : 1, 1, 1); // flat, lit side facing the tube
        dummy.position.set(s.x + nx * sd * (W - 3.2), s.y + 0.05, s.z + nz * sd * (W - 3.2)); dummy.updateMatrix(); lay(streaks[c], nt[c]++);
        dummy.rotation.order = 'XYZ'; dummy.rotation.set(0, across(s), 0); dummy.scale.set(1, 1, 1);
      }
      if (TH.piers != null && i % 30 === 0 && !inT) { const b = TH.piers + 1; dummy.position.set(s.x, (s.y - 1 + b) / 2, s.z); dummy.scale.set(1, Math.max(0.1, s.y - 1 - b), 1); dummy.updateMatrix(); lay(piers, np++); dummy.scale.set(1, 1, 1); }
      if (TH.chev && i % 6 === 0 && Math.abs(s.k) > (TH.chevK || 0.006) && cnt[s.k > 0 ? 0 : 1] < 600 && !chevExcept.some(z => z(i, 1) >= 1)) {
        const f = s.k > 0 ? 0 : 1, side = s.k > 0 ? -1 : 1, off = inT ? W - 0.2 : (atEdge ? roadEdge(s, side) : W) + 0.6;
        dummy.position.set(s.x + nx * side * off, s.y + 3, s.z + nz * side * off); dummy.lookAt(s.x, s.y + 3, s.z); dummy.updateMatrix();
        lay(sg[f], cnt[f]++);
        if (!inT) for (const u of [-1.8, 1.8]) { dummy.position.set(s.x + nx * side * (off + 0.1) + s.tx * u, s.y + 1.45, s.z + nz * side * (off + 0.1) + s.tz * u); dummy.updateMatrix(); lay(poles, npo++); } // from the ground (1.25 m below the roadway) to the top of the sign
      }
    }
    sg.forEach((m, f) => { m.count = cnt[f]; scene.add(m); }); poles.count = npo; scene.add(poles); piers.count = np; scene.add(piers);
    tubes.forEach((m, c) => { m.count = nt[c]; scene.add(m); streaks[c].count = nt[c]; scene.add(streaks[c]); fallback(streaks[c]); });
  }

  // reflections on the wet road: guardrail edge outside, wall neons in the interchange (those pulse with the music)
  for (const sd of [-1, 1]) {
    if (TH.reflections) fallback(ribbon(T.t1, cO, sd * WS, 0.04, sd * (WS - 4), 0.04, addMat(tx('gradient', TH.reflections))));
    if (T.tun && TH.tun.reflections) { const m = addMat(tx('gradient', TH.tun.reflections[sd < 0 ? 0 : 1])); ribbon(T.t0, cT, sd * W, 0.04, sd * (W - 5), 0.04, m); tunMats.push(m); }
  }
  if (TH.ads) { // gantries above the road, with a scrolling advertising screen
    for (const [i, txt] of ['ネオン // SPEED // 危険 // ', '電脳 CITY ★ 24H ★ ', '>>> NOODLE BAR >>> ホテル '].entries()) {
      const c = ['#ff2bd6', '#00f0ff', '#fcee0a'][i];
      adMasts.push(mat('screenAd', GLOWI, c, txt));
    }
    for (let i = 70, k = 0; i < N; i += 90) {
      if (zone(i, 40) > 0) continue;
      const s = S[i], gr = new THREE.Group(); gr.position.set(s.x, s.y, s.z); gr.rotation.y = across(s); scene.add(gr);
      emis(i, s.x, s.y + 9, s.z, [0xff2bd6, 0x00f0ff, 0xfcee0a][k % 3], 24, 1.2); // the screen lights the road beneath it
      pose('gantryAd', { screen: adMasts[k++ % 3], concretePart: concrete }, gr, [0, 0, 0], WS);
    }
  }

  backdrop && await whoosh();
  // ---------- map scenery: scenery-<map>.js ----------
  const STM = [], steam = (x, y, z) => STM.push([x, y, z]); // steam vents declared by the scenery (plumes: see blur)
  // ---------- water (h.water): one surface for seas, harbours and floods, that works with the light ----------
  // water(y, o) lays a horizontal plane at height y and returns its mesh. Per pixel: the mirror image of the scenery and the sky (one more render of the scene per view, from under the plane: see waterFrame),
  // a Fresnel term (clear and showing the bed close to the camera, a mirror at grazing angles), the sun as a moving glitter path, ripples that flatten with distance (three layers of one normal map, filtered: no shimmer on a 270-line grid),
  // depth colour and shore foam read from a map of the bed drawn once from above (waterBake). ?mirror=0 or o.mirror: 0: no extra render, the sky's colours instead.
  // shortcut: one mirror per view, at the height of the first water of the map; a map with water at two levels needs one target per level.
  const WATERS = [], MIRROR = Q.get('mirror') !== '0' && TH.waterMirror !== 0; let WNORM = null; // th.waterMirror: 0 switches the mirror render off for a map
  const waterNormals = () => { if (WNORM) return WNORM; const n = 256, d = new Uint8Array(n * n * 4), hs = k => { const x = Math.sin(k * 127.1) * 43758.5453; return x - Math.floor(x); }; // 24 sine waves of whole frequencies: the image tiles; rg = slope, b = height (the foam's pattern)
    const WV = Array.from({ length: 24 }, (_, k) => { const fx = Math.round((hs(k) * 2 - 1) * 9), fz = Math.round((hs(k + 50) * 2 - 1) * 9), fq = Math.hypot(fx, fz) || 1; return [fx, fz, hs(k + 100) * 6.283, 1 / fq]; });
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let gx = 0, gz = 0, hg = 0; for (const [fx, fz, ph, a] of WV) { const t = 6.283 * (fx * i + fz * j) / n + ph, c = Math.cos(t) * a; gx += c * fx; gz += c * fz; hg += Math.sin(t) * a; }
      const o = (j * n + i) * 4; d[o] = 128 + clamp(gx * 14, -127, 127); d[o + 1] = 128 + clamp(gz * 14, -127, 127); d[o + 2] = clamp(128 + hg * 40, 0, 255); d[o + 3] = 255; }
    WNORM = new THREE.DataTexture(d, n, n); WNORM.wrapS = WNORM.wrapT = THREE.RepeatWrapping; WNORM.magFilter = THREE.LinearFilter; WNORM.minFilter = THREE.LinearMipmapLinearFilter; WNORM.generateMipmaps = true; WNORM.needsUpdate = true; return WNORM; };
  // o: size [width, depth], x, z of the plane · shallow, deep colours · clarity depth at which the bed fades · depth deepest bed recorded (keep it above a tunnel under the water) · top height over the water above which nothing is shore ·
  //    foam width of the shore foam as a depth, 0 = none, foamCol · ripple size and rough strength of the ripples, wind [x, z], flow speed · glitter of the sun · shine share of the reflections kept, 1 by default: less where they compete with the scenery · sky zenith colour without the mirror · lift for water just over a road · order renderOrder
  const water = (y, o = {}) => {
    const col = (c, d) => ({ value: new THREE.Color(c ?? d) }), [sw, sh] = o.size || [12000, 12000], [wx, wz] = o.wind || [0.7, 0.3];
    const mt = new THREE.ShaderMaterial({ fog: true, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, // alpha of the target stays at 1 or more: ssr reads "not a wet road"
      uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uN: { value: waterNormals() }, uRef: { value: null }, uRM: { value: new THREE.Matrix4() }, uBa: { value: null }, uBB: { value: new THREE.Vector4() }, uCam: LUX.uCam, uSunD: LUX.uSunD, uSunC: { value: SUNC }, uSkyH: { value: FOG_OUT },
        uSkyZ: col(o.sky, new THREE.Color(TH.fog).multiplyScalar(0.55)), uShal: col(o.shallow, 0x3fb8b0), uDeep: col(o.deep, 0x0e3a5c), uFoam: col(o.foamCol, 0xf2f6f4),
        uP: { value: new THREE.Vector4(0, o.ripple ?? 9, o.rough ?? 0.6, 0) }, uQ: { value: new THREE.Vector4(o.depth ?? 8, o.clarity ?? 2.5, o.foam ?? 2.5, o.glitter ?? 1) }, uWind: { value: new THREE.Vector2(wx, wz).multiplyScalar(o.flow ?? 0.035) } }, // uP = (time, ripple size in m, ripple strength, mirror on); uQ = (depth range, clarity in m, foam width in m, glitter)
      vertexShader: `varying vec3 vW; varying vec4 vR; uniform mat4 uRM;
        #include <fog_pars_vertex>
        void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vR = uRM * w; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
        }`,
      fragmentShader: `uniform sampler2D uN, uRef, uBa; uniform vec4 uBB, uP, uQ; uniform vec3 uCam, uSunD, uSunC, uSkyH, uSkyZ, uShal, uDeep, uFoam; uniform vec2 uWind; varying vec3 vW; varying vec4 vR;
        #include <fog_pars_fragment>
        void main(){
          vec3 V = uCam - vW; float dist = length(V); V /= dist;
          vec2 p = vW.xz / uP.y, wd = uWind * uP.x; // ripples: two layers sliding across each other and a swell five times larger; flattened with distance
          vec2 g = texture2D(uN, p + wd).rg + texture2D(uN, p * 1.93 + vec2(.37, .11) - wd.yx * 1.7).rg - 1. + (texture2D(uN, p * .21 + wd * .4).rg - .5) * 1.5;
          g *= uP.z / (1. + dist * .004); vec3 N = normalize(vec3(-g.x, 1., -g.y));
          float F = .02 + .98 * pow(1. - max(dot(N, V), 0.), 5.); // Fresnel: 2 % seen from above, a mirror at grazing angles
          F *= ${(o.shine ?? 1).toFixed(2)};
          vec3 rd = reflect(-V, N); rd.y = abs(rd.y);
          vec3 R = mix(uSkyH, uSkyZ, pow(rd.y, .6));
          if (uP.w > 0.) R = texture2D(uRef, clamp(vR.xy / vR.w + g * vec2(.05, .12), .002, .998)).rgb; // the mirror image, displaced by the ripples (more in height: reflections stretch towards the viewer)
          float sp = pow(max(dot(N, normalize(V + uSunD)), 0.), 120.) * uQ.w; // the sun: a path of glitter towards it
          vec2 bu = (vW.xz - uBB.xy) * uBB.zw; float d = uQ.x; // depth of the water in m, from the map of the bed (0 at the shore, negative under land)
          if (bu.x > 0. && bu.x < 1. && bu.y > 0. && bu.y < 1.) d = uQ.x - texture2D(uBa, bu).r * (uQ.x + 2.);
          float dw = max(d, 0.), body = 1. - exp(-dw / uQ.y); // how much of the bed the water hides
          vec3 c = mix(uShal, uDeep, 1. - exp(-dw / (uQ.y * 2.5))) * (1. + dot(g, normalize(uSunD.xz + 1e-4)) * .45); // each ripple has a lit and a dark flank
          float lap = .5 + .5 * sin(uP.x * 1.1 - d * 5. / max(uQ.z, .01)), fo = uQ.z > 0. ? smoothstep(uQ.z, 0., d) * step(-1.2, d) : 0.; // foam: a band at the shore that breathes, cut out by the pattern (crisp patches, not a gradient)
          fo = step(1. - fo * (.55 + .45 * lap), texture2D(uN, vW.xz / 5. + wd * 2.).b * .5 + texture2D(uN, vW.xz / 2.3 - wd).b * .5 + .22);
          float a = clamp(max(F, body) + sp, 0., 1.);
          c = (c * (a - F) + R * F) / max(a, .001) + uSunC * sp * 1.6;
          c = mix(c, uFoam, fo); a = max(a, fo * .92);
          gl_FragColor = vec4(c, a);
          #include <fog_fragment>
        }` });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), mt); m.rotation.x = -Math.PI / 2; m.position.set(o.x || 0, y, o.z || 0); m.renderOrder = o.order ?? 2; m.userData.dyn = 1; scene.add(m); if (o.lift) { mt.polygonOffset = true; mt.polygonOffsetFactor = mt.polygonOffsetUnits = -o.lift; } // o.lift: depth offset, for water a few centimetres over a road (it would show through at a distance)
    WATERS.push({ m, y, o, U: mt.uniforms, rt: null }); return m; };
  // the map of the bed, once: the scene drawn from above by a flat camera, each pixel writing its height between -depth (0) and +2 m (1) over the water. Two passes into the same image:
  // from high up (cliffs and quays read as land), then from o.top above the water (1.5 m) over it, so that what overhangs (bridge, tree crown, lamp head) gives way to the bed under it.
  const BATHY = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uY: { value: new V3() } }, fragmentShader: 'uniform vec3 uY; varying float vY; void main(){ gl_FragColor = vec4(clamp((vY - uY.x + uY.y) / (uY.y + uY.z), 0., 1.)); }',
    vertexShader: `varying float vY;
      void main(){
      #include <begin_vertex>
      vec4 wp = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        wp = instanceMatrix * wp;
      #endif
      vY = (modelMatrix * wp).y;
      #include <project_vertex>
      }` });
  const waterBake = w => { const D = w.U.uQ.value.x, top = w.o.top ?? 1.5; let b = w.o.bounds; if (!b) { b = [1e9, 1e9, -1e9, -1e9]; for (const q of S) { b[0] = Math.min(b[0], q.x - 500); b[1] = Math.min(b[1], q.z - 500); b[2] = Math.max(b[2], q.x + 500); b[3] = Math.max(b[3], q.z + 500); } } // o.bounds = [x0, z0, x1, z1]; by default the track and 500 m around it; beyond, deep water
    const [x0, z0, x1, z1] = b, px = Math.max(0.5, (x1 - x0) / 2048, (z1 - z0) / 2048), cam = new THREE.OrthographicCamera((x0 - x1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, (z0 - z1) / 2, 0, 1), hid = [], cc = new THREE.Color(), ca = renderer.getClearAlpha(); renderer.getClearColor(cc);
    w.rt = new THREE.WebGLRenderTarget(Math.ceil((x1 - x0) / px), Math.ceil((z1 - z0) / px), { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    scene.traverse(q => { const mq = q.material; if (q.visible && mq && (!q.isMesh || q.isBatchedMesh || Array.isArray(mq) || mq.isShaderMaterial || mq.fog === false || mq.transparent && !mq.depthWrite)) { hid.push(q); q.visible = false; } }); // neither sky, particles, glows nor the water itself
    cam.rotation.x = -Math.PI / 2; cam.layers.mask = 1 | 1 << 2 | 1 << 3; BATHY.uniforms.uY.value.set(w.y, D, 2); scene.overrideMaterial = BATHY; renderer.setRenderTarget(w.rt); renderer.setClearColor(0, 1);
    for (const [hh, k] of [[3000, 1], [top, 0]]) { cam.position.set((x0 + x1) / 2, w.y + hh, (z0 + z1) / 2); cam.far = hh + D; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); renderer.autoClearColor = !!k; renderer.render(scene, cam); }
    renderer.autoClearColor = true; scene.overrideMaterial = null; renderer.setClearColor(cc, ca); for (const q of hid) q.visible = true;
    w.U.uBa.value = w.rt.texture; w.U.uBB.value.set(x0, z1, 1 / (x1 - x0), -1 / (z1 - z0)); };
  // each frame, per view: the time, and the mirror image: the scene seen by the camera reflected under the water plane, its near plane laid on the water (nothing under the surface shows), into a target half the size of the view's
  const WCAM = new THREE.PerspectiveCamera(), WPL = new THREE.Plane(), WV4 = new THREE.Vector4(), WQ = new THREE.Vector4(), WB = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1), WUP = new V3(), WTG = new V3();
  const waterFrame = (vu, cam, now, lm) => { const w0 = WATERS[0], y = w0.y, bd = w0.o.bounds, on = MIRROR && w0.o.mirror !== 0 && cam.position.y > y + 0.1 && lm < 0.95 && !(bd && (cam.position.x < bd[0] - 300 || cam.position.x > bd[2] + 300 || cam.position.z < bd[1] - 300 || cam.position.z > bd[3] + 300)); // no mirror under a tunnel, nor 300 m away from a bounded water
    for (const w of WATERS) { if (!w.rt) waterBake(w); w.U.uP.value.x = now * 0.001; w.U.uP.value.w = on ? 1 : 0; }
    if (!on) return;
    const tw = Math.max(1, vu.rt.width >> 1), th = Math.max(1, vu.rt.height >> 1); if (!vu.wr || vu.wr.width !== tw || vu.wr.height !== th) { if (vu.wr) vu.wr.dispose(); vu.wr = new THREE.WebGLRenderTarget(tw, th, { type: vu.rt.texture.type, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); }
    cam.updateMatrixWorld(); WCAM.position.set(cam.position.x, 2 * y - cam.position.y, cam.position.z); WTG.set(0, 0, -1).applyQuaternion(cam.quaternion).add(cam.position); WTG.y = 2 * y - WTG.y; WUP.set(0, 1, 0).applyQuaternion(cam.quaternion); WUP.y = -WUP.y;
    WCAM.up.copy(WUP); WCAM.lookAt(WTG); WCAM.layers.mask = cam.layers.mask; WCAM.updateMatrixWorld(); WCAM.projectionMatrix.copy(cam.projectionMatrix); WCAM.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
    WPL.set(WUP.set(0, 1, 0), -y).applyMatrix4(WCAM.matrixWorldInverse); WV4.set(WPL.normal.x, WPL.normal.y, WPL.normal.z, WPL.constant); const e = WCAM.projectionMatrix.elements; // near plane laid on the water (oblique projection)
    WQ.set((Math.sign(WV4.x) + e[8]) / e[0], (Math.sign(WV4.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); WV4.multiplyScalar(2 / WV4.dot(WQ)); e[2] = WV4.x; e[6] = WV4.y; e[10] = WV4.z + 1; e[14] = WV4.w;
    for (const w of WATERS) w.m.visible = false; renderer.setRenderTarget(vu.wr); renderer.render(scene, WCAM);
    for (const w of WATERS) { w.m.visible = true; w.U.uRef.value = vu.wr.texture; w.U.uRM.value.copy(WB).multiply(WCAM.projectionMatrix).multiply(WCAM.matrixWorldInverse); } };
  SOUND.spots(M.id); // the sources of a former build of this map
  const beams = [], BREAKABLES = [], sceneryTick = window.SCENERY[TH.scenery]({ water, breakable: (...a) => BREAKABLES.push(a), guardM: (sg, ...r) => ribbon(...r), THREE, scene, T, S, N, W: WS, M, TH, ribbon, rnd, across, zone, emis, geo, mat, tx, addMat, box, concrete, beams, pose, zones, clothe, steam, light: { fog: FOG_OUT, sunColor: SUNC, hemi, sun }, softPuffs: (...a) => softPuffs(...a), time: () => tTraffic, lapCount: () => race ? race.laps : 0 }); // laps: those of the current race (0 outside a race), for the scenery's last lap // blur: the game's particles open to the scenery, to call from the tick (they don't exist yet at load time); the scenery calls step(dt) itself

  // ---------- indoor mask: where the light of the outside does not reach ----------
  // A top-down image of the tunnel and of the halls the scenery declares (tick.indoor): r = indoor level (0..1), g and b = ceiling and floor heights. Every material reads it per pixel (luIn):
  // sun, sky light, fog and the eye's exposure follow the place of the POINT, not of the camera. From outside, the tunnel is a dark mouth; from inside, the exit is a bright patch (see the eye, viewFrame).
  // tick.indoorW(i): half-width of a scenery hall at sample i (s.w + 4 m by default); tick.indoorH: its height (1.2 × s.w, at least 12 m). No tunnel, no hall: no mask, no shader line.
  { const ti = sceneryTick && sceneryTick.indoor, L = T.t1 - T.t0, lv = Float32Array.from({ length: N }, (_, i) => { const a = (i - T.t0 + N) % N; return Math.max(T.tun && a <= L ? Math.min(1, (a + 1) / 4, (L - a + 1) / 4) : 0, ti ? ti(i) : 0); }); // 8 m of half-light inside each mouth
    const on = []; lv.forEach((l, i) => { if (l > 0.01) { const s = S[i], tn = T.tun && (i - T.t0 + N) % N <= L && tunHW ? tunHW(s) : null; on.push([s, l, tn ? tn[1] + 1.5 : sceneryTick.indoorW ? sceneryTick.indoorW(i) : s.w + 4, tn ? tn[0] + 0.6 : sceneryTick.indoorH || Math.max(12, s.w * 1.2)]); } });
    if (on.length) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, y0 = 1e9; for (const [s, , r] of on) { x0 = Math.min(x0, s.x - r - 8); x1 = Math.max(x1, s.x + r + 8); z0 = Math.min(z0, s.z - r - 8); z1 = Math.max(z1, s.z + r + 8); y0 = Math.min(y0, s.y - 3); }
      const px = Math.max(1, (x1 - x0) / 1024, (z1 - z0) / 1024), w = Math.ceil((x1 - x0) / px), h = Math.ceil((z1 - z0) / px), D = new Float32Array(w * h * 4); for (let k = 0; k < w * h; k++) { D[k * 4 + 1] = -1e4; D[k * 4 + 2] = 1e4; }
      for (const [s, l, r, ht] of on) { const R = r + 2 * px, cx = (s.x - x0) / px, cz = (s.z - z0) / px; // heights are written two texels wider than the level: the filtered edge of r never reads an empty height
        for (let j = Math.max(0, Math.floor(cz - R / px)); j <= Math.min(h - 1, cz + R / px); j++) for (let i = Math.max(0, Math.floor(cx - R / px)); i <= Math.min(w - 1, cx + R / px); i++) {
          const d = Math.hypot(i + 0.5 - cx, j + 0.5 - cz) * px, o = (j * w + i) * 4; if (d > R) continue;
          D[o] = Math.max(D[o], l * clamp((r - d) / px + 0.5, 0, 1)); D[o + 1] = Math.max(D[o + 1], s.y + ht - y0); D[o + 2] = Math.min(D[o + 2], s.y - 3 - y0); } }
      INDOOR = new THREE.DataTexture(Uint16Array.from(D, THREE.DataUtils.toHalfFloat), w, h, THREE.RGBAFormat, THREE.HalfFloatType); INDOOR.minFilter = INDOOR.magFilter = THREE.LinearFilter; INDOOR.needsUpdate = true;
      LUX.uInT.value = INDOOR; LUX.uInB.value.set(x0, z0, 1 / (w * px), 1 / (h * px)); const dj = T.tun && TH.tun.day || 0; LUX.uInP.value.set(y0, 1, 1, 0.25 * TH.hemi[2] / (TH.hemi[2] + 0.5 * TH.sun[1]) * (1 - dj) + dj); } } // w: what a lit surface keeps indoors, a quarter of the sky light and no sun (th.tun.day: all of it)
  // ---------- far lights: the pool only holds NL lights, a few bays of a place full of lamps: they were seen coming on one by one ahead of the car, and the ground with them ----------
  // Every fixed light is laid once on a top-down image of the map (rgb = square root of what it gives the ground, a = height of that ground). The pool keeps the lights of a circle just ahead of the car; from its middle to its edge they fade out as the image fades in, pixel by pixel at the same distance.
  // shortcut: the image knows neither the direction of the light nor a broken lamp, one height per point; seen from beyond the pool it does not show
  const slots = NL - 5 - (CARD.look.neon ? 3 : 0); if (BRIGHTS.length > slots) { const AHEAD = 8, SPAN = 6, GAIN = 4; // slots: what the cars and the bursts leave (see viewFrame, put)
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, y0 = 1e9, y1 = -1e9; for (const l of BRIGHTS) { const y = S[l.i].y; x0 = Math.min(x0, l.x - l.r); x1 = Math.max(x1, l.x + l.r); z0 = Math.min(z0, l.z - l.r); z1 = Math.max(z1, l.z + l.r); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const px = Math.max(1, (x1 - x0) / 1024, (z1 - z0) / 1024), w = Math.ceil((x1 - x0) / px) + 1, h = Math.ceil((z1 - z0) / px) + 1, range = Math.max(1, y1 - y0), F = new Float32Array(w * h * 3), D = new Uint8Array(w * h * 4), best = new Float32Array(w * h);
    for (const l of BRIGHTS) { const gy = S[l.i].y, up = Math.max(1, l.y - gy), cx = (l.x - x0) / px, cz = (l.z - z0) / px, R = l.r / px; // the same falloff as LU_F, on flat ground
      for (let j = Math.max(0, Math.floor(cz - R)); j <= Math.min(h - 1, cz + R); j++) for (let i = Math.max(0, Math.floor(cx - R)); i <= Math.min(w - 1, cx + R); i++) { const d2 = ((i + 0.5 - cx) ** 2 + (j + 0.5 - cz) ** 2) * px * px + up * up, a = 1 - d2 / (l.r * l.r), o = j * w + i; if (a <= 0) continue;
        const v = a * a * up / Math.sqrt(d2) * BRIGHT_GAIN; F[o * 3] += l.c.r * v; F[o * 3 + 1] += l.c.g * v; F[o * 3 + 2] += l.c.b * v; if (v > best[o]) { best[o] = v; D[o * 4 + 3] = Math.round((gy - y0) / range * 255); } } }
    for (let o = 0; o < w * h; o++) for (let c = 0; c < 3; c++) D[o * 4 + c] = Math.min(255, Math.round(Math.sqrt(F[o * 3 + c] / GAIN) * 255));
    const im = new THREE.DataTexture(D, w, h); im.minFilter = im.magFilter = THREE.LinearFilter; im.needsUpdate = true;
    LUX.uFaT.value = im; LUX.uFaB.value.set(x0, z0, 1 / (w * px), 1 / (h * px)); LUX.uFaH.value.set(y0, range, GAIN);
    // radius of the circle at each sample: never more lights inside than slots; least value around, then mean of those: it slides without ever passing the true one
    const raw = S.map((_, i) => { const c = S[(i + AHEAD) % N]; return Math.min(400, BRIGHTS.map(l => Math.hypot(l.x - c.x, l.z - c.z)).sort((a, b) => a - b)[slots]); }), around = (A, f) => A.map((_, i) => { let v = f ? 0 : 1e9; for (let d = -SPAN; d <= SPAN; d++) { const q = A[(i + d + N) % N]; v = f ? v + q / (2 * SPAN + 1) : Math.min(v, q); } return v; });
    FARL = { ahead: AHEAD, R: around(around(raw), 1) }; }
  // rain: sharp streaks that lengthen and rush towards the camera with speed, leaning with the wind; bright head, tail fading out (additive blend, no blur)
  // strength 1 = 400 drops; beyond that (downpour, rain zones > 1), more drops, longer; and impacts that splash back onto the roadway in front of the car
  const RN = 2400, rainP = new Float32Array(RN * 3), rainGeo = new THREE.BufferGeometry();
  const rand = (k => () => (k = k * 16807 % 2147483647) / 2147483647)(11); // separate random draw: the rnd sequence is unchanged (only the first 400 drops draw from it, as before)
  for (let i = 0; i < RN; i++) { const r = i < 400 ? rnd : rand; rainP.set([r() * 80 - 40, r() * 30, r() * 80 - 40], i * 3); }
  const rainB = Float32Array.from({ length: RN }, () => 0.45 + 0.55 * rand()); // near and far: drops of varying brightness; the tint is redone every frame (lit rain, see viewFrame)
  // everything is computed in the shader: each drop keeps its start position (position) and its brightness; the view only sends its accumulated offset (rainO), the speed, the wind and the lights
  { const P = new Float32Array(RN * 6), Q = new Float32Array(RN * 4); for (let i = 0; i < RN; i++) { P.set(rainP.subarray(i * 3, i * 3 + 3), i * 6); P.set(rainP.subarray(i * 3, i * 3 + 3), i * 6 + 3); Q.set([rainB[i], 0, rainB[i], 1], i * 4); }
    rainGeo.setAttribute('position', new THREE.BufferAttribute(P, 3)); rainGeo.setAttribute('qb', new THREE.BufferAttribute(Q, 2)); }
  const RU = { uO: { value: new V3() }, uV: { value: new V3() }, uF: { value: new THREE.Vector2() }, uGl: { value: 0 }, uAmb: { value: 0 }, uHph: { value: 0 }, uOp: { value: 1 }, uNL: { value: 0 },
    uRL: { value: new Float32Array(8 * 4) }, uRC: { value: new Float32Array(8 * 3) } };
  const rain = new THREE.LineSegments(rainGeo, new THREE.ShaderMaterial({ uniforms: RU, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false,
    vertexShader: `attribute vec2 qb; uniform vec3 uO, uV; uniform vec2 uF; uniform float uGl, uAmb, uHph; uniform int uNL; uniform vec4 uRL[8]; uniform vec3 uRC[8]; varying vec3 vC;
      void main() {
        vec3 p = position - uO; p.xz = mod(p.xz + 40., 80.) - 40.; p.y = mod(p.y, 30.); // the drop recedes by the car's speed, falls, and comes back on the other side of the 80 m cube
        vec3 c = vec3(.62, .8, 1.) * uAmb; float f = dot(p.xz, uF);
        if (f > 1. && f < 40. && p.y < 3. && abs(p.z * uF.x - p.x * uF.y) < 1.5 + f * .3) c += vec3(1., .95, .82) * (uHph * (1. - f / 40.)); // headlights: cone in front of the car, low
        for (int k = 0; k < 8; k++) { if (k >= uNL) break; vec3 d = p - uRL[k].xyz; float w = 1. - dot(d, d) * uRL[k].w; if (w > 0.) c += uRC[k] * (.3 * w * w); }
        c *= qb.x;
        if (qb.y > .5) { c *= vec3(.13, .15, .2); p += vec3(uV.x * .035 + uGl * .12, uGl, uV.z * .035 + uGl * .05); } // tail light off, tilted by the wind and stretched by speed
        vC = c; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
      }`,
    fragmentShader: 'uniform float uOp; varying vec3 vC; void main() { gl_FragColor = vec4(vC, uOp); }' }));
  rain.frustumCulled = false; scene.add(rain);
  const SN = 300, splP = new Float32Array(SN * 3), splC = new Float32Array(SN * 3), splA = new Float32Array(SN).map(() => rand() * 0.14), splD = new Float32Array(SN), splGeo = new THREE.BufferGeometry(); // impacts : vie de 0,14 s
  splGeo.setAttribute('position', new THREE.BufferAttribute(splP, 3)); splGeo.setAttribute('color', new THREE.BufferAttribute(splC, 3));
  const splash = new THREE.Points(splGeo, new THREE.PointsMaterial({ size: 2, sizeAttenuation: false, vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }));
  splash.frustumCulled = false; scene.add(splash);

  await buildStep(0.6, 'PRÉPARATION DU CIRCUIT', 2); // the scenery is built
  // ---------- car: geometry in shapes-cars.js, livery in textures-cars.js; here the placement, the wheels that turn and steer, the brake lights, the roll ----------
  const carG = new THREE.Group(), body = new THREE.Group(); carG.add(body); carG.userData.dyn = 1; scene.add(carG); // dyn: do not merge into the fixed scenery (see "merge")
  const L = CARD.look, K = L.type || 'gtr'; // the model from shapes-cars.js
  const VO = SHAPES.vehicle(K), livery = col => mat('livery', { gloss: 0.9 }, VO.plan, col, L.stripes || 0); // one livery per tint: the player's, one per opponent
  const carMat = livery(L.col), brakeMat = new THREE.MeshBasicMaterial({ color: 0x8a1020 }), lampMat = new THREE.MeshBasicMaterial({ color: 0xfff2d0 });
  const part = (ge, mat, x, y, z, parent = body) => { const m = new THREE.Mesh(ge, mat); m.position.set(x, y, z); parent.add(m); return m; };
  const skin = { carBody: carMat, blackM: gloss(mat('carTrim'), 0.4), headlight: lampMat, fire: brakeMat };
  for (const zn in VO.zones) part(VO.zones[zn], skin[zn], 0, 0, 0);
  const [xr, xf, zr, zf, rr, tw] = VO.wheels, wheelGeo = SHAPES.wheelCar(rr, tw, K), wheelMat = mat('wheelCar', {}, K);
  for (const i of [0, 1]) for (const sg of [-1, 1]) { // children 1 to 4 of carG, the two front wheels last: fxCar turns and steers them
    const st = new THREE.Group(); st.position.set(i ? xf : xr, rr, sg * (i ? zf : zr)); carG.add(st);
    part(wheelGeo, wheelMat, 0, 0, 0, st);
  }
  carG.traverse(o => { o.castShadow = o.material !== lampMat && o.material !== brakeMat; }); // headlights and lights (20 cm pieces): their shadow is not visible
  // reflections: the real scenery seen from player 1's car, in a 32 px per face cube map, one face every six frames (refFace, each one near 100 draw calls: done every other frame, it cost 0.25 to 0.5 ms of GPU per frame on average; the whole cube is redone in 0.3 s at 120 frames/s, before rendering view 1);
  // view up to 300 m only (at 3° per pixel, further away it does almost nothing and costs draw calls): the sky and the orb are scaled to a tenth on this side of it;
  // the body adds it to its colour (envMap), weighted per pixel by a mask taken from the livery: glazing (dark, bluish) strong, paint moderate, seals and frames almost nothing.
  // Rivals and other players share the same cube map: taken at player 1's car, it is not exact for them, but at their size on screen it does not show
  // Each face is drawn in REFL_K slices, one per frame (the scene shared in REFL_K batches on the first slice, the sky in the first, what is transparent in the last): same pace and same average cost as a whole face every six frames,
  // but a frame only carries a sixth of it (a whole face, up to 190 draw passes, alone pushed the loaded maps past BUDGET.drawCalls). The slices accumulate in refRT (32 px, depth included), copied into the face once complete (one pass): never a half-drawn face on screen
  const CUBE = new THREE.WebGLCubeRenderTarget(32, { generateMipmaps: false, minFilter: THREE.LinearFilter }), refCam = new THREE.CubeCamera(0.5, 300, CUBE); refCam.coordinateSystem = renderer.coordinateSystem; refCam.updateCoordinateSystem(); refCam.children.forEach(c => { c.layers.enable(SHDD); c.layers.enable(SHDI); }); // r187 only sets the six faces in update(), which the game does not call (one face per frame) // moving objects that cast a shadow
  const REFL_K = 6, refFr = new THREE.Frustum(), refM = new THREE.Matrix4(), refRT = new THREE.WebGLRenderTarget(32, 32, { generateMipmaps: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), refS = new THREE.Scene(); refRT.texture.name = 'reflections'; let refF = 0, refP = []; // refP: [object, slice] for the face being drawn
  { const q = new THREE.Mesh(quad.geometry, new THREE.MeshBasicMaterial({ map: refRT.texture, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); q.frustumCulled = false; refS.add(q); } // the copy of refRT into the face, pixel for pixel
  const refFace = () => { // player 1's car is not visible in its own cube map; the sun's shadow is not recomputed for so little
    const k = refF % REFL_K, f = (refF / REFL_K | 0) % 6, P = refCam.position, sp = sky.position.clone(), dp = sunDisc.position.clone(), ds = sunDisc.scale.x, ks = sky.scale.x; refF++;
    P.set(carG.position.x, carG.position.y + 0.9, carG.position.z); refCam.updateMatrixWorld(true);
    if (!k) { refP = []; let j = 0; const c = refCam.children[f]; refFr.setFromProjectionMatrix(refM.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); // equal-share batches of what the face sees
      const batch = o => o === sky || o === sunDisc ? 0 : o.children.length || [].concat(o.material).some(m => m.transparent || !m.depthTest) ? REFL_K - 1 : !o.visible || o.isSprite || o.frustumCulled && !refFr.intersectsObject(o) ? 0 : j++ % (REFL_K - 1); // the last slice already has what is transparent
      const va = o => { if (o.isMesh || o.isPoints || o.isLine || o.isSprite) refP.push([o, batch(o)]); else o.children.forEach(va); }; scene.children.forEach(va); } // a mesh keeps its children with it
    sky.position.copy(P); sky.scale.setScalar(0.1); sunDisc.position.copy(P).addScaledVector(SD, 200); sunDisc.scale.setScalar(ds / 10); sky.updateMatrixWorld(); sunDisc.updateMatrixWorld();
    const vis = carG.visible, rt = renderer.getRenderTarget(), caches = []; carG.visible = false;
    for (const [o, t] of refP) if (t !== k && o.visible) { o.visible = false; caches.push(o); }
    renderer.setRenderTarget(refRT); renderer.autoClear = !k; renderer.render(scene, refCam.children[f]); renderer.autoClear = true; // the following slices add to the first, depth included
    for (const o of caches) o.visible = true;
    carG.visible = vis; renderer.setRenderTarget(rt);
    sky.position.copy(sp); sky.scale.setScalar(ks); sunDisc.position.copy(dp); sunDisc.scale.set(ds, ds, 1); sky.updateMatrixWorld(); sunDisc.updateMatrixWorld();
    if (k === REFL_K - 1) { renderer.setRenderTarget(CUBE, f); renderer.render(refS, postCam); renderer.setRenderTarget(rt); } // complete face: copied into the cube
  };
  const reflects = m => { // the mask: red = share of the reflection (three's specularMap)
    const src = m.map.image.getContext('2d').getImageData(0, 0, 128, 128).data;
    m.specularMap = tex(128, 128, g => { const im = g.createImageData(128, 128);
      for (let i = 0; i < src.length; i += 4) { const r = src[i], v = src[i + 1], b = src[i + 2], l = (r * 0.3 + v * 0.59 + b * 0.11) / 255, k = l < 0.32 ? (b > r + 6 ? 0.9 : 0.08) : 0.45; im.data.fill(k * 255, i, i + 3); im.data[i + 3] = 255; }
      g.putImageData(im, 0, 0); });
    return Object.assign(m, { envMap: CUBE.texture, combine: THREE.AddOperation, reflectivity: 1 });
  };
  reflects(carMat);
  // car footprint: the dynamic light's shadow box (BOX) and the ghost take its footprint
  // FIT (TEAMS.<team>.fit, optional): where a vehicle drawn by its map really has its wheels and lamps, when they are not those of the model of the physics: { rear: [x, z], front: [x, z], tail: [x, y, z], fire: [x, y] of its nitro fire, mark: its ground mark, as in TR, shade: [half length, top, half width] of its shadow under the lamps when its box is mostly air, ownDust: 1 when it throws its own dust on landing }. Its box then counts alone
  const FIT = L.team && TEAMS[L.team].fit, ENC = FIT ? TEAMS[L.team].box.clone() : new THREE.Box3().setFromObject(carG); if (L.team) ENC.union(TEAMS[L.team].box); const ENCt = ENC.getSize(new V3()), ENCc = ENC.getCenter(new V3());

  // light trails from the tail lights: two ribbons drawn over the last positions of the lights. TAIL: middle [x, y, z] of the lights on the right side of this model; a vehicle drawn by its map file (TEAMS) gives its own, in FIT or with `tail`; with `tail` the nitro flames start there too
  const OWN = FIT ? FIT.tail : L.team && TEAMS[L.team].tail, TAIL = OWN ? new V3(...OWN) : (a => { const b = new THREE.Box3(), v = new V3(); for (let i = 0; i < a.length; i += 3) if (a[i + 2] > 0) b.expandByPoint(v.fromArray(a, i)); return b.getCenter(v).setX(b.min.x); })(VO.zones.fire.attributes.position.array);
  // brakeParts: on the wheel, the disc and the caliper (their exact tints in the texture of textures-cars.js) glow red when they heat up; on the ground, behind the car, an additive red glow while the brake lights are on
  wheelMat.emissiveMap = tex(64, 64, g => { const src = wheelMat.map.image, d = (g.drawImage(src, 0, 0), g.getImageData(0, 0, 64, 64)), p = d.data;
    for (let i = 0; i < p.length; i += 4) { const on = [[38, 38, 44], [106, 32, 36]].some(([r, v, b]) => Math.abs(p[i] - r) + Math.abs(p[i + 1] - v) + Math.abs(p[i + 2] - b) < 8); p[i] = p[i + 1] = p[i + 2] = on ? 255 : 0; }
    g.putImageData(d, 0, 0); });
  const groundMat = new THREE.MeshBasicMaterial({ color: 0xff2030, map: tex(32, 32, g => { const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, '#fff'); r.addColorStop(1, '#000'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); }), blending: THREE.AdditiveBlending, transparent: true, opacity: 0, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const flames = [-0.5, 0.5].map(z => { const g = new THREE.ConeGeometry(0.17, 1.6, 5); g.translate(0, 0.8, 0); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x60d0ff, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); m.rotation.z = Math.PI / 2; if (L.team && TEAMS[L.team].tail) m.position.set(TAIL.x, TAIL.y, Math.sign(z) * TAIL.z); else m.position.set(ENC.min.x, 0.42, z); m.visible = false; carG.add(m); return m; }); // points backward
  // the long-tail's nitro: the four open pipes of its engine (shapes-mekong-boats.js) spit fire, an orange sheath and a pale core, blown back by the wind. Same two meshes, so that all that drives them stays the same; local x is up, local y backward
  const BOAT = M.car.look && M.car.look.type === 'longtail', PIPES = [-1.35, 1.24, 0.35];
  if (BOAT) flames.forEach((m, core) => { const P = [], C = [], n = 6, R = core ? [0.05, 0.13, 0.1, 0] : [0.08, 0.3, 0.27, 0], tint = core ? [[0.5, 0.42, 0.25], [0.5, 0.32, 0.1], [0.3, 0.12, 0.02], [0, 0, 0]] : [[0.4, 0.18, 0.04], [0.42, 0.12, 0.02], [0.24, 0.04, 0.01], [0, 0, 0]], long = core ? 1 : 1.8; // dim: up to eight sheets add up
    for (let p = 0; p < 4; p++) { const at = (k, a) => { const t = k / 3, r = R[k]; return [0.7 * Math.sin(t * 1.8) + p * 0.03 + r * Math.cos(a), t * long * (1 - 0.1 * p) + (p - 1.5) * 0.126, (0.1 + 0.25 * p) * t + r * Math.sin(a)]; };
      for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832; for (const [j, c] of [[k, a], [k + 1, a], [k + 1, b], [k, a], [k + 1, b], [k, b]]) { P.push(...at(j, c)); C.push(...tint[j]); } } }
    m.geometry = new THREE.BufferGeometry(); m.geometry.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); m.geometry.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); Object.assign(m.material, { vertexColors: true, side: THREE.DoubleSide }); m.material.color.set(0xffffff); m.position.set(...PIPES); });
  { const ground = new THREE.Mesh(new THREE.PlaneGeometry(4.5, ENCt.z), groundMat); ground.rotation.x = -Math.PI / 2; ground.position.set(ENC.min.x - 1.4, 0.05, 0); ground.visible = false; carG.add(ground); } // child 7 of carG, after the flames
  const TN = 18, trailI = [], trailMat = addMat(null, { vertexColors: true, polygonOffset: false });
  for (let l = 0; l < 2; l++) for (let k = 0; k < TN - 1; k++) { const a = (l * TN + k) * 2; trailI.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const trail = () => { // one trail set per human car (see HUM); hidden as long as no view holds it: its last positions and its ribbon
    const P = new Float32Array(TN * 12), C = new Float32Array(TN * 12), geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.BufferAttribute(C, 3)); geo.setIndex(trailI);
    const tr = new THREE.Mesh(geo, trailMat); tr.frustumCulled = tr.visible = false; scene.add(tr);
    const gP = new Float32Array(GN * 12), gC = new Float32Array(GN * 16), gGeo = new THREE.BufferGeometry(), gm = new THREE.Mesh(gGeo, gmMat); // traces de gomme
    gGeo.setAttribute('position', new THREE.BufferAttribute(gP, 3)); gGeo.setAttribute('color', new THREE.BufferAttribute(gC, 4)); gGeo.setIndex(gmI); gm.frustumCulled = false; scene.add(gm);
    return { hist: [], P, C, geo, tr, gR: [[], []], gOn: [0, 0], gP, gC, gGeo, vAcc: 0 };
  };
  // ground marks: one ribbon per rear wheel, one point every GD meters at most, kept for the whole race (the last GN points of each wheel)
  // TR: what each surface keeps: black rubber on dry asphalt, grooves on earth and ruts in snow (even while rolling), nothing on ice or wet
  const TR = { sec: { c: [0.02, 0.02, 0.025], a: 0.7, rolling: 0, w: 1 }, terre: { c: [0.2, 0.12, 0.06], a: 0.8, rolling: 0.38, w: 1.25 }, snowSurf: { c: [0.55, 0.6, 0.7], a: 0.8, rolling: 0.4, w: 1.35 } };
  const genre = q => q.corner >= 0.2 && q.corner < 0.4 && q.rollAmt > 0.1 ? 'snowSurf' : q.rollAmt >= 0.2 && q.corner < 0.2 ? 'terre' : 'sec'; // snow: slippery and rolling; earth: rolling, not very slippery (an earth-to-asphalt fade stays earth, not snow)
  const trGround = q => q.corner >= 0.4 || q.aq > 0.05 ? null : TR[genre(q)]; // nothing on ice or wet (the city drizzle, at 30% of wet, keeps the rubber)
  const GN = 500, GD = 0.8, gmI = [], gmMat = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); // DoubleSide: the ribbons turn their face downward (left, right, then the front point); without it they would never be seen
  for (let l = 0; l < 2; l++) for (let k = 0; k < GN - 1; k++) { const a = (l * GN + k) * 2; gmI.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }

  // additive particles: tyre smoke, sparks against walls, exhaust flames
  const PN = 320, pP = new Float32Array(PN * 3), pC = new Float32Array(PN * 3), pV = new Float32Array(PN * 3), pB = new Float32Array(PN * 3), pL = new Float32Array(PN), pM = new Float32Array(PN), pGv = new Float32Array(PN), pGeo = new THREE.BufferGeometry();
  let pi = 0;
  pGeo.setAttribute('position', new THREE.BufferAttribute(pP, 3)); pGeo.setAttribute('color', new THREE.BufferAttribute(pC, 3));
  const parts = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 1.1, vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); parts.frustumCulled = false; scene.add(parts);
  // soft clouds: opaque discs that grow while fading out (in additive mode they read as light squares); dust from earth maps (th.dust = its tint) and tyre smoke
  const dEch = { value: 135 };
  // brakes: horizontal braking (1/s); 0: the cloud keeps its emitter's speed; imgSize: diameter factor; nearby: closer than 2 × nearby meters to the camera the disc fades out (nothing sticks to the lens)
  const softPuffs = (N, col, op, vitality = 1.4, brakes = 3, imgSize = 1, nearby = 0) => { const P = new Float32Array(N * 3), V = new Float32Array(N * 3), A = new Float32Array(N).fill(1), g = new THREE.BufferGeometry(); let i = 0;
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('age', new THREE.BufferAttribute(A, 1));
    const d = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { col: { value: new THREE.Color(...col) }, ech: dEch, op: { value: op }, tl: { value: imgSize }, pr: { value: nearby } },
      vertexShader: 'attribute float age; varying float a, f; uniform float ech, tl, pr; void main() { a = age; vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; f = pr > 0.0 ? clamp(-p.z / pr - 1.0, 0.0, 1.0) : 1.0; gl_PointSize = age < 1.0 ? tl * ech * projectionMatrix[1][1] * (1.1 + 6.0 * age) / -p.z : 0.0; }',
      fragmentShader: 'varying float a, f; uniform vec3 col; uniform float op; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0 || a >= 1.0) discard; gl_FragColor = vec4(col, (1.0 - r * r) * (1.0 - a) * min(1.0, 0.15 + a * 4.0) * op * f); }' })); d.frustumCulled = false; d.visible = false; scene.add(d);
    // vivid: live particles; an empty cloud is neither drawn (one draw call per view, reflections included) nor sent to the GPU
    let vivid = 0;
    return { d, emit(x, y, z, vx, vy, vz) { if (moving) [x, y, z, vx, vy, vz] = moved(x, y, z, vx, vy, vz); const k = i++ % N; P.set([x, y, z], k * 3); V.set([vx, vy, vz], k * 3); A[k] = 0; vivid = 1; d.visible = true; },
      step(dt) { if (!vivid) return; const fr = Math.exp(-brakes * dt); vivid = 0; for (let k = 0; k < N; k++) if (A[k] < 1) { const j = k * 3; A[k] += dt / vitality; V[j] *= fr; V[j + 2] *= fr; P[j] += V[j] * dt; P[j + 1] += V[j + 1] * dt; P[j + 2] += V[j + 2] * dt; vivid++; }
        g.attributes.position.needsUpdate = g.attributes.age.needsUpdate = true; d.visible = vivid > 0; } };
  };
  const POUS = TH.dust && softPuffs(480, TH.dust, 0.5), BURST = TH.dust && T.surf.some(q => q.aq) && softPuffs(900, [0.86, 0.85, 0.78], 0.45, 0.35, 0, 0.18, 2.5), FOAM = BURST && softPuffs(700, [0.9, 0.89, 0.83], 0.9, 0.4, 0, 0.15, 2), SMOKE = softPuffs(600, [0.68, 0.68, 0.72], 0.55), dust = (...a) => POUS.emit(...a), FIRE = TH.dust && TH.leaves && (() => { /* th.leaves: tints of the dead leaves the cars kick up (chapada). Small crisp opaque squares (soft clouds read as halos): they rise, spin, fall back */
    const n = 260, P = new Float32Array(n * 3).fill(-1e4), V = new Float32Array(n * 3), L = new Float32Array(n), C = new Float32Array(n * 3), g = new THREE.BufferGeometry(); let i = 0;
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    const d = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.22, vertexColors: true })); d.frustumCulled = false; scene.add(d);
    return { emit(x, y, z, vx, vy, vz) { const k = i++ % n; P.set([x, y, z], k * 3); V.set([vx, vy, vz], k * 3); C.set(TH.leaves[Math.random() * TH.leaves.length | 0], k * 3); L[k] = 1 + Math.random() * 1.2; g.attributes.color.needsUpdate = true; },
      step(dt) { const fr = Math.exp(-2.4 * dt); for (let k = 0; k < n; k++) if (L[k] > 0) { const j = k * 3; L[k] -= dt; V[j] *= fr; V[j + 2] *= fr; V[j + 1] = Math.max(-1.3, V[j + 1] - 7 * dt);
          P[j] += (V[j] + Math.sin(L[k] * 9 + k) * 1.6) * dt; P[j + 1] += V[j + 1] * dt; P[j + 2] += (V[j + 2] + Math.cos(L[k] * 7 + k) * 1.6) * dt; if (L[k] <= 0) P[j + 1] = -1e4; }
        g.attributes.position.needsUpdate = true; } }; })();
  // th.dustBallistic = { grav, rate, size, up } (lune: no air). Instead of the plume, each car throws opaque grains that fly on parabolas and fall back: no drag, no growth, no fade. A grain bounces once, lies still a moment, then is reused.
  //   grav: their gravity, as a share of the map's (0.4); rate: grains per second for a followed car at full speed (50); size in metres (0.2); up: their highest launch speed (3.5 m/s).
  //   With it the two soft effects of a car are off as well (the rising puff of a landing, the tyre smoke of a slide): a cloud that hangs is air.
  //   A grain thrown while its car is in the air keeps the car's velocity and falls at the car's own gravity: it stays beside the car all the way down (its ground is then read under that car, each step). Off by default: no other map sets it
  const GRAIN = TH.dust && TH.dustBallistic && (() => { const n = 700, P = new Float32Array(n * 3).fill(-1e4), V = new Float32Array(n * 3), C = new Float32Array(n * 3), Gv = new Float32Array(n), Gd = new Float32Array(n), L = new Float32Array(n), B = new Uint8Array(n), OW = new Array(n), g = new THREE.BufferGeometry(); let i = 0;
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    const mt = new THREE.PointsMaterial({ size: TH.dustBallistic.size || 0.2, vertexColors: true }), d = new THREE.Points(g, mt); d.frustumCulled = false; scene.add(d);
    mt.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <logdepthbuf_vertex>', 'gl_PointSize = min(gl_PointSize, 9.0); #include <logdepthbuf_vertex>'.replace('; ', ';\n')); }; // a grain that passes close to the lens stays a grain: its size on screen is capped (set at the image)
    return { emit(x, y, z, vx, vy, vz, grav, ground, owner) { const k = i++ % n, t = 0.7 + Math.random() * 0.45; P.set([x, y, z], k * 3); V.set([vx, vy, vz], k * 3); C.set([TH.dust[0] * t, TH.dust[1] * t, TH.dust[2] * t], k * 3); Gv[k] = grav; Gd[k] = ground; L[k] = 6; B[k] = 0; OW[k] = owner; g.attributes.color.needsUpdate = true; },
      step(dt) { for (let k = 0; k < n; k++) if (L[k] > 0) { const j = k * 3; L[k] -= dt;
          if (B[k] < 2) { V[j + 1] -= Gv[k] * dt; P[j] += V[j] * dt; P[j + 1] += V[j + 1] * dt; P[j + 2] += V[j + 2] * dt; const o = OW[k], gd = (o ? S[o.idx].y + (T.dent ? T.dent(P[j], P[j + 2]) : 0) : Gd[k]) + 0.06;
            if (P[j + 1] < gd) { P[j + 1] = gd; if (B[k]++) L[k] = Math.min(L[k], 1.2); else { V[j + 1] = Math.min(2, -0.3 * V[j + 1]); V[j] *= 0.4; V[j + 2] *= 0.4; } } }
          if (L[k] <= 0) P[j + 1] = -1e4; }
        g.attributes.position.needsUpdate = true; } }; })();
  // ford water spray (Spéciale des Ocres: the only earth map with a wet zone): behind each front wheel, drops as white streaks fanned out to the side, falling back, and a bit of foam at water level (short-lived discs: longer-lived, they grow into haze); taller and wider with speed
  //   The same spray for every car: two fans of small unbraked discs (BURST) thrown to each side at the car's speed, drops that rise and fall beside it, a low foam (FOAM) following the rear wheels for 3 to 4 m.
  //   (Rivals had a denser cloud of large discs, drawn under the water sheet: the water painted over it everywhere except in front of their bodies, which turned solid white.)
  //   Any disc within 8 m of the camera fades out (nearby): the game's low-resolution rendering would turn them into blocks, and the drops stay under the bloom threshold
  //   Rate per second, not per frame (nbr: how many on this frame, tuned for 60 frames/s): at 10 frames/s (tools/captures.html) the spray had six times less water than in game.
  //   Each particle is born at a random instant in the frame (b seconds before its end): placed where it would be, it does not pile up with the others on a single point
  //   strong: intensity of the player's spray, 1 at cruise; stronger on entering the water (the bow hit) and on exit (the wave the car pushes ahead falls back)
  const burst = (c, v, dt, strong = 1) => { const fx = Math.cos(c.th), fz = Math.sin(c.th), k = Math.min(1, v / 40), nbr = x => { const f = x * dt * 60; return (f | 0) + (Math.random() < f % 1); };
    const spawnPt = (f, x, y, z, vx, vy, vz) => { const b = Math.random() * dt; f(x + (vx - c.vx) * b, y + vy * b, z + (vz - c.vz) * b, vx, vy, vz); };
    for (const sd of [-1, 1]) { const fc = strong * (0.65 + Math.random() * 0.7), rx = -fz * sd, rz = fx * sd, px = c.x + fx * 0.9 + rx * 1.1, pz = c.z + fz * 0.9 + rz * 1.1, ex = c.x - fx * 1.3 + rx * 0.8, ez = c.z - fz * 1.3 + rz * 0.8; // rx, rz: outward from this side
      for (let j = nbr(1.5 * fc); j--;) { const l = (2 + Math.random() * 4 * fc) * k, av = 0.9 + Math.random() * 0.08; spawnPt(BURST.emit, px + jit(0.3), c.y + 0.3, pz + jit(0.3), c.vx * av + rx * l, (2.5 + Math.random() * 3) * k, c.vz * av + rz * l); }
      for (let j = nbr(2.5 * fc); j--;) { const l = (2.5 + Math.random() * 4) * k, av = 0.86 + Math.random() * 0.1; spawnPt((x, y, z, vx, vy, vz) => strokeLn(x, y, z, vx, vy, vz, 0.6, 16, 0.012, [0.82, 0.84, 0.8], c.y + 0.03), px, c.y + 0.35, pz, c.vx * av + rx * l, (2.5 + Math.random() * 3) * k * Math.min(1.6, fc), c.vz * av + rz * l); } // drops: short streaks (k 0.012: the streak follows the speed, which is mostly the car's; longer, it would become a speed line), thrown about 1 m, they fall back in an arc beside the car
      for (let j = nbr(3 * fc); j--;) spawnPt(FOAM.emit, ex + jit(0.4), c.y + 0.08, ez + jit(0.4), c.vx * 0.85 + rx * 2, 0.3, c.vz * 0.85 + rz * 2); } // foam: at water level behind the rear wheels, it fades out closer to the camera than the rest (nearby 2)
  };
  // A boat leaves a wake instead of the spray of four wheels: two waves that open from its bow and the white water of its propeller, laid on the water along the way it came. One mesh for all the boats.
  const WAKE = BOAT && (() => { const K = 40, GAP = 1.5, B = 4, n = B * 3 * K * 2, P = new Float32Array(n * 3), C = new Float32Array(n * 4), U = new Float32Array(n * 2), ix = [], g = new THREE.BufferGeometry(), trails = new Map();
    for (let r = 0; r < B * 3; r++) for (let k = 0; k < K - 1; k++) { const a = (r * K + k) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    for (const [k, A, s] of [['position', P, 3], ['color', C, 4], ['uv', U, 2]]) g.setAttribute(k, new THREE.BufferAttribute(A, s)); g.setIndex(ix);
    const cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.width = 32; cv.height = 128; let sd = 5; const rd = () => (sd = sd * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 260; i++) { const w = 1 + rd() * 5, h = 2 + rd() * 10, X = rd() * 32, Y = rd() * 128; x.fillStyle = 'rgba(255,255,255,' + (0.25 + rd() * 0.6) + ')'; for (const o of [-128, 0, 128]) x.fillRect(X, Y + o, w, h); }
    const map = new THREE.CanvasTexture(cv); map.wrapS = map.wrapT = THREE.RepeatWrapping; const d = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, color: 0xf6f0e2, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide })); d.frustumCulled = false; d.userData.dyn = 1; scene.add(d);
    return cars => { cars.slice(0, B).forEach((c, b) => { const fx = Math.cos(c.th), fz = Math.sin(c.th), v = Math.hypot(c.vx, c.vz), now = { x: c.x + fx * 2.9, z: c.z + fz * 2.9, nx: -fz, nz: fx, f: Math.min(1, v / 25), m: 0 }; let H = trails.get(b); // the points where its bow passed, the newest first
        const gap = H ? Math.hypot(now.x - H[1].x, now.z - H[1].z) : 1e9; if (gap > 20) trails.set(b, H = [now, { ...now, f: 0 }]); else { now.m = H[1].m + gap; H[0] = now; if (gap > GAP) { H.unshift({ ...now }); H.length = Math.min(H.length, K); } }
        for (let r = 0; r < 3; r++) for (let k = 0; k < K; k++) { const q = H[Math.min(k, H.length - 1)], s = now.m - q.m, i = (b * 3 + r) * K + k, side = r - 1, end = k < H.length ? Math.max(0, 1 - s / ((K - 2) * GAP)) : 0;
          const mid = side * (0.2 + 0.24 * s), half = side ? 0.12 + 0.035 * s : 0.35 + 0.03 * s, a = q.f * end * (side ? 0.85 * Math.min(1, s / 1.2) : 0.95 * clamp((s - 5) / 2, 0, 1));
          for (const e of [0, 1]) { const o = mid + (e ? half : -half); P.set([q.x + q.nx * o, c.y + 0.06, q.z + q.nz * o], (i * 2 + e) * 3); C.set([1, 1, 1, a], (i * 2 + e) * 4); U.set([e * (side ? 0.5 : 1), q.m / 7], (i * 2 + e) * 2); } }
        const drops = Math.random() < v / 60 ? 1 : 0, out = c.dd ? -Math.sign(c.steer || 0) : 0; // a few drops off the bow; in a slide the flank throws a sheet of them to the outside
        for (let j = drops + (out && v > 10 ? 3 : 0); j--;) { const w = out || (Math.random() < 0.5 ? -1 : 1), l = 2 + Math.random() * (out ? 6 : 2.5), u = out ? Math.random() * 5 - 2.5 : 2.2; strokeLn(c.x + fx * u - fz * w * 0.7, c.y + 0.2, c.z + fz * u + fx * w * 0.7, c.vx * 0.9 - fz * w * l, 1.5 + Math.random() * 2, c.vz * 0.9 + fx * w * l, 0.5, 16, 0.012, [0.82, 0.84, 0.8], c.y + 0.03); } });
      for (const k in g.attributes) g.attributes[k].needsUpdate = true; }; })();
  // steam from manholes: one slow plume per manhole (4 s to rise 5 m), tinted by the nearest light within 30 m (the neon signs)
  const STMS = STM.map(([x, y, z]) => { const c = new THREE.Color(0.2, 0.2, 0.23); let lb = null, db = 900;
    for (const l of BRIGHTS) { const d = (l.x - x) ** 2 + (l.z - z) ** 2; if (d < db) { db = d; lb = l; } }
    if (lb) c.lerp(lb.c.clone().multiplyScalar(0.6 / Math.max(lb.c.r, lb.c.g, lb.c.b, 1e-3)), 0.7 * (1 - Math.sqrt(db) / 30));
    const f = softPuffs(40, [c.r, c.g, c.b], 0.18, 4); // bounded plume (5 m of rise, less than 3 m of drift, discs that grow): out of view, it is not drawn (otherwise one draw call per manhole; Ville has about thirty)
    f.d.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, y + 3, z), 10); f.d.frustumCulled = true;
    return { f, x, y, z, t: 0 }; });
  // additive streaks, stretched along their speed, bright head and dark tail: drops of a ford, nitro speed lines
  const VN = 400, VK = 11, vP = new Float32Array(VN * 6), vLayer = new Float32Array(VN * 6), vS = new Float32Array(VN * VK), vGeo = new THREE.BufferGeometry(); let vi = 0;
  vGeo.setAttribute('position', new THREE.BufferAttribute(vP, 3)); vGeo.setAttribute('color', new THREE.BufferAttribute(vLayer, 3));
  const speedLines = new THREE.LineSegments(vGeo, new THREE.LineBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); speedLines.frustumCulled = false; scene.add(speedLines);
  function strokeLn(x, y, z, vx, vy, vz, vitality, grav, k, rgb, ground = -1e9) { if (moving) { [x, y, z, vx, vy, vz] = moved(x, y, z, vx, vy, vz); ground = -1e9; } const i = vi++ % VN; vP.set([x, y, z], i * 6); vS.set([vx, vy, vz, vitality, vitality, grav, k, ground, ...rgb], i * VK); } // k: streak length in seconds of speed; ground: height where it bounces
  function emit(x, y, z, vx, vy, vz, life, r, gg, b, grav) { if (moving) [x, y, z, vx, vy, vz] = moved(x, y, z, vx, vy, vz); const i = pi++ % PN; pP.set([x, y, z], i * 3); pV.set([vx, vy, vz], i * 3); pB.set([r, gg, b], i * 3); pL[i] = pM[i] = life; pGv[i] = grav; }

  // what a car tears off the ground (slide, landing, dragged bumper, rims, wreck) is dust in the colour of that ground, never sparks: those are for walls and metal
  const outdoors = i => !(T.tun && (i - T.t0 + N) % N <= T.t1 - T.t0), regolith = i => outdoors(i) && !(sceneryTick && sceneryTick.indoor && sceneryTick.indoor(i) > 0.5), MEANS = new Map(); // regolith: where th.dustBallistic applies, not on the clean floors (the tunnel, a hall the scenery declares indoor)
  const meanOf = m => { if (!MEANS.has(m)) { const im = m.map && m.map.image, k = document.createElement('canvas'), l = [[], [], []]; k.width = k.height = 16; const g = im && k.getContext('2d', { willReadFrequently: true }); if (g) { g.drawImage(im, 0, 0, 16, 16); const d = g.getImageData(0, 0, 16, 16).data; for (let i = 0; i < 1024; i++) if (i % 4 < 3) l[i % 4].push(d[i] / 255); } MEANS.set(m, g ? l.map(v => v.sort((a, b) => a - b)[128]) : [1, 1, 1]); } return MEANS.get(m); }; // middle pixel of a drawing: a mean would mix in the lines painted on a road
  const SNOWBANK = /snow/i.test((TH.wall || '')[0]) && [0.97, 0.96, 0.94]; // the edge of the road is packed snow (givre): what a car tears off it is powder, never sparks
  const inSnow = c => SNOWBANK && Math.abs(c.d) > roadEdge(S[c.idx], c.d) - 1.6; // against that edge, not against another car
  const CLODS = (TH.clods || []).map(([m, c]) => [m, c, [c >> 16 & 255, c >> 8 & 255, c & 255].map(v => v / 255)]), clodAt = c => { const m = c.idx > T.seam ? 0 : c.idx * T.len / N; let r = CLODS[0]; for (const q of CLODS) if (m >= q[0]) r = q; return r; }; // th.clods [[metre, colour], …]: what the ground is made of from each of these metres on
  const groundTint = c => { const q = T.verge && c.ground || Math.abs(c.d) > W && T.surfL || T.surf[c.idx]; if (q.aq > 0.05) return [0.7, 0.77, 0.84]; /* wet: droplets */ if (q.corner >= 0.4) return [0.6, 0.78, 0.95]; if (genre(q) === 'snowSurf') return [0.88, 0.93, 1]; if (CLODS.length) return clodAt(c)[2];
    const f = damage.scenery.skin(c.x, c.z); return f ? meanOf(f.mt).map((v, i) => v * f.c[i]) : meanOf(outdoors(c.idx) ? road.material : tunMats[0]); };
  const groundDust = (c, x, y, z, vx, vy, vz) => GRAIN && regolith(c.idx) ? GRAIN.emit(x, y, z, vx, vy, vz, T.grav * (TH.dustBallistic.grav || 0.4), c.y, null) : damage.car.dust(x, y, z, vx, vy, vz, groundTint(c));

  let flashT = 0, nextFlash = 6;
  const FLASH = new THREE.Color(0x8fa0ff), jit = a => (Math.random() - 0.5) * a;
  // effects attached to the human car of the player seen (its model vu.hu), the one its view follows, with that view's smoothed state: model pose, wheels, brake light, trails, landing dust, smoke, sparks, flameSet.
  // Everything is in the scene, so visible from every view
  function fxCar(vu, dt) {
    const { car, carY, lm, inp, hit, land, hu } = vu, { hist, P, C, geo } = hu, sp = Math.hypot(car.vx, car.vz), fx = Math.cos(car.th), fz = Math.sin(car.th), rx = -fz, rz = fx;
    hu.g.rotation.order = 'YZX'; // heading, then pitch, then roll around the car's axis
    hu.g.position.set(car.x, carY, car.z); hu.g.rotation.set(vu.roll, -car.th, vu.pitch); carried(hu.g, car); mover(car); hu.body.rotation.x = car.steer * Math.min(1, sp / TOP) * 0.07;
    for (let i = 0; i < 4; i++) { const st = hu.wheels[i]; st.children[0].rotation.z -= car.vf * dt / rr; if (i > 1) st.rotation.y = -car.steer * 0.45; }
    brakeParts(hu.g, Math.max(inp.brake || 0, car.frA ? 0.5 : 0), sp, dt);
    // trails
    hu.body.updateWorldMatrix(true, false); const lit = hist.length < TN ? [new V3(), new V3()] : hist.pop(), back = 5.4 + TAIL.x; for (let l = 0; l < 2; l++) lit[l].set(TAIL.x, TAIL.y, l ? TAIL.z : -TAIL.z).applyMatrix4(hu.body.matrixWorld); // back: from the lights to the chase camera at its closest
    hist.unshift(lit);
    const bst = car.boost > 0, glow = Math.min(1, sp / 15) * (inp.brake || car.frA || bst ? 1 : 0.4) * Math.min(1, headlightsV / 0.4);
    for (let l = 0; l < 2; l++) for (let k = 0; k < TN; k++) {
      const h = hist[Math.min(k, hist.length - 1)], p = h[l], o = h[1 - l], q = Math.min(1, Math.hypot(p.x - lit[l].x, REAL ? p.y - lit[l].y : 0, p.z - lit[l].z) / back) / 2, x = p.x + (o.x - p.x) * q, z = p.z + (o.z - p.z) * q, a = (l * TN + k) * 6, f = (1 - k / TN) ** 2 * (1 - 2 * q) * (hu.g.userData.dmgP.fe[l] && !bst ? 0 : glow); // a broken light leaves no trail
      P.set([x, p.y + 0.1, z, x, p.y - 0.1, z], a); // the two ribbons close in as they come toward the camera: parallel, perspective spread them wider than the car
      C.set(bst && !FIT ? [f * 0.2, f * 0.8, f, f * 0.2, f * 0.8, f] : [f, f * 0.08, f * 0.16, f, f * 0.08, f * 0.16], a);
    }
    geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true;
    // emissions
    if (land > 3 && !GRAIN && !(FIT && FIT.ownDust)) for (let i = 0; i < Math.min(14, land * 1.5); i++) { const sd = i & 1 ? 1 : -1, [av, az] = FIT ? i & 2 ? FIT.front : FIT.rear : [i & 2 ? 1.4 : -1.4, 0.9]; // landing: a puff of dust blown from each wheel, outward
      groundDust(car, car.x + fx * av - fz * sd * az, carY + 0.15, car.z + fz * av + fx * sd * az, car.vx * 0.6 - fz * sd * (3 + Math.random() * 5), 0.5 + Math.random() * 2, car.vz * 0.6 + fx * sd * (3 + Math.random() * 5)); }
    if (((car.slide > 0.3 || car.frA || car.dd) && sp > 10 && !car.air || (state === 'count' || goT > 0) && vu.rev > LAUNCH.hi && Math.random() < 0.08) && !GRAIN && !BOAT && !(TEAM && TEAM.drive)) for (const sd of [-0.9, 0.9]) SMOKE.emit(car.x - fx * 1.4 + rx * sd + jit(0.4), carY + 0.25, car.z - fz * 1.4 + rz * sd + jit(0.4), car.vx * 0.65 + rx * sd * 2 + jit(3), 0.6 + Math.random(), car.vz * 0.65 + rz * sd * 2 + jit(3)); // tyre smoke: a cloud that swells and rises, blown outward; it keeps part of the speed, otherwise it passes behind the camera before it has swelled. Wheels slipping on the grid: a few puffs, the camera goes through them
    const flesh = TEAM && TEAM.prints; // an animal: earth flies with the sparks of its claws, no tyre to mark
    if (inSnow(car) && (hit > 3 || car.rub && sp > 8)) { const s = S[car.idx], sg = Math.sign(car.d), v = hit > 3 ? 1 : 0.4; for (let i = 0; i < (hit > 3 ? 24 : 3); i++) damage.car.dust(car.x - s.tz * sg + jit(1.5), carY + 0.3 + Math.random() * 0.6, car.z + s.tx * sg + jit(1.5), car.vx * 0.6 + jit(9 * v), 1 + Math.random() * 5 * v, car.vz * 0.6 + jit(9 * v), SNOWBANK); }
    else if (hit > 3) { const s = S[car.idx], sg = Math.sign(car.d); for (let i = 0; i < 16; i++) if (flesh) groundDust(car, car.x - s.tz * sg + jit(1), carY + 0.3 + Math.random(), car.z + s.tx * sg + jit(1), car.vx * 0.5 + jit(9), 1 + Math.random() * 4, car.vz * 0.5 + jit(9)); for (let i = 0; i < 16; i++) emit(car.x - s.tz * sg, carY + 0.5, car.z + s.tx * sg, car.vx * 0.5 + jit(14), 2 + Math.random() * 7, car.vz * 0.5 + jit(14), 0.5, 1, 0.75, 0.25, 22); }
    else if (car.rub && sp > 8) { const s = S[car.idx], sg = Math.sign(car.d); for (let i = 0; i < 3; i++) if (flesh) groundDust(car, car.x - s.tz * sg, carY + 0.3, car.z + s.tx * sg, car.vx * 0.6 + jit(5), 0.5 + Math.random() * 2, car.vz * 0.6 + jit(5)); for (let i = 0; i < 3; i++) emit(car.x - s.tz * sg, carY + 0.4, car.z + s.tx * sg, car.vx * 0.6 + jit(5), 1 + Math.random() * 4, car.vz * 0.6 + jit(5), 0.35, 1, 0.75, 0.25, 22); } // continuous friction: finer spray than the impact
    if (TEAM && TEAM.hit && hit > 3) TEAM.hit(hu.g, Math.min(1, hit / 12));
    if (TEAM && car.boost > 0 && !(hu.bo > 0)) TEAM.crack(hu.g);
    if (BOAT && car.boost > 0) for (let i = hu.bo > 0 ? +(Math.random() < dt * 40) : 14; i--;) { const x = car.x + fx * PIPES[0] + rx * PIPES[2], z = car.z + fz * PIPES[0] + rz * PIPES[2], u = 0.6 + Math.random() * 0.3; strokeLn(x, carY + PIPES[1], z, car.vx * u + jit(4), 1.5 + Math.random() * 3.5, car.vz * u + jit(4), 0.35 + Math.random() * 0.3, 9, 0.02, [1, 0.5, 0.12], carY + 0.03); } // embers: a burst when it lights, then a few
    hu.bo = car.boost; for (const fl of hu.fl) { fl.visible = car.boost > 0 && (!TEAM || TEAM.flames); fl.scale.y = (0.5 + Math.random() * 0.7) * Math.min(1, car.boost * 2) * (car.punch > 0 ? BOAT ? 1.5 : 2.5 : 1); } // nitro: two flickering exhaust flames, the trails turn blue
    const gl = car.dd && sp > 10 && !car.air, [mx, mz] = FIT ? FIT.rear : [xr, zr]; if (TEAM && TEAM.drive) TEAM.drive(hu.g, car.boost > 0 ? car.punch > 0 ? 2 : 1 : 0, (car.slide > 0.3 || car.frA || car.dd) && sp > 10 && !car.air, car.load); // drive: its own nitro and slide instead of the flames and the tyre smoke
    if (TEAM && TEAM.act) { const q = S[(car.idx + Math.round(sp * 0.4 * N / T.len)) % N], a = Math.atan2(q.tz, q.tx) - car.th, jam = M.jams && M.jams[31 - Math.clz32(car.smash & ~hu.sm)]; hu.sm = car.smash; // act: an animal looks at the road 0.4 s ahead, flies, and strikes the jam it breaks (the near one: the rivals open theirs too)
      TEAM.act(hu.g, { air: car.air, look: Math.atan2(Math.sin(a), Math.cos(a)), roar: !!vu.finished, ground: CLODS.length ? T.surf[car.idx].aq > 0.05 ? 0xdfe6e0 : clodAt(car)[1] : undefined }); if (jam && Math.hypot(car.x - jam[0] * M.sc, car.z - jam[1] * M.sc) < 20) TEAM.act(hu.g, car.smashed === 1 ? { smash: car.vx * rx + car.vz * rz > 0 ? 1 : -1 } : { stagger: 1 }); }
    if (gl && car.driftT > 0.6 && !BOAT) for (const sd of FIT ? [-mz, mz] : [-0.9, 0.9]) for (let k = 1 + (Math.random() < 0.5); k--;) groundDust(car, car.x + fx * mx + rx * sd, carY + 0.08, car.z + fz * mx + rz * sd, car.vx * 0.7 + rx * sd * 4 + jit(4), 1 + Math.random() * 2, car.vz * 0.7 + rz * sd * 4 + jit(4)); // slide plateau (the gauge fills at full flow): the ground flies, in the smoke
    // marks: each rear wheel draws its ribbon while it leaves a mark (slide, locked braking, wheelspin at the start; earth and snow leave marks even when rolling); a zero-alpha point opens and closes each mark
    const on0 = trGround(T.verge && car.ground || T.surf[car.idx]), st = on0 === TR.sec && FIT && FIT.mark || on0; hu.launcher = (inp.gas || 0) > 0.8 && sp < 12 ? (hu.launcher || 0) + dt : 0;
    const k = Math.max(gl ? 1 : 0, (inp.brake || 0) > 0.6 && sp > 6 ? 1 : 0, hu.launcher > 0 && hu.launcher < 1.4 ? 1 - sp / 12 : 0), ga = st && !car.air && sp > 1 ? st.rolling + (st.a - st.rolling) * k : 0, on = ga > 0.04 && !flesh;
    // shortcut: placed at the car's height, without pitch; on a steep slope the tip may sink or float by a few centimeters
    for (let l = 0; l < 2; l++) { const R = hu.gR[l], sd = l ? mz : -mz, p = { x: car.x + fx * mx + rx * sd, y: carY + 0.04, z: car.z + fz * mx + rz * sd, rx, ry: 0, rz, a: ga, c: st ? st.c : TR.sec.c, w: st ? st.w : 1 }; if (moving) [p.x, p.y, p.z, p.rx, p.ry, p.rz] = moved(p.x, p.y, p.z, rx, 0, rz);
      if (on) { if (!hu.gOn[l]) R.unshift({ ...p, a: 0 }); hu.gOn[l] = 1; if (!R[0].a || Math.hypot(p.x - R[1].x, REAL ? p.y - R[1].y : 0, p.z - R[1].z) > GD) R.unshift(p); else Object.assign(R[0], p); }
      else if (hu.gOn[l]) { R.unshift({ ...R[0], a: 0 }); hu.gOn[l] = 0; }
      while (R.length > GN) R.pop();
      for (let k = 0; k < GN; k++) { const e = R[k], a = (l * GN + k) * 6, c = (l * GN + k) * 8; if (!e) { hu.gC.fill(0, c, c + 8); continue; } const w = tw / 2 * e.w;
        hu.gP.set([e.x - e.rx * w, e.y - e.ry * w, e.z - e.rz * w, e.x + e.rx * w, e.y + e.ry * w, e.z + e.rz * w], a); hu.gC.set([...e.c, e.a, ...e.c, e.a], c); } }
    hu.gGeo.attributes.position.needsUpdate = hu.gGeo.attributes.color.needsUpdate = true; mover(null);
  }
  // whole-scene effects, once per frame: dust, particles, lightning, scenery life
  function fxFrame(dt, now) {
    const { lm, self: car } = VIEWS[0]; // the thunder is player 1's (a single sound, like SOUND.frame)
    if (WAKE) WAKE(race ? race.cars : [car]);
    else if (TH.dust) { for (const c of race ? race.cars : [car]) { mover(c); const q = T.surf[c.idx], v = Math.hypot(c.vx, c.vz), sd = (Math.random() < 0.5 ? -1 : 1) * (FIT ? FIT.rear[1] : 0.8), back = FIT ? -FIT.rear[0] : 1.6, x = c.x - Math.cos(c.th) * back - Math.sin(c.th) * sd, z = c.z - Math.sin(c.th) * back + Math.cos(c.th) * sd; // each car kicks up a plume behind it; in the ford, a spray of water. The dust leaves at the car's speed, then slows down: the plume stays in the chase camera's view
        if (c.air) c.waterT = 0; // in the air, we are no longer in the water: landing a jump in a flooded zone repeats the bow hit (chapada thresholds)
        if (GRAIN) { const O = TH.dustBallistic, gr = T.grav * (O.grav || 0.4), up = O.up || 3.5, me = VIEWS.some(u => u.car === c), nb = f => (f | 0) + (Math.random() < f % 1); // th.dustBallistic: grains on parabolas instead of the plume; none on the clean floors
          const on = !c.out && regolith(c.idx), landed = c.grAir > 0.25 && !c.air; c.grAir = c.air ? (c.grAir || 0) + dt : 0;
          if (on && landed) for (let k = 36; k--;) { const a = Math.random() * 6.283, l = 2 + Math.random() * 6; GRAIN.emit(c.x + Math.cos(a), c.y + 0.1, c.z + Math.sin(a), c.vx * 0.9 + Math.cos(a) * l, 1 + Math.random() * up, c.vz * 0.9 + Math.sin(a) * l, gr, c.y, null); } // the landing: a ring thrown off the wheels
          if (on && v > 8) for (let k = nb((me ? 1 : 0.35) * (O.rate || 50) * dt * (c.air ? 0.5 : Math.min(1, v / 30) * (1 + Math.min(1, c.slide || 0)))); k--;) { const u = c.air ? 0.9 + Math.random() * 0.1 : 0.8 + Math.random() * 0.17, b = Math.random() * dt; // a slide throws twice as many; b: born at a random instant of the frame
            GRAIN.emit(x + jit(0.5) - c.vx * b, c.y + 0.12, z + jit(0.5) - c.vz * b, c.vx * u + jit(c.air ? 1 : 2), c.air ? c.vy : 0.6 + Math.random() * up, c.vz * u + jit(c.air ? 1 : 2), c.air ? T.grav * (c.gk || 1) : gr, c.y, c.air ? c : null); }
          continue; }
        if (v < 8 || c.air || c.out || !(VIEWS.some(v => v.car === c) || c.drift || Math.random() < 0.5)) continue;
        const aq = j => T.surf[(c.idx + j) % N].aq > 0.099, insideWater = aq(0) || aq(1); // aq(1): the front wheels, 2 m ahead, are already there
        c.waterT = insideWater ? (c.waterT || 0) + dt : 0; // time spent in the water (scenery only, the simulation does not read it)
        if (insideWater) burst(c, v, dt, 1 + 2.5 * Math.max(0, 1 - c.waterT / 0.35) + (aq(4) ? 0 : 2)); // strong: the bow hit at entry, and the wave over the last 8 meters before exit; out of the water, nothing // the ford: a water spray on each side, only where the wet zone is full; on its muddy edges, neither spray nor dust (scenery-terre.js lays the sheet there), and nothing in its muddy edges
        else if (q.rollAmt > 0.25 && !q.aq) for (let k = 0; k < 2; k++) dust(x + jit(0.6), c.y + 0.15, z + jit(0.6), c.vx * 0.7 + jit(2), 0.3 + Math.random() * 1.2, c.vz * 0.7 + jit(2));
        else if (FIRE && !q.aq && !(T.tun && (c.idx - T.t0 + N) % N <= T.t1 - T.t0)) for (let k = Math.max(1, Math.round((c.drift ? 3 : 1.5) * dt * 60)); k--;) FIRE.emit(x + jit(2), c.y + 0.12, z + jit(2), c.vx * 0.85 + jit(6), 1.5 + Math.random() * 4.5, c.vz * 0.85 + jit(6)); } // they leave at the car's speed then slow down, like the dust: the wake stays in the chase camera's view
      mover(null); POUS.step(dt); if (GRAIN) GRAIN.step(dt); if (FIRE) FIRE.step(dt); if (BURST) { BURST.step(dt); FOAM.step(dt); } }
    dmgFrame(dt); SMOKE.step(dt); dEch.value = RH / 2;
    for (const p of STMS) { for (p.t += dt; p.t > 0.12; p.t -= 0.12) p.f.emit(p.x + jit(0.6), p.y, p.z + jit(0.6), 0.3 + jit(0.4), 1 + Math.random() * 0.6, jit(0.4)); p.f.step(dt); } // steam: always, even far away (40 points per manhole)
    for (let i = 0; i < VN; i++) { const j = i * 6, s = i * VK; if (vS[s + 3] <= 0) { vLayer.fill(0, j, j + 6); continue; }
      vS[s + 3] -= dt; vS[s + 1] -= vS[s + 5] * dt; const a = Math.max(0, vS[s + 3] / vS[s + 4]), k = vS[s + 6];
      for (let c = 0; c < 3; c++) vP[j + c] += vS[s + c] * dt; if (vP[j + 1] < vS[s + 7]) { vP[j + 1] = vS[s + 7]; vS[s + 1] *= -0.35; }
      for (let c = 0; c < 3; c++) { vP[j + 3 + c] = vP[j + c] - vS[s + c] * k; vLayer[j + c] = vS[s + 8 + c] * a; vLayer[j + 3 + c] = 0; } }
    vGeo.attributes.position.needsUpdate = vGeo.attributes.color.needsUpdate = true;
    for (let i = 0; i < PN; i++) {
      if (pL[i] <= 0) continue;
      pL[i] -= dt; const j = i * 3, f = Math.max(0, pL[i] / pM[i]);
      pV[j + 1] -= pGv[i] * dt; pP[j] += pV[j] * dt; pP[j + 1] += pV[j + 1] * dt; pP[j + 2] += pV[j + 2] * dt;
      pC[j] = pB[j] * f; pC[j + 1] = pB[j + 1] * f; pC[j + 2] = pB[j + 2] * f;
    }
    pGeo.attributes.position.needsUpdate = pGeo.attributes.color.needsUpdate = true;
    // lightning: double flash on the sky, the haze and the lighting, then the thunder
    if (TH.storm && (nextFlash -= dt) < 0) { nextFlash = 7 + Math.random() * 14; flashT = 0.36; if (lm < 0.5) SOUND.thunder(); }
    flashT -= dt; // (the lightning's brightness on the sky is set per view: viewFrame)
    adMasts.forEach((m, i) => { m.map.offset.x += dt * (0.2 + 0.1 * i); }); // advertising screens of the gantries
    if (sceneryTick) sceneryTick(dt, now, car);
  }

  // ideal line on the road (pause menu): the path of the autopilot, red where its reference lap brakes. Built the first time it is asked for
  let idealM = null;
  const idealLine = () => {
    const slows = new Uint8Array(N), tr = REFT.trace, far = i => (S[i % N].x - tr[k]) ** 2 + (S[i % N].z - tr[k + 2]) ** 2; let i = 0, k = 0, was = 0;
    for (; k + 7 < tr.length; k += 4) { const v = Math.hypot(tr[k + 4] - tr[k], tr[k + 6] - tr[k + 2]) * 20; while (i < 2 * N && far(i + 1) < far(i)) i++; if ((was - v) * 20 > 5) for (let q = -3; q <= 3; q++) slows[(i + q + N) % N] = 1; was = v; } // 20 Hz: braking is any loss of more than 5 m/s²
    const lift = new Map(S.map((s, idx) => [s, ground(T, { idx, x: s.x - s.tz * s.dl, z: s.z + s.tx * s.dl, d: s.dl }) - s.y + 0.03])), y = s => lift.get(s);
    const m = ribbon(0, N, s => s.dl - 0.3, y, s => s.dl + 0.3, y, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    const col = []; for (let j = 0; j <= N; j++) for (let e = 0; e < 2; e++) col.push(...(slows[j % N] ? [1, 0.13, 0] : [0, 0.85, 1])); m.geometry.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); m.receiveShadow = false; return m;
  };
  const ghostM = box(ENCt.x, ENCt.y, ENCt.z, addMat(null, { color: 0x00f0ff, opacity: 0.4, polygonOffset: false }), 0, 0, 0); ghostM.visible = false; // ghost: a simple glowing silhouette
  if (TH.ghost) { const g = Object.values(SHAPES[TH.ghost]())[0].clone(); g.translate(0, -ENCc.y, 0); ghostM.geometry = g; ghostM.material.blending = THREE.NormalBlending; } // th.ghost: a shape of its own (one zone, origin on the ground), plain colour: an added light would burn out on snow
  const ghostC = { idx: 0 }, ghostOn = (tr, g, f) => { // M.real: its place on the plan, followed along the lap (the plan may cross itself), then carried like a car
    const c = ghostC, far = i => (S[(i + N) % N].x - c.x) ** 2 + (S[(i + N) % N].z - c.z) ** 2; if (Math.hypot(tr[g + 4] - tr[g], tr[g + 6] - tr[g + 2]) > 12) f = Math.round(f); // the seam of a closed section
    ghostM.position.x = c.x = lerp(tr[g], tr[g + 4], f); ghostM.position.z = c.z = lerp(tr[g + 2], tr[g + 6], f); for (const d of [1, -1]) while (far(c.idx + d) < far(c.idx)) c.idx = (c.idx + d + N) % N;
    if (far(c.idx) > (S[c.idx].w + 9) ** 2) for (let i = 0; i < N; i++) if (far(i) < far(c.idx)) c.idx = i;
    const s = S[c.idx]; c.d = (c.z - s.z) * s.tx - (c.x - s.x) * s.tz; c.y = ghostM.position.y - ENCc.y; ghostM.rotation.x = ghostM.rotation.z = 0; carried(ghostM, c); };
  // race-mode opponents: copies of the player's car, one colour each (fixed wheels); [name, colour]
  // Split screen: one more model per player 2 to 4, in its livery (at the end of the list: c.k = 2 + player number). Each car in a race carries c.k = its rank in OPP and opps, -1 for player 1 (see start);
  // pierBuf(c) = [name, colour] of a car, for the labels, the minimap and the standings; model(c) = its model in the scene
  const OPP = [['KENJI', '#00c8ff'], ['REI', '#ff8a00'], ['JUN', '#40ff80']].map(([n, c], i) => [M.rivals ? M.rivals[i] : n, M.rivalInks ? M.rivalInks[i] : c]).concat([['J2', '#ff4fd8'], ['J3', '#b070ff'], ['J4', '#ff4040']]);
  const opps = OPP.map(([, col]) => {
    const g = carG.clone(), m = reflects(livery(new THREE.Color(col).getHex())), b = brakeMat.clone(), u = { fire: b, wheelPart: wheelMat.clone(), ground: groundMat.clone() }; m.emissive.setRGB(1, 1, 1); m.emissiveMap = m.map; m.emissiveIntensity = 0.3; // slightly luminous: readable at night and from afar
    g.traverse(o => { if (o.material === carMat) o.material = m; else if (o.material === brakeMat) o.material = b; else if (o.material === wheelMat) o.material = u.wheelPart; else if (o.material === groundMat) o.material = u.ground; });
    g.visible = false; Object.assign(g.userData, u, { col: new THREE.Color(col), liv: m }); scene.add(g); return g;
  });
  Object.assign(carG.userData, { fire: brakeMat, wheelPart: wheelMat, ground: groundMat, col: new THREE.Color(L.col), liv: carMat }); // after the copies: Object3D.clone copies userData as JSON
  // braking of a car (fr: brake force, 0 to 1) on its model g: brake light, glow on the ground, and discs that heat up under hard braking (≈ 1.5 s at full from the peak) then cool down in ~3 s
  const brakeParts = (g, fr, sp, dt) => { const u = g.userData, h = u.ch = clamp((u.ch || 0) + (fr && sp > 12 ? fr * sp / TOP * 0.9 : -0.35) * dt, 0, 1); u.fr = fr;
    u.fire.color.setHex(fr ? 0xff7080 : 0x8a1020); u.ground.opacity = fr * (0.25 + 0.5 * Math.min(1, nightV)); g.children[7].visible = fr > 0.001; u.wheelPart.emissive.setRGB(1.6 * h * h, 0.55 * h ** 3, 0.12 * h ** 4); }; // dark red, then orange when it is worked hard; g.children[7]: the glow plane, hidden outside braking (one draw call less per car)
  // The three rivals have a personality, set by their rank (OPP, from fastest to slowest): the reference, the hothead, the rookie.
  // A line at the start, when we pass them, when they pass us (solo, outside demo; at most one every 7 s, shown for 3 s). Texts in capitals without accents: their English text is in lang.js.
  const SPIKES = [
    { grid: ["ON SE RETROUVE À L'ARRIVÉE.", 'REGARDE BIEN MES FEUX ARRIÈRE.'], double: ['PROFITE, ÇA NE DURERA PAS.', 'JOLI. TIENS LE RYTHME.'], pass: ["LA VOIE RAPIDE, C'EST MOI.", "IL TE FAUDRA PLUS D'UNE NUIT."] },
    { grid: ['PAS DE FREIN CE SOIR.', 'PREMIER VIRAGE : PORTE À PORTE'], double: ["HÉ ! TU M'AS FROTTÉ !", 'JE REVIENS, JE REVIENS !'], pass: ['POUSSE-TOI !', 'TROP LENT, TROP TARD !'] },
    { grid: ['MES MAINS TREMBLENT...', 'MA PREMIÈRE COURSE DE NUIT...'], double: ['VAS-Y, JE NE BOUGE PAS !', 'BIEN VU. JE PRENDS DES NOTES.'], pass: ['OH ! PARDON ! ENFIN... NON.', "J'AI DOUBLÉ QUELQU'UN ?!"] },
  ];
  let spike = null, spikeT = 0; // spike = { s: text, c: colour, T: time left on screen }; spikeT: delay before the next one
  const VOICE = [[110, 7], [160, 10], [240, 8]]; // radio voice of each rival (SOUND.radio): pitch in Hz and syllables per second — low and calm, nervous, young
  const said = new Set(); // lines already said in this race (data/taunts.js: the extra ones, per character, per event and per map; a line comes back only once its list is exhausted)
  const peakAt = (c, ev, E) => { if (c.k < 0 || c.k > 2 || spikeT > 0) return; const p = TAUNTS.pickLine(E || TAUNTS.lines(M.id, ev, [...SPIKES[c.k][ev], ...TAUNTS.rival[c.k][ev]]), said), l = typeof p === 'string' ? p : p[0]; spike = { n: OPP[c.k][0], s: l, c: OPP[c.k][1], T: 3 }; spikeT = 7; SOUND.radio(Math.min(10, Math.ceil(l.split(' ').length * 1.6)), ...VOICE[c.k]); };
  const evtOf = ev => TAUNTS.lines(M.id, ev, TAUNTS.evt[ev]);
  const pickEvt = (E, p = 1) => { const r = race.cars.filter(c => c.k >= 0 && c.k < 3 && !c.out); if (r.length && Math.random() < p) peakAt(r[Math.random() * r.length | 0], '', E); }; // a player event: a random rival comments on it (p: chance)
  const J1 = ['J1', TH.hud.y], pierBuf = c => c.k >= 0 ? OPP[c.k] : J1, model = c => c.k >= 0 ? opps[c.k] : carG;
  // the human cars, one per player seat (vu.hu of the view at rank n: HUM[n]): model, body (roll), wheels, brake light, nitro flames and trails. A copy of carG has the same children in the same order: body, four wheels, two flameSet.
  // Player 2 therefore has all of player 1's animation, whereas the opponents keep their wheels fixed
  const HUM = [[carG, brakeMat], ...opps.slice(3).map(g => [g, g.userData.fire])].map(([g, fire]) => ({ g, fire, body: g.children[0], wheels: g.children.slice(1, 5), fl: g.children.slice(5, 7), ...trail() }));
  // the four wheels of a car in one draw call (and one in the shadow) instead of four: the wheel groups (children 1 to 4) stay and turn as before, their meshes are hidden,
  // and wheelsInst copies their pose into the instance, added as the last child (the order of the others does not change)
  const RI = [carG, ...opps].map(g => { const w = g.children[1].children[0], m = new THREE.InstancedMesh(w.geometry, w.material, 4); if (L.team) m.count = 2; /* a chariot: the rear pair only */ m.castShadow = true; g.add(m); for (let r = 1; r < 5; r++) g.children[r].children[0].visible = false; return [g, m]; }), mRI = new THREE.Matrix4();
  const TEAM = L.team && TEAMS[L.team]({ models: [carG, ...opps].map((g, i) => [g, i ? OPP[i - 1][1] : L.col]), dial: v => dialKmh(M, v), mat, illuminates, SHDC, shdM, softPuffs }); // M.car.look.team: what draws the vehicle in place of an engine (map file), animated on the pose of each model
  const wheelsInst = () => { for (const [g, m] of RI) if (g.visible) { for (let r = 1; r < 5; r++) { const st = g.children[r], w = st.children[0]; st.updateMatrix(); w.updateMatrix(); m.setMatrixAt(r - 1, mRI.multiplyMatrices(st.matrix, w.matrix)); } m.instanceMatrix.needsUpdate = true; } };

  backdrop && await whoosh();
  // ---------- damage: destruction.js (materials, solver, fragments), damage-car.js, damage-scenery.js, damage-walls.js; here the shared context (DK here, K in those files) and the wiring ----------
  // Purely visual and sound: driving and times know nothing of it (what slows a car is computed apart, in sim.js); online, the blows shown are those of the host (dmgOnline), reset at each start.
  const DMGV = new Float32Array(32), LAMP = TEAM && TEAM.lamp, /* the vehicle's own lamp, given by its map file: { col, range, k: strength, at(model, out): where it hangs in the model's frame; returns how far it swings to the side } */ HCB = new THREE.Color(LAMP ? LAMP.col : 0xfff2d0).multiplyScalar(1.1 * BRIGHT_GAIN); let dmgT = 0; const broken = []; // broken: what broke or was struck during the frame, read by the sound, then emptied
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), DK = { mover, moved: (...a) => moving ? moved(...a) : a, calm, THREE, scene, fallbackScene, T, S, N, M, TH, cO, BREAKABLES, BRIGHTS, VO, carG, opps, ENC, ENCt, ENCc, SHDC, shdM, dEch, envMap: CUBE.texture, emit, dust: groundDust, jit, tex, gloss, illuminates: m => { illuminates(m); return m; }, model, portion: c => portion(c),
    OFF: (s, sd) => T.vert || T.verge || TH.wallH === 0 ? roadEdge(s, sd) : W, // half-width where the wall is (wallH 0: laid by the scenery, at the real width)
    ground: DESTRUCTION.groundUnder(T), sound: (m, force = 14, x, z) => { if (broken.length > 40) return; let d = 0, side = 0; // sound: a material of DESTRUCTION.MATERIALS, the speed of the blow and its place (none: on the player's car), heard from the nearest view
      if (x !== undefined) { d = 1e9; for (const { car: c } of VIEWS) { const dx = x - c.x, dz = z - c.z, l = Math.hypot(dx, dz); if (l < d) { d = l; side = (dz * Math.cos(c.th) - dx * Math.sin(c.th)) / Math.max(l, 4); } } }
      broken.push({ m, force, d, side }); },
    get views() { return VIEWS; }, busy: () => damage.scenery.moving + damage.walls.moving, get walls() { return damage.walls; }, get scenery() { return damage.scenery; }, // busy: scenery bodies and wall blocks in flight, taken from the fragments' budget
    shadowsStale: () => { for (const vu of VIEWS) if (vu.shadows) vu.shadows.cacheKey = null; }, // the fixed scenery has changed: its shadow is redrawn on the next frame
    get race() { return race; }, get time() { return dmgT; } }; // time: seconds of simulation; DK.fragments: the pool, added below once the scenery is lit
  const damage = { walls: DESTRUCTION.walls(DK), scenery: DESTRUCTION.scenery(DK), car: DESTRUCTION.car(DK) }, DMGS = Object.values(damage);
  let slowT = 0; const slows = () => { if (state === 'race' && VIEWS.length === 1 && !online() && !demo && !calm.matches) slowT = 0.9; }; // a takedown given or taken: 0.9 s in slow motion, for a lone player only (the others share the clock)
  function dmgReset() { slowT = broken.length = 0; for (const D of DMGS) D.reset(); DK.fragments.reset(); dirtyReset(); for (const vu of VIEWS) vu.hu.gR[0].length = vu.hu.gR[1].length = vu.hu.gOn[0] = vu.hu.gOn[1] = 0; }
  // Online the damage comes from the blows counted by the host (race.hits, network.js), the same list in the same order for everyone, host included: so the same walls fall. The shake and the sparks stay those of the local step, at once.
  // After a reconnection the whole list is played again, 4 ms per frame, without the sound of what is over
  function dmgOnline() { const l = race.hits, t0 = performance.now(); if (race.hitsShown < 0) { race.hitsShown = 0; for (const D of DMGS) D.reset(); }
    while (race.hitsShown < l.length && performance.now() - t0 < 4) { const h = l[race.hitsShown++], m = NET.blow(race, h), s = broken.length; dmgT++; /* the host has already set apart the contacts that last */ for (const D of DMGS) if (D.impact) D.impact(m); if (race.t - h[0] > 2) broken.length = s; }
    for (const c of race.cars) (c.ca || c.light).z.forEach((v, i) => { model(c).userData.dmgP.z[i] = v; }); }
  function dmgFrame(dt) { if (race && race.hits) dmgOnline(); const cars = race ? race.cars : VIEWS.map(v => v.car); DK.fragments.frame(dt); for (const D of DMGS) D.frame(dt, cars); for (const c of cars) if (!c.out) dirtyFrame(c, dt);
    if (race && race.broken) { // CASSE: takedown messages
      for (let i = race.tdVu || 0; i < race.td.length; i++) { const e = race.td[i]; for (const vu of VIEWS) { if (e.via === vu.self || e.vic === vu.self) slows(); if (e.via === vu.self) vu.brokenMsg = { t: 'TAKEDOWN ! ' + pierBuf(e.vic)[0], T: 2.5, c: Y }; else if (e.vic === vu.self) vu.brokenMsg = { t: 'TAKEDOWN PAR ' + pierBuf(e.via)[0], T: 2.5, c: RD }; } damage.car.flips(e.vic); }
      race.tdVu = race.td.length; } }
  // tail lights of opponents and trucks: two red points outside the fog (beyond 60 m the body is only a few pixels and nothing lights it);
  // their size follows the distance (a light about 0.5 m): from afar, never larger than the vehicle, and never under 1 pixel (WebGL's minimum), so always visible;
  // within 40 m, no point: the body's lights are visible, and a 0.5 m point would make a red block there
  const lightsGeo = new THREE.BufferGeometry(), lightsP = new Float32Array(6 * (3 + (M.traffic || 0))); lightsGeo.setAttribute('position', new THREE.BufferAttribute(lightsP, 3));
  const lights = new THREE.Points(lightsGeo, new THREE.PointsMaterial({ color: 0xff2030, size: 1, fog: false })); lights.frustumCulled = false; scene.add(lights);
  // th.headlightsHaze: the beams of the two headlights of the followed car, visible in the fog bank (per headlight, a flat additive sheet, bright near the nose, off at 30 m)
  const cones = TH.headlightsHaze ? (() => { const g = new THREE.BufferGeometry(), L = 30, P = [], C = []; for (const sd of [-0.62, 0.62]) { P.push(sd, 0, 0, sd * 1.4 - 3.2, 0.3, L, sd * 1.4 + 3.2, 0.3, L); C.push(1, 0.95, 0.8, 0, 0, 0, 0, 0, 0); } // one flat sheet per headlight, held above the road (an upright sheet showed its edge as a hard line)
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide })); m.frustumCulled = false; m.renderOrder = 51; m.userData.dyn = 1; m.visible = false; scene.add(m); return m; })() : null; // renderOrder 51: after the bank's veil (50)

  // ---------- dirt: visual ----------
  // Dirt: each car has its level (0 to 1) and its colour, mixed in as it goes over surfaces (earth: mud, snow: snow, dry asphalt: slow dust); rain, wet and the ford wash it off.
  // In the livery (dirtyPainted, after illuminates): each cell of the body has its threshold, fine splashes then patches, faster at the bottom than at the roof; matte and without reflection under the dirt.
  const DIRTIES = { terre: [0.42, 0.28, 0.15, 0.025], snowSurf: [0.92, 0.94, 0.97, 0.02], sec: [0.45, 0.43, 0.4, 0.002] }, TMP = new THREE.Color();
  const dirtyDe = g => g.userData.dirty || (g.userData.dirty = { n: 0, c: new THREE.Color(0.45, 0.43, 0.4), u: { uDirty: { value: 0 }, uDirtyH: { value: VO.plan.low }, uDirtyC: { value: null } } });
  function dirtyFrame(c, dt) { const g = model(c), sl = dirtyDe(g), sp = Math.hypot(c.vx, c.vz); if (sp < 3 || c.air) return;
    const q = T.surf[c.idx], k = Math.min(1, sp / 20) * (1 + Math.min(0.5, Math.abs(c.slide || 0))), washed = q.aq > 0.02 || rainAt(c.idx) > 0; // the faster and sideways, the more it picks up
    if (washed) sl.n = Math.max(0, sl.n - (q.aq > 0.08 ? 0.5 : 0.06) * k * dt); // the ford (aq caps at 0.1: threshold 0.08, the old 0.12 was never reached) washes everything at once, the rain and the wet slowly
    else { const t = DIRTIES[genre(q)], a = t[3] * k * dt * (1 - sl.n * 0.5); sl.c.lerp(TMP.setRGB(t[0], t[1], t[2]), a / (sl.n + a)); sl.n = Math.min(1, sl.n + a); }
    sl.u.uDirty.value = sl.n; }
  const DIRTY_F = `float sHb = clamp((vSaleP.y - uSaleH) / 1.15, 0.0, 1.0), sL = uSale * (1.7 - 1.4 * sHb); // local level: the sill 1.7 times faster, the roof 0.3 times
float sN = fract(sin(dot(floor(vSaleP * 7.0), vec3(12.9898, 78.233, 37.719))) * 43758.5453), sN2 = fract(sin(dot(floor(vSaleP * 23.0), vec3(39.3, 11.1, 83.7))) * 43758.5453);
float saleM = max(step(sN2, sL * 0.9) * 0.55, smoothstep(sN - 0.12, sN + 0.12, sL * 1.1 - 0.25)) * (0.55 + 0.45 * clamp(sL, 0.0, 1.0));
diffuseColor.rgb = mix(diffuseColor.rgb, uSaleC, saleM * 0.88);`;
  function dirtyPainted(g) { const m = g.userData.liv; if (!m || m.userData.dirty) return; m.userData.dirty = 1; const sl = dirtyDe(g), f = m.onBeforeCompile, k = m.customProgramCacheKey; sl.u.uDirtyC.value = sl.c;
    m.onBeforeCompile = sh => { f && f(sh); Object.assign(sh.uniforms, sl.u);
      sh.vertexShader = 'varying vec3 vSaleP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSaleP = position;');
      sh.fragmentShader = 'varying vec3 vSaleP;\nuniform float uSale, uSaleH;\nuniform vec3 uSaleC;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + DIRTY_F)
        .replace('#include <specularmap_fragment>', '#include <specularmap_fragment>\nspecularStrength *= 1.0 - saleM;'); }; // the body's reflection (envMap) goes through specularStrength
    m.customProgramCacheKey = () => (k ? k() : '') + 'dirty'; m.needsUpdate = true; }
  const dirtyReset = () => { for (const g of [carG, ...opps]) { const sl = dirtyDe(g); sl.n = 0; sl.u.uDirty.value = 0; } };

  backdrop && await whoosh();
  // th.bevel: a material that has one shaded mesh reads the vertex colours of all its meshes; those that carry none get white
  if (TH.bevel) { const lit = new Set(), all = f => scene.traverse(o => { if (o.isMesh && shaded(o.material)) f(o, o.geometry); }); all((o, g) => { if (g.attributes.color) lit.add(o.material); });
    all((o, g) => { if (!lit.has(o.material)) return; o.material.vertexColors = true; if (!g.attributes.color) g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); }); }
  // ---------- merging of the fixed scenery: one draw call per material, instead of one per object ----------
  // Every simple, opaque and static mesh is merged with those of the same material (same shadows) into a single geometry, in world coordinates: the image is the same,
  // but Ville goes from 950 draw calls to 150. Anything that moves, or shows and hides, must carry userData.dyn = 1 (itself or a parent):
  // sky, cars, boats, big wheel, airship… Check after adding an animated scenery: (await import('./tools/perf.js')).movables() must list nothing.
  {
    const COBBLE = 500, BIG = 30000, batches = new Map(), shadows = [], NM = new THREE.Matrix3(), v = new V3(), cand = [];
    const fixed = o => { for (let p = o; p; p = p.parent) if (p.userData.dyn || !p.visible) return false; return true; };
    scene.updateMatrixWorld(true);
    const simple = o => { const m = o.material, g = o.geometry; return !Array.isArray(m) && !m.transparent && g.drawRange.count === Infinity && !Object.keys(g.morphAttributes).length && fixed(o); };
    scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && simple(o)) cand.push(o); });
    // a material family (userData.family, declared by the map: same texture, different tints) has only one merged material, each piece's tint as vertex colour: one pass for all the tints instead of one per tintMat.
    // The piece is replaced in cand by its double (realMesh: the original mesh, removed if it is merged). The map guarantees these materials don't change during a race
    const FAMILY = new Map(), unc = new Map(), hue = g => unc.get(g) || unc.set(g, g.clone().setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3))).get(g);
    cand.forEach((o, i) => { const m = o.material, fa = m.userData.family; if (!fa || !m.vertexColors && o.geometry.attributes.color || m.vertexColors && !o.geometry.attributes.color) return;
      const kf = [fa, m.type, m.side, m.vertexColors, m.emissive ? m.emissive.getHex() : ''].join('|'), fm = FAMILY.get(kf) || FAMILY.set(kf, Object.assign(m.clone(), { vertexColors: true })).get(kf); fm.color.setRGB(1, 1, 1);
      cand[i] = { realMesh: o, geometry: m.vertexColors ? o.geometry : hue(o.geometry), material: fm, matrixWorld: o.matrixWorld, scale: o.scale, col: m.color, castShadow: o.castShadow, receiveShadow: o.receiveShadow, frustumCulled: o.frustumCulled, renderOrder: o.renderOrder, layers: o.layers, userData: {}, children: [] }; });
    // scenery placed in quantity (static InstancedMesh) goes through it too: each instance becomes a part, merged with everything sharing its material (one draw call less per shape and per zone, shadows and reflections included);
    // its tint per instance goes into a vertex colour, on a copy of the material. Beyond INST vertices, the instance stays: it would take too much memory. Its parts are not cut into blocks (it was drawn whole, in one pass), except beyond 100,000 vertices: the 15,500 blocks of the canal (560,000 vertices) cost 1.5 ms of GPU per frame, whole in the view and in each face of the reflection cube
    const INST = 600000, inst = [], vc = new Map(), ni = new Map(), unison = g => ni.get(g) || ni.set(g, g.index ? g.toNonIndexed() : g).get(g);
    scene.traverse(o => { if (o.isInstancedMesh && o.count > 0 && simple(o) && (o.geometry.index || o.geometry.attributes.position).count * o.count <= INST) inst.push(o); });
    for (const o of inst) {
      let g = o.geometry, mat = o.material; if (!g.boundingSphere) g.computeBoundingSphere();
      if (o.instanceColor) { g = g.clone(); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); mat = vc.get(mat) || vc.set(mat, Object.assign(mat.clone(), { vertexColors: true })).get(mat); }
      for (let i = 0; i < o.count; i++) { const mw = new THREE.Matrix4(); o.getMatrixAt(i, mw); mw.premultiply(o.matrixWorld); const s = mw.getMaxScaleOnAxis();
        cand.push({ virt: o, huge: (o.geometry.index || o.geometry.attributes.position).count * o.count > 100000, geometry: g, material: mat, matrixWorld: mw, scale: { x: s, y: s, z: s }, col: o.instanceColor && new THREE.Color().fromArray(o.instanceColor.array, i * 3), castShadow: o.castShadow, receiveShadow: o.receiveShadow, frustumCulled: true, renderOrder: o.renderOrder, layers: o.layers, userData: {}, children: [] }); }
    }
    damage.scenery.sort(cand); // what can break near the road (o.loose), before everything is fused: damage-scenery.js
    for (const s of S) for (const d of [-0.5, 0.5]) { const f = damage.scenery.skin(s.x - s.tz * s.w * d, s.z + s.tx * s.w * d); if (f) meanOf(f.mt); } // read now: reading a drawing back stops the frame
    for (const o of cand) {
      const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
      const k = [o.material.uuid, +o.castShadow, +o.receiveShadow, +o.frustumCulled, o.renderOrder, o.layers.mask, Object.keys(g.attributes).sort().map(n => n + g.attributes[n].itemSize).join()].join('|');
      if (!batches.has(k)) batches.set(k, []); batches.get(k).push(o);
    }
    // a heavy batch (more than BIG vertices) is cut into COBBLE-meter blocks, so that what is off-screen is not drawn; large parts (ground, ribbons) stay whole
    for (const [k, l] of [...batches]) {
      const ns = l.reduce((s, o) => s + (o.geometry.index || o.geometry.attributes.position).count, 0); if (ns < BIG) continue;
      batches.delete(k);
      // the patch grows to keep about BIG vertices each: a barely heavy batch spread over the whole port of Wan-9 made 14 patches of 800 vertices, as many draw passes for almost nothing culled
      const bx = [1e9, -1e9, 1e9, -1e9]; for (const o of l) { v.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld); bx[0] = Math.min(bx[0], v.x); bx[1] = Math.max(bx[1], v.x); bx[2] = Math.min(bx[2], v.z); bx[3] = Math.max(bx[3], v.z); }
      const P = Math.max(COBBLE, Math.sqrt(Math.max(bx[1] - bx[0], COBBLE) * Math.max(bx[3] - bx[2], COBBLE) * 2 * BIG / ns)); // about 2 × BIG vertices per patch
      for (const o of l) { const g = o.geometry, r = g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis(); v.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld);
        const kp = k + '|' + (r < COBBLE / 2 && (!o.virt || o.huge) ? Math.floor(v.x / P) + ':' + Math.floor(v.z / P) : 'grandSz'); if (!batches.has(kp)) batches.set(kp, []); batches.get(kp).push(o); }
    }
    for (const l of batches.values()) {
      if (l.length < 2 && !l[0].virt && (!l[0].wall && !l[0].leg && (!l[0].loose || l[0].geometry.userData.parts) || l[0].userData.block)) { const o = l[0].realMesh || l[0], own = l[0].loose || l[0].wall || l[0].leg; if (l[0].loose) damage.scenery.place(l[0], o, 0, o.geometry.attributes.position.count); if (l[0].wall || l[0].leg) damage.walls.claim(o, 0, o.geometry, o); shadows.push([o.geometry, own ? null : o.matrixWorld, o]); continue; } // own: pieces already merged by their map, in world coordinates; the mesh stays, its map shows and hides it. userData.block: the same with a wall in it, whose light versions step back once it is damaged (cells.js). A single instance is merged anyway: its instance disappears whole
      // indexed if all parts are: a shared vertex is computed only once by the GPU (a box: 24 vertices instead of 36), and the scene is mostly limited by its vertices
      const ix = l.every(o => o.geometry.index), src = l.map(o => ix ? o.geometry : unison(o.geometry)), n = src.reduce((s, g) => s + g.attributes.position.count, 0), G = new THREE.BufferGeometry();
      if (ix) { const I = new (n > 65535 ? Uint32Array : Uint16Array)(src.reduce((s, g) => s + g.index.count, 0)); let b = 0, p = 0;
        l.forEach((o, i) => { const x = src[i].index, mirror = o.matrixWorld.determinant() < 0; for (let j = 0; j < x.count; j++) I[p + j] = b + x.getX(mirror ? j - j % 3 + [0, 2, 1][j % 3] : j); p += x.count; b += src[i].attributes.position.count; });
        G.setIndex(new THREE.BufferAttribute(I, 1)); }
      for (const label in src[0].attributes) {
        const sz = src[0].attributes[label].itemSize, A = new Float32Array(n * sz); let base = 0;
        l.forEach((o, i) => {
          const a = src[i].attributes[label], mw = o.matrixWorld, mirror = mw.determinant() < 0; if (label === 'normal') NM.getNormalMatrix(mw);
          for (let j = 0; j < a.count; j++) {
            const d = (base + (mirror && !ix ? j - j % 3 + [0, 2, 1][j % 3] : j)) * sz; // negative scale: each triangle is flipped so that it keeps its face (indexed: in the index)
            if (label === 'position') { v.fromBufferAttribute(a, j).applyMatrix4(mw); A[d] = v.x; A[d + 1] = v.y; A[d + 2] = v.z; }
            else if (label === 'normal') { v.fromBufferAttribute(a, j).applyMatrix3(NM).normalize(); A[d] = v.x; A[d + 1] = v.y; A[d + 2] = v.z; }
            else if (label === 'color' && o.col) { A[d] = a.getX(j) * o.col.r; A[d + 1] = a.getY(j) * o.col.g; A[d + 2] = a.getZ(j) * o.col.b; }
            else { A[d] = a.getX(j); if (sz > 1) A[d + 1] = a.getY(j); if (sz > 2) A[d + 2] = a.getZ(j); if (sz > 3) A[d + 3] = a.getW(j); }
          }
          base += a.count;
        });
        G.setAttribute(label, new THREE.BufferAttribute(A, sz));
      }
      const o0 = l[0], m = new THREE.Mesh(G, o0.material); m.castShadow = o0.castShadow; m.receiveShadow = o0.receiveShadow; m.frustumCulled = o0.frustumCulled; m.renderOrder = o0.renderOrder; m.layers.mask = o0.layers.mask;
      m.matrixAutoUpdate = false; m.userData.minor = l.some(o => o.userData.minor); scene.add(m); shadows.push([G, null, m]);
      { let base = 0; l.forEach((o, i) => { if (o.loose) damage.scenery.place(o, m, base, src[i].attributes.position.count); if (o.wall || o.leg) damage.walls.claim(m, base, src[i], o); base += src[i].attributes.position.count; }); }
      if (window.__origins) m.userData.src = l.map(o => { let p = o.virt || o.realMesh || o; while (p && !p.userData.originName) p = p.parent; return [p ? p.userData.originName : '?', (o.geometry.index || o.geometry.attributes.position).count, o.geometry.userData]; }); // tools/profile.js, tools/audit.js: where the merged parts come from
      for (const o of l) (o.realMesh || o).userData.fade = 1;
    }
    // the shadow of the fixed scenery (see shadows) only reads depth: everything that carries it, merged or single, is drawn there into one position mesh per patch and per shadow face, on the SHDF layer that only the shadow camera sees,
    // instead of one pass per material (up to 110 draw passes in the frame where the moon changes step). Kept apart: what the depth depends on through the material (alphaTest cutout, displacement, clipping planes)
    { const MO = new Map(), lo = new Map(); // both faces are drawn unless the material says otherwise: with back faces alone (three's default), the depth bias leaves a lit sliver at the foot of each object
      const onlyMap = o => { const m = o.material; return o.castShadow && o.layers.mask === 1 && !o.customDepthMaterial && !(m.alphaTest > 0 && (m.map || m.alphaMap)) && !m.alphaToCoverage && !(m.displacementMap && m.displacementScale) && !(m.clippingPlanes && m.clippingPlanes.length); };
      for (const [g, mw, o] of shadows) { if (!onlyMap(o)) continue; const sd = o.material.shadowSide ?? THREE.DoubleSide; if (!g.boundingSphere) g.computeBoundingSphere(); v.copy(g.boundingSphere.center); if (mw) v.applyMatrix4(mw);
        const k = sd + '|' + Math.floor(v.x / COBBLE) + ':' + Math.floor(v.z / COBBLE); if (!lo.has(k)) lo.set(k, []); lo.get(k).push([g, mw]); o.castShadow = false; }
      for (const [k, l] of lo) { const n = l.reduce((s, [g]) => s + g.attributes.position.count, 0), P = new Float32Array(n * 3), I = new (n > 65535 ? Uint32Array : Uint16Array)(l.reduce((s, [g]) => s + (g.index || g.attributes.position).count, 0)); let b = 0, p = 0; const G = new THREE.BufferGeometry();
        for (const [g, mw] of l) { const a = g.attributes.position, x = g.index; if (!mw) g.userData.shadowAt = [G, b]; // where its copy starts in the shadow mesh (damage-scenery.js)
          const c = (x || a).count, mirror = mw && mw.determinant() < 0;
          for (let j = 0; j < a.count; j++) { v.fromBufferAttribute(a, j); if (mw) v.applyMatrix4(mw); P[(b + j) * 3] = v.x; P[(b + j) * 3 + 1] = v.y; P[(b + j) * 3 + 2] = v.z; }
          for (let j = 0; j < c; j++) { const jj = mirror ? j - j % 3 + [0, 2, 1][j % 3] : j; I[p + j] = b + (x ? x.getX(jj) : jj); } p += c; b += a.count; }
        const sd = +k.split('|')[0]; G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setIndex(new THREE.BufferAttribute(I, 1));
        const m = new THREE.Mesh(G, MO.get(sd) || MO.set(sd, new THREE.MeshBasicMaterial({ shadowSide: sd })).get(sd)); m.castShadow = true; m.layers.set(SHDF); m.matrixAutoUpdate = false; scene.add(m);
        if (window.__origins) m.userData.originName = 'moteur ombre du décor fixe'; } }
    for (const o of inst) o.parent.remove(o); // all its parts are merged (even alone in their batch)
    for (const c of cand.reverse()) { const o = c.realMesh || c; if (o.userData.fade && !c.virt) { if (o.children.length) o.layers.set(31); else o.parent.remove(o); } } // children first; a parent that keeps some stays in the tree without being drawn (layer 31)
  }
  { const fixed = o => { for (let p = o; p; p = p.parent) if (p.userData.dyn || !p.visible) return false; return true; }; // moving shadows (see shadows): anything that casts a shadow without being fixed
    scene.traverse(o => { if (o.isLight) { o.layers.enable(SHDD); o.layers.enable(SHDI); o.layers.enable(SHDC); } else if (o.castShadow && !fixed(o)) { o.layers.set(o.isInstancedMesh ? SHDI : SHDD); shdM.push(o); } }); } // the lights too: without them, the moving-shadow pass changed three's lighting, which then recompiled the key of each material every frame
  const moves = o => { for (let p = o; p; p = p.parent) if (p.userData.dyn) return true; return false; };
  scene.traverse(o => { if (o.isInstancedMesh) { if (moves(o)) o.frustumCulled = false; else { o.computeBoundingSphere(); } } if (o.material) illuminates(o.material); }); for (const sc of [scene, fallbackScene]) sc.traverse(o => { for (const m of [].concat(o.material || [])) m.forceSinglePass = true; }); // r149+: a double-sided transparent drew in two passes (glint doubled as additive); the scenery placed in number is culled off-screen over the extent of its instances (sphere computed once)  ; what moves always stays drawn; the sphere of a batch that loses a piece is widened by damage-scenery.js
  for (const g of [carG, ...opps]) dirtyPainted(g); // the dirt is grafted onto the illuminates shader of each livery
  DK.fragments = DESTRUCTION.fragments(DK); // after the pass above: the glass keeps its own reflections, without the dynamic light

  // ---------- audio: see audio.js (window.SOUND); here only what the game and the HUD read ----------
  let radioT = 0;
  const zap = () => { // after the last station: SILENCE (music cut), then back to the first
    if (!SOUND.musicOn) { SOUND.toggleMusic(); SOUND.setStation(0); } else if (SOUND.station === SOUND.stations.length - 1) SOUND.toggleMusic(); else SOUND.setStation(SOUND.station + 1);
    radioT = 2.5; };
  const labelRadio = () => SOUND.musicOn ? SOUND.label : 'SILENCE';
  // gearbox and revs: computed even without audio, the HUD gauge uses them
  function drivetrain(vu, dt, gas) { // gear and revs shown and heard, smoothed per view: in automatic those that go with the speedometer (shownGear in sim.js), in manual those of the physics, which the player shifts
    const car = vu.car, v = Math.hypot(car.vx, car.vz), g = car.manual ? car.gear : shownGear(M, v, vu.gear), up = Math.sign(g - vu.gear); vu.gear = g; // +1 gear up, -1 gear down
    vu.shiftT = up ? 0.25 : Math.max(0, vu.shiftT - dt);
    let tgt = car.manual ? car.rpm / CARD.red : car.air && gas ? M.softLand ? 0.7 * shownRpm(M, v, g) / CARD.red : 1 : Math.min(1, Math.max(shownRpm(M, v, g), g === 0 && gas ? 3500 : 0) / CARD.red); // in the air the engine revs freely; in 1st the clutch slips, as in sim.js
    if (state === 'count') tgt = Math.max(shownRpm(M, 0, 0) / CARD.red, vu.rev * 0.97 + (vu.rev > LAUNCH.hi ? 0.03 * Math.sin(performance.now() / 22) : 0)); // on the grid: the revs of the drag start
    vu.rpm += (tgt - vu.rpm) * Math.min(1, dt * 14); vu.load += ((vu.shiftT > 0 ? 0 : gas) - vu.load) * Math.min(1, dt * 12); vu.spool += ((gas ? vu.rpm : 0) - vu.spool) * Math.min(1, dt * 2.5);
    return up;
  }

  await buildStep(0.8, "PRÉPARATION DE L'IMAGE", 3); // the scenery is merged; what remains is the shaders and the first image
  // ---------- game state ----------
  // keys "vpr9.": softer walls and damage, wider roads, a faster Lunar Outpost: the "vpr8." records are no longer comparable (they stay in localStorage, unread).
  // a map changed by ?opt= is another map: its times go to their own series and never touch the real records
  // one record series per map; Ville keeps its original keys
  const preOf = c => 'vpr9.' + (c.trial ? 'opt.' + c.trial + '.' : '') + (c.id === 'ville' ? '' : c.id + '.'), PRE = preOf(M);
  const store = { get: k => { try { return JSON.parse(localStorage.getItem(PRE + k)); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(PRE + k, JSON.stringify(v)); } catch (e) { } } };
  const pref = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } }, setPref = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } };
  // Interface language: 'fr' or 'en', chosen on the home screen and kept (vpr.language). Translation and English titles: lang.js
  let language = pref('vpr.langue', 'en') === 'fr' ? 'fr' : 'en';
  const tr = s => translated(s, language);
  const ROTATE = document.getElementById('rotate'); // covers the page in portrait while the touch screen is in use (see loop)
  const applyLanguage = () => { document.documentElement.lang = language; document.title = 'Redline Racer'; ROTATE.textContent = tr('TOURNE TON ÉCRAN'); };
  applyLanguage();
  // home screen: the browser only allows sound after a gesture; it is requested first, so that the music is there when the menu appears
  // Home screen: it is first used to choose the language. Left / right (or up / down) changes the language at once, Enter goes to the main menu.
  // (variants tried and dropped: branch prototype/accueil)
  let home = true, aMenu = false;
  const enter = () => { SOUND.initMenu(); home = false; };
  const choosesLang = l => { if (l === language) return; language = l; setPref('vpr.langue', language); applyLanguage(); SOUND.beep(550); };
  const homeAct = a => { // a: 'v' up / down, 'h' left / right, 'ok' confirm, '' other key (it only opens the sound)
    aMenu = true;
    if (a === 'v' || a === 'h') choosesLang(language === 'en' ? 'fr' : 'en');
    else if (a === 'ok') { SOUND.stinger(true, 0.25); enter(); choice = true; csel = two() ? 1 : 0; if (Q.get('room') && !NET.role) { csel = 2; joins(Q.get('room')); } } // came in through a lobby link: join it
  };
  // Game choice, between the home screen and the main menu: solo (all modes, one view), split screen (2 to 4 players), online. Esc returns to it from the menu, and goes back from there to the language.
  let choice = false, csel = 0;
  const choiceAct = (code, key) => {
    if (enl) { loungeAct(code, key); return; }
    if (/^(ArrowUp|KeyW)$/.test(code)) csel = (csel + 2) % 3; else if (/^(ArrowDown|KeyS)$/.test(code)) csel = (csel + 1) % 3;
    else if (code === 'Escape') { choice = false; home = true; }
    else if (code === 'Enter' || code === 'Space') {
      if (csel === 1 && PER.touch) { padSaid('ÉCRAN PARTAGÉ : CLAVIER OU MANETTES'); return; } // no split screen on a touch screen; a gamepad or a key on this line opens it
      if (csel === 2) { enl = { sel: 0, typing: '' }; SOUND.beep(660); return; }
      players(csel ? Math.max(2, +pref('vpr7.ecran', '2')) : 1); setPref('vpr7.joueurs', VIEWS.length); choice = false; mgo = 'kind'; SOUND.beep(660); }
  };
  // ---------- En ligne (network.js) ----------
  // Lobby by 4-letter code, or by the ?room=CODE link. The host picks the map in the main menu and starts: everyone races in Race (3 laps), each on their own screen, their car as J1.
  // NET.step advances the race, host or guest alike, and the host may change mid-race. No pause online: Esc quits.
  // enl = the lobby screen: { sel: 0 create / 1 join, typing: typed code, waiting: guest connected, err: why the room was not joined, leave: the host is on QUITTER LE SALON }; null elsewhere. NET.role says whether we are in a lobby (it survives a map change, not this file).
  let enl = null;
  const online = () => !!NET.role, guest = () => NET.role === 'guest';
  const waiting = () => { choice = true; csel = 2; enl = { sel: 1, typing: NET.code, waiting: true }; };
  // address of the map shown. The number of players follows the preference; forced by the address (?players=), it stays from one map to the next. The room: reloading the page mid-race leads back to it
  const address = c => { try { history.replaceState(null, '', location.pathname + '?map=' + c.id + (Q.has('players') ? '&players=' + VIEWS.length : '') + (online() ? '&room=' + NET.code : '')); } catch (e) { } };
  let leaving = -1; // "leave the room?": the row chosen (0 stay, 1 leave), -1 when it is not asked. A race goes on behind it
  const asksLeave = () => { if (NET.self < 0) { quitsLounge(); enl = null; } else leaving = 0; }; // not in a room yet: nothing to confirm
  const answers = i => { leaving = -1; if (!i) return; const inRoom = !!enl; quitsLounge(); if (inRoom) enl = null; };
  const quitsLounge = () => { leaving = -1; NET.closeBrowser(); address(HOME); if (state !== 'title') toMenu(); choice = true; csel = 2; enl = { sel: 0, typing: '' }; };
  const onNet = m => {
    if (m.t === 'errorMsg') { const joining = enl && enl.waiting; padSaid(m.msg); quitsLounge(); if (joining) enl = { sel: 1, typing: NET.code, err: m.msg }; } // the code stays typed: Enter tries again
    else if (m.t === 'left') padSaid('JOUEUR ' + (m.i + 1) + ' PARTI'); else if (m.t === 'away') padSaid('JOUEUR ' + (m.i + 1) + ' DÉCONNECTÉ'); else if (m.t === 'back') padSaid('JOUEUR ' + (m.i + 1) + ' DE RETOUR');
    else if (m.t === 'found') padSaid('CONNEXION RÉTABLIE'); else if (m.t === 'host') padSaid("VOUS ÊTES MAINTENANT L'HÔTE"); else if (m.t === 'guest') { if (state === 'title') waiting(); }
    else if (m.t === 'stop' && state !== 'title') toMenu(); // the host went back to the menu: the guest waits for the next race
    else if (m.t === 'go') { const c = MAPS.find(c => c.id === m.mapDef); if (!c) { padSaid('CHARGEMENT IMPOSSIBLE'); quitsLounge(); return; } // for the host too, from its own NET.go
      if (c !== M && state !== 'title') toMenu(true); leaving = -1; enl = null; choice = false; outTarget = c === M ? null : c; address(c); const busy = GAME_LOADER.raceLoading;
      if (outTarget && (AUTO || ST || busy)) { netgo(); return; }
      if (busy) { window.__wanted = M.id; preparingRace = false; try { sessionStorage.removeItem('vpr.netgo'); } catch (e) { } } // the host changed its mind while another map was being built here: it will not be shown
      start(true); if (busy) GAME_LOADER.hide(); }
  };
  const netgo = () => { try { sessionStorage.setItem('vpr.netgo', 1); } catch (e) { } changeMap(); }; // other map: it loads, the race starts on arrival (end of file)
  const joins = code => { players(1); NET.joinLounge(code, onNet); enl = { sel: 1, typing: NET.code, waiting: true }; };
  const loungeAct = (code, key) => {
    if (code === 'Escape') { asksLeave(); return; }
    if (NET.role === 'hostRole') { if (/^(ArrowUp|ArrowDown|KeyW|KeyS)$/.test(code)) enl.leave = !enl.leave; else if (code === 'Enter' || code === 'Space') { if (enl.leave) { asksLeave(); return; } if (NET.n < 2) { padSaid("EN ATTENTE D'UN AUTRE JOUEUR"); return; } enl = null; choice = false; mgo = 'opts'; mode = 'raceCase'; SOUND.beep(660); } return; } // in the main menu: the host picks the map, DEMARRER starts
    if (enl.waiting) return;
    enl.err = '';
    if (enl.sel) { // code entry: the typed letter (e.key), not the key's position
      if (code === 'Backspace') enl.typing = enl.typing.slice(0, -1);
      else if (/^[a-z]$/i.test(key || '') && enl.typing.length < 4) enl.typing += key.toUpperCase();
      else if ((code === 'Enter' || code === 'NumpadEnter') && enl.typing.length === 4) joins(enl.typing);
      else if (/^Arrow(Up|Down)$/.test(code)) enl.sel = 0;
      return;
    }
    if (/^(ArrowUp|ArrowDown|KeyW|KeyS)$/.test(code)) enl.sel = 1;
    else if (code === 'Enter' || code === 'Space') { players(1); NET.hosting(onNet); mode = 'raceCase'; SOUND.beep(660);
      try { navigator.clipboard.writeText(location.origin + location.pathname + '?room=' + NET.code).then(() => padSaid('LIEN DU SALON COPIÉ'), () => { }); } catch (e) { } }
  };
  for (const ev of ['mousedown', 'pointerup', 'touchend']) addEventListener(ev, e => { inactive = 0; if (demo) { if (!outTarget && ev !== 'mousedown') demoEnd(); return; } if (performance.now() - demoExit < 400) return; if (home) { if (ev === 'mousedown') return; if (e.isTrusted && !aMenu) PER.hidAuto(); wakeSound(); if (UI.shown) return; const l = e.clientX < innerWidth / 2 ? 'fr' : 'en'; if (l === language) homeAct('ok'); else { aMenu = true; choosesLang(l); } } else wakeSound(); }); // on the home screen: a left click picks French, a right click English; a second click on the same side moves on
  const fmt = t => `${t / 60 | 0}'${String(t % 60 | 0).padStart(2, '0')}"${String(t * 100 % 100 | 0).padStart(2, '0')}`;
  addEventListener('mousemove', e => { if (state !== 'race' && state !== 'count') return; const vu = VIEWS[0]; vu.lookA = clamp(vu.lookA + e.movementX * 0.006, -Math.PI, Math.PI); vu.lookP = clamp(vu.lookP + e.movementY * 0.03, -1, 5); vu.lookT = 2.5; }); // free mouse camera: that of the first view (there is only one mouse)
  const wakeSound = () => state === 'title' && !AUTO && !ST && !GAME_LOADER.raceLoading ? SOUND.initMenu() : SOUND.init(); // in the menus, no radio: they would download before the map the player is about to choose
  let state = 'title', count = 0, shown = 0, goT = 0, acc = 0, last = 0, manual = pref('vpr.boite', 'a') === 'm', ideal = pref('vpr.trajectoire', 'n') === 'o'; // ideal: the racing line is shown
  // sectors (entry and exit of the interchange) and record ghost: [x, y, z, heading] at 20 Hz
  // mode: 'solo' (time trial with chained laps), 'glisse' (two laps, scored: the score is kept by sim.js, see GL), 'course' (3 laps against sim.js's BOTS), 'casse' (the same race, but damage affects the driving; score: place + takedowns, see BROKEN_PTS) 'elim' (elimination race: the last one out at each line crossing) or 'tourAll' (a cup, see below); race = the current race, otherwise null
  const MODES = ['solo', 'glisse', 'raceCase', 'broken', 'elim', 'tourAll'], MODES2 = ['raceCase', 'broken', 'elim', 'glisse', 'tourAll'], USING_AI = ['raceCase', 'broken', 'elim', 'tourAll'], isRaceMode = () => USING_AI.includes(mode);
  // challenge by link: the address "…#defi=version.mapDef.données" (challengeCode of sim.js) carries another player's lap. maps.js has already opened its map; here we read the trace again: the game opens as a time trial against this ghost.
  // Link unreadable, damaged, from another version of the physics or for an unknown map: CHALLENGE_DEF stays null and the menu says why (challengeErr).
  const linkRead = (h => h && challengeRead(h[1]))(/^#defi=(.*)$/.exec(location.hash)), challengeErr = linkRead && (linkRead.err || (linkRead.mapDef !== M.id ? 'LIEN DE DÉFI : CARTE INCONNUE' : '')), CHALLENGE_DEF = linkRead && !challengeErr ? linkRead : null;
  addEventListener('hashchange', () => location.reload()); // a link pasted into the game's tab does not reload the page by itself
  // once per browser: the time trial used to be the default and passing the mode screen stored it, so a stored 'solo' says nothing of the player's taste; the other modes were chosen, and so is any 'solo' stored from now on
  if (!pref('vpr.modeChosen', '')) { if (pref('vpr7.mode', '') === '"solo"') setPref('vpr7.mode', ''); setPref('vpr.modeChosen', '1'); }
  let mode = CHALLENGE_DEF ? 'solo' : MODES.find(m => pref('vpr7.mode', '') === JSON.stringify(m)) || 'raceCase', race = null; // race: that of the session (ses.race), kept here for drawing; the mode is remembered once for all maps
  // With two players (MODES2) the mode and difficulty have their own keys, vpr7.mode2 and vpr7.diff2: going back to one player restores solo as it was left (see players).
  // Nothing else is read or written with two players: no record, medal, ghost or trophy; a cup lives as long as the page; a two-player race always has a race object, so the records and the solo Glisse of session.js never go through it.
  const cacheKey = k => 'vpr7.' + k + (two() ? '2' : ''), duel = () => two() && mode === 'glisse';
  // CASSE: points = finishing place (a car out of use has none) + BROKEN_PTS.td per takedown inflicted
  const BROKEN_PTS = { place: [10, 6, 4, 2], td: 3 }, brokenPts = c => (c.out || !c.ending ? 0 : BROKEN_PTS.place[raceOrder(race).filter(o => o.ending).indexOf(c)] || 0) + c.ca.td * BROKEN_PTS.td;
  const alive = () => race.cars.filter(c => !c.out), portion = c => c.out && race.t - c.out > 5; // elimination: cars still racing; a car out for 5 s, which is no longer shown
  let prev = 'race', psel = 0;
  const H = 1 / 120, INS = []; // INS: each human's input for stepRace, rewritten at each step
  let diff = clamp(+pref('vpr7.diff', 1) | 0, 0, DIFF.length - 1); // race mode difficulty (DIFF of sim.js)
  // time trial medals: the launched lap of the autopilot serves as reference; M.med = [bronze, silver, gold] as multiples of that time
  const REFT = lapRef(T, H), REF = REFT.t; // (it starts with a full nitro gauge, which it spends on straights: what a good lap gains from it; its trace is used for the bronze and silver ghosts)
  const MED = M.med || [1.1, 1.03, 0.97], MEDN = ['BRONZE', 'ARGENT', 'OR'], MEDC = ['#c87a3a', '#c8ccd4', '#ffd23a'];
  // the game session (start, end of race, records, medals, ghost, tournaments): session.js; this file draws it and plays it
  const tourKey = k => window.__trial && /coupes|trophees/.test(k) ? k + '.opt' : k; // once a map has been changed by ?opt= in this page, the cups and their trophies are kept apart too
  const ses = freshSession({ T, mapDef: M, temp: window.__tours || (window.__tours = {}), store, prefs: { get: (k, d) => pref(tourKey(k), d), set: (k, v) => setPref(tourKey(k), v) }, auto: AUTO, challenge: CHALLENGE_DEF, ref: REFT, med: MED }), medal = ses.medal;
  // time-trial ghost, chosen by the game: the first medal not yet won, otherwise the record (or the challenge, came in by a link). ghostIdx = index in GHOSTS
  // Bronze and silver: the reference lap's trace slowed to the medal's ratio. Gold: the map's trace in gold-laps.js (a lap with slides and nitro, which the autopilot cannot do), scaled to the gold threshold time.
  // Beating a medal's ghost therefore means winning that medal: the ghost then moves on to the next one (after gold: the record).
  const GHOSTS = ['NON', 'RECORD', ...MEDN, ...(CHALLENGE_DEF ? ['DÉFI'] : [])], GHOSTC = ['#000000', '#00f0ff', ...MEDC, '#ff4fd8']; // (came in by a challenge link: one more choice, the sender's ghost, in pink)
  const labelF = (f = ses.ghostIdx) => GHOSTS[f] + (f === 5 ? ' ' + fmt(CHALLENGE_DEF.t) : f > 1 ? ' ' + fmt(REF * MED[f - 2]) : f && ses.best ? ' ' + fmt(ses.best) : '');
  // challenge link of the last completed lap on this map (L key, or pause menu): copied to the clipboard; if the browser refuses, shown in a box to copy it from
  function linkChallenge() {
    if (M.trial) return; // a lap on a map changed by ?opt= means nothing on the real one
    const lastIdx = ses.lastIdx; if (!lastIdx) { padSaid("BOUCLE D'ABORD UN TOUR EN CONTRE-LA-MONTRE"); return; }
    const url = location.origin + location.pathname + '#defi=' + challengeCode(M.id, lastIdx.t, lastIdx.trace), says = () => padSaid('LIEN DE DÉFI COPIÉ : ' + fmt(lastIdx.t)), watch = () => prompt(tr('LIEN DE DÉFI À COPIER :'), url);
    try { navigator.clipboard.writeText(url).then(says, watch); } catch (e) { watch(); }
  }
  // Glisse mode: the score only counts if both laps are completed in less than GLT (two laps at bronze time, plus 30%); record and medals per map
  // GLM = [bronze, silver, gold] in points, set by hand per map from the Glisse test driver in test-maps.js over two laps (its score is roughly the bronze). Map without a line here: 8, 16 and 28 points per meter of lap
  const GLT = ses.GLT, GLM = { ville: [20000, 40000, 70000], touge: [20000, 40000, 70000], wangan: [50000, 90000, 140000], paris: [15000, 30000, 55000], canal: [150000, 250000, 350000], stade: [18000, 36000, 60000], givre: [40000, 75000, 120000], terre: [75000, 135000, 200000] }[M.id] || [8, 16, 28].map(k => Math.round(k * T.len / 1000) * 1000);
  const medG = s => GLM.filter(k => s >= k).length;
  // A cup (mode 'tourAll'): the maps of CUPS[mcup] in order. Points, grid, save and trophy: the session (tn, tnOu, enclosed, trophy)
  let mcup = 0, freeLaps = 0, rivals2 = true; // of a free race: laps (0: those the map asks for), and rivals or not in split screen (alone, a race without rivals is the time trial)
  const rules = () => { mcup = Math.max(0, CUPS.findIndex(c => c.id === pref('vpr10.coupe', ''))); freeLaps = clamp(+pref('vpr10.tours', 0) | 0, 0, 5); rivals2 = pref('vpr10.ia2', 'o') === 'o'; };
  const cupTour = i => ({ key: CUPS[i].id + '.' + diff + (two() ? '.' + VIEWS.length : ''), n: CUPS[i].maps.length, saved: !two() }), tour = () => mode === 'tourAll' ? cupTour(mcup) : null;
  const roundMap = () => mode === 'tourAll' ? CUPS[mcup].maps[ses.tnOu(tour()).handle] : null; // the map of the cup's next race
  const freeRace = () => mode === 'raceCase' && !online(), rivals = () => VIEWS.length < 4 && (!two() || mode === 'tourAll' || rivals2);
  rules();
  const summary = vu => { const c = vu.car, l = vu.lap0, b = [c.nDrift - l[0], c.nBoost - l[1], c.nWall - l[2]]; vu.lap0 = [c.nDrift, c.nBoost, c.nWall]; return b; }; // slides, nitro boosts and walls of the lap completed by this view's player

  function start(go) { // go: start of an online race, decided by the host
    wakeSound(); home = false;
    if (online()) { mode = 'raceCase'; if (!go) { if (!guest() && !NET.go((outTarget || HOME).id, diff)) padSaid("EN ATTENTE D'UN AUTRE JOUEUR"); return; } if (!NET.racing) { if (guest()) waiting(); return; } } // online: Race only; the host starts for everyone, and comes back here with go like the others
    if (two() && !AUTO && !PLACES.every(p => p && branch(p))) { enrolled(); return; } // with two players, only the two taken seats start; they are kept: a rematch asks nothing again
    if (state === 'title' && !AUTO && !ST && !GAME_LOADER.raceLoading) {
      preparingRace = true; const selected = outTarget || HOME;
      GAME_LOADER.beginRace(selected).then(() => {
        if (online() && selected !== (outTarget || HOME)) return; // the host has launched another map since
        if (selected !== M) { if (online()) netgo(); else { outTarget = selected; sessionStorage.setItem('vpr.go', 2); changeMap(); } }
        else { outTarget = null; preparingRace = false; start(go); GAME_LOADER.hide(); }
      }); return;
    }
    ses.enclosed();
    const next = roundMap(); if (next && next !== M) { // the round is run on another map: we go there without reloading, and the race starts on arrival (vpr.go)
      if (!outTarget) { outTarget = next; try { sessionStorage.setItem('vpr.go', 1); } catch (e) { } if (AUTO || ST) changeMap(); else { preparingRace = true; GAME_LOADER.beginRace(outTarget).then(changeMap); } } return; } // (behind the loading screen, as from the menu: built behind the standings, the map froze them for seconds; tnEnd stays in place while the map arrives: a second press of Enter does not recount the round)
    const nj = online() ? NET.n : VIEWS.length; // with two players: two humans at the top of the list and the two fastest rivals, always four cars
    race = ses.start({ mode, diff: online() ? clamp(NET.diff, 0, DIFF.length - 1) : diff, nj, ia: isRaceMode(), duel: duel(), tour: tour(), alone: two() && !rivals(), lapCount: freeRace() && !M.sprint ? freeLaps : 0 }); // (a road from A to B is run once)
    fsel = 0;
    cup = false; if (race) race.cars.forEach(c => { c.rl = c.rlT = c.bl = 0; }); // its laps: last lap counted, its time, best lap (see frame)
    if (online()) NET.ready(race); // this player's car first in race.cars, like a player 1; back in a race under way, the laps already timed
    if (race) race.cars.forEach((c, i) => { c.k = i < nj ? (i ? 2 + i : -1) : i - nj; }); // rank of each car in OPP and opps: player 2 takes the last model, the rivals the first ones
    const onlyMap = race ? null : newCar(T); VIEWS.forEach((vu, i) => { follows(vu, race ? race.cars[i] : onlyMap); vu.gear = vu.rev = 0; vu.splitMsg = null; }); VIEWS[0].self.manual = manual1(); // (outside a race, a mode without rivals started with two players: both views follow the single car)
    state = 'count'; count = 3; shown = 0; tTraffic = 0; acc = 0; dmgReset(); SOUND.drawStation(); touchPause(); // (turned to portrait while loading)
    spike = null; spikeT = 0; said.clear(); if (race && isRaceMode() && VIEWS.length === 1 && !demo && !online()) { const r = race.cars.filter(c => c.k >= 0 && c.k < 3); peakAt(r[Math.random() * r.length | 0], 'grid'); }
  }
  // Demo mode: on the title screen (home or main menu, solo), DEMO_WAITING seconds without touching anything, the autopilot runs a Race, map after map.
  // Nothing is saved (a Race writes nothing) and the mode chosen in the menu does not change stepSec. A key, a button or a click returns to the screen we came from, on the map we came from.
  // demo = { de: origin map, a: came from the home screen, mode, diff: those of the menu, t: time spent on this map }; from one map to the next it goes through sessionStorage (vpr.demo), the return through vpr.demoEnd.
  const DEMO_WAITING = 25, DEMO_DUR = 50;
  let demo = null, inactive = 0, demoExit = 0;
  const demoPossible = () => false; // Idle menus never build another circuit: input latency has a 500 ms budget.
  function demoLaunch(d) { demo = { ...(d || { de: M.id, a: home, mode, diff }), t: 0 }; mode = 'raceCase'; diff = 1; start(); }
  function demoNext() { outTarget = MAPS[(MAPS.indexOf(M) + 1) % MAPS.length]; try { sessionStorage.setItem('vpr.demo', JSON.stringify(demo)); } catch (e) { } changeMap(); }
  function demoEnd() {
    const d = demo; demo = null; inactive = 0; demoExit = performance.now(); mode = d.mode; diff = d.diff; toMenu();
    if (d.de !== M.id && (outTarget = MAPS.find(m => m.id === d.de))) { try { sessionStorage.setItem('vpr.demoFin', d.a ? 'a' : 'm'); } catch (e) { } changeMap(); }
    else if (d.a) home = true;
  }
  // pause menu: [line, action]. The gearbox: one line per player, except those whose device has no gear buttons (the arrow keyboard, the touch screen)
  let touchPaused = false; // touch in use when the pause opened (touchFrame): the lines do not move under the first finger, nor at the first key
  const pauseItems = () => [['REPRENDRE', () => { state = prev; }], ['RECOMMENCER', start], ['TRAJECTOIRE : ' + (ideal ? 'OUI' : 'NON'), () => { ideal = !ideal; setPref('vpr.trajectoire', ideal ? 'o' : 'n'); }],
    ...(two() ? VIEWS.filter(vu => vu.periph !== 'keyboardRight').map(vu => ['BOÎTE J' + (vu.n + 1) + ' : ' + ((vu.n ? vu.self.manual : manual) ? 'MANUELLE' : 'AUTO'), () => boxMesh(vu.periph, 0)]) : touchPaused ? [] : [['BOÎTE : ' + (manual ? 'MANUELLE' : 'AUTO'), () => boxMesh('', 0)]]),
    ['RADIO : ' + labelRadio(), zap], ['QUITTER', () => toMenu()]]; // QUITTER: back to the maps
  function toMenu(keepsRace) { if (!keepsRace && NET.role === 'hostRole') NET.stop(); if (guest()) waiting(); ses.toMenu(); state = 'title'; ins = false; race = null; tTraffic = 0; const c = newCar(T); for (const vu of VIEWS) follows(vu, c); mgo = ''; }
  // touch: where a finger drives (null: it taps, as in the menus). Nothing accelerates in portrait, where the page asks to turn the screen
  const touchZones = () => two() || AUTO || demo || leaving >= 0 || ses.raceEnd || (state !== 'race' && state !== 'count') || innerHeight > innerWidth ? null : VIEWS[0].finished ? TZP : TZ;
  // the throttle being automatic, the race would go on alone in portrait or as soon as the page is shown again: it pauses (online there is no pause)
  const touchPause = () => { if (PER.touch && !two() && !online() && !ses.raceEnd && (state === 'race' || state === 'count') && (document.hidden || innerHeight > innerWidth)) { prev = state; state = 'pause'; psel = 0; } };
  document.addEventListener('visibilitychange', () => { if (active) touchPause(); }, { signal: halt.signal });
  // start of each frame. The pause is asked here, not on resize: the first touch can come when the screen is already in portrait
  const touchFrame = () => { if (state !== 'pause') touchPaused = PER.touch; ROTATE.hidden = !(PER.touch && innerHeight > innerWidth); touchPause(); };
  let outTarget = null, aimT = 0, preparingRace = false; // selection is independent of the constructed scene
  function changeMap() {
    if (outTarget === M) { outTarget = null; window.__wanted = M.id; GAME_LOADER.reveal(); return; }
    const c = outTarget; window.__wanted = c.id; // the last requested one: a build finished in the meantime for another map is not shown
    const preview = GAME_LOADER.keepPreview(), assets = GAME_LOADER.mapScripts(c);
    Promise.all([preview, assets]).then(() => window.__wanted === c.id ? built(c) : null).then(api => {
      if (!api) return;
      if (window.__wanted !== c.id || window.__g === api) return;
      setPref('vpr.carte', c.id); try { sessionStorage.setItem('vpr.menu', 1); } catch (e) { } address(c);
      SOUND.mapDef(c); api.resumes(); GAME_LOADER.reveal(); if (GAME_LOADER.raceLoading) { GAME_LOADER.progress(1, 'PRÊT À ROULER', 3); GAME_LOADER.hide(); }
    }).catch(e => { if (window.__wanted === c.id) { preparingRace = false; outTarget = null; padSaid('CHARGEMENT IMPOSSIBLE'); if (online()) quitsLounge(); GAME_LOADER.reveal(); if (GAME_LOADER.raceLoading) GAME_LOADER.hide(true); } console.error(e); });
  }
  // gearbox and gears, assigned to a device (d: +1, -1, 0 = manual / automatic toggle, from the pause menu): they go to the car of the view registered under this device, otherwise to player 1's
  // (in solo, any device drives the single car). Player 1's choice is the kept preference (manual); player 2's lives only on its car, automatic at each start.
  const manual1 = () => manual && !(two() ? PLACES[0] === 'keyboardRight' : PER.touch); // player 1's gearbox: the arrow keyboard and the touch screen have no gear keys, they drive in automatic (the preference itself stays)
  const boxMesh = (id, d) => {
    const vu = VIEWS.find(v => v.periph === id) || (two() ? null : VIEWS[0]); if (!vu || vu.spec) return; // with two players: a device without a seat touches nothing, an eliminated player neither (its view follows another car)
    const c = vu.car, m = vu.n ? c.manual : manual;
    if (d) { if (m) c.gear = clamp(c.gear + d, 0, CARD.ratios.length - 1); return; }
    c.manual = !m; if (!vu.n) { manual = !m; setPref('vpr.boite', manual ? 'm' : 'a'); }
  };
  const onKey = e => { // keyboard: e.code = physical position (KeyW/KeyA are Z/Q on an AZERTY keyboard)
    PER.keyboard(e); wakeSound(); // the audio context can only start after a gesture
    if (/^Arrow|Space|Slash/.test(e.code)) e.preventDefault(); // Slash : recherche rapide de Firefox
    if (e.repeat) return;
    if (e.isTrusted && e.code === 'KeyJ') PER.hidRequest(); // before everything else: also works from the home screen
    else if (e.isTrusted && home && !aMenu) PER.hidAuto();
    command(e);
  };
  const command = e => { // a menu command, from a keyboard key or a gamepad (poll: { code, key, periph })
    if (preparingRace) return;
    wakeSound(); inactive = 0; if (demo) { if (!outTarget) demoEnd(); return; }
    if (home) { homeAct(/^(ArrowUp|ArrowDown|KeyW|KeyS)$/.test(e.code) ? 'v' : /^(ArrowLeft|ArrowRight|KeyA|KeyD)$/.test(e.code) ? 'h' : e.code === 'Enter' || e.code === 'Space' ? 'ok' : ''); return; }
    if (leaving >= 0) { if (/^(ArrowUp|ArrowDown|KeyW|KeyS)$/.test(e.code)) leaving = 1 - leaving; else if (e.code === 'Enter') answers(leaving); else if (e.code === 'Escape') answers(0); return; } // (not Space: it is the handbrake of the race behind)
    if (choice) { choiceAct(e.code, e.key); return; }
    const key = (e.key || '').toLowerCase(); // actually typed letter, for commands named by a letter (the driving, itself, stays on physical positions)
    if (ins) { // sign-up: seats are taken by presses (see inscription); here the keyboard only: Esc frees the last seat held by a keyboard, or closes the screen; Enter goes when both seats are taken
      if (e.periph) return; const n = Math.max(PLACES.indexOf('keyboardLeft'), PLACES.indexOf('keyboardRight'));
      if (e.code === 'Escape') { if (n < 0) { ins = false; if (state !== 'title') toMenu(); } else PLACES[n] = VIEWS[n].periph = ''; }
      else if (e.code === 'Enter' && PLACES.every(p => p)) enrolledEnd();
      return;
    }
    if (state === 'pause') { const np = pauseItems().length;
      if (e.code === 'Escape' || key === 'p') state = prev;
      else if (e.code === 'ArrowUp' || e.code === 'KeyW') psel = (psel + np - 1) % np;
      else if (e.code === 'ArrowDown' || e.code === 'KeyS') psel = (psel + 1) % np;
      else if (e.code === 'Enter' || e.code === 'Space') pauseItems()[psel][1]();
      return;
    }
    if (e.periph === 'touch' && online() && !guest() && performance.now() - quitT > 3000) { quitT = performance.now(); padSaid('TOUCHE ENCORE POUR QUITTER'); return; } // a thumb astray must not close the race for everyone
    if (e.code === 'Escape' && online() && state !== 'title') { if (guest()) asksLeave(); else toMenu(); return; } // online, no pause: the guest leaves the lobby, the host goes back to the menu (the guests wait)
    if (endUI()) { // the finish screens: Enter only counts 1.5 s after the finish (a race is not left by crossing the line)
      const L = endItems(); if (/^(Arrow(Up|Down|Left|Right)|Key[WASD])$/.test(e.code)) fsel = (fsel + 1) % L.length; else if (e.code === 'Enter' || e.code === 'Space') { if (!guest()) endOk(L[fsel][1]); } else if (e.code === 'Escape') { const leave = L[ses.tnEnd ? L.length - 1 : 0][1]; if (ses.tnEnd && ses.tnEnd.finished) endOk(leave); else leave(); } /* (a double Esc must not skip the trophy) */ else if (key === 'r' && !two() && !ses.tnEnd) start();
      return;
    }
    if ((e.code === 'Escape' || key === 'p') && (state === 'race' || state === 'count')) { prev = state; state = 'pause'; psel = 0; return; }
    if (state === 'title') { // the map menu: wheel, mode, settings (see mapsAct)
      const a = /^(ArrowUp|KeyW)$/.test(e.code) ? 'up' : /^(ArrowDown|KeyS)$/.test(e.code) ? 'down' : /^(ArrowLeft|KeyA)$/.test(e.code) ? 'left' : /^(ArrowRight|KeyD)$/.test(e.code) ? 'right' : e.code === 'Enter' || e.code === 'Space' ? 'ok' : e.code === 'Escape' ? 'back' : '';
      if (key === 'i' && two()) enrolled(); else if (a) mapsAct(a);
      return;
    }
    if (key === 'r' && !two()) start(); // with two players, R does not restart: the key next to the gear + of player 1 (E); RECOMMENCER is in the pause menu
    const clv = two() ? 'keyboardLeft' : 'keyboard'; // with two players, the gearbox keys are those of the left keyboard
    if (key === 'g' && (!two() || VIEWS.some(vu => vu.periph === (e.periph || clv) && !vu.spec))) SOUND.horn();
    if (e.code === 'KeyE' || e.code === 'KeyQ') boxMesh(e.periph || clv, e.code === 'KeyE' ? 1 : -1); // physically A / E around Z on AZERTY
    if (key === 'l' && mode === 'solo') linkChallenge();
    if (key === 'c') zap();
    if (key === 'm') SOUND.toggleMusic();
  };
  addEventListener('keydown', onKey);
  let ins = false, cup = false, fsel = 0, tEnd = 0, quitT = -1e9;
  const PER = Peripherals({ nav: navigator, win: window, signal: halt.signal, places: window.__places || (window.__places = ['', '']), glass: window.__glass || (window.__glass = { on: matchMedia('(pointer: coarse)').matches }), says: s => padSaid(s) }), PLACES = PER.places, keys = PER.keys, branch = PER.branch; // PLACES, and whether the touch screen is in use: kept on window, they survive the map change, like the renderer
  const padNote = document.body.appendChild(document.createElement('div')); padNote.setAttribute('role', 'status');
  padNote.style.cssText = 'position:fixed;top:12px;left:50%;transform:translateX(-50%);padding:8px 12px;background:#221111;color:#ffeecc;font:12px "Redline Arcade",monospace;border:2px solid;border-color:#887755 #110000 #110000 #887755;box-shadow:inset 4px 0 #ee2200;pointer-events:none;display:none;z-index:9';
  let padNoteT = 0; const padSaid = s => { padNote.textContent = tr(s); padNote.style.display = ''; clearTimeout(padNoteT); padNoteT = setTimeout(() => { padNote.style.display = 'none'; }, 3000); };
  // Split screen. PLACES[i] = device of player i + 1, kept for the session (on window: it survives the map change, like the renderer) and copied into vu.periph.
  // ins: the sign-up screen is open, over the menu (before a start) or over a race paused (a registered device has disappeared). It is drawn by menu-ui.js.
  // Each device that presses takes the first free seat; + on a gamepad frees its seat (no seat: closes the screen); both seats taken, B or Enter starts, or hands control back to the pause menu.
  const labelP = id => id === 'keyboardLeft' ? 'CLAVIER ZQSD' : id === 'keyboardRight' ? 'CLAVIER FLÈCHES' : (id[0] === 'j' ? 'JOY-CON ' : 'MANETTE ') + (+id.replace(/\D/g, '') + 1);
  const enrolled = () => { ins = true; PER.forgets(); if (state !== 'title' && state !== 'pause') { prev = state; state = 'pause'; psel = 0; } }; // (the presses in the frame that opens the screen do not take a seat)
  const enrolledEnd = () => { ins = false; if (state === 'title') start(); };
  function inscription() {
    const r = PER.enroll(); if (r === 'closes') { ins = false; if (state !== 'title') toMenu(); } else if (r === 'part') enrolledEnd(); else VIEWS.forEach((vu, i) => { vu.periph = PLACES[i]; });
  }
  // With two players, outside sign-up: a registered device that is gone during a race pauses it and reopens sign-up for its seat.
  function gamepads2() {
    if (state !== 'title' && !AUTO && !ins) VIEWS.forEach((vu, i) => { if (!branch(vu.periph)) { PLACES[i] = vu.periph = ''; enrolled(); padSaid('PÉRIPHÉRIQUE DÉCONNECTÉ : JOUEUR ' + (i + 1)); } });
  }

  // ---------- pixel HUD (2D canvas at the game's resolution) ----------
  const PS = '"Redline Arcade", monospace', JP = 'DotGothic16, sans-serif', HU = TH.hud, Y = HU.y, C = HU.c, RD = HU.r; // map's colours and interface style
  document.fonts.load('8px ' + PS); document.fonts.load('16px ' + JP, 'スピード');
  const castiron = f => { if (hg.f_ !== f) { hg.font = f; hg.f_ = f; } }; // setting the font for each text cost as much as writing it; the last one set is noted on the context (one per view)
  // pixel text; split = red/cyan offset, glitch-style
  function txt(s, x, y, size, col, align = 'left', split = 0, font = PS, max = 1e4) { // max: width the text is squeezed into rather than overflow its panel
    s = tr(s); castiron(size + 'px ' + font); hg.textAlign = align; hg.textBaseline = 'top'; x = Math.round(x);
    if (split && HU.split) { hg.fillStyle = RD; hg.fillText(s, x - split, y, max); hg.fillStyle = C; hg.fillText(s, x + split, y, max); }
    hg.fillStyle = col; hg.fillText(s, x, y, max);
  }
  const rackFrame = (c, x, y, w, h) => { R(hg, c, x, y, w, 1); R(hg, c, x, y + h - 1, w, 1); R(hg, c, x, y, 1, h); R(hg, c, x + w - 1, y, 1, h); };
  const KIT = HUDKIT.make(HU, { calm: () => calm.matches, red: CARD.red }); // the pieces of this map alone (hud.js)
  const local = (s, x, y) => KIT.label(hg, s, x, y + 5) || txt(s, x, y, 16, C, 'right', 0, JP); // the label in the language of the place
  const panel = (x, y, w, h) => { // one panel style per map
    if (KIT.panel) return KIT.panel(hg, x, y, w, h);
    R(hg, HU.backdrop, x, y, w, h);
    if (HU.style === 'cyber') { R(hg, Y, x, y, 2, h); R(hg, Y, x, y, w, 1); R(hg, C, x + w - 8, y + h - 1, 8, 1); } // barres jaunes, coin cyan
    else if (HU.style === 'plate') { rackFrame('#2a7a4a', x, y, w, h); rackFrame('#2a7a4a', x + 1, y + 1, w - 2, h - 2); corners(x, y, w, h); } // enamelled street plate: blue, green frame, rounded corners
    else if (HU.style === 'panelBoard') { for (let j = 1; j < h; j += 2) R(hg, 'rgba(255,255,255,.05)', x, y + j, w, 1); rackFrame(C, x, y, w, h); } // tableau d'affichage de stade : trame de lignes, cadre
    else if (HU.style === 'rally') { for (let i = 0; i < w; i += 8) R(hg, (i >> 3) % 2 ? '#16161c' : C, x + i, y, Math.min(8, w - i), 3); R(hg, C, x, y + h - 1, w, 1); } // roadworks band on top, like on the special-stage signs
  };
  const corners = (x, y, w, h) => { for (const [a, b] of [[0, 0], [1, 0], [0, 1]]) for (const [u, v] of [[x + a, y + b], [x + w - 1 - a, y + b], [x + a, y + h - 1 - b], [x + w - 1 - a, y + h - 1 - b]]) hg.clearRect(u, v, 1, 1); }; // rounded corners: three pixels removed from each corner
  const tag = (s, cx, y, bg) => { castiron('8px ' + PS); const w = hg.measureText(tr(s)).width + 12; R(hg, bg, Math.round(cx - w / 2), y, w, 14); txt(s, cx, y + 4, 8, '#08080c', 'center'); };
  const EQN = 20, EQR = 10, fft = new Uint8Array(32);
  // minimap: track drawn only once in an offscreen canvas (world x to the right, z downward = top view, not flipped)
  const MM = (() => {
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; const S = REAL && !M.spin /* a ring is drawn as its plan, a loop */ ? REAL.map(q => ({ x: q.p[0], z: q.p[2] })) : T.S; for (const s of S) { x0 = Math.min(x0, s.x); x1 = Math.max(x1, s.x); z0 = Math.min(z0, s.z); z1 = Math.max(z1, s.z); }
    const w = 84, h = 56, k = Math.min((w - 4) / (x1 - x0), (h - 4) / (z1 - z0)), c = document.createElement('canvas'), g = c.getContext('2d');
    const kx = Math.min((w - 4) / (x1 - x0), k * 2.5), kz = Math.min((h - 4) / (z1 - z0), k * 2.5); // a very elongated track (canal) is stretched up to 2.5 times on its short axis, otherwise it fits in a few pixels
    c.width = w; c.height = h;
    const px = x => Math.round((w - (x1 - x0) * kx) / 2 + (x - x0) * kx), pz = z => Math.round((h - (z1 - z0) * kz) / 2 + (z - z0) * kz);
    for (const s of S) R(g, '#e8e8e4', px(s.x), pz(s.z), 1, 1);
    R(g, RD, px(S[0].x) - 2, pz(S[0].z) - 2, 5, 5); // start line
    return { c, px, pz };
  })();
  // ---------- menus: menu-ui.js draws them from a model of the screen; the state and the actions stay here ----------
  // Front page (language), number of players (Solo / Split screen / Online), then the steps of path(): Grand Prix or free race, its rules, the cup, the map. Then online lobby, sign-up, pause, finish
  // (another map in the same mode, or the main menu; in a cup: the round, then the trophy after the last one).
  window.__menuTr = tr; const UI = window.__menuUI || (window.__menuUI = MenuUI()); // one canvas for all maps, the text in this map's language
  const ONLINE_V = MAPS[Math.random() * MAPS.length | 0].id; // the online tile shows a random map
  let mstep = 'kind', mrow = 0, mrace = -1, mgo = '', uiScreen = ''; // mrace: the race picked among those of the cup shown, -1 while they follow one another
  // mgo: the step the menu opens on, otherwise landing()
  const KINDS = ['gp', 'free'], FREE = ['raceCase', 'broken', 'elim', 'glisse'], kindOf = m => m === 'tourAll' ? 'gp' : 'free';
  const MODE_UI = { gp: ['GRAND PRIX', "LES CINQ COURSES D'UNE COUPE, AUX POINTS", 'UN TROPHÉE PAR COUPE ET PAR DIFFICULTÉ'], free: ['COURSE LIBRE', 'TA CARTE, TES RÉGLAGES', 'AVEC OU SANS IA : COURSE, CASSE, ÉLIMINATION OU GLISSE'],
    solo: ['CONTRE-LA-MONTRE', 'TOURS LANCÉS CONTRE TON FANTÔME', 'FANTÔMES BRONZE, ARGENT, OR'], glisse: ['GLISSE', 'DEUX TOURS, CHAQUE DÉRAPAGE PAYE', 'LES MURS CASSENT LA SÉRIE'],
    raceCase: ['COURSE', 'LE PREMIER À LA LIGNE GAGNE', 'DÉPART ARRÊTÉ'], broken: ['CASSE', 'LES DÉGÂTS COMPTENT', 'POINTS : PLACE + TAKEDOWNS'], elim: ['ÉLIMINATION', 'LE DERNIER SORT À CHAQUE PASSAGE', 'QUATRE TOURS'] };
  const modeUI = m => { const [name, a, b] = MODE_UI[m], n = VIEWS.length; return { key: { gp: 'tourAll', free: 'raceCase' }[m] || m, name: m === 'glisse' && two() ? 'GLISSE EN DUEL' : name,
    lines: [a, two() && m !== 'glisse' && m !== 'free' ? m !== 'gp' && !rivals() ? n + ' JOUEURS, SANS IA' : ['2 JOUEURS ET 2 RIVAUX', '3 JOUEURS ET 1 RIVAL', '4 JOUEURS, SANS IA'][n - 2] : b] }; };
  const modeTo = m => { mode = m; setPref(cacheKey('mode'), JSON.stringify(m)); if (m !== 'tourAll') setPref(cacheKey('free'), m); }; // free: the event a free race comes back to after a cup
  const recordOf = id => { let b = 0; try { b = JSON.parse(localStorage.getItem(preOf(MAPS.find(c => c.id === id) || { id }) + 'best')) || 0; } catch (e) { } return b ? fmt(b) : '--'; };
  // the rules: [shown, label, value, change by d]
  const optRows = () => [[two(), 'JOUEURS', () => '' + VIEWS.length, d => { players(2 + (VIEWS.length - 2 + d + 3) % 3); setPref('vpr7.joueurs', VIEWS.length); setPref('vpr7.ecran', VIEWS.length); }], // split screen only: 2, 3 or 4, kept in the preferences
    [mode !== 'tourAll' && !online(), 'ÉPREUVE', () => MODE_UI[mode === 'solo' ? 'raceCase' : mode][0], d => modeTo(FREE[(FREE.indexOf(mode === 'solo' ? 'raceCase' : mode) + d + FREE.length) % FREE.length])],
    [!online() && (two() ? VIEWS.length < 4 && isRaceMode() && mode !== 'tourAll' : mode === 'solo' || mode === 'raceCase'), 'IA', () => mode !== 'solo' && rivals() ? 'OUI' : 'NON', () => { if (two()) { rivals2 = !rivals2; setPref('vpr10.ia2', rivals2 ? 'o' : 'n'); } else modeTo(mode === 'solo' ? 'raceCase' : 'solo'); }],
    [isRaceMode() && rivals(), 'DIFFICULTÉ', () => DIFF[diff].label, d => { diff = (diff + d + DIFF.length) % DIFF.length; setPref(cacheKey('diff'), diff); }],
    [freeRace(), 'TOURS', () => freeLaps ? '' + freeLaps : 'AUTO', d => { freeLaps = (freeLaps + d + 6) % 6; setPref('vpr10.tours', freeLaps); }]].filter(r => r[0]);
  // the steps of the menu for the mode chosen; the last one starts the race
  const path = () => online() ? ['opts', 'cup', 'pick'] : mode === 'tourAll' ? ['kind', 'opts', 'cup'] : ['kind', 'opts', 'cup', 'pick'];
  const landing = () => mode === 'tourAll' && !online() ? 'cup' : 'pick'; // after a race
  const cupMaps = () => CUPS.some(c => c.maps.includes(HOME)) ? CUPS[mcup].maps : [M, ...CUPS[mcup].maps]; // M first: a draft (DRAFTS of maps.js) in no cup, listed only while it is open
  const target = () => outTarget || HOME, cupOf = () => { const i = CUPS.findIndex(c => c.maps.includes(target())); if (i >= 0) mcup = i; };
  const pickTo = i => { const L = cupMaps(); mrow = (i + L.length) % L.length; outTarget = L[mrow]; window.__wanted = outTarget.id; setPref('vpr.carte', outTarget.id); }; // the card changes at once; building belongs to START
  const stepTo = s => { mstep = s; mrace = -1;
    if (s === 'kind') mrow = pref(cacheKey('mode'), '') || CHALLENGE_DEF ? KINDS.indexOf(kindOf(mode)) : 0;
    else if (s === 'opts') mrow = optRows().length; // on the button: pressing Enter over and over leads to a race
    else if (s === 'cup') mrow = mcup; else pickTo(Math.max(0, cupMaps().indexOf(target()))); };
  const menuEnter = () => { const s = mgo || landing(); mgo = ''; if (mode !== 'tourAll') cupOf(); stepTo(s); };
  const uiGo = () => { if (!online()) modeTo(mode); const c = roundMap(); if (c) outTarget = c; if (outTarget === M) outTarget = null; start(); };
  function mapsAct(a) {
    if (uiScreen !== 'maps') { menuEnter(); uiScreen = 'maps'; } // a press before the first drawn frame must not act on the previous visit's row
    const R = mstep === 'opts' ? optRows() : null, n = mstep === 'kind' ? KINDS.length : R ? R.length + 1 : mstep === 'cup' ? CUPS.length : cupMaps().length;
    if (a === 'up' || a === 'down') { const i = (mrow + (a === 'up' ? n - 1 : 1)) % n; if (mstep === 'pick') pickTo(i); else { mrow = i; mrace = -1; } }
    else if (/left|right/.test(a) && !R) { const d = a === 'left' ? -1 : 1; if (mstep === 'pick') pickTo(mrow + d); else if (mstep === 'cup') { const l = CUPS[mrow].maps.length; mrace = (UI.race + d + l) % l; } }
    else if (a === 'back') { const s = path()[path().indexOf(mstep) - 1]; if (s) stepTo(s); else { choice = true; csel = two() ? 1 : 0; if (online()) { csel = 2; enl = { sel: 0, typing: '' }; } } }
    else if (a === 'ok') { SOUND.beep(660);
      if (mstep === 'kind') { if (KINDS[mrow] === 'gp') { modeTo('tourAll'); rules(); } else { const m = pref(cacheKey('free'), ''); if (mode === 'tourAll') modeTo(FREE.includes(m) || m === 'solo' && !two() ? m : 'raceCase'); else modeTo(mode); cupOf(); } } // (a cup and a free race each have their own place in the cups)
      else if (mstep === 'cup') { mcup = mrow; if (mode === 'tourAll') setPref('vpr10.coupe', CUPS[mcup].id); else if (mrace >= 0) outTarget = CUPS[mcup].maps[mrace]; } // the list of maps opens on the race picked
      const s = path()[path().indexOf(mstep) + 1]; if (s) stepTo(s); else uiGo(); }
    else if (R && mrow < R.length) { const l = R[mrow][1]; R[mrow][3](a === 'left' ? -1 : 1); mrow = Math.max(0, optRows().findIndex(r => r[1] === l)); }
  }
  const endUI = () => ses.raceEnd && state === 'race' && !demo && !AUTO; // a finish screen is up (menu-ui.js draws them all). cup: the tournament is over and its trophy is shown
  const mainMenu = () => { toMenu(); choice = true; csel = two() ? 1 : 0; };
  const showCup = () => { cup = true; fsel = 0; tEnd = performance.now(); SOUND.stinger(ses.tnEnd.tier <= 3); };
  const endItems = () => cup ? [['CONTINUER', () => toMenu()]] : ses.tnEnd ? ses.tnEnd.finished ? [[ses.tnEnd.tier > 3 ? 'CLASSEMENT FINAL' : 'REMISE DU TROPHÉE', showCup]] : [['COURSE SUIVANTE', () => start()], ['QUITTER', () => toMenu()]] // (its progress is kept)
   
    : guest() ? [['QUITTER LE SALON', asksLeave]] : online() ? [['REJOUER', () => start()], ['CARTES', () => toMenu()]] : [['NOUVELLE CARTE', () => toMenu()], ['MENU PRINCIPAL', mainMenu]];
  const hostPicks = () => "L'HÔTE CHOISIT LA CARTE ET LANCE" + (PER.touch ? '' : '   ÉCHAP : QUITTER LE SALON'); // a guest's rows are never on: Enter must not leave the room
  const endOk = act => { if (performance.now() - tEnd > 1500) { SOUND.beep(660); act(); } };
  const uiNow = () => AUTO || ST || preparingRace ? '' : leaving >= 0 ? 'leave' : ins ? 'seats' : state === 'title' ? home ? 'title' : enl ? 'lobby' : choice ? 'main' : 'maps' : state === 'pause' ? 'pause' : endUI() ? cup ? 'trophy' : ses.tnEnd ? 'round' : 'end' : '';
  const uiSel = (cur, i, set, ok) => { if (cur === i) ok(); else set(i); }; // a click picks the row, a second click confirms it
  function uiModel(s) {
    const modeName = mode === 'tourAll' ? CUPS[mcup].label : modeUI(mode).name, ord = n => n + (n === 1 ? 'ER' : 'E');
    if (s === 'title') return { screen: s, lang: language, help: PER.touch ? 'TOUCHE TON DRAPEAU' : '< > LANGUE   ENTRÉE : JOUER', click: i => { const l = i ? 'fr' : 'en'; aMenu = true; if (l === language) homeAct('ok'); else choosesLang(l); } };
    if (s === 'main') return { screen: s, sel: csel, items: [['SOLO', "COURSES CONTRE L'IA, GLISSE, CHRONO", 'GRAND PRIX, OU COURSE LIBRE AVEC OU SANS IA.'], ['ÉCRAN PARTAGÉ', '2 À 4 JOUEURS SUR CET ÉCRAN', 'GRAND PRIX OU COURSE LIBRE. MANETTES, JOY-CON OU LES DEUX MOITIÉS DU CLAVIER.'], ['EN LIGNE', 'COURSE À PLUSIEURS PAR CODE', 'CRÉE UN SALON ET DONNE LE CODE, OU REJOINS UN AMI.']],
      videos: [[HOME.id], ['touge', 'canal', 'givre', 'plage'], [ONLINE_V]], click: i => uiSel(csel, i, j => { csel = j; }, () => choiceAct('Enter')), back: () => choiceAct('Escape'), scroll: d => choiceAct(d > 0 ? 'ArrowDown' : 'ArrowUp') };
    if (s === 'maps') { const R = optRows(), gp = mode === 'tourAll' && !online(), last = path().indexOf(mstep) === path().length - 1;
      const note = online() ? 'SALON ' + NET.code + ' · ' + NET.n + ' JOUEURS' : challengeErr || (CHALLENGE_DEF ? 'DÉFI : ' + fmt(CHALLENGE_DEF.t) + ' À BATTRE' : '');
      const rows = mstep === 'kind' ? KINDS.map(modeUI) : mstep === 'opts' ? R.map(r => [r[1], r[2]()]) : mstep === 'pick' ? cupMaps().map(c => ({ id: c.id, label: c.label, record: recordOf(c.id) }))
        : CUPS.map((c, i) => { const w = gp && cupTour(i), p = w && ses.tn(w), r = w && w.saved ? ses.trophy(w.key) : 0; return { ...c, tier: w && w.saved ? r : null, state: p ? 'MANCHE ' + (p.handle + 1) + '/' + w.n : '' }; });
      return { screen: s, step: mstep, row: mrow, race: mrace, rows, note, map: target().id, kind: online() ? modeUI('raceCase') : modeUI(kindOf(mode)), mode: modeUI(gp ? 'gp' : mode), go: last ? 'DÉMARRER' : 'CHOISIR LA COUPE',
        foot: mstep === 'opts' && freeRace() ? 'TOURS AUTO : CEUX DE CHAQUE CARTE' : two() ? "RIEN N'EST ENREGISTRÉ" : '',
        click: i => { if (mstep === 'opts') { mrow = i; mapsAct(i < R.length ? 'right' : 'ok'); } else if (i > 19) mapsAct(i > 20 ? 'right' : 'left'); else if (i > 9) { if (mrace === i - 10 && !gp) mapsAct('ok'); else mrace = i - 10; } // the pictures of a cup, and the arrows either side of the video; a Grand Prix runs its races in order: they are only looked at
          else uiSel(mrow, i, mstep === 'pick' ? pickTo : j => { mrow = j; mrace = -1; }, () => mapsAct('ok')); },
        back: () => mapsAct('back'), scroll: d => mapsAct(d > 0 ? 'down' : 'up') }; }
    if (s === 'lobby') { const h = NET.role === 'hostRole', key = c => () => loungeAct(c), m = { screen: s, map: (outTarget || HOME).id, back: key('Escape'), scroll: () => loungeAct('ArrowDown') };
      if (h || enl.waiting) { const inside = h || NET.self >= 0 && !NET.lost, acts = h ? ['CHOISIR LA CARTE', 'QUITTER LE SALON'] : ['QUITTER LE SALON'];
        return { ...m, phase: 'room', host: h, code: NET.code, n: inside ? NET.n : 0, max: NET.MAXJ, self: h || !inside ? '' : 'VOUS ÊTES J' + (NET.self + 1), items: acts, sel: h ? +!!enl.leave : -1, // the guest leaves by Esc or a tap: Enter, just pressed for the code, must not close the room
          help: h ? NET.n < 2 ? "EN ATTENTE D'UN AUTRE JOUEUR" : 'DONNE CE CODE AUX AUTRES, PUIS CHOISIS LA CARTE.' : hostPicks(), click: i => { enl.leave = h && i > 0; loungeAct(h ? 'Enter' : 'Escape'); } }; }
      const keys = [...NET.LETTERS, '<', 'OK']; return { ...m, phase: 'pick', sel: enl.sel, typing: enl.typing, keys: PER.touch ? keys : null, items: [['CRÉER UN SALON', 'UN CODE À DONNER AUX AUTRES'], ['REJOINDRE UN SALON', "AVEC LE CODE DE L'HÔTE"]],
        help: enl.err || (enl.sel ? 'TAPE LE CODE, PUIS ENTRÉE' : 'TU REÇOIS UN CODE ET UN LIEN À ENVOYER À TES AMIS.'), click: i => { if (i > 9) { const l = keys[i - 10]; loungeAct(l === '<' ? 'Backspace' : l === 'OK' ? 'Enter' : '', l); } else uiSel(enl.sel, i, j => { enl.sel = j; }, () => loungeAct('Enter')); } }; }
    if (s === 'seats') { const pa = state !== 'title', q = PLACES.length > 2, V = q ? ['HAUT GAUCHE', 'HAUT DROITE', 'BAS GAUCHE', 'BAS DROITE'] : ['VUE DU HAUT', 'VUE DU BAS']; // with 3 or 4: in 2 × 2, like the views
      return { screen: s, paused: pa, sub: pa ? 'PÉRIPHÉRIQUE DÉCONNECTÉ : COURSE EN PAUSE' : 'CHACUN APPUIE SUR SON PÉRIPHÉRIQUE', seats: PLACES.map((p, i) => [V[i], p ? labelP(p) : '', i ? OPP[2 + i][1] : '#ffd23a']),
        help: ['ZQSD OU FLÈCHES : UNE TOUCHE DE SON CÔTÉ', 'MANETTE : UN BOUTON   J : JOY-CON, UN À LA FOIS', 'ÉCHAP / + : LIBÉRER SA PLACE   ENTRÉE / B : PARTIR'], go: PLACES.every(p => p) ? pa ? 'CONTINUER' : 'PARTIR' : '',
        need: q ? 'IL FAUT TOUTES LES PLACES POUR PARTIR' : 'IL FAUT LES DEUX PLACES POUR PARTIR', click: enrolledEnd, back: () => command({ code: 'Escape', key: '' }) }; }
    if (s === 'leave') return { screen: 'pause', title: 'QUITTER LE SALON ?', map: state === 'title' ? target().id : '', sel: leaving, items: ['RESTER', 'QUITTER LE SALON'], sub: 'SALON ' + NET.code, click: answers, back: () => answers(0), scroll: () => { leaving = 1 - leaving; } };
    if (s === 'pause') { const P = pauseItems(); return { screen: s, sel: psel, items: P.map(p => p[0]), sub: M.label + ' · ' + modeName,
      click: i => uiSel(psel, i, j => { psel = j; }, () => P[i][1]()), back: () => { state = prev; }, scroll: d => { psel = (psel + (d > 0 ? 1 : P.length - 1)) % P.length; } }; }
    const me = VIEWS[0].self, ways = endItems(), f = ses.tnEnd, nm = j => j || two() ? pierBuf(race.cars[j])[0] : 'VOUS', human = j => j < race.h, best = 'MEILLEUR TOUR ' + fmt(me.bl), fin = { screen: s, sel: guest() ? -1 : fsel, items: ways.map(w => w[0]), click: i => uiSel(fsel, i, j => { fsel = j; }, () => endOk(ways[i][1])), scroll: () => { fsel = (fsel + 1) % ways.length; } };
    if (s === 'round') { const before = tourAll(f.before).ranking, next = f.finished ? null : roundMap(); // a round closed: the finish and its points, the overall standings, what comes next
      return { ...fin, t: (performance.now() - tEnd) / 1000, title: 'MANCHE ' + (f.handle + 1) + '/' + f.n + (two() ? '' : ' : ' + ord(me.pos)), sub: modeName + ' · ' + M.label,
        finish: raceOrder(race).map(c => { const j = race.cars.indexOf(c); return [nm(j), c.ending ? fmt(c.ending) : '--', f.pts[j] - f.before[j], human(j)]; }), overall: f.ranking.map((j, i) => ({ name: nm(j), from: before.indexOf(j), to: i, p0: f.before[j], p1: f.pts[j], me: human(j) })),
        foot: [f.finished ? 'DERNIÈRE MANCHE COURUE' : 'SUITE : ' + next.label, two() ? '' : (f.finished ? '' : 'DÉPART ' + ord(f.grid[0] + 1) + ' SUR LA GRILLE   ') + best] }; }
    if (s === 'trophy') return { ...fin, cup: CUPS[mcup].id, tier: f.tier, title: modeName, rows: f.ranking.map(j => [nm(j), f.pts[j], human(j)]) }; // its end: the trophy of the best player's place, the final standings
    // end: the standings (or the Glisse score), then where to go next
    const gl = ses.glEnd, m = { ...fin, sub: M.label + ' · ' + modeName + (isRaceMode() && rivals() ? ' · ' + DIFF[diff].label : ''), help: online() ? guest() ? hostPicks() : '' : fsel ? 'RETOUR À SOLO / ÉCRAN PARTAGÉ / EN LIGNE' : "MÊME MODE, MÊMES RÉGLAGES : CHOISIS LA CARTE ET C'EST PARTI" };
    if (race && race.timedOut) { const o = race.cars.slice().sort((a, b) => b.pts - a.pts); return { ...m, title: 'GLISSE EN DUEL', head: ['PLACE', 'SCORE'], rows: o.map(c => [pierBuf(c)[0], Math.round(c.pts) + ' PTS', c === o[0]]) }; }
    if (race) { const o = raceOrder(race), t1 = o[0].ending, mine = c => two() ? c.k < 0 || c.k >= 3 : c === me;
      return { ...m, title: two() ? 'ARRIVÉE' : (me.out ? (race.broken ? "HORS D'USAGE" : 'ÉLIMINÉ') : 'ARRIVÉE') + ' : ' + ord(me.pos), head: ['PLACE', race.broken ? 'POINTS' : 'TEMPS'],
        rows: o.map((c, i) => [!two() && c === me ? 'VOUS' : pierBuf(c)[0], race.broken ? brokenPts(c) + ' PTS' : c.ending ? (i ? '+' + (c.ending - t1).toFixed(2) : fmt(c.ending)) : c.out ? 'SORT À ' + fmt(c.out) : 'EN PISTE', mine(c)]),
        foot: two() ? null : [[best], [race.broken ? 'TAKEDOWNS ' + me.ca.td : (T.slides ? 'STYLE ' + me.sty : 'GLISSES ' + me.nDrift) + '  MURS ' + me.nWall]] }; }
    const md = gl && gl.valid ? medG(gl.score) : 0;
    return { ...m, title: 'GLISSE : ' + (gl ? gl.score : 0) + ' PTS', stats: [['TEMPS', fmt(ses.tRace)], ['RECORD', gl && gl.void ? 'NON COMPTÉ' : !gl || !gl.valid ? 'HORS DÉLAI' : gl.rec ? 'NOUVEAU RECORD' : ses.bestG + ' PTS'], ['DÉLAI', fmt(GLT)]],
      foot: [md ? ['MÉDAILLE ' + MEDN[md - 1], 3 - md] : ['PAS DE MÉDAILLE'], md < 3 ? ['VISE ' + MEDN[md] + ' ' + GLM[md] + ' PTS', 2 - md] : ['']] };
  }
  function uiFrame() { // draws the menu-ui.js screen of the moment, if any
    const s = uiNow(); if (s !== uiScreen) { if (s === 'maps') menuEnter(); uiScreen = s; }
    if (!s) UI.hide(); else UI.draw({ ...uiModel(s), touch: PER.touch, safe: SAFE });
  }
  function touchDrawing(vu, tz) { // the touch controls: the buttons, see-through until pressed, and the steering track, under the thumb or waiting on the left
    const bx = (x, y, w, h, on) => { hg.globalAlpha = on ? 0.9 : 0.7; R(hg, on ? Y : HU.backdrop, x, y, w, h); hg.globalAlpha = 1; rackFrame(on ? '#ffffff' : C, x, y, w, h); corners(x, y, w, h); };
    for (const { k, s, x, y, r } of TL) { if (tz === TZP && k !== 'pause') continue; const on = PER.holds(k), l = Math.round(x - r), t = Math.round(y - r), w = Math.round(2 * r); bx(l, t, w, w, on);
      if (s) txt(s, x, y - 4, 8, on ? '#08080c' : '#e8e8e4', 'center', 0, PS, w - 6); else if (online()) txt('X', x + 1, y - 8, 16, '#e8e8e4', 'center'); else { R(hg, '#e8e8e4', l + 8, t + 8, 4, 12); R(hg, '#e8e8e4', l + 16, t + 8, 4, 12); } } // online, it leaves the race
    if (tz === TZP) return;
    const kx = innerWidth / vu.w, f = PER.thumb(), h = Math.round(PER.TRAVEL / kx), x = Math.round(f ? f.x0 / kx - vu.ox : h + 14), y = Math.round(f ? f.y / innerHeight * HH - 40 : 150), d = f ? Math.round((f.x - f.x0) / kx) : 0;
    bx(x - h - 4, y, 2 * h + 8, 9, false); R(hg, C, x, y + 2, 1, 5); R(hg, f ? Y : '#e8e8e4', x + d - 4, y + 1, 9, 7);
  }
  const TIERS = [300, 250, 200, 150, 100, 50, 30, 10]; // distance levels of the alerts (m): we show the one already passed, never further than the truth
  function drawHUD(vu, dt, sp, warn) { // the HUD of a view: its car, its camera (opponent labels), its banners, on its canvas
    const { car, cam, cth, rpm, load, peak, result, splitMsg, hudT, hw: HW, ox } = vu, alone = !COM, finished = ses.raceEnd || vu.finished, manu = vu.n ? car.manual : manual && !(alone && PER.touch), self = vu.self, tz = PER.touch && touchZones(); hg = vu.hg; // finished: this player has arrived (with two players, the other can still drive); manu: its gearbox; HW, ox: width and start of the HUD between the notches; tz: the touch controls are shown; self: its car (car is the one the view looks at: another one once eliminated, with two players)
    hg.clearRect(0, 0, vu.w, HH);
    const cx = HW / 2, blink = (performance.now() / 160 | 0) % 3 > 0;
    if (state === 'title') { hudT.needsUpdate = true; return; }
    hg.setTransform(1, 0, 0, 1, ox, 0);
    // chrono
    const gl = mode === 'glisse'; // Glisse mode: lap on 2, time to hold, then the score, the multiplier and the points of the current slide
    panel(6, 6, 132, 50); txt(M.rounds && !gl ? 'TOUR ' + (1 + (car.idx > T.seam ? 0 : M.rounds.filter(m => car.idx * T.len / N >= m).length)) + '/' + (M.rounds.length + 1) : race ? 'TOUR ' + car.lap + '/' + race.laps : gl ? 'TOUR ' + clamp(Math.floor(car.dist / N) + 1, 1, 2) + '/2' : 'TOUR ' + ses.lapN, 12, 11, 8, C); if (HU.jp) local(HU.jp, 132, 6);
    const hold = (H, v, ms, now = performance.now()) => { if (H.v === undefined || v === H.v) { H.v = H.w = v; } else if (v !== H.w) { H.w = v; H.t = now; } else if (now - H.t > ms) H.v = v; return H.v; }; // shows a new value only once it has held for ms: side by side, two cars swapped places every few frames
    txt(fmt(race ? car.ending || car.out || race.t : ses.tRace), 12, 24, 16, Y, 'left', 1); if (race && !gl) { if (!vu.posH || vu.posH.r !== race) vu.posH = { r: race }; const pos = car.ending || car.out ? car.pos : hold(vu.posH, car.pos, 900); // the place shown: 0.9 s steady before it changes; exact once finished
      const nv = Math.max(pos, alive().length), dev = raceOrder(race)[car.pos - 2], pc = pos === 1 ? Y : pos === nv ? RD : '#e8e8e4'; // the position in large next to the timer; below it, the gap in seconds to the car in front (distance / speed: approximate)
      panel(6, 60, 62, 50); txt(String(pos), 14, 68, 32, pc, 'left', 2); txt(ordSuffix(pos, language), 46, 68, 8, pc); txt('/' + nv, 46, 94, 8, C); // under the timer: top centre, the end-of-lap banners covered it in 4:3
      if (dev && !finished) { const g = (dev.dist - car.dist) * 2 / Math.max(sp, 15); txt('+' + g.toFixed(1) + ' ' + pierBuf(dev)[0], 12, 44, 8, g < 1 ? Y : '#e8e8e4'); } else txt(finished ? '' : 'EN TÊTE', 12, 44, 8, Y); }
    else if (car.helped && !race) txt(gl ? 'NON COMPTÉ' : 'TOUR NON COMPTÉ', 12, 44, 8, RD); else txt(gl ? 'DÉLAI ' + fmt(GLT) : ses.best ? 'REC ' + fmt(ses.best) : 'REC --', 12, 44, 8, gl && ses.tRace > GLT ? RD : C); // red: only when the time limit is exceeded
    if (gl && !finished) { const pointAt = race && race.cars[1 - vu.n]; // in duel: the other player's score under their own (frozen if they have finished)
      panel(144, 6, 110, pointAt ? 55 : 41); txt('SCORE', 150, 11, 8, C); if (pointAt) { txt(pierBuf(pointAt)[0], 150, 48, 8, pierBuf(pointAt)[1]); txt(String(Math.round(pointAt.ending ? pointAt.pts : pointAt.score)), 248, 48, 8, pierBuf(pointAt)[1], 'right'); } txt('x' + car.mult, 248, 11, 8, car.mult > 1 ? Y : '#e8e8e4', 'right'); txt(String(Math.round(car.score)), 248, 25, 16, Y, 'right', 1);
      if (car.ongoing > 0) tag('GLISSE +' + Math.round(car.ongoing) + (car.mult > 1 ? '  x' + car.mult : ''), cx, warn ? 118 : 66, car.glD >= GL.min ? Y : '#e8e8e4'); // white while it is too short to count; below the corner sign when there is one
    }
    if (T.slides && !finished) { // the freestyle: STYLE and its chain in the place of the drift score, then the trick under way, or the one just landed
      if (!gl) { panel(144, 6, 110, 41); txt('STYLE', 150, 11, 8, C); txt('x' + car.styM, 248, 11, 8, car.styM > 1 ? Y : '#e8e8e4', 'right'); txt(String(car.sty), 248, 25, 16, Y, 'right', 1); }
      const now = car.fly && car.styO > 0, half = Math.round(Math.abs(car.tS) / Math.PI), what = [half && 'VRILLE ' + half * 180, car.tF > 0 && (car.tF > 1 ? car.tF + ' ' : '') + 'SALTO', car.tG > 0.2 && 'GRAB', car.tE > 0.2 && 'RAIL', !now && half & 1 && 'SWITCH'].filter(Boolean).join(' ') || 'SAUT';
      if (now || car.styT < 1.6 && car.styW) tag(what + ' +' + (now ? car.styO + (car.styM > 1 ? '  x' + car.styM : '') : car.styW), cx, warn ? 118 : 66, now ? '#e8e8e4' : Y); }
    // power gauge styled like an equaliser: the columns light up with the revs, dance with the sound, peaks falling back
    panel(6, HH - 78, 138, 72); if (TH.hud.gears) { txt(manu ? rpm > 0.92 && blink ? 'SHIFT' : 'MANU' : 'SOUFFLE', 12, HH - 73, 8, manu && rpm > 0.92 ? RD : C); txt(TH.hud.gears[vu.gear], 138, HH - 73, 8, vu.shiftT > 0 ? '#ffffff' : Y, 'right', 1); } /* th.hud.gears: a name for each gear (the gaits of a team), and no engine speed */ else if (KIT.mark) { txt('GLISSE', 12, HH - 73, 8, C); KIT.mark(hg, 138, HH - 75); } /* th.hud.mark: one gear and no engine, a drawing in their place */ else { txt(String(Math.round(rpm * CARD.red / 100) * 100), 12, HH - 73, 8, C); if (manu && rpm > 0.92 && blink) txt('SHIFT', 54, HH - 73, 8, RD); else txt(manu ? 'MANU' : 'AUTO', 54, HH - 73, 8, manu ? Y : C); txt(String(vu.gear + 1), 138, HH - 75, 16, vu.shiftT > 0 ? '#ffffff' : Y, 'right', 1); } // revs in rpm, gear (white during the shift) txt('G' + (gear + 1), 136, HH - 73, 16, Y, 'right', 1);
    if (SOUND.ana) SOUND.ana.getByteFrequencyData(fft);
    if (KIT.gauge) KIT.gauge(hg, 12, HH - 60, rpm, load, car.steer, vu); else for (let i = 0; i < EQN; i++) { // equaliser
      const fr = (i + 0.5) / EQN, on = fr <= rpm, a = SOUND.ana ? fft[1 + i] / 255 : 0.5;
      const L = clamp(on ? (0.3 + 0.7 * fr) * (0.65 + 0.35 * a) + 0.1 * load : 0.22 * a, 0, 1), rows = Math.round(L * EQR);
      peak[i] = Math.max(peak[i] - dt * 0.9, L);
      for (let j = 0; j < EQR; j++) R(hg, j >= rows ? '#1c1c2c' : !on ? '#2a4a5a' : j > 7 || fr > 0.88 ? RD : j > 4 ? Y : C, 12 + i * 6, HH - 14 - j * 4, 5, 3);
      R(hg, '#ffffff', 12 + i * 6, HH - 14 - Math.min(EQR - 1, Math.round(peak[i] * EQR)) * 4, 5, 1);
    }
    if (!tz && (radioT > 0 || state === 'count' || state === 'pause')) { panel(HW - 126, 78, 120, 30); txt('RADIO ' + (SOUND.musicOn ? SOUND.fq : '--.-'), HW - 120, 83, 8, radioT > 0 && blink ? '#ffffff' : C); txt(labelRadio(), HW - 120, 95, 8, Y); } // the radio: only at the start, in pause and on station change; not over the touch buttons
    if (state === 'race' || state === 'count') { // minimap, under the radio; one dot per car: dot(x, z, colour)
      const mx = HW - 96, my = 12, dot = (x, z, c) => R(hg, c, mx + MM.px(x) - 1, my + MM.pz(z) - 1, 3, 3);
      panel(HW - 102, 6, 96, 68); hg.drawImage(MM.c, mx, my); // 96 wide: does not touch the central banners even in 4:3 (HW = 360)
      const onMap = c => M.spin ? c : spotOf(c), gp = M.spin ? ghostC : ghostM.position; if (ghostM.visible) dot(gp.x, gp.z, GHOSTC[ses.ghostIdx]);
      if (race) race.cars.forEach(c => c !== car && !portion(c) && dot(onMap(c).x, onMap(c).z, pierBuf(c)[1])); const at = onMap(car); // the other player has their colour, like a rival
      R(hg, '#08080c', mx + MM.px(at.x) - 3, my + MM.pz(at.z) - 3, 7, 7); R(hg, blink ? pierBuf(car)[1] : '#ffffff', mx + MM.px(at.x) - 2, my + MM.pz(at.z) - 2, 5, 5); // the player: bigger, outlined in black, blinking
    }
    if (race && !finished && state === 'race') { const taken = warn ? warn.iceSurf ? [[cx, 62, 170]] : [60, 72, 84, 88].map(y => [cx, y, 42]) : []; // the central banners are already taken; marker above each opponent: at 270 lines, a distant car is only a few pixels
      cam.updateMatrixWorld(); const lab = vu.lab || (vu.lab = new WeakMap()), now = performance.now(); // lab: notch of each label in this view, per car
      const far2 = c => { const p = spotOf(c); return (p.x - cam.position.x) ** 2 + (p.z - cam.position.z) ** 2; };
      race.cars.slice().sort((a, b) => far2(a) - far2(b)).forEach(c => { // nearest first: it keeps its place, the farther one, higher on screen, moves up
        const dx = c.x - cam.position.x, dz = c.z - cam.position.z, f = REAL ? -tmp.copy(spotOf(c)).applyMatrix4(cam.matrixWorldInverse).z : dx * Math.cos(cth) + dz * Math.sin(cth);
        if (c === car || f < 3 || f > 400 || c.out) return; // its own car, behind the camera, too far, or out of the race
        (REAL ? tmp.set(0, ENC.max.y, 0).applyMatrix4(model(c).matrixWorld) : tmp.set(c.x, model(c).position.y + ENC.max.y, c.z)).project(cam); // the roof: the gap above it is in pixels, the same at any distance
        const [name, col] = pierBuf(c), x = Math.round((tmp.x + 1) / 2 * vu.w) - ox, y = Math.round((1 - tmp.y) / 2 * HH) - 5, w = name.length * 8 + 4; if (y > HH - 80) return; // alongside: the label would cover the bottom panels
        let ly = y - 14; while (taken.some(p => Math.abs(p[0] - x) < (p[2] + w) / 2 + 2 && Math.abs(p[1] - ly) < 12)) ly -= 12; // two labels in the same place: the second moves up a notch
        const L = lab.get(c) || {}, off = hold(L, y - 14 - ly, y - 14 - ly > (L.v || 0) ? 300 : 1500, now); // a notch up after 0.3 s of overlap, back down after 1.5 s clear: a brief overlap no longer leaves a gap
        lab.set(c, L); ly = y - 14 - off; taken.push([x, ly, w]);
        R(hg, 'rgba(8,8,12,.75)', x - w / 2, ly, w, 11); txt(name, x, ly + 2, 8, col, 'center'); R(hg, col, x - 2, y - 2, 5, 3); R(hg, col, x - 1, y + 1, 3, 2);
      });
    }
    if (car.boost <= 0 && car.asp > 0.15) tag('ASPIRATION', HW - 66, HH - 52, Y); // above the gauge: in the centre, it chased the rivals' labels up into the sky
    if (state !== 'title') { // nitro gauge, alone at the bottom right (no speed is displayed): 10 segments; it rises while sliding, close to a wall or a truck, in the slipstream; full, it blinks and turns pink as the mega boost charges (sim.js, NI); it empties while it is triggered
      const f = car.nitro, full = f >= 1 && blink, n = car.sec ? Math.floor(f * 10) : Math.ceil(f * 10); // a lit segment = usable nitro (when empty, sim.js NI.sec, it waits for a full segment)
      const PINK = '#ff3ad0', punch = car.punch > 0, ready = car.mega >= 1, mg = punch || ready && !blink ? 0 : Math.floor(car.mega * 10);
      panel(HW - 126, HH - 34, 120, 28); txt(punch || ready ? 'MÉGA NITRO' : 'NITRO', HW - 120, HH - 29, 8, punch || ready && blink ? PINK : car.boost > 0 ? C : f > 0 ? Y : '#6a6a78');
      // th.graze: grazing the wall fills the gauge (sim.js, wall); the gauge lights up while it rubs, and 0.3 s after, the segment filling in white
      const fro = !!TH.graze && (vu.fro = car.rub && Math.hypot(car.vx, car.vz) > 15 ? 0.3 : Math.max(0, (vu.fro || 0) - dt)) > 0 && car.boost <= 0;
      for (let i = 0; i < 10; i++) R(hg, fro && i === Math.min(n, 9) ? '#ffffff' : i >= n ? '#30303c' : punch || i < mg ? PINK : car.boost > 0 ? C : full ? '#ffffff' : fro ? '#fff2a0' : Y, HW - 120 + i * 11, HH - 17 - (fro && i === Math.min(n, 9)), 9, 7 + 2 * (fro && i === Math.min(n, 9)));
    }
    if (vu.brokenMsg && (vu.brokenMsg.T -= dt) > 0) tag(vu.brokenMsg.t, cx, 124, vu.brokenMsg.c); // CASSE: takedown inflicted or received
    if (car.fall > 0 && !finished) tag('PAS ASSEZ VITE', cx, 28, HU.r);
    if (splitMsg && (splitMsg.T -= dt) > 0) tag('S' + (splitMsg.i + 1) + ' ' + (splitMsg.d == null ? fmt(splitMsg.t) : (splitMsg.d <= 0 ? '-' : '+') + Math.abs(splitMsg.d).toFixed(2)), cx, 102, splitMsg.d == null ? Y : splitMsg.d <= 0 ? C : RD); // gap to the record at each sector
    const wrong = car.wrongT > 1, lost = (wrong || car.slow > 1.5) && state === 'race' && !finished && !vu.spec && !car.out; if (lost) { // driving against the track, or pushing without moving: the way out, on this player's device
      if (wrong) { R(hg, RD, cx - 112, 76, 224, 24); txt('MAUVAIS SENS', cx, 80, 16, '#08080c', 'center'); }
      const id = vu.periph; tag('RETOUR EN PISTE', cx, 116, Y); tag('TENIR ' + (!id ? PER.touch ? 'RESET' : 'B / R3 / HOME' : id === 'keyboardLeft' ? 'B' : id === 'keyboardRight' ? 'RETOUR ARRIÈRE' : id[0] === 'j' ? 'HOME' : 'R3'), cx, 102, Y);
    } else if (warn) { // warn: signed distance to the bend (> 0 right, < 0 left, in m, alertCorner) or { iceSurf: distance }; rounded to the level already passed
      const d = warn.iceSurf || Math.abs(warn), m = TIERS.find(p => p <= d) || 10;
      if (!warn.iceSurf) { const close = d < 30, x = Math.round(cx); KIT.corner(hg, x - HUDKIT.SIGN.w / 2, 60, warn < 0, bendAngle(T, (car.idx + d / 2) % N) > 2.5, close); // no word: read at a glance
        for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [0, 0]]) txt(m + ' M', x + dx, 89 + dy, 8, dx || dy ? '#08080c' : close ? RD : Y, 'center'); }
      else if (blink || d < 30) tag('! GLACE ' + m + ' M !', cx, 62, C); // under 30 m it no longer blinks: it is now
    }
    if (race && race.elim && !finished && state === 'race') { // elimination: who just went out (3 s), and the alert if the player crosses the line last: three flashes, then nothing until the next lap
      const v = alive(), o = race.cars.find(c => c.out && race.t - c.out < 3);
      if (o) tag(pierBuf(o)[0] + ' SORT' + (v.length === 2 ? ' · DUEL FINAL' : ''), cx, 118, C);
      if (result && result.T > 3.5 && car.pos === v.length && blink && !lost) tag('DERNIER : DOUBLE AVANT LA LIGNE', cx, 102, RD); // same place as the way back on track, which comes first
    }
    if (COM && race && self.out && !ses.raceEnd && state === 'race') { // with two players, eliminated player: the announcement for 3 s, then its view follows the leader (see frame) under a simple reminder
      if (vu.spec) tag((race.broken ? "HORS D'USAGE" : 'ÉLIMINÉ') + ' · CAMÉRA SUR ' + pierBuf(car)[0], cx, 28, RD);
      else { panel(cx - 124, 66, 248, 68); txt(race.broken ? "HORS D'USAGE" : 'ÉLIMINÉ', cx + 2, 80, race.broken ? 16 : 32, RD, 'center', 2); txt(self.pos + 'E SUR ' + race.cars.length, cx, 118, 8, '#e8e8e4', 'center'); }
    }
    // screens
    if (ses.tour && state === 'count') tag('MANCHE ' + (ses.tnOu(ses.tour).handle + 1) + '/' + ses.tour.n, cx, 88, C);
    if (online() && (NET.lost || state === 'race' && NET.still || state === 'count' && !NET.started)) tag(NET.lost ? 'CONNEXION PERDUE : REPRISE EN COURS' : 'EN ATTENTE DES AUTRES JOUEURS', cx, 104, Y);
    if (state === 'count' && shown || goT > 0) { const s = goT > 0 ? 'GO' : String(shown); R(hg, HU.backdrop, cx - 20 - s.length * 30, 66, 40 + s.length * 60, 78); txt(s, cx + 4, 74, 64, Y, 'center', 3); } // on a backdrop, at the top: neither the gantry nor the cars pass behind
    const good = vu.rev >= LAUNCH.lo && vu.rev <= LAUNCH.hi, GREEN = '#30ff60'; // drag start: the revs to hold in the green, then how it went
    if (state === 'count' && shown && !demo && !AUTO) { const x = cx - 80, r = k => Math.round(160 * k); R(hg, HU.backdrop, x - 6, 146, 172, 30); R(hg, '#30303c', x, 151, 160, 8); R(hg, '#1c7a38', x + r(LAUNCH.lo), 149, r(LAUNCH.hi) - r(LAUNCH.lo), 12); R(hg, '#7a1c28', x + r(LAUNCH.hi), 151, 160 - r(LAUNCH.hi), 8);
      R(hg, good ? GREEN : vu.rev > LAUNCH.hi ? RD : Y, x, 153, r(vu.rev), 4); R(hg, '#ffffff', x + r(vu.rev) - 1, 148, 2, 14); txt('RÉGIME DANS LE VERT', cx, 165, 8, good ? GREEN : Y, 'center'); }
    else if (goT > 0 && vu.rev >= LAUNCH.lo) tag(good ? 'DÉPART PARFAIT' : 'PATINAGE', cx, 148, good ? GREEN : RD);
    if (result && state !== 'title' && !(race && finished) && (result.T -= dt) > 0) { // result of the lap just completed, without stopping the race
      tag('TOUR ' + result.n + '  ' + fmt(result.t), cx, 28, Y); if (result.pos) tag('PLACE ' + result.pos + '/' + result.of, cx, 44, C); else tag(result.void ? 'NON COMPTÉ' : result.first ? 'PREMIER TEMPS' : result.rec ? 'NOUVEAU RECORD' : '+' + result.diff.toFixed(2) + ' S', cx, 44, result.rec ? C : RD);
      const b = result.b, m = medal(result.t), L = [];
      if (!race && !result.void) L.push(m < 3 ? [MEDN[m] + ' A -' + (result.t - REF * MED[m]).toFixed(2), MEDC[m]] : ['TOUR EN OR', MEDC[2]]); // what this lap was missing for the next medal
      if (result.challenge != null && !result.void) L.push(result.challenge < 0 ? ['DÉFI BATTU ' + result.challenge.toFixed(2), GHOSTC[5]] : ['DÉFI À -' + result.challenge.toFixed(2), RD]); // against the lap received by link
      if (!race && !result.void && !tz) L.push(['L : LIEN DÉFI', '#e8e8e4']);
      if (b) L.push(['GLISSES ' + b[0], '#e8e8e4'], ['NITRO ' + b[1], C], ['MURS ' + b[2], b[2] ? RD : '#e8e8e4']);
      const ly = race && !gl ? 114 : 60; panel(6, ly, 132, 8 + L.length * 11); L.forEach(([s, c], i) => txt(s, 12, ly + 5 + i * 11, 8, c)); // in a race, under the position panel
    }
    const glEnd = ses.glEnd; if (glEnd && state === 'race' && !endUI()) { // Glisse mode, both laps completed: the score, if it counts, the record and the medal
      const m = medG(glEnd.score);
      panel(cx - 150, 52, 300, 150); txt('GLISSE : ' + glEnd.score, cx, 60, 16, Y, 'center', 1);
      [[glEnd.valid ? glEnd.rec ? 'NOUVEAU RECORD' : 'RECORD ' + ses.bestG + ' PTS' : glEnd.void ? 'SCORE NON COMPTÉ' : 'HORS DÉLAI : SCORE NON COMPTÉ', glEnd.valid && glEnd.rec ? C : RD], ['TEMPS ' + fmt(ses.tRace) + '   DÉLAI ' + fmt(GLT), '#e8e8e4'],
        !glEnd.valid ? ['', C] : m ? ['MÉDAILLE ' + MEDN[m - 1], MEDC[m - 1]] : ['BRONZE À ' + GLM[0] + ' PTS', MEDC[0]], [(T.slides ? 'STYLE ' + car.sty : 'GLISSES ' + car.nDrift) + '  NITRO ' + car.nBoost + '  MURS ' + car.nWall, '#e8e8e4']].forEach(([s, c], i) => txt(s, cx, 90 + i * 16, 8, c, 'center'));
    }
    if (COM && race && race.timedOut && vu.finished && !ses.raceEnd && state === 'race') { // Glisse en duel, ce joueur a fini : son score, en attendant l'autre
      panel(cx - 130, 60, 260, 62); txt('SCORE ' + Math.round(self.pts), cx, 68, 16, Y, 'center', 1); txt(self.ending ? 'TEMPS ' + fmt(self.ending) : 'HORS DÉLAI : SCORE NUL', cx, 92, 8, self.ending ? '#e8e8e4' : RD, 'center'); txt("L'AUTRE JOUEUR ROULE ENCORE", cx, 106, 8, C, 'center');
    }
    if (finished && race && state === 'race' && !ses.tnEnd && !endUI() && (alone || !ses.raceEnd && !self.out && !race.timedOut)) { // finish: standings, completed as the others cross the line (with two players: only in the view of the first to finish; then the end screen takes over)
      panel(cx - 150, 52, 300, 166); txt((car.out ? (race.broken ? "HORS D'USAGE : " : 'ÉLIMINÉ : ') : 'ARRIVÉE : ') + car.pos + (car.pos === 1 ? 'ER' : 'E'), cx, 60, 16, Y, 'center', 1); const t1 = raceOrder(race)[0].ending;
      raceOrder(race).forEach((c, i) => { const j = c !== car; txt((i + 1) + '. ' + (j ? pierBuf(c)[0] : 'VOUS'), cx - 138, 86 + i * 15, 8, j ? pierBuf(c)[1] : Y); txt(c.ending ? fmt(c.ending) : c.out ? 'SORT À ' + fmt(c.out) : 'EN PISTE', cx + (c.out ? 138 : 50), 86 + i * 15, 8, j ? '#e8e8e4' : Y, 'right'); if (race.broken) txt(brokenPts(c) + ' PTS', cx + 138, 86 + i * 15, 8, j ? '#e8e8e4' : Y, 'right'); else if (i && c.ending) txt('+' + (c.ending - t1).toFixed(2), cx + 138, 86 + i * 15, 8, j ? '#e8e8e4' : Y, 'right'); });
      txt('MEILLEUR TOUR ' + fmt(self.bl), cx, 152, 8, C, 'center'); txt(race.broken ? 'TAKEDOWNS ' + car.ca.td + '  POINTS ' + brokenPts(car) : (T.slides ? 'STYLE ' + car.sty : 'GLISSES ' + car.nDrift) + '  NITRO ' + car.nBoost + '  MURS ' + car.nWall, cx, 166, 8, race.broken ? Y : '#e8e8e4', 'center'); txt('NIVEAU ' + DIFF[diff].label, cx, 180, 8, '#e8e8e4', 'center');
      if (!ses.raceEnd) txt(VIEWS.length > 2 ? "D'AUTRES JOUEURS ROULENT ENCORE" : "L'AUTRE JOUEUR ROULE ENCORE", cx, 200, 8, C, 'center');
    }
    if (spike && state !== 'title' && (spike.T -= dt) > 0) { // a rival's line, radio-style: a line without background, black outline, name in its colour; fades out over the last half second
      hg.globalAlpha = Math.min(1, spike.T * 2); castiron('8px ' + PS); const n = tr(spike.n) + ' ', wn = hg.measureText(n).width, x = Math.round(cx - (wn + hg.measureText(tr(spike.s)).width) / 2), y = state === 'count' ? 181 : 166; // under the revs of the start
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) { txt(n, x + dx, y + dy, 8, '#000'); txt(spike.s, x + wn + dx, y + dy, 8, '#000'); } // black outline: readable without background
      txt(n, x, y, 8, spike.c); txt(spike.s, x + wn, y, 8, '#fff'); hg.globalAlpha = 1; }
    if ((spikeT -= dt) < 0) spikeT = 0;
    if (demo) { // demo mode: the time and the map, and the invitation to take back control
      R(hg, 'rgba(8,8,12,.7)', 0, 132, HW, 34); txt('DÉMO · ' + M.label, cx, 137, 8, C, 'center'); if ((performance.now() / 500 | 0) % 2) txt('APPUIE SUR UNE TOUCHE', cx, 151, 8, Y, 'center');
    }
    if (tz) touchDrawing(vu, tz);
    hg.setTransform(1, 0, 0, 1, 0, 0);
    hudT.needsUpdate = true;
  }

  // the moon follows the car in steps of CELL_SIZE (64 shadow texels, 24 m): between two steps, the fixed scenery's shadow map does not change (see shadows)
  const LR = new V3().crossVectors(new V3(0, 1, 0), SD).normalize(), LU = new V3().crossVectors(SD, LR), TX = 2 * OCH / OTX, CELL_SIZE = TX * 64, tmp = new V3(), shdS = new THREE.Sphere();
  const LD = new V3(); // LD: where the light comes from: the sun, or the glare of the scenery (see glare)
  function sunFollow(car, y, g) {
    tmp.set(car.x, y, car.z); LD.copy(g ? g.dir : SD); LR.crossVectors(LU.set(0, 1, 0), LD).normalize(); LU.crossVectors(LD, LR);
    const a = Math.round(tmp.dot(LR) / CELL_SIZE), b = Math.round(tmp.dot(LU) / CELL_SIZE), c = Math.round(tmp.dot(LD) / CELL_SIZE);
    sun.target.position.set(0, 0, 0).addScaledVector(LR, a * CELL_SIZE).addScaledVector(LU, b * CELL_SIZE).addScaledVector(LD, c * CELL_SIZE);
    sun.position.copy(sun.target.position).addScaledVector(LD, 400); return (g ? 'g' : '') + a + ':' + b + ':' + c;
  }
  // Shadows in two stages. The fixed scenery (layer 0) is drawn into the shadow map only when the moon changes step, then kept in the view's targets (vu.shadows);
  // each frame, the map reuses this copy (depth included: SHD writes gl_FragDepth) and only the moving objects that cast a shadow (layer SHDD: cars, debris, dyn scenery) are redrawn into it.
  // Before: all the scenery every frame, 35 to 100 draw calls. A moving object that casts a shadow must be on layer SHDD (done at build time for everything that is not fixed, see "merge")
  // three r18x keeps the shadow in the map's depth texture (no longer in colour): SHDS stores it in colour in the copy (depth encoded on RGBA), SHD puts it back into depth
  const SHD = new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, vertexShader: post.vertexShader, depthFunc: THREE.AlwaysDepth,
      fragmentShader: '#include <packing>\nuniform sampler2D t; varying vec2 v; void main(){ gl_FragColor = vec4(0.); gl_FragDepth = unpackRGBAToDepth(texture2D(t, v)); }' }),
    SHDS = new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, vertexShader: post.vertexShader, depthTest: false, depthWrite: false,
      fragmentShader: '#include <packing>\nuniform sampler2D t; varying vec2 v; void main(){ gl_FragColor = packDepthToRGBA(texture2D(t, v).x); }' }),
    shadeScene = new THREE.Scene(), shadeDeep = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetUnits: -16000 }), shadeDeepI = shadeDeep.clone(), // both faces, pulled about 1 m towards the sun (polygonOffsetUnits, in 24-bit depth steps over the 800 * FAR range): the sun's depth bias (1.2 m) otherwise eats the shadow of anything as low as a car and detaches the rest from its foot. One per layer: using the same one for both made three recompute the program key at each switch from one to the other
    shadeNul = new THREE.WebGLRenderTarget(1, 1), shadeFixed = new THREE.OrthographicCamera(-1e-6, 1e-6, 1e-6, -1e-6, 0, 1e-6); // shadeFixed: sees nothing (far below the map, null field) and only layer 0: the render that takes it only makes the fixed scenery's shadow (shadowMap.render is not called outside a render)
  shadeFixed.position.set(0, -1e7, 0); shadeFixed.updateMatrixWorld(); shadeFixed.layers.set(30); sun.layers.enable(30); // layer 30: the sun alone; without it, this render drew into its one-pixel target everything not culled off-screen (particles, water: about twenty passes)
  const shadeQ = new THREE.Mesh(quad.geometry, SHD); shadeQ.frustumCulled = false; shadeScene.add(shadeQ);
  sun.shadow.camera.layers.set(SHDD); renderer.shadowMap.autoUpdate = false;
  const gameCopy = (src, dst, m) => { shadeQ.material = m; m.uniforms.t.value = src; renderer.setRenderTarget(dst); renderer.autoClear = false; renderer.render(shadeScene, postCam); renderer.autoClear = true; };
  // Moving shadows are only drawn (and the copy reused) within a square of SHDR meters around the followed car: the whole map every frame cost 1 to 2 ms of GPU.
  // Further away, a moving object casts no shadow; the fixed scenery keeps its own everywhere. The square of the previous frame is also reused: no stale shadow stays there
  const SHDR = 120;
  function shades(vu, cacheKey, car, y) {
    const S = sun.shadow, W = S.mapSize.x; sun.updateMatrixWorld(); sun.target.updateMatrixWorld();
    if (!vu.shadows) vu.shadows = { C: new THREE.WebGLRenderTarget(W, S.mapSize.y, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false }), map: null, cacheKey: null, b: null };
    const O = vu.shadows; S.map = O.map; // one shadow map per view: shared, everything outside this view's square kept the shadows of the other view, around another car
    const fixed = O.cacheKey !== cacheKey || !S.map;
    if (fixed) { renderer.shadowMap.needsUpdate = true; S.camera.layers.set(cacheKey[0] === 'g' ? 29 /* nobody: a glare only throws the shadows of what moves */ : 0); if (cacheKey[0] !== 'g') S.camera.layers.enable(SHDF); /* r18x takes the layers of the shadow camera (if they exceed layer 0) instead of those of the render: it is set back on the fixed scenery */ renderer.setRenderTarget(shadeNul); renderer.render(scene, shadeFixed); gameCopy(S.map.depthTexture, O.C, SHDS); O.map = S.map; O.cacheKey = cacheKey; O.b = null; } // fixed scenery only, then kept
    else S.updateMatrices(sun); // (the previous view may have left its map and its matrices)
    tmp.set(car.x, y, car.z).applyMatrix4(S.matrix); const r = SHDR / TX, b = [tmp.x * W - r, tmp.y * W - r, tmp.x * W + r, tmp.y * W + r].map(v => clamp(Math.round(v), 0, W)), p = O.b || b;
    const bx = Math.min(b[0], p[0]), by = Math.min(b[1], p[1]); S.map.scissorTest = true;
    if (!fixed) { S.map.scissor.set(bx, by, Math.max(b[2], p[2]) - bx, Math.max(b[3], p[3]) - by); gameCopy(O.C.texture, S.map, SHD); } // the copy: this square and the previous frame's one
    S.map.scissor.set(b[0], b[1], b[2] - b[0], b[3] - b[1]); O.b = b;
    // a moving object whose shadow cannot fall in the square (its sphere, seen from the sun, is outside the square) is not drawn: the pass cost every car and all the moving scenery of the map
    const caches = []; for (let i = shdM.length - 1; i >= 0; i--) { const o = shdM[i]; if (!o.parent) { shdM.splice(i, 1); continue; } if (!o.visible || !o.frustumCulled || !o.geometry) continue; // a group that carries castShadow is not drawn itself
      if (!o.isInstancedMesh && !o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const sp = o.isInstancedMesh ? o.boundingSphere : o.geometry.boundingSphere; if (!sp) continue;
      shdS.copy(sp).applyMatrix4(o.matrixWorld); tmp.copy(shdS.center).applyMatrix4(S.matrix); const rp = shdS.radius / TX;
      if (tmp.x * W + rp < b[0] || tmp.x * W - rp > b[2] || tmp.y * W + rp < b[1] || tmp.y * W - rp > b[3]) { o.visible = false; caches.push(o); } }
    renderer.autoClear = false; renderer.setRenderTarget(S.map);
    for (const [c, m] of [[SHDD, shadeDeep], [SHDI, shadeDeepI], [SHDC, null]]) { S.camera.layers.set(c); scene.overrideMaterial = m; renderer.render(scene, S.camera); }
    renderer.autoClear = true; scene.overrideMaterial = null; S.map.scissorTest = false; for (const o of caches) o.visible = true;
  }

  const RED = new THREE.Color(0xff1828), ETIN = new THREE.Color(0xff8a20), BLUE = new THREE.Color(0x3a9cff), HEADLIGHT = new THREE.Color(0xfff2d0), NEONC = new THREE.Color(L.neon || 0), ROOF = Math.max(...VO.plan.cab.map(p => p[1])), SILL = 0.12, BOX = FIT && FIT.shade ? (([x, y, z]) => new THREE.Matrix4().makeScale(x, (y - SILL) / 2, z).setPosition(0, (y + SILL) / 2, 0))(FIT.shade) : new THREE.Matrix4().makeScale(ENCt.x / 2, (ROOF - SILL) / 2, ENCt.z / 2).setPosition(ENCc.x, (ROOF + SILL) / 2, ENCc.z), boxM = new THREE.Matrix4(); // BOX: for the shadow, from just above the ground (a car ahead still hides the road from the headlights) to the roof. Neither the aerial (it would cast a wall) nor the ground under the car (inside the box, it would stay lit: a bright rectangle)
  const TRB = ST && ST.shakes * ST.aa || SHAKES;
  // continuous altitude along the track: read sample by sample, it made the car and the camera jump at each step, all the more visible when driving slowly
  // (the computation is in sim.js: ground(), which adds the wall's height on a drivable wall; car.y is this ground, or the flight height)
  const yAt = (c, k = 0) => ground(T, c, k);
  // attitude [pitch, roll]: on the ground the car follows the slope of the track and that of the wall; in the air its nose follows its trajectory
  const attitude = (c, lead) => { const s = under(T, c), ax = Math.cos(c.th), az = Math.sin(c.th), gn = slope(s, c.d), [df, dr] = tilt(T, c); // tilt: the slope of craters (M.dents, M.bowls), zero on every map without them
    return [c.air ? 0.7 * Math.atan2(c.vy, Math.max(5, Math.hypot(c.vx, c.vz))) : rideY(T, c, lead) > ground(T, c) ? /* leaving the lip of a ramp: the slope under the car is already the cliff */ Math.atan2(c.vy, Math.max(5, Math.hypot(c.vx, c.vz))) : Math.atan(s.sl + gn * (s.tx * az - s.tz * ax) + df), -Math.atan(gn * (s.tx * ax + s.tz * az) + (c.air ? 0 : dr))]; };
  freshView(); // the player's view: the scenery is built, all its light fixtures are declared
  // Background maps warm the full scene; first boot can display its visible materials while off-screen programs finish compiling.
  if (backdrop) await renderer.compileAsync(scene, VIEWS[0].cam); else if (!M.host) renderer.compile(scene, VIEWS[0].cam);
  // the fragments (glass: MeshStandardMaterial + envMap) make their PMREM and their shader at the first break: one of each rendered once into an 8 px target, during loading
  if (!M.host) { const rt = new THREE.WebGLRenderTarget(8, 8), r0 = renderer.getRenderTarget(); for (const k in DESTRUCTION.MATERIALS) DK.fragments.burst(k, { x: 0, y: 0, z: 0, idx: -1, y0: 0, n: 1 });
    renderer.setRenderTarget(rt); renderer.render(scene, VIEWS[0].cam); renderer.setRenderTarget(r0); DK.fragments.reset(); rt.dispose(); }
  // One or two players: as many views. With two, each has their device. Set in the menu: called during a race, we come back to it.
  // Each one's device comes from the sign-up screen (PLACES); the mode and difficulty are re-read from the preferences for this number of players. The comparison styles (?style=) stay with one view.
  const players = n => {
    n = ST ? 1 : clamp(n | 0, 1, 4); if (state !== 'title') toMenu(); ins = false;
    while (VIEWS.length > n) removeView(); while (VIEWS.length < n) freshView();
    if (n > 1) { while (PLACES.length < n) PLACES.push(''); PLACES.length = n; } // one seat per player; those of extra players are returned
    VIEWS.forEach((vu, i) => { vu.periph = n > 1 ? PLACES[i] : ''; });
    const Lm = n > 1 ? MODES2 : MODES; mode = CHALLENGE_DEF && n < 2 ? 'solo' : Lm.find(m => pref(cacheKey('mode'), '') === JSON.stringify(m)) || 'raceCase'; diff = clamp(+pref(cacheKey('diff'), 1) | 0, 0, DIFF.length - 1); rules();
    COM = n > 1;
    resize();
  };
  { const n = +(Q.get('players') || pref('vpr7.joueurs', '1')); if (n > 1 && !CHALLENGE_DEF && !NET.role) players(n); } // the menu preference; ?players=1 or 2 in the address takes precedence, without touching it (captures in ?auto). A challenge link opens in solo
  // display: shifts the cars by dec seconds (and the traffic clock) for the frame; rends puts them back where the physics left them, unless someone moved them in the meantime
  const SHOWNV = [];
  let decT = 0; // out of a race the traffic no longer moves after the finish (tTraffic), the cars do
  const trucks = () => M.traffic && state !== 'title' ? traffic(T, tTraffic) : NOTRUCK, NOTRUCK = [];
  const poster = (cars, dec, traffic) => { SHOWNV.length = 0; if (!(dec > 0)) return dec; decT = traffic ? dec : 0; tTraffic += decT;
    for (const c of cars) { const x = c.x + c.vx * dec, z = c.z + c.vz * dec, th = c.th + (c.air ? 0 : (c.yaw || 0) * (Math.sign(c.vf) || 1) * dec); SHOWNV.push(c, c.x, c.z, c.th, x, z, th); c.x = x; c.z = z; c.th = th; }
    return dec; };
  const renders = dec => { if (!(dec > 0)) return; tTraffic -= decT;
    for (let i = 0; i < SHOWNV.length; i += 7) { const c = SHOWNV[i]; if (c.x === SHOWNV[i + 4] && c.z === SHOWNV[i + 5] && c.th === SHOWNV[i + 6]) { c.x = SHOWNV[i + 1]; c.z = SHOWNV[i + 2]; c.th = SHOWNV[i + 3]; } } SHOWNV.length = 0; };
  function frame(now) {
    const real = state === 'pause' ? 0 : clamp((now - last) / 1000 || 0, 0, 0.1), dt = slowT > 0 ? real * (1 - 0.7 * Math.min(1, slowT / 0.25)) : real; slowT -= real; last = Math.max(last, now); // paused, time stops, the image stays
    if (state === 'count') {
      count = online() ? NET.countdown() : count - dt; const k = Math.ceil(count); // one second per digit; online, shared, and 4 while waiting for someone
      if (count <= 0) { state = 'race'; goT = 0.8; SOUND.beep(880); SOUND.crash(); if (!race) launch(VIEWS[0].self, T, VIEWS[0].rev); if (VIEWS.some(vu => vu.rev >= LAUNCH.lo && vu.rev <= LAUNCH.hi)) SOUND.boost(); } // (in a race stepRace does it, for everyone)
      else if (k !== shown && k < 4) { shown = k; SOUND.beep(440); }
    }
    if (goT > 0) goT -= dt;
    if (demo) { if (!outTarget && (demo.t += dt) > DEMO_DUR) demoNext(); } else if (demoPossible() && (inactive += dt) > DEMO_WAITING) demoLaunch(); else if (state !== 'title') inactive = 0;
    LIGHTS.forEach((m, i) => m.color.setHex((TH.startLine[4] || [0x3a0810, 0xff2030, 0x30ff60])[goT > 0 ? 2 : state === 'count' && shown && shown <= 3 - i ? 1 : 0])); // th.startLine[4]: [off, lit, go], over the colours of the shape itself (extinction: amber) // countdown 3, 2, 1: one more light at each digit; green at GO
    for (const c of PER.poll({ menu: home || state === 'title' || state === 'pause' || leaving >= 0 || ses.raceEnd, home, two: two(), zones: touchZones() })) command(c); if (ins) inscription(); else if (two()) gamepads2();
    for (const vu of VIEWS) { // each player's input, read from their device; the autopilot drives in ?auto and once the player has arrived (its input then only serves the brake lights and the sound)
      const k = PER.entering(vu.periph, Math.hypot(vu.car.vx, vu.car.vz), dt); if (demo && (k.gas || k.brake || k.hand || k.nitro || k.back || k.steer)) { if (!outTarget) demoEnd(); } // in demo: touching the wheel or pedals returns control
      vu.inp = state === 'race' ? (AUTO || demo || ses.raceEnd || vu.finished ? autopilot(vu.car, T, 1, race ? [] : trucks()) : k) : { steer: 0, gas: 0, brake: 0, hand: false };
      if (state === 'count' && count < 3) vu.rev = clamp(vu.rev + (k.gas > 0.3 ? dt / 1.1 : -dt / 0.9), 0, 1); else if (race && race.t < LAUNCH.late) vu.inp.rev = vu.rev; // throttle pressed as the 1 comes up: in the green at GO
      vu.gas = state === 'count' ? k.gas : vu.inp.gas; vu.hit = vu.bump = vu.land = 0;
    }
    if (!two() && !ses.raceEnd && !VIEWS[0].finished) VIEWS[0].self.manual = manual1(); // the touch screen comes and goes during a race; past the finish the autopilot shifts by itself
    const J = VIEWS[0], inp = J.inp, car = J.self; // player 1: its smoothed height and light serve the scene's effects; its car is the one from the game outside races
    moMaj(); // (the previous frame's state: one frame late, invisible)
    for (acc += dt; acc >= H; acc -= H) {
      const dmgL = race && state === 'race' ? race.cars : [car]; dmgL.forEach((c, i) => { DMGV[i * 2] = c.vx; DMGV[i * 2 + 1] = c.vz; }); // damage: the speed before the step, to know where an impact comes from
      // in a race, sim.js moves everyone forward, with one input per human; null input: the BOTS drive this player's car (?auto, or once arrived)
      if (race && state === 'race') { if (online()) NET.step(race, AUTO || VIEWS[0].finished ? null : VIEWS[0].inp, H); else { for (let i = 0; i < race.h; i++) INS[i] = AUTO || demo || VIEWS[i].finished ? null : VIEWS[i].inp; stepRace(race, INS, H); }
        if (!(online() && NET.still)) { tTraffic += H; const e = race.t - tTraffic; tTraffic += Math.abs(e) > 0.25 ? e : e * 0.05; } // (an online guest's race.t is corrected by the host, by a step or two at a time: the trucks shown slide to it)
      } else { if (state === 'race') backOnTrack(car, inp, T, trucks(), H); step(car, inp, T, H); if (M.traffic && state === 'race') hitTraffic(car, T, tTraffic); if (T.crocs && state === 'race' && !AUTO && !demo) bite(car, T, H); }
      dmgT += H; dmgL.forEach((c, i) => { if (state === 'race') damage.car.follow(c); // the impact messages of sim.js: the damage (in a race only), then the shake and the sound of the views that follow the car
        for (const m of impacts(c, T, DMGV[i * 2], DMGV[i * 2 + 1])) { if (state === 'race' && !(race && race.hits)) for (const D of DMGS) if (D.impact && (!REAL || D === damage.car)) D.impact(m); for (const vu of VIEWS) if (vu.car === c) { vu.hit = Math.max(vu.hit, m.force); if (m.source === 'vehicle') vu.bump = Math.max(vu.bump, m.force); } } });
      for (const vu of VIEWS) vu.land = Math.max(vu.land, vu.car.land); // image jolts, per view (its shake) ; shortcut: a car-to-car impact reuses the wall-impact effects (sparks on the wall side), to split if it shows
      if (state === 'race' && !ses.raceEnd) { // end of race, lap completed, Drift over: the session decides, we show and play it
        if (!race) tTraffic += H; const ev = ses.stepSec(car, H);
        for (const i of ev.arrived) if (VIEWS[i]) { VIEWS[i].finished = true; SOUND.arrival(race.cars[i].pos); } // online, the other humans have no view here
        if (ev.ending) { tEnd = performance.now(); ses.enclosed(); } // tournament: the round ends at the finish; a single screen shows the race and the overall standings
        if (ev.lapRun) { VIEWS[0].result = { ...ev.lapRun, T: 5, b: summary(VIEWS[0]) }; if (ev.ghostRun) padSaid('FANTÔME : ' + labelF()); SOUND.stinger(ev.lapRun.rec); } // lap time, shown for 4 s
        if (ev.glisse) SOUND.stinger(ses.glEnd.rec);
      }
    }
    // the image shows each car at the frame's instant and not at the last 1/120 s step: the remainder (acc) is advanced at its speed, rendered at the next step (poster / renders, at the end of the frame).
    // Without it the motion judders whenever the screen does not refresh at a divisor of 120 Hz (144 Hz: one frame in six does not advance; 60 Hz hesitating: 1 or 3 steps) — regularity() of tools/perf.js
    const SHOWN = poster(race ? race.cars : VIEWS.map(v => v.self), state === 'race' && !(online() && NET.still) ? acc : 0, race || !ses.raceEnd);
    if (COM && race && race.elim && state === 'race') for (const vu of VIEWS) { const self = vu.self; // two players, eliminated player for 3 s: their view switches to the leader, and follows if the leader changes
      if (self.out && race.t - self.out > 3) { const m = race.cars.find(c => c.pos === 1); if (vu.car !== m) { vu.car = m; vu.cth = m.th; vu.carY = m.y; vu.spec = true; } } }
    const beat = SOUND.beat, pulse = SOUND.pulse; // beat synced to the kick
    // smoothed state of each view, before touching the scene: shake, displayed RPM, height and attitude of the followed car, camera heading, nitro and tunnel fades
    for (const vu of VIEWS) { const c = vu.car, [tg, rl] = attitude(c, Math.max(0, SHOWN));
      if (vu.hit > 8) vu.stun = 0.7; if (vu.land > 7) vu.stun = Math.max(vu.stun, M.softLand ? 0.16 : Math.min(0.45, (vu.land - 6) * 0.08)); if (sceneryTick && sceneryTick.jolt && !calm.matches) vu.stun = Math.max(vu.stun, sceneryTick.jolt()); vu.stun -= dt; if (M.softLand) landed(vu, dt); // a hard landing shakes too; tick.jolt(): so does what the scenery blows up nearby (berlin)
      vu.up = drivetrain(vu, dt, vu.gas);
      { const [df, dr] = tilt(T, c), ax = Math.cos(c.th), az = Math.sin(c.th), q = (df * (c.vx * ax + c.vz * az) + dr * (c.vz * ax - c.vx * az)) * dt; if (q && !c.air) { vu.cy += q; vu.ly += q; } if ((M.fallCam || c.cast) && c.air) { vu.cy += c.vy * dt; vu.ly += c.vy * dt; } } vu.carY = rideY(T, c, Math.max(0, SHOWN)); // q: the slope of craters (M.dents, M.bowls), zero on a map without them, added to the two smoothed heights of the camera (cy, ly), which lagged 1.7 m behind a car diving into a crater
      vu.pitch += (tg - vu.pitch) * Math.min(1, dt * 10); vu.roll += (rl - vu.roll) * Math.min(1, dt * 10); // pitch and roll (slope, wall, flight): on their own line, a comment had swallowed them
      if (REAL) { if (vu.twC === c) vu.cth += (c.twist || 0) - vu.tw; vu.twC = c; vu.tw = c.twist || 0; } // the turn the road itself gives the car swings nothing
      if (state === 'title') vu.cth += dt * 0.22; else vu.cth += wrap(c.th - vu.cth) * Math.min(1, dt * 6); // in the menu, the camera orbits the car to show the map
      if ((vu.lookT -= dt) < 0) { const k = Math.exp(-dt * 5); vu.lookA *= k; vu.lookP *= k; } // mouse still for 2.5 s: the camera returns behind the car
      vu.nit = clamp(vu.nit + (c.boost > 0 ? dt / 0.7 : -dt / 1.1), 0, 1); vu.mg += ((c.punch > 0 ? 1 : 0) - vu.mg) * Math.min(1, dt * (c.punch > 0 ? 9 : 3)); // nitro: 0.7 s to enter, 1.1 s to exit; the mega boost opens the view at once
      vu.lm += ((sceneryTick && sceneryTick.indoor ? Math.max(zone(c.idx, 10), sceneryTick.indoor(c.idx)) : zone(c.idx, 10)) - vu.lm) * Math.min(1, dt * 8); // tick.indoor(i): 0..1, a hall or underground the scenery builds itself (area51) darkens, adapts the eye and sounds like a tunnel; without it, the engine tunnel alone // light: neon night ↔ interchange on red alarm, beating with the music
    }
    const { carY, lm } = J;

    // the scene, once for all views: the cars (they follow the terrain), the effects, the ghost, the sound
    opps.forEach((g, i) => {
      const c = race && race.cars.find(c => c.k === i); g.visible = !!c && !portion(c) && !((c.shield > 0 || c.out && race.t - c.out > 3) && now / 120 & 1); if (!c) return; // an eliminated car pulls over, blinks, then disappears; one just put back on the track blinks while protected
      const [t, ro] = attitude(c, Math.max(0, SHOWN)), y = rideY(T, c, Math.max(0, SHOWN));
      g.rotation.order = 'YZX'; g.position.set(c.x, y, c.z); g.rotation.set(ro, -c.th, t); carried(g, c);
      if (i < 3) { const u = g.userData, v = c.vf || 0; u.dec = (u.dec || 0) + ((u.vf === undefined ? 0 : (u.vf - v) / Math.max(dt, 1e-3)) - (u.dec || 0)) * Math.min(1, dt * 6); u.vf = v; brakeParts(g, u.dec > 5 ? 1 : 0, v, dt); } // rivals do not expose their controls: the brake is read from the deceleration (engine braking and air drag make less than 5 m/s²)
      if (i < 3) for (let r = 1; r < 5; r++) { const st = g.children[r]; st.children[0].rotation.z -= (c.vf || 0) * dt / rr; if (r > 2) st.rotation.y = -(c.steer || 0) * 0.45; } // the rivals; the models of players 2 to 4 turn their wheels in fxCar
    });
    for (const vu of VIEWS) { const on = !vu.spec && (!vu.n || vu.car !== car); vu.hu.tr.visible = on; if (!vu.n) carG.visible = !vu.spec && !(vu.self.shield > 0 && now / 120 & 1); if (on) fxCar(vu, dt); } // (a view switched to the leader no longer places its player's car: player 2's stays a parked rival, player 1's is hidden) // each human car, with the smoothed state of its view (player 2's model has just been placed as a rival: it is placed again). Two views on the same car, in the menu: only once
    if (TH.alarm) { carMat.emissive.setRGB(0.3 * lm, 0.01 * lm, 0.03 * lm); for (const m of tunMats) m.color.setScalar((m.userData.amb || 1) * (0.75 + 0.5 * pulse)); }
    if (state === 'race' && race) for (let i = 0; i < race.cars.length; i++) { // race: the completed lap of each car, and its best (finish board); for a player, the same "lap + time" banner as in time attack, with the place (the last lap is covered by the finish ranking)
      const c = race.cars[i], vu = VIEWS.find(v => v.self === c), ln = Math.floor(c.dist / N); if (c.out || ln <= c.rl || ln > race.laps) continue;
      const lt = (c.ending || race.t) - c.rlT; c.bl = c.bl ? Math.min(c.bl, lt) : lt; c.rl = ln; c.rlT = race.t;
      if (vu && ln < race.laps) vu.result = { n: ln, t: lt, pos: c.pos, of: alive().length, T: 5, b: summary(vu) };
    }
    if (state === 'race' && race && VIEWS.length === 1 && !demo && !online() && !car.ending && !car.out) for (const c of race.cars) { // rival call-outs: an overtake in either direction
      const d = c.dist - car.dist; if (c === car || c.ending || c.out) continue; if (Math.abs(d) < 10) { if ((c.pro = (c.pro || 0) + dt) > 4) { c.pro = -30; peakAt(c, '', evtOf('squeezed')); } } else if (c.pro > 0) c.pro = 0; // stuck to the player for more than 4 s: once, then 30 s of respite
      if (Math.abs(d) < 3) continue; const dev = d > 0; if (c.dev !== undefined && dev !== c.dev) peakAt(c, dev ? 'pass' : 'double'); c.dev = dev; }
    if (state === 'race' && race && VIEWS.length === 1 && !demo && !online() && !car.ending && !car.out) { // the player's other events, already known to the engine: wall, contact, nitro, line crossing, dirt
      if (car.nWall > (car.nwv | 0)) { car.nwv = car.nWall; pickEvt(evtOf('impact'), 0.6); }
      if (car.bump > 2) { if (!car.bmp) pickEvt(evtOf('bump')); car.bmp = 1; } else car.bmp = 0;
      if (car.boost > 0) { if (!car.nit_) pickEvt(evtOf('nitro'), 0.35); car.nit_ = 1; } else car.nit_ = 0;
      if (car.lap !== car.lapV) { const n = alive().length, ev = car.lap === race.laps ? (car.pos === 1 ? 'lastLapLeading' : car.pos === n ? 'lastLapTrailing' : 'lastLap') : car.pos === 1 ? 'leading' : car.pos === n ? 'trailing' : 'spot'; if (car.lapV) pickEvt(ev === 'spot' ? TAUNTS.mapDef[M.id] : evtOf(ev)); car.lapV = car.lap; }
      if (race.t > 20 && !said.has('spot') && said.add('spot')) pickEvt(TAUNTS.mapDef[M.id]); // a scenery line around 20 s
      if (!said.has('dirty') && dirtyDe(carG).n > 0.6 && said.add('dirty')) pickEvt(evtOf('dirty'));
      if (TAUNTS.own[M.id]) for (const [at, line] of TAUNTS.own[M.id].zones || []) { const m = car.idx / N * T.len, d = (M.mile ? M.mile(m) : m) - at; if (d > 0 && d < 200 && spikeT <= 0 && !said.has(line) && said.add(line)) pickEvt([line]); } } // a line for the place, once a race
    if (state === 'race' && mode === 'solo') {
      const sp = ses.saves(car, carY); if (sp) J.splitMsg = { ...sp, T: 2.5 };
    }
    if (ideal && !idealM && state !== 'title') idealM = idealLine(); if (idealM) idealM.visible = ideal && state !== 'title';
    const gi = ses.tRace * 20, g0 = Math.floor(gi) * 4, gf = gi % 1, ghost = state === 'race' && mode === 'solo' && ses.traceF();
    ghostM.visible = !!ghost && g0 + 7 < ghost.length;
    if (ghostM.visible) { ghostM.material.color.set(GHOSTC[ses.ghostIdx]); ghostM.position.set(lerp(ghost[g0], ghost[g0 + 4], gf), lerp(ghost[g0 + 1], ghost[g0 + 5], gf) + ENCc.y, lerp(ghost[g0 + 2], ghost[g0 + 6], gf)); ghostM.rotation.y = -(ghost[g0 + 3] + wrap(ghost[g0 + 7] - ghost[g0 + 3]) * gf); if (REAL) ghostOn(ghost, g0, gf); }
    fxFrame(dt, now);
    // sound: engine, gearbox and tyres per player (SE.cars, one entry per view; silent if the view looks at a car other than its player's, or at the car the first view already makes audible: after an elimination, in the two-player menu); the radio, the tunnel, the rain and the ambience follow the best-placed human still racing (alone, out of race, or everyone finished: player 1). Objects stay attached to the views: nothing is allocated per frame
    const SE = J.sound || (J.sound = { cars: [] }); let Jm = J; if (race) for (const vu of VIEWS) if (!vu.finished && (Jm.finished || vu.car.pos < Jm.car.pos)) Jm = vu;
    SE.cars.length = 0; for (const vu of VIEWS) { const c = vu.car, o = vu.sj || (vu.sj = {}); o.muted = vu.spec || vu.finished || (vu !== J && !J.spec && J.car === c); o.car = c; o.sp = Math.hypot(c.vx, c.vz); o.r = Math.min(1, o.sp / TOP); o.gas = vu.gas; o.hit = vu.hit; o.bump = vu.bump; o.land = vu.land; o.up = vu.up > 0; o.down = vu.up < 0; o.rpm = vu.rpm; o.gear = vu.gear; o.load = vu.load; o.spool = vu.spool; o.dmgP = damage.car.level(c); SE.cars.push(o); }
    const cm = Jm.car, jm = Jm.sj; SE.state = state; SE.car = cm; SE.T = T; SE.lapRun = race ? Math.min(race.laps - 1, Math.max(0, Math.floor(cm.dist / N))) : 0; SE.lapCount = race ? race.laps : 0; SE.hot = hot(cm.idx, 50); SE.tun = Jm.lm; SE.amb = ambAt(cm.idx); SE.broken = broken; SE.r = jm.r; SE.ru = Jm.ru; SE.sp = jm.sp; SE.hit = jm.hit; SE.bump = jm.bump; SE.finished = ses.raceEnd || VIEWS.every(v => v.finished); // finished: the radio fades behind the finish board and the cars fall silent (online, without waiting for the others)
    { const s = S[cm.idx], L = roadEdge(s, cm.d) - 1.1; SE.intoWall = Math.sign(cm.d) * clamp(1 - (L - Math.abs(cm.d)) / 5, 0, 1); } // the edge we hug (+ right): its echo answers louder
    { const fx = Math.cos(cm.th), fz = Math.sin(cm.th), veh = [...(race ? race.cars.filter(c => c !== cm && !portion(c)) : []), ...trucks()]; // the two other nearest vehicles, which we hear
      SE.otherCars = veh.map(c => [c, Math.hypot(c.x - cm.x, c.z - cm.z)]).filter(a => a[1] < 150).sort((a, b) => a[1] - b[1]).slice(0, 2).map(([c, d]) => {
        const dx = c.x - cm.x, dz = c.z - cm.z, rx = c.vx - cm.vx, rz = c.vz - cm.vz, cam = c.lane !== undefined;
        // out of direct sight (occ 0..1): the straight line to it leaves the road (facades, walls, the bend's mountain); we measure how far it strays from the axis, beyond the half-width
        let i = cm.idx, di = (c.idx - i + N) % N, occ = 0; if (di > N / 2) { i = c.idx; di = N - di; }
        for (let q = 0; q <= di && occ < 1; q += 3) { const s = S[(i + q) % N]; occ = Math.max(occ, clamp((Math.abs((s.x - cm.x) * dz - (s.z - cm.z) * dx) / Math.max(d, 1) - s.w) / 10, 0, 1)); }
        return { lat: dz * fx - dx * fz, fwd: dx * fx + dz * fz, dist: d, vr: -(rx * dx + rz * dz) / Math.max(d, 1), vrel: Math.hypot(rx, rz), rpm: cam ? 1500 : c.rpm, lorry: cam, occ }; }); }
    SOUND.frame(dt, SE); broken.length = 0;
    if (state !== 'title') radioT -= dt; // the station announcement blinks 2.5 s (one radio for all views)
    for (const vu of VIEWS) viewFrame(vu, dt, now);
    if (COM) { // two players: a crisp 2-pixel line straddling both views
      renderer.setScissor(0, (HH - 1) * KL, VIEWS[0].w * KL, 2 * KL); renderer.setClearColor(C); renderer.clear(true, false, false); renderer.setClearColor(0);
    }
    renders(SHOWN);
  }
  // One view: the camera behind its car (lower, closer and wider-angle with speed), then everything in the scene that depends on who is looking
  // (sky, moon and its shadow, fog, dynamic light, distant lights, rain), its HUD, the scene in its target and the final pass.
  const ORB = new THREE.Color(TH.orb.col), RAYS = 0.25; // RAYS: strength of the light rays (final pass)
  // M.softLand: the car lands without losing speed, and the view says so: for a second it drops to the ground and widens, as if thrown forward. push: what the landing gives, fading; surge: what the view shows of it, eased in over 0.1 s
  function landed(vu, dt) {
    const c = vu.car;
    if (vu.land > 7) { if (!calm.matches) vu.push = Math.min(1, vu.land / 20); if (!GRAIN && !(FIT && FIT.ownDust)) for (let i = 0; i < 14; i++) { const s = i & 1 ? 1 : -1, a = c.th + s * (0.5 + Math.random()), v = 4 + Math.random() * 9; SMOKE.emit(c.x + Math.cos(a) * 1.4, c.y + 0.3, c.z + Math.sin(a) * 1.4, c.vx * 0.8 + Math.cos(a) * v, 0.8 + Math.random() * 2, c.vz * 0.8 + Math.sin(a) * v); } }
    if (T.lip) for (const o of race ? race.cars : [c]) { const up = o.air ? o.hang : 0; if (up && !o.thrown) for (let i = 0, s = S[o.idx]; i < 16; i++) (POUS || SMOKE).emit(o.x + jit(1.5), o.y + 0.2, o.z + jit(1.5), o.vx * 0.7 - s.tz * up * 3 + jit(5), 3 + Math.random() * 7, o.vz * 0.7 + s.tx * up * 3 + jit(5)); o.thrown = up; } // the lip of a half-pipe throws snow after the one it throws
    vu.push *= Math.exp(-dt * 2.6); vu.surge += (vu.push - vu.surge) * Math.min(1, dt * 14);
  }
  function viewFrame(vu, dt, now) {
    const { cam, car, carY, pitch, roll, lm, cth, stun, lookA, lookP, rainO, splP, splA, splD, inp } = vu, pulse = SOUND.pulse, G = model(car);
    if (sceneryTick && sceneryTick.view) sceneryTick.view(car); // the scenery that depends on the followed car (wangan: the coaster moves forward from one lap to the next), set for each view before its render
    const sp = Math.hypot(car.vx, car.vz), r = Math.min(1, sp / TOP), fx = Math.cos(car.th), fz = Math.sin(car.th), air = car.y - yAt(car); // air: height above the ground
    const rc = vu.rc += (Math.min(1, sp * 3.6 / M.dial[1]) - vu.rc) * Math.min(1, dt * 3); // camera framing (setback, field): proportional to speed from standstill to the car's peak on the map (M.dial), smoothed over ~0.3 s, no threshold
    const ru = vu.ru += ((state === 'race' && !calm.matches && !(T.stunts && (T.real[car.idx].stunt || car.cast || car.shot > 0)) ? rush(M, sp) : 0) - vu.ru) * Math.min(1, dt * 3); // the speed effect: its strength follows the speedometer (rush in sim.js), smoothed over ~0.3 s; never with reduced motion
    const st = under(T, car), up = vu.climb = vu.climb + ((car.air ? 0 : clamp(st.sl * Math.sign(car.vx * st.tx + car.vz * st.tz), 0, 0.3)) - vu.climb) * Math.min(1, dt * 5); // the climb under the car (rise per metre), smoothed over 0.2 s
    const hang = vu.hang = (vu.hang || 0) + ((car.hang && car.air ? 1 : 0) - (vu.hang || 0)) * Math.min(1, dt * 3); // above the lip of a half-pipe (M.lip): level, further, higher, looking down into it, eased over 0.3 s
    const nitE = vu.nit * vu.nit * (3 - 2 * vu.nit); // nitro: smooth start and end (widened field and vignette)
    const cx = Math.cos(cth + lookA), cz = Math.sin(cth + lookA), back = 6.4 - (M.steady ? 0.3 : 1) * (rc + ru) + 3.2 * up - (M.camBack || 0) + 3 * hang; // COM: half a metre higher in split screen, where the car hides more of a strip. Low, close camera: the ground scrolls in inverse proportion to its height, which is what gives the sense of speed. With speed it comes closer as the field widens: the car keeps its size instead of shrinking away
    let px = car.x - cx * back, pz = car.z - cz * back;
    const s = S[(car.idx - 4 + N) % N], nx = -s.tz, nz = s.tx, d = (px - s.x) * nx + (pz - s.z) * nz, o = Math.abs(d) - (roadEdge(s, d) - 0.8);
    if (o > 0 && !insidePlace(T, px, pz) && !s.closed) { px -= nx * Math.sign(d) * o; pz -= nz * Math.sign(d) * o; } // the camera stays between the walls (on a plaza where you drive everywhere, it follows)
    const vib = () => Math.random() * 2 - 1, shake = M.steady ? 0 : 0.035 * clamp((ru - 0.75) / 0.25, 0, 1) ** 2, impact = stun > 0 ? stun * 0.35 : 0; // vibration drawn each frame (sines faster than 30 Hz fold back on screen as a slow roll); impact: brief, sharp. Only the top quarter of the speed effect vibrates: lower, the image trembled all lap long on fast maps. Nothing else shakes the camera
    // the camera follows the ground under it, without dropping into a pit the car flies over (±2.5 m around the car's ground), rises with the car in flight and leans with it on a wall
    const y0 = yAt(car), yGround = k => clamp(yAt(car, k), y0 - 2.5, y0 + 2.5) + air;
    const pc = T.dent ? yAt({ idx: car.idx, x: px, z: pz, d: car.d, y: car.y }) + 1.5 : s.y + wallFace(s, (px - s.x) * nx + (pz - s.z) * nz) + 1.5; // (craters, M.dents and M.bowls: the ground where the camera is, which a crater puts under the ribbon or above the car) // above the wall where the camera is (car high on the wall, camera pushed out towards its top: it went under it)
    // smoothed heights: glued to the car, the camera jumped at takeoff and dropped sharply on landing; softer in flight (~0.4 s) than on the ground (~0.1 s, the slope is still followed). Gap > 20 m (start, reposition): we snap straight to it
    const ky = Math.min(1, dt * (car.air ? 2.5 : 10)), smoothNoise = (k, t) => (vu[k] = Math.abs(t - vu[k]) < 20 ? vu[k] + (t - vu[k]) * ky : t);
    const late = up * sp / 10; // climbing, those heights trail the road by the smoothing's 0.1 s: half a metre and more at speed, and the car hid the road (back: the camera leans back with the slope too)
    const yc = Math.max(smoothNoise('cy', yGround(-3) + late), yAt(car, -3) + 0.8 - (M.camH || 3.2)), yl = smoothNoise('ly', yGround(5) + late); // never under the road at the camera's position
    cam.position.set(px + vib() * shake + (Math.random() - 0.5) * impact, Math.max(pc, yc + (M.camH || 3.2) + (COM ? 0.5 : 0) + lookP - 1.1 * vu.surge + 1.8 * hang) + vib() * shake * 0.7 + (Math.random() - 0.5) * impact, pz);
    // M.fallCam (a map with a long fall: the Moon's crater jump): in flight the two smoothed heights get the car's vertical speed (views loop: at 30 m/s of fall their 0.4 s of lag left the car 12 m under the frame),
    // and the camera looks down the trajectory (vu.dive: the slope of the flight, eased in and out over ~0.3 s, so it comes back level after the landing); the same for a car fired by a launcher (c.cast). Other maps: dive stays 0
    const dive = vu.dive = (vu.dive || 0) + (((M.fallCam || car.cast) && car.air ? clamp(car.vy / Math.max(20, sp), -0.6, car.cast ? 0.4 : 0.15) : 0) - (vu.dive || 0)) * Math.min(1, dt * 3);
    cam.lookAt(car.x + cx * 10, yl + 4.3 - (M.camH || 3.2) - 0.4 * (rc + ru) - (COM ? 1 : 0) + 6 * dive - 2 * hang, /* lower as the camera is higher or closer: the car stays whole in the frame */ car.z + cz * 10); cam.rotateZ(-0.6 * roll * (1 - hang)); cam.rotateX(vib() * shake * 0.12); cam.rotateY(vib() * shake * 0.08); // (the image itself jerks, by a quarter of a degree at most)
    const mv = REAL && moveOf(car), at = mv ? vu.at = new V3(car.x, carY, car.z).applyMatrix4(mv) : car;
    if (mv) { // the same picture, turned with the road: over 0.15 s, so that a fast change of the surface is seen as one
      const q = new THREE.Quaternion().setFromRotationMatrix(mv), was = vu.mq; if (!was || was.c !== car || was.angleTo(q) > 1) vu.mq = q; else vu.mq = was.slerp(q, 1 - Math.exp(-dt / 0.15)); vu.mq.c = car;
      cam.position.sub(tmp.set(car.x, carY, car.z)).applyQuaternion(vu.mq).add(at); cam.quaternion.premultiply(vu.mq);
      const fw = vu.fw = (vu.fw || 0) + ((car.fall > 0 ? 1 : 0) - (vu.fw || 0)) * Math.min(1, dt * 6); // a car that falls off a stunt (M.stunts) is watched from behind, upright, 12 m away
      if (fw > 0.01 && T.stunts && car.fallB) { const t = T.real[car.fallB].t, q0 = cam.quaternion.clone(); cam.position.lerp(tmp.set(at.x - t[0] * 12, at.y + 4, at.z - t[2] * 12), fw); cam.lookAt(at); cam.quaternion.slerp(q0, 1 - fw); } }
    cam.fov = 62 + (M.steady ? 10 * rc + 2 * ru : 20 * rc + 12 * ru) + 3 * car.slide + 8 * nitE + 10 * vu.mg + 14 * vu.surge; // the wide angle of the speed effect: the tunnel effect, which the nitro widens further, and the mega boost even more
    const photo = window.__g.view; // shortcut: debug console only, __g.view = [angle° around the car, distance, height, field° (45 by default)] to inspect the model; replace with a real photo mode if one is wanted
    if (photo && photo.p) { cam.position.set(...photo.p); cam.lookAt(...photo.l); cam.fov = photo.f || 45; } // or { p: position, l: point looked at, f: field° } in the world: tools/build-menu-previews.js flies over the track
    else if (photo) { const a = car.th + photo[0] * Math.PI / 180; cam.position.set(car.x + Math.cos(a) * photo[1], carY + photo[2], car.z + Math.sin(a) * photo[1]); cam.lookAt(car.x, carY + 0.7, car.z); if (mv) cam.applyMatrix4(mv); cam.fov = photo[3] || 45; }
    cam.updateProjectionMatrix();
    // tick.glare(car): for an instant another light takes the place of the sun and throws the shadows of what moves its own way: { k: 0..1, sun: the share the sun has found again, dir, col }, null the rest of the time (extinction: the flash of the impact)
    const glare = sceneryTick && sceneryTick.glare ? sceneryTick.glare(car) : null, stepL = sunFollow(at, mv ? at.y : 0, glare && glare.k > 0 ? glare : null), kAft = afterLight(car), fogR = i => AF ? lerp(TH.fogD[i], AF.fogD[i], kAft) : TH.fogD[i];
    // fog and sky: neon night ↔ tunnel; lightning: double flash on the sky and the lighting (the thunder starts from fxFrame)
    scene.fog.color.copy(FOG_OUT).lerp(FOG_IN, lm); scene.fog.near = fogR(0) * FAR; scene.fog.far = fogR(1) * FAR * (HAZE ? HAZE[car.idx] : 1);
    let kBr = 0; for (const [z, n0, n1] of hazeZ) { const k = z(car.idx, 90); if (k > 0) { scene.fog.near = lerp(scene.fog.near, n0, k); scene.fog.far = lerp(scene.fog.far, n1, k); kBr = Math.max(kBr, k); } }
    const farOut = scene.fog.far; LUX.uFogOC.value.copy(FOG_OUT); LUX.uFogOR.value.set(scene.fog.near, farOut); scene.fog.near = lerp(scene.fog.near, 15, lm); scene.fog.far = lerp(farOut, 320, lm); // the outdoor fog, kept for what is outdoors (indoor mask); the camera's own slides to the tunnel's
    { const far = Math.min(TH.isFar > 9000 ? TH.isFar : 3000 /* above 9000: a whole valley seen from a summit */, Math.max((INDOOR ? farOut : scene.fog.far) * 1.5, TH.isFar || 0)), kf = far * 0.95 / 2500; // the camera no longer draws beyond the fog; sky (2 500 m) and orb (2 000 m) are brought back within range; th.isFar: minimum range of the maps whose far objects outside the fog (fog: false: dam peaks, silhouettes and touge halo) exceed 1.5 × the fog
      if (far !== cam.far) { cam.far = far; cam.updateProjectionMatrix(); }
      sky.position.copy(cam.position); sky.scale.setScalar(kf); sunDisc.position.copy(cam.position).addScaledVector(SD, 2000 * kf); sunDisc.scale.set(TH.orb.imgSize * kf, TH.orb.imgSize * kf, 1); }
    headlightsV = Math.max(TH.headlights, (TH.headlightsHaze || 0) * kBr, (TH.headlightsTunnel || 0) * lm); nightV = headlightsV / 2.6;
    if (veilHaze) { veilHaze.visible = kBr > 0.01; veilHaze.position.copy(cam.position); veilHaze.material.opacity = Math.min(1, kBr * 1.6); veilHaze.material.color.copy(scene.fog.color); } // th.haze: a bank of fog over part of the track layout
    skyMat.color.copy(WHITE); // the sky keeps its colour under the tunnel: daylight is seen through the mouth and the openings
    const fl = flashT > 0 && lm < 0.5 ? ((flashT * 14 | 0) & 1 ? 1 : 0.3) : 0;
    hemi.intensity = Math.PI * ((AF ? lerp(TH.hemi[2], AF.hemi[2], kAft) : TH.hemi[2]) + 3 * fl); // sun and sky no longer fade with the camera: the indoor mask darkens what is under the tunnel, pixel by pixel (th.tun.day: share kept there) // × π: three r155+ no longer has "inherited" intensities // in a tunnel, sky and orb fade: only the fixtures remain skyMat.color.multiplyScalar(1 + 2.5 * fl); scene.fog.color.lerp(FLASH, 0.45 * fl);
    LUX.uSunD.value = LD; if (glare) { const k = glare.k; if (k > 0) sun.color.copy(glare.col); sun.intensity = k > 0 ? Math.PI * 5.5 * k : sun.intensity * glare.sun; hemi.intensity *= 1 + 0.5 * k; skyMat.color.lerp(glare.col, 0.5 * k).multiplyScalar(1 + 0.5 * k); scene.fog.color.lerp(glare.col, 0.55 * k); }
    beams.forEach((b, i) => b.rotation.set(0, Math.atan2(cam.position.x - b.position.x, cam.position.z - b.position.z), Math.sin(now * 0.0004 * (i % 3 + 1) + i) * 0.5)); // the spotlight beams face the camera
    // dynamic light: headlights, the car's shadow box, reflections, then the list of fixtures
    const cp = Math.cos(pitch);
    const dmgP = G.userData.dmgP, hs = (dmgP.ph[0] - dmgP.ph[1]) * 0.55; // one headlight broken: the beam comes from the other, at half strength; both: nothing
    LUX.uCam.value = cam.position; LUX.uHP.value.set(car.x + fx * 1.9 - fz * hs, carY + 0.62, car.z + fz * 1.9 + fx * hs); LUX.uHD.value.set(fx * cp, Math.sin(pitch), fz * cp); LUX.uHC.value.copy(HCB).multiplyScalar(headlightsV * (1 - (dmgP.ph[0] + dmgP.ph[1]) / 2));
    if (mv) { LUX.uHP.value.applyMatrix4(mv); LUX.uHD.value.transformDirection(mv); }
    if (cones) { cones.visible = kBr > 0.02; cones.material.opacity = 0.14 * kBr * (1 - (dmgP.ph[0] + dmgP.ph[1]) / 2); cones.position.copy(LUX.uHP.value); cones.rotation.set(0, Math.atan2(fx, fz), 0); }
    G.updateMatrixWorld(); boxM.copy(G.matrixWorld).multiply(BOX).invert().toArray(LUX.uBox.value, 0); let nb = 1, no = 0; // G: the view's car model, first shadow box; the two nearest cars follow (below)
    LUX.uSunC.value.copy(SUNC); if (glare) { if (glare.k > 0) LUX.uSunC.value.copy(glare.col).multiplyScalar(5.5 * glare.k); else LUX.uSunC.value.multiplyScalar(glare.sun); } LUX.uHz.value.copy(ORB).sub(FOG_OUT).multiplyScalar(FOG_OUT.g > 0.4 ? Math.min(1.25, 5 * (1 - SD.y) ** 2) * (1 - lm) * (1 - kBr) * (1 - kAft) : 0); // only a daylight haze takes the tint: the night fogs (and the moon's black one) are all under 0.25
    LUX.uSky.value.copy(scene.fog.color); LUX.uRes.value.set(TRB ? vu.rw / 2 / TRB : 0, RH / 2 / TRB);
    let nl = 0; const hung = (g, k) => { const a = LAMP.at(g, tmp); g.localToWorld(tmp); put(tmp.x, tmp.y, tmp.z, LAMP.c, -LAMP.range, LAMP.k * k); return a; }; // the lamp of a vehicle: where it is this very frame
    const LP = LUX.uLP.value, LC = LUX.uLC.value, put = (x, y, z, c, r, k) => { if (nl < NL) { const m = k * BRIGHT_GAIN; const o = nl * 4; LP[o] = x; LP[o + 1] = y; LP[o + 2] = z; LP[o + 3] = r; LC[nl * 3] = c.r * m; LC[nl * 3 + 1] = c.g * m; LC[nl * 3 + 2] = c.b * m; nl++; } };
    if (LAMP) { const a = hung(G, 1); LUX.uHP.value.copy(tmp); LUX.uHD.value.applyAxisAngle(G.up, a); } // its glow all round, and the little it throws ahead turns with it
    const near = (c, x, y, z, ...a) => { if (mv) { tmp.set(x, y, z).applyMatrix4(c === car ? mv : moveOf(c)); x = tmp.x; y = tmp.y; z = tmp.z; } put(x, y, z, ...a); }; // a light that goes with c
    near(car, car.x - fx * 4.4, carY + 0.35, car.z - fz * 4.4, RED, -9, nightV * (inp.brake || car.frA ? 2.4 : 0.45) * (1 - (dmgP.fe[0] + dmgP.fe[1]) / 2)); // rear lights (minus the broken ones): they tint what follows, more so when braking
    if (L.neon) near(car, car.x, carY + 0.3, car.z, NEONC, -5.5, nightV * (0.8 + 0.4 * pulse)); // underbody neon
    // brief bursts, three slots at most taken from the fixed fixtures: the spark spray against a wall (orange, fades out in 0.2 s; placed between the body and the wall: inside the car's shadow box it would light nothing, behind the wall it would face away from its face; above the roof, the body does not hide the road), the nitro flame (blue, flickers), the storm flash (falls from above, covers everything)
    vu.ec = inSnow(car) ? 0 : Math.max((vu.ec || 0) - dt * 5, vu.hit > 3 ? 1.5 : car.rub && sp > 8 ? 0.8 + 0.4 * Math.random() : 0);
    if (vu.ec > 0) { const s = S[car.idx], sg = Math.sign(car.d); const o = ENCt.z / 2 + 0.1; near(car, car.x - s.tz * sg * o, carY + 1.6, car.z + s.tx * sg * o, ETIN, 12, vu.ec * 4 * (0.5 + nightV)); }
    // car lights (rear, neon, nitro): without the shadow box. Low and very close to it, they projected it as crisp rectangles onto the road and the walls around (especially the nitro while drifting, the box sideways)
    if (car.boost > 0 && FIT) near(car, car.x + fx * FIT.fire[0], carY + FIT.fire[1], car.z + fz * FIT.fire[0], ETIN, 12, (car.punch > 0 ? 6 : 2.5) * (0.5 + nightV) * (0.8 + 0.4 * Math.random()));
    else if (car.boost > 0) near(car, car.x - fx * 3.2, carY + (BOAT ? 1.4 : 0.45), car.z - fz * 3.2, BOAT ? ETIN : BLUE, -10, (car.punch > 0 ? 6 : 2.5) * (0.5 + nightV) * (0.8 + 0.4 * Math.random()));
    if (fl) put(car.x + 30, carY + 70, car.z - 20, FLASH, 140, 2.2 * fl);
    // the two nearest vehicles (opponents, or traffic trucks): a headlight beam in front, red lights behind
    const d2 = c => (c.x - car.x) ** 2 + (c.z - car.z) ** 2;
    const veh = [...(race ? race.cars.filter(c => c !== car && !portion(c)) : []), ...trucks()];
    let nf = 0; veh.forEach(c => { if (d2(c) < 1600 || c.last === false) return; const i = nf++, ax = Math.cos(c.th), az = Math.sin(c.th), k = c.lane === undefined, ar = k ? ENCt.x / 2 + 0.05 : c.half + 0.2, l = k ? ENCt.z / 2 - 0.3 : 1; // on the rear of the body, or of the trailer
      const m = mv && moveOf(c); for (const s of [-1, 1]) lightsP.set((tmp.set(c.x - ax * ar - az * l * s, c.y + (k ? 0.7 : 1.3), c.z - az * ar + ax * l * s), m ? tmp.applyMatrix4(m) : tmp).lerp(cam.position, 0.01).toArray(), i * 6 + (s + 1) * 1.5); }); // 1 % towards the camera: from afar, depth no longer tells the light from the body
    lightsGeo.setDrawRange(0, nf * 2); lightsGeo.attributes.position.needsUpdate = true;
    lights.material.size = (TH.headlightsHaze ? 1 + 0.6 * kBr : 1) * 0.5 / Math.tan(vu.cam.fov * Math.PI / 360) * RH / renderer.domElement.height * renderer.getPixelRatio(); // three.js measures points on the canvas (0.5 × its height / distance); we draw into the view's target, RH lines
    for (const c of veh.sort((a, b) => d2(a) - d2(b)).slice(0, 2)) {
      const ax = Math.cos(c.th), az = Math.sin(c.th), y = c.y, av = c.lane === undefined ? 1.9 : c.nose, ar = c.lane === undefined ? 3.4 : c.half + 0.7; // a truck is longer
      const dv = c.lane === undefined ? model(c).userData.dmgP : null, kp = dv ? 1 - (dv.ph[0] + dv.ph[1]) / 2 : 1, kf = dv ? 1 - (dv.fe[0] + dv.fe[1]) / 2 : 1; // its headlights and broken lights
      if (c.lane === undefined) { const g = model(c); g.updateMatrixWorld(); boxM.copy(g.matrixWorld).multiply(BOX); }
      else boxM.makeRotationY(-c.th).setPosition(c.x + ax * (av - ar) / 2, y + (c.carrier ? 0.7 : 2), c.z + az * (av - ar) / 2).scale(tmp.set((av + ar) / 2 - 0.2, c.carrier ? 0.5 : 1.8, 1.3)); // a truck: all the length between its lights, 3.8 m high; a carrier: its chassis only, or the car on its deck would drive in its shadow
      boxM.invert().toArray(LUX.uBox.value, 16 * nb++); // its shadow box, under the fixtures and in the view's headlights
      if (kp > 0 && d2(c) < 22500) { const o = 3 * no++, m = 0.5 * headlightsV * kp; LUX.uOP.value.set([c.x + ax * av, y + 0.7, c.z + az * av], o); LUX.uOD.value.set([ax, 0, az], o); LUX.uOC.value.set([HCB.r * m, HCB.g * m, HCB.b * m], o); if (mv) { const w = moveOf(c); tmp.fromArray(LUX.uOP.value, o).applyMatrix4(w).toArray(LUX.uOP.value, o); tmp.fromArray(LUX.uOD.value, o).transformDirection(w).toArray(LUX.uOD.value, o); } } // its beam, level with the road, where it points, at half the strength of the view's (three beams overlap on the road); beyond 150 m it reaches nothing in view
      if (LAMP && c.lane === undefined) hung(model(c), 0.7);
      near(c, c.x - ax * ar, y + 0.7, c.z - az * ar, RED, 9, (c.lane === undefined && model(c).userData.fr ? 2.4 : 1.4) * nightV * kf);
      if (L.neon && race && (c.k < 0 || c.k >= 3)) near(c, c.x, y + 0.3, c.z, NEONC, 5.5, nightV * (0.8 + 0.4 * pulse)); // the other player's car keeps its underbody neon (c.k: -1 player 1, 3 player 2)
    }
    LUX.uNO.value = no;
    // fixed fixtures: the nearest along the track (those ahead count double), faded at the end of the list so that none lights up all at once
    if (car.idx !== vu.brightIdx) { vu.brightIdx = car.idx; for (const e of vu.brights) { let d = (e.l.i - car.idx + N) % N; if (d > N / 2) d -= N; e.d = d > 0 ? d * 0.5 : -d; } vu.brights.sort((a, b) => a.d - b.d); } // the sort only changes from one track sample to the next
    if (FARL) { const s = S[car.idx], u = clamp(((car.x - s.x) * s.tx + (car.z - s.z) * s.tz) * N / T.len, 0, 1), a = S[(car.idx + FARL.ahead) % N], b = S[(car.idx + FARL.ahead + 1) % N], C = LUX.uFaC.value.set(lerp(a.x, b.x, u), lerp(a.z, b.z, u), lerp(FARL.R[car.idx], FARL.R[(car.idx + 1) % N], u));
      for (const l of BRIGHTS) { const k = clamp((0.95 - Math.hypot(l.x - C.x, l.z - C.y) / C.z) / 0.4, 0, 1); if (k > 0) put(l.x, l.y, l.z, l.c, l.r, k * k * (3 - 2 * k) * (l.tun && TH.alarm ? 0.5 + pulse : 1)); } }
    else { const LS = vu.brights, ns = NL - nl, dm = LS.length > ns ? LS[ns].d : 1e9;
    for (let k = 0; k < ns && k < LS.length; k++) { const e = LS[k], l = e.l; put(l.x, l.y, l.z, l.c, l.r, Math.min(1, (dm - e.d) / (dm * 0.3 + 0.01)) * (l.tun && TH.alarm ? 0.5 + pulse : 1)); } }
    LUX.uN.value = nl; LUX.uNB.value = nb;
    // rain: each drop recedes at the car's speed, its streak stretches by as much
    const NG = TH.snowSurf || 0, pl = (NG || rainAt(car.idx)) * (1 - lm), gl = NG ? 0.2 : 1.9 * Math.max(1, 0.4 + 0.6 * pl), nr = Math.min(RN, Math.round(400 * pl ** 1.5)); rain.visible = pl > 0.02; splash.visible = !NG && rain.visible; // th.snowSurf = strength of the flakes: the same particles, falling at 4 m/s, with no impact or rain noise
    rainGeo.setDrawRange(0, 2 * nr); rain.position.set(at.x, mv ? at.y : carY, at.z); RU.uOp.value = Math.min(1, 0.6 + 0.15 * pl);
    // cumulative offset of the view, kept within the cube's period (80 m, 30 m high): the shader derives each drop's place from it
    rainO[0] = (rainO[0] + car.vx * dt) % 80; rainO[1] = (rainO[1] + (NG ? 4 : 55) * dt) % 30; rainO[2] = (rainO[2] + car.vz * dt) % 80;
    RU.uO.value.fromArray(rainO); RU.uV.value.set(car.vx, 0, car.vz); RU.uF.value.set(fx, fz); RU.uGl.value = gl;
    // lit rain: at night, a streak is only really visible near a fixture (the 8 nearest along the track) or in the headlight beam; elsewhere it stays dark
    RU.uAmb.value = NG ? 1 : 1 - 0.75 * Math.min(1, nightV); RU.uHph.value = 0.35 * Math.min(1, nightV); let nlr = 0; const RL = RU.uRL.value, RC = RU.uRC.value;
    if (rain.visible) for (let k = 0; k < 8 && k < vu.brights.length; k++) { const l = vu.brights[k].l, x = l.x - car.x, z = l.z - car.z, R = l.r * 0.6; if (x * x + z * z > 2500) continue;
      RL[nlr * 4] = x; RL[nlr * 4 + 1] = l.y - carY; RL[nlr * 4 + 2] = z; RL[nlr * 4 + 3] = 1 / (R * R); RC[nlr * 3] = l.c.r; RC[nlr * 3 + 1] = l.c.g; RC[nlr * 3 + 2] = l.c.b; nlr++; }
    RU.uNL.value = nlr;
    const ns2 = Math.min(SN, Math.round(SN * pl / 3)); splGeo.setDrawRange(0, ns2);
    for (let i = 0; i < ns2; i++) { // an impact lives 0.14 s on the road, from 4 to 40 m ahead, then reappears elsewhere; it bursts bright and fades out
      if ((splA[i] += dt) > 0.14) { splA[i] -= 0.14; const j = 2 + Math.floor(rand() * 18), s = S[(car.idx + j) % N], l = (rand() * 2 - 1) * W; splP.set([s.x - s.tz * l, s.y + 0.06, s.z + s.tx * l], i * 3); splD[i] = 1 - j / 24; } // in the distance, the impact is paler
      const f = (1 - splA[i] / 0.14) ** 2 * splD[i]; splC[i * 3] = 0.45 * f; splC[i * 3 + 1] = 0.6 * f; splC[i * 3 + 2] = 0.75 * f;
    }
    splGeo.attributes.position.array = splP; // this view's impacts: same GPU buffer, sent back before each draw
    splGeo.attributes.position.needsUpdate = splGeo.attributes.color.needsUpdate = true;

    // corner alert: only a corner tight for the current speed (alertCorner, sim.js)
    // and sharp ice (T.surf, corner > 0.4) arriving within the next 3.6 s, when we are not there yet: without it, a patch was a surprise. Both state the remaining distance (2 m per sample)
    const iceSurf = j => !!T.surf && T.surf[(car.idx + j) % N].corner > 0.4, D = Math.round(sp * 0.6); let overIce = 0; if (state === 'race' && sp > 15 && !iceSurf(0)) for (let j = 1; j < 3 * D && !overIce; j++) if (iceSurf(j)) overIce = 2 * j;
    if (!ST) { // light rays: the orb, the headlights of the nearest vehicle if they face us; stronger in rain, in haze and in a tunnel
      cam.updateMatrixWorld(); const RY = post.uniforms.ray.value, RC = post.uniforms.rayC.value, haze = RAYS * Math.min(1, Math.max(0.5 * Math.min(1, pl), 600 / TH.fogD[1], 0.3 * lm)), th = Math.tan(cam.fov * Math.PI / 360); let n = 0;
      const src = (x, y, z, col, k, rw) => { // rw: radius of the halo around the source, in m (0: the orb, at infinity)
        const dc = cam.position.distanceTo(tmp.set(x, y, z)); if (n > 3 || k < 0.01 || (rw && dc > 90)) return false;
        tmp.lerp(cam.position, rw ? Math.min(0.5, 1.5 / dc) : 0).project(cam); // 1.5 m towards the camera: the lantern does not hide its own light
        if (tmp.z > 1 || Math.abs(tmp.x) > 1.4 || Math.abs(tmp.y) > 1.4) return false;
        const r = rw ? rw / (2 * dc * th) : 0.08; RY[n].set(tmp.x * 0.5 + 0.5, tmp.y * 0.5 + 0.5, tmp.z * 0.5 + 0.5, 1 / (r * r)); RC[n++].copy(col).multiplyScalar(k); return true; };
      if (TH.orb.imgSize > 1) { const p = cam.position; src(p.x + SD.x * 1800, p.y + SD.y * 1800, p.z + SD.z * 1800, ORB, 1.3 * RAYS * TH.sun[1] * (1 - lm) * (TH.orb.spokes ?? 1), 0); } // th.orb.spokes: strength of the orb's halo (1 by default) // anything within 1 800 m hides the orb; the sky (2 500 m), not
      const c = veh[0]; if (c && Math.cos(c.th) * (cam.position.x - c.x) + Math.sin(c.th) * (cam.position.z - c.z) > 0) { const av = c.lane === undefined ? 6.5 : c.nose; src(c.x + Math.cos(c.th) * av, c.y + 0.8, c.z + Math.sin(c.th) * av, HEADLIGHT, haze * nightV, 2); }
      for (; n < 4; n++) RC[n].setScalar(0);
    }
    drawHUD(vu, dt, sp, state === 'race' ? alertCorner(T, car.idx, sp) || (overIce && { iceSurf: overIce }) : 0);
    const U = post.uniforms; U.t.value = (vu.rs || vu.rt).texture; U.h.value = vu.hudT; if (U.dz) U.dz.value = vu.rt.depthTexture; U.px.value.set(AA * KL / vu.rw, AA * KL / RH); post.uniforms.vig.value = 0.35 * nitE + 0.3 * ru; // vignette tightened by the speed effect and nitro; the final pass is shared: its inputs are those of the view
    // speed blur, and chromatic aberration: the speed effect alone. Blur and vignette stay light: they wipe out the edges of the image, where the scrolling is seen (stronger, the image moved less at 160 than at 90)
    post.uniforms.amt.value = M.steady ? 0.1 * nitE : 0.4 * ru + 0.35 * vu.surge; post.uniforms.ab.value = 0.002 + 0.012 * (M.steady ? 0 : ru) + (stun > 0 ? stun * 0.04 : 0);
    // drops on the lens (see AIR): rain leaves them, not snow; they slide, then the race wind pulls them up while stretching them, and the speed effect chases them off
    const gt = vu.gt || (vu.gt = Array.from({ length: 8 }, () => ({ x: 0, y: 0, r: 0, a: 0, vitality: 0 }))), ve = Math.min(1, sp * 3.6 / M.dial[1]), chase = vu.ru, pg = NG ? 0 : Math.max(pl, embAt(car.idx));
    for (let i = 0; i < 8; i++) { const g = gt[i], u = U.gt.value[i];
      if (g.a >= g.vitality) { u.z = 0; if (pg > 0.02 && i < 6 && Math.random() < dt * 0.9 * pg * (1 - 0.6 * chase)) Object.assign(g, { x: Math.random(), y: 0.15 + 0.85 * Math.random(), r: 0.004 + 0.006 * Math.random(), a: 0, vitality: 2 + 4 * Math.random() }); else continue; }
      g.a += dt; g.y += dt * (-0.015 + 0.12 * ve * ve + 1.6 * chase); if (g.y > 1.15 || g.y < -0.1) g.a = g.vitality;
      u.set(g.x, g.y, g.r * Math.min(1, (g.vitality - g.a) * 2, g.a * 8), 1 + 1.5 * ve * ve + 1.5 * chase); // appears fast, evaporates while shrinking
    }
    if (!hotList) { // first frame: everything is drawn once without visibility sorting, so that shaders, geometries and textures go to the GPU now and not at the first pass in a race (40 ms stutters)
      hotList = true; const caches = [], triIdx = [];
      scene.traverse(o => { if (!o.visible) { caches.push(o); o.visible = true; } if (o.frustumCulled) { triIdx.push(o); o.frustumCulled = false; } });
      const warm = new THREE.WebGLRenderTarget(8, 8, { type: vu.rt.texture.type }), previous = renderer.getRenderTarget();
      try { renderer.setRenderTarget(warm); renderer.render(scene, cam); }
      finally { renderer.setRenderTarget(previous); warm.dispose(); for (const o of caches) o.visible = false; for (const o of triIdx) o.frustumCulled = true; }
    }
    { const OE = TH.eye || {}, tunL = OE.tun ?? TUN, shard = T.tun && TH.tun.shard || 1, outTarget = Math.log(1 - (1 - tunL / shard) * lm); // the eye: log of the light it is adapted to, 0 outside; th.tun.shard: it adapts to a tunnel lighter than its paint
      vu.eye += (outTarget - vu.eye) * (1 - Math.exp(-dt / (outTarget > vu.eye ? OE.clair ?? EYE_C : OE.blackM ?? EYE_N)));
      const gain = Math.exp(-vu.eye), U = post.uniforms; U.ex.value = Math.min(gain, OE.glare ?? GLARE); LUX.uInP.value.y = ST ? 1 : tunL * gain; LUX.uInP.value.z = ST ? 1 : U.ex.value; } // the outside is exposed by the final pass (capped: th.eye.glare), the indoors by its own materials (luEye): tunL from outside, 1 once adapted
    // the scene matrices once for the view's three renders (reflections, moving shadows, scene): each one recomputed them all
    wheelsInst(); if (TEAM && TEAM.pose && !vu.n) for (const c of race ? race.cars : [car]) { const v = VIEWS.find(v => v.car === c); TEAM.pose(model(c), c, v && v.inp || undefined, !!c.on && /pipe|rail|box/.test(M.edges[c.on - 1][5]), !!v && v.finished); } /* what a team cannot read from the way its model moves */ if (TEAM && !vu.n) TEAM.frame(state === 'pause' ? 0 : dt); scene.updateMatrixWorld(); scene.matrixWorldAutoUpdate = false; if (!vu.n && !(vu.shadows && vu.shadows.cacheKey !== stepL)) refFace(); // not in the frame where the fixed scenery's shadow is redone (see shadows): the slice moves to the next frame
    shades(vu, stepL, at, mv ? at.y : carY);
    if (WATERS.length) waterFrame(vu, cam, now, lm);
    if (sceneryTick && sceneryTick.liveFeed && !vu.n) sceneryTick.liveFeed(renderer); // a scenery screen that shows the live race (stadium): its capture, before the scene that shows it
    renderer.setRenderTarget(vu.rt); renderer.render(scene, cam); scene.matrixWorldAutoUpdate = true;
    if (vu.rs) { const R = ssr.uniforms; R.t.value = vu.rt.texture; R.dz.value = vu.rt.depthTexture; R.P.value.copy(cam.projectionMatrix); R.Pi.value.copy(cam.projectionMatrixInverse); R.up.value.set(0, 1, 0).transformDirection(cam.matrixWorldInverse); R.px.value.set(1 / vu.rw, 1 / RH); if (R.fz.value) { R.cw.value.copy(cam.matrixWorld); R.ri.value.set(now / 1000 % 3600, car.x, car.z, Math.min(3, Math.hypot(car.vx, car.vz) / 8)); } renderer.setRenderTarget(vu.rs); renderer.render(ssrScene, postCam);
      FALLBACK.rDz.value = vu.rt.depthTexture; FALLBACK.rRes.value.set(vu.rw, RH); renderer.autoClear = false; renderer.render(fallbackScene, cam); renderer.autoClear = true; }
    if (vu.hb) { U.hb.value = vu.hb.texture; renderer.setRenderTarget(vu.hb); renderer.render(haloScene, postCam); }
    renderer.setRenderTarget(null);
    if (COM) { const [cols, rows] = grid(VIEWS.length), x = (vu.n % cols) * vu.w, y = (rows - 1 - (vu.n / cols | 0)) * HH; renderer.setViewport(x * KL, y * KL, vu.w * KL, HH * KL); renderer.setScissor(x * KL, y * KL, vu.w * KL, HH * KL); } // two players: the view's final pass in its band (y counted from the bottom: player 1 at the top); the shader does not change, its blur centre and vignette are relative to the band
    renderer.render(postScene, postCam);
  }
  let hotList = false;
  let raf = 0;
  let previewAt = 0;
  const menuSound = { state: 'title', T, car: null, r: 0, sp: 0, gas: 0, rpm: 0.3, load: 0, spool: 0, hit: 0, bump: 0, tun: 0, amb: 0, otherCars: [] };
  const loop = now => {
    raf = requestAnimationFrame(loop); touchFrame();
    if (preparingRace) { menuSound.state = state === 'title' ? state : 'pause'; menuSound.car = VIEWS[0].self; SOUND.frame(0, menuSound); UI.hide(); return; }
    if ((state === 'title' || state === 'pause') && !AUTO && !ST) {
      last = Math.max(last, now);
      for (const c of PER.poll({ menu: true, home, two: two() })) command(c);
      if (ins) inscription(); else if (two()) gamepads2();
      if (state === 'title' || state === 'pause') {
        menuSound.state = state; menuSound.car = VIEWS[0].self; SOUND.frame(state === 'pause' ? 0 : 1 / 60, menuSound);
        uiFrame(); return;
      }
    }
    if (window.__mapBuilding && state === 'title' && now - previewAt < 1000 / 24) return;
    previewAt = now; frame(now); GAME_LOADER.previewFrame(M.id, renderer.domElement); uiFrame();
  };
  // a map that leaves memory (see resumes): ending() stops the loop and the listeners for good, then frees() gives back to the GPU everything this map put there (the shaders, for their part, stay with the renderer as long as a material uses them)
  const ending = () => { cancelAnimationFrame(raf); halt.abort(); clearTimeout(padNoteT); padNote.remove(); };
  const frees = () => {
    for (const sc of [scene, fallbackScene]) sc.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.geometry) o.geometry.dispose(); for (const m of [].concat(o.material || [])) { for (const k of ['map', 'emissiveMap', 'alphaMap', 'specularMap', 'wearMap']) if (m[k]) m[k].dispose(); m.dispose(); } });
    VIEWS.forEach(renderView); WATERS.forEach(w => w.rt && w.rt.dispose()); if (WNORM) WNORM.dispose(); CUBE.dispose(); refRT.dispose(); post.dispose(); ssr.dispose(); quad.geometry.dispose();
  };
  // arrival on this map (first display or return): what the previous map left in sessionStorage
  const arrival = () => {
    try { const m = sessionStorage.getItem('vpr.menu'); if (m) { sessionStorage.removeItem('vpr.menu'); enter(); SOUND.reprendre(JSON.parse(m)); } } catch (e) { } // the menu music resumes where it was // we have just changed map: we stay on this line, without going back through the home screen (the browser generally keeps the right to sound from one page to the next; otherwise it comes back at the next key press)
    try { if (sessionStorage.getItem('vpr.go')) { sessionStorage.removeItem('vpr.go'); start(); } } catch (e) { } // arrival on the map of the next round, or via DEMARRER in the menu: the race starts right away
    try { const d = sessionStorage.getItem('vpr.demo'), f = sessionStorage.getItem('vpr.demoFin'); sessionStorage.removeItem('vpr.demo'); sessionStorage.removeItem('vpr.demoFin');
      if (d) demoLaunch(JSON.parse(d)); else if (f === 'a') home = true; } catch (e) { } // demo: next map of the night, or back to the original map (to the home screen if we came from there)
    if (NET.role) { NET.ev = onNet; let g = null; try { g = sessionStorage.getItem('vpr.netgo'); sessionStorage.removeItem('vpr.netgo'); } catch (e) { } // map changed online: this file has just been replayed, the lounge (network.js) stayed
      if (g) { choice = false; start(true); } else if (guest()) waiting(); }
  };
  // standby: the map stays built (scene, textures and shaders on the GPU) but no longer draws or listens; resume: it returns to the menu, in the state of a brand-new map
  const wakeup = () => { active = false; PER.forgets(); cancelAnimationFrame(raf); padNote.style.display = 'none'; for (const k in keys) keys[k] = 0; };
  const resumes = () => {
    const av = window.__g; if (av && av !== api) (av.wakeup || av.ending)();
    active = true; preparingRace = false; window.__g = api; window.__menuTr = tr; window.MAP_DEF = M; PER.seek(); // Joy-Con allowed since this map was built (home screen window, opened by another instance): without this, it would never see it
    if (state !== 'title') toMenu(true); home = true; aMenu = false; choice = false; mgo = 'kind'; outTarget = null; demo = null; enl = null; leaving = -1; ins = false; inactive = 0; // like a brand-new map
    language = pref('vpr.langue', 'en') === 'fr' ? 'fr' : 'en'; applyLanguage(); manual = pref('vpr.boite', 'a') === 'm'; VIEWS[0].self.manual = manual; ideal = pref('vpr.trajectoire', 'n') === 'o'; // the settings may have changed on another map
    { const n = +(Q.get('players') || pref('vpr7.joueurs', '1')); players(n > 1 && !CHALLENGE_DEF && !NET.role ? n : 1); }
    arrival(); resize(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    const seen = window.__seen = [M.id, ...(window.__seen || []).filter(id => id !== M.id)]; // the map shown and the one before stay built; the older ones give back their memory (a cup goes through five, some 300 MB each)
    for (const id of seen.splice(2)) { const old = window.__maps[id]; delete window.__maps[id]; delete window.__inProgress[id]; if (old) { old.ending(); old.frees(); } }
  };
  // Catalogue downloads are cached; serialize construction because all map instances share one WebGL renderer.
  const built = c => {
    const E = window.__inProgress || (window.__inProgress = {});
    if (!E[c.id]) {
      const job = (window.__buildQueue || Promise.resolve()).then(async () => {
        await GAME_LOADER.mapScripts(c);
        if (window.__wanted !== c.id) { delete E[c.id]; return null; }
        window.__mapBuilding = c.id;
        try { return await launchGame(c, true); } finally { window.__mapBuilding = null; }
      });
      E[c.id] = job; window.__buildQueue = job.catch(() => {});
      job.catch(() => { delete E[c.id]; });
    }
    return E[c.id];
  };
  const api = { get scenery() { return { walls: damage.walls, dz: damage.walls.dz, obj: damage.scenery.objects, pieces: damage.scenery.all, strike: damage.scenery.impact, get inventory() { return damage.scenery.inventory(); }, gone: damage.scenery.gone, bodies: damage.scenery.moving, showMarks: damage.walls.marks, beg: damage.car.debris, twists: damage.walls.twists, mark: damage.walls.mark, hit: (lx, lz, f) => damage.car.hit(carG, lx, lz, f, VIEWS[0].self.vx, VIEWS[0].self.vz), oil: damage.car.oil, materials: Object.keys(DESTRUCTION.MATERIALS), burst: DK.fragments.burst, moving: DK.fragments.moving, dirty: [carG, ...opps].map(g => +dirtyDe(g).n.toFixed(2)) }; }, wakeup, resumes, get enl() { return enl; }, get demo() { return demo; }, get inactive() { return inactive; }, frame, start, ending, frees, players, places: PLACES, get ins() { return ins; }, get menu() { return { id: (outTarget || HOME).id, row: mrow, race: mrace, cup: CUPS[mcup].id, pauseRow: psel, choiceRow: csel, choice, mode, diff, manual: manual1(), preparing: preparingRace, step: mstep, opts: optRows().length }; }, mapDef: id => { outTarget = MAPS.find(m => m.id === id); if (state === 'title' && !AUTO && !ST) { window.__wanted = outTarget.id; setPref('vpr.carte', outTarget.id); } else changeMap(); }, get tnEnd() { return ses.tnEnd; }, get challenge() { return { CHALLENGE_DEF, challengeErr, lastIdx: ses.lastIdx }; }, get ghostRun() { return { label: labelF(), visible: ghostM.visible, colour: ghostM.material.color.getHexString(), x: ghostM.position.x, z: ghostM.position.z }; }, M, T, scene, cam: VIEWS[0].cam, views: VIEWS, renderer, LUX, get race() { return race; }, get mode() { return mode; }, keys, ambAt, nearS, get home() { return home; }, get car() { return VIEWS[0].self; }, get state() { return state; }, get t() { return ses.tRace; }, get ac() { return SOUND.ac; }, get out() { return SOUND.out; }, get smp() { return SOUND.smp; }, damage: x => { for (const g of [carG, ...opps]) { const D = g.userData.dmgP; D.z0 = [1, 1, 1, 1]; for (const [a, b, i] of [[1, 0, 0], [-1, 0, 1], [0, -1, 2], [0, 1, 3]]) for (let k = 0; k < 60 && D.z[i] < x - 0.01; k++) damage.car.hit(g, a, b, 12); } } }; // instance of the map (and test handle, on window.__g when it is displayed); damage(x): each zone of each car damaged to x (captures)
  if (/[?&]hitbox\b/.test(location.search)) import('./hitbox.js').then(h => h.watch(THREE, T, scene)); // debug: collision limits in transparent red
  if (backdrop) { // Upload every resource once, but rasterize only 8 × 8 pixels instead of the full menu with all culling disabled.
    await whoosh(); const vu = VIEWS[0], caches = [], triIdx = [];
    scene.traverse(o => { if (!o.visible) { caches.push(o); o.visible = true; } if (o.frustumCulled) { triIdx.push(o); o.frustumCulled = false; } });
    const warm = new THREE.WebGLRenderTarget(8, 8, { type: vu.rt.texture.type }), previous = renderer.getRenderTarget();
    try { renderer.setRenderTarget(warm); renderer.render(scene, vu.cam); }
    finally { renderer.setRenderTarget(previous); warm.dispose(); for (const o of caches) o.visible = false; for (const o of triIdx) o.frustumCulled = true; }
    hotList = true; // The first displayed frame must not upload and draw the entire scene a second time.
  }
  (window.__maps || (window.__maps = {}))[M.id] = api; (window.__inProgress || (window.__inProgress = {}))[M.id] = Promise.resolve(api);
  if (!backdrop) resumes();
  return api;
};
