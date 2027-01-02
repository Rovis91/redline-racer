// Track + pure physics (no rendering): shared by the game and by `node test.js`.
(function (G) {
  if (!G.MAPS) require('../data/maps.js'); // node: the browser loads maps.js before this file
  // Everything that depends on the map (layout, width, grip, car) comes from maps.js, passed to buildTrack and carried by the track: T.mapDef, T.car (car spec sheet), T.kt (driving settings, see KT0), T.trucks.
  // This file reads no global map: several tracks can live side by side (tests, map change).
  // Units: metres, seconds, radians. The track is a closed loop of samples (T.S), one every 2 m or so; c.dist counts them since the line, laps included; c.d is the offset from the centre, positive to the right.
  // inp, the input of one step: { steer: -1 to 1 (right positive), gas: 0 to 1, brake: 0 to 1, hand: handbrake, nitro, back: put back on the track when held }. dt is always 1/120 s: every constant is tuned for it.
  const TOP = 55; // reference speed (m/s): nitro and visual effects
  // Felt speed (km/h), the reading of a speedometer nobody sees (gear, revs and speed effect follow it), at the true speed v (m/s): M.dial = [shown, true] at the car's peak. The chase camera, 3 m up, makes true speeds look 2 to 3 times slower.
  // Strictly in proportion: a reading twice as high is a road that goes by twice as fast. A curve that slowed the bends read 160 against 90 for a car only 1.47 times faster.
  const dialKmh = (M, v) => M.dial[0] * v * 3.6 / M.dial[1];
  // Gear and revs shown and heard in automatic: those of an ordinary road car at the speed the dial reads, the same on every map. The physics keeps its own (c.gear, c.rpm): true speeds are two to three times the reading.
  // SHIFTS: reading (km/h) at which each gear changes up, at SHIFT_REV of the limiter; the last gear goes on to TOP_REV at the map's peak reading: lower, the engine sounded slower at 160 than at 90.
  const SHIFTS = [30, 50, 68, 88, 115, 150], SHIFT_REV = 0.75, TOP_REV = 0.92;
  const shownRpm = (M, v, g) => Math.max(M.car.idle, M.car.red * dialKmh(M, v) * (g === M.car.ratios.length - 1 ? TOP_REV / Math.max(SHIFTS[g], M.dial[0]) : SHIFT_REV / SHIFTS[g]));
  const shownGear = (M, v, g) => { const d = dialKmh(M, v); while (g < M.car.ratios.length - 1 && d > SHIFTS[g]) g++; while (g > 0 && d < SHIFTS[g - 1] * 0.88) g--; return g; }; // g: the gear shown until now; it changes down later than up, so it does not hunt
  // Strength of the speed effect (tunnel, blur, vibration, camera: viewFrame in game.js), 0 to 1: it follows the reading of the dial, with no threshold. RUSH: it is born at the first reading (km/h),
  // is plain to see at the second (RUSH_MID), then grows slowly to all of it at the third: a village road stays calm but for its nitro, a motorway keeps something in reserve. M.rush: a map's own three readings.
  const RUSH = [85, 125, 220], RUSH_MID = 0.6, unit = x => Math.max(0, Math.min(1, x));
  const rush = (M, v) => { const d = dialKmh(M, v), [born, plain, full] = M.rush || RUSH, x = unit((d - born) / (plain - born)); return x * x * (3 - 2 * x) * (RUSH_MID + (1 - RUSH_MID) * unit((d - plain) / (full - plain))); };
  const WALL_RUB = 0.05, WALL_SOFT = 0.2, WALL_LOSS = 1.2, WALL_HARD = 0.45, WALL_MU = 3, WALL_MAX = 0.1, WALL_OFF = 0.05, STUN = 0.35, SPILL = 0.75; // walls: friction braking (1/s); sine of the arrival angle under which it scrapes without loss; slope of the loss beyond it (solid impact); sine above which the engine cuts; friction of a corner's outer wall (braking in 1/s per rad/s of rotation the wall imposes on the car); cap of the impact loss; slope at which the wall sends the car back to the road (about 3°: it leaves instead of rubbing on); seconds of engine cut and share of the nitro kept after a hard hit. The rubbing and the impact loss are far below their first tuning (0.35, 7 / 0.7), at the author's request
  const torque = (CARD, rpm) => { const x = Math.max(0, Math.min(8, rpm / 1000)), i = Math.min(7, x | 0); return CARD.tq[i] + (CARD.tq[i + 1] - CARD.tq[i]) * (x - i); };
  // The driving (a single one, for all maps), go-kart style: the wheel directly commands a rotation rate that depends little on speed, so you turn hard even when fast.
  //   w0, w1 = yaw with the wheel at full lock (rad/s) at standstill and at vref (m/s, 250 km/h): radius = v / hairpin. The same on all maps: a single way of turning, but for a car's own grip and lock (below),
  //            120 km/h at full lock: 30 m radius; a 20 m hairpin bend is taken by braking (to about 80 km/h) or by drifting.
  //   Grip = ground × car: ground = 1 - corner of SURF for turning, 1 - gripCoef so that the speed follows the nose; car = car.grip (1 by default), which multiplies w0 and w1; car.lock (1 by default) multiplies w0 alone.
  //   lift = extra yaw when off the throttle or on the brake: letting go of the throttle tightens; tv = speed lost while turning (m/s² per rad/s of yaw)
  //   Drift: button alone = rear brake (brakeRear m/s², brake lights and smoke); button + wheel = drift to that side, held as long as the button is held.
  //   The yaw joins its drift level at yr (1/s): grip yaw × kIn wheel in, × kN at neutral, × kOut wheel out. Wheel in, the drift is progressive: the car first turns as on grip (× kIn0), then tightens as the drift angle opens, up to kIn at the share sIn of angMax,
  //   at the price of scrub (m/s²) at full angle. The drift angle (visual and slip) rises towards angMax × aIn / aN / aOut at sar (1/s), faster and further on slippery ground;
  //   Throwing the car into a drift costs entry (m/s²) for entryT s, once per drift: chaining short ones loses speed, holding one does not. On exit the angle comes back at sarOut. In a drift, the speed follows the nose better than grip on slippery ground (grip^0,35): on snow, you hold your drift.
  const KT0 = { w0: 1.36, w1: 0.85, vref: 70, lift: 1.25, tv: 1, brakeRear: 4, kIn0: 1, kIn: 1.5, sIn: 0.7, kN: 0.5, kOut: 0.05, yr: 8, scrub: 1, entry: 5, entryT: 0.4, sar: 3, sarOut: 8, angMax: 0.5, aIn: 1, aN: 0.55, aOut: 0.15 };
  const omega = (v, KT) => (KT.w0 - (KT.w0 - KT.w1) * Math.min(1, v / KT.vref)) * Math.min(1, v / 10); // yaw with the wheel at full lock at speed v, no drift, grip 1
  const vturn = (a, k, KT) => { const c = a / k; return KT.w1 * c >= KT.vref ? KT.w1 * c : KT.w0 * c / (1 + (KT.w0 - KT.w1) * c / KT.vref); }; // speed at which the steering share a is enough for a curvature k
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const yawIn = (c, KT) => lerp(KT.kIn0, KT.kIn, clamp(c.sa * c.dd / (KT.angMax * KT.sIn), 0, 1)); // drift yaw, wheel fully in, for the drift angle reached so far
  // Surfaces: the road at each sample has a set of coefficients (T.surf[i]), taken from SURF or blended between two of its entries. A single mechanism for rain, ice, snow and dirt.
  //   corner = yaw lost in a bend; brakes, trac = braking and traction lost; gripCoef = speed catch-up by the nose lost (the car fishtails)
  //   aquaplaning: above vaq (m/s), over 4 m/s: up to aq less yaw, and the catch-up also loses aqc
  //   rollAmt = extra rolling resistance (m/s²); gl = the drift starts earlier: speed and wheel thresholds lowered by as much
  // A map declares surf: { backdrop: 'neige', zones: [[point a, point b, 'glace', force = 1], …] } (base everywhere, zones blended over 20 m at their edges). With nothing: dry.
  // Rain (th.rainFx) goes through the same table: strength 3 = SURF.damp, strength 1 (the city drizzle, its gleaming asphalt) = 30 % of the way to damp; under a tunnel, dry.
  // What we see is what we drive: surf.wide = the surface outside the asphalt band (|d| > W: wide parts, plaza), where the scenery lays something else (cobbles, packed earth).
  const SURF = {
    sec: { corner: 0, brakes: 0, trac: 0, gripCoef: 0, vaq: 230 / 3.6, aq: 0, aqc: 0, rollAmt: 0, gl: 0 },
    damp: { corner: 0.15, brakes: 0.3, trac: 0.25, gripCoef: 0.35, vaq: 190 / 3.6, aq: 0.1, aqc: 0.2, rollAmt: 0, gl: 0 },
    iceSurf: { corner: 0.6, brakes: 0.7, trac: 0.7, gripCoef: 0.8, vaq: 230 / 3.6, aq: 0, aqc: 0, rollAmt: 0, gl: 0 }, // very little yaw and braking, nose very late
    snowSurf: { corner: 0.3, brakes: 0.4, trac: 0.4, gripCoef: 0.7, vaq: 230 / 3.6, aq: 0, aqc: 0, rollAmt: 0.2, gl: 0.2 }, // packed: between dry and ice
    snowDeep: { corner: 0.3, brakes: 0.4, trac: 0.4, gripCoef: 0.7, vaq: 230 / 3.6, aq: 0, aqc: 0, rollAmt: 3, gl: 0.2 }, // the shoulder of a snowy road: the grip of snowSurf, and drag (at 4 like verge, a rear-wheel drive car bogs down in it)
    cobbles: { corner: 0.1, brakes: 0.15, trac: 0.15, gripCoef: 0.3, vaq: 230 / 3.6, aq: 0, aqc: 0, rollAmt: 0.15, gl: 0.25 }, // cobbles: less grip, the car fishtails a little, it jolts
    terre: { corner: 0.05, brakes: 0.2, trac: 0.3, gripCoef: 0.6, vaq: 230 / 3.6, aq: 0, aqc: 0, rollAmt: 0.5, gl: 0.5 }, // reduced traction, easy drift, the car still turns well
    verge: { corner: 0.1, brakes: 0.2, trac: 0.3, gripCoef: 0.4, vaq: 230 / 3.6, aq: 0, aqc: 0, rollAmt: 4, gl: 0.3 }, // the shoulder of a road (M.shoulder): it forgives a wide line, and it costs speed (0.4 g of drag)
    oil: { corner: 0.45, brakes: 0.7, trac: 0.6, gripCoef: 0.8, vaq: 230 / 3.6, aq: 0, aqc: 0, rollAmt: 2.5, gl: 0.3 }, // a puddle on the road (M.oil), and the tyres for a moment after it
  };
  // Oil puddles: M.oil = [[m from the start, offset from the axis, half-length, half-width], …], off the racing line. The tyres stay greasy OIL.t seconds after the last drop: the grip is that of SURF.oil and the wheel is snatched left and right (OIL.wag of its travel), first away from the middle of the puddle
  const OIL = { t: 0.9, wag: 0.65, pace: 7 };
  const oilUnder = (T, c) => T.oil && T.oil.find(o => (((c.idx - o.i + T.n * 1.5) % T.n - T.n / 2) * 2 / o.l) ** 2 + ((c.d - o.d) / o.w) ** 2 < 1);
  const mixed = (a, b, f) => f <= 0 ? a : f >= 1 ? b : Object.fromEntries(Object.keys(a).map(k => [k, lerp(a[k], b[k], f)]));
  // Drying racing line (Race only: R.mo, one wetness per sample × MO.nbr bands across the asphalt, from -W to W; 1 = wet as the map says, 0 = dry line).
  //   The cars (all, BOTS included) dry their step band per pass (spread over the two nearest bands); the weather dries all of t per second; heavy rain (strength > 1) re-wets by pl per second and per point of strength above 1.
  //   On the dry line, rain only counts as dry scaled by its strength (T.surfDry: the road of each sample at this level): no grip, moderate loss. Time trial, medals (lapRef) and ghosts do not see it: road wet everywhere, as before.
  //   Everything derives from the cars' positions, at the simulation step: deterministic; online, the guest recomputes it from the received state (game.js), only the host drives above.
  const MO = { nbr: 8, sec: 0.4, stepSec: 0.15, t: 0.001, pl: 0.0015 };
  const bandStrip = (T, d) => clamp((d / T.W + 1) / 2 * MO.nbr, 0, MO.nbr - 1e-6); // position in bands (real), 0 to nbr
  const surf = (T, i) => T.surf ? T.surf[i] : SURF.sec, surfAt = (T, c) => c.oilT > 0 ? SURF.oil : T.verge && Math.abs(c.d) > T.S[c.idx].a && !(T.S[c.idx].rs * c.d > 0) /* a bank is packed like the road */ && Math.abs(c.d) <= roadEdge(T.S[c.idx], c.d) ? T.verge : T.surfL && Math.abs(c.d) > T.W ? T.surfL // under the car
    : c.mo && T.surf && T.surfDry[c.idx] !== T.surf[c.idx] ? mixed(T.surfDry[c.idx], T.surf[c.idx], c.mo[c.idx * MO.nbr + (bandStrip(T, c.d) | 0)]) : surf(T, c.idx);
  function dry(R, dt) {
    const mo = R.mo; if (!mo) return; const T = R.T, nbr = MO.nbr, pl = T.rainFx;
    for (const c of R.cars) { if (c.air || Math.abs(c.d) > T.W) continue;
      const u = bandStrip(T, c.d) - 0.5, b = Math.floor(u), f = u - b, a = MO.stepSec * Math.hypot(c.vx, c.vz) * dt / 2, o = c.idx * nbr; // one sample = 2 m
      if (b >= 0) mo[o + b] = Math.max(0, mo[o + b] - a * (1 - f)); if (b + 1 < nbr) mo[o + b + 1] = Math.max(0, mo[o + b + 1] - a * f); }
    if ((R.moT = (R.moT || 0) + dt) < 0.5) return; // the weather and rain: twice a second is enough
    for (let i = 0; i < T.n; i++) { const k = (MO.pl * Math.max(0, pl[i] - 1) - MO.t) * R.moT; if (pl[i]) for (let j = i * nbr; j < i * nbr + nbr; j++) mo[j] = clamp(mo[j] + k, 0, 1); }
    R.moT = 0;
  }
  // Nitro: one gauge per car (c.nitro, 0 to 1) that the input inp.nitro spends, throttle open and wheels on the ground. c.boost = 1 while it pushes.
  //   dur = seconds of thrust from a full gauge; acc = thrust (m/s²) at TOP and beyond, up to (1 + rep) times more at standstill: it also serves to restart after a mistake
  //   filling, in gauge per second: gl = held drift (at TOP, full rate after 0.6 s of drift); intoWall = rubbing a wall without hitting it; plucked = driving within a metre of the wall without touching it, where the map says so (M.racingLine); cam = overtaking a truck close; asp = in the slipstream of a rival
  //   a solid impact (wall or truck) halves it, once per contact
  // Mega boost: what still comes in once the gauge is full goes to c.mega (0 to 1), fill times faster; charged, it waits for the next burst, which starts with a blow of hit m/s² for punch seconds (c.punch: what is left of it), button held or not. A partial charge is kept; a hard impact does not touch it
  // Slipstream (race): behind a car, from 3 to ad m, in a cone that opens by ac per metre: up to acx less drag, when very close
  const NI = { dur: 3, sec: 0.1, acc: 6, rep: 1, gl: 0.3, intoWall: 0.5, racingLine: 0.5, cam: 0.6, asp: 0.12, ad: 30, ac: 0.08, acx: 0.5, fill: 2, hit: 35, punch: 0.4 };
  const gains = (c, x) => { const over = c.nitro + x - 1; c.nitro = Math.min(1, c.nitro + x); if (over > 0) c.mega = Math.min(1, c.mega + NI.fill * over); };
  // Drift mode: the score, computed apart from the physics (points() only reads the car: no lap time depends on it). Held for any car, read by the Drift mode.
  //   c.ongoing = points of the drift in progress; c.score = points earned; c.mult = chain multiplier
  //   k = points per second, per m/s of speed, drifting broadside (c.slide = drift angle relative to its ceiling) and multiplier at 1
  //   min = duration (s) of a validated drift: on exit its points are added to the score and the multiplier goes up one notch, up to max; shorter, it earns nothing (no zigzags)
  //   pause = seconds without drifting after which the multiplier falls back to 1; a hit against a wall or a truck (c.hit > 2 m/s) brings it back there too, and loses the drift in progress
  const GL = { k: 20, min: 0.8, pause: 3, max: 5 };
  function points(c, dt) {
    if (c.hit > 2) { c.ongoing = 0; c.glD = 0; c.mult = 1; }
    if (c.drift && !c.air) { c.glD += dt; c.glT = 0; c.ongoing += GL.k * Math.hypot(c.vx, c.vz) * c.slide * c.mult * dt; return; }
    if (c.glD >= GL.min) { c.score += c.ongoing; c.mult = Math.min(GL.max, c.mult + 1); }
    c.ongoing = 0; c.glD = 0; if ((c.glT += dt) > GL.pause) c.mult = 1;
  }
  // Freestyle (maps with M.slides, otherwise none of this applies). The tricks are a game of their own: none changes the speed or the path.
  //   M.slides = [[point, length, offset at the start, at the end, height], …]: edges a car rides on (rail, trunk, wall). It gets on over the first GET metres, within SIDE of the edge and NOSE of its direction, from the ground or falling;
  //     the edge then leads it, GLIDE m/s² faster than the ground below (what the detour costs). It leaves at the end, or by holding the wheel OFF s to one side. Taken askew, the car hops over it without losing speed
  //   M.kicks = [[point, offset, length, width, height, roller], …]: shapes laid on the ground (T.dent): a ramp that ends cleanly at the point, or a round roll centred on it
  //   In the air and on an edge the speed is the one the ground below would give, wheel straight and no brake. M.lip: the lip of a half-pipe throws the car up and gives it back to the same wall (LIP, below)
  // The half-pipe (M.lip), on walls of M.trough on both sides. Going up is made easy (pull: share of the gravity that holds a car back there). At the lip its speed across, v, goes into height: up × (1 - e^(-v / soft)) m/s, no more than the wall left ahead allows
  //   (high: m, a wall that still takes him), and all its speed down the road. In flight it weighs g × M.grav, follows the lip and sinks along it (drop, m/s, towards the floor), nose turning to face down the wall (nose, rad). Landed: acc m/s² down the pipe for push[0] s, push[1] after a trick
  const LIP = { pull: 0.35, up: 18.6, soft: 4.5, g: 1.35, high: 1.5, least: 3, drop: 0.6, nose: 0.5, turn: 2.4, acc: 5, push: [0.35, 0.8] };
  function throws(T, c, s, L) {
    const { S, n } = T, sg = Math.sign(c.d), v = (c.vz * s.tx - c.vx * s.tz) * sg, k = Math.abs(c.d) - L + 0.05, V = Math.hypot(c.vx, c.vz), G = T.grav * LIP.g, back = () => { c.x += s.tz * sg * k; c.z -= s.tx * sg * k; c.d -= sg * k; }; if (c.hang) return back(); if (v <= 0 || c.vx * s.tx + c.vz * s.tz < 0) return;
    let j = 0; for (let q = s; j < 60 && q.rc && !q.rs && wallFace(q, roadEdge(q, sg)) > LIP.high; q = S[(c.idx + ++j) % n]); // samples of wall ahead
    const up = Math.min(LIP.up * (1 - Math.exp(-v / LIP.soft)), G * j / Math.max(V, 1));
    back(); c.vx = s.tx * V + s.tz * sg * LIP.drop; c.vz = s.tz * V - s.tx * sg * LIP.drop;
    if (up < LIP.least) { c.th -= wrap(c.th - Math.atan2(c.vz, c.vx)) * 0.2; return; } // too slow, or no wall left: it runs along the lip
    c.hang = sg; c.air = true; c.airT = 1e-3; c.gk = LIP.g; c.dd = 0; c.sa = 0; c.y = ground(T, c) + DROOP; c.vy = s.sl * V + up;
  }
  function hangs(T, c, dt) { // above the lip: the way it flies
    const s = T.S[c.idx], sg = c.hang, V = Math.hypot(c.vx, c.vz), w = clamp((roadEdge(s, sg) - T.car.hull[1] - 0.3 - LIP.drop * c.airT - c.d * sg) * 12, -8, 3) * sg, a = Math.sqrt(Math.max(0, V * V - w * w));
    c.vx = s.tx * a - s.tz * w; c.vz = s.tz * a + s.tx * w; c.th += wrap(Math.atan2(s.tz, s.tx) - sg * LIP.nose - c.th) * Math.min(1, dt * LIP.turn);
  }
  const SLIDE_ON = { get: 14, lead: 6, side: 1.8, nose: 0.26, glide: 1.6, off: 0.35, away: 3, near: 0.9, askew: 0.75, tail: 6, push: 11, top: 50 };
  const FREE = { on: 0, onT: 0, rise: 0, held: 0, spin: 0, spinV: 0, flip: 0, flipV: 0, grab: 0, wob: 0, tS: 0, tF: 0, tG: 0, tE: 0, tA: 0, fly: 0, sty: 0, styO: 0, styM: 1, styT: 9, styW: 0, hang: 0, kick: 0 }; // on: number of the edge under the car, from 1; hang: the side of the lip it flies over (-1, 1), kick: s of push left (LIP); rise: how high it stands on it; held: pedals still held since the flight; the rest is the style, below
  // STYLE: reads the car and the pedals, never writes speed or place. In the air: wheel = spin, drift button = back flip, brake = grab. Back on the ground the body ends its turn by the shortest way (c.spin, c.flip: the attitude drawn).
  //   half, flip, grab, edge, air = points per half turn, per flip, per second of grab, of edge and of flight past the first hop s; nitro: what a point puts in the gauge. styO: in progress, styM: chain, styW: won by the last trick, tS tF tG tE: what it was made of. Landed in the middle of a flip: a wobble, and nothing counts
  const STY = { spin: 6, flip: 7.5, ease: 8, half: 100, flips: 300, grab: 100, edge: 190, air: 100, hop: 0.5, nitro: 1 / 900, pause: 3, max: 5, miss: 1.3 };
  function style(c, inp, dt) {
    const k = Math.min(1, dt * STY.ease), up = c.air || c.on, hit = c.hit > 2, PI = Math.PI;
    c.wob = Math.max(0, c.wob - dt * 1.5); c.styT += dt;
    if (up && !c.fly) { c.fly = 1; c.tS = c.tF = c.tG = c.tE = c.tA = c.styO = 0; c.flip = 0; c.spin = Math.abs(Math.sin(c.spin / 2)) > 0.7 ? PI : 0; }
    c.spinV += ((c.air ? inp.steer * STY.spin : 0) - c.spinV) * k; c.flipV += ((c.air && inp.hand ? STY.flip : 0) - c.flipV) * k; c.grab += ((c.air && inp.brake > 0.3 ? 1 : 0) - c.grab) * k;
    if (c.air) { c.spin += c.spinV * dt; c.flip += c.flipV * dt; c.tS += c.spinV * dt; c.tA += dt; if (c.grab > 0.5) c.tG += dt; }
    else { const q = c.styT < 0.8 || Math.abs(c.steer) < 0.6 ? PI : 2 * PI, near = (v, m) => v + (Math.round(v / m) * m - v) * Math.min(1, dt * 7); c.spin = near(c.spin, c.on ? PI : q); c.flip = near(c.flip, 2 * PI); } // (backwards until the next turn)
    if (c.on) c.tE += dt;
    c.tF = Math.round(c.flip / (2 * PI)); const half = Math.round(Math.abs(c.tS) / PI);
    if (c.fly) c.styO = half * STY.half + c.tF * STY.flips + Math.round((c.tG * STY.grab + c.tE * STY.edge + Math.max(0, c.tA - STY.hop) * STY.air) / 10) * 10;
    if (c.fly && (!up || hit)) { c.fly = 0; c.styT = 0;
      if (hit || Math.abs(c.flip - c.tF * 2 * PI) > STY.miss) { c.wob = 1; c.styM = 1; c.styW = 0; }
      else if (c.styW = Math.round(c.styO * c.styM)) { c.sty += c.styW; c.score += c.styW; gains(c, Math.min(0.6, c.styW * STY.nitro)); c.styM = Math.min(STY.max, c.styM + 1); } // c.score: the Drift mode counts it with the drifts
      c.styO = 0; if (c.hang) { c.hang = 0; c.kick = LIP.push[c.styW ? 1 : 0]; } }
    else if (!up && c.styT > STY.pause) c.styM = 1;
  }
  // the pedals as the car feels them: on an edge none but the throttle; after a flight, those held for a trick count again once released, or a grab would end in an emergency stop
  function freed(c, inp) {
    const now = (inp.brake > 0.1 ? 1 : 0) | (inp.hand ? 2 : 0); c.held = c.air || c.on ? now : c.held & now;
    return c.on ? { ...inp, steer: 0, brake: 0, hand: false } : c.held ? { ...inp, brake: c.held & 1 ? 0 : inp.brake, hand: !(c.held & 2) && inp.hand } : inp;
  }
  function onEdges(T, c, inp, s, dt) {
    const al = (c.x - s.x) * s.tx + (c.z - s.z) * s.tz, E = SLIDE_ON; let v = Math.hypot(c.vx, c.vz); if (c.onT < 0) c.onT = Math.min(0, c.onT + dt);
    let m = 0; const at = e => { m = (c.idx - e.a) * 2 + al; return e.o0 + (e.o1 - e.o0) * clamp(m / e.l, 0, 1); }, lift = e => e.h * Math.min(1, Math.max(0, (m + E.lead) / E.lead)) ** 2;
    if (!c.on) T.slides.forEach((e, k) => { const o = at(e), dir = Math.atan2(s.tz, s.tx) + e.dir; if (c.on || m < -E.lead || m > e.l) return;
      const gap = o - c.d, across = -c.vx * Math.sin(dir) + c.vz * Math.cos(dir);
      const turn = Math.abs(wrap(c.th - dir)), ahead = m < E.get && Math.abs(gap) < E.side && turn < E.nose, beside = m > -2 && m < e.l - E.tail && Math.abs(gap) < E.near && across * gap > 0 && turn < E.askew;
      if (!c.onT && (ahead || beside) && (!c.air || c.vy < 0 && c.y < s.y + e.h + 1)) { c.on = k + 1; c.rise = clamp(c.y - s.y, 0, e.h); c.dd = 0; c.sa = 0; if (!ahead) c.onT = -0.3; } }); // from its side too, the wheel then held a little longer before it lets go; square across it, one goes through: nothing throws the skier
    if (!c.on) return;
    const e = T.slides[c.on - 1], o = at(e), q = c.d + (o - c.d) * Math.min(1, dt * 20), dir = Math.atan2(s.tz, s.tx) + e.dir; v += clamp(E.top - v, 0, E.push * dt); c.shot = WEIGHT.glow; c.punch = Math.max(c.punch, c.shot); // an edge is a boost: up to E.top, with the view and the sound of one
    c.onT = Math.abs(inp.steer) > 0.8 ? c.onT + dt : 0; c.rise += (lift(e) - c.rise) * Math.min(1, dt * 15);
    c.x = s.x + s.tx * al - s.tz * q; c.z = s.z + s.tz * al + s.tx * q; c.d = q; c.th = dir; c.yaw = 0; c.vx = Math.cos(dir) * v; c.vz = Math.sin(dir) * v;
    if (m < e.l && c.onT < E.off) return;
    if (m < e.l) { const w = Math.sign(inp.steer) * E.away; c.vx -= s.tz * w; c.vz += s.tx * w; } c.y = s.y + c.rise; c.on = 0; c.onT = -0.6; c.airT = dt; c.vy = s.sl * v;
  }
  // in the air on such a map: the step of a copy of the car on the ground below gives the speed
  function glides(c, inp, T, dt) { const g = { ...c, dd: 0, sa: 0 }; rolling(g, { steer: 0, gas: inp.gas, brake: 0, hand: false }, T, dt); const k = Math.hypot(g.vx, g.vz) / Math.max(1e-3, Math.hypot(c.vx, c.vz)); c.vx *= k; c.vz *= k; c.x += c.vx * dt; c.z += c.vz * dt; c.yaw = 0; c.airT += dt; c.boost = 0; c.rpm = g.rpm; }
  // Relief (maps that declare jumps or rollable walls, otherwise none of this applies): the car has a height c.y and a vertical speed c.vy.
  //   It falls at GRAV; the ground catches it and gives it its own vertical speed. Beyond DROOP from the ground (suspension travel) it flies: no steering, no engine, no brakes.
  //   Landing: beyond LAND0 m/s of impact against the ground, LANDK of speed lost per m/s, up to LANDX (landing on a downhill costs nothing). M.softLand: a landing costs no speed at all, however hard
  const GRAV = 9.81, DROOP = 0.1, LAND0 = 6, LANDK = 0.025, LANDX = 0.45;
  // height taken on a wall has a price: climbing costs CLIMB times the energy of the height gained, descending gives it back (an exaggerated gravity along the wall, so it can be felt;
  //   symmetric: with a cost on the climb alone, the slightest tremor of the car on the steep top of the slope drained its speed)
  const CLIMB = 4; // M.climb = [up, down]: other prices, each way
  // Distance from the axis to the wall on the side of d (negative: left). s.w is the wider of the two sides: a shoulder by zones (M.shoulder) makes them differ, everywhere else they are equal
  const roadEdge = (s, d) => (d < 0 ? s.wl : s.wr) ?? s.w;
  // Rollable wall: outside the flat (s.pl), the road rises in a quarter tube of radius s.rc. wall = height, slope = signed dy/dd (towards the right), capped at 78° at the top of the tube;
  //   beyond (wall wider than 0.98 radius), a level ledge at the top, against the wall: zero slope, like the flat facet game.js draws (with the 78° slope kept up there, gravity made the car pivot)
  // s.rs: the side of a bank (M.trough with a side): the other one has no wall
  const tube = (s, d) => s.rs * d < 0 ? 0 : Math.min(Math.abs(d) - s.pl, 0.98 * s.rc);
  const wallFace = (s, d) => { const x = s.rc ? tube(s, d) : 0; return x > 0 ? s.rc - Math.sqrt(s.rc * s.rc - x * x) : 0; };
  const slope = (s, d) => { const x = s.rc ? tube(s, d) : 0; return x > 0 && Math.abs(d) - s.pl < 0.98 * s.rc ? Math.sign(d) * x / Math.sqrt(s.rc * s.rc - x * x) : 0; };
  // Ground under the car: height of the ribbon, continuous from one sample to the next (k = offset in samples, for the camera), plus the wall
  // a tunnel that runs under a bowl (M.bowls): the car is in its tube when its sample is in the tunnel, it is between the walls and lower than the vault; then the ground is the ribbon and the tunnel walls hold, even on a plaza
  const inTube = (T, c, ry) => !!T.mapDef.bowls && (c.idx - T.t0 + T.n) % T.n < (T.t1 - T.t0 + T.n) % T.n && Math.abs(c.d) < T.W + 1 && (c.y ?? ry) < ry + 9;
  // Slope of the ground the ribbon does not carry (M.dents, M.bowls) under the car, [toward its nose, toward its right], in metres per metre, read 1 m either side; [0, 0] on a map without them and in a tunnel tube.
  // For the attitude of the model (game.js): the car pitches and rolls on the wall of a crater it crosses askew
  const tilt = (T, c) => { if (!T.dent || inTube(T, c, T.S[c.idx].y)) return [0, 0]; const ax = Math.cos(c.th), az = Math.sin(c.th), D = T.dent;
    return [(D(c.x + ax, c.z + az) - D(c.x - ax, c.z - az)) / 2, (D(c.x - az, c.z + ax) - D(c.x + az, c.z - ax)) / 2]; };
  const under = (T, c) => { const s = T.S[c.idx]; return (c.x - s.x) * s.tx + (c.z - s.z) * s.tz < 0 ? T.S[(c.idx - 1 + T.n) % T.n] : s; }; // the section of ribbon under the car (c.idx is its nearest sample, which may still be ahead): past the lip of a ramp, the next slope is a cliff
  // Height at which any car is drawn (game.js), lead = s by which the frame is ahead of the last step: on the ground, or above it when the car flies, by the rule of step(). Never smoothed: a smoothed car sinks into a road
  // that climbs, floats over one that goes down, and lands late; the slope alone dives off the lip of a ramp before the car is in the air
  function rideY(T, c, lead = 0) { const g = ground(T, c), y = c.y + c.vy * lead; return (T.vert || c.hop) && y > g && (c.air || !slope(under(T, c), c.d)) ? y : g; }
  function ground(T, c, k = 0) {
    const S = T.S, N = T.n; let i = c.idx, a = S[i], b = S[(i + 1) % N], u = ((c.x - a.x) * (b.x - a.x) + (c.z - a.z) * (b.z - a.z)) / ((b.x - a.x) ** 2 + (b.z - a.z) ** 2 || 1);
    if (u < 0) { i = (i - 1 + N) % N; u = Math.max(0, u + 1); } u = Math.min(1, u); a = S[(i + k + N) % N]; b = S[(i + k + 1 + N) % N];
    const ry = a.y + (b.y - a.y) * u; return ry + (c.on ? c.rise : 0) + wallFace(S[c.idx], c.d) + (T.dent && !inTube(T, c, ry) ? T.dent(c.x, c.z) : 0);
  }

  // M.plates = [[x, z, r inside, r outside, turn], …]: floors that turn under the wheels (rings, or discs with r inside 0), in map metres like pts; turn in rad/s, + = clockwise seen from above. The road is level on them. A ring is meant to go round the centre of a bend.
  // floorAt: [vx, vz, turn, ring or not] of the floor at a place, or null. A function of the place only: same inputs, same run, for ghosts and online play; the scenery turns the drawing by the race clock.
  const floorAt = (T, x, z) => { for (const [px, pz, a, b, w] of T.plates || []) { const dx = x - px, dz = z - pz, q = dx * dx + dz * dz; if (q > a * a && q < b * b) return [-w * dz, w * dx, w, a > 0]; } return null; };

  // ---------- Turned surfaces (M.real): walls, ceilings, loops, tubes one rides all the way round ----------
  // The simulation goes on driving the flat plan (pts): the road unrolled, its half-width = the half arc across the section, c.d = the arc from the axis. M.real says where that strip really is:
  // [[x, y, z, nx, ny, nz, k = 0, closed = 0], …], points evenly spaced along the lap from the start [0], any number of them, in metres (sc: 1, a closed lap): axis, normal, curvature of the section (+ hollow, - round: ridden
  // on its outside), and whether it closes on itself (then the half-width is pi / |k| and has no edge). Where the real road is the plan (flat, banked, climbing), pts and real hold the same points.
  // M.spin: 1, a ring that turns on itself (orbital): the height of the plan, its jumps, is laid along the normal of the real road.
  // M.pull: share of the weight along the surface, in place of the force of the slope: 0, no climb and no sideways pull; 1, all of it. Absent: the slope of pts.
  // M.rail = [[[s, a], …], …]: lines (metres from the start, arc) the autopilot and the rivals follow instead of their own. On a closed section a may pass the half arc: the same place, a girth away.
  // T.real[i], per sample: place p of the axis, tangent t, normal n, right r, k, closed, kg and kn (bending of the axis in the surface, + right, and towards the driver), pk (bending of the plan; S[i].k is then kg), ptx ptz ps (direction and slope of the plan),
  //   lip: the edge guides and costs nothing. Set here where a closed section opens, a map may set more of them.
  function realOf(S, M) {
    const n = S.length, R = M.real, m = R.length, cum = [0], add = (a, b, f) => [a[0] + b[0] * f, a[1] + b[1] * f, a[2] + b[2] * f], at = (A, i) => A[(i + n) % n];
    for (let i = 0; i < n; i++) cum.push(cum[i] + Math.hypot(at(S, i + 1).x - S[i].x, at(S, i + 1).z - S[i].z));
    const Q = S.map((s, i) => { const u = cum[i] / cum[n] * m, j = Math.floor(u), f = u - j, [a, b, c, d] = [-1, 0, 1, 2].map(o => R[(j + o + m) % m]), v = q => b[q] + 0.5 * f * (c[q] - a[q] + f * (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q] + f * (3 * (b[q] - c[q]) + d[q] - a[q])));
      const k = lerp(b[6] || 0, c[6] || 0, f), closed = b[7] && c[7] && k ? 1 : 0, p = [v(0), v(1), v(2)], low = p.slice(), A = at(S, i - 1), B = at(S, i + 1), l = Math.hypot(B.x - A.x, B.z - A.z);
      s.closed = closed; if (closed) s.w = s.a = s.pl = Math.PI / Math.abs(k); if (M.spin) { for (let e = 0; e < 3; e++) p[e] += v(3 + e) * s.y; } else if (M.jumps && Math.hypot(p[0] - s.x, p[2] - s.z) < 1 && Math.abs(k) < 1e-6 && v(4) > 0.9) p[1] = s.y; // on a plain road the profile of the jumps is that of the plan, to the sample
      return { p, n: [v(3), v(4), v(5)], k, closed, lip: 0, s: cum[i], ptx: (B.x - A.x) / l, ptz: (B.z - A.z) / l, ps: M.spin ? 0 : (B.y - A.y) / l, low }; });
    for (const [a, , edge] of M.launchers || []) Q.forEach((q, i) => { if (q.s > a && q.s < edge + 4) { q.p[1] = S[i].y; q.n = [0, 1, 0]; } }); // a launcher, its flight and the edge of its deck: the plan itself, however steep
    Q.forEach((q, i) => { const e = M.spin ? 'low' : 'p'; q.t = unit3(add(at(Q, i + 1)[e], at(Q, i - 1)[e], -1)); /* on a ring the way is that of its floor: a ramp and its drop are heights, as on a plan */ q.n = unit3(add(q.n, q.t, -dot(q.n, q.t))); q.r = cross(q.t, q.n); });
    const bend = Q.map((q, i) => { const a = at(Q, i - 2), b = at(Q, i + 2), l = Math.hypot(...add(b.p, a.p, -1)), d = add(b.t, a.t, -1); return [dot(d, q.r) / l, dot(d, q.n) / l]; });
    Q.forEach((q, i) => { q.kg = q.kn = 0; for (let j = -2; j <= 2; j++) { q.kg += at(bend, i + j)[0] / 5; q.kn += at(bend, i + j)[1] / 5; } q.pk = S[i].k; });
    Q.forEach((q, i) => { if (q.closed) for (const d of [-1, 1]) for (let j = d; Math.abs(j) < n; j += d) { const o = at(Q, i + j); if (o.closed || o.lip || Math.abs(o.k) < 1e-5) break; o.lip = 1; } });
    return Q;
  }
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit3 = a => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };
  // the point of the surface q (an entry of T.real, or what realAt gives) at arc a from its axis, height o over it
  function realPoint(q, a, o = 0) { const k = q.k, sn = Math.sin(k * a), cs = Math.cos(k * a), X = (k ? sn / k : a) - o * sn, Y = (k ? (1 - cs) / k : 0) + o * cs; return [0, 1, 2].map(j => q.p[j] + q.r[j] * X + q.n[j] * Y); }
  // the surface under c (x, z of the plan, idx: a sample near it), between two samples: p, t, n, r, k of its axis, d the arc of c, ptx ptz ps as above
  function realAt(T, c) {
    const { S, n, real } = T, off = i => (c.x - S[i].x) * real[i].ptx + (c.z - S[i].z) * real[i].ptz; let i = c.idx, g = off(i), j = i, h = g; const d = g < 0 ? -1 : 1;
    for (let q = 0; q < 12 && h * d >= 0; q++) { i = j; g = h; j = (j + d + n) % n; h = off(j); } // the two samples on either side
    const u = clamp(g / (g - h), 0, 1), a = real[i], b = real[j], mix = (p, q) => [lerp(p[0], q[0], u), lerp(p[1], q[1], u), lerp(p[2], q[2], u)], t = unit3(mix(a.t, b.t)), v = mix(a.n, b.n), m = dot(v, t), nn = unit3([v[0] - m * t[0], v[1] - m * t[1], v[2] - m * t[2]]), tx = lerp(a.ptx, b.ptx, u), tz = lerp(a.ptz, b.ptz, u), l = Math.hypot(tx, tz);
    return { p: mix(a.p, b.p), t, n: nn, r: cross(t, nn), k: lerp(a.k, b.k, u), ptx: tx / l, ptz: tz / l, ps: lerp(a.ps, b.ps, u), d: ((c.z - lerp(S[i].z, S[j].z, u)) * tx - (c.x - lerp(S[i].x, S[j].x, u)) * tz) / l };
  }
  // The rigid move that carries what stands round c from the plan to the real road: a column-major matrix (THREE.Matrix4.fromArray). Everything drawn near a car is worked out in the plan, as on any map, then carried by it: nothing where the two are the same
  function realCarry(T, c, out = []) {
    const q = realAt(T, c), sn = Math.sin(q.k * q.d), cs = Math.cos(q.k * q.d), l = Math.hypot(1, q.ps), y = ground(T, c), F = c.fall > 0 ? falling(T, c) : null, P = F ? F.p : realPoint(q, q.d);
    const A = [[q.ptx / l, q.ps / l, q.ptz / l], [-q.ptx * q.ps / l, 1 / l, -q.ptz * q.ps / l], [-q.ptz, 0, q.ptx]], B = F ? F.b : [q.t, [0, 1, 2].map(j => q.n[j] * cs - q.r[j] * sn), [0, 1, 2].map(j => q.r[j] * cs + q.n[j] * sn)];
    for (let j = 0; j < 3; j++) { for (let i = 0; i < 3; i++) out[i * 4 + j] = B[0][j] * A[0][i] + B[1][j] * A[1][i] + B[2][j] * A[2][i]; out[12 + j] = P[j] - out[j] * c.x - out[4 + j] * y - out[8 + j] * c.z; out[j * 4 + 3] = 0; }
    out[15] = 1; return out;
  }
  // ---------- The weight (M.stunts, on a road with M.real and M.pull) ----------
  // M.stunts = [[from, to], …], in metres from the start: the loops and rolls. With it the car has a weight, c.load, in g along the normal under it: 1 on the flat, more in a hollow, less over a crest, 0 in the air. It sets how hard the wheel turns (yawOf)
  // and what a held drift pays in nitro (pays). In a stunt, WEIGHT.off seconds with no load, or climbing at less than WEIGHT.slow, and the car comes off: for c.fall seconds it falls, with no control and touching nobody, and lands on the way out, half of its nitro gone.
  // The fall is numbers of the car's state only (fallA, fallD: sample and arc it left; fallB: the sample it lands on; fallT: seconds in all): the same online and for any player. The edges of a stunt guide (lip), and nobody is put back on the track inside one.
  // M.strips = [[from, to, km/h], …], in metres: boost strips. They push any car, hard, up to that speed, with the flame, the sound and the view of the mega boost, which they do not spend; not a car that brakes
  const WEIGHT = { heavy: 0.22, top: 1.5, light: 0.25, line: 0.6, max: 2.4, min: 0.3, off: 0.1, slow: 7, steep: 0.35, back: 27, strip: 42, glow: 0.2 }; // yaw gained per g over one, and its ceiling; least yaw with no weight; least the autopilot counts on; bounds of pays; s; m/s; rise per metre; m/s at the landing; m/s2; s the effects of a strip outlast it
  const yawOf = (g, least = WEIGHT.light) => g < 1 ? Math.max(least, g) : Math.min(WEIGHT.top, 1 + WEIGHT.heavy * (g - 1)), pays = g => clamp(g, WEIGHT.min, WEIGHT.max), loadOf = (q, v, sn, cs, m) => clamp(v * v * (q.kn * cs - q.kg * sn) / m / 9.81 + q.n[1] * cs - q.r[1] * sn, -2, 6);
  // one step of what is above; true: the car is in the air of a fall, nothing else moves it
  function weighs(c, inp, T, dt) {
    const { S, n } = T, s = S[c.idx], v = c.vx * s.tx + c.vz * s.tz;
    if (c.fall > 0) { const f = 1 - Math.max(0, c.fall - dt) / c.fallT, i = (c.fallA + Math.round((c.fallB - c.fallA + n) % n * f)) % n, q = S[i], V = WEIGHT.back;
      Object.assign(c, { fall: Math.max(0, c.fall - dt), dist: c.dist + (i - c.idx + n) % n, idx: i, d: 0, x: q.x, y: q.y, z: q.z, th: Math.atan2(q.tz, q.tx), vx: q.tx * V, vz: q.tz * V, vf: V, vl: 0, vy: 0, yaw: 0, sa: 0, dd: 0, drift: false, slide: 0, driftT: 0, boost: 0, punch: 0, hit: 0, rub: 0, land: 0, load: 0, back: 0 });
      if (!c.fall) { c.stun = STUN; c.land = 9; } return true; }
    if (T.strips && !c.air && !inp.brake) for (const [a, b, top] of T.strips) if (c.idx >= a && c.idx < b) { const g = clamp(top - v, 0, WEIGHT.strip * dt); c.vx += s.tx * g; c.vz += s.tz * g; c.shot = WEIGHT.glow; c.punch = Math.max(c.punch, c.shot); }
    const q = T.real[c.idx]; c.offT = q.stunt && !c.air && (c.load < 0 && q.n[1] < 0.7 || q.t[1] > WEIGHT.steep && v < WEIGHT.slow) ? (c.offT || 0) + dt : 0; if (c.offT <= WEIGHT.off) return false;
    c.offT = 0; c.fallA = c.idx; c.fallD = c.d; c.fallB = q.stunt; c.fall = c.fallT = clamp(1.15 * Math.sqrt(2 * Math.max(4, q.p[1] - s.y) / 9.81), 1, 4); c.nitro /= 2; c.nFall = (c.nFall || 0) + 1; return true;
  }
  // ---------- The launcher (M.launchers) ----------
  // M.launchers = [[from, lip, edge, landing, km/h, rise, floor], …], in metres, on a straight: a ramp from `from` to its lip, `rise` m higher, a gap down to the height `floor`, and a deck from its edge on. Everyone who drives in is fired: the bed brings any car
  // to the middle, straight ahead, and to that speed at least; who comes faster keeps his own. All fly the same arc to `landing`, each at his speed. In the air the wheel moves the car HURL.side m/s across, HURL.wide m from the axis at most. c.cast: 1 on the bed and in flight.
  const HURL = { side: 3.5, wide: 5, hold: 4, turn: 10 }; // m/s, m, per s (how fast the bed centres a car, and straightens it)
  function hurled(c, inp, T, dt) {
    for (const { a, lip, edge, end, x, z, tx, tz, th, v, drop, slope, y } of T.launchers) {
      const on = c.idx >= a && c.idx < edge, u = (c.x - x) * tx + (c.z - z) * tz, d = (c.z - z) * tx - (c.x - x) * tz; if (!on && !(c.cast && c.air && c.idx < end)) { if (c.idx > a - 30 && c.idx < end + 30) { c.cast = 0; const w = c.vx * tx + c.vz * tz; if (c.idx >= edge && c.idx < edge + 3 && w < 0) { c.vx -= tx * w; c.vz -= tz * w; } } continue; } // (nobody drives back off the deck)
      const bed = u < 0, v0 = Math.max(4, c.vx * tx + c.vz * tz), w = bed ? v0 + Math.max(0, v * v - v0 * v0) / 2 / Math.max(1, -u) * dt : v0, side = bed ? -d * HURL.hold : clamp(inp.steer * HURL.side, (-HURL.wide - d) * HURL.hold, (HURL.wide - d) * HURL.hold);
      c.cast = 1; c.vx = tx * w - tz * side; c.vz = tz * w + tx * side; c.vf = w; c.vl = 0; c.th += wrap(th + (bed ? 0 : side / w) - c.th) * Math.min(1, HURL.turn * dt); c.dd = c.sa = 0;
      if (bed) { c.shot = WEIGHT.glow; c.punch = Math.max(c.punch, c.shot); } else { c.air = true; c.gk = drop * w * w / T.grav; c.y = y + (slope - drop * u / 2) * u; c.vy = (slope - drop * u) * w; }
    }
  }
  // where a falling car is, and how it is turned (forward, up, right): thrown from its place on the ring to the way out, and turning by the shortest way to land on its wheels
  const quat = ([a, b, c]) => { const q = [[1 + a[0] + b[1] + c[2], b[2] - c[1], c[0] - a[2], a[1] - b[0]], [b[2] - c[1], 1 + a[0] - b[1] - c[2], a[1] + b[0], a[2] + c[0]], [c[0] - a[2], a[1] + b[0], 1 - a[0] + b[1] - c[2], b[2] + c[1]], [a[1] - b[0], a[2] + c[0], b[2] + c[1], 1 - a[0] - b[1] + c[2]]].reduce((m, v) => Math.hypot(...v) > Math.hypot(...m) ? v : m), l = Math.hypot(...q); return q.map(v => v / l); };
  function falling(T, c) {
    const at = (i, a) => { const q = T.real[i], sn = Math.sin(q.k * a), cs = Math.cos(q.k * a); return { p: realPoint(q, a), q: quat([q.t, [0, 1, 2].map(j => q.n[j] * cs - q.r[j] * sn), [0, 1, 2].map(j => q.r[j] * cs + q.n[j] * sn)]) }; }, A = at(c.fallA, c.fallD), B = at(c.fallB, 0), f = 1 - c.fall / c.fallT;
    const cos = A.q.reduce((s, v, i) => s + v * B.q[i], 0), g = Math.acos(Math.min(1, Math.abs(cos))), [u, w] = g < 1e-3 ? [1 - f, f] : [Math.sin((1 - f) * g) / Math.sin(g), Math.sin(f * g) / Math.sin(g)], [e, x, y, z] = unit4(A.q.map((v, i) => v * u + B.q[i] * w * (cos < 0 ? -1 : 1)));
    return { p: [0, 1, 2].map(j => lerp(A.p[j], B.p[j], f) + (j === 1 ? 9.81 / 2 * c.fallT ** 2 * f * (1 - f) : 0)), b: [[1 - 2 * (y * y + z * z), 2 * (x * y + e * z), 2 * (x * z - e * y)], [2 * (x * y - e * z), 1 - 2 * (x * x + z * z), 2 * (y * z + e * x)], [2 * (x * z + e * y), 2 * (y * z - e * x), 1 - 2 * (x * x + y * y)]] };
  }
  const unit4 = a => { const l = Math.hypot(...a); return a.map(v => v / l); };
  // What the real shape adds to a car that has just driven dt on the plan: the metres it covers along the road, the turn of the road under it, and the weight across. A metre of axis is m metres of surface where it stands, mv on the plan
  function onSurface(c, T, dt) {
    const s = T.S[c.idx], q = T.real[c.idx], a = c.d, k = q.k, sn = Math.sin(k * a), cs = Math.cos(k * a), X = k ? sn / k : a, Y = k ? (1 - cs) / k : 0;
    const m = Math.max(0.4, 1 - q.kg * X - q.kn * Y), mv = Math.max(0.3, 1 - q.pk * a), v = c.vx * s.tx + c.vz * s.tz, e = v * (mv / m - 1) * dt, side = -9.81 * (T.mapDef.pull || 0) * (q.r[1] * cs + q.n[1] * sn);
    const w = (v / m * (q.pk - q.kg * cs - q.kn * sn) + side * Math.sign(v) / Math.max(6, Math.hypot(c.vx, c.vz))) * dt, cw = Math.cos(w), sw = Math.sin(w), vx = c.vx;
    c.x += s.tx * e; c.z += s.tz * e; c.th += w; c.twist = (c.twist || 0) + w; c.vx = vx * cw - c.vz * sw; c.vz = vx * sw + c.vz * cw; // c.twist: all it was turned by, for the camera
    if (T.stunts) c.load = loadOf(q, v, sn, cs, m);
  }
  // On a closed section the same place comes back every girth: arc a of sample i, brought to the side of d. roomy: the half-width the autopilot has there (no end where there is no edge)
  const nearD = (T, i, a, d) => { const g = T.real && T.real[i].closed ? 2 * T.S[i].w : 0; return g ? a + g * Math.round((d - a) / g) : a; }, roomy = (T, i) => T.real && T.real[i].closed ? 1e3 : T.S[i].pl;
  // what two cars do to each other, f: b is brought to the side of a for it, and nothing happens where only the unrolled plan crosses itself
  function meet(T, a, b, f) { if (a.fall > 0 || b.fall > 0 || Math.abs(ahead(a, b, T.n)) > 20) return; const s = T.S[b.idx], g = nearD(T, b.idx, b.d, a.d) - b.d; b.x -= s.tz * g; b.z += s.tx * g; f(); b.x += s.tz * g; b.z -= s.tx * g; }
  // the line of the autopilot on the real road: the rails, then what the wheel has to do (kl) once the shape and the weight (at a common speed, 46 m/s) have done their part
  const JOIN = 45; // samples
  function lineOn(S, M, real) {
    const n = S.length, on = new Uint8Array(n), D = S.map(s => s.dl), ds = real[n - 1].s / (n - 1);
    for (const r of M.rail || []) { const round = real.findIndex(q => q.closed && q.s >= r[0][0]), g = round < 0 || real[round].s > r[r.length - 1][0] ? 0 : 2 * S[round].w; real.forEach((q, i) => { if (q.s < r[0][0] || q.s > r[r.length - 1][0]) return; let j = 0; while (r[j + 1][0] < q.s) j++; D[i] = lerp(r[j][1], r[j + 1][1], (q.s - r[j][0]) / (r[j + 1][0] - r[j][0])); if (g && !q.closed) D[i] -= g * Math.round(D[i] / g); on[i] = 1; }); } // where the tube is open, the same place without the girths ridden
    const own = D.slice(), rail = on.slice(); for (let i = 0; i < n; i++) if (rail[i]) for (const d of [-1, 1]) if (!rail[(i + d + n) % n]) for (let j = 1; j < JOIN; j++) { const q = (i + d * j + n) % n; if (rail[q]) break; const g = nearD({ S, n, real }, i, own[i], 0), f = j / JOIN, w = on[q] ? 0.5 : 1; D[q] += (lerp(g, own[q], f * f * (3 - 2 * f)) - own[q]) * w; on[q] = 2; } // its own line leaves a rail, and comes to it, without a kink
    if (M.rail) for (let p = 0; p < 30; p++) { const e = D.slice(); for (let i = 0; i < n; i++) { const a = e[(i - 1 + n) % n], b = e[(i + 1) % n]; if (Math.abs(a - b) < 12) D[i] = (a + 2 * e[i] + b) / 4; } } // (12 m in two samples: the line goes on a girth away)
    const met = [], psi = S.map((s, i) => { const q = real[i], a = D[i], k = q.k; let da = (D[(i + 1) % n] - D[(i - 1 + n) % n]) / 2 / ds; if (Math.abs(da) > 3) da = 0; met.push(Math.max(0.4, 1 - q.kg * (k ? Math.sin(k * a) / k : a) - q.kn * (k ? (1 - Math.cos(k * a)) / k : 0))); return Math.atan2(da, met[i]); });
    const calm = i => (M.stunts || []).reduce((f, [a, b]) => Math.min(f, Math.max(0, a - real[i].s, real[i].s - b) / 160), 1); // in a stunt, the middle; its own line joins it over 160 m
    if (M.stunts) { S.forEach((s, i) => { D[i] *= calm(i); }); }
    S.forEach((s, i) => { const q = real[i], a = s.dl = D[i], sn = Math.sin(q.k * a), cs = Math.cos(q.k * a), kg = (q.kg * cs + q.kn * sn) / met[i];
      s.kl = (on[i] ? ((psi[(i + 3) % n] - psi[(i - 3 + n) % n]) / 6 / ds / met[i] + kg) * Math.cos(psi[i]) : (s.kl - s.k) * (M.stunts ? calm(i) : 1) + kg) + 9.81 * (M.pull || 0) * (q.r[1] * cs + q.n[1] * sn) / 2116; s.k = q.kg; if (M.stunts) q.yaw = yawOf(loadOf(q, 46, sn, cs, met[i]), WEIGHT.line); if (M.live && on[i] === 1) s.live = a; });
  }

  // M = the map (one entry of MAPS). Control points (x,z) in metres, clockwise = bends toward rightDir. Start at [0]. HGT = altitude of each point.
  function buildTrack(THREE, M) {
    const W = M.W, CARD = M.car, SC = M.sc, HGT = M.pts.map(p => p[2]), PTS = M.pts.map(p => [p[0] * SC, p[1] * SC]), KT = { ...KT0 };
    // M.sprint = [finish, last]: a road from A to B instead of a loop. pts: the start [0] … the finish … the run-out up to point `last`, then the straight that leads to the start. Nothing joins that point to the next one: T.seam is the sample before the gap, T.fin the finish line.
    // A lap still counts n samples: at the finish line step() adds what is left of it, and puts the car back on the start line unless its race is over
    const SP = M.sprint, m0 = PTS.length, ord = PTS.map((_, i) => SP ? (i + SP[1] + 1) % m0 : i);
    const curve = new THREE.CatmullRomCurve3(ord.map(i => new THREE.Vector3(PTS[i][0], HGT[i], PTS[i][1])), !SP, 'centripetal');
    curve.arcLengthDivisions = 4000;
    const len = curve.getLength(), n = Math.round(len / 2), P = curve.getSpacedPoints(n), S = [];
    for (let i = 0; i < n; i++) {
      const p = P[i], q = P[i + 1], dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz);
      S.push({ x: p.x, y: p.y, z: p.z, tx: dx / l, tz: dz / l, k: 0, sl: (q.y - p.y) / l, dl: 0, kl: 0 }); // sl = slope; dl, kl = offset from centre and curvature of the autopilot's path
    }
    // signed curvature (>0 = bend to the right), smoothed over ±3 samples
    const side3 = i => S[SP ? clamp(i, 0, n - 1) : (i + n) % n];
    S.forEach((s, i) => { const a = side3(i - 3), b = side3(i + 3); s.k = s.kl = (a.tx * b.tz - a.tz * b.tx) / (6 * len / n); });
    // a fourth number in pts: the half-width of the road there, straight from one point to the next (the road is drawn at that width: T.fit)
    const fit = M.pts[0].length > 3; if (fit) S.forEach((s, i) => { const u = curve.getUtoTmapping(i / n) * (SP ? m0 - 1 : m0), j = Math.floor(u), a = M.pts[ord[j]][3], b = M.pts[ord[(j + 1) % m0]][3]; s.w = a + (b - a) * (u - j); });
    // M.twice: the road passes several times over the same ground: a control point is found by its length along the curve, the nearest sample may belong to another pass
    let lead0 = 0; const LENS = M.twice && curve.getLengths(4000);
    const near = p => { if (M.twice) { const i = PTS.indexOf(p), k = SP ? (i - SP[1] - 1 + m0) % m0 : i; return (Math.round(LENS[Math.round(k / (SP ? m0 - 1 : m0) * 4000)] / len * n) - lead0 + n) % n; } let b = 0, bd = 1e9; S.forEach((s, i) => { const d = (s.x - p[0]) ** 2 + (s.z - p[1]) ** 2; if (d < bd) { bd = d; b = i; } }); return b; };
    let seam, fin; if (SP) { const lead = near(PTS[0]); S.push(...S.splice(0, lead)); lead0 = lead; seam = n - lead - 1; fin = near(PTS[SP[0]]); }
    const at = i => near(PTS[i]), TUN = M.tun || [0, 0];
    // variable width: M.wide = [[a, b, w], …] half-width w (wider or narrower than W) between points a and b, blended over 60 m on each side; elsewhere W (s.w = half-width at the sample)
    if (!fit) S.forEach(s => s.w = W);
    for (const [a, b, w] of M.wide || []) { const i0 = at(a), l = (at(b) - i0 + n) % n; for (let k = -30; k <= l + 30; k++) { const f = Math.min(1, (k + 30) / 30, (l + 30 - k) / 30), s = S[(i0 + k + n) % n]; s.w = (w < W ? Math.min : Math.max)(s.w, W + (w - W) * f * f * (3 - 2 * f)); } }   // w < W: the track narrows (beach footbridge); no other map sets one
    // rollable walls: M.trough = [[a, b, width, radius], …] adds on each side of the flat, between points a and b, a quarter tube opening over 40 m (s.pl = half-width of the flat, s.rc = radius of the tube). A fifth value, -1 or 1: a bank, on that side only (left, right); it is done after the shoulder, whose place it takes
    S.forEach(s => { s.pl = s.w; s.rc = 0; });
    for (const [a, b, B, R, side] of M.trough || []) { if (side) continue; const i0 = at(a), l = (at(b) - i0 + n) % n, op = fit ? 25 : 20 /* (50 m: the road narrows to the flat of the pipe over the same length, so that the edge stays where it is) */; for (let k = 0; k <= l; k++) { const f = Math.min(1, k / op, (l - k) / op), s = S[(i0 + k) % n]; s.rc = R; s.w = (fit ? s.pl : W) + B * f * f * (3 - 2 * f); } }
    // shoulder: M.shoulder = [width, surface = 'verge'] pushes the walls back by `width` metres on each side; between the asphalt (s.a, its half-width) and the wall (s.w), the car drives on that surface. The flat of the
    // autopilot (s.pl) stays the asphalt: reference laps and rivals never use the shoulder. None in the tunnel nor along rollable walls: it closes over 60 m before them. Without the option s.a = s.w
    // By zones, M.shoulder = [[[a, b, left, right], …], surface]: full width from point a to point b (4.5 = halfway between points 4 and 5), blended over 60 m beyond each end like M.wide; where two zones meet, the wider counts. The walls: s.wl, s.wr (roadEdge)
    S.forEach(s => s.a = s.w);
    if (M.shoulder) { const shut = S.map((s, i) => s.rc > 0 || (M.tun && (i - at(TUN[0]) + n) % n <= (at(TUN[1]) - at(TUN[0]) + n) % n)), far = new Float32Array(n).fill(30);
      for (let i = 0; i < 2 * n; i++) far[i % n] = shut[i % n] ? 0 : Math.min(far[i % n], far[(i - 1 + n) % n] + 1); for (let i = 2 * n; i-- > 0;) far[i % n] = Math.min(far[i % n], far[(i + 1) % n] + 1);
      const [Z] = M.shoulder, whole = typeof Z === 'number', wl = new Float64Array(n).fill(whole ? Z : 0), wr = wl.slice(), ease = f => f * f * (3 - 2 * f), between = p => { const i = at(Math.floor(p)); return (i + Math.round((at(Math.ceil(p) % PTS.length) - i + n) % n * (p % 1))) % n; };
      for (const [a, b, l, r] of whole ? [] : Z) { const i0 = between(a), c = (between(b) - i0 + n) % n; for (let k = -30; k <= c + 30; k++) { const f = ease(Math.min(1, (k + 30) / 30, (c + 30 - k) / 30)), i = (i0 + k + n) % n; wl[i] = Math.max(wl[i], l * f); wr[i] = Math.max(wr[i], r * f); } }
      S.forEach((s, i) => { const f = ease(Math.min(1, far[i] / 30)); s.wl = s.a + wl[i] * f; s.wr = s.a + wr[i] * f; s.w = Math.max(s.wl, s.wr); }); }
    for (const [a, b, B, R, side] of M.trough || []) { if (!side) continue; const i0 = at(a), l = (at(b) - i0 + n) % n; for (let k = 0; k <= l; k++) { const f = Math.min(1, k / 20, (l - k) / 20), q = f * f * (3 - 2 * f), s = S[(i0 + k) % n], e = roadEdge(s, side), w = e + (s.pl + B - e) * q; if (q < 0.01) continue;
      s.rs = side; s.rc = R / q; s.wl = s.wl ?? s.w; s.wr = s.wr ?? s.w; if (side < 0) s.wl = w; else s.wr = w; s.w = Math.max(s.wl, s.wr); } } // it swells out of the ground: a wide tube that tightens
    // a fifth and a sixth number in pts: the distance from the axis to the edge on the left and on the right: open ground beyond the road (s.a), of the same surface. The autopilot stays on the road (s.pl); the player goes where he likes
    if (M.pts[0].length > 5) S.forEach((s, i) => { const u = curve.getUtoTmapping((SP ? (i + n - 1 - seam) % n : i) / n) * (SP ? m0 - 1 : m0), j = Math.floor(u), a = M.pts[ord[j]], b = M.pts[ord[(j + 1) % m0]]; s.wl = lerp(a[4], b[4], u - j); s.wr = lerp(a[5], b[5], u - j); s.w = Math.max(s.wl, s.wr); });
    // jumps: M.jumps = [[point, length, height, pit, depth, exit], …]: a ramp that rises in a parabola and ends cleanly at the point; behind it, an optional pit left by a 16 m ramp: a missed jump costs time, never blocks. With `exit`, the pit comes back to the road over that many metres, eased: a landing slope at any speed
    for (const [a, lip, edge, , , rise, floor] of M.real && M.launchers || []) { const cum = [0]; for (let i = 1; i < n; i++) cum.push(cum[i - 1] + Math.hypot(S[i].x - S[i - 1].x, S[i].z - S[i - 1].z)); S.forEach((s, i) => { const m = cum[i]; if (m >= a && m <= lip) s.y += rise * ((m - a) / (lip - a)) ** 2; else if (m > lip && m < edge) s.y = floor; }); } // (see hurled)
    for (const [p, L, h, F = 0, P = 0, E] of M.jumps || []) { const i0 = at(p), nl = Math.round(L / 2), nf = Math.round(F / 2), out = k => { const f = Math.min(1, (nf - k) / (E / 2 || 8)); return E ? f * f * (3 - 2 * f) : f; };
      for (let k = 1; k <= nl; k++) S[(i0 - nl + k + n) % n].y += h * (k / nl) ** 2;
      for (let k = 1; k <= nf; k++) S[(i0 + k) % n].y -= P * out(k); }
    const real = M.real ? realOf(S, M) : null;
    const vert = !!(M.jumps || M.trough);
    // M.evenJump = [speed (m/s), power, floor]: a car that takes off at v falls at grav × clamp(v / speed, floor, 1.3) ^ power. At power 2 the jump length no longer depends on v; at 0 nothing changes
    // M.bowls = [[x, z, floor radius, rim radius, height, power, r1, lipX, lipZ, halfWidth], …]: the ground rises round a flat floor like the inside of a crater, height × ((r - floor) / (rim - floor)) ^ power.
    //   The ribbon is at floor level inside it. Under the jump (within halfWidth of the line from the centre to the lip, beyond r1) the bowl fades to 0 at the rim: there the ribbon itself comes down from the lip
    // M.loft = [share, gravity]: the car has inertia on crater ground (M.dents, M.bowls). Without it the ground's vertical speed is read 2 m ahead of the car: it has vanished by the time the car is at a lip, and pulls down before a rim, so the car never leaves the ground.
    //   With it that speed is the one the ground really gave over the last step: past a rim the ground drops away and the car falls after it; at a lip it keeps `share` of its upward speed (the suspension takes the rest, on a landing against a rising slope too) and flies. Those hops fall at grav × `gravity`, not evenJump's
    // M.grav: the free-fall gravity of the map (the Moon: 1.62); M.dents = [[x, z, radius, depth], …]: bowls dug in the ground wherever the car drives (small craters), in map metres like pts
    const pits = (M.dents || M.bowls) && ((x, z) => { let h = 0; for (const [cx, cz, r, p] of M.dents || []) { const q = ((x - cx * SC) ** 2 + (z - cz * SC) ** 2) / (r * r * SC * SC); if (q < 1) h = Math.min(h, -p * (1 - q)); }
      for (const [cx, cz, rf, rr, H, p, r1, lx, lz, hw] of M.bowls || []) { const dx = x / SC - cx, dz = z / SC - cz, r = Math.hypot(dx, dz); if (r <= rf || r >= rr) continue;
        const l = Math.hypot(lx - cx, lz - cz), lip = r > r1 && dx * (lx - cx) + dz * (lz - cz) > 0 && Math.abs(dx * (lz - cz) - dz * (lx - cx)) / l < hw; // under the jump
        h += H * (((lip ? r1 : r) - rf) / (rr - rf)) ** p * (lip ? Math.max(0, 1 - (r - r1) / (0.7 * (rr - r1))) : 1); } // (nothing in the last 30 % before the rim: the lip must be the highest point)
      return h; });
    const on = p => { const i = at(Math.floor(p)); return (i + Math.round((at(Math.ceil(p) % PTS.length) - i + n) % n * (p % 1))) % n; }, soft = (v, w, e) => { const t = clamp((w / 2 - Math.abs(v)) / e, 0, 1); return t * t * (3 - 2 * t); }; // a point and its fraction, as in M.shoulder
    const kicks = M.kicks && M.kicks.map(([p, d, l, w, h, roll]) => { const s = S[on(p)]; return { x: s.x - s.tz * d, z: s.z + s.tx * d, tx: s.tx, tz: s.tz, l, w, h, roll, r: l + w }; });
    const dent = kicks ? (x, z) => { let y = pits ? pits(x, z) : 0; for (const b of kicks) { const dx = x - b.x, dz = z - b.z; if (Math.abs(dx) > b.r || Math.abs(dz) > b.r) continue; const u = dx * b.tx + dz * b.tz, v = dz * b.tx - dx * b.tz;
      if (b.roll) { if (Math.abs(u) < b.l / 2) y += b.h * (1 + Math.cos(2 * Math.PI * u / b.l)) / 2 * soft(v, b.w, 4); } else if (u > -b.l && u <= 0) y += b.h * ((u + b.l) / b.l) ** 2 * soft(v, b.w, 1.2); } return y; } : pits;
    const slides = M.slides && M.slides.map(([p, l, o0, o1, h]) => ({ a: on(p), l, o0, o1, h, dir: Math.atan((o1 - o0) / l) }));
    if (vert) S.forEach((s, i) => { const b = S[(i + 1) % n]; s.sl = (b.y - s.y) / Math.hypot(b.x - s.x, b.z - s.z); });
    // M.obst = [[x, z, half-width, half-length, ry = 0, y], …]: solid boxes standing on the drivable ground (wrecks, rubble, piers, buildings), in map metres like pts; ry turns the box like a three.js rotation.y.
    // y (altitude of its foot): given where the track passes over or under itself, the box only counts for the samples within 4 m of that altitude. T.obst[i] = the boxes within reach of sample i
    // An eleventh value, true: the box shuts the road from edge to edge, M.prow does not put a car aside there.
    // (the impact is in step(), the autopilot's path keeps 2.1 m clear of them below). No map without M.obst is affected.
    const OB = (M.obst || []).map(([x, z, hx, hz, ry = 0, y, , , rx, rz, shut]) => ({ shut, x: x * SC, z: z * SC, rx: rx === undefined ? null : rx * SC, rz: rz * SC, hx, hz, c: Math.cos(ry), s: Math.sin(ry), y, r: Math.hypot(hx, hz) }));
    const clear = M.clear || 2.1; // m: what the path leaves beside a box
    const rails = M.truck && M.truck.cars > 1 && M.truck.lanes, before = rails ? 26 : 6; // a map with trains: fast and wide, the path makes room for a box from further away (m along the road)
    const plates = M.plates ? M.plates.map(([x, z, a, b, w]) => [x * SC, z * SC, a * SC, b * SC, w]) : null;
    // M.jams: boxes like those of M.obst, that give way (see step()): number k is the bit k of c.smash
    (M.jams || []).forEach(([x, z, hx, hz, ry, y], brk) => OB.push({ brk, x: x * SC, z: z * SC, rx: null, rz: null, hx, hz, c: Math.cos(ry), s: Math.sin(ry), y, r: Math.hypot(hx, hz) }));
    const obst = M.obst ? S.map(s => OB.filter(o => (o.y == null || Math.abs(o.y - s.y) < 4) && Math.hypot(o.x - s.x, o.z - s.z) < o.r + s.w + before - 2)) : null;
    // the autopilot's path is the least-curvature line that stays on the road, 2.1 m from the walls (or from the foot of the faces: it stays on the flat), whatever the width (outside, inside line, outside).
    // One point every 8 m, each brought back to where its 4 neighbours would want it so the line turns as little as possible; then its curvature, by the circle through 3 points.
    {
      const m = 4, N = Math.floor(n / m), D = new Float64Array(N), pt = (i, d) => { const s = S[(i + n) % n]; return [s.x - s.tz * d, s.z + s.tx * d]; };
      // 6000 passes over all the points: loop with no allocation (flat arrays), it was most of the loading time of a mapDef. Same operations in the same order: identical result to the bit.
      const X = new Float64Array(N), Z = new Float64Array(N), TX = new Float64Array(N), TZ = new Float64Array(N), LIM = new Float64Array(N);
      for (let j = 0; j < N; j++) { const s = S[j * m]; X[j] = s.x; Z[j] = s.z; TX[j] = s.tx; TZ[j] = s.tz; LIM[j] = (real ? Math.min(s.pl, 16) : s.pl) - 3.2; } // shortcut: on a wide turned surface the path keeps within 13 m of the axis, a map that wants it on the walls gives its line (M.rail)
      // the limits of the path on each side. The boxes (M.obst) limit it too: of each outline (a point every 2 m) the part within 6 m along the road gives its extent across the road, d0 to d1, widened by 2.1 m (M.clear);
      // the path keeps to the gap between them that holds the axis of the road, or the nearest to it
      const LO = LIM.map(v => -v), HI = LIM.slice();
      if (obst) for (let j = 0; j < N; j++) { const I = []; for (const o of obst[j * m]) { let d0 = 1e9, d1 = -1e9;
        for (let e = 0; e < 4; e++) { const [u0, v0, u1, v1] = [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]][e], q = Math.ceil((e & 1 ? o.hz : o.hx) + 1);
          for (let i = 0; i < q; i++) { const u = (u0 + (u1 - u0) * i / q) * o.hx, v = (v0 + (v1 - v0) * i / q) * o.hz, qx = o.x + u * o.c + v * o.s - X[j], qz = o.z - u * o.s + v * o.c - Z[j];
            if (Math.abs(qx * TX[j] + qz * TZ[j]) < before) { const d = -qx * TZ[j] + qz * TX[j]; d0 = Math.min(d0, d); d1 = Math.max(d1, d); } } }
        if (d0 <= d1) I.push([d0 - clear, d1 + clear]); }
        if (I.length && rails) for (const l of rails) I.push([l - 3.5, l + 3.5]); // beside something solid, the track of the trains is no way through
        let lo = LO[j], best = null; const gap = (a, b) => { if (b > a && (!best || Math.max(a, -b, 0) < Math.max(best[0], -best[1], 0))) best = [a, b]; };
        for (const [a, b] of I.sort((p, q) => p[0] - q[0])) { gap(lo, Math.min(a, HI[j])); lo = Math.max(lo, b); } gap(lo, HI[j]);
        if (best) { LO[j] = best[0]; HI[j] = best[1]; } else LO[j] = HI[j] = 0; }
      if (SP) for (let k = -2; k < 4; k++) { const j = (Math.floor(seam / m) + k) % N; LO[j] = HI[j] = 0; } // both ends of the road: on the axis, or the far side of the gap would pull the path
      for (let it = 0; it < 6000; it++) for (let j = 0; j < N; j++) {
        const a = (j - 1 + N) % N, b = (j + 1) % N, a2 = (j - 2 + N) % N, b2 = (j + 2) % N;
        const ax = X[a] - TZ[a] * D[a], az = Z[a] + TX[a] * D[a], bx = X[b] - TZ[b] * D[b], bz = Z[b] + TX[b] * D[b];
        const a2x = X[a2] - TZ[a2] * D[a2], a2z = Z[a2] + TX[a2] * D[a2], b2x = X[b2] - TZ[b2] * D[b2], b2z = Z[b2] + TX[b2] * D[b2];
        D[j] = clamp(-((4 * (ax + bx) - a2x - b2x) / 6 - X[j]) * TZ[j] + ((4 * (az + bz) - a2z - b2z) / 6 - Z[j]) * TX[j], LO[j], HI[j]);
      }
      S.forEach((s, i) => { const j = Math.floor(i / m) % N, f = i / m - Math.floor(i / m); s.dl = D[j] + (D[(j + 1) % N] - D[j]) * f; });
      S.forEach((s, i) => { const a = pt(i - m, S[(i - m + n) % n].dl), b = pt(i, s.dl), c = pt(i + m, S[(i + m) % n].dl), ux = b[0] - a[0], uz = b[1] - a[1], vx = c[0] - b[0], vz = c[1] - b[1];
        s.kl = 2 * (ux * vz - uz * vx) / (Math.hypot(ux, uz) * Math.hypot(vx, vz) * Math.hypot(c[0] - a[0], c[1] - a[1])); });
    }
    if (real) lineOn(S, M, real);
    const metre = m => Math.max(0, real.findIndex(q => q.s >= m)), stunts = real && M.stunts ? M.stunts.map(([a, b]) => [metre(a), metre(b)]) : null; // T.real[i].stunt: the sample where who comes off here lands
    for (const [a, b] of stunts || []) for (let i = a - 30; i <= b + 10; i++) { const q = real[(i + n) % n]; q.lip = 1; if (i >= a && i < b) q.stunt = (b + 3) % n; }
    const launchers = real && M.stunts && M.launchers ? M.launchers.map(([a, l, e, d, kmh]) => { const lip = metre(l), end = metre(d), s = S[lip - 1], o = S[end], v = kmh / 3.6, far = Math.hypot(o.x - s.x, o.z - s.z), slope = (s.y - S[lip - 2].y) / 2; return { a: metre(a), lip, edge: metre(e), end: end + 20, x: s.x, z: s.z, y: s.y, tx: s.tx, tz: s.tz, th: Math.atan2(s.tz, s.tx), v, slope, drop: 2 * (slope * far - o.y + s.y) / far / far }; }) : null; // drop: how the arc bends down to the deck at `landing`, per metre
    for (const { a, end } of launchers || []) for (let i = a - 10; i <= end; i++) real[i].lip = 1;
    if (plates) for (const s of S) { const f = floorAt({ plates }, s.x - s.tz * s.dl, s.z + s.tx * s.dl); s.carry = f ? f[0] * s.tx + f[1] * s.tz : 0; s.turn = s.carry * s.k / (1 - s.k * s.dl); } // what a floor gives along the road, on the ideal line (m/s): added to the speed of its bend; and how fast it turns the car (rad/s)
    const t0 = at(TUN[0]), t1 = at(TUN[1]);
    // rain (th.rainFx): 1 = everywhere, or zones [point a, point b, strength] blended over 60 samples (120 m). T.rainFx = strength per sample (the image); T.surf = the road (see SURF)
    const span = (a0, a1, r) => i => { const a = (i - a0 + n) % n, L = (a1 - a0 + n) % n; return a < L ? 1 : Math.max(0, 1 - (a - L) / r, 1 - (n - a) / r); };
    const pz = Array.isArray(M.th.rainFx) ? M.th.rainFx.map(([a, b, f]) => [span(at(a), at(b), 60), f]) : null, tz = span(t0, t1, 20);
    const rainFx = Float32Array.from(S, (_, i) => pz ? Math.max(0, ...pz.map(([z, f]) => z(i) * f)) : M.th.rainFx ? 1 : 0);
    const sf = M.surf || {}, sz = (sf.zones || []).map(([a, b, t, f = 1]) => [span(at(a), at(b), 10), SURF[t], f]);
    const road = (i, k) => { let q = mixed(SURF[sf.backdrop || 'sec'], SURF.damp, (rainFx[i] ? clamp(0.3 + (rainFx[i] - 1) * 0.35, 0, 1) : 0) * k * (M.tun ? 1 - tz(i) : 1)); for (const [z, t, f] of sz) q = mixed(q, t, z(i) * f); return q; };
    const surf = S.map((_, i) => road(i, 1)), surfDry = surf.map((q, i) => rainFx[i] ? road(i, MO.sec) : q); // surfDry: the same road on the dry line (see MO)
    // tun: the map has a tunnel, from t0 to t1; h0-h1: "hot" sector for the music; sp: the two intermediate times (sample indices)
    KT.w0 *= (CARD.grip || 1) * (CARD.lock || 1); KT.w1 *= CARD.grip || 1; if (CARD.skid) { KT.angMax *= CARD.skid; KT.kIn *= 1 + (CARD.skid - 1) / 2; KT.scrub /= CARD.skid; } // skid: a car that hangs its tail out further, turns shorter there and loses less; a car more or less grippy turns more or less hard; lock: more steering lock, all of it at low speed, nothing at vref
    // jam [pt a, pt b, f]: between these points, trucks drive at f times their speed, so they pile up there (1/f times closer together). tau[j] = cumulative time (in samples at speed 1) up to j
    let tau = null; if (M.jam) { const [a, b, f] = M.jam, z = span(at(a), at(b), 10); tau = new Float64Array(n + 1); for (let j = 0; j < n; j++) tau[j + 1] = tau[j] + 1 / (1 - (1 - f) * z(j)); }
    const TK = { ...TRUCK, ...M.truck };
    // truck in double file: M.lorry = [point, offset in m]; parked against the kerb, on one side on odd laps, the other on even laps (see lorry())
    const cam = M.lorry && { i: (at(M.lorry[0]) + Math.round(M.lorry[1] / 2) + n) % n, d: W - 1.6 };
    return { S, n, real, stunts, strips: real && M.stunts && M.strips ? M.strips.map(([a, b, v]) => [metre(a), metre(b), v / 3.6]) : null, launchers, W, len, seam, fin, fit, tun: !!M.tun, t0, t1, tau, cam, h0: at(M.hotList[0]), h1: at(M.hotList[1]), sp: M.sect.map(at), rainFx, surf, surfDry, surfL: SURF[sf.wide], verge: M.shoulder ? SURF[M.shoulder[1] || 'verge'] : null, vert, grav: M.grav || GRAV, even: M.evenJump, softLand: !!M.softLand, loft: M.loft, climb: M.climb || [CLIMB, CLIMB], lip: !!M.lip, slides, dent, plates, racingLine: M.racingLine && M.racingLine.map(at), obst, calls: (M.calls || []).map(at), crocs: M.crocs && M.crocs.map(([p, sd, d]) => ({ i: at(p), d: sd * d })), oil: M.oil && M.oil.map(([m, d, l, w]) => ({ i: Math.round(m / len * n) % n, d, l, w })), mapDef: M, at, car: CARD, kt: KT,
      ramps: TK.ramp && straights(S, n, M.tun ? [t0, t1] : null),
      trucks: Array.from({ length: M.traffic || 0 }, (_, i) => ({ ...TK, ramp: 0, carrier: !!TK.ramp && i % TK.ramp === 0, rank: i % TK.cars, last: i % TK.cars === TK.cars - 1, lane: TK.ramp && i % TK.ramp === 0 ? 0 : TK.lanes[((i / TK.cars | 0) * 2) % TK.lanes.length], x: 0, y: 0, z: 0, th: 0, sl: 0, idx: 0, d: 0, vx: 0, vz: 0 })) }; // see traffic()
  }

  function newCar(T) {
    const i = T.n - 8, s = T.S[i]; // 16 m before the line
    return { x: s.x, z: s.z, th: Math.atan2(s.tz, s.tx), vx: 0, vz: 0, steer: 0, yaw: 0, idx: i, dist: -8, d: 0, hit: 0, vf: 0, vl: 0,
      score: 0, ongoing: 0, mult: 1, glD: 0, glT: 0, // drift mode (see GL); glD, glT: duration of the current drift, time since the last one
      drift: false, slide: 0, driftT: 0, dd: 0, sa: 0, nitro: 0, sec: 1, go: 0, boost: 0, mega: 0, punch: 0, asp: 0, stun: 0, nDrift: 0, nBoost: 0, nWall: 0, smash: 0, smashed: 0, // smash: the jams of the map (M.jams) already broken, one bit each; smashed: how the last one was, 1 sliding, 0.5 nose first; nitro: the gauge; boost: it pushes; mega, punch: the mega boost (see NI); asp: slipstream received (0 to 1, race); n… : tally (drifts, nitro bursts, wall impacts)
      manual: false, gear: 0, lastGear: 0, shiftT: 0, rpm: T.car.idle,
      back: 0, shield: 0, helped: false, wrongT: 0, // back on track (see backOnTrack): button held (s), protection left (s), put back during this lap; wrongT: time spent driving the wrong way (s)
      ...(T.slides && FREE), hull: T.car.hull, oilT: 0, oilS: 1, y: s.y, vy: 0, air: false, airT: 0, land: 0, hop: 0 }; // relief: height, vertical speed, airborne, duration of the current flight, impact speed at landing (a single step)
  }

  // Contact with a wall: N = unit normal towards the wall, o = penetration, T = direction of the wall in the direction of travel, sgT = side of the wall relative to T
  // (+1 = to the right), kw = curvature of the wall in the direction it turns the car (outside wall of a bend > 0)
  function intoWall(c, Nx, Nz, o, Tx, Tz, sgT, kw, dt) {
    const vn = c.vx * Nx + c.vz * Nz;
    c.x -= Nx * o; c.z -= Nz * o; c.rub = 1;
    if (Math.hypot(c.vx, c.vz) > 15) gains(c, NI.intoWall * dt); // grazing the wall fills the gauge (a solid impact, lower, halves it)
    // rubbing the wall brakes continuously; and the outside wall of a bend does not replace the tyres: leaning on it to turn costs speed, in proportion to what it turns (nothing along a straight wall)
    const v = Math.hypot(c.vx, c.vz), sc = Math.exp(-(WALL_RUB + WALL_MU * Math.max(0, kw * v - 0.1)) * dt); c.vx *= sc; c.vz *= sc;
    const off = Math.atan2(Tz - Nz * WALL_OFF, Tx - Nx * WALL_OFF), rel = wrap(c.th - off), // off: along the wall, a touch towards the road
      into = rel * sgT > 0 && Math.abs(rel) < 1.5, away = rel * sgT < 0 && Math.abs(rel) < 1.5; // nose turned towards the wall, or towards the road
    if (!away) c.th -= rel * Math.min(1, (into ? 25 : 4) * dt); // the wall straightens the car: wheel turned towards it, it slides along instead of planting itself in it. Never a nose that points to the road: a held drift, which still slides towards the wall, stayed stuck to it
    if (vn > 0) {
      // the dry loss only falls at arrival on the wall: staying pressed against it, wheel turned, only rubs
      const fresh = !(c.wallT > 0), sa = vn / Math.max(Math.hypot(c.vx, c.vz), 1), k = fresh ? 1 - clamp((sa - WALL_SOFT) * WALL_LOSS, 0, WALL_MAX) * (c.ca ? 2.5 : 1) : 1; // c.ca (CASSE): the full blow, or a wall no longer wore the front of the car, whose damage is read from the speed it lost (blowFrom)
      const u = vn + (into && Math.abs(rel) > 0.05 ? 0 : WALL_OFF) * Math.sqrt(Math.max(0, c.vx * c.vx + c.vz * c.vz - vn * vn)); c.vx = (c.vx - Nx * u) * k; c.vz = (c.vz - Nz * u) * k; c.hit = fresh ? vn : 0; c.edge = 0; if (fresh && vn > 2) c.nWall++; // a light bounce: the car leaves the wall at a small angle
      if (fresh || !away) c.th += wrap(off - c.th) * Math.min(0.5, vn * 0.03);
      if (fresh && sa > WALL_HARD && vn > 5) { c.dd = 0; c.driftT = 0; c.nitro *= SPILL; c.stun = STUN; } // a real impact takes a quarter of the gauge and cuts the engine for a moment
    }
    c.wallT = 0.4; c.off = off; c.offS = sgT;
  }
  const insidePlace = (T, x, z) => { const P = T.mapDef.place; return !!P && Math.hypot(x - P.c[0], z - P.c[1]) < P.r; }; // on the plaza, we drive everywhere

  // inp: {steer:-1..1 (droite>0), gas:0..1, brake:0..1, hand:bool}
  // one driving step, wheels on the ground
  function rolling(c, inp, T, dt) {
    const S = T.S, KT = T.kt, CARD = T.car, ca = c.ca; // ca: the damage state (CASSE mode only, see brokenImpact)
    if (c.oilT > 0) c.oilT -= dt; { const o = oilUnder(T, c); if (o) { if (!(c.oilT > 0)) c.oilS = Math.sign(c.d - o.d) || 1; c.oilT = OIL.t; } } // (stays at OIL.t over the puddle: the wheel is pulled one way there, and shakes after it)
    c.steer += clamp(inp.steer + (ca ? ca.dir : c.pull || 0) + (c.oilT > 0 ? OIL.wag * c.oilS * Math.cos((OIL.t - c.oilT) * OIL.pace) * Math.min(1, Math.hypot(c.vx, c.vz) / 30) : 0) - c.steer, -12 * dt, 12 * dt); // a bent axle or a flat tyre makes the car pull; c.pull, c.limp: the light damage of a race (see lightImpact)
    let fx = Math.cos(c.th), fz = Math.sin(c.th);
    let vf = c.vx * fx + c.vz * fz, vl = c.vz * fx - c.vx * fz;
    const sp = Math.abs(vf);
    // Drift (see KT0): drift button + wheel, above 45 km/h; it locks its direction (c.dd) while the button is held; the wheel only opens or closes the arcRadius.
    const Q = c.ground = surfAt(T, c); // c.ground: the ground under the car, for rolling (audio.js)
    const traction = (1 - Q.gripCoef) * (CARD.grip || 1) * (ca ? ca.grip : 1); // grip = ground × car (so that the speed follows the nose)
    if (!c.dd && inp.hand && sp > 12 * (1 - Q.gl) && Math.abs(inp.steer) > 0.3 * (1 - Q.gl)) { c.dd = Math.sign(inp.steer); c.nDrift++; }
    if (c.dd && (!inp.hand || sp < 10 * (1 - Q.gl))) { c.dd = 0; c.driftT = 0; }
    if (c.dd) gains(c, NI.gl * (T.stunts ? pays(c.load ?? 1) : 1) * Math.min(1, c.driftT / 0.6) * Math.min(1, sp / TOP) * dt); // held drift fills the gauge, all the more the longer and faster it goes
    c.frA = !!(inp.hand && !c.dd && sp > 8); // drift button without wheel: rear brake
    c.aq = Q.aq ? clamp((sp - Q.vaq) / 4, 0, 1) : 0; // route glissante : moins de lacet, encore moins en aquaplaning
    const ks = (T.stunts ? yawOf(c.load ?? 1) : 1) * (1 - Q.corner) * (1 - Q.aq * c.aq) * (ca ? ca.grip : 1), om = omega(sp, KT) * ks, sd = c.steer * (c.dd || 0), a = Math.min(1, traction); // ks: ground grip for turning (the car is in w0, w1)
    const outTarget = (c.dd || 0) * KT.angMax * (sd >= 0 ? lerp(KT.aN, KT.aIn, sd) : lerp(KT.aN, KT.aOut, -sd)) * (1.5 - 0.5 * a);
    const dsa = (outTarget - c.sa) * Math.min(1, dt * (c.dd ? KT.sar * (1.5 - 0.5 * a) : KT.sarOut));
    const w = c.dd ? c.dd * om * (sd >= 0 ? lerp(KT.kN, yawIn(c, KT), sd) : lerp(KT.kN, KT.kOut, -sd)) : c.steer * om * (inp.gas && !inp.brake ? 1 : KT.lift);
    c.yaw += (w - c.yaw) * Math.min(1, dt * (c.dd ? KT.yr : 18)); // out of drift the response is almost immediate; in drift the turn tightens gradually
    c.sa += dsa;
    c.th += c.yaw * (Math.sign(vf) || 1) * dt + (c.dd ? dsa : 0); // on exiting a drift the nose does not come back: it's the trajectory that rejoins the nose, the car sets off where it points
    fx = Math.cos(c.th); fz = Math.sin(c.th);
    vf = c.vx * fx + c.vz * fz; vl = c.vz * fx - c.vx * fz;
    // Engine and gearbox: the rpm is what the wheels impose through the engaged gear, the torque is read off the engine curve,
    // and each gear change cuts thrust for 0.25 s (the time to declutch). Automatic gearbox: shifts up at 7500 rpm, downshifts below ~4000.
    const K = CARD.final * 30 / (Math.PI * CARD.wheel), av = Math.abs(vf); // rpm per m/s, for a gear ratio of 1
    if (!c.manual && av < 3) c.gear = c.lastGear = 0; // nearly at standstill: the automatic gearbox goes straight back to 1st
    if (!c.manual && c.shiftT <= 0) {
      if (av * K * CARD.ratios[c.gear] > CARD.up && c.gear < CARD.ratios.length - 1) c.gear++;
      else if (c.gear > 0 && av * K * CARD.ratios[c.gear - 1] < CARD.down) c.gear--;
    }
    if (c.gear !== c.lastGear) { c.shiftT = 0.25; c.lastGear = c.gear; }
    const ratio = CARD.ratios[c.gear], wr = av * K * ratio, er = Math.max(wr, c.gear === 0 && inp.gas ? 3500 : CARD.idle); // in 1st, the clutch slips around 3500 rpm on pull-away
    c.rpm += (Math.min(er, CARD.red + 150) - c.rpm) * Math.min(1, dt * 18);
    const spacer = inp.nitro && inp.gas && c.nitro > 0 && !c.sec ? 1 : 0; if (spacer && !c.boost) { c.nBoost++; if (c.mega >= 1) { c.mega = 0; c.punch = NI.punch; } }
    let acc = 0, rup = false;
    if (c.shiftT > 0) c.shiftT -= dt;
    else if (wr > CARD.red * (c.gear === CARD.ratios.length - 1 ? 1 - (c.limp || 0) : 1) && !((spacer || c.shot > 0) && c.gear === CARD.ratios.length - 1)) { acc = -6 * Math.sign(vf); rup = true; } // over-rev: rev limiter and heavy engine braking
    else {
      const tqe = inp.gas * torque(CARD, er) - (1 - inp.gas) * (20 + 0.01 * er) * Math.sign(vf); // engine torque, or engine braking off-throttle
      acc = Math.min(CARD.trac * (1 - Q.trac), tqe * ratio * CARD.final * CARD.eff / CARD.wheel / CARD.mass); // capped by grip (~1.1 g in 4WD, less in rear-wheel drive)
    }
    if (ca && acc > 0) acc *= ca.p; // damaged engine: less thrust
    c.boost = spacer || c.punch > 0 ? 1 : 0; // (on the last gear nitro goes past the limiter: it also pushes a car at the end of a straight; on the others the limiter holds, otherwise a 1st gear held in a manual gearbox would keep all its torque beyond max rpm)
    if (spacer) { c.nitro = Math.max(0, c.nitro - dt / NI.dur); acc += NI.acc * (rup ? 1 : 1 + NI.rep * Math.max(0, 1 - av / TOP)); } // at the limiter, the base thrust only: it always holds
    if (c.punch > 0) { c.punch -= dt; if (c.shot > 0) c.shot -= dt; else acc += NI.hit; } // (c.shot: on a boost strip, which pushes by itself: only the effects)
    if (c.nitro <= 0) c.sec = 1; else if (c.nitro >= NI.sec) c.sec = 0; // dry gauge: nitro waits for a segment (NI.sec); otherwise drift, slipstream or the wall would make it push endlessly on a net, with the gauge shown empty
    if (c.stun > 0) { c.stun -= dt; if (acc > 0) acc *= 0.2; }
    vf += acc * dt;
    const s0 = S[c.idx], sl = T.real && T.mapDef.pull != null ? T.mapDef.pull * T.real[c.idx].t[1] : s0.sl; if (Math.abs(vf) > 1) vf -= 9.81 * sl * (fx * s0.tx + fz * s0.tz) * dt; // the slope pushes or holds back
    if (inp.brake) vf -= (vf > 0.5 ? 18 : 12) * (1 - Q.brakes) * inp.brake * dt;
    if (vf > 0) vf -= ((c.frA ? KT.brakeRear * (1 - Q.brakes) : 0) + (c.dd ? KT.scrub * Math.abs(c.sa) / KT.angMax + (c.driftT < KT.entryT ? KT.entry : 0) : 0)) * dt; // rear brake; drifting uses up a little speed, starting to drift a little more
    if (vf < -12) vf = -12;
    // aerodynamic drag (½·ρ·Cd·A·v²), rolling resistance, and a little speed lost while turning
    if (c.asp) gains(c, NI.asp * c.asp * dt); // in the slipstream: less drag, and the gauge rises
    vf -= (0.6 * CARD.cd * CARD.area * (1 - NI.acx * c.asp) * vf * Math.abs(vf) / CARD.mass / (ca ? ca.vf * ca.vf : (1 - (c.limp || 0)) ** 2) +((Math.abs(vf) > 0.3 ? 0.15 + Q.rollAmt : 0) + KT.tv * Math.abs(c.yaw) * Math.min(1, sp / 10)) * Math.sign(vf)) * dt;
    // no tyres breaking loose: the speed follows the car's nose (offset by the drift angle when drifting), without losing anything; a side impact is caught in a tenth of a second
    const v0 = Math.hypot(vf, vl);
    const dvl = (-Math.sin(c.sa) * v0 - vl) * Math.min(1, 25 * (c.dd ? Math.pow(traction, 0.35) : traction) * (1 - Q.aqc * c.aq) * dt); // on a slippery road (or a car with little grip), the speed follows the nose with a delay: the car fishtails
    vl += dvl;
    if (v0 > 1) { const k = v0 / Math.max(Math.hypot(vf, vl), 1e-3); vf *= k; vl *= k; }
    c.slide = Math.min(1, Math.abs(c.sa) / KT.angMax); c.drift = !!c.dd;
    if (c.dd) c.driftT += dt;
    c.vx = fx * vf - fz * vl; c.vz = fz * vf + fx * vl;
    c.x += c.vx * dt; c.z += c.vz * dt; c.vf = vf; c.vl = vl;
  }
  // one airborne step: the car keeps its heading and speed, less drag; throttle held, the engine revs freely
  function flies(c, inp, CARD, dt, soft) { // soft (M.softLand): the engine runs light instead, so that its revs climb at the landing; from the red line they fell, which sounded like braking
    const k = 1 - 0.6 * CARD.cd * CARD.area * Math.hypot(c.vx, c.vz) / CARD.mass * dt;
    c.vx *= k; c.vz *= k; c.x += c.vx * dt; c.z += c.vz * dt; c.yaw = 0; c.airT += dt; c.boost = 0; // no nitro in the air
    if (inp.gas) c.rpm += (CARD.red * (soft ? 0.5 : 1) - c.rpm) * Math.min(1, dt * 6);
  }

  // The footprint of a car: hull = [half-length, half-width, radius of its corners] (car() in maps.js). Does it meet the solid box centred on (bx, bz), of half-sides hx along (ux, uz) and hz across?
  // HIT, reused: the unit normal towards the box and how deep they overlap. Both are looked at in the frame of the box: car centre (cx, cz), nose (p, -q), right side (q, p)
  const HIT = { x: 0, z: 0, o: 0 };
  function meets(c, [HL, HW, HR], bx, bz, ux, uz, hx, hz) {
    const X = HL - HR, W = HW - HR, fx = Math.cos(c.th), fz = Math.sin(c.th), p = fx * ux + fz * uz, q = fx * uz - fz * ux, P = Math.abs(p), Q = Math.abs(q), dx = c.x - bx, dz = c.z - bz, cx = dx * ux + dz * uz, cz = dz * ux - dx * uz;
    const u = cx * p - cz * q, v = cx * q + cz * p, over = [hx + X * P + W * Q - Math.abs(cx), hz + X * Q + W * P - Math.abs(cz), X + hx * P + hz * Q - Math.abs(u), W + hx * Q + hz * P - Math.abs(v)], m = Math.min(...over); if (m <= -HR) return false;
    let nx, nz, o = m + HR; const sg = t => t > 0 ? -1 : 1;
    if (m > 0) { const k = over.indexOf(m); [nx, nz] = k === 0 ? [sg(cx), 0] : k === 1 ? [0, sg(cz)] : k === 2 ? [p * sg(u), -q * sg(u)] : [q * sg(v), p * sg(v)]; } // out by the shortest way
    else { let best = HR; // apart by less than the rounding: the two nearest points, one of which is a corner
      const see = (x, z) => { const l = Math.hypot(x, z); if (l < best) { best = l; nx = x / (l || 1); nz = z / (l || 1); } };
      for (const a of [-1, 1]) for (const b of [-1, 1]) { const x = cx + a * X * p + b * W * q, z = cz - a * X * q + b * W * p; see(clamp(x, -hx, hx) - x, clamp(z, -hz, hz) - z);
        const gx = a * hx - cx, gz = b * hz - cz, A = gx * p - gz * q, B = gx * q + gz * p, ra = A - clamp(A, -X, X), rb = B - clamp(B, -W, W); see(ra * p + rb * q, rb * p - ra * q); }
      if (best >= HR || !best) return false; o = HR - best; }
    HIT.x = nx * ux - nz * uz; HIT.z = nx * uz + nz * ux; HIT.o = o; return true;
  }

  function step(c, inp, T, dt) {
    const S = T.S, n = T.n;
    c.shield = Math.max(0, c.shield - dt);
    { const s = S[c.idx], w = c.vx * s.tx + c.vz * s.tz < -3 && Math.cos(c.th) * s.tx + Math.sin(c.th) * s.tz < 0; c.wrongT = w && !(Math.abs(c.d) > roadEdge(s, c.d) && insidePlace(T, c.x, c.z)) ? c.wrongT + dt : 0; } // (not while reversing: the nose must point back too; off the road, on a plaza, you go round as you like)
    c.rev = c.rev > 0 ? c.rev - dt : 0; c.slow = inp.gas > 0 && Math.abs(c.vf) < 2 && !c.rev ? (c.slow || 0) + dt : 0; // for the autopilot: time spent pushing without moving, and backing up left
    if (T.stunts && weighs(c, inp, T, dt)) return; if (T.launchers) hurled(c, inp, T, dt);
    points(c, dt); // (before the step: c.hit still carries the impact of the previous step, trucks included)
    const inp0 = inp; if (T.slides) { style(c, inp, dt); inp = freed(c, inp); }
    const fl = c.air ? null : floorAt(T, c.x, c.z); if (fl && fl[3]) { const s = S[c.idx], v = fl[0] * s.tx + fl[1] * s.tz; fl[0] = s.tx * v; fl[1] = s.tz * v; fl[2] = v * s.k / (1 - s.k * c.d); } // a ring carries a car along the road and turns it as the road turns: exactly its own motion in the bend it goes round. Before and after, where the road is straight, its true motion pulled the car across into the inner wall
    if (c.air) { if (c.hang) hangs(T, c, dt); T.slides ? glides(c, inp, T, dt) : flies(c, inp, T.car, dt, T.softLand); if (T.stunts) c.load = 0; }
    else if (fl) { // on a floor that turns (M.plates): the tyres work against it, and it carries and turns the car. Its edge needs no blending: the tyres bring the car to the new speed in a few tenths
      const s = S[c.idx], sg = Math.sign(c.d), p = (fl[1] * s.tx - fl[0] * s.tz) * sg; if (c.wallT > 0 && p > 0) { fl[0] += s.tz * sg * p; fl[1] -= s.tx * sg * p; } // (a disc) held by the edge of the road, the car lets slip what the floor gives towards it: the tyres would turn that into speed along the nose, without end
      c.vx -= fl[0]; c.vz -= fl[1];
      if (!inp.brake && c.vx * Math.cos(c.th) + c.vz * Math.sin(c.th) < 0) { const k = Math.max(0, 1 - 10 * dt / Math.hypot(c.vx, c.vz)); c.vx *= k; c.vz *= k; } // slipping back on the floor: the tyres hold, and the floor takes the car along
      rolling(c, inp, T, dt); c.vx += fl[0]; c.vz += fl[1]; c.x += fl[0] * dt; c.z += fl[1] * dt; c.th += fl[2] * dt;
      const fx = Math.cos(c.th), fz = Math.sin(c.th); c.vf = c.vx * fx + c.vz * fz; c.vl = c.vz * fx - c.vx * fz; } // the speed over the ground again
    else { rolling(c, inp, T, dt); if (c.on) { c.vx += Math.cos(c.th) * SLIDE_ON.glide * dt; c.vz += Math.sin(c.th) * SLIDE_ON.glide * dt; } if (c.kick > 0) { c.kick -= dt; c.vx += Math.cos(c.th) * LIP.acc * dt; c.vz += Math.sin(c.th) * LIP.acc * dt; } if (T.real) onSurface(c, T, dt); }
    // position on the track + walls (impossible to cut: a completed lap is always valid)
    let b = c.idx, bd = 1e9;
    // on the plaza you cut where you like: we search for the nearest sample well further ahead
    for (let j = -6, jm = insidePlace(T, c.x, c.z) ? 250 : 14; j <= jm; j++) { const i = (c.idx + j + n) % n, s = S[i], d = (s.x - c.x) ** 2 + (s.z - c.z) ** 2; if (d < bd) { bd = d; b = i; } }
    c.dist += ((b - c.idx + n + n / 2) % n) - n / 2;
    if (c.idx < T.fin && b >= T.fin && b <= T.seam) { // the finish line of a road from A to B (M.sprint)
      c.dist += n - b; if (!(c.dist >= c.goal)) return void Object.assign(c, placed(T, c, 0, LAUNCH.mid), { hit: 0, rub: 0, smash: 0 }); }
    c.idx = b;
    const s = S[b], nx = -s.tz, nz = s.tx, HULL = T.car.hull, [HL, HW, HR] = HULL, across = () => (c.x - s.x) * nx + (c.z - s.z) * nz, lean = 1 / Math.hypot(1, slope(s, roadEdge(s, c.d = across()))); // at the top of a rollable wall the car leans: its width counts along the slope, it climbs to the very edge
    if (T.slides) onEdges(T, c, inp0, s, dt); c.hit = 0; c.rub = 0; c.wallT = (c.wallT || 0) - dt; c.truckT = (c.truckT || 0) - dt;
    const pipe = T.lip && s.rc && !s.rs, L = roadEdge(s, c.d) - HW * lean; if (T.lip && Math.abs(c.d) > L - 0.05 && (c.hang || pipe && !c.air)) throws(T, c, s, L);
    const Z = T.real && T.real[b]; if (Z && Z.closed && Math.abs(c.d) > s.w) { const g = -2 * s.w * Math.sign(c.d); c.d += g; c.x += nx * g; c.z += nz * g; } // all the way round: the same place, a girth across the plan
    // off the road and off the plaza: the four corners and the middle of the two flanks, each against the road beside it; the wall pushes back the one that goes farthest through it; then once more, only to move the car, which the wall has turned
    const P = T.mapDef.place, tube = !!P && inTube(T, c, s.y); let near = -Infinity;
    const along = pipe || Z && Z.lip ? [0] : [HL - HR, 0, HR - HL]; // an edge that throws or guides takes the middle of the car: a nose turned towards it is no impact
    if (!(Z && Z.closed)) for (let pass = 0, o = 1; pass < 2 && o > 0; pass++) { const fx = Math.cos(c.th), fz = Math.sin(c.th), d0 = across(); let wx = 0, wz = 0, w = null, sd = 0; o = 0;
      for (const u of along) for (const v of [HW - HR, HR - HW]) {
        const x = c.x + fx * u - fz * v, z = c.z + fz * u + fx * v, far = q => (q.x - x) ** 2 + (q.z - z) ** 2, dir = u * (fx * s.tx + fz * s.tz) < 0 ? n - 1 : 1; let i = b, q = s; for (let m = 0, a; m < 4 && far(a = S[(i + dir) % n]) < far(q); m++) { i = (i + dir) % n; q = a; }
        const al = (x - q.x) * q.tx + (z - q.z) * q.tz, r = S[(i + (al < 0 ? n - 1 : 1)) % n], d = d0 + ((z - q.z) * q.tx - (x - q.x) * q.tz - d0) * lean, p = Math.abs(d) + HR * lean - lerp(roadEdge(q, d), roadEdge(r, d), Math.min(1, Math.abs(al) / 2)), l = P ? Math.hypot(x - P.c[0], z - P.c[1]) : 0, pr = P && !tube ? l + HR - P.r : Infinity; near = Math.max(near, Math.min(p, pr)); // p, pr: how far past the edge of the road, past the plaza circle
        if (Math.min(p, pr) <= o) continue;
        // P.gap: the circle is only a wall beyond gap m from the road, where the scenery draws it; closer, the road wall continues straight (a gap between the two, at the join)
        if (pr < p && p > (P.gap || 0)) { o = pr; w = null; wx = (x - P.c[0]) / l; wz = (z - P.c[1]) / l; } else { o = p; w = q; sd = Math.sign(d); wx = -q.tz * sd; wz = q.tx * sd; }
      }
      if (o > 0 && w && Z && Z.lip) { // it guides: back on the lip, speed and nose along it, nothing lost
        const v = Math.hypot(c.vx, c.vz), h = Math.atan2(s.tz, s.tx) + sd * (Math.atan((S[(b + 1) % n].w - s.w) / 2) - 0.02), f = c.vx * s.tx + c.vz * s.tz < 0 ? -1 : 1, out = (c.vx * nx + c.vz * nz) * sd;
        c.x -= wx * o; c.z -= wz * o; c.edge = 1; near = -Infinity; if (out > 0) { c.vx = Math.cos(h) * v * f; c.vz = Math.sin(h) * v * f; c.th += wrap(h - c.th) * Math.min(1, 12 * dt); } break; }
      if (pass) { c.x -= wx * o; c.z -= wz * o; } else if (o > 0) {
        if (w) intoWall(c, wx, wz, o, w.tx, w.tz, sd, -w.k * sd, dt); else { const t = c.vx * -wz + c.vz * wx > 0 ? 1 : -1; intoWall(c, wx, wz, o, -wz * t, wx * t, -t, 1 / P.r, dt); }
        c.edge = 1; // the last wall touched is the edge of the road, not something solid standing on it (see impacts)
      }
    }
    c.d = across(); const fx = Math.cos(c.th), fz = Math.sin(c.th);
    if (!c.rub && !c.dd && c.wallT > 0.2) { const rel = wrap(c.th - c.off); if (rel * c.offS > 0 && Math.abs(rel) < 1.5) c.th -= rel * Math.min(1, 12 * dt); } // just off a wall: the nose finishes turning towards the road, or it would come back to rub. Not in a drift, which this straightened: it bounced from wall to wall
    if (!c.rub && near > -0.01 && Math.hypot(c.vx, c.vz) > 15) gains(c, NI.intoWall * dt); // a finger away is still grazing: the wall straightens the car, which takes its corner off at once
    if (T.racingLine && !c.rub && near > -1 && Math.hypot(c.vx, c.vz) > 15 && (b - T.racingLine[0] + n) % n < (T.racingLine[1] - T.racingLine[0] + n) % n) gains(c, NI.racingLine * dt); // the inside line grazing the wall, without touching it (M.racingLine)
    if (s.live !== undefined && Math.hypot(c.vx, c.vz) > 15 && Math.abs(nearD(T, b, s.live, c.d) - c.d) < T.mapDef.live[0]) gains(c, T.mapDef.live[1] * dt); // on a live rail (M.live)
    const solid = (Nx, Nz, o, kw = 0) => { const t = c.vx * -Nz + c.vz * Nx > 0 ? 1 : -1; intoWall(c, Nx, Nz, o, -Nz * t, Nx * t, -t, kw, dt); };
    // the piers of a monument placed on the plaza (triumphal arch): boxes in the monument's frame
    if (P && P.piers) { const cs = Math.cos(P.a), sn = Math.sin(P.a); for (const [px, pz, hx, hz] of P.piers) if (meets(c, HULL, P.c[0] + px * cs + pz * sn, P.c[1] - px * sn + pz * cs, cs, -sn, hx, hz)) solid(HIT.x, HIT.z, HIT.o); }
    // the monument's central reservation: a ring of chained bollards of radius island[0], open over island[1] m on each side of the axis of the great arch; a thin wall, rubbed on both sides: the outline stays on the side of its middle
    if (P && P.island) { const X = c.x - P.c[0], Z = c.z - P.c[1], sd = Math.hypot(X, Z) < P.island[0] ? 1 : -1; let o = 0, wx = 0, wz = 0;
      for (const u of [HL - HR, 0, HR - HL]) for (const v of [HW - HR, HR - HW]) { const x = X + fx * u - fz * v, z = Z + fz * u + fx * v, l = Math.hypot(x, z), p = (l - P.island[0]) * sd + HR; if (p > o && Math.abs(x * Math.cos(P.a) - z * Math.sin(P.a)) > P.island[1]) { o = p; wx = sd * x / l; wz = sd * z / l; } }
      if (o) solid(wx, wz, o, sd / P.island[0]); }
    // the double-file truck (T.cam): a 9 × 2.5 m box in the road's frame, on the side given by this car's lap
    if (T.cam) { const o = lorry(T, c), q = S[o.idx]; if (meets(c, HULL, q.x - q.tz * o.d, q.z + q.tx * o.d, q.tx, q.tz, 4.5, 1.25)) solid(HIT.x, HIT.z, HIT.o); }
    // the solid boxes of the map (M.obst)
    if (T.obst) for (const o of T.obst[b]) {
      if (o.brk !== undefined && c.smash >> o.brk & 1) continue; // a jam already broken
      const side = o.rx === null ? 0 : (c.x - o.rx) * nx + (c.z - o.rz) * nz > 0 ? 1 : -1; if (side && side * ((o.x - o.rx) * nx + (o.z - o.rz) * nz) < 0) continue; // half of a point set in the middle of the road (rx, rz: on its axis): it only pushes the cars on its own side
      if (!meets(c, HULL, o.x, o.z, o.c, -o.s, o.hx, o.hz)) continue;
      // M.jams: a jam breaks at the first touch and never stops a car. Sliding into it is the right way: the speed is kept and the nitro gauge fills; nose first costs half the speed
      if (o.brk !== undefined) { c.smash |= 1 << o.brk; c.smashed = c.dd && Math.abs(c.sa) > 0.2 ? 1 : 0.5; if (c.smashed === 1) gains(c, 0.33); else { c.stun = 0.35; c.vx *= 0.5; c.vz *= 0.5; } continue; }
      let Nx = HIT.x, Nz = HIT.z, p = HIT.o; const pw = T.mapDef.prow, al = Nx * s.tx + Nz * s.tz;
      // M.prow = k: the end of a box that faces the traffic acts as a prow. Its push is turned across the road, to the side of the box the car is on, or to the middle of the road when the box stands against an edge (less than 3 m behind it): it is put aside, never stopped dead
      if (pw && !o.shut && al > pw && c.vx * s.tx + c.vz * s.tz > 0) { const od = (o.x - s.x) * nx + (o.z - s.z) * nz, sg = -side || (Math.abs(od) + o.hx > roadEdge(s, od) - 3 ? Math.sign(od) : (c.x - o.x) * nx + (c.z - o.z) * nz > 0 ? -1 : 1), q = Math.sqrt(1 - pw * pw) * sg; Nx = s.tx * pw + nx * q; Nz = s.tz * pw + nz * q; c.x -= HIT.x * p; c.z -= HIT.z * p; p = Math.min(p, 0.3); } // held at the face of the box while it is put aside: it used to go 1.5 m into it
      solid(Nx, Nz, p);
    }
    // relief: free fall, unless the ground is there (the ground of a crater lifts a car as a slope of 1.5 at most: over the sharp edge of its rim, the step was read as a speed and threw the car kilometres up)
    const g = ground(T, c);
    if (c.on) { c.y = g; c.vy = s.sl * (c.vx * s.tx + c.vz * s.tz); c.air = false; c.airT = 0; c.land = 0; return; }
    if (!T.vert && !c.hop) { c.y = g; return; } // c.hop: the car is on the ramp of a truck, or flies off it (see hitTraffic)
    const vy = c.vy - T.grav * (c.air && c.gk || 1) * dt, y = c.y + vy * dt, sg = (c.x - s.x) * s.tx + (c.z - s.z) * s.tz < 0 ? S[(b - 1 + n) % n] : s, dv = !T.dent || inTube(T, c, sg.y) ? 0 : T.loft ? clamp((T.dent(c.x, c.z) - T.dent(c.x - c.vx * dt, c.z - c.vz * dt)) / dt, -1.5 * Math.hypot(c.vx, c.vz), 1.5 * Math.hypot(c.vx, c.vz)) : (T.dent(c.x + c.vx * 0.05, c.z + c.vz * 0.05) - T.dent(c.x, c.z)) / 0.05, vg = sg.sl * (c.vx * sg.tx + c.vz * sg.tz) + (T.loft && dv > 0 ? dv * T.loft[0] : dv); c.land = 0; // (and the slope of craters, M.dents and M.bowls: going down one the car stays on the ground, coming out of one it is thrown up) // sg: the ribbon section under the car; vg: the vertical speed its slope gives the car (the wall does not count here: climbing it does not launch into the air)
    const p = slope(s, c.d);
    if (y > g && (c.airT || !p)) { const was = c.air; c.y = y; c.vy = vy; c.air = y - g > DROOP;
      if (c.air && !was) c.gk = c.hop ? RAMP.gk : T.loft && (c.lo || dv) ? T.loft[1] : T.even ? clamp(Math.hypot(c.vx, c.vz) / T.even[0], T.even[2], 1.3) ** T.even[1] : 1; // M.evenJump: gravity of this flight, lighter for a slow car (c.gk): everyone lands in the same area
      return; } // (on a wall you do not take off: the speed pins the car to it, it follows the surface)
    if (c.airT) { c.land = vg - vy; const k = c.hop || T.softLand ? 1 : 1 - clamp((c.land - LAND0) * LANDK, 0, LANDX); c.vx *= k; c.vz *= k; c.airT = 0; }
    c.y = g; c.vy = vg; c.air = false; c.hop = 0; if (T.loft) c.lo = dv !== 0; // M.loft (see buildTrack): c.lo, the last ground touched was a crater's
    { const hp = wallFace(s, c.d), dh = hp - (c.hp ?? hp); c.hp = hp; // c.hp: height on the wall at the previous step
      if (dh) { const v2 = c.vx * c.vx + c.vz * c.vz, k = Math.sqrt(Math.max(1, v2 - 2 * GRAV * (s.rs ? 1 : T.climb[dh > 0 ? 0 : 1]) * dh) / Math.max(1, v2)); c.vx *= k; c.vz *= k; } }
    // on a wall, gravity pulls down the slope: across the car it makes it turn (it's the banked turn that carries), along its axis it slows it going up and speeds it going down
    // and the tyres, squashed against the concrete, turn all the harder: the wheel's yaw gains the load factor 1 / cos(slope)
    if (p) { const a = -GRAV * p * (T.lip && !s.rs && (c.vx * nx + c.vz * nz) * p > 0 ? LIP.pull : 1); c.vx += nx * a * dt; c.vz += nz * a * dt; c.th += ((nz * Math.cos(c.th) - nx * Math.sin(c.th)) * a / Math.max(4, Math.hypot(c.vx, c.vz)) + c.yaw * (Math.sqrt(1 + p * p) - 1)) * dt; }
  }

  // Back on track: inp.back held for BACK.hold s puts the car back behind where it was, at the centre of the road, nose along it, at low speed. Called before the step, by stepRace for the humans, by game.js outside a race.
  // It costs half of the nitro, the drift chain and 0.8 s of engine, as after a real impact (without it, a car standing at the start would gain from its 5 m/s); c.helped: this lap does not count for records (session.js). others: the vehicles to keep clear of.
  // The place: the first sample behind from where a copy of the car can roll for 1 s without touching anything (step() knows every wall and solid object), away from the other vehicles.
  // car c put down on the axis at sample i, rolling at v
  function placed(T, c, i, v) { const s = T.S[i], p = { ...c, x: s.x, y: s.y, z: s.z, d: 0, hp: 0, ...(T.slides && FREE), idx: i, th: Math.atan2(s.tz, s.tx), vx: s.tx * v, vz: s.tz * v, vf: v, vl: 0, vy: 0, air: false, airT: 0, land: 0, hop: 0,
    steer: 0, yaw: 0, sa: 0, dd: 0, drift: false, slide: 0, driftT: 0, boost: 0, punch: 0, gear: 0, lastGear: 0, shiftT: 0, wallT: 0, truckT: 0, slow: 0, wrongT: 0 }; p.y = ground(T, p); return p; }
  const BACK = { hold: 0.5, v: 5, shield: 2, clear: 8 }; // s, m/s, s, m
  function backOnTrack(c, inp, T, others, dt) {
    if (c.fall > 0) return; const was = c.back; c.back = inp.back ? was + dt : 0; if (was >= BACK.hold || c.back < BACK.hold) return; // once per press
    const roll = { steer: 0, gas: 0, brake: 0, hand: false };
    for (let k = 1; k < T.n; k++) {
      const i = (c.idx - k + T.n) % T.n, s = T.S[i]; if (T.stunts && T.stunts.some(([a, b]) => i > a - 25 && i < b) || T.launchers && T.launchers.some(q => i > q.a - 25 && i < q.end)) continue; // (never in a stunt: 50 m before its foot)
      if (others.some(o => o !== c && Math.abs(o.y - s.y) < 4 && Math.hypot(o.x - s.x, o.z - s.z) < BACK.clear)) continue;
      const p = Object.assign(placed(T, c, i, BACK.v), { dist: c.dist - k, ongoing: 0, glD: 0, mult: 1, nitro: c.nitro / 2, stun: 0.8, hit: 0, shield: BACK.shield, helped: true, ...(T.slides && { sty: c.sty }) });
      const q = { ...p }; let free = true;
      for (let j = 0; j < 120 && free; j++) { step(q, roll, T, 1 / 120); free = !q.rub; }
      if (free) { Object.assign(c, p); return; }
    }
  }

  // Autopilot: used for the node test, for ?auto mode, to bring the car back after finishing, and for opponents in raceCase.
  // lvl = driver level (1 = clean reference lap; lower = less throttle and slower bends).
  // others = cars to avoid: it shifts over to overtake a slower car, doesn't cut in while level with it, and brakes if stuck behind.
  // speed allowed at sample idx = that of each bend of the upcoming path, plus what can be shed by braking from there (brk / 4 = 10 m/s² by default, 2 m per sample)
  // on a slippery surface (SURF): bends at the yaw it leaves (with a margin where the nose is slower than in rain: the car widens out), without exceeding the aquaplaning threshold where it would no longer pass, and longer braking
  // It depends only on the sample: computed once per sample and per braking brk (4 x m/s²) and kept in T.va (200 bends looked at, 8 times per frame in a race otherwise). Used by the autopilot and the HUD corner alert.
  function vAllowed(T, idx, brk = 40) {
    const S = T.S, n = T.n;
    if (T.vaSurf !== T.surf) { T.va = {}; T.vaSurf = T.surf; } // (it also depends on the surface: if T.surf changes, we start again from zero)
    const VA = T.va[brk] || (T.va[brk] = new Float64Array(n).fill(-1));
    let va = VA[idx];
    if (va < 0) {
      va = 1e9; let fr = 0; // fr: what braking can recover by then, surface by surface (an ice patch ahead is braked for first)
      for (let j = 0; j < 200; j++) {
        const i = (idx + j) % n, Q = surf(T, i), k = Math.abs(S[i].kl) + 1e-4, g = 1.2 * (T.stunts ? T.real[i].yaw : 1) * (1 - Q.corner) * (1 - 0.8 * Math.max(0, Q.gripCoef - 0.5)), vq = Q.vaq;
        let v = vturn(g, k, T.kt); if (Q.aq && v > vq) v = Math.max(vq, vturn(g * (1 - Q.aq), k, T.kt)); // beyond the aquaplaning threshold, with some margin: the car fishtails there
        if (T.plates) v = Math.max(0, v + S[i].carry);
        va = Math.min(va, Math.sqrt(v ** 2 + fr)); fr += brk * (1 - Q.brakes);
      }
      VA[idx] = va;
    }
    return va;
  }
  // HUD corner alert, at speed sp (m/s) from sample idx: only a bend that, within the next 3.6 s, forces losing more than a third of this speed (surface included).
  // Returns the signed distance to the first sample too tight, in m (> 0 bend to the right, < 0 to the left), or 0: the HUD counts it down to the entry (once inside, or braked enough, it falls silent).
  // (The old rule, any bend under 90 m radius above 108 km/h, rang up to ten times per lap; the next one only said the side, not when.)
  function alertCorner(T, idx, sp, f = 0.65) {
    if (sp < 15) return 0;
    for (const i of T.calls) { const j = (i - idx + T.n) % T.n; if (j && j <= 25) return Math.sign(T.S[i].k) * j * 2; } // M.calls: bends the eye cannot read, announced at any speed over the last 50 m
    const S = T.S, n = T.n, D = Math.round(sp * 0.6), greenhouse = i => { const Q = surf(T, i), g = 1.2 * (T.stunts ? T.real[i].yaw : 1) * (1 - Q.corner) * (1 - 0.8 * Math.max(0, Q.gripCoef - 0.5)); return vturn(g, Math.abs(S[i].kl) + 1e-4, T.kt) + (S[i].carry || 0) < sp * f; };
    if (greenhouse(idx)) return 0; // already inside
    for (let j = 1; j < 3 * D; j++) { const i = (idx + j) % n; if (greenhouse(i)) return (Math.sign(S[i].k) || 1) * j * 2; } // 2 m per sample
    return 0;
  }
  // how far the bend at sample i turns in all, in rad, wherever i is in it (HUD: past 2.5, a hairpin)
  function bendAngle(T, i) { const S = T.S, n = T.n, sg = Math.sign(S[i].k); let a = 0; for (const [j0, st] of [[0, 1], [-1, -1]]) for (let j = j0; Math.abs(j) < n / 2; j += st) { const k = S[(i + j + n) % n].k * sg; if (k < 0.003) break; a += k * 2; } return a; } // 2 m per sample
  // the double-file truck as seen by car c: sample and offset from the axis (signed); it switches side at each lap of c (reused object, static: serves as an obstacle for the autopilot)
  const CAM = { idx: 0, d: 0, vx: 0, vz: 0 }, lorry = (T, c) => Object.assign(CAM, { idx: T.cam.i, d: (Math.floor(c.dist / T.n) & 1 ? 1 : -1) * T.cam.d });
  // P = what a rival's style asks (see plan()); without it, the plain driver: reference laps, ghosts, humans on autopilot, CASSE.
  const ahead = (c, o, n) => ((o.idx - c.idx + n + n / 2) % n) - n / 2; // how far o is ahead of c along the track, in 2 m samples (< 0: behind)
  // a rival in a half-pipe (M.lip), side = the wall it goes up first: from wall to wall, a back flip at each, as long as there is room for another flight; otherwise null
  function pipes(c, T, side) {
    const s = T.S[c.idx], far = T.S[(c.idx + 60) % T.n]; if (c.hang && c.air) return { steer: 0, gas: 1, brake: 0, hand: c.airT < 0.1 || c.airT < 1.2 && c.flip < 5.2, tgt: c.d, nitro: false };
    if (!s.rc || s.rs || !far.rc || far.rs) return null; const on = Math.abs(c.d) > s.pl, out = -c.vx * s.tz + c.vz * s.tx; if (on || Math.abs(out) > 6) side = Math.sign(out);
    return { steer: clamp(wrap(Math.atan2(s.tz, s.tx) + side * 0.5 - c.th) * 3, -1, 1), gas: 1, brake: 0, hand: false, tgt: c.d, nitro: false };
  }
  function autopilot(c, T, lvl = 1, others = [], P = null) {
    const S = T.S, n = T.n, sp = Math.hypot(c.vx, c.vz), look = 3 + Math.floor(sp * 0.1);
    // pinned against a box or another car (gas held under 2 m/s for 1.5 s, counted by step()): back up for 1.2 s, nose swinging toward the road
    // third time at the same place (walled in between solid boxes, no way out by itself): a rival is put back on the ideal line, which avoids them, at a standstill, once no car is within 5 m of that spot
    if (c.slow > 1.5) { c.slow = 0; c.rev = 1.2; c.jams = Math.abs(c.dist - c.jamAt) < 5 ? c.jams + 1 : 1; c.jamAt = c.dist;
      const s = S[c.idx], x = s.x - s.tz * s.dl, z = s.z + s.tx * s.dl;
      if (P && c.jams > 2 && others.every(o => o === c || Math.hypot(o.x - x, o.z - z) > 5)) { c.jams = c.rev = c.vx = c.vz = 0; c.x = x; c.z = z; c.th = Math.atan2(s.tz, s.tx); } }
    if (c.rev > 0) { const la = S[(c.idx + 6) % n]; return { steer: -clamp(wrap(Math.atan2(la.z - c.z, la.x - c.x) - c.th) * 3, -1, 1), gas: 0, brake: 1, hand: false }; }
    const ride = P && P.lip && (c.air || others.every(o => { const g = ahead(c, o, n); return o === c || o.air || g < -2 || g > 8 || Math.abs(o.d - c.d) > 8; })) && pipes(c, T, P.lip); if (ride) return ride; // (never across the way of a car beside it)
    const li = (c.idx + look) % n, line = P ? nearD(T, li, P.line, c.d) : T.real ? nearD(T, li, S[li].dl, c.d) : 0, roomOf = o => o.half ? 3.8 : P ? P.room : 3.4; const lim = T.real ? roomy(T, c.idx) - 1.8 : T.mapDef.truck && T.mapDef.truck.cars > 1 ? S[c.idx].pl - 1.8 : 5.5; let off = 0, vcap = 1e9, best = 1e9, bestT = 1e9, capT = 1e9; // the nearest car and the nearest truck of the traffic are looked at apart: the truck decides of the side, whatever car is closer
    for (const o of T.cam ? [...others, lorry(T, c)] : others) {
      if (o === c) continue;
      const g = ahead(c, o, n), so = Math.hypot(o.vx, o.vz), near = o.half ? 5 : 3, room = roomOf(o), od = nearD(T, o.idx, o.d, c.d); // near: samples between the two centres while they are side by side; a truck of the traffic is longer, and seen from further
      if (g < -near || g > 8 + sp * (o.half ? 1.2 : 0.7) || g >= (o.half ? bestT : best) || (g > near && so >= sp)) continue;
      if (o.half) bestT = g; else best = g;
      let side = Math.abs(c.d - od) > 1 ? Math.sign(c.d - od) : od > 0 ? -1 : 1; // already on one side: stay there; otherwise pass where there is room
      if (g > near && Math.abs(od + side * room) > lim) side = -side; // not enough room on this side and still behind: pass on the other
      const want = od + side * room; // stay on the trajectory, unless closer than room to it: then move away by as much
      const to = clamp(side > 0 ? Math.max(line, want) : Math.min(line, want), -lim, lim); if (o.half) off = to || 1e-6; else if (bestT === 1e9) off = to; // (0 would read as nothing to avoid)
      // tight against the wall at its height: give way; stuck behind it: brake in time and match its speed
      const cap = g > 0 && Math.abs(want) > lim ? so * 0.9 : g > 0 && Math.abs(c.d - od) < (o.half ? 2.7 : 2.4) && g * 2 - (o.half ? 12 : 7) < (sp * sp - so * so) / 28 ? so : 1e9; if (o.half) capT = cap; else vcap = cap;
    }
    vcap = Math.min(vcap, capT);
    if (P) vcap = Math.max(vcap, 4); // a rival keeps creeping: stopped behind a parked truck, it would wait for good, off the gas, and never count as pinned
    const la = S[li], dl = nearD(T, li, la.dl, c.d);
    // at the start, keep its grid lane and rejoin the trajectory only within 300 m: otherwise all the cars dive together towards the same line (often against a wall)
    const base = P ? line : dl; let tgt = off || (c.file ? base + (c.file - base) * clamp(1 - c.dist / 150, 0, 1) : base);
    if (P) { // a rival leaves room for every car alongside, whatever its line wants (aiming further when it is already too close: in a bend the car runs outside its target); between two cars, the middle; never into the wall
      const max = roomy(T, li) - 1.6; let lo = -max, hi = max;
      for (const o of others) if (o !== c && Math.abs(ahead(c, o, n)) <= (o.half ? 5 : 3)) { const od = nearD(T, o.idx, o.d, c.d), room = roomOf(o), m = room + 2 * Math.max(0, room - Math.abs(c.d - od)); if (c.d > od) lo = Math.min(max, Math.max(lo, od + m)); else hi = Math.max(-max, Math.min(hi, od - m)); }
      tgt = lo > hi ? (lo + hi) / 2 : clamp(tgt, lo, hi); }
    if (T.mapDef.rail) tgt = clamp(tgt, c.d - 1.8 * look, c.d + 1.8 * look); // never across the road, 42 degrees at most: far from its line in a tube, it went round and round
    const e = wrap(Math.atan2(la.z + la.tx * tgt - c.z, la.x - la.tz * tgt - c.x) - c.th);
    // below level 1, the peak drops too: on a map where the car hits the limiter (Paris, the arena), the level only mattered in bends and the rivals held together in a procession
    const C = T.car, vg = T.vg || (T.vg = C.red / 60 * 2 * Math.PI * C.wheel / (C.ratios[C.ratios.length - 1] * C.final)); // vg: the peak at the limiter, on the last gear
    const va = vAllowed(T, c.idx, T.mapDef.rail ? 25 : P ? P.brk : 40), vt = Math.min(vcap, va * lvl * ((P ? P.slow || Math.abs(tgt - dl) > 1 : off) ? 0.9 : 1), lvl < 1 ? vg * lvl : 1e9); // slower off the trajectory
    const st = clamp(e * 3, -1, 1);
    return { steer: st, gas: sp < vt && (Math.abs(st) < 1 || sp < 20) ? lvl : 0, brake: sp > vt + 3 ? 1 : 0, hand: false, tgt, nitro: sp < vt - (!P ? 20 : c.boost ? 3 : 12) && Math.abs(st) < (P && c.boost ? 0.6 : 0.25) && (c.boost > 0 || c.nitro > (P ? P.gauge : 0.3)) }; // nitro: on a straight, far from the next braking (a rival, which refills by drifting, spends it sooner), in full bursts (it waits until it has a third of the gauge; an attacker keeps it for the car ahead, see plan())
  }

  // ---------- Race against BOTS opponents ----------
  // API for game.js (no rendering here):
  //   R = newRace(T, laps = 3, lvls = AI_LVL, el = 0, opt = {})  creates the raceCase. R.cars[0] = player (last on the grid), R.cars[1..] = opponents, fastest at the front; opt.grid[i] = starting place of car i (0 = pole), for a different grid.
  //                                            opt.diff = the DIFF row played: gives the opponents their style (STYLES); without it they all drive alike. opt.light: light damage (lightImpact).
  //   stepRace(R, inp, dt)                     advances all cars by one step (dt = 1/120). inp = the player's controls, as step(), plus back (see backOnTrack) ;
  //                                            inp = null: the player is driven by the BOTS (?auto mode, or after finishing). Do not call during the detally.
  //   Several humans (split screen): newRace(T, laps, lvls, el, { humans: 2 }). The humans are the first cars (R.cars[0] = player 1, R.cars[1] = player 2, then the BOTS of lvls),
  //     on the last places of the grid (player 1 last). stepRace(R, [inp1, inp2], dt): one input per human; missing or null input = the autopilot drives that human.
  //     The BOTS' rubber band is set from the average of the humans still in raceCase. R.h = number of humans.
  //   Two-player Drift: newRace(T, 2, [], 0, { humans: 2, timedOut }), time limit in seconds for each car. c.score, c.ongoing, c.mult as in solo; a car-to-car impact (c.bump > 2) breaks the chain;
  //     c.pts = score of the round, frozen at the car's finish, zero if it finishes outside the time limit.
  //   R.t = race time (s); R.done = true when everyone has finished; R.laps = number of lapCount.
  //   Per car, in addition to the fields of newCar() (x, z, th, vf, rpm, drift, hit...):
  //     c.pos  = live place (1 = first)     c.lap = current lap (1..laps)
  //     c.ending  = final time (s), 0 until it has finished; after finishing the car keeps driving
  //     c.bump = impact speed (m/s) of a hit against another car during this step, otherwise 0 (c.hit remains the hit against a wall)
  //     c.dist = progress in 2 m samples from the line (cumulative laps); c.lvl = driver level
  //   raceOrder(R) = cars sorted by place: this is also the final ranking, once R.done.
  //   Elimination variant: newRace(T, laps, lvls, el, { elim: true }). As many laps as cars (laps is ignored); at each crossing of the line by the leader from the end of lap 2,
  //     the last car on track leaves: c.out = time of its exit (0 otherwise), it has no c.ending. The first lap is protected, the last one is played between two cars. Ranking = reverse order of the outputs.
  //     A car that has left moves to the side and stops; it no longer touches or slipstreams anyone, and the others' autopilot ignores it. R.done: the winner has crossed the line.
  // DIFF: the three difficulties on the menu. k multiplies the opponents' level; el = rubber band: up to ±el of pace depending on the gap to the player (full effect at 300 m),
  // the leading BOTS ease off a little when the player is far behind and push when they lead. Level capped at LVL_MAX: beyond that the autopilot touches the wallMeshes.
  // Aggression: room = distance a rival keeps between its axis and another car's (m; they touch at 2.2); door = what a defender leaves free on the inside, on top of the line's 2.1 m (null: it does not defend);
  // late = braking the attacker counts on (4 x m/s², see vAllowed: 40 for everybody else, 72 is all the car has).
  const DIFF = [{ label: 'DÉTENTE', go: 0.3, k: 0.9, el: 0.05, room: 3.8, door: null, late: 40 }, { label: 'NORMAL', go: 0.6, k: 1, el: 0.03, room: 3.4, door: 1.2, late: 52 }, { label: 'CHAUD', go: 0.8, k: 1.04, el: 0.015, room: 2.7, door: 0, late: 60 }], LVL_MAX = 1.04;
  const AI_LVL = [0.99, 0.97, 0.95]; // level of each opponent: the only pace setting (1 = the autopilot's clean lap)
  // Style of each opponent, same order: the defender covers the inside, the attacker hunts the car ahead, the steady one does neither. lip = the wall of a half-pipe (M.lip) it goes up first. nerve = seconds with a car close behind before it takes a bend wide (a mistake never comes from chance).
  const STYLES = [{ cover: true, nerve: 7, lip: 1 }, { hunt: true, nerve: 4 }, { nerve: 14, lip: -1 }];
  const CR = 1.1, CO = 1.2; // CR: how far from the middle of a car a blow is placed (impacts). The size of a car is car.hull: a box against what stands (step), three circles in a row against another car, which slides off a rounded nose (collide). Against a truck (hitTraffic): 2 circles of radius CR, at ±CO m along its axis

  // Drag start: nobody leaves the line at a standstill. The revs held at GO (rev, 0 to 1: built up during the countdown, game.js) give the speed of the launch, in m/s:
  // min to mid below the green zone, max inside it (lo to hi), spin above (the wheels slip). late = s after GO during which revs that come in later (online) still count; c.go = the launch already given
  const LAUNCH = { lo: 0.68, hi: 0.9, min: 8, mid: 20, max: 28, spin: 14, late: 1.5 };
  function launch(c, T, rev) {
    const L = LAUNCH, v = rev > L.hi ? L.spin : rev >= L.lo ? L.max : L.min + (L.mid - L.min) * rev / L.lo, more = v - c.go, R = T.car; if (more <= 0) return;
    c.go = v; c.vx += Math.cos(c.th) * more; c.vz += Math.sin(c.th) * more; c.vf += more;
    while (c.gear < R.ratios.length - 1 && v * R.final * 30 / (Math.PI * R.wheel) * R.ratios[c.gear] > R.up) c.gear++; c.lastGear = c.gear; // already in the right gear, manual gearbox too
  }
  function newRace(T, laps = 3, lvls = AI_LVL, el = 0, opt = {}) {
    const h = opt.humans || 1, N = h + lvls.length; // humans first (0 = player 1, 1 = player 2), at the back of the grid: player 1 last, as in solo
    const cars = [...Array(h).fill(1), ...lvls].map((lvl, i) => {
      const c = newCar(T), k = opt.grid ? opt.grid[i] : i < h ? N - 1 - i : i - h, j = T.n - 8 - 4 * k, s = T.S[j], d = k % 2 ? 3 : -3; // grille en quinconce, 8 m entre deux places
      return Object.assign(c, { x: s.x - s.tz * d, z: s.z + s.tx * d, y: s.y, th: Math.atan2(s.tz, s.tx), idx: j, dist: -8 - 4 * k, d, file: d, lvl, cool: 0, pos: k + 1, lap: 1, ending: 0, out: 0, bump: 0 });
    });
    if (T.fin) for (const c of cars) c.goal = (opt.elim ? N : laps) * T.n; // past it, a car is not sent back to the start
    const mo = T.rainFx.some(p => p) ? new Float32Array(T.n * MO.nbr).fill(1) : null; cars.forEach(c => { c.mo = mo; }); // race wetness (see MO), shared by its cars
    if (opt.broken) cars.forEach(c => { c.ca = brokenFresh(); }); else if (opt.light) cars.forEach(c => { c.limp = c.pull = 0; c.light = { z: [0, 0, 0, 0], z0: [0, 0, 0, 0], lap: 1, t: -1 }; });
    if (opt.diff && !opt.broken) cars.slice(h).forEach(c => { c.temper = { press: 0, wide: 0, out: 0, cover: 0, within: false }; }); // (CASSE has its own temperament, see seek)
    return { T, cars, mo, laps: opt.elim ? cars.length : laps, el, diff: opt.diff, elim: !!opt.elim, broken: !!opt.broken, launch: !!opt.launch, light: !!opt.light && !opt.broken, td: [], h, timedOut: opt.timedOut || 0, headEl: 0, t: 0, done: false };
  }

  // Cups: several maps in a row, points at each race. Cars are designated by their index in R.cars (0 = player, 1.. = rivals of the map: points follow the place in the list, not the name).
  // tourAll(pts, arrival) : pts = points of each car before the round, arrival = indices of the cars in finishing order (empty: nothing has been run yet). Pure function, returns
  //   pts (points after the round), ranking (indices, from leader to last; on a tie the player ahead, then the slowest rival) and grid (grid[i] = starting place of car i, 0 = pole:
  //   the reverse of the ranking, to pass to newRace as opt.grid). At zero everywhere, it is the grid of an ordinary race.
  const SCORING = [10, 6, 3, 1];
  function tourAll(pts, arrival = []) {
    pts = pts.map((p, i) => p + (SCORING[arrival.indexOf(i)] || 0));
    const n = pts.length, ranking = pts.map((_, i) => i).sort((a, b) => pts[b] - pts[a] || (b || n) - (a || n));
    return { pts, ranking, grid: pts.map((_, i) => n - 1 - ranking.indexOf(i)) };
  }

  // Drift driver (tests and gold traces): it drifts when the trajectory asks for more than entr of the grip yaw, holds it while it asks for more than holdFrac on the same side,
  // and doses the wheel so the drift yaw (see KT0) follows the trajectory. lv, lg: autopilot level off-drift and in drift (lg lowered on slippery ground); nitro as soon as it accelerates; it doesn't start a drift on the iceSurf.
  function driveSkid(T, lv, lg, entr, holdFrac) {
    return c => { const a = autopilot(c, T, c.dd ? 1 + (lg - 1) * (1 - surfAt(T, c).corner) : lv), gas = a.gas ? 1 : 0; return { ...(slides(c, T, a, entr, holdFrac) || { ...a, nitro: !!gas }), gas }; };
  }
  // The drift of that driver, laid over the input a of the autopilot: null when the bend does not ask for one. tgt: a rival's offset (without it, the ideal line); may: allowed to start one.
  // SLIDE, for the rivals: lvl = level in a drift, start, hold = entr, holdFrac above, room = metres kept from the inner edge, which a drift closes on, aim = how hard it comes back to its line.
  const SLIDE = { lvl: 1.05, start: 0.9, hold: 0.3, room: 7, aim: 3 };
  function slides(c, T, a, entr, holdFrac, tgt, may = true) {
    const { S, n } = T, KT = T.kt, Q = surfAt(T, c), sp = Math.hypot(c.vx, c.vz), li = (c.idx + 3 + Math.floor(sp * 0.1)) % n, la = S[li], ks = (T.stunts ? yawOf(c.load ?? 1) : 1) * (1 - Q.corner) * (1 - Q.aq * (c.aq || 0)), om = omega(sp, KT) * ks, d = c.dd || Math.sign(la.kl), rival = tgt !== undefined, to = rival ? d * Math.min(d * tgt, roomy(T, li) - SLIDE.room) : nearD(T, li, la.dl, c.d);
    const need = s => s.kl * sp - (s.turn || 0), dmd = s => need(s) / om, err = wrap(Math.atan2(la.z + la.tx * to - c.z, la.x - la.tz * to - c.x) - Math.atan2(c.vz, c.vx)); // err: heading offset of the speed from the trajectory
    if (rival && T.mapDef.rail) return null; // shortcut: no rival drifts on a road with rails (M.rail), its exit swings wider than a line that changes wall can take; to reopen with a drift that reads the turn of the surface
    const retain = c.dd ? (dmd(la) * d > holdFrac || dmd(S[c.idx]) * d > holdFrac) && Q.corner < 0.5 : may && Math.abs(dmd(la)) > entr && sp > 15 && err * d > -0.05 && Q.corner < 0.5; // (no drift started on ice)
    if (!retain) return null;
    const k = d * (need(la) + (rival ? SLIDE.aim : 1) * err) / Math.max(om, 1e-3), sd = k >= KT.kN ? (k - KT.kN) / (yawIn(c, KT) - KT.kN) : -(KT.kN - k) / (KT.kN - KT.kOut); // the wheel that gives this yaw
    return { ...a, steer: d * clamp(c.dd ? sd : 1, -1, 1), hand: true, nitro: false };
  }

  const raceOrder = R => [...R.cars].sort((a, b) => (a.ending || 1e9) - (b.ending || 1e9) || (b.out || 1e9) - (a.out || 1e9) || b.dist - a.dist); // finished, then on track, then out (the last out in front)
  // a car out (elimination): it aims for the road edge and brakes to a standstill
  function range(c, T) {
    const la = T.S[(c.idx + 6) % T.n], off = (c.d < 0 ? -1 : 1) * (la.pl - 2.6);
    return { steer: clamp(wrap(Math.atan2(la.z + la.tx * off - c.z, la.x - la.tz * off - c.x) - c.th) * 3, -1, 1), gas: 0, brake: c.vf > 1 ? 0.8 : 0, hand: false }; // (brake held at standstill = reverse)
  }

  // Collision between two cars of equal mass: each is pushed apart by half and the speed is swapped along the normal (20 % rebound).
  // The tangential speed is kept: a side contact pushes without braking.
  function collide(a, b) {
    if (Math.abs(a.y - b.y) > 1.5) return; // one passes over the other
    const through = a.shield > 0 || b.shield > 0; // one of them has just been put back on the track: they go through each other
    const [HL, HR] = a.hull, HO = HL - HR; for (const i of [-HO, 0, HO]) for (const j of [-HO, 0, HO]) {
      const dx = b.x + Math.cos(b.th) * j - a.x - Math.cos(a.th) * i, dz = b.z + Math.sin(b.th) * j - a.z - Math.sin(a.th) * i, d = Math.hypot(dx, dz);
      if (d >= 2 * HR) continue;
      if (through) { if (a.shield > 0) a.shield = Math.max(a.shield, 0.1); if (b.shield > 0) b.shield = Math.max(b.shield, 0.1); return; } // the protection lasts until they are apart
      const nx = d > 1e-6 ? dx / d : 1, nz = d > 1e-6 ? dz / d : 0, o = HR - d / 2, vn = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
      a.x -= nx * o; a.z -= nz * o; b.x += nx * o; b.z += nz * o;
      if (vn > 0) { a.vx -= nx * vn * 0.6; a.vz -= nz * vn * 0.6; b.vx += nx * vn * 0.6; b.vz += nz * vn * 0.6; a.bump = b.bump = Math.max(a.bump, vn); a.who = b; b.who = a; } // who: the other car of the last contact (takedowns in CASSE mode)
    }
  }

  // What a rival's style asks of the autopilot at this step: line = offset to aim for, slow = eases off, brk = braking it counts on, gauge = nitro it waits for before a burst (the attacker saves it for the car it hunts), room = see DIFF.
  // Its memory is c.temper: press = seconds under pressure, wide = seconds left of a mistake, out = side it runs to, cover = side of the bend it defends (0: none), within = that bend has begun.
  // From the strongest to the weakest: room for a car alongside, then avoiding a car (both in autopilot), solid objects (ideal line), a mistake, a covered bend, the ideal line.
  const BEND = 1 / 150; // curvature (1/m) from which a bend is worth defending, or going wide in
  function plan(c, T, circuit, st, D, dt) {
    const { S, n } = T, y = c.temper, sp = Math.hypot(c.vx, c.vz), i = (c.idx + 3 + Math.floor(sp * 0.1)) % n, dl = S[i].dl, max = roomy(T, i) - 3.2, k0 = S[c.idx].k, bend = Math.abs(k0) > BEND;
    let close = false, chased = false, beside = false, hunt = false, line = dl;
    if (c.dist > 150) for (const o of circuit) { if (o === c || o.ending) continue; const g = ahead(c, o, n); // (the first 300 m, everybody is close to everybody: see c.file)
      if (g < 0 && g >= -6) close = true; if (g < -3 && g >= -12) chased = true; if (Math.abs(g) <= 3) beside = true; if (st.hunt && g > 0 && g <= 15) hunt = true; }
    y.press = Math.max(0, y.press + (close ? dt : -dt)); y.wide = Math.max(0, y.wide - dt);
    if (y.press >= st.nerve && bend) { y.press = 0; y.wide = 1.5; y.out = -Math.sign(k0); y.cover = 0; }
    if (st.cover && D.door !== null && !y.cover && !y.wide && !bend && chased && !beside) // a bend 1 to 2 s ahead: one move to its inside
      for (let j = 0; j < sp; j++) { const k = S[(c.idx + j) % n].k; if (Math.abs(k) > BEND) { if (j > sp / 2) { y.cover = Math.sign(k); y.within = false; } break; } }
    if (y.cover) { const x = Math.min(max - D.door, dl * y.cover + 6); y.within = y.within || bend; if (y.within && (!bend || dl * y.cover > x - 0.5)) y.cover = 0; else line = y.cover * Math.max(dl * y.cover, x); } // at most 6 m off the ideal line (a square is up to 70 m wide); held until that line comes back to it, or the bend ends
    if (y.wide) line = clamp(dl + y.out * 3, -max, max);
    if (T.obst && T.obst[i].length && !T.mapDef.clearRoad) line = dl; // solid objects on the road: only the ideal line is known to avoid them
    return { line, slow: y.wide > 0, brk: hunt ? D.late : 40, gauge: !st.hunt ? 0.3 : hunt ? 0.1 : 0.8, room: D.room, lip: T.lip && st.lip };
  }

  function stepRace(R, inp, dt) {
    const { T, cars } = R;
    R.t += dt;
    // inp: one input per human (or a single one, outside the array, for the lone player); missing input = the autopilot drives this human
    const inps = Array.isArray(inp) ? inp : [inp], ia = cars.map((c, i) => i >= R.h || !inps[i]);
    if (R.launch && R.t < LAUNCH.late) cars.forEach((c, i) => launch(c, T, i < R.h ? inps[i] && inps[i].rev || 0 : Math.max(0, (R.diff ? R.diff.go : 0.6) - 0.1 * (i - R.h)))); // rivals: the first on the grid leaves best, so that they do not run into each other
    // rubber band: the gap to the average of the humans still racing (all finished or out: to their average), so as not to favour either; with one human, it's the gap to car 0
    const hum = cars.slice(0, R.h), enc = hum.filter(c => !c.ending && !c.out), ref = enc.length ? enc : hum, pd = ref.reduce((s, c) => s + c.dist, 0) / ref.length;
    const trucks = traffic(T, R.t), rub = c => Math.min(LVL_MAX, c.lvl * (1 - R.el * clamp((c.dist - pd) / 150, -1, 1)));
    // a finished car eases off: it completes its lap at idle instead of accelerating flat out
    const circuit = R.elim || R.broken ? cars.filter(c => !c.out) : cars; // the cars still racing: the only ones that touch, slipstream and avoid each other
    const others = trucks.length ? [...circuit, ...trucks] : circuit, around = trucks.length ? [...cars, ...trucks] : cars; // what the autopilot keeps clear of; what a car put back on the road keeps clear of
    const byTruck = c => R.broken && trucks.some(o => { const g = ahead(c, o, T.n); return g > -6 && g < 40; }); // CASSE: near a truck, a rival drives as in a race (no style) and seeks no contact: otherwise they pin each other against the truck and follow it for a lap
    const ins = cars.map((c, i) => c.out || c.ending && T.fin ? range(c, T) : ia[i] ? autopilot(c, T, c.ending ? 0.6 : i < R.h ? c.lvl : rub(c) * (c.dd ? SLIDE.lvl : 1), others, c.ending || i < R.h ? null : c.temper ? plan(c, T, circuit, STYLES[i - R.h], R.diff, dt) : byTruck(c) ? { line: T.S[(c.idx + 3 + Math.floor(Math.hypot(c.vx, c.vz) * 0.1)) % T.n].dl, slow: false, brk: 40, gauge: 0.3, room: 3.4 } : null) : inps[i]);
    ins.forEach((p, i) => { const c = cars[i]; if (i < R.h || c.out || c.ending) return;
      if (c.boost && !p.nitro) c.cool = R.t + 1; else if (!c.boost && R.t < c.cool) p.nitro = false; // a second between two bursts: held up by a car, it lit the nitro at every other step
      Object.assign(p, slides(c, T, p, SLIDE.start, SLIDE.hold, p.tgt, others.every(o => { const g = ahead(c, o, T.n); return o === c || g < -5 || g > (o.half ? 25 : 6); }))); }); // no drift started with a car alongside or a truck close ahead
    if (R.broken) ins.forEach((p, i) => { if (ia[i] && !cars[i].out && !cars[i].ending && !byTruck(cars[i])) seek(cars[i], circuit, p, i === R.h + 1 ? 1.4 : 0.8, R); }); // the hothead (2nd rival) more than the others; not near a truck
    for (const c of cars) c.bump = 0; ins.forEach((p, i) => { const c = cars[i]; if (c.ending && ia[i]) p.nitro = false; if (c.ending && ia[i] && Math.hypot(c.vx, c.vz) > 28) { p.gas = 0; p.brake = Math.max(p.brake, 0.3); } }); // cool-down lap at 100 km/h
    cars.forEach((c, i) => { if (ia[i] || c.out || c.ending) c.back = 0; else backOnTrack(c, inps[i], T, around, dt); });
    // car-to-car impacts first, then step(): walls have the last word, no car can be pushed off track
    for (let i = 0; i < circuit.length; i++) for (let j = i + 1; j < circuit.length; j++) if (T.real) meet(T, circuit[i], circuit[j], () => collide(circuit[i], circuit[j])); else collide(circuit[i], circuit[j]);
    for (const c of circuit) if (c.bump > 2) { c.ongoing = 0; c.glD = 0; c.mult = 1; } // Drift: a car-to-car impact breaks the chain, like a wall (see points(); the score does not touch the physics)
    // slipstream: c.asp = 1 stuck behind a launched car, 0 at NI.ad metres or outside the cone (the strongest wins)
    for (const c of cars) { c.asp = 0; const fx = Math.cos(c.th), fz = Math.sin(c.th);
      const sucks = o => { const dx = o.x - c.x, dz = o.z - c.z, lon = dx * fx + dz * fz;
        if (o !== c && lon > 3 && lon < NI.ad && Math.abs(dz * fx - dx * fz) < 1 + NI.ac * lon && o.vx * fx + o.vz * fz > 20 && Math.abs(o.y - c.y) < 1.5) c.asp = Math.max(c.asp, 1 - lon / NI.ad); };
      for (const o of circuit) if (T.real) meet(T, c, o, () => sucks(o)); else sucks(o); }
    cars.forEach((c, i) => {
      const vx0 = c.vx, vz0 = c.vz;
      step(c, ins[i], T, dt); if (!c.out) hitTraffic(c, T, R.t, dt, trucks); if (T.crocs && i < R.h && !ia[i]) bite(c, T, dt);
      if (R.follows) { } /* online guest: it steps the same blow several times, the host counts it (network.js) */ else if (R.broken) brokenImpact(R, c, vx0, vz0); else if (c.light) lightImpact(R, c, vx0, vz0);
      c.lap = clamp(Math.floor(c.dist / T.n) + 1, 1, R.laps);
      if (!c.ending && !c.out && c.dist >= R.laps * T.n) { c.ending = R.t; c.pts = R.timedOut && R.t > R.timedOut ? 0 : c.score; } // c.pts: drift score frozen at finish, zero outside the time limit
    });
    if (T.mapDef.jams) { const open = cars.reduce((b, c) => b | c.smash, 0); for (const c of cars) c.smash = open; } // what one breaks is open to all
    dry(R, dt);
    if (R.elim) { const o = raceOrder(R).filter(c => !c.out), headEl = Math.floor(o[0].dist / T.n); // the leader crosses the line: from the end of lap 2, the last car on track leaves
      if (headEl > R.headEl) { R.headEl = headEl; if (headEl >= 2 && o.length > 1) o[o.length - 1].out = R.t; } }
    raceOrder(R).forEach((c, i) => c.pos = i + 1);
    R.done = cars.every(c => c.ending || c.out);
  }


  // ---------- CASSE mode: full damage ----------
  // c.ca = { z: zone wear (wear, no cap), z0, lap, t: last impact counted, misalign: bent steering (rad of wheel), pops: flat wheel [rear left, rear right, front left, front right],
  //          dead: out of service (time), lst / lstT: the last car that touched it and when, td: takedowns inflicted; p, vf, grip, dir: what rolling() draws from it }
  // Computed in stepRace at each step, like the rest of the race: deterministic. Online, only the host counts it and sends it to the guests (R.follows, network.js).
  const brokenFresh = () => ({ z: [0, 0, 0, 0], z0: [0, 0, 0, 0], lap: 1, t: -1, misalign: 0, pops: [0, 0, 0, 0], dead: 0, lst: null, lstT: -9, td: 0, p: 1, vf: 1, grip: 1, dir: 0 });
  const takedown = (R, via, vic) => { if (!via || !via.ca || via === vic) return; via.ca.td++; R.td.push({ via, vic, t: R.t }); vic.ca.lst = null; };
  // where a blow comes from: horizontal vector [x, z, its length], the opposite of what it did to the speed (vx0, vz0: the speed before)
  const blowFrom = (c, vx0, vz0) => { let dx = vx0 - c.vx, dz = vz0 - c.vz, l = Math.hypot(dx, dz); if (l < 0.5) { dx = c.vx; dz = c.vz; l = Math.hypot(dx, dz) || 1; } return [dx, dz, l]; };
  // The impact messages of car c after a step: what the damage, the shake and the sound react to. Read from the state, so they also work for an online guest; the driving never reads them.
  // Strongest first, at most two (a wall and a car in the same step): { car, x, y, z (place), dx, dz (where it comes from, unit vector), force (normal speed, m/s, no threshold),
  //   source: 'wall' (edge of the road), 'obstacle' (truck, pier, solid object), 'vehicle' (another car), idx (track sample), side (+1: z > 0 of the track) }
  // The speed only tells where the strongest blow comes from; the second one points to the wall, or to the car it met.
  const NO_IMPACT = [];
  function impacts(c, T, vx0, vz0) { const hit = c.hit || 0, bump = c.bump || 0; if (!(hit > 0 || bump > 0)) return NO_IMPACT;
    const blow = blowFrom(c, vx0, vz0), s = T.S[c.idx], side = Math.sign(c.d) || 1, out = [], solid = c.edge ? 'wall' : 'obstacle';
    const add = (force, source, [bx, bz, l]) => { const dx = bx / l, dz = bz / l; out.push({ car: c, x: c.x + dx * CR, y: c.y, z: c.z + dz * CR, dx, dz, force, source, idx: c.idx, side }); };
    const toCar = () => { const o = c.who, x = o ? o.x - c.x : 0, z = o ? o.z - c.z : 0, l = Math.hypot(x, z); return l ? [x, z, l] : blow; }, toWall = () => solid === 'wall' ? [-s.tz * side, s.tx * side, 1] : blow;
    if (bump > hit) { add(bump, 'vehicle', blow); if (hit > 0) add(hit, solid, toWall()); } else { add(hit, solid, blow); if (bump > 0) add(bump, 'vehicle', toCar()); }
    return out; }
  // the blow received in this step, written on the wear K of the car ({ z, z0, lap, t }): { f, lx, lz, type }, or null. A lasting contact only counts once (same reading as impact() of damage-car.js)
  function struck(R, c, K, vx0, vz0, broken) {
    if (c.lap !== K.lap) { K.lap = c.lap; K.z0 = K.z.slice(); }
    const vo = c.bump || 0, f = Math.max(c.hit, vo); if (!(f > 3 && R.t - K.t >= 0.15)) return null; K.t = R.t;
    const [dx, dz, l] = blowFrom(c, vx0, vz0), fx = Math.cos(c.th), fz = Math.sin(c.th), lx = (dx * fx + dz * fz) / l, lz = (dz * fx - dx * fz) / l, type = vo > c.hit ? 'vehicle' : 'intoWall';
    wear(K.z, K.z0, lx, lz, f, type, broken); return { f, lx, lz, type };
  }
  // Light damage of a race, an elimination or a cup round (opt.light): c.limp = share of the top speed lost, c.pull = steering toward the side of the hard front corner hits. It is repaired with the next race, and never puts a car out
  const LIGHT = { speed: 0.02, pull: 0.01, step: 0.0025 };
  function lightImpact(R, c, vx0, vz0) { const K = c.light, b = struck(R, c, K, vx0, vz0, false); if (!b) return;
    c.limp = LIGHT.speed * Math.min(1, Math.max(...K.z) / WEAR.cap); if (b.lx > 0 && b.lz * b.lz > 0.2 && b.f > 10) c.pull = clamp(c.pull + LIGHT.step * Math.sign(b.lz), -LIGHT.pull, LIGHT.pull); }
  function brokenImpact(R, c, vx0, vz0) {
    const K = c.ca; if (K.dead) return;
    const vo = c.bump || 0; if (vo > 2 && c.who) { K.lst = c.who; K.lstT = R.t; }
    const b = struck(R, c, K, vx0, vz0, true);
    if (b) { const { f, lx, lz, type } = b;
      if (lx > 0 && lz * lz > 0.2 && f > 12) K.misalign = clamp(K.misalign + 0.02 * Math.sign(lz), -0.08, 0.08); // the front taken from the side: the car pulls to the side hit
      const ri = (lx > 0 ? 2 : 0) + (lz < 0 ? 0 : 1); if (lx * lx > 0.2 && lz * lz > 0.2 && f > 15 && K.z[lx > 0 ? 0 : 1] >= 0.5) K.pops[ri] = 1; // a big hit on an already damaged corner blows its tyre
      if (type === 'intoWall' && f > 15 && K.lst && R.t - K.lstT < 2) takedown(R, K.lst, c); } // sent into the wall by another: takedown
    if (K.z[0] >= 0.97 || K.z[0] + K.z[1] + K.z[2] + K.z[3] >= 3.4) { K.dead = R.t; c.out = R.t; if (K.lst && R.t - K.lstT < 3) takedown(R, K.lst, c); } // out of service: the car leaves
    const nc = K.pops[0] + K.pops[1] + K.pops[2] + K.pops[3];
    K.p = K.z[0] >= 0.85 ? 0.65 : K.z[0] >= 0.6 ? 0.85 : 1; K.vf = Math.pow(0.9, nc); K.grip = Math.pow(0.85, nc); K.dir = K.misalign + (K.pops[1] + K.pops[3] - K.pops[0] - K.pops[2]) * 0.03;
  }
  // the BOTS in CASSE mode seeks contact: a car beside or ahead (players first), it steers towards it and floors it to ram it (aggr: 0.8, the hothead 1.4)
  function seek(c, circuit, p, aggr, R) { const fx = Math.cos(c.th), fz = Math.sin(c.th); let best = null, bd = 1e9, blon = 0;
    for (const o of circuit) { if (o === c || o.out || R.T.real && Math.abs(ahead(c, o, R.T.n)) > 20) continue; const dx = o.x - c.x, dz = o.z - c.z, lon = dx * fx + dz * fz, lat = dz * fx - dx * fz; if (lon < -4 || lon > 18 || Math.abs(lat) > 8) continue;
      const d = Math.hypot(lon, lat) * (circuit.indexOf(o) < R.h ? 0.5 : 1); if (d < bd) { bd = d; best = lat; blon = lon; } }
    if (best === null) return; p.steer = clamp(p.steer + clamp(best * 0.25, -0.6, 0.6) * aggr, -1, 1);
    if (blon > 2) { p.gas = 1; p.brake = 0; if (blon < 10 && aggr > 1) p.nitro = true; } } // behind it: full throttle (the hothead uses nitro)

  // ---------- Traffic (maps that have some: traffic field of maps.js) ----------
  // Trucks in line, in every mode. Their position depends only on the time elapsed since the start (R.t in a race): the same traffic at each attempt, and on every machine online.
  // They all drive at the same speed, slower in the jam (M.jam), so they keep their distances: they never go through each other, and never close all the lanes by driving side by side.
  // M.truck changes some of TRUCK for a map: lanes = offsets from the centre (m), v = speed (m/s), half = half-length (m), nose = from its position to its headlights (m), from = where the first one is at the start, in samples after the line (of a road without a jam).
  // M.truck.cars = k, gap: trains of k vehicles in file, gap metres from one to the next (rank: 0 = the engine; last: the only one with tail lights). from must be longer than a train.
  // traffic(T, t) returns the list (reused objects: x, y, z, th, idx, d, vx, vz), usable also as `others` of the autopilot.
  // hitTraffic(c, T, t, dt, list): car-against-lorry hit, list = traffic(T, t) when the caller already has it. The lorry does not move; the car is pushed back and the hit is flagged in c.hit, like an intoWall.
  // M.truck.ramp = k: one truck in k is a car carrier, in the middle lane. Its deck is a ramp from the road up over its cab: a car that comes from behind drives up it and jumps. RAMP: len = the flap that touches the road, behind the trailer (m),
  //   top, end = height of the lip and its distance ahead of the truck's position (m), w = how far off its axis a car still rides on it (m), gk = gravity of the flight (a share of the map's): short enough to land on the straight. The landing costs no speed.
  //   k.ramp = how far the flap is down, 0 to 1: only where the road stays straight for the whole jump (T.ramps); elsewhere it is folded up and the truck is an ordinary one. Half down it still takes a car: the driver who lined up as it began to rise is not stopped dead. A car already on the deck stays on it.
  const RAMP = { len: 5, top: 3.5, end: 6.6, w: 1.9, gk: 2, ahead: 65, off: 3, fold: 18 }; // ahead: samples that must stay within off metres of the truck's direction; fold: samples the flap takes to move
  const TRUCK = { lanes: [-4.6, 0, 4.6], v: 28, half: 6.3, nose: 10, from: 40, cars: 1, gap: 0 }, ASIDE = 8; // ASIDE: m/s
  function straights(S, n, tun) {
    const ok = S.map((a, i) => { for (let j = -6; j <= RAMP.ahead; j++) { const q = (i + j + n) % n, s = S[q]; if (tun && (q - tun[0] + n) % n <= (tun[1] - tun[0] + n) % n || Math.abs((s.z - a.z) * a.tx - (s.x - a.x) * a.tz) > RAMP.off) return 0; } return 1; }); // (never under a vault)
    return Float32Array.from(ok, (_, i) => { let d = 0; while (d < RAMP.fold && ok[(i - d + n) % n] && ok[(i + d) % n]) d++; return d / RAMP.fold; });
  }
  function traffic(T, t) {
    const S = T.S, n = T.n, TRUCKS = T.trucks;
    const tau = T.tau, tn = tau ? tau[n] : n;
    TRUCKS.forEach((k, i) => {
      const q = ((i - k.rank) / TRUCKS.length * tn + k.from - k.rank * k.gap / 2 + k.v * t / 2) % tn; let j = q | 0, f = q - j, v = k.v; // q: position in "time" along the track (= samples without a jam)
      if (tau) { let lo = 0, hi = n - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (tau[m] <= q) lo = m; else hi = m - 1; } j = lo; const dt = tau[j + 1] - tau[j]; f = (q - tau[j]) / dt; v = k.v / dt; }
      const a = S[j], b = S[(j + 1) % n];
      k.idx = j; k.d = k.lane; k.th = Math.atan2(a.tz, a.tx); k.sl = a.sl; k.vx = a.tx * v; k.vz = a.tz * v;
      k.x = lerp(a.x, b.x, f) - a.tz * k.lane; k.z = lerp(a.z, b.z, f) + a.tx * k.lane; k.y = lerp(a.y, b.y, f); if (k.carrier) k.ramp = lerp(T.ramps[j], T.ramps[(j + 1) % n], f);
    });
    return TRUCKS;
  }
  function hitTraffic(c, T, t, dt = 1 / 120, list = traffic(T, t)) {
    for (const k of list) {
      if (Math.abs(((k.idx - c.idx + T.n + T.n / 2) % T.n) - T.n / 2) > 12) continue;
      const kx = Math.cos(k.th), kz = Math.sin(k.th), cx = Math.cos(c.th), cz = Math.sin(c.th); let keyPress = 0, behind = 0;
      if (k.carrier) { // on the deck: carried by it, wheels down, and thrown at the slope times the speed gained on the truck; above it or past its lip: nothing to hit
        const ox = c.x - k.x, oz = c.z - k.z, u = ox * kx + oz * kz, back = k.half + RAMP.len, sl = RAMP.top / (back + RAMP.end), y = k.y + u * k.sl + (u + back) * sl;
        if ((k.ramp > 0.5 || c.hop) && u > -back && u < RAMP.end && Math.abs(oz * kx - ox * kz) < RAMP.w && c.y > y - 0.5) {
          if (c.y <= y + 0.05) { const v = c.vx * kx + c.vz * kz; c.y = y; c.vy = (v - Math.hypot(k.vx, k.vz)) * sl + v * k.sl; c.air = false; c.airT = 0; c.hop = 1; }
          continue; }
        if (c.hop && c.y > k.y + 2) continue;
      }
      for (const j of [-CO, CO]) { // truck = a box from its tail to its headlights, 2.8 m wide, car = 2 circles. Never circles for the truck: the nose of a car caught between two of them, and it was dragged along
        const px = c.x + cx * j - k.x, pz = c.z + cz * j - k.z, u = px * kx + pz * kz, w = pz * kx - px * kz, ex = u - clamp(u, -k.half, Math.max(k.half, k.nose)); let ew = w - clamp(w, -1.4, 1.4), d = Math.hypot(ex, ew), p = CR - d;
        if (d < CR + 0.5 && u < -k.half && !(c.shield > 0)) behind = 1; if (d >= CR) continue; keyPress = 1; if (c.shield > 0) { c.shield = Math.max(c.shield, 0.1); continue; } // just put back on the track: it goes through
        if (d < 1e-6) { ew = Math.sign(w) || 1; p = 1.4 - Math.abs(w) + CR; d = 1; } // already inside: out by the side
        const held = c.truckT > 0; c.truckT = 0.4; // held: still the same contact
        const rel = wrap(c.th - k.th); if ((!ex || behind) && rel * w < 0 && Math.abs(rel) < 1.5) c.th -= rel * Math.min(1, 25 * dt); // it straightens the car, as a wall does: this one slides along instead of planting its nose in it
        const nx = (ex * kx - ew * kz) / d, nz = (ex * kz + ew * kx) / d, vn = -((c.vx - k.vx) * nx + (c.vz - k.vz) * nz);
        c.x += nx * p; c.z += nz * p;
        if (vn > 0) { c.vx += nx * vn * 1.2; c.vz += nz * vn * 1.2; if (vn > c.hit && (!held || vn > 3)) { c.hit = vn; c.edge = 0; } /* (leaning on it is not a blow: it was one at every step) */ if (vn > 3) { c.driftT = 0; if (!held) c.nitro *= SPILL; c.stun = STUN; } } // one contact costs the gauge once: it ends after 0.4 s without touching
      }
      if (behind) { const sg = Math.abs(k.d) > 2 ? -Math.sign(k.d) : (c.z - k.z) * kx - (c.x - k.x) * kz < 0 ? -1 : 1; c.x -= kz * sg * ASIDE * dt; c.z += kx * sg * ASIDE * dt; } // against its tail: put aside, to the middle of the road or to its own side; full throttle, it stayed stuck there at the speed of the jam
      // overtaken close (less than 1.2 m between the sides), without contact, with at least 8 m/s better than it: the gauge rises
      const dx = c.x - k.x, dz = c.z - k.z; if (!keyPress && Math.abs(dx * kx + dz * kz) < 7 && Math.abs(dz * kx - dx * kz) < 3.7 && c.vx * kx + c.vz * kz > Math.hypot(k.vx, k.vz) + 8) gains(c, NI.cam * dt);
    }
  }

  // ---------- Crocodiles (M.crocs = [[point, side, offset], …]): they lie in wait beside the channel and lunge at a player ----------
  // Where a crocodile is depends on the car that comes and on nothing else: each player is attacked by his own, whatever the race around him. It takes aim when the car is CROC.aim metres away and does not correct afterwards:
  // swerving once it is launched, or passing out of its reach, is the way out. crocAt gives [x, z, how far it is launched (0 to 1), its lateral offset]
  const CROC = { aim: 125, near: 6, back: 45, reach: 17, r: 3.8, slow: 0.55, rest: 2 }; // m, m, m, m, m, share of the speed kept, s without another bite
  const crocGap = (T, k, c) => ((k.i - c.idx + T.n * 1.5) % T.n - T.n / 2) * T.len / T.n; // metres left before it along the lap, negative once passed
  function crocAt(T, k, c) {
    const s = T.S[k.i], g = crocGap(T, k, c), u = c.prey !== k ? 0 : g > 0 ? clamp((CROC.aim - g) / (CROC.aim - CROC.near), 0, 1) : clamp(1 + g / CROC.back, 0, 1), f = u * u * (3 - 2 * u), d = k.d + (c.preyD - k.d || 0) * f;
    return [s.x - s.tz * d, s.z + s.tx * d, f, d];
  }
  function bite(c, T, dt) {
    c.biteT = Math.max(0, (c.biteT || 0) - dt);
    for (const k of T.crocs) {
      const g = crocGap(T, k, c); if (g > CROC.aim || g < -CROC.back) { if (c.prey === k) c.prey = null; continue; }
      if (c.prey !== k) { if (g < CROC.aim / 2) continue; c.prey = k; c.preyD = clamp(c.d, k.d - CROC.reach, k.d + CROC.reach); }
      const [x, z] = crocAt(T, k, c); if (c.biteT || c.shield > 0 || Math.hypot(c.x - x, c.z - z) > CROC.r) continue;
      c.biteT = CROC.rest; c.hit = Math.max(c.hit, 9); c.edge = 0; c.vx *= CROC.slow; c.vz *= CROC.slow; c.nitro *= SPILL; c.dd = 0; c.driftT = 0; c.stun = STUN; c.th += 0.25 * (c.d > k.d ? 1 : -1);
    }
  }

  // --- ghosts ---
  // A trace = [x, y, z, heading, …] at a fixed rate (20 Hz in the game). stretch(trace, k): the same, k times slower (k < 1: faster), at the same rate; the heading turns the shortest way.
  // jump: two points further apart than that (m) are not joined, the car passed the seam of a closed section (M.real).
  function stretch(tr, k, jump = 1e9) {
    const n = tr.length / 4, o = []; if (n < 2) return tr.slice();
    for (let j = 0; j / k <= n - 1 + 1e-9; j++) { const p = Math.min(n - 1, j / k), i = Math.min(n - 2, Math.floor(p)) * 4, g = p - i / 4, f = Math.hypot(tr[i + 4] - tr[i], tr[i + 6] - tr[i + 2]) > jump ? Math.round(g) : g;
      for (let q = 0; q < 3; q++) o.push(tr[i + q] + (tr[i + 4 + q] - tr[i + q]) * f); o.push(tr[i + 3] + wrap(tr[i + 7] - tr[i + 3]) * f); }
    return o;
  }
  // Medal reference lap: the flying lap of the autopilot, started with a full nitro gauge that it spends on straights (what a good lap earns). Returns its time and its trace at 20 Hz.
  function lapRef(T, dt = 1 / 120) {
    const c = newCar(T), trace = []; let t = 0, t1 = 0, i = 0;
    while (c.dist < 2 * T.n && t < 900) { step(c, autopilot(c, T), T, dt); t += dt; if (!t1 && c.dist >= T.n) { t1 = t; c.nitro = 1; } if (t1 && i++ % 6 === 0) trace.push(c.x, c.y, c.z, c.th); }
    return { t: t - t1, trace };
  }
  // --- challenge by link ---
  // A challenge = "version.mapDef.data": the physics version (CHALLENGE_V, to bump along with the prefix of the record keys, vpr9), the map id, then in base64 for the URL: the lap time (ms, 3 bytes),
  // positions at 5 Hz (one point in four of the 20 Hz trace) quantized to 10 cm, and the heading at 1/256 of a turn, and 2 check bytes.
  // Compression: x and z as second differences (the gap to the speed of the previous point: almost always one byte), y and the heading as differences. We carry positions, never inputs:
  // the simulation does not give exactly the same result from one browser to another. The gold traces of the maps (gold-laps.js) are in the same format.
  const CHALLENGE_V = 9, CHALLENGE_ERR = ['LIEN DE DÉFI ILLISIBLE', "LIEN D'UNE AUTRE VERSION DU JEU", 'LIEN DE DÉFI ABÎMÉ OU TRONQUÉ'];
  const checksum = (headEl, B, n) => { let s = 7; for (let i = 0; i < headEl.length; i++) s = (s * 31 + headEl.charCodeAt(i)) & 65535; for (let i = 0; i < n; i++) s = (s * 31 + B[i]) & 65535; return s; };
  function challengeCode(mapDef, t, tr) {
    const ms = Math.round(t * 1000), B = [ms & 255, ms >> 8 & 255, ms >> 16 & 255], p = [0, 0, 0, 0], d = [0, 0];
    const vi = v => { v = v < 0 ? -2 * v - 1 : 2 * v; while (v > 127) { B.push(v % 128 + 128); v = Math.floor(v / 128); } B.push(v); }; // signed integer, 7 bits per byte
    for (let i = 0; i + 3 < tr.length; i += 16) {
      const q = [Math.round(tr[i] * 10), Math.round(tr[i + 2] * 10), Math.round(tr[i + 1] * 10), Math.round(tr[i + 3] * 128 / Math.PI) & 255];
      for (let k = 0; k < 2; k++) { vi(q[k] - p[k] - d[k]); d[k] = q[k] - p[k]; } vi(q[2] - p[2]); B.push((q[3] - p[3]) & 255);
      for (let k = 0; k < 4; k++) p[k] = q[k];
    }
    const headEl = CHALLENGE_V + '.' + mapDef + '.', s = checksum(headEl, B, B.length); B.push(s & 255, s >> 8);
    return headEl + btoa(String.fromCharCode(...B)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  const seamOf = M => M && M.real ? 28 : 1e9; // shortcut: 5 points a second are 28 m apart at 500 km/h, so a tube of less than 28 m round would show its ghost crossing it once
  // Returns { mapDef, t, trace at 20 Hz }, or { err: message } for a link that is unreadable, from another version or damaged: never an exception.
  function challengeRead(link) {
    const m = /^(\d+)\.([a-z0-9]+)\.([A-Za-z0-9_-]+)$/.exec(typeof link === 'string' ? link : ''); if (!m) return { err: CHALLENGE_ERR[0] };
    if (+m[1] !== CHALLENGE_V) return { err: CHALLENGE_ERR[1] };
    let B; try { B = Array.from(atob(m[3].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)); } catch (e) { return { err: CHALLENGE_ERR[2] }; }
    const ending = B.length - 2; if (ending < 3 || checksum(m[1] + '.' + m[2] + '.', B, ending) !== B[ending] + B[ending + 1] * 256) return { err: CHALLENGE_ERR[2] };
    let i = 3, ok = true; const tr = [], p = [0, 0, 0, 0], d = [0, 0];
    const vi = () => { let v = 0, k = 1, b; do { if (i >= ending) { ok = false; return 0; } b = B[i++]; v += (b & 127) * k; k *= 128; } while (b > 127); return v % 2 ? -(v + 1) / 2 : v / 2; };
    while (i < ending && ok) { for (let k = 0; k < 2; k++) { d[k] += vi(); p[k] += d[k]; } p[2] += vi(); if (i >= ending) { ok = false; break; } p[3] = (p[3] + B[i++]) & 255; tr.push(p[0] / 10, p[2] / 10, p[1] / 10, p[3] * Math.PI / 128); }
    const t = (B[0] + B[1] * 256 + B[2] * 65536) / 1000;
    return ok && tr.length >= 8 && t > 0 && Math.abs((tr.length / 4 - 1) / 5 - t) < 1.5 ? { mapDef: m[2], t, trace: stretch(tr, 4, seamOf(MAPS.find(x => x.id === m[2]))) } : { err: CHALLENGE_ERR[2] };
  }

  // ---------- Car wear ----------
  // wear(Z, Z0, lx, lz, vn, type, broken): an impact coming from (lx, lz) (car frame, x forward, unit vector), at the normal speed vn (m/s), against a "wall", a "truck" or a "car".
  //   Z = wear of the zones [front, rear, side z < 0, side z > 0] from 0 to 1, modified in place; Z0 = the zones at the start of the lap; returns the wear added (all zones).
  //   Only the normal speed breaks (rubbing a wall does nothing); quadratic wear (close to the energy), a corner takes 1.3 times more, diminishing returns;
  //   outside CASSE mode, a zone never exceeds WEAR.cap and takes no more than WEAR.lapRun per lap: badly damaged, never a wreck (measures: tools/impacts.js).
  const WEAR = { cap: 0.7, lapRun: 0.2, cutoff: { intoWall: 9, lorry: 9, vehicle: 7 }, mult: { intoWall: 1, lorry: 1.5, vehicle: 0.8 }, k: 0.4, max: 0.25, kC: 0.75, maxC: 0.6 }; // k, max: share of the wear from an impact and cap per impact (C: in CASSE, stronger)
  function wear(Z, Z0, lx, lz, vn, type = 'intoWall', broken = false) {
    const s = WEAR.cutoff[type]; if (vn <= s) return 0;
    const wx = lx * lx, wz = lz * lz, u = Math.min(1, ((vn - s) / 24) ** 2) * WEAR.mult[type] * (wx > 0.2 && wz > 0.2 ? 1.3 : 1);
    let du = 0;
    for (const [zi, w] of [[lx > 0 ? 0 : 1, wx], [lz < 0 ? 2 : 3, wz]]) {
      const max = broken ? 1 : Math.min(WEAR.cap, Z0[zi] + WEAR.lapRun), nz = Math.min(max, Z[zi] + Math.min(broken ? WEAR.maxC : WEAR.max, (broken ? WEAR.kC : WEAR.k) * u * w) * (1 - Z[zi]));
      if (nz > Z[zi]) { du += nz - Z[zi]; Z[zi] = nz; }
    }
    return du;
  }
  Object.assign(G, { realAt, realPoint, realCarry, nearD, seamOf, bite, crocAt, RAMP_TRUCK: { half: TRUCK.half, ...RAMP }, WEAR, wear, impacts, brokenFresh, brokenImpact, lightImpact, CHALLENGE_V, CHALLENGE_ERR, challengeCode, challengeRead, stretch, lapRef, vAllowed, alertCorner, bendAngle, floorAt, ground, under, rideY, roadEdge, wallFace, slope, tilt, insidePlace, buildTrack, newCar, step, backOnTrack, autopilot, driveSkid, newRace, LAUNCH, launch, stepRace, dry, MO, raceOrder, tourAll, SCORING, traffic, hitTraffic, AI_LVL, DIFF, TOP, dialKmh, rush, shownGear, shownRpm, vturn, omega, SURF, GL });
})(typeof window !== 'undefined' ? window : globalThis);
