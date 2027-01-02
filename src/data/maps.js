// The game's maps: one map = a track + a car + a radio + a theme (scenery, light, interface). No rendering here.
// Loaded before sim.js (browser) or by it (node). The first map is chosen at load: a challenge link, then ?map=<id>, otherwise the last one selected. Changing map does not reload the page: see launchGame in game.js.
//
// Map fields:
//   W half-width of the road (m) · dial [shown, true] felt speed, never displayed: what a speedometer would read, in km/h, at the car's true peak speed on the map (the autopilot's flying lap, node tools/speed.js); the first number is the one to set by eye against the scenery, the reading is in proportion to the speed (sim.js dialKmh); the second one also sets the speed at which the camera framing is widest; the reading alone sets the gear shown and the speed effect (shownGear, rush) · rush [born, plain, full] the readings at which the speed effect starts, is plain to see and is whole, instead of those of every map (RUSH in sim.js) · wide [[a, b, w], …] half-width w between points a and b, wider or narrower than W: only the limits move, the drawn road stays at W in the open, and so do the guardrails unless the map has relief (a free-form tunnel follows w) · place { c: [x, z], r, a, piers, island, gap } circle where you can drive anywhere, with a monument's piers (boxes [x, z, half-widths] in its frame rotated by a) and its central island (island [radius of the ring of bollards, half-opening on the axis of the great arch]), gap: the circle is a wall only from this many metres off the road on, nearer the wall of the road goes straight on · grip: not read by the game, only by test-speedometer.js (the grip that drives is car.grip) · sc scale of the track · pts [x, z, altitude], clockwise, start at [0]
//   camH camera height (m, 3.2 by default: raise it when the car hides the road) · tun [a, b] tunnel between two points (or null) · hotList [a, b] sector where the music goes wild · amb [[a, b], …] zones where the place's ambience is heard · sect [a, b] the two intermediate sections
//   jumps [[point, length, height, pit, depth, exit], …] ramp that ends cleanly at the point, followed or not by a pit (m) · trough [[a, b, width, radius], …] rollable walls: a quarter tube on each side of the flat between points a and b. Either one activates the relief (height, gravity, flight: see sim.js); th.wallFace = texture of the rollable walls
//   surf: surface (SURF in sim.js) { backdrop, zones: [[a, b, type, force]], wide }: wide = outside the asphalt band (wide parts, square); to match what the scenery lays there
//   sprint [finish, last]: a road from A to B, not a loop (pts: the start … the finish … the run-out up to `last`, then the straight before the start); in a time trial the finish line puts the car back on the start line · laps: of a race (3 by default) · a fourth number in each pts = half-width of the road there, drawn at that width (instead of wide); a fifth and a sixth = distance from the axis to the edge on the left and on the right, open ground beyond the road where the rivals never go · crocs [[point, side, offset], …]: animals that lunge at a player (CROC in sim.js)
//   steady: speed neither shakes nor blurs the image, only the nitro does, a little, and it opens the field of view less: what stands beside the road stays larger and longer in sight (a map driven flat out from start to finish)
//   calls [point, …]: points inside bends that the HUD arrow announces whatever the speed, where the scenery does not show which way the road goes
//   lookAhead: no longer read, the autopilot always computes its braking distance · lorry [point, offset in m] a lorry parked in the road, on one side then the other from lap to lap
//   rivalInks: the colours of the three rivals on the interface, when their cars have their own
//   rivals: first names of the three rivals in race mode (otherwise those of the town) · med: medals [bronze, silver, gold] as multiples of the autopilot's flying lap (default 1.1 / 1.03 / 0.97; lower where skidding pays off a lot) · traffic: number of trucks to overtake, in every mode · truck { lanes, v, half, nose, from, ramp }: their lanes, speed, size and place at the start (TRUCK in sim.js), cars k, gap: a train of k vehicles in file, gap metres from one to the next, ramp k = one in k is a car carrier to jump from, on the straights only (RAMP in sim.js) · racingLine [a, b]: between these points, grazing the wall without touching it fills the nitro (NI.racingLine in sim.js) · car: the car (CARD format in sim.js) · radio: stations (see RADIO below) · th: theme
//   th.hud: the map's interface · y c r colours (text, accent, alert), backdrop panel background · style of the panels (cyber, plate, panelBoard, rally) or edge, and rev counter gauge (a piece of hud.js, the equaliser by default; lit: its colour) · jp: the word for a lap in the language of the place · over, heading: subtitle and menu title
//   obst [[x, z, half-width, half-length, ry, y, …], …] solid boxes on the ground the car can drive on; y = altitude of the foot, to give where the track passes over itself; a small thing standing on that ground without a box is broken by the cars · jam [a, b, f]: the trucks slow down to f times their speed there
//     clearRoad: 1 = none of these boxes reaches into the road itself (they furnish the open floor beside it): the rivals keep their own lines past them
//     entries 8 and 9, rx, rz: a point on the axis of a pair of boxes, each then only pushes the cars on its own side · prow k: a box puts a car aside instead of stopping it dead · decor: what stands behind the line of boxes, same entries plus a name and a height; the simulation ignores it, the tests check that none of it reaches into the lane
//   shoulder [width, surface = 'verge'] or [[[a, b, left, right], …], surface]: drivable ground between the asphalt and the walls, which move back (sim.js), on the whole lap or by zone and by side (m); the reference lap and the rivals stay on the asphalt.
//     A scenery that draws the road must lay it at s.a, not s.w, and place what follows a wall at roadEdge(s, side); h.W includes the shoulder of a whole lap, not that of the zones
//   plates [[x, z, r inside, r outside, turn], …]: floors of the road that turn under the cars, rings or discs, in rad/s, + = clockwise seen from above (sim.js floorAt); the road is level there and the scenery draws them, turned by the race clock; a ring goes round the centre of a bend and carries along the road only · clear: metres the rivals' line leaves beside the boxes of obst (2.1 by default)
//   twice: 1, a road that passes several times over the same ground (its points are then found by their length along it) · jams [[x, z, half-width, half-length, ry, y], …] boxes that break at the first touch and open the way behind them, until the next start (sim.js step(), c.smash); with obst
//   rounds [metre, …]: a run from A to B shown as laps, the next one from each of these metres on · camBack: metres the camera comes closer (+) or stands further back (-) · th.after { from, to, sky, fog, fogD, hemi, sun, warm, dust }: a second light, mixed in between two metres of the run, as seen by each player · th.clods [[metre, colour], …]: what the ground that flies is made of
//   slides [[point, length, offset at the start, at the end, height], …]: edges to ride on, and with them the whole freestyle: tricks in the air, STYLE, speed kept in flight (sim.js) · kicks [[point, offset, length, width, height, roller], …]: ramps and rolls laid on the ground · climb [up, down]: price of the height on a rollable wall · lip 1: the lip of a half-pipe (trough) throws the car up and gives it back to the same wall · trough with a fifth value (-1 left, 1 right): a bank on that side only
//   grav, evenJump, loft, dents, bowls: gravity, jumps and craters (sim.js) · fallCam: the camera follows a long fall (game.js) · softLand: a landing keeps all the speed, and the view surges forward (sim.js, game.js)
//   real, pull, rail: a road whose surface turns to any angle (walls, ceilings, loops, tubes): pts is then that road unrolled flat; realOf() in sim.js says how to write them · live [metres, rate]: this near the middle of a rail the nitro fills, in gauge per second (burning it takes a third)
  //   spin 1: with real, a ring that turns on itself: the weight is everywhere down through the floor, and the jumps of the plan leave the real road along its normal
// The base of a theme (sky, fog, fogD, hemi, sun, orb, road, startLine, hud, scenery…) is expected on every map; the rest is optional, off by default and explained where it is read (search th.<name> or TH.<name>), except:
//   th.chev: 1 signs on the outside of the bends, chevTex their texture, chevK the curvature from which a bend has them · th.skySeg facets of the sky, more of them when the colours change fast near the horizon
//   th.objects, th.nObjects, th.withoutCones: objects to knock over at the entry of the bends, how many places, none · th.small [[kind, i0?, i1?], …] small objects along the edge (kinds in shapes-small.js), everywhere or between two samples; th.withoutSmall [[i0, i1], …] none there
//   th.bevel: 1 chamfered edges and a darker foot on every box the scenery poses · th.wall [texture, ...settings] replaces the guardrail (top of the wall on the left of the drawing), th.wallH: 0 when the scenery lays the walls itself · th.shoulder [texture, ...settings] the ground of the shoulder · side: 1 on a layer of th.layerSet lays its texture against the steep faces instead of from above
//   th.headlightsTunnel strength of the headlights under the tunnel, for an unlit one on a day map
//   th.isFar minimum drawing distance (m), when something stands beyond the fog · th.tun.raysK opacity of the light columns under the openings of a tunnel
(function (G) {
  const _ = null;
  // car: up / down = shift points of the automatic gearbox; trac = maximum acceleration the tyres put down on the ground (m/s²);
  // rwd = rear-wheel drive (0: 4WD), a note only: nothing reads it; sound = engine pitch; engine = architecture (l4 l5 l6 l6b v8 v10 rot, timbre: MOTOR in audio.js; skis: none), turbo = whistle and valve; look = silhouette (type: the model of shapes-cars.js, gtr by default);
  // grip = the car's grip (default 1, see KT0 in sim.js): multiplies what it can take in corners and the speed at which it gets back on line;
  // lock = more steering lock (default 1, sim.js): tighter at low speed, unchanged flat out
  // hull = the footprint that meets walls and cars: [half-length, half-width, radius of the corners], the drawn vehicle and 5 to 10 cm around it, by its look (HULLS); tests/test-hull.js holds it against the walls
  const HULLS = { fd: [2.2, 1], a80: [2.35, 1], r5: [1.95, 1], gts: [2.3, 1.1], pickup: [2.3, 1.1], groupeb: [2.15, 1.1], berlinette: [2.05, 1], peykan: [2.3, 0.95], zil: [2.65, 1.1], onca: [2.15, 0.95], buggy: [2.15, 0.95], giulia: [2.15, 0.9],
    delorean: [2.2, 1], sw22: [2.25, 1], delta: [2.05, 1], molab: [2.05, 1.15], bison: [2.7, 1.05], quadriga: [2.5, 1.25], longtail: [2.65, 0.8], sherman: [2.4, 1.15], steamloco: [2.4, 1.1], robovac: [1.52, 1.4, 1.4], rex: [3, 1.3, 1.3], skier: [1.1, 0.6, 0.6] };
  const car = (o) => { const [l, w, r = 0.2] = HULLS[o.look.type]; return Object.assign({ up: o.red * 0.94, down: o.red * 0.775, eff: 0.88, trac: 8.5, rwd: 1, sound: 1, hull: [l, w, r] }, o); };

  // ---------- radio: three to five stations per map, each with its own instrumentation and form (original compositions, played by audio.js; or from a file, see track() below) ----------
  // A station: name, fq, vol (level, set by measurement in listen.html), genre, bpm, sw (swing, as a fraction of a sixteenth note), key (tonic of the themes) ·
  //   drum kit (KIT in audio.js) · eq [low dB, mid Hz, mid dB, high dB] · rev reverb · echo [steps, feedback] · pump depth of the
  //   pump under the kick (1 = none) · sweep filter swept over 8 bars · drive saturation of the whole bus ·
  //   prog: chord progressions (the section chooses with P1) ·
  //   parts, each with its pattern variants (16 steps per bar, "|" separates the bars):
  //     k kick · s snare (g ghost, c clap, r rim) · h hi-hats (x X o, r ride, b bell) · p percussion (c cowbell, v clave, h l congas,
  //     m shaker, t tambourine, 1 2 3 toms, k metal, y "hey!" from the crowd) · b [timbre, bass lines in semitones from the root] · d [pad timbre, transposition] ·
  //     c and g [timbre, rhythms of block chords] · a [timbre, arpeggios: 0-3 notes of the chord, 4-7 an octave up] · l [timbre, themes in semitones from key]
  //     (in a line or a theme: "-" hold, "." rest) · gate: pattern of the chopped pad
  //   sec: the sections, "k0 s1 b0 d l0!" = parts played and variant; "!" only in the hot sector; P1 other progression; roll rising
  //     (roll and breath); lo low-pass that opens over the section; gate chopped pad ·
  //   cv level of the verses relative to the chorus (set by measurement, so the gap stays under 3 dB) ·
  //   lO transposition of the theme, lV its level · cO gO aO octave of the chords and of the arpeggio · bO octave of the bass · per track (music editor): pan stereo (-1 to 1), tone simple filter (-1 dark to 1 bright), fx { rv, ec } reverb and echo sends, on top of those of the timbre · fz attack of the overdriven guitars · mx level per part · drive from 0 to 1 ·
  //   scale (minor, major) · borrowings: chords that leave the scale, deliberately · off: out-of-scale notes allowed (semitones from key) ·
  //   bBy: the bass line follows the chord in parallel, within these intervals (rock riff on power chords) ·
  //   form: the sequence of sections (4 bars each) · hot: the chorus (c by default), played in place of all the sections in the hot sector, except variation e.
  const R = -99; // silence in a line
  const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, QUAL = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], M7: [0, 4, 7, 11], m9: [0, 3, 10, 14], 9: [0, 4, 10, 14], 5: [0, 7, 12] };
  // voice leading: each chord (pad, block chords) takes the inversion closest to the previous one, without leaving the written register;
  // power chords (root, fifth, octave) stay as they are. Arpeggios keep the chord in root position (CH).
  const voice = CH => { let prev = null; return CH.map(ch => { if (ch.length === 3 && ch[2] - ch[0] === 12) return prev = ch;
    const c0 = ch.reduce((a, b) => a + b) / ch.length; let best = ch, cost = 1e9;
    for (let i = 0; i < ch.length; i++) for (const o of [-12, 0, 12]) { const v = [...ch.slice(i), ...ch.slice(0, i).map(n => n + 12)].map(n => n + o), m = v.reduce((a, b) => a + b) / v.length;
      const c = (prev ? v.reduce((a, n) => a + Math.min(...prev.map(p => Math.abs(n - p))), 0) : 0) + 0.6 * Math.abs(m - c0); if (c < cost) { cost = c; best = v; } }
    return prev = best.sort((a, b) => a - b); }); };
  // "Am7 D7 …" → chords around middle C and bass roots
  const prog = s => { const CH = [], ROOT = []; for (const c of s.split(' ')) { const [, n, acc, q] = c.match(/^([A-G])([b#]?)(.*)$/), pc = (NOTE[n] + (acc === '#' ? 1 : acc === 'b' ? -1 : 0) + 12) % 12;
    CH.push(QUAL[q].map(i => (pc < 5 ? 60 : 48) + pc + i)); ROOT.push((pc < 4 ? 36 : 24) + pc); } return { CH, ROOT, V: voice(CH) }; };
  const bars = (s, n) => s.split('|').map(b => { b = b.trim(); if ((n ? b.split(/\s+/) : b).length !== 16) throw new Error('mesure de ' + (n ? b.split(/\s+/) : b).length + ' pas : ' + b); return b; });
  const seq = (s, key = 0) => bars(s, 1).map(b => b.split(/\s+/).map(x => x === '-' ? _ : x === '.' ? R : key + +x));
  // tuning: the station's scale (semitones from key); per bar, the allowed notes = the scale and the chord. A borrowed chord (declared in
  // borrowings) replaces the scale note it alters. The bass is re-aligned to it by audio.js; the themes must be written within it (test-maps.js).
  const SCL = { mineur: [0, 2, 3, 5, 7, 8, 10], majeur: [0, 2, 4, 5, 7, 9, 11] };
  const tune = o => { // (re)computes chords, roots and allowed notes from o.chordSeq (chord names, per progression); called again by the music editor
    o.prog = o.chordSeq.map(a => prog(a.join(' ')));
    const sc = SCL[o.scl].map(i => (o.key + i) % 12);
    for (const pr of o.prog) pr.OK = pr.CH.map((ch, i) => { const c = [...ch, pr.ROOT[i]].map(n => n % 12), ok = new Set(sc);
      for (const x of c) if (!sc.includes(x)) for (const v of [(x + 1) % 12, (x + 11) % 12]) if (!c.includes(v) && v !== o.key % 12) ok.delete(v);
      for (const x of [...c, ...(o.outOf || []).map(h => (o.key + h) % 12)]) ok.add(x); return ok; }); };
  const st = o => {
    o.chordSeq = o.prog.map(p => p.split(' ')); tune(o); o.hot = o.hot || 'c';
    for (const k of 'kshp') if (o[k]) o[k] = o[k].map(v => bars(v));
    for (const k of 'cga') if (o[k]) o[k] = { p: o[k][0], v: o[k].slice(1).map(v => bars(v)) };
    if (o.b) o.b = { p: o.b[0], v: o.b.slice(1).map(v => seq(v)) };
    if (o.l) o.l = { p: o.l[0], v: o.l.slice(1).map(v => seq(v, o.key)) };
    for (const k in o.sec) { const s = {}; for (const tk of o.sec[k].split(' ')) { const m = tk.match(/^([kshpbdcgal])(\d?)(!?)$/); if (m) s[m[1]] = { v: +m[2] || 0, big: !!m[3] }; else if (/^P\d$/.test(tk)) s.P = +tk[1]; else s[tk] = 1; } o.sec[k] = s; }
    for (const k of o.form) if (!o.sec[k]) throw new Error(o.name + ' : section inconnue ' + k);
    return o; };
  const F4 = 'x...x...x...x...', OFF = '..o...o...o...o.', SN = '....x.......x...', CP = '....c.......c...';
  const raceTheme = o => st({ ...o, raceTheme: true }); // complete groove from the first lap
  // Every station is played from an MP3 (src/audio/tracks/<file>.js), all at one loudness. bars: length of the written track, its tail excluded.
  // track(): a finished mix, no score. The others keep their score, which only the music editor and tools/render-music.js play: after changing one, render it again.
  const track = (file, name, fq, genre, bpm, bars) => ({ file, name, fq, genre, bpm, bars });
  // Three stations a map, four at most, and no station on two maps.
  const RADIO = {
    ville: [
      // big beat: heavy sampled breakbeat, dirty bass, stabbed guitar or brass, siren; no pad, no clap, few keyboards
      st({ name: 'KAIZO BREAKS', lO: -12, drumset: { sS: 'sn1', sR: 0.9, hS: 'hhc', hOo: 'hho' }, fq: '87.5', vol: 1.09, genre: 'BIG BEAT', bpm: 132, scl: 'mineur', key: 64, kit: 'brk', eq: [-6, 1800, 4, 8], rev: 0.13, echo: [2, 0.18], pump: 0.5, mx: { h: 0.65 }, // in the style of Prodigy / Chemical Brothers: dirtied breakbeat, stabbed overdriven guitar, siren; sustained dirty bass, almost no octave jumps (the acid bounced)
        prog: ['Em Em Em G Em Em Am Bm', 'Em G Am Bm'], k: ['x..x......x.....', 'x..x...x..x..x..', 'x.....x...x..x..'], s: ['....x..g.g..x..g', '....x.......x.gg'], h: ['x.x.x.x.x.x.x.o.', 'x.xxx.x.x.xxx.o.'],
        b: ['bGrit', '0 - - - - - 0 - - - 0 - 3 - 5 - | 0 - - - - - 0 - - - 10 - 7 - 5 3', '0 - - 0 - - 0 - - - 0 - - 3 - -'], c: ['gtSat', 'x.....x.........', 'x..x..x...x.x...'], cO: -12,
        l: ['ldSiren', '12 - - - - - - - 7 - - - - - - - | 12 - - - - - - - 14 - - - 14 - - -',
          '24 - - - 19 - - - 24 - - - 27 - 26 - | 22 - - - - - - - 19 - - - - - - -'],
        sec: { i: 'h0 b0 lo', a: 'k0 s0 h0 b0', b: 'k0 s0 b0 c0', c: 'k1 s0 h0 b1 l0', x: 'b0 l1 lo', u: 'k2 h1 b0 roll', e: 'k2 s1 h1 b1 c0' }, form: 'iabcaxucebcc' }),
      track('neon-167', 'NEON 167', '91.4', 'DRUM AND BASS', 167, 32),
      track('redline-146', 'REDLINE 146', '98.7', 'DARKSYNTH', 146, 40),
      track('horizon-150', 'HORIZON 150', '90.2', 'SYNTHWAVE', 150, 48),
    ],
    touge: [
      // eurobeat: four-on-the-floor kick, continuous octave bass, open hi-hat on the offbeat, clap, brass and sawtooth theme; no slow pad
      st({ name: 'KARASU SPEED', fq: '155', genre: 'EUROBEAT', scl: 'mineur', borrows: 'A', key: 62, vol: 1.46, bpm: 155, pump: 0.3, rev: 0.12, echo: [3, 0.21], eq: [-6, 3000, 2, 4], kit: 'k909', cO: -12, drumset: { sS: 'sd', cS: 'cp', hF: 10500, hD: 0.02 }, // in the style of Super Eurobeat: FM bass in octaves, stabbed brass; theme with one note per beat, eighth-note bass: few notes, but long; in the mids (D4 to F5)
        prog: ['Dm Bb F C Dm Bb C A', 'Bb C Dm Dm'], k: ['x...x...x...x...'], s: ['....c.......c...', '....c.......c.cc'], h: ['..o...o...o...o.', 'x.o.x.o.x.o.x.o.'],
        b: ['bFM', '0 - 12 - 0 - 12 - 0 - 12 - 0 - 12 -', '0 - 12 - 0 - 12 - 0 - 12 - 7 - 12 -'], d: ['super', 0], c: ['brassStab', 'x..x..x.x..x..x.', 'x.......x.......'],
        l: ['ldEuro', '7 - - - 12 - - - 10 - - - 7 - - - | 5 - - - 3 - - - 5 - - - - - - - | 7 - - - 12 - - - 10 - - - 7 - - - | 10 - - - 7 - - - 5 - - - 7 - - - | 7 - - - 12 - - - 10 - - - 7 - - - | 5 - - - 3 - - - 8 - - - 10 - - - | 12 - - - 10 - - - 7 - - - 5 - - - | 2 - - - - - - - . - - - - - - -', '8 - - - 12 - - - 15 - - - 12 - - - | 10 - - - 14 - - - 17 - - - 14 - - - | 15 - - - 12 - - - 10 - - - 12 - - - | 12 - - - - - - - . - - - - - - -'],
        sec: { i: 'h0 d0 lo', a: 'k0 s0 h0 b0 d0', b: 'k0 s0 h1 b0 c1', c: 'k0 s1 h1 b0 l0', x: 'l1 d0 P1', u: 'k0 h1 b1 d0 roll P1', e: 'k0 s1 h1 b1 l1 P1' }, form: 'iabccxuceacc' }),
      // nightcore / hands-up: pumping four-on-the-floor kick, clap, open hi-hat on the offbeat, rolling bass, sawtooth theme; pad only at the break
      st({ name: 'HANABI 175', drumset: { sT: [260, 380], sN: ['highpass', 3000, 0.7], hF: 11000 }, fq: '175', vol: 0.54, genre: 'NIGHTCORE', bpm: 175, scl: 'majeur', key: 62, kit: 'k808', eq: [3, 2500, 1, 5], rev: 0.18, echo: [3, 0.18], pump: 0.22, pumpT: 0.18, drive: 0.2, cO: -12, mx: {  }, // "bass boosted" version: rumbling 808 kick, saturated sub, pushed low end, the whole bus slightly dirtied; the sawtooth theme, no voice; nightcore of an early-2000s hands-up hit (original composition, inspired by the mix of the time): intro on piano and theme, then the drop; sawtooth block chords off the beat, deep pump under the kick, offbeat bass, sawtooth theme, chorus in long notes leaping upward (vi IV I V)
        prog: ['Bm G D A Bm G D A', 'G A Bm Bm'], k: [F4], s: [CP, '....c.......c.cc'], h: [OFF, 'xxoxxxoxxxoxxxox'],
        b: ['bBoost', '. . 0 - . . 0 - . . 0 - . . 0 -', '0 - - 0 - - 0 - 0 - - 0 - - 12 -'], d: ['strings', 0], c: ['super', '..x...x...x...x.', 'x.......x.......'],
        l: ['ldSaw', '14 - 12 - 11 - 9 - - - - - 7 - 9 - | 12 - - - 9 - 7 - - - - - . - 7 9 | 12 - - - 14 - 16 - - - - - 14 - 12 - | 11 - - - - - - - . - - - 9 - 11 - | 14 - 12 - 11 - 9 - - - - - 7 - 9 - | 12 - - - 12 - 14 - - - - - 16 - 17 - | 19 - - - 16 - 14 - - - - - 12 - 14 - | 16 - - - - - - - . - - - - - - -',
          '14 - - 12 - - 12 - 12 - - - 14 - 16 - | 16 - - 14 - - 11 - 9 - - - 11 - 11 - | 14 - - 16 - - 16 - 16 - - - 14 - 12 - | 16 - - - - - - - . - - - - - - -'],
        sec: { i: 'l0 d lo', a: 'k0 h0 b0 d', b: 'k0 s0 h0 b0 d', c: 'k0 s1 h0 b1 l0', x: 'l1 d P1', u: 'k0 h1 b0 c1 roll P1', e: 'k0 s1 h0 b1 l1 P1' }, form: 'iabcxucceabc' }),
      track('descent-150', 'DESCENT 150', '106.3', 'MINOR EUROBEAT', 150, 48),
      track('satellite-150', 'SATELLITE 150', '89.6', 'EUROBEAT', 150, 48),
    ],
    wangan: [
      track('eurobeat', 'TURBO 160', '96.5', 'ITALO EUROBEAT', 160, 40),
      track('shuto-154', 'SHUTO 154', '88.2', 'EUROBEAT', 154, 40),
      track('bayline-150', 'BAYLINE 150', '102.5', 'HANDS UP', 150, 32),
      track('phares-136', 'PHARES 136', '105.8', 'MELODIC TECHNO', 136, 40),
    ],
    paris: [
      // filtered house: pumping 909 kick, filtered disco loop, funk bass, clap, open hi-hat on the offbeat; no pad
      st({ name: 'FILTRE FM', fq: '89.0', genre: 'HOUSE FILTREE', scl: 'majeur', key: 64, sweep: 1, pumpT: 0.3, vol: 0.84, bpm: 123, sw: 0.12, pump: 0.12, rev: 0.09, echo: [3, 0.24], eq: [6, 500, 3, -6], cv: 1.3, lO: -12, kit: 'dur', mx: { h: 0.55, s: 0.4, d: 0.4, k: 0.55 }, cO: -12, drumset: { sS: 'clap', cS: 'cb', hS: 'hhcp', hOo: 'hho', hR: 1.1 }, // French touch in the style of Daft Punk / Stardust: a disco loop that never changes, the filter and the pump do everything
        prog: ['F#m7 B7 EM7 C#m7', 'AM7 B7 G#m7 C#m7'], k: ['x...x...x...x...'], s: ['....c.......c...'], h: ['..o...o...o...o.', 'x.o.x.oxx.o.x.ox'],
        b: ['bPick', '0 - - 0 - 12 - 0 - - 7 - 12 - 0 - | 0 - - 0 - 12 - 0 - 12 - 7 - 12 - 7', '0 - - - - - 0 - - - 12 - - - 7 -'], d: ['stringsSustained', 0], c: ['super', 'x..x..x.x..x.x..', 'x..x..x.x..x.x.x'],
        l: ['voiceChopped', '14 - 14 . 17 - 14 . 21 - - - 17 - - - | 19 - 19 . 23 - 19 . 26 - - - 23 - - - | 16 - 16 . 19 - 16 . 24 - - - 23 - - - | 21 - 21 . 24 - 21 . 28 - - - 24 - - -'],
        sec: { i: 'k0 c0', a: 'k0 h0 b1 c0', b: 'k0 s0 h1 b0 c0', c: 'k0 s0 h1 b0 l0', x: 'l0 d0', u: 'k0 h1 c0 roll', e: 'k0 s0 h1 b0 c1 P1' }, form: 'iabbcxucecbc' }),
      track('rivoli-134', 'RIVOLI 134', '92.8', 'FRENCH HOUSE', 134, 32),
      track('canon-146', 'CANON 146', '95.0', 'CANON EURODANCE', 146, 48),
      track('metro-140', 'METRO 140', '100.7', 'PIANO HOUSE', 140, 32),
    ],
    canal: [
      // desert rock: repetitive guitar riff, round bass, heavy slow played drums, twang guitar; no synth, no clap, no pad
      st({ name: 'HIGH DESERT', drumset: { sS: 'sn1', sR: 0.85, hS: 'hhc', hOo: 'hhl', hR: 0.9 }, fq: '66.6', vol: 0.71, genre: 'ROCK DU DESERT', bpm: 104, sw: 0.1, cv: 1.1, scl: 'mineur', borrows: 'G', key: 48, kit: 'rock', eq: [-4, 1500, 3, 1], rev: 0.21, echo: [3, 0.21], pump: 1, fz: 0.2, mx: { h: 0.7 }, // desert rock, between western and Tuareg blues: round, slightly swung drums, bass with a pick, clean plucked guitar, theme on twang guitar in the echo, C minor chord with a major dominant (G); overdriven guitar only in the chorus, barely pushed
        prog: ['Cm Cm Ab G Cm Cm Bb G', 'Fm Ab Bb G'], k: ['x.....x.x.....x.', 'x..x..x...x..x..'], s: ['....x..g....x..g', '....x..g....x.gx'], h: ['x.x.x.x.x.x.x.o.', 'r.r.r.r.r.r.r.r.'],
        b: ['bassFingerS', '0 - - 0 - - 7 - 0 - - 0 - 3 - 5 | 0 - - 0 - - 7 - 10 - - 7 - 5 - 3', '0 - - - - - 0 - 7 - - - 0 - - -'], c: ['gtSat', 'x..x..x...x.x...', 'x.....x.x.......'], cO: -12,
        l: ['ldGuitar', '19 - - - 17 - - - 14 - - - . - - - | 12 - - - - - - - . - 15 - 17 - 19 - | 20 - - - 19 - 17 - 15 - - - 12 - - - | 14 - - - 11 - - - 7 - - - . - - - | 19 - - - 22 - - - 24 - - - . - - - | 15 - - - - - 14 - 12 - - - . - - - | 17 - - - 14 - - - - - 17 - 22 - - - | 23 - - - - - - - 19 - - - - - - -',
          '24 - - - 20 - - - 17 - - - 20 - - - | 27 - - - 24 - - - 20 - - - 24 - - - | 26 - - - 22 - - - 17 - - - 22 - 26 - | 23 - - - - - - - 26 - - - . - - -'],
        sec: { i: 'b1 c1 lo', a: 'k0 s0 b0 c0', b: 'k0 s0 h0 b0 c0', c: 'k1 s1 h1 b0 l0', x: 'h1 b1 l1 P1', e: 'k1 s1 h1 b0 l1 P1', q: 'k0 s0 h1 b0 c0' }, form: 'iabcqxecabcc' }),
      track('lowride-131', 'LOWRIDE 131', '94.0', 'ELECTRO G-FUNK', 131, 40),
      track('breaker-135', 'BREAKER 135', '102.9', 'ELECTRO BREAKS', 135, 36),
      track('poursuite-172', 'POURSUITE 172', '89.4', 'SEVENTIES DNB', 172, 48),
    ],
    stade: [
      // stadium hard rock: drums played in their room (open hi-hat and ride), overdriven guitars in riffs, simple bass, keyboards in the chorus; no clap, no 808
      st({ name: 'ARENA ROCK FM', gO: -12, drumset: { sS: 'sn3', sR: 0.92, hS: 'hhc', hOo: 'hho' }, fq: '105.5', vol: 0.62, genre: 'HARD ROCK', bpm: 140, scl: 'mineur', bBy: [0, 3, 5, 7, 10, -2], key: 52, kit: 'rock', eq: [3, 500, 3, -5], lO: -12, lV: 1.6, rev: 0.21, echo: [3, 0.24], pump: 1, // stadium rock: power chords, drums in their room, theme on 80s-style synth brass (the overdriven guitar did not fit), chords set back. Low register: theme an octave lower, upper mids pulled back (it was shouting)
        prog: ['E5 E5 G5 A5 E5 E5 C5 D5', 'C5 D5 E5 E5'], k: ['x.....x.x.....x.', 'x..x..x.x..x..x.', 'x...x...x...x...'], s: [SN, '....x.......x.xx'], h: ['x...x...x...x...', 'o.......o.......', 'r...r...r...r...'],
        b: ['bPick', '0 - 0 - 0 - 0 - 0 - 0 - 0 - 3 5', '0 0 0 0 0 0 0 0 0 0 0 0 7 7 10 10'], c: ['gtSat', 'x..x..x...x.x...', 'x.......x.......'], fz: 0.15, mx: { c: 0.7, h: 0.5 }, toneFlt: { c: 0.4 }, g: ['gtrMute', 'x.x.x.x.x.x.x.x.'],
        l: ['ldGtr', '19 - - - - - - - 22 - - - 19 - - - | 17 - - - - - - - . - - - - - - - | 19 - - - - - - - 22 - - - 26 - - - | 24 - - - - - - - . - - - - - - - | 19 - - - - - - - 22 - - - 19 - - - | 17 - - - - - - - 15 - - - - - - - | 20 - - - - - - - 19 - - - 15 - - - | 17 - - - - - - - . - - - - - - -',
          '20 - - - - - - - 24 - - - - - - - | 22 - - - - - - - 17 - - - - - - - | 19 - - - - - - - 22 - - - 24 - - - | 24 - - - - - - - . - - - - - - -'],
        sec: { i: 'h0 g0', a: 'k0 s0 b0 g0', b: 'k0 s0 b0 c0', c: 'k1 s1 h1 b0 l0', x: 'h2 b1 l1 P1', e: 'k1 s1 h1 b1 l1 P1', q: 'k2 s0 b1 c1' }, form: 'iabcqxecabcc' }),
      // Japanese jazz-rock fusion: played drums (ride, toms), slapped bass, electric piano, theme on wind controller or saxophone; no drum machine or clap
      st({ name: 'GRAND PRIX FM', fq: '86.2', genre: 'FUSION JAZZ-ROCK', scl: 'majeur', borrows: 'B7', key: 62, vol: 1.34, bpm: 136, pump: 1, rev: 0.15, echo: [3, 0.24], eq: [-8, 1100, 9, -3], cv: 1.2, lV: 0.7, lO: -12, kit: 'acous', mx: { c: 0.85, b: 1, l: 0.85, h: 0.6 }, pan: { b: 0 }, toneFlt: { b: -0.3 }, fx: { b: { rv: 0.15, ec: 0 } }, bO: 0, cO: -12, drumset: { sS: 'sn2', sG: 'sn2g', hS: 'hhcp', hA: 'shk2', hOo: 'hhl' }, // in the style of T-Square / Casiopea: drums played with ride and toms, slapped bass, electric piano, theme on wind controller in long notes, singable
        prog: ['Em9 A9 DM7 GM7 Em9 A9 F#m7 B7', 'GM7 F#m7 Em9 A9'], k: ['x..x..x...x..x..', 'x..x..x..xx..x.x', 'x.....x..x....x.'], s: ['....x..g.g..x..g', '....x..g....x.g.'], h: ['r.r.r.rrr.r.r.rr', 'x.x.x.x.x.x.x.o.', 'b.r.r.b.r.r.b.r.'],
        b: ['e_slap', '0 - 12 - 0 0 - 9 - 12 - 0 - 7 9 12 | 0 - 12 0 - 7 - 9 12 - 9 - 7 - 5 7', '0 - - 0 - - 7 - 0 - - 12 - 9 7 -'], d: ['warm', 0], c: ['rhodesSoft', '..x..x....x..x..', 'x.....x...x.....'],
        l: ['ldSax', '21 - - - 19 - - - 16 - - - 14 - - - | 16 - - - - - - - . - - - 14 - 16 - | 21 - - - - - 19 - 16 - - - - - - - | 14 - - - - - - - . - - - 16 - 19 - | 21 - - - 23 - - - 24 - - - 23 - 21 - | 19 - - - - - - - . - - - 16 - 19 - | 21 - - - 19 - - - 16 - - - 14 - - - | 16 - - - - - - - . - - - - - - -', '19 - - - - - 21 - 19 - - - 16 - - - | 16 - - - - - - - 14 - - - 16 - - - | 19 - - - 21 - - - 23 - - - 21 - 19 - | 16 - - - - - - - . - - - - - - -'],
        sec: { i: 'h2 c1', a: 'k0 s1 h0 b1 c0', b: 'k0 s0 h0 b0 c0', c: 'k1 s0 h1 b1 l0', x: 'h2 l1 d0 P1', e: 'k2 s1 h2 b1 l1 P1' }, form: 'iabccxecabcc' }),
      track('tifo-172', 'TIFO 172', '91.9', 'HAPPY HARDCORE', 172, 32),
      track('envol-170', 'ENVOL 170', '107.2', 'DANCEFLOOR DNB', 170, 48),
    ],
    givre: [
      // dub techno: muffled four-on-the-floor kick, offbeat hi-hat, block chord drowned in echo, discreet bass, hiss; no theme, no clap
      st({ name: 'POLAIRE 118', cO: -12, drumset: { sS: 'rim', sR: 0.8, hS: 'shk2', hR: 0.9 }, fq: '118', vol: 3.47, genre: 'DUB TECHNO', bpm: 118, scl: 'mineur', sw: 0.06, key: 62, kit: 'k909', eq: [1, 700, 0, -1], rev: 0.27, echo: [3, 0.36], pump: 0.5, mx: { h: 0.65 }, // a minor block chord that the echo repeats until it dies out, round bass, shaker: no theme, the road deserted before dawn
        prog: ['Dm7 Dm7 Gm7 Gm7 Dm7 Dm7 BbM7 Am7', 'Gm7 Am7 Dm7 Dm7'], k: [F4, 'x...x...x...x..x'], s: ['....r.......r...', CP], h: [OFF, 'x.oxx.oxx.oxx.ox'],
        b: ['bSeq', '0 - - - - - 0 - - - 0 - - - 7 -', '0 - - 0 - - 0 - - 0 - - 12 - 7 -'], c: ['stabM7', 'x.....x.........', '..x...x...x...x.'],
        sec: { i: 'k0 c0 lo', a: 'k0 h0 b0 c0', b: 'k0 s0 h0 b0 c0', c: 'k1 s0 h0 b1 c1', x: 'c0 P1', u: 'k0 h0 b0 c1 roll P1', e: 'k1 s0 h1 b0 c1 P1' }, form: 'iabcbxucecbc' }),
      track('aurora-154', 'AURORA 154', '94.4', 'SYNTH-POP', 154, 44),
      track('sleigh-140', 'SLEIGH 140', '101.2', 'ICE TRANCE', 140, 32),
      track('boreal-140', 'BOREAL 140', '91.7', 'VIOLIN TRANCE', 140, 32),
    ],
    terre: [
      // punk rock: overdriven guitars, eighth-note bass, fast drums (snare, eighth-note hi-hat); no keyboards, no pad, no clap
      st({ name: 'RADIO CAILLOU', gO: -12, drumset: { sS: 'sn1', sR: 1.05, hS: 'hhc', hOo: 'hhl' }, fq: '88.8', vol: 0.66, genre: 'PUNK ROCK', bpm: 176, scl: 'majeur', key: 57, kit: 'rock', eq: [-2, 1500, 2, 0], rev: 0.12, echo: [3, 0.24], pump: 1, lO: -24, mx: { c: 0.5, g: 0.3, h: 0.75 }, // theme two octaves lower than written, on slightly overdriven, dark guitar (the fuzz guitar whistled), chords set back // three power chords in major, straight ahead, drums flat out: the crowd's radio
        prog: ['A5 A5 D5 E5 A5 F#5 D5 E5', 'D5 E5 F#5 E5'], k: ['x.....x.x.....x.', 'x..x..x.x..x..x.', 'x.x.x.x.x.x.x.x.'], s: [SN, '....x.......x.xx'], h: ['X.X.X.X.X.X.X.o.', 'r.r.r.r.r.r.r.r.'],
        b: ['bPick', '0 0 0 0 0 0 0 0 0 0 0 0 0 0 7 7', '0 - 0 - 0 - 0 - 0 - 0 - 7 - 12 -'], c: ['gtSat', 'x.x.x.x.x.x.x.x.', 'x.....x.....x...'], cO: -12, g: ['gtrMute', 'x.xxx.xxx.xxx.xx'],
        l: ['ldCrunch', '28 - - - 26 - 24 - 26 - - - 31 - - - | 28 - - - - - 26 - 28 - - - 24 - - - | 28 - - - 26 - 24 - 26 - - - 33 - - - | 31 - - - 28 - - - 26 - - - . - - -',
          '36 - 36 - 33 - 31 - 33 - - - 31 - - - | 33 - 31 - 29 - 28 - 29 - - - 28 - - - | 31 - 33 - 35 - 36 - 38 - - - 36 - - - | 40 - - - - - - - . - - - - - - -'],
        sec: { i: 'h0 g0', a: 'k0 s0 h0 b0 g0', b: 'k1 s0 h0 b0 c1', c: 'k2 s1 h0 b0 l0', x: 'h1 b1 l1 P1', e: 'k2 s1 h0 b1 l1 P1', q: 'k1 s0 h1 b1 c1' }, form: 'iabcqxecabcc' }),
      track('ochre-140', 'OCHRE 140', '97.9', 'BIG BEAT', 140, 44),
      track('gravel-150', 'GRAVEL 150', '93.3', 'EUROBEAT', 150, 40),
      track('dust-172', 'DUST 172', '101.5', 'ROCK DNB', 172, 32),
    ],
    perse: [
      // 90s breakbeat: chopped sampled break, low bass or Reese, stabs or arpeggio; no four-on-the-floor kick, no dense pad, no clap
      st({ name: 'ROUTE 129', aO: -12, drumset: { sS: 'sn3', sR: 1.1, hS: 'tmb', hA: 'hhc' }, fq: '99.2', vol: 1.32, genre: 'BREAKBEAT', bpm: 129, sw: 0.04, scl: 'mineur', borrows: 'Eb D', key: 50, kit: 'brk', eq: [-4, 1600, 3, 4], rev: 0.18, echo: [3, 0.27], pump: 0.5, // in the style of late-90s rally game menus: broken kick, drone bass on the tonic, wide pad, santur arpeggio, rare theme on tar
        prog: ['Dm Dm Eb Dm Dm Dm Bb C', 'Bb C Eb D'], k: ['x..xx...x.x.x...', 'x..x...x..x..x..'], s: ['....x..g.g..x..g', '....x.......x.gg'], h: ['x.x.x.xxx.x.x.x.', 'x.xxx.x.x.xxx.o.'],
        b: ['bReese', '0 - - - . . 0 - 0 - - - . . 7 -', '0 - - 0 - - 12 - 0 - - 0 - 7 12 -'], d: ['glass', 0], a: ['santour', '0.2.4.2.0.2.4.2.', '0124012401240124'],
        l: ['ldTar', '12 - - - . . 15 - 14 - - - 12 - - - | 17 - - - 15 - 14 - 12 - - - . - - - | 13 - - - 12 - - - 10 - 12 - 13 - - - | 12 - - - - - - - . - - - - - - - | 19 - - - 17 - 15 - 17 - - - 19 - - - | 22 - - - 19 - 17 - 15 - - - . - - - | 20 - - - 17 - - - 15 - - - 12 - - - | 17 - - - 14 - - - 12 - - - 10 - - -',
          '20 - - - 24 - - - 27 - - - 24 - - - | 22 - - - 26 - - - 29 - - - 26 - - - | 25 - - - 22 - - - 20 - - - 15 - - - | 24 - - - - - - - 16 - - - - - - -'],
        sec: { i: 'h0 d a0 lo', a: 'k0 s0 h0 b0 d', b: 'k0 s0 h0 b0 a0', c: 'k1 s1 h0 b1 l0', x: 'a0 l1 P1', u: 'k0 h1 b0 roll P1', e: 'k1 s1 h0 b1 l1 P1' }, form: 'iabcxuceabcc' }),
      // hard techno: clean four-on-the-floor kick, rolling bass, santur riff, theme on tar; the major dominant (F) gives the eastern step (G flat, A).
      // No bus saturation and no bass cut: three stacked distortions made the first version unlistenable
      raceTheme({ name: 'TEHRAN 152', drumset: { kf: 230, kd: 0.22, sS: 'clap2', sV: 0.8, hS: 'hhcp', hOo: 'hho' }, fq: '70.7', vol: 1.33, genre: 'HARD TECHNO', bpm: 152, game: 0.4, scl: 'mineur', borrows: 'F', key: 58, kit: 'k909', eq: [0, 1400, -1, 1], rev: 0.14, echo: [3, 0.2], pump: 0.55, pumpT: 0.12, aO: -12, mx: { a: 1.3, l: 2.1, h: 0.7 },
        prog: ['Bbm Bbm Gb F Bbm Bbm Ebm F', 'Gb Ab Bbm F'], k: [F4, 'x...x...x...x..x', 'x.......x.......'], s: [CP, '....c.......c..c'], h: [OFF, 'x.o.x.o.x.o.x.o.'], p: ['h..l..h.l..h..l.'],
        b: ['bSeq', '. . 0 0 . . 0 0 . . 0 0 . . 0 0', '. 0 0 12 . 0 0 0 . 0 0 12 . 0 7 0', '0 - - - - - - - 0 - - - - - 0 -'], d: ['warm', 0], a: ['santour', '0..2..1.0..2..1.', '0.2.1.2.4.2.1.2.'],
        l: ['ldTar', '12 - - 14 - - 15 - - - 14 - 12 - - - | 19 - - - 17 - 15 - 14 - - - 12 - - - | 20 - - - 24 - - - 22 - 20 - 15 - - - | 19 - - - 20 19 17 - 14 - - - 11 - - - | 12 - - 14 - - 15 - - - 19 - 15 - - - | 22 - - - 19 - 17 - 15 - - - 14 - - - | 17 - - - 20 - - - 24 - - - 20 - 17 - | 23 - - - - - 19 - 14 - - - . - - -',
          '24 - - 26 - - 27 - - - 26 - 24 - - - | 22 - - - 19 - - - 22 - 24 - 19 - - - | 27 - - - 24 - - - 20 - - - 24 - - - | 26 - - - 23 - - - 19 - - - 23 - - - | 24 - - 26 - - 27 - - - 31 - 27 - - - | 29 - - - 27 - 26 - 24 - - - 19 - - - | 29 - - - 27 - - - 24 - - - 20 - - - | 23 - - - 26 - - - 29 - - - . - - -',
          '24 - - - - - - - 20 - - - 15 - - - | 22 - - - - - - - 26 - - - 22 - - - | 19 - - - - - - - 24 - - - 27 - - - | 26 - - - - - 23 - 19 - - - . - - -'],
        sec: { i: 'k0 s0 h0 b0 a0', a: 'k0 s0 h0 b0 a0 l0', b: 'k1 s0 h1 b1 a1 p0', c: 'k1 s1 h1 b1 l1 d p0', x: 'k2 s0 h0 b2 a0 l2 d P1', e: 'k1 s1 h1 b1 a1 l2 d P1' }, form: 'iaabbccxxaabbccee' }),
      track('santur-145', 'SANTUR 145', '104.8', 'EASTERN TRANCE', 145, 32),
    ],
    barrage: [
      raceTheme({
      name: "PRESSION 150",
      fq: "71.0",
      genre: "RUSSIAN HARDBASS",
      bpm: 150,
      key: 53,
      scl: "mineur",
      kit: "k909",
      drumset: {"kf": 310, "ke": 49, "kd": 0.22, "kc": 0.6, "kdr": 1, "fill": null},
      game: 0.2,
      vol: 0.58,
      pump: 0.5,
      pumpT: 0.1,
      drive: 0.12,
      eq: [1, 1400, 0, 2],
      rev: 0.075,
      echo: [3, 0.12],
      borrows: "C",
      cO: -12,
      pan: {"b": 0, "c": -0.2, "g": 0.25, "a": 0.25, "l": 0},
      fx: {"b": {"rv": 0, "ec": 0}, "c": {"rv": 0.07, "ec": 0.1}, "l": {"rv": 0.12, "ec": 0.14}},
      brightness: 1.5,
      prog: ["Fm Fm Fm Fm Fm Fm Db Eb", "Bbm Bbm Db Eb Fm Fm C Fm"],
      k: ["x...x...x...x...|x...x...x..xx...|x...x...x...x...|x...x..xx...x..g", "x...x..xx...x...|x...x...x...x..g|x...x...x..xx...|x...x..xx...x...", "x...x...x...x...|x...x...x...x..g", "x...x...x...x...|x...x..xx...x...|x...x...x...x..g|x...x..xx..xx..."],
      s: ["....c.......c...|....c.......c...|....c.......c...|....c.......c..r", "....c.......c...|....c.......c..c|....c.......c...|....c.....c.c..c", "....c.......c...|....c.......c..c"],
      h: ["..o.x.o...o.x.o.|..o...o.x.o...o.|..o.x.o...o.x.o.|..o.x.o...o.xxox", "x.o.x.o.xxoxx.o.|x.oxx.o.x.o.x.o.|x.o.x.o.xxoxx.o.|x.oxx.oxx.o.xxox", "x...x...x...x...|x.x.x...x.x.x...|x...x...x...x...|x.x.x...x.x.x.x."],
      b: [
        "bDonk",
        ". . 0 . . . 0 . . . 0 . . . 0 .",
        ". . 0 . . . 0 . . 12 0 . . . 7 12",
        "0 - - - - - 7 - 0 - - - - - 12 - | 0 - - - . - 0 - 7 - - - 12 - - - | 0 - - - - - 12 - 7 - - - - - 0 - | 0 - - - - - - - 7 - - - 12 - - -",
        "0 - . 12 0 - 7 - 0 - . 12 7 - 12 - | 0 - 7 12 . - 0 - 12 - 7 - . - 0 -",
      ],
      c: [
        "hardStab",
        "..x...x...x...x.",
        "..x.......x.....|......x.......x.",
        "..x...x...x..xx.",
      ],
      l: [
        "hardStab",
        "12 - . - 12 - . - 19 - . - 12 - . - | . - 12 - . - - - 19 - . - 12 - . - | 12 - . - 12 - . - 19 - . - 12 - . - | . - - - 19 - . - 12 - . - 12 - . - | 12 - . - 12 - . - 19 - . - 12 - . - | . - 19 - . - 12 - . - - - 12 - . - | 20 - . - 20 - . - 15 - . - 12 - . - | 22 - . - 19 - . - 14 - . - 10 - . -",
        "19 - 19 - . - - - 12 - . - 19 - . - | . - - - 19 - 19 - . - - - 12 - . - | 19 - . - 12 - . - 19 - . - 12 - . - | 19 - 19 - . - 12 - . - - - 12 - . - | 19 - 19 - . - - - 12 - . - 19 - . - | . - - - 19 - 19 - . - 12 - 19 - . - | 20 - . - 15 - . - 20 - . - 12 - . - | 22 - . - 14 - . - 22 - . - 10 - . -",
        "12 - 12 - . - 19 - 12 - . - 19 - . - | . - 12 - 12 - . - 19 - . - 12 - . - | 12 - . - 19 - . - 12 - 12 - . - - - | 19 - . - 12 - . - 19 - . - 12 - 12 - | 12 - 12 - . - 19 - 12 - . - 19 - . - | . - 19 - 12 - . - 12 - . - 19 - . - | 20 - . - 20 - 15 - 12 - . - 15 - . - | 22 - . - 19 - 14 - 10 - . - 14 - . -",
        "17 - . - - - - - 24 - . - - - - - | . - - - 17 - . - 24 - . - - - - - | 20 - . - - - - - 27 - . - - - - - | . - - - 22 - . - 29 - . - - - - - | 12 - . - - - - - 19 - . - - - - - | . - - - 12 - . - 19 - . - - - - - | 19 - . - 23 - . - 26 - . - 19 - . - | 12 - - - . - - - 19 - - - . - - -",
      ],
      mx: {"k": 1, "s": 0.7, "h": 0.65, "b": 1.15, "c": 0.48, "l": 0.7},
      sectionMix: {
        i: {"l": 0.7, "c": 0.8},
        a: {"l": 0.85, "c": 0.8},
        b: {"l": 0.9, "c": 0.9},
        c: {"l": 1, "c": 0.8},
        d: {"l": 0.85, "c": 0.9},
        x: {"l": 0.9, "c": 0.85},
        e: {"l": 1, "c": 0.8},
        f: {"l": 1, "c": 0.9},
      },
      sec: {
        i: "k0 s0 h0 b0 c0 l0",
        a: "k0 s0 h0 b0 c0 l0",
        b: "k1 s0 h1 b1 c1 l1",
        c: "k1 s1 h1 b1 c2 l2",
        d: "k2 s2 h2 b2 c1 l3 P1",
        x: "k0 s0 h0 b2 c1 l3 P1",
        e: "k1 s0 h1 b3 c0 l3 P1",
        f: "k3 s1 h1 b3 c2 l2",
      },
      form: "iiaabbccddxxccffee",
    }),
      track('valve-146', 'VALVE 146', '92.7', 'HARD TRANCE', 146, 32),
      track('turbine-146', 'TURBINE 146', '66.4', 'INDUSTRIAL TECHNO', 146, 32),
      track('toundra-146', 'TOUNDRA 146', '97.4', 'NORDIC TRANCE', 146, 44),
    ],
    chapada: [
      // Electro-reggaeton remix of QUINTA FM: original melody over a quicker, denser dembow.
      raceTheme({
        name: "QUINTA 307",
        fq: "99.3",
        genre: "ELECTRO-REGGAETON",
        bpm: 132,
        key: 57,
        scl: "mineur",
        kit: "k808",
        drumset: {"sS": "rim", "sR": 1.16, "hS": "ch", "hR": 1.03, "fill": null},
        game: 0.45,
        vol: 0.66,
        sw: 0.13,
        pump: 0.72,
        drive: 0.06,
        eq: [2, 1200, -1, 2],
        rev: 0.16,
        echo: [3, 0.23],
        lO: -12,
        cO: -12,
        pan: {"b": 0, "c": -0.2, "g": 0.25, "a": 0.25, "l": 0},
        fx: {"b": {"rv": 0, "ec": 0}, "c": {"rv": 0.07, "ec": 0.1}, "l": {"rv": 0.12, "ec": 0.14}},
        brightness: 1.5,
        prog: ["Am Am F F C C G G", "F G Em Am Dm F G Am"],
        k: ["x...x...x...x...|x...x...x..gx...|x...x...x...x...|x...x...x..gx..g", "x...x..xx...x...|x...x...x...x..g|x...x..xx...x...|x...x...x..xx...", "x...x...x...x...|x...x...x...x..g|x...x...x...x...|x...x...x..gx...", "x...x..xx...x...|x...x...x..gx...|x...x..xx...x..g|x...x..xx..xx..."],
        s: ["...x..x....x..x.|...x..x....x..x.|...x..x....x..x.|...x..x...gx..xc", "...x..x....x..xc|...x..x...gx..x.|...x..x....x..xc|...x..x...xx..xc", "...r..x....r..x.|...r..x....r..x.|...r..x....r..x.|...r..x...gr..x."],
        h: ["..o.x.o...o.x.o.|..o...o.x.o...o.|..o.x.o...o.x.o.|..o.x.o...o.xxox", "x.o.x.o.xxoxx.o.|x.oxx.o.x.o.x.o.|x.o.x.o.xxoxx.o.|x.oxx.oxx.o.xxox", "x...x...x...x...|x.x.x...x.x.x...|x...x...x...x...|x.x.x...x.x.x.x."],
        p: ["..v...l...v..h..|..v..h....l...h.", "m.v...l.m.v..h..|m.v..h..m.l...h."],
        b: [
          "bMoog",
          "0 - - . . . 0 - 0 - - . . . 7 -",
          "0 - . 0 . . 12 - 0 - . 7 . . 12 -",
          "0 - - - - - 7 - 0 - - - - - 12 - | 0 - - - . - 0 - 7 - - - 12 - - - | 0 - - - - - 12 - 7 - - - - - 0 - | 0 - - - - - - - 7 - - - 12 - - -",
          "0 - . 12 0 - 7 - 0 - . 12 7 - 12 - | 0 - 7 12 . - 0 - 12 - 7 - . - 0 -",
        ],
        c: [
          "chFrench",
          "..x...x...x..x..|..x..x....x...x.",
          "x.......x.......|..x.......x.....",
          "..x..x..x..x..x.|..x..x....x..x..",
        ],
        l: [
          "steelLd",
          "12 - - - - - 15 - 19 - - - 15 - - - | 19 - - - 22 - 24 - 22 - - - 19 - - - | 20 - - - - - 17 - 12 - - - 8 - - - | 17 - - - 20 - - - 24 - - - 20 - - - | 19 - - - - - 15 - 12 - - - 7 - - - | 15 - - - 19 - - - 22 - - - 19 - - - | 22 - - - - - 19 - 14 - - - 10 - - - | 19 - - - - - - - 14 - - - . - - -",
          "24 - - 19 - - 15 - 12 - - - 15 - 19 - | 27 - - - 24 - - - 22 - - - 19 - - - | 24 - - 20 - - 17 - 12 - - - 17 - 20 - | 27 - - - 24 - - - 20 - - - 17 - - - | 22 - - 19 - - 15 - 12 - - - 15 - 19 - | 24 - - - 22 - - - 19 - - - 15 - - - | 26 - - 22 - - 19 - 14 - - - 17 - 19 - | 22 - - - - - - - 19 - - - . - - -",
          "24 - - - 22 - 19 - . - 17 - 19 - - - | 24 - - - 27 - 26 - 24 - - - . - - - | 24 - - - 22 - 20 - . - 17 - 20 - - - | 27 - - - 24 - - - 20 - - - . - - - | 22 - - - 19 - 15 - . - 14 - 15 - - - | 19 - - - 22 - 24 - 22 - - - . - - - | 26 - - - 22 - 19 - . - 17 - 14 - - - | 17 - - - - - - - . - - - . - - -",
          "24 - - - - - - - 20 - - - 17 - - - | 22 - - - - - 19 - 14 - - - - - - - | 19 - - - - - - - 22 - - - 26 - - - | 24 - - - - - - - 19 - - - 15 - - - | 17 - - - - - 20 - 24 - - - - - - - | 24 - - - - - - - 20 - - - 17 - - - | 26 - - - - - 22 - 19 - - - - - - - | 24 - - - - - - - 19 - - - . - - -",
        ],
        mx: {"k": 1, "b": 1.2, "s": 0.75, "h": 0.58, "p": 0.65, "c": 0.7, "l": 0.85},
        sectionMix: {
          i: {"l": 0.7, "c": 0.8},
          a: {"l": 0.85, "c": 0.8},
          b: {"l": 0.9, "c": 0.9},
          c: {"l": 1, "c": 0.8},
          d: {"l": 0.85, "c": 0.9},
          x: {"l": 0.9, "c": 0.85},
          e: {"l": 1, "c": 0.8},
          f: {"l": 1, "c": 0.9},
        },
        sec: {
          i: "k0 s0 h0 b0 c0 l0 p0",
          a: "k0 s0 h0 b0 c0 l0 p0",
          b: "k1 s0 h1 b1 c1 l1 p1",
          c: "k1 s1 h1 b1 c2 l2 p1",
          d: "k2 s2 h2 b2 c1 l3 P1 p0",
          x: "k0 s0 h0 b2 c1 l3 P1 p0",
          e: "k1 s0 h1 b3 c0 l3 p1 P1",
          f: "k3 s1 h1 b3 c2 l2 p1",
        },
        form: "iiaabbccddxxccffee",
      }),
      track('jaguar-150', 'JAGUAR 150', '101.8', 'DRIFT PHONK', 150, 36),
      track('batuque-135', 'BATUQUE 135', '95.6', 'BRAZILIAN HOUSE', 135, 32),
      track('condor-150', 'CONDOR 150', '101.0', 'PAN FLUTE EUROBEAT', 150, 32),
    ],
    plage: [
      // SWEET RALLY: F sharp minor at 129, a back-and-forth of two chords (F sharp minor, C sharp minor, one per bar), strong swing (0.25 to 0.6),
      // open hi-hat on the offbeat (the loudest), bass circling the fourth, voice moving by steps in the mids
      st({ ref: 'ilysam Mc Ster - SWEET RALLY', destFor: 'plage', name: 'DOUCE 129', cO: -12, gO: -12, drumset: { cS: 'clap2', hS: 'hhcp', hOo: 'hho', hR: 1.05 }, fq: '95.6', vol: 1.5, genre: 'FUNKY HOUSE', bpm: 129, sw: 0.3, hn: [0.49, 0.26, 1, 0.22], scl: 'mineur', key: 54, kit: 'k909', eq: [1, 1500, 2, 3], rev: 0.16, echo: [3, 0.21], pump: 0.45, // two chords answering each other, circling bass, real guitar chops, electric piano on the offbeat, recorded voice without words
      prog: ['F#m C#m F#m C#m', 'F#m C#m F#m C#m'], k: [F4], s: [CP, '....c.......c.c.'], h: [OFF, 'x.o.x.o.x.o.x.oo'],
      b: ['bOff', '. . . . 5 5 0 5 . 5 0 . 0 . . 0', '. . . 7 0 0 0 0 . 7 0 0 . 10 . .'], c: ['gtCocotte', '..x...x...x...x.', 'x.x..x.x..x..x.x'], g: ['rhodesSoft', '...x..x....x..x.'], d: ['warm', 0],
      l: ['voiceOohs', '19 - 17 - 15 - - - 14 - 12 - 14 - - - | 19 - - - 22 - - - 26 - - - 24 - 22 - | 24 - - - 22 - 19 - 22 - - - 19 - 17 - | 19 - - - - - - - 14 - - - . - - -',
        '12 - 14 - 15 - - - 17 - 19 - - - 17 - | 19 - 22 - 26 - - - 22 - 19 - - - - - | 24 - - - 19 - - - 15 - - - 14 - 12 - | 14 - - - 19 - - - 14 - - - . - - -'],
      sec: { i: 'h0 c0 lo', a: 'k0 s0 h0 b0 c0', b: 'k0 s0 h1 b1 c1 g0', c: 'k0 s0 h1 b0 c0 g0 l0 d', x: 'g0 l1 d P1', u: 'k0 h1 b1 c1 roll P1', e: 'k0 s1 h1 b1 c0 g0 l1 P1' }, form: 'iabcbcxcce' }),
      track('mirror-133', 'MIRROR 133', '104.1', 'DISCO HOUSE', 133, 46),
      track('marea-147', 'MAREA 147', '98.1', 'BEACH EURODANCE', 147, 32),
      track('marimba-132', 'MARIMBA 132', '107.9', 'TROPICAL HOUSE', 132, 48),
    ],
    egee: [
      raceTheme({
      name: "MELTEMI 140",
      fq: "91.2",
      genre: "COASTAL RALLY HOUSE",
      bpm: 140,
      key: 50,
      scl: "mineur",
      kit: "k909",
      drumset: {"ke": 53, "kd": 0.19, "kc": 0.3, "sS": "clap2", "sV": 0.65, "hS": "shk", "hA": "hhcp", "fill": null},
      game: 0.45,
      vol: 1.28,
      sw: 0.14,
      pump: 0.65,
      pumpT: 0.12,
      drive: 0,
      eq: [1, 1500, -1, 2],
      rev: 0.18,
      echo: [3, 0.23],
      borrows: "A7",
      cO: -12,
      pan: {"b": 0, "c": -0.2, "g": 0.25, "a": 0.25, "l": 0},
      fx: {"b": {"rv": 0, "ec": 0}, "c": {"rv": 0.07, "ec": 0.1}, "l": {"rv": 0.12, "ec": 0.14}},
      brightness: 1.5,
      prog: ["Dm9 Dm9 BbM7 BbM7 Gm7 Gm7 A7 A7", "BbM7 BbM7 Am7 Am7 Gm7 Gm7 A7 Dm9"],
      k: ["x...x...x...x...|x...x...x..xx...|x...x...x...x...|x...x..xx...x..g", "x...x..xx...x...|x...x...x...x..g|x...x...x..xx...|x...x..xx...x...", "x.......x..x....|x..x....x.......|x.......x..x....|x...x...x..xx...", "x...x...x...x...|x...x..xx...x...|x...x...x...x..g|x...x..xx..xx..."],
      s: ["....c.......c...|....c.......c...|....c.......c...|....c.......c..r", "....c.......c...|....c.......c..c|....c.......c...|....c.....c.c..c", "....r.......r...|....r.......r..g|....r.......r...|....r......gr..."],
      h: ["..o.x.o...o.x.o.|..o...o.x.o...o.|..o.x.o...o.x.o.|..o.x.o...o.xxox", "x.o.x.o.xxoxx.o.|x.oxx.o.x.o.x.o.|x.o.x.o.xxoxx.o.|x.oxx.oxx.o.xxox", "x...x...x...x...|x.x.x...x.x.x...|x...x...x...x...|x.x.x...x.x.x.x."],
      b: [
        "bString",
        "0 - - - . . 7 - 0 - - - . . 12 -",
        "0 - - . . . 0 - . . 7 - . . 0 -",
        "0 - - - - - 7 - 0 - - - - - 12 - | 0 - - - . - 0 - 7 - - - 12 - - - | 0 - - - - - 12 - 7 - - - - - 0 - | 0 - - - - - - - 7 - - - 12 - - -",
        "0 - . 12 0 - 7 - 0 - . 12 7 - 12 - | 0 - 7 12 . - 0 - 12 - 7 - . - 0 -",
      ],
      c: [
        "pianoHouse",
        "..x...x...x..x..|..x..x....x...x.",
        "x.......x.......|..x.......x.....",
        "..x..x..x..x..x.|..x..x....x..x..",
      ],
      l: [
        "leadClean",
        "12 - - - 15 - 19 - 17 - - - 15 - - - | 14 - - - - - 12 - 10 - - - 12 - - - | 17 - - - 20 - 24 - 20 - - - 17 - - - | 15 - - - - - 12 - 8 - - - - - - - | 17 - - - 20 - 22 - 20 - - - 17 - - - | 15 - - - - - 14 - 12 - - - 14 - - - | 19 - - - 23 - 26 - 23 - - - 19 - - - | 23 - - - - - - - 19 - - - . - - -",
        "19 - - 17 - - 15 - 14 - - - 12 - - - | 12 - - - 15 - - - 19 - - - 24 - - - | 20 - - 19 - - 15 - 12 - - - 8 - - - | 12 - - - 17 - - - 20 - - - 24 - - - | 22 - - 20 - - 17 - 14 - - - 12 - - - | 17 - - - 20 - - - 24 - - - 27 - - - | 26 - - 23 - - 19 - 17 - - - 14 - - - | 23 - - - 26 - - - 19 - - - . - - -",
        "19 - - - - - - - 17 - - - 15 - - - | 14 - - - - - - - . - - - 12 - 14 - | 17 - - - - - - - 15 - - - 15 - - - | 10 - - - - - - - . - - - - - - - | 22 - - - - - - - 19 - - - 17 - - - | 15 - - - - - - - . - - - 14 - 15 - | 19 - - - - - - - 14 - - - 11 - - - | 7 - - - - - - - . - - - - - - -",
        "17 - - - - - - - 20 - - - 24 - - - | 20 - - - - - - - 17 - - - 12 - - - | 19 - - - - - 22 - 24 - - - - - - - | 22 - - - - - - - 19 - - - 14 - - - | 17 - - - - - - - 20 - - - 24 - - - | 22 - - - - - - - 20 - - - 17 - - - | 23 - - - - - 26 - 19 - - - - - - - | 24 - - - - - - - 19 - - - . - - -",
      ],
      mx: {"k": 1.05, "b": 1.2, "s": 0.65, "h": 0.6, "c": 0.7, "l": 0.85},
      sectionMix: {
        i: {"l": 0.7, "c": 0.8},
        a: {"l": 0.85, "c": 0.8},
        b: {"l": 0.9, "c": 0.9},
        c: {"l": 1, "c": 0.8},
        d: {"l": 0.85, "c": 0.9},
        x: {"l": 0.9, "c": 0.85},
        e: {"l": 1, "c": 0.8},
        f: {"l": 1, "c": 0.9},
      },
      sec: {
        i: "k0 s0 h0 b0 c0 l0",
        a: "k0 s0 h0 b0 c0 l0",
        b: "k1 s0 h1 b1 c1 l1",
        c: "k1 s1 h1 b1 c2 l2",
        d: "k2 s2 h2 b2 c1 l3 P1",
        x: "k0 s0 h0 b2 c1 l3 P1",
        e: "k1 s0 h1 b3 c0 l3 P1",
        f: "k3 s1 h1 b3 c2 l2",
      },
      form: "iiaabbccddxxeeccff",
    }),
      track('cyclades-130', 'CYCLADES 130', '96.1', 'CLASSIC HOUSE', 130, 48),
      track('bouzouki-140', 'BOUZOUKI 140', '103.3', 'GREEK TRANCE', 140, 36),
      track('mistral-137', 'MISTRAL 137', '102.1', 'GYPSY HOUSE', 137, 36),
    ],
    area51: [
      track('drum-and-bass', 'ZONE 51', '95.1', 'ATMOSPHERIC DNB', 174, 36),
      track('hangar-133', 'HANGAR 133', '97.5', 'ELECTRO HOUSE', 133, 32),
      track('radar-145', 'RADAR 145', '102.6', 'ACID TECHNO', 145, 52),
      track('visiteur-142', 'VISITEUR 142', '93.6', 'ALIEN TRANCE', 142, 48),
    ],
    piliers: [
      track('trance', 'ZENITH 140', '107.4', 'UPLIFTING TRANCE', 140, 36),
      track('summit-142', 'SUMMIT 142', '99.4', 'SUMMIT TRANCE', 142, 32),
      track('dragon-156', 'DRAGON 156', '88.8', 'EUROBEAT', 156, 40),
      track('altitude-173', 'ALTITUDE 173', '94.6', 'MELODIC DNB', 173, 44),
    ],
    volcan: [
      raceTheme({
      name: "BASALTE 142",
      fq: "96.4",
      genre: "SPEED GARAGE",
      bpm: 142,
      key: 52,
      scl: "mineur",
      kit: "brk",
      drumset: {"kf": 190, "ke": 52, "kd": 0.18, "kc": 0.35, "sS": "clap2", "sR": 0.96, "sV": 0.72, "hS": "hhcp", "fill": null, "crunch": 0},
      game: 0.45,
      vol: 1.5,
      sw: 0.22,
      pump: 0.68,
      drive: 0.02,
      eq: [2, 1400, -1, 2],
      rev: 0.18,
      echo: [3, 0.24],
      borrows: "B7",
      cO: -12,
      pan: {"b": 0, "c": -0.2, "g": 0.25, "a": 0.25, "l": 0},
      fx: {"b": {"rv": 0, "ec": 0}, "c": {"rv": 0.07, "ec": 0.1}, "l": {"rv": 0.12, "ec": 0.14}},
      brightness: 1.5,
      prog: ["Em7 Am7 D7 GM7 CM7 Am7 B7 Em7", "CM7 D7 Bm7 Em7 Am7 D7 B7 Em7"],
      k: ["x.....x...x..x..|x..x....x.....x.|x.....x...x..x..|x..x....x..xx...", "x...x..xx...x...|x.....x.x...x..g|x...x..xx...x...|x..x....x..xx...", "x.......x.....x.|x..x....x.......|x.......x.....x.|x..x....x...x...", "x...x..xx...x...|x..x....x...x...|x...x..xx...x...|x..x....x..xx..g"],
      s: ["....c.......c...|....c.......c...|....c.......c...|....c.......c..r", "....c.......c...|....c.......c..c|....c.......c...|....c.....c.c..c", "....r.......r...|....r.......r..g|....r.......r...|....r......gr..."],
      h: ["..o.x.o...o.x.o.|..o...o.x.o...o.|..o.x.o...o.x.o.|..o.x.o...o.xxox", "x.o.x.o.xxoxx.o.|x.oxx.o.x.o.x.o.|x.o.x.o.xxoxx.o.|x.oxx.oxx.o.xxox", "x...x...x...x...|x.x.x...x.x.x...|x...x...x...x...|x.x.x...x.x.x.x."],
      b: [
        "bFrench",
        "0 - - . . . 0 - . . 0 - . . 12 .",
        ". 0 . 0 . . 12 - . 0 . 0 . . 7 -",
        "0 - - - - - 7 - 0 - - - - - 12 - | 0 - - - . - 0 - 7 - - - 12 - - - | 0 - - - - - 12 - 7 - - - - - 0 - | 0 - - - - - - - 7 - - - 12 - - -",
        "0 - . 12 0 - 7 - 0 - . 12 7 - 12 - | 0 - 7 12 . - 0 - 12 - 7 - . - 0 -",
      ],
      c: [
        "pianoHouse",
        "..x...x...x..x..|..x..x....x...x.",
        "x.......x.......|..x.......x.....",
        "..x..x..x..x..x.|..x..x....x..x..",
      ],
      l: [
        "leadRhodes",
        "12 - - - 15 - 19 - 22 - - - 19 - - - | 17 - - - - - 20 - 24 - - - 20 - - - | 22 - - - 19 - 14 - 10 - - - 14 - - - | 15 - - - - - - - 19 - - - 22 - - - | 20 - - - 24 - 27 - 24 - - - 20 - - - | 24 - - - - - 20 - 17 - - - 12 - - - | 23 - - - 19 - 14 - 11 - - - 14 - - - | 24 - - - - - - - 19 - - - . - - -",
        "19 - - 22 - - 24 - - - 22 - 19 - - - | 20 - - - 24 - 29 - 24 - - - 20 - - - | 26 - - 22 - - 19 - - - 14 - 10 - - - | 27 - - - 24 - - - 22 - - - 19 - - - | 27 - - 24 - - 20 - - - 15 - 20 - - - | 29 - - - 24 - - - 20 - - - 17 - - - | 26 - - 23 - - 19 - - - 14 - 11 - - - | 24 - - - - - - - 19 - - - . - - -",
        "24 - - - 27 - 31 - 27 - - - 24 - - - | 29 - - - 24 - 20 - 17 - - - 20 - - - | 26 - - - 22 - 19 - 14 - - - 10 - - - | 27 - - - 31 - - - 34 - - - 31 - - - | 32 - - - 27 - 24 - 20 - - - 15 - - - | 29 - - - 32 - - - 29 - - - 24 - - - | 35 - - - 31 - - - 26 - - - 23 - - - | 31 - - - - - - - 24 - - - . - - -",
        "20 - - - - - - - 24 - - - 27 - - - | 22 - - - - - - - 19 - - - 14 - - - | 22 - - - - - 26 - 19 - - - - - - - | 24 - - - - - - - 19 - - - 15 - - - | 17 - - - - - - - 20 - - - 24 - - - | 26 - - - - - - - 22 - - - 19 - - - | 23 - - - - - 26 - 31 - - - - - - - | 24 - - - - - - - 19 - - - . - - -",
      ],
      mx: {"k": 1.1, "b": 1.3, "s": 0.65, "h": 0.62, "c": 0.8, "l": 0.85},
      sectionMix: {
        i: {"l": 0.7, "c": 0.8},
        a: {"l": 0.85, "c": 0.8},
        b: {"l": 0.9, "c": 0.9},
        c: {"l": 1, "c": 0.8},
        d: {"l": 0.85, "c": 0.9},
        x: {"l": 0.9, "c": 0.85},
        e: {"l": 1, "c": 0.8},
        f: {"l": 1, "c": 0.9},
      },
      sec: {
        i: "k0 s0 h0 b0 c0 l0",
        a: "k0 s0 h0 b0 c0 l0",
        b: "k1 s0 h1 b1 c1 l1",
        c: "k1 s1 h1 b1 c2 l2",
        d: "k2 s2 h2 b2 c1 l3 P1",
        x: "k0 s0 h0 b2 c1 l3 P1",
        e: "k1 s0 h1 b3 c0 l3 P1",
        f: "k3 s1 h1 b3 c2 l2",
      },
      form: "iiaabbccxxddccffee",
    }),
      track('eruption-134', 'ERUPTION 134', '88.6', 'TRIBAL ELECTRO', 134, 48),
      track('caldera-154', 'CALDERA 154', '96.9', 'HARDSTYLE', 154, 44),
      track('lave-169', 'LAVE 169', '95.4', 'TRIBAL DNB', 169, 56),
    ],
    lune: [
      track('synthwave', 'ORBITE 164', '94.1', 'SYNTHWAVE', 164, 36),
      raceTheme({
      name: "SELENE 134",
      fq: "98.2",
      genre: "FRENCH TOUCH",
      bpm: 134,
      key: 47,
      scl: "mineur",
      kit: "disco",
      drumset: {"kd": 0.18, "sS": "clap2", "sV": 0.68, "hS": "shk2", "fill": null, "hum": 0},
      game: 0.4,
      vol: 1.8,
      sw: 0.12,
      pump: 0.52,
      pumpT: 0.14,
      drive: 0,
      eq: [1, 1600, -1, 2],
      rev: 0.19,
      echo: [3, 0.22],
      cO: -12,
      gO: -12,
      aO: -12,
      pan: {"b": 0, "c": -0.2, "g": 0.25, "a": 0.25, "l": 0},
      fx: {"b": {"rv": 0, "ec": 0}, "c": {"rv": 0.07, "ec": 0.1}, "l": {"rv": 0.23, "ec": 0.12}},
      brightness: 1.18,
      prog: ["Bm G Em F#m Bm G Em F#m", "Em7 A7 DM7 Bm7 Em7 A7 DM7 Bm7", "GM7 A7 F#m7 Bm7 GM7 A7 F#m7 Bm7"],
      k: ["x...x...x...x...|x...x...x..xx...|x...x...x...x...|x...x..xx...x..g", "x...x..xx...x...|x...x...x...x..g|x...x...x..xx...|x...x..xx...x...", "x.......x..x....|x..x....x.......|x.......x..x....|x...x...x..xx...", "x...x...x...x...|x...x..xx...x...|x...x...x...x..g|x...x..xx..xx..."],
      s: ["....c.......c...|....c.......c...|....c.......c...|....c.......c..r", "....c.......c...|....c.......c..c|....c.......c...|....c.....c.c..c", "....r.......r...|....r.......r..g|....r.......r...|....r......gr..."],
      h: ["..o.x.o...o.x.o.|..o...o.x.o...o.|..o.x.o...o.x.o.|..o.x.o...o.xxox", "x.o.x.o.xxoxx.o.|x.oxx.o.x.o.x.o.|x.o.x.o.xxoxx.o.|x.oxx.oxx.o.xxox", "x...x...x...x...|x.x.x...x.x.x...|x...x...x...x...|x.x.x...x.x.x.x."],
      b: [
        "bFrench",
        "0 - . 12 . . 7 - 0 - . 10 . . 12 -",
        "0 - . 7 . . 12 - 0 - . 7 . . 12 -",
        "0 - - - - - 7 - 0 - - - - - 12 - | 0 - - - . - 0 - 7 - - - 12 - - - | 0 - - - - - 12 - 7 - - - - - 0 - | 0 - - - - - - - 7 - - - 12 - - -",
        "0 - . 12 0 - 7 - 0 - . 12 7 - 12 - | 0 - 7 12 . - 0 - 12 - 7 - . - 0 -",
      ],
      d: ["chorus", 0],
      c: [
        "chFrench",
        "..x...x...x..x..|..x..x....x...x.",
        "x.......x.......|..x.......x.....",
        "..x..x..x..x..x.|..x..x....x..x..",
      ],
      g: [
        "gtCocotte",
        ".x.x..x..x.x..x.|.x.x..x.x..x..x.",
        "..x...x...x...x.",
      ],
      a: [
        "pulseArp",
        "04024.2040424.20|04021.2040424.20",
        "0.2.1.4.2.1.0.2.",
      ],
      l: [
        "voiceSilk",
        "17 - - - - - - - 20 - - - - - - - | 19 - - - - - - - - - - - 14 - - - | 15 - - - - - - - 19 - - - - - - - | 19 - - - - - - - - - - - 15 - - - | 24 - - - - - - - 20 - - - - - - - | 22 - - - - - - - 19 - - - - - - - | 22 - - - - - - - 19 - - - - - - - | 24 - - - - - - - - - - - . - - -",
        "24 - - - - - 20 - 17 - - - - - - - | 22 - - - - - - - 19 - - - - - - - | 27 - - - - - 26 - 22 - - - - - - - | 24 - - - - - - - 19 - - - - - - - | 29 - - - - - 27 - 24 - - - - - - - | 26 - - - - - - - 22 - - - - - - - | 27 - - - - - - - 22 - - - 19 - - - | 24 - - - - - - - - - - - . - - -",
        "29 - - - - - - - 27 - - - 24 - - - | 26 - - - - - - - 22 - - - 19 - - - | 27 - - - - - - - 26 - - - 22 - - - | 24 - - - - - - - - - - - 19 - - - | 32 - - - - - - - 29 - - - 27 - - - | 31 - - - - - - - 26 - - - 22 - - - | 34 - - - - - - - 31 - - - 27 - - - | 24 - - - - - - - - - - - . - - -",
        "20 - - - - - - - 24 - - - - - - - | 22 - - - - - - - - - - - 19 - - - | 19 - - - - - - - 22 - - - - - - - | 24 - - - - - - - - - - - 19 - - - | 24 - - - - - - - 20 - - - - - - - | 26 - - - - - - - 22 - - - - - - - | 26 - - - - - - - 22 - - - - - - - | 24 - - - - - - - - - - - . - - -",
      ],
      mx: {"k": 1.05, "b": 1.25, "s": 0.65, "h": 0.65, "c": 0.85, "g": 0.55, "a": 1.1, "l": 0.7, "d": 0.55},
      sectionMix: {
        i: {"a": 1.6, "d": 0.8, "c": 0.4},
        a: {"l": 0.85, "c": 0.8},
        b: {"l": 0.9, "c": 0.9},
        c: {"l": 1, "c": 0.8},
        d: {"l": 0.85, "c": 0.9},
        x: {"l": 0.9, "c": 0.85},
        e: {"l": 1, "c": 0.8},
        f: {"l": 1, "c": 0.9},
      },
      sec: {
        i: "k0 s0 h0 b0 c0 a0 d",
        a: "k0 s0 h0 b0 c0 g0 l0 P1",
        b: "k1 s0 h1 b1 c1 g0 l1 P1",
        c: "k1 s1 h1 b1 c2 g0 l2 P1",
        d: "k2 s2 h2 b2 c1 g1 l3 P2",
        x: "k0 s0 h0 b2 c1 g1 l3 P2",
        e: "k1 s0 h1 b3 c0 g0 l1 P1",
        f: "k3 s1 h1 b3 c2 g0 l2 P1",
      },
      form: "iiaabbccddxxeeccff",
    }),
      track('liftoff-147', 'LIFTOFF 147', '107.1', 'SPACE TRANCE', 147, 40),
      track('gravite-140', 'GRAVITE 140', '99.6', 'FLOATING TRANCE', 140, 64),
    ],
    autoroute: [
      // 2000s trance: 909 kick, offbeat bass, open hi-hat, sawtooth theme, chopped pad, rising roll; no continuous clap
      st({ name: 'BAY 138', drumset: { sS: 'clap2', cS: 'clap2', hF: 9000, hO: 0.18 }, fq: '138', vol: 1.47, genre: 'TRANCE', bpm: 138, scl: 'mineur', borrows: 'B', key: 64, kit: 'k909', eq: [-7, 3000, 1, 3], rev: 0.24, echo: [3, 0.27], pump: 0.25, gate: 'x.xx.xx.x.xx.xx.', lO: -12, // theme and arpeggio an octave lower (the theme climbed to E7), highs less pushed; in the style of Wangan Midnight Maximum Tune: offbeat bass, chopped pad, echoing arpeggio, sawtooth anthem
        prog: ['Em C G D Em C Am B', 'C D Em Em'], k: [F4], s: [CP], h: [OFF, 'x.o.x.o.x.o.x.o.'],
        b: ['bOff', '. . 0 - . . 0 - . . 0 - . . 0 -', '. . 0 - . . 0 - . . 0 - . 0 12 -', '. 0 0 0 . 0 0 0 . 0 0 0 . 0 0 0'], d: ['super', 0],
        l: ['ldSaw', '19 - - - - - 22 - 24 - - - 22 - 19 - | 20 - - - - - 24 - 27 - - - 24 - 20 - | 22 - - - - - 26 - 27 - - - 26 - 22 - | 26 - - - - - 29 - 26 - - - 22 - - - | 19 - - - - - 22 - 24 - - - 22 - 19 - | 20 - - - - - 24 - 27 - - - 24 - 20 - | 24 - - - - - 27 - 29 - - - 27 - 24 - | 23 - - - - - 26 - 31 - - - - - - -',
          '20 - - - 24 - - - 27 - - - 24 - - - | 22 - - - 26 - - - 29 - - - 26 - - - | 24 - - - 27 - - - 31 - - - 27 - - - | 36 - - - - - - - 34 - - - 31 - - -'],
        sec: { i: 'd lo', a: 'k0 h0 b0 d gate', b: 'k0 h1 b0 d gate', c: 'k0 h1 b2 l0 d gate', x: 'l1 d P1', u: 'k0 h1 d gate roll P1', e: 'k0 h1 b1 l1 d P1' }, form: 'iabcxucceabc' }),
      track('piston-133', 'PISTON 133', '95.8', 'FRENCH ELECTRO', 133, 41),
      track('sonar-140', 'SONAR 140', '93.7', 'MELODIC TECHNO', 140, 36),
      track('lagune-135', 'LAGUNE 135', '100.4', 'MELODIC TECHNO', 135, 44),
    ],
    rome: [
      track('gladius', 'GLADIVS 136', '92.3', 'WAR-DRUM BEAT', 136, 40),
      track('arena-140', 'ARENA 140', '98.6', 'GLADIATOR ELECTRO', 140, 32),
      track('circus-150', 'CIRCUS 150', '105.7', 'EUROBEAT', 150, 32),
      track('vielle-146', 'VIELLE 146', '103.2', 'FOLK TRANCE', 146, 36),
    ],
    mekong: [
      track('synth-pop', 'PALMIERS 156', '98.1', 'SUNNY SYNTH-POP', 156, 36),
      track('sampan-140', 'SAMPAN 140', '94.7', 'RIVER HOUSE', 140, 34),
      track('rapids-154', 'RAPIDS 154', '101.3', 'HARD DANCE', 154, 32),
      track('jonque-128', 'JONQUE 128', '104.9', 'FLUTE HOUSE', 128, 60),
    ],
    berlin: [
      track('overlord', 'OVERLORD 172', '94.4', 'BRASS DNB', 172, 52),
      track('berlin', 'BERLIN 152', '88.4', 'RAVE TECHNO', 152, 48),
      track('siren-154', 'SIREN 154', '101.9', 'HARD TECHNO', 154, 32),
    ],
    steam: [
      // rally house: four-on-the-floor house kick, bouncing bass, Persian percussion (tambourine), theme on tar or santur, clap; open hi-hat on the offbeat
      st({ name: 'KARAVAN 124', cO: -12, drumset: { sS: 'clap', cS: 'clap', hS: 'tmb', hOo: 'hho' }, fq: '122.0', vol: 1.78, genre: 'RALLY HOUSE', bpm: 124, scl: 'mineur', borrows: 'Bb E', key: 57, kit: 'k909', eq: [-3, 2000, 2, 3], rev: 0.15, echo: [3, 0.24], pump: 0.4, // rally house: four-on-the-floor kick, offbeat bass, stabbed piano, santur, theme on tar over the minor second (B flat) and the major dominant (E)
        prog: ['Am Am Bb Am Am Am F E', 'F G Bb E'], k: [F4], s: [CP], h: [OFF, 'x.o.x.o.x.o.x.o.'],
        b: ['bOff', '. . 0 - . . 0 - . . 0 - . . 0 -', '0 - . 0 . . 0 - . 0 . . 0 - 12 -'], d: ['warm', 0], c: ['pianoAc', 'x..x..x...x..x..'], a: ['santour', '0.1.2.4.2.1.0.1.'],
        l: ['ldTar', '12 - - - 15 - 14 - 12 - - - 7 - - - | 10 - - - 7 - 5 - 7 - - - - - - - | 13 - - - 12 - 10 - 8 - - - 5 - - - | 12 - - - - - - - . - - - - - - - | 19 - - - 17 - 15 - 17 - - - 19 - - - | 22 - - - 19 - 17 - 15 - - - . - - - | 20 - - - 17 - - - 15 - - - 12 - - - | 19 - - - 14 - - - 11 - - - 7 - - -',
          '20 - - - 24 - - - 27 - - - 24 - - - | 22 - - - 26 - - - 29 - - - 26 - - - | 25 - - - 22 - - - 20 - - - 17 - - - | 19 - - - - - - - 23 - - - - - - -'],
        sec: { i: 'h0 a0 lo', a: 'k0 s0 h0 b0 c0', b: 'k0 s0 h0 b1 a0', c: 'k0 s0 b1 l0 d', x: 'a0 l1 d P1', u: 'k0 h0 b0 roll P1', e: 'k0 s0 h0 b1 l1 P1' }, form: 'iabcxuceabcc' }),
      track('rails-146', 'RAILS 146', '98.4', 'RAILROAD TECHNO', 146, 32),
      track('himalaya-157', 'HIMALAYA 157', '103.6', 'EUROBEAT', 157, 40),
    ],
    roomba: [
      // electro-funk: TR-808 (kick, clap, cowbell), funk synth bass, vocoder or talkbox, few keyboards; no continuous hi-hat, no pad
      st({ name: '808 BOULEVARD', drumset: { sS: 'sd', sR: 1.2, hS: 'ch', hR: 1.15, hOo: 'oh' }, fq: '102.9', vol: 0.55, genre: 'ELECTRO-FUNK', bpm: 122, cv: 1.9, scl: 'mineur', key: 62, kit: 'k808', eq: [-2, 2800, 0, 4], rev: 0.05, lO: -12, lV: 2.2, echo: [2, 0.18], pump: 1, sw: 0.06, mx: { h: 0.4, k: 1.25 }, // in the chorus, the bass stays on its verse line, with a round timbre (its melodic line in pulses sounded like a shrill second theme); electro-square theme, simple and clean (neither the talkbox nor the gliding synth worked), in the mids (C4 to A4; higher, it was too shrill), in call and response; hi-hats at -8 dB, rumbling 808 kick, 808 cowbell and swing for the groove; in the style of Egyptian Lover / Zapp: dry, syncopated TR-808, cowbell, sequenced bass, vocoder voice, talkbox
        prog: ['Dm Dm Dm Dm Dm Dm C C', 'Bb Bb C C'], k: ['x..x..x...x.x...', 'x..x..x..xx.x..x', 'x.....x...x.....', 'x..x......x..x..'], s: [CP, '....c..c....c.c.'], h: ['xxXxxxXxxxXxxxox', 'x.x.x.x.x.x.x.o.'], p: ['..c...c...c..c..', 'c..c..c..c..c.c.'],
        b: ['bMoog', '0 - 0 - 12 - 0 - 0 - 0 12 - 0 10 -'], aO: -12, a: ['arpRound', '0.2.1.2.0.2.1.3.', '0120012001200120'],
        l: ['ldElectro', '12 - - 12 - - 15 - - - 12 - - - . - | 10 - - - 12 - - - . - - - . - - - | 12 - - 12 - - 15 - - - 17 - - - . - | 19 - - - 17 - - - 15 - - - . - - - | 12 - - 12 - - 15 - - - 12 - - - . - | 10 - - - 12 - - - 15 - - - 17 - - - | 19 - - - - - 17 - 14 - - - - - - - | 12 - - - 10 - - - . - - - - - - -',
          '15 - - - 17 - - - 15 - - - 12 - - - | 10 - - - - - - - . - - - 8 - 10 - | 12 - - - 14 - - - 17 - - - 14 - - - | 12 - - - - - - - . - - - - - - -'],
        sec: { i: 'k2 h1 a0', a: 'k0 s0 h1 b0 a0', b: 'k3 s0 b0 a0 p0', c: 'k1 s1 h1 b0 l0', x: 'h1 l1 P1', u: 'k0 h0 b0 a1 roll P1', e: 'k1 s1 b0 l1 P1 p1' }, form: 'iabcbxucecbc' }),
      track('chase-140', 'CHASE 140', '97.3', 'CAR CHASE FUNK', 140, 36),
      track('shag-133', 'SHAG 133', '90.7', 'FILTER DISCO', 133, 40),
      track('cosmos-133', 'COSMOS 133', '105.0', 'SPACE DISCO', 133, 48),
    ],
    dante: [
      track('rock', 'MAGMA 150', '99.9', 'STONER ROCK', 150, 40),
      track('inferno-153', 'INFERNO 153', '66.6', 'INFERNAL SYMPHONY', 153, 40),
      track('abyss-158', 'ABYSS 158', '91.3', 'HORROR SYNTH', 158, 32),
      track('styx-150', 'STYX 150', '95.5', 'GUITAR SYNTHWAVE', 150, 56),
    ],
    london: [
      // cold wave: dry drum machine, pick-played eighth-note bass up front, muted arpeggio, theme on the electric piano; no pad, nothing held behind, no clap, discreet hi-hat. The theme stays in the octave of a low voice (A3 to A4) and nothing doubles it above:
      // one sighing motif (a long note, a small fall, a step back up) carried from chord to chord, then a repeated-note answer
      st({ name: 'RADIO VERGLAS', mx: { s: 0.7, h: 0.7, a: 0.8 }, pan: { l: 0 }, lV: 0.11, aO: -12, toneFlt: { a: -0.25 }, drumset: { sS: 'sn3', sR: 0.95, hF: 7000 }, fq: '88.1', vol: 1.8, genre: 'COLD WAVE', bpm: 132, scl: 'mineur', key: 57, kit: 'lin', eq: [-2, 700, 1, 0], rev: 0.1, echo: [3, 0.15], pump: 0.9,
        prog: ['Am F C Em Am F Dm Em', 'F G Am Am'], k: ['x.....x.x.....x.', 'x...x...x...x...'], s: [SN, '....x.......x.xx'], h: ['x.x.x.x.x.x.x.x.'],
        b: ['bPick', '0 - 0 - 0 - 0 - 0 - 0 - 7 - 0 -', '0 0 0 0 0 0 0 0 0 0 0 0 7 7 12 12'], a: ['pluck', '0.2.4.2.1.2.4.2.'],
        l: ['rhodesSoft', '7 - - - - - 3 - 5 - - - 7 - - - | 5 - - - - - 3 - 0 - - - . - - - | 7 - - - - - 3 - 5 - - - 10 - - - | 7 - - - - - 5 - 2 - - - . - - - | 7 - - - - - 3 - 5 - - - 12 - - - | 12 - - - - - 10 - 8 - - - 3 - - - | 5 - - - - - 8 - 7 - - - 5 - - - | 7 - - - - - - - . - - - . - - -',
          '3 - - 3 3 - 5 - 3 - - - 0 - - - | 2 - - 2 2 - 5 - 7 - - - 5 - - - | 7 - - 7 7 - 5 - 3 - - - 0 - - - | 0 - - - - - - - . - - - . - - -'],
        sec: { i: 'b0 a0 lo', a: 'k0 s0 h0 b0 a0', b: 'k0 s0 h0 b0', c: 'k1 s0 h0 b1 l0', x: 'b0 a0 l1 P1', u: 'k1 h0 b1 roll P1', e: 'k1 s1 h0 b1 l1 P1' }, form: 'iabcxuceabcc' }),
      track('smoke-137', 'SMOKE 137', '89.5', 'STEAM BIG BEAT', 137, 40),
      track('fog-170', 'FOG 170', '102.7', 'GOTHIC JUNGLE', 170, 52),
      track('vesper-146', 'VESPER 146', '92.5', 'PIANO BREAKS', 146, 40),
    ],
    extravaganza: [
      track('bandoneon-140', 'BANDONEON 140', '98.3', 'TANGO TRANCE', 140, 44),
      track('champagne-128', 'CHAMPAGNE 128', '104.3', 'ART DECO HOUSE', 128, 40),
      track('diamant-152', 'DIAMANT 152', '106.4', 'VIOLIN EUROBEAT', 152, 44),
      track('masque-140', 'MASQUE 140', '90.8', 'BAROQUE TRANCE', 140, 68),
      track('rooftop-134', 'ROOFTOP 134', '96.3', 'ELECTRO TANGO', 134, 48),
    ],
    extinction: [
      track('troupeau-145', 'TROUPEAU 145', '100.1', 'STAMPEDE PSYTRANCE', 145, 32),
      track('aube-137', 'AUBE 137', '94.5', 'PAN FLUTE HOUSE', 137, 32),
      track('poussiere-142', 'POUSSIERE 142', '100.3', 'DIDGERIDOO TRANCE', 142, 68),
      track('predateur-133', 'PREDATEUR 133', '105.6', 'MELODIC PHONK', 133, 40),
      track('cendres-145', 'CENDRES 145', '90.1', 'GUITAR PSYTRANCE', 145, 40),
    ],
    orbital: [
      track('theremin-140', 'THEREMIN 140', '87.7', 'THEREMIN TRANCE', 140, 64),
      track('plafond-128', 'PLAFOND 128', '92.6', 'FUTURE HOUSE', 128, 40),
      track('nef-133', 'NEF 133', '98.8', 'COSMIC ORGAN HOUSE', 133, 48),
      track('perigee-146', 'PERIGEE 146', '104.2', 'RAVE BREAKS', 146, 48),
      track('talkbox-137', 'TALKBOX 137', '88.7', 'ROBOT ELECTRO', 137, 32),
    ],
    whiteout: [
      track('yodel-156', 'YODEL 156', '101.1', 'YODEL EURODANCE', 156, 72),
      track('big-air-170', 'BIG AIR 170', '106.5', 'SUNNY DNB', 170, 48),
      track('alphorn-140', 'ALPHORN 140', '90.9', 'ALPINE TRANCE', 140, 60),
      track('freeride-170', 'FREERIDE 170', '96.4', 'SKATE PUNK', 170, 48),
      track('slalom-150', 'SLALOM 150', '102.2', 'EUROBEAT', 150, 48),
    ],
    speedland: [
      track('rouleau-154', 'ROULEAU 154', '98.5', 'SURF ELECTRO', 154, 64),
      track('violons-134', 'VIOLONS 134', '104.0', 'STRING DISCO', 134, 52),
      track('clavinet-135', 'CLAVINET 135', '88.5', 'ELECTRO FUNK', 135, 48),
      track('looping-146', 'LOOPING 146', '93.5', 'GUITAR TRANCE', 146, 40),
      track('manege-160', 'MANEGE 160', '99.5', 'EUROBEAT', 160, 48),
    ],
  };
  for (const o of Object.values(RADIO).flat()) if (o.form) Object.assign(o, { file: o.name.normalize('NFD').replace(/[^\w ]/g, '').trim().toLowerCase().replace(/ +/g, '-'), bars: o.form.length * 4 });

  // Music editor (editor.html): its settings, by station name, are saved in localStorage "vpr.music" and applied on top
  // the values written here (fields MUS.keyNames, in their already-read form: patterns split into measures, chords by name). No effect under node.
  G.MUS = { tune, st, SCL, QUAL, R, RADIO, keyNames: ['vol', 'bpm', 'sw', 'pump', 'rev', 'echo', 'eq', 'drive', 'cv', 'lV', 'lO', 'kit', 'mx', 'chordSeq', 'k', 's', 'h', 'p', 'b', 'd', 'c', 'g', 'a', 'l', 'sec', 'form', 'pan', 'toneFlt', 'fx', 'bO', 'cO', 'gO', 'aO', 'drumset', 'hn', 'game', 'sectionMix', 'brightness'] };
  G.MUS.originName = {}; for (const id in RADIO) for (const o of RADIO[id]) G.MUS.originName[o.name] = JSON.stringify(G.MUS.keyNames.map(k => o[k])); // repo values, to compare before / after in the editor
  try { const s = JSON.parse(localStorage.getItem('vpr.musique')) || {}; for (const id in RADIO) for (const o of RADIO[id]) if (s[o.name]) { Object.assign(o, s[o.name]); tune(o); } } catch (e) { }

  G.MAPS = [
    { id: 'ville', label: 'VILLE À PLEIN RÉGIME', camH: 3.8, W: 9, dial: [160, 272], grip: 44, sc: 0.85, tun: [6, 12], hotList: [6, 12], sect: [6, 12], amb: [[2, 5], [13, 15]], racingLine: [7, 9], // rain and murmur: the big curve before the tunnel, and the exit
      pts: [[0, 0, 0], [220, 0, 0], [420, 10, 4], [560, 90, 10], [600, 240, 12], [520, 370, 6], [360, 400, -2], [230, 340, -10], [110, 400, -14], [0, 520, -14], [-150, 560, -10], [-300, 500, -4], [-360, 360, 2], [-300, 240, 8], [-380, 120, 6], [-345, 25, 2], [-180, 0, 0]],
      // Nismo Skyline GT-R Z-tune (R34, 6-cylinder inline twin-turbo "Z2" of 2.8 L, Getrag 6-speed gearbox): manufacturer data
      car: { label: 'RAIJIN GT-Z', hull: [2.4, 1, 0.2], ratios: [3.827, 2.360, 1.685, 1.312, 1.000, 0.793], final: 3.545, // gear ratios
        wheel: 0.326, mass: 1675, eff: 0.85, // rayon de roue (m) ; 1600 kg + pilote ; ~15 % de pertes de transmission (4 roues motrices)
        idle: 950, red: 8000, cd: 0.34, area: 2.1, // idle, redline (rpm); aerodynamics
        tq: [0, 200, 330, 450, 520, 540, 535, 505, 420], // torque (N·m) every 1000 rpm: 540 N·m at 5200, 500 hp at 6800 (estimated curve shape)
        up: 7500, down: 6200, trac: 11, rwd: 0, sound: 1, engine: 'l6', turbo: 1, // 4WD: ~1.1 g of grip, no oversteer on throttle
        look: { type: 'gtr', col: 0xff2030, l: 1, w: 1, h: 1, nose: 0.62, cab: [-0.5, 2.1, 0.5], tailFin: 1, neon: 0x00f0ff } },
      radio: RADIO.ville,
      th: { small: [['binbags'], ['neonboard'], ['bottles'], ['crates'], ['stool'], ['cone']], scenery: 'ville', fog: 0x1f0a36, fogD: [60, 800], isFar: 2400, sky: [[0, '#03020a'], [0.36, '#120a2e'], [0.47, '#5a1058'], [0.5, '#1f0a36'], [1, '#1f0a36']], stars: 140,
        orb: { dir: [0.45, 0.8, 0.4], col: '#d8e8ff', shadows: '#a8b8e0', imgSize: 170 }, hemi: [0x5a6cff, 0xff2a6a, 0.55], sun: [0x8fb0ff, 0.35], headlights: 2.6, bloom: 0.13, scan: 0.12,
        rainFx: 1, storm: 1, alarm: 1, chev: 1, bevel: 1, piers: -61, tubes: 1, reflections: '#004a54', ads: 1, wallH: 1.4,
        road: ['#2c2c3a', '#383848', '#fcee0a', '#d8d8e0', '#fcee0a', '#08080c', true], intoWall: ['#12121a', '#00f0ff', '#fcee0a', '#0a0a10'], startLine: [0xfcee0a, 0x00f0ff, '#fcee0a'],
        tun: { tex: ['tunnelWallVille', 'tunnelVaultVille'], ground: ['#101018', '#1a1a24', '#00f0ff', '#fcee0a', '#00f0ff', '#08080c'], wallMeshes: ['#ff003c', '#fcee0a'], wallFace: ['#140406', '#3a0a10', '#5a1018', '#080203'], ceiling: ['#0c0304', '#ff5a6a', '#ffd84a', '#3a0a10'],
          fog: 0x2a0308, portal: 0xfcee0a, neons: [0xfcee0a, 0xff003c], reflections: ['#5a0016', '#4a4404'], hull: 80, shard: 1.5 }, // shard : the exposed tunnel ×1.5 (too dark in testing) ; // dark neutral roadway, cyan edges, dimmed reflections: the road stands out from the red walls (it blended into them)
        hud: { y: '#fcee0a', c: '#00f0ff', r: '#ff003c', backdrop: 'rgba(8,8,12,.82)', style: 'cyber', split: 1, jp: 'ラップ', over: ['夜間タイムアタック', 'CONTRE-LA-MONTRE NOCTURNE'], heading: ['VILLE À', 'PLEIN RÉGIME'] } } },

    // Touge: downhill start, 13% climb (fast S, right hairpin, left in two steps, offset crest), crossroads plateau (convenience store and gas station), then four stacked hairpins at 10%. Real-road grip (2 g with race tyres).
    // Width: 16 m, 21 m in the hairpins (24 m radius): the dial reads 48 at 95 km/h true, where full lock turns in 22 m (tests/test-hairpins.js). The scenery lays the roadway and the guardrail at that width (wallH: 0); no cones in the hairpins, the engine sets them at W
    { id: 'touge', label: 'KARASU-TOGE', W: 8, wide: [[16, 20, 10.5], [22, 26, 10.5], [28, 32, 10.5], [34, 38, 10.5]], dial: [120, 239], grip: 21, sc: 1, tun: null,
      // earth on one side at a time, the side with only forest, rock or tea; its blends stay out of the avenue, the bridge, the parked cars, the temple, the hairpins, the tea house and the convenience store
      shoulder: [[[3.35, 5, 4, 0], [5.5, 6.5, 0, 4], [7, 8.4, 4, 0], [10.23, 10.7, 4, 0], [11, 15.2, 0, 4], [38.75, 41, 6, 0], [43.6, 45, 0, 6], [45, 45.8, 4, 0], [46, 47.4, 0, 4]]],
      hotList: [10, 40], sect: [10, 40], amb: [[3, 13], [41, 45]], lookAhead: 1, // forest: the whole climb up to the summit crossroads, and the foot of the hairpins; the music breaks loose at the crest (pt 10), not before: the climb keeps its crickets
      pts: [[0, 0, 20], [150, 0, 14], [300, -40, 10], [450, -10, 20], [610, -62, 35], [750, -50, 49], [832, -8, 56], [826, 72, 63], [712, 96, 73], [646, 162, 84], [674, 330, 106], [720, 580, 135], [640, 610, 135], [582, 578, 133], [558, 521, 130], [556, 430, 121], [556, 351, 112], [549, 334, 111], [532, 327, 110], [515, 334, 109], [508, 351, 108], [508, 430, 99], [508, 534, 90], [501, 551, 89], [484, 558, 88], [467, 551, 87], [460, 534, 86], [460, 430, 77], [460, 371, 68], [453, 354, 67], [436, 347, 66], [419, 354, 65], [412, 371, 64], [412, 430, 55], [412, 509, 46], [405, 526, 45], [388, 533, 44], [371, 526, 43], [364, 509, 42], [364, 430, 33], [357, 350, 26], [326, 285, 22], [250, 250, 18], [150, 275, 16], [50, 300, 22], [-60, 260, 19], [-150, 180, 18], [-200, 80, 18], [-140, 5, 19]],
      // Mazda RX-7 Spirit R Type A (FD3S, 2002): twin-turbo 13B-REW twin-rotor, 280 hp at 6500 rpm, 314 N·m at 5000, 1270 kg, rear-wheel drive (gear ratios to check on spec sheet)
      car: car({ label: 'TENGU R7 SPIRIT', ratios: [3.483, 2.015, 1.391, 1.000, 0.719], final: 4.1, wheel: 0.318, mass: 1345, idle: 900, red: 8000, cd: 0.31, area: 1.8,
        tq: [0, 150, 220, 270, 300, 314, 308, 290, 240], lock: 1.3, sound: 1.5, engine: 'rot', turbo: 1, look: { type: 'fd', col: 0xf4f0e0, l: 0.95, w: 0.96, h: 0.9, nose: 0.72, cab: [-0.35, 1.9, 0.48], tailFin: 1 } }),
      radio: RADIO.touge,
      th: { small: [['stoneLantern'], ['crate'], ['logs'], ['cone'], ['sacks'], ['bamboo']], scenery: 'touge', bevel: 1, shoulder: ['shoulder', '#8a7250', '#6c573a', '#a68c62', '#3e3528'], roadTex: 'roadwayFine', fog: 0x0b1614, fogD: [45, 560], isFar: 3000, sky: [[0, '#02040a'], [0.4, '#0a1420'], [0.49, '#1a2a30'], [0.5, '#0b1614'], [1, '#0b1614']], stars: 240,
        orb: { dir: [-0.3, 0.75, 0.5], col: '#f4f8ff', shadows: '#c8d0e0', imgSize: 230 }, hemi: [0x7a96c0, 0x2a4038, 0.72], sun: [0xbfd0ff, 0.55], headlights: 3.2, bloom: 0.1, scan: 0.1,
        chev: 1, wallH: 0, withoutObjects: [[980, 1400]], road: ['#26282c', '#34363c', '#e8e6da', '#ff8c1a', '#26282c', '#26282c', false], intoWall: ['#34363a', '#e8e6da', '#a8a69c', '#101214'], startLine: [0xff8c1a, 0xe8e6da, '#e8e6da'],
        hud: { y: '#f4f0e0', c: '#ff8c1a', r: '#ff2a3a', backdrop: 'rgba(6,12,10,.84)', edge: { top: 'pines', bottom: 'rail' }, gauge: 'crow', split: 0, jp: 'ラップ', over: ['烏峠ダウンヒル', 'DESCENTE DE NUIT'], heading: ['KARASU', 'TOGE'] } } },

    // Wangan: straight from the marina at water level, big corner climbing to the cable-stayed bridge, hairpin around the lighthouse at the island's tip, run between the containers, submerged tunnel under the channel, back to ground level through the city. Traffic to pass.
    { id: 'wangan', label: 'WAN-9', W: 8, dial: [220, 281], grip: 24, sc: 1, tun: [30, 35], hotList: [19, 29], sect: [8, 29], amb: [[8, 19]], lookAhead: 1, traffic: 14, jam: [5, 8, 0.3], truck: { from: 110, ramp: 2 }, // port and ship horn: from the end of the bridge to the first containers (lighthouse hairpin included)
      pts: [[0, 0, 1], [400, 0, 1], [800, 0, 1], [1080, 20, 3], [1270, 90, 10], [1380, 200, 20], [1410, 320, 30], [1405, 440, 26], [1395, 550, 18], [1410, 650, 9], [1450, 750, 3], [1530, 840, 1], [1600, 920, 1], [1625, 1000, 1], [1570, 1025, 1], [1510, 985, 1], [1420, 900, 2], [1260, 800, 2], [1100, 750, 2], [940, 700, 2], [800, 760, 2], [660, 700, 2], [520, 790, 2], [400, 700, 2], [250, 745, 2], [100, 735, 2], [-60, 790, 2], [-220, 760, 2], [-400, 800, 2], [-540, 760, 0], [-610, 660, -5], [-620, 540, -13], [-620, 400, -15], [-610, 250, -15], [-620, 110, -14], [-620, -20, -9], [-600, -130, 0], [-520, -230, 1], [-380, -250, 2], [-240, -180, 2], [-150, -60, 1]],
      // Toyota Supra RZ (JZA80, 1997): 6-cylinder twin-turbo 2JZ-GTE, export spec 320 hp, 427 N·m at 4000 rpm, 1510 kg, Getrag V160 (gear ratios to check on spec sheet)
      car: car({ label: 'KAIRYU RZ', ratios: [3.827, 2.360, 1.685, 1.312, 1.000, 0.793], final: 3.266, wheel: 0.318, mass: 1585, idle: 800, red: 6800, cd: 0.32, area: 1.95,
        tq: [0, 180, 300, 400, 427, 420, 400, 340, 260], sound: 0.95, engine: 'l6b', turbo: 1, look: { type: 'a80', col: 0x4a4e5c, l: 1.02, w: 1, h: 0.96, nose: 0.66, cab: [-0.45, 2.1, 0.5], tailFin: 2 } }),
      radio: RADIO.wangan,
      th: { small: [['pallets'], ['drum'], ['reel'], ['gas'], ['block'], ['cone']], scenery: 'wangan', bevel: 1, wall: ['parapetWangan'], rainFx: [[9, 31, 3]], fog: 0x0c1424, fogD: [90, 1300], isFar: 3000, sky: [[0, '#02030a'], [0.38, '#0a1024'], [0.47, '#4a2c18'], [0.5, '#0c1424'], [1, '#0c1424']], stars: 40,
        orb: { dir: [0.5, 0.7, -0.4], col: '#e8e0d0', shadows: '#b8b0a0', imgSize: 120 }, hemi: [0x4a5a8a, 0xff9a2e, 0.55], sun: [0x8fa0d0, 0.25], headlights: 2.4, bloom: 0.1, scan: 0.1,
        chev: 1, piers: -14, wallH: 0.8, road: ['#24262e', '#30323c', '#f4f1e0', '#f4f1e0', '#24262e', '#24262e', false], intoWall: ['#3a3e46', '#c9ced6', '#ff9a2e', '#16181e'], startLine: [0x1f8f5a, 0xc9ced6, '#f4f1e0'],
        tun: { tex: ['paroiWangan', 'plafondWangan'], without: ['gates'], ground: ['#3e3426', '#524432', '#f4f1e0', '#f4f1e0', '#3e3426', '#3e3426'], wallMeshes: ['#ffc878', '#ffc878'], wallFace: ['#6a5434', '#a8844a', '#c8a464', '#2a2010'], ceiling: ['#3a2e1c', '#ffc878', '#ffc878', '#5a4a34'], // brightened after testing: the walls could not be seen
          fog: 0x5a3c18, portal: 0x1f8f5a, neons: [0xffb050, 0xffb050], hull: 80 },
        hud: { y: '#ffffff', c: '#ffb85a', r: '#ff2a3a', backdrop: 'rgba(10,84,52,.92)', edge: { top: 'truss', frame: '#ffffff' }, gauge: 'wheel', split: 0, jp: '周回', over: ['湾岸九号線', 'LIGNE DE BAIE'], heading: ['WAN-9', 'BAYSHORE'] } } },

    // Paris at dawn: street circuit, re-accelerations between corners, cobblestones.
    { id: 'paris', label: 'PREMIER MÉTRO', rivals: ['LUCIE', 'MARC', 'INES'], W: 7, dial: [110, 257], wide: [[3, 7, 36], [7, 8, 11]], surf: { wide: 'cobbles' }, lorry: [31, -50], traffic: 2, jam: [27, 30, 0.25], truck: { lanes: [2.6], half: 4.5, nose: 4.6, from: 1773 }, place: { c: [450, 0], r: 121, a: 2.39, piers: [[-14.9, -7.6, 8, 3.8], [14.9, -7.6, 8, 3.8], [-14.9, 7.6, 8, 3.8], [14.9, 7.6, 8, 3.8]], island: [48, 14] }, grip: 19, sc: 1, tun: [27, 30], hotList: [13, 22], amb: [[3, 7], [23, 26]], sect: [12, 25], lookAhead: 1,
      pts: [[0, 0, 0], [200, 0, 0], [330, 15, 0], [420, 80, 0], [480, 80, 0], [524, 42, 0], [534, -15, 0], [505, -65, 0], [430, -160, 0], [420, -300, 2], [450, -390, 4], [540, -420, 6], [700, -420, 8], [810, -435, 12], [880, -480, 19], [860, -545, 26], [800, -590, 31], [830, -660, 37], [930, -670, 42], [1020, -630, 44], [1070, -540, 38], [1040, -410, 26], [1085, -280, 14], [1060, -150, 4], [1100, 0, 0], [1090, 140, -2], [1010, 225, -4], [800, 240, -6], [600, 250, -12], [400, 264, -12], [200, 234, -6], [0, 240, -3], [-150, 225, 0], [-235, 150, 0], [-235, 60, 0], [-150, 0, 0]],
      // Renault 5 Maxi Turbo (1985, Group B): 4-cylinder 1.5 L turbo, 350 hp, 905 kg, mid-engine, rear-wheel drive (gear ratios estimated)
      car: car({ label: 'LUTECE 5 TURBO MAXI', ratios: [3.36, 2.06, 1.38, 1.06, 0.82], final: 3.89, wheel: 0.29, mass: 980, idle: 1000, red: 7500, cd: 0.40, area: 1.9,
        tq: [0, 120, 220, 330, 400, 420, 400, 370, 300], sound: 1.25, engine: 'l4', turbo: 1, look: { type: 'r5', col: 0xf2c400, l: 0.8, w: 0.98, h: 1.12, nose: 0.3, cab: [-0.25, 2.3, 0.62], tailFin: 0 } }),
      radio: RADIO.paris,
      th: { small: [['papers'], ['chairRed'], ['table'], ['planter'], ['boardCafe'], ['crate']], scenery: 'paris', bevel: 1, shadows: { soft: 1 }, fog: 0xf0b89a, fogD: [140, 1500], sky: [[0, '#2b3a67'], [0.26, '#2b3a67'], [0.27, '#5a6a9a'], [0.38, '#5a6a9a'], [0.39, '#c08a9a'], [0.45, '#c08a9a'], [0.46, '#f0b89a'], [1, '#f0b89a']], stars: 0,
        orb: { dir: [0.8, 0.14, 0.3], col: '#fff0c0', shadows: '#fff0c0', imgSize: 260 }, hemi: [0xa8b8e8, 0xd9c9a8, 0.95], sun: [0xffc890, 0.75], headlights: 0.5, bloom: 0.03, scan: 0.05, exhaust: 0, // exhaust : no hot exhaust air on screen (at the rev limiter the image rippled nonstop)
        streets: [[0, 'boulevard'], [3, 'place'], [8, 'avenue'], [11, 'street'], [13, 'alley'], [19, 'street'], [24, 'avenue'], [26, 'riverbank'], [32, 'quay'], [33, 'boulevard']],
        wallH: 0, road: ['#4a4a52', '#56565e', '#e8e4d8', '#e8e4d8', '#8a8478', '#8a8478', false], intoWall: ['#8a8478', '#b0a898', '#8a8478', '#6a665e'], startLine: [0x1d2f6f, 0x2a7a4a, '#f4f0e0'],
        tun: { tex: ['wallFaceParis', 'ceilingParis'], vault: 2.2, without: ['gates'], ground: ['#3a3a40', '#46464c', '#e8e4d8', '#e8e4d8', '#3a3a40', '#3a3a40'], wallMeshes: ['#dfeeff', '#dfeeff'], wallFace: ['#b8b4a8', '#d8d4c8', '#8a867a', '#5a564e'], ceiling: ['#3a3830', '#ffe9a0', '#ffe9a0', '#5a564e'], tiles: 1,
          fog: 0x40382a, portal: 0x5d6b82, neons: [0xdfeeff, 0xdfeeff], hull: 14 }, // cold white neon, tiled walls
        hud: { y: '#ffffff', c: '#ffd05a', r: '#ff6a5a', backdrop: 'rgba(24,44,110,.92)', style: 'plate', gauge: 'canopy', split: 0, jp: null, over: [null, 'PARIS · 5 H 30'], heading: ['PREMIER', 'MÉTRO'] } } },

    // Canal 6: big American-style oval to the west, the track winds along the canal bed between two rings of full grandstands. Wide, the drift map.
    // Outbound (pts 1-6) and return (pts 13-18) no longer mirror each other: outbound, a deeper drift at pts 3-4, whose widened line is canal mud (it costs time: the asphalt pays);
    // on the return, an asymmetric slalom and the lock (pt 16, at the inflection point): its ramp ends cleanly, small jump. Old layout: 62.3 s a lap, the BOTS rubbed in a pack through the regular slalom.
    { id: 'canal', label: 'CANAL 6', rivals: ['DRE', 'ROSA', 'CAL'], med: [1.06, 0.98, 0.9], W: 14, dial: [150, 288], grip: 15, sc: 1, tun: null, hotList: [1, 8], amb: [[12, 18]], sect: [7, 20], lookAhead: 1,
      wide: [[3, 4, 20]], surf: { wide: 'terre' }, oil: [[300, -4.5, 8, 2.6], [570, 0.5, 9, 2.4], [780, -6.5, 7, 3], [930, -2.5, 10, 2.8], [1090, 6.5, 7, 2.6], [1400, -5, 8, 3], [1530, -1.5, 9, 2.4], [1790, 1.5, 9, 2.8], [2190, -1, 8, 2.4], [2460, 6.8, 9, 2.8], [2770, 0.5, 9, 2.6], [2960, 0, 10, 2.6], [3400, 0, 8, 2.6], [3690, -1, 9, 2.6], [4020, -5.5, 8, 3], [4490, -4, 9, 2.8]], jumps: [[16, 40, 1]], // mud beyond the asphalt between pts 3 and 4 (scenery-canal.js draws it); the lock ramp
      pts: [[0, 0, -8], [250, -80, -8], [500, 90, -8], [750, -110, -8], [1000, 60, -8], [1250, -80, -8], [1500, 60, -8], [1720, 40, -8], [1825, 123, -5], [1828, 168, -3], [1803, 206, -1], [1760, 220, 2], [1500, 230, 4], [1300, 290, 4], [1100, 220, 4], [900, 320, 4], [815, 270, 4], [720, 200, 4], [500, 290, 4], [300, 220, 4], [50, 240, 4], [-170, 230, 2], [-256, 156, -1], [-270, 110, -3], [-256, 64, -5], [-170, -10, -8]],
      // Dodge Viper GTS (1996): 8.0 L V10, 450 hp at 5200 rpm, 664 N·m at 3700, 1535 kg, rear-wheel drive, T56 gearbox (gear ratios to check on spec sheet)
      car: car({ label: 'SIDEWINDER GTS', ratios: [2.66, 1.78, 1.30, 1.00, 0.74, 0.50], final: 3.07, wheel: 0.333, mass: 1610, idle: 800, red: 6000, cd: 0.35, area: 1.9,
        tq: [0, 420, 560, 640, 664, 625, 540, 400, 0], sound: 0.8, engine: 'v10', look: { type: 'gts', col: 0x1848c8, l: 1.03, w: 1.05, h: 0.88, nose: 0.7, cab: [-0.95, 1.7, 0.46], tailFin: 0, stripes: 0xf4f0e0 } }),
      radio: RADIO.canal,
      th: { small: [['tyres'], ['hay'], ['coolerRed'], ['drumRed'], ['block'], ['crates']], scenery: 'canal', fog: 0xe89060, fogD: [160, 1700], isFar: 3000, sky: [[0, '#3d2a5c'], [0.24, '#3d2a5c'], [0.25, '#5a3468'], [0.3, '#5a3468'], [0.31, '#7a4078'], [0.35, '#7a4078'], [0.36, '#aa4a62'], [0.39, '#aa4a62'], [0.4, '#d85a50'], [0.43, '#d85a50'], [0.44, '#f07a4c'], [0.462, '#f07a4c'], [0.47, '#ff9a4a'], [0.49, '#ff9a4a'], [0.5, '#e89060'], [1, '#e89060']], stars: 0,
        orb: { dir: [-0.85, 0.11, 0.35], col: '#fff4c0', shadows: '#fff4c0', imgSize: 340 }, hemi: [0xb898c8, 0xb8ad9a, 0.85], sun: [0xffa860, 0.9], headlights: 0.4, bloom: 0.03, scan: 0.05,
        bevel: 1, shadows: { soft: 1 }, wall: ['murCanal'], wallH: 1.3, roadTex: 'roadwayFine', road: ['#4c4a50', '#58565c', '#f4f0e0', '#2aa39a', '#e83f8c', '#f4f0e0', false], intoWall: ['#f4f0e0', '#e83f8c', '#1848c8', '#e4ddd0'], startLine: [0xff7a3d, 0x3d2a5c, '#f4f0e0'],
        hud: { y: '#ffc04a', c: '#ff7a3d', r: '#e83f8c', backdrop: 'rgba(40,24,56,.9)', edge: { bottom: 'kerb' }, gauge: 'palms', split: 0, jp: null, over: [null, 'SPEEDWAY · HEURE DORÉE'], heading: ['CANAL', 'SIX'] } } },

    // Grand Vacarme: a covered arena, packed to the rafters. Three staggered straights under the frame: the start-line table jump, the hairpin exit mound,
    // and on the back straight the jump over the pit (too slow and you drop in, leaving by its ramp), then the big bump before the west corner.
    // The whole lap is played under braking: the first U-turn, flat, is two tight corners against the tyre wall; an S chicane in the middle;
    // the flat hairpin of 20 m radius; the second U-turn, tight, is banked (an 8 m tube that climbs fast); only the big west corner, raised on a 4 m embankment, is taken with the backdrop.
    { id: 'stade', label: 'GRAND VACARME', rivals: ['NOUR', 'ENZO', 'JADE'], med: [1.08, 1, 0.94], W: 9, dial: [110, 245], grip: 20, sc: 1, tun: null, hotList: [23, 29], amb: [[0, 4], [23, 29]], sect: [9, 23], lookAhead: 1,
      // starting and back straights widened; in the centre, the open area: you can drive anywhere on it, and cut the hairpin through the fire arch (then skipping the exit mound)
      // the area opens onto the chicane exit (from where you head for the arch) and onto the back straight; hairpin lined with 1.5 m of drivable dirt on each side (exits used to go wide into the wall; not at the chicane entry: the edge there rounded off along a straight)
      wide: [[0, 3, 18], [22, 24, 16], [12, 14, 10.5]], surf: { wide: 'terre' }, place: { c: [150, 157], r: 59, a: 0, piers: [[34.5, 0, 24.5, 3], [-35.5, 0, 12.5, 1]] },
      // four jumps, all landed on a straight (the third over the pit); two drivable walls: 6 m at the second U-turn, 10 m at the big west corner
      jumps: [[2, 40, 1.5], [16, 24, 1.4], [22, 60, 2, 40, 5], [24, 30, 1.5]], trough: [[17, 21, 7.8, 8], [25, 29, 11.7, 12]], // the wall ends on the steep part of the tube (width under 0.98 radius): the car is held leaning at the top, no flat ledge up there
      pts: [[0, 0, 0], [80, 0, 0], [150, 0, 1], [230, 0, 0], [310, 0, 0], [347, 7, 0], [358, 30, 0], [356, 96, 0], [320, 118, 0], [250, 120, 0], [212, 91, 0], [170, 108, 0], [64, 128, 0], [42, 160, 0], [58, 192, 0], [100, 208, 0], [170, 212, 0], [290, 208, 0], [336, 218, 0], [352, 254, 0], [341, 298, 0], [305, 322, 0], [190, 320, 0], [100, 320, 0], [0, 320, 0], [-70, 324, 1], [-175, 286, 3], [-228, 182, 4], [-208, 78, 2], [-110, 6, 0]],
      // invented car: a stadium pick-up with a tube chassis, 6 L naturally aspirated V8, 600 hp, 1300 kg, rear-wheel drive, long-travel suspension;
      // 5th a bit short (top speed 245 km/h at the rev limiter, reached only on the start line and in the big west corner): this ceiling lets the rivals' level play out on the straights (test-maps: a rival at 0.95 loses 2.5%)
      car: car({ label: 'MASTIFF V8 ARENA', ratios: [2.9, 1.95, 1.47, 1.18, 1.08], final: 3.7, wheel: 0.36, mass: 1375, idle: 900, red: 7200, cd: 0.45, area: 2.3,
        tq: [0, 380, 500, 580, 640, 660, 640, 590, 480], sound: 0.85, engine: 'v8', look: { type: 'pickup', col: 0xffc21a, l: 0.9, w: 1.04, h: 1.2, nose: 0.45, cab: [-0.1, 1.9, 0.62], tailFin: 2, stripes: 0x16161c } }),
      radio: RADIO.stade,
      th: { small: [['tyres4'], ['drumRed'], ['hay'], ['speaker'], ['crates'], ['block']], scenery: 'stade', fog: 0x0e0c18, fogD: [120, 900], sky: [[0, '#05050a'], [1, '#05050a']], stars: 0,
        orb: { dir: [0.2, 0.95, 0.25], col: '#05050a', shadows: '#05050a', imgSize: 1 }, hemi: [0xe6ecff, 0x3c3c48, 0.85], sun: [0xffffff, 0.5], headlights: 0.3, bloom: 0.1, scan: 0.08, skyDef: 'SOUS LE TOIT', // guardM : 0 = the scenery places the guardrails (game.js does not double one, which showed through at ground level on the area); exhaust : 0 = no hot exhaust air on screen (at the rev limiter the image rippled)
        bevel: 1, roadTex: 'roadStade', wallH: 0, guardM: 0, wallFace: 'faceArena', road: ['#3e3a40', '#4c464c', '#f4f0e0', '#ff8a1a', '#e8362a', '#f4f0e0', false], intoWall: ['#f4f0e0', '#e8362a', '#1c3fa8', '#c8c4b8'], startLine: [0xe8362a, 0x20242c, '#f4f0e0'],
        hud: { y: '#ffffff', c: '#ffc21a', r: '#e8362a', backdrop: 'rgba(16,14,28,.9)', style: 'panelBoard', gauge: 'crowd', split: 0, jp: null, over: [null, 'ARÈNE COUVERTE · COMPLET'], heading: ['GRAND', 'VACARME'] } } },
    // Nuit Blanche: the road of a pass closed for winter, at dawn. Packed snow everywhere, black ice where the sun never reaches (it glints, dark, on the bright road):
    // the foot of the cliff after the start, the flat between the two switchbacks, the pass crest swept by wind, the bridge over the gorge, the larch wood on the return.
    // No active relief: everything is played under braking, which must be finished before the plate, and at throttle-on, which must wait waitMs.
    // The road breathes: at the exit of the wood it crosses the frozen lake at the valley floor, 36 m of ice between snowdrifts where you take the corner sliding (points 28 to 30, almost flat; ice at only 0.2: the drift gains 0.15 s over a clean driver, at 0.45 it lost 0.3);
    // wide at the hamlet and on the start line, over the open snowfield before the switchbacks and at the pass (the refuge's flat, widened from pt 18 to overtake on the crest);
    // narrow at the foot of the cliff, in the switchbacks, on the bridge and in the larch wood.
    // Deep snow beside the packed one: on both sides in the open, on the outside only of the tight bends, so it forgives a wide exit and never offers a shorter line. None beside the black ice: any snow there would be a way round the plate.
    { id: 'givre', label: 'NUIT BLANCHE', rivals: ['SOLVEIG', 'ANSELME', 'MIKKO'], W: 7, wide: [[28, 30, 18], [30, 1, 11], [4, 7, 10.5], [18, 21, 12]], dial: [120, 256], grip: 20, sc: 1, tun: null, hotList: [16, 22], amb: [[15, 19]], sect: [10, 20], lookAhead: 1,
      surf: { backdrop: 'snowSurf', zones: [[2, 3, 'iceSurf'], [13, 14, 'iceSurf'], [18, 19, 'iceSurf'], [22, 23, 'iceSurf'], [25, 26, 'iceSurf'], [28, 30, 'iceSurf', 0.2]] }, shoulder: [[[3.47, 6.47, 5, 5], [8.65, 11.28, 0, 4], [15.55, 16.47, 4, 0], [20.39, 21.58, 5, 5], [23.42, 24.55, 4, 4], [26.5, 27.42, 0, 4]], 'snowDeep'],
      pts: [[0, 0, 0], [180, 0, 1], [340, -30, 6], [480, 10, 14], [600, -30, 24], [720, 20, 36], [790, 120, 50], [770, 230, 62], [680, 270, 72], [590, 260, 80], [558, 273, 83], [545, 305, 86], [558, 337, 89], [590, 350, 92], [700, 350, 102], [735, 365, 106], [750, 400, 110], [735, 435, 114], [700, 450, 117], [560, 470, 122], [420, 440, 118], [285, 508, 104], [150, 470, 90], [0, 470, 72], [-140, 470, 54], [-250, 400, 40], [-290, 290, 28], [-250, 180, 18], [-300, 90, 5], [-230, 10, 3], [-120, 0, 2]],
      // Audi Sport quattro S1 E2 (1985, Group B): 2.1 L 5-cylinder turbo, about 480 hp, 590 N·m, 1090 kg, all-wheel drive (gear ratios and torque curve estimated)
      car: car({ label: 'BOREALE S1 E2', ratios: [3.5, 2.27, 1.63, 1.27, 1.04, 0.85], final: 4.3, wheel: 0.31, mass: 1165, idle: 1000, red: 8000, cd: 0.45, area: 2.0,
        tq: [0, 180, 300, 430, 540, 590, 580, 520, 400], trac: 11, rwd: 0, sound: 1.1, engine: 'l5', turbo: 1, look: { type: 'groupeb', col: 0xf4f0e0, l: 0.9, w: 1.03, h: 1.06, nose: 0.5, cab: [-0.2, 2.1, 0.58], tailFin: 2, stripes: 0xf4c020 } }),
      radio: RADIO.givre,
      th: { small: [['snowman'], ['sled'], ['snowpost'], ['crates'], ['logs'], ['drum']], scenery: 'givre', snowSurf: 1.6, fog: 0x8a9cc0, fogD: [70, 1100], isFar: 3000, sky: [[0, '#070c24'], [0.3, '#16224a'], [0.4, '#3a4a80'], [0.46, '#b07a98'], [0.49, '#f0b890'], [0.5, '#8a9cc0'], [1, '#8a9cc0']], stars: 90,
        orb: { dir: [-0.55, 0.3, 0.5], col: '#f4f8ff', shadows: '#aab8d8', imgSize: 150 }, hemi: [0x8aa4e0, 0xc8d4f0, 0.8], sun: [0xc0d0ff, 0.45], headlights: 0.35, bloom: 0.08, scan: 0.06, // dimmed headlights (like the other dawn maps) and grey packed snow: on a white road, a full beam drowns the track and the ice patches
        chev: 0, wallH: 0, bevel: 1, roadTex: 'roadGivre', road: ['#75839e', '#9dacc6', '#f2efea', '#e6e1da'], wall: ['snowWallGivre', '#ffffff', '#f6f2ec', '#d6d2d0'], shoulder: ['shoulder', '#eef3fc', '#c4d0e4', '#ffffff', '#f2efea'], intoWall: ['#dfe8f6', '#f8fbff', '#c4d0e4', '#b4c2da'], startLine: [0xe8482a, 0x1c2a4a, '#f4f8ff'],
        hud: { y: '#ffffff', c: '#8fd0ff', r: '#ff5a4a', backdrop: 'rgba(14,24,52,.9)', edge: { top: 'snow', frame: '#5a86c0', round: 1 }, gauge: 'aurora', split: 0, jp: null, over: [null, 'COL FERMÉ · -14 °C · AUBE'], heading: ['NUIT', 'BLANCHE'] } } },
    // Ocres Special: a dirt rally stage, late in the day, between pines and ochre cliffs. Wide (18 m) and bumpy road, all bends to take sideways:
    // the start-line crest, the valley run, the ford in the hollow of the course, the lookout hairpin, the big plateau crest, then the crossing of the hamlet on its strip of tarmac, the fast return bend (R ≈ 120 m, taken sideways) and the descent towards the line.
    { id: 'terre', label: 'SPÉCIALE DES OCRES', rivals: ['LOLA', 'SACHA', 'YANN'], med: [1.08, 1, 0.94], W: 9, dial: [110, 196], grip: 18, sc: 1, tun: null, hotList: [33, 54], sect: [31, 51], lookAhead: 1,
      surf: { backdrop: 'terre', zones: [[31, 33, 'damp'], [64, 67, 'sec'], [24, 29, 'snowSurf', 0.5]] }, jumps: [[5, 60, 0.7], [30, 36, 0.45], [51, 70, 1.2]], // at the lookout hairpin, soft earth (halfway between packed snow and dirt): the car breaks away there, and the slide pays off (driver sliding: 5.7% → 7.8% better than the clean lap); the higher plateau crest is landed after 1 s of airtime
      pts: [[0, 0, 29.5], [43, 0, 29.7], [85, 0, 29.8], [128, 0, 30.1], [170, 0, 32.2], [220, 0, 33.1], [255, 0, 31.2], [298, 0, 30.1], [340, 0, 30.9], [361, 5, 31.1], [378, 18, 30.8], [407, 52, 29.6], [429, 67, 29.7], [455, 67, 30.4], [476, 52, 31.2], [505, 18, 30.8], [528, 3, 30.1], [555, 4, 30], [576, 21, 30.8], [585, 47, 31.7], [585, 94, 31.8], [585, 141, 31.1], [593, 167, 31.8], [614, 183, 33], [652, 197, 33.9], [666, 207, 33.8], [673, 224, 33.6], [670, 241, 33.4], [658, 254, 33.6], [641, 259, 34.2], [591, 259, 36.1], [536, 259, 35], [513, 259, 34.5], [481, 259, 35.7], [471, 259, 36.4], [448, 265, 38.2], [432, 281, 39.5], [426, 304, 39.9], [426, 344, 39.5], [426, 384, 40.1], [420, 406, 41.1], [403, 423, 41.9], [369, 443, 41.9], [350, 461, 41.3], [344, 486, 41.1], [344, 526, 42], [338, 547, 42.6], [323, 563, 42.7], [302, 568, 42.2], [258, 568, 41.2], [214, 568, 42.4], [152, 568, 43.1], [126, 568, 41.3], [82, 568, 38.6], [57, 568, 38.3], [30, 559, 38.3], [14, 535, 37.8], [3, 496, 35.8], [-8, 476, 34.8], [-28, 464, 34.5], [-67, 454, 34.7], [-90, 439, 34.4], [-98, 413, 33.3], [-98, 367, 31.4], [-82, 313, 31.6], [-72, 271, 31.4], [-86, 227, 29.6], [-98, 193, 29.1], [-98, 133, 30.2], [-109, 105, 29.7], [-134, 74, 28.6], [-145, 51, 28.5], [-141, 26, 29], [-124, 7, 29.5], [-100, 0, 29.6], [-50, 0, 29.2]],
      // invented car: a rally coupé with a rear-mid engine, 2 L naturally aspirated 4-cylinder, 260 hp, 780 kg, rear-wheel drive (the weight over the driven wheels: it puts its power down even on dirt)
      car: car({ label: 'GARRIGUE 2000 GR.4', ratios: [3, 2.05, 1.5, 1.18, 0.98], final: 4.6, wheel: 0.3, mass: 855, idle: 1000, red: 7800, cd: 0.36, area: 1.7,
        tq: [0, 140, 200, 240, 262, 270, 268, 250, 215], trac: 10.5, sound: 1.3, engine: 'l4', look: { type: 'berlinette', col: 0x2a62c8, l: 0.84, w: 0.98, h: 0.98, nose: 0.5, cab: [-0.3, 2, 0.55], tailFin: 0, stripes: 0xf4c020 } }),
      radio: RADIO.terre,
      th: { small: [['hay'], ['logs'], ['jerrycans'], ['tyres'], ['crates'], ['redpost']], scenery: 'terre', fog: 0xe8c898, fogD: [150, 1500], sky: [[0, '#3f6fb0'], [0.3, '#3f6fb0'], [0.31, '#7fa8cc'], [0.42, '#7fa8cc'], [0.43, '#e8d0a0'], [0.49, '#e8d0a0'], [0.5, '#e8c898'], [1, '#e8c898']], stars: 0,
        orb: { dir: [-0.6, 0.35, 0.5], col: '#fff2c0', shadows: '#fff2c0', imgSize: 220 }, hemi: [0xc8d8f0, 0xb07848, 0.9], sun: [0xffd8a0, 0.9], headlights: 0.15, bloom: 0.03, scan: 0.05,
        wallH: 0.9, bevel: 1, shadows: { soft: 1, field: 300 }, wall: ['capWall', '#d8c49c', '#8a7050', '#5a4632'], dust: [0.86, 0.68, 0.48], roadTex: 'roadwayTerre', road: ['#b07642', '#935c30', '#664424', '#dca468', '#8c7c40', '#4c321a', false], intoWall: ['#8a5a30', '#6a7a3a', '#7a4c28', '#6e4424'], startLine: [0xe8482a, 0x3a2a1c, '#f4f0e0'],
        hud: { y: '#ffffff', c: '#ffb03a', r: '#e8482a', backdrop: 'rgba(70,36,16,.9)', style: 'rally', gauge: 'ochre', split: 0, jp: null, over: [null, 'SPÉCIALE 7 · FIN DE JOURNÉE'], heading: ['SPÉCIALE', 'DES OCRES'] } } },
    // Royal Road: Persepolis to the west. The S-shaped plain (the only straight), the big terrace staircase (paving, +14 m), the Gate of Nations and its hairpin,
    // the hall of a hundred columns (an area where you can drive anywhere among 15 columns), the garden with the turquoise canal dropping back down, then the 90° bends of the covered bazaar (paving, brick vault).
    { id: 'perse', label: 'ROUTE ROYALE', rivals: ['DARIUS', 'ROXANE', 'KAVEH'], W: 8, dial: [100, 199], grip: 17, sc: 1, lookAhead: 1,
      wide: [[0, 7, 11], [9, 12, 11], [20, 24, 13], [25, 28, 11], [32, 38, 12]], jumps: [[20, 30, 1.5]], // the plain and the staircase wide enough to overtake before the braking zones; you jump from the hall's terrace into the garden; the covered bazaar's bends widened to overtake (the tunnel follows s.w)
      surf: { zones: [[9, 12, 'cobbles', 0.8], [14, 19, 'damp', 0.5], [20, 24, 'damp', 0.3], [25, 42, 'cobbles', 1]] },
      tun: [26, 37], hotList: [12, 24], amb: [[0, 42]], sect: [13, 25], // amb: the whole lap has its ambience (beds and events per zone: AMBZ and ambEvent of audio.js)
      place: { c: [430, 460], r: 55, gap: 1.6, a: -Math.PI / 2, piers: [[-28, -18, 1.3, 1.3], [-28, 36, 1.3, 1.3], [-28, 18, 1.3, 1.3], [-28, 0, 1.3, 1.3], [-28, -36, 1.3, 1.3], [30, 27, 1.3, 1.3], [30, 9, 1.3, 1.3], [30, -9, 1.3, 1.3], [30, -27, 1.3, 1.3], [-44, 27, 1.3, 1.3], [-44, 9, 1.3, 1.3], [-44, -9, 1.3, 1.3], [-44, -27, 1.3, 1.3], [44, 18, 1.3, 1.3], [44, -18, 1.3, 1.3]] }, // a: the hall's axis follows the road (towards -x); piers in this frame: [z, -x] of the world around the centre
      pts: [[0, 0, 0], [110, 0, 0], [210, 30, 0], [290, 80, 0], [372, 58, 0], [450, 20, 0], [540, 10, 0], [650, 6, 0], [670, 26, 0],
        [665, 185, 0], [680, 250, 4.71], [670, 320, 9.7], [660, 380, 14], [661, 430, 14], [628, 452, 14],
        [510, 455, 14], [474, 478, 14], [438, 458, 14], [398, 460, 14], [355, 455, 14], [315, 450, 14],
        [270, 440, 11.5], [220, 440, 10.59], [172, 440, 9.71], [136, 446, 9.04], // altitudes: constant slopes along the road (7% ramp, 1.8% descent), never a flat within a slope: one-metre flats made the camera pitch ("wave effect")
        [110, 422, 8.4], [92, 396, 7.82], [46, 380, 6.93], [36, 356, 6.46], [36, 300, 5.43], [38, 268, 4.85], [52, 246, 4.37], [58, 226, 3.99], [62, 208, 3.65], [80, 198, 3.28], [100, 196, 2.91], [110, 180, 2.56], [110, 152, 2.05], [98, 131, 1.61], [10, 125, 0], [-45, 100, 0], [-60, 50, 0], [-35, 10, 0]],
      // invented car, inspired by the Paykan (Iran's popular saloon, derived from the Hillman Hunter) prepared for the rally: 4 cylinders of 1.7 L, 210 hp, 940 kg, rear-wheel drive, 5-speed gearbox (invented figures)
      car: car({ label: 'PEYKAR 1725 RALLYE', ratios: [3.35, 2.14, 1.39, 1.0, 0.8], final: 4.3, wheel: 0.3, mass: 940, idle: 950, red: 7400, cd: 0.42, area: 1.9,
        tq: [0, 150, 190, 215, 228, 232, 228, 216, 180], trac: 10, sound: 1.15, engine: 'l4', look: { type: 'peykan', col: 0xf0e6cc, l: 0.95, w: 0.98, h: 1.06, nose: 0.5, cab: [-0.2, 2.2, 0.6], tailFin: 0, stripes: 0x2aa39a } }),
      radio: RADIO.perse,
      th: { small: [['jar'], ['basket'], ['sacks'], ['rugs'], ['pomegranates'], ['copper']], scenery: 'perse', fog: 0xe6b07c, fogD: [140, 1600], isFar: 3000, sky: [[0, '#3a3f78'], [0.26, '#3a3f78'], [0.27, '#8a5a86'], [0.38, '#8a5a86'], [0.39, '#e08a62'], [0.45, '#e08a62'], [0.46, '#f6c98a'], [0.5, '#e6b07c'], [1, '#e6b07c']], stars: 0,
        orb: { dir: [-0.8, 0.14, -0.35], col: '#ffd890', shadows: '#ffd890', imgSize: 320 }, hemi: [0xa8a8d8, 0xd0b890, 0.9], sun: [0xffc080, 0.85], headlights: 0.3, bloom: 0.04, scan: 0.05,
        chev: 0, wallH: 0, objects: [[0xb5683c, 0.2, 0.3, 0.8], [0xc8a060, 0.34, 0.28, 0.5], [0xd8b860, 0.45, 0.45, 0.6, [1175, 340], [0.85, 0.72, 0.38]], [0xd9a21b, 0.03, 0.34, 0.5, [871, 1031], [0.85, 0.63, 0.1]], [0xc8742e, 0.3, 0.2, 0.3, [871, 1031], null, 'metal'], [0x9a3a2a, 0.36, 0.36, 0.4, [1031, 1175], [0.75, 0.2, 0.15]]], /* jar, basket; per section: hay bale (plain), spice cone and ringing copper (covered bazaar), pomegranate crate (bazaar street) */ withoutObjects: [[530, 610], [620, 760]], objectsTun: 1, nObjects: 24, /* no objects in the hall (its columns are enough); objectsTun: there are some under the bazaar vault too; nObjects: 24 corner entries filled instead of 14, so the bazaar street has its own */ roadTex: 'roadwayPerse', road: ['#8a7a66', '#938370', '#a89880', '#8a7a66', '#9a8a74', '#8a7a66', false], intoWall: ['#f4ead0', '#c8323c', '#1d3a8a', '#d8b878'], startLine: [0xf0b840, 0x1d3a8a, '#f4ead0'],
        tun: { ground: ['#4a4644', '#54504c', '#8a8078', '#4a4644', '#c8323c', '#2a1a10'], wallMeshes: ['#c8323c', '#2aa39a'], wallFace: ['#7a4428', '#9a5a38', '#c8323c', '#3a2014'], ceiling: ['#8a5234', '#a8643e', '#9a5a38', '#5a3420'], // lapis and gold vault above a light roadway: the road stands out from the brick
          fog: 0xa87c54, portal: 0x6a3a22, // bazaar vault: one dome per 8 m bay, springings at 6 m, keystone at 10 to 11.8 m; a lantern every three bays: the scenery places it (light panel in its vault), the engine shell stays solid — its openings (opn) did not fall on the bays and left black crescents on the ceiling
          h: 11, vault: 5, ambient: 1, neons: [0xc88a3a, 0xbe8430], without: ['lights', 'lamps'] /* no row of even fixtures (neons stays, the engine reads it): the scenery lights the bazaar in pools (skylights, lanterns, shop lamps) */, reflections: ['#5a2a18', '#5a4418'], hull: 80, shard: 0.9 }, graze: 1, // shard: the eye adjusts to a brighter bazaar (all reviewers found it too dark)
        hud: { y: '#f0b840', c: '#48cfc2', r: '#ff5148', backdrop: 'rgba(20,24,56,.9)', edge: { top: 'merlons' }, gauge: 'stairs', lit: '#e8a83a', split: 0, jp: null, over: [null, 'PERSÉPOLIS · COUCHANT'], heading: ['ROUTE', 'ROYALE'] } } },
    // Dam 74: a Soviet hydroelectric plant of the 70s, bottom sluices open, in the hazy morning. Point order:
    // start on the east bank of the lower river, heading north towards the wall; the foot of the wall along the dissipation basin (pts 3-5, spray); the machine hall at the foot of the wall (pts 6-12: the lane, lined with guardrails,
    // winds between three groups set in the middle of the hall, staggered: a slalom); the abutment climb is in three switchbacks (pts 13-35), including a short gallery passage through the rock (pts 22-27);
    // the 660 m crest heading west, reservoir on the right, drop on the left (pts 35-40); the west bank cornice dropping above the river (pts 41-49); the big bridge crossing it (pts 49-53).
    // Dam 74: a mountain gravity-arch dam (Saïano-Chouchenskaïa at 1/2.5) early May, low reservoir (85 m for a 105 m crest). x east, z south; the river flows south.
    // The town crossed in a zigzag between the blocks (start in the street, heading north), S of the valley between the garrison and the post, slalom between the groups in the turbine hall, basin quay, bridge over the river (wet from the spray), ramp up the west slope and the ravine hairpin, west abutment tunnel that comes out on the crest,
    // 600 m-radius arc crest (west to east), S of the east abutment, two hairpins on the shoulder of the east slope, descent onto the town. Altitudes at constant slope per ramp.
    { id: 'barrage', label: 'BARRAGE 74', rivals: ['ILYA', 'VERA', 'OLEG'], W: 9, dial: [130, 246], grip: 20, sc: 1, tun: [63, 68], hotList: [68, 75], sect: [44, 75], racingLine: [68, 74], amb: [[27, 42], [68, 75], [100, 116], [0, 9]], lookAhead: 1, // amb: the hall and the bridge, the crest, the town (which was silent); line: on the crest, grazing the guardrail without touching it fills the nitro
      wide: [[100, 9, 11.5]], // the town's streets, wider than the road (from the town entrance to its exit, via the start line)
      shoulder: [[[11, 24, 6, 0], [43, 50, 6, 6], [50, 54, 8, 0], [54, 61, 6, 6], [77, 81, 6, 6], [81, 85, 8, 0], [85, 87, 8, 0], [88, 91, 0, 8], [91, 98, 6, 6]]], // drivable earth: the valley on the fence side (the railway holds the other), both slopes, only the outside of the hairpins; none in the town, the hall, on the bridge, in the tunnel or on the crest
      surf: { zones: [[39, 45, 'damp', 1], [63, 65, 'damp', 0.5], [68, 79, 'damp', 0.5]] }, // the bridge at the foot of the wall and the lower ramp, wet from the spray of the drains (no downpour: th.rainFx only places drops there); the concrete seeping in the straight of the tunnel; the crest and the S of the abutment, damp from fog (half-way)
      pts: [[170,1036,16], [170,950,15.8], [170,860,15.6], [172,822,15.5], [190,794,15.4], [222,788,15.4], [256,790,15.3], [276,772,15.2], [282,740,15.2], [278,700,15.1],
        [250,660,15], [205,638,14.8], [172,612,14.7], [150,575,14.6], [136,545,14.6], [126,512,14.5], [130,478,14.4], [150,448,14.3], [176,424,14.3], [184,392,14.2],
        [170,355,14.1], [152,318,14], [148,270,14], [152,215,14], [159,150,14], [160,113,14], [150,91,14], [130,83,14], [105,83,14], [82,74,14],
        [60,65,14], [38,74,14], [15,83,14], [-8,82,14], [-30,86,14], [-46,102,14], [-50,130,14], [-50,200,14], [-56,245,14], [-76,278,14],
        [-110,288,14], [-150,288,14], [-192,298,14], [-210,332,16.8], [-218,385,20.7], [-240,440,25], [-236,500,29.4], [-252,560,33.9], [-280,615,38.3], [-272,680,43.1],
        [-276,745,47.8], [-286,800,51.9], [-298,838,54.8], [-332,852,57.4], [-358,826,60.1], [-366,765,64.6], [-386,705,69.2], [-372,640,74], [-356,580,78.5], [-374,520,83.1],
        [-372,455,87.8], [-352,400,92], [-350,335,96.7], [-336,250,103], [-336,170,103.6], [-336,92,104.1], [-326,54,104.4], [-298,29,104.7], [-252,12,105], [-180,-24,105],
        [-90,-43,105], [0,-50,105], [90,-43,105], [180,-24,105], [240,0,105], [292,22,105], [330,44,102], [356,70,99.4], [352,112,96.5], [372,158,93],
        [448,244,85.1], [508,312,78.8], [556,362,74], [574,392,71.6], [560,420,69.5], [526,412,67], [446,344,59.8], [372,276,52.8], [318,232,48], [286,216,45.5],
        [262,230,43.6], [260,260,41.5], [278,292,39], [318,360,35.4], [356,410,32.6], [352,465,30.1], [378,520,27.3], [412,570,24.5], [402,630,21.8], [424,690,18.9],
        [446,740,16.4], [452,800,16.4], [452,850,16.3], [446,882,16.3], [420,900,16.3], [370,902,16.3], [338,906,16.2], [314,926,16.2], [310,960,16.2], [310,1040,16.1],
        [304,1072,16.1], [282,1094,16.1], [230,1100,16.1], [200,1098,16], [180,1088,16], [171,1070,16], [170,1054,16]],
      // ZiL-111 (1958-1967), the Soviet state limousine: 6 L V8, three volumes over 6 m long, chrome grille, four headlights, tail fins. The body and the V8 are its own;
      // the driving figures are those of a prepared car, invented for the game (the real one weighs 2.6 t, makes 200 hp and has two gears)
      car: car({ label: 'ZARIA 111 V8', ratios: [2.64, 1.6, 1.25, 1.0, 0.8], final: 3.55, wheel: 0.33, mass: 1480, idle: 750, red: 6200, cd: 0.42, area: 2.1,
        tq: [0, 380, 470, 530, 560, 550, 520, 460, 360], sound: 0.85, engine: 'v8', look: { type: 'zil', col: 0x14161a, l: 1.12, w: 1.04, h: 1.02, nose: 0.55, cab: [-0.3, 2.2, 0.6], tailFin: 0 } }),
      radio: RADIO.barrage,
      th: { small: [['cement'], ['drumRust'], ['reel'], ['crates'], ['pallets'], ['redpost']], scenery: 'barrage', shoulder: ['shoulder', '#95866a', '#776a56', '#b0a07f', '#d9ceb3'], bevel: 1, rainFx: [[39, 45, 0.6], [68, 74, 0.15]], wetVisible: 1, shadows: { soft: 1 }, graze: 1, roadTex: 'roadwayGES', smooth: ['waterGES', 'foamGES', 'hazeGES'], // engine options: thin asphalt without puddles (textures-barrage.js), smoothed water
        fog: 0xb0babc, fogD: [40, 760], isFar: 2400, sky: [[0, '#62748a'], [0.3, '#97a6ae'], [0.47, '#d4ccb6'], [0.5, '#b0babc'], [1, '#b0babc']], stars: 0,
        orb: { dir: [0.70, 0.38, 0.60], col: '#fff0d0', shadows: '#fff0d0', imgSize: 260 }, hemi: [0xb8c6d2, 0x55554c, 0.8], sun: [0xffecc8, 0.75], headlights: 0, headlightsHaze: 1.6, reflectionSlope: 1, bloom: 0.04, scan: 0.05, // lights on only in the crest bank; wet reflections on the slope of the roadway; morning sun to the south-east, at 22°: the downstream face is lit at an angle, the east slope stays in shade
        objects: [[0xff6a10, 0.03, 0.22, 0.7], [0x3a5a7a, 0.3, 0.3, 0.9], [0xc8a040, 0.36, 0.36, 0.5], [0x7a5a3a, 0.26, 0.26, 0.6], [0xc8281e, 0.07, 0.12, 1]], // cone (at corner entries, as before), barrel, kvass crate, chopping block, marker
        objectsEn: [[22, 11.1, 2], [46, -11.1, 4], [66, 11.1, 2], [84, -11.1, 4], [2712, 11.1, 2], [2738, -11.1, 4], [2766, 11.1, 2], [258, -14.65, 1], [272, -14.65, 1], [294, -14.65, 1], [314, -14.65, 1], [788, 8.65, 4], [796, 8.65, 4], [804, 8.65, 4], [930, 14.65, 3], [938, 14.65, 3], [946, 14.65, 3]], // V-37, V-46, V-57, V-65: crates and markers of the gorge on the straight streets, site barrels, markers on the upstream side of the bridge, chopping blocks of the timber cut
        chev: 1, chevTex: 'chevronGES', chevExcept: [[27, 33]], chevK: 0.02, haze: [[68, 74, 0, 85]], wallH: 0, road: ['#3a3c3e', '#46484a', '#f4f0e4', '#f4f0e4', '#3a3c3e', '#3a3c3e', false], intoWall: ['#8d918a', '#b8bbb4', '#e8761e', '#6d726d'], startLine: [0xe8761e, 0x6d726d, '#e8e4d8'],
        tun: { ground: ['#3a3c3e', '#46484a', '#e8e4d8', '#e8e4d8', '#3a3c3e', '#3a3c3e'], wallMeshes: ['#8d918a', '#7d817a'], wallFace: ['#6d726d', '#8d918a', '#a8aca4', '#3a3c3e'], ceiling: ['#4a4e4a', '#8d918a', '#5fa89a', '#5a5e5a'], tex: ['tunnelWallGES'],
          fog: 0x55584f, portal: 0x8d918a, neons: [0xf2b43a, 0xf4c860], hull: 6, ambient: 0.7, h: 7.5, vault: 3.2 }, // abutment tunnel: concrete vault, sodium lamps, plain concrete portals
        hud: { y: '#f4f0e0', c: '#ffae4a', r: '#ff5a46', backdrop: 'rgba(50,60,58,.92)', edge: { frame: '#a8b0a4', bolt: '#d0d6c8', round: 1 }, gauge: 'meter', split: 0, jp: 'КРУГ', over: ['ГЭС-74', 'VIDANGE DE PRINTEMPS · 6 H 40'], heading: ['BARRAGE', '74'] } } },
    // Morning on the Chapada: gorge and falls of the Chapada Diamantina (Brazil) at 7 am, in the haze. White sand plateau, three hairpins dropping down the gorge,
    // the gallery behind the big falls (wet road), the S-ford (wet centre, dry and longer edges), the single-lane suspension bridge, the climb back up through the forest, the bedrock arch.
    // W = the bridge's single lane: "wide" only widens (sim.js), everything else is widened to 7 m; the ford at 13 m. Pts 20 and 23: bounds of the widening, 60 m from the bridge (the join with sim.js).
    { id: 'chapada', label: 'MANUSCRIT 512', rivals: ['TIAGO', 'LUANA', 'BRUNO'], W: 4.5, dial: [100, 225], grip: 20, sc: 1, tun: [34, 40], hotList: [13, 40], sect: [20, 46], amb: [[0, 34], [40, 69]], /* the ambience sounds all round the lap, except inside the cave: each sector has its own animals (audio.js, evChapada) */ lookAhead: 1,
      // Manuscript 512 (Bahia, present day, 9 hours after the rain): a jungle valley whose road is the lapRun. Base camp of the expedition (start), tropical marsh causeway (pts 1-4) and kapok chicane (pts 4-12),
      // terrace switchbacks (14-24), liana bridge at the foot of the big falls (32-33), temple-cave behind a curtain of water (the tunnel, 34-40), descent of the idols (dogleg angles 43-48), jump and descent of the cascades (49-52),
      // lost city (triple arch pt 53, square 54-58), ford (63-64), back to camp
      // width: W = the bridge (single lane); elsewhere 6.5 m half-width, 9 at camp, 10 on the square, 11 at the ford
      wide: [[34, 30, 6.5], [66, 2, 9], [54, 62, 10], [63, 65, 11], [49, 52, 11]], jumps: [[49, 40, 1.2], [50, 30, 1], [51, 30, 1]], // the jump into the river, then two thresholds: the road climbs a little (an almost flat reach) and drops sharply by 1 m, like the water; the bed is wide (11 m half-width): with 6.5 m the autopilot touched the edge when landing (node tools/rpm.js chapada)
      shoulder: [[[1, 5, 5, 5], [5, 11, 3, 4], [14, 24, 3, 4], [24, 29, 4, 3], [41, 47, 4, 4]]], // ochre sand on the marsh causeway, whose walls cannot be seen under the water, and where the bends follow each other: kapok chicane, two hairpins, climb in flower, descent of the idols; closed before the bridge, the cave and the jump
      surf: { zones: [[2, 3, 'damp', 1.5], [49, 52, 'damp', 1.5], [63, 64, 'damp', 2.5], [34, 40, 'damp', 0.5]], wide: 'sec' }, // the flooded passage of the marsh (pts 2-3, the causeway is under 15 cm of water), the river running over the road at the bottom of the descent (pts 49-52), the ford water, the seeping cave
      pts: [[0, 0, 15], [200, 0, 15.3], [360, -30, 14.75], [500, 20, 14.75], [555, 21, 16.6], [580, 19, 17.4], [598, 11, 18.2], [606, -7, 19], [606, -45, 20.5], [606, -83, 22], [614, -101, 22.8], [632, -109, 23.5], [700, -110, 25], [790, -112, 27],
        [880, -110, 30], [896, -103, 30.5], [903, -87, 31], [896, -71, 31.5], [880, -64, 32], [800, -62, 35], [730, -61, 38], [714, -54, 38.5], [707, -38, 39], [714, -22, 39.5], [730, -15, 40], [820, -15, 46], [900, -15, 52], [950, -14, 56],
        [974, -11, 58], [990, 2, 59], [996, 22, 60], [996, 60, 62], [996, 90, 63], [996, 240, 63], [996, 290, 63], [990, 330, 63], [970, 362, 62.5], [935, 380, 62], [880, 385, 61], [830, 400, 60], [770, 425, 58],
        [680, 440, 52], [600, 415, 46], [560, 410, 43], [540, 418, 42], [532, 438, 41], [532, 480, 38], [526, 500, 36.5], [508, 510, 35.5], [430, 512, 31], [340, 490, 26], [250, 515, 22], [170, 510, 19],
        [122, 510, 17.5], [103, 502, 17], [95, 484, 17], [95, 442, 17], [87, 424, 17], [68, 416, 17], [10, 416, 16.5], [-20, 412, 16], [-38, 392, 16], [-44, 365, 15.5], [-44, 310, 14.35], [-70, 260, 14], [-60, 200, 14.8], [-90, 140, 14.5], [-95, 80, 15], [-75, 30, 15], [-40, 5, 15]],
      // invented car: a light Brazilian front-engined coupé, 2 L turbo 4-cylinder, 250 hp, 1050 kg, rear-wheel drive (gear ratios and torque curve estimated).
      // Long gear: the old 5th capped at 216 km/h at the rev limiter, the car spent half the lap there (node tools/rpm.js chapada touge)
      car: car({ label: 'ONCA 2000 TURBO', ratios: [3.2, 1.9, 1.3, 0.97, 0.74], final: 4.1, wheel: 0.31, mass: 1125, idle: 900, red: 7200, cd: 0.36, area: 1.85,
        tq: [0, 150, 250, 320, 340, 335, 320, 290, 240], sound: 1.2, engine: 'l4', turbo: 1, look: { type: 'onca', col: 0xe9b44c, l: 0.9, w: 0.98, h: 0.98, nose: 0.55, cab: [-0.3, 2, 0.55], tailFin: 1 } }), // type: the model from shapes-cars.js (Brazilian coupé in expedition outfit, jaguar coat)
      radio: RADIO.chapada,
      th: { small: [['jar'], ['crates'], ['jerrycans'], ['logs'], ['basket'], ['sacks']], scenery: 'chapada', bevel: 1, shoulder: ['shoulder', '#b8945f', '#94713f', '#cfae7c', '#d8c79a'], smooth: ['waterJade', 'dropWire', 'vaultCave'], roadTex: 'slabsJungle', shadows: { soft: 1, field: 250 }, graze: 1, fog: 0xa9bb7e, fogD: [40, 500], // green-gold haze in the colour of the background (charter: starts at 40 m, ends at 500 m at the earliest; 18-190 was blocking the scenery; cost: about 35 more draw calls)
        sky: [[0, '#5f9aa0'], [0.36, '#9cc0a0'], [0.47, '#b6c68c'], [0.5, '#a9bb7e'], [1, '#a9bb7e']], stars: 0,
        orb: { dir: [0.42, 0.82, 0.39], col: '#fff0c0', shadows: '#ffe6b0', imgSize: 150 }, hemi: [0xdcefb0, 0x365636, 0.8], sun: [0xffe6b0, 0.95], headlights: 0, bloom: 0.05, scan: 0.05, gloss: 0.02, cones: 0, /* cones: 0 = nothing at corner entries; the objects below are placed by objectsEn: excavation pottery (terracotta shards) on the outer edge of the square, at re-acceleration; expedition crates and drums along the camp */
        objects: [[0xa8623c, 0.2, 0.3, 0.8, null, [0.66, 0.4, 0.25]], [0x6a7a4a, 0.36, 0.36, 0.5], [0xb03a2a, 0.26, 0.26, 0.6]],
        objectsEn: [[1503, 9.1, 0], [1505, 9.2, 0], [1508, 9.1, 0], [1512, 9.1, 0], [1514, 9.2, 0], [1517, 9.1, 0], [1521, 9.1, 0], [1523, 9.2, 0], [1526, 9.1, 0], [24, 8.1, 1], [26, 8.2, 2], [28, 8.1, 1], [46, -8.1, 2], [48, -8.2, 1], [50, -8.1, 1], [70, 8.1, 1], [72, 8.2, 2], [1762, -8.1, 1], [1764, -8.2, 2], [1766, -8.1, 1]], wetVisible: 2, seaSpray: [[32, 33, 0.9], [49, 52, 0.5]], dust: [0.5, 0.56, 0.42], leaves: [[0.6, 0.4, 0.12], [0.4, 0.24, 0.1], [0.34, 0.4, 0.15], [0.66, 0.54, 0.16]], /* leaves: the dead leaves kicked up as you pass (needs th.dust) */ /* dust: no surface of the map kicks any up; it lights the engine's water spray in the flooded passages */ // little halo and no white sun glare on the roadway (author's feedback: too many light effects)
        haze: [[1, 4, 0.62], [29, 32, 0.68], [49, 53, 0.72], [62, 66, 0.75]], /* the gorge mist stops at the bridge entrance (it went all the way to the portal: you could see neither the falls nor the cave entrance) */ // no more mist over the marsh, the bridge gorge, the descent river, the ford
        chev: 0, wallH: 0, road: ['#77725f', '#5e5a4c', '#8a8672', '#4d6a34', '#77725f', '#77725f', false], intoWall: ['#5a5646', '#8a8672', '#4d6a34', '#2a2a20'], startLine: [0xe8b83a, 0x6a5630, '#f2ecd0', 'startJungle'],
        // the cave: rock vault, high chamber halfway along, with no opening (the two daylight shafts made holes and flashes in the vault); warm torches; the eye adjusts quickly (neither black at the entrance nor white at the exit)
        tun: { ground: ['#4a473c', '#5e5a4c', '#5e5a4c', '#5e5a4c', '#4a473c', '#4a473c'], wallMeshes: ['#2c2a24', '#2c2a24'], wallFace: ['#2c2a24', '#3a362e', '#4a4438', '#141210'], ceiling: ['#1c1a16', '#2a2620', '#2a2620', '#2a2620'],
          fog: 0x2a3a2a, portal: 0x3a342c, neons: [0x7a4a1c, 0x7a4a1c], without: ['lamps', 'lights'], /* no fixture housings or ceiling lights: wall torches (scenery-chapada.js) */ gloss: 0.24, tex: ['rockCave', 'vaultCave'], hull: 80, h: [[0, 9], [0.35, 14], [0.55, 20], [0.75, 13], [1, 8]], vault: [[0, 4], [0.35, 8], [0.55, 12], [0.75, 7], [1, 3.5]], ambient: 0.8 }, // no light columns or bright fixtures: the cave is lit evenly, by its two daylight shafts
        eye: { tun: 0.7 },
        hud: { y: '#f2ecd0', c: '#ffc247', r: '#ff5a3a', backdrop: 'rgba(30,36,26,.9)', edge: { top: 'fret', frame: '#8a8468' }, gauge: 'glyphs', split: 0, jp: null, over: [null, 'BAHIA · LA CITÉ PERDUE'], heading: ['MANUSCRIT', '512'] } } },
    // Playa 307 (Riviera Maya, midday): the beach, a large driveable sand area (hard sand in the middle, soft sand on either side, a sand square between the palapas), the hairpin at the end of the pier,
    // the street of papel picado garlands, the covered market, the scrub road, the underground cenote (the tunnel: limestone vault, stalactites, turquoise water, light shafts through holes in the ceiling),
    // the mangrove lagoon causeway (flamingos), back to the beach. Mexico today, nothing Mayan.
    { id: 'plage', label: 'PLAYA 307', rivals: ['CAMILA', 'DIEGO', 'LUPE'], med: [1.06, 0.98, 0.9], W: 8, dial: [100, 209], grip: 22, sc: 1, tun: [26, 34], hotList: [25, 35], sect: [16, 31], amb: [[3, 11], [18, 20], [28, 35]], lookAhead: 1,
      wide: [[45, 2, 16], [5, 9, 11], [37, 42, 12], [10, 12, 13], [24, 25, 12], [20, 22, 11], [17, 20, 10.5], [27, 33, 5]], racingLine: [26, 34], jumps: [[41, 44, 1.5]], // the beach: 40 m of driveable sand; the head of the pier, a wide round deck: its hairpin holds a little more speed in the middle of the road than those of touge (tests/test-hairpins.js); the lagoon dyke, wide enough to overtake before the beach braking; cenote walkway narrowed to 10 m (half-width 5, under W); grazing the cave walls fills the nitro; the dyke's hump bridge makes you jump; soft sand beyond the hard sand (surf.wide)
      surf: { zones: [[43, 2, 'damp', 0.35], [12, 20, 'cobbles', 1]], wide: 'terre' }, // earth = soft sand of the beach and its square; town paving (pier forecourt, street, square, hall); the cave ford
      shoulder: [[[22.16, 24.4, 4, 4], [34, 35.5, 3, 3], [43, 44.1, 4, 4]], 'terre'], // route 307 clear of the town and of the cutting, the way out of the cave, the bend into the beach: the last two run into the wider road that follows, without a bulge. Earth, as beyond W everywhere else (surf.wide): the engine gives this surface to the square too
      place: { c: [300, 32], r: 72, a: Math.PI / 2, piers: [[46, 45, 1.7, 1.7, 'torre'], [42, -30, 2.5, 0.9, 'lancha'], [44, -15, 2.5, 0.9, 'lancha'], [44, 0, 2.5, 0.9, 'lancha'], [44, 15, 2.5, 0.9, 'lancha'], [42, 30, 2.5, 0.9, 'lancha'], [-22, 0, 0.05, 4.7, 'netting'], [30, -50, 0.6, 0.6, 'palmtree'], [22, -44, 0.6, 0.6, 'palmtree'], [30, -38, 0.6, 0.6, 'palmtree'], [18, -46, 0.6, 0.6, 'palmtree']] }, // the sand square: the track loops round the malecón, you can cut it straight across the soft sand; piers = obstacles (sim.js hits them) in four groups (rotated frame: local x = toward the sea, local z = toward the east): lifeguard tower, lancha landing and palm grove on the sea side, volleyball net on the land side
      pts: [[150, 0, 0], [300, 86, 0], [420, 0, 0], [470, -6, 0.5], [501, -40, 2.5], [485, -120, 2.5], [493.8, -141.2, 2.5], [515, -150, 2.5], [536.2, -141.2, 2.5], [545, -120, 2.5], [529, -40, 2.5], [550, -6, 0.5], [590, 2, 0], [640, 15, 0], [655, 45, 0], [660, 100, 0],
        [672, 160, 0], [680, 215, 0], [672, 262, 0], [660, 300, 0], [660, 340, 0], [660, 385, 0], [656, 437, 0], [610, 452, 1], [540, 452, 3], [440, 452, 2], [380, 452, -3.6], [302, 455, -6], [279, 467, -6], [261, 480, -6], [244, 477, -6], [231, 459, -6],
        [214, 440, -6], [186, 432, -6], [110, 426, -5.2], [38, 418, -3], [8, 392, 0], [-6, 345, 0], [-20, 292, 0], [-10, 238, 0], [10, 186, 0], [8, 135, 0], [0, 90, 0], [0, 26, 0], [14, 4, 0], [80, 0, 0]], // pier: lanes that flare towards the head (a single deck, 2.5 m above the water); crest of the 307 (pts 23-25), ramp and right-hand gallery (26), then the S of the footbridge in the cenote cave (27-33, −6 m) and the exit gallery (34); S of the dyke
      // invented car: a rear-engined beach buggy, 2.3 L turbo flat-4, 300 hp, 760 kg, rear-wheel drive
      car: car({ label: 'COCOTERO 2.3 TURBO', ratios: [3.0, 2.0, 1.45, 1.13, 0.92], final: 3.7, wheel: 0.31, mass: 840, idle: 950, red: 7400, cd: 0.38, area: 1.75,
        tq: [0, 160, 230, 275, 300, 310, 305, 285, 250], trac: 10.5, sound: 1.15, engine: 'l4', turbo: 1, look: { type: 'buggy', col: 0x19c7c9, l: 0.82, w: 1, h: 0.95, nose: 0.35, cab: [-0.3, 2.1, 0.55], tailFin: 0, stripes: 0xff3d7f } }),
      radio: RADIO.plage,
      th: { withoutSmall: [[750, 900]], small: [['coolerRed'], ['deckchair'], ['coconuts'], ['cooler'], ['melons'], ['crate']], scenery: 'plage', shoulder: ['shoulder', '#e6d8b2', '#d8c89e', '#f2e8cc', '#f6eed4'], fog: 0xcfe6f0, fogD: [220, 1900], isFar: 3000, sky: [[0, '#0c4a9c'], [0.3, '#2f86d4'], [0.42, '#8cc6ea'], [0.5, '#d8ecf2'], [1, '#d8ecf2']], stars: 0, 
        bevel: 1, shadows: { soft: 1, field: 160 }, orb: { dir: [-0.25, 0.85, 0.45], col: '#fffbe8', shadows: '#fffbe8', imgSize: 200, spokes: 0.3 }, hemi: [0xa8d0ee, 0x7a6a4e, 0.6], sun: [0xfff0d0, 0.72], headlights: 0, bloom: 0.015, scan: 0, withoutCones: 1,
        objects: [[0xd98a2c, 0.36, 0.36, 0.4, null, [0.95, 0.55, 0.1]], [0xc8a060, 0.34, 0.28, 0.5], [0xe8d08a, 0.12, 0.42, 0.5], [0xff3d7f, 0.55, 0.55, 0.28], [0x1fb5a8, 0.36, 0.36, 0.55], [0xe0cf9c, 0.12, 0.55, 0.6, null, [0.88, 0.8, 0.6]]], // fruit crate (orange shards), basket, stack of sombreros; buoy, cool box, sandcastle (sand burst); no cones at corners (withoutCones): everything is placed by objectsEn
        objectsEn: [[540, 9.6, 0], [541, 9.5, 1], [544, -9.6, 2], [545, -9.5, 0], [548, 9.6, 1], [549, 9.5, 2], [552, -9.6, 0], [553, -9.5, 1], [560, 9.6, 2], [561, 9.5, 0], [564, -9.6, 1], [565, -9.5, 2], [568, 9.6, 0], [569, 9.5, 1], [572, -9.6, 2], // HA-2: the hall, flush with the roadway in front of the poles (nothing under the piñata, 556)
          [405, -7.8, 0], [407, -7.5, 1], [409, -7.2, 0], [411, -7.1, 1], [413, -7.1, 0], // RU-6: the outside of the street's entry bend
          [44, -18.5, 3], [46, -19.5, 5], [48, -18.5, 4], [74, -18.5, 5], [76, -19.5, 3], [78, -18.5, 4], [104, -18.5, 3], [106, -19.5, 5], [108, -18.5, 4], [130, -18.5, 5], [132, -19.5, 3], [134, -18.5, 4], // PL-12: the soft sand of the square, just beyond the hard sand
          [30, -14, 5], [31, -16, 3], [32, -14, 4], [60, -55, 3], [61, -57, 5], [62, -55, 4], [90, -66, 5], [91, -64, 3], [120, -50, 4], [121, -52, 5], [122, -50, 3], [140, -14, 3], [141, -16, 5], [142, -14, 4]], // PL-12: on the square's line, for those who cut straight roadTex: 'roadwayFine', shadows: { soft: 1 }, graze: 1,
        wallH: 0, roadTex: 'roadwayFine', road: ['#6e7378', '#7a7f84', '#e8b84a', '#e8e0c8', '#6e7378', '#6e7378', false], intoWall: ['#d9c9a3', '#fff4e0', '#bfae85', '#8a7e62'], startLine: [0xe8468c, 0x1fb5a8, '#fff4e0'], // 307 and dyke tarmac, yellow edge line; the scenery lays the hard sand, planks, paving and sascab on top
        tun: { ground: ['#a69c84', '#9a9078', '#a69c84', '#a69c84', '#a69c84', '#a69c84'], wallMeshes: ['#1fd6b0', '#1fd6b0'], wallFace: ['#6a604a', '#9a8e70', '#80745a', '#2a2418'], ceiling: ['#4a4232', '#4a4232', '#4a4232', '#4a4232'],
          fog: 0x4a5a58, portal: 0x3a3428, neons: [0x4a8a80, 0x9a7a50], hull: 20, ambient: 0.6, skyDay: 1, day: 1, without: ['gates', 'lamps', 'lights', 'walls'],
          // cenote cave: the scenery makes the walls, the vault, its light shafts and the mound (without: 'walls'); the engine only lays the floor
          h: [[0, 7.5], [1, 6.3]] },   // no light columns from the engine (th.tun.spokes): the sun enters through the scenery's shafts
        eye: { tun: 0.8 },   // the hall is wider than the engine's indoor mask: with the default 0.4 its rock and water were shown 2.5 times too bright, as an outside seen from a tunnel
        hud: { y: '#fffbe8', c: '#ff8ab4', r: '#ff5a30', backdrop: 'rgba(10,70,90,.88)', edge: { bottom: 'picado' }, gauge: 'serpent', split: 0, jp: null, over: [null, 'RIVIERA MAYA · MIDI'], heading: ['PLAYA', '307'] } } },
  ];
  let id = 'ville';
  if (typeof location !== 'undefined') try { id = (/^#defi=\d+\.([a-z0-9]+)\./.exec(location.hash) || [])[1] || new URLSearchParams(location.search).get('map') || localStorage.getItem('vpr.carte') || id; } catch (e) { } // a challenge link (#defi=version.mapDef.données, see challengeCode in sim.js) opens its map
  // The six maps written below as "if (id === '<id>') { G.MAP_DEF = … }" blocks are full members of MAPS: this loop runs the blocks once per id and pushes each G.MAP_DEF into MAPS, in menu order.
  // The blocks themselves are untouched (their sessions edit them); the loop closes just above "const q", where the map asked for (asked) is selected again. NEW: id -> [label, title on two lines, rivals, line under the title], which replace what the block says (the game is written in French, lang.js translates).
  const NEW = { egee: ['FALAISES ÉGÉENNES', ['FALAISES', 'ÉGÉENNES'], ['NIKOS', 'ELENI', 'YANNIS'], 'CYCLADES · 14 H 30'], area51: ['SIGNAL INCONNU', ['SIGNAL', 'INCONNU'], ['WADE', 'RHONDA', 'CODY'], 'NEVADA · HEURE BLEUE'],
    piliers: ['PILIERS DU CIEL', ['PILIERS', 'DU CIEL'], ['WEI', 'MEILIN', 'BO'], 'HUNAN · PETIT MATIN'], volcan: ['COURONNE BRISÉE', ['COURONNE', 'BRISÉE'], ['SIGRUN', 'EINAR', 'FREYA'], 'ATLANTIQUE NORD · 17 H 30'],
    lune: ['AVANT-POSTE LUNAIRE', ['AVANT-POSTE', 'LUNAIRE'], ['GENE', 'VALYA', 'DEKE'], 'MATIN LUNAIRE · 1978'], autoroute: ['AUTOROUTE ENGLOUTIE', ['AUTOROUTE', 'ENGLOUTIE'], ['NOE', 'MAYA', 'ELIAS'], 'VILLE ÉVACUÉE · HEURE DORÉE'],
    rome: ['PANEM ET CIRCENSES', ['PANEM ET', 'CIRCENSES'], ['DIOCLES', 'FLAVIA', 'SCORPUS'], 'ROME · 134 · 16 H 00'] }, asked = id;
  for (id in NEW) { G.MAP_DEF = null; // the next line is then a no-op kept in place (a buffer line for merges): the block of this id sets G.MAP_DEF
  G.MAP_DEF = G.MAP_DEF || G.MAPS.find(m => m.id === id) || G.MAPS[0];
  // Sky Pillars (Zhangjiajie): ?map=piliers
  // Layout: 101 control points, one every 40 m (x east, z = -north, altitude above the ravine floor): low forest at +150 (pts 0-18), corniches (18-43),
  // bridge at +215 (span pts 45-52), high plateau and tunnel at +225 (pts 60-62), descent (71-0). 14 m wide, 16 m at the start and on the corniches (drift zones of the bible).
  // Tunnel lights borrowed from barrage (rock lining and dark fog of its own). Scenery: src/maps/piliers/, the complete static map.
  // Two stretches are packed earth (surf 'terre', drawn by the DIRT ribbons of scenery-piliers.js): the forest floor from the park gate to the first open view (pts 4-17) and the old service road of the plateau, tunnel to temple (pts 63-70).
  // Shoulder of the same packed earth, so what is seen is what is driven. None where a piece of the scenery cannot move back: gate and start, the right side under the walkway of the tower P2 (15-24), the left side under that of P3 (35-43), bridge, tunnel.
  if (id === 'piliers') {
    G.MAP_DEF = { id: 'piliers', label: 'SKY PILLARS', W: 7, wide: [[96, 5, 8], [20, 42, 8]], dial: [100, 261], grip: 21, sc: 1, tun: [60, 62], hotList: [43, 55], sect: [43, 71], amb: [[1, 59], [63, 98]], lookAhead: 1, surf: { zones: [[4, 17, 'terre'], [63, 70, 'terre']] }, shoulder: [[[4, 17, 3, 0], [4, 15, 0, 3], [17, 24, 5, 0], [24, 30, 3, 5], [30, 35, 5, 0], [30, 43, 0, 5], [54, 58, 5, 5], [64, 70, 5, 5], [70, 91, 5, 3], [91, 96, 5, 5]], 'terre'], car: car({ label: 'TIANMEN SW-22', ratios: [2.88, 1.71, 1.21, 0.98, 0.86, 0.78], final: 3.8, wheel: 0.31, mass: 1270, idle: 900, red: 7500, cd: 0.36, area: 1.95, tq: [0, 170, 260, 330, 360, 370, 360, 330, 260], trac: 11, rwd: 0, grip: 0.9, sound: 1.15, engine: 'l4', turbo: 1, look: { type: 'sw22', col: 0x1e5ad8, stripes: 0xf0c040 } }), radio: RADIO[id],
      pts: [[300, -180, 150], [260, -181.8, 150], [220.5, -187.8, 150], [182.3, -199.4, 150], [147.4, -218.9, 150], [119.9, -247.7, 150.6], [104.1, -284.2, 151.8], [100, -323.9, 153.8], [100.6, -363.9, 156.2], [102.8, -403.9, 159.2], [107.4, -443.6, 162.4], [115.5, -482.8, 165.8], [128.6, -520.6, 169.2], [147.3, -555.9, 172.5], [165.6, -591.3, 175.5], [176.3, -629.9, 178], [184.9, -669, 180], [197.5, -706.9, 181.3], [219.5, -740.1, 182], [250.6, -765.1, 182.1], [286.5, -782.7, 182.4], [325.6, -790, 182.9], [364.6, -782.6, 183.8], [396.6, -759, 184.9], [417.2, -724.9, 186.2], [427.2, -686.2, 187.7], [431.9, -646.5, 189.4], [436.1, -606.7, 191.2], [444.9, -567.8, 193.2], [466.2, -534.3, 195.2], [501.4, -516.2, 197.3], [540.8, -510.2, 199.5], [579.6, -518.8, 201.6], [609.6, -544.6, 203.6], [625.6, -581, 205.6], [630, -620.7, 207.5], [628.1, -660.7, 209.2], [625, -700.6, 210.7], [623, -740.6, 212], [624.2, -780.5, 213.1], [631.3, -819.9, 214], [647.7, -856.2, 214.6], [674.9, -885.3, 214.9], [709.9, -904.4, 215], [747.9, -916.8, 215], [787.7, -920, 215], [827.7, -920, 215], [867.8, -920, 215], [907.8, -920, 215], [947.8, -920, 215], [987.8, -920, 215], [1027.8, -920, 215], [1067.9, -919.9, 215], [1107.7, -916.5, 215], [1144.8, -902.3, 215], [1174, -875.1, 215.2], [1198.2, -843.2, 216.9], [1215.8, -807.4, 219.7], [1225.7, -768.7, 222.6], [1229.4, -728.9, 224.5], [1230, -688.8, 225], [1230, -648.8, 225], [1230, -608.8, 225], [1218.5, -571, 224.7], [1192.7, -540.6, 223.7], [1163.1, -513.6, 222.3], [1138.1, -482.6, 220.5], [1134.6, -443.7, 218.7], [1155.3, -410.1, 217.1], [1188.9, -388.6, 215.8], [1222.9, -367.6, 215.1], [1248, -336.9, 215], [1256.9, -298.2, 214.5], [1251.4, -258.7, 213.6], [1235.9, -221.9, 212.3], [1213.3, -189, 210.5], [1184.6, -161.1, 208.3], [1150.7, -140.1, 205.7], [1112.4, -129.1, 202.8], [1072.6, -131.5, 199.6], [1034.7, -144.1, 196.1], [999.6, -163.2, 192.4], [966.7, -186, 188.6], [934.6, -209.8, 184.7], [900.9, -231.5, 180.8], [864, -246.6, 176.8], [824.3, -250.4, 173], [785.9, -240.1, 169.3], [753.3, -217.2, 165.8], [725.6, -188.3, 162.6], [699.7, -157.8, 159.6], [672.6, -128.3, 157], [641.1, -103.8, 154.7], [603.7, -90.5, 152.9], [563.8, -92, 151.5], [524.9, -101.1, 150.5], [487.4, -114.9, 150.1], [451, -131.6, 150], [414.9, -149, 150], [378.1, -164.6, 150], [339.7, -175.8, 150]],
      th: { small: [['lanternStand'], ['bamboo'], ['bonsai'], ['basket'], ['crates'], ['stool']], scenery: 'piliers', roadTex: 'routePiliers', shoulder: ['shoulder', '#8f7856', '#6b5638', '#c2ab82', '#a5905f'], bevel: 1, gloss: 0.02, fog: 0xcfe2ea, fogD: [200, 2300], isFar: 5000, haze: [[2, 17, 0.78], [17, 59, 0.62], [63, 98, 0.66]], dust: [0.9, 0.82, 0.68], seaSpray: [[81, 84, 0.4]], sky: [[0, '#4f93cf'], [0.4, '#99c4e0'], [0.5, '#cfe2ea'], [1, '#cfe2ea']], stars: 0, tun: { ...G.MAPS.find(m => m.id === 'barrage').th.tun, fog: 0x1c2622, tex: ['tunMurPiliers', 'tunVoutePiliers'], ground: ['#262c30', '#2f383d', '#ece4d2', '#ece4d2', '#262c30', '#262c30'], without: ['gates'] },
        orb: { dir: [-0.5, 0.6, 0.5], col: '#fff4d8', shadows: '#fff4d8', imgSize: 200, spokes: 0.7 }, hemi: [0xdcecff, 0x86a07a, 1], sun: [0xfff0d0, 0.9], headlights: 0, bloom: 0.03, scan: 0.05,
        chev: 1, chevK: 0.0125, wallH: 0, guardM: 0, shadows: { soft: 1 }, road: ['#343e44', '#414c52', '#ece4d2', '#ece4d2', '#343e44', '#343e44', false], intoWall: ['#e3dcc0', '#b6aa8f', '#9b9a7e', '#687c65'], startLine: [0xed8f89, 0xf0e8d8, '#f0e8d8'],
        hud: { y: '#fff6dc', c: '#9ad88a', r: '#ff5040', backdrop: 'rgba(26,40,36,.9)', edge: { top: 'rod', bottom: 'rod', ends: '#f0c050' }, gauge: 'bamboo', lit: '#7cc850', split: 0, jp: '圈' } } }; }
  // Lunar Outpost, layout V3: ?map=lune
  // Layout drawn for the game, one control point every 40 m (x east, z = -north, altitude), clockwise, about 5300 m: the start in the middle of a 300 m straight, in the base (22 m wide, pts 129-6),
  // chicane between two impacts and relay hairpin (12-34), a winding ridge round the great eastern crater by the north (34-66), a hairpin (67) and a 220 m run-up to the rim, raised 3 m at its end (jumps): the jump,
  // from 73 m down to -30 m. grav 8 and evenJump: 5.7 s in the air at 216 km/h, to the centre of the crater; 310 m at 100 km/h. The crater is an arena (place, driven anywhere): a flat floor with small craters (dents)
  // and the foot of its wall (bowls); from the lip on, the ribbon is at floor level and the bowl makes the ground. Run-up, centre and way out are on one line: the tunnel leaves from the floor and goes under the wall
  // (tun, pts 91-99), then the south basin and its ramp (99-116); the two craters do not touch (rims 30 m apart) and the way back.
  if (id === 'lune') {
    G.MAP_DEF = { id: 'lune', label: 'LUNAR OUTPOST', W: 9, wide: [[129, 6, 11], [78, 81, 25]], dial: [132, 274], grip: 21, sc: 1, tun: [91, 99], hotList: [73, 91], sect: [77, 99], amb: [[1, 89], [101, 131]], lookAhead: 1, car: car({ label: 'SELENE MOLAB-1', ratios: [3.2, 1.9, 1.3, 1], final: 2.9, wheel: 0.45, mass: 1500, idle: 600, red: 6000, cd: 0.3, area: 2.6, tq: [0, 680, 790, 815, 790, 735, 630, 0, 0], trac: 12, grip: 1.15, rwd: 0, sound: 1.6, engine: 'rot', look: { type: 'molab', col: 0xe8e2d0 } }), radio: RADIO[id],
      grav: 8, loft: [0.4, 1.5], fallCam: 1, evenJump: [48, 1.4, 0.5], jumps: [[77, 40, 3]], place: { c: [470, -200], r: 320, a: -1.8948, piers: [[228.3, -16.75, 27.8, 4.25], [228.3, 10.75, 27.8, 4.25]] }, bowls: [[470, -200, 200, 360, 100, 2.5, 240, 580, -543, 27]], dents: [[493, -200, 10, 2.2], [440, -227, 13, 2.9], [475, -148, 16, 3.5], [508, -249, 19, 4.2], [401, -188, 34, 7.5], [536, -158, 25, 5.5], [448, -282, 11, 2.4], [428, -119, 14, 3.1], [561, -233, 17, 3.7], [375, -239, 20, 4.4], [516, -102, 23, 5.1], [504, -308, 26, 5.7], [368, -141, 12, 2.6], [589, -174, 34, 7.5], [397, -304, 18, 4], [453, -70, 21, 4.6], [573, -287, 24, 5.3], [331, -206, 10, 2.2], [571, -99, 13, 2.9], [463, -347, 16, 3.5], [374, -84, 19, 4.2], [623, -221, 22, 4.8], [341, -290, 34, 7.5], [505, -43, 11, 2.4], [552, -343, 14, 3.1], [310, -149, 17, 3.7], [625, -128, 20, 4.4], [630, -284, 12, 2.6]],
  // Four humps on the road (points 20, 72, 112 and 121, raised 1.8 m): under a second in the air each, where the road ahead lets the car land straight.
      pts: [[-525, 340, 18], [-538.3, 303.6, 18], [-551.5, 266.7, 18], [-566.2, 230.2, 18], [-584.5, 195.2, 18.1], [-607.3, 162.2, 18.4], [-634.8, 130.9, 18.7], [-665, 105, 19], [-700.6, 87.8, 19.7], [-739.2, 76.3, 20.4], [-775, 60, 21.1], [-803.1, 31.5, 22.7], [-824.4, -2.2, 24.3], [-845.7, -36.4, 25.9], [-867.2, -69.1, 27.7], [-883.8, -107.6, 29.5], [-878.6, -144.3, 31.5], [-857, -178, 33.7], [-832.9, -210.5, 35.8], [-812.3, -245.5, 38.2], [-791.6, -279, 42.3], [-765.2, -310.8, 43], [-738.7, -337.7, 45.5], [-706.4, -365.9, 48], [-674.6, -388.5, 50.4], [-639.8, -409.9, 52.5], [-606.1, -426.9, 54.6], [-566, -439.2, 56.7], [-526.9, -438.6, 58.1], [-487.8, -428, 59.4], [-451.9, -414.5, 60.7], [-415.9, -398.7, 61.4], [-382.2, -378.5, 62.1], [-344.2, -358.2, 62.7], [-306.5, -353.9, 63.2], [-270.1, -371, 63.6], [-242.1, -397.7, 64], [-219.2, -431.3, 64.1], [-200.7, -467.5, 64.2], [-183.2, -500.1, 64.4], [-158.4, -533.1, 64.5], [-120.7, -550.3, 64.6], [-83.2, -550.2, 64.7], [-42, -549.4, 64.9], [-4.7, -564.4, 65], [16.2, -597, 65.3], [31, -634.2, 65.5], [46.5, -670.6, 65.8], [72.9, -701.9, 66], [108.7, -710.9, 66.1], [150.5, -709.8, 66.3], [191, -709.7, 66.4], [224.9, -724.4, 66.5], [242.6, -760.9, 66.7], [251.2, -798.5, 66.8], [263, -837.8, 66.9], [289.1, -865.2, 67.1], [329.2, -874, 67.3], [371.3, -875, 67.6], [410.8, -875.2, 67.8], [447.9, -884.6, 68.1], [458.2, -922.8, 68.4], [485.9, -945.5, 68.6], [525.6, -951.9, 68.7], [565.8, -952.6, 68.9], [604.4, -947.3, 69.1], [644.4, -937.2, 69.2], [679.6, -917.4, 69.4], [691, -880.4, 69.6], [680.7, -842.5, 69.7], [666.3, -806.5, 69.8], [651, -767.8, 69.9], [639.2, -731.2, 71.8], [627.8, -694.6, 70], [615.6, -655.6, 70], [603.2, -616.3, 70], [591.5, -579.4, 70], [578.7, -539, 70], [566.8, -502, -30], [554, -462.8, -30], [542.1, -426.1, -30], [530.4, -388.8, -30], [517.8, -348.5, -30], [506.1, -311.1, -30], [493.8, -273.3, -30], [481.5, -235.6, -30], [469.2, -197.4, -30], [456.8, -158.3, -30], [445.2, -121.4, -30], [432.3, -81.1, -30], [420.2, -43.8, -30], [409, -9, -30], [396.7, 27.9, -29.7], [383.2, 67.3, -29.4], [371, 103.2, -29], [358.8, 139.5, -28.7], [345.4, 181, -28.4], [333.3, 222.1, -28.1], [325.5, 261.6, -28], [342.1, 295.7, -28], [367.4, 324.6, -27.2], [395.4, 352.7, -26.4], [409.4, 391.4, -23.8], [407, 431.1, -20], [390.7, 466.3, -16.3], [364.8, 495.2, -13], [333.8, 519.2, -9.8], [297.2, 535.8, -6.5], [255.5, 540.2, -3.2], [217.4, 536.9, 0.1], [178.6, 527.9, 3.5], [142.6, 509.7, 6.6], [112.7, 482.8, 11.6], [82.4, 456.6, 12.9], [47.9, 434.3, 15.4], [14.7, 415, 17.8], [-22.4, 399.2, 20], [-61.7, 390.5, 20], [-102, 391.9, 20], [-138.4, 406.3, 19.1], [-172.4, 429.7, 18], [-204, 452.8, 18.6], [-234.4, 478.6, 15.5], [-266.1, 502.2, 14.2], [-304.2, 514.7, 14.4], [-344.9, 519.4, 14.8], [-383.5, 520.8, 15.3], [-424.4, 517, 15.8], [-455.6, 495.1, 16.4], [-475.6, 460.5, 17.1], [-493, 424.2, 17.6], [-508.1, 385.4, 17.8]],
      th: { small: [['pod'], ['tank'], ['probe'], ['reel']], scenery: 'lune', bevel: 1, fog: 0x0a0d16, fogD: [2500, 9000], isFar: 6000, sky: [[0, '#010103'], [1, '#010103']], stars: 90,
        orb: { dir: [-0.6, 0.5, 0.5], col: '#ffffff', shadows: '#ffffff', imgSize: 120, spokes: 0.35 }, hemi: [0x7c8eb4, 0x6c7288, 0.6], sun: [0xffffff, 1.1], headlights: 0, bloom: 0.03, scan: 0.05, gloss: 0.02,
        dust: [0.6, 0.62, 0.68], dustBallistic: { grav: 0.4, rate: 90, size: 0.15, up: 3.5 }, vacuum: 1, // no air: grains on parabolas instead of a dust plume (game.js), no wind roar and a silent cabin in flight (audio.js); the life of the map is scenery-lune-vie.js
        chev: 1, chevK: 0.0125, chevExcept: [[77, 91]], withoutCones: 1, guardM: 0, wallH: 1.1, road: ['#23262d', '#2c3038', '#e8e2d0', '#e8e2d0', '#23262d', '#23262d', false], intoWall: ['#e8e2d0', '#747988', '#d78a40', '#526c80'], startLine: [0xd78a40, 0xe8e2d0, '#e8e2d0'],
        tun: { tex: ['tunMurLune', 'tunVouteLune'], without: ['gates', 'lamps'], ground: ['#23262d', '#2c3038', '#e8e2d0', '#e8e2d0', '#23262d', '#23262d'], wallMeshes: ['#6fabc6', '#6fabc6'], wallFace: ['#b8b2a2', '#efe6d4', '#df8c40', '#3b3e4b'], ceiling: ['#3b3e4b', '#6fabc6', '#6fabc6', '#efe6d4'],
          fog: 0x101521, portal: 0xdf8c40, neons: [0x6fabc6, 0xdf8c40], hull: 80 },
        hud: { y: '#ffffff', c: '#f0cc60', r: '#ff5a3a', backdrop: 'rgba(36,38,46,.92)', edge: { frame: '#b8b8b4', bolt: '#e0e0da' }, gauge: 'orbit', split: 0, jp: null } } }; }
  // Sunken Highway, layout 7 (round 4): ?map=autoroute. Scenery: src/maps/autoroute/.
  // Drawn on a street grid of 110 m (x east, z = -north, altitude above the water at 0); the route is what is left open in a city whose other streets are blocked.
  // A car touches the road's own walls (M.wide), on which the scenery draws a barrier, a parapet, a bank or the wrecks piled round the outside of a bend, without a gap, past the closed crossroads too (edge() in scenery-autoroute.js),
  // and the wrecks and heaps of `obst`, all at a slant to the traffic so that they turn it aside and never stop it. Everything else stands behind the edge: `decor` lists the blocks and the big things by footprint, for the scenery only (sim.js ignores it; tests/test-maps.js checks that none reaches into the lane).
  // Lap: boulevard heading east under the motorway (row 0); the flooded district, six street corners driven through 30 cm of water (eauA to eauB, surf 'damp'); slip road onto the one carriageway left of a motorway,
  // summit 20 m over the boulevard, the fallen span back down to row 2; the street has caved into the tram line built just under it: it sags, breaks, and the car falls onto its slabs (bord; jumps: [] switches the flight physics on);
  // a double-track tram line in its cut-and-cover box, its trams in sidings behind a low wall, a stop, and from the stop on (portail) its open trench, curving and climbing to the boulevard (tremie); its rails run on down the boulevard, the lane on them.
  if (id === 'autoroute') { const P = [], K = {}, O = [], G0 = 110, PI = Math.PI;
    // the path. L: straight to (x, z, y), a point every 30 m at most; A: arc of centre (ox, oz) from angle a0 to a1 (degrees, x = ox + R cos, z = oz + R sin) in m steps; C: quarter turn of a street corner (cx, cz) to (x, z). A name records the index of the point in K
    const L = (x, z, y, name) => { const a = P[P.length - 1]; if (a) { const m = Math.ceil(Math.hypot(x - a[0], z - a[1]) / 30); for (let i = 1; i < m; i++) P.push([+(a[0] + (x - a[0]) * i / m).toFixed(1), +(a[1] + (z - a[1]) * i / m).toFixed(1), +(a[2] + (y - a[2]) * i / m).toFixed(2)]); } if (name) K[name] = P.length; P.push([x, z, y]); };
    const A = (ox, oz, R, a0, a1, m, y, name) => { const a = P[P.length - 1]; for (let i = 1; i <= m; i++) { const t = (a0 + (a1 - a0) * i / m) * PI / 180; if (i === m && name) K[name] = P.length; P.push([+(ox + R * Math.cos(t)).toFixed(1), +(oz + R * Math.sin(t)).toFixed(1), +(a[2] + (y - a[2]) * i / m).toFixed(2)]); } };
    const C = (cx, cz, x, z, y, name) => { const a = P[P.length - 1]; P.push([+(cx + (a[0] + x - 2 * cx) * 0.2929).toFixed(1), +(cz + (a[1] + z - 2 * cz) * 0.2929).toFixed(1), +((a[2] + y) / 2).toFixed(2)]); L(x, z, y, name); };
    const DECK = [[-211, 12], [-184.9, 12.4], [-158.3, 13.3], [-131.6, 14.7], [-105, 16.2], [-80, 17.6], [-62.5, 18.7], [-36.2, 19.6], [-10, 20], [16.3, 20], [42.5, 18.5], [68.8, 15.6], [95, 14], [122.7, 12.2], [150.5, 8.2], [178.3, 4.1], [206, 2.4]]; // the motorway's long profile: [z, altitude]
    L(-280, 0, 2.5, 'depart'); L(190, 0, 2.5); L(222, 0, 2.1); L(253, 0, 1.5); L(284, 0, 1); L(316, 0, 0.1);
    C(330, 0, 330, -14, -0.3, 'eauA'); L(330, -96, -0.3); C(330, -110, 344, -110, -0.3); L(426, -110, -0.3); C(440, -110, 440, -124, -0.3); L(440, -206, -0.3); C(440, -220, 426, -220, -0.3); L(344, -220, -0.3); C(330, -220, 330, -234, -0.3); L(330, -316, -0.3);
    C(330, -330, 316, -330, -0.2, 'eauB'); L(288, -330, 0.4); L(260, -330, 1.3); C(246, -330, 246, -316, 1.7, 'rampe'); L(246, -276, 4.9); A(183, -276, 63, 0, 31, 3, 8.4); A(291, -211, 63, 211, 180, 3, 12, 'fusion');
    DECK.slice(1).forEach(([z, y], i) => L(228, z, y, i === 12 ? 'travee' : i === 15 ? 'sol' : 0));
    // (round 5) the right turn at the foot of the fallen span is a 22 m arc; the street then sags 1.8 m over its last 30 m (a car at full speed leaves the edge going down, not up) and breaks off over the tram line's cut-and-cover trench (floor 6 m under the street), which runs under row 2 and column -4,
    // through a stop, and comes out into an open trench that curves east and climbs 6 % to the boulevard
    A(206, 206, 22, 0, 90, 6, 2.5, 'virage'); L(180, 221.5, 2.3); L(171, 220.4, 1.95); L(162, 220, 1.4); L(156, 220, 0.95); L(153, 220, 0.7, 'bord'); L(150, 220, -1.5); L(146, 220, -1.8); L(120, 220, -2.9); L(93, 220, -3.5); L(60, 220, -3.5, 'bouche'); L(-400, 220, -3.5);
    A(-400, 180, 40, 90, 180, 6, -3.5); L(-440, 166, -3.5, 'station'); L(-440, 64, -3.5, 'portail'); A(-400, 64, 40, 180, 270, 6, 0.35); L(-365, 24, 2.5, 'tremie'); A(-365, -26, 50, 90, 49.5, 2, 2.5); A(-300, 50, 50, 229.5, 270, 2, 2.5);
    // the big things of the scenery: ob(label, x, z, half-width, half-length, ry, y, height). real() in scenery-autoroute.js builds what the label names inside the footprint. All behind the edge of the lane
    const cL = i => i === 2 ? 20 : 11, cR = i => i === 2 ? 38 : 11, rw = j => j === 0 ? 17 : 11; // half-widths from a street's axis to its facades: the boulevard is row 0, the motorway runs above column 2 (its slip road on the east side)
    const cY = x => { const t = Math.min(1, Math.max(0, (x - 180) / 140)); return 2.5 - 1.8 * t * t * (3 - 2 * t); }, HH = (v, k) => { const x = Math.sin(v * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
    const ob = (label, x, z, hx, hz, ry = 0, y = cY(x), ht = 0) => O.push([+x.toFixed(2), +z.toFixed(2), hx, hz, +ry.toFixed(3), +y.toFixed(2), label, ht]);
    // every city block near the route (the block south-west of the start is cut back on two sides, the tram line comes out round its corner in the open; the one south of the hole on its street side, the lane swings wide there); the old park keeps its low wall
    for (let i = -4; i <= 4; i++) for (let j = -4; j <= 2; j++) { const x0 = i === -4 && j === 0 ? -392 : i * G0 + cR(i), x1 = (i + 1) * G0 - cL(i + 1), z0 = i === -4 && j === 0 ? 34 : i === 1 && j === 2 ? 238 : j * G0 + rw(j), z1 = (j + 1) * G0 - rw(j + 1); ob(i === -2 && j === -1 ? 'PARC' : 'ILOT', (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2); }
    // bar: what closes the arm ('N', 'S', 'E', 'W') of the crossroads (i, j) that the route does not take, across the whole street, behind the edge of the lane (its front 3.5 m inside the mouth in the boulevard)
    const bar = (i, j, arm, label, ht, dp = 8) => { const ns = arm === 'N' || arm === 'S', sg = arm === 'N' || arm === 'W' ? -1 : 1, wd = ns ? cL(i) + cR(i) : 2 * rw(j), front = Math.max((ns ? rw(j) : sg > 0 ? cR(i) : cL(i)) - 3.5, j === 0 ? 12 : 10.6);
      const x = ns ? i * G0 + (cR(i) - cL(i)) / 2 : i * G0 + sg * (front + dp / 2), z = ns ? j * G0 + sg * (front + dp / 2) : j * G0; ob(label, x, z, wd / 2, dp / 2, ns ? (sg < 0 ? PI : 0) : sg * PI / 2, cY(x), ht); };
    // tram(x, z, ry, y): a tram of the line, three sections (2.65 x 9.4 m), from the centre of its first section on along ry
    const tram = (x, z, ry, y) => { for (let k = 0; k < 3; k++) ob('TRAM ' + 'ABC'[k], x + Math.sin(ry) * 9.7 * k, z + Math.cos(ry) * 9.7 * k, 1.33, 4.7, ry, y, 3.4); };
    bar(-3, 0, 'N', 'BARRAGE MILITAIRE', 4); ob('IMMEUBLE EFFONDRE', -381, -4, 16, 7, -PI / 2, 2.5, 9); ob('BARRICADE', -330, 42, 11, 4, 0, 2.5, 3); bar(-2, 0, 'N', 'BARRAGE MILITAIRE', 4); bar(-2, 0, 'S', 'BARRAGE MILITAIRE', 4);
    bar(-1, 0, 'N', 'TRAM EN TRAVERS', 4); bar(-1, 0, 'S', 'BARRICADE', 3); bar(0, 0, 'N', 'IMMEUBLE EFFONDRE', 9); bar(0, 0, 'S', 'RUE AFFAISSEE', 2); bar(1, 0, 'N', 'EPAVES EMPILEES', 3); bar(1, 0, 'S', 'TRAM EN TRAVERS', 4);
    bar(2, 0, 'N', 'CONVOI MILITAIRE', 3.5); bar(2, 0, 'S', 'ECHAFAUDAGE EFFONDRE', 5); bar(3, 0, 'E', 'IMMEUBLE EFFONDRE', 10); bar(3, 0, 'S', 'BARGE ECHOUEE', 5);
    bar(3, -1, 'N', 'BUS RENVERSE', 3.2); bar(3, -1, 'W', 'BUS', 3, 4); bar(4, -1, 'E', 'QUAI EFFONDRE', 3); bar(4, -1, 'S', 'ARBRE TOMBE', 4); bar(4, -2, 'N', 'IMMEUBLE EFFONDRE', 9); bar(4, -2, 'E', 'BARGE ECHOUEE', 5);
    bar(3, -2, 'W', 'CAMION', 3, 4); bar(3, -2, 'S', 'CAMION RENVERSE', 3.6); bar(3, -3, 'N', 'EPAVES EMPILEES', 3); bar(3, -3, 'E', 'CAMION CITERNE', 4);
    ob('BARRAGE MILITAIRE', 230.5, -326, 4, 15, 0, 1.7, 4); ob('BUS RENVERSE', 247, -345, 11, 4, 0, 1.7, 3.2);                                          // the foot of the slip road: row -3 is closed under the motorway, the only way on is up
    // the foot of the fallen span (crossroads 2, 2): the west carriageway lies in rubble on one side, a building on the other; south and east are buried
    ob('EBOULIS', 207.5, 188, 7.5, 18, 0, 2.5, 5); ob('EBOULIS', 249, 188, 9, 18, 0, 2.5, 4); ob('IMMEUBLE EFFONDRE', 250, 221, 13, 10.5, PI / 2, 2.5, 10); ob('TRAVEE EFFONDREE', 232, 247, 26, 6, 0, 2.5, 6);
    // a road-works arrow board, still flashing, behind the edge where the boulevard ends and straight ahead of the fallen span
    ob('FLECHE CHANTIER G', 336.5, 4.5, 1.3, 0.7, PI / 2 - 0.1, 0, 4); ob('FLECHE CHANTIER D', 229.5, 239.6, 1.3, 0.7, 0, 2.5, 4);
    // under the break of the motorway north of the slip road: the span that fell (built by the bridge's file)
    ob('TRAVEE TOMBEE', 214.5, -233, 9, 22, 0, 1.8, 6);
    // the pavements of the boulevard, behind the barrier. The checkpoint (x = -240 to -140) and what the army left at it
    ob('CAMION MILITAIRE', -212, -14.4, 4.6, 1.3); ob('MIRADOR', -190, -14.6, 1.6, 1.6); ob('TENTE MILITAIRE', -196, 14.6, 2.7, 4.1, PI / 2); ob('GUERITE', -150, 14, 1.8, 1.8); ob('SACS', -172, -13.4, 4, 0.6);
    ob('EBOULEMENT', 0, -14.4, 15, 2.6, PI, 2.5, 5); ob('EBOULEMENT', 286, 14.4, 16, 2.6, 0, cY(286), 5);                                              // the facades fallen from the north side and, where the road dips to the water, from the south side
    ob('BUS RENVERSE', 150, 14.2, 5.9, 1.6, 0, 2.5, 3.2); for (let k = 0; k < 8; k++) { const x = 126 + k * 7; if (Math.abs(x - 150) > 9) ob('VOITURE', x, 14.2 + HH(k, 1), 1, 2.4, PI / 2 + (HH(k, 2) - 0.5) * 0.3); } // the wrecks the army pushed off the road before the motorway bridge
    // the trams of the line pushed off their rails, against the facades
    tram(-90, 14.6, PI / 2, 2.5); tram(26, -14.6, PI / 2, 2.5); tram(170, -14.6, PI / 2, 2.5);
    const free = (x, z, r) => !O.some(o => o[6] !== 'ILOT' && Math.abs(o[0] - x) < o[2] + o[3] + r && Math.abs(o[1] - z) < Math.min(o[2], o[3]) + r);
    // the boulevard's two rows of trees, one every 28 m (none at the crossroads, in the checkpoint or under the motorway), a lamp post for one tree in four, the masts of the overhead wire
    for (let x = -296, n = 0; x <= 320; x += 28) if (Math.abs(x - Math.round(x / G0) * G0) > 16 && Math.abs(x - 229) > 30 && (x < -240 || x > -140)) for (const z of [-15.5, 15.5]) if (free(x, z, 0.6)) { n++; ob('ARBRE', x, z, 0.55, 0.55, 0, cY(x), 13 + 6 * HH(n, 1)); if (n % 4 === 1 && free(x + 14, z, 0.4)) ob('LAMPADAIRE', x + 14, z * 0.94, 0.3, 0.3, z > 0 ? PI / 2 : -PI / 2); }
    for (let x = -264; x < 300; x += 56) for (const z of [-14.2, 14.2]) if (free(x, z, 1.5)) ob('MAT TRAM', x, z, 0.3, 0.3, z > 0 ? PI / 2 : -PI / 2);
    // what else stands behind the barrier, a place every 14 m on each side, more than half of them bare: brush, fallen masonry, a wreck against the wall; reeds along the flooded streets
    const side = (ax, c, a0, a1, wet) => { for (let u = a0; u <= a1; u += 14) for (const sd of [-1, 1]) { const v = Math.round(u * 3 + c * 7 + sd), r = HH(v, 1), o = c + sd * (wet ? 10.8 : 14.6), [x, z] = ax === 'x' ? [u, o] : [o, u], e = Math.abs(u - Math.round(u / G0) * G0); if (e < (wet ? 30 : 19) || !free(x, z, 2)) continue;
      if (wet) { if (r < 0.4) ob('ROSELIERE', x, z, ax === 'x' ? 2.6 : 0.35, ax === 'x' ? 0.35 : 2.6, 0, -0.3); } else if (r < 0.2) ob('BUISSON', x, z, 1.5, 1.5); else if (r < 0.3) ob('GRAVATS', x, z, 1.6, 1.6); else if (r < 0.46) ob('VOITURE', x, z, 1, 2.4, PI / 2 + (HH(v, 2) - 0.5) * 0.3); } };
    side('x', 0, -303, 310, 0); side('z', 330, -96, -14, 1); side('x', -110, 344, 426, 1); side('z', 440, -206, -124, 1); side('x', -220, 344, 426, 1); side('z', 330, -316, -234, 1);
    // the tram line under cover: three trams left in the sidings of the box (scenery-autoroute-metro.js opens its wall there, behind a low one)
    tram(0, 228.9, -PI / 2, -3.5); tram(-150, 211.1, -PI / 2, -3.5); tram(-316, 228.9, -PI / 2, -3.5);
    // under the street, the two banks of fallen ground that funnel the cave into the tram line's box, drawn from the road's own walls
    for (const sd of [-1, 1]) ob('TALUS', 125, 220 + sd * 23, 28, 12, 0, -2);
    // what narrows the lane (M.obst, solid): wrecks and heaps left at a slant, never across it. seg: a straight of the route from (ox, oz) along (dx, dz), its half-width w.
    // lean: run into the edge, side sd (1 = right): the corner that faces the traffic touches the parapet, the whole of it stays on the road side, its slanted flank leads the car back to the middle. into: metres pushed further into the lane (a heap: negative, it lies against the wall).
    // mid: a wreck alone in the middle of the lane, `lat` metres off the axis, at a slant (M.prow turns the push of its end to the side the car is on)
    const W = [], seg = (ox, oz, dx, dz, w, y) => {
      const put = (label, u, q, hx, hz, deg, ht) => { const a = deg * PI / 180, ex = dx * Math.cos(a) + -dz * Math.sin(a), ez = dz * Math.cos(a) + dx * Math.sin(a); W.push([+(ox + dx * u - dz * q).toFixed(2), +(oz + dz * u + dx * q).toFixed(2), hx, hz, +Math.atan2(ex, ez).toFixed(3), typeof y === 'function' ? +y(u).toFixed(2) : y, label, ht]); };
      const lean = (label, u, sd, hx, hz, deg, into = 0, ht = 1.5) => { const a = deg * PI / 180; put(label, u, sd * (w - 0.05 - into - Math.sin(a) * hz - Math.cos(a) * hx), hx, hz, -sd * deg, ht); };
      return { lean, mid: (label, u, lat, hx, hz, deg) => put(label, u, lat, hx, hz, deg, 1.5) }; };
    // the boulevard, from the start to the water: the convoy, the bus and the trams that never got through (nothing stands in the flooded streets)
    { const { lean, mid } = seg(0, 0, 1, 0, 11, cY), car = (u, sd, deg = 20) => lean('VOITURE', u, sd, 0.95, 2.4, deg);
      lean('CAMION MILITAIRE', -178, -1, 1.25, 4.5, 16); car(-150, 1, 23); car(-124, 1, 15); mid('VOITURE', -98, -1.5, 0.95, 2.4, 18); car(-66, 1, 21); lean('BUS', -46, -1, 1.5, 5.8, 14);
      lean('TRAM A', -4, 1, 1.4, 5.1, 15); car(26, -1, 24); mid('VOITURE', 44, 1.8, 0.95, 2.4, -20); lean('CAMION', 84, -1, 1.3, 7, 12); car(126, 1, 17); car(148, -1, 22); mid('VOITURE', 170, -1.5, 0.95, 2.4, 16);
      car(202, 1, 18); car(222, -1, 23); lean('BUS', 248, -1, 1.5, 5.8, 13); }
    // the motorway deck, 14 m wide: cars that ran into the parapet
    { const dY = u => { const z = u, i = Math.max(1, DECK.findIndex(q => q[0] > z)), [a, b] = [DECK[i - 1], DECK[i]]; return a[1] + (b[1] - a[1]) * (z - a[0]) / (b[0] - a[0]); }, { lean } = seg(228, 0, 0, 1, 7, dY); for (const [z, sd, deg] of [[-140, 1, 22], [-92, -1, 17], [-44, 1, 24], [6, -1, 19], [40, 1, 21]]) lean('VOITURE', z, sd, 0.95, 2.4, deg); }
    // the tram line: trams off their rails, leaning on a wall, and places where the roof and the wall came down, on one side then the other
    { const line = q => { const { lean } = q; return { fall: (u, sd, l = 4) => lean('EBOULEMENT VOUTE', u, sd, 1.5, l, 17, -0.9, 2.2), rame: (u, sd, k, deg = 13, into = 0) => lean('RAME ' + k, u, sd, 1.4, 5.1, deg, into, 3.4) }; };
      const { fall, rame } = line(seg(0, 220, -1, 0, 6.5, -3.5));
      fall(-22, 1); rame(22, -1, 'A'); fall(56, 1, 4.6); fall(96, -1); rame(136, 1, 'C', 12); fall(172, -1, 4.6); fall(206, 1); rame(250, -1, 'A', 14); fall(288, 1, 4.6); fall(322, -1); rame(362, 1, 'B', 12);
      const st = line(seg(-440, 0, 0, -1, 6.5, -3.5)); st.fall(-146, 1); st.rame(-104, -1, 'A', 11); }
    G.MAP_DEF = { id: 'autoroute', label: 'SUNKEN HIGHWAY', W: 7, wide: [[K.tremie + 2, K.eauA - 1, 11], [K.eauA - 1, K.rampe, 9.5], [K.virage, K.bord + 3, 10], [K.bouche + 2, K.portail, 6.5]], decor: O, obst: W, prow: 0.35, dial: [100, 193], grip: 21, sc: 1, tun: [K.bouche, K.portail], jumps: [], hotList: [K.fusion, K.sol], sect: [K.eauA, K.bord], amb: [[1, P.length - 2]], lookAhead: 1, surf: { zones: [[K.eauA, K.eauB, 'damp']] },
      car: car({ label: 'BISON 1500', ratios: [3.71, 2.16, 1.37, 1.0, 0.77], final: 3.9, wheel: 0.31, mass: 1350, idle: 800, red: 6000, cd: 0.4, area: 2.1, tq: [0, 170, 230, 260, 280, 290, 280, 230, 0], trac: 9, rwd: 1, sound: 0.8, engine: 'v8', look: { type: 'bison', col: 0xd2ccba } }), radio: RADIO[id], // an old white pick-up, dirty (the running gear it had as a saloon)
      pts: P, key: K,
      th: { small: [['suitcase'], ['cart'], ['tyres'], ['drumRust'], ['planter'], ['binbags']], scenery: 'autoroute', bevel: 1, roadTex: 'routeAutoroute', gloss: 0.02, fog: 0xe8b888, fogD: [140, 1500], isFar: 4000, sky: [[0, '#4a6a94'], [0.3, '#c89a78'], [0.46, '#f0b878'], [0.5, '#f4cc98'], [1, '#f4cc98']], stars: 0,
        orb: { dir: [-0.8, 0.35, 0.3], col: '#ffe0a0', shadows: '#ffe0a0', imgSize: 200 }, hemi: [0xffe8c8, 0x5a6a4a, 1], sun: [0xffd8a0, 0.9], headlights: 0, headlightsTunnel: 2.4, bloom: 0.03, scan: 0.05,
        // life and atmosphere: soft shadow edges under the low sun, the eye adapting into the tube and out of it, haze over the flood, from the motorway and in the tube,
        // dead leaves behind the cars and spray in the flood (dust), the flooded lane seen wet (the scenery leaves the engine's roadway bare there), the water's drawing filtered
        shadows: { soft: 1 }, eye: { tun: 0.55 }, haze: [[K.eauA + 2, K.eauB - 1, 0.8], [K.fusion, K.travee + 2, 0.78], [K.bouche + 2, K.station + 4, 0.72]], skySeg: 32,
        dust: [0.62, 0.56, 0.46], leaves: [[0.72, 0.55, 0.2], [0.55, 0.4, 0.16], [0.4, 0.3, 0.14]], wetVisible: 1, reflectionWater: 1, smooth: ['eauAutoroute'],
        chev: 0, withoutCones: 1, guardM: 0, wallH: 0, road: ['#3e4146', '#3e4146', '#3e4146', '#3e4146', '#3e4146', '#3e4146', false], intoWall: ['#c8c2b0', '#9a9484', '#7a8a5a', '#6a6a60'], startLine: [0xe9b850, 0xf0e6c8, '#f0e6c8', 'startLineAutoroute'],
        tun: { ground: ['#33383a', '#33383a', '#33383a', '#33383a', '#33383a', '#33383a'], wallMeshes: ['#2c2a24', '#2c2a24'], wallFace: ['#2c3a34', '#3a4a40', '#4a5a4c', '#141a16'], ceiling: ['#1c1a16', '#2a2620', '#2a2620', '#2a2620'],
          fog: 0x2e3c34, portal: 0x8f8c82, neons: [0xd8e8c8, 0xd8e8c8], hull: 0, h: 5, without: ['walls', 'gates', 'lamps', 'lights'], day: 0.4 }, // the scenery builds the tram line's box
        hud: { y: '#fff2d8', c: '#48d0c0', r: '#ff6a3a', backdrop: 'rgba(10,39,49,.88)', edge: { frame: '#a8582e', top: 'vine', round: 1 }, gauge: 'drowned', split: 0, jp: null } } }; }
  // Aegean Cliffs V2: ?map=egee
  // Layout: one control point every 40 m (x east, z = -north, altitude): harbour at 8 m (pts 0-16), climb (16-50), perched village at 12 m wide (50-70), balcony (70-88), descent (88-0).
  // Area 51 / Signal Unknown: ?map=area51. Third layout, after the author's reviews of the V5 bible's line: 6.8 km on the service roads a real test base has.
  // Lap: start on the apron in front of the hangar doors, fire-alley chicane, weave between the docks of H1, the underground complex B1 in the mesa (lobby, reactor hall, labs, silo), the dish D1 in its bowl,
  // the array arm, radar hairpin on the ridge, then the final approach: 600 m straight down the extended axis of runway A through the munitions depot and the main gate, at a constant 8.7 %, the runway and its lights
  // dead ahead and seen from above; a right-hander before the threshold onto the taxiway, west connector, runway A sprint, high-speed exit, tight right back onto the apron.
  // The car is an invented twin-turbo DM-12 (370 hp, six gears, 300 km/h true).
  // pts every 30 m in plan metres (x = east, z = south); altitudes are a proposal: the whole airfield at 0, B1 18 m under the mesa foot, bowl of D1 (-12), radar ridge (+72). On runway A the road is the runway (60 m wide, no guardrail: the scenery lays the guardrails, th.wallH 0); elsewhere 20 m.
  if (id === 'area51') {
    G.MAP_DEF = { id: 'area51', label: 'SIGNAL UNKNOWN', W: 10, wide: [[179, 195, 30]], dial: [150, 280], grip: 21, sc: 1, tun: null, hotList: [32, 60], sect: [60, 149], amb: [[0, 219]], lookAhead: 1, car: car({ label: 'KELVIN DM-12', ratios: [3.17, 1.94, 1.38, 1.05, 0.83, 0.68], final: 3.65, wheel: 0.31, mass: 1230, idle: 900, red: 6800, cd: 0.35, area: 1.9, tq: [0, 250, 380, 450, 470, 465, 440, 390, 300], trac: 10, rwd: 1, sound: 0.9, engine: 'v8', look: { type: 'delorean', col: 0x9ca2aa } }), radio: RADIO[id],
      pts: [[2110, 768, 0], [2079.7, 767.9, 0], [2049.1, 768, 0], [2019.6, 766.5, 0], [1989.6, 770.6, 0.1], [1962.1, 781.8, 0.4], [1939.5, 801.7, 0.6], [1924.2, 826.9, 0.9], [1906.1, 850.5, 1.1], [1884.4, 871.3, 1.5], [1856.7, 881.6, 1.5], [1827.6, 876.6, 1.5], [1799.5, 866.1, 1.5], [1771.3, 875, 1.5], [1745.1, 890.4, 1.5], [1716.8, 894.7, 1.5], [1690, 880, 1.5], [1664.3, 865.6, 1.5], [1634.7, 869.5, 1.5], [1609.4, 884.1, 1.5], [1581.3, 894.1, 1.5], [1552.5, 885.6, 1.5], [1522.7, 882, 1.6], [1493.4, 884.4, 2], [1464.8, 894.5, 2.9], [1442.3, 913.8, 3.9], [1428.4, 940.3, 4.9], [1425.1, 969.5, 6.1], [1432.6, 999.2, 7.3], [1443.2, 1027.7, 8.2], [1457.7, 1053.2, 9.1], [1470.8, 1080.4, 9.2], [1475.5, 1110.1, 7.2], [1474.6, 1140, 4.2], [1466.7, 1168.1, 1.2], [1450.4, 1193.9, -1.5], [1428.1, 1213.1, -4.2], [1399.2, 1221.8, -7], [1369.5, 1225, -9.6], [1339.4, 1226.8, -12.6], [1309.8, 1231.6, -15.2], [1285.3, 1247, -17.1], [1270.2, 1273.5, -18.1], [1258.4, 1300.8, -18], [1234.3, 1318.3, -18], [1205.5, 1323.8, -18], [1177.3, 1314.4, -18], [1157.1, 1292.6, -18], [1148.5, 1264.3, -18], [1147.9, 1234, -18], [1139.7, 1205.9, -18], [1117.8, 1185.6, -18], [1088.5, 1178.5, -18], [1059, 1176.8, -18.1], [1028.5, 1177.8, -18.1], [998.9, 1178, -17.8], [969.1, 1179.3, -17.2], [939.9, 1187.5, -15], [914.5, 1203, -11.9], [888.1, 1215.7, -8.6], [858.3, 1219.7, -5.5], [827.2, 1219.7, -4.7], [798.2, 1217.1, -5.2], [768.8, 1211.7, -6], [739.8, 1203, -6.8], [712.1, 1191.3, -7.6], [686.6, 1175.5, -8.5], [664.7, 1155, -9.3], [638.8, 1139.7, -10], [609.6, 1141.9, -10.5], [580.8, 1149.1, -10.8], [550.1, 1148.4, -11.1], [521.8, 1141.6, -11.4], [493.3, 1130.7, -11.7], [467.2, 1114.6, -12], [447.8, 1092.9, -12.1], [433.3, 1066.6, -12.1], [423.5, 1037.9, -12.1], [420, 1008.3, -12], [424.4, 978.5, -11.8], [434.8, 949.9, -11.2], [449.9, 924.1, -10.6], [469.9, 903.3, -9.7], [496.5, 887.9, -8.6], [524.9, 877.7, -7.1], [553.3, 871.1, -5.2], [583, 869.9, -3.1], [612.3, 875.1, -0.8], [643.1, 878.7, 1.7], [671.5, 873.1, 4.2], [699.1, 861.3, 6.7], [722.9, 842, 9.2], [739, 817.3, 11.7], [750, 790, 14.2], [754.8, 759.7, 16.6], [755, 730, 19.1], [753.3, 700, 21.6], [752, 670, 24.1], [765, 643.7, 26.6], [771.1, 615.4, 29.1], [759.8, 587.3, 31.6], [751, 559, 34.1], [744.8, 529.3, 36.6], [732.6, 501.4, 39.1], [713.1, 479.9, 41.6], [688, 463.3, 44.1], [658.2, 455.4, 46.6], [628.4, 454.3, 49.1], [598.3, 455.8, 51.6], [569.6, 459.9, 54.1], [539.1, 466.7, 56.6], [510.2, 475, 59.1], [482.7, 484.5, 61.5], [455, 496.7, 64], [429.3, 512, 66.5], [405.6, 530.9, 69], [383.8, 551.4, 71.5], [363.9, 573.2, 74], [346.2, 598.1, 76.3], [322.2, 614.6, 78.1], [293, 614.8, 79.3], [271.3, 595.7, 79.7], [263, 566.6, 78.9], [261.7, 536.3, 77.3], [266, 507.5, 75.1], [273.2, 477.7, 72.4], [283.3, 449, 69.5], [298.6, 422.8, 66.6], [320.4, 401.7, 63.7], [347.8, 388.6, 60.8], [377.4, 381.8, 57.9], [407.8, 380, 55], [438.2, 380, 52.1], [468.7, 380, 49.2], [499.1, 380, 46.3], [529.5, 380, 43.4], [560, 380, 40.6], [590.4, 380, 37.7], [620.9, 380, 34.8], [651.3, 380, 31.9], [681.8, 380, 29], [712.2, 380, 26.1], [742.7, 380, 23.2], [773.1, 380, 20.3], [803.6, 380, 17.4], [834, 380, 14.5], [864.5, 380, 11.6], [894.9, 380, 8.8], [925.4, 380, 6.3], [955.8, 380, 4.1], [986.1, 381.9, 2.3], [1013.3, 395, 1.2], [1032.5, 418.4, 0.5], [1040, 447.7, 0.1], [1040.1, 478.1, 0], [1039.8, 508, 0], [1041.8, 538.3, 0], [1046.3, 567.5, 0], [1053.1, 596.9, 0], [1065, 625, 0], [1083, 648.2, 0], [1106.4, 667, 0], [1134.4, 679.1, 0], [1163.3, 683.6, 0], [1193.2, 686, 0], [1223.3, 686.5, 0], [1253, 680.4, 0], [1279.7, 666.6, 0], [1298.6, 644.5, 0], [1307.3, 616, 0], [1311.4, 586.1, 0], [1311.6, 555.4, 0], [1310.4, 524.8, 0], [1309.5, 495.9, 0], [1310.8, 466.3, 0], [1314, 436, 0], [1327.9, 410.2, 0], [1351.4, 391.2, 0], [1380.2, 382.5, 0], [1409.4, 379.1, 0], [1440.5, 377.8, 0], [1470.3, 377.7, 0], [1502.5, 378.3, 0], [1532.1, 378.9, 0], [1561.5, 379.6, 0], [1589.8, 380, 0], [1620.3, 380, 0], [1651.6, 380, 0], [1679.8, 380, 0], [1711.2, 380, 0], [1741.7, 380, 0], [1770.6, 380, 0], [1800, 380, 0], [1829.8, 379.6, 0], [1860.3, 378.8, 0], [1889.7, 379.2, 0], [1920.2, 382.1, 0], [1949.3, 388, 0], [1976.4, 400.3, 0], [2002.1, 417.6, 0], [2025.4, 436.2, 0], [2047.4, 455.6, 0], [2068.7, 477, 0], [2090, 499.4, 0], [2110, 520, 0], [2131.6, 541.6, 0], [2153.4, 563.4, 0], [2174.7, 584.7, 0], [2195.4, 605.3, 0], [2216.7, 625.5, 0], [2238.6, 647, 0], [2258.1, 670, 0], [2276, 693.9, 0], [2285.7, 721.3, 0], [2280.7, 750.9, 0], [2258.4, 769.6, 0], [2229.1, 775.1, 0], [2199.6, 773.6, 0], [2169, 769.9, 0], [2140, 768.7, 0]],
      th: { small: [['drumHazard'], ['boardWarn'], ['crates'], ['reel'], ['bush'], ['probe']], scenery: 'area51', bevel: 1, roadTex: 'routeArea51', gloss: 0.02, fog: 0x8a6aa8, fogD: [500, 3600], isFar: 5000, sky: [[0, '#2a2458'], [0.35, '#6451a0'], [0.5, '#dca16c'], [1, '#dca16c']], stars: 0,
        orb: { dir: [-0.7, 0.35, -0.4], col: '#ffd9a0', shadows: '#ffd9a0', imgSize: 200 }, hemi: [0xc8b8f0, 0xd69a72, 1], sun: [0xffd9b0, 0.8], headlights: 0, bloom: 0.05, scan: 0.05, haze: [[146, 200, 0.8]], tun: { fog: 0x141826, skyDay: 1 }, eye: { tun: 0.5 }, // tun: no engine tunnel (M.tun null); only the fog colour and the sky rule of the hall and the underground, which the scenery declares dark (tick.indoor, scenery-area51-vie.js)
        chev: 0, wallH: 0, road: ['#313a46', '#3d4650', '#e8e2d7', '#f2c37b', '#313a46', '#313a46', false], intoWall: ['#e8e9df', '#d69a72', '#a97459', '#708071'], startLine: [0xf5aa75, 0xe8e9df, '#e8e9df'],
        hud: { y: '#d0ffd8', c: '#4dff88', r: '#ff5a4a', backdrop: 'rgba(4,18,12,.9)', edge: { frame: '#2a7a48', scan: 'rgba(80,255,140,.06)', round: 1 }, gauge: 'scope', split: 0, jp: null } } }; }
  // Volcanic Island V2 "La Couronne Brisée": ?map=volcan. Car and radio of the pass. 14 m roadway, one point every 40 m: point k is PK k × 40 m.
  // Layout "through the crater" (6578 m), chosen by the author over the bible's 6906 m loop: the bible's road run the other way (sea on the right) from the harbour up Les Cendres and round La Couronne
  // (traced from its plan image), then a new road across the crater, in and out through its wall by two basalt galleries (points 101 to 106 and 112 to 117), and hairpins down to the quay.
  // tun: the north gallery; the engine has one tunnel per map, so the south-west one is built by scenery-volcan-cratere.js. The crater keeps a closed rim (scenery-volcan.js). 12 m roadway.
  // shoulder: earth beside the farms, the moor and the hairpins. None where the narrowness is the place (village, basalt cut) nor between the galleries: the south-west one is unknown to the engine, which would not close it there. One side only at the camp (tents at the left wall) and at the shore farm (sea on the right).
  // Chevrons only under 70 m of radius (chevK), and none from the first gallery to the last, where the walls guide (chevExcept). dial: the speedometer follows a narrow mountain road.
  if (id === 'volcan') {
    G.MAP_DEF = { id: 'volcan', label: 'VOLCANIC ISLAND', W: 6, shoulder: [[[12, 37, 5, 5], [37, 61, 5, 5], [73, 91, 5, 5], [91, 98, 0, 5], [121, 148, 5, 5], [148, 150, 5, 0]]], dial: [95, 289], grip: 21, sc: 1, tun: [101, 106], hotList: [96, 122], sect: [55, 122], amb: [[0, 100], [107, 163]], lookAhead: 1, car: car({ label: 'HEKLA EVO', ratios: [2.31, 1.42, 1.03, 0.79, 0.67, 0.61], final: 4.4, wheel: 0.3, mass: 1150, idle: 900, red: 7200, cd: 0.38, area: 1.9, tq: [0, 170, 270, 350, 380, 380, 360, 330, 270], trac: 11, rwd: 0, grip: 1.1, sound: 1.2, engine: 'l4', turbo: 1, look: { type: 'delta', col: 0xf2f0e6, stripes: 0xc8322a } }), radio: RADIO[id],
      pts: [
        [0, 0, 12], [40.3, 7, 12], [78.7, 14.9, 12], [118.8, 22.5, 12], [157.7, 27.9, 12.1], [198.4, 31.4, 12.3], [237.6, 32.8, 12.7], [278.5, 31.3, 13.3], [317.4, 26.7, 14.3], [357.7, 19.8, 15.6], [396.2, 11.9, 17.2], [435.9, 2.3, 19.3], [473.4, -9.2, 21.7], [511, -25.2, 24.8], [543.5, -47.5, 28.1], [564.1, -80.5, 31.8], [564.8, -119.8, 35.6], [548.1, -157.1, 39.7], [524.4, -188.4, 43.9], [497.8, -219.5, 48.4], [476.4, -252.3, 52.9], [468.9, -290.8, 57.4], [479.7, -330.1, 62.1], [503.4, -361.4, 66.4], [534.7, -385.1, 70.6], [571.6, -402.7, 74.8], [608.4, -416.3, 78.7], [646.4, -431.3, 82.7], [681.2, -449.5, 86.5], [713.7, -474.3, 90.5], [737.9, -505.1, 94.2], [751.2, -542, 97.9], [752.3, -582.9, 101.7], [739.6, -619.9, 105.3], [713.5, -649.2, 108.9], [679.8, -672.5, 112.5], [648, -695.4, 116.1], [620.4, -725.5, 119.7], [604.8, -761.5, 123.1], [604.8, -800.7, 126.6], [621.2, -838.1, 130.1], [646.9, -867.8, 133.4],
        [676.8, -893.2, 136.7], [708.8, -918.7, 140.1], [736.9, -946.1, 143.4], [758.3, -980.9, 146.7], [767.2, -1019.1, 149.8], [764.3, -1058.2, 152.9], [750.2, -1096.6, 156.1], [728.7, -1129.4, 159.2], [701, -1159.4, 162.3], [672, -1185.8, 165.2], [639.3, -1210.4, 168.2], [604.1, -1227.7, 171], [565.6, -1235.1, 173.8], [525.3, -1228.4, 176.7], [491.6, -1208.4, 179.5], [463.3, -1178.8, 182.4], [439.8, -1147.5, 185.3], [417, -1115.5, 188.3], [391.8, -1083.3, 191.4], [364.6, -1055.1, 194.5], [331.7, -1030.8, 197.7], [295.9, -1014.8, 200.8], [255.7, -1007.4, 204], [216.6, -1009.6, 207], [178.8, -1020.5, 209.9], [144, -1041.8, 212.9], [119.2, -1072.3, 215.6], [106.5, -1111.1, 218.3], [107.3, -1150.3, 220.7], [118.2, -1188, 222.9], [138.1, -1223.7, 225], [166.1, -1251.3, 226.8], [201.6, -1267.7, 228.3], [242, -1274.5, 229.6], [280.8, -1279.9, 230.6], [319.5, -1293.1, 231.3], [351.7, -1315.4, 231.6], [378.2, -1346.6, 231.5], [396.1, -1381.5, 231], [404.9, -1419.7, 230.2], [402.1, -1460.5, 229], [387.3, -1496.9, 227.6],
        [362.1, -1526.9, 225.8], [328, -1549.5, 223.8], [290.8, -1562, 221.6], [250, -1564.2, 219.2], [212, -1554.6, 216.7], [178.6, -1534, 214.2], [150.6, -1504.3, 211.5], [128.2, -1472, 208.9], [106.2, -1437.6, 206.2], [83.6, -1405.5, 203.6], [56.9, -1374.6, 200.9], [26.8, -1349.2, 198.3], [-10.1, -1332.5, 195.5], [-49.2, -1324.6, 192.7], [-87.4, -1313.1, 189.7], [-119.3, -1291.7, 186.5], [-142.7, -1257.7, 183.2], [-155.4, -1221.4, 180.2], [-160.7, -1180.7, 176.9], [-159.2, -1141.5, 173.7], [-152.5, -1101.2, 170.4], [-143.4, -1063, 167.3], [-133.6, -1024.8, 164.1], [-124.8, -984.9, 160.8], [-119.7, -946, 157.7], [-119.7, -904.7, 154.4], [-125.6, -865.8, 151.2], [-138, -828.7, 148.1], [-156.6, -792.2, 144.8], [-177.3, -758.5, 141.6], [-199.2, -725.7, 138.5], [-223.3, -692.7, 135.2], [-249, -661.1, 131.9], [-275.3, -632.4, 128.8], [-304, -603.5, 125.5], [-332.5, -576.4, 122.3], [-361.7, -549.1, 119.2], [-391.9, -523.2, 116], [-426.2, -501.7, 112.7], [-464.3, -488.6, 109.4], [-502.2, -477.5, 106.2], [-537.9, -459.3, 103],
        [-566.4, -430.6, 99.8], [-581, -395, 96.7], [-579.1, -355.5, 93.6], [-560.5, -320.6, 90.3], [-526.1, -300.2, 87], [-486.3, -291.1, 83.8], [-447.2, -283.9, 80.6], [-409.7, -273.6, 77.4], [-372.8, -256.4, 74.2], [-344.3, -228.8, 70.9], [-335.6, -191.3, 67.9], [-347.8, -152.8, 64.6], [-379.9, -130.5, 61.2], [-418.7, -121.8, 58.2], [-458, -115.4, 55.1], [-498.5, -110.1, 51.8], [-537.9, -110.8, 48.5], [-577.6, -116.8, 45.1], [-617.7, -116.5, 41.9], [-654.5, -103.2, 39.1], [-684.6, -76.6, 36], [-683.3, -39.8, 32.2], [-652.6, -12.7, 29.1], [-616.9, 1.8, 26.3], [-576, 5.2, 22.9], [-535.9, 2.8, 19.6], [-496.8, 2.4, 16.8], [-457.4, 3.4, 14.7], [-416.5, 3.8, 13.1], [-377.2, 3.8, 12.2], [-336.4, 3.5, 12], [-297.1, 2.8, 12], [-256.3, 1.6, 12], [-217.1, 0.1, 12], [-176.3, -1.8, 12], [-137.1, -3.6, 12], [-96.2, -5, 12], [-57, -4.9, 12]],
      th: { small: [['gas'], ['crates'], ['churn'], ['redpost'], ['hay'], ['jerrycans']], scenery: 'volcan', bevel: 1, shoulder: ['shoulder', '#9b907a', '#7b715d', '#b2a78f', '#8a7f6a'], roadTex: 'routeVolcan', fog: 0xdbe5e8, fogD: [450, 4200], isFar: 7000, smooth: ['merVolcan'], shadows: { soft: 1 }, haze: [[106, 110, 50, 520]], sky: [[0, '#5f8fb8'], [0.4, '#9cc0d8'], [0.5, '#dfe8ea'], [1, '#dfe8ea']], stars: 0,
        orb: { dir: [-0.6, 0.42, 0.55], col: '#ffe9c4', shadows: '#ffe9c4', imgSize: 200 }, hemi: [0xdfeaf2, 0x4a4c50, 1], sun: [0xffe9c4, 0.95], headlights: 0, bloom: 0.03, scan: 0.05,
        chev: 1, chevK: 0.014, chevExcept: [[96, 122]], wallH: 0, road: ['#555a60', '#61666c', '#e8d9ac', '#e8d9ac', '#555a60', '#555a60', false], intoWall: ['#e8e4d8', '#555a60', '#34373d', '#23292d'], startLine: [0xc8362b, 0xf2eee4, '#f2eee4'],
        gloss: 0.02, // low road shine: the low sun otherwise leaves white patches on the asphalt
        tun: { h: 8, vault: 2.5, ground: ['#3d4146', '#494d53', '#e8d9ac', '#e8d9ac', '#3d4146', '#3d4146'], wallMeshes: ['#e8d9ac', '#e8d9ac'], wallFace: ['#555a60', '#6a7078', '#80868e', '#23292d'], ceiling: ['#34373d', '#e8d9ac', '#e8d9ac', '#555a60'],
          fog: 0x23292d, portal: 0x555a60, neons: [0xffc878, 0xffc878], hull: 80, tex: ['tunMurVolcan', 'tunVouteVolcan'], without: ['gates'], ambient: 0.45, gloss: 0.1, skyDay: 1 }, // the mouths are the map's (portal() of scenery-volcan-cratere.js)
        hud: { y: '#ffffff', c: '#9fd8ee', r: '#ff3a24', backdrop: 'rgba(26,24,30,.92)', edge: { bottom: 'lava' }, gauge: 'basalt', lit: '#ff9030', split: 0, jp: null } } }; }
  if (id === 'egee') {
    // shoulder: dry earth where the bends ask for room; none in the harbour, by the mills and the chapel, nor on the straights already 16 m wide. At most 2 m where the walls on the sea side stand on the edge of the slope
    G.MAP_DEF = { id: 'egee', label: 'AEGEAN CLIFFS', W: 6, wide: [[71, 53, 7], [87, 50, 7.5], [89, 19, 8]], shoulder: [[[15, 21, 0, 4], [21, 27, 3, 3], [27, 32, 4, 0], [32, 38, 4, 2], [44, 50, 3, 3], [50, 57, 5, 4], [62, 70, 4, 3], [70, 75, 4, 2], [75, 84, 3, 4], [84, 88, 4, 3], [97, 104, 4, 2]]], dial: [95, 282], grip: 21, sc: 1, tun: null, hotList: [50, 70], sect: [50, 88], amb: [], lookAhead: 1, car: car({ label: 'MELTEMI GTA-SA', ratios: [2.85, 1.85, 1.36, 1.08, 0.88, 0.72], final: 3.7, wheel: 0.28, mass: 800, idle: 1000, red: 7500, cd: 0.38, area: 1.7, tq: [0, 165, 220, 255, 280, 292, 298, 286, 242], trac: 11, rwd: 1, grip: 0.8, sound: 1.3, engine: 'l4', turbo: 1, look: { type: 'giulia', col: 0xb81c16, stripes: 0xf7efe0 } }), radio: RADIO[id],
      pts: [[0, 0, 8], [39.9, 2.9, 8], [79.8, 5.3, 8], [119.8, 6.6, 8], [159.8, 6.4, 8], [199.7, 4.3, 8], [239.5, 0, 8], [278.9, -6.9, 8], [317.4, -17.5, 8], [354.1, -33.5, 8], [386.5, -56.6, 8], [411.6, -87.7, 8], [431.1, -122.6, 8.4], [450.7, -157.5, 10.2], [475.8, -188.5, 12.8], [508.6, -211.1, 16], [544.7, -228.3, 19.2], [580.7, -245.7, 22.4], [612.3, -269.9, 26.2], [628.1, -306, 30.3], [625.8, -345.8, 34.8], [612, -383.1, 39.4], [586.6, -413.7, 44.1], [550.7, -430.7, 48.7], [511.3, -437.1, 53.1], [471.3, -439.4, 57.4], [431.4, -442.1, 61.6], [391.9, -448.3, 65.9], [353.6, -459.6, 70.2], [318.3, -478.1, 74.5], [292.2, -507.9, 78.8], [287.3, -547, 83.3], [299.8, -584.8, 87.7], [323.3, -617, 92.3], [356.8, -638.3, 97.1], [395.7, -647.1, 102], [435.7, -648.4, 107.1], [475.6, -647.1, 112.1], [515.6, -646.7, 117.1], [555.4, -650.6, 121.9], [594.2, -660.1, 126.6], [631.1, -675.5, 131], [664.6, -697.2, 135.1], [693.4, -724.9, 139.3], [716, -757.8, 143.4], [731.1, -794.7, 147.2], [736.1, -834.3, 150.7], [727.4, -873.1, 153.7], [705.4, -906.2, 156.2], [674.4, -931.2, 158.5], [637.1, -945.4, 160.7], [597.4, -945.1, 162.7], [559.3, -933, 164.5], [521.8, -919.2, 166], [482.7, -920.1, 167.2], [453.1, -946.6, 168], [428.8, -978.3, 168.6], [401.9, -1007.8, 169.1], [367.7, -1028.2, 169.6], [328.6, -1035.8, 170], [289.1, -1030.4, 170.4], [253.9, -1012.1, 170.8], [224.9, -984.5, 171.1], [196.9, -956, 171.4], [162, -937.3, 171.6], [122.4, -938.7, 171.8], [84.9, -952.4, 171.9], [50.4, -972.5, 172], [18.7, -997, 172], [-10.7, -1024.1, 171.7], [-39.3, -1052, 171.3], [-69.5, -1078.2, 170.7], [-103.6, -1098.9, 169.8], [-142.2, -1108.8, 168.9], [-182.1, -1107.9, 167.7], [-221, -1099, 166.5], [-258, -1083.8, 165.2], [-292.5, -1063.6, 163.7], [-324, -1039, 162.1], [-351.4, -1009.9, 159.7], [-372.6, -976.1, 156.5], [-384, -937.9, 152.7], [-380.8, -898.3, 148.5], [-365.7, -861.3, 144], [-347.3, -825.8, 139.5], [-332.4, -788.8, 135], [-332.5, -749.3, 130.5], [-351.4, -714.3, 125.5], [-379, -685.5, 120.3], [-410.7, -661, 114.9], [-444.4, -639.5, 109.4], [-479, -619.6, 103.7], [-513.1, -598.6, 98.1], [-544.2, -573.6, 92.6], [-569.4, -542.6, 87.2], [-587.1, -506.8, 82], [-597.3, -468.2, 76.9], [-598, -428.4, 71.7], [-584.6, -391, 66.4], [-557.1, -362.2, 61.1], [-524.5, -339, 55.9], [-492.2, -315.5, 50.7], [-466.2, -285.4, 45.8], [-453.7, -247.6, 41.1], [-448.8, -207.9, 36.6], [-443.1, -168.3, 32.6], [-428.2, -131.4, 28.9], [-401.9, -101.5, 25.4], [-369, -78.8, 21.8], [-333, -61.6, 18.2], [-295.4, -48, 14.8], [-257, -36.7, 11.9], [-218.1, -27.3, 9.7], [-178.8, -19.7, 8.3], [-139.3, -13.5, 8], [-99.6, -8.7, 8], [-59.8, -4.8, 8], [-19.9, -1.5, 8]],
      th: { small: [['amphora'], ['chairBlue'], ['fish'], ['trap'], ['flowerpot'], ['melons']], scenery: 'egee', bevel: 1, shoulder: ['shoulder', '#a88a66', '#8e7253', '#bb9c76', '#c4ae88'], roadTex: 'routeEgee', gloss: 0.02, smooth: ['seaTurquoise', 'seaWide'], shadows: { soft: 1 }, fog: 0xbfe0ee, fogD: [400, 3200], isFar: 5000, sky: [[0, '#1f6fc0'], [0.4, '#5aa8e0'], [0.5, '#bfe0ee'], [1, '#bfe0ee']], stars: 0,
        orb: { dir: [-0.5, 0.7, 0.4], col: '#fff8e0', shadows: '#fff8e0', imgSize: 200, spokes: 0.35 }, hemi: [0xdfeaff, 0xcfd6e0, 0.8], sun: [0xfff4dc, 0.72], headlights: 0, bloom: 0.015, scan: 0.05,
        chev: 1, chevK: 0.014, wallH: 0, road: ['#3a3d42', '#46494f', '#d6cfbe', '#d6cfbe', '#3a3d42', '#3a3d42', false], intoWall: ['#c9b48e', '#e6dece', '#a98c66', '#9a7e5c'], startLine: [0xd74e92, 0xf7efe0, '#f7efe0'],
        hud: { y: '#ffffff', c: '#a4e0ff', r: '#ff7a9c', backdrop: 'rgba(16,62,138,.9)', edge: { top: 'meander', round: 1 }, gauge: 'dome', split: 0, jp: 'ΓΥΡΟΣ' } } }; }
  // PANEM ET CIRCENSES: ?map=rome. Rome under Hadrian, a games day, 16:00, the storm rising behind the low sun. The real plan of the city, shortened: every monument stands on its true side of the others. Scenery: src/maps/rome/.
  // Order of the points: Circus Maximus (0), Palatine (11), Forum (21), Colosseum (26), Subura (33), Trajan's Column (41), Campus Martius (44), Pons Aelius (50), gardens of the Tiber (52), Tiber Island (58), the river port (61, a sunken quay in the open), Forum Boarium (66) and back into the circus through the starting gates.
  if (id === 'rome') {
    G.MAP_DEF = { id: 'rome', label: 'PANEM ET CIRCENSES', W: 12, camH: 3.9, wide: [[10, 21, 11], [33, 41, 13], [58, 61, 13]], shoulder: [[[14, 20, 2, 2], [44, 49, 2, 2], [52, 57, 4, 4]]],
      surf: { backdrop: 'cobbles', zones: [[0, 11, 'terre', 0.7], [52, 58, 'terre', 0.8], [61, 66, 'damp', 0.6]] },
      dial: [95, 244], grip: 21, sc: 1, hotList: [26, 33], sect: [26, 50], amb: [[0, 66]], lookAhead: 1,
      // a quadriga: the figures of a small rear-driven car, four gaits for a gearbox. engine 'hooves': no engine, the horses are heard (audio.js); look.team: the horses and the driver (src/maps/rome/chariot-rome.js)
      car: car({ label: 'QUADRIGA RUSSATA', ratios: [2.5, 1.55, 1.05, 0.78], final: 3.7, wheel: 0.28, mass: 800, idle: 1000, red: 7500, cd: 0.42, area: 1.8, tq: [0, 170, 230, 265, 290, 300, 296, 280, 236], trac: 11, sound: 1, engine: 'hooves', look: { type: 'quadriga', team: 'rome', col: 0xb8231c } }), radio: RADIO[id],
      pts: [[46.9, 57.3, 0], [174.4, 136.3, 0], [259.4, 189, 0], [291.7, 209.1, 0], [312.9, 212.8, 0], [328.6, 202.6, 0], [330.8, 183.9, 0], [318, 166.6, 0], [268.7, 136, 0], [183.7, 83.3, 0], [130.6, 45.6, 0], [105.6, 4.3, 1.5], [112.8, -30.1, 5], [150.6, -45.5, 9.5], [207.7, -21.8, 14.5], [262.4, 3.8, 19], [306, 3.8, 22], [320.5, -27.2, 21], [291.8, -62.6, 18], [224.4, -105.7, 13], [189.4, -146.1, 9], [192.1, -184.5, 6.5], [236.1, -194.9, 5.5], [309.5, -157.6, 6], [385.5, -109.3, 10], [441.8, -67.3, 12.5], [486.6, -6.6, 8.5], [516.5, 59, 6], [576.6, 104.5, 5], [652.9, 104.7, 5], [705.1, 54.7, 5], [708.1, -22.3, 6.5], [663.3, -83, 9], [610.6, -115.6, 11], [588.8, -156.3, 13], [598.3, -202.1, 14], [581.1, -244.5, 14], [534.6, -251.1, 13], [493.2, -226.1, 12], [447.7, -224.9, 11], [401.9, -259.2, 10], [333.9, -310.8, 8.5], [249.5, -345.4, 6.5], [156.6, -385.4, 4], [72.6, -439.8, 3], [-3.8, -458.9, 3], [-64.7, -446.1, 3], [-122, -458.1, 3], [-164, -513.6, 3], [-191.3, -583.4, 4.5], [-252.5, -636.7, 8], [-341.1, -664.5, 7], [-420.1, -660.5, 4], [-476.6, -607.3, 3], [-495.9, -519.3, 3], [-491.3, -422.3, 3], [-485.7, -336.4, 3], [-467.9, -260.7, 4.5], [-423.2, -209.4, 7.5], [-355.8, -185.3, 6], [-287.4, -172.3, 7], [-227.4, -155.1, 3], [-190.2, -120.3, -0.8], [-160.3, -73.5, -3], [-113.6, -35.1, -3], [-64.7, -9.5, -1.2], [-21.1, 15.1, -0.1]],
      th: { small: [['amphora'], ['basket'], ['sacks'], ['jar'], ['melons'], ['crates']], scenery: 'rome', waterMirror: 0, bevel: 1, shoulder: ['shoulder', '#b09468', '#94784e', '#c2a87c', '#cdb78e'], gloss: 0.02, shadows: { soft: 1 }, fog: 0xd9b88a, fogD: [260, 2600], isFar: 3600, sky: [[0, '#39455e'], [0.22, '#4a5872'], [0.36, '#6f7687'], [0.44, '#b79c86'], [0.48, '#ecc48c'], [0.5, '#d9b88a'], [1, '#d9b88a']], stars: 0,
        orb: { dir: [-0.72, 0.4, 0.5], col: '#ffe2a8', shadows: '#ffe2a8', imgSize: 260, spokes: 0.35 }, hemi: [0xa9b4d2, 0xd0b48c, 0.75], sun: [0xffd29a, 0.9], headlights: 0, bloom: 0.03, scan: 0.05, dust: [0.8, 0.66, 0.46],
        chev: 0, wallH: 0, guardM: 0, withoutCones: 1, nObjects: 0, road: ['#8d8375', '#9a9082', '#b3a896', '#8d8375', '#9d9384', '#8d8375', false], intoWall: ['#dccba6', '#b8231c', '#a98c66', '#8a6f4e'], startLine: [0xf2e8d2, 0x7a5232, '#8a1a16', 'departRome'],
        hud: { y: '#ffd45c', c: '#f0e2c0', r: '#ff4a34', backdrop: 'rgba(74,16,18,.9)', edge: { top: 'meander', round: 1 }, gauge: 'arcade', lit: '#ffd890', gears: ['PAS', 'TROT', 'GALOP', 'CHARGE'], split: 0, jp: null } } }; }
  // Driving test track (outside MAPS: no menu, no tests, no shared records): ?map=essai&grip=1&ground=sec|mouille|neige|terre|glace&car=<id of a map>
  // Flat, 9 m half-width: straight, fast sweeper, 90° straight, tight hairpin like the pass's, straight, chicane, long bend, S run, long straight and return.
  // Scenery, radio and car (default) of the pass.
  // end of the registration loop opened above the Sky Pillars block: the French label and title, the rivals and the line under the title (NEW), then the map enters MAPS
    { const [label, heading, rivals, sub] = NEW[id]; Object.assign(G.MAP_DEF, { label, rivals }); Object.assign(G.MAP_DEF.th.hud, { heading, over: [null, sub] }); G.MAPS.push(G.MAP_DEF); } }
  // MEKONG RUSH, what stands on and beside the water. The channel (the fourth number of a point) stays clear and the rivals keep to it; on each side the water goes on to the bank (fifth and sixth numbers) between boats, houses on stilts and palms,
  // so that a player finds his own way: the narrow water behind a row, on the inside of a bend, is the shortcut. DECOR: [kind, x, z, turn, half-length, half-depth, solid, variant]; the scenery draws it, the solid ones are M.obst. CANALS: [x, z, direction, length, half-width], dug in the ground by the scenery
  {
    let built; const delta = () => { if (built) return built; // a fifth of a second: done once, for who opens the map, from the address or from the menu
    const RIVER = [[0,0,0,24],[19.3,-5.1,0,23.7],[38.3,-11.4,0,23.3],[57,-18.5,0,23],[75.5,-26.2,0,22.7],[93.9,-34.1,0,22.4],[112.3,-41.9,0,22.2],[130.8,-49.4,0,21.9],[149.6,-56.2,0,21.8],[168.7,-62,0,21.6],[188.2,-66.4,0,21.5],[208.1,-68.8,0,21.5],[228.1,-69,0,21.5],[248,-67.2,0,21.6],[267.7,-63.9,0,21.7],[287.2,-59.5,0,21.9],[306.5,-54.2,0,22],[325.7,-48.5,0,22.1],[344.7,-42.5,0,22.3],[363.8,-36.4,0,22.4],[382.9,-30.6,0,22.4],[402.2,-25.3,0,22.5],[421.7,-20.7,0,22.5],[441.3,-16.9,0,22.3],[461.1,-14.1,0,21.9],[481,-12.1,0,21.3],[501,-11.1,0,20.7],[521,-10.9,0,20],[541,-11.7,0,19.4],[560.9,-13.3,0,18.7],[580.7,-15.8,0,18.2],[600.5,-19.2,0,17.7],[620,-23.4,0,17.5],[639.4,-28.4,0,17.3],[658.5,-34.3,0,17.2],[677.3,-41.1,0,17],[695.6,-49,0,16.9],[713.5,-58,0,16.8],[730.7,-68.3,0,16.7],[747,-79.8,0,16.6],[762.2,-92.8,0,16.5],[776.2,-107.1,0,16.3],[789.2,-122.3,0,16.2],[801.5,-138,0,16],[813.6,-154,0,15.8],[825.8,-169.8,0,15.6],[838.4,-185.3,0,15.4],[851.8,-200.2,0,15.3],[866.3,-213.9,0,15.1],[882.1,-226.2,0,15],[899.1,-236.7,0,14.9],[917.2,-245.3,0,14.8],[936.1,-251.7,0,14.7],[955.7,-255.5,0,14.6],[975.7,-256.3,0,14.5],[995.4,-253.3,0,14.5],[1014.2,-246.4,0,14.5],[1031.8,-237,0,14.5],[1049.1,-227,0,14.5],[1067.1,-218.2,0,14.5],[1086.3,-213.1,0,14.5],[1106.3,-213.4,0,14.7],[1125.7,-218.2,0,15],[1144.1,-226.1,0,15.3],[1161.2,-236.2,0,15.5],[1177.2,-248.3,0,15.5],[1191.9,-261.9,0,15.3],[1205,-276.9,0,15],[1216.3,-293.4,0,14.6],[1225.5,-311.2,0,14.1],[1232.1,-330,0,13.7],[1235.6,-349.7,0,13.3],[1235.8,-369.7,0,13],[1235.8,-389.7,0,12.8],[1235.9,-409.7,0,12.6],[1235.9,-429.7,0,12.4],[1239.1,-449.2,0,12.3],[1253.5,-462.4,0,12.1],[1273.2,-465.3,0,12],[1293.2,-467.1,0,12],[1313.1,-468.9,0,12],[1332.7,-472.2,0,12.1],[1346.6,-485.9,0,12.1],[1349.7,-505.5,0,12.2],[1350.6,-525.5,0,12.3],[1351.5,-545.5,0,12.3],[1352.5,-565.4,0,12.4],[1355.3,-585.1,0,12.5],[1369.1,-599,0,12.6],[1388.7,-602.2,0,12.6],[1408.6,-603.5,0,12.7],[1428.5,-605.3,0,12.8],[1444.4,-616.7,0,12.9],[1449.3,-635.8,0,12.9],[1450.1,-655.8,0,13],[1451,-675.8,0,13.1],[1451.8,-695.7,0,13.1],[1452.6,-715.7,0,13.2],[1451.2,-735.5,0,13.2],[1438.4,-750.3,0,13.3],[1418.9,-754.1,0,13.3],[1399.8,-758.8,0,13.4],[1388,-774.4,0,13.4],[1387.2,-794.3,0,13.5],[1387.8,-814.3,0,13.7],[1388.5,-834.3,0,14],[1389.1,-854.2,0,14.3],[1389.3,-874.2,0,14.6],[1382.3,-892.7,0,14.9],[1370.6,-908.9,0,15.2],[1358.9,-925.2,0,15.4],[1347.2,-941.4,0,15.5],[1335,-957.3,0,15.6],[1323.8,-973.9,0,15.8],[1313.3,-990.9,0,15.9],[1303.3,-1008.2,0,16],[1293.4,-1025.6,0,16.1],[1283.4,-1042.9,0,16.2],[1273,-1059.9,0,16.2],[1261.6,-1076.4,0,16.3],[1248.7,-1091.7,0,16.4],[1233.6,-1104.7,0,16.5],[1215.6,-1113.4,0,16.5],[1195.8,-1115.3,0,16.5],[1176.3,-1111.3,0,16.3],[1157.6,-1104.3,0,16],[1139.5,-1095.7,0,15.6],[1121.8,-1086.5,0,15.2],[1104.2,-1077,0,14.7],[1086.3,-1067.9,0,14.3],[1068.1,-1059.8,0,13.9],[1049,-1053.9,0,13.6],[1029.1,-1052.6,0,13.5],[1010.5,-1059.4,0,13.6],[995.3,-1072.3,0,13.8],[983,-1088.1,0,14],[972.3,-1105,0,14.3],[962.5,-1122.4,0,14.5],[952.9,-1140,0,14.8],[943.2,-1157.4,0,15],[932.9,-1174.6,0,15.2],[921.8,-1191.2,0,15.4],[909.6,-1207,0,15.5],[895.8,-1221.5,0,15.6],[880.7,-1234.7,0,15.7],[864.5,-1246.3,0,15.8],[847.1,-1256.2,0,16],[828.9,-1264.5,0,16.1],[809.9,-1270.8,0,16.2],[790.4,-1275,0,16.3],[770.5,-1276.8,0,16.4],[750.5,-1276,0,16.4],[730.9,-1272.4,0,16.5],[712.1,-1265.5,0,16.5],[694.8,-1255.6,0,16.4],[679,-1243.3,0,16.3],[664.6,-1229.5,0,16],[651,-1214.8,0,15.7],[637.8,-1199.7,0,15.3],[624.7,-1184.7,0,15],[611.2,-1169.9,0,14.6],[596.7,-1156.1,0,14.3],[581,-1143.8,0,14.1],[563.6,-1133.9,0,14],[544.7,-1127.6,0,14],[524.9,-1124.9,0,14.2],[504.9,-1125.3,0,14.4],[485.2,-1128.4,0,14.7],[465.9,-1133.6,0,15],[447.2,-1140.7,0,15.3],[429.2,-1149.5,0,15.6],[412.1,-1159.9,0,15.8],[396,-1171.7,0,16],[380.9,-1184.8,0,16.1],[366.7,-1198.9,0,16.2],[353.3,-1213.7,0,16.4],[340.1,-1228.8,0,16.5],[326.9,-1243.8,0,16.6],[313.2,-1258.3,0,16.7],[298.4,-1271.8,0,16.8],[282,-1283.2,0,16.9],[263.8,-1291.2,0,17.1],[244.2,-1295.2,0,17.4],[224.2,-1295.8,0,17.6],[204.3,-1293.8,0,17.9],[184.7,-1290,0,18.2],[165.4,-1284.8,0,18.4],[146.4,-1278.6,0,18.6],[127.6,-1271.8,0,18.8],[108.9,-1264.6,0,18.9],[90.4,-1257,0,19],[71.9,-1249.3,0,19],[53.5,-1241.6,0,19],[35.2,-1233.5,0,19],[17,-1225.2,0,19],[-0.9,-1216.4,0,19],[-18.6,-1206.9,0,19],[-35.7,-1196.7,0,19],[-52.3,-1185.4,0,19],[-67.8,-1172.9,0,19],[-82,-1158.8,0,19],[-94.1,-1142.9,0,19],[-103.1,-1125.1,0,19],[-108.4,-1105.8,0,19],[-109.7,-1085.9,0,19],[-108.3,-1065.9,0,18.9],[-105.3,-1046.2,0,18.7],[-101.6,-1026.5,0,18.6],[-97.9,-1006.8,0,18.4],[-95,-987.1,0,18.2],[-93.4,-967.1,0,18.1],[-94.3,-947.2,0,18],[-98.7,-927.7,0,18],[-107.3,-909.7,0,18],[-119.1,-893.6,0,18],[-133.2,-879.4,0,18.1],[-149,-867.1,0,18.2],[-165.9,-856.6,0,18.2],[-183.8,-847.6,0,18.3],[-202.3,-840.1,0,18.4],[-221.4,-834,0,18.5],[-240.8,-829.3,0,18.8],[-260.5,-825.6,0,19.2],[-280.2,-822.3,0,19.7],[-299.9,-818.9,0,20.4],[-319.4,-814.6,0,21],[-338.6,-808.8,0,21.5],[-356.8,-800.7,0,21.9],[-373.5,-789.7,0,22],[-388.1,-776.1,0,22.1],[-400.7,-760.6,0,22.2],[-411.4,-743.7,0,22.2],[-420.2,-725.8,0,22.2],[-427.3,-707,0,22.3],[-432.6,-687.8,0,22.3],[-436.1,-668.1,0,22.3],[-437.6,-648.1,0,22.4],[-437,-628.2,0,22.4],[-434,-608.4,0,22.5],[-428.4,-589.2,0,22.8],[-420.7,-570.8,0,23.2],[-411.2,-553.1,0,23.7],[-400.6,-536.2,0,24.4],[-389.3,-519.7,0,25.1],[-377.6,-503.5,0,25.7],[-365.9,-487.2,0,26.4],[-354.7,-470.7,0,27],[-344.2,-453.7,0,27.5],[-334.9,-436,0,27.8],[-326.9,-417.7,0,28.2],[-320,-398.9,0,28.5],[-314.2,-379.8,0,28.8],[-309.3,-360.4,0,29],[-305.3,-340.8,0,29.3],[-302,-321.1,0,29.6],[-299.2,-301.2,0,29.8],[-296.9,-281.4,0,30.1],[-295,-261.5,0,30.3],[-293.1,-241.6,0,30.6],[-291,-221.7,0,30.9],[-288.5,-201.8,0,31.2],[-285.2,-182.1,0,31.5],[-280.9,-162.6,0,31.7],[-275.3,-143.4,0,31.9],[-268.1,-124.7,0,32],[-259,-106.9,0,32],[-248.2,-90.1,0,31.8],[-235.8,-74.4,0,31.5],[-222.1,-59.9,0,31.2],[-207.2,-46.6,0,30.7],[-191.2,-34.6,0,30.2],[-174.2,-24,0,29.7],[-156.4,-14.8,0,29.2],[-137.9,-7.3,0,28.7],[-118.8,-1.3,0,28],[-99.3,2.9,0,27.3],[-79.5,5.5,0,26.5],[-59.5,6.5,0,25.7],[-39.5,5.9,0,25],[-19.6,3.7,0,24.4]], DECOR = [], CROCS = [], CANALS = [];
    { const n = RIVER.length, ends = [638, 1442, 2216, 3811, 4942, 5600], reach = [70, 28, 25, 42, 50, 90], TOWN = [[720, 1400, 11], [1500, 2170, 3.9, 0.7]], sector = m => ends.findIndex(e => m < e), wrap = j => (j + n) % n; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const T = RIVER.map((_, j) => { const a = RIVER[wrap(j - 1)], b = RIVER[wrap(j + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
      const bend = RIVER.map((_, j) => { const a = T[wrap(j - 1)], b = T[wrap(j + 1)]; return (a[0] * b[1] - a[1] * b[0]) / 40; }); // positive: to the right
      // the channel of the plan narrows in town: [from, to, half-width], over 120 m at each end; a fourth number: a walled canal, whose quay stands that far beyond the channel
      for (const [a, b, w] of TOWN) RIVER.forEach((p, j) => { const f = Math.max(0, Math.min(1, (j * 20 - a) / 120 + 1, (b - j * 20) / 120 + 1)); p[3] = Math.round((p[3] + (Math.min(w, p[3]) - p[3]) * f) * 10) / 10; });
      // width of the water on each side: that of the sector, blended over 100 m, never as far as the centre of a bend, then bays and points that owe nothing to the channel (waves of whole numbers per lap)
      for (const [q, sd] of [[4, -1], [5, 1]]) { const raw = RIVER.map((_, j) => Math.min(reach[sector(j * 20)], 0.78 / Math.max(1e-4, ...[-3, -2, -1, 0, 1, 2, 3].map(e => bend[wrap(j + e)] * sd)))); RIVER.forEach((p, j) => { let v = 0; for (let e = -3; e <= 3; e++) v += Math.min(...[-2, -1, 0, 1, 2].map(f => raw[wrap(j + e + f)])) / 7;
        const w = k => Math.sin(j / n * k * 2 * Math.PI + k * sd); p[q] = Math.round(Math.max(v * (0.79 + 0.1 * w(17) + 0.08 * w(31) + 0.03 * w(53)), p[3] + 8) * 10) / 10;
        for (const [a, b, , e] of TOWN) if (e) { const f = Math.max(0, Math.min(1, (j * 20 - a) / 120 + 1, (b - j * 20) / 120 + 1)); p[q] = Math.round((p[q] + (p[3] + e - p[q]) * f) * 10) / 10; } }); }
      const at = (m, d) => { const u = (m / 20 + n) % n, j = Math.floor(u) % n, f = u - Math.floor(u), b = wrap(j + 1), tx = T[j][0] + (T[b][0] - T[j][0]) * f, tz = T[j][1] + (T[b][1] - T[j][1]) * f; return [RIVER[j][0] + (RIVER[b][0] - RIVER[j][0]) * f - tz * d, RIVER[j][1] + (RIVER[b][1] - RIVER[j][1]) * f + tx * d, Math.atan2(-tz, tx)]; };
      const side = (m, sd) => RIVER[Math.floor(m / 20 + n) % n][sd < 0 ? 4 : 5], lane = m => RIVER[Math.floor(m / 20 + n) % n][3];
      // where a point is for the river: off = metres from its axis, out = metres from the water's edge (negative over the water), clear = half the channel there, flow = the direction of the current
      const around = new Map(), place = (x, z) => { const i = Math.floor(x / 60), k = Math.floor(z / 60), key = i * 1e3 + k; let l = around.get(key); if (!l) { const d = RIVER.map(p => Math.hypot(p[0] - i * 60 - 30, p[1] - k * 60 - 30)), m = Math.min(...d) + 86; around.set(key, l = RIVER.map((_, j) => j).filter(j => d[j] < m)); } // around: the points that can be the nearest, by square of 60 m
        let b = 0, bd = 1e18; for (const j of l) { const q = (RIVER[j][0] - x) ** 2 + (RIVER[j][1] - z) ** 2; if (q < bd) { bd = q; b = j; } } const p = RIVER[b], s = Math.max(-10, Math.min(10, (x - p[0]) * T[b][0] + (z - p[1]) * T[b][1])), e = (x - p[0]) * -T[b][1] + (z - p[1]) * T[b][0] - bend[b] * s * s / 2 /* the axis turns away from its tangent */, off = Math.max(Math.abs(e), Math.sqrt(bd) - 11); return { m: b * 20, sec: sector(b * 20), off, out: off - p[e < 0 ? 4 : 5], clear: p[3], flow: Math.atan2(-T[b][1], T[b][0]) }; };
      const corners = ([, x, z, a, hx, hz]) => [[1, 1], [1, -1], [-1, -1], [-1, 1], [0, 1], [0, -1], [1, 0], [-1, 0]].map(([u, v]) => [x + Math.cos(a) * u * hx + Math.sin(a) * v * hz, z - Math.sin(a) * u * hx + Math.cos(a) * v * hz]);
      const apart = (a, b) => { for (const t of [a[3], a[3] + Math.PI / 2, b[3], b[3] + Math.PI / 2]) { const c = Math.cos(t), s = -Math.sin(t), A = corners(a).map(p => p[0] * c + p[1] * s), B = corners(b).map(p => p[0] * c + p[1] * s); if (Math.max(...A) < Math.min(...B) || Math.max(...B) < Math.min(...A)) return true; } return false; };
      const inCanal = (x, z, e) => CANALS.some(([cx, cz, a, l, w]) => { const u = (x - cx) * Math.cos(a) - (z - cz) * Math.sin(a), v = (x - cx) * Math.sin(a) + (z - cz) * Math.cos(a); return u > -4 && u < l && Math.abs(v) < w + e; });
      // puts one thing in the world if there is room: on: 'water', 'land', or 'stilts' = either, but then it touches the bank or leaves a passage before it. Never in the channel, whatever part of the lap it belongs to, nor on another thing. What nobody can reach by boat is not solid
      const near = new Map(), CELL = 40, cellsOf = (x, z, r) => { const l = []; for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) l.push(i * 1e4 + j); return l; };
      const put = (kind, x, z, a, hx, hz, { on = 'water', solid = 1, v = Math.floor(rnd() * 12), over = 0 } = {}) => { const o = [kind, Math.round(x * 10) / 10, Math.round(z * 10) / 10, Math.round(a * 1000) / 1000, hx, hz, solid, v], r = Math.hypot(hx, hz), K = cellsOf(x, z, r);
        if (!over) { let lo = 1e9, hi = -1e9; for (const [px, pz] of corners(o)) { const q = place(px, pz); if (q.off < q.clear + 2.5 || q.out > -3 && inCanal(px, pz, 1.5)) return false; lo = Math.min(lo, q.out); hi = Math.max(hi, q.out); }
          if (on === 'water' ? hi > -1.5 : on === 'land' ? lo < 1.5 : hi < -1 && hi > -6) return false; if (lo > 1) o[6] = 0;
          for (const k of K) for (const q of near.get(k) || []) if (Math.hypot(q[1] - x, q[2] - z) < r + Math.hypot(q[4], q[5]) && !apart(o, q)) return false; }
        for (const k of K) near.has(k) ? near.get(k).push(o) : near.set(k, [o]); DECOR.push(o); return true; };
      const lay = (kind, m, sd, d, hx, hz, { turn = 0, ...o } = {}) => { const [x, z, a] = at(m, sd * d); return put(kind, x, z, a + (sd > 0 ? Math.PI : 0) + turn, hx, hz, o); };
      // The land was there before the race: it is cut into quarters some 230 m across, each with streets of its own direction, and the river goes through them. plots(): the squares of su x sv metres of every quarter, up to 300 m from the water, each with where it is for the river
      const Q = 230, quarters = new Map(), quarter = (i, j) => { const k = i * 1e3 + j; if (!quarters.has(k)) { const h = s => { const v = Math.sin(i * 127.1 + j * 311.7 + s) * 43758.5453; return v - Math.floor(v); }; quarters.set(k, [(i + 0.15 + 0.7 * h(1)) * Q, (j + 0.15 + 0.7 * h(2)) * Q, h(3) * Math.PI]); } return quarters.get(k); };
      const mine = (q, x, z) => { const i = Math.floor(x / Q), j = Math.floor(z / Q), d = (q[0] - x) ** 2 + (q[1] - z) ** 2; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const p = quarter(i + a, j + b); if ((p[0] - x) ** 2 + (p[1] - z) ** 2 < d) return false; } return true; };
      const X = RIVER.map(p => p[0]), Z = RIVER.map(p => p[1]), box = [X, Z].map(l => [Math.floor((Math.min(...l) - 330) / Q), Math.floor((Math.max(...l) + 330) / Q)]);
      const plots = (su, sv, jit, f) => { for (let i = box[0][0]; i <= box[0][1]; i++) for (let j = box[1][0]; j <= box[1][1]; j++) { const q = quarter(i, j), c = Math.cos(q[2]), s = Math.sin(q[2]), U = Math.ceil(270 / su), V = Math.ceil(270 / sv);
        for (let u = -U; u <= U; u++) for (let v = -V; v <= V; v++) { const a = u * su + (rnd() - 0.5) * jit, b = v * sv + (rnd() - 0.5) * jit, x = q[0] + a * c + b * s, z = q[1] - a * s + b * c; if (!mine(q, x, z)) continue; const p = place(x, z); if (p.off > p.clear && p.out < 300) f(p, x, z, q[2], u, v); } } };
      const blot = (x, z, k) => (Math.sin(x * k + 1.3) + Math.sin(z * k * 1.13 + 4.1) + Math.sin((x + z) * k * 0.71 + 2.2) + Math.sin((x - z) * k * 0.83)) / 4, pick = l => l[Math.floor(rnd() * l.length)], maybe = p => rnd() < p; // blot: -1 to 1, patches of about 3 / k metres
      const SIZE = { tin: [8, 6], thatch: [7.5, 6], plaster: [7, 6.5], teak: [9, 7], row: [12, 7], shed: [10, 6], tube: [2.65, 5.6] };

      const beast = (m, sd) => { if (lay('croc', m, sd, lane(m) + 6, 5, 2.5, { solid: 0 })) CROCS.push([Math.round(m / 20) % n, sd, Math.round(lane(m)) + 6]); };
      lay('gate', 0, 1, 0, 30, 3.4, { solid: 0, over: 1, turn: Math.PI / 2 }); for (const sd of [-1, 1]) lay('', 0, sd, 27.7, 3.4, 2.4, { over: 1 });
      for (const [m, sd] of [[420, 1], [1720, -1], [2300, 1], [2500, -1], [2780, 1], [3000, -1], [3240, -1], [3460, 1], [3680, -1], [5000, 1], [5160, -1], [5300, 1], [5460, -1]]) beast(m, sd);
      // canals dug straight into the land, closed at their mouth by nets and a boat: only the eye goes in
      for (const [m, sd, turn] of [[250, -1, 0.3], [560, 1, -0.4], [930, -1, -0.35], [1240, 1, 0.45], [2420, 1, 0.4], [2900, -1, -0.5], [3380, 1, 0.2], [4060, -1, 0.35], [4700, 1, -0.45], [5080, -1, 0.5]]) {
        const [x, z, a] = at(m, sd * side(m, sd)), dir = a - sd * Math.PI / 2 + turn; let l = 0; while (l < 280 && (l < 40 || place(x + Math.cos(dir) * (l + 40), z - Math.sin(dir) * (l + 40)).out > 25)) l += 20; if (l < 60) continue;
        lay('nets', m - 4, sd, side(m, sd) - 2, 5.4, 1, { over: 1 }); lay('sampan', m + 5, sd, side(m, sd) - 2.5, 2.6, 1.6, { over: 1, turn: 0.3 }); CANALS.push([Math.round(x * 10) / 10, Math.round(z * 10) / 10, Math.round(dir * 1000) / 1000, l, 9]); }
      // landmarks
      for (const m of [900, 1290]) { lay('bridge', m, 1, 0, 35, 2.6, { solid: 0, over: 1, turn: Math.PI / 2 }); for (const sd of [-1, 1]) lay('', m, sd, 26, 2.6, 9, { over: 1 }); }
      // the town: a street of fronts on each quay, shoulder to shoulder, two or three floors high; arched bridges, washing and lanterns from one side to the other
      for (const m of [1575, 1682, 1892, 2080]) { lay('arch', m, 1, 0, 10, 1.4, { solid: 0, over: 1, turn: Math.PI / 2 }); for (const sd of [-1, 1]) lay('', m, sd, 8.8, 1.7, 2.4, { over: 1, solid: 0 }); }
      [1470, 1494, 1560, 1592, 1655, 1705, 1775, 1792, 1862, 1912, 1930, 1988, 2050, 2105, 2130, 2160].forEach((m, i) => lay('line', m, 1, 0, 8, 0.5, { solid: 0, over: 1, turn: Math.PI / 2, v: i }));
      for (const [a, b, , e] of TOWN) if (e) for (const pass of [0, 1]) for (const sd of [-1, 1]) for (let m = a - 70; m < b + 70; m += pass ? 1 : 2) { const k = pass || maybe(0.8) ? 'tube' : pick(['teak', 'row', 'plaster', 'tin']); lay(k, m, sd, side(m, sd) + 1.95 + SIZE[k][1], ...SIZE[k], { on: 'stilts' }); }
      for (const [a, b, , e] of TOWN) if (e) for (const sd of [-1, 1]) for (let m = a - 60; m < b + 60; m += 9) lay('fender', m, sd, side(m, sd) + 0.35, 1.5, 0.4, { solid: 0, over: 1 });
      lay('mill', 4420, 1, side(4420, 1) + 28, 21, 13, { on: 'land', turn: 0.3 }); lay('temple', 5230, -1, side(5230, -1) + 16, 10, 11, { on: 'land', turn: -0.4 });
      for (const m of [90, 190, 330, 500, 590]) for (const sd of [-1, 1]) { const u = m + sd * 25, turn = rnd() - 0.5; if (lay('lift', u, sd, side(u, sd) - 13, 6, 9, { solid: 0, turn })) lay('', u, sd, side(u, sd) - 5, 3, 3, { over: 1, turn }); }
      // the port: quays in steps along the bank, warehouses square to them; the big hulls first, everything else finds its place around
      plots(12.1, 8.1, 0, (p, x, z, a) => { if (p.sec === 4 && p.out > -4 && p.out < 5) put('quay', x, z, a, 6, 4, { on: 'stilts' }); });
      plots(45, 32, 5, (p, x, z, a) => { if (p.sec === 4 && p.out > 12 && p.out < 170 && maybe(0.8)) put('warehouse', x, z, a, 19, 12, { on: 'land' }); });
      plots(19, 13, 8, (p, x, z) => { if (p.out > 0) return; const t = p.flow + (rnd() - 0.5) * 0.9; /* the big hulls lie to the current, more or less */ if (p.sec === 1 && maybe(0.3)) put('cargo', x, z, t, 18, 3.5); if (p.sec === 4 && maybe(0.35)) maybe(0.4) ? put('cargo', x, z, t, 18, 3.5) : put('barge', x, z, t, 12, 2.7); });
      plots(40, 30, 30, (p, x, z) => { if (p.out < 0 && p.sec === 5 && maybe(0.5)) maybe(0.5) ? put('fisher', x, z, rnd() * 6, 9, 2.3) : put('cargo', x, z, rnd() * 6, 18, 3.5); });
      // houses: the village is a grid of alleys that runs on over the water, the market has its streets on the bank, hamlets elsewhere
      plots(24, 19, 2, (p, x, z, a, u, v) => { const h = p.sec === 2 && p.out > 0 && p.out < 130 ? (u % 5 && v % 4 ? 0.95 : 0) : p.sec === 1 && p.out > -8 && p.out < 95 ? (u % 4 ? 0.8 : 0) : p.sec === 0 && p.out > -16 && p.out < 80 ? (blot(x, z, 0.02) > -0.1 ? 0.7 : 0.08) : p.sec !== 3 && p.sec !== 4 && p.out > 8 && blot(x, z, 0.017) > 0.4 ? 0.5 : 0;
        if (!maybe(h)) return; const k = pick([['tin', 'tin', 'shed', 'thatch'], ['thatch', 'plaster', 'row', 'thatch'], ['teak', 'tin', 'row', 'plaster', 'thatch', 'teak'], ['thatch'], ['thatch'], ['thatch', 'thatch', 'teak']][p.sec]); put(k, x, z, a + (maybe(0.5) ? Math.PI : 0) + (rnd() - 0.5) * 0.12, ...SIZE[k], { on: 'stilts' }); });
      for (let k = 0; k < 3; k++) plots(12, 9.5, 5, (p, x, z, a) => { if (p.sec === 2 && p.out < 12 && maybe(0.8)) { const k = pick(['teak', 'tin', 'thatch', 'plaster']); put(k, x, z, a + (maybe(0.5) ? Math.PI : 0), SIZE[k][0] + 1.2, SIZE[k][1] + 1.2, { on: 'stilts' }); } }); // on the bank and over the water, wherever one still fits: the front of the street; the margin leaves a passage of a boat's width between two of them
      // boats and nets: turned any way
      plots(20, 15, 12, (p, x, z, a) => { if (p.out > 0) return; if (p.sec === 0 && maybe(0.4)) maybe(0.65) ? put('fisher', x, z, a + (rnd() - 0.5) * 1.2, 9, 2.3) : put('nets', x, z, a, 5.4, 1); if (p.sec === 2 && maybe(0.2)) put('sampan', x, z, rnd() * 6, 2.6, 1.6); });
      plots(7.6, 6.6, 3, (p, x, z) => { if (p.sec === 1 && p.out < 0 && maybe(blot(x, z, 0.07) > -0.15 ? 0.7 : 0.06)) put('sampan', x, z, rnd() * 6, 2.6, 1.6); });
      // the palm groves: thickets standing in the water like islands, open water between them
      plots(8.5, 8.5, 4, (p, x, z) => { if (p.out > 0) return; if (p.sec === 3 && maybe(blot(x, z, 0.06) > 0.02 ? 0.75 : 0.04)) put(maybe(0.6) ? 'nipa' : 'mangrove', x, z, rnd() * 6, 2.6, 2.6); });
      plots(6, 6, 4, (p, x, z) => { if (p.out > 0) return; const b = blot(x, z, 0.05); if (p.sec === 3 ? b < -0.2 && maybe(0.3) : p.sec !== 5 && p.sec !== 1 && b > 0.45 && maybe(0.3)) put('hyacinth', x, z, rnd() * 6, 2.4, 1.8, { solid: 0 }); if (p.sec === 5 && p.out > -28 && b > 0.05 && maybe(0.6)) put('lotus', x, z, rnd() * 6, 2.4, 2.2, { solid: 0 }); });
      // the country behind: rice fields square to their quarter, groves between them, palms where the bank is bare
      plots(37, 27, 0, (p, x, z, a) => { if (p.out > (p.sec === 3 ? 70 : 16) && blot(x, z, 0.011) > -0.15) put('paddy', x, z, a, 18, 13, { on: 'land', solid: 0, v: Math.floor((blot(x, z, 0.02) + 1) * 5.9) }); });
      plots(9.5, 9.5, 7, (p, x, z) => { if (p.out < 1) return; const b = blot(x, z, 0.035), far = p.out > 45, w = p.sec === 3 ? (p.out < 26 ? 0.75 : p.out < 90 ? 0.4 : 0.12) : p.out < 26 ? (b > 0.05 ? 0.45 : 0.05) : (b > 0 ? 0.3 : 0.05) * (p.out > 150 ? 0.45 : 1);
        if (maybe(w)) put(pick(far ? ['cocoFar', 'cocoFar', 'cocoFar', 'cocoFar', 'cocoFar', 'cocoFar', 'bambooFar'] : p.sec === 3 ? ['nipa', 'coco', 'coco', 'areca', 'bamboo', 'banana', 'mangrove'] : p.sec === 5 ? ['coco', 'coco', 'reed'] : ['coco', 'banana', 'coco', 'bamboo', 'reed']), x, z, rnd() * 6, 2, 2, { on: 'land', solid: 0 }); });
    }
    return built = { RIVER, DECOR, CROCS, CANALS, obst: DECOR.filter(o => o[6]).map(o => [o[1], o[2], o[4], o[5], o[3]]) }; };
    // MEKONG RUSH: a long-tail boat race on a made-up delta at dawn, one closed channel of 5.6 km on flat water. Scenery: src/maps/mekong/.
    // The centre line and the width are those of the plan: point k is k x 20 m from the start, x = east, z = south, the fourth number half the width of the channel (narrower in town, see TOWN). segs: its six sectors, in metres
    G.MAPS.push({ id: 'mekong', label: 'MEKONG RUSH', W: 24, camH: 3.9, dial: [150, 207], grip: 18, sc: 1, tun: null, hotList: [190, 247], sect: [72, 190], amb: [], lookAhead: 1, surf: { backdrop: 'damp' }, // damp: it slides more than a road
      segs: [[0, 'S01 PÊCHEURS'], [638, 'S02 MARCHÉ FLOTTANT'], [1442, 'S03 CANAUX DE LA VILLE'], [2216, 'S04 PALMERAIE'], [3811, 'S05 PORT AGRICOLE'], [4942, 'S06 GRAND MÉKONG']],
      get pts() { return delta().RIVER; }, get decor() { return delta().DECOR; }, get obst() { return delta().obst; }, get crocs() { return delta().CROCS; }, get canals() { return delta().CANALS; }, prow: 0.35, steady: 1,
      car: car({ label: 'LONG-TAIL', ratios: [2.9, 2, 1.5, 1.18], final: 2.5, wheel: 0.31, mass: 1000, idle: 900, red: 6200, cd: 0.9, area: 2.2, tq: [0, 300, 420, 490, 524, 516, 472, 390, 260], trac: 13, grip: 1, lock: 1.1, sound: 1.1, engine: 'longtail', look: { type: 'longtail', col: 0xc8402c } }),
      radio: RADIO.mekong, rivals: ['LINH', 'SOMCHAI', 'BAO'],
      th: { small: [], scenery: 'mekong', withoutRoad: 1, haze: [[113, 188, 50, 700]], dust: [0.72, 0.68, 0.56], bevel: 1, shadows: { soft: 1 }, fog: 0xe6c6a0, fogD: [220, 1500], isFar: 3000, sky: [[0, '#5d7f9c'], [0.25, '#93a6ae'], [0.4, '#d8b898'], [0.48, '#f2c890'], [0.5, '#e6c6a0'], [1, '#e6c6a0']], stars: 0,
        orb: { dir: [0.8, 0.24, 0.3], col: '#ffe6b0', shadows: '#ffe0b0', imgSize: 200 }, hemi: [0xd4d4d0, 0x8c8460, 0.95], sun: [0xffd8a0, 0.8], headlights: 0, bloom: 0.02, scan: 0.05,
        chev: 0, withoutCones: 1, nObjects: 0, wallH: 0, road: ['#6d8a78', '#6d8a78', '#6d8a78', '#6d8a78', '#6d8a78', '#6d8a78', false], intoWall: ['#d8b468', '#b08a48', '#6e5228', '#4e4a34'], startLine: [0xc8402c, 0xf2e6c4, '#f2e6c4'],
        hud: { y: '#fff2cc', c: '#8fd0c4', r: '#ff5a3c', backdrop: 'rgba(24,48,46,.9)', edge: { top: 'vine', frame: '#b08a48', round: 1 }, gauge: 'stilts', split: 0, jp: null, over: [null, 'DELTA · 05:40'], heading: ['MEKONG', 'RUSH'] } } });
  }
  id = asked; G.MAP_DEF = G.MAPS.find(m => m.id === id) || G.MAPS[0];
  // Drafts: maps in the making, played with ?map=<id> only. Outside MAPS: no menu card, no cup, no records, no reference lap to keep. A draft moves up into MAPS once its layout is accepted.
  // ROAD TO BERLIN: from the beach of 6 June 1944 to the Brandenburg Gate, one road, 7 km, in a Sherman. Scenery: src/maps/berlin/.
  // The road is written as the plan gives it: legs [length in m, turn in degrees (+ = left), name], then the altitude and the FULL width [m from the start, value]. The curvature of a bend rises over its first fifth and falls over its last one.
  // x = east; z = -north, or the whole map would be mirrored. One control point every 10 m: point k is k × 10 m from the start, 687 = the finish, then the run-out, then the ramp of the landing craft before the start.
  {
    const legs = [
      [50, 0, 'D-DAY-01 PORTE DE LA PÉNICHE'], [130, 0, 'D-DAY-02 PLAGE SOUS LE FEU'], [150, 85, 'D-DAY-03 VIRAGE DES HÉRISSONS'], [140, 0, 'D-DAY-04 PIED DE LA FALAISE'],
      [90, -40, 'D-DAY-05 DÉBUT DE LA MONTÉE'], [110, 50, 'D-DAY-06 CORNICHE'], [110, -45, 'D-DAY-07 CORNICHE HAUTE'], [70, 0, 'D-DAY-08 VUE SUR LA MER'],
      [90, 40, 'D-DAY-09 DERNIÈRE RAMPE'], [170, -130, 'D-DAY-10 SOMMET DE LA FALAISE'], [90, 0, 'D-DAY-11 VERS LE BOCAGE'], [60, 0, 'BOCAGE-01 ENTRÉE DANS LE BOCAGE'],
      [125, 80, 'BOCAGE-02 COURBE DU VERGER'], [45, 0, 'BOCAGE-03 COURT RÉPIT'], [130, -105, 'BOCAGE-04 VIRAGE DU CHEMIN CREUX'], [105, 90, 'BOCAGE-05 CONTRE-APPUI'],
      [90, 0, 'BOCAGE-06 CHAMP OUVERT'], [125, 65, 'BOCAGE-07 CONTOUR DE FERME'], [130, -110, 'BOCAGE-08 RELANCE SUR LE CHEMIN'], [40, 0, 'BOCAGE-09 ENTRÉE DE VILLE'],
      [90, 0, 'CAEN-01 RUE D’ACCÈS'], [110, 90, 'CAEN-02 CARREFOUR PAVÉ'], [80, 0, 'CAEN-03 RUE DES FAÇADES'], [125, -95, 'CAEN-04 VIRAGE DU CLOCHER'],
      [90, 0, 'CAEN-05 BOULEVARD'], [100, -80, 'CAEN-06 ENTRÉE DE PLACE'], [60, 0, 'CAEN-07 PLACE OUVERTE'], [135, 115, 'CAEN-08 DRIFT DE LA PLACE'],
      [110, -35, 'CAEN-09 SORTIE DE VILLE'], [100, 0, 'ARDENNES-01 ENTRÉE DE FORÊT'], [170, 95, 'ARDENNES-02 GRANDE COURBE FORESTIÈRE'], [120, -65, 'ARDENNES-03 CONTRE-APPUI EN DESCENTE'],
      [115, -100, 'ARDENNES-04 VIRAGE DE VALLÉE'], [50, 0, 'ARDENNES-05 APPROCHE DU LACET'], [180, 155, 'ARDENNES-06 LACET FORESTIER'], [120, -55, 'ARDENNES-07 RELANCE BOISÉE'],
      [100, 0, 'ARDENNES-08 CLAIRIÈRE'], [145, 65, 'ARDENNES-09 DESCENTE VERS LE RHIN'], [50, 0, 'ARDENNES-10 TRANSITION ROCHEUSE'], [120, -80, 'RHIN-01 DESCENTE DU VERSANT'],
      [80, 0, 'RHIN-02 VUE SUR LE FLEUVE'], [190, -90, 'RHIN-03 GRANDE COURBE DU VERSANT'], [110, 75, 'RHIN-04 ALIGNEMENT DU PONT'], [130, 0, 'RHIN-05 APPROCHE FERROVIAIRE'],
      [250, 0, 'RHIN-06 PONT DU RHIN'], [130, 55, 'RHIN-07 SORTIE DU PONT'], [140, 0, 'RHIN-08 TRANSITION VERS BERLIN'], [120, 0, 'BERLIN-01 ENTRÉE DE BANLIEUE'],
      [64, -90, 'BERLIN-02 ANGLE DES ENTREPÔTS'], [130, 0, 'BERLIN-03 BOULEVARD BARRÉ'], [64, 90, 'BERLIN-04 CARREFOUR DES TRAMWAYS'], [130, 0, 'BERLIN-05 AVENUE EN RUINES'],
      [64, 90, 'BERLIN-06 ANGLE DE LA BARRICADE'], [100, 0, 'BERLIN-07 RUE ÉTROITE'], [64, -90, 'BERLIN-08 ANGLE DU MÉTRO'], [120, 0, 'BERLIN-09 RUE DES TRAMWAYS'],
      [64, -90, 'BERLIN-10 ANGLE DE LA GARE'], [90, 0, 'BERLIN-11 AVENUE DU CHAR BRÛLÉ'], [64, 90, 'BERLIN-12 ENTRÉE DE LA PLACE'], [76, 0, 'BERLIN-13 PLACE MONUMENTALE'],
      [190, -145, 'BERLIN-14 GRAND DRIFT FINAL'], [120, 45, 'BERLIN-15 ALIGNEMENT FINAL'], [160, 0, 'BERLIN-16 PORTE DE BRANDEBOURG']],
      alt = [[0, 2.6], [50, 1.4], [180, 2], [330, 3], [470, 4], [560, 9], [670, 17], [780, 25], [850, 29.5], [940, 33], [1110, 33], [1200, 31], [1325, 33], [1450, 39], [1585, 35], [1740, 43], [1870, 48], [2050, 50], [2260, 49], [2490, 53], [2700, 50], [2950, 55], [3050, 60], [3220, 69], [3340, 63], [3455, 57], [3505, 56], [3685, 68], [3805, 73], [3905, 72], [4050, 64], [4100, 60], [4220, 53], [4300, 48], [4490, 35], [4600, 29], [4730, 28], [4980, 28], [5110, 35], [5250, 42], [5370, 44], [5628, 48], [5986, 45], [6324, 43], [6500, 42], [6870, 42]],
      width = [[0, 17], [38, 17], [75, 32], [180, 40], [330, 36], [460, 30], [560, 26], [670, 24], [850, 24], [1000, 30], [1110, 28], [1200, 24], [1450, 25], [1750, 30], [2000, 26], [2050, 22], [2140, 24], [2250, 20], [2380, 24], [2440, 34], [2550, 36], [2650, 42], [2790, 40], [2900, 30], [3000, 32], [3250, 38], [3500, 40], [3700, 44], [3850, 38], [4000, 36], [4200, 36], [4400, 38], [4600, 30], [4720, 24], [4990, 24], [5120, 32], [5250, 32], [5360, 24], [5434, 30], [5480, 38], [5550, 36], [5628, 28], [5690, 36], [5750, 30], [5815, 18], [5925, 18], [5990, 28], [6040, 36], [6100, 30], [6170, 20], [6255, 20], [6330, 42], [6400, 42], [6590, 32], [6710, 26], [6870, 26]],
      // what stands on the drivable ground, solid: [m from the start, m to the right of the axis, half-width across, half-length along, turn in degrees, kind (scenery-berlin.js), height]. Keep 6 m free on one side at least
      wrecks = [[100, -10, 6, 1.2, 0, 'hedgehogs', 1.6], [170, 9, 6, 1.2, 0, 'hedgehogs', 1.6], [235, 11, 1.4, 2.5, 20, 'tank', 2.6], [300, -10, 4, 1.2, 0, 'hedgehogs', 1.6], [365, 10, 6, 1.2, 0, 'hedgehogs', 1.6], [430, -8, 4.5, 1.2, 0, 'hedgehogs', 1.6],
        [5492, 3.5, 1.4, 6.5, 0, 'tram', 3.2], [5535, 9.5, 7, 1.5, 0, 'barricade', 2.2], [5668, -7, 6, 3.5, 0, 'rubble', 2.6], [5718, 8, 7, 3.5, 0, 'rubble', 2.6], [5872, -5, 2.6, 1.2, 15, 'car', 1.6], [6045, 7, 5, 1.4, 20, 'tram', 3.2], [6085, -8, 6, 1.5, 0, 'barricade', 2.2], [6222, -4, 1.4, 2.5, 25, 'tank', 2.6], [6362, 0, 3, 3, 0, 'column', 42]];
    // smooth curve through the points that never overshoots them (monotone cubic, Fritsch-Carlson)
    const smooth = P => { const n = P.length, d = P.slice(1).map((p, i) => (p[1] - P[i][1]) / (p[0] - P[i][0])), h = P.slice(1).map((p, i) => p[0] - P[i][0]);
      const m = P.map((_, i) => { if (!i || i === n - 1) return d[i ? n - 2 : 0]; if (d[i - 1] * d[i] <= 0) return 0; const a = 2 * h[i] + h[i - 1], b = h[i] + 2 * h[i - 1]; return (a + b) / (a / d[i - 1] + b / d[i]); });
      return s => { if (s <= P[0][0]) return P[0][1]; if (s >= P[n - 1][0]) return P[n - 1][1]; const i = P.findIndex(p => p[0] > s) - 1, t = (s - P[i][0]) / h[i], u = 1 - t; return P[i][1] * (1 + 2 * t) * u * u + m[i] * h[i] * t * u * u + P[i + 1][1] * t * t * (3 - 2 * t) - m[i + 1] * h[i] * t * t * u; }; };
    const y = smooth(alt), w = smooth(width), END = 687, OUT = 26, r = v => Math.round(v * 100) / 100, pts = [], segs = [];
    let s0 = 0; for (const [len, turn, name] of legs) { segs.push({ a: s0, b: s0 += len, turn, name }); }
    const bend = s => { const g = segs.find(g => s < g.b); if (!g) return 0; const f = (s - g.a) / (g.b - g.a); return g.turn * Math.PI / 180 / (0.8 * (g.b - g.a)) * Math.min(1, f / 0.2, (1 - f) / 0.2); };
    let x = 0, z = 0, th = 0; // th: heading, + = left
    for (let s = 0; s <= (END + OUT) * 10; s++) { if (s % 10 === 0) pts.push([r(x), r(z), r(y(s)), r(w(s) / 2)]); const t2 = th + (bend(s) + bend(s + 1)) / 2; x += (Math.cos(th) + Math.cos(t2)) / 2; z -= (Math.sin(th) + Math.sin(t2)) / 2; th = t2; }
    for (let k = -8; k < 0; k++) pts.push([k * 10, 0, 2.6, 8.5]);
    const obst = wrecks.map(([s, d, hx, hz, a, kind, ht]) => { const i = Math.floor(s / 10), f = s / 10 - i, [p, q] = [pts[i], pts[i + 1]], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz); return [r(p[0] + dx * f - dz / l * d), r(p[1] + dz * f + dx / l * d), hx, hz, r(Math.atan2(-dx, -dz) + a * Math.PI / 180), r(y(s)), kind, ht]; });
    // BLACK SMOKE, the city first: its streets, then the race that borrows some of them. x = east, z = south, metres; nothing of the layout is written anywhere else.
    // RACE: the crossroads the race goes through, [x, z, altitude, radius of the turn, half-width of the roadway and width of each pavement of the street that leaves it]. The lap starts START m after the first one.
    // SIDE: the other streets, [half-width between the houses, points]: the race leaves them closed by a hoarding. CIRCUS: the round places, [x, z, radius, half-size of what stands in the middle]; the first one is open all round (M.place)
    const LONDON = (() => {
      const RACE = [[-10, 400, 8.6, 38, 11, 4], [40, -20, 10.5, 52, 11, 4], [-190, -150, 11, 150, 11, 4], [-170, -440, 11, 90, 8.5, 3], [250, -450, 11, 36, 8, 2.6], [265, -250, 10.5, 34, 8, 2.6], [500, -240, 10.5, 34, 8, 2.6], [520, -400, 10.6, 40, 7.2, 2.3], [700, -290, 10.2, 55, 7.2, 2.3], [870, -370, 9.6, 60, 7.2, 2.3], [1040, -330, 8.6, 42, 7, 2.2], [1075, -146, 8.4, 60, 8.5, 2.6], [1400, 162, 7.4, 42, 7.2, 2.4], [1380, 330, 5.4, 34, 7.2, 2.4], [1000, 360, 4.7, 36, 7.6, 2.6], [992, 752, 4.6, 38, 11, 3.4], [640, 757, 4.6, 400, 11, 3.4], [330, 742, 5, 45, 6.2, 1.8], [290, 440, 7.4, 34, 5.8, 1.8]], START = 170;
      const CIRCUS = [[40, -20, 46, 6]];
      // the barrage of Piccadilly Circus, from the exit back to the entrance, on both sides of its monument: only the way to the left stays open. [x, z of each end]; its arrows point from the second end to the first
      const BARRAGE = [[9.5, -54.5, 36, -25], [47, -14, 49.8, 25]];
      // no street carries on straight ahead where the race turns: the driver would follow it into the hoarding
      const SIDE = [[12, [[40, -20], [250, -70], [590, -60]]], [9, [[12, 215], [-440, 170]]], [9, [[12, 215], [250, 150], [620, 330]]], [9, [[190, -448], [215, -720]]], [8, [[380, -245], [390, -65]]], [9, [[610, -345], [590, -60], [620, 330], [650, 757]]], [8, [[610, -345], [660, -700]]], [8, [[1040, -330], [1130, -680]]], [8, [[1058, -240], [820, -90], [590, -60]]], [8, [[1392, 245], [1800, 235]]], [9, [[996, 520], [620, 330], [290, 440]]], [8, [[-10, 400], [-60, 735], [-440, 740]]]];
      // the axis, a point every metre: straight from one crossroads to the next, an arc at each
      const n = RACE.length, P = [], unit = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l, l]; }, ends = [];
      for (let i = 0; i < n; i++) { const c = RACE[i], [ux, uz] = unit(RACE[(i + n - 1) % n], c), [vx, vz] = unit(c, RACE[(i + 1) % n]), a = Math.atan2(ux * vz - uz * vx, ux * vx + uz * vz), t = c[3] * Math.tan(Math.abs(a) / 2), m = Math.max(2, Math.round(Math.abs(a) * c[3])), sg = Math.sign(a), ox = c[0] - ux * t - uz * sg * c[3], oz = c[1] - uz * t + ux * sg * c[3];
        ends.push(P.length); for (let k = 0; k <= m; k++) { const b = a * k / m, q = Math.cos(b), s = Math.sin(b), rx = uz * sg * c[3], rz = -ux * sg * c[3]; P.push([ox + rx * q - rz * s, oz + rx * s + rz * q, i, k === m ? 1 : k / m]); }
        c.out = [c[0] + vx * t, c[1] + vz * t]; c.in = [c[0] - ux * t, c[1] - uz * t]; c.last = P.length; }
      const L = []; for (let i = 0; i < n; i++) { L.push(...P.slice(ends[i], RACE[i].last).map(p => [p[0], p[1], i, 1])); const a = RACE[i].out, [vx, vz, l] = unit(a, RACE[(i + 1) % n].in), m = Math.round(l); for (let k = 1; k < m; k++) L.push([a[0] + vx * l * k / m, a[1] + vz * l * k / m, i, 0]); }
      const N = L.length, at = j => L[(j % N + N) % N], first = L.findIndex(p => !p[3]) + START;
      const mean = (j, r, f) => { let v = 0; for (let k = -r; k <= r; k += 2) v += f(at(j + k)); return v / (r + 1); }, STEP = 8, m = Math.round(N / STEP), pts = [], alt = []; // widths and altitude slide from one street to the next round the crossroads
      { let j0 = L.findIndex(p => p[2] === 0); const mid = RACE.map((_, i) => { const l = L.map((p, j) => p[2] === i && p[3] ? j : -1).filter(j => j >= 0); return l[l.length >> 1]; }); for (let j = 0; j < N; j++) { let i = n - 1; for (let k = 0; k < n; k++) if (mid[k] <= j) i = k; const a = mid[i], b = mid[(i + 1) % n] + (i === n - 1 ? N : 0), f = ((j < mid[0] ? j + N : j) - a) / (b - a); alt[j] = RACE[i][2] + (RACE[(i + 1) % n][2] - RACE[i][2]) * f * f * (3 - 2 * f); } }
      for (let k = 0; k < m; k++) { const j = first + Math.round(k * N / m), p = at(j), a = at(j - 1), b = at(j + 1), [tx, tz] = unit(a, b), hw = mean(j, 24, q => RACE[q[2]][4]), foot = mean(j, 24, q => RACE[q[2]][5]);
        const reach = sd => { let w = hw + foot; for (const [x, z, r] of CIRCUS.slice(1)) for (let e = -30; e <= 30; e += 2) { const q = at(j + e), px = q[0] - x, pz = q[1] - z, nx = -tz * sd, nz = tx * sd, h = px * nx + pz * nz, d = h * h - px * px - pz * pz + r * r; if (px * px + pz * pz < r * r) w = Math.max(w, -h + Math.sqrt(d) - 0.55 * Math.abs(e)); } return w; }; // the two other circuses open and close at a slope a car can follow
        const l = reach(-1), r = reach(1), y = alt[(j % N + N) % N], R2 = v => Math.round(v * 100) / 100; pts.push([p[0], p[1], y, Math.max(hw, Math.min(l, r, 24) - foot), l, r].map(R2)); }
      const idx = metres => Math.round(metres / N * m) % m, leg = i => { const j = L.findIndex(p => p[2] === i && p[3]); return ((j - first) % N + N) % N; }; // metres of the lap at which a turn begins
      const obst = CIRCUS.flatMap(([x, z, , e]) => [0, Math.PI / 4].map(a => [x, z, e, e, a])).concat(BARRAGE.map(([a, b, c, d]) => [(a + c) / 2, (b + d) / 2, Math.hypot(c - a, d - b) / 2, 0.3, Math.atan2(b - d, c - a)])); // an octagon, then the barrage
      return { pts, idx, leg, obst, streets: SIDE, circus: CIRCUS, barrage: BARRAGE, legs: RACE.map((_, i) => [leg(i), i]).sort((a, b) => a[0] - b[0]), place: { c: [CIRCUS[0][0], CIRCUS[0][1]], r: CIRCUS[0][2], a: 0 } };
    })();
    // THE LAST EXTRAVAGANZA: the roads that link the houses of a magnate round a bay, one night of 1929. Circles [x, z, radius (+ right, - left), half-width, name] joined by their common tangents, in metres: x = east, z = south. Those without a name wind the bends in and out, so that the road turns between them too.
    // Some of them go round a building (ROUND, by the name of the circle), two of these on a floor that turns; a third floor turns in the palace. Scenery: src/maps/extravaganza/
    const EXTRAVAGANZA = (() => {
      const LEAD = 80, OUT = 240, STEP = 10, START = [-1071, -561], END = [-100, -552];
      const C = [[-1003, -503, 58, 11, 'court right'], [-892, -541, -48, 11, 'court left'], [-812, -442, 46, 13, 'fountain court'], [-870.8, -527.8, 150], [-931.3, -287.1, -95], [-965, -328, -42, 12, 'garden hairpin'], [-928.9, -385.7, -110],
        [-869.8, -181.1, 100], [-838, -232, 40, 12, 'terrace hairpin'], [-876.7, -302, 120], [-949.3, -80.1, -110], [-985, -138, -42, 12, 'orangery hairpin'], [-938.7, -187.8, -110], [-897.2, 112.7, 190], [-850, 42, 105, 12, 'gate of the bay'],
        [-904.6, 77.3, 170], [-524, 144.5, -210], [-598, 175, -130, 13, 'Grand Hotel'], [-552.3, 154.7, -180], [-712, 465.4, 160], [-648, 437, 90, 13, 'villas'], [-470, 500, -95, 13, 'yacht club'], [-435.4, 433.5, -170], [-204.5, 673.5, 160],
        [-215, 560, 46, 13, 'bandstand'], [-274.1, 584.5, 110], [14.8, 644.6, -180], [-105, 700, -48, 14, 'cab rank'], [-110.4, 618.2, -130], [55.7, 816, 120], [56, 754, 58, 12, 'sheds'], [32.8, 789, 100], [238, 718.4, -110],
        [215, 765, -58, 12, 'customs house'], [745, 370, 56, 12, 'bridgehead'], [796.2, 460.5, 160], [903.4, 197.1, -120], [965, 245, -42, 12, 'bank'], [897.1, 240.7, -110], [1064.1, 48, 140], [985, 60, 60, 12, 'under the elevated railway'],
        [1061.8, 82.4, 140], [866, -110.1, -130], [950, -110, -46, 14, 'exchange'], [870.4, -43.1, -150], [936.7, -309.6, 120], [880, -262, 46, 13, 'tower of time'], [944.1, -207.8, 130], [909, -450.4, -110], [955, -415, -52, 11, 'insurance'],
        [1018, -556, 90], [878, -612, -40, 12, 'Solstice'], [766, -622, 40, 12, 'Cabaret Rouge'], [654, -612, -40, 12, 'Moonlight'], [532, -630, 48, 11, 'midnight right'], [398, -602, -52, 11, 'midnight left'], [376.6, -527, -130],
        [232.2, -725.1, 110], [222, -668, 52, 12, 'gatehouse'], [276.7, -737, 140], [11, -729.3, -120], [52, -781, -54, 13, 'palace'], [22.4, -711, -130], [-152.4, -711, -130], [-182, -781, -54, 13, 'gallery left'],
        [-270, -712, 46, 12, 'gallery right'], [-312.8, -722.1, 90], [-172.1, -565, -120], [-235, -600, -48, 13, 'Diamond Fountain']];
      const HALL = [-64, -841, 45, 24], TURN = 0.28; // the palace: centre, half-length, half-width of its floor. TURN: rad/s, 40 to 48 km/h under the wheels
      // the ten round places in the order of the road: [bend, r inside, r outside, sense of the floor: with the bend, or 0 where nothing turns]. The scenery knows each by its rank
      const ROUND = [['fountain court', 32, 60, 1], ['bandstand', 32, 60, 0], ['cab rank', 24, 46, 0], ['exchange', 26, 48, 0], ['tower of time', 34, 62, 1], ['Solstice', 27, 53, 0], ['Cabaret Rouge', 27, 53, 0], ['Moonlight', 27, 53, 0], null, ['Diamond Fountain', 34, 62, 0]], places = ROUND.map(t => t ? [...C.find(c => c[4] === t[0]).slice(0, 2), t[1], t[2], t[3] * TURN] : [HALL[0], HALL[1], 0, 32, 0.16]), plates = places.filter(p => p[4]); // the disc of the palace turns slower: it pushes sideways, and at the speed of the others a car that did not correct at once was thrown into the right wall
      // [metre, height]: level through every floor
      const ALT = [[0, 60], [200, 54], [480, 54], [708, 44], [967, 33], [1240, 20], [1460, 12], [1730, 7], [2310, 5], [3000, 5], [3233, 9], [3383, 17], [3583, 27], [3793, 18], [3953, 14], [4319, 14], [4560, 17], [4990, 17], [5285, 26], [5840, 26], [6167, 31], [6490, 37], [6660, 37], [6860, 35], [7400, 35]];
      // forecourts one may drive on, beside the road: [from, to, metres on the left, on the right]. Few and long, held through the outside of a bend, where a tail needs them: the gravel court (left, then right), the drive of the Grand Hotel, the lane where the taxis wait, the sheds, the customs yard, the square at the head of the bridge, the awnings up to the Hotel Midnight, the lawns before the palace, the terrace past the finish. An edge moves out over RAMP metres for each metre it gives: it never comes at a car at more than 8 degrees. The hall of the palace opens and closes the same way
      const OPEN = [[60, 130, 6, 0], [60, 205, 0, 4], [1640, 1800, 0, 6], [2695, 2855, 0, 4], [2975, 3030, 5, 0], [3120, 3235, 0, 5], [3955, 4060, 4, 0], [5775, 6060, 4, 0], [6250, 6420, 0, 5], [7275, 7330, 6, 7]];
      // half-width between two bends, from a metre on: drive of the estate, sea front, harbour, streets of the city, boulevard, exhibition. The bends are wider (their circle), for EXIT more after their end, by INSIDE more on the inner side but for the round places. The rivals and the reference lap keep KEEP more from the edges than elsewhere: the room a tail needs
      const STREET = [[-LEAD, 9.5], [1455, 12.5], [2700, 11], [3293, 12], [3893, 9], [5290, 9.5], [6145, 11], [7095, 13]], INSIDE = 2, KEEP = 3.5, EXIT = 30, RAMP = 11;
      const P = [], bends = [], line = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], m = Math.round(Math.hypot(dx, dz)), h = Math.atan2(dz, dx); for (let k = 0; k < m; k++) { const f = k / Math.hypot(dx, dz); P.push([a[0] + dx * f, a[1] + dz * f, h, 0, 0]); } };
      const all = [[...START, 0, 11], ...C, [...END, 0, 13]], on = (c, h) => [c[0] + c[2] * Math.sin(h), c[1] - c[2] * Math.cos(h)]; // on: the point of a circle where the road heads h
      const head = all.slice(1).map((b, i) => { const a = all[i], dx = b[0] - a[0], dz = b[1] - a[1]; return Math.atan2(dz, dx) - Math.asin(Math.max(-1, Math.min(1, (b[2] - a[2]) / Math.hypot(dx, dz)))); }); // (a circle that touches the next from inside: the ratio is 1, give or take the rounding)
      line([START[0] - LEAD, START[1]], START);
      head.forEach((h, i) => { const a = all[i], c = all[i + 1], sg = Math.sign(c[2]); line(on(a, h), on(c, h)); if (!sg) return;
        let turn = (head[i + 1] - h) * sg % (2 * Math.PI); if (turn < 0) turn += 2 * Math.PI; const m = Math.max(2, Math.round(turn * c[2] * sg)); if (c[4]) bends.push([c[4], P.length - LEAD, P.length - LEAD + m, c[2]]); // where it starts and ends, in metres
        for (let k = 0; k < m; k++) { const q = h + sg * turn * k / m; P.push([...on(c, q), q, c[3] || 0, !c[4] || ROUND.some(t => t && t[0] === c[4]) ? 0 : sg]); } });
      const len = P.length - LEAD; { let [x, z] = END, h = head[head.length - 1]; for (let k = 0; k < OUT; k++) { h += k > 60 && k < 170 ? 0.005 : 0; P.push([x, z, h, 13, 0]); x += Math.cos(h); z += Math.sin(h); } }
      { let w = 0, left = 0; P.forEach((p, j) => { if (p[3]) { w = p[3]; left = EXIT; } else p[3] = left-- > 0 ? w : STREET.findLast(q => j - LEAD >= q[0])[1]; }); }
      const ease = f => { f = Math.max(0, Math.min(1, f)); return f * f * (3 - 2 * f); }, R2 = v => Math.round(v * 100) / 100;
      const height = s => { let i = 0; while (i < ALT.length - 2 && ALT[i + 1][0] <= s) i++; const [a, b] = [ALT[i], ALT[i + 1]]; return a[1] + (b[1] - a[1]) * ease((s - a[0]) / (b[0] - a[0])); };
      const mean = (j, q) => { let v = 0; for (let k = -21; k <= 21; k += 3) v += P[Math.max(0, Math.min(P.length - 1, j + k))][q] / 15; return v; }, palace = P.reduce((b, p, j) => Math.hypot(p[0] - HALL[0], p[1] - HALL[1]) < Math.hypot(P[b][0] - HALL[0], P[b][1] - HALL[1]) ? j : b, 0), half = j => { const v = mean(j, 3); return v + (HALL[3] - v) * ease(1 - (Math.abs(j - palace) - HALL[2]) / (RAMP * (HALL[3] - v))); };
      const at = s => { const j = Math.max(0, Math.min(P.length - 1, Math.round(LEAD + s))), w = half(j), more = q => Math.max(0, ...OPEN.map(o => o[q] * ease(1 + Math.min(s - o[0], o[1] - s) / (RAMP * o[q] || 1)))); const i = mean(j, 4) * INSIDE; return [P[j][0], P[j][1], height(s), w - KEEP, w + Math.max(more(2), -i), w + Math.max(more(3), i)].map(R2); };
      const nf = Math.round(len / STEP), no = Math.floor(OUT / STEP) - 1, pts = []; for (let k = 0; k <= nf; k++) pts.push(at(k * len / nf)); for (let k = 1; k <= no; k++) pts.push(at(len + k * STEP)); for (let k = LEAD / STEP; k > 0; k--) pts.push(at(-k * STEP));
      const last = P[Math.round(LEAD + len + 230)], solid = [...[0, Math.PI / 4].map(a => [HALL[0], HALL[1], 4, 4, a]), [START[0] - LEAD - 7, START[1], 4.6, 17.3], [last[0], last[1], 1.1, 16, -last[2], , , , , , true]]; // the diamond car of the palace, on the axis, the only thing one drives round: an octagon that puts a car aside. Then the two ends of the road: the closed gates of the estate behind the start, the limousines across the terrace
      return { pts, places, plates, bends, hall: HALL, solid, len, sprint: [nf, nf + no], point: s => Math.round(s / len * nf) }; // point: the number of the point at a metre
    })();
    // EXTINCTION '66, THE LAST DRIFT: a tyrannosaurus drifts through the last day of the Cretaceous. One road from start to finish that looks like two laps: half a ridge, a loop to the west, the ridge, a loop to the east after the impact, the ridge again; its circles are the same each time, so the three passes lie exactly on each other.
    // Circles [x, z, radius (+ right, - left), half-width, name] joined by their common tangents, in metres: x = east, z = south. Scenery: src/maps/extinction/
    const EXTINCTION = (() => {
      const STEP = 10, LEAD = 60, OUT = 190, BEFORE = 90, VERGE = 3; // VERGE: ground beyond the edge of the track, up to the bank that stops
      const K = [[125, 815, 125, 13, 'K1'], [60, 555, -115, 13, 'K2'], [205, 290, 115, 13, 'K3'], [35, 110, -95, 13, 'K4']], // the ridge, south to north
        A = [[35, -10, -95, 14, 'A1'], [-130, -185, 80, 12, 'A2'], [-325, -170, -90, 12, 'A3'], [-490, -265, 74, 12, 'A4'], [-650, -120, -108, 13, 'A5'], [-800, 120, 96, 15, 'A6'], [-1040, 250, -125, 16, 'A7'], [-970, 540, 88, 15, 'A8'], [-770, 560, -98, 15, 'A9'], [-600, 655, 76, 13, 'A10'], [-460, 670, -64, 12, 'A11'], [-370, 835, 64, 12, 'A12'], [-230, 850, -62, 12, 'A13'], [-95, 890, -95, 13, 'A14']],
        B = [[225, -10, 95, 14, 'B1'], [380, -165, -82, 13, 'B2'], [565, -75, 92, 14, 'B3'], [700, 130, -86, 14, 'B4'], [870, 90, 82, 13, 'B5'], [1040, 210, -78, 12, 'B6'], [1190, 300, 88, 13, 'B7'], [1130, 480, 84, 13, 'B8'], [960, 620, -76, 12, 'B9'], [790, 590, 78, 12, 'B10'], [615, 660, -84, 13, 'B11'], [430, 640, 90, 13, 'B12'], [290, 790, -66, 12, 'B13'], [95, 890, 95, 13, 'B14']];
      // heights: [bend, share of the way from its entry to that of the next one, y]
      const YK = [['K1', -1.7, 37], ['K1', -0.9, 39.5], ['K1', 0, 41], ['K2', 0, 44], ['K2', 1, 45.5], ['K3', 0, 43], ['K4', 0, 47], ['K4', 0.9, 48]], YA = [['A1', 0.2, 47.5], ['A2', 0, 40], ['A3', 0, 31], ['A4', 0, 27], ['A5', 0, 21], ['A5', 0.95, 14], ['A6', 0.5, 9], ['A7', 0.5, 8], ['A8', 0, 7], ['A9', 0.5, 8.5], ['A10', 0.5, 11], ['A11', 0, 13], ['A12', 0, 21], ['A13', 0, 26], ['A14', 0.1, 32]],
        YB = [['B1', 0.2, 47.5], ['B2', 0, 33], ['B3', 0, 22], ['B3', 0.9, 13], ['B4', 0.5, 12], ['B5', 0.4, 14], ['B6', 0, 17], ['B7', 0, 15], ['B8', 0, 20], ['B9', 0, 24], ['B10', 0, 21], ['B11', 0, 25], ['B12', 0, 29], ['B13', 0, 31], ['B14', 0.1, 33]];
      // the shortcuts on the inside of three bends, no more: [bend, half-width of the passage, thickness of the island between it and the track]. A passage is the arc of a larger circle that touches the same two straights; a jam shuts it
      const CUTS = [['A3', 7.5, 5], ['K2', 7.5, 5], ['B8', 7.5, 5]];
      const nrm = h => [-Math.sin(h), Math.cos(h)], R2 = v => Math.round(v * 100) / 100;
      const tangent = (P, Q) => { const dx = Q[0] - P[0], dz = Q[1] - P[1], h = Math.atan2(dz, dx) - Math.asin((Q[2] - P[2]) / Math.hypot(dx, dz)), [nx, nz] = nrm(h); return { h, a: [P[0] - P[2] * nx, P[1] - P[2] * nz], b: [Q[0] - Q[2] * nx, Q[1] - Q[2] * nz] }; };
      const P = [], info = []; let i0 = 0; // P: a point every metre, [x, z, heading, half-width], from the tangent before the line; info: [bend, metre of its entry, angle, radius, half-width, pass]
      { const all = [K[1], K[2], K[3], ...A, ...K, ...B, ...K], tg = all.slice(1).map((b, i) => tangent(all[i], b));
        tg.forEach((t, i) => { const w0 = all[i][3], c = all[i + 1], n = Math.round(Math.hypot(t.b[0] - t.a[0], t.b[1] - t.a[1])); for (let k = 0; k < n; k++) { const f = k / n; P.push([t.a[0] + (t.b[0] - t.a[0]) * f, t.a[1] + (t.b[1] - t.a[1]) * f, t.h, w0 + (c[3] - w0) * f]); } if (!i) i0 = P.length - BEFORE; if (i === tg.length - 1) return;
          let a = tg[i + 1].h - t.h; const sg = Math.sign(c[2]); while (a * sg < 0) a += sg * 2 * Math.PI; while (a * sg > 2 * Math.PI) a -= sg * 2 * Math.PI;
          info.push([c[4], P.length - i0, Math.round(a * 180 / Math.PI) * Math.PI / 180, Math.abs(c[2]), c[3], i < 2 + A.length ? 1 : i < 6 + A.length + B.length ? 2 : 3]);
          const m = Math.max(2, Math.round(Math.abs(a * c[2]))); for (let k = 0; k < m; k++) { const h = t.h + a * k / m, [nx, nz] = nrm(h); P.push([c[0] - c[2] * nx, c[1] - c[2] * nz, h, c[3]]); } }); }
      const all = n => info.filter(q => q[0] === n), IN = (n, p = 0) => all(n)[p][1], L = IN('K3', 2) - BEFORE, RIDGE2 = IN('K1'), RIDGE3 = IN('K1', 1); // L: the finish, on the start line, at the third pass
      const ALT = []; { const rel = { K1: 0, K2: IN('K2') - RIDGE2, K3: IN('K3', 1) - RIDGE2, K4: IN('K4', 1) - RIDGE2, end: IN('K4', 1) - RIDGE2 + 130 }, next = { K1: 'K2', K2: 'K3', K3: 'K4', K4: 'end' }, C = YK.map(([n, f, y]) => [f < 0 ? f * 90 : rel[n] + f * (rel[next[n]] - rel[n]) * (f === 1 ? 0.5 : 1), y]);
        const knots = T => T.map(([n, f, y]) => { const i = info.findIndex(q => q[0] === n); return [info[i][1] + f * (info[i + 1][1] - info[i][1]), y]; }), ridge = d => C.map(([s, y]) => [s + d, y]); ALT.push(...ridge(IN('K3') - rel.K3), ...knots(YA), ...ridge(RIDGE2), ...knots(YB), ...ridge(RIDGE3)); ALT.sort((a, b) => a[0] - b[0]); }
      const NA = ALT.length, d = [], m = []; for (let i = 0; i < NA - 1; i++) d[i] = (ALT[i + 1][1] - ALT[i][1]) / (ALT[i + 1][0] - ALT[i][0]); m[0] = d[0]; m[NA - 1] = d[NA - 2]; for (let i = 1; i < NA - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]); // monotone cubic through the heights
      const hgt = s => { let i = ALT.findIndex(a => a[0] > s) - 1; if (i < 0) i = s < ALT[0][0] ? 0 : NA - 2; const w = ALT[i + 1][0] - ALT[i][0], t = Math.max(0, Math.min(1, (s - ALT[i][0]) / w)), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * ALT[i][1] + (t3 - 2 * t2 + t) * w * m[i] + (3 * t2 - 2 * t3) * ALT[i + 1][1] + (t3 - t2) * w * m[i + 1]; };
      // the shortcuts in metres: o(s) = distance from the axis to the middle of the passage, on the inside (side); the jam stands at s0, the passage rejoins the track at s1. Those of the ridge exist at each pass
      const cuts = CUTS.flatMap(([n, lane, isle], k) => all(n).map(([, a, ang, r, w, pass]) => { const l = Math.round(Math.abs(ang) * r), side = Math.sign(ang), t = Math.abs(ang) / 2, mid = w + 1 + isle + lane, big = r + mid / (1 / Math.cos(t) - 1), reach = (big - r) * Math.tan(t), pm = P[Math.round(i0 + a + l / 2)], [nx, nz] = nrm(pm[2]), cx = pm[0] + nx * side * (big + mid), cz = pm[1] + nz * side * (big + mid);
        const o = s => { if (s < a - reach || s > a + l + reach) return 0; const p = P[Math.round(i0 + s)], [ax, az] = nrm(p[2]), ux = p[0] - cx, uz = p[1] - cz, b = side * (ax * ux + az * uz), c = ux * ux + uz * uz - big * big; return Math.max(0, -b - Math.sqrt(Math.max(0, b * b - c))); };
        let s0 = a - reach, s1 = a + l + reach; while (o(s0) - lane < w + 2.6) s0++; while (o(s1) - lane < w + 2) s1--; return { k, n, pass, side, w, lane, big, from: Math.round(a - reach), to: Math.round(a + l + reach), s0: Math.ceil(s0), s1: Math.floor(s1), o }; }));
      const wAt = j => { let v = 0; for (let k = -16; k <= 16; k += 4) v += P[Math.max(0, Math.min(P.length - 1, j + k))][3]; return v / 9; }, extra = (s, sd) => cuts.reduce((e, c) => c.side === sd && s > c.from && s < c.to ? Math.max(e, c.o(s) + c.lane - c.w) : e, VERGE);
      const at = s => { const j = Math.min(P.length - 1, Math.max(0, Math.round(i0 + s))), w = wAt(j); return [P[j][0], P[j][1], hgt(s), w, w + extra(s, -1), w + extra(s, 1)].map(R2); };
      const nf = Math.round(L / STEP), no = Math.floor(OUT / STEP) - 1, pts = []; for (let k = 0; k <= nf; k++) pts.push(at(k * L / nf)); for (let k = 1; k <= no; k++) pts.push(at(L + k * STEP)); for (let k = LEAD / STEP; k > 0; k--) pts.push(at(-k * STEP));
      const place = (s, o) => { const p = P[Math.round(i0 + s)], [nx, nz] = nrm(p[2]); return [R2(p[0] + nx * o), R2(p[1] + nz * o), R2(Math.PI / 2 - p[2])]; }, obst = [], jams = []; // the islands of rocks and standing trunks, and the jams
      for (const c of cuts) if (c.pass < 3) { for (let s = c.s0; s < c.s1 - 3; s += 8) { const e = c.o(s + 4) - c.lane, [x, z, ry] = place(s + 4, c.side * (c.w + 0.8 + e) / 2); obst.push([x, z, R2(Math.max(0.8, (e - c.w - 0.8) / 2)), 4.2, ry, R2(hgt(s + 4))]); }
        const [x, z, ry] = place(c.s0 + 1, c.side * (c.o(c.s0) + 1.5)); jams[c.k] = [x, z, c.lane + 1, 1.4, ry, R2(hgt(c.s0))]; }
      return { pts, sprint: [nf, nf + no], obst, jams, cuts, length: L, place, point: s => Math.round(s / L * nf) };
    })();
    // WHITEOUT: the oldest run of a Swiss resort, from the larch refuge to the stadium on the lake shore, on skis. Circles as above; x = east, z = south (downhill), in metres; heights and half-widths along the way. Scenery: src/maps/whiteout/
    const WHITEOUT = (() => {
      const LEAD = 60, OUT = 230, STEP = 10, C = [[0, 0, 0, 11],
        [-30, 150, 90, 11, 'B01 first trees right'], [52, 300, -72, 11, 'B02 stream left'], [-20, 470, 76, 12, 'B03 sawmill right'], [62, 645, -70, 11, 'B04 lift left'], [50, 800, 84, 11, 'B05 last trees right'],
        [150, 955, -56, 9, 'B06 gate of the gorge left'], [255, 1085, 50, 10, 'B07 icefall right'], [262, 1235, -48, 10, 'B08 penstock left'], [262, 1385, 52, 10, 'B09 arch right'], [335, 1530, -84, 13, 'B10 mouth left'],
        [490, 1730, 115, 17, 'B11 great bank right'], [450, 2030, -95, 16, 'B12 wind drift left'], [520, 2260, 85, 16, 'B13 moraine right'], [400, 2440, -75, 16, 'B14 park gate left'],
        [500, 2920, 76, 16, 'B15 quarter right'], [460, 3090, -64, 15, 'B16 shapers left'], [390, 3245, 66, 14, 'B17 last trees of the park right'],
        [270, 3400, -54, 12, 'B18 first chalets left'], [250, 3545, 50, 12, 'B19 main street right'], [180, 3690, -52, 14, 'B20 church square left'], [225, 3840, 56, 12, 'B21 station right'], [268, 4030, -84, 14, 'B22 arena left'], [120, 4200, 110, 17, 'B23 stadium right'], [185, 4590, 0, 18]];
      const ALT = [[-60, 966], [0, 960], [120, 940], [480, 872], [690, 842], [1030, 800], [1120, 782], [1560, 668], [1860, 608], [2150, 566], [2500, 490], [2700, 462], [3040, 420], [3400, 372], [3560, 342], [4010, 270], [4250, 246], [4620, 196], [4740, 182], [5170, 124], [5390, 98], [5640, 66], [5900, 20], [6140, -22], [6400, -44]];
      const P = [], bends = [], on = (c, h) => [c[0] + c[2] * Math.sin(h), c[1] - c[2] * Math.cos(h)], line = (a, b, w0, w1) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), m = Math.round(l); for (let k = 0; k < m; k++) P.push([a[0] + dx * k / l, a[1] + dz * k / l, w0 + (w1 - w0) * k / l]); };
      const head = C.slice(1).map((b, i) => { const a = C[i], dx = b[0] - a[0], dz = b[1] - a[1]; return Math.atan2(dz, dx) - Math.asin((b[2] - a[2]) / Math.hypot(dx, dz)); });
      line([-LEAD * Math.cos(head[0]), -LEAD * Math.sin(head[0])], [0, 0], 11, 11);
      head.forEach((h, i) => { const a = C[i], c = C[i + 1], sg = Math.sign(c[2]); line(on(a, h), on(c, h), a[3], c[3]); if (!sg) return;
        let turn = (head[i + 1] - h) * sg % (2 * Math.PI); if (turn < 0) turn += 2 * Math.PI; const m = Math.round(turn * c[2] * sg); bends.push([c[4], P.length - LEAD, P.length - LEAD + m, c[2]]); // where it starts and ends, in metres
        for (let k = 0; k < m; k++) P.push([...on(c, h + sg * turn * k / m), c[3]]); });
      const len = P.length - LEAD, end = C.at(-1), h1 = head.at(-1); line(end, [end[0] + OUT * Math.cos(h1), end[1] + OUT * Math.sin(h1)], 18, 18);
      // heights: a curve that never overshoots its points
      const D = ALT.slice(1).map((b, i) => (b[1] - ALT[i][1]) / (b[0] - ALT[i][0])), G1 = ALT.map((_, i) => !i ? D[0] : i === D.length ? D[i - 1] : 2 * D[i - 1] * D[i] / (D[i - 1] + D[i]));
      const height = s => { const z = ALT.at(-1); if (s > z[0]) return z[1] + G1.at(-1) * (s - z[0]); const i = Math.max(0, ALT.findLastIndex(a => a[0] <= s)), w = ALT[i + 1][0] - ALT[i][0], t = (s - ALT[i][0]) / w, u = t * t, v = u * t; return (2 * v - 3 * u + 1) * ALT[i][1] + (v - 2 * u + t) * w * G1[i] + (3 * u - 2 * v) * ALT[i + 1][1] + (v - u) * w * G1[i + 1]; };
      const PIPE = [bends[13][2] + 5, bends[14][1] - 15, 9, 9, 12], ease = f => { f = Math.max(0, Math.min(1, f)); return f * f * (3 - 2 * f); }, R2 = v => Math.round(v * 100) / 100; // the half-pipe: from, to, half-width of its floor, width and radius of its walls
      const half = j => { let v = 0; for (let k = -20; k <= 20; k += 4) v += P[Math.max(0, Math.min(P.length - 1, j + k))][2] / 11; const s = j - LEAD; return v + (PIPE[2] - v) * ease(Math.min((s - PIPE[0] + 50) / 50, (PIPE[1] + 30 - s) / 50)); };
      const at = s => { const j = Math.min(P.length - 1, Math.max(0, Math.round(LEAD + s))); return [P[j][0], P[j][1], height(s), half(j)].map(R2); };
      const nf = Math.round(len / STEP), no = Math.floor(OUT / STEP) - 1, pts = []; for (let k = 0; k <= nf; k++) pts.push(at(k * len / nf)); for (let k = 1; k <= no; k++) pts.push(at(len + k * STEP)); for (let k = LEAD / STEP; k > 0; k--) pts.push(at(-k * STEP));
      const point = s => s / len * nf, whole = s => Math.round(point(s));
      // the edges one may ride: [metre of the start, length, offset from the axis at the start and at the end (+ = right), height, what it is]
      const EDGES = [[394, 52, -7, -4, 0.9, 'log'], [590, 60, 6.5, 4.5, 1.1, 'log'], [1204, 80, -5, -4.5, 1.1, 'pipe'], [1440, 72, 5.5, 2.5, 1.1, 'pipe'], [1620, 72, -5.5, -2.5, 1.1, 'pipe'], [2520, 84, -7, -4, 1, 'ice'], [3286, 60, 8.5, 5.5, 1, 'rail'], [3292, 56, -1, -4.5, 0.8, 'box'],
        [4378, 72, -9, -3.5, 1.1, 'rail'], [4604, 66, 8, 5, 1.6, 'roof'], [4864, 60, -7, -4, 1, 'wall'], [5056, 74, 7, 2.5, 1.1, 'wall'], [5292, 64, -8, -4, 0.9, 'log'], [5494, 84, 5.5, 2, 1, 'wall'], [5905, 84, 6, 5, 1.2, 'rail']];
      // snow shapes: [metre of the lip (ramp) or of the middle (roll), offset, length, width, height, roll]
      const SHAPES = [[996, 6, 14, 6, 1.1], [2112, 0, 36, 30, 1.3, 1], [2560, 8, 18, 9, 1.9], [2925, 0, 34, 28, 1.1, 1], [2978, 0, 34, 28, 1.3, 1], [4640, -1.5, 16, 8, 1.6], [5742, 0, 32, 28, 1.2, 1], [5985, -10, 30, 12, 4.2]];
      // the outside of four bends rises in a bank
      const banks = [10, 12, 14, 19].map(i => { const [, a, b, r] = bends[i]; return [whole(a), whole(b + 10), 6, 9, -Math.sign(r)]; });
      const shut = (j, h) => [P[j][0], P[j][1], 1.5, 24, -h, , , , , , true]; // both ends of the run: the doors of the start house, the snow bank after the finish
      return { pts, bends, len, solid: [shut(4, head[0]), shut(LEAD + len + 214, h1)], pipe: PIPE, edges: EDGES, shapes: SHAPES, sprint: [nf, nf + no], point: whole, slides: EDGES.map(([s, ...q]) => [point(s), ...q.slice(0, 4)]), kicks: SHAPES.map(([s, ...q]) => [point(s), ...q]), trough: [[whole(PIPE[0] - 50), whole(PIPE[1] + 30), PIPE[3], PIPE[4]], ...banks] };
    })();
    // SPEEDLAND 1975: a closed lap of 7.3 km through a Californian speed park, with two loops, a launcher that fires the cars over the park (M.launchers) and a corkscrew. Described twice, as the engine wants it (M.real): the flat plan, and the real place of its surface every 2 m; the two are the same line except in the stunts.
    // SEQ, in driving order: a bend [straight before it in m, degrees (+ right), radius, half-width, name], or a stunt [straight before it, 'loop' | 'roll', name, its shape]; the straights that are not in HOLD stretch until the lap closes.
    // A stunt is unrolled in the plan: a curve of the same length between the same two points (a, b: its two coefficients, found once so that it ends there). Scenery: src/maps/speedland/
    const SPEEDLAND = (() => {
      const rad = Math.PI / 180, TAU = 2 * Math.PI, ez = f => { f = Math.max(0, Math.min(1, f)); return f * f * (3 - 2 * f); }, mod = (a, n) => ((a % n) + n) % n, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nz = a => { const l = Math.hypot(...a); return a.map(v => v / l); }, add = (a, b, f = 1) => a.map((v, i) => v + b[i] * f);
      const SEQ = [[158.418526, -26, 130, 12, 'A1'], [81.471338, 60, 110, 12, 'A2'], [48.439953, -80, 92, 12, 'A3'], [92.54642, 62, 88, 12, 'A4'], [90.970582, -96, 84, 12, 'A5'], [83.007552, -112, 84, 13, 'B1'], [30, 132, 78, 13, 'B2'], [90.770322, -46, 90, 13, 'B3'], [65.846745, 106, 88, 13, 'B4'],
        [158.418526, 'loop', 'L1', { L: 196, lat: 30, c: 0.15, a: -0.17056971180727082, b: -0.4200146418832292 }], [158.418526, 34, 90, 12, 'B5'], [20.05055, -124, 127.97291, 11, 'C1'], [0, -360, 96, 11, 'C2'], [105.218761, 50, 90, 11, 'C3'], [92.332985, -138, 86, 11, 'C4'], [95, 44, 130, 11, 'D1'], [39.574425, -44, 130, 11, 'D2'],
        [112, 'loop', 'L2', { L: 318, lat: 34, c: 0.1, a: -0.2113188219209916, b: -0.28968395584158185 }], [60, -64, 90, 11, 'D3'], [30, 54.98366753974348, 90, 11, 'D4'],
        [218.54082661729637, -82.98366753974348, 92, 12, 'E1'], [30, 28, 120, 11, 'E2'], [70, 'roll', 'R1', { rho: 16, adv: 262, drop: 10, a: 2.5395870643910867, b: -4.97266950266659 }], [75, 92, 100, 12, 'E3'], [30, -30, 110, 12, 'E4'], [285, -112, 88, 13, 'F1'], [32.894772, 70, 80, 13, 'F2'], [30, -118, 78, 13, 'F3'], [63.800899, 84, 84, 13, 'F4'], [30, -104, 96, 12, 'F5']], LAST = 88.010292, HOLD = ['C1', 'C2', 'F1', 'L2', 'R1', 'D1', 'D3', 'E1', 'E3'];
      // a stunt in its own frame: at(metre) = [[forward, up, right], normal]
      const shape = (kind, o) => { const m = 4000, Q = [], D = [0]; if (kind === 'loop') { const g = u => ez(u / 0.1) * ez((1 - u) / 0.1) * (1 - o.c * Math.cos(TAU * u)), pl = Math.sqrt(o.L * o.L - o.lat * o.lat * 1.15); let I = 0, th = 0, x = 0, y = 0; for (let i = 0; i < m; i++) I += g((i + 0.5) / m) / m;
          for (let i = 0; i <= m; i++) { Q.push([[x, y, o.lat * ez(i / m)], [-Math.sin(th), Math.cos(th), 0]]); const t2 = th + TAU * g((i + 0.5) / m) / I / m; x += Math.cos((th + t2) / 2) * pl / m; y += Math.sin((th + t2) / 2) * pl / m; th = t2; } }
        else for (let i = 0; i <= m; i++) { const u = i / m, f = TAU * ez(u); Q.push([[o.adv * u, o.rho * (1 - Math.cos(f)) - o.drop * ez(u), o.rho * Math.sin(f)], [0, Math.cos(f), -Math.sin(f)]]); }
        for (let i = 1; i <= m; i++) D.push(D[i - 1] + Math.hypot(...add(Q[i][0], Q[i - 1][0], -1))); const L = D[m];
        return { L, end: Q[m][0], at: s => { s = Math.max(0, Math.min(L - 1e-6, s)); let a = 0, b = m; while (b - a > 1) { const c = (a + b) >> 1; D[c] <= s ? a = c : b = c; } const f = (s - D[a]) / (D[b] - D[a] || 1); return [0, 1].map(k => Q[a][k].map((v, j) => v + (Q[b][k][j] - v) * f)); } }; };
      const SH = SEQ.map(q => typeof q[1] === 'string' ? shape(q[1], q[3]) : null), n0 = SEQ.length, L = [...SEQ.map(q => q[0]), LAST], H = [], name = q => SH[SEQ.indexOf(q)] ? q[2] : q[4]; let h = 0, bx = 0, bz = 0;
      SEQ.forEach((q, i) => { H.push(h); if (SH[i]) { const [f, , r] = SH[i].end; bx += f * Math.cos(h) - r * Math.sin(h); bz += f * Math.sin(h) + r * Math.cos(h); } else { const sg = Math.sign(q[1]), h1 = h + q[1] * rad; bx += sg * q[2] * (Math.sin(h1) - Math.sin(h)); bz -= sg * q[2] * (Math.cos(h1) - Math.cos(h)); h = h1; } }); H.push(h);
      const fix = new Set(SEQ.flatMap((q, i) => HOLD.includes(name(q)) ? [i] : [])); for (let it = 0; it < 60; it++) { let ex = bx, ey = bz, a = 0, b = 0, c = 0; H.forEach((g, i) => { const u = Math.cos(g), v = Math.sin(g), w = L[i]; ex += w * u; ey += w * v; if (!fix.has(i)) { a += w * u * u; b += w * u * v; c += w * v * v; } });
        if (Math.hypot(ex, ey) < 1e-7) break; const d = a * c - b * b, p = (c * ex - b * ey) / d, q = (a * ey - b * ex) / d; H.forEach((g, i) => { if (!fix.has(i) && (L[i] -= L[i] * (p * Math.cos(g) + q * Math.sin(g))) < 30) { L[i] = 30; fix.add(i); } }); }
      // C1 and C2 are one bend that tightens: the tower starts on the ground. mile: the milestones the scenery was laid by, before that bend was shortened
      // the plan, a point a metre: [x, z, heading, half-width, curvature]
      const P = [], IN = {}, EX = {}, stunts = [], wOf = i => i < 0 || i >= n0 ? 12 : SH[i] ? 10 : SEQ[i][3]; let x = 0, z = 0, acc = 0, next = 0; h = 0;
      for (let i = 0; i <= n0; i++) { const q = SEQ[i], co = Math.cos(h), si = Math.sin(h), go = (a, b) => { x += a * co - b * si; z += a * si + b * co; }; for (; next < acc + L[i]; next++) { const u = next - acc; P.push([x + co * u, z + si * u, h, wOf(i - 1) + (wOf(i) - wOf(i - 1)) * ez(u / L[i]), 0]); } go(L[i], 0); acc += L[i]; if (!q) break; const key = name(q); IN[key] = Math.round(acc);
        if (SH[i]) { const S = SH[i], o = q[3], m = Math.round(S.L * 4), d = S.L / m, sg = Math.sign(o.lat || 0), Q = [[0, 0, 0]]; for (let j = 0, a = 0, X = 0, Z = 0; j < m; j++) { const u = (j + 0.5) / m * TAU, k = (sg ? sg * TAU * (1 + o.a * Math.cos(u) + o.b * Math.sin(u)) : o.a * Math.sin(u) + o.b * Math.sin(2 * u)) / S.L, mid = a + k * d / 2; X += Math.cos(mid) * d; Z += Math.sin(mid) * d; a += k * d; Q.push([X, Z, a]); }
          stunts.push({ name: key, s: acc, L: S.L, x, z, h, at: S.at, rise: S.end[1] }); for (; next < acc + S.L; next++) { const v = (next - acc) / d, j = Math.floor(v), a = Q[j], b = Q[Math.min(j + 1, m)], [X, Z, g] = a.map((w, k) => w + (b[k] - w) * (v - j)); P.push([x + X * co - Z * si, z + X * si + Z * co, h + g, 10, 0]); } go(S.end[0], S.end[2]); acc += S.L; }
        else { const k = Math.sign(q[1]) / q[2], len = Math.abs(q[1]) * rad * q[2], arc = g => [x + (Math.sin(g) - si) / k, z - (Math.cos(g) - co) / k]; for (; next < acc + len; next++) { const g = h + k * (next - acc); P.push([...arc(g), g, q[3], k]); } [x, z] = arc(h + k * len); h += k * len; acc += len; } EX[key] = Math.round(SH[i] ? acc : IN[key] + Math.round(Math.abs(q[1]) * rad * q[2])); }
      const N = P.length, LEN = acc, inStunt = s => stunts.find(q => s >= q.s && s < q.s + q.L), FIRE = [0, 32, 167, 181].map(m => EX.D4 + m); for (const q of stunts) { IN[q.name] = q.s; EX[q.name] = q.s + q.L; }
      // hollow banks, steeper the higher one rides: [from, full from, full to, to, radius, half arc]; then the heights [metre, y], joined smoothly and softened over 24 m: a stunt starts level
      // FIRE: the launcher, its lip, the edge of the deck and the landing (M.launchers)
      const SEC = [[IN.B1 - 45, IN.B1 + 10, EX.B2 - 10, EX.B2 + 30, 24, 18], [IN.B4 - 40, IN.B4 + 15, EX.B4 - 15, EX.B4 + 40, 24, 18], [IN.E1 - 24, IN.E1 + 16, EX.E1 - 20, EX.E1 + 25, 24, 18], [IN.F1 - 40, IN.F1 + 20, EX.F1 - 15, EX.F1 + 30, 24, 18], [IN.F3 - 30, IN.F3 + 15, EX.F3 - 15, EX.F3 + 35, 24, 18]], w0 = j => { let v = 0; for (let k = -20; k <= 20; k += 4) v += P[mod(j + k, N)][3] / 11; return v; };
      const sec = j => { for (const [a, b, c, d, r, w] of SEC) if (j > a && j < d) { const f = ez(Math.min((j - a) / (b - a), (d - j) / (d - c), 1)); return [f / r, w0(j) + (w - w0(j)) * f]; } const q = ez((j - FIRE[1]) / 40) * ez((IN.E1 + 20 - j) / 34); return [0, w0(j) + (16 - w0(j)) * q - 1.5 * ez((j - FIRE[0] + 14) / 20) * ez((FIRE[1] + 20 - j) / 20)]; }; // the launcher is a little narrower, its deck wider
      const YS = [[0, 3], [IN.A1, 3], [IN.A3 + 20, 2], [(EX.A3 + IN.A4) / 2, -7], [EX.A4 - 20, 3], [IN.A5, 3], [IN.B1, 2], [IN.B2, -3], [EX.B2, 0], [IN.B3 + 30, 4], [IN.B4, 0], [EX.B4, 3], [IN.L1 - 30, 3], [EX.L1 + 25, 3], [EX.L1 + 80, 3.8], [IN.B5 + 30, 1.5], [IN.C1, 5], [IN.C2, 15], [EX.C2, 74], [IN.C4, 77], [IN.C4 + 110, 71], [EX.C4, 57], [IN.D1, 42], [EX.D1, 26], [IN.D2, 20], [EX.D2, 9],
        [IN.L2 - 35, 4], [EX.L2 + 30, 4], [EX.D3, 0], [EX.D4, 2], [FIRE[1] + 26, 3], [FIRE[2] - 14, 25], [FIRE[3], 20.6], [FIRE[3] + 24, 18.6], [EX.E1 - 25, 23.7], [EX.E1, 26], [IN.R1 - 15, 38], [EX.R1 + 12, 28], [EX.E3, 12], [EX.E4, 8], [EX.E4 + 60, 7], [EX.E4 + 240, 7], [IN.F1, 6], [EX.F1, 4], [IN.F3, 2], [IN.F4, 3], [EX.F5, 3], [LEN - 20, 3]];
      const A = [...YS.slice(-2).map(([s, y]) => [s - LEN, y]), ...YS, ...YS.slice(0, 2).map(([s, y]) => [s + LEN, y])], dy = A.slice(1).map((q, i) => (q[1] - A[i][1]) / (q[0] - A[i][0])), my = A.map((_, i) => i && i < A.length - 1 && dy[i - 1] * dy[i] > 0 ? 2 * dy[i - 1] * dy[i] / (dy[i - 1] + dy[i]) : 0);
      const raw = s => { s = mod(s, LEN); let i = 0; while (A[i + 1][0] <= s) i++; const w = A[i + 1][0] - A[i][0], t = (s - A[i][0]) / w, u = t * t, v = u * t; return (2 * v - 3 * u + 1) * A[i][1] + (v - 2 * u + t) * w * my[i] + (3 * u - 2 * v) * A[i + 1][1] + (v - u) * w * my[i + 1]; };
      const HS = P.map((_, j) => { let v = 0, n = 0; for (let k = -12; k <= 12; k += 3) { const q = 13 - Math.abs(k); v += raw(j + k) * q; n += q; } return v / n; }), base = s => { const i = Math.floor(s), f = s - i; return HS[mod(i, N)] * (1 - f) + HS[mod(i + 1, N)] * f; };
      const JUMP = [EX.E4 + 96, 60, 3.2, 104, 8, 46], hgt = s => { const u = mod(s, LEN) - JUMP[0]; return base(s) + (u > -60 && u <= 0 ? JUMP[2] * ((u + 60) / 60) ** 2 : u > 0 && u < 104 ? -8 * ez((104 - u) / 46) : 0); }; // as M.jumps: lip, run, height, pit, depth, way out
      // bank: 20 degrees in a bend of 95 m, more in the hollow ones, 24 in the spiral, none by a stunt
      const BANK = { B1: 30, B2: 30, B4: 30, F1: 30, F3: 32, C1: 24, C2: 24, C4: 26 }, tilt = P.map((p, j) => inStunt(j) || !p[4] ? 0 : Math.sign(p[4]) * (BANK[Object.keys(BANK).find(b => j >= IN[b] - 1 && j <= EX[b] + 1)] || Math.min(22, Math.abs(p[4]) * 1710)));
      const bank = tilt.map((_, j) => { let v = 0, n = 0; for (let k = -36; k <= 36; k += 4) { const q = 1 + Math.cos(k / 40 * Math.PI); v += tilt[mod(j + k, N)] * q; n += q; } return v / n * Math.max(0, [...stunts.map(q => [q.s, q.s + q.L]), [FIRE[0], FIRE[3]]].reduce((e, [a, b]) => Math.min(e, Math.max(0, a - j, j - b) / 24), 1)) * rad; });
      const frame = j => { const p = P[j], q = inStunt(j); if (!q) { const t = nz([Math.cos(p[2]), (hgt(j + 1) - hgt(j - 1)) / 2, Math.sin(p[2])]), g = [-Math.sin(p[2]), 0, Math.cos(p[2])], up = cross(nz(g), t); return [[p[0], hgt(j), p[1]], add(up.map(v => v * Math.cos(bank[j])), g, Math.sin(bank[j]))]; }
        const u = j - q.s, c = Math.cos(q.h), d = Math.sin(q.h), turn = a => [a[0] * c - a[2] * d, a[1], a[0] * d + a[2] * c], [a, up] = q.at(u), t = nz(turn(add(q.at(u + 0.5)[0], q.at(u - 0.5)[0], -1))), m = turn(up), p2 = turn(a); return [[q.x + p2[0], base(q.s) + p2[1] + (base(q.s + q.L) - base(q.s) - q.rise) * ez(u / q.L) + (base(q.s + q.L + 2) - base(q.s + q.L)) / 2 * u * u * (u / q.L - 1) / q.L, q.z + p2[2]], nz(add(m, t, -(m[0] * t[0] + m[1] * t[1] + m[2] * t[2])))]; };
      const R2 = v => Math.round(v * 100) / 100, R4 = v => Math.round(v * 1e4) / 1e4, np = Math.round(LEN / 10), PS = Array.from({ length: np }, (_, i) => i * LEN / np).flatMap(s => inStunt(s) ? [s, s + LEN / np / 2] : [s]), nr = Math.round(LEN / 2); // a point every 10 m, every 5 in a stunt
      const pts = PS.map(s => { const j = Math.round(s) % N; return [R2(P[j][0]), R2(P[j][1]), R2(base(j)), R2(sec(j)[1])]; }), real = Array.from({ length: nr }, (_, i) => { const j = Math.min(N - 1, Math.round(i * LEN / nr)), [p, n] = frame(j); return [...p.map(R2), ...n.map(R4), R4(sec(j)[0])]; }), point = s => PS.reduce((b, v, i) => Math.abs(v - s) < Math.abs(PS[b] - s) ? i : b, 0);
      return { pts, real, len: LEN, IN, EX, point, stunts: stunts.map(q => [q.s, q.s + q.L]), mile: s => s + 44.68 * Math.max(0, Math.min(1, (s - IN.C1) / (EX.C1 - IN.C1))), launchers: [[...FIRE, 172, 8.5, -1]],
        strips: [...['L1', 'L2'].flatMap(k => { const q = stunts.find(o => o.name === k), on = f => q.s + q.L * f; return [[q.s - 50, q.s - 6, 250], [q.s + 1, on(0.72), 265]]; }), [IN.R1 - 50, IN.R1 - 6, 235], [IN.R1 + 1, EX.R1 - 60, 235]], jump: [point(JUMP[0]), ...JUMP.slice(1)] };
    })();
    // ORBITAL JUNK: one lap inside a space station. The road lies inside a ring R metres in radius that turns on itself: down is outwards everywhere. Places on it are [u, y]: metres round the ring from the start, metres across it (+ = right, HALF to the foot of each rim). AXIS is the axis of the road, [u, y];
    // where it runs straight down the middle the ground is open from rim to rim, and BLOCKS, what stands on it, makes the ways through. The plan the simulation drives is that road unrolled, bent just enough to close. Scenery: src/maps/orbital/
    const ORBITAL = (() => {
      const R = 900, TURN = 2 * Math.PI * R, HALF = 112, STEP = 2, cos = Math.cos, sin = Math.sin, fix = (v, k) => Math.round(v * k) / k, ease = f => { f = Math.max(0, Math.min(1, f)); return f * f * (3 - 2 * f); };
      const AXIS = [[0, 0], [260, 0], [430, 44], [620, 0], [2660, 0], [2960, -74], [3260, 40], [3560, 0], [4160, 0], [4330, -46], [4560, 20], [4800, 66], [5060, -34], [5300, 0], [TURN, 0]], MID = u => { let i = 0; while (i < AXIS.length - 2 && AXIS[i + 1][0] <= u) i++; const [a, p] = AXIS[i], [b, q] = AXIS[i + 1]; return p + (q - p) * (1 - cos(Math.PI * (u - a) / (b - a))) / 2; };
      // zones, by their first metre round the ring; WIDE: [from, to, half-width of the open ground], funnels of FUNNEL metres at both ends; elsewhere the edge stands EDGE metres off the road
      const ZONES = [[0, 'QUAY'], [690, 'GARDEN'], [1750, 'HOMES'], [2680, 'BAY'], [3600, 'BREACH'], [4440, 'DRIVER'], [5440, 'QUAY']], WIDE = [[740, 1690, 90], [1800, 2610, HALF - 4]], FUNNEL = 90, EDGE = 2, JUMP = { lip: 3830, ramp: 84, high: 8.4, gap: 150, deep: 16, out: 30 };
      const open = u => WIDE.reduce((m, [a, b, w]) => Math.max(m, ease(Math.min(u - a + FUNNEL, b + FUNNEL - u) / FUNNEL) * w), 0), road = u => u > JUMP.lip - 160 && u < JUMP.lip + JUMP.gap + 160 ? 14 : 12;
      // the road measured along itself: s, the metre of the road; u, its place round the ring
      const S = [0], U = []; for (let u = 0, y = MID(0); u < TURN; u += 0.5) { const y1 = MID(Math.min(TURN, u + 0.5)); S.push(S[S.length - 1] + Math.hypot(Math.min(0.5, TURN - u), y1 - y)); y = y1; }
      const LEN = S[S.length - 1], metre = u => { const i = Math.max(0, Math.min(S.length - 2, Math.floor(u * 2))); return S[i] + (S[i + 1] - S[i]) * Math.min(1, u * 2 - i); }; { let i = 0; for (let k = 0; k * STEP < LEN + STEP; k++) { const s = Math.min(LEN, k * STEP); while (i < S.length - 2 && S[i + 1] < s) i++; U.push(Math.min(TURN, (i + (s - S[i]) / (S[i + 1] - S[i])) / 2)); } }
      const way = u => Math.atan2(MID(Math.min(TURN, u + 1)) - MID(Math.max(0, u - 1)), Math.min(TURN, u + 1) - Math.max(0, u - 1)), flat = s => 1 - ease((s - metre(3560)) / 60) * ease((metre(4160) - s) / 60); // the plan is straight under the jump
      // the turn the plan adds, spread so that it comes back to where it left
      const N = U.length - 1, ds = LEN / N, lay = (a, b) => { const g = []; let t = 0; for (let k = 0; k <= N; k++) { const s = k * ds, f = flat(s) * (1 + a * cos(2 * Math.PI * s / LEN) + b * sin(2 * Math.PI * s / LEN)); g.push(t); t += f; } let x = 0, z = 0; const P = g.map((v, k) => { const h = v / t * 2 * Math.PI + way(U[Math.min(N, k)]), p = [x, z, h]; x += cos(h) * ds; z += sin(h) * ds; return p; }); return { P, e: [P[N][0], P[N][1]] }; };
      let a = 0, b = 0; for (let i = 0; i < 12; i++) { const e = lay(a, b).e, p = lay(a + 1e-3, b).e, q = lay(a, b + 1e-3).e, A = (p[0] - e[0]) * 1e3, B = (q[0] - e[0]) * 1e3, C = (p[1] - e[1]) * 1e3, D = (q[1] - e[1]) * 1e3, d = A * D - B * C; a -= (D * e[0] - B * e[1]) / d; b -= (A * e[1] - C * e[0]) / d; }
      const P = lay(a, b).P, plan = (s, d) => { const k = Math.min(N - 1, Math.max(0, Math.floor(s / ds))), f = s / ds - k, p = P[k], h = p[2], e = f * ds; return [p[0] + cos(h) * e - sin(h) * d, p[1] + sin(h) * e + cos(h) * d, h]; };
      // the ring itself: the point [u, y], o metres over the floor, in the world (the start at the bottom, the rest over the head)
      const at = (u, y, o = 0) => { const f = u / R, r = R - o; return [sin(f) * r, R - cos(f) * r, y]; }, up = u => [-sin(u / R), cos(u / R), 0];

      // ---------- what stands on the open ground: [what, u, y, turn, length along the ring, width, height, solid] ----------
      const BLOCKS = [], put = (...b) => BLOCKS.push(b), wave = (u, k) => sin((u - 740) / k);
      // the gardens: three ways between two lines of beds. In the middle the short one, narrow, with tubs to slalom round and the live line; on both sides a wide and easy one. They meet round the great tree and at three gaps
      const LEFT = u => -52 - 9 * wave(u, 48), RIGHT = u => 52 - 9 * wave(u, 56), GAPS = [[952, 984], [1180, 1284], [1480, 1512]], TREE = [1224, 0];
      for (let u = 806; u < 1680; u += 15.5) { if (GAPS.some(([p, q]) => u > p - 8 && u < q + 8)) continue; const n = BLOCKS.length;
        for (const [sd, c, half] of [[-1, LEFT(u), 15], [1, RIGHT(u), 14]]) { const near = 11, far = Math.abs(c) - half, w = far - near; if (w > 4) put(n % 4 === 0 ? 'GROVE' : n % 3 === 0 ? 'TERRACE' : 'BED', u, sd * (near + w / 2), 0, 15, w, n % 4 === 0 ? 9 : 4, 1); } }
      const SLALOM = [[870, 5], [968, -5], [1066, 5], [1150, -5], [1330, -5], [1424, 5], [1518, -5], [1610, 5]]; for (const [u, y] of SLALOM) put('TUB', u, y, 0, 4.4, 4.4, 6, 1);
      put('TREE', ...TREE, 0, 15, 15, 30, 1);
      // the homes: rows of houses that face each other in turn, a square down the middle with something to go round in each row
      const ROWS = []; for (let k = 0; k < 13; k++) { const u = 1842 + k * 60, sd = k % 2 ? -1 : 1; ROWS.push([u, sd]); if (k < 12) put(['FOUNTAIN', 'KIOSK', 'TUBS'][k % 3], u + 30, sd * 7, 0, 7, 7, 4, 1); put(['TUBS', 'KIOSK', 'FOUNTAIN'][k % 3], u, sd * 36, 0, 7, 7, 4, 1);
        for (const y of k % 2 ? [-90, -60, 23, 60, 91] : [-91, -60, -23, 60, 90]) put('HOUSE', u, y, 0, 24, 15, 8 + 4 * ((k * 3 + Math.round(Math.abs(y) / 30)) % 3), 1); }
      // the live line, [u, y]: what fills the nitro, and the way the autopilot and the rivals take
      const line = (L, p, q) => { const K = [], f = u => { let i = 0; while (i < L.length - 2 && L[i + 1][0] <= u) i++; const [c, v] = L[i], [d, w] = L[i + 1]; return v + (w - v) * ease((u - c) / (d - c)); }; for (let u = p; u <= q; u += 8) K.push([fix(metre(u), 10), fix(f(u), 100)]); return K; };
      const RAIL = [line([[780, 0], ...SLALOM.slice(0, 4).map(([u, y]) => [u, -y * 0.8]), [1224, 11.5], ...SLALOM.slice(4).map(([u, y]) => [u, -y * 0.8]), [1690, 0]], 780, 1690), line([[1800, 0], ...ROWS.slice(0, 12).map(([u, sd]) => [u + 30, -sd * 4.5]), [2620, 0]], 1800, 2620), line([[2760, 0], [3540, 0]], 2760, 3540), line([[4600, 0], [5400, 0]], 4600, 5400)];

      const even = Math.round(LEN / 10), each = f => Array.from({ length: even }, (_, i) => f(i * LEN / even)), uOf = s => { const k = Math.min(N - 1, Math.floor(s / STEP)), f = (s - k * STEP) / (Math.min(LEN, (k + 1) * STEP) - k * STEP); return U[k] + (U[k + 1] - U[k]) * f; };
      const pts = each(s => { const u = uOf(s), w = road(u), g = Math.max(w + EDGE, open(u)); return [...plan(s, 0).slice(0, 2).map(v => fix(v, 100)), 0, w, fix(g, 100), fix(g, 100)]; }), real = each(s => { const u = uOf(s); return [...at(u, MID(u)).map(v => fix(v, 1000)), ...up(u).map(v => fix(v, 1e5)), 0, 0]; });
      const obst = BLOCKS.filter(q => q[7]).map(([, u, y, turn, l, w]) => { const [x, z, h] = plan(metre(u), y - MID(u)); return [fix(x, 100), fix(z, 100), w / 2, l / 2, fix(Math.PI / 2 - h - turn, 1e4), 0]; }), point = u => Math.round(metre(u) / LEN * even) % even;
      return { R, TURN, HALF, EDGE, FUNNEL, pts, real, rail: RAIL, obst, blocks: BLOCKS, line, zones: ZONES, wide: WIDE, ways: [LEFT, RIGHT], gaps: GAPS, jump: JUMP, jumps: [[point(JUMP.lip), JUMP.ramp, JUMP.high, JUMP.gap, JUMP.deep, JUMP.out]], len: LEN, metre, uOf, mid: MID, road, open, at, up, point };
    })();
    // Maps in the making: opened with ?map=<id>, or from the menu once in a cup
    G.DRAFTS = [
      { id: 'extravaganza', label: 'THE LAST EXTRAVAGANZA', W: 12, laps: 1, sprint: EXTRAVAGANZA.sprint, camH: 5, prow: 0.35, clear: 4, dial: [94, 231], rush: [102, 128, 220], grip: 21, sc: 1, tun: null, hotList: [5290, 6145].map(EXTRAVAGANZA.point), sect: [2700, 5290].map(EXTRAVAGANZA.point), amb: [], lookAhead: 1,
        segs: [[0, 'S01 ESTATE OF BELLECOUR'], [1455, 'S02 PROMENADE'], [2700, 'S03 OCEAN TERMINAL'], [3913, 'S04 EXCHANGE DISTRICT'], [5290, 'S05 CHAMPAGNE AVENUE'], [6145, 'S06 DIAMOND EXHIBITION']],
        pts: EXTRAVAGANZA.pts, places: EXTRAVAGANZA.places, plates: EXTRAVAGANZA.plates, bends: EXTRAVAGANZA.bends, hall: EXTRAVAGANZA.hall, obst: EXTRAVAGANZA.solid,
        car: car({ label: 'GOLDEN YACHT', ratios: [3.1, 2, 1.42, 1.08, 0.84], final: 3, wheel: 0.33, mass: 1750, idle: 650, red: 5400, cd: 0.62, area: 2.5, tq: [0, 560, 700, 780, 800, 760, 620, 400, 200], trac: 10, grip: 0.98, lock: 1.25, hull: [1.95, 0.75, 0.2], sound: 0.8, engine: 'l8', look: { type: 'giulia', team: 'extravaganza', col: 0xf4e6ca } }),
        radio: RADIO.extravaganza, rivals: ['EUGÉNIE', 'LÉOPOLD', 'SUZANNE'], rivalInks: ['#4fc79a', '#f0718c', '#86a8ff'],
        th: { small: [], scenery: 'extravaganza', bevel: 1, gloss: 0.05, fog: 0x2a3550, fogD: [180, 1700], isFar: 3200, sky: [[0, '#0a1226'], [0.3, '#16264a'], [0.42, '#2c3c66'], [0.465, '#565a80'], [0.49, '#a07c6c'], [0.5, '#2a3550'], [1, '#2a3550']], stars: 160,
          orb: { dir: [0.62, 0.34, 0.6], col: '#f4efdc', shadows: '#cfcab8', imgSize: 200 }, hemi: [0x9aaee0, 0xb89a78, 0.95], sun: [0xc4d0f4, 0.5], headlights: 0, bloom: 0.08, scan: 0.05, dust: [0.6, 0.55, 0.46], farLights: 1,
          chev: 0, withoutCones: 1, nObjects: 0, wallH: 0, withoutRoad: 1, road: ['#8d8674', '#9a937f', '#e8dcc0', '#e8dcc0', '#8d8674', '#8d8674', false], intoWall: ['#f4e6ca', '#c8b48a', '#7a6a4c', '#4a4030'], startLine: [0xd4af57, 0x125844, '#f4e6ca', 'startLineExtravaganza'],
          hud: { y: '#f4e6ca', c: '#d4af57', r: '#e0384a', backdrop: 'rgba(16,21,32,.9)', style: 'plate', split: 0, jp: null, over: [null, 'BELLAMY BAY · 1929'], heading: ['LAST', 'EXTRAVAGANZA'], edge: { top: 'deco' }, gauge: 'sunburst' } } },
      { id: 'extinction', label: "EXTINCTION '66", W: 13, laps: 1, sprint: EXTINCTION.sprint, twice: 1, rounds: [4576], camH: 4.6, camBack: -2.5, prow: 0.35, dial: [98, 207], grip: 21, sc: 1, tun: null, hotList: [5012, 8898].map(EXTINCTION.point), sect: [4576, 7640].map(EXTINCTION.point), amb: [], lookAhead: 1,
        segs: [[0, 'S01 RIDGE OF GIANTS'], [436, 'S02 FIRST FOREST'], [1630, 'S03 DELTA'], [3250, 'S04 CLIFFS'], [4102, 'S05 LAST MORNING'], [5012, 'S06 TORN RIVER'], [6150, 'S07 FOREST ON FIRE'], [7640, 'S08 LAST WAY OUT'], [8898, 'S09 RIDGE OF GIANTS']],
        pts: EXTINCTION.pts, obst: EXTINCTION.obst, jams: EXTINCTION.jams, cuts: EXTINCTION.cuts, surf: { backdrop: 'terre', zones: [[164, 172, 'damp', 1], [258, 267, 'damp', 1], [319, 397, 'sec', 0.4], [610, 764, 'snowSurf', 0.4]] }, // the two fords, dry clay, ash
        car: car({ label: 'TYRANNOSAURUS REX', ratios: [3, 1.9, 1.35, 0.98], final: 2.9, wheel: 0.31, mass: 2200, idle: 700, red: 5600, cd: 1.3, area: 2.4, tq: [0, 700, 860, 960, 980, 940, 820, 620, 240], trac: 12, rwd: 0, grip: 0.85, lock: 1.3, skid: 1.5, sound: 0.7, engine: 'rex', look: { type: 'rex', team: 'rexExtinction', col: 0x80593a } }),
        radio: RADIO.extinction, rivals: ['BALAFRÉ', 'OCRE', 'MOUSSE'], rivalInks: ['#9c968e', '#d2a056', '#8fae6a'],
        th: { small: [], scenery: 'extinction', bevel: 1, gloss: 0.02, shadows: { soft: 1 }, fog: 0xb8c8bc, fogD: [300, 2850], isFar: 3800, sky: [[0, '#4583bc'], [0.3, '#7fb0d2'], [0.43, '#b4d0d6'], [0.5, '#d2dcca'], [1, '#b8c8bc']], stars: 0,
          after: { from: 4480, to: 4720, sky: [[0, '#1c1412'], [0.25, '#3a2620'], [0.38, '#5c3428'], [0.45, '#944a28'], [0.49, '#cc6a30'], [0.5, '#7c5040'], [1, '#6c463a']], fog: 0x6e4c3e, fogD: [150, 1700], hemi: [0xb09a8c, 0x6c5448, 0.92], sun: [0xe08a58, 0.3], dust: [0.21, 0.155, 0.125], warm: { from: 2128, to: 4200, k: 0.25, col: 0xe08a4c } }, clods: [[0, 0x7a5c3c], [436, 0x5c4630], [1630, 0xa88e62], [3250, 0xa07c50], [4102, 0x7a5c3c], [4712, 0x56443a], [5012, 0x54402f], [6150, 0x453b36], [7640, 0x645c56], [8898, 0x56483e]],
          orb: { dir: [0.73, 0.62, 0.3], col: '#fff0c8', shadows: '#ffe8b8', imgSize: 130 }, hemi: [0xc4d4e0, 0x8e7c58, 0.9], sun: [0xffe2b0, 0.95], headlights: 0, bloom: 0.03, scan: 0.05, dust: [0.6, 0.52, 0.4],
          chev: 0, withoutCones: 1, nObjects: 0, wallH: 0, guardM: 0, withoutRoad: 1, road: ['#a98a5e', '#b39a70', '#c4b083', '#c4b083', '#a98a5e', '#a98a5e', false], intoWall: ['#a98a5e', '#8a6e4a', '#5f4c36', '#3a3026'], startLine: [0x8a6a44, 0xe8dcc0, '#f2e6c8', 'startExtinction', [0x7c5230, 0xffb848, 0xc8ff78]],
          hud: { y: '#f2e6c8', c: '#a9b97e', r: '#e0562c', backdrop: 'rgba(38,38,37,.9)', style: 'rally', split: 0, jp: null, gears: ['PAS', 'TROT', 'FOULÉE', 'CHARGE'], edge: { top: 'strata' }, gauge: 'jaws', over: [null, 'HELL CREEK · LE DERNIER JOUR'], heading: ['EXTINCTION', "'66"] } } },
      { id: 'whiteout', label: 'WHITEOUT', W: 9, laps: 1, sprint: WHITEOUT.sprint, camH: 2.5, camBack: 1.2, dial: [100, 157], grip: 21, sc: 1, tun: null, hotList: [3585, 4021].map(WHITEOUT.point), sect: [2000, 4700].map(WHITEOUT.point), amb: [], lookAhead: 1,
        segs: [[0, 'S01 LARCH FOREST'], [1030, 'S02 ICE GORGE'], [2000, 'S03 WHITE CIRQUE'], [3270, 'S04 FREESTYLE PARK'], [4700, 'S05 VALBRUNE'], [5640, 'S06 STADIUM']],
        pts: WHITEOUT.pts, len: WHITEOUT.len, bends: WHITEOUT.bends, pipe: WHITEOUT.pipe, edges: WHITEOUT.edges, shapes: WHITEOUT.shapes, obst: WHITEOUT.solid, jumps: [], grav: 15, loft: [1, 1], softLand: 1, fallCam: 1, slides: WHITEOUT.slides, kicks: WHITEOUT.kicks, trough: WHITEOUT.trough, climb: [1, 5], lip: 1, surf: { backdrop: 'snowSurf' }, shoulder: [4, 'snowDeep'],
        // a skier, as the engine sees a car: one gear, a small push, and the slope does the rest
        car: car({ label: 'DOUBLE SPATULE', ratios: [1], final: 6, wheel: 0.33, mass: 600, idle: 300, red: 10500, up: 99999, down: 10, cd: 0.4, area: 2.67, tq: [200, 200, 200, 200, 180, 93, 53, 33, 27], trac: 9, rwd: 0, grip: 0.95, lock: 1.1, engine: 'skis', look: { type: 'skier', team: 'skierWhiteout', col: 0xff6a1c } }),
        radio: RADIO.whiteout, rivals: ['NILS', 'SÉRAINA', 'TIMÉO'], rivalInks: ['#a4dc28', '#3cb4f0', '#d8243c'],
        th: { small: [], scenery: 'whiteout', ghost: 'ghostWhiteout', bevel: 1, gloss: 0.05, fog: 0xc6d5e6, fogD: [350, 5200], isFar: 9500, sky: [[0, '#3f70ae'], [0.28, '#5f94c8'], [0.42, '#a8c4dc'], [0.47, '#f3cfa6'], [0.495, '#ffd7a0'], [0.5, '#c6d5e6'], [1, '#c6d5e6']], stars: 0,
          orb: { dir: [-0.72, 0.33, 0.61], col: '#fff0c8', shadows: '#ffe0a0', imgSize: 130 }, hemi: [0x9cc0ec, 0xdce6f4, 0.8], sun: [0xffdcae, 0.85], headlights: 0, bloom: 0.03,
          after: { from: 4300, to: 5200, sky: [[0, '#1d3060'], [0.25, '#3a4b80'], [0.38, '#7a6c9c'], [0.45, '#c98ca6'], [0.495, '#f0ac86'], [0.5, '#8796bd'], [1, '#8796bd']], fog: 0x8796bd, fogD: [250, 4200], hemi: [0x7088c4, 0x8c86a8, 0.72], sun: [0xff9c78, 0.2] }, scan: 0.05, dust: [0.94, 0.96, 1],
          chev: 0, withoutCones: 1, nObjects: 0, wallH: 0, guardM: 0, withoutRoad: 1, road: ['#a9bfd8', '#b8cce2', '#c8d8ea', '#c8d8ea', '#a9bfd8', '#a9bfd8', false], intoWall: ['#e6eef6', '#f4f8ff', '#c4d0e4', '#a9bfd8'], startLine: [0xff632c, 0x264563, '#f4f1ea', 'startLineWhiteout'],
          hud: { y: '#ffffff', c: '#88c3e5', r: '#ff632c', backdrop: 'rgba(24,33,43,.9)', edge: { top: 'net', frame: '#88c3e5' }, gauge: 'skis', mark: 'mountain', split: 0, jp: null, over: [null, 'VALBRUNE · 1912 M'], heading: ['WHITE', 'OUT'] } } },
      { id: 'speedland', label: 'SPEEDLAND 1975', W: 12, laps: 2, camH: 4.2, prow: 0.35, dial: [150, 230], rush: [128, 158, 220], grip: 21, sc: 1, tun: null, hotList: [6268, 7168].map(SPEEDLAND.point), sect: [2460, 5162].map(SPEEDLAND.point), amb: [], lookAhead: 1, pull: 0.85, softLand: 1,
        segs: [[0, 'S01 LAUNCH BOULEVARD'], [1050, 'S02 THE BOWL'], [2460, 'S03 SPIRAL TOWER'], [3900, 'S04 BIG DARE'], [5162, 'S05 SKYWAY'], [6268, 'S06 VICTORY'], [7188, 'S01 LAUNCH BOULEVARD']],
        pts: SPEEDLAND.pts, real: SPEEDLAND.real, stunts: SPEEDLAND.stunts, mile: SPEEDLAND.mile, evenJump: [60, 2, 0.4], strips: SPEEDLAND.strips, launchers: SPEEDLAND.launchers, jumps: [SPEEDLAND.jump],
        car: car({ label: 'COUPÉ 350', ratios: [2.9, 1.95, 1.42, 1.08], final: 3, wheel: 0.34, mass: 1450, idle: 850, red: 6400, up: 6020, down: 4960, cd: 0.5, area: 2.2, tq: [0, 340, 450, 490, 500, 480, 440, 360, 230], trac: 13, grip: 0.76, lock: 1.35, skid: 1.25, hull: [1.8, 0.76, 0.2], engine: 'v8seventy', look: { type: 'giulia', team: 'speedland', col: 0x2f9a98 } }),
        radio: RADIO.speedland, rivals: ['ORANGE PRESSÉE', 'MADAME CHROME', 'LE BOURDON'], rivalInks: ['#ff9a3c', '#b9d4ea', '#f4c54e'],
        th: { small: [], scenery: 'speedland', bevel: 1, gloss: 0.06, shadows: { soft: 1 }, fog: 0xecd6b4, fogD: [260, 2400], isFar: 3600, sky: [[0, '#1f5f9e'], [0.25, '#3f86bd'], [0.4, '#9cc4d4'], [0.47, '#ecd6b4'], [0.5, '#f4d3a4'], [1, '#ecd6b4']], stars: 0,
          orb: { dir: [-0.84, 0.41, 0.36], col: '#ffe9bf', shadows: '#ffe9bf', imgSize: 150 }, hemi: [0xcfe2ec, 0xc9a982, 0.85], sun: [0xffdba6, 0.95], headlights: 0, bloom: 0.02, scan: 0.04, dust: [0.75, 0.6, 0.42],
          chev: 0, withoutCones: 1, nObjects: 0, wallH: 0, guardM: 0, withoutRoad: 1, road: ['#dd6425', '#e96b27', '#eee3ca', '#eee3ca', '#dd6425', '#dd6425', false], intoWall: ['#eee3ca', '#f4c54e', '#236e99', '#174a68'], startLine: [0x236e99, 0xf4c54e, '#eee3ca', 'startSpeedland'],
          hud: { y: '#f4c54e', c: '#eee3ca', r: '#e96b27', backdrop: 'rgba(38,58,72,.88)', edge: { top: 'bulbs', frame: '#b73a35', round: 1 }, gauge: 'loop', split: 0, jp: null, over: [null, 'CALIFORNIE · ÉTÉ 1975'], heading: ['SPEED', 'LAND'] } } },
      { id: 'orbital', label: 'ORBITAL JUNK', W: 12, laps: 2, camH: 3.4, camBack: 1, prow: 0.35, pull: 0, spin: 1, live: [2.6, 0.2], evenJump: [60, 2, 0.4], softLand: 1, dial: [100, 240], grip: 21, sc: 1, tun: null, hotList: [4440, 5440].map(ORBITAL.point), sect: [1750, 3600].map(ORBITAL.point), amb: [], lookAhead: 1,
        segs: [[0, 'S01 QUAY'], [690, 'S02 GARDENS'], [1750, 'S03 HOMES'], [2680, 'S04 GLASS BAY'], [3600, 'S05 BREACH'], [4440, 'S06 MASS DRIVER'], [5440, 'S01 QUAY']].map(([u, name]) => [ORBITAL.metre(u), name]),
        pts: ORBITAL.pts, real: ORBITAL.real, rail: ORBITAL.rail, obst: ORBITAL.obst, jumps: ORBITAL.jumps, ring: ORBITAL,
        car: car({ label: 'ORBITAL BIN', ratios: [3.1, 2, 1.42, 1.06], final: 2.75, wheel: 0.31, mass: 1500, idle: 900, red: 7000, up: 6580, down: 5425, cd: 1, area: 2.2, tq: [0, 300, 420, 500, 540, 540, 500, 430, 320], trac: 11, rwd: 0, grip: 0.8, lock: 1.35, skid: 1.2, hull: [1.2, 0.95, 0.9], sound: 1.1, engine: 'magnet', look: { type: 'steamloco', team: 'binOrbital', col: 0xf47a1a } }),
        radio: RADIO.orbital, rivals: ['TONTON', 'CONSIGNE', 'PILON'], rivalInks: ['#c8c2b2', '#f0c440', '#7cc896'],
        th: { small: [], scenery: 'orbital', bevel: 1, gloss: 0.02, fog: 0x1c2836, fogD: [1100, 5200], isFar: 3600, sky: [[0, '#020308'], [1, '#020308']], stars: 0,
          orb: { dir: [0.5, -0.3, 0.81], col: '#ffffff', shadows: '#ffffff', imgSize: 60, spokes: 0.4 }, hemi: [0xe4ecf4, 0x8c7c6c, 0.5], sun: [0xfff6ec, 0], headlights: 0, bloom: 0.03, scan: 0.05, dust: [0.62, 0.62, 0.62],
          chev: 0, withoutCones: 1, nObjects: 0, wallH: 0, guardM: 0, withoutRoad: 1, road: ['#8b8378', '#979084', '#cfd9dc', '#cfd9dc', '#8b8378', '#8b8378', false], intoWall: ['#cfd9dc', '#8a949a', '#455762', '#101820'], startLine: [0xff962e, 0x455762, '#eef4f6', 'startLineOrbital'],
          hud: { y: '#eef4f6', c: '#00d9ed', r: '#ff5a3c', backdrop: 'rgba(16,24,32,.9)', edge: { top: 'ribs', bottom: 'ribs', frame: '#455762' }, gauge: 'coils', split: 0, jp: null, over: [null, 'PERIHELION-7 · 2186'], heading: ['ORBITAL', 'JUNK'] } } },
    ];
    G.MAPS.push(
      { id: 'berlin', label: 'ROAD TO BERLIN', W: 22, camH: 3.9, prow: 0.35, sprint: [END, END + OUT], laps: 1, dial: [117, 211], grip: 21, sc: 1, hotList: [525, 687], sect: [295, 525], amb: [[1, 686]], lookAhead: 1, pts, segs, obst, surf: { zones: [[5, 48, 'terre', 0.7]] },
        car: car({ label: 'SHERMAN M4', ratios: [2.9, 1.85, 1.35, 1.02, 0.78], final: 3.7, wheel: 0.31, mass: 1500, idle: 700, red: 5200, cd: 0.38, area: 2.2, tq: [0, 400, 500, 560, 560, 510, 410, 280, 130], trac: 8, rwd: 0, grip: 0.7, sound: 1, engine: 'v8', look: { type: 'sherman', col: 0x4f5634, team: 'sherman' } }),
        radio: RADIO.berlin, rivals: ['FRANK', 'EDDIE', 'WALT'],
        th: { small: [['crates'], ['jerrycans'], ['tyres'], ['sacks'], ['redpost'], ['drumRust']], scenery: 'berlin', waterMirror: 0, bevel: 1, gloss: 0.02, shadows: { soft: 1 }, fog: 0xa9a59b, fogD: [180, 1100], sky: [[0, '#5f666c'], [0.3, '#80847f'], [0.46, '#a9a295'], [0.5, '#a9a59b'], [1, '#a9a59b']], stars: 0,
          orb: { dir: [-0.5, 0.6, 0.4], col: '#e8dcc0', shadows: '#e8dcc0', imgSize: 120 }, hemi: [0xc8ccd0, 0x8a8472, 1], sun: [0xf0e2c4, 0.7], headlights: 0, bloom: 0.02, scan: 0.05, dust: [0.55, 0.5, 0.42],
          chev: 0, withoutCones: 1, nObjects: 0, wallH: 0, road: ['#57554f', '#605e57', '#8f8a7c', '#8f8a7c', '#57554f', '#57554f', false], intoWall: ['#8f8a7c', '#6b6a5c', '#4a4a40', '#3a3a34'], startLine: [0x6b7046, 0xe8e2cf, '#e8e2cf'],
          hud: { y: '#f2ecd8', c: '#c2c89a', r: '#e0482e', backdrop: 'rgba(30,32,24,.9)', edge: { frame: '#6b7046', bolt: '#c2c89a' }, gauge: 'shells', split: 0, jp: null, over: [null, '6 JUIN 1944 · 8 MAI 1945'], heading: ['ROAD TO', 'BERLIN'] } } },
      // INDIAN STEAM: a tank engine let loose on the wide railway yards of a Himalayan hill station about 1898, one closed lap of 5.1 km with a spiral that passes under itself. Trains run on the left track; stopped wagons and carts stand on the others. Scenery: src/maps/steam/.
      // The axis is the one of the plan: point k is k / 320 of the lap, x = east, z = -north, the fourth number the half-width: the plan's, a fifth wider to leave room for a drift. segs: its six sectors, in metres
      { id: 'steam', label: 'INDIAN STEAM', W: 12, camH: 3.6, dial: [110, 298], grip: 21, prow: 0.35, steady: 1, traffic: 15, truck: { lanes: [-5.5], v: 24, half: 3.3, nose: 3, from: 330, cars: 5, gap: 6.9 }, sc: 1, tun: null, hotList: [178, 236], sect: [100, 222], amb: [], lookAhead: 1,
        segs: [[0, 'S01 GRAND STATION'], [535, 'S02 TEA HIGHLANDS'], [1031, 'S03 SPIRAL LOOP'], [2599, 'S04 MONSOON GORGE'], [3770, 'S05 HILL BAZAAR'], [4519, 'S06 IRON WORKS']],
        pts: [[-518.4,-288,69,12],[-506.09,-298.19,69.04,12.01],[-492.65,-306.84,69.08,12.02],[-478.43,-314.13,69.13,12.04],[-463.65,-320.24,69.16,12.04],[-448.51,-325.38,69.16,12.05],[-433.12,-329.69,69.13,12.04],[-417.54,-333.33,69.05,12.01],[-401.85,-336.41,68.92,11.98],[-386.08,-339.01,68.72,11.93],[-370.23,-341.13,68.47,11.86],[-354.32,-342.8,68.17,11.79],[-338.38,-344.06,67.82,11.71],[-322.42,-344.94,67.45,11.63],[-306.44,-345.47,67.05,11.55],[-290.45,-345.71,66.63,11.48],[-274.46,-345.69,66.21,11.42],[-258.47,-345.46,65.79,11.38],[-242.48,-345,65.38,11.35],[-226.51,-344.26,64.98,11.34],[-210.56,-343.15,64.59,11.34],[-194.64,-341.61,64.22,11.34],[-178.78,-339.57,63.86,11.35],[-163,-336.97,63.52,11.37],[-147.34,-333.76,63.2,11.39],[-131.83,-329.88,62.91,11.41],[-116.47,-325.41,62.63,11.42],[-101.21,-320.64,62.37,11.43],[-85.96,-315.84,62.13,11.44],[-70.64,-311.27,61.89,11.45],[-55.16,-307.23,61.65,11.45],[-39.49,-304.07,61.4,11.45],[-23.62,-302.14,61.15,11.43],[-7.64,-301.85,60.88,11.41],[8.25,-303.54,60.6,11.38],[23.86,-306.98,60.31,11.35],[39.18,-311.55,60,11.31],[54.3,-316.74,59.68,11.27],[69.38,-322.06,59.34,11.22],[84.57,-327.07,58.97,11.18],[100,-331.26,58.58,11.15],[115.73,-334.04,58.15,11.12],[131.69,-334.74,57.69,11.1],[147.56,-332.9,57.2,11.09],[163.02,-328.86,56.69,11.09],[177.93,-323.09,56.18,11.1],[192.24,-315.98,55.66,11.1],[206.01,-307.85,55.14,11.11],[219.29,-298.94,54.61,11.11],[232.15,-289.43,54.08,11.1],[244.65,-279.47,53.53,11.09],[256.89,-269.17,52.97,11.06],[268.93,-258.65,52.4,11.04],[280.88,-248.02,51.82,11.02],[292.84,-237.42,51.23,11.01],[304.94,-226.96,50.62,11.02],[317.28,-216.79,50.01,11.05],[329.96,-207.05,49.38,11.11],[343.02,-197.82,48.75,11.21],[356.37,-189.03,48.12,11.32],[369.95,-180.57,47.5,11.45],[383.66,-172.35,46.9,11.58],[397.46,-164.27,46.32,11.72],[411.29,-156.24,45.76,11.85],[425.08,-148.14,45.24,11.95],[438.77,-139.88,44.77,12.04],[452.34,-131.42,44.34,12.1],[465.78,-122.76,43.94,12.13],[479.1,-113.91,43.58,12.14],[492.29,-104.87,43.23,12.14],[505.36,-95.65,42.89,12.12],[518.31,-86.28,42.56,12.1],[531.15,-76.74,42.23,12.07],[543.88,-67.07,41.88,12.04],[556.51,-57.26,41.52,12.02],[569.05,-47.33,41.13,11.99],[581.45,-37.23,40.71,11.98],[593.58,-26.83,40.26,11.98],[605.32,-15.96,39.79,11.97],[616.47,-4.51,39.31,11.98],[626.83,7.67,38.81,11.98],[636.12,20.68,38.3,11.99],[644.05,34.55,37.79,12],[650.32,49.25,37.3,12],[654.81,64.59,36.83,12],[657.57,80.33,36.37,12.01],[658.64,96.28,35.91,12],[658.04,112.25,35.46,12],[655.76,128.07,34.99,12],[651.75,143.54,34.51,12],[645.97,158.44,34.02,12],[638.57,172.61,33.52,12],[629.73,185.93,33.01,12],[619.67,198.35,32.51,12],[608.56,209.84,32.03,12],[596.56,220.41,31.56,12],[583.81,230.06,31.11,12],[570.43,238.81,30.69,12],[556.49,246.64,30.3,12],[542.06,253.52,29.93,12],[527.19,259.39,29.58,12],[511.93,264.16,29.25,12],[496.36,267.78,28.92,12],[480.56,270.17,28.6,12],[464.6,271.22,28.28,12],[448.62,270.88,27.95,12],[432.74,269.08,27.61,12],[417.09,265.81,27.26,12],[401.8,261.16,26.9,12],[386.97,255.19,26.54,12],[372.71,247.96,26.17,12],[359.11,239.56,25.8,12],[346.27,230.05,25.44,12],[334.28,219.47,25.08,12],[323.23,207.92,24.72,12],[313.21,195.46,24.38,12],[304.32,182.17,24.04,12],[296.63,168.16,23.72,12],[290.27,153.5,23.4,12],[285.39,138.28,23.1,12],[282.18,122.62,22.81,12],[280.83,106.7,22.54,12],[281.52,90.73,22.29,12],[284.11,74.96,22.05,12],[288.3,59.54,21.84,12],[293.81,44.53,21.65,12],[300.39,29.96,21.47,12],[307.8,15.79,21.31,12],[315.88,1.99,21.15,12],[324.46,-11.5,20.99,12],[333.44,-24.73,20.84,12],[342.76,-37.72,20.69,12.01],[352.39,-50.49,20.54,12.01],[362.28,-63.06,20.4,12.01],[372.39,-75.45,20.25,12.01],[382.68,-87.68,20.11,12.02],[393.11,-99.81,19.97,12.02],[403.64,-111.85,19.84,12.01],[414.21,-123.84,19.71,12.01],[424.8,-135.82,19.58,12.01],[435.36,-147.83,19.46,12],[445.88,-159.88,19.34,11.99],[456.4,-171.92,19.23,11.97],[466.99,-183.9,19.12,11.96],[477.69,-195.78,19.02,11.96],[488.55,-207.53,18.93,11.96],[499.61,-219.07,18.85,11.97],[510.91,-230.39,18.79,11.98],[522.48,-241.42,18.73,12.01],[534.38,-252.11,18.69,12.05],[546.67,-262.34,18.66,12.09],[559.42,-271.97,18.64,12.12],[572.72,-280.85,18.64,12.14],[586.61,-288.77,18.65,12.14],[601.12,-295.48,18.68,12.11],[616.22,-300.7,18.73,12.04],[631.83,-304.15,18.79,11.93],[647.72,-305.81,18.87,11.77],[663.71,-305.85,18.96,11.58],[679.64,-304.52,19.06,11.38],[695.43,-302.01,19.18,11.19],[711.03,-298.51,19.3,11.01],[726.42,-294.17,19.43,10.86],[741.59,-289.11,19.57,10.75],[756.51,-283.37,19.71,10.68],[771.12,-276.87,19.87,10.65],[785.34,-269.56,20.04,10.65],[799.05,-261.34,20.22,10.66],[812.14,-252.17,20.41,10.7],[824.46,-241.98,20.62,10.74],[835.84,-230.75,20.85,10.78],[846.1,-218.49,21.09,10.81],[855.15,-205.32,21.35,10.83],[863,-191.39,21.62,10.84],[869.66,-176.86,21.9,10.84],[875.16,-161.85,22.18,10.84],[879.51,-146.47,22.46,10.83],[882.72,-130.8,22.74,10.82],[884.77,-114.95,23.01,10.81],[885.64,-98.98,23.28,10.8],[885.31,-83,23.54,10.79],[883.91,-67.07,23.79,10.79],[881.58,-51.26,24.03,10.79],[878.49,-35.57,24.27,10.79],[874.81,-20.01,24.5,10.79],[870.7,-4.55,24.73,10.79],[866.31,10.82,24.97,10.79],[861.79,26.16,25.22,10.8],[857.29,41.51,25.47,10.8],[852.92,56.89,25.74,10.8],[848.64,72.3,26.02,10.8],[844.37,87.71,26.3,10.8],[840.02,103.09,26.6,10.8],[835.49,118.43,26.9,10.8],[830.7,133.69,27.21,10.8],[825.55,148.82,27.53,10.8],[819.95,163.8,27.84,10.8],[813.81,178.57,28.16,10.8],[807.06,193.06,28.47,10.8],[799.64,207.22,28.78,10.8],[791.55,221.02,29.09,10.8],[782.84,234.42,29.39,10.8],[773.53,247.43,29.69,10.8],[763.66,260.01,29.99,10.8],[753.25,272.14,30.28,10.8],[742.33,283.82,30.58,10.8],[730.92,295.02,30.88,10.8],[719.04,305.73,31.17,10.8],[706.72,315.92,31.47,10.8],[693.97,325.57,31.78,10.8],[680.83,334.68,32.08,10.8],[667.33,343.25,32.39,10.8],[653.51,351.29,32.71,10.8],[639.39,358.8,33.03,10.8],[625.01,365.79,33.36,10.8],[610.39,372.26,33.69,10.8],[595.55,378.21,34.04,10.8],[580.52,383.67,34.39,10.8],[565.31,388.63,34.76,10.8],[549.96,393.09,35.13,10.8],[534.48,397.09,35.52,10.8],[518.89,400.65,35.91,10.8],[503.21,403.78,36.3,10.8],[487.45,406.51,36.7,10.8],[471.64,408.88,37.1,10.8],[455.78,410.91,37.49,10.8],[439.88,412.63,37.88,10.8],[423.95,414.07,38.27,10.8],[408,415.22,38.65,10.8],[392.03,415.92,39.04,10.8],[376.04,415.98,39.43,10.8],[360.07,415.16,39.83,10.8],[344.2,413.24,40.24,10.8],[328.55,409.99,40.68,10.8],[313.31,405.18,41.14,10.8],[298.72,398.66,41.62,10.8],[285.04,390.41,42.11,10.8],[272.35,380.68,42.62,10.8],[260.34,370.12,43.14,10.8],[248.65,359.21,43.67,10.8],[236.88,348.38,44.21,10.8],[224.63,338.11,44.78,10.8],[211.43,329.11,45.37,10.8],[196.85,322.63,45.99,10.8],[181.09,320.42,46.59,10.8],[165.33,322.85,47.13,10.8],[150.19,327.99,47.59,10.8],[135.51,334.32,48,10.8],[120.94,340.92,48.39,10.8],[106.16,347,48.75,10.8],[90.85,351.58,49.1,10.8],[74.98,353.04,49.44,10.8],[59.45,349.53,49.75,10.8],[45.37,342.03,50.03,10.8],[32.59,332.44,50.27,10.79],[20.56,321.89,50.5,10.79],[8.77,311.1,50.72,10.79],[-3.29,300.59,50.96,10.79],[-16.12,291.07,51.23,10.79],[-30.24,283.63,51.53,10.8],[-45.74,279.95,51.9,10.8],[-61.68,280.6,52.29,10.81],[-77.3,283.98,52.7,10.82],[-92.57,288.71,53.11,10.83],[-107.72,293.84,53.52,10.83],[-123,298.53,53.95,10.83],[-138.65,301.79,54.39,10.82],[-154.59,302.13,54.85,10.79],[-170.1,298.42,55.29,10.76],[-184.52,291.55,55.71,10.72],[-197.82,282.69,56.1,10.69],[-210.32,272.73,56.46,10.68],[-222.38,262.23,56.81,10.68],[-234.32,251.59,57.15,10.7],[-246.47,241.19,57.49,10.74],[-259.13,231.42,57.85,10.83],[-272.45,222.6,58.22,10.95],[-286.32,214.64,58.6,11.1],[-300.57,207.39,58.98,11.27],[-315.06,200.62,59.37,11.45],[-329.66,194.09,59.76,11.63],[-344.25,187.54,60.15,11.79],[-358.71,180.71,60.53,11.93],[-372.9,173.34,60.9,12.04],[-386.74,165.34,61.26,12.1],[-400.22,156.74,61.62,12.13],[-413.34,147.6,61.97,12.14],[-426.11,137.97,62.33,12.12],[-438.51,127.89,62.68,12.09],[-450.56,117.37,63.05,12.06],[-462.25,106.46,63.43,12.02],[-473.58,95.17,63.82,12],[-484.55,83.54,64.23,11.98],[-495.24,71.65,64.65,11.97],[-505.73,59.58,65.07,11.97],[-516.11,47.42,65.47,11.97],[-526.48,35.24,65.86,11.98],[-536.92,23.14,66.23,11.99],[-547.52,11.16,66.56,12],[-558.33,-0.63,66.85,12],[-569.27,-12.28,67.11,12.01],[-580.12,-24.03,67.34,12.01],[-590.62,-36.09,67.55,12.01],[-600.44,-48.71,67.75,12.01],[-609.08,-62.15,67.93,12],[-615.8,-76.64,68.1,12],[-619.47,-92.17,68.27,12],[-619.28,-108.12,68.43,12],[-615.95,-123.74,68.56,12],[-610.5,-138.76,68.68,12],[-603.67,-153.22,68.77,12],[-596.01,-167.25,68.85,12],[-587.86,-181.01,68.92,12],[-579.52,-194.65,68.96,12],[-571.22,-208.32,68.99,12],[-563.19,-222.15,69.01,12],[-555.34,-236.08,69.01,11.99],[-547.33,-249.92,69,11.99],[-538.77,-263.43,68.99,11.99],[-529.25,-276.26,68.99,11.99]],
        car: car({ label: 'TANK ENGINE No. 7', ratios: [3.2, 2.05, 1.4, 0.92], final: 2.15, wheel: 0.31, mass: 2100, idle: 700, red: 5200, cd: 0.46, area: 2.4, tq: [0, 700, 860, 960, 980, 940, 820, 620, 240], trac: 13, rwd: 0, grip: 1.05, lock: 1.15, sound: 0.8, engine: 'steam', look: { type: 'steamloco', team: 'steam', col: 0x2f6a40 } }),
        radio: RADIO.steam, rivals: ['ARJUN', 'PEMA', 'EDITH'],
        th: { small: [], scenery: 'steam', bevel: 1, gloss: 0.02, shadows: { soft: 1 }, fog: 0xe6c4a2, fogD: [300, 2300], isFar: 3600, sky: [[0, '#2c5a96'], [0.3, '#4f8ab6'], [0.4, '#8fb8c6'], [0.45, '#f0d6a8'], [0.485, '#ffba78'], [0.5, '#e6c4a2'], [1, '#e6c4a2']], stars: 0,
          orb: { dir: [-0.6, 0.42, 0.5], col: '#ffe2ac', shadows: '#ffe0b0', imgSize: 160 }, hemi: [0xbccfe4, 0x94785a, 0.88], sun: [0xffc880, 1.05], headlights: 0, bloom: 0.02, scan: 0.05, dust: [0.6, 0.55, 0.46],
          chev: 1, chevK: 0.0095, withoutCones: 1, nObjects: 0, wallH: 0.95, road: ['#564c43', '#5f554b', '#5f554b', '#5f554b', '#564c43', '#564c43', false], wall: ['parapetSteam'], intoWall: ['#d8cba8', '#9c917d', '#6b6252', '#4a4438'], startLine: [0x304c3d, 0xe1d9c6, '#e1d9c6'],
          hud: { y: '#f2e4c0', c: '#d8a858', r: '#e8482e', backdrop: 'rgba(28,36,30,.9)', edge: { bottom: 'rail', frame: '#8a6a34' }, gauge: 'boiler', split: 0, jp: null, over: [null, 'HIMALAYA · 1898'], heading: ['INDIAN', 'STEAM'] } } },
      // ROOMBA RUSH: a robot vacuum let loose in a villa of 1973, one closed lap on two floors, blown up 20 times (the villa is 22 x 16 m). Scenery: src/maps/roomba/. x = east, z = -north; the fourth number is the half-width.
      // The axis is the plan's, corners smoothed; the short ramps start earlier than on the plan, so that the road is above the sofa, the bed and the bench when it reaches them. segs: its seven sectors, [point, name]
      { id: 'roomba', label: 'ROOMBA RUSH', W: 11, calls: [52, 64], camH: 3.6, dial: [105, 214], med: [1.16, 1.09, 1.04], grip: 21, laps: 3, sc: 1, tun: null, hotList: [94, 148], sect: [90, 197], amb: [], lookAhead: 1,
        jumps: [], grav: 30, evenJump: [34, 1, 1], fallCam: 1, // jumps: [] switches the free fall on: the cars leave the ground where the floor drops away (the levels, the tops of the ramps). grav, evenJump: half a second in the air at racing speed, longer with the speed, never lighter for a slow car, heavier beyond 34 m/s: the bends after the ramps stay within reach. fallCam: without it the camera lags in flight, and over a crest the car rises in the picture as if it hopped
        segs: [[0,'S01 SALON'],[27,'S02 SALLE À MANGER'],[45,'S03 CUISINE'],[90,'S04 GALERIE'],[148,'S05 SUITE'],[168,'S06 BAIN ET DRESSING'],[197,'S07 LOISIRS']],
        pts: [[98.99,-28,0,10.8,37.3,27.7],[107.99,-28.01,0,10.8,36.8,39.2],[116.91,-28.39,0,10.8,36.8,39.2],[124.97,-30.95,0,10.8,37.3,39.2],[130.18,-37.2,0,10.8,42.8,39.2],[131.83,-45.68,-0.01,10.8,53.8,25.3],[132,-54.65,0.03,10.8,45.8,23.3],[132,-63.64,-0.84,10.8,41.8,23.3],[132,-72.64,-2.66,10.8,41.8,24],[132,-81.64,-4.4,10.8,41.8,23.3],[132,-90.64,-6.21,10.8,41.8,23.3],[132.06,-99.63,-7.23,10.8,41.8,31.3],[133.03,-108.38,-7.19,10.8,41.8,37.8],[137.02,-115.7,-7.2,10.8,33.3,31.8],[144.28,-120.05,-7.2,10.8,30.3,31.8],[152.93,-122.09,-7.2,10.8,28.8,31.8],[161.85,-122.88,-7.2,10.8,28.8,42.3],[170.84,-123,-7.2,10.8,28.8,34.3],[179.84,-123,-7.19,10.8,23.8,24.3],[188.83,-123,-7.25,10.8,15.8,16.3],[197.83,-123,-5.67,10.8,13.8,14.3],[206.83,-123,-2.67,10.8,13.8,14.3],[215.83,-123,-0.11,10.8,13.8,14.3],[224.83,-123,-0.02,10.82,17.8,18.3],[233.08,-123,-0.01,10.858,15.5,15.5],[241.33,-123,-0.01,10.895,15.5,15.5],[249.57,-123,0,10.933,15.5,15.5],[257.82,-123,0,10.97,41.2,15.5],[266.82,-123,0,11.15,41.2,111.7],[275.82,-123,0,11.2,41.2,103.7],[284.82,-123,0,11.2,41.2,93.7],[293.81,-123,0,11.2,41.2,85.7],[302.81,-123,0,11.2,33.7,75.7],[311.81,-123,0,11.2,33.7,67.7],[320.81,-123,0,11.2,37.7,57.7],[329.81,-123,0,11.2,41.3,49.7],[338.8,-123.03,0,11.2,43.5,39.7],[347.73,-123.51,0,11.2,50.3,31.7],[356.17,-125.85,0,11.2,64.3,21.7],[363.23,-130.89,0,11.2,63.7,21.7],[367.89,-138.16,0,11.2,56.2,21.7],[369.13,-146.63,0,11.2,50.7,22.5],[367.15,-155.17,0,11.2,47.2,18.2],[363.77,-163.49,0,11.2,43.2,18.2],[359.92,-171.58,0,11.19,42.2,18.2],[354.88,-178.88,0,11.14,42.2,23.1],[348.3,-184.83,0,11.04,21,23],[340.51,-188.92,0,11,21.2,23],[331.85,-190.68,0,11,22.1,25.5],[322.89,-191.01,0,11,26.5,27],[313.96,-191.49,0,11,39.9,34],[305.48,-193.75,0,11,39.9,39.5],[298.37,-198.72,0,11,39.9,39.5],[293.55,-205.94,0,11,39.9,39.5],[291.5,-214.45,0,11,39.9,39.5],[291.72,-222.3,0,11,45.8,40],[294.31,-230.67,0,11,45.8,48],[299.52,-237.65,0,11,45.8,45],[306.83,-242.39,0,11,45.8,42],[315.35,-244.54,0,11,41,34],[324.29,-244.98,0,11,29,28],[333.29,-245,0,11,24.6,26.5],[342.29,-244.98,0,11,29.8,26.5],[351.22,-244.58,0,11,40.8,27],[359.65,-242.33,0,11,40.8,27.5],[366.46,-237.12,0,11,40.8,28],[370.52,-229.54,0,11,40.8,28],[371.92,-220.82,0,11,37.7,23.5],[372.85,-211.96,0,11,24.8,23.5],[375.66,-203.64,0,11,23.1,19.6],[380.91,-196.62,0,11,22.6,19.6],[387.75,-190.92,0,11,41.7,14.5],[394.38,-185.03,0,11,41.7,18],[399.15,-177.68,0,11,41.7,18],[401.44,-169.18,0,11,41.7,18.5],[401.97,-160.25,0,11,39.3,16],[401.6,-151.2,0,11,35.4,13.8],[401,-142,0,11,29.5,13.8],[400.6,-133,0,11,24,13.4],[400.4,-124,0,11,23.5,21],[400.4,-115.2,0,11,23.5,21],[400.4,-106.6,0,11,25.5,16.1],[400.4,-98,0,11,41.5,26.7],[401.87,-89.65,0,11,57.5,57.7],[406.11,-82.32,0,11,69.5,76.8],[412.6,-76.87,0,11,59.5,76.8],[420.56,-73.97,0,11,53,79.1],[429.04,-73.97,0,11,49.5,79.1],[437,-76.87,0,11,48,79.1],[443.49,-82.32,0,11,42.4,79.1],[447.73,-89.65,0,11,34.4,50.2],[449.2,-98,0,11,26.4,25.6],[449.2,-104.8,0,11.4,18.4,16.3],[449.2,-111.7,0.07,12,12.4,13.6],[449.2,-120.69,1.66,12.4,12.4,13],[449.2,-129.69,4.68,12.4,12.4,13],[449.2,-138.69,7.75,12.4,12.4,12.4],[449.2,-147.69,10.83,12.4,12.4,12.4],[449.2,-156.68,13.9,12.4,12.4,12.4],[449.2,-165.68,16.98,12.4,12.4,12.4],[449.2,-174.68,20.06,12.4,12.4,12.4],[449.2,-183.68,23.13,12.4,12.4,12.4],[449.2,-192.68,26.21,12.4,12.4,12.4],[449.2,-201.67,29.28,12.4,12.4,12.4],[449.2,-210.67,32.36,12.4,12.4,12.4],[449.2,-219.67,35.43,12.4,12.4,12.4],[449.2,-228.67,38.51,12.4,12.4,12.4],[449.2,-237.66,41.58,12.4,12.4,12.4],[449.2,-246.66,44.66,12.4,12.4,12.4],[449.2,-255.66,47.73,12.4,12.4,12.4],[449.2,-264.66,50.81,12.4,12.4,12.4],[449.2,-273.66,53.45,12.4,12.4,13],[449.2,-282.63,54,12.4,12.3,13],[449.2,-291.6,54,12,12.3,13],[449.2,-300.6,54,12,14.5,13.1],[449.2,-309.6,54,12,35,14.6],[449.2,-318.6,54,12,35,21.1],[448.04,-327.4,54,11.2,35,32.6],[444.64,-335.6,54,11.2,36.7,41.5],[439.24,-342.64,54,11.2,38.7,41.5],[432.2,-348.04,54,11.2,42.2,41.5],[424,-351.44,54,11.2,45.2,41.5],[415.2,-352.6,54,11.2,56.2,33.4],[408.6,-352.6,54,11.2,69.6,33],[402,-352.6,54,11.2,69.6,39.7],[392.82,-350.77,54,11.2,64.2,39.7],[385.03,-345.57,54,11.2,52.2,39.7],[379.83,-337.78,54,11.2,45.2,39.7],[378,-328.6,54,11.2,38.2,20.8],[378,-319.6,54,11.2,34.7,18.7],[378,-310.6,54,11.2,34.7,16.8],[378,-301.6,54,11.2,35.2,16.8],[378,-292.6,54,11.2,34.7,16.8],[378,-283.6,54,11.2,34.7,16.8],[378,-274.6,54,11.2,17.2,17],[378,-265.6,54,11.2,17.2,17],[378.2,-256.6,54,11.2,17.2,17.4],[378.2,-247.6,54,11.2,17.2,17.6],[378.46,-241.17,54,11.2,17,17.8],[378.77,-232.18,54,11.2,18,17.8],[378.93,-223.2,54,11.2,29,17.8],[377.93,-214.42,54,11.2,31.7,17.8],[374.28,-206.57,54,11.2,31.7,17.8],[367.89,-200.78,54,11.2,31.7,17.5],[359.72,-197.8,54,11.2,31.7,17],[350.86,-197.14,54,11.2,22.9,23.7],[342.18,-198.23,54,11.2,22.9,23.7],[335.2,-202.59,54.01,11.16,49.9,24.2],[331.74,-210.18,53.99,10.92,49.9,27.8],[331.04,-219.01,54.57,10.6,49.9,27.8],[331,-228,57.4,10.5,45.5,27.8],[331,-237,60.31,10.5,42,27.8],[331,-246,61.24,10.5,41.5,27.9],[330.96,-254.99,61.19,10.5,41.5,28],[330.87,-263.59,61.19,10.5,42,28.1],[330.78,-272.19,61.19,10.5,42,28.2],[330.69,-280.79,61.19,10.5,41.5,28.3],[330.6,-289.4,61.2,10.5,41.5,28.4],[330.5,-298,61.2,10.5,41.5,28.5],[330.41,-306.6,61.2,10.5,41.5,30],[330.32,-315.2,61.2,10.5,39.5,42.4],[330.23,-323.8,61.2,10.5,39.5,55.5],[326.72,-331.48,61.2,10.5,39.5,55.5],[320.11,-337.09,61.2,10.5,62.5,55.5],[312.02,-340.55,61.2,10.5,58,55.5],[303.23,-341.82,61.18,10.5,58,48.3],[294.25,-342,61.16,10.5,34.3,38.4],[285.25,-342,58.99,10.5,55,36.5],[276.26,-341.99,56.36,10.46,45.9,40.9],[267.29,-341.78,54.08,10.41,35.9,59.4],[258.64,-340.19,54.03,10.4,31.9,68.8],[251.1,-335.87,54,10.4,30.9,68.8],[245.28,-329.3,54,10.4,30.4,68.8],[241.87,-321.28,54,10.4,30.4,68.8],[241.8,-312.68,54,10.4,30.4,59.8],[241.73,-304.09,54,10.4,30.4,49.4],[241.65,-295.49,54,10.4,30.4,48.6],[241.58,-286.9,54,10.4,30.4,48.5],[241.51,-278.3,54,10.4,30.4,48.5],[241.43,-269.71,54,10.4,30.4,48.4],[241.36,-261.11,54,10.4,30.4,49.6],[241.29,-252.52,54,10.4,30.9,50.5],[242.39,-243.63,54,10.4,30.9,50.8],[243.53,-234.72,54,10.4,36.5,51],[243.95,-225.76,54,10.4,36.5,54.9],[243.74,-216.8,54,10.4,46.4,63.6],[241.88,-208.3,54,10.4,46.4,63.6],[236.81,-201.56,54,10.4,54.4,59.9],[229.09,-197.96,54,10.4,46.4,54.9],[220.89,-197.74,54,10.4,26.1,53.4],[212.69,-197.51,54,10.4,17.8,52.9],[204.48,-197.29,54,10.4,16.9,52.9],[196.28,-197.07,54,10.4,17,15.8],[187.29,-197.02,54,10.4,21.4,15.8],[178.37,-197.47,54,10.4,39,35.9],[170.01,-199.86,54,10.4,39,35.9],[163.39,-205.28,54,10.43,39,38.7],[159.49,-213.02,54,10.67,32.2,38.7],[157.7,-221.74,54.01,11.06,24.2,34.7],[156.7,-229.67,54.29,11.19,18.2,34.8],[156.1,-238.63,56.89,11.2,17.7,35],[156,-247.62,59.66,11.2,17.7,35.1],[155.83,-256.6,61.24,11.2,17.2,35.3],[155.67,-265.2,61.23,11.2,17.2,35.5],[155.52,-273.8,61.23,11.2,17.2,35.6],[155.36,-282.4,61.22,11.2,17.2,35.8],[155.21,-290.99,61.21,11.2,16.7,35.9],[155.05,-299.59,61.2,11.2,16.7,36.1],[154.89,-308.19,61.2,11.2,16.7,38],[154.74,-316.79,61.19,11.2,16.7,47.7],[154.58,-325.39,61.18,11.2,16.2,57.6],[151.03,-333.41,61.2,11.2,16.2,57.6],[145.27,-340.1,61.2,11.2,17.2,57.6],[138.28,-345.68,61.2,11.2,22.2,57.6],[130.49,-349.91,61.2,11.2,26.2,50.1],[121.92,-352.25,61.2,11.2,27.2,38.7],[113.04,-353.63,61.2,11.2,21.2,30.9],[104.13,-354.87,61.17,11.2,11.2,26.4],[95.22,-356.12,61.22,11.2,11.2,25],[86.31,-357.38,59.01,11.2,11.2,23.5],[77.4,-358.64,56.02,11.2,12.7,22.1],[68.47,-359.62,53.96,11.2,13.7,21.1],[59.49,-359.97,54.03,11.2,29.7,20],[50,-360,54,11.2,49.7,27],[40.89,-358.8,54,11.6,65.7,35.2],[32.4,-355.28,54,11.6,80.4,35.2],[25.11,-349.69,54,11.6,70.4,35.2],[19.52,-342.4,54,11.6,62.4,35.2],[16,-333.91,54,11.6,52.4,30.2],[14.8,-324.8,54,11.6,44.4,20.3],[14.8,-315.8,54,12.4,34.4,14.4],[14.8,-306.8,54,12.4,26.4,13.1],[14.8,-297.8,54,12.4,16.4,13],[14.8,-289,54,12.4,12.4,13],[14.8,-280.23,53.98,12.4,12.4,13],[14.8,-271.24,53.03,12.4,12.4,13],[14.8,-262.25,50.43,12.4,12.4,12.4],[14.8,-253.25,47.7,12.4,12.4,12.4],[14.8,-244.25,44.98,12.4,12.4,12.4],[14.8,-235.25,42.25,12.4,12.4,12.4],[14.8,-226.26,39.52,12.4,12.4,12.4],[14.8,-217.26,36.79,12.4,12.4,12.4],[14.8,-208.26,34.06,12.4,12.4,12.4],[14.8,-199.26,31.33,12.4,12.4,12.4],[14.8,-190.26,28.6,12.4,12.4,12.4],[14.8,-181.27,25.87,12.4,12.4,12.4],[14.8,-172.27,23.14,12.4,12.4,12.4],[14.8,-163.27,20.41,12.4,12.4,12.4],[14.8,-154.27,17.68,12.4,12.4,12.4],[14.8,-145.28,14.95,12.4,12.4,12.4],[14.8,-136.28,12.22,12.4,12.4,12.4],[14.8,-127.28,9.49,12.4,12.4,12.4],[14.8,-118.28,6.76,12.4,12.4,12.4],[14.8,-109.28,4.03,12.4,31.1,13],[14.8,-100.29,1.36,12.4,40.3,13],[14.8,-91.29,0.05,11.6,42.9,13.2],[14.8,-82.2,0,11.2,57.7,15],[15,-73.4,0,11.2,57.7,18.5],[16.2,-64,0,11.2,57.7,26.5],[19.2,-54.8,0,11.2,58.2,41.7],[24,-46.4,0,11.2,58.7,46.2],[30.4,-39,0,11.2,59.2,46.2],[38.4,-33.2,0,11.2,60.7,46.2],[47.6,-29.6,0,11.2,65.2,46.2],[57,-28.2,0,11.2,58.4,34.5],[66,-28,0,11.2,57.1,28.5],[74,-28,0,10.8,40.4,19.8],[82,-28,0,10.8,26.7,26.8],[90,-28,0,10.8,37.3,26.8]],
        obst: [[232,0,233.6,1.6,0,0],[464,-160,2.2,162.2,0,0],[464,-160,2.2,162.2,0,57.6],[0,-160,2.2,162.2,0,0],[0,-160,2.2,162.2,0,57.6],[87,-320,89.2,2.2,0,0],[337,-320,129.2,2.2,0,0],[192,-320,19.6,1.6,0,0],[464,-350,2.2,32.2,0,57.6],[0,-350,2.2,32.2,0,57.6],[232,-380,234.2,2.2,0,57.6],[68,-250,1.6,71.6,0,0],[108,-180,41.6,1.6,0,0],[108,-220,41.6,1.6,0,0],[148,-185,1.6,6.6,0,0],[148,-228,1.6,17.6,0,0],[148,-292,1.6,29.6,0,0],[106,-191.5,1.6,13.1,0,0],[264,-192.5,1.6,12.1,0,0],[264,-250.5,1.6,21.1,0,0],[396,-240.5,1.6,31.1,0,0],[269,-270,6.6,1.6,0,0],[312,-270,17.6,1.6,0,0],[374,-270,23.6,1.6,0,0],[264,-217,1.6,15.6,0,0],[285,-270,12.6,1.6,0,0],[340,-270,13.6,1.6,0,0],[316,-295,1.6,26.6,0,0],[264,-295,1.6,26.6,0,0],[396,-295,1.6,26.6,0,0],[101.5,-214,35.1,1.6,0,57.6],[186.5,-214,7.1,1.6,0,57.6],[192,-297,1.6,84.6,0,57.6],[197.5,-214,7.1,1.6,0,57.6],[270.5,-214,11.1,1.6,0,57.6],[196,-250,5.6,1.6,0,57.6],[270,-250,11.6,1.6,0,57.6],[295.5,-214,17.1,1.6,0,57.6],[355.5,-214,6.1,1.6,0,57.6],[360,-297,1.6,84.6,0,57.6],[280,-269.5,1.6,57.1,0,57.6],[280,-369.5,1.6,12.1,0,57.6],[232,-180.6,164.6,0.6,0,57.6],[68.6,-232,0.6,52.6,0,57.6],[395.4,-232,0.6,52.6,0,57.6],[415.8,-242.8,19.2,43.2,0,0],[48.2,-242.8,19.2,43.2,0,0],[167,-93,4.725,3.6,0,-3.6],[167,-93,4.725,3.6,0.262,-3.6],[167,-93,4.725,3.6,0.524,-3.6],[167,-93,4.725,3.6,0.785,-3.6],[167,-93,4.725,3.6,1.047,-3.6],[167,-93,4.725,3.6,1.309,-3.6],[99,-107,8,37.5,0,-3.6],[153,-144.8,44.5,6.2,0,-3.6],[209,-85,6.8,22.5,0,-3.6],[251,-75,5.2,20.4,0,0],[61.6,-76.4,3,3,0,0],[61.6,-76.4,3,3,0.262,0],[61.6,-76.4,3,3,0.524,0],[61.6,-76.4,3,3,0.785,0],[61.6,-76.4,3,3,1.047,0],[61.6,-76.4,3,3,1.309,0],[296.4,-107.2,0.6,0.6,0,0],[296.4,-107.2,0.6,0.6,0.262,0],[296.4,-107.2,0.6,0.6,0.524,0],[296.4,-107.2,0.6,0.6,0.785,0],[296.4,-107.2,0.6,0.6,1.047,0],[296.4,-107.2,0.6,0.6,1.309,0],[296.4,-138.8,0.6,0.6,0,0],[296.4,-138.8,0.6,0.6,0.262,0],[296.4,-138.8,0.6,0.6,0.524,0],[296.4,-138.8,0.6,0.6,0.785,0],[296.4,-138.8,0.6,0.6,1.047,0],[296.4,-138.8,0.6,0.6,1.309,0],[349,-107.2,0.6,0.6,0,0],[349,-107.2,0.6,0.6,0.262,0],[349,-107.2,0.6,0.6,0.524,0],[349,-107.2,0.6,0.6,0.785,0],[349,-107.2,0.6,0.6,1.047,0],[349,-107.2,0.6,0.6,1.309,0],[349,-138.8,0.6,0.6,0,0],[349,-138.8,0.6,0.6,0.262,0],[349,-138.8,0.6,0.6,0.524,0],[349,-138.8,0.6,0.6,0.785,0],[349,-138.8,0.6,0.6,1.047,0],[349,-138.8,0.6,0.6,1.309,0],[299,-98.6,4.5,4.5,0,0],[299,-147.4,4.5,4.5,0,0],[315,-98.6,4.5,4.5,0,0],[315,-147.4,4.5,4.5,0,0],[331,-98.6,4.5,4.5,0,0],[331,-147.4,4.5,4.5,0,0],[345,-98.6,4.5,4.5,0,0],[345,-147.4,4.5,4.5,0,0],[318,-15,33.3,4.2,0,0],[330,-219,19.9,7.7,0,0],[332,-265,33.6,4.5,0,0],[270.6,-216,6.1,24.6,0,0],[383,-261.2,8.2,6.5,0,0],[87.6,-189.4,16,5.5,0,0],[125.4,-189,3.4,6.1,0,0],[109,-256,14.6,7,0,0],[109,-276,4.3,4.3,0,0],[108,-313,34,5,0,0],[410,-14.4,16.2,6,0,0],[450.6,-16.4,11,8.5,0,0],[455.8,-47,6,10,0,0],[428,-130,2.625,2.625,0,0],[428,-130,2.625,2.625,0.262,0],[428,-130,2.625,2.625,0.524,0],[428,-130,2.625,2.625,0.785,0],[428,-130,2.625,2.625,1.047,0],[428,-130,2.625,2.625,1.309,0],[427.6,-162,5.1,5.1,0,0],[427.6,-162,5.1,5.1,0.262,0],[427.6,-162,5.1,5.1,0.524,0],[427.6,-162,5.1,5.1,0.785,0],[427.6,-162,5.1,5.1,1.047,0],[427.6,-162,5.1,5.1,1.309,0],[255,-295,4.7,11.4,0,0],[383,-310,8.5,9,0,0],[275,-301,9,15,0,0],[320,-328,19.125,19.125,0,52.3],[320,-328,19.125,19.125,0.262,52.3],[320,-328,19.125,19.125,0.524,52.3],[320,-328,19.125,19.125,0.785,52.3],[320,-328,19.125,19.125,1.047,52.3],[320,-328,19.125,19.125,1.309,52.3],[299,-370,4.875,4.875,0,61.2],[299,-370,4.875,4.875,0.262,61.2],[299,-370,4.875,4.875,0.524,61.2],[299,-370,4.875,4.875,0.785,61.2],[299,-370,4.875,4.875,1.047,61.2],[299,-370,4.875,4.875,1.309,61.2],[349,-368,4.2,4.2,5.498,61.2],[288.4,-259,4.4,16.4,0,60.6],[302,-289,6,6,0.942,61.2],[305,-306,3,4,2.67,61.2],[213.2,-358.4,14.25,14.25,0,54],[213.2,-358.4,14.25,14.25,0.262,54],[213.2,-358.4,14.25,14.25,0.524,54],[213.2,-358.4,14.25,14.25,0.785,54],[213.2,-358.4,14.25,14.25,1.047,54],[213.2,-358.4,14.25,14.25,1.309,54],[268,-368,10,10,0,54],[199.4,-286,5,16.4,0,54],[201,-322,5.6,3.4,0,54],[272,-317,3.75,3.75,0,54],[272,-317,3.75,3.75,0.262,54],[272,-317,3.75,3.75,0.524,54],[272,-317,3.75,3.75,0.785,54],[272,-317,3.75,3.75,1.047,54],[272,-317,3.75,3.75,1.309,54],[270,-260,2.625,2.625,0,54],[270,-260,2.625,2.625,0.262,54],[270,-260,2.625,2.625,0.524,54],[270,-260,2.625,2.625,0.785,54],[270,-260,2.625,2.625,1.047,54],[270,-260,2.625,2.625,1.309,54],[420,-324,10.5,10.5,0,54],[420,-324,10.5,10.5,0.262,54],[420,-324,10.5,10.5,0.524,54],[420,-324,10.5,10.5,0.785,54],[420,-324,10.5,10.5,1.047,54],[420,-324,10.5,10.5,1.309,54],[401,-302,5.6,15,0,54],[419,-299,5.3,5.3,0,54],[406,-373.2,34,5,0,54],[368,-372.4,1.875,1.875,0,54],[368,-372.4,1.875,1.875,0.262,54],[368,-372.4,1.875,1.875,0.524,54],[368,-372.4,1.875,1.875,0.785,54],[368,-372.4,1.875,1.875,1.047,54],[368,-372.4,1.875,1.875,1.309,54],[204.4,-232,11,16.6,0,54],[273,-232,5.5,13,0,54],[98.6,-239,1.8,1.8,0,54],[98.6,-255,1.8,1.8,0,54],[116,-239,1.8,1.8,0,54],[116,-255,1.8,1.8,0,54],[133.4,-239,1.8,1.8,0,54],[133.4,-255,1.8,1.8,0,54],[80,-248,8.5,17.5,0,54],[110,-222,19,5.5,0,54],[179,-359,5,12.1,0,61.2],[283,-256,2.7,2.7,0,0],[283,-256,2.7,2.7,0.262,0],[283,-256,2.7,2.7,0.524,0],[283,-256,2.7,2.7,0.785,0],[283,-256,2.7,2.7,1.047,0],[283,-256,2.7,2.7,1.309,0],[272,-186,2.55,2.55,0,0],[272,-186,2.55,2.55,0.262,0],[272,-186,2.55,2.55,0.524,0],[272,-186,2.55,2.55,0.785,0],[272,-186,2.55,2.55,1.047,0],[272,-186,2.55,2.55,1.309,0],[8,-9,2.025,2.025,0,0],[8,-9,2.025,2.025,0.262,0],[8,-9,2.025,2.025,0.524,0],[8,-9,2.025,2.025,0.785,0],[8,-9,2.025,2.025,1.047,0],[8,-9,2.025,2.025,1.309,0],[164,-106.4,3.525,3.525,0,-3.6],[164,-106.4,3.525,3.525,0.262,-3.6],[164,-106.4,3.525,3.525,0.524,-3.6],[164,-106.4,3.525,3.525,0.785,-3.6],[164,-106.4,3.525,3.525,1.047,-3.6],[164,-106.4,3.525,3.525,1.309,-3.6],[457.2,-373.2,2.625,2.625,0,54],[457.2,-373.2,2.625,2.625,0.262,54],[457.2,-373.2,2.625,2.625,0.524,54],[457.2,-373.2,2.625,2.625,0.785,54],[457.2,-373.2,2.625,2.625,1.047,54],[457.2,-373.2,2.625,2.625,1.309,54],[6.8,-373.2,2.625,2.625,0,54],[6.8,-373.2,2.625,2.625,0.262,54],[6.8,-373.2,2.625,2.625,0.524,54],[6.8,-373.2,2.625,2.625,0.785,54],[6.8,-373.2,2.625,2.625,1.047,54],[6.8,-373.2,2.625,2.625,1.309,54],[184,-221,4.575,4.575,0,54],[184,-221,4.575,4.575,0.262,54],[184,-221,4.575,4.575,0.524,54],[184,-221,4.575,4.575,0.785,54],[184,-221,4.575,4.575,1.047,54],[184,-221,4.575,4.575,1.309,54],[184,-323,3.9,3.9,0,61.2],[184,-323,3.9,3.9,0.262,61.2],[184,-323,3.9,3.9,0.524,61.2],[184,-323,3.9,3.9,0.785,61.2],[184,-323,3.9,3.9,1.047,61.2],[184,-323,3.9,3.9,1.309,61.2],[184.4,-372,3.525,3.525,0,61.2],[184.4,-372,3.525,3.525,0.262,61.2],[184.4,-372,3.525,3.525,0.524,61.2],[184.4,-372,3.525,3.525,0.785,61.2],[184.4,-372,3.525,3.525,1.047,61.2],[184.4,-372,3.525,3.525,1.309,61.2],[102,-330,3.15,3.15,0,61.2],[102,-330,3.15,3.15,0.262,61.2],[102,-330,3.15,3.15,0.524,61.2],[102,-330,3.15,3.15,0.785,61.2],[102,-330,3.15,3.15,1.047,61.2],[102,-330,3.15,3.15,1.309,61.2],[80,-302,8.5,18.5,0,54],[101,-302,4.275,4.275,0,54],[101,-302,4.275,4.275,0.262,54],[101,-302,4.275,4.275,0.524,54],[101,-302,4.275,4.275,0.785,54],[101,-302,4.275,4.275,1.047,54],[101,-302,4.275,4.275,1.309,54],[81,-335,8.5,9,0,54],[99,-16.3,0.9,0.7,0,0],[99,-39.7,0.9,0.7,0,0],[67,-58.9,13.092,3.4,-1.179,0],[84.6,-43.4,12.678,3.4,-0.111,0],[58,-6,12.649,3.4,0.322,0],[84.2,-11.6,13.055,3.4,0.092,0],[47.3,-94,15.697,3.2,-0.691,0],[81,-71,9,3.2,0,0],[157,-28.5,25.5,3.4,1.571,0],[159,-71,12,3.4,1.571,-3.6],[266,-28.7,26.3,3.2,1.571,0],[266,-82.5,26.5,3.2,1.571,0],[266,-158.5,21.5,3.2,1.571,0],[290,-167,20,3.2,0,0],[326.5,-167,15.5,3.2,0,0],[385.4,-30.2,27.8,3.2,1.571,0],[385.4,-87,28,3.2,1.571,0],[385.4,-143,27,3.2,1.571,0],[319,-197.2,15.622,3.2,1.897,54],[127,-197.2,14.8,3.2,1.571,54],[432,-300.5,13.5,3.2,1.571,54],[365.4,-353,12,3.4,1.571,54],[293,-313.5,11.673,3.2,-0.816,61.2],[436,-161.5,0.2,37.7,0,0],[28,-149,0.2,50.2,0,0],[28,-149,0.2,50.2,0,7],[28,-149,0.2,50.2,0,14],[32,-103,4.2,0.2,0,0],[368.5,-192.5,23.377,0.3,2.296,0],[240.2,-107.6,22.2,0.3,0,0],[240.2,-138.4,22.2,0.3,0,0],[415.8,-286,19.4,0.3,0,54],[48.2,-286,19.4,0.3,0,54]], clearRoad: 1, // both from the plan, like the fifth and sixth numbers of pts: tools/build-roomba-limits.js
        car: car({ label: 'ROOMBA 73', ratios: [3.2, 2.05, 1.4, 1.02], final: 2.45, wheel: 0.31, mass: 2300, idle: 700, red: 5600, cd: 0.4, area: 2.2, tq: [0, 700, 860, 960, 980, 940, 820, 620, 240], trac: 10, rwd: 0, grip: 1.18, sound: 1.4, engine: 'rot', look: { type: 'robovac', col: 0xe96a19 } }),
        radio: RADIO.roomba, rivals: ['MONIQUE', 'GÉRARD', 'SYLVIE'], rivalInks: ['#1f9fb4', '#d0386f', '#5f9e28'],
        th: { small: [], scenery: 'roomba', bevel: 0, gloss: 0.02, shadows: { soft: 1 }, fog: 0xf0dcb8, fogD: [500, 2600], isFar: 1500, sky: [[0, '#7fa8c0'], [0.3, '#b8ccc8'], [0.45, '#f2dcb0'], [0.5, '#f0dcb8'], [1, '#f0dcb8']], stars: 0,
          orb: { dir: [-0.45, 0.6, 0.6], col: '#ffe8b8', shadows: '#ffe0b0', imgSize: 140 }, hemi: [0xfff2e0, 0xd8b48c, 0.88], sun: [0xffd8a0, 0.62], headlights: 0, bloom: 0.02, scan: 0.05, dust: [0.7, 0.62, 0.5],
          chev: 0, withoutCones: 1, nObjects: 0, wallH: 0, withoutRoad: 1, road: ['#bd9250', '#dcb878', '#f3e9d1', '#d0601f'], wall: ['skirtingRoomba'], startLine: [0xe96a19, 0xf3e9d1, '#f3e9d1'],
          hud: { y: '#f3e9d1', c: '#d8a523', r: '#ff3418', backdrop: 'rgba(60,34,22,.9)', edge: { top: 'stripes', round: 1 }, gauge: 'rainbow', split: 0, jp: null, over: [null, 'VILLA 1973'], heading: ['ROOMBA', 'RUSH'] } } },
      // DANTE'S DESCENT: ore carts let loose from an old mine, through a buried gothic city, down to a frozen lake. A road from A to B with two free falls near the end; its layout is made below, under "dante". Scenery: src/maps/dante/.
      { id: 'dante', label: "DANTE'S DESCENT", W: 9, camH: 3.4, laps: 1, dial: [100, 275], grip: 21, sc: 1, tun: null, hotList: [516, 618], sect: [162, 430], amb: [], lookAhead: 1, fallCam: 1, softLand: 1,
        car: car({ label: 'ORE CART No. 9', ratios: [2.9, 1.85, 1.35, 1, 0.76, 0.6], final: 3.7, wheel: 0.31, mass: 1200, idle: 800, red: 6000, cd: 0.42, area: 2, tq: [0, 330, 430, 480, 490, 470, 420, 320, 140], trac: 13, rwd: 0, grip: 1.1, lock: 1.2, sound: 0.8, engine: 'rot', look: { type: 'steamloco', team: 'cartDante', col: 0x8a5a3c } }),
        radio: RADIO.dante, rivals: ['CARLO', 'BICE', 'GUIDO'],
        th: { small: [], scenery: 'dante', bevel: 1, gloss: 0.03, fog: 0x1c1815, fogD: [120, 800], isFar: 900, sky: [[0, '#0b0a0c'], [0.5, '#14110f'], [1, '#14110f']], stars: 0,
          orb: { dir: [0, 1, 0.1], col: '#14110f', shadows: '#14110f', imgSize: 1 }, hemi: [0xc8ccd8, 0x8a8078, 0.5], sun: [0xffffff, 0], headlights: 1, bloom: 0.1, scan: 0.05, dust: [0.5, 0.45, 0.4],
          chev: 0, withoutCones: 1, nObjects: 0, wallH: 0, guardM: 0, withoutRoad: 1, road: ['#6e675c', '#7a7266', '#e6dcc4', '#e6dcc4', '#6e675c', '#6e675c', false], intoWall: ['#c7b9a2', '#847965', '#51483d', '#3a332b'], startLine: [0x51483d, 0x8a6240, '#e8dcc0', 'startMineDante'],
          hud: { y: '#f0e4c8', c: '#d89a50', r: '#e8482e', backdrop: 'rgba(24,18,16,.92)', edge: { frame: '#8a5a34', bolt: '#c8a070' }, gauge: 'circles', split: 0, jp: null, over: [null, 'IX CERCLES'], heading: ["DANTE'S", 'DESCENT'] } } },
      // BLACK SMOKE: steamrollers let loose in the industrial London of 1895, one closed lap that borrows the streets of a city drawn before it (LONDON, above): boulevards, circuses, lanes, quays. Scenery: src/maps/london/.
      // the last two numbers of a point are the fronts of the houses: the pavement can be driven on. segs: the six sectors, in metres
      { id: 'london', label: 'BLACK SMOKE', W: 8, laps: 2, camH: 3.6, dial: [100, 261], grip: 21, prow: 0.35, sc: 1, tun: null, hotList: [LONDON.idx(LONDON.leg(15)), LONDON.idx(LONDON.leg(17))], sect: [LONDON.idx(LONDON.leg(7)), LONDON.idx(LONDON.leg(15))], amb: [], lookAhead: 1, surf: { backdrop: 'cobbles', zones: [] },
        segs: [[0, 'S01 SMITHFIELD MARKET'], [LONDON.leg(7), 'S02 RAILWAY VIADUCT'], [LONDON.leg(10), 'S03 THE GASWORKS'], [LONDON.leg(13), 'S04 LONDON DOCKS'], [LONDON.leg(15), 'S05 THAMES WATERFRONT'], [LONDON.leg(17), 'S06 THE EAST END']],
        pts: LONDON.pts, obst: LONDON.obst, place: LONDON.place, streets: LONDON.streets, circus: LONDON.circus, barrage: LONDON.barrage, legs: LONDON.legs,
        car: car({ label: 'STEAMROLLER GT', ratios: [3.2, 2.05, 1.4, 0.92], final: 2.45, wheel: 0.31, mass: 2100, idle: 700, red: 5200, cd: 0.65, area: 2.8, tq: [0, 966, 1187, 1325, 1352, 1297, 1132, 856, 331], trac: 12, rwd: 0, grip: 1, lock: 1.1, sound: 0.8, engine: 'steam', chuff: 0.35, look: { type: 'steamloco', team: 'london', col: 0x2c5a3e } }),
        radio: RADIO.london, rivals: ['ALFRED', 'MAUD', 'SIDNEY'],
        th: { small: [], scenery: 'london', bevel: 1, gloss: 0.06, shadows: { soft: 1 }, fog: 0xb09a78, fogD: [130, 1250], isFar: 3000, sky: [[0, '#4a4c4e'], [0.2, '#66635c'], [0.36, '#8a7c66'], [0.45, '#b8986a'], [0.5, '#b09a78'], [1, '#b09a78']], stars: 0,
          orb: { dir: [-0.6, 0.4, 0.5], col: '#ffd9a0', shadows: '#ffd9a0', imgSize: 170 }, hemi: [0xb4b4b0, 0x8c7a60, 0.95], sun: [0xffd49a, 0.85], headlights: 0, bloom: 0.05, scan: 0.05, dust: [0.5, 0.46, 0.4],
          chev: 0, withoutCones: 1, nObjects: 0, wallH: 0, roadTex: 'chausseeLondon', road: ['#55534f', '#7d7a72', '#4b4c4b', '#4b4c4b', '#4b4c4b', '#4b4c4b', false], intoWall: ['#d8d0bc', '#8f8778', '#625b50', '#423d36'], startLine: [0x2b3230, 0xe1d9c6, '#e1d9c6'],
          hud: { y: '#f0e2c0', c: '#c89a58', r: '#e0482e', backdrop: 'rgba(30,31,30,.9)', edge: { top: 'spikes' }, gauge: 'chimneys', lit: '#e88a38', split: 0, jp: null, over: [null, 'LONDRES · 1895'], heading: ['BLACK', 'SMOKE'] } } }
    );
    // steam: what stands on the road, [what, metres from the line, offset from the axis, turn in radians]. The left track stays clear, the trains of the traffic run on it. LONG: half-width and half-length of each; from here, the solid boxes and the list the scenery draws (M.things, same order)
    { const M = G.MAPS.find(m => m.id === 'steam'), P = M.pts, n = P.length, LEN = 5118.17, LONG = { engine: [1.2, 3], coach: [1.3, 4.6], van: [1.1, 3], coal: [1, 2.5], cart: [0.75, 1.4], chests: [0.5, 1.2], boiler: [1, 2.5] };
      const train = (m, d, ...w) => w.map(k => { const l = LONG[k][1], at = m + l; m += 2 * l + 0.7; return [k, at, d]; });
      // never both sides at once: what stands leaves either the middle of the road or its right side free, turn and turn about
      M.things = [...train(262, 5.5, 'coach', 'coach', 'van', 'engine'), ...train(1140, 5.5, 'coal', 'coal', 'engine'), ...train(2262, 5.5, 'van', 'van', 'van', 'engine'), ...train(3345, 5.5, 'coal', 'coal', 'coal', 'engine'), ...train(4712, 0, 'engine', 'coal'),
        ['chests', 640, 8.6, 0.4], ['cart', 4090, 9, 0.3], ['cart', 4352, 8, 0.5], ['chests', 4360, 5.6, 0.2], ['boiler', 4790, 7, 0.2]];
      const cr = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
      M.obst = M.things.map(([k, m, d, a = 0]) => { const u = m / LEN * n, i = Math.floor(u), q = [-1, 0, 1, 2].map(j => P[(i + j + n) % n]), at = t => [0, 1, 2].map(c => cr(q[0][c], q[1][c], q[2][c], q[3][c], t)), [x, z, y] = at(u - i), [x2, z2] = at(u - i + 0.02), l = Math.hypot(x2 - x, z2 - z), tx = (x2 - x) / l, tz = (z2 - z) / l;
        return [x - tz * d, z + tx * d, ...LONG[k], Math.atan2(tx, tz) + a, y]; }); }
    // dante: AXIS is the axis of the plan, [x, z, altitude] every 20 m, the free falls left out; every other length below that says "plan" is in its metres. Point k of the map is the plan metre STEP k. K stretches the plan in the three directions.
    // Its bends were too gentle for the speed: SHARP pushes each point away from the mean of its neighbours, and BENDS adds swerves, [middle on the plan, length on the plan, metres to the side, right > 0].
    // WIDE: [plan metre, distance from the axis to the wall on the left, on the right], straight from one line to the next, then uneven like rock (see wave). One long cave with a few necks: it opens and closes slowly, never on both sides at once, and the car goes wall to wall, round what stands there (THINGS). The half-width of the path of the rivals follows from it.
    // FALLS: [plan metre of the lip, drop just past it, length of the pit, of its exit, altitudes below the lip every STEP plan metres]. The ground goes on under the flight, no road is drawn there: a slow car lands early and hard, a fast one far down the landing slope.
    { const M = G.MAPS.find(m => m.id === 'dante'), K = 1.7, STEP = 10, r = v => Math.round(v * 100) / 100, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), LAST = 6480, OUT = 12, LEAD = 8;
      const FALLS = [[5400, 20, 250, 230, [0.3, 0.9, 2.9, 6.7, 12.2, 19.2, 26.9, 34.7, 42.5, 50.2, 57.7, 64.9, 71.8, 78.1, 83.8, 89.5, 94.8, 99.4, 103.1, 106, 108.1, 109.5]], [5960, 9, 190, 175, [0.4, 2.1, 5.6, 10.8, 16.8, 22.8, 28.9, 34.8, 40.6, 46.1, 51.1, 55.9, 60.3, 63.9, 66.7, 68.6]]];
      const SHARP = 0.9, BENDS = [[235, 110, 34], [485, 130, -30], [725, 120, 32], [930, 110, -32], [1215, 130, 34], [1455, 120, -26], [1760, 110, 34], [1930, 120, -32], [2130, 110, 34], [2370, 120, -34], [2720, 110, 34], [2940, 130, 30], [3475, 120, 28], [3745, 110, -32], [4200, 110, 34], [4900, 120, 34], [5215, 90, 24]];
      const WIDE = [[-80, 13, 13], [70, 13, 13], [140, 27, 34], [215, 36, 26], [290, 27, 31], [360, 20, 19], [430, 32, 24], [510, 24, 37], [590, 32, 32], [650, 25, 28], [740, 29, 25], [825, 25, 29], [900, 23, 33], [1000, 26, 30], [1075, 34, 29], [1160, 23, 29], [1260, 29, 22], [1345, 29, 28], [1435, 13, 14], [1490, 14, 12], [1570, 27, 36], [1640, 32, 26], [1690, 20, 21], [1765, 37, 42], [1850, 33, 28], [1930, 22, 20], [2010, 25, 32], [2100, 42, 33], [2210, 33, 42],
        [2300, 23, 31], [2420, 26, 35], [2540, 20, 19], [2600, 21, 19], [2690, 34, 28], [2800, 28, 35], [2870, 27, 26], [3030, 26, 28], [3130, 42, 34], [3250, 36, 45], [3340, 31, 28], [3430, 15, 13], [3530, 13, 15], [3620, 32, 26], [3710, 28, 34], [3800, 34, 29], [3870, 31, 33], [3960, 34, 31], [4060, 33, 35], [4160, 36, 40], [4280, 42, 33], [4380, 30, 36], [4470, 16, 14], [4570, 14, 16], [4660, 36, 28], [4750, 30, 39], [4850, 26, 27], [5000, 27, 26], [5090, 33, 28], [5200, 29, 34], [5300, 32, 28], [5380, 27, 27], [5530, 27, 27], [5620, 40, 36], [5760, 34, 45], [5860, 43, 32], [5940, 26, 26], [6050, 26, 26], [6110, 46, 46], [6400, 46, 46]];
      const wave = (m, sd) => clamp(Math.min(m - 100, Math.min(Math.abs(m - 5465), Math.abs(m - 6005)) - 90, 6080 - m) / 60, 0, 1) * (0.12 * Math.sin(m / 13 + sd * 2) + 0.07 * Math.sin(m / 5.3 + sd * 4));
      const AXIS = [[0,0,0],[20,-0.6,-1],[39.9,-2.1,-1.9],[59.9,-3.9,-2.9],[79.8,-5.3,-3.9],[99.8,-5.8,-4.9],[119.8,-4.7,-5.8],[139.5,-1.4,-6.8],[158.6,4.4,-7.8],[176.9,12.4,-8.8],[194.5,22,-9.8],[211.3,32.8,-10.8],[227.5,44.5,-11.8],[243.4,56.7,-12.8],[259,69.2,-13.8],[273.8,82.6,-14.8],[287.2,97.4,-15.8],[299.7,113,-16.8],[311.9,128.9,-17.8],[324.5,144.4,-18.8],[338,159.1,-19.8],[353.2,172.2,-20.8],[370.1,182.7,-21.8],[388.7,190,-22.8],[408.2,194.6,-23.8],[428,197.5,-24.9],[447.9,199.8,-25.9],[467.8,200.6,-26.9],[487.7,198.9,-27.9],[507.6,196.5,-29],[527.5,195.1,-30],[547.4,196.5,-31],[566.4,202.6,-32],[584.3,211.6,-33.1],[601,222.6,-34.1],[616.4,235.3,-35.1],[630.2,249.8,-36.1],[642.1,265.9,-37.2],[651.6,283.4,-38.2],[657.3,302.6,-39.3],[659.4,322.4,-40.3],[659,342.4,-41.4],[657.4,362.4,-42.4],[655.7,382.3,-43.5],[654.9,402.3,-44.5],[656.1,422.2,-45.6],[660.5,441.7,-46.7],[667.6,460.4,-47.7],[676,478.5,-48.8],[685.8,496,-49.9],[696.4,512.9,-51],[707.9,529.3,-52.1],[720,545.3,-53.2],[732.5,560.9,-54.3],[745.2,576.3,-55.5],[757.9,591.7,-56.6],[771,606.9,-57.7],[784.6,621.5,-58.9],[799.3,635.1,-60],[815.3,647.1,-61.2],[832.7,656.9,-62.4],[851.4,663.9,-63.6],[870.7,668.9,-64.8],[890.5,672,-66],[910.4,673.3,-67.2],[930.4,673,-68.4],[950.4,671.2,-69.6],[970.1,667.9,-70.8],[989.5,663.2,-72],[1008.5,657,-73.2],[1026.8,649,-74.5],[1044.3,639.3,-75.7],[1060.9,628.1,-76.9],[1076.4,615.5,-78.2],[1091,601.8,-79.4],[1104.4,587,-80.7],[1116.3,570.9,-81.9],[1125.7,553.3,-83.2],[1132.9,534.6,-84.4],[1138.9,515.6,-85.7],[1144.7,496.4,-86.9],[1150.9,477.4,-88.2],[1156.2,458.1,-89.4],[1160.1,438.5,-90.7],[1163.6,418.8,-92],[1167.7,399.2,-93.2],[1173.4,380.1,-94.5],[1181.8,361.9,-95.8],[1193.6,345.8,-97.1],[1207.9,332,-98.3],[1224.1,320.2,-99.6],[1241.5,310.3,-100.9],[1259.7,302.2,-102.2],[1278.6,295.6,-103.5],[1297.9,290.5,-104.8],[1317.8,288.2,-106.1],[1337.7,290.1,-107.4],[1357.2,294.3,-108.7],[1376.6,299.3,-110],[1396.1,303.8,-111.4],[1415.9,306.3,-112.7],[1435.8,304.9,-114],[1454.3,297.7,-115.3],[1470.8,286.4,-116.7],[1485.2,272.6,-118],[1497.5,256.8,-119.3],[1507.9,239.7,-120.7],[1516.6,221.7,-122],[1523.6,203,-123.4],[1529.1,183.8,-124.7],[1531.6,164,-126.1],[1529.3,144.2,-127.5],[1524.1,124.9,-128.9],[1517.9,105.9,-130.3],[1512,86.7,-131.7],[1508.2,67.1,-133.2],[1508.4,47.2,-134.6],[1513.9,28,-136.1],[1522.1,9.8,-137.6],[1532.4,-7.4,-139.1],[1544.5,-23.3,-140.5],[1558.1,-38,-142],[1573,-51.3,-143.5],[1589,-63.2,-145],[1606.2,-73.4,-146.4],[1624.5,-81.5,-147.9],[1643.6,-87.4,-149.4],[1663.2,-91.1,-150.8],[1683.2,-92.8,-152.2],[1703.2,-92.2,-153.6],[1722.9,-89.4,-155],[1741.7,-82.7,-156.4],[1758.9,-72.5,-157.8],[1775,-60.6,-159.1],[1790.7,-48.2,-160.4],[1806.7,-36.3,-161.7],[1823.9,-26.1,-162.9],[1842.7,-19.3,-164.2],[1862.1,-14.5,-165.4],[1881.8,-11,-166.5],[1901.7,-9.4,-167.7],[1921.7,-10.5,-168.8],[1940.9,-15.6,-169.9],[1958.4,-25.3,-171],[1973.6,-38.2,-172.1],[1986.7,-53.3,-173.1],[1997.7,-70,-174.2],[2006.6,-88,-175.2],[2013.4,-106.7,-176.2],[2018.1,-126.2,-177.2],[2020.5,-146,-178.2],[2020.7,-166,-179.1],[2018.9,-185.9,-180.1],[2015.3,-205.6,-181.1],[2010.1,-224.9,-182],[2003.2,-243.6,-183],[1994.7,-261.7,-183.9],[1984.6,-279,-184.8],[1973,-295.3,-185.8],[1959.7,-310.3,-186.7],[1944.7,-323.4,-187.7],[1928,-334.3,-188.6],[1910.1,-343.3,-189.5],[1891.4,-350.5,-190.5],[1872.3,-356.3,-191.4],[1852.8,-360.9,-192.4],[1833.2,-364.8,-193.4],[1813.5,-368,-194.3],[1793.7,-370.7,-195.3],[1773.7,-370.7,-196.3],[1753.8,-368.3,-197.3],[1734.2,-364.7,-198.3],[1714.5,-361,-199.4],[1694.7,-358.4,-200.4],[1674.7,-358,-201.5],[1655,-361.2,-202.6],[1636,-367.4,-203.7],[1617.9,-375.8,-204.8],[1600.5,-385.7,-206],[1583.6,-396.4,-207.1],[1566.9,-407.4,-208.3],[1550.1,-418.3,-209.5],[1532.9,-428.4,-210.8],[1515.5,-438.3,-212.1],[1498.5,-448.8,-213.4],[1481.7,-459.7,-214.8],[1465,-470.7,-216.2],[1448,-481.2,-217.6],[1430.6,-491,-219.1],[1412.5,-499.6,-220.6],[1393.7,-506.5,-222.2],[1374.3,-511.2,-223.7],[1354.6,-514.6,-225.3],[1334.7,-516.8,-226.9],[1314.7,-517.5,-228.6],[1294.8,-516,-230.2],[1275.3,-511.8,-231.9],[1256.8,-504.2,-233.6],[1241,-492.1,-235.2],[1230.5,-475.2,-236.9],[1223.6,-456.4,-238.6],[1218,-437.2,-240.3],[1211.2,-418.4,-242],[1201.1,-401.3,-243.7],[1187.8,-386.3,-245.4],[1173.9,-371.9,-247.1],[1159,-358.6,-248.7],[1142.9,-346.7,-250.3],[1125.4,-337.2,-252],[1106.4,-331.1,-253.6],[1086.5,-329.6,-255.2],[1066.9,-333.2,-256.7],[1048.2,-340.3,-258.2],[1030.3,-349.3,-259.7],[1012.7,-358.8,-261.2],[994.9,-367.8,-262.6],[976.4,-375.4,-264],[957.4,-381.9,-265.4],[938.4,-388,-266.8],[919.4,-394.3,-268.1],[900.8,-401.6,-269.4],[882.9,-410.6,-270.8],[866.5,-422,-272.1],[852.7,-436.3,-273.4],[842.4,-453.4,-274.7],[835.9,-472.3,-275.9],[832.8,-492,-277.2],[833.1,-512,-278.4],[837,-531.6,-279.7],[845.5,-549.6,-280.9],[859.9,-563.3,-282.2],[877.1,-573.5,-283.4],[895.2,-582.1,-284.6],[913.2,-590.7,-285.8],[930.4,-601,-287],[944.3,-615.2,-288.2],[950.5,-633.9,-289.4],[949.3,-653.8,-290.6],[942.9,-672.7,-291.8],[932.9,-690,-293],[920.5,-705.7,-294.2],[906.4,-719.9,-295.4],[890.9,-732.5,-296.6],[874.2,-743.5,-297.8],[856.5,-752.8,-299],[838,-760.4,-300.2],[818.9,-766.1,-301.4],[799.2,-769.7,-302.6],[779.3,-771,-303.8],[759.3,-769.4,-305],[740,-764.4,-306.3],[722.2,-755.3,-307.5],[707.7,-741.6,-308.7],[696.8,-724.9,-310],[688.5,-706.8,-311.2],[681.8,-687.9,-312.5],[675.9,-668.8,-313.7],[669.9,-649.7,-315],[664.4,-630.5,-316.3],[660.1,-611,-317.7],[657,-591.2,-319.1],[654.7,-571.4,-320.5],[652.9,-551.4,-321.9],[651.5,-531.5,-323.3],[650.1,-511.5,-324.7],[649.1,-491.6,-326],[648.8,-471.6,-327.4],[649.1,-451.6,-328.6],[649.5,-431.6,-329.8],[649.9,-411.6,-331],[650,-391.6,-332],[650,-371.6,-335.6],[650,-351.6,-344.3],[650,-331.6,-357.9],[650,-311.6,-368.8],[650,-291.6,-371.8],[650,-271.6,-373.3],[650.6,-251.6,-374.7],[652.2,-231.6,-375.9],[653.9,-211.7,-377.1],[655.1,-191.8,-378.1],[655,-171.8,-379],[652.8,-151.9,-379.8],[647.8,-132.6,-380.5],[641.1,-113.7,-381.2],[632.7,-95.6,-381.8],[621.8,-78.9,-382.4],[607.5,-64.9,-383],[589.8,-55.8,-383.5],[570,-53.5,-384],[550.1,-55.4,-384.5],[530.4,-58.3,-385.1],[510.4,-60,-385.6],[490.4,-60,-386.2],[470.4,-60,-386.9],[450.4,-60,-387.6],[430.4,-60,-388.3],[410.4,-60,-389.2],[390.4,-60,-390.1],[370.4,-60,-393.5],[350.4,-60,-401.9],[330.4,-60,-406.7],[310.4,-60,-408],[290.4,-60,-408.9],[270.4,-60,-409.7],[250.4,-60,-410.3],[230.4,-60,-410.8],[210.4,-60,-411.1],[190.4,-60,-411.3],[170.4,-60,-411.3]];
      // THINGS: what stands in the halls, solid, to pass on the left or on the right: [plan metre, side, half-width, half-length, height, name]; side -1 or 1 against the wall on the left or on the right, any other number metres from the axis (never 0: the reference line would change sides halfway along)
      const THINGS = [[118, 6, 2.5, 2.5, 13, 'ETAI'], [142, -1, 8, 8, 14, 'TERRIL'], [194, -2.5, 3, 6, 9, 'TREUIL'], [245, -1, 8, 9, 12, 'BARAQUE'], [262, 1, 9, 9, 12, 'BARAQUE'], [283, -5, 2.5, 2.5, 13, 'ETAI'],
        [424, -4, 2.5, 2.5, 13, 'ETAI'], [470, 1, 8, 10, 26, 'ROCHER'], [496, -4, 3, 6, 9, 'TREUIL'], [520, 1, 12, 8, 14, 'TERRIL'], [575, -1, 11, 8, 22, 'ROCHER'], [600, 5, 2.5, 2.5, 24, 'COLONNE'],
        [846, 1, 8, 8, 20, 'ROCHER'], [872, 6, 4.5, 4.5, 24, 'AMANTS'], [898, 1, 9, 8, 20, 'ROCHER'], [950, 1, 11, 9, 22, 'ROCHER'], [975, -3, 2.5, 2.5, 24, 'COLONNE'],
        [1030, 1, 9, 8, 15, 'CUVE'], [1070, -2.5, 3, 5, 14, 'ILOT ROCHEUX'], [1120, -1, 9, 8, 15, 'CUVE'], [1150, 5, 3, 3, 22, 'CHAMPIGNON'], [1182, 1, 8, 8, 15, 'CUVE'], [1215, 2, 3, 4, 20, 'STALAGMITE'], [1280, -5, 3, 3, 21, 'CHAMPIGNON'], [1305, 1, 11, 8, 15, 'CUVE'], [1362, 1, 5, 6, 16, 'VANNE'], [1382, -1, 7, 8, 18, 'ROCHER'],
        [1590, -2.5, 3, 6, 12, 'MACHINE DES EAUX'], [1605, -1, 6, 8, 18, 'ROCHER'], [1632, 1, 9, 8, 15, 'CUVE'],
        [1740, 5, 5, 9, 24, 'TRESOR'], [1800, -1, 8, 12, 34, 'PALAIS'], // the city of gold stays open: one palace at a time, and the hoard in the middle
        [1962, -3, 2.5, 2.5, 24, 'OBELISQUE'],
        [2075, -1, 13, 11, 34, 'PALAIS'], [2112, -5, 4, 9, 26, 'COMPTOIR'], [2212, 1, 9, 10, 30, 'PALAIS'],
        [2262, -1, 7, 9, 18, 'ENTREPOT'], [2292, 4, 2.5, 2.5, 23, 'EPEE'], [2330, -1, 5, 10, 18, 'ENTREPOT'], [2362, -5, 4, 7, 14, 'EPAVE'], [2425, 1, 11, 9, 24, 'TOUR'], [2462, -4, 4, 7, 14, 'EPAVE'],
        [2646, 5, 4.5, 4.5, 23, 'GRUE'], [2672, -1, 11, 10, 18, 'ENTREPOT'], [2745, 1, 12, 10, 18, 'ENTREPOT'], [2790, 5, 4, 7, 14, 'EPAVE'], [2816, 1, 9, 10, 26, 'TOUR'],
        [2940, 2, 2.5, 2.5, 46, 'PILE DE LA NEF'],
        [3086, -1, 6, 12, 18, 'MAUSOLEE'], [3108, 1, 5, 12, 18, 'MAUSOLEE'], [3148, 11, 4, 8, 9, 'TOMBEAU'], [3195, 1, 7, 12, 18, 'MAUSOLEE'], [3245, -1, 7, 12, 18, 'MAUSOLEE'], [3305, 6, 5, 8, 9, 'TOMBEAU'], [3334, -1, 5, 11, 18, 'MAUSOLEE'],
        [3576, 1, 8, 9, 20, 'BASALTE'], [3628, 2.5, 3, 5, 16, 'AUTEL'], [3652, -1, 9, 9, 22, 'BASALTE'], [3702, 1, 11, 10, 22, 'BASALTE'], [3755, -3.5, 3, 4, 20, 'STALAGMITE'], [3782, 1, 11, 10, 22, 'BASALTE'],
        [3899, -5.5, 2.5, 2.5, 24, 'OBELISQUE'], [4020, -4, 2.5, 2.5, 24, 'OBELISQUE'],
        [4094, -1, 10, 10, 22, 'BASALTE'], [4142, 1, 13, 10, 22, 'BASALTE'], [4166, -6, 3, 3, 28, 'ARBRE PETRIFIE'], [4190, 1, 10, 10, 24, 'BASALTE'], [4214, -1, 13, 13, 22, 'CRANE'], [4278, -1, 13, 10, 24, 'BASALTE'], [4304, 1, 12, 10, 24, 'BASALTE'], [4345, 5.5, 4, 6, 30, 'ARBRE PETRIFIE'], [4372, -1, 6, 10, 22, 'BASALTE'],
        [4628, 1, 8, 9, 30, 'TOUR'], [4652, -4, 3, 6, 14, 'STELE'], [4676, 1, 12, 10, 34, 'TOUR'], [4735, 1, 11, 10, 40, 'TOUR'],
        [4820, 3, 2.5, 2.5, 40, 'PILE'], [4895, 3, 2.5, 2.5, 40, 'PILE'], [4985, 3, 2.5, 2.5, 40, 'PILE'],
        [5040, 1, 10, 10, 34, 'TOUR'], [5118, 1, 11, 10, 38, 'TOUR'], [5144, -4, 3, 3, 24, 'OBELISQUE'], [5226, -4, 3, 3, 44, 'COLONNE DE GLACE'],
        [5600, 1, 11, 10, 22, 'SERAC'], [5656, -1, 14, 11, 24, 'SERAC'], [5732, -1, 11, 11, 26, 'SERAC'], [5780, -1, 12, 11, 26, 'SERAC'], [5806, 1, 14, 12, 26, 'SERAC'], [5872, -1, 12, 11, 24, 'SERAC']]; // nothing on the lake: the figure in the ice is all there is to see
      while (AXIS.length <= LAST / 20) { const [x, z, y] = AXIS[AXIS.length - 1]; AXIS.push([x - 20, z, y]); } // the last straight, flat over the lake, up to the figure in the ice
      const read = (L, m) => { let q = 1; while (q < L.length - 1 && L[q][0] < m) q++; const a = L[q - 1], b = L[q], f = clamp((m - a[0]) / (b[0] - a[0]), 0, 1); return a.map((v, e) => v + (b[e] - v) * f); };
      const n = LAST / STEP + 1, axis = Array.from({ length: n }, (_, i) => { const j = i >> 1, p = e => AXIS[clamp(j + e, 0, AXIS.length - 1)]; return i % 2 ? [0, 1, 2].map(c => (9 * (p(0)[c] + p(1)[c]) - p(-1)[c] - p(2)[c]) / 16) : p(0); });
      const line = axis.map((p, i) => { const m = i * STEP, g = SHARP * clamp((m - 90) / 60, 0, 1) * clamp((5150 - m) / 60, 0, 1), q = Math.min(8, i, n - 1 - i); let x = 0, z = 0; for (let j = -q; j <= q; j++) { x += axis[i + j][0]; z += axis[i + j][1]; } return [(p[0] + g * (p[0] - x / (2 * q + 1))) * K, (p[1] + g * (p[1] - z / (2 * q + 1))) * K]; });
      const flat = line.map((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); let d = 0; for (const [c, len, off] of BENDS) { const t = (i * STEP - c) / len + 0.5; if (t > 0 && t < 1) d += off * Math.sin(Math.PI * t) ** 2; } return [p[0] - (b[1] - a[1]) / l * d, p[1] + (b[0] - a[0]) / l * d]; });
      let y = 0; M.pts = flat.map(([x, z], i) => { const m = i * STEP, f = FALLS.find(([p, , , , D]) => m > p && m <= p + D.length * STEP), e = f && (m - f[0]) / STEP - 1; if (i) y -= f ? f[4][e] - (f[4][e - 1] || 0) : (axis[i - 1][2] - axis[i][2]) * K; return [x, z, y]; });
      const [ex, ez, ey] = M.pts[n - 1]; for (let k = 1; k <= OUT; k++) M.pts.push([ex - STEP * K * k, ez, ey]); for (let k = -LEAD; k < 0; k++) M.pts.push([STEP * K * k, 0, -k * 0.3]);
      // the walls: on the inside of a bend they stay closer than its centre
      M.pts.forEach((p, i) => { const at = i < n + OUT ? i * STEP : -40, [, a, b] = read(WIDE, at).map((v, c) => c && v * (1 + clamp((v - 15) / 8, 0, 1) * wave(at, c))), w = Math.min(a, b, 9 + 0.2 * Math.min(a, b)), m = M.pts.length, [q, s] = [M.pts[(i - 1 + m) % m], M.pts[(i + 1) % m]], u = [p[0] - q[0], p[1] - q[1]], v = [s[0] - p[0], s[1] - p[1]], k = 2 * (u[0] * v[1] - u[1] * v[0]) / (Math.hypot(...u) * Math.hypot(...v) * Math.hypot(s[0] - q[0], s[1] - q[1])), inside = Math.max(w, 0.7 / Math.max(1e-6, Math.abs(k))); p.push(w, k < 0 ? Math.min(a, inside) : a, k > 0 ? Math.min(b, inside) : b); });
      for (const c of [4, 5]) { const e = M.pts.map(p => p[c]); M.pts.forEach((p, i) => { const q = [-2, -1, 0, 1, 2].map(j => e[(i + j + e.length) % e.length]); p[c] = Math.max(p[3], Math.min(e[i], (q[0] + q[1] + q[2] + q[3] + q[4]) / 5)); }); }
      M.pts = M.pts.map(p => p.map(r)); M.sprint = [n - 1, n - 1 + OUT]; M.step = STEP; M.scale = K; M.zones = [0, 522, 1072, 1617, 2184, 2737, 3643, 4305, 5140]; M.jumps = FALLS.map(([p, drop, len, exit]) => [p / STEP, 0, 0, len, drop, exit]);
      M.prow = 0.35; M.things = THINGS; M.obst = THINGS.map(([m, at, hx, hz]) => { const i = Math.floor(m / STEP), f = m / STEP - i, [p, q] = [M.pts[i], M.pts[i + 1]], u = [0, 1, 2, 3, 4, 5].map(c => p[c] + (q[c] - p[c]) * f), dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz), d = Math.abs(at) === 1 ? at * (u[at < 0 ? 4 : 5] - hx) : at; return [r(u[0] - dz / l * d), r(u[1] + dx / l * d), hx, hz, r(Math.atan2(dx, dz)), r(u[2])]; }); }
    G.MAP_DEF = [...G.DRAFTS, ...G.MAPS].find(m => m.id === id) || G.MAP_DEF; // MAPS again: the last ones have just joined it
  }
  // The Grand Prix cups, which are also how the menus sort the maps: every map in exactly one cup, in the order of its races. label, sub: shown in the menus
  G.CUPS = [['neon', 'COUPE NÉON', ['ville', 'touge', 'canal', 'paris', 'wangan']], ['soleil', 'COUPE SOLEIL', ['plage', 'egee', 'mekong', 'chapada', 'volcan']],
    ['terrain', 'COUPE TOUT-TERRAIN', ['terre', 'stade', 'barrage', 'piliers', 'givre']], ['histoire', 'COUPE HISTOIRE', ['rome', 'perse', 'steam', 'london', 'berlin']],
    ['impossible', 'COUPE MYSTÈRE', ['roomba', 'area51', 'autoroute', 'lune', 'dante']],
    ['demesure', 'COUPE DÉMESURE', ['extravaganza', 'orbital', 'extinction', 'whiteout', 'speedland'].filter(i => G.DRAFTS.some(m => m.id === i))]] // its maps are still drafts: each one shows as soon as it exists
    .map(([id, label, ids]) => ({ id, label, maps: ids.map(i => [...G.MAPS, ...G.DRAFTS].find(m => m.id === i)) }));
  const q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;
  if (q && id === 'attempt') {
    const T = G.MAPS.find(m => m.id === 'touge'), V = G.MAPS.find(m => m.id === q.get('car')) || T, gr = +q.get('grip') || 1, ground = q.get('ground') || 'sec';
    G.MAP_DEF = { ...T, id: 'attempt', label: "PISTE D'ESSAI", W: 9, jumps: undefined, hotList: [3, 8], amb: [], sect: [10, 25], med: undefined,
      surf: ground === 'sec' ? undefined : { backdrop: ground, zones: [] }, car: { ...V.car, grip: gr },
      pts: [[0, 0, 0], [200, 0, 0], [400, 0, 0], [480, 15, 0], [540, 60, 0], [575, 130, 0], [580, 220, 0], [580, 320, 0], [570, 355, 0], [540, 370, 0], [490, 372, 0], [400, 372, 0],
        [360, 372, 0], [340, 380, 0], [333, 395, 0], [340, 410, 0], [360, 418, 0], [420, 418, 0], [470, 418, 0], [495, 430, 0], [505, 455, 0], [505, 500, 0], [505, 520, 0], [490, 545, 0], [490, 575, 0], [505, 600, 0],
        [505, 680, 0], [490, 740, 0], [440, 775, 0], [370, 785, 0], [300, 780, 0], [250, 805, 0], [200, 805, 0], [150, 780, 0], [100, 780, 0], [50, 805, 0], [-50, 805, 0], [-110, 790, 0], [-140, 740, 0], [-140, 600, 0],
        [-140, 400, 0], [-140, 150, 0], [-130, 60, 0], [-90, 15, 0], [-40, 0, 0]],
      th: { ...T.th, hud: { ...T.th.hud, over: [null, 'ESSAI · GRIP ' + gr + ' · ' + ground.toUpperCase()], heading: ['PISTE', "D'ESSAI"] } } };
  }
})(typeof window !== 'undefined' ? window : globalThis);
