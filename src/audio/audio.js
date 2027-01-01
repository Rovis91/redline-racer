// Redline Racer — audio: the music is played from MP3s (schedFile) recorded from written scores, whose synthesiser is here too (sched, for the music editor and tools/render-music.js); the engines and the places are synthesised, the blows, the tyres, the nitro and the crowds are recordings. Each map's stations: RADIO in maps.js.
// Interface (window.SOUND): init() on the first gesture · frame(dt, e) every frame · quitGame() / reprendre(m) around a map change in the menu · setStation(i), drawStation(), toggleMusic(), mapDef(M), volume(family, v) ·
// beep(f), radio(syllables, pitch, rate), crash(), stinger(rec), thunder() · music editor: audition, resync(), note(portion, n), backdrop, stepSec, timbres, kits · read by the game: station, name, fq, genre, musicOn, beat, pulse, ana · listening bench and measure:
// init(offline context), pump(), readyMs, live, vol, stations, raceEvent(), monitor(gain), vu, and the one-shot sounds clack(), lever(), impact(v), hiss(),
// boost(), backfire() · prises de test : ac, out, smp.
// Chain: timbres (PATCH) → slice of the part → (drums (KIT) | pumped bus → swept filter → bus saturation) → station cut-off →
// station colour (3 bands) → music yes/no → speed and tunnel filter → "mus" family → master → compressor. Adjustable families: mus, mot (engine, gearbox), pneu (tyres), vent (wind), amb (place), pluie (rain), choc (impacts, rubbing, boost), ui (beeps, jingle, radio).
(() => {
  const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let TR = 0; // transposition of the last lap, in half-tones
  const hz = m => 440 * 2 ** ((m + TR - 69) / 12), R = -99, OUT = 0.56, CLACK = 0.6, LEV = 1; // R: silence in a theme (see seq() in maps.js)
  let M = MAP_DEF, ST = M.radio, TH = M.th;
  // music editor hooks (editor.html): mute / solo per part, section played in a loop, indicators (until when each part sounds), current section
  const EC = { mute: {}, solo: null, loopSec: null, nowPlaying: {}, sec: '', pause: false, score: false }, playNote = (p, t, d = 0.12) => { EC.nowPlaying[p] = t + d; };
  // Music comes from the MP3s of src/audio/tracks/; EC.score = true (music editor, tools/render-music.js) plays the written scores instead. rec: the record on the turntable, the station's or the menu's
  const filed = st => st.file && !(EC.score && st.form), rec = () => menu ? MENU : ST[station], FILE_VOL = 0.69; // FILE_VOL: the masters share one loudness (tools/music.py), so one level for all
  const pv = (st, p) => (EC.solo ? EC.solo === p : !EC.mute[p]) ? (st.mx && st.mx[p] != null ? st.mx[p] : 1) : 0; // level of a part: st.mx, set in the editor
  let AC, live = true, timer, readyMs = Promise.resolve(), ana, master, masterComp, musComp, musTrim, musicG, tuneG, drumG, hatG, musF, duckG, swF, busDry, busDrv, acid, fuzz, kdrv, bsat, dly, dlyFb, eqL, eqM, eqH, mrevG, drumRv, revIn, echoIn, choIn, mbuf, secG, drumF, dipG, hpF, rev, musSend, motorSend, nbuf, outG, vu;
  let t0 = 0, nextT = 0, stp = 0, musicOn = true, lastHit = 0, lastMus = -9, lastN = 0, lastB = 0, menu = true;
  const vol = { mus: 1, motorFam: 1, tire: 1, wind: 1, amb: 1, impact: 1, ui: 1, rainFx: 1 }, V = {}; // volume per family (listening bench) and their nodes
  const MIX = { berlin: { amb: 0.45, impact: 0.6, tire: 0.65, motorFam: 0.75, wind: 0.6 }, london: { motorFam: 0.45, tire: 0.45, impact: 0.55 }, extravaganza: { motorFam: 0.5, tire: 0.55, impact: 0.7 }, extinction: { motorFam: 0.8, tire: 0.6, amb: 0.9 }, speedland: { motorFam: 0.6, tire: 0.6, impact: 0.75 } }, famLevel = k => vol[k] * ((MIX[M.id] || 0)[k] || 1); // a map where a war goes on around the car: everything but the music steps back; or whose vehicle would tire the ear
  // musical state driven by the race: mix = hot sector, inten = speed, driftL = skid, drums = drums, fin = last sector
  const MX = { b: 1, d: 1.6, c: 2, g: 2, a: 2, l: 1.6 }; // level of each slice: the mids and highs must not disappear under the bass
  let tens = 0, glisse = false, acquired = false, acqSaid = false, boostL = false; // skid: tension (0..1), in progress, boost earned, plateau already played, boost in progress
  let lastRoll = -9, voiceL = null; // voiceL: theme voice, kept to tie the next note // last bar of the rise: the drop follows it
  let djF, djL, fad, entering = false, musIn, mixDry, mixW, dk = null, mixDone = null; // DJ pass (see mix()): low cut, high cut and turntable fade; entering: the incoming turntable does not go to the chorus; mix bus and its compression; dk: the pass in progress; mixDone: the map where it led
  let bigS = false, lastFill = -9, exitAt = -1, dip = 0, curRoot = 33, lap = 1, lapN = -1; let was = {}; // lap: 0 first lap (subdued), 1 normal, 2 last lap (the most intense); // chorus in progress; last restart; parts that were playing at the previous bar
  let W = {}, strip = {}; // custom waves; mix slices per part (b bass, d pad, c g chords, a arpeggio, l theme)
  let mix = 0, inten = 0, driftL = 0, drums = 0, ending = false, wasIn = false, wasNear = false, wasBoost = false, wasMega = false;
  let rubT = 0; // brief friction between cars
  let quietT = -9; // until when the scenery asked for silence (SOUND.quiet)
  const VX = [], UN = [], PANJ = 0.35; // engine + gearbox + tyre voices: VX[0] the solo one (centre, plugged in as always), VX[1] and VX[2] those of the split screen (player 1 on the left, player 2 on the right); UN: single-player list, reused when the game does not pass one
  let scrapeG, scrapeF, windG, windL, windF, gbuf, acoustic, AU = [], rainFx, ambBed, ambT = 2, inZone = false, uiF, CH = null, ambZG = [], ambEvG = null, ambPos = 0, ambUnder = 0, ambCall = 0; // CH: the sounds specific to chapada (soundChapada)
  const randomStation = () => Math.random() * ST.length | 0;
  let station = randomStation(), S16 = 60 / ST[station].bpm / 4;

  // menu music: calm finished mixes, the same for all maps, one drawn at each opening of the game. Changing map in the menu keeps the song's position (quitGame() / reprendre() still serve for reloading).
  const MENUS = [{ file: 'plastic-night', bpm: 112, bars: 48 }, { file: 'klow', bpm: 104, bars: 48 }, { file: 'turbina-3', bpm: 104, bars: 48 }], MENU = MENUS[Math.random() * MENUS.length | 0];
  // place ambience: filtered noise beds [type, frequency, Q, level, speed and depth of the swell]; type 'crowd' or 'voices': the recording of that name, at that level
  const AMB = {
    speedland: [['bandpass', 460, 0.6, 0.024, 0.08, 0.6], ['lowpass', 130, 0.7, 0.03, 0.05, 0.4]], // a warm wind from the sea over a park in full swing (+ the beds and events per zone: AMBZ; the stands, the monorail, the organ and the water are placed by the scenery: SOUND.spots)
    whiteout: [['bandpass', 480, 0.6, 0.018, 0.08, 0.7], ['lowpass', 160, 0.7, 0.04, 0.05, 0.5]], // the air of the mountain (+ the beds of each zone: AMBZ; the crowds, the saw, the lift, the train and the icefall are placed by the scenery)
    extravaganza: [['bandpass', 420, 0.6, 0.02, 0.07, 0.6], ['lowpass', 130, 0.7, 0.05, 0.05, 0.4]], // the evening air and the far rumour of a city (+ the beds of each zone: AMBZ; the floors, the crowds, the orchestras, the sea and the trains are placed by the scenery: SOUND.spots)
    ville: [['highpass', 6000, 0.5, 0.012], ['bandpass', 1400, 0.6, 0.03, 0.13, 0.3], ['lowpass', 110, 0.7, 0.2, 0.07, 0.4]], // pluie, rumeur de ville
    touge: [['bandpass', 700, 0.5, 0.03, 0.1, 0.6], ['lowpass', 180, 0.7, 0.05, 0.05, 0.5]], // foliage, night air (+ crickets)
    chapada: [['bandpass', 800, 0.5, 0.03, 0.09, 0.6], ['highpass', 6200, 0.7, 0.008, 55, 0.9], ['highpass', 5200, 0.7, 0.006, 0.13, 0.9]], // forest foliage, cicadas (a chopped high breath at 55 Hz) swelling and fading (+ the beasts of each sector: evChapada)
    wangan: [['bandpass', 350, 0.8, 0.07, 0.08, 0.7], ['lowpass', 90, 0.7, 0.2]], // bay wind, port hum (+ ship horn)
    paris: [['lowpass', 140, 0.7, 0.15, 0.05, 0.3], ['highpass', 7000, 0.5, 0.004]], // city waking up (+ birds)
    canal: [['lowpass', 500, 0.5, 0.06, 0.06, 0.7], ['bandpass', 220, 0.7, 0.06], ['crowd', 0, 0, 0.11]], // dry wind, distant motorway, the stands heard from afar (those along the road and the helicopter are placed by the scenery)
    stade: [['crowd', 0, 0, 0.26], ['lowpass', 120, 0.7, 0.1]], // the hall full of people (the nearest stand and its cheers: src/render/crowd.js)
    terre: [['bandpass', 560, 0.5, 0.03, 0.09, 0.6], ['highpass', 6200, 0.7, 0.006, 55, 0.9]], // warm wind over the garrigue, cicadas
    plage: [['bandpass', 420, 0.5, 0.035, 0.08, 0.6], ['highpass', 6200, 0.7, 0.007, 55, 0.9], ['lowpass', 160, 0.7, 0.05, 0.07, 0.6]], // breeze, cicadas in the trees (the surf is placed along the beach)
    givre: [['bandpass', 320, 3, 0.05, 0.07, 0.8], ['lowpass', 200, 0.7, 0.05, 0.04, 0.5]], // wind whistling in the firs (+ distant bells)
    barrage: [['bandpass', 520, 0.5, 0.035, 0.09, 0.6], ['lowpass', 150, 0.7, 0.07]], // valley wind, water in the distance; the place sounds (fall, turbines, trains…) are placed by the scenery: SOUND.spots
    perse: [['bandpass', 420, 0.6, 0.03, 0.07, 0.6], ['lowpass', 150, 0.7, 0.05]], // warm westerly wind over the plain (+ the beds and events per zone: AMBZ)
    egee: [['bandpass', 420, 0.6, 0.035, 0.07, 0.6], ['lowpass', 190, 0.7, 0.07, 0.09, 0.6]], // the meltemi in the air, the swell on the rocks, 11 s (+ the beds and events per zone: AMBZ; the place sounds are placed by the scenery: SOUND.spots)
    steam: [['bandpass', 420, 0.6, 0.026, 0.07, 0.6], ['lowpass', 140, 0.7, 0.045, 0.05, 0.4]], // mountain air and the depth of the valleys (+ the beds and events per zone: AMBZ; trains, falls, crowds and bells are placed by the scenery: SOUND.spots)
    piliers: [['bandpass', 380, 0.6, 0.022, 0.08, 0.6], ['lowpass', 110, 0.7, 0.035, 0.05, 0.4]], // wind over the pillars, deep air of the ravine (+ the beds and events per zone: AMBZ; falls, machinery and bells are placed by the scenery: SOUND.spots)
    area51: [['bandpass', 380, 0.6, 0.035, 0.07, 0.6], ['lowpass', 120, 0.7, 0.06, 0.04, 0.4], ['bandpass', 100, 8, 0.012]], // desert wind, the low rumble of the base, a narrow band at 100 Hz that reads as mains hum (+ beds per zone: AMBZ; place sounds: SOUND.spots)
    volcan: [['bandpass', 420, 0.6, 0.026, 0.08, 0.6], ['lowpass', 120, 0.7, 0.04, 0.06, 0.5]], // a cold westerly over bare ground, gusting; the swell on distant rock (+ the beds and events per zone: AMBZ; lava, vents, generators, bell and fog horn are placed by the scenery: SOUND.spots)
    autoroute: [['bandpass', 480, 0.6, 0.03, 0.06, 0.6], ['lowpass', 110, 0.7, 0.04, 0.04, 0.4], ['highpass', 5200, 0.7, 0.005, 0.13, 0.9]], // wind among the towers, the deep murmur of a city with nothing in it, a faint insect band (+ the beds and events per zone: AMBZ; the broken main is placed by the scenery: SOUND.spots)
    berlin: [['bandpass', 420, 0.6, 0.03, 0.08, 0.6], ['lowpass', 85, 0.7, 0.13, 0.17, 0.7]], // wind over open ground, the front rumbling without end (+ fires and sirens: SOUND.spots; shells, guns, aircraft: SOUND.brief, all from the scenery)
    mekong: [['lowpass', 380, 0.7, 0.045, 0.25, 0.6], ['bandpass', 480, 0.6, 0.02, 0.08, 0.6]], // the river lapping, a light air (+ the beds and events per zone: AMBZ)
    lune: [['lowpass', 90, 0.7, 0.05, 0.04, 0.3], ['bandpass', 700, 0.8, 0.018, 0.2, 0.95], ['highpass', 6500, 0.6, 0.003, 0.37, 0.9]], // no air outside: the bed is the cabin. Life-support hum, the suit's breathing (one breath in 5 s), a trace of radio carrier (+ the radio and its beeps: ambEvent; pings, chimes and thumps: SOUND.brief from the scenery)
  };

  // Beds per zone, in addition to the map's bed: de, a = fractions of the lap between which the bed sounds (open air); tun = the vault's bed, which sounds in a tunnel. c = layers, as AMB.
  // A map with zones keeps its events under the vault (ambEvent chooses by location).
  const AMBZ = {
    orbital: [{ de: 0, a: 0.136, c: [['lowpass', 160, 0.7, 0.07, 0.31, 0.5], ['bandpass', 1500, 2, 0.008, 1.7, 0.9]] }, { de: 0.907, a: 1, c: [['lowpass', 160, 0.7, 0.07, 0.31, 0.5], ['bandpass', 1500, 2, 0.008, 1.7, 0.9]] }, // the sorting halls: conveyors, far clatter
      { de: 0.136, a: 0.276, c: [['bandpass', 240, 2.2, 0.06, 0.4, 0.5]] }, { de: 0.276, a: 0.374, c: [['lowpass', 380, 0.7, 0.03, 0.12, 0.5], ['highpass', 4800, 0.7, 0.004, 0.17, 0.8]] }, { de: 0.374, a: 0.591, c: [['lowpass', 110, 0.8, 0.1, 0.8, 0.5]] }, // the pipe, the gardens, the reactor
      { de: 0.591, a: 0.773, c: [['bandpass', 620, 0.9, 0.06, 0.28, 0.95], ['highpass', 6500, 0.6, 0.003, 0.37, 0.9]] }, { de: 0.773, a: 0.907, c: [['bandpass', 200, 2.4, 0.06, 0.17, 0.6]] }], // outside, his own breath and the carrier of the radio; the barrel
    extinction: [{ de: 0, a: 0.045, c: [['bandpass', 520, 0.6, 0.03, 0.09, 0.6], ['highpass', 5200, 0.7, 0.004, 0.13, 0.9]] }, // the ridge in the morning: a light wind, insects
      { de: 0.045, a: 0.17, c: [['highpass', 4600, 0.7, 0.007, 0.21, 0.8], ['bandpass', 1900, 2.5, 0.008, 1.3, 0.9], ['lowpass', 260, 0.7, 0.03, 0.05, 0.4]] }, // the forest: insects, drips, the height of the trees
      { de: 0.17, a: 0.338, c: [['lowpass', 420, 0.7, 0.045, 0.24, 0.6], ['bandpass', 3100, 4, 0.006, 2.1, 0.9]] }, // the delta: slow water, marsh crickets
      { de: 0.338, a: 0.4266, c: [['bandpass', 430, 1.1, 0.05, 0.11, 0.7]] }, { de: 0.4266, a: 0.4657, c: [['bandpass', 380, 0.7, 0.025, 0.07, 0.6]] }, // the wind along the cliffs; the ridge again, and no insect any more
      { de: 0.4725, a: 0.9935, c: [['lowpass', 75, 0.8, 0.16, 0.06, 0.25]] }, // after a silence, the rumble that never stops
      { de: 0.4725, a: 0.64, c: [['bandpass', 300, 0.7, 0.05, 0.17, 0.6], ['lowpass', 620, 0.6, 0.05, 0.31, 0.4]] }, // the flood
      { de: 0.64, a: 0.795, c: [['bandpass', 260, 0.6, 0.06, 0.4, 0.5], ['highpass', 2600, 0.6, 0.008, 11, 0.9]] }, { de: 0.795, a: 0.9935, c: [['bandpass', 240, 1.4, 0.03, 0.08, 0.7]] }], // the fire breathes; then ash, which muffles everything
    speedland: [...[[0, 0.145], [0.865, 1]].map(([de, a]) => ({ de, a, c: [['voices', 0, 0, 0.09]] })), { de: 0.145, a: 0.34, c: [['crowd', 0, 0, 0.05]] }, // the boulevard and the last bends: people everywhere; the Bowl: its stands
      { de: 0.34, a: 0.538, c: [['bandpass', 480, 0.6, 0.05, 0.09, 0.6]] }, { de: 0.538, a: 0.712, c: [['voices', 0, 0, 0.07], ['crowd', 0, 0, 0.03]] }, { de: 0.712, a: 0.865, c: [['bandpass', 520, 0.6, 0.045, 0.1, 0.6]] }], // the wind on the tower; the show ground; the wind on the high road
    whiteout: [{ de: 0, a: 0.158, c: [['bandpass', 760, 0.5, 0.022, 0.1, 0.6]] }, // the larches
      { de: 0.158, a: 0.307, c: [['bandpass', 380, 3, 0.03, 0.13, 0.8], ['lowpass', 140, 0.7, 0.06, 0.07, 0.5]] }, // the wind moans in the gorge
      { de: 0.307, a: 0.502, c: [['bandpass', 620, 0.8, 0.055, 0.17, 0.8], ['bandpass', 1500, 3, 0.012, 0.23, 0.9]] }, // open wind over the cirque, the blown snow
      { de: 0.502, a: 0.722, c: [['voices', 0, 0, 0.05]] }, { de: 0.722, a: 0.867, c: [['voices', 0, 0, 0.07]] }, { de: 0.867, a: 1, c: [['voices', 0, 0, 0.09]] }], // the park, the streets, the stadium
    extravaganza: [{ de: 0, a: 0.194, c: [['highpass', 5200, 0.7, 0.004, 0.13, 0.9], ['highpass', 2600, 0.5, 0.006, 0.3, 0.5]] }, // the estate: crickets in the lawns, water on the terraces
      { de: 0.194, a: 0.34, c: [['lowpass', 380, 0.7, 0.05, 0.22, 0.7], ['voices', 0, 0, 0.05]] }, // the sea front: the wash on the quay, people
      { de: 0.34, a: 0.44, c: [['bandpass', 140, 0.8, 0.05, 0.4, 0.5], ['bandpass', 2000, 1, 0.008, 1.1, 0.9]] }, { de: 0.44, a: 0.523, c: [['bandpass', 500, 0.6, 0.05, 0.09, 0.6]] }, // the docks at work, then the wind on the bridge
      { de: 0.523, a: 0.713, c: [['lowpass', 220, 0.7, 0.09, 0.07, 0.4], ['voices', 0, 0, 0.05]] }, { de: 0.713, a: 0.82, c: [['voices', 0, 0, 0.11], ['lowpass', 180, 0.7, 0.06]] }, // the city, the avenue and its crowd
      { de: 0.82, a: 1, c: [['voices', 0, 0, 0.06], ['highpass', 2600, 0.5, 0.006, 0.3, 0.5]] }], // the gardens of the exhibition
    perse: [{ de: 0.632, a: 0.72, c: [['highpass', 3200, 0.5, 0.02], ['bandpass', 1500, 0.8, 0.03, 0.9, 0.4]] }, // the garden: running water from the cascades and the canal
      { tun: 1, c: [['voices', 0, 0, 0.12], ['lowpass', 160, 0.7, 0.05]] }, // the covered bazaar: the hubbub under the vault
      { de: 0.872, a: 0.994, c: [['voices', 0, 0, 0.09]] }], // the bazaar street: the same, drier, in the open air
    egee: [...[[0.934, 1], [0, 0.138]].map(([de, a]) => ({ de, a, c: [['lowpass', 380, 0.7, 0.07, 0.25, 0.7], ['bandpass', 2400, 1.2, 0.012, 0.6, 0.9], ['bandpass', 140, 0.8, 0.03, 0.4, 0.5]] })), // the harbour, either side of the line: wash on the quay, rigging, a distant diesel
      { de: 0.138, a: 0.426, c: [['highpass', 6200, 0.7, 0.006, 55, 0.9], ['highpass', 5200, 0.7, 0.0045, 0.13, 0.9], ['bandpass', 600, 0.6, 0.02, 0.1, 0.6]] }, // the dry slope of the Ascension: cicadas (the chapada recipe), wind in the thyme
      { de: 0.426, a: 0.596, c: [['highpass', 6200, 0.7, 0.007, 55, 0.9], ['bandpass', 500, 0.7, 0.014, 0.08, 0.5], ['bandpass', 900, 1.5, 0.008, 0.3, 0.9]] }, // the plateau: sheltered wind, cicadas
      { de: 0.596, a: 0.745, c: [['bandpass', 450, 0.6, 0.045, 0.09, 0.6], ['lowpass', 300, 0.7, 0.05, 0.07, 0.5]] }, // the Balcon: open wind, the sea far below, no cicadas
      { de: 0.745, a: 0.934, c: [['highpass', 6200, 0.7, 0.006, 55, 0.9], ['bandpass', 600, 0.6, 0.02, 0.1, 0.6], ['lowpass', 220, 0.7, 0.05, 0.1, 0.6]] }], // the terraces of the Descente: cicadas again, the sea coming closer
    piliers: [{ de: 0, a: 0.18, c: [['bandpass', 800, 0.5, 0.02, 0.09, 0.6], ['highpass', 5200, 0.7, 0.006, 0.13, 0.9]] }, // the forest: foliage and insects
      { de: 0.158, a: 0.23, c: [['bandpass', 260, 3, 0.03, 0.06, 0.8]] }, { de: 0.70, a: 0.90, c: [['bandpass', 260, 3, 0.035, 0.06, 0.8]] }, // the cliff edge of the corniche, the open side of the descent: wind in the void
      { de: 0.43, a: 0.54, c: [['bandpass', 190, 8, 0.04, 0.07, 0.6], ['bandpass', 600, 1.2, 0.03, 0.1, 0.6]] }, // the bridge: the cables sing, the wind pushes
      { de: 0.92, a: 1, c: [['bandpass', 800, 0.5, 0.02, 0.09, 0.6], ['highpass', 5200, 0.7, 0.006, 0.13, 0.9]] }, // the woods before the line
      { de: 0.975, a: 1, c: [['voices', 0, 0, 0.05]] }, { de: 0, a: 0.03, c: [['voices', 0, 0, 0.05]] }, // the coach park and the gate, both sides of the line: a murmur of visitors
      { tun: 1, c: [['lowpass', 160, 0.7, 0.06], ['bandpass', 700, 0.9, 0.02, 0.2, 0.4]] }], // the tunnel: a low drone
    volcan: [...[[0.924, 1], [0, 0.061]].map(([de, a]) => ({ de, a, c: [['lowpass', 700, 0.8, 0.045, 0.13, 0.7], ['bandpass', 2600, 0.7, 0.008, 0.2, 0.8]] })), // the harbour and the village, either side of the line: swell on the quay wall (an 8 s breath), rigging
      { de: 0.061, a: 0.237, c: [['highpass', 3500, 0.5, 0.007, 0.1, 0.8], ['bandpass', 380, 14, 0.011, 0.06, 0.7]] }, // the farmland: grass hush, and the power line singing (a narrow band, quiet)
      { de: 0.237, a: 0.613, c: [['bandpass', 300, 3, 0.035, 0.05, 0.8], ['bandpass', 380, 14, 0.011, 0.06, 0.7]] }, // the lava highland: stronger gusts, the line again
      { tun: 1, c: [['lowpass', 150, 0.7, 0.06], ['bandpass', 700, 0.9, 0.02, 0.2, 0.4]] }, // the two galleries (the south-west one is declared indoor by the scenery): a low drone, ventilation
      { de: 0.645, a: 0.683, c: [['highpass', 4200, 0.6, 0.013, 0.1, 0.6], ['lowpass', 90, 0.7, 0.05, 0.05, 0.5]] }, // the caldera floor: steam hiss and a deep rumble
      { de: 0.711, a: 0.889, c: [['bandpass', 380, 0.8, 0.03, 0.07, 0.6], ['lowpass', 500, 0.8, 0.03, 0.09, 0.6]] }, // the descent: wind, and the hush of the sea below
      { de: 0.889, a: 0.924, c: [['lowpass', 600, 0.8, 0.045, 0.11, 0.7], ['bandpass', 1100, 0.7, 0.01, 0.18, 0.7]] }], // the coast: the surf, nearer
    autoroute: [...[[0.96, 1], [0, 0.223]].map(([de, a]) => ({ de, a, c: [['bandpass', 520, 0.6, 0.03, 0.07, 0.6], ['highpass', 5200, 0.7, 0.006, 0.13, 0.9]] })), // the boulevard, either side of the line: leaves, far birds
      { de: 0.223, a: 0.41, c: [['highpass', 3800, 0.6, 0.008, 0.25, 0.8], ['bandpass', 900, 0.9, 0.02, 0.4, 0.6], ['lowpass', 200, 0.7, 0.04, 0.1, 0.5]] }, // the flooded district: water lapping against the walls, a low hollow note
      { de: 0.41, a: 0.628, c: [['bandpass', 300, 0.5, 0.06, 0.05, 0.8], ['bandpass', 1800, 12, 0.01, 0.15, 0.9]] }, // the slip road and the motorway: open wind, a thin whistle in the reinforcing bars
      { de: 0.628, a: 0.691, c: [['highpass', 3200, 0.5, 0.03], ['bandpass', 1500, 0.8, 0.03, 0.9, 0.4]] }, // the hole: running water
      { tun: 1, c: [['lowpass', 90, 0.7, 0.08, 0.05, 0.4], ['bandpass', 600, 1.5, 0.012, 0.1, 0.5], ['highpass', 6500, 0.5, 0.004]] }], // the metro: room tone, a faint hum, a hiss of air
    area51: [{ tun: 1, c: [['bandpass', 100, 8, 0.03], ['lowpass', 140, 0.7, 0.05, 0.05, 0.3], ['bandpass', 2600, 1.2, 0.004, 0.2, 0.9]] }, // hall H1 and the underground B1 (the scenery declares them indoor): ballast hum, ventilation rumble, a faint tick of metal
      { de: 0.29, a: 0.50, c: [['bandpass', 900, 3, 0.02, 0.09, 0.7], ['bandpass', 2300, 8, 0.004, 1.3, 0.9]] }, // the antenna field: wind in the lattice, a halyard
      { de: 0.47, a: 0.60, c: [['bandpass', 45, 4, 0.05, 0.07, 0.9], ['bandpass', 57, 6, 0.02, 0.11, 0.8]] }, // the ridge: the sub-bass hum of the signal, swelling every 14 s like its glow (not phase-locked to it)
      { de: 0.66, a: 0.97, c: [['bandpass', 300, 0.5, 0.03, 0.06, 0.6], ['lowpass', 90, 0.7, 0.06]] }], // the airfield: wider, lower wind over the lake bed
    mekong: [{ de: 0.1, a: 0.258, c: [['voices', 0, 0, 0.13], ['bandpass', 140, 0.8, 0.02, 0.4, 0.5]] }, // the floating market: the hubbub from boat to boat, small engines idling
      { de: 0.258, a: 0.396, c: [['voices', 0, 0, 0.045], ['bandpass', 1500, 0.8, 0.012, 0.6, 0.8]] }, // the village: a few voices, water between the stilts
      { de: 0.385, a: 0.681, c: [['highpass', 6200, 0.7, 0.008, 55, 0.9], ['highpass', 5200, 0.7, 0.006, 0.13, 0.9], ['bandpass', 800, 0.5, 0.022, 0.09, 0.6]] }, // the palm grove: cicadas (the chapada recipe), palm leaves
      { de: 0.681, a: 0.8825, c: [['bandpass', 100, 3, 0.05, 1.3, 0.3], ['lowpass', 160, 0.7, 0.05, 0.05, 0.3]] }, // the port: cargo boats idling
      { de: 0.8825, a: 1, c: [['bandpass', 420, 0.6, 0.035, 0.07, 0.6]] }], // the Great Mekong: open wind
    lune: [{ tun: 1, c: [['lowpass', 160, 0.7, 0.07], ['bandpass', 900, 1.5, 0.02, 0.13, 0.6], ['bandpass', 480, 0.9, 0.02, 0.17, 0.5]] }], // the two pressurised places, the start hall (the scenery declares it indoor) and the tunnel: air handlers, a ventilation drone
    steam: [{ de: 0, a: 0.05, c: [['voices', 0, 0, 0.08], ['highpass', 3600, 0.6, 0.008, 0.3, 0.7]] }, { de: 0.985, a: 1, c: [['voices', 0, 0, 0.06]] }, // the station, either side of the line: travellers, steam leaking under the roof
      { de: 0.1, a: 0.2, c: [['bandpass', 800, 0.5, 0.02, 0.09, 0.6], ['highpass', 5600, 0.7, 0.006, 0.13, 0.9]] }, // the tea slopes: leaves and insects
      { de: 0.2, a: 0.508, c: [['bandpass', 300, 3, 0.034, 0.06, 0.8], ['bandpass', 1300, 1.4, 0.01, 2.4, 0.9]] }, // the spiral: wind over the ridge, the prayer flags clapping in it
      { de: 0.508, a: 0.736, c: [['highpass', 6200, 0.7, 0.007, 55, 0.9], ['bandpass', 1500, 0.8, 0.02, 0.9, 0.4], ['lowpass', 260, 0.7, 0.05, 0.08, 0.5]] }, // the gorge: cicadas, running water, the river far below
      { de: 0.736, a: 0.883, c: [['voices', 0, 0, 0.13]] }, // the bazaar
      { de: 0.883, a: 0.985, c: [['lowpass', 110, 0.7, 0.09, 1.1, 0.5], ['highpass', 4200, 0.6, 0.012, 0.2, 0.6]] }], // the works: the beat of the big hammers, steam
  };
  const gain = (v, dest) => { const g = AC.createGain(); g.gain.value = v; g.connect(dest); return g; };
  const filt = (type, f, q, dest) => { const b = AC.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(dest); return b; };
  const shaper = (k, dest) => { const s = AC.createWaveShaper(); s.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * k)); s.connect(dest); return s; };
  const env = (dest, t, dur, vol, a = 0.005) => { const g = AC.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); g.connect(dest); return g; };
  function osc(type, f, t, dur, vol, dest, det = 0) {
    if (vol < 0.002) return;
    const o = AC.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = det; o.connect(o.out = env(dest, t, dur, vol)); o.start(t); o.stop(t + dur + 0.05); return o;
  }
  // short hits written into a buffer: strike(x, t0, dur, vol, a, f) adds to x, at t0 s, a hit like osc (sine at f Hz) — attack a, drop to -80 dB hard
  const strike = (x, t0, dur, vol, a, f) => { const sr = AC.sampleRate, k0 = Math.round(t0 * sr), w = 2 * Math.PI * f / sr;
    for (let k = 0; k < dur * sr && k0 + k < x.length; k++) { const t = k / sr; x[k0 + k] += Math.sin(w * k) * (t < a ? vol * t / a : vol * Math.pow(0.0001 / vol, (t - a) / (dur - a))); } };
  const rawBuf = (dur, written) => { const buf = AC.createBuffer(1, Math.ceil(dur * AC.sampleRate), AC.sampleRate); written(buf.getChannelData(0)); return buf; };
  const nowPlaying = (buf, t, dest) => { const s = AC.createBufferSource(); s.buffer = buf; s.connect(dest); s.start(t); };
  // sleigh bells (frost): four draws written at load, instead of 28 oscillators per pass
  let BELLS = null; const bells = () => Array.from({ length: 4 }, () => rawBuf(1.8, x => { const f = 2300 + Math.random() * 400; for (let i = 0; i < 14; i++) { const d = i * 0.11 + Math.random() * 0.03; strike(x, d, 0.12, 0.012, 0.005, f); strike(x, d, 0.08, 0.006, 0.005, f * 1.51); } }));
  function nz(t, dur, vol, dest, type, f, q = 1, buf = nbuf, a = 0.005) { // buf: white noise, or mbuf (cymbal metal)
    if (vol < 0.002) return;
    const s = AC.createBufferSource(), fl = filt(type, f, q, s.out = env(dest, t, dur, vol, a)); s.buffer = buf; s.loop = true; s.connect(fl); s.start(t, Math.random()); s.stop(t + dur + 0.05); return fl;
  }
  // ---------- recordings (assets/samples, credits beside them) ----------
  // Two scripts made by tools/effects.py, base64 so that they also load from file://: 'effects' (blows, tyres, nitro) with the sound engine, 'crowd' with the first map that places people.
  // Nothing waits for them: until a recording is there, or if it never comes, its sound is missing and the race goes on.
  const bytes = b64 => { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; }; // a plain loop: Uint8Array.from with a function blocked the page 0.1 s and more per track
  const takes = {}, packs = {}, waits = {}, lastTake = {}, HERE = document.currentScript ? document.currentScript.src.replace(/[^/]*$/, '') : 'src/audio/'; // takes: name → its recordings, decoded once for the page; waits: name → the loops that wait for it
  const load = pack => packs[pack] || (packs[pack] = new Promise((ok, no) => { if (!document.head) return ok(); const s = document.createElement('script'); s.src = HERE + pack + '-samples.js'; s.onload = ok; s.onerror = () => { s.remove(); no(); }; document.head.appendChild(s); })
    .then(() => { const P = (window.EFFECTS || {})[pack] || {}; return Promise.all(Object.keys(P).map(k => AC.decodeAudioData(bytes(P[k])).then(b => { const n = k.replace(/\d+$/, ''); (takes[n] = takes[n] || []).push(b); }, () => { }))); })
    .then(() => { if (window.EFFECTS) delete EFFECTS[pack]; for (const n in waits) if (takes[n]) { for (const l of waits[n]) l.go(); delete waits[n]; } }, () => { delete packs[pack]; })); // did not come: asked for again by the next map
  function take(name, t, vol, dest, rate = 1) { // one of the recordings of a sound, never the same twice in a row
    const l = takes[name]; if (!l || vol < 0.002) return; let i = Math.random() * l.length | 0; if (i === lastTake[name]) i = (i + 1) % l.length; lastTake[name] = i;
    const s = AC.createBufferSource(); s.buffer = l[i]; s.playbackRate.value = rate * (0.95 + Math.random() * 0.1); s.connect(s.out = gain(vol, dest)); s.start(t); return s;
  }
  function takeLoop(pack, name, dest, rate = 1) { // a recording that runs without end, from its arrival on; same stop() as a source
    const l = { ac: AC, stop(t) { l.over = true; if (l.s) l.s.stop(t); }, go() { if (l.over || l.ac !== AC) return; const s = l.s = AC.createBufferSource(); s.buffer = takes[name][0]; s.loop = true; s.playbackRate.value = rate; s.connect(dest); s.start(0, Math.random() * s.buffer.duration); } };
    if (takes[name]) l.go(); else { (waits[name] = waits[name] || []).push(l); load(pack); } return l;
  }
  // a crowd: one take read from two places, one per ear. It surrounds the car instead of coming from a point
  const people = (name, dest) => { const m = AC.createChannelMerger(2); m.connect(dest); return [0, 1].map(c => { const g = AC.createGain(); g.connect(m, 0, c); return takeLoop('crowd', name, g, 0.98 + 0.05 * c); }); };
  // ---------- timbres ----------
  // custom waves (beyond sine, saw, square, triangle): harmonic amplitudes
  function waves() {
    const mk = h => { const re = new Float32Array(h.length + 1), im = new Float32Array(h.length + 1); h.forEach((a, i) => { im[i + 1] = a; }); return AC.createPeriodicWave(re, im); };
    const H = (n, f) => Array.from({ length: n }, (_, i) => f(i + 1));
    W = { pulse: mk(H(40, n => Math.sin(n * Math.PI * 0.12) / n * 2)), // narrow impulse: clavinet, sequenced bass, muted guitar
      organ: mk([1, 0.8, 0.5, 0.35, 0, 0.25, 0, 0.2]), // tirettes d'orgue
      vox: mk(H(32, n => [7, 11, 13, 14].includes(n) ? 0 : Math.exp(-((n - 4) ** 2) / 6) + 0.6 * Math.exp(-((n - 9) ** 2) / 8) + 0.3 / n)), // vowel: choir, chopped voice (without partials 7, 11, 13, 14, which sound out of tune against the scale)
      reed: mk(H(24, n => (n % 2 ? 1 : 0.35) / n ** 0.8)), // reed: saxophone, wind controller
      glass: mk([1, 0, 0.3, 0.5, 0, 0.25, 0, 0.3, 0, 0, 0, 0.12]) }; // glass: octaves and fifths only
    for (const [k, [re, im]] of Object.entries(window.WAVES || {})) W[k] = AC.createPeriodicWave(Float32Array.of(0, ...re), Float32Array.of(0, ...im)); // ak_… : synth waveforms captured (instruments.js)
  }
  // A timbre: o oscillators [wave, half-tones, cents, level] · uni / sp detuned unison · fm [ratio, index, duration, rest] FM modulation of
  // frequency · a d s r envelope · flt [type, start, end, duration, Q, follows the note] · form formants of talkbox · nz noise [type, f, Q, level, duration] ·
  // vib [Hz, cents, delay] · gl glide (s) · bus (sat, fuzz) · len hold in steps · lv level · pan, rv reverb, ec echo, ch chorus · str spacing between the strings of a strummed chord (s) · ks plucked string (see pluckString()), with: level of the oscillators mixed with the string · hold duration of a chord (steps) · sing sung voice (F, H), syl its vowels · leg tied notes (glide speed from one note to the next, s; the glide starts a bit before the note, like a singer)
  const PATCH = {
    // basses
    bDark: { o: [['sawtooth', 0, -9], ['sawtooth', 0, 9], ['square', -12, 0, 0.7]], flt: ['lowpass', 2600, 300, 0.18, 6], d: 0.25, s: 0.5, bus: 'sat' }, // darksynth: saturated saws
    bDist: { o: [['sawtooth'], ['square', 0, 9]], flt: ['lowpass', 900, 200, 0.2, 4], d: 0.2, s: 0.4, bus: 'fuzz', lv: 0.8 }, // clipped
    bAcid: { o: [['sawtooth']], flt: ['lowpass', 3200, 250, 0.14, 16], d: 0.2, s: 0.3, gl: 0.05, bus: 'sat' }, // resonant, TB-303 style
    bFM: { o: [['sine'], ['sine', -12, 0, 0.6]], fm: [1, 3.5, 0.12, 0.2], d: 0.25, s: 0.3, lv: 1.3 }, // 80s FM bass
    bDonk: { o: [['sine'], ['sine', 0, 0, 0.45]], fm: [2, 8, 0.039, 0.4], a: 0.003, d: 0.11, s: 0.06, r: 0.065, len: 1.35, bus: 'sat', lv: 1.5 },
    bPhonk: { o: [['sine'], ['triangle', 0, 0, 0.5], ['sawtooth', 0, 0, 0.12]], flt: ['lowpass', 1550, 430, 0.09, 1.5], a: 0.006, d: 0.28, s: 0.75, r: 0.065, gl: 0.035, lv: 1.45 },
    bPhonkOpen: { o: [['sine'], ['sine', -12, 0, 0.7], ['triangle', 0, 0, 0.6], ['sawtooth', 12, 0, 0.18]], flt: ['lowpass', 3600, 1600, 0.18, 0.7], a: 0.005, d: 0.4, s: 0.88, r: 0.1, gl: 0.035, lv: 1.7 },
    bPhonkDrive: { o: [['sawtooth', 0, 0, 0.85], ['sine', 0, 0, 0.65], ['sine', -12, 0, 0.3], ['triangle', 12, 0, 0.35]], flt: ['lowpass', 6200, 3200, 0.2, 0.8], a: 0.005, d: 0.35, s: 0.75, r: 0.08, gl: 0.035, lv: 1.35 },
    drift808: { o: [['sine']], flt: ['lowpass', 4200, 2200, 0.25, 0.65], dist: 2, a: 0.004, d: 0.85, s: 0.68, r: 0.055, len: 0.98, lv: 1.4 },
    driftCowbell: { o: [['square'], ['square', 6.797, 0, 0.65]], flt: ['bandpass', 2600, 1900, 0.15, 0.65], dist: 1.8, a: 0.002, d: 0.16, s: 0.015, r: 0.035, ec: 0.05, rv: 0.03, lv: 0.16 },
    cloudAnalog: { o: [['triangle'], ['sawtooth', 0, -3, 0.28], ['sawtooth', 0, 3, 0.28]], flt: ['lowpass', 3700, 2300, 0.28, 0.65], a: 0.025, d: 0.5, s: 0.65, r: 0.16, leg: 0.025, vib: [5, 9, 0.3], ec: 0.12, rv: 0.1, lv: 0.15 },
    bFrench: { o: [['sawtooth'], ['square', -12, 0, 0.32]], flt: ['lowpass', 1850, 340, 0.13, 2.5], a: 0.007, d: 0.2, s: 0.24, r: 0.055, gl: 0.025, lv: 1.25 },
    bMotor: { o: [['square'], ['sawtooth', 0, 7, 0.35], ['sine', 0, 0, 0.45]], flt: ['lowpass', 2200, 520, 0.09, 2.2], a: 0.005, d: 0.13, s: 0.35, r: 0.05, lv: 1.1 },
    bSlap: { o: [['pulse'], ['sawtooth', 0, 6, 0.5]], ks: { b: 0.7, t: 1.2, pos: 0.08 }, using: 1, flt: ['lowpass', 5000, 500, 0.07, 6], nz: ['bandpass', 2500, 2, 0.25, 0.012], d: 0.2, s: 0.25, lv: 1.2 }, // slapped
    bPick: { o: [['triangle'], ['pulse', 0, 0, 0.4]], ks: { b: 0.45, t: 1.6, pos: 0.12 }, using: 1, flt: ['lowpass', 2200, 400, 0.1, 2], nz: ['bandpass', 1800, 2, 0.15, 0.01], d: 0.22, s: 0.35, lv: 1.4 }, // electric bass with pick
    bMoog: { o: [['sawtooth'], ['triangle', 0, 5], ['sine', -12, 0, 0.5]], flt: ['lowpass', 700, 350, 0.2, 3], s: 0.8, gl: 0.07, len: 1, lv: 1.3 }, // round, with portamento
    bReese: { o: [['sawtooth', 0, -14], ['sawtooth', 0, 14], ['sine', 0, 0, 0.9]], flt: ['lowpass', 600, 380, 1, 2], s: 1, r: 0.08, len: 1, lv: 1.2 }, // beating saws
    bOff: { o: [['sawtooth', 0, -6], ['square', 0, 6]], flt: ['lowpass', 1800, 250, 0.1, 5], d: 0.12, s: 0.1, lv: 1.2 }, // plucked, off-beat
    bSeq: { o: [['pulse'], ['sine', 0, 0, 0.8]], flt: ['lowpass', 1500, 300, 0.08, 3], d: 0.1, s: 0.2, lv: 1.3 }, // sequenced pulse
    bFuzz: { o: [['sawtooth'], ['sawtooth', 7, 6, 0.7], ['square', 12, -5, 0.5]], s: 0.9, len: 1, bus: 'fuzz' }, // distorted guitar riff
    bBoost: { o: [['sine'], ['sine', 12, 0, 0.3], ['sawtooth', 0, 0, 0.2]], flt: ['lowpass', 900, 260, 0.15, 1], d: 0.4, s: 0.85, r: 0.06, len: 1, bus: 'sat', lv: 1.5 }, // "bass boosted": huge sub that saturates a little
    bString: { o: [['triangle'], ['pulse', 0, 0, 0.4]], ks: { b: 0.3, t: 2, pos: 0.2 }, using: 1, flt: ['lowpass', 2200, 400, 0.1, 2], nz: ['bandpass', 1800, 2, 0.15, 0.01], d: 0.22, s: 0.35, lv: 1.4 }, // electric bass: plucked string mixed with the bass played with a pick
    bGrit: { o: [['sawtooth', 0, -7], ['sawtooth', 0, 7], ['sine', -12, 0, 0.9]], flt: ['lowpass', 1100, 420, 0.25, 1.2], d: 0.35, s: 0.75, r: 0.05, len: 1, bus: 'sat', lv: 1.1 }, // big beat: big, dirty and held, without a bouncing resonance
    // claviers, nappes, accords
    epFM: { o: [['sine'], ['triangle', 12, 0, 0.15]], fm: [1, 1.6, 0.35, 0.1], d: 0.9, s: 0.15, ch: 0.5, rv: 0.15, lv: 1.6, str: 0.006 }, // electric piano
    dxEp: { o: [['sine'], ['sine', 12, 3, 0.3]], fm: [3, 1.2, 0.2, 0.1], d: 0.7, s: 0.1, ch: 0.4, rv: 0.2, pan: -0.25, lv: 1.5, str: 0.006 }, // bright FM electric piano
    organ: { o: [['organ']], a: 0.005, s: 1, r: 0.04, vib: [6, 6, 0], lv: 0.9 },
    kbd: { o: [['pulse']], ks: { b: 0.7, t: 0.4, pos: 0.1 }, using: 1, flt: ['highpass', 500, 500, 1, 0.7], d: 0.15, s: 0.1, pan: 0.3, lv: 1.1 },
    brass: { o: [['sawtooth', 0, -7], ['sawtooth', 0, 7], ['reed', 0, 0, 0.5]], a: 0.025, flt: ['lowpass', 600, 4500, 0.06, 2], d: 0.2, s: 0.7, rv: 0.15, lv: 1.1 }, // synth brass
    strings: { o: [['sawtooth']], unison: 4, sp: 14, a: 0.12, s: 1, r: 0.25, flt: ['highpass', 300, 300, 1, 0.7], ch: 0.6, rv: 0.3 }, // ensemble de cordes
    super: { o: [['sawtooth']], unison: 5, sp: 22, a: 0.01, d: 0.3, s: 0.8, r: 0.12, rv: 0.3, str: 0.002 }, // wall of detuned saws
    chorus: { o: [['sawtooth']], unison: 3, sp: 14, sing: 'F', syl: 'o', a: 0.3, s: 1, r: 0.5, rv: 0.5, ch: 0.3, lv: 0.9 }, // choir singing "oh" (formants)
    choir: { o: [['vox']], unison: 3, sp: 10, a: 0.25, s: 1, r: 0.4, rv: 0.5, lv: 1.4 },
    glass: { o: [['glass']], fm: [2, 0.8, 1.5, 0.3], a: 0.15, s: 0.8, r: 0.5, rv: 0.5, ch: 0.4, lv: 1.3 },
    warm: { o: [['triangle'], ['sawtooth', 0, 7, 0.3]], flt: ['lowpass', 1200, 1200, 1, 0.7], a: 0.3, s: 1, r: 0.4, rv: 0.2, lv: 1.3 },
    stabM7: { o: [['sawtooth', 0, -8], ['square', 0, 8, 0.6]], flt: ['lowpass', 3500, 500, 0.2, 4], d: 0.25, ec: 0.45, rv: 0.2, lv: 1.3, str: 0.001 }, // Detroit stab chord
    gtrMute: { o: [['pulse']], ks: { b: 0.6, t: 0.25, pos: 0.15 }, using: 1, flt: ['bandpass', 1800, 1200, 0.05, 3], nz: ['bandpass', 3000, 2, 0.2, 0.008], d: 0.07, pan: 0.35, lv: 2, str: 0.009 }, // cocotte de guitare funk
    pwr: { o: [['sawtooth', 0, -4], ['sawtooth', 0, 4]], ks: { b: 0.6, t: 1.5, pos: 0.15 }, using: 1, s: 0.9, bus: 'fuzz', str: 0.012 }, // accords de puissance
    gtrNylon: { o: [['triangle'], ['pulse', 0, 3, 0.35]], ks: { b: 0.35, t: 1.4, pos: 0.13 }, using: 1, flt: ['lowpass', 3500, 1200, 0.15, 0.8], nz: ['bandpass', 3000, 2, 0.12, 0.01], d: 0.35, s: 0.15, r: 0.2, holdTime: 5, rv: 0.25, pan: -0.2, lv: 1.4, str: 0.018 }, // nylon-string guitar, strummed (rumba): plucked string mixed with the synth
    arpRound: { o: [['triangle'], ['sine', 12, 0, 0.3]], flt: ['lowpass', 2200, 900, 0.12, 1], d: 0.16, s: 0.1, ec: 0.25, rv: 0.15, pan: 0.2, lv: 1.4 }, // round arpeggio, without resonance
    gtrClean: { o: [['sawtooth', 0, -5], ['pulse', 0, 5, 0.6]], ks: { b: 0.65, t: 2, pos: 0.15 }, using: 1, flt: ['lowpass', 3200, 1100, 0.3, 0.8], d: 0.5, s: 0.25, r: 0.2, holdTime: 4, rv: 0.3, ch: 0.35, pan: -0.25, lv: 1.3, str: 0.014 }, // clean electric guitar, strummed: plucked string mixed with the synth
    pluck: { o: [['sawtooth', 0, -7], ['sawtooth', 0, 7]], flt: ['lowpass', 6000, 500, 0.12, 3], d: 0.15, ec: 0.4, rv: 0.15 },
    pulseArp: { o: [['pulse']], d: 0.12, ec: 0.35, pan: -0.2 },
    seqArp: { o: [['sawtooth']], flt: ['lowpass', 3000, 600, 0.1, 8], d: 0.12, ec: 0.3, pan: 0.2 },
    seqInd: { o: [['pulse'], ['sawtooth', 0, 9, 0.6]], flt: ['lowpass', 1500, 220, 0.09, 3], d: 0.09, s: 0, ec: 0.25, rv: 0.2, pan: -0.15, lv: 1.6 }, // industrial techno: dull short stab, the echo does the rest
    pno: { o: [['triangle'], ['sine', 12, 0, 0.45], ['sawtooth', 0, 4, 0.2]], fm: [2, 1.4, 0.12, 0.1], flt: ['lowpass', 4500, 1600, 0.3, 0.7], d: 0.45, s: 0.06, rv: 0.2, ch: 0.25, lv: 1.4, str: 0.007 }, // 90s house piano (M1)
    bell: { o: [['sine']], fm: [3, 1.2, 0.3, 0.05], d: 0.9, ec: 0.4, rv: 0.3, lv: 1.2 },
    fmMetal: { o: [['sine']], fm: [1.41, 4, 0.2, 0.3], d: 0.25, rv: 0.3, lv: 1.2 }, // inharmonic metal
    santour: { o: [['triangle']], ks: { b: 0.95, t: 1.6, pos: 0.07 }, using: 0.3, flt: ['highpass', 400, 400, 1, 0.7], d: 0.4, s: 0.1, r: 0.3, ec: 0.35, rv: 0.3, pan: 0.2, lv: 1.3, str: 0.004 }, // Persian santur: struck strings, bright and short, in the echo
    // themes
    ldTar: { o: [['pulse'], ['sawtooth', 0, 5, 0.4]], ks: { b: 0.85, t: 1.8, pos: 0.06 }, using: 0.6, flt: ['lowpass', 3000, 1500, 0.2, 1.5], a: 0.003, d: 0.4, s: 0.45, r: 0.12, vib: [6, 18, 0.25], gl: 0.04, ec: 0.25, rv: 0.3, lv: 0.14 }, // Persian tar: string plucked near the bridge, nasal, wide vibrato
    ldSitar: { smp: 'sitar', o: [['sawtooth']], a: 0.003, d: 1.4, s: 0.5, r: 0.14, ec: 0.25, rv: 0.25, lv: 3 }, // recorded sitar
    ldSaw: { o: [['sawtooth', 0, -10], ['sawtooth', 0, 10]], flt: ['lowpass', 5000, 5000, 1, 0.7], s: 0.8, vib: [5.5, 8, 0.2], ec: 0.3, rv: 0.2, lv: 0.08 },
    ldSync: { o: [['sawtooth'], ['square', 0, 5, 0.5]], flt: ['bandpass', 600, 3500, 0.25, 5], s: 0.8, vib: [6, 10, 0.15], ec: 0.25, rv: 0.15, lv: 0.2 }, // swept formant, sync style
    ldEwi: { o: [['reed']], a: 0.03, flt: ['lowpass', 1500, 3200, 0.1, 3], s: 0.9, vib: [5.5, 12, 0.15], gl: 0.04, rv: 0.25, ch: 0.3, lv: 0.14 }, // wind controller
    ldSax: { o: [['reed'], ['sawtooth', 0, 4, 0.3]], flt: ['bandpass', 1300, 1500, 0.1, 1.5], nz: ['bandpass', 3000, 1, 0.08, 0.1], a: 0.04, s: 0.85, vib: [5, 14, 0.25], rv: 0.3, lv: 0.2 },
    ldWhistle: { o: [['sine']], nz: ['bandpass', 4000, 3, 0.03, 0.2], a: 0.03, s: 0.9, gl: 0.09, vib: [5.5, 7, 0.2], ec: 0.35, rv: 0.3, lv: 0.12 }, // portamento whistle
    ldTalk: { o: [['sawtooth'], ['triangle', 0, 0, 0.9]], form: 1, s: 0.9, gl: 0.05, vib: [5, 8, 0.2], lv: 0.3 }, // talkbox: vowel "o", without the 2.6 kHz whistle
    ldMoog: { o: [['sawtooth'], ['square', 0, 6, 0.5]], flt: ['lowpass', 900, 2600, 0.12, 2], a: 0.02, s: 0.9, gl: 0.08, vib: [5, 10, 0.25], ec: 0.35, rv: 0.35, lv: 0.13 }, // monophonic portamento synth, "Magic Fly" style
    ldBrass: { o: [['sawtooth', 0, -8], ['sawtooth', 0, 8]], flt: ['lowpass', 500, 1600, 0.12, 1.2], a: 0.02, s: 0.85, vib: [5.5, 10, 0.3], rv: 0.3, ch: 0.3, lv: 0.11 }, // 80s polyphonic synth brass, stadium rock style
    ldTwang: { o: [['pulse'], ['sawtooth', 0, 6, 0.5]], ks: { b: 0.8, t: 2.5, pos: 0.1 }, using: 1, flt: ['lowpass', 2600, 1300, 0.25, 1.5], a: 0.004, d: 0.6, s: 0.55, r: 0.15, vib: [5.5, 14, 0.3], gl: 0.03, ec: 0.4, rv: 0.4, lv: 0.12 }, // western guitar: string plucked near the bridge mixed with the synth, in the echo and reverb
    ldVoiceF: { o: [['sawtooth'], ['triangle', 0, 0, 0.7]], sing: 'F', leg: 0.06, syl: 'aaoaei', a: 0.035, s: 0.9, r: 0.12, vib: [5.5, 9, 0.35], gl: 0.05, rv: 0.35, ec: 0.22, lv: 0.12 }, // sung female voice (formants), Vocaloid style
    ldVoiceH: { o: [['sawtooth'], ['triangle', 0, 0, 0.7]], sing: 'H', leg: 0.06, syl: 'oaoe', a: 0.04, s: 0.9, r: 0.12, vib: [5, 8, 0.35], gl: 0.06, rv: 0.3, ec: 0.2, lv: 0.12 }, // sung male voice
    ldCold: { o: [['triangle'], ['sawtooth', 0, 4, 0.25]], flt: ['lowpass', 2400, 1800, 0.2, 1], a: 0.04, s: 0.9, r: 0.25, leg: 0.05, vib: [5, 8, 0.3], rv: 0.4, ec: 0.3, lv: 0.14 }, // cold wave: tied theme, gliding from note to note
    ldNylon: { o: [['triangle'], ['pulse', 0, 0, 0.3]], ks: { b: 0.5, t: 2, pos: 0.12 }, using: 1, flt: ['lowpass', 3000, 1400, 0.2, 1], a: 0.004, d: 0.5, s: 0.4, r: 0.15, vib: [5.5, 12, 0.25], gl: 0.03, rv: 0.3, ec: 0.15, lv: 0.16 }, // nylon-string guitar, plucked: plucked string mixed with the synth
    ldCrunch: { o: [['sawtooth', 0, -6], ['square', 0, 6, 0.5]], ks: { b: 0.6, t: 2, pos: 0.12 }, using: 1, flt: ['lowpass', 1400, 1100, 0.2, 1], a: 0.01, s: 0.9, vib: [5.5, 12, 0.3], gl: 0.03, bus: 'sat', lv: 0.18 }, // slightly distorted, dark guitar: without the fuzz guitar's whistle
    ldElectro: { o: [['square'], ['square', 12, 3, 0.25]], flt: ['lowpass', 2400, 2400, 1, 0.7], a: 0.005, d: 0.25, s: 0.6, r: 0.08, ec: 0.25, rv: 0.15, lv: 0.12 }, // 80s electro: plain, sharp square, filtered, without glide or vibrato
    ldPressure: { o: [['square'], ['square', 12, 3, 0.16]], flt: ['lowpass', 2050, 1800, 0.15, 0.7], a: 0.018, d: 0.32, s: 0.62, r: 0.15, ec: 0.24, rv: 0.17, lv: 0.12 },
    ldCowbell: { o: [['square'], ['square', 6.797, 0, 0.75]], flt: ['highpass', 500, 500, 1, 0.7], a: 0.004, d: 0.2, s: 0.14, r: 0.09, ec: 0.12, rv: 0.07, lv: 0.13 },
    ldCircuit: { o: [['ak_fmsynth_0015'], ['pulse', -12, 5, 0.4]], flt: ['lowpass', 2600, 1600, 0.22, 0.8], a: 0.025, d: 0.35, s: 0.55, r: 0.15, gl: 0.025, ec: 0.16, rv: 0.1, lv: 0.14 },
    ldCoast: { o: [['sawtooth', 0, -7], ['sawtooth', 0, 7], ['triangle', -12, 0, 0.28]], flt: ['lowpass', 3600, 1500, 0.22, 0.8], a: 0.014, d: 0.32, s: 0.4, r: 0.12, ec: 0.19, rv: 0.1, lv: 0.105 },
    ldCloud: { o: [['ak_fmsynth_0008'], ['triangle', -12, 5, 0.5]], flt: ['lowpass', 1700, 3700, 0.16, 1.2], a: 0.018, d: 0.25, s: 0.42, r: 0.11, ec: 0.17, rv: 0.07, lv: 0.13 },
    ldRobot: { o: [['sawtooth'], ['square', -12, 0, 0.65]], form: 1, a: 0.012, d: 0.24, s: 0.65, r: 0.08, gl: 0.025, ec: 0.12, rv: 0.06, lv: 0.13 },
    ldTurbo: { o: [['sawtooth', 0, -4], ['square', 0, 4, 0.35]], flt: ['lowpass', 3200, 1250, 0.18, 1.8], a: 0.01, d: 0.24, s: 0.46, r: 0.1, ec: 0.16, rv: 0.06, lv: 0.115 },
    chFrench: { o: [['sawtooth', 0, -4], ['sawtooth', 0, 4]], flt: ['lowpass', 2800, 750, 0.16, 1.3], a: 0.009, d: 0.18, s: 0.12, r: 0.06, ec: 0.13, rv: 0.05, lv: 1.2, holdTime: 1.5, str: 0.001 },
    chRally: { o: [['pulse'], ['sawtooth', 0, 4, 0.45]], flt: ['lowpass', 3300, 800, 0.12, 1.8], a: 0.008, d: 0.16, s: 0.15, r: 0.07, ec: 0.16, rv: 0.07, lv: 1.1, holdTime: 1.4, str: 0.002 },
    pianoDrive: { smp: 'piano', o: [['triangle']], flt: ['lowpass', 3600, 2300, 0.45, 0.7], a: 0.012, d: 1.2, s: 0.48, r: 0.28, rv: 0.16, ec: 0.1, lv: 16, holdTime: 6, str: 0.005 },
    pianoHouse: { smp: 'rhodes', o: [['triangle']], flt: ['lowpass', 4200, 2400, 0.35, 0.7], a: 0.009, d: 0.7, s: 0.4, r: 0.18, rv: 0.12, ec: 0.13, lv: 3.8, holdTime: 3.5, str: 0.004 },
    leadSilk: { o: [['sawtooth', 0, -6], ['sawtooth', 0, 6], ['triangle', -12, 0, 0.4]], flt: ['lowpass', 2000, 3000, 0.2, 0.65], a: 0.035, d: 0.5, s: 0.7, r: 0.18, leg: 0.035, ec: 0.2, rv: 0.15, lv: 0.11 },
    voiceSilk: { smp: 'oohs', o: [['triangle']], flt: ['lowpass', 2100, 1700, 0.3, 0.7], a: 0.12, s: 0.9, r: 0.3, leg: 0.09, gl: 0.09, rv: 0.32, ec: 0.14, lv: 1.55 },
    leadClean: { smp: 'gtClean', o: [['triangle']], flt: ['lowpass', 4000, 2800, 0.3, 0.7], a: 0.014, d: 0.8, s: 0.65, r: 0.2, ec: 0.19, rv: 0.18, lv: 1.1, gl: 0.025 },
    leadRhodes: { smp: 'rhodes', o: [['sine']], flt: ['lowpass', 3800, 2500, 0.3, 0.7], a: 0.02, d: 0.85, s: 0.45, r: 0.22, ec: 0.18, rv: 0.14, lv: 0.9 },
    leadBrass: { smp: 'synBrass', o: [['sawtooth']], flt: ['lowpass', 6200, 4200, 0.22, 0.8], a: 0.015, d: 0.38, s: 0.65, r: 0.14, ec: 0.12, rv: 0.1, lv: 1.2 },
    leadOverdrive: { smp: 'gtOver', o: [['sawtooth']], flt: ['lowpass', 6800, 4800, 0.25, 0.7], a: 0.012, d: 0.6, s: 0.7, r: 0.14, gl: 0.025, ec: 0.14, rv: 0.11, lv: 1.25 },
    hardStab: { o: [['pulse'], ['sawtooth', 0, 4, 0.45]], flt: ['lowpass', 6500, 2800, 0.12, 0.9], a: 0.005, d: 0.16, s: 0.18, r: 0.07, ec: 0.1, rv: 0.05, lv: 0.12, holdTime: 2, str: 0.001 },
    ldEuro: { o: [['sawtooth', 0, -9], ['square', 0, 9, 0.6]], flt: ['lowpass', 3200, 1800, 0.2, 1], a: 0.01, d: 0.3, s: 0.7, ec: 0.3, rv: 0.25, lv: 0.1 }, // gimmick d'eurodance
    ldGtr: { o: [['sawtooth', 0, -5], ['sawtooth', 0, 5]], s: 0.9, vib: [5.5, 16, 0.15], gl: 0.05, bus: 'fuzz', lv: 0.2 }, // distorted guitar
    ldSiren: { o: [['triangle'], ['square', 0, 0, 0.3]], flt: ['lowpass', 3000, 3000, 1, 0.7], s: 1, gl: 0.15, ec: 0.3, lv: 0.1 },
    ldVox: { o: [['vox']], unison: 2, sp: 8, a: 0.02, d: 0.2, s: 0.5, rv: 0.3, ec: 0.3, lv: 0.16 }, // chopped voice
    ldTri: { o: [['triangle']], a: 0.02, s: 0.8, vib: [5, 8, 0.2], rv: 0.35, ec: 0.3, lv: 0.14 },
    ldStr: { o: [['sawtooth']], unison: 3, sp: 12, a: 0.08, s: 1, r: 0.15, flt: ['highpass', 500, 500, 1, 0.7], ch: 0.5, rv: 0.3, lv: 0.07 },    // sampled instruments (smp: name in instruments.js; o: the oscillators played while the instrument is not decoded; smpLv: sample level)
    ldEwiSoft: { o: [['reed'], ['sine', 0, 0, 0.4]], a: 0.07, flt: ['lowpass', 1300, 2400, 0.25, 1.5], s: 0.9, r: 0.18, leg: 0.07, vib: [5, 9, 0.3], gl: 0.09, rv: 0.3, ch: 0.3, lv: 0.13 }, // softened wind controller: tied notes that glide, slower attack and filter
    rhodesSoft: { smp: 'rhodes', o: [['sine']], flt: ['lowpass', 2600, 1800, 0.4, 0.7], d: 2, s: 0.6, r: 0.3, ch: 0.4, rv: 0.28, pan: -0.2, lv: 5, str: 0.012 }, // recorded electric piano, softened
    gtCocotte: { smp: 'gtMute', o: [['pulse']], flt: ['highpass', 300, 300, 1, 0.7], d: 0.3, s: 0.5, r: 0.06, pan: 0.35, lv: 2.8, str: 0.01 }, // real muted guitar
    voiceOohs: { smp: 'oohs', o: [['vox']], a: 0.05, s: 1, r: 0.25, leg: 0.06, gl: 0.06, vib: [5.2, 8, 0.35], rv: 0.4, ec: 0.25, lv: 1.85 }, // recorded voice without words
    ldGuitar: { smp: 'gtDist', o: [['sawtooth']], flt: ['lowpass', 4500, 3000, 0.3, 0.7], a: 0.005, s: 1, r: 0.12, vib: [5.5, 14, 0.3], gl: 0.03, ec: 0.25, rv: 0.25, lv: 1.13 }, // recorded distorted guitar
    brassShort: { smp: 'synBrass', o: [['sawtooth']], flt: ['lowpass', 3200, 900, 0.15, 2], d: 0.25, s: 0.3, r: 0.08, rv: 0.2, pan: -0.15, lv: 8, str: 0.004 }, // short synth brass chord
    pizzSeq: { smp: 'pizz', o: [['triangle']], d: 0.3, s: 0.6, ec: 0.3, rv: 0.25, pan: 0.2, lv: 3.75 }, // plucked strings in sequence
    gtSat: { smp: 'gtOver', o: [['sawtooth']], d: 0.2, s: 0.6, r: 0.06, pan: -0.3, lv: 10, str: 0.008 }, // recorded crunch guitar, rhythm
    gtCleanLd: { smp: 'gtClean', o: [['triangle']], d: 0.6, s: 0.4, r: 0.1, ch: 0.4, rv: 0.25, pan: 0.3, lv: 14, str: 0.009 }, // recorded clean guitar
    vibraArp: { smp: 'vibra', o: [['sine']], d: 0.5, s: 0.5, r: 0.2, ec: 0.25, rv: 0.25, pan: 0.25, lv: 11.5 }, // vibraphone arpeggio
    chorusLd: { smp: 'chorus', o: [['vox']], a: 0.06, s: 1, r: 0.3, leg: 0.07, gl: 0.06, rv: 0.4, ec: 0.2, lv: 1.67 }, // recorded choir, tied theme
    voiceChopped: { smp: 'oohs', o: [['vox']], a: 0.005, d: 0.15, s: 0.4, r: 0.05, ec: 0.3, rv: 0.25, lv: 1.1 }, // recorded voice, chopped short
    pianoAc: { smp: 'piano', o: [['triangle']], d: 2, s: 0.5, r: 0.25, rv: 0.22, ch: 0.15, lv: 13.8, str: 0.008 }, // recorded grand piano
    stringsSustained: { smp: 'ropes', o: [['sawtooth']], a: 0.15, s: 1, r: 0.4, rv: 0.4, ch: 0.2, lv: 15.9 }, // recorded string ensemble
    chorusPad: { smp: 'chorus', o: [['vox']], a: 0.3, s: 1, r: 0.5, rv: 0.5, lv: 15.5 }, // recorded choir as a pad
    brassStab: { smp: 'brassSec', o: [['sawtooth']], a: 0.01, d: 0.3, s: 0.6, r: 0.1, rv: 0.2, lv: 14, str: 0.003 }, // recorded brass section
    slapS: { smp: 'slap', o: [['pulse']], d: 0.4, s: 0.6, r: 0.05, lv: 5.7 }, // real slapped bass
    bassFingerS: { smp: 'bassFinger', o: [['triangle']], d: 0.5, s: 0.7, r: 0.06, lv: 15.2 }, // real finger-played electric bass
    saxAltoLd: { smp: 'altoSax', o: [['reed']], a: 0.02, s: 1, r: 0.15, vib: [5, 12, 0.3], rv: 0.3, ec: 0.15, lv: 0.54 }, // recorded alto saxophone
    saxTenorLd: { smp: 'tenorSax', o: [['reed']], a: 0.02, s: 1, r: 0.15, vib: [5, 12, 0.3], rv: 0.28, ec: 0.12, lv: 0.53 }, // recorded tenor saxophone
    trompetteLd: { smp: 'trumpet', o: [['sawtooth']], a: 0.02, s: 1, r: 0.12, vib: [5.5, 10, 0.3], rv: 0.28, ec: 0.15, lv: 1.15 }, // recorded trumpet
    fluteLd: { smp: 'flute', o: [['sine']], a: 0.04, s: 1, r: 0.2, vib: [5, 10, 0.35], rv: 0.35, ec: 0.25, lv: 1.15 }, // recorded flute
    panFluteLd: { smp: 'panFlute', o: [['sine']], a: 0.03, s: 1, r: 0.2, vib: [5, 8, 0.3], rv: 0.35, ec: 0.25, lv: 1.39 }, // recorded panpipe
    steelLd: { smp: 'steel', o: [['sine']], d: 0.8, s: 0.5, r: 0.2, rv: 0.3, ec: 0.3, lv: 4.4 }, // recorded steel drum
    bNeuro: { o: [['ak_distorted_0015', 0, -10], ['ak_fmsynth_0022', 0, 10], ['sine', -12, 0, 0.8]], flt: ['lowpass', 350, 1400, 0.12, 5], d: 0.3, s: 0.8, r: 0.06, bus: 'sat', lv: 0.66 }, // neurofunk bass: two captured waves that grind, filter opening on each note
  };
  // sung voice (sing): a rich source goes through three vowel formants, the syllables (syl) follow each other from note to note; breath at the attack
  const FORM = { F: { a: [800, 1150, 2900], e: [400, 2000, 2800], i: [300, 2300, 3000], o: [450, 800, 2830], u: [325, 700, 2700] }, H: { a: [700, 1220, 2600], e: [400, 1700, 2600], i: [300, 2200, 2900], o: [450, 800, 2600], u: [325, 700, 2530] } };
  let syl = 0;
  // plucked string (Karplus-Strong): a vibrating string, computed once per pitch and per timbre then replayed (much more natural than a filtered wave);
  // ks: b brightness of the attack (0..1), t resonance duration (s), pos pluck point (0..0.5: near the bridge, more nasal)
  const KSC = new Map();
  function pluckString(f, k) {
    const sr = AC.sampleRate, N = Math.max(2, Math.round(sr / f)), cacheKey = sr + ':' + N + ':' + k.b + ':' + k.t + ':' + k.pos; let e = KSC.get(cacheKey); if (e) return e;
    const len = Math.ceil(sr * k.t), buf = AC.createBuffer(1, len, sr), out = buf.getChannelData(0), c = new Float32Array(N), rho = Math.pow(0.001, 1 / (k.t * f)), a = 0.15 + 0.8 * k.b, P = Math.round(N * k.pos);
    let lp = 0; for (let i = 0; i < N; i++) { lp += a * (Math.random() * 2 - 1 - lp); c[i] = lp; } // the pluck: a noise more or less dull
    if (P) { const c0 = c.slice(); for (let i = 0; i < N; i++) c[i] = c0[i] - c0[(i + P) % N]; } // plucked P samples from the bridge: some harmonics die out
    let pk = 1e-6; for (let i = 0; i < len; i++) { const j = i % N, y = c[j]; out[i] = y; c[j] = rho * 0.5 * (y + c[(j + 1) % N]); pk = Math.max(pk, Math.abs(y)); } // the string: each turn, a bit duller and a bit weaker
    for (let i = 0; i < len; i++) out[i] *= 0.5 / pk;
    if (KSC.size > 400) KSC.clear(); e = { buf, rate: f * (N + 0.5) / sr }; KSC.set(cacheKey, e); return e; // the loop lasts N + ½ samples: the playback speed corrects the pitch
  }
  function tone(pn, f, t, dur, vel, dest, from, ex = 1, sc = 0) { // from: pitch of the previous note, for the glide; ex: velocity (1 = normal), which also acts on brightness; sc: attack from below (cents)
    const P = PATCH[pn]; if (!P || vel < 0.002) return [];
    // played louder, the note is also brighter; drift: an analogue instrument is never exactly in tune to the cent; the vibrato comes in gradually
    vel *= ex; const a = P.a || 0.004, s = P.s || 0, r = P.r || 0.06, end = t + dur, ending = end + r * 2 + 0.05, g = AC.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + a); g.gain.setTargetAtTime(vel * s, t + a, (P.d || dur) / 3); g.gain.setTargetAtTime(0, end, r / 3);
    dest = P.bus === 'fuzz' ? dest.fz || fuzz : P.bus === 'sat' ? bsat : dest; g.connect(dest); // fuzz: the part's amp (a guitar no longer saturates with the others)
    let d = g;
    if (P.flt) { const [type, f0, f1, ft, q, kt] = P.flt, brightness = !menu && type === 'lowpass' ? ST[station].brightness || 1 : 1, k = (kt ? f : 1) * brightness * (type === 'highpass' ? 1 : ex ** 1.5); d = filt(type, Math.min(18000, f0 * k), q, g); d.frequency.setValueAtTime(Math.min(18000, f0 * k), t); d.frequency.exponentialRampToValueAtTime(Math.min(18000, f1 * k), t + Math.min(ft, dur)); }
    if (P.dist) d = shaper(P.dist, d); // per-voice drive retains the part's envelope, pan and mix controls
    if (P.sing) { const fm = FORM[P.sing][P.syl[syl++ % P.syl.length]], src = AC.createGain(); src.gain.value = 5;
      fm.forEach((fr, i) => src.connect(gain([1, 0.55, 0.25][i], filt('bandpass', fr, fr / [70, 90, 120][i], d)))); d = src;
      nz(t, 0.05, vel * 0.5, src, 'highpass', 1500, 0.7); } // breath: the attack of a syllable
    if (P.form) { const x = filt('bandpass', 500, 5, g), y = filt('bandpass', 1100, 5, g); d = AC.createGain(); d.gain.value = 3; d.connect(x); d.connect(y);
      x.frequency.setValueAtTime(500, t); x.frequency.linearRampToValueAtTime(800, t + dur * 0.5); y.frequency.setValueAtTime(1100, t); y.frequency.linearRampToValueAtTime(1500, t + dur * 0.5); }
    let mod, m; const srcs = [], fr = []; // sources to extend and oscillators to glide when the next note is tied
    if (P.fm) { m = AC.createOscillator(); const dev = P.fm[1] * f * P.fm[0]; mod = AC.createGain(); m.frequency.setValueAtTime(f * P.fm[0], t);
      mod.gain.setValueAtTime(dev, t); mod.gain.setTargetAtTime(dev * P.fm[3], t, P.fm[2] / 3); m.connect(mod); m.start(t); m.stop(ending); srcs.push(m); }
    const os = [], U = P.unison || 1, lv = 1 / Math.sqrt(P.o.length * U), drift = (Math.random() - 0.5) * 5;
    if (P.ks) { const c = pluckString(f, P.ks), o = AC.createBufferSource(); o.buffer = c.buf; o.playbackRate.value = c.rate; o.detune.value = drift; o.connect(gain(1, d)); o.start(t); o.stop(Math.min(ending, t + P.ks.t)); os.push(o); srcs.push(o); }
    const B = P.smp && ins[P.smp], ks = Object.keys(B || {}); let smpOk = false;
    if (ks.length) { const m = 69 + 12 * Math.log2(f / 440), k = ks.reduce((a, b) => Math.abs(b - m) < Math.abs(a - m) ? b : a), o = AC.createBufferSource(), rate = f / (440 * 2 ** ((k - 69) / 12)); // the nearest recorded note, transposed
      o.buffer = B[k]; o.detune.value = drift; o.playbackRate.setValueAtTime(from && P.gl ? rate * from / f : sc ? rate * 2 ** (-sc / 1200) : rate, t); if ((from && P.gl) || sc) o.playbackRate.exponentialRampToValueAtTime(rate, t + (from && P.gl ? P.gl : sc > 60 ? 0.12 : 0.07));
      o.connect(gain(P.smpLv || 1, d)); o.start(t); o.stop(ending); os.push(o); srcs.push(o); fr.push([{ frequency: o.playbackRate }, rate / f]); smpOk = true; }
    if (!(P.ks || smpOk) || P.using) for (const [w, semi = 0, cents = 0, olv0 = 1] of P.o) for (let u = 0; u < U; u++) { const olv = olv0 * (P.ks || smpOk ? P.using : 1); // with: the plucked string (or the sample) mixed with the timbre's oscillators, at this level; without a decoded sample, the oscillators alone
      const o = AC.createOscillator(), fo = f * 2 ** (semi / 12); if (W[w]) o.setPeriodicWave(W[w]); else o.type = w;
      o.frequency.setValueAtTime(fo, t); o.detune.value = drift + cents + (U > 1 ? (u / (U - 1) - 0.5) * 2 * P.sp : 0);
      if (from && P.gl) { o.frequency.setValueAtTime(fo * from / f, t); o.frequency.exponentialRampToValueAtTime(fo, t + P.gl); }
      else if (sc) { o.frequency.setValueAtTime(fo * 2 ** (-sc / 1200), t); o.frequency.exponentialRampToValueAtTime(fo, t + 0.07); }
      if (mod) mod.connect(o.frequency);
      o.connect(gain(olv * lv, d)); o.start(t); o.stop(ending); os.push(o); srcs.push(o); fr.push([o, fo / f]);
    }
    if (P.vib) { const l = AC.createOscillator(), lg = AC.createGain(); l.frequency.value = P.vib[0]; lg.gain.setValueAtTime(0, t + P.vib[2]); lg.gain.linearRampToValueAtTime(P.vib[1], t + P.vib[2] + 0.45); l.connect(lg); for (const o of os) lg.connect(o.detune); l.start(t); l.stop(ending); srcs.push(l); }
    srcs[srcs.length - 1].out = g; // the last one pushed is never the first to end
    if (P.nz) nz(t, P.nz[4], vel * P.nz[3], dest, P.nz[0], P.nz[1], P.nz[2]);
    // tied note (leg timbres): the same voice glides to the next note without re-attacking or changing syllable; returns the voice, to tie again; a repeated same note marks a slight dip, like a new syllable
    os.ending = end; os.f = f; os.pn = pn; os.tieNext = (f2, t2, d2, v2) => { const gl = P.leg > 0 && P.leg !== 1 ? P.leg : 0.03, e2 = t2 + d2, same = Math.abs(f2 / os.f - 1) < 0.01; os.f = f2;
      const tg = t2 - gl * 0.6; for (const [o, k] of fr) o.frequency.setTargetAtTime(f2 * k, tg, gl); if (m) m.frequency.setTargetAtTime(f2 * P.fm[0], tg, gl);
      g.gain.cancelScheduledValues(t2); if (same) g.gain.setTargetAtTime(v2 * 0.72, t2, 0.02); g.gain.setTargetAtTime(v2 * Math.max(s, 0.3), t2 + (same ? 0.05 : 0), 0.08); g.gain.setTargetAtTime(0, e2, r / 3);
      for (const x of srcs) x.stop(e2 + r * 2 + 0.05); os.ending = e2; return os; };
    return os;
  }

  // ---------- batteries ----------
  // A kit: smp recorded TR-808 sounds · kick kf→ke in ks s, hold kd, click kc (filtered at kcf), kdr saturated · snare: tones sT
  // (hold sTd), noise sN [type, f, Q] (hold sNd), reverb gate cut dead · hi-hats: hM metallic or noise, hF high-pass,
  // hD / hO closed / open hold · rate pitch · crunch everything goes through the saturation · hum human feel (s) · fill restart · tom, tomD · room reverb
  const KIT = {
    k808: { smp: 1, fill: 'roll', room: 0.03 },
    k909: { kf: 210, ke: 46, ks: 0.055, kd: 0.34, kc: 0.5, sT: [185, 330], sTd: 0.08, sN: ['highpass', 2000, 0.7], sNd: 0.17, hM: 1, hF: 8500, hD: 0.04, hO: 0.24, fill: 'roll', room: 0.08 },
    dur: { kf: 190, ke: 44, ks: 0.07, kd: 0.28, kc: 0.3, kdr: 1, sT: [200], sTd: 0.05, sN: ['bandpass', 1800, 0.7], sNd: 0.2, gate: 1, hM: 1, hF: 7000, hD: 0.03, hO: 0.18, fill: 'toms', tom: [150, 110, 80], tomD: 0.3, room: 0.15 }, // 80s drum machine, snare cut dead
    lin: { kf: 160, ke: 52, ks: 0.04, kd: 0.2, kc: 0.45, sT: [210, 300], sTd: 0.06, sN: ['bandpass', 2400, 0.6], sNd: 0.18, gate: 1, hM: 0, hF: 8000, hD: 0.03, hO: 0.2, fill: 'toms', tom: [200, 150, 105], tomD: 0.28, room: 0.2 },
    ind: { kf: 260, ke: 75, ks: 0.05, kd: 0.2, kc: 0.2, kdr: 1, sT: [], sTd: 0.05, sN: ['highpass', 1200, 0.5], sNd: 0.14, crunch: 1, hM: 1, hF: 4000, hD: 0.025, hO: 0.1, room: 0.2 },
    acous: { kf: 130, ke: 58, ks: 0.025, kd: 0.16, kc: 0.4, kcf: 3000, sT: [200, 285], sTd: 0.07, sN: ['bandpass', 4200, 0.6], sNd: 0.2, hM: 0, hF: 7500, hD: 0.035, hO: 0.3, hum: 0.008, fill: 'toms', tom: [230, 170, 120], tomD: 0.2, room: 0.2 },
    rock: { kf: 110, ke: 48, ks: 0.035, kd: 0.26, kc: 0.5, kcf: 2500, sT: [180, 250], sTd: 0.1, sN: ['bandpass', 3200, 0.5], sNd: 0.28, hM: 0, hF: 6000, hD: 0.06, hO: 0.4, hum: 0.008, fill: 'toms', tom: [190, 140, 95], tomD: 0.3, room: 0.45 },
    brk: { kf: 150, ke: 60, ks: 0.03, kd: 0.14, kc: 0.5, sT: [220, 320], sTd: 0.06, sN: ['bandpass', 3600, 0.6], sNd: 0.13, crunch: 1, hM: 0, hF: 6500, hD: 0.03, hO: 0.2, fill: 'brk', room: 0.12 }, // chopped and dirtied breakbeat
    dnb: { kf: 165, ke: 62, ks: 0.025, kd: 0.11, kc: 0.5, sT: [220, 320], sTd: 0.05, sN: ['bandpass', 3600, 0.6], sNd: 0.1, rate: 1.35, crunch: 1, hM: 0, hF: 8000, hD: 0.025, hO: 0.16, fill: 'brk', room: 0.15 },
    disco: { kf: 120, ke: 55, ks: 0.02, kd: 0.12, kc: 0.45, kcf: 3500, sT: [210, 300], sTd: 0.05, sN: ['bandpass', 4800, 0.6], sNd: 0.14, hM: 1, hF: 9000, hD: 0.04, hO: 0.32, hum: 0.005, fill: 'toms', tom: [260, 200, 150], tomD: 0.15, room: 0.15 },
  };
  // raw recorded instruments, for the music editor: a "e_<name>" timbre per instrument of instruments.js. shortcut: levels (lv) not measured, to set per timbre if a station in the repo adopts one
  for (const n of window.INS_LABELS || Object.keys(window.INS || {})) PATCH['e_' + n] = { smp: n, o: [['triangle']], a: 0.005, d: 2, s: 0.7, r: 0.15, rv: 0.2, lv: 2.5 };
  const smp = {};
  // a station's kit: its drum machine, completed by its own sounds (st.drumset: snare, hi-hat…), redone if the editor changes either
  const kitOf = st => { if (!st.drumset) return KIT[st.kit] || KIT.k909; const de = st.kit + JSON.stringify(st.drumset); return st.Kb && st.Kb.de === de ? st.Kb : (st.Kb = { ...(KIT[st.kit] || KIT.k909), ...st.drumset, de }); };
  // the MP3s (src/audio/tracks/, packed by tools/music.py): decoded only for the map in play (~30 MB each)
  const tracks = {}, tracksP = {};
  const loadTrack = n => tracksP[n] || (tracksP[n] = new Promise(ok => { if (typeof document === 'undefined') return ok(); const s = document.createElement('script'); s.src = HERE + 'tracks/' + n + '.js'; s.onload = s.onerror = ok; document.head.appendChild(s); })
    .then(() => AC.decodeAudioData(bytes(window.TRACKS[n]))).then(b => { delete window.TRACKS[n]; if (tracksP[n]) tracks[n] = b; }).catch(() => { delete tracksP[n]; })); // not arrived: the station stays silent, the next loadRadios tries again
  // sampled instruments (smp timbre, see instruments.js): decoded only for the stations in play (decoded, an instrument weighs ~6 MB)
  const ins = {}, insP = {};
  // the notes (instruments-notes.js, 3.7 MB compressed) only come for a score: in the meantime the timbres play their oscillators (o)
  let notesP = null, recent = [];
  const notes = () => notesP || (notesP = new Promise(ok => { if (typeof document === 'undefined') return ok(); const s = document.createElement('script'); s.src = 'src/audio/instruments-notes.js'; s.onload = s.onerror = ok; document.head.appendChild(s); }));
  function loadRadios(...radios) {
    recent = radios; const scores = radios.flat().filter(x => !filed(x));
    if (AC && !window.INS && scores.length) return notes().then(() => window.INS && loadRadios(...recent)); // the stations may have changed during the download
    if (!AC) return Promise.resolve(); const j = JSON.stringify(scores), labels = new Set(Object.keys(PATCH).filter(k => PATCH[k].smp && j.includes('"' + k + '"')).map(k => PATCH[k].smp));
    if (radios.length === 1) for (const n of Object.keys(ins)) if (!labels.has(n)) { delete ins[n]; delete insP[n]; }
    const files = new Set([...radios.flat(), MENU].filter(filed).map(x => x.file));
    if (radios.length === 1) for (const n of Object.keys(tracksP)) if (!files.has(n)) { delete tracks[n]; delete tracksP[n]; }
    return Promise.all([...files].map(loadTrack).concat([...labels].filter(n => INS[n]).map(n => insP[n] || (insP[n] = Promise.all(Object.entries(INS[n]).map(([m, b64]) => new Promise(ok => // a decoding already started is awaited, not restarted
      AC.decodeAudioData(bytes(b64), b => { (ins[n] = ins[n] || {})[m] = b; ok(); }, ok))))))));
  }
  function hitS(name, t, vol, dur = 0, rate = 1, dest = drumG) { // dur: cuts the sound with a fade (the 808 kick rings 1.5 s); rate: playback pitch
    const b = smp[name]; if (!b || vol < 0.002) return !!b;
    vol *= 0.6 * (/^(cp|clp)/.test(name) ? 0.6 : 1); // the recordings are louder than the synthesised sounds; the claps, even more present
    const s = AC.createBufferSource(), gn = s.out = gain(vol, dest); s.buffer = b; s.playbackRate.value = rate; s.connect(gn); s.start(t);
    if (dur) { gn.gain.setValueAtTime(vol, t + dur * 0.6); gn.gain.linearRampToValueAtTime(0, t + dur); s.stop(t + dur + 0.02); }
    return true;
  }
  const dd = K => K.crunch ? kdrv : drumG;
  function dKick(t, v, K) {
    if (K.smp && hitS(v > 0.75 ? 'bdL' : 'bd', t, v, v > 0.75 ? 0.42 : 0.3)) return;
    if (K.smp) K = KIT.k909;
    const o = osc('sine', K.kf, t, K.kd, v, K.kdr || K.crunch ? kdrv : drumG); o && o.frequency.exponentialRampToValueAtTime(K.ke, t + K.ks);
    nz(t, 0.012, v * K.kc, drumG, 'lowpass', K.kcf || 5000);
  }
  function dClap(t, v) { for (let i = 0; i < 3; i++) nz(t + i * 0.011, 0.02, v * 0.6, drumG, 'bandpass', 1300, 1.5); nz(t + 0.033, 0.16, v * 0.7, drumG, 'bandpass', 1300, 1.2); }
  // recorded snare and hi-hat, chosen per station (st.drumset, which completes the kit): sS snare, sG its ghost note, cS clap, rS rim shot, sR playback pitch;
  // hS closed hi-hat, hA accent, hOo open, hR pitch. Names: those of PERC (instruments.js) or of the 808 (sd, cp, ch, oh)
  function dSnare(t, v, K, c = 'x') { // x snare · g ghost note · c clap · r rim shot
    if (c === 'g') v *= 0.3;
    const sn = c === 'c' ? K.cS : c === 'r' ? K.rS : c === 'g' ? K.sG || K.sS : K.sS;
    if (sn && hitS(sn, t, v * (c === 'r' ? 0.5 : 0.9) * (K.sV || 1), 0, (K.sR || 1) * (1 + (Math.random() - 0.5) * 0.02))) return; // each hit slightly different
    if (c === 'r') { osc('triangle', 1750, t, 0.03, v * 0.5, drumG); nz(t, 0.015, v * 0.4, drumG, 'bandpass', 3500, 2); return; }
    if (K.smp && hitS(c === 'c' ? 'cp' : 'sd', t, v * 0.9)) return;
    if (c === 'c') return dClap(t, v);
    if (K.smp) K = KIT.k909;
    const rt = K.rate || 1;
    for (const f of K.sT) { const o = osc('triangle', f * rt, t, K.sTd, v * 0.5, dd(K)); o && o.frequency.exponentialRampToValueAtTime(f * rt * 0.7, t + K.sTd); }
    nz(t, K.sNd, v * 0.8, dd(K), K.sN[0], K.sN[1] * rt, K.sN[2]);
    if (K.gate) { const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = nbuf; s.loop = true; s.connect(filt('bandpass', 1500, 0.6, g)); g.connect(drumG); s.out = g;
      g.gain.setValueAtTime(v * 0.4, t); g.gain.setValueAtTime(v * 0.4, t + 0.17); g.gain.linearRampToValueAtTime(0, t + 0.2); s.start(t, Math.random()); s.stop(t + 0.22); }
  }
  function dHat(t, v, K, c) { // x closed · X accent · o open · r ride cymbal · b ride bell
    const ride = c === 'r' || c === 'b', lv = v * (c === 'X' ? 0.36 : c === 'o' ? 0.4 : c === 'x' ? 0.21 : 0.2);
    const hn = c === 'o' ? K.hOo : c === 'X' ? K.hA || K.hS : K.hS;
    const hd = K.crunch ? kdrv : hatG;
    if (!ride && hn && hitS(hn, t, lv * 1.1 * (K.hV || 1), c === 'o' ? K.hO * 1.6 : 0, (K.hR || 1) * (1 + (Math.random() - 0.5) * 0.03), hd)) return;
    if (K.smp && !ride && hitS(c === 'o' ? 'oh' : 'ch', t, lv * 1.1, 0, 1, hd)) return;
    if (K.smp) K = KIT.k909;
    const dec = c === 'o' ? K.hO : c === 'r' ? 0.45 : c === 'b' ? 0.3 : K.hD, metal = K.hM || ride;
    nz(t, dec, lv * (metal ? 0.7 : 1.3), ride ? drumG : hd, 'highpass', ride ? (c === 'b' ? 3500 : 5200) : K.hF, 0.8, metal ? mbuf : nbuf);
    if (c === 'b') osc('triangle', 3900, t, 0.25, lv * 0.25, drumG);
  }
  function dTom(t, v, f, d) { const o = osc('sine', f * 1.5, t, d, v, drumG); o && o.frequency.exponentialRampToValueAtTime(f, t + d * 0.4); nz(t, 0.02, v * 0.3, drumG, 'bandpass', 1200, 1); }
  function dPerc(t, v, K, c) { // c bell · v clave · h l congas · m shaker · t tambourine · 1 2 3 toms · k metal · y crowd "hey!"
    if (c === 'c') { if (K.smp && hitS('cb', t, v * 0.18)) return; const e = env(drumG, t, 0.16, v * 0.14), b = filt('bandpass', 900, 1.5, e); for (const f of [540, 800]) { const o = AC.createOscillator(); o.type = 'square'; o.frequency.value = f; o.out = e; o.connect(b); o.start(t); o.stop(t + 0.2); } }
    else if (c === 'v') osc('sine', 2500, t, 0.03, v * 0.2, drumG);
    else if (c === 'h' || c === 'l') { const f = c === 'h' ? 340 : 230, o = osc('sine', f, t, c === 'h' ? 0.12 : 0.18, v * 0.3, drumG); o && o.frequency.exponentialRampToValueAtTime(f * 0.85, t + 0.08); nz(t, 0.01, v * 0.15, drumG, 'bandpass', 2000, 1); }
    else if (c === 'm') nz(t, 0.06, v * 0.1, drumG, 'highpass', 6500, 0.7, nbuf, 0.02);
    else if (c === 't') { nz(t, 0.09, v * 0.1, drumG, 'highpass', 9000, 0.7, mbuf); nz(t, 0.05, v * 0.06, drumG, 'highpass', 7000); }
    else if (c === 'k') tone('fmMetal', 180, t, 0.3, v * 0.3, kdrv);
    else if (c === 'y') hey(t, v);
    else if (+c) dTom(t, v * 0.4, (K.tom || [200, 150, 105])[+c - 1], K.tomD || 0.25);
  }
  function hey(t, v) { // crowd "hey!": five slightly detuned and staggered men's voices, vowel "é" gliding towards "i"
    for (let i = 0; i < 5; i++) { const t0 = t + Math.random() * 0.03, f = 140 + Math.random() * 90, src = AC.createGain(), e = env(drumG, t0, 0.22, v * 0.09, 0.012), fs = FORM.H.e;
      fs.forEach((fr, j) => { const b = filt('bandpass', fr, fr / 60, gain([1, 0.6, 0.3][j], e)); src.connect(b); if (j === 1) b.frequency.linearRampToValueAtTime(2100, t0 + 0.18); });
      const o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 1.15, t0); o.frequency.exponentialRampToValueAtTime(f, t0 + 0.2); o.connect(src); o.out = e; src.gain.value = 4; o.start(t0); o.stop(t0 + 0.3);
      nz(t0, 0.04, v * 0.05, src, 'highpass', 1200); }
  }
  function dFill(t, i, n, K) { // end-of-section restart: i = step in the restart (0..n-1)
    const k = (i + 1) / n;
    if (K.fill === 'toms') { if (n === 4 || i % 2 === 0 || i >= n - 3) dTom(t, 0.3 + 0.25 * k, K.tom[Math.min(2, Math.floor(i * 3 / n))], K.tomD); if (i === 0) dSnare(t, 0.4, K); }
    else if (K.fill === 'brk') { if ('x.xx.x.x'[i % 8] === 'x') dSnare(t, 0.3 + 0.25 * k, K); if (i % 4 === 2) dKick(t, 0.7, K); }
    else dSnare(t, 0.2 + 0.35 * k, K);
  }
  function riser(t, dur, v = 0.22) { // noise rise: before the hot sector, and during the rise sections
    const s = AC.createBufferSource(), g = AC.createGain(), f = filt('bandpass', 400, 2, g);
    s.buffer = nbuf; s.loop = true; s.connect(f); g.connect(drumG);
    f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(7000, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 0.05);
    s.start(t); s.stop(t + dur + 0.1);
  }
  function crash(t = AC.currentTime, v = 1) { // impact: start, entry and exit of the hot sector, start of the chorus
    nz(t, 1.4, 0.28 * v, drumG, 'highpass', 4500);
    const o = osc('sine', 70, t, 0.7, 0.8 * v, drumG); o && o.frequency.exponentialRampToValueAtTime(30, t + 0.5);
  }
  // race finish: a cymbal hit, a held chord, then a phrase according to position (rising fanfare for the first, short rise for the podium, fall for the last)
  const arrival = pos => { if (!AC) return; cheers(true); const t = AC.currentTime; crash(t, 0.7); for (const n of [57, 64, 69, 73]) osc('triangle', hz(n), t, 1.8, 0.1, uiF);
    (pos === 1 ? [69, 73, 76, 81, 85, 88, 93] : pos < 4 ? [69, 73, 76, 81] : [69, 64, 60, 57]).forEach((n, i, a) => osc('square', hz(n), t + 0.15 + i * 0.1, i === a.length - 1 ? 0.9 : 0.4, 0.12, uiF)); };
  const stinger = (up, v = 1) => AC && (up ? [69, 73, 76, 81, 85] : [69, 64, 60, 57]).forEach((n, i) => osc('square', hz(n), AC.currentTime + i * 0.09, 0.5, 0.12 * v, uiF));

  // ---------- sequencer ----------
  // The sequencer only starts the passes of the track, each on the bar line where the previous one ends (its tail rings on underneath).
  // Silent during the countdown, it starts on GO. Last lap: a semitone higher, hence 6% faster (tempoFile keeps the beat grid on it).
  let track = null, fileIn, counting = false; // track: { file, src the current pass, g, end the step where the next pass starts }
  const step16 = st => 15 / st.bpm / (filed(st) && !menu ? 2 ** (TR / 12) : 1), pace = () => 15 / rec().bpm / S16; // pace: playback rate that keeps the record on the beat grid (last lap, DJ transition)
  function schedFile(st, s, t) {
    if (!tracks[st.file] || counting || (track && track.file === st.file && s < track.end)) return;
    if (track && track.file !== st.file) stopFile(t, 0.15);
    const at = menu ? s % (st.bars * 16) : 0; // the menu tune is picked up where it was
    if (!track) { track = { file: st.file, g: gain(1, fileIn) }; if (menu) { track.g.gain.setValueAtTime(0, t); track.g.gain.setTargetAtTime(1, t, 0.1); } else t0 = t; }
    const src = track.src = AC.createBufferSource(); src.buffer = tracks[st.file]; src.playbackRate.value = pace(); src.connect(track.g); src.start(t, at * S16); track.end = s + st.bars * 16 - at;
  }
  function stopFile(t, fade = 0.02) { if (!track) return; track.g.gain.setTargetAtTime(0, t, fade); track.src.stop(t + 0.3 + 4 * fade); track = null; }
  function tempoFile(t) { const st = ST[station], k = step16(st) / S16; if (!filed(st) || menu) return; S16 *= k; t0 = t - (t - t0) * k; nextT = t + (nextT - t) * k; if (track) track.src.playbackRate.setValueAtTime(pace(), t); }
  // A sixteenth-note step. The station gives a form (a sequence of 4-bar sections: intro, verses, chorus, break, rise…); each
  // section says which parts play and with which pattern variant (format: see RADIO in maps.js). The race adds to it: nothing but the
  // countdown tick; in the hot sector and on the last sector (big), parts marked "!" come in.
  // Race themes keep their written form. Older stations switch to the chorus, except the variation (e).
  // Nothing abrupt outside a race event: parts fade in, drums withdraw before a break and fade back in, the chorus
  // only starts at the beginning of a bar and only restarts at the end of a section; filters open slowly.
  // human feel: DR[p] the offset of part p, which drifts slowly (a musician is ahead or behind several notes in a row, never pure chance)
  const DR = {};
  function sched(s, t) {
    const st = rec(); if (filed(st)) return schedFile(st, s, t);
    const K = kitOf(st); t += (s & 1) * (st.sw || 0) * S16; // swing: the odd sixteenth notes drag
    const bar = s >> 4, q = s % 16, d = drums, fmi = (bar >> 2) % st.form.length, nxt = st.form[(fmi + 1) % st.form.length];
    if ((q === 0 && ((bar & 3) === 0 || mix > 0.5 || ending || boostL)) || (boostL && !bigS && q % 4 === 0)) { const b = !entering && (mix > 0.5 || ending || boostL); if (bigS && !b) exitAt = bar >> 2; bigS = b; } // the nitro is an action: it opens the chorus from the next beat // the hot-sector chorus comes in at the next bar and only restarts at the end of a section: never in the middle of a bar
    const big = bigS;
    let key = st.form[fmi]; if (big && !st.raceTheme && key !== 'e') key = st.hot;
    else if (exitAt === bar >> 2 && !st.sec[key].k) key = st.form[1]; // leaving the hot sector we fall back on a verse, never on a break: no hole // hot sector: the chorus, and its variation when the form reaches it
    if (EC.loopSec && st.sec[EC.loopSec]) key = EC.loopSec; EC.sec = key;
    const mxv = p => pv(st, p);
    const sec = st.sec[key], pr = st.prog[sec.P || 0], ch = pr.CH[bar % pr.CH.length], root = pr.ROOT[bar % pr.ROOT.length], pos = ((bar & 3) * 16 + q) / 64; // pos: progress through the section
    curRoot = root;
    // The new race arrangements keep the hook and rhythm audible from the first lap.
    const on = p => { const x = st[p] && sec[p]; return x && (!x.big || big) && !(lap === 0 && !big && !st.raceTheme && (p === 'l' || p === 'p')) ? x : null; }, pat = (v, x) => { const b = v[x.v % v.length]; return b[bar % b.length]; };
    // human feel (st.game, 1 by default, 0: machine): hj(p, place, j) the instant of a note of part p, at its place around the beat (s, the snare and the theme a little behind),
    // plus its slow drift and a little chance (±j/2); arc: the section breathes (it rises gradually, its first bar accented)
    const J = st.game == null ? 1 : st.game, hj = (p, place, j) => { DR[p] = (DR[p] || 0) * 0.85 + (Math.random() - 0.5) * j * 0.6; return Math.max(t - 0.004, t + J * (place + DR[p] + (Math.random() - 0.5) * j)); };
    const arc = 1 + J * (0.1 * pos - 0.05 + ((bar & 3) === 0 && q === 0 ? 0.05 : 0));
    const hum = (p, place, j) => K.hum ? hj(p, place, j) + Math.random() * K.hum : t + J * (Math.random() - 0.5) * 0.002; // an acoustic drum kit plays around the beat; a drum machine falls exactly on it
    // human feel of the instruments: velocity that follows the bar (strong beat, off-beat), a bit of chance on the strength (±), a bit of offset (s, doubled with an acoustic drum kit)
    const acc = q % 4 === 0 ? 1.08 : q % 2 === 0 ? 0.97 : 0.88, jit = a => 1 + (Math.random() - 0.5) * 2 * a, lt = j => t + (Math.random() - 0.5) * 2 * (K.hum ? 2 * j : j);
    const vch = pr.V ? pr.V[bar % pr.V.length] : ch; // the chord in the inversion closest to the previous one (see voice() in maps.js)
    const runSuite = st.sec[big && !st.raceTheme && nxt !== 'e' ? st.hot : nxt], dur = S16 * 16; // the coming section; duration of a bar
    const fillN = (bar & 3) === 3 && K.fill && sec.k && runSuite.k ? (nxt !== st.form[fmi] ? 8 : 4) : 0, fill = d && fillN && q >= 16 - fillN;
    if (q === 0) { // start of a bar: nothing comes in or goes out at once
      for (const p in strip) { const now = !!(st[p] && sec[p] && (!sec[p].big || big)), g = strip[p].in.gain; // a part coming in fades up over the bar
        if (st.sectionMix) {
          const level = st.sectionMix[key] && st.sectionMix[key][p];
          g.setTargetAtTime(now ? MX[p] * (level == null ? 1 : level) : 0, t, dur / 3);
        } else if (now && !was[p]) { g.cancelScheduledValues(t); g.setValueAtTime(MX[p] * 0.15, t); g.linearRampToValueAtTime(MX[p], t + dur * (p === 'b' ? 0.3 : 0.8)); } was[p] = now; }
      const kNow = !!(d && st.k && sec.k), g = drumF.gain;
      if (kNow && !was.k) { g.cancelScheduledValues(t); g.setValueAtTime(st.raceTheme ? 1 : 0.3, t); g.linearRampToValueAtTime(1, t + dur * 0.8); } // the drums come back with a fade
      else if (kNow && (bar & 3) === 3 && !runSuite.k) { g.cancelScheduledValues(t); g.setValueAtTime(1, t); g.linearRampToValueAtTime(0.25, t + dur); } // they withdraw on the last bar before a break
      else if (!kNow && was.k) { g.cancelScheduledValues(t); g.setValueAtTime(0.25, t); g.linearRampToValueAtTime(1, t + dur * 2); }
      was.k = kNow;
      secG.gain.setTargetAtTime(key === st.hot || key === 'e' ? 1 : (st.cv || 1) * (sec.k ? 1 : 1.6), t, dur / 3); // verses are raised towards the chorus level (cv, set per bar); sections without drums (intro, break) a bit more, so the dip stays soft
    }
    let x, c;
    if (d && (x = on('k')) && !fill && (c = pat(st.k, x)[q]) !== '.') {
      playNote('k', t); dKick(t, mxv('k') * lerp(0.5, 0.8, mix) * (c === 'g' ? 0.5 : 1), K);
      const p = st.pump == null ? 0.35 : st.pump; // pump: everything dips under the kick, more or less depending on the style
      if (p < 1) { duckG.gain.cancelScheduledValues(t); duckG.gain.setValueAtTime(p, t); duckG.gain.linearRampToValueAtTime(1, t + Math.min(st.pumpT || 0.24, S16 * 1.9)); }
    }
    if (d && (x = on('s')) && !fill && (c = pat(st.s, x)[q]) !== '.') playNote('s', t), dSnare(hum('s', 0.005, 0.004), mxv('s') * (big ? 0.5 : st.sMin || 0.34) * jit(0.06 * (1 + J)), K, c);
    if (fill && mxv('s') > 0) dFill(t, q - 16 + fillN, fillN, K);
    if (d && sec.roll && !((bar & 3) === 3 && q >= 14) && q % ((bar & 3) < 2 ? 4 : (bar & 3) < 3 ? 2 : 1) === 0) dSnare(t, mxv('s') * (0.12 + 0.4 * pos), K); // rise: roll that tightens
    if (d && sec.roll && (bar & 3) === 0 && q === 0) riser(t, S16 * 64, 0.18);
    if (d && sec.roll) lastRoll = bar;
    else if (d && (bar & 3) === 0 && q === 0 && lastRoll === bar - 1) crash(t, 0.7); // the drop: at the end of a rise, the cymbal (the sub drop that accompanied it bounced in the echo: removed)
    if (d && (bar & 3) === 0 && q === 0 && key === st.hot && lastFill === bar - 1) crash(t, 0.35); // chorus-entry cymbal, only after a drum restart
    if (fill) lastFill = bar;
    if (!d) { if (q % 4 === 2) dHat(t, 0.5, K, 'x'); } // only the tick during the countdown
    else if ((x = on('h')) && (c = pat(st.h, x)[q]) !== '.') playNote('h', t), dHat(hum('h', q % 2 ? -0.002 : 0, 0.005), mxv('h') * (big || lap === 2 ? 1 : 0.8) * 0.63 * (st.hn ? lerp(1, st.hn[q % 4], J) : 1 - J * [0, 0.3, 0.12, 0.22][q % 4]) * jit(0.12 * (1 + J)), K, c); // hi-hats at −4 dB on all stations (they dominated); drummer's accent: the full beat, the sixteenth between two lighter (st.hn: the velocities taken from the reference, per sixteenth of the beat)
    if (d && (x = on('p')) && (c = pat(st.p, x)[q]) !== '.') playNote('p', t), dPerc(hum('p', 0.003, 0.008), mxv('p') * jit(0.15), K, c);
    if (d && (x = on('b'))) { const rif = pat(st.b.v, x), rf = rif[q];
      if (rf != null && rf !== R) { let n = 1; while (q + n < 16 && rif[q + n] == null) n++; // held until the next note
        const P = PATCH[st.b.p], f = hz((st.bO || 0) + (st.bBy ? root + rf : justTune(root + rf, pr.OK[bar % pr.OK.length]))); playNote('b', t, S16 * n); tone(st.b.p, f, hj('b', 0.003, 0.004), S16 * n * (P.len || 0.9) * jit(0.1 * J), mxv('b') * lerp(0.27, 0.38, mix) * (P.lv || 1), strip.b.in, lastB, acc * arc * (q % 2 ? 1 - 0.12 * J : 1) * jit(0.06 * (1 + J))); lastB = f; } }
    else if (!d && q % 8 === 0) tone(st.b.p, hz(root + 12), t, S16 * 6, 0.25, strip.b.in);
    if (st.d && (!d || on('d'))) { const P = PATCH[st.d[0]];
      if (q === 0) { playNote('d', t, S16 * 16); for (const [i, n] of vch.entries()) tone(st.d[0], hz(n + (st.d[1] || 0)), hj('d', i * 0.01 * J, 0.008), S16 * 16.5, mxv('d') * 0.05 * (P.lv || 1), strip.d.in, 0, jit(0.05)); }
      strip.d.gate.gain.setValueAtTime(d && sec.gate && st.gate[q] === '.' ? 0.06 : 1, t); } // chopped pad (trance gate)
    for (const p of ['c', 'g']) if (d && (x = on(p)) && (c = pat(st[p].v, x)[q]) !== '.') { const P = PATCH[st[p].p];
      const rolling = q === 0 && !(P.str > 0.008) && Math.random() < 0.35 * J, sp = rolling ? 0.028 / (P.str || 0.004) : 0.7 + 0.6 * Math.random(); // broken chord: the chord as a fast arpeggio, from bass to treble
      const up = q % 2 === 1 && !rolling, ts = hj(p, 0, 0.006), ex = acc * arc * jit(0.08 * (1 + J)), ns = up ? [...vch].reverse() : vch; playNote(p, t); // strummed: upward on the beats, downward off-beat, each string a little after the other (P.str)
      ns.forEach((n, i) => tone(st[p].p, hz(n + 12 + (st[p + 'O'] || 0)), ts + i * (P.str || 0.004) * sp * jit(0.3), S16 * (P.holdTime || (P.s ? 1.6 : 3)), mxv(p) * (c === 'X' ? 0.065 : 0.045) * (P.lv || 1) * (1 - 0.06 * i), strip[p].in, 0, ex)); }
    if ((x = on('a')) && (c = pat(st.a.v, x)[q]) !== '.' && (d || q % 2 === 0)) playNote('a', t), tone(st.a.p, hz(ch[c % 4 % ch.length] + 12 + (c >= 4 ? 12 : 0) + (st.aO || 0)), hj('a', 0.002, 0.004), 0.2 * jit(0.15 * J), mxv('a') * (q % 4 === 0 ? 0.05 : 0.038) * (PATCH[st.a.p].lv || 1), strip.a.in, 0, arc * jit(0.1 * (1 + J))); // 0-3: chord notes; 4-7: at the octave
    if (d && (x = on('l'))) { const L = pat(st.l.v, x), N = L[q];
      if (N != null && N !== R) { let n = 1; while (q + n < 16 && L[q + n] == null) n++;
        // sung rather than tapped: a bit behind the beat, the first note of a phrase accented, long notes fuller, attacked from below every other time
        // and played: the velocity follows the pitch (higher a bit louder) and the section; a note followed by a silence is let go a little early, otherwise it ties into the next
        const No = N + (st.lO || 0), tl = hj('l', 0.008, 0.01), lv = mxv('l') * (PATCH[st.l.p].lv || 0.15) * (st.lV == null ? 1 : st.lV), ex = (q === 0 || L[q - 1] === R ? 1.1 : 1) * (0.9 + 0.1 * Math.min(1, n / 4)) * clamp(1 + J * 0.012 * (No - 74), 0.88, 1.12) * arc * jit(0.06 * (1 + J));
        const ld = S16 * n * (q + n < 16 && L[q + n] === R ? 1 - J * (0.1 + 0.12 * Math.random()) : 1.05);
        const PL = PATCH[st.l.p], tied = PL.leg && voiceL && voiceL.pn === st.l.p && voiceL.ending > tl - 0.03 && voiceL.ending < tl + 1; playNote('l', t, S16 * n); // with no silence between two notes, a tied voice does not re-attack
        // ornaments: on a long note, sometimes a leaning note just before (the neighbour above, or below, taken from the scale and chord), or a note attacked from below (a guitar pulls its string a half-tone)
        const gt = PL.smp === 'gtDist' || PL.bus === 'sat' || PL.bus === 'fuzz', orn = !tied && !PL.sing && n >= 3 && Math.random() < 0.2 * J;
        if (orn && Math.random() < 0.5) { const ok = pr.OK[bar % pr.OK.length], dir = Math.random() < 0.65 ? 1 : -1; let g = No + dir; while (!ok.has(((g % 12) + 12) % 12)) g += dir; tone(st.l.p, hz(g), Math.max(0, tl - 0.06), 0.055, lv * 0.7, strip.l.in, 0, ex * 0.85); } // the neighbour taken from the scale and chord
        const sc = PL.sing || tied ? 0 : orn ? (gt ? 100 : 60) : n >= 3 && Math.random() < 0.5 ? 20 + 30 * Math.random() : 0;
        voiceL = tied ? voiceL.tieNext(hz(No), tl, ld, lv * ex) : tone(st.l.p, hz(No), tl, ld, lv, strip.l.in, PL.leg ? 0 : lastN && hz(lastN), ex, sc); lastN = No; // a sung voice attacks in tune: from below, it sounded out of tune
      } }
    if (driftL > 0.3) osc('sawtooth', hz(ch[(q * 2) % 3] + 24), t, 0.1, 0.07 * driftL, acid); // ligne acide tant qu'on glisse
    if (d && glisse) { // the glide stretches the music with its duration: roll that tightens and breath that rises, timed to the tempo (the bass thins out in audioFrame)
      if (q % (acquired ? 1 : 2) === 0) dSnare(t, 0.06 + 0.22 * tens, K);
      nz(t, S16 * 0.9, 0.025 + 0.05 * tens, drumG, 'bandpass', 800 * 8 ** tens, 2);
      if (acquired && !acqSaid) { acqSaid = true; dHat(t, 1, K, 'o'); tone('bell', hz(ch[0] + 24), t, 0.3, 0.09, strip.a.in); tone('bell', hz(ch[0] + 31), t + S16, 0.4, 0.09, strip.a.in); } // plateau: the glide fills the nitro gauge at full speed
    }
    if (st.sweep) swF.frequency.setTargetAtTime(big ? 16000 : 350 * 2 ** (3.6 * (0.5 - 0.5 * Math.cos(Math.PI * (s % 128) / 64))), t, big ? 0.6 : 0.15); // filter swept over 8 bars, wide open in the hot sector
    else swF.frequency.setTargetAtTime(sec.lo && !big ? 400 * 30 ** pos : 20000, t, 0.25); // filtered section: the low-pass opens over the course of the section
  }
  const justTune = (n, ok) => ok.has(((n % 12) + 12) % 12) ? n : ok.has(((n - 1) % 12 + 12) % 12) ? n - 1 : n + 1; // note set to the scale and chord of the bar: never a wrong bass note
  const lvl = () => { const st = rec(); return (menu ? 0.5 : 1) * (filed(st) ? FILE_VOL : st.vol == null ? 1 : st.vol); }; // the menu music plays at half its level, behind the first screens; vol: level of a score
  // guitar amp of each part (timbres bus: 'fuzz'): st.fz its attack (1 = the original saturation), st.mx its output level
  function retune(t, retain) { // guard: the editor changes a setting while listening, the sequencer does not restart from the beginning // (re)sets the sequencer, the bus and the mix slices to the station or to the menu loop
    const st = ST[station]; S16 = menu ? 15 / MENU.bpm : step16(st); if (!retain) { stopFile(t); t0 = nextT = t; stp = !menu && drums ? 64 : 0; lastN = lastB = 0; voiceL = null; } // in a race, a station picked up on the fly starts at the first verse, not at the intro
    if (!AC) return;
    // The race themes retain their drum transients; the older stations and the menu loop go through the hard compression they were mixed with. It works on the music alone:
    // on the master, a loud station pulled the engine down with it, by 6 to 15 dB. trim: takes back the gain the compressor adds by itself
    const soft = filed(rec()) || !menu && st.raceTheme, compression = soft ? [0, 1, 0, 0.003, 0.25] : [-24, 12, 30, 0.003, 0.25];
    musTrim.gain.cancelScheduledValues(t); musTrim.gain.setValueAtTime(soft ? 1 : 0.7, t);
    for (const [i, parameter] of ['threshold', 'ratio', 'knee', 'attack', 'release'].entries()) {
      musComp[parameter].cancelScheduledValues(t);
      musComp[parameter].setValueAtTime(compression[i], t);
    }
    const e = menu ? [3, 0.5] : st.echo || [3, 0.4], q = menu || filed(st) ? [0, 1000, 0, 0] : st.eq || [0, 1000, 0, 0];
    dly.delayTime.value = Math.min(0.95, S16 * e[0]); dlyFb.gain.value = e[1];
    const dv = menu ? 0 : st.drive || 0; busDry.gain.value = 1 - 0.7 * dv; busDrv.gain.value = 0.45 * dv; // saturation of the whole bus (saturated electro, industrial techno)
    if (!retain) { swF.frequency.cancelScheduledValues(t); swF.frequency.setValueAtTime(!menu && st.sweep ? 500 : 20000, t); } swF.Q.value = !menu && st.sweep ? 5 : 0.7;
    eqL.gain.value = q[0]; eqM.frequency.value = q[1]; eqM.gain.value = q[2]; eqH.gain.value = q[3]; // station colour: low, mid, high
    mrevG.gain.value = menu ? 0.6 : st.rev == null ? 0.2 : st.rev; drumRv.gain.value = menu ? 0 : (KIT[st.kit] || KIT.k909).room;
    const parts = menu ? {} : { b: st.b && st.b.p, d: st.d && st.d[0], c: st.c && st.c.p, g: st.g && st.g.p, a: st.a && st.a.p, l: st.l && st.l.p };
    for (const k in strip) { const P = PATCH[parts[k]] || {}, s = strip[k]; const E = menu ? {} : st, fx = (E.fx && E.fx[k]) || {}, tn = (E.toneFlt && E.toneFlt[k]) || 0; s.pan.pan.value = E.pan && E.pan[k] != null ? E.pan[k] : P.pan || 0; s.lp.frequency.value = tn < 0 ? 20000 * 0.015 ** -tn : 20000; s.hp.frequency.value = tn > 0 ? 20 * 100 ** tn : 20; /* tone: -1 dark (low-pass at 300 Hz) … +1 thin (high-pass at 2 kHz) */ s.fzIn.gain.value = 6 * (menu || st.fz == null ? 1 : st.fz); s.fzOut.gain.value = 0.3 * (!menu && st.mx && st.mx[k] != null ? st.mx[k] : 1); s.rv.gain.value = fx.rv != null ? fx.rv : P.rv || 0; s.ec.gain.value = fx.ec != null ? fx.ec : P.ec || 0; s.ch.gain.value = P.ch || 0; if (!retain) { s.gate.gain.cancelScheduledValues(t); s.gate.gain.setValueAtTime(1, t); } }
  }
  function quitGame() { // map changed from the menu: the music fades quickly; returns where the track is, for reprendre()
    if (!AC || !menu) return null; const t = AC.currentTime; tuneG.gain.cancelScheduledValues(t); tuneG.gain.setTargetAtTime(0, t, 0.03);
    return { stepSec: stp - (nextT - t) / S16, t: Date.now() };
  }
  function reprendre(m) { // after the reload: same spot in the track, allowing for the time elapsed; the filter opens in 2 s
    if (!AC || !menu || !m || !(Date.now() - m.t < 8000)) return; const t = AC.currentTime + 0.05;
    stp = Math.max(0, Math.ceil(m.stepSec + (Date.now() - m.t) / 1000 / S16)); nextT = t; t0 = t - stp * S16;
    tuneG.gain.cancelScheduledValues(t); tuneG.gain.setValueAtTime(0, t); tuneG.gain.linearRampToValueAtTime(lvl(), t + 0.5);
    swF.frequency.cancelScheduledValues(t); swF.frequency.setValueAtTime(300, t); swF.frequency.exponentialRampToValueAtTime(20000, t + 2);
  }
  function setStation(i) {
    if (dk) endMix(); mixDone = null;
    station = (((i | 0) % ST.length) + ST.length) % ST.length;
    if (!AC) { S16 = 60 / ST[station].bpm / 4; return; }
    const t = AC.currentTime; // mechanical car-radio key (press then release: dry click, case resonance), brief crackle, then the station
    keyPress(t); // the two-stage clack, first tried for the box, which the user kept for this button
    tuneG.gain.cancelScheduledValues(t); tuneG.gain.setValueAtTime(0, t); tuneG.gain.setValueAtTime(0, t + 0.36); tuneG.gain.linearRampToValueAtTime(lvl(), t + 0.46); // shortcut: the pads of the old station finish ringing after the static (1 s at most), to be cut by one bus per station if audible
    const f = nz(t + 0.14, 0.22, 0.2, V.ui, 'bandpass', 900, 2); if (f) { f.frequency.setValueAtTime(900, t + 0.14); f.frequency.exponentialRampToValueAtTime(3200, t + 0.24); f.frequency.exponentialRampToValueAtTime(1300, t + 0.36); }
    for (let k = 0; k < 3; k++) nz(t + 0.14 + Math.random() * 0.2, 0.012, 0.25, V.ui, 'highpass', 2000);
    if (!menu) retune(t + 0.38);
  }
  function drawStation() { // at each start: another station than the one just heard; no radio click, the player did not touch the knob
    if (dk || mixDone === M || ST.length < 2) return; // (a DJ transition has already brought its own)
    station = (station + 1 + (Math.random() * (ST.length - 1) | 0)) % ST.length;
    if (AC && !menu) { retune(AC.currentTime + 0.05); tuneG.gain.cancelScheduledValues(AC.currentTime); tuneG.gain.setTargetAtTime(lvl(), AC.currentTime, 0.02); }
  }
  function mapDef(m, i) { // map change (listening bench): stations and ambience; i: optional station override
    if (dk ? m === dk.M2 : m === mixDone && i == null) return; // a DJ transition leads there, or has just led there: nothing to redo
    if (dk) endMix(); mixDone = null;
    M = m; ST = M.radio; TH = M.th; station = randomStation(); loadRadios(ST);
    if (i != null) station = clamp(i, 0, ST.length - 1);
    S16 = 60 / ST[station].bpm / 4;
    if (AC) { retune(AC.currentTime + 0.05, menu); buildAmb(); } // in the menu, the track keeps playing
  }
  mapDef(M);
  // ---------- scenery sound sources (SOUND.spots, SOUND.brief): sounds placed in the place by a map (waterfall, turbine, transformer, train…), heard according to the distance and the side of the listened car ----------
  // spots(id, [{ p: { x, y, z } (can move), sound: a SOUNDS name, r: range in m, vol, int: 1 = indoors (the tunnel does not muffle it), occ: 0 to 1 = muffled (the scenery sets it) }, …]): adds sources to map id; along: [[x, y, z], …] instead of p = a long source (stands, a beach), heard from its point nearest to the car; without a list, empties it (game.js, before each build).
  // { p, hit: a HITS name, every: [min, max] s, r, vol, int }: a brief sound that comes back while the car is in range.
  // Each map keeps its own list: a map put on standby and taken up again finds its sources (they were lost to the last map built). A source out of range is unplugged: it costs the audio thread nothing.
  // brief(label, p, vol, range): a brief sound at point p (train horn, foghorn, bridge expansion joint…). Everything goes through the 'amb' family.
  const PLACED = {}, NONE = []; let SPOTS = NONE;
  const EAR = { x: 0, y: 0, z: 0, th: 0 };
  let loops = []; // what noiseV and oscV start: a source keeps the list, to stop them when its map leaves memory
  const lfo = (rate, v, dest) => { const l = AC.createOscillator(); l.frequency.value = rate; l.connect(gain(v, dest)); l.start(); loops.push(l); };
  const noiseV = (type, f, q, lv, d, rate, depth) => { const s = AC.createBufferSource(), g = gain(lv, d); s.buffer = nbuf; s.loop = true; s.connect(filt(type, f, q, g)); s.start(0, Math.random() * 2); loops.push(s); if (rate) lfo(rate, lv * depth, g.gain); };
  const oscV = (type, f, lv, d, rate, depth) => { const o = AC.createOscillator(); o.type = type; o.frequency.value = f; o.connect(gain(lv, d)); o.start(); loops.push(o); if (rate) lfo(rate, depth, o.frequency); };
  const SOUNDS = {
    colonyExtinction: d => { const bp = filt('bandpass', 1900, 1.4, d); for (const [f, r, q] of [[940, 3.1, 160], [1180, 2.3, 220], [1420, 3.9, 190]]) { const g = gain(0.1, bp); oscV('sawtooth', f, 1, g, r, q); lfo(r * 0.37, 0.1, g.gain); } noiseV('bandpass', 2300, 1, 0.16, d, 4.3, 0.8); }, // extinction: hundreds of small pterosaurs on their ledges
    waterfall: d => { noiseV('lowpass', 420, 0.5, 0.9, d); noiseV('bandpass', 1400, 0.4, 0.35, d, 0.3, 0.3); }, // low rumble and hiss of falling water
    iceWindDante: d => { noiseV('bandpass', 520, 3, 0.7, d, 0.13, 0.7); noiseV('bandpass', 1150, 7, 0.4, d, 0.21, 0.9); noiseV('lowpass', 160, 0.7, 0.5, d, 0.09, 0.4); }, // the wind over the frozen lake: it moans, in slow gusts
    turbine: d => { const lp = filt('lowpass', 520, 0.7, d); for (const [f, v] of [[50, 0.5], [100, 0.3], [150, 0.14], [300, 0.05]]) oscV('sawtooth', f, v, lp); noiseV('bandpass', 950, 6, 0.12, d); }, // 50 Hz and its harmonics, alternator whine
    transformer: d => { for (const [f, v] of [[100, 0.5], [200, 0.2], [400, 0.06]]) oscV('sine', f, v, d); }, // the hum of a transformer
    floorExtravaganza: d => { oscV('sine', 50, 0.5, d); oscV('sine', 100, 0.25, d, 0.3, 1); noiseV('bandpass', 180, 1.2, 0.35, d, 0.5, 0.4); noiseV('bandpass', 1900, 6, 0.12, d, 2.2, 1); }, // extravaganza: a floor that turns: the hum of its motors, a soft tick of the teeth
    bandExtravaganza: d => { const lp = filt('lowpass', 1500, 0.7, d); for (const [f, r] of [[196, 0.5], [247, 0.37], [294, 0.61], [392, 0.83]]) { const g = gain(0.1, lp); oscV('triangle', f, 1, g, 5, 2); lfo(r, 0.09, g.gain); } noiseV('bandpass', 3800, 1, 0.05, d, 2.1, 1); }, // extravaganza: a dance band heard from the road, soft chords that swell in turn and a brush
    organSpeedland: d => { const lp = filt('lowpass', 2200, 0.7, d); [[262, 0.5], [330, 0.41], [392, 0.67], [523, 0.83], [440, 0.29]].forEach(([f, r], k) => { const g = gain(0.07, lp); for (const q of [1, 2.01, 3]) oscV('triangle', f * q, 0.7 / q, g, 6.2, 3 * q); lfo(r, 0.068, g.gain); }); noiseV('bandpass', 3400, 1, 0.045, d, 2.3, 1); }, // speedland: a funfair organ heard from the road, its pipes that swell in turn under a tremolo, and a brush
    monorailSpeedland: d => { oscV('sawtooth', 118, 0.16, filt('lowpass', 700, 1, d), 0.5, 5); oscV('sine', 236, 0.2, d, 0.5, 9); noiseV('bandpass', 520, 1.2, 0.4, d, 3.1, 0.25); }, // speedland: rubber tyres on a beam and a motor that sings
    waterSpeedland: d => { noiseV('bandpass', 1500, 0.5, 0.45, d, 0.4, 0.25); noiseV('highpass', 3600, 0.6, 0.12, d, 0.9, 0.4); }, // speedland: water jets in a basin, all spray and no rumble
    train: d => { noiseV('lowpass', 220, 0.7, 0.8, d, 3.2, 0.5); noiseV('bandpass', 2400, 2, 0.1, d, 6.4, 0.9); }, // rolling, rail clatter
    reactorOrbital: d => { const g = gain(0.6, d); oscV('sine', 43.6, 1, g); oscV('sine', 87.3, 0.35, g, 0.2, 0.6); lfo(0.8, 0.4, g.gain); noiseV('lowpass', 190, 0.7, 0.35, d, 0.8, 0.6); }, // orbital: the reactor, a deep beat in F, slow as a heart
    crusher: d => { noiseV('lowpass', 300, 0.8, 0.9, d, 1.7, 0.6); noiseV('bandpass', 2000, 1, 0.08, d, 9, 0.9); },
    chainsaw: d => { oscV('sawtooth', 96, 0.4, filt('bandpass', 900, 1.2, d), 7, 6); },
    chopper: d => { noiseV('lowpass', 180, 0.8, 0.9, d, 11, 0.9); },
    crowd: d => { loops.push(...people('crowd', d)); }, // a full stand: the roar of a stadium
    fans: d => { loops.push(...people('fans', d)); }, // a group at the roadside, whistling and shouting
    surf: d => { noiseV('lowpass', 520, 0.6, 0.7, d, 0.11, 0.7); noiseV('highpass', 2600, 0.5, 0.12, d, 0.11, 0.95); }, // rollers breaking on the sand, one every 9 s
    forest: d => { noiseV('bandpass', 620, 0.5, 0.5, d, 0.11, 0.6); noiseV('highpass', 5000, 0.5, 0.05, d, 0.07, 0.8); }, // wind in the larches
    whoosh: d => { noiseV('lowpass', 260, 0.6, 0.8, d); }, // tunnel ventilation
    murmurEgee: d => { loops.push(...people('voices', d)); }, // people talking: a terrace, a market
    beesEgee: d => { oscV('sawtooth', 210, 0.3, filt('bandpass', 620, 1.5, d), 13, 9); noiseV('bandpass', 300, 3, 0.3, d, 9, 0.4); }, // egee: a row of beehives
    jetArea51: d => { noiseV('lowpass', 700, 0.6, 0.9, d, 9, 0.12); noiseV('bandpass', 2400, 2, 0.14, d, 13, 0.3); oscV('sawtooth', 138, 0.05, filt('bandpass', 1900, 5, d), 0.4, 6); }, // a jet engine at full thrust: broadband roar, a crackling top, the whine of the compressor; the scenery sets its level (vol) with the throttle
    servoArea51: d => { oscV('sawtooth', 62, 0.3, filt('bandpass', 700, 3, d), 0.3, 2); oscV('sine', 50, 0.4, d); }, // the drive of a big dish: a thin motor whine over the 50 Hz of the pedestal
    dieselArea51: d => { const lp = filt('lowpass', 300, 0.7, d); oscV('sawtooth', 48, 0.4, lp, 11, 2); oscV('sawtooth', 96, 0.2, lp); }, // a diesel idling (tug, patrol pickup)
    rumbleLune: d => { oscV('sine', 55, 0.6, d, 0.7, 3); noiseV('lowpass', 110, 0.8, 0.9, d, 5, 0.3); }, // lune: a rocket engine felt through the ground and the chassis (nothing is heard in a vacuum): 55 Hz and a low rumble; the scenery sets its level with the thrust
    loudspeaker: d => { const bp = filt('bandpass', 1300, 2.5, d); for (const f of [392, 494, 587]) oscV('square', f, 0.12, bp, 5.5, 3); noiseV('highpass', 3000, 0.5, 0.03, d); }, // a street loudspeaker: a nasal chord that wobbles
    lavaVolcan: d => { noiseV('lowpass', 110, 0.8, 0.9, d, 0.7, 0.5); noiseV('bandpass', 260, 3, 0.25, d, 1.9, 0.9); }, // volcan: the lava lake, a low burble that heaves, and a plop that comes and goes
    hissVolcan: d => { noiseV('highpass', 4000, 0.6, 0.5, d, 0.23, 0.35); noiseV('bandpass', 1800, 1.2, 0.12, d, 0.4, 0.5); }, // volcan: a steam vent
    fireBerlin: d => { noiseV('lowpass', 260, 0.7, 0.8, d, 2.3, 0.4); noiseV('highpass', 2600, 0.6, 0.12, d, 13, 0.9); }, // berlin: a house or a wreck that burns, a breath and its crackle
    sirenBerlin: d => { oscV('sawtooth', 430, 0.5, filt('bandpass', 900, 1.2, d), 0.11, 170); }, // berlin: an air-raid siren, one wail in 9 s
  };
  const unplug = l => { if (l.on) { l.pan.disconnect(); l.on = false; } };
  const PEOPLE = /^(crowd|fans|murmurEgee|cheer|roar|toot)$/;
  function spots(id, L) { if (L) { for (const l of L) { l.p = l.p || { x: 0, y: 0, z: 0 }; if (AC && PEOPLE.test(l.sound || l.hit)) load('crowd'); } return void (PLACED[id] = PLACED[id] || []).push(...L); } for (const k in PLACED) if (k === id || k !== M.id) { for (const l of PLACED[k]) { unplug(l); for (const s of l.loops || NONE) s.stop(); } delete PLACED[k]; } } // a map is being built: only the one shown stays beside it in memory (game.js)
  const earSideO = (dx, dz, d) => clamp((dz * Math.cos(EAR.th) - dx * Math.sin(EAR.th)) / Math.max(d, 10), -1, 1) * 0.85; // from -1 (left) to 1 (right) of the listened car
  let fever = 0, cheered = -9; const seen = { car: null, pos: 0, last: false, t: 0 }; // fever: the crowds in range are on their feet (0..1); seen: the race as they last saw it
  function cheers(great) { // something happened in front of the crowd: the nearest one of each kind rises, and stays loud for a few seconds. great: even if it has just risen
    if (!AC || !great && AC.currentTime - cheered < 2.5) return; cheered = AC.currentTime; fever = 1;
    for (const l of SPOTS) if (l.on && l.sound === 'crowd') spotHit('roar', l.p, 1, l.r * 1.5); else if (l.on && (l.sound === 'fans' || l.sound === 'murmurEgee')) spotHit('cheer', l.p, 1.6, l.r * 1.5);
  }
  function watched(e, dt) { // what makes a crowd rise: an overtake that holds, a jump landed, the last lap (the finish: arrival()); a map can add its own: SOUND.cheers
    const v = seen, pos = e.car.pos || 0, last = !!e.lapCount && e.lapCount > 1 && e.lapRun >= e.lapCount - 1, L = e.cars || UN; fever *= Math.exp(-dt / 3);
    if (e.state !== 'race' || v.car !== e.car) { v.car = e.state === 'race' ? e.car : null; v.pos = pos; v.last = last; v.t = 0; return; }
    if (pos === v.pos) v.t = 0; else if ((v.t += dt) > 0.6) { if (pos < v.pos) cheers(); v.pos = pos; } // two cars side by side swap places at every frame
    if (last && !v.last) cheers(true); v.last = last; for (const c of L) if (c.land > 3.5) cheers();
  }
  function spotsFrame(t, dt, state, tun) {
    const L = PLACED[M.id] || NONE, active = state !== 'title'; if (L !== SPOTS) { SPOTS.forEach(unplug); SPOTS = L; }
    for (const l of L) {
      if (l.along) { let m = 1e18, b = null; for (const q of l.along) { const d2 = (q[0] - EAR.x) ** 2 + (q[2] - EAR.z) ** 2; if (d2 < m) { m = d2; b = q; } } l.p.x = b[0]; l.p.y = b[1]; l.p.z = b[2]; }
      const dx = l.p.x - EAR.x, dz = l.p.z - EAR.z, d = Math.hypot(dx, dz, (l.p.y || 0) - EAR.y), a = clamp(1 - d / l.r, 0, 1), o = l.occ || 0;
      if (l.hit) { if (!active || a <= 0) l.wait = Math.random(); else if ((l.wait -= dt) < 0) { l.wait = l.every[0] + Math.random() * (l.every[1] - l.every[0]); if (l.int || tun < 0.5) spotHit(l.hit, l.p, l.vol, l.r); } continue; }
      if (!l.g || l.ac !== AC) { if (!active) continue; l.ac = AC; l.on = false; l.pan = AC.createStereoPanner(); l.lp = filt('lowpass', 800, 0.7, l.pan); l.g = gain(0, l.lp); loops = l.loops = []; SOUNDS[l.sound](l.g); }
      const watch = l.sound === 'crowd' || l.sound === 'fans', v = active ? 2 * l.vol * a * a * (l.int ? 1 : 1 - 0.85 * tun) * (1 - o) * (watch ? 1 + 0.8 * fever : 1) : 0;
      if (v > 0) { l.rest = 0; if (!l.on) { l.pan.connect(V.amb); l.on = true; } } else if (!l.on) continue; else if ((l.rest += dt) > 1) { unplug(l); continue; } // faded out for a second
      setParam(l.g.gain, v, t, 0.12); setParam(l.pan.pan, earSideO(dx, dz, d) * (watch ? 0.5 : 1), t, 0.1); setParam(l.lp.frequency, 500 + 9000 * a * a * (1 - 0.7 * o), t, 0.15);
    }
  }
  const gustB = (t, dur, v, d, type, f, q = 0.7) => { const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = nbuf; s.loop = true; s.connect(filt(type, f, q, g)); g.connect(d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + dur * 0.3); g.gain.linearRampToValueAtTime(0, t + dur); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.02); };
  const noteL = (t, dur, v, d, type, f, f1) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f1) o.frequency.linearRampToValueAtTime(f1, t + dur); o.connect(g); g.connect(d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(0.04, dur * 0.3)); g.gain.setValueAtTime(v, t + dur * 0.8); g.gain.linearRampToValueAtTime(0, t + dur); o.start(t); o.stop(t + dur + 0.02); };
  const HITS = {
    callExtinction: (t, d) => { const bp = filt('bandpass', 1500, 1.6, d), f = 760 + Math.random() * 260; for (let i = 0, n = 1 + Math.random() * 3 | 0; i < n; i++) noteL(t + i * 0.42, 0.36, 0.55, bp, 'sawtooth', f * 1.25, f * 0.7); gustB(t, 0.4, 0.15, d, 'bandpass', 2400, 1); }, // extinction: a pterosaur, a hoarse cry that falls
    hootExtinction: (t, d) => { const lp = filt('lowpass', 620, 2, d), f = 105 + Math.random() * 30; noteL(t, 0.5, 0.5, lp, 'sawtooth', f, f * 1.5); noteL(t + 0.48, 1.1, 0.5, lp, 'sawtooth', f * 1.5, f * 1.15); }, // a duckbill blows through its long nose
    gruntExtinction: (t, d) => { const lp = filt('lowpass', 340, 1.5, d), f = 58 + Math.random() * 18; for (let i = 0; i < 3; i++) { noteL(t + i * 0.5, 0.42, 0.6, lp, 'sawtooth', f * 1.1, f * 0.8); gustB(t + i * 0.5, 0.35, 0.35, d, 'bandpass', 260, 1); } }, // a three-horn, chest low
    hoovesExtinction: (t, d) => { for (let i = 0; i < 22; i++) { const o = t + i * 0.1 + Math.random() * 0.07; noteL(o, 0.12, 0.45, d, 'sine', 62 + Math.random() * 24, 34); gustB(o, 0.1, 0.5, d, 'lowpass', 240); } }, // a herd sets off
    wingsExtinction: (t, d) => { for (let k = 0; k < 26; k++) gustB(t + k * 0.07 + Math.random() * 0.05, 0.07, 0.8 * (1 - k / 30), d, 'bandpass', 500 + Math.random() * 900, 0.8); HITS.callExtinction(t + 0.3, gain(0.5, d)); HITS.callExtinction(t + 0.9, gain(0.4, d)); }, // a colony takes off
    sailExtinction: (t, d) => { for (let k = 0; k < 3; k++) { gustB(t + k * 0.62, 0.5, 1.5, d, 'lowpass', 260); gustB(t + k * 0.62 + 0.1, 0.35, 0.3, d, 'bandpass', 700, 0.8); } HITS.callExtinction(t + 0.5, d); }, // the giants: three strokes of wings ten metres across
    blowExtinction: (t, d) => { noteL(t, 2.4, 1, d, 'sine', 52, 24); gustB(t, 0.25, 2.2, d, 'lowpass', 900); gustB(t + 0.05, 5, 1.9, d, 'lowpass', 190); gustB(t + 0.6, 4, 0.5, d, 'bandpass', 420, 0.6); }, // the impact, a second after its light: the ground first, then the air
    surgeExtinction: (t, d) => { gustB(t, 5.5, 1.5, d, 'lowpass', 520); gustB(t + 0.3, 5, 0.5, d, 'bandpass', 1500, 0.5); for (let k = 0; k < 9; k++) noteL(t + 0.6 + k * 0.5 + Math.random() * 0.2, 0.14, 0.5, d, 'sine', 150 + Math.random() * 60, 80); }, // the flood wave, trunks knocking in it
    rocksExtinction: (t, d) => { for (let k = 0; k < 10; k++) { const o = t + k * 0.27 + Math.random() * 0.08, v = 1 - k / 13; noteL(o, 0.2, 0.9 * v, d, 'sine', 84, 36); gustB(o, 0.16, 1.3 * v, d, 'lowpass', 700); } }, // a boulder that bounds down a slope
    // whiteout: the snow that slides off a roof, ice that splits, the slab that breaks at the foot of the fall, the avalanche, a paper gun
    slideWhiteout: (t, d) => { gustB(t, 1.5, 0.7, d, 'bandpass', 620, 0.8); gustB(t + 1, 0.7, 1.3, d, 'lowpass', 170); },
    crackWhiteout: (t, d) => { for (const [q, v] of [[0, 0.6], [0.07, 0.3], [0.3, 0.5]]) { nz(t + q, 0.09, v, d, 'highpass', 1800); osc('triangle', 240, t + q, 0.2, v * 0.7, d); } noteL(t + 0.02, 0.5, 0.16, d, 'sine', 1900, 260); },
    iceFallWhiteout: (t, d) => { osc('sine', 52, t, 0.7, 0.7, d); gustB(t, 1.1, 1.1, d, 'lowpass', 300); for (let i = 0; i < 14; i++) osc('sine', 1500 + Math.random() * 2600, t + 0.03 + Math.random() ** 2 * 1.3, 0.12, 0.13, d); },
    avalancheWhiteout: (t, d) => { gustB(t, 7.5, 1.7, d, 'lowpass', 120); gustB(t + 0.5, 6.5, 0.7, d, 'lowpass', 420); gustB(t + 1.5, 6, 0.16, d, 'bandpass', 1500); },
    popWhiteout: (t, d) => { osc('sine', 130, t, 0.12, 0.9, d); nz(t, 0.09, 0.6, d, 'bandpass', 900, 0.8); gustB(t + 0.03, 0.5, 0.16, d, 'highpass', 3200); },
    slamOrbital: (t, d) => { osc('sine', 46, t, 0.7, 1, d); nz(t, 0.16, 1.1, d, 'lowpass', 700, 0.8); for (let i = 0; i < 7; i++) nz(t + 0.05 + Math.random() * 0.5, 0.06, 0.4, d, 'bandpass', 700 + Math.random() * 1800, 3, mbuf); gustB(t + 0.7, 1.2, 0.25, d, 'highpass', 2600); }, // orbital: the plate of the compactor comes down on a pile of cans, then the jacks let their air go
    coilOrbital: (t, d) => { for (let i = 0; i < 6; i++) noteL(t + i * 0.09, 0.22, 0.3 * (1 - i / 9), d, 'triangle', 174.6 * 2 ** ([0, 3, 7, 12, 15, 19][i] / 12)); }, // the coils of the barrel answer one after the other
    honk: (t, d) => { const lp = filt('lowpass', 1700, 1, d); for (const f of [277, 370]) noteL(t, 1.4, 0.22, lp, 'sawtooth', f * 1.05, f * 0.95); }, // a locomotive horn; its pitch drops as it passes (Doppler effect)
    horn: (t, d) => { const lp = filt('lowpass', 520, 1, d); for (const f of [82, 123]) noteL(t, 2.8, 0.4, lp, 'sawtooth', f); }, // corne de brume
    cheer: (t, d) => { take(Math.random() < 0.6 ? 'cheer' : 'clap', t, 2.5, d); }, // a few people shout or clap
    roar: (t, d) => { take('roar', t, 2.5, d); }, // a whole stand rises
    toot: (t, d) => { take('toot', t, 1.2, d); }, // a spectator leans on their car horn
    gull: (t, d) => { const bp = filt('bandpass', 1500, 1.5, d), f = 1600 + Math.random() * 400, n = 1 + (Math.random() * 3 | 0); for (let i = 0; i < n; i++) noteL(t + i * 0.32, n > 1 ? 0.22 : 0.5, 0.7, bp, 'sawtooth', f, f * 0.55); },
    sheep: (t, d) => { const bp = filt('bandpass', 800, 2, d), f = 330 + Math.random() * 130; for (let i = 0; i < 8; i++) noteL(t + i * 0.085, 0.08, 0.7, bp, 'sawtooth', f * (i % 2 ? 0.95 : 1.05)); }, // a bleat
    raven: (t, d) => { const bp = filt('bandpass', 1100, 4, d); for (let i = 0; i < 3; i++) noteL(t + i * 0.34, 0.2, 1, bp, 'sawtooth', 290, 220); },
    stag: (t, d) => { const bp = filt('bandpass', 900, 2, d); noteL(t, 0.25, 0.7, bp, 'sawtooth', 700, 1500); noteL(t + 0.24, 0.7, 0.8, bp, 'sawtooth', 1500, 520); }, // a sika's whistle, rising then falling
    wings: (t, d) => { for (let k = 0; k < 9; k++) gustB(t + k * 0.075 + Math.random() * 0.03, 0.06, 0.9 - k * 0.07, d, 'bandpass', 900 + k * 60, 0.8); }, // pigeons taking off
    batsDante: (t, d) => { const hp = filt('highpass', 5200, 0.8, d); for (let b = 0; b < 5; b++) { let a = t + b * 0.34 + Math.random() * 0.12, gap = 0.05; for (let k = 0; k < 11; k++) { gustB(a, 0.007, 1.5 * (1 - b / 8), hp, 'bandpass', 7600 + Math.random() * 1500, 2.5); a += gap; gap = Math.max(0.011, gap * 0.8); } } for (let k = 0; k < 30; k++) gustB(t + k * 0.06 + Math.random() * 0.02, 0.05, 1.1 * Math.sin((k + 1) / 31 * Math.PI), d, 'lowpass', 190 + Math.random() * 90); }, // a cloud of bats: dry clicks, closer and closer, no note in them or they turn into birds; under them the dull beat of skin wings
    luciferDante: (t, d) => { const lp = filt('lowpass', 240, 1, d); noteL(t, 1.9, 0.5, lp, 'sawtooth', 46, 31); noteL(t + 0.05, 1.9, 0.4, lp, 'sawtooth', 49, 33); gustB(t, 1.95, 1.1, d, 'bandpass', 210, 0.7); }, // the breath of the figure in the ice, very low
    flame: (t, d) => { gustB(t, 0.9, 1.4, d, 'lowpass', 700); }, // a flame thrower
    joint: (t, d) => { gustB(t, 0.06, 0.9, d, 'bandpass', 1100, 0.8); noteL(t, 0.08, 0.5, d, 'sine', 150, 95); }, // tyres on a deck expansion joint: dry and mid, to sit above the waterfall's rumble
    whoosh: (t, d) => { gustB(t, 0.16, 0.3, d, 'bandpass', 1700, 0.8); }, // a pole passing very close
    crackle: (t, d) => { for (let k = 0; k < 6; k++) gustB(t + k * 0.11 + Math.random() * 0.05, 0.05, 0.45, d, 'highpass', 1500); gustB(t + 1.1, 0.5, 0.9, d, 'lowpass', 130); }, // a tree cracks, then hits the ground
    clarion: (t, d) => { const lp = filt('lowpass', 2200, 1, d); [392, 523, 659, 523, 659].forEach((f, k) => noteL(t + k * 0.24, 0.22, 0.2, lp, 'square', f)); },
    sizzle: (t, d) => { const g = AC.createGain(), l = AC.createOscillator(); g.connect(d); l.frequency.value = 100; l.connect(gain(0.5, g.gain)); l.start(t); l.stop(t + 0.9); gustB(t, 0.8, 0.25, g, 'highpass', 5200); }, // a high-voltage line
    hammer: (t, d) => { for (let k = 0; k < 3; k++) noteL(t + k * 0.34, 0.12, 0.2, d, 'sine', 1900, 1750); },
    halyardEgee: (t, d) => { const f = 1700 * (0.96 + Math.random() * 0.08); for (const [k, v] of [[1, 0.5], [2.7, 0.25], [4.1, 0.12]]) osc('sine', f * k, t, 0.05, v, d); }, // egee: a halyard tinks on a mast
    goatEgee: (t, d) => { for (const [f, dt] of [[1100, 0], [1480, 0.09]]) osc('triangle', f * (0.98 + Math.random() * 0.04), t + dt, 0.09, 0.5, d); }, // egee: a goat bell
    whumpEgee: (t, d) => { noteL(t, 0.1, 0.8, d, 'sine', 62, 50); gustB(t, 0.09, 0.4, d, 'lowpass', 180); }, // egee: a mill sail passes the tower
    bellTownEgee: (t, d) => { for (const [k, v] of [[1, 0.6], [2, 0.3], [2.76, 0.22], [5.4, 0.08]]) osc('sine', 330 * k, t, 2.5 / Math.sqrt(k), v, d); }, // egee: the bell of the town church
    bellChapelEgee: (t, d) => { for (const [k, v] of [[1, 0.6], [2, 0.3], [2.76, 0.22], [5.4, 0.08]]) osc('sine', 520 * k, t, 1.8 / Math.sqrt(k), v, d); }, // egee: the chapel's, higher
    chimeArea51: (t, d) => { const lp = filt('lowpass', 1800, 1, d); [659, 523, 392].forEach((f, k) => noteL(t + k * 0.42, 0.7, 0.16, lp, 'sine', f)); }, // the tower's three-note chime, no voice
    clangArea51: (t, d) => { for (const f of [410, 1130, 1870]) noteL(t, 0.5, 0.12, d, 'triangle', f, f * 0.99); gustB(t, 0.05, 0.5, d, 'bandpass', 2400, 2); }, // a pipe or a hatch struck somewhere in the gallery
    bird: (t, d) => { const f = 2800 + Math.random() * 1400; for (let k = 0; k < 3; k++) noteL(t + k * 0.13, 0.09, 0.4, d, 'sine', f, f * (1.1 + Math.random() * 0.3)); },
    meowRoomba: (t, d) => { const f = 0.94 + Math.random() * 0.12; for (const [q, v] of [[900, 0.5], [1700, 0.35]]) { const bp = filt('bandpass', q * f, 5, d); noteL(t, 0.14, v, bp, 'sawtooth', 520 * f, 760 * f); noteL(t + 0.13, 0.42, v, bp, 'sawtooth', 760 * f, 430 * f); } }, // roomba: the startled cat
    bellPiliers: (t, d) => { for (const [f, v, dur] of [[220, 0.5, 4.5], [519, 0.25, 3], [607, 0.15, 2.2], [1188, 0.06, 1.2]]) osc('sine', f, t, dur, v, d); }, // a temple bell: a low hum and inharmonic partials that die one after the other
    chimePiliers: (t, d) => { for (let k = 0; k < 4; k++) osc('sine', [1568, 1760, 2093, 2349, 2637][Math.random() * 5 | 0], t + k * 0.12 + Math.random() * 0.2, 1.2, 0.12, d); }, // wind chimes under the eaves
    bellVolcan: (t, d) => { for (const [k, v] of [[1, 0.6], [2, 0.28], [2.76, 0.2], [5.4, 0.07]]) osc('sine', 440 * k, t, 3.2 / Math.sqrt(k), v, d); }, // volcan: the bell of the village church, one stroke
    zombieAutoroute: (t, d) => { gustB(t, 0.06, 2, d, 'lowpass', 420); noteL(t, 0.12, 0.9, d, 'sine', 120, 48); gustB(t + 0.03, 0.22, 0.9, d, 'bandpass', 700, 0.8); noteL(t + 0.05, 0.45, 0.3, filt('bandpass', 620, 3, d), 'sawtooth', 150 + Math.random() * 40, 70); }, // autoroute: a zombie under the wheels, a soft thud and what is left of a groan
    lungeMekong: (t, d) => { for (let k = 0; k < 13; k++) gustB(t + k / 15, 0.075, 1.6 * Math.sin(Math.PI * (k + 1) / 14), d, 'bandpass', 150 + Math.random() * 50, 2.5); noteL(t, 0.85, 0.35, filt('lowpass', 260, 1, d), 'sawtooth', 58, 44); gustB(t + 0.15, 0.7, 0.35, d, 'highpass', 1800); }, // mekong: a crocodile launches itself, a rattling growl and the water it throws
    snapMekong: (t, d) => { gustB(t, 0.03, 1.8, d, 'bandpass', 1300, 1.2); noteL(t, 0.09, 0.9, d, 'sine', 190, 90); gustB(t + 0.04, 0.5, 0.9, d, 'lowpass', 900); gustB(t + 0.06, 0.6, 0.35, d, 'highpass', 2600); }, // mekong: its jaws close, then the splash
    chimeExtravaganza: (t, d) => { [659, 523, 587, 392].forEach((f, k) => { for (const [q, v] of [[1, 0.3], [2.76, 0.1]]) osc('sine', f * q, t + k * 0.34, 1.6 / q, v, d); }); }, // extravaganza: the chime of a clock, when the first floor comes under the wheels
    callSpeedland: (t, d) => { const bp = filt('bandpass', 1250, 2.2, d), f = 130 + Math.random() * 30; for (const [k, q] of [[0, 659], [0.2, 523]]) osc('sine', q * 2, t + k, 0.5, 0.1, d); for (let k = 0, a = t + 0.6; k < 9; k++) { const l = 0.09 + Math.random() * 0.13; if (k % 4 !== 3) { const v = filt('bandpass', 500 + Math.random() * 1100, 4, bp); noteL(a, l, 1.1, v, 'sawtooth', f * (0.9 + Math.random() * 0.4), f * (0.85 + Math.random() * 0.3)); } a += l + 0.03; } }, // speedland: the loudspeaker of the park, two notes then a voice nobody can make out
    splashSpeedland: (t, d) => { gustB(t, 1.9, 1, d, 'bandpass', 1500, 0.5); gustB(t, 0.5, 0.8, d, 'lowpass', 420); gustB(t + 0.7, 1.9, 0.45, d, 'highpass', 2600); }, // speedland: a row of jets that leaps, and falls back
    steamSpeedland: (t, d) => { gustB(t, 4.2, 1.3, d, 'bandpass', 900, 0.5); gustB(t + 0.1, 3.8, 0.5, d, 'highpass', 3000); noteL(t, 2.5, 0.35, d, 'sine', 62, 46); }, // speedland: the rocket lets go its steam
    drumSpeedland: (t, d) => { const g = AC.createGain(), l = AC.createOscillator(), up = AC.createGain(); g.connect(up); up.connect(d); up.gain.setValueAtTime(0.25, t); up.gain.linearRampToValueAtTime(1, t + 3.3); l.type = 'triangle'; l.frequency.value = 21; l.connect(gain(0.6, g.gain)); l.start(t); l.stop(t + 3.5); const s = AC.createBufferSource(); s.buffer = nbuf; s.loop = true; s.connect(filt('bandpass', 1900, 0.5, gain(1.5, g))); s.connect(filt('lowpass', 230, 1, gain(1.1, g))); s.start(t, 0.3); s.stop(t + 3.4); }, // speedland: the drum roll before the Big Dare
    crashSpeedland: (t, d) => { noteL(t, 0.35, 1, d, 'sine', 95, 48); for (const [f, v, l] of [[5200, 0.8, 1.9], [3300, 0.5, 1.2]]) { const g = AC.createGain(), s = AC.createBufferSource(); s.buffer = nbuf; s.loop = true; s.connect(filt('bandpass', f, 0.6, g)); g.connect(d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + l); s.start(t, Math.random()); s.stop(t + l); } }, // speedland: bass drum and cymbal
    popSpeedland: (t, d) => { for (const k of [0, 0.55]) { gustB(t + k, 0.09, 2.2, d, 'bandpass', 620, 0.8); noteL(t + k, 0.16, 0.9, d, 'sine', 190, 70); gustB(t + k + 0.06, 0.9, 0.22, d, 'highpass', 4200); } }, // speedland: two shots of a paper cannon
    gaspSpeedland: (t, d) => { for (const [f, v] of [[650, 1], [1150, 0.6], [2500, 0.25]]) { const s = AC.createBufferSource(), g = AC.createGain(), b = filt('bandpass', f * 0.8, 3, g); s.buffer = nbuf; s.loop = true; s.connect(b); b.frequency.setValueAtTime(f * 0.75, t); b.frequency.linearRampToValueAtTime(f * 1.25, t + 0.5); g.connect(d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.42); g.gain.linearRampToValueAtTime(0, t + 0.6); s.start(t, Math.random()); s.stop(t + 0.7); } }, // speedland: a stand that draws its breath
    whistleSteam: (t, d) => { whistle(t, d, 0.5, 0.5, 466); whistle(t + 0.85, d, 1.5, 0.5, 466); }, // steam: a short and a long, the call of a train
    hornSteam: (t, d) => { const lp = filt('lowpass', 480, 1.5, d); for (const [f, v] of [[73, 0.4], [74.2, 0.3], [147, 0.12]]) noteL(t, 3.2, v, lp, 'sawtooth', f * 0.96, f); }, // steam: the long horns of a monastery, two monks never quite in tune
    burstSteam: (t, d) => { noteL(t, 0.3, 0.9, d, 'sine', 120, 45); gustB(t, 0.35, 0.8, d, 'lowpass', 900); gustB(t + 0.12, 0.7, 0.12, d, 'highpass', 3500); }, // steam: a paper cannon of coloured powder, a rocket in the sky
    furnaceSteam: (t, d) => { gustB(t, 2.6, 1.3, d, 'lowpass', 420); gustB(t + 0.2, 2, 0.25, d, 'highpass', 3000); noteL(t, 1.2, 0.6, d, 'sine', 52, 40); }, // steam: a blast furnace is tapped
    pingLune: (t, d) => { osc('sine', 1320, t, 0.12, 0.35, d); osc('sine', 660, t + 0.05, 0.5, 0.14, d); }, // lune: the cabin radio picks up the transponder of a navigation antenna as the car passes it
    bipLune: (t, d) => { noteL(t, 0.06, 0.3, d, 'sine', 1000); }, // lune: the radar altimeter in flight (the scenery spaces them by the height left), and the countdown before the lip
    goLune: (t, d) => { noteL(t, 0.3, 0.3, d, 'sine', 1500); }, // lune: the long high beep that ends the countdown, at the lip
    chimeLune: (t, d) => { const lp = filt('lowpass', 2200, 1, d); noteL(t, 0.3, 0.2, lp, 'sine', 880); noteL(t + 0.3, 0.45, 0.2, lp, 'sine', 660); }, // lune: the two-note chime of a pressure door
    hissLune: (t, d) => { gustB(t, 0.5, 0.5, d, 'highpass', 3000); }, // lune: air at the mouth of a pressurised place
    thumpLune: (t, d) => { noteL(t, 1.2, 0.9, d, 'sine', 55, 38); gustB(t, 0.9, 0.9, d, 'lowpass', 120); }, // lune: a blow carried by the ground (a touchdown, a lift-off, a meteor impact, the rover's own landing)
    // berlin: the war. The low end carries the blow, a short crack in front of it lets it through the engine
    boomBerlin: (t, d) => { const f = 74 + Math.random() * 22; gustB(t, 0.14, 4.2, d, 'bandpass', 1100, 0.6); noteL(t, 0.5, 0.75, d, 'sine', f, 30); gustB(t + 0.02, 0.8, 1.2, d, 'lowpass', 420); gustB(t + 0.35, 1.5, 0.9, d, 'lowpass', 1100); }, // a shell, then the earth that falls back
    splashBerlin: (t, d) => { noteL(t, 0.4, 0.7, d, 'sine', 70, 34); gustB(t, 0.5, 1, d, 'lowpass', 420); gustB(t + 0.25, 1.6, 0.6, d, 'bandpass', 1900, 0.5); }, // in the water
    gunBerlin: (t, d) => { gustB(t, 0.12, 4.4, d, 'bandpass', 900, 0.6); noteL(t, 0.3, 0.7, d, 'sine', 120, 42); gustB(t + 0.03, 0.5, 1, d, 'lowpass', 600); }, // a gun fires
    farBerlin: (t, d) => { for (let k = 0; k < 2; k++) gustB(t + k * (0.25 + Math.random() * 0.3), 1.1, 3.4, d, 'lowpass', 170); }, // the guns beyond the horizon
    burstBerlin: (t, d) => { for (let k = 0; k < 8; k++) { gustB(t + k * 0.075, 0.045, 4.5, d, 'bandpass', 1300 + Math.random() * 500, 0.9); noteL(t + k * 0.075, 0.04, 1, d, 'sine', 190, 90); } }, // a machine gun
    flakBerlin: (t, d) => { gustB(t, 0.07, 4, d, 'bandpass', 800, 0.8); gustB(t + 0.03, 0.35, 2.4, d, 'lowpass', 400); }, // a shell that bursts up in the sky
    diveBerlin: (t, d) => { const lp = filt('lowpass', 1500, 0.8, d), o = AC.createOscillator(), g = gain(0, lp); o.type = 'sawtooth'; o.frequency.setValueAtTime(168, t); o.frequency.linearRampToValueAtTime(176, t + 0.9); o.frequency.linearRampToValueAtTime(104, t + 1.5); o.frequency.linearRampToValueAtTime(92, t + 3.2); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.75, t + 1.1); g.gain.linearRampToValueAtTime(0, t + 3.2); o.connect(g); o.start(t); o.stop(t + 3.3); gustB(t + 0.2, 2.4, 0.9, d, 'bandpass', 620, 0.7); }, // a fighter passes low: its engine drops a third as it goes by
    droneBerlin: (t, d) => { const lp = filt('lowpass', 420, 0.7, d); for (const f of [71, 73.5, 107]) noteL(t, 7, 0.4, lp, 'sawtooth', f, f * 0.94); }, // a formation of bombers, their engines beating against each other
    rocketBerlin: (t, d) => { for (let k = 0; k < 9; k++) { const o = t + k * 0.28; gustB(o, 0.9, 0.7, d, 'bandpass', 900 + Math.random() * 500, 1.6); noteL(o, 0.7, 0.22, d, 'sawtooth', 520, 230); } }, // a salvo of rockets, howling one after the other
    fallBerlin: (t, d) => { gustB(t, 2.6, 1.3, d, 'lowpass', 300); for (let k = 0; k < 12; k++) gustB(t + 0.2 + k * 0.13 + Math.random() * 0.1, 0.12, 2.6 - k * 0.14, d, 'bandpass', 500 + Math.random() * 900, 0.8); noteL(t + 0.5, 0.9, 0.6, d, 'sine', 60, 28); }, // a street front comes down
    bellBerlin: (t, d) => { for (const [k, v] of [[1, 0.7], [2, 0.3], [2.76, 0.22], [5.4, 0.07]]) osc('sine', 196 * k, t, 4 / Math.sqrt(k), v, d); }, // the bells of the end of the war
  };
  // The war of Berlin fires several blows a second, each up to fifty audio nodes: each one is synthesised live the first time, rendered in the background, then played as a recording.
  const TAKES = {}, TAKE_S = { droneBerlin: 7.2, bellBerlin: 4.2, diveBerlin: 3.4, rocketBerlin: 3.4, fallBerlin: 2.9 }; // seconds, 2.1 for the others
  function renderTakes(label) { TAKES[label] = []; if (!window.OfflineAudioContext) return;
    for (let k = 0; k < 3; k++) { const real = AC, off = new OfflineAudioContext(1, Math.ceil((TAKE_S[label] || 2.1) * real.sampleRate), real.sampleRate); AC = off; try { HITS[label](0, off.destination); } finally { AC = real; } off.startRendering().then(b => TAKES[label].push(b)); } }
  let warT = 0, warV = 0; // the last blow of the war of Berlin heard, and how loud: one at a time, a louder one passes; none over a crash of the player
  function spotHit(label, p, vol = 1, r = 200) {
    if (!AC || !nbuf || !HITS[label]) return; const t = AC.currentTime + 0.02, dx = p.x - EAR.x, dz = p.z - EAR.z, d = Math.hypot(dx, dz, (p.y || 0) - EAR.y), a = clamp(1 - d / r, 0, 1); if (a <= 0) return;
    if (/Berlin$/.test(label)) { const v = vol * a * a; if (v < 1.5 * warV && t - warT < 0.6 || t - lastHit < 0.5) return; warT = t; warV = v; }
    const pan = AC.createStereoPanner(); pan.pan.value = earSideO(dx, dz, d); pan.connect(V.amb); const out = gain(0.4 * vol * a * a, pan), takes = /Berlin$/.test(label) && (TAKES[label] || renderTakes(label));
    if (takes && takes.length) { const s = AC.createBufferSource(); s.buffer = takes[Math.random() * takes.length | 0]; s.connect(out); s.start(t); } else HITS[label](t, out); // 0.4: peaks stay under the music (listening bench, offline measurement)
    if (live) setTimeout(() => pan.disconnect(), 9000);
  }
  const RECORDED = { crowd: 1, voices: 1 }; // beds that are recordings
  let ambPeople = []; // the people of the beds, stopped with their map
  function buildAmb() { for (const k in V) V[k].gain.value = famLevel(k);
    load('effects'); for (const l of ambPeople.splice(0)) l.stop(); // effects: again, if they did not come
    if (M.id === 'givre' && !(BELLS && BELLS.ac === AC)) BELLS = Object.assign(bells(), { ac: AC }); breakBufs(); snowBank = /snow/i.test((M.th.wall || '')[0]); // written here rather than during the race
    if (acoustic) { const P = ACOUSTICS[M.id] || ACOUSTICS.attempt, n = Math.round(AC.sampleRate * P.dur), ir = AC.createBuffer(2, n, AC.sampleRate); // the room of the place
      for (let c = 0; c < 2; c++) { const x = ir.getChannelData(c); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * Math.exp(-i / AC.sampleRate / (P.dur / 6.9)); } // -60 dB at the end of dur
      acoustic.conv.buffer = ir; acoustic.lp.frequency.value = P.lp; }
    if (ambBed) ambBed.disconnect();
    ambBed = gain(1, V.amb);
    for (const z of ambZG) z.g.disconnect(); if (ambEvG) ambEvG.disconnect(); ambEvG = gain(1.2, V.amb); // the events of a zoned map go through ambEvG: they also sound under the vault, where the map's bed falls silent
    ambZG = (AMBZ[M.id] || []).map(z => { const g = gain(0, V.amb); for (const [type, f, q, lv, rate, depth] of z.c) { if (RECORDED[type]) { ambPeople.push(...people(type, gain(lv, g))); continue; } const s = AC.createBufferSource(), gg = gain(lv, g); s.buffer = nbuf; s.loop = true; s.connect(filt(type, f, q, gg)); s.start(0, Math.random() * 2); if (rate) { const l = AC.createOscillator(); l.frequency.value = rate; l.connect(gain(lv * depth, gg.gain)); l.start(); } } return { z, g }; });
    for (const [type, f, q, lv, rate, depth] of AMB[M.id] || []) { if (RECORDED[type]) { ambPeople.push(...people(type, gain(lv, ambBed))); continue; }
      const s = AC.createBufferSource(), g = gain(lv, ambBed); s.buffer = nbuf; s.loop = true; s.connect(filt(type, f, q, g)); s.start(0, Math.random() * 2);
      if (rate) { const l = AC.createOscillator(); l.frequency.value = rate; l.connect(gain(lv * depth, g.gain)); l.start(); }
    }
    if (CH) { CH.rootPt.disconnect(); for (const s of CH.src) try { s.stop(); } catch (e) { } CH = null; }
    if (M.id === 'chapada') soundChapada();
  }
  // ---------- chapada: the water and the places, on top of the ambience bed. Everything is filtered noise; the family is 'amb' ----------
  // The great waterfall is a placed source: its level and timbre follow the distance (the low end carries far, the high end only arrives from close), a pan puts it on the right side, the cave muffles it.
  // The rapids, the ford and the bridge boards are zone beds. The track cues come from the map's checkpoints (C.P), computed on the first frame.
  function soundChapada() {
    const rootPt = gain(0, V.amb), src = AC.createBufferSource(); src.buffer = nbuf; src.loop = true; src.start(0, Math.random() * 2);
    const pan = AC.createStereoPanner(); pan.connect(rootPt); const gC = gain(0, pan), lp = filt('lowpass', 600, 0.5, gC); src.connect(lp); src.connect(filt('lowpass', 130, 0.7, gain(1.6, gC))); // the waterfall: a wide whoosh whose low-pass opens as you approach, over a rumble
    const gR = gain(0, rootPt); src.connect(filt('bandpass', 2200, 0.7, gR)); src.connect(filt('lowpass', 300, 0.7, gain(0.7, gR))); // the rapids: brighter than the waterfall
    const gG = gain(0, rootPt), fG = filt('bandpass', 1200, 2.5, gG); src.connect(fG); // the ford: a splashing (the band jumps)
    const gP = gain(0, rootPt), pm = gain(0.5, gP), po = AC.createOscillator(); po.type = 'square'; po.frequency.value = 12; po.connect(gain(0.5, pm.gain)); po.start(); src.connect(filt('bandpass', 300, 1.5, pm)); src.connect(filt('bandpass', 760, 3, gain(0.5, pm))); // the bridge boards: a hammering of wood
    CH = { rootPt, src: [src, po], pan, gC, lp, gR, gG, fG, gP, po, water: false, tWater: -9, tG: 0, cooldown: 0, doneFlag: {}, idx: 0, tr: 0, sp: 0, N: 1, z: null };
  }
  function chapadaFrame(dt, e, t, k, tun, r) {
    const C = CH, c = e.car, N = e.T.n;
    if (!C.z) { const S = e.T.S, P = n => { const x = M.pts[n][0] * (M.sc || 1), z = M.pts[n][1] * (M.sc || 1); let b = 0, bd = 1e18; for (let i = 0; i < N; i++) { const d = (S[i].x - x) ** 2 + (S[i].z - z) ** 2; if (d < bd) { bd = d; b = i; } } return b; };
      C.N = N; C.z = { camp: [P(68), P(1)], marsh: [P(1), P(4)], macaws: [P(8) + 4, P(10) + 40], hairpins: [P(13), P(28)], bridge: [P(32) - 4, P(33) + 4], bats: [P(33) + 6, P(34)], howlers: [P(41) + 10, P(43) + 20],
        rapids: [P(49) - 10, P(52) + 6], onca: [P(52) - 34, P(52)], cite: [P(52), P(62)], ford: [P(63) - 8, P(64) + 8], seriema: [P(65), P(67)] }; }
    const within = ([a, b], f = 30) => { const i = (c.idx - a + N) % N, L = (b - a + N) % N; return i < L ? Math.min(1, i / f, (L - i) / f) : 0; };
    if (c.idx < C.idx - N / 2) C.tr++; C.idx = c.idx; C.sp = e.sp; // one more lap when the index crosses zero again (car.dist is not used: time trial resets it to zero every lap)
    for (const n of ['macaws', 'bats', 'howlers', 'onca', 'seriema']) if (within(C.z[n], 1) > 0 && C.doneFlag[n] !== C.tr && e.state !== 'title' && (n !== 'onca' || C.tr % 2 === 0)) { C.doneFlag[n] = C.tr; oneCry(n, t + 0.05, C.rootPt); } // the once-per-lap cries start at the entry to their zone (with the timer's randomness, short zones were being missed)
    k(C.rootPt.gain, e.state === 'title' ? 0 : 1, 0.3);
    // the great waterfall, at the back of the cirque (x 1036, z 243): you hear it from the top of the hairpins, it is on the left at the bridge, the cave muffles it
    const dx = 1036 - c.x, dz = 243 - c.z, d = Math.hypot(dx, dz), p = clamp(1 - d / 420, 0, 1), lat = (dz * Math.cos(c.th) - dx * Math.sin(c.th)) / Math.max(d, 1);
    k(C.gC.gain, 0.11 * p * p * (1 - 0.8 * tun), 0.3); k(C.lp.frequency, (300 + 5200 * p ** 3) * (1 - 0.85 * tun), 0.3); k(C.pan.pan, clamp(lat, -1, 1) * 0.8, 0.2);
    k(C.gR.gain, 0.05 * within(C.z.rapids), 0.3);
    const gu = within(C.z.ford, 10); k(C.gG.gain, 0.05 * gu, 0.2); if (gu > 0 && (C.tG -= dt) < 0) { C.tG = 0.08; C.fG.frequency.setTargetAtTime(800 + Math.random() * 1400, t, 0.02); }
    k(C.gP.gain, (c.air || e.finished ? 0 : 0.09) * within(C.z.bridge, 4) * Math.min(1, r * 2), 0.06); k(C.po.frequency, 5 + e.sp * 0.7, 0.1);
    // entering the water (marsh, river, ford, jump landing): a dull plop, then the water falling back
    const water = !!(c.ground && c.ground.aq > 0.09) && !c.air; if (water && !C.water && e.sp > 8 && e.state !== 'title' && t - C.tWater > 1.5) { C.tWater = t; const v = Math.min(1, e.sp / 45); nz(t, 0.28, 0.3 * v, C.rootPt, 'lowpass', 320, 0.8); nz(t + 0.03, 0.7, 0.1 * v, C.rootPt, 'highpass', 2600, 0.7, nbuf, 0.02); } C.water = water;
    // the campfire, left of the start grid: it crackles (heard when stopped, no longer once rolling)
    const pf = clamp(1 - Math.hypot(c.x - 50, c.z + 11) / 120, 0, 1); /* the grid is 70-90 m from the fire */ if (pf > 0 && e.state !== 'title' && Math.random() < dt * 14 * pf) nz(t + Math.random() * 0.03, 0.005 + Math.random() * 0.012, 0.12 * pf * pf, C.rootPt, 'highpass', 1800 + Math.random() * 2500);
  }
  // the once-per-lap cries (launched by chapadaFrame at the entry to their zone), in d
  function oneCry(n, t, d) {
    const rnd = (a, b) => a + Math.random() * (b - a);
    if (n === 'macaws') for (let k = 0; k < 3; k++) { const o = AC.createOscillator(), g = AC.createGain(), t0 = t + k * 0.42; o.type = 'sawtooth'; o.frequency.setValueAtTime(940, t0); o.frequency.linearRampToValueAtTime(760, t0 + 0.26);
      o.connect(filt('bandpass', 2100, 3, g)); g.connect(d); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.055, t0 + 0.03); g.gain.linearRampToValueAtTime(0, t0 + 0.28); o.start(t0); o.stop(t0 + 0.3); } // the harsh cry of macaws flying past
    if (n === 'bats') { for (let k = 0; k < 16; k++) osc('sine', rnd(7000, 9000), t + k * 0.04 + rnd(0, 0.02), 0.012, 0.02, d); nz(t, 0.7, 0.025, d, 'bandpass', 3000, 1.5, nbuf, 0.1); } // the flock leaves the cave
    if (n === 'howlers') for (let w = 0; w < 3; w++) { const t0 = t + w * 1.05, a = nz(t0, 1.3, 0.13, d, 'bandpass', 430, 6, nbuf, 0.35), b = nz(t0, 1.3, 0.06, d, 'bandpass', 820, 6, nbuf, 0.35); // howler monkeys: three low, harsh waves, when braking at the idol
      if (a) { a.frequency.setValueAtTime(430, t0); a.frequency.linearRampToValueAtTime(300, t0 + 1.2); } if (b) { b.frequency.setValueAtTime(820, t0); b.frequency.linearRampToValueAtTime(600, t0 + 1.2); } }
    if (n === 'onca') for (let k = 0; k < 14; k++) nz(t + k / 12, 0.06, 0.13, d, 'bandpass', rnd(160, 200), 3); // the onça: a sawn-off growl, every other lap
    if (n === 'seriema') { let tt = t; for (let k = 0; k < 12; k++) { const o = osc('sine', 1600, tt, 0.09, 0.03, d); if (o) { o.frequency.setValueAtTime(1600, tt); o.frequency.exponentialRampToValueAtTime(1100, tt + 0.08); } tt += 0.12 + 0.13 * Math.abs(k - 6) / 6; } } // the seriema: a cascade of yelps, before the camp
  }
  // the chapada beasts that come back, by sector (called like ambEvent: returns the delay before the next event)
  function evChapada(t) {
    const C = CH; if (!C || !C.z) return 1; const i = C.idx, Z = C.z, d = ambBed, rnd = (a, b) => a + Math.random() * (b - a), en = ([a, b]) => (i - a + C.N) % C.N < (b - a + C.N) % C.N;
    if (en(Z.camp) && C.sp < 6 && t > C.cooldown) { C.cooldown = t + 25; for (let k = 0; k < 3; k++) { nz(t + k * 0.22, 0.09, 0.1, d, 'bandpass', 900, 5); osc('square', 380, t + k * 0.22, 0.07, 0.015, d); } return 3; } // stopped on the grid: the toucan croaks
    if (en(Z.marsh)) { if (Math.random() < 0.6) { osc('sine', 1100, t, 0.045, 0.05, d); osc('sine', 2200, t, 0.03, 0.02, d); } else for (let k = 0; k < 5; k++) osc('sine', 2400, t + k * 0.05, 0.016, 0.03, d); return rnd(0.4, 1.2); } // the blacksmith frog (a hammer on the anvil) and the chorus
    if (en(Z.hairpins)) { osc('sine', 2100, t, 0.17, 0.045, d); osc('sine', 3430, t, 0.1, 0.03, d); return rnd(3, 7); } // the araponga: a cracked bell strike, in the distance
    if (en(Z.cite)) { for (let k = 0, n = 4 + Math.random() * 4 | 0; k < n; k++) { const f = rnd(3000, 4200), o = osc('sine', f, t + k * 0.08, 0.06, 0.035, d); o && o.frequency.exponentialRampToValueAtTime(f * 1.3, t + k * 0.08 + 0.05); } return rnd(2, 5); } // a chattering of parakeets above the square
    return rnd(1.5, 4); // elsewhere: the bed alone (foliage, cicadas)
  }
  function ambEvent(t) { // events of the place, spaced at random; returns the delay before the next
    const id = M.id, rnd = (a, b) => a + Math.random() * (b - a);
    if (id === 'extinction') { const p = ambPos, D = ambEvG; // fractions of the lap, as AMBZ.extinction
      if (p < 0.17 || p > 0.9935) { const f = rnd(1700, 3100), n = 2 + Math.random() * 4 | 0, up = rnd(0.7, 1.5); for (let i = 0; i < n; i++) { const o = osc('sine', f, t + i * 0.12, 0.09, 0.035, D); o && o.frequency.exponentialRampToValueAtTime(f * up, t + i * 0.12 + 0.08); } return rnd(0.9, 2.8); } // birds in the crowns
      if (p < 0.338) { const f = rnd(380, 620); for (let i = 0, n = 3 + Math.random() * 5 | 0; i < n; i++) osc('triangle', f * (i % 2 ? 1.12 : 1), t + i * 0.07, 0.045, 0.05, filt('bandpass', f * 2, 3, D)); return rnd(0.6, 2); } // frogs
      if (p < 0.4266) { HITS.callExtinction(t, gain(0.12, D)); return rnd(1.5, 4); } // the colony, far up
      if (p < 0.4725) return rnd(1, 2); // nobody sings any more
      if (p < 0.64) { gustB(t, rnd(1.2, 2.4), 0.16, D, 'lowpass', 150); return rnd(2.5, 6); } // the earth settles somewhere
      if (p < 0.795) { if (Math.random() < 0.3) { HITS.crackle(t, gain(0.22, D)); return rnd(2, 4); } for (let i = 0; i < 4; i++) gustB(t + rnd(0, 0.5), 0.03, 0.09, D, 'highpass', 1900); return rnd(0.3, 1); } // the wood bursts, a trunk comes down
      gustB(t, 3, 0.1, D, 'lowpass', 110); return rnd(6, 12); } // under the ash: one far fall, and nothing
    if (id === 'speedland') { const p = ambPos, D = ambEvG; // fractions of the lap, as AMBZ.speedland
      if (p > 0.34 && p < 0.538 || p > 0.712 && p < 0.84) { const f = rnd(1600, 2000), bp = filt('bandpass', 1500, 1.5, D); for (let i = 0; i < 2; i++) { const o = osc('sawtooth', f, t + i * 0.3, 0.22, 0.03, bp); o && o.frequency.exponentialRampToValueAtTime(f * 0.55, t + i * 0.3 + 0.2); } return rnd(5, 12); } // a gull, on the high roads
      if (Math.random() < 0.6) { const f = [523, 587, 659][Math.random() * 3 | 0]; for (const k of [1, 2.76]) osc('sine', f * k * 2, t, 0.9 / k, 0.016 / k, D); osc('sine', f * 2.52, t + 0.16, 0.7, 0.012, D); return rnd(3, 8); } // the bell of a stall where somebody has won
      for (const q of [0, 0.17]) osc('square', 415, t + q, 0.11, 0.012, filt('bandpass', 1100, 2, D)); return rnd(6, 13); } // the horn of a small train
    if (id === 'whiteout') { const p = ambPos, D = ambEvG; // fractions of the run, as AMBZ.whiteout
      if (p < 0.158) { const f = rnd(3300, 3900); for (let i = 0; i < 3; i++) for (const q of [0, 0.13]) osc('sine', q ? f * 0.78 : f, t + i * 0.3 + q, 0.1, 0.014, D); return rnd(3, 7); } // a tit: two notes, three times
      if (p < 0.307) { for (let i = 0, n = 2 + Math.random() * 3 | 0; i < n; i++) osc('sine', rnd(1500, 2500), t + i * rnd(0.18, 0.4), 0.16, 0.022, D); return rnd(1, 3); } // drips from the icicles
      if (p < 0.502) { const f = rnd(2300, 2700); for (const q of [0, 0.24]) { const o = osc('triangle', f, t + q, 0.2, 0.02, D); o && o.frequency.exponentialRampToValueAtTime(f * 0.6, t + q + 0.18); } return rnd(4, 9); } // a chough
      return 6; } // the park, the village and the stadium have their crowds and their bells
    if (id === 'extravaganza') { const p = ambPos, D = ambEvG; // fractions of the lap, as AMBZ.extravaganza
      if (p < 0.194 || p > 0.84) { for (let i = 0; i < 3; i++) osc('sine', [1047, 1319, 1568][Math.random() * 3 | 0] * 2, t + i * rnd(0.08, 0.2), 0.14, 0.012, D); return rnd(2, 6); } // glasses that touch
      if (p < 0.34) { const f = rnd(1600, 2000), bp = filt('bandpass', 1500, 1.5, D); for (let i = 0; i < 3; i++) { const o = osc('sawtooth', f, t + i * 0.3, 0.22, 0.035, bp); o && o.frequency.exponentialRampToValueAtTime(f * 0.55, t + i * 0.3 + 0.2); } return rnd(6, 13); } // a gull
      if (p < 0.523) { for (const k of [1, 2.76]) osc('sine', 410 * k, t, 1.6 / k, 0.03 / k, D); return rnd(4, 9); } // a ship's bell
      for (const q of [0, 0.19]) { const o = osc('sawtooth', rnd(300, 340), t + q, 0.13, 0.022, filt('bandpass', 900, 2, D)); o && o.frequency.linearRampToValueAtTime(280, t + q + 0.12); } return rnd(3, 8); } // the bulb horn of a cab
    if (id === 'chapada') return evChapada(t);
    if (id === 'touge') { const f = Math.random() < 0.7 ? 4300 : 5100; for (let i = 0; i < 6; i++) osc('sine', f, t + i * 0.03, 0.014, 0.05, ambBed); return rnd(0.6, 1.4); } // grillons
    if (id === 'steam') { const p = ambPos, D = ambEvG; // the place decides the event (fractions of the lap, as AMBZ.steam)
      if (p < 0.05 || p > 0.985) { if (Math.random() < 0.5) { for (let i = 0; i < 7; i++) osc('sine', 1650, t + i * 0.09, 0.12, 0.02, D); return rnd(3, 6); } const o = osc('sawtooth', rnd(170, 230), t, 0.8, 0.028, filt('bandpass', 950, 2, D)); o && o.frequency.linearRampToValueAtTime(rnd(240, 300), t + 0.4); return rnd(2, 4); } // the station: the handbell of the departure, or a porter's call
      if (p < 0.2) { for (let i = 0, n = 2 + Math.random() * 4 | 0, f = rnd(2600, 4000); i < n; i++) { const o = osc('sine', f, t + i * 0.1, 0.07, 0.035, D); o && o.frequency.exponentialRampToValueAtTime(f * rnd(0.8, 1.4), t + i * 0.1 + 0.06); } return rnd(1.2, 3.5); } // the tea slopes: birds
      if (p < 0.508) { for (const [k, v] of [[1, 0.035], [2.76, 0.014], [5.4, 0.006]]) osc('sine', 392 * k, t, 2.6 / Math.sqrt(k), v, D); return rnd(3.5, 7); } // the spiral: the bell of a prayer wheel
      if (p < 0.736) { for (let i = 0; i < 2; i++) { const o = osc('sawtooth', 620, t + i * 0.55, 0.45, 0.03, filt('bandpass', 1300, 3, D)); if (o) { o.frequency.linearRampToValueAtTime(1050, t + i * 0.55 + 0.2); o.frequency.linearRampToValueAtTime(700, t + i * 0.55 + 0.42); } } return rnd(4, 8); } // the gorge: a peacock
      if (p < 0.883) { if (Math.random() < 0.5) { for (let i = 0; i < 5; i++) nz(t + i * 0.13, 0.07, i % 2 ? 0.04 : 0.07, D, 'lowpass', i % 2 ? 700 : 300, 1); return rnd(1, 2.5); } const o = osc('sawtooth', rnd(180, 260), t, 0.6, 0.028, filt('bandpass', 1100, 2, D)); o && o.frequency.linearRampToValueAtTime(rnd(220, 320), t + 0.35); return rnd(1, 2.5); } // the bazaar: a dhol down an alley, or a merchant's cry
      for (let i = 0; i < 2; i++) { osc('triangle', 1450, t + i * 0.3, 0.25, 0.04, D); osc('triangle', 2310, t + i * 0.3, 0.15, 0.02, D); } return rnd(1, 2.2); } // the works: a hammer on the anvil
    if (id === 'paris') { for (let i = 0, n = 2 + Math.random() * 4 | 0, f = rnd(2600, 3800); i < n; i++) { const o = osc('sine', f, t + i * 0.11, 0.08, 0.04, ambBed); o && o.frequency.exponentialRampToValueAtTime(f * rnd(0.8, 1.4), t + i * 0.11 + 0.07); } return rnd(1.5, 5); } // oiseaux
    if (id === 'wangan') { for (const [type, f] of [['sawtooth', 98], ['square', 147]]) { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f; o.connect(filt('lowpass', 420, 0.7, g)); g.connect(ambBed);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 0.4); g.gain.setValueAtTime(0.05, t + 2.2); g.gain.linearRampToValueAtTime(0, t + 3); o.start(t); o.stop(t + 3.1); } return rnd(25, 45); } // corne de navire
    if (id === 'ville') { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.setValueAtTime(620, t); for (let i = 0; i < 4; i++) { o.frequency.linearRampToValueAtTime(840, t + i + 0.5); o.frequency.linearRampToValueAtTime(620, t + i + 1); }
      o.connect(filt('lowpass', 1200, 0.7, g)); g.connect(ambBed); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.03, t + 1.5); g.gain.linearRampToValueAtTime(0, t + 4); o.start(t); o.stop(t + 4.1); return rnd(25, 50); } // distant siren
    if (id === 'area51') { if (ambUnder > 0.5) return rnd(5, 10); // indoors the scenery places its own sounds
      if (Math.random() < 0.5) { const o = osc('sine', rnd(520, 640), t, 1.6, 0.025, ambEvG); o && o.frequency.exponentialRampToValueAtTime(rnd(820, 980), t + 0.5); o && o.frequency.exponentialRampToValueAtTime(rnd(560, 620), t + 1.5); } // a coyote, far off
      else gustB(t, rnd(0.25, 0.7), 0.05, ambEvG, 'bandpass', 2600, 1.5); return rnd(30, 70); } // or a short burst of radio static, no voice
    if (id === 'lune') { const D = ambEvG, f0 = Math.random() < 0.5 ? 118 : 168, n = 3 + (Math.random() * 3 | 0), out = filt('highpass', 500, 0.7, filt('lowpass', 2600, 0.7, D)); let u = t + 0.18; // the radio in the cabin, wordless: squelch, a beep, three to five syllables of one of two voices, the key released; one time in three a two-tone roger
      gustB(t, 0.1, 0.05, D, 'bandpass', 2500, 0.8); osc('sine', 1040, t + 0.08, 0.07, 0.03, D);
      for (let i = 0; i < n; i++, u += 0.13 + Math.random() * 0.08) { const f = f0 * (0.85 + Math.random() * 0.3); for (const F of VOY[Math.random() * 5 | 0]) noteL(u, 0.11, 0.12, filt('bandpass', F, 6, out), 'sawtooth', f, f * 0.9); }
      gustB(u, 0.06, 0.05, D, 'bandpass', 2500, 0.8); if (Math.random() < 0.33) { osc('sine', 880, u + 0.14, 0.08, 0.03, D); osc('sine', 1175, u + 0.26, 0.1, 0.03, D); }
      return ambPos < 0.1 || ambPos > 0.9 ? rnd(8, 15) : rnd(15, 30); } // more traffic near the base
    if (id === 'givre') { nowPlaying((BELLS && BELLS.ac === AC ? BELLS : BELLS = Object.assign(bells(), { ac: AC }))[Math.random() * 4 | 0], t, ambBed); return rnd(20, 40); } // sleigh bells, in the distance
    if (id === 'egee') { const p = ambPos, port = p < 0.138 || p >= 0.934, balcon = p >= 0.596 && p < 0.745; if (p > 0.2 && p < 0.5) ambCall = 0; // the place decides the event (fractions of the lap, as AMBZ.egee)
      if (balcon && !ambCall) { ambCall = 1; const lp = filt('lowpass', 420, 0.7, ambEvG); for (const f of [87, 131]) { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(g); g.connect(lp);
          g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.03, t + 0.4); g.gain.setValueAtTime(0.03, t + 1.7); g.gain.linearRampToValueAtTime(0, t + 2.4); o.start(t); o.stop(t + 2.5); } return rnd(5, 9); } // the ferry's horn from the horizon, once per lap
      if (port || balcon) { const pan = AC.createStereoPanner(), bp = filt('bandpass', 1500, 1.5, pan), v = Math.random() * 3 | 0, f = rnd(1600, 2000); pan.pan.value = rnd(-0.8, 0.8); pan.connect(ambEvG); // a gull, left or right, three calls: one long falling cry, two short ones, a laugh
        for (let i = 0, n = [1, 2, 4][v]; i < n; i++) { const d = [0.36, 0.2, 0.11][v], o = osc('sawtooth', f, t + i * (d + 0.06), d, 0.05, bp); o && o.frequency.exponentialRampToValueAtTime(f * (v === 2 ? 0.8 : 0.5), t + i * (d + 0.06) + d * 0.85); } return rnd(6, 14); }
      if (p < 0.426) { const c = nz(t, 2, 0.05, ambEvG, 'bandpass', 420, 0.6, nbuf, 0.7); c && c.frequency.linearRampToValueAtTime(620, t + 1); return rnd(9, 16); } // the Ascension: a gust of the meltemi, 2 s
      return 8; }
    if (id === 'volcan') { const p = ambPos, D = ambEvG, port = p >= 0.924 || p < 0.061, farm = p >= 0.061 && p < 0.237, high = p >= 0.237 && p < 0.613, down = p >= 0.711 && p < 0.889, coast = p >= 0.889 && p < 0.924; // the place decides the event (fractions of the lap, as AMBZ.volcan)
      if (ambUnder > 0.5 || !(port || farm || high || down || coast)) return rnd(3, 6); // nothing under the galleries nor on the caldera floor
      if (port && Math.random() < 0.3) { for (const [k, v] of [[1, 0.035], [2.4, 0.015], [3.9, 0.006]]) osc('sine', 330 * k, t, 1.8 / k, v, D); return rnd(5, 9); } // a buoy's bell out in the bay, dull
      if (port || coast || (down && Math.random() < 0.4)) { const pan = AC.createStereoPanner(), bp = filt('bandpass', 1500, 1.5, pan), v = Math.random() * 3 | 0, f = rnd(1500, 1900); pan.pan.value = rnd(-0.8, 0.8); pan.connect(D); // a gull, left or right, three calls (the egee recipe): one long falling cry, two short ones, a laugh
        for (let i = 0, n = [1, 2, 4][v]; i < n; i++) { const d = [0.36, 0.2, 0.11][v], o = osc('sawtooth', f, t + i * (d + 0.06), d, 0.05, bp); o && o.frequency.exponentialRampToValueAtTime(f * (v === 2 ? 0.8 : 0.5), t + i * (d + 0.06) + d * 0.85); } return rnd(6, 12); }
      if (farm || down) { const pan = AC.createStereoPanner(), o = osc('sawtooth', rnd(380, 460), t, 0.7, 0.014, filt('bandpass', 800, 3, pan)); pan.pan.value = rnd(-0.8, 0.8); pan.connect(D); if (o) for (let i = 0; i < 8; i++) o.frequency.setValueAtTime(o.frequency.value * (i % 2 ? 0.95 : 1.05), t + i * 0.09); return rnd(5, 9); } // a sheep, left or right
      for (let i = 0, n = 2 + (Math.random() * 2 | 0); i < n; i++) { const o = osc('sawtooth', rnd(260, 300), t + i * 0.34, 0.2, 0.03, filt('bandpass', 1100, 4, D)); o && o.frequency.linearRampToValueAtTime(220, t + i * 0.34 + 0.2); } return rnd(12, 20); } // the highland: a raven, two or three hoarse calls
    if (id === 'autoroute') { const p = ambPos, D = ambEvG; // the place decides the event (fractions of the lap, as AMBZ.autoroute); never regular
      if (ambUnder > 0.5) { osc('sine', rnd(1800, 2600), t, 0.02, 0.05, D); return rnd(1, 3); } // the metro: a drip
      if (p >= 0.223 && p < 0.628 && Math.random() < 0.4) { const c = nz(t, 0.8, 0.04, D, 'bandpass', 180, 6); c && c.frequency.linearRampToValueAtTime(120, t + 0.8); return rnd(9, 18); } // the flood and the motorway: a long creak of metal (a grounded barge, a hanging slab)
      if (p < 0.223 || p >= 0.96) { if (Math.random() < 0.6) for (let i = 0; i < 2; i++) { const o = osc('sine', 300, t + i * 0.45, 0.35, 0.03, D); o && o.frequency.linearRampToValueAtTime(260, t + i * 0.45 + 0.3); } // the boulevard: a dove coos
        else for (let i = 0; i < 2; i++) { const c = nz(t + i * 0.3, 0.18, 0.04, D, 'bandpass', 1400, 4); c && c.frequency.linearRampToValueAtTime(900, t + i * 0.3 + 0.18); } return rnd(5, 11); } // or a crow, far off
      return rnd(4, 8); }
    if (id === 'piliers') { const p = ambPos, D = ambEvG; if (ambUnder > 0.5) return rnd(2, 4); // nothing under the vault
      if (p < 0.16 || p > 0.92) { for (let i = 0, n = 2 + Math.random() * 4 | 0, f = rnd(2600, 4000); i < n; i++) { const o = osc('sine', f, t + i * 0.11, 0.08, 0.035, D); o && o.frequency.exponentialRampToValueAtTime(f * rnd(0.8, 1.4), t + i * 0.11 + 0.07); } return rnd(3, 8); } // songbirds in the woods
      if ((p > 0.16 && p < 0.42) || (p > 0.7 && p < 0.9)) { const o = osc('sine', rnd(2300, 2700), t, 0.8, 0.03, D); o && o.frequency.exponentialRampToValueAtTime(1500, t + 0.7); return rnd(8, 15); } // a raptor's cry over the void, far
      return rnd(4, 8); }
    if (id === 'mekong') { const p = ambPos, pan = AC.createStereoPanner(), D = pan; pan.pan.value = rnd(-0.8, 0.8); pan.connect(ambEvG); // the place decides the event (fractions of the lap, as AMBZ.mekong)
      if (live) setTimeout(() => pan.disconnect(), 6000);
      if (p < 0.114 || p > 0.258 && p < 0.396) { if (Math.random() < 0.5) { [[0, 0.13, 620, 700], [0.17, 0.13, 760, 820], [0.34, 0.55, 900, 560]].forEach(([at, dur, f, f1]) => noteL(t + at, dur, 0.035, filt('bandpass', 1500, 1.5, D), 'sawtooth', f, f1)); return rnd(5, 10); } // the fishermen and the village at dawn: a cock crows
        for (let i = 0, n = 2 + (Math.random() * 2 | 0); i < n; i++) nz(t + i * 0.28, 0.12, 0.05, D, 'bandpass', rnd(420, 560), 3); return rnd(4, 8); } // or a dog, far off
      if (p < 0.258) { if (Math.random() < 0.5) for (let i = 0; i < 2; i++) osc('triangle', 1250, t + i * 0.22, 0.3, 0.03, D); else { const o = osc('sawtooth', rnd(240, 320), t, 0.6, 0.028, filt('bandpass', 1200, 2, D)); o && o.frequency.linearRampToValueAtTime(rnd(300, 420), t + 0.35); } return rnd(1.5, 3.5); } // the market: a vendor's bell, or their call
      if (p < 0.681) { if (Math.random() < 0.3) { for (let i = 0; i < 4; i++) { noteL(t + i * 0.5, 0.09, 0.03, D, 'triangle', 900, 1150); noteL(t + i * 0.5 + 0.13, 0.16, 0.035, D, 'triangle', 720, 560); } return rnd(6, 11); } // the palm grove: a tokay gecko says its name
        for (let i = 0, n = 2 + Math.random() * 4 | 0, f = rnd(2200, 3600); i < n; i++) { const o = osc('sine', f, t + i * 0.12, 0.09, 0.035, D); o && o.frequency.exponentialRampToValueAtTime(f * rnd(0.7, 1.4), t + i * 0.12 + 0.08); } return rnd(1.5, 4); } // or birds
      if (p < 0.8825) { if (Math.random() < 0.35) { HITS.horn(t, gain(0.14, D)); return rnd(8, 14); } nz(t, 0.05, 0.05, D, 'bandpass', 2200, 3); osc('triangle', rnd(380, 520), t, 0.6, 0.025, D); return rnd(2, 5); } // the port: a cargo boat's horn, or metal struck on a deck
      for (const [k, v] of [[1, 0.04], [2.36, 0.02], [2.76, 0.012]]) osc('sine', 220 * k, t, 3.5 / k, v, D); return rnd(9, 15); } // the Great Mekong: a temple bell across the water
    if (id === 'perse') { const p = ambPos, D = ambEvG; // the place decides the event: fractions of the lap, or the vault (ambUnder)
      if (ambUnder > 0.5) { if (Math.random() < 0.6) { const f = rnd(1900, 2700), n = 3 + Math.random() * 4 | 0; for (let i = 0; i < n; i++) osc('triangle', f * (i % 2 ? 1.5 : 1), t + i * 0.19, 0.09, 0.035, D); } // a coppersmith's hammer
        else { const o = osc('sawtooth', rnd(170, 230), t, 0.9, 0.03, filt('bandpass', 950, 2, D)); o && o.frequency.linearRampToValueAtTime(rnd(240, 300), t + 0.5); } return rnd(0.8, 2.2); } // or a merchant's call
      if (p > 0.3 && p < 0.365) { nowPlaying((BELLS && BELLS.ac === AC ? BELLS : BELLS = Object.assign(bells(), { ac: AC }))[Math.random() * 4 | 0], t, D); return rnd(1.2, 2.5); } // the caravan's bells, as you run alongside it
      if (p > 0.632 && p < 0.72) { for (let i = 0, n = 2 + Math.random() * 4 | 0, f = rnd(2800, 4200); i < n; i++) { const o = osc('sine', f, t + i * 0.1, 0.07, 0.035, D); o && o.frequency.exponentialRampToValueAtTime(f * rnd(0.8, 1.4), t + i * 0.1 + 0.06); } return rnd(0.8, 2.5); } // the garden birds
      if (p > 0.872 && p < 0.994) { if (p > 0.94 && !ambCall) { ambCall = 1; [0, 2, 3, 2, 0, -2, 0].forEach((d, i) => { const f = 392 * 2 ** (d / 12), o = osc('sine', f, t + i * 0.8, 0.9, 0.022, D); o && o.frequency.linearRampToValueAtTime(f * 1.02, t + i * 0.8 + 0.7); }); return 6; } // the distant call (a flute), once per lap, on the way back to the line
        const o = osc('sawtooth', rnd(180, 260), t, 0.6, 0.028, filt('bandpass', 1100, 2, D)); o && o.frequency.linearRampToValueAtTime(rnd(220, 320), t + 0.35); for (let i = 0; i < 4; i++) nz(t + 0.9 + i * 0.16, 0.05, 0.05, D, 'lowpass', 700, 0.7); return rnd(1.2, 3); } // a merchant's cry, hooves
      if (p < 0.28 || p >= 0.994) { ambCall = 0; if (Math.random() < 0.5) for (let i = 0, n = 2 + (Math.random() * 2 | 0); i < n; i++) nz(t + i * 0.28, 0.12, 0.05, D, 'bandpass', rnd(420, 560), 3); // the plain: a dog, far off
        else { const o = osc('sawtooth', 420, t, 0.7, 0.012, filt('bandpass', 800, 3, D)); if (o) for (let i = 0; i < 8; i++) o.frequency.setValueAtTime(i % 2 ? 400 : 440, t + i * 0.09); } return rnd(4, 9); } // or a bleat
      if (p > 0.369 && p < 0.52) { const c = nz(t, 2.4, 0.06, D, 'bandpass', 500, 0.8, nbuf, 1); c && c.frequency.linearRampToValueAtTime(900, t + 1.2); return rnd(3, 6); } // the staircase and the terrace: a gust over the height
      return 3; }
    return 10;
  }
  // ---------- DJ transition (MULTI-PISTE track): two turntables, like a DJ mixing two records ----------
  // A turntable = the chain from chain() and the sequencer state. The 'home' turntable lives in the module's variables; during a transition,
  // the second one is stored in dk.B and takes their place while its steps are written (stash / pose).
  const stash = () => ({ ST, station, S16, t0, nextT, stp, strip, was, drumF, drumG, kdrv, swF, busDry, busDrv, duckG, bsat, fuzz, acid, dly, dlyFb, echoIn, choIn, revIn, mrevG, drumRv,
    eqL, eqM, eqH, hpF, djF, djL, fad, secG, dipG, tuneG, bigS, lastFill, lastRoll, exitAt, curRoot, lastN, lastB, voiceL, entering, track, fileIn });
  const pose = d => ({ ST, station, S16, t0, nextT, stp, strip, was, drumF, drumG, kdrv, swF, busDry, busDrv, duckG, bsat, fuzz, acid, dly, dlyFb, echoIn, choIn, revIn, mrevG, drumRv,
    eqL, eqM, eqH, hpF, djF, djL, fad, secG, dipG, tuneG, bigS, lastFill, lastRoll, exitAt, curRoot, lastN, lastB, voiceL, entering, track, fileIn } = d);
  // each map's station in MULTI-PISTE: club tracks with a steady kick drum, easy to line up with one another
  // By name; elsewhere, the first station that has a score. The records follow the shared tempo by their speed, as on real turntables.
  const DJS = ['NEON CITY FM', 'KARASU SPEED', 'BAY 138', 'FILTRE FM', '808 BOULEVARD', 'KOP 170', 'POLAIRE 118', 'GARRIGUE FM'], djSt = m => { const i = m.radio.findIndex(s => DJS.includes(s.name)); return i < 0 ? m.radio.findIndex(s => s.form) : i; };
  // mixer(M2, dur), SOUND.mix: the transition to map M2's station, finished after dur seconds. On the grid of the old track (A):
  //   turntable B starts at the next bar, locked to A's tempo and beats, without its bass (low cut), and fades in;
  //   halfway, the bass is swapped (A's low end leaves, B's arrives); A closes (a falling high cut), then A stops
  //   letting its echo trail (echo out) while its fade finishes; the bus compression glues the two tracks together while they play together.
  //   The shared tempo glides from A's to B's (both turntables follow it, so they stay locked); at the end B is alone, at its own tempo.
  // At the end, the state is that of mapDef(M2), with the map's MULTI-PISTE station (djSt).
  function mixer(M2, dur) {
    if (!AC || menu) return mapDef(M2, djSt(M2));
    if (dk) endMix();
    const now = AC.currentTime, A = stash(), tS = nextT + ((16 - stp % 16) % 16) * S16, tE = Math.max(now + dur, tS + 8 * S16), L = tE - tS, bA = 60 / S16 / 4;
    loadRadios(ST, M2.radio); chain(); track = null; ST = M2.radio; station = djSt(M2); entering = true; retune(tS); tuneG.gain.value = lvl(); S16 = A.S16; // turntable B, built in the module's variables
    const bB = ST[station].bpm, B = stash(); pose(A);
    const lin = (p, pts) => { p.cancelScheduledValues(now); p.setValueAtTime(p.value, now); for (const [u, v, ex] of pts) p[ex ? 'exponentialRampToValueAtTime' : 'linearRampToValueAtTime'](v, tS + u * L); };
    const tX = 0.5; // bass swap
    B.fad.gain.value = 0; lin(B.fad.gain, [[0, 0], [0.35, 0.65], [0.65, 1]]);
    lin(B.djF.frequency, [[0, 380, 1], [tX, 380, 1], [tX + 0.06, 10, 1]]);
    lin(A.djF.frequency, [[0, 10, 1], [tX, 10, 1], [tX + 0.06, 380, 1]]);
    lin(A.djL.frequency, [[tX + 0.06, 20000, 1], [0.85, 700, 1]]);
    lin(A.fad.gain, [[0.4, 1], [0.6, 0.7], [0.95, 0]]);
    lin(A.dlyFb.gain, [[0.7, A.dlyFb.gain.value], [0.8, 0.62]]); lin(A.echoIn.gain, [[0.7, 1], [0.8, 2]]);
    lin(mixDry.gain, [[0, 1], [0.15, 0], [0.85, 0], [1, 1]]); lin(mixW.gain, [[0, 0], [0.15, 1.1], [0.85, 1.1], [1, 0]]);
    dk = { M2, A, B, tS, tE, L, bA, bB, stopA: tS + 0.8 * L };
  }
  const bpmA = t => { const u = clamp((t - dk.tS) / dk.L, 0, 1), v = clamp((u - 0.1) / 0.8, 0, 1); return lerp(dk.bA, dk.bB, v * v * (3 - 2 * v)); }; // shared tempo of the transition
  function endMix() { // turntable B becomes the home turntable (forced: cut short, and the old one falls silent at once)
    const now = AC.currentTime, A = stash(), d = dk; dk = null; pose(d.B); entering = false; S16 = 60 / ST[station].bpm / 4;
    for (const [p, v] of [[A.fad.gain, 0], [fad.gain, 1], [djF.frequency, 10], [djL.frequency, 20000], [mixDry.gain, 1], [mixW.gain, 0]]) { p.cancelScheduledValues(now); p.setTargetAtTime(v, now, 0.05); }
    if (track) track.src.playbackRate.setValueAtTime(pace(), now); if (A.track) A.track.src.stop(now + 6);
    if (live) setTimeout(() => A.fad.disconnect(), 6000); // the old turntable's echoes have died out
    M = d.M2; TH = M.th; mixDone = M; buildAmb();
  }
  function advance(ah) { // writes the home turntable's steps up to ah seconds ahead of the clock (during a transition: at the shared tempo)
    while (nextT < AC.currentTime - 0.2) { nextT += S16; stp++; } // tab in the background: skip ahead instead of catching up
    while (nextT < AC.currentTime + ah) { if (dk) { S16 = 60 / bpmA(nextT) / 4; if (track) track.src.playbackRate.setValueAtTime(pace(), nextT); } sched(stp++, nextT); nextT += S16; }
  }
  function pump() { // advances the sequencer up to 0.25 s ahead of the audio clock (0.5 s during a DJ transition: the next map is being built): a frame that stalls (rain at the WAN-9 port, garbage collection, compiled shader) no longer leaves a gap; the music reacts to race events up to 0.25 s later
    if (EC.pause) { nextT = Math.max(nextT, AC.currentTime + 0.05); return; } // music editor stopped: the sequencer waits, the context stays open to try a note
    if (!dk) return advance(0.25);
    if (AC.currentTime >= dk.tE) { endMix(); return advance(0.25); }
    const A = stash(); pose(dk.B); advance(0.5); dk.B = stash(); pose(A); // turntable B
    if (nextT < dk.stopA) advance(0.5); else nextT = Math.max(nextT, AC.currentTime); // turntable A stops at 80%: only its echo continues
  }
  // Engines: n = firings per two-revolution cycle; irr = weight of the harmonics between two firings (the gallop of a cross-plane V8, the song of a 5-cylinder);
  // rasp = the rasp (noise chopped at the firing rate); pipe = resonance of the exhaust line (Hz). The rotary: two rotors, smooth and very rasping.
  // Physical engine model, after Baldan, Lachambre, Delle Monache, Boussard, "Physically informed car engine sound synthesis for virtual and augmented environments" (2015),
  // and its Web Audio transcription by Antonio-R1 (engine-sound-generator, MIT): each cylinder pushes an impulse (piston + ignition) into waveguides
  // (intake, cylinder, exhaust, manifold) whose valves open and close the ends; the manifolds join in a straight tube, a silencer
  // (waveguides in parallel) and an exitAt. What you hear: the exhaust outlet, plus the intake and the vibrations of the blk. Lengths in samples at 44.1 kHz.
  // n: cylinders (firings per two-revolution cycle); irr: force difference between cylinders and from one cycle to the next (the grain); off: timing offset of each (cross-plane V8: slightly uneven, hence the gallop); ign: ignition duration (fraction of a cycle)
  // hull: a boat. No tyres and no gearbox: the water along the hull instead, and wood instead of sheet metal when it hits
  // optional: pitch = share of the heard rpm kept from half revs up (idle hardly moves; the turbo whistle follows), body = dB added at 120 Hz, lv = level, to make up for what the ear loses that low; the rivals, heard from afar, only take pitch
  const MOTOR = {
    hooves: { n: 4, ign: 0.016, irr: 0.2, int: 100, exh: 100, ext: 100, str: 128, muf: [10, 15, 20, 25], out: 5, hoof: 1 }, // a team of horses: the engine sleeps, its beats are played by hooves()
    steam: { n: 4, ign: 0.016, irr: 0.2, int: 100, exh: 100, ext: 100, str: 128, muf: [10, 15, 20, 25], out: 5, hoof: 1, chuff: 1 }, // a steam engine: the piston engine sleeps too, chuffs() beats in its place
    rex: { n: 4, ign: 0.016, irr: 0.2, int: 100, exh: 100, ext: 100, str: 128, muf: [10, 15, 20, 25], out: 5, hoof: 1, rex: 1 }, // a tyrannosaur: no engine either, strides() plays its two feet, its breath and its growl
    skis: { n: 4, ign: 0.016, irr: 0.2, int: 100, exh: 100, ext: 100, str: 128, muf: [10, 15, 20, 25], out: 5, hoof: 1, ski: 1, own: 1 }, // no engine at all: the edges on the snow, written by skis(). own: its voice has a function of its own
    magnet: { n: 4, ign: 0.016, irr: 0.2, int: 100, exh: 100, ext: 100, str: 128, muf: [10, 15, 20, 25], out: 5, hoof: 1, mag: 1, own: 1 }, // a bin that floats (orbital): magnets() hums in its place
    l4: { n: 4, ign: 0.016, irr: 0.2, int: 100, exh: 100, ext: 100, str: 128, muf: [10, 15, 20, 25], out: 5 },
    l5: { n: 5, ign: 0.016, irr: 0.25, int: 90, exh: 110, ext: 90, str: 140, muf: [12, 17, 23, 29], out: 6 },
    l6: { n: 6, ign: 0.024, irr: 0.08, int: 110, exh: 125, ext: 110, str: 165, muf: [13, 19, 26, 33], out: 8, pitch: 0.7, body: 2, lv: 0.6 }, // straight six (ville): soft and round, well under the music
    l6b: { n: 6, ign: 0.018, irr: 0.22, int: 120, exh: 140, ext: 120, str: 180, muf: [14, 20, 27, 35], out: 8, pitch: 0.6, body: 4, lv: 1.25 }, // big straight six (wangan): long pipes, heard deep
    v8: { n: 8, ign: 0.012, irr: 0.3, int: 120, exh: 140, ext: 120, str: 180, muf: [14, 20, 27, 35], out: 8, off: [0, 0.14, 0.24, 0.395, 0.5, 0.61, 0.76, 0.855] },
    l8: { n: 8, ign: 0.02, irr: 0.1, int: 130, exh: 150, ext: 130, str: 200, muf: [15, 21, 28, 36], out: 9, pitch: 0.6, body: 4, lv: 0.9, whine: 1 }, // straight eight (extravaganza): even and deep; whine: a supercharger, whose whistle follows the revs and the load
    v8seventy: { n: 8, ign: 0.02, irr: 0.42, int: 150, exh: 185, ext: 150, str: 230, muf: [17, 24, 32, 41], out: 10, off: [0, 0.145, 0.235, 0.4, 0.5, 0.605, 0.765, 0.85], pitch: 0.55, body: 5, lv: 1 }, // big lazy eight of 1970 (speedland): uneven, long pipes, well under the note of v8
    v10: { n: 10, ign: 0.01, irr: 0.18, int: 90, exh: 100, ext: 90, str: 150, muf: [11, 16, 22, 28], out: 6 },
    longtail: { n: 4, ign: 0.009, irr: 0.3, int: 80, exh: 70, ext: 60, str: 90, muf: [6, 9, 13, 17], out: 3, pitch: 0.95, lv: 0.85, hull: 1 }, // a car engine on a pole, four short open pipes: raw and uneven
    rot: { n: 4, ign: 0.03, irr: 0.1, int: 60, exh: 50, ext: 60, str: 100, muf: [8, 12, 16, 20], out: 4 },
  };
  const TRUCK = { n: 6, ign: 0.02, irr: 0.2, int: 160, exh: 200, ext: 160, str: 260, muf: [20, 28, 36, 46], out: 10 }; // heavy traffic diesel, running around 1,500 rpm
  // Acoustics of the place: what the walls, facades and terrain send back (engine, tyres, impacts). slap = delay of the first echo (s), sl = its level,
  // wall = what the road edge adds when you hug it (facades, guardrails, walls; 0 on open ground), rv = reverb, dur = its duration (s), lp = its clarity (Hz).
  // In a tunnel, the echo becomes short and strong, and the tunnel reverb (rev) takes over.
  const ACOUSTICS = {
    extinction: { slap: 0.15, sl: 0.08, intoWall: 0.3, rv: 0.05, dur: 1.8, lp: 2600, spots: [[0.045, 0.17, 1.6], [0.338, 0.4266, 3], [0.795, 0.925, 0.4]] }, // open country; the trunks answer, the cliffs more, the ash not at all
    ville: { slap: 0.034, sl: 0.3, intoWall: 1, rv: 0.12, dur: 1.2, lp: 4000 }, // narrow streets between the towers
    touge: { slap: 0.16, sl: 0.12, intoWall: 0.4, rv: 0.06, dur: 2.2, lp: 2500 }, // the mountain returns the echo from afar; forest that muffles it
    chapada: { slap: 0.11, sl: 0.1, intoWall: 0.5, rv: 0.07, dur: 1.9, lp: 2600 }, // a forest valley: the echo comes back from the trunks and the walls of the city, quickly muffled
    wangan: { slap: 0.022, sl: 0.2, intoWall: 0.8, rv: 0.06, dur: 1, lp: 4500 }, // elevated motorway between two concrete barriers
    paris: { slap: 0.028, sl: 0.3, intoWall: 1, rv: 0.14, dur: 1.4, lp: 3800 }, // stone facades
    canal: { slap: 0.05, sl: 0.25, intoWall: 0.7, rv: 0.1, dur: 1.6, lp: 3500 }, // the concrete bed of the canal
    stade: { slap: 0.09, sl: 0.25, intoWall: 0.5, rv: 0.45, dur: 3, lp: 3000 }, // covered arena: large hall
    barrage: { slap: 0.14, sl: 0.12, intoWall: 0.5, rv: 0.1, dur: 2, lp: 3000 }, // steep valley: the echo returns from afar
    givre: { slap: 0.06, sl: 0.04, intoWall: 0.2, rv: 0.03, dur: 0.8, lp: 2000 }, // snow absorbs the sound
    terre: { slap: 0.12, sl: 0.06, intoWall: 0, rv: 0.03, dur: 1, lp: 2500 }, // open scrubland
    egee: { slap: 0.17, sl: 0.12, intoWall: 0.35, rv: 0.04, dur: 1.3, lp: 3400 }, // open air; the cliff of the Ascension and the Balcon returns one short echo
    steam: { slap: 0.16, sl: 0.13, intoWall: 0.6, rv: 0.06, dur: 2.2, lp: 3000, spots: [[0.015, 0.043, 4.5], [0.555, 0.594, 1.6], [0.61, 0.628, 3.5], [0.745, 0.88, 2], [0.908, 0.932, 4.5]] }, // a mountain echo; the station hall, the viaduct, the cutting, the street of the bazaar and the works hall answer more
    piliers: { slap: 0.30, sl: 0.1, intoWall: 0.5, rv: 0.05, dur: 2.6, lp: 3000 }, // the pillars answer from far: a long late echo
    volcan: { slap: 0.28, sl: 0.1, intoWall: 0.55, rv: 0.06, dur: 2.0, lp: 3200, spots: [[0.645, 0.683, 2.5]] }, // quick returns off the basalt scarps in the open; the walled floor of the caldera answers more (the galleries take the tunnel's own reverb)
    perse: { slap: 0.045, sl: 0.22, intoWall: 0.7, rv: 0.09, dur: 2.6, lp: 3400, spots: [[0.455, 0.468, 3.5], [0.523, 0.624, 4.5]] }, // earth facades; spots = [from, to, factor] on the place's room, in fractions of the lap: the passage under the Porte des Nations, the hall of a hundred columns
    area51: { slap: 0.13, sl: 0.08, intoWall: 0.3, rv: 0.04, dur: 1.8, lp: 2800 }, // open basin; the hall and the underground take the tunnel reverb (the scenery declares them indoor)
    autoroute: { slap: 0.05, sl: 0.25, intoWall: 0.9, rv: 0.1, dur: 1.5, lp: 3600, spots: [[0.669, 0.703, 3.5], [0.898, 0.935, 4.5]] }, // facades both sides: a quick slap; a longer room in the cave and in the tram stop (the covered trench takes the tunnel reverb)
    mekong: { slap: 0.12, sl: 0.08, intoWall: 0.4, rv: 0.04, dur: 1.4, lp: 3000 }, // open water, houses and trees that answer softly
    lune: { slap: 0.012, sl: 0.03, intoWall: 0.15, rv: 0.01, dur: 0.5, lp: 1400 }, // no air: no echo at all outside, only the cabin; the hall and the tunnel take the tunnel reverb
    whiteout: { slap: 0.19, sl: 0.08, intoWall: 0.3, rv: 0.04, dur: 2.2, lp: 2600, spots: [[0.158, 0.307, 4]] }, // the snow absorbs; only the walls of the gorge answer
    extravaganza: { slap: 0.04, sl: 0.16, intoWall: 0.7, rv: 0.07, dur: 1.5, lp: 3400, spots: [[0, 0.194, 0.4], [0.44, 0.523, 0.5], [0.523, 0.713, 1.7], [0.865, 0.877, 5]] }, // facades; the open estate and the bridge answer less, the streets between the towers more, the hall of the palace like a hall
    speedland: { slap: 0.09, sl: 0.08, intoWall: 0.35, rv: 0.04, dur: 1.7, lp: 3200, spots: [[0.938, 0.962, 5.5]] }, // an open park; the Hall of Champions answers like the hall it is
    attempt: { slap: 0.04, sl: 0.1, intoWall: 0.5, rv: 0.05, dur: 1, lp: 3000 },
  };
  const MOTOR_JS = `
class WG { // wave guide: two delay lines (forward, back); a, b: reflection at the left and right ends
  constructor(L, a, b) { this.L = L; this.r = new Float32Array(L); this.l = new Float32Array(L); this.p = 0; this.a = a; this.b = b; this.oL = 0; this.oR = 0; }
  step(iL, iR) { const p = this.p, xr = this.r[p], xl = this.l[p]; this.oR = xr * (1 - this.b); this.oL = xl * (1 - this.a); this.r[p] = iL + xl * this.a; this.l[p] = iR + xr * this.b; this.p = p + 1 === this.L ? 0 : p + 1; }
}
const mix = (v, o, c) => c + (o - c) * v, TAU = 2 * Math.PI, PB = 1.5; // PB: weight of the direct exhaust puffs
class Moteur extends AudioWorkletProcessor {
  static get parameterDescriptors() { return [{ name: 'rpm', defaultValue: 900, minValue: 0, maxValue: 15000 }, { name: 'load', defaultValue: 0, minValue: 0, maxValue: 1 }, { name: 'dmg', defaultValue: 0, minValue: 0, maxValue: 1 }]; } // dmgP: car damage (game.js), which detunes the ignition
  constructor() { super(); this.rev = 0; this.jit = 0; this.bl = 0; this.pf = 0; this.dx = 0; this.dy = 0; this.vit = true; this.port.onmessage = e => { if (e.data && e.data.asleep !== undefined) this.asleep = e.data.asleep; else if (e.data) this.cfg(e.data); else this.vit = false; }; } // asleep: vehicle inaudible, nothing is computed (the output stays at zero)
  cfg(P) { const k = sampleRate / 44100, L = x => Math.max(2, Math.round(x * k));
    this.ign = P.ign; this.irr = P.irr; this.off = P.off || Array.from({ length: P.n }, (_, i) => i / P.n);
    this.C = this.off.map(() => ({ k: 1 + P.irr * (Math.random() * 2 - 1), f: 1, x0: 1, cy: new WG(L(10), 0.75, 0.75), in: new WG(L(P.int), 0.01, 0.95), ex: new WG(L(P.exh), 0.95, 0.01), xt: new WG(L(P.ext), 0.01, 0.01) }));
    this.st = new WG(L(P.str), 0.01, 0.01); this.mu = P.muf.map(x => new WG(L(x), 0.01, 0.01)); this.ou = new WG(L(P.out), 0.01, 0.01); }
  process(_, outs, par) {
    if (!this.C || this.asleep) return this.vit; // no configuration yet, or asleep
    const o = outs[0][0], R = par.rpm, LD = par.load, dg = par.dmg[0], C = this.C, n = C.length, m = this.mu.length, kb = 1 - Math.exp(-TAU * 125 / sampleRate), kp = 1 - Math.exp(-TAU * 4000 / sampleRate);
    for (let s = 0; s < o.length; s++) {
      const rpm = R.length > 1 ? R[s] : R[0], ld = LD.length > 1 ? LD[s] : LD[0], ig = 5 * (0.2 + 0.8 * ld);
      this.rev = (this.rev + rpm / 120 / sampleRate) % 1; this.jit += (Math.random() * 0.006 - this.jit) * 0.003; // crankshaft, and the slight wobble of a real engine
      const stL = this.st.oL / n; let sx = 0, si = 0, sb = 0, sp = 0;
      for (let i = 0; i < n; i++) { const c = C[i], x = (this.rev + this.off[i] + this.jit) % 1;
        const iv = x < 0.25 ? Math.sin(2 * TAU * x) : 0, ev = x > 0.75 ? -Math.sin(2 * TAU * x) : 0;
        if (x < c.x0) c.f = Math.random() < dg * dg * 0.3 ? 0 : c.k * (1 + (this.irr + dg * 0.8) * 1.5 * (Math.random() * 2 - 1)); c.x0 = x; // worn: more uneven cylinders, and misfires // new explosion: each cylinder has its own strength, and it varies from one cycle to the next
        const ia = this.ign * 0.2, e = x < ia ? x / ia : x < this.ign * 4 ? Math.exp((ia - x) / (this.ign * 0.6)) : 0; // steep front, then the expansion
        const dr = 1.5 * Math.cos(2 * TAU * x) + ig * c.f * e * (1 + 0.5 * (Math.random() * 2 - 1)); // piston + explosion (with its noise)
        c.in.b = mix(iv, 0.01, 0.95); c.cy.a = mix(iv, 0.01, 0.95); c.cy.b = mix(ev, 0.01, 0.95); c.ex.a = mix(ev, 0.01, 0.95);
        c.in.step((Math.random() * 2 - 1) * iv * 0.2 * (0.3 + 0.7 * ld), c.cy.oL * 0.5);
        c.cy.step(dr + c.in.oR * 0.5, c.ex.oL * 0.5);
        c.ex.step(c.cy.oR, c.xt.oL); c.xt.step(c.ex.oR, stL);
        const xb = x - 0.75; if (xb >= 0) sp += c.f * (0.35 + 0.65 * ld) * Math.exp(-xb / (this.ign * 1.5)) * (xb < this.ign * 0.15 ? xb / (this.ign * 0.15) : 1) * (1 + 0.6 * (Math.random() * 2 - 1)); // exhaust puff at valve opening: steep front, expansion, breath
        sx += c.xt.oR; si += c.in.oL; sb += c.cy.oL; }
      let mL = 0, mR = 0; const sR = this.st.oR / m, oL = this.ou.oL / m;
      for (const w of this.mu) { w.step(sR, oL); mL += w.oL; mR += w.oR; }
      this.st.step(sx, mL); this.ou.step(mR, 0);
      this.bl += (sb - this.bl) * kb; // block vibrations, below 125 Hz
      this.pf += (sp - this.pf) * kp; const y = this.ou.oR + 0.35 * si + 0.5 * this.bl + PB * this.pf, d = y - this.dx + 0.995 * this.dy; this.dx = y; this.dy = d; o[s] = d; // + coupe-continu
    }
    return this.vit;
  }
}
registerProcessor('engine', Moteur);`;
  let modOk = false, modP = Promise.resolve();
  // The rpm that is heard, from the real one. In a race the engine lives between 73 and 93 % of the limiter: at its true pitch it screams all lap long. Heard lower (78 % at the limiter),
  // and lower again in top gear, like a long cruising ratio; idle unchanged. Sound only: shifting earlier in sim.js cost up to 7 % of lap time and removed most gear changes
  const heard = (x, top) => (0.05 + 0.58 * x + 0.15 * x * x) * (top ? 0.86 : 1), topGear = j => (j.gear ?? j.car.gear) === M.car.ratios.length - 1,
    tuned = (P, x, top) => heard(x, top) * (1 - (1 - (P.pitch || 1)) * Math.min(1, 2 * x)); // the same through the pitch of its architecture (MOTOR)
  function plug(v) { // the physical engine arrives once the module is loaded (a moment after init)
    try { const n = new AudioWorkletNode(AC, 'engine', { numberOfInputs: 0, outputChannelCount: [1] }); n.connect(v.eng); v.node = n; v.typ = null;
      v.src.push({ stop: () => setTimeout(() => { n.disconnect(); n.port.postMessage(0); }, 400) }); } catch (e) { }
  }
  const SEC = { gripCoef: 0, rollAmt: 0, corner: 0, aq: 0 }, RL = 0.06, ML = 0.07, GL = 0.25; // default ground (listening bench): dry asphalt; levels of rolling, gravel, sliding
  // A voice = what a player hears of their car; vm, vp: its two outputs (engine and gearbox; tyres and rolling), that hush() closes.
  // Engine: the physical model (MOTOR_JS) → slight saturation under load → body → contact breaker; + the turbo whistle.
  // Tyres (rolling noise of a road tyre: peak around 800-1,200 Hz, rising with speed): asphalt, gravel on dirt, muffled on snow, cobble hammering, water on wet ground; skid; scrub.
  // ns: the noise source; mot, pneu: where the engine and the tyres come out; src: what has to be stopped to remove the voice
  function voice(ns, motorFam, tire, src = [], blow = V.impact) { // blow: where its nitro goes
    const vm = gain(0, motorFam), vp = gain(0, tire), go = o => { o.start(0, Math.random() * 2); src.push(o); return o; }, os = (type, f) => { const o = AC.createOscillator(); o.type = type; o.frequency.value = f; o.start(); src.push(o); return o; };
    const slowSrc = r => { const s = AC.createBufferSource(); s.buffer = nbuf; s.loop = true; s.playbackRate.value = r; return go(s); }; // noise read very slowly: a random variation, below 50 Hz
    const out = gain(0, vm), lim = gain(1, out), soft = filt('lowpass', 4000, 0.6, lim), pres = filt('peaking', 420, 0.6, soft), body = filt('peaking', 120, 1, pres), hp = filt('highpass', 35, 0.7, body), eng = gain(0.6, shaper(1.5, hp));
    body.gain.value = 0; pres.gain.value = 5; // the engine is heard by its low mids (the music's kick and bass cover everything below 200 Hz), without its shrill top
    const limD = gain(0, lim.gain); os('square', 19).connect(limD); // contact breaker: ignition cut, restored, cut
    const twG = gain(0, vm), tw = os('sine', 1500); tw.connect(twG); ns.connect(filt('bandpass', 1800, 2, gain(0.1, twG))); // turbo: whistle and whoosh
    const rollAmt = gain(0, vp), rm = gain(0.7, rollAmt), rl = filt('bandpass', 900, 0.8, filt('lowpass', 2500, 0.7, rm)); ns.connect(rl); ns.connect(filt('lowpass', 120, 0.7, gain(0.8, rm))); // asphalt: rolling band + rumble of bumps
    slowSrc(0.004).connect(gain(0.3, rm.gain)); // the road's grain varies
    const gr = AC.createBufferSource(); gr.buffer = gbuf; gr.loop = true; go(gr);
    const looseG = gain(0, vp), mf = filt('bandpass', 1600, 0.6, filt('lowpass', 2500, 0.7, looseG)); gr.connect(mf); gr.connect(filt('bandpass', 250, 1, gain(0.5, looseG))); // gravel: the pebbles crackling; snow: duller
    const cobble = gain(0, vp), cobbleM = gain(0.5, cobble), po = os('square', 20); po.connect(gain(0.5, cobbleM.gain)); ns.connect(filt('bandpass', 400, 0.7, cobbleM)); // cobbles: hammering
    const limp = gain(0, vp); ns.connect(filt('bandpass', 2200, 0.6, limp)); // wet: the hiss of water being pushed aside
    const g = gain(0, vp), skid = takeLoop('effects', 'tyres', g), spray = gain(0, vp), dirt = takeLoop('effects', 'dirt', filt('lowpass', 2500, 0.7, spray)); const nit = gain(0, blow); src.push(skid, dirt, takeLoop('effects', 'flame', nit)); // nit: the turbine of the nitro, as long as it pushes; the tyres sliding: on asphalt; on earth, gravel or snow
    const v = { vm, vp, eng, body, out, lim, limD, tw, twG, rollAmt, rl, gr, looseG, mf, cobble, po, limp, g, skid, spray, nit, blow, motorFam: vm, src, gas: 0, crk: 0, typ: null, node: null }; // gas: the throttle at the previous frame; crk: the backfires that follow a lift off the throttle
    if (modOk) plug(v);
    return v;
  }
  // voice of a split-screen player: the same, behind a pan, with its own noise (stopping its sources is then enough to free everything).
  // The constant-power pan takes 3 dB off each voice: two engines together weigh what the solo one does, the compressor headroom does not move stepSec.
  function voicePan(p) {
    const pm = AC.createStereoPanner(), pp = AC.createStereoPanner(), pn = AC.createStereoPanner(), ns = AC.createBufferSource(); pm.pan.value = pp.pan.value = pn.pan.value = p; pm.connect(V.motorFam); pp.connect(V.tire); pn.connect(V.impact);
    ns.buffer = nbuf; ns.loop = true; ns.start(0, Math.random() * 2); return voice(ns, pm, pp, [ns], pn);
  }
  // voice of another vehicle (rival, truck): its physical engine, attenuated by distance (level and highs, as air does), placed in space by an HRTF PannerNode (front, behind, sides, headphones);
  // the distance stays set by hand (g, lp: zero rolloff); the Doppler effect goes through the engine speed (the pitch follows the rpm); wh: the air whoosh when it passes very close
  function voiceFar(ns) {
    const pan = AC.createPanner(); pan.panningModel = 'HRTF'; pan.distanceModel = 'linear'; pan.rolloffFactor = 0; pan.connect(V.motorFam); const g = gain(0, pan), lp = filt('lowpass', 8000, 0.7, g), eng = gain(1, lp), wh = gain(0, pan); ns.connect(filt('bandpass', 700, 0.8, wh));
    const v = { eng, g, lp, pan, wh, src: [], node: null, typ: null }; if (modOk) plug(v); return v;
  }
  // Hooves of a team (MOTOR.hooves): gait 0 to 3 (walk, trot, gallop, charge), when the feet land in a stride, as shares of it, and strides per second. Four horses never land together: each beat is a small cluster.
  // v.hoof: where the stride is; soft: 0 on paving (a clop), 1 on sand (a thud); d: where it comes out
  const GAIT = [[[0, 0.25, 0.5, 0.75], 1], [[0, 0.5], 1.6], [[0, 0.14, 0.44], 2], [[0, 0.12, 0.4], 2.6]];
  function hooves(v, dt, t, gait, x, soft, vol, d) { const [beats, rate] = GAIT[gait], a = v.hoof || 0, b = a + dt * rate * (0.9 + 0.2 * x); v.hoof = b % 1;
    for (const p of beats) for (const q of [p, p + 1]) if (q >= a && q < b) for (let i = 0; i < (gait > 1 ? 3 : 2); i++) { const at = t + i * 0.022 + Math.random() * 0.018, l = vol * (0.6 + 0.5 * Math.random()), f = 620 + Math.random() * 520;
      if (soft < 0.7) { nz(at, 0.05, l * (1 - soft), d, 'bandpass', 900 + Math.random() * 900, 3, nbuf, 0.001); for (const [k, g, len] of [[1, 0.3, 0.06], [2.3, 0.14, 0.035]]) { const o = osc('sine', f * k, at, len, l * g * (1 - soft), d); o && o.frequency.exponentialRampToValueAtTime(f * k * 0.8, at + len); } } // the shoe on stone: a hollow knock, two notes
      nz(at, 0.09, l * (0.7 + 0.8 * soft), d, 'lowpass', 260 + 160 * Math.random(), 1, nbuf, 0.002); osc('sine', 78 + Math.random() * 30, at, 0.07, l * 0.5, d); }
    if (b >= 1) { if (gait > 1) nz(t + 0.05, 0.2, vol * 0.42, d, 'bandpass', 620 + Math.random() * 200, 0.9, nbuf, 0.05); for (let i = 0; i < 3; i++) osc('triangle', 3100 + Math.random() * 2300, t + i * 0.03 + Math.random() * 0.05, 0.07, vol * 0.05, d); } } // once per stride: a galloping horse breathes out, the harness jingles
  // A tyrannosaur (MOTOR.rex): two feet, each lands once per stride, as on its model (shapes-extinction-vehicle.js) up to three a second: closer together, they sound like an engine; a breath out every other stride. v.hoof: the step reached; push: the nitro, longer strides; soft: 0 on hard ground, 1 in mud or ash
  function strides(v, dt, t, sp, push, soft, vol, d) { const a = v.hoof || 0, b = a + Math.min(push ? 3.6 : 3, 2 * sp / (3 + 0.25 * sp)) * dt, x = Math.min(1, sp / 55); v.hoof = b % 4;
    for (let n = Math.ceil(a); n < b; n++) { const at = t + (n - a) / (b - a) * dt + Math.random() * 0.05, l = vol * (n % 2 ? 0.85 : 1) * (0.85 + 0.3 * Math.random()), o = osc('sine', n % 2 ? 58 : 52, at, 0.16, l * 0.9, d); o && o.frequency.exponentialRampToValueAtTime(31, at + 0.15);
      nz(at, 0.1, l * (0.5 + 0.3 * x), d, 'lowpass', 300 - 120 * soft, 0.9, nbuf, 0.003); nz(at + 0.03, 0.07, l * 0.12 * (0.4 + x), d, 'bandpass', 1300 - 500 * soft, 0.8, nbuf, 0.01); // the weight, then the claws that leave the earth
      if (n % 4 === 0) nz(at + 0.05, 0.3, vol * (push ? 0.42 : 0.2), d, 'bandpass', push ? 420 : 340, 1.1, nbuf, 0.09); } }
  // his voice: a torn one, never a clean note. A hoarse noise shakes the level and the pitch of every layer, and a hard clip tears them: a growl from the chest, air through a wide throat and, for a roar, a scream on top that leaps up then falls.
  // dur, f: the note of the chest, up: where it climbs to, as a factor; scream: 0 to 1
  function growl(t, d, vol = 1, dur = 0.8, f = 46, up = 1.1, scream = 0) { const g = AC.createGain(), trem = AC.createGain(), rasp = AC.createBufferSource(), flutter = AC.createOscillator(), end = t + dur + 0.05, run = [rasp, flutter]; g.connect(d); trem.gain.value = 0.5; trem.connect(g);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.3 * vol, t + Math.min(0.09, dur * 0.14)); g.gain.setValueAtTime(0.3 * vol, t + dur * 0.45); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    rasp.buffer = nbuf; rasp.loop = true; const rough = filt('lowpass', 55, 0.7, gain(11, trem.gain)); rasp.connect(rough); flutter.type = 'sawtooth'; flutter.frequency.setValueAtTime(34, t); flutter.frequency.linearRampToValueAtTime(19, t + dur); flutter.connect(gain(0.3, trem.gain));
    const torn = (type, n, k, peak, into) => { const o = AC.createOscillator(); o.type = type; o.frequency.setValueAtTime(n * k, t); o.frequency.exponentialRampToValueAtTime(n * k * peak, t + dur * 0.22); o.frequency.exponentialRampToValueAtTime(n * k * 0.55, t + dur); rough.connect(gain(5200, o.detune)); o.connect(into); run.push(o); };
    const chest = shaper(7, filt('lowpass', 620, 0.8, gain(0.75, trem))); torn('sawtooth', f, 1, up, chest); torn('sawtooth', f, 1.43, up, chest); torn('triangle', f, 0.5, 1, trem);
    if (scream) { const top = shaper(5, filt('bandpass', 1150, 0.9, gain(0.5 * scream, trem))); for (const k of [6.1, 6.9, 9.7]) torn('sawtooth', f, k, up * 1.15, top); }
    nz(t, dur, (0.24 + 0.3 * scream) * vol, trem, 'bandpass', 480, 0.7, nbuf, dur * 0.1); nz(t, dur * 0.8, (0.08 + 0.3 * scream) * vol, trem, 'bandpass', 1700, 0.8, nbuf, dur * 0.12); for (const n of run) { n.start(t); n.stop(end); } }
  const roarFx = (t = AC.currentTime, d = V.motorFam, big = 0) => { growl(t, d, big ? 1.3 : 1.1, big ? 2.3 : 1.4, big ? 50 : 56, big ? 1.7 : 1.5, 1); growl(t + (big ? 1.7 : 1), d, 0.7, 0.9, 40, 1.05); osc('sine', 44, t, big ? 1.4 : 0.8, 0.4, d); }; // and the growl it dies in
  // A whinny: a rough voice that leaps up then falls, shaken more and more, through the two hollows of a long head. A snort: air through loose nostrils
  function whinny(t, d, vol = 1) { const f = 640 + Math.random() * 180, len = 1.2 + Math.random() * 0.5, o = AC.createOscillator(), sh = AC.createOscillator(), deep = AC.createGain(), g = AC.createGain(), trem = AC.createGain(); o.type = 'sawtooth'; sh.frequency.value = 10.5 + Math.random() * 3; sh.connect(deep); deep.connect(o.frequency); const am = gain(0.35, trem.gain); sh.connect(am); trem.gain.value = 0.65;
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.9, t + 0.14); o.frequency.exponentialRampToValueAtTime(f * 1.6, t + len * 0.45); o.frequency.exponentialRampToValueAtTime(f * 0.6, t + len); deep.gain.setValueAtTime(12, t); deep.gain.linearRampToValueAtTime(f * 0.16, t + len * 0.7);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.3 * vol, t + 0.07); g.gain.setValueAtTime(0.3 * vol, t + len * 0.55); g.gain.exponentialRampToValueAtTime(0.0005, t + len); g.connect(d); trem.connect(g); for (const [c, q, l] of [[1250, 2.2, 1], [2500, 3, 0.6], [600, 1, 0.35]]) o.connect(filt('bandpass', c, q, gain(l, trem)));
    nz(t, len * 0.8, 0.07 * vol, d, 'bandpass', 2300, 1.2, nbuf, 0.08); o.start(t); sh.start(t); o.stop(t + len + 0.05); sh.stop(t + len + 0.05); snort(t + len + 0.1, d, vol * 0.6); }
  const snort = (t, d, vol = 1) => { for (let i = 0; i < 9; i++) nz(t + i * 0.034, 0.045, 0.3 * vol * (1 - i / 11), d, 'bandpass', 480 + 240 * Math.random(), 0.8, nbuf, 0.008); };
  const whipFx = (t = AC.currentTime, d = V.impact) => { nz(t, 0.16, 0.05, d, 'bandpass', 900, 1.2, nbuf, 0.12); nz(t + 0.17, 0.035, 0.5, d, 'highpass', 1800, 0.8, nbuf, 0.001); nz(t + 0.18, 0.12, 0.1, d, 'bandpass', 2600, 1); }; // the lash through the air, then the crack
  // Steam engine (MOTOR.steam): four beats of the exhaust per turn of the wheels, the first one stronger; their rate follows the speed sp (m/s) and settles where they would melt into a drone. load: 0 to 1, the driver opening up. car.chuff: the level of the beats on this map (1 by default). v.hoof: the beat reached
  function chuffs(v, dt, t, sp, load, vol, d) { const a = v.hoof || 0, b = a + dt * 13 * Math.tanh(sp / 38), x = Math.min(1, sp / 70); v.hoof = b % 4;
    for (let n = Math.ceil(a); n < b; n++) { const l = vol * (n % 4 ? 0.75 : 1.1) * (0.9 + 0.2 * Math.random()), at = t + (n - a) / (b - a) * dt, dur = 0.32 - 0.1 * x;
      nz(at, dur, l, d, 'bandpass', 420 + 260 * x + 240 * load + 60 * Math.random(), 0.9, nbuf, 0.006); nz(at, dur * 0.6, l * 0.28 * (0.4 + load), d, 'highpass', 2400, 0.7, nbuf, 0.004); osc('sine', n % 4 ? 74 : 62, at, 0.1, l * 0.55, d); } }
  function whistle(t = AC.currentTime, d = V.motorFam, dur = 0.7, vol = 0.06, f = 523) { // a steam whistle: four pipes in chord that slide up as the steam comes, and their breath
    const g = AC.createGain(); g.connect(d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.07); g.gain.setValueAtTime(vol, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 0.18);
    for (const [k, v] of [[1, 1], [1.26, 0.8], [1.5, 0.7], [2, 0.35]]) { const o = AC.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(f * k * 0.93, t); o.frequency.linearRampToValueAtTime(f * k, t + 0.12); o.frequency.setValueAtTime(f * k, t + dur); o.frequency.linearRampToValueAtTime(f * k * 0.95, t + dur + 0.18); o.connect(gain(v, g)); o.start(t); o.stop(t + dur + 0.2); }
    gustB(t, dur + 0.18, 0.5, g, 'bandpass', f * 3, 1.2); }
  function klaxon(t = AC.currentTime, d = V.motorFam, notes = [155, 196], dur = 0.9, bright = 1800) { // a truck's air horn: two notes in chord, brassy, one long blast; the player's own is higher and shorter (horn)
    for (const f of notes) { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(filt('lowpass', bright, 1, g)); g.connect(d);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 0.04); g.gain.setValueAtTime(0.05, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 0.2); o.start(t); o.stop(t + dur + 0.25); }
  }
  const HIT = 0.35, LAND = 0.7, NITRO = 0.45; // levels of the recordings, set against the engine and the music
  const skier = () => (MOTOR[M.car.engine] || {}).ski;
  // What skis say. On the snow: a soft rush of air and powder that opens with the speed, and under an edge the crunch of the crystals it cuts. On a rail: the long rub of steel on steel. On wood: the same rub, dull. In the air: nothing, the wind is enough
  // Two loops made once: powder, a noise that breathes and never repeats a beat; crystals, thousands of tiny breaks of all sizes
  let snowBuf = null; const snowBufs = () => snowBuf || (snowBuf = [x => { let b = 0, c = 0, low = 0, e = 1, to = 1; for (let i = 0; i < x.length; i++) { const w = Math.random() * 2 - 1; b = 0.963 * b + 0.08 * w; c = 0.57 * c + 0.3 * w; const y = b + c + 0.15 * w; low += (y - low) * 0.035; if (i % 3000 === 0) to = 0.7 + 0.6 * Math.random(); e += (to - e) * 0.0004; x[i] = (y - low) * e; } },
    x => { const r = AC.sampleRate; for (let n = 1400 * x.length / r; n > 0; n--) { const i = Math.random() * x.length | 0, l = r * (0.0006 + 0.003 * Math.random()), v = 0.9 * Math.random() ** 4; for (let j = 0; j < 4 * l; j++) x[(i + j) % x.length] += (Math.random() * 2 - 1) * v * Math.exp(-j / l); } }].map(fill => { const b = AC.createBuffer(1, AC.sampleRate * 5, AC.sampleRate), x = b.getChannelData(0), f = AC.sampleRate * 0.2 | 0; fill(x); for (let i = 0; i < f; i++) { const k = i / f, j = x.length - f + i; x[j] = x[j] * Math.sqrt(1 - k) + x[i] * Math.sqrt(k); } b.from = f / AC.sampleRate; return b; })); // the end melts into what follows the start of the loop
  function skis(v, dt, t, c, j, k) {
    if (!v.snow) { const loop = (b, d, rate = 1) => { const s = AC.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = b.from; s.playbackRate.value = rate; s.connect(d); s.start(0, b.from + Math.random() * 4); v.src.push(s); }, [powder, crystals] = snowBufs(), way = (b, type, f, q, rate) => { const g = gain(0, v.vp), flt = filt(type, f, q, g); loop(b, flt, rate); return { g: g.gain, f: flt.frequency }; };
      v.snow = { glide: way(powder, 'lowpass', 900, 0.5), cut: way(powder, 'bandpass', 1500, 0.5, 1.3), crunch: way(crystals, 'lowpass', 2600, 0.5), steel: way(powder, 'bandpass', 2300, 2.2, 0.8), wood: way(crystals, 'bandpass', 380, 0.9, 0.6) }; }
    const on = c.on && M.edges ? M.edges[c.on - 1][5] : '', hard = /pipe|rail/.test(on) || on === 'ice', dull = on && !hard, snow = !c.air && !on, sv = Math.min(1, j.sp / 40), deep = (c.ground || SEC).rollAmt > 0.5, edge = snow ? clamp(Math.abs(c.vl) / 9, 0, 1) * Math.min(1, j.sp / 15) : 0, n = v.snow;
    k(n.glide.g, snow ? 0.19 * sv ** 1.3 * (1 - 0.3 * edge) : 0, c.air ? 0.04 : 0.12); k(n.glide.f, (deep ? 350 : 500) + (deep ? 700 : 2100) * sv, 0.15);
    k(n.cut.g, 0.5 * edge, 0.07); k(n.cut.f, 900 + 1100 * sv, 0.1); k(n.crunch.g, snow ? (0.5 * edge + (deep ? 0.25 : 0.06) * sv) : 0, 0.07); k(n.crunch.f, deep ? 1100 : 2600, 0.2);
    k(n.steel.g, hard ? 0.5 * sv : 0, 0.04); k(n.steel.f, 1700 + 900 * sv, 0.1); k(n.wood.g, dull ? 0.9 * sv : 0, 0.04);
    for (const g of [v.rollAmt, v.limp, v.looseG, v.cobble, v.spray, v.g]) k(g.gain, 0, 0.05); // nothing of a tyre
    if (on && !v.rides) take(hard ? 'metal' : 'wood', t, HIT * 0.45, v.vp, hard ? 1.5 : 1.2); v.rides = on; // the clack of getting on
  }
  // A bin held up by magnets (MOTOR.magnet): a hum that climbs in steps with the speed, in the key of its map, the tick of the coils that pass under it, one every 4 m, and the groan of the steel in a slide
  const STEPS = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24, 27];
  function magnets(v, dt, t, c, j, k, load) {
    if (!v.hum) { v.humV = gain(0, v.vp); const lp = v.humG = filt('lowpass', 700, 0.8, v.humV); v.hum = [1, 1.5, 2.01].map((f, i) => { const o = AC.createOscillator(); o.type = i ? 'triangle' : 'sawtooth'; o.connect(gain([0.5, 0.35, 0.3][i], lp)); o.start(); v.src.push(o); return [o, f]; }); }
    const sv = Math.min(1, j.sp / 70), slide = c.air ? 0 : clamp(Math.abs(c.vl) / 14, 0, 1) * Math.min(1, j.sp / 15), f = 87.3 * 2 ** (STEPS[Math.min(STEPS.length - 1, Math.floor(j.sp / 6.5))] / 12) * (1 - 0.06 * slide);
    for (const [o, q] of v.hum) k(o.frequency, f * q, 0.05); k(v.humV.gain, (0.05 + 0.05 * sv + 0.05 * load) * (c.air ? 0.5 : 1) * (hushed() ? 0.6 : 1), 0.08); k(v.humG.frequency, hushed() ? 260 : 420 + 900 * sv + 500 * load, 0.1);
    k(v.rollAmt.gain, 0.16 * slide, 0.08); k(v.rl.frequency, 170 + 60 * sv, 0.1); for (const g of [v.looseG, v.cobble, v.limp, v.g, v.spray]) k(g.gain, 0, 0.06); // the groan; nothing rolls
    if (!c.air && (v.coil = (v.coil || 0) + j.sp * dt / 4) > 1) { v.coil %= 1; nz(t, 0.014, 0.05 + 0.05 * sv, v.vp, 'bandpass', hushed() ? 600 : 1900, 4, mbuf, 0.001); }
  }
  const hushed = () => !!TH.hush && ambPos > TH.hush[0] && ambPos < TH.hush[1]; // th.hush: the share of the lap ridden where there is no air: what is heard comes through the floor
  function gale(t, d, len) { const b = nz(t, len, NITRO * 1.2, d, 'bandpass', 480, 3, nbuf, len * 0.3); b && b.frequency.exponentialRampToValueAtTime(1700, t + len * 0.7); } // the nitro of a skier: a wind that whistles up
  function landing(l, t = AC.currentTime, d = V.impact) { // landing a jump: the tyres and suspension absorb it; beyond that, the body bottoms out
    const v = Math.min(1, 0.25 + (l - 3) * 0.08); take('land', t, LAND * v, d); if (skier()) nz(t, 0.3, 0.25 * v, d, 'lowpass', 380); /* into snow */ else if (l > 8) take('wallSoft', t + 0.01, LAND * 0.5 * v, d, 0.85);
  }
  // setParam: the target of a setting, sent only if it moved (0.1%): 87% of the sends per frame repeated the previous one, and each send can wait for the audio thread (up to 2 ms)
  // every setTargetAtTime of a setting aimed at each frame goes through here, otherwise the value kept would no longer be the right one
  const setParam = (p, v, t, tc) => { if (p.vv !== undefined && p.vtc === tc && Math.abs(v - p.vv) <= Math.abs(v) * 1e-3 + 1e-6) return; p.vv = v; p.vtc = tc; p.setTargetAtTime(v, t, tc); };
  // a physical engine costs 2 to 4% of the audio thread, even muted: that of a vehicle you cannot hear sleeps
  const sleep = (v, x) => { x = !!x; if (v.node && v.asleep !== x) { v.asleep = x; v.node.port.postMessage({ asleep: x }); } };
  const hush = (v, t) => { setParam(v.vm.gain, 0, t, 0.05); setParam(v.vp.gain, 0, t, 0.05); setParam(v.nit.gain, 0, t, 0.05); };
  // a turntable's chain (station colour, filters, drums, pumped bus, saturations, reverb, echo, chorus, slices): one at the start, a second during a DJ transition
  function chain() {
    fad = gain(1, musIn); eqH = filt('highshelf', 5000, 0.7, fad); eqM = filt('peaking', 1000, 0.9, eqH); eqL = filt('lowshelf', 130, 0.7, eqM); hpF = filt('highpass', 20, 0.9, eqL); djF = filt('highpass', 10, 0.7, hpF); djL = filt('lowpass', 20000, 0.7, djF); secG = gain(1, djL); dipG = gain(1, secG); tuneG = gain(1, dipG); // station colour; section level; slight dip on a wall impact
    drumF = gain(1, tuneG); drumG = gain(1, drumF); kdrv = shaper(3, gain(0.8, drumG)); // drumF: drum fades at entries and exits
    { const pn = AC.createStereoPanner(); pn.pan.value = 0.2; pn.connect(drumG); const pk = filt('peaking', 3800, 1, pn); pk.gain.value = -3; const hs = filt('highshelf', 8000, 0.7, pk); hs.gain.value = -6; hatG = gain(0.7, hs); } // hi-hats: their slice, lower, highs softened, a bit to the right (centred and bright, they covered everything)
    { const high = filt('highshelf', 500, 0.7, tuneG); high.gain.value = -4; fileIn = filt('lowshelf', 150, 0.7, high); fileIn.gain.value = 5; } // files are finished mixes: they come in through the exact inverse of musLow and musHigh
    swF = filt('lowpass', 20000, 0.7, tuneG); busDry = gain(1, swF); busDrv = gain(0, swF);
    duckG = gain(1, busDry); duckG.connect(gain(2.5, shaper(4, busDrv))); // everything except the drums goes through this pumped bus
    bsat = shaper(5, gain(0.5, duckG));
    const fz = filt('peaking', 1000, 1, filt('lowpass', 2600, 0.7, gain(0.3, duckG))); fz.gain.value = 5; fuzz = gain(6, shaper(8, fz)); // guitar: clipping, then cabinet
    acid = filt('lowpass', 1900, 12, duckG);
    // music reverb (1.3 s room), filtered rhythmic echo, chorus (two modulated delays, one per side, ± 8 cents: enough to widen, not to detune)
    const mr = AC.createConvolver(), mi = AC.createBuffer(2, AC.sampleRate * 1.3, AC.sampleRate);
    for (let c = 0; c < 2; c++) { const x = mi.getChannelData(c); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * Math.exp(-i / AC.sampleRate / 0.28); }
    mr.buffer = mi; mrevG = gain(0.2, tuneG); mr.connect(mrevG); revIn = gain(1, mr); drumRv = gain(0.05, revIn); drumG.connect(drumRv);
    dly = AC.createDelay(1); dlyFb = gain(0.42, dly); dly.connect(filt('lowpass', 3500, 0.5, dlyFb)); dly.connect(duckG); echoIn = gain(1, dly);
    choIn = AC.createGain();
    for (const sg of [-1, 1]) { const dl = AC.createDelay(0.1), p = AC.createStereoPanner(), l = AC.createOscillator(); dl.delayTime.value = 0.022 + 0.004 * sg; p.pan.value = 0.8 * sg; l.frequency.value = 0.6 + 0.15 * sg; l.connect(gain(0.0012, dl.delayTime)); l.start(); choIn.connect(dl); dl.connect(p); p.connect(duckG); }
    // one slice per part: chopping, pan, sends to reverb, echo and chorus (set by the station's timbre)
    strip = {}; was = {};
    for (const k of ['b', 'd', 'c', 'g', 'a', 'l']) { const pan = AC.createStereoPanner(), rv = gain(0, revIn), ec = gain(0, echoIn), ch = gain(0, choIn), lp = filt('lowpass', 20000, 0.7, pan), hp = filt('highpass', 20, 0.7, lp), gate = gain(1, hp); pan.connect(duckG); pan.connect(rv); pan.connect(ec); pan.connect(ch);
      const fzOut = gain(0.3, gate), fe = filt('peaking', 1000, 1, filt('lowpass', 2600, 0.7, fzOut)); fe.gain.value = 5; const fzIn = gain(6, shaper(8, fe)); // one guitar amp per part, like fuzz
      strip[k] = { in: Object.assign(gain(MX[k], gate), { fz: fzIn }), fzIn, fzOut, gate, pan, rv, ec, ch, lp, hp }; }
  }
  let radioAssetsPending = false;
  function initAudio(ctx, preparatory = false) { // Bootstrap prepares the suspended graph; gestures only resume it. Sampled radio notes wait for race preparation.
    if (AC && live && !ctx) { if (radioAssetsPending && !preparatory) { radioAssetsPending = false; loadRadios(ST); } return AC.resume(); }
    if (AC && live) AC.close();
    AC = ctx || new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback' }); live = !ctx; // playback: 20 ms blocks instead of 10, so a late audio thread has twice the margin; 8 ms more latency
    // every source cuts itself loose when it ends, and so does its envelope (n.out, set by osc, nz, tone, hitS…). Envelopes of finished notes left on a bus until a major GC cost the audio thread 3 points of load per 1,000 nodes (volcan: 38 to 69 % in 90 s), up to dropouts
    for (const k of ['createOscillator', 'createBufferSource', 'createConstantSource']) { const f = AC[k].bind(AC); AC[k] = () => { const n = f(); n.addEventListener('ended', () => { n.disconnect(); if (n.out) n.out.disconnect(); }); return n; }; }
    masterComp = AC.createDynamicsCompressor(); outG = gain(OUT, AC.destination); masterComp.connect(outG);
    vu = AC.createAnalyser(); vu.fftSize = 2048; outG.connect(vu); // what actually comes out, for the listening bench's VU meter
    lastHit = warT = warV = 0; quietT = -9; lastMus = cheered = -9; ambT = 2; rubT = 0; bigS = false; lastFill = lastRoll = -9; exitAt = -1; dip = tens = 0; glisse = acquired = acqSaid = boostL = false; for (const p in was) was[p] = false; drums = 0; mix = inten = driftL = 0; ending = inZone = false; // a new context restarts from stopped
    master = gain(0.9, masterComp); ana = AC.createAnalyser(); ana.fftSize = 64; master.connect(ana);
    masterComp.threshold.value = -16; masterComp.ratio.value = 3; masterComp.knee.value = 12; masterComp.attack.value = 0.018; masterComp.release.value = 0.1;
    musTrim = gain(1, master); musComp = AC.createDynamicsCompressor(); musComp.connect(musTrim);
    for (const k in vol) V[k] = gain(famLevel(k), k === 'mus' ? musComp : master);
    nbuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate);
    const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // tunnel reverb: noise that dies out in 1.6 s; the music and the engine are sent to it according to e.tun
    rev = AC.createConvolver(); const ir = AC.createBuffer(2, AC.sampleRate * 1.6, AC.sampleRate);
    for (let c = 0; c < 2; c++) { const x = ir.getChannelData(c); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * Math.exp(-i / AC.sampleRate / 0.35); }
    rev.buffer = ir; rev.connect(gain(0.5, master)); musSend = gain(0, rev); motorSend = gain(0, rev); V.mus.connect(musSend); V.motorFam.connect(motorSend);
    // acoustic space (ACOUSTICS): engine, tyres and impacts → one echo per side (delay, filter, a little feedback, pan) + the place's reverb
    { const eIn = AC.createGain(); V.motorFam.connect(eIn); V.tire.connect(gain(0.6, eIn)); V.impact.connect(gain(0.8, eIn));
      const sideOf = p => { const g = gain(0, eIn), d = AC.createDelay(0.5), lp = filt('lowpass', 3500, 0.7, gain(0.25, d)), pn = AC.createStereoPanner(); pn.pan.value = p; g.connect(d); d.connect(pn); pn.connect(master); d.connect(lp); return { g, d }; };
      const L = sideOf(-0.85), R = sideOf(0.85), conv = AC.createConvolver(), lp = filt('lowpass', 3000, 0.7, master), rvG = gain(0, conv); eIn.connect(rvG); conv.connect(lp);
      acoustic = { L, R, conv, lp, rvG }; }
    musF = filt('lowpass', 18000, 0.7, V.mus);
    // balance of all the music: less kick and bass, more melody. Measured on the stations, the mids sat 10 to 20 dB under the lows, and the lows alone drove the master compressor
    const musLow = filt('lowshelf', 150, 0.7, musF), musHigh = filt('highshelf', 500, 0.7, musLow); musLow.gain.value = -5; musHigh.gain.value = 4;
    musicG = gain(musicOn ? 1 : 0, musHigh);
    // mix bus: the turntables feed into it; during a DJ transition, it goes through a compression that glues the two tracks together (without it, they add up)
    musIn = AC.createGain(); mixDry = gain(1, musicG); musIn.connect(mixDry); const mc = AC.createDynamicsCompressor(); musIn.connect(mc);
    mc.threshold.value = -28; mc.ratio.value = 4; mc.knee.value = 12; mc.attack.value = 0.012; mc.release.value = 0.25; mixW = gain(0, musicG); mc.connect(mixW);
    chain();
    waves();
    mbuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); // cymbal metal: six inharmonic squares
    { const x = mbuf.getChannelData(0); for (let i = 0; i < x.length; i++) { let v = 0; for (const f of [410.6, 608.8, 739.2, 1045.4, 1080, 1600]) v += Math.sin(2 * Math.PI * f * i / AC.sampleRate) > 0 ? 1 : -1; x[i] = v / 6; } }
    const SP = { ...window.SMP, ...window.PERC }; // PERC: recorded acoustic drums (instruments.js)
    readyMs = Promise.all(Object.keys(SP).map(k => new Promise(ok => { // decoding of the TR-808 sounds; if it fails the drums stay synthesized
      const bin = bytes(SP[k]);
      AC.decodeAudioData(bin, b => { smp[k] = b; ok(); }, ok);
    })));
    modOk = false; const ac0 = AC, url = URL.createObjectURL(new Blob([MOTOR_JS], { type: 'application/javascript' }));
    modP = AC.audioWorklet ? AC.audioWorklet.addModule(url).then(() => { if (AC !== ac0) return; modOk = true; for (const v of [...VX, ...AU]) plug(v); }, () => { }) : Promise.resolve(); // without AudioWorklet: no engine, the rest plays
    radioAssetsPending = preparatory; readyMs = Promise.all([readyMs, modP, preparatory ? void loadRadios([]) : loadRadios(ST)]); // []: the menu music alone, which nothing waits for
    const ns = AC.createBufferSource(); ns.buffer = nbuf; ns.loop = true; ns.start();
    gbuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); // gravel: tight 7 ms impacts, played faster with speed
    { const x = gbuf.getChannelData(0); let a = 0; for (let i = 0; i < x.length; i++) { if (Math.random() < 0.012) a = 0.3 + 0.7 * Math.random(); x[i] = (Math.random() * 2 - 1) * a; a *= 0.997; } }
    AU = [voiceFar(ns), voiceFar(ns)]; // the two other nearest vehicles (rivals or trucks)
    VX.length = 0; VX[0] = voice(ns, V.motorFam, V.tire); // a new context restarts with only the solo voice
    scrapeF = filt('lowpass', 20000, 0.7, V.impact); scrapeG = gain(0, scrapeF); takeLoop('effects', 'scrape', scrapeG); // the bodywork dragging along a wall or another car
    uiF = filt('lowpass', 3000, 0.5, V.ui);
    // wind: air rumble in the low end + mid whoosh that rises with speed, in slow gusts
    windL = gain(0, V.wind); ns.connect(filt('lowpass', 180, 0.6, windL));
    { const gust = gain(1, V.wind), l = AC.createOscillator(); l.frequency.value = 0.21; l.connect(gain(0.35, gust.gain)); l.start(); windG = gain(0, gust); windF = filt('bandpass', 900, 1.1, windG); ns.connect(windF); }
    // rain, heard from the cabin (the 'pluie' family): a curtain muffled by the body (low-pass + rumble, slow swell); aquaplaning spray under the body
    const rid = gain(0, V.rainFx), swell = gain(1, rid), rl = filt('lowpass', 600, 0.7, swell); ns.connect(rl); ns.connect(filt('bandpass', 220, 0.8, gain(0.6, swell)));
    const hl = AC.createOscillator(); hl.frequency.value = 0.13; hl.connect(gain(0.3, swell.gain)); hl.start();
    const aq = gain(0, V.rainFx); ns.connect(filt('lowpass', 450, 0.6, aq));
    rainFx = { rid, rl, aq };
    if ((PLACED[M.id] || NONE).some(l => PEOPLE.test(l.sound || l.hit))) load('crowd'); // the map was built before the sound engine
    buildAmb(); retune(AC.currentTime + 0.1); tuneG.gain.value = lvl();
    if (live) { preparatory ? AC.suspend() : AC.resume(); timer = timer || setInterval(() => live && pump(), 30); }
    return readyMs;
  }
  const beep = f => AC && osc('square', f, AC.currentTime, 0.25, 0.2, V.ui);
  const VOY = [[730, 1090], [270, 2290], [300, 870], [530, 1840], [570, 840]]; // formants of the vowels a, i, ou, è, o
  function radio(n, f0, spd) { // a rival's radio line: opening crackle, n syllables of babble (sawtooth waves in two vowel formants, filtered walkie-talkie style), closing click; f0: pitch, vit: syllables per second
    if (!AC) return; if (M.car.engine === 'rex') { const t = AC.currentTime + 0.05; growl(t, V.ui, 0.5, 0.35, f0 * 0.35, 1.3); growl(t + 0.45, V.ui, 0.7, 0.8, f0 * 0.3, 1.5, 0.3); return; } // tyrannosaurs do not talk
    if (M.id === 'roomba') { let t = AC.currentTime + 0.05; for (let i = 0; i < Math.min(n, 7); i++, t += 0.14) osc(i % 3 ? 'square' : 'triangle', [880, 1175, 660, 1480][Math.random() * 4 | 0] * (0.7 + f0 / 500), t, 0.1, i % 3 ? 0.08 : 0.25, V.ui); return; } // neither do vacuum cleaners
    let t = AC.currentTime + 0.05; const d = 1 / spd, t0 = t, out = shaper(3, filt('highpass', 450, 0.7, filt('lowpass', 2800, 0.7, gain(0.5, V.ui))));
    nz(t, 0.12, 0.3, V.ui, 'bandpass', 2500, 0.8); t += 0.1;
    for (let i = 0; i < n; i++, t += d * (0.8 + Math.random() * 0.5)) {
      const [F1, F2] = VOY[Math.random() * 5 | 0], g = env(out, t, d * 0.9, 0.5, 0.02), o = AC.createOscillator(), f = f0 * (0.85 + Math.random() * 0.3) * (i === n - 1 ? 0.8 : 1);
      o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 0.9, t + d); o.connect(filt('bandpass', F1, 6, g)); o.connect(filt('bandpass', F2, 8, g)); o.start(t); o.stop(t + d + 0.05);
    }
    nz(t0, t - t0, 0.03, V.ui, 'highpass', 3000); nz(t, 0.08, 0.25, V.ui, 'bandpass', 2500, 0.8); osc('square', 1800, t + 0.06, 0.03, 0.08, V.ui); // the link's hiss, then the button is released
  }
  // one-off sound effects: called by audioFrame, and one by one by the listening bench
  function keyPress(t) { // radio button: two dry clicks in the mids
    nz(t, 0.018, CLACK, V.ui, 'bandpass', 1900, 2.5); osc('triangle', 150, t, 0.05, CLACK * 0.25, V.ui);
    nz(t + 0.07, 0.03, CLACK * 1.4, V.ui, 'bandpass', 2850, 2); nz(t + 0.07, 0.012, CLACK * 0.6, V.ui, 'highpass', 4000); osc('square', 320, t + 0.07, 0.03, CLACK * 0.15, V.ui);
  }
  function clack(down, t = AC.currentTime, d = V.motorFam, quiet = false) { // d: the player voice's output · // gear change: dull thud of the transmission, then a blow-off valve on the way up, a throttle blip when downshifting; the thrust cut comes from the physics
    const o = osc('sine', 110, t, 0.1, 0.45, d); o && o.frequency.exponentialRampToValueAtTime(55, t + 0.08);
    nz(t, 0.03, 0.25, d, 'lowpass', 700);
    if (down) { const b = osc('sawtooth', 130, t + 0.03, 0.14, 0.22, filt('lowpass', 1100, 0.7, d)); b && b.frequency.exponentialRampToValueAtTime(230, t + 0.12); }
    else if (!quiet) { const h = nz(t + 0.03, 0.22, 0.2, d, 'bandpass', 1400, 1.2); h && h.frequency.exponentialRampToValueAtTime(600, t + 0.24); }
  }
  function lever(down, t = AC.currentTime, d = V.motorFam) { // manual gearbox: the detent releasing, the lever travel, then the lock-in — dull and mechanical, without a high ring
    nz(t, 0.015, LEV * 0.4, d, 'bandpass', 1200, 2); nz(t + 0.045, 0.03, LEV * 0.35, d, 'lowpass', 500);
    const tt = t + 0.085, f = down ? 260 : 330;
    nz(tt, 0.025, LEV * 0.6, d, 'bandpass', 900, 1.5); osc('sine', 110, tt, 0.09, LEV * 0.35, d);
    for (const [k, v] of [[1, 0.12], [2.76, 0.04]]) osc('sine', f * k, tt, 0.07, LEV * v, d); // the metal locking in, lower when downshifting
  }
  const BREAK = 0.5; // level of the breaks beside the blow of the car itself (impact)
  let snowBank = false; // the edge of the road is a snowdrift (givre): the car sinks into it, no sheet metal against concrete
  function snowHit(hit, t = AC.currentTime) { const v = Math.min(1, hit * 0.06); take('land', t, HIT * v, V.impact, 0.9); } // the car sinking into the drift: a muffled thump under the packed snow (breakFx)
  const hull = () => (MOTOR[M.car.engine] || {}).hull;
  function impact(hit, t = AC.currentTime) { if (skier()) return snowHit(hit, t); if (hull()) { const v = Math.min(1, 0.3 + hit * 0.045); take('wood', t, HIT * v, V.impact, 0.8); take('land', t, HIT * v, V.impact, 0.8); return; } // a wall: the car's own sheet metal, a knock when it is light, a crumple when it is hard (what the wall is made of: damage-walls.js, through breakFx). No glass here: a lamp or a window that breaks says so itself
    const v = Math.min(1, 0.2 + hit * 0.045), hard = clamp((hit - 5) / 10, 0, 1); take('wallSoft', t, HIT * v * Math.sqrt(1 - hard), V.impact); take('wallHard', t, HIT * v * Math.sqrt(hard), V.impact);
  }
  // What breaks: one sound per material of destruction.js (its `sound`): a recording (take: its name, level), or, for the others, two buffers written when the map loads. A break costs one source, whatever its sound is made of.
  // sound: { tones: [wave, [frequencies], duration, volume], noise: [filter, frequency, Q, duration, volume], bits: [number, spread in s, frequency, Q (0: they ring), duration, volume] = the pieces that fall after the crack }
  let BREAKS = null; const RINGING = [], BREAK_VOICES = 8, lastBreak = {}; // RINGING: when each break in progress ends
  function breakBufs() { if (!window.DESTRUCTION || BREAKS && BREAKS.ac === AC) return; /* the listening bench has no destruction */ const sr = AC.sampleRate, noise = nbuf.getChannelData(0); BREAKS = { ac: AC }; RINGING.length = 0; for (const m in lastBreak) delete lastBreak[m];
    const hits = (x, t0, dur, vol, type, f, q) => { // a hit that dies out: noise through a filter, or a sine without a filter
      const w = 2 * Math.PI * f / sr, c = Math.cos(w), al = Math.sin(w) / 2 / (q || 1), a0 = 1 + al, [b0, b1, b2] = (type === 'lowpass' ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : type === 'highpass' ? [(1 + c) / 2, -1 - c, (1 + c) / 2] : [al, 0, -al]).map(b => b / a0), a1 = -2 * c / a0, a2 = (1 - al) / a0;
      const k0 = Math.round(t0 * sr), n = Math.min(x.length - k0, dur * sr | 0), fall = Math.pow(0.001, 1 / (dur * sr)), o = Math.random() * noise.length | 0; let e = vol, p = 0, p2 = 0, r = 0, r2 = 0;
      for (let k = 0; k < n; k++, e *= fall) { let y; if (type) { const v = noise[(o + k) % noise.length]; y = b0 * v + b1 * p + b2 * p2 - a1 * r - a2 * r2; p2 = p; p = v; r2 = r; r = y; } else y = Math.sin(w * k); x[k0 + k] += y * e * Math.min(1, k / 60); } };
    for (const [m, { sound: { take: recorded, tones, noise: nz, bits } }] of Object.entries(DESTRUCTION.MATERIALS)) BREAKS[m] = recorded ? [] : [0, 1].map(() => rawBuf(Math.max(tones ? tones[2] : 0, nz ? nz[3] : 0, bits ? bits[1] + bits[4] : 0) + 0.1, x => { const jit = a => 1 - a + Math.random() * 2 * a;
      if (tones) for (const f of tones[1]) { hits(x, 0, tones[2], tones[3], 0, f * jit(0.03)); if (tones[0] === 'triangle') hits(x, 0, tones[2] / 2, tones[3] / 9, 0, f * 3); }
      if (nz) hits(x, 0, nz[3], nz[4], nz[0], nz[1], nz[2]);
      if (bits) for (let i = 0; i < bits[0]; i++) { const u = Math.random() ** 1.6; hits(x, 0.03 + bits[1] * u, bits[4] * jit(0.4), bits[5] * (1 - 0.6 * u) * jit(0.4), bits[3] ? 'bandpass' : 0, bits[2] * jit(0.35), bits[3]); } })); }
  // force: speed of the blow (m/s); d, side: distance (m) and side (-1 left, 1 right) from the nearest player's car. A heavy blow is louder and lower. Eight at once at most, and never twice the same material within 50 ms: a wall of crates is a clatter, not a wall of noise
  const breakLevel = (force, d) => (0.35 + 0.65 * clamp(force / 28, 0, 1)) * clamp(1 - d / 80, 0, 1) ** 1.5;
  function breakFx(m, force, d, side, t = AC.currentTime) {
    const v = breakLevel(force, d); for (let i = RINGING.length; i--;) if (RINGING[i] < t) RINGING.splice(i, 1);
    if (!BREAKS || !BREAKS[m] || v < 0.03 || RINGING.length >= BREAK_VOICES || t - lastBreak[m] < 0.05) return; lastBreak[m] = t;
    const pan = AC.createStereoPanner(), rate = 1.2 - 0.35 * clamp(force / 28, 0, 1), R = DESTRUCTION.MATERIALS[m].sound; let s;
    if (R.take) { s = take(R.take, t, BREAK * R.level * v, pan, rate); if (!s) return; s.out = pan; } else { s = AC.createBufferSource(); s.buffer = BREAKS[m][Math.random() * 2 | 0]; s.playbackRate.value = rate * (0.94 + Math.random() * 0.12); s.connect(gain(BREAK * v, pan)); s.out = pan; s.start(t); }
    pan.pan.value = side * 0.8; pan.connect(V.impact); RINGING.push(t + s.buffer.duration / s.playbackRate.value);
  }
  function contact(bump, t = AC.currentTime) { if (hull() || skier()) return void take('wood', t, HIT * (0.2 + 0.5 * Math.min(1, bump / 10)), V.impact, 1.1); // car against car: two hollow bodies knocking together, lower and rounder than a wall; a light tap is just a 'tok' of the bumper
    const k = Math.min(1, bump / 10); take('bump', t, HIT * (0.2 + 0.5 * k), V.impact, 1.1 - 0.2 * k); if (k > 0.6) take('wallHard', t, HIT * 0.5 * k, V.impact, 1.05);
  }
  function boostFx(t = AC.currentTime, d = V.impact) { // nitro start: the gas bursts out
    if (M.car.engine === 'rex') return roarFx(t, d);
    if (M.car.engine === 'hooves') return whipFx(t); if (skier()) return gale(t, d, 1.1); if (M.car.engine === 'steam') whistle(t, d, 0.35, 0.07, 587); take('ignite', t, NITRO, d);
  }
  function megaFx(t = AC.currentTime, d = V.impact) { // mega boost: a sonic boom, in place of the burst of gas
    if (M.car.engine === 'rex') return roarFx(t, d, 1);
    if (M.car.engine === 'hooves') { whipFx(t); whipFx(t + 0.16); } else if (skier()) { gale(t, d, 1.9); gale(t + 0.12, d, 1.3); osc('sine', 60, t, 0.5, 0.5, d); } else take('sonic', t, NITRO * 1.1, d); if (M.car.engine === 'steam') whistle(t, d, 1.1, 0.09, 440);
  }
  function boosterFx(t, d) { // a boost strip of the road: two big soft wheels that grab the car and throw it on, a whir that climbs and lets go
    const w = nz(t, 0.9, 0.5, d, 'bandpass', 420, 0.9, nbuf, 0.16); w && (w.frequency.exponentialRampToValueAtTime(1900, t + 0.32), w.frequency.exponentialRampToValueAtTime(700, t + 0.9));
    const o = osc('triangle', 95, t, 0.6, 0.16, filt('lowpass', 900, 0.7, d)); o && (o.frequency.exponentialRampToValueAtTime(330, t + 0.28), o.frequency.exponentialRampToValueAtTime(210, t + 0.6));
    const b = osc('sine', 92, t, 0.16, 0.3, d); b && b.frequency.exponentialRampToValueAtTime(48, t + 0.15);
  }
  const megaReady = (t = AC.currentTime) => [659, 880, 1319].forEach((f, i) => osc('triangle', f, t + i * 0.07, 0.16, 0.12, V.impact)); // the mega boost is charged: three rising notes
  const pop = (t, d, v) => { nz(t, 0.03, v, d, 'lowpass', 700 + Math.random() * 900); osc('sine', 60 + Math.random() * 30, t, 0.05, v * 0.3, d); }; // a bang in the exhaust
  function backfire(spool = 1, t = AC.currentTime, d = V.motorFam) { nz(t, 0.25, 0.04 * spool, d, 'bandpass', 1400, 1.5); for (let i = 0; i < 3; i++) pop(t + 0.08 + Math.random() * 0.4, d, 0.12); } // lift off the throttle at high rpm
  function hiss(s = 1, t = AC.currentTime, d = V.motorFam) { const h = nz(t, 0.4, 0.14 * s, d, 'bandpass', 1800, 1.5, nbuf, 0.01); h && h.frequency.exponentialRampToValueAtTime(700, t + 0.35); } // turbo blow-off valve
  // e: race state for this frame — { state, car, T, hot (0..1 in the hot sector), tour / tours (current lap from 0, number of laps; 0 outside race mode), tun (0..1 in the tunnel), amb (0..1 in an ambience zone), r (speed 0..1), sp, gas, hit, bump (impact between cars, m/s), up / down (gear up / gear down), rpm, load, spool, stun }
  // Split screen: e.cars = the human cars, one per player — [{ car, r, sp, gas, hit, bump, up, down, rpm, load, spool }]; the rest of e (state, car, T, hot, tour, tun, amb, r, sp, hit, bump, fini) is then that of the best-placed human still racing, who drives the music, the tunnel, the rain and the ambience. Without e.cars, e is the only player (listening bench).
  // Rain: a curtain muffled through the body, louder and brighter with speed. pl = strength 0..3 (T.rainFx), already cut in a tunnel; r = speed 0..1; aq = aquaplaning (sim.js)
  function rainFrame(pl, r, aq, k) {
    k(rainFx.rid.gain, 0.045 * Math.min(pl, 3) / 3 * (0.6 + 0.4 * r), 0.4); k(rainFx.rl.frequency, 400 + 700 * r, 0.3);
    k(rainFx.aq.gain, 0.25 * aq, 0.1);
  }
  function audioFrame(dt, e) {
    if (!AC) return;
    const { state, car, T, r, sp } = e, N = T.n, tun = e.tun || 0, CARD = M.car, t = AC.currentTime, racing = state === 'race', still = state === 'title' || !!e.finished, k = (p, v, tc = 0.04) => setParam(p, v, t, tc);
    EAR.x = car.x || 0; EAR.y = car.y || 0; EAR.z = car.z || 0; EAR.th = car.th || 0; // (the listening bench has no car placed: it is at the origin)
    if (state === 'pause') { for (const v of VX) hush(v, t); for (const v of AU) { k(v.g.gain, 0, 0.05); k(v.wh.gain, 0, 0.05); } k(scrapeG.gain, 0, 0.05); k(windG.gain, 0, 0.05); k(windL.gain, 0, 0.05); k(rainFx.rid.gain, 0, 0.05); k(rainFx.aq.gain, 0, 0.05); if (CH) k(CH.rootPt.gain, 0, 0.05); return; } // paused: the radio carries on, the cars fall silent
    // still: in the menu and behind the finish board (the standings between two rounds of a cup) the cars fall silent too, the music and the place go on
    if ((state === 'title') !== menu) { if (dk) endMix(); menu = !menu; retune(t + 0.05); tuneG.gain.cancelScheduledValues(t); tuneG.gain.setValueAtTime(0, t); tuneG.gain.linearRampToValueAtTime(lvl(), t + 0.3); } // menu ↔ race: the menu loop gives way to the station
    // one voice per player: alone, the centre one, unchanged; with two, one on each side, created when the second player arrives and removed when they leave (fade, then the sources stop)
    const L = e.cars || (UN[0] = e, UN), duo = L.length > 1; let hit = 0, bump = 0, rub = false; // impacts and scraping: those of any player are heard (the music, however, only takes those of the best-placed one)
    if (duo !== VX.length > 1) { if (duo) { VX[1] = voicePan(-PANJ); VX[2] = voicePan(PANJ); } else { for (let i = 1; i < 3; i++) { hush(VX[i], t); for (const s of VX[i].src) s.stop(t + 0.3); } VX.length = 1; } }
    if (duo) hush(VX[0], t);
    for (let i = 0, n = duo ? 2 : 1; i < n; i++) { const j = L[i], v = VX[duo ? i + 1 : 0], c = j.car, { rpm, load } = j;
      if (j.muted || still) { hush(v, t); v.push = false; continue; } // menu or finish board (still), not this player's car, or already heard on the other side: its voice falls silent but stays in place (no cut, no recreation)
      k(v.vm.gain, 1, 0.05); k(v.vp.gain, 1, 0.05);
      // engine (under the music): timbre of its architecture, brighter and rougher under load, dark when lifting off; contact breaker, turbo, gears, backfires
      if (c.boost > 0) v.nitT = t; const spent = t - (v.nitT ?? -9) < 2; // the end of the nitro has its own sound (flameOut): no blow-off valve in the two seconds after it
      const P = MOTOR[CARD.engine] || MOTOR.l6; if (P.hoof) sleep(v, 1);
      const push = racing && c.boost > 0, lent = c.shot > 0; k(v.nit.gain, push && !lent && (!P.hoof || P.chuff || P.mag) ? NITRO * 0.4 : 0, 0.08); // nitro, each player's own: burst of gas or sonic boom, turbine, then the jet moving away
      if (push && !v.push) { if (lent) { if (!P.ski) boosterFx(t, v.blow); } else if (c.punch > 0) megaFx(t, v.blow); else if (!(t - v.nitEnd < 0.3)) boostFx(t, v.blow); v.nitOn = t; } // a hop over a bump cuts the thrust for a moment: neither an end nor a new start
      if (!push && v.push) { v.nitEnd = t; if (racing && !c.air && !P.hoof && !v.lent && t - v.nitOn > 0.2) take('flameOut', t, NITRO, v.blow); }
      v.push = push; v.lent = lent; // lent: pushed by a strip of the road, not by his own gas
      if ((j.up || j.down) && !P.hoof && !P.hull) (c.manual ? lever : clack)(j.down, t, v.motorFam, spent); // manual gearbox: the lever; automatic: the transmission
      if (P.rex) { const G = c.ground || SEC; if (racing && !c.air && j.sp > 0.8) strides(v, dt, t, j.sp, push, clamp(G.rollAmt / 0.35, 0, 1), 0.34 + 0.12 * load, v.motorFam);
        v.voice = (v.voice ?? 0.8) - dt; if (j.hit > 8 || j.bump > 6) { if (v.voice < 5) { growl(t, v.motorFam, 1, 0.5, 70, 1.3); v.voice = 6; } } else if (v.voice < 0 && !push && (!racing || rpm > 0.88)) { growl(t, v.motorFam, racing ? 0.6 : 0.8, racing ? 0.7 : 1.3); v.voice = racing ? 5 + Math.random() * 5 : 2 + Math.random() * 2; } } // he growls on the grid, when he is hurt, and now and then at full speed
      else if (P.chuff && racing && j.sp > 0.8) chuffs(v, dt, t, j.sp, load, (0.24 + 0.2 * load) * (CARD.chuff ?? 1), v.motorFam); else if (P.hoof && !P.own && racing && !c.air && j.sp > 0.8) { const G = c.ground || SEC; hooves(v, dt, t, Math.min(3, j.gear || 0), rpm, clamp(G.rollAmt / 0.35, 0, 1), 0.42 + 0.2 * load, v.motorFam); }
      if (P.hoof && !P.chuff && !P.rex && !P.own) { const gone = racing && !v.off, hurt = racing && (j.hit > 8 || j.bump > 6); v.off = racing; v.voice = (v.voice ?? 1.5) - dt; // the horses' voices: they paw and snort on the grid, whinny when let go and when hurt, then now and then
        if (gone || hurt && v.voice < 12) { whinny(t + 0.05, v.motorFam, 0.9); v.voice = 14 + Math.random() * 12; } else if (v.voice < 0) { if (racing && Math.random() < 0.6) whinny(t, v.motorFam, 0.7); else snort(t, v.motorFam); v.voice = racing ? 9 + Math.random() * 12 : 1.2 + Math.random() * 1.6; } }
      if (v.node) { if (v.typ !== P) { v.node.port.postMessage(P); v.typ = P; v.body.gain.value = P.body || 0; } k(v.node.parameters.get('rpm'), tuned(P, rpm, topGear(j)) * CARD.red * (c.load === undefined ? 1 : 1.05 - 0.05 * Math.min(3, c.load)), 0.02); k(v.node.parameters.get('load'), load, 0.03); k(v.node.parameters.get('dmg'), j.dmgP || 0, 0.2); } // the pitch follows the rpm shown, brought down by heard() and tuned(), and by the weight of the car where a map has one (car.load): a tone lower pressed down, free in the air
      k(v.eng.gain, 0.5 + 0.5 * load, 0.05);
      v.airS = c.air ? (v.airS || 0) + dt : 0; const fly = TH.vacuum && v.airS > 0.25; // th.vacuum (lune): after a quarter of a second in the air the cabin falls silent, the engine drops to a murmur (the tyres are already cut in the air)
      k(v.out.gain, P.hoof ? 0 : (0.045 + 0.04 * load + 0.023 * rpm) * (P.lv || 1) * (fly ? 0.1 : 1), fly ? 0.07 : 0.04); // level with the music
      const li = j.gas && rpm > 0.985 && !topGear(j) ? 0.5 : 0; /* no stutter flat out in top gear: some maps hold it for most of the lap */ k(v.lim.gain, 1 - li, 0.01); k(v.limD.gain, li, 0.01);
      const tb = CARD.turbo ? j.spool : P.whine ? rpm * load : 0; k(v.tw.frequency, (900 + 2600 * tb) * (P.pitch || 1), 0.1); k(v.twG.gain, 0.005 * tb * tb * (0.25 + 0.75 * load), 0.1);
      if (v.gas && !j.gas && racing && !P.hoof) { if (rpm > 0.55 && j.spool > 0.5 && !spent) backfire(j.spool, t, v.motorFam); if (tb > 0.4 && !spent) hiss(tb, t, v.motorFam); v.crk = rpm > 0.5 ? 1 : 0; }
      if (j.gas || !racing || P.hoof) v.crk = 0; else if (v.crk > 0) { v.crk -= dt; if (rpm > 0.4 && Math.random() < dt * 9 * v.crk) pop(t + Math.random() * 0.03, v.motorFam, 0.06 * v.crk); } // the engine holding back crackles for a second
      v.gas = j.gas;
      if (racing && !P.ski && j.dmgP > 0.3 && j.sp > 3 && Math.random() < dt * (3 + 12 * j.r) * (j.dmgP - 0.3)) nz(t + Math.random() * 0.02, 0.012, 0.03 * j.dmgP, v.motorFam, 'bandpass', 2500 + Math.random() * 2500, 6, mbuf, 0.001); // rattle: a loose part knocking
      // rolling: depending on the ground under the car (c.ground, see SURF in sim.js), cut in the air
      const Q = c.ground || SEC, air = c.air ? 0 : 1, loose = clamp((Q.gripCoef - 0.35) / 0.25, 0, 1) * clamp(Q.rollAmt / 0.2, 0, 1), snowAmt = clamp(Q.corner / 0.3, 0, 1) * loose, ice = clamp((Q.corner - 0.3) / 0.3, 0, 1), pv = clamp(Q.rollAmt / 0.15, 0, 1) * (1 - loose), we = clamp(Q.aq / 0.1, 0, 1), sv = Math.min(1, j.sp / 25);
      k(v.rollAmt.gain, air * RL * j.r ** 1.3 * (1 - 0.7 * loose) * (1 - 0.5 * ice), 0.1); k(v.rl.frequency, 600 + 500 * j.r, 0.1); // the rolling peak rises with speed, toward 1.1 kHz
      k(v.looseG.gain, air * ML * loose * sv, 0.1); k(v.mf.frequency, lerp(1600, 700, snowAmt), 0.2); k(v.gr.playbackRate, 0.8 + 0.4 * j.r, 0.1);
      k(v.cobble.gain, air * 0.08 * pv * sv, 0.1); k(v.po.frequency, 6 + j.sp * 0.8, 0.1); k(v.limp.gain, air * 0.03 * we * j.r, 0.2);
      // skid: the tyres on asphalt; on loose ground, the spray; on ice, almost nothing
      const slip = Math.abs(c.vl), a = air * (j.sp > 8 ? clamp((slip - 4) / 14, 0, 1) : 0), dur = (1 - loose) * (1 - 0.6 * ice);
      k(v.g.gain, GL * a * dur, a > (v.sk || 0) ? 0.1 : 0.05); v.sk = a; if (v.skid.s) k(v.skid.s.playbackRate, 0.92 + 0.16 * a, 0.1); // they let go quickly: nothing marks the end of a slide but the grip coming back
      k(v.spray.gain, loose * (0.5 * a + 0.25 * clamp(slip / 12, 0, 1) * j.r), 0.1);
      if (P.rex) { k(v.rollAmt.gain, 0, 0.1); k(v.looseG.gain, 0, 0.1); k(v.cobble.gain, 0, 0.1); k(v.g.gain, 0, 0.05); k(v.limp.gain, air * 0.05 * we * j.r, 0.15); k(v.spray.gain, 0.5 * a, 0.08); if (racing && a > 0.15 && Math.random() < dt * 16) nz(t + Math.random() * 0.03, 0.06 + 0.06 * Math.random(), 0.16 * a, v.vp, 'bandpass', 500 + 900 * Math.random(), 1.3, nbuf, 0.008); } // no tyre: claws that tear the earth in a slide
      if (P.ski) skis(v, dt, t, c, j, k); if (P.mag) magnets(v, dt, t, c, j, k, racing ? load : 0);
      if (P.hull) { const wash = air * (0.35 * j.r + clamp(slip / 14, 0, 1) * sv); // the water: a rush along the hull, louder when the boat slides, and slaps under the bow
        k(v.rollAmt.gain, air * 0.06 * j.r ** 1.2, 0.1); k(v.rl.frequency, 350 + 450 * j.r, 0.1); k(v.looseG.gain, 0, 0.1); k(v.cobble.gain, 0, 0.1); k(v.limp.gain, 0.09 * wash, 0.12); k(v.g.gain, 0, 0.05); k(v.spray.gain, 0, 0.05);
        if (racing && air && j.sp > 8 && Math.random() < dt * (2 + 5 * j.r)) nz(t + Math.random() * 0.03, 0.1, 0.16 * j.r * (0.5 + Math.random()), v.vp, 'lowpass', 220 + 200 * Math.random(), 1); }
      if ((j.land || 0) > 3.5 && t - (v.landT || 0) > 0.3 && racing) { v.landT = t; landing(j.land, t); } // jump landing (separate from impacts)
      hit = Math.max(hit, j.hit || 0); bump = Math.max(bump, j.bump || 0); rub = rub || !!c.rub;
    }
    const w = still ? 0 : clamp((r - 0.2) / 0.8, 0, 1) * (1 - tun) * (TH.vacuum ? 0 : 1); // th.vacuum (lune): no air, no wind roar
    const ru = e.ru || 0, bare = hushed() ? 0 : skier() ? 2 + (car.air ? 3 : 0) + (car.boost > 0 ? 2 : 0) : 1; /* no body around a skier: the wind at his ears, alone in the air */ k(windL.gain, 0.05 * w * w * (1 + ru) * bare, 0.2); k(windG.gain, 0.035 * w ** 3 * (1 + 2 * ru) * bare, 0.2); k(windF.frequency, 500 + 1300 * r + 600 * ru, 0.3); // wind: rises with speed, cut in a tunnel; r is full long before the peak of a fast map, the speed effect (e.ru) carries it on
    rainFrame(state === 'title' ? 0 : (e.rainFx != null ? e.rainFx : T.rainFx ? T.rainFx[car.idx] : 0) * (1 - tun), r, still ? 0 : car.aq || 0, k);
    rubT = still ? 0 : rubT - dt; if (bump > 0.3) rubT = 0.35; // two cars touching: a small impact, then they scrape for a moment
    k(scrapeF.frequency, hull() ? 900 : (snowBank || skier()) && !(rubT > 0) ? 600 : 20000, 0.05); // wood on wood is dull; along a snowdrift: a muffled hiss, not metal
    k(scrapeG.gain, rub || rubT > 0 ? 0.1 + 0.2 * r : 0, 0.05);
    if ((hit > 3 || bump > 0.3) && t - lastHit > 0.15) { lastHit = t; if (hit > 3) { if (snowBank) { breakFx('snow', hit * 2, 0, 0, t); snowHit(hit, t); } else impact(hit, t); } else contact(bump, t); // a wall: the impact; another car: its own contact
      if (racing && t - lastMus > 4 && e.hit > 6) { lastMus = t; dip = 1; } } // the music barely reacts: a 1 dB dip, on a wall impact only, at most every 4 s. Pitch, tempo, notes and timbre never change
    // drift (car.dd, car.driftT): the tension builds over 1.5 s, plateau at 0.6 s (the nitro gauge then fills at full rate); nitro triggered (car.boost): everything opens up at once and the chorus plays as long as it pushes
    const gl = racing && car.dd ? car.driftT || 0 : 0, aim = car.boost > 0 ? 0 : clamp(gl / 1.5, 0, 1);
    glisse = gl > 0.15; acquired = gl > 0.6; if (!glisse) acqSaid = false; boostL = racing && car.boost > 0;
    if (car.boost > 0 && !wasBoost && !still) { tens = 0; /* no cymbal: a short nitro was over before the beat it fell on, and it was heard as a hiss at the end */ }
    tens += (aim - tens) * Math.min(1, dt * (aim > tens ? 8 : 3)); k(hpF.frequency, 20 * 20 ** tens, 0.08); // high-pass: from 20 to 400 Hz, the low end thins without disappearing
    if (car.mega >= 1 && !wasMega && !still) megaReady(t);
    wasBoost = car.boost > 0; wasMega = car.mega >= 1;
    // ambience of the place: the whole lap, louder in its zones (e.amb, fade done by the game), never in the menu or in a tunnel; events spaced at random
    const place = state === 'title' ? 0 : AMBZ[M.id] ? 1 : 0.6 + 0.4 * (e.amb || 0), amb = place * (1 - tun);
    const ambE = AMBZ[M.id] ? place : amb; ambPos = car ? car.idx / N : 0; ambUnder = tun; // zoned map: the events continue under the vault
    for (const { z, g } of ambZG) k(g.gain, (z.tun ? tun : ambPos >= z.de && ambPos < z.a ? 1 - tun : 0) * 2 * place, 0.5);
    if (e.broken && e.broken.length > 1) e.broken.sort((a, b) => breakLevel(b.force, b.d) - breakLevel(a.force, a.d)); // the loudest first: the limits drop the others
    if (e.broken) for (const b of e.broken) breakFx(b.m, b.force, b.d, b.side); // struck or broken things: the sound of their material
    k(ambBed.gain, 1.2 * amb, 0.4); if (ambE > 0.5) { if (!inZone) ambT = Math.min(ambT, 1.2); if ((ambT -= dt) < 0) ambT = ambEvent(t + 0.05); } inZone = ambE > 0.5;
    watched(e, dt); spotsFrame(t, dt, state, tun); // the sources placed by the scenery
    if (CH && T.S && car.x != null) chapadaFrame(dt, e, t, k, tun, r); // the listening bench and the editor have neither track nor position: nothing to place
    // music: sections and filters follow the race
    const a0 = (car.idx - T.h0 + N) % N, inside = a0 < T.h1 - T.h0, near = racing && !inside && N - a0 < 60;
    if (near && !wasNear) riser(t, clamp((N - a0) * 2 / Math.max(sp, 20), 0.5, 3));
    if (TH.alarm && inside && !wasIn && racing) for (let i = 0; i < 6; i++) osc('square', i % 2 ? 660 : 880, t + 0.25 + i * 0.18, 0.16, 0.07, strip.a.in); // alarm siren at the entry
    wasNear = near; wasIn = inside;
    counting = state === 'count'; if (counting) stopFile(t);
    if (racing && !drums && !menu) {
      stopFile(t); S16 = step16(ST[station]);
      nextT = Math.max(nextT, t);
      stp = ST[station].raceTheme || filed(ST[station]) ? 0 : 64; // the new themes open with their pre-intro; older stations open on the first verse
      if (!stp) t0 = nextT;
      for (const p of 'kbdcgal') was[p] = true;
      bigS = false;
    }
    // over the laps of race mode (e.lapRun, e.lapCount): first lap sober, then the full arrangement, and the last lap a semitone higher; crossing the line is a race event, marked by the cymbal
    const nl = !e.lapCount ? 1 : e.lapRun <= 0 ? 0 : e.lapRun >= e.lapCount - 1 ? 2 : 1;
    if (racing && e.lapCount && e.lapRun !== lapN) { if (lapN >= 0 && e.lapRun > lapN) crash(t, 0.5); lapN = e.lapRun; } if (!racing) lapN = -1;
    lap = racing ? nl : 1; { const tr = lap === 2 ? 1 : 0; if (tr !== TR) { TR = tr; if (racing) tempoFile(t); } } // past the finish, a file keeps the speed it had
    drums = racing ? 1 : 0; ending = racing && !inside && car.idx >= T.h1 && car.dist > 0;
    mix += ((racing ? e.hot : 0) - mix) * Math.min(1, dt * 3);
    inten += (r - inten) * Math.min(1, dt * 2); driftL += ((car.drift ? 1 : 0) - driftL) * Math.min(1, dt * 6);
    dip -= dip * Math.min(1, dt * 3); k(dipG.gain, (1 - 0.12 * dip) * (t < quietT ? 0.06 : 1), t < quietT ? 0.05 : t < quietT + 1.5 ? 0.4 : 0.03); // the dip is recovered in about a second
    // the music opens up with speed; a big impact muffles it; in a tunnel it is muffled and reverberated, and the engine resonates
    // (the music is no longer muffled by an impact, and barely when slowing: low-pass from 9 to 18 kHz depending on speed; it fades behind the finish board)
    k(musF.frequency, e.finished ? 900 : Math.min(state === 'title' ? 7000 : 9000 * 2 ** Math.min(1, inten * 1.4 + mix), lerp(18000, 2500, tun)), 0.08);
    k(musSend.gain, 0.7 * tun, 0.2); k(motorSend.gain, 1.2 * tun, 0.2);
    // space: the two echoes (the side of the wall you hug answers louder and sooner), the place's room; in a tunnel, short strong echo on both sides
    { const P = ACOUSTICS[M.id] || ACOUSTICS.attempt, mu = state === 'title' ? 0 : e.intoWall || 0, on = state === 'title' ? 0.3 : 1;
      for (const [s, sideOf] of [[-1, acoustic.L], [1, acoustic.R]]) { const pr = P.intoWall * Math.max(0, mu * s); k(sideOf.g.gain, on * (P.sl * (1 - tun) * (1 + 1.5 * pr) + 0.45 * tun), 0.1); k(sideOf.d.delayTime, lerp(lerp(P.slap, 0.008, pr), 0.014, tun) * (s > 0 ? 1.13 : 1), 0.1); }
      k(acoustic.rvG.gain, on * P.rv * (1 - tun) * (P.spots || []).reduce((m, [a, b, kk]) => car && car.idx / N >= a && car.idx / N < b ? kk : m, 1), 0.3); }
    // the other vehicles (e.otherCars, from nearest to farthest: lat (+ right), fwd in m, dist, vr = closing speed, vrel = relative speed, rpm, camion, occ = 0..1 out of direct view),
    // relative to the car being heard: the listener stays at the origin, looking toward -z, and each voice is placed at (lat, 0, -fwd)
    for (let i = 0; i < AU.length; i++) { const o = e.otherCars && e.otherCars[i], v = AU[i];
      if (!o || still) { k(v.g.gain, 0, 0.15); k(v.wh.gain, 0, 0.15); sleep(v, 1); continue; }
      const P = o.lorry ? TRUCK : MOTOR[CARD.engine] || MOTOR.l6, d = Math.max(3, o.dist), dop = clamp(343 / (343 - clamp(o.vr, -150, 150)), 0.7, 1.5), a = 1 - Math.exp(-dt / 0.12);
      v.dop = v.dop ? v.dop + (dop - v.dop) * a : dop; v.oc = (v.oc || 0) + ((o.occ || 0) * (0.4 + 0.6 * (ACOUSTICS[M.id] || ACOUSTICS.attempt).intoWall) - (v.oc || 0)) * (1 - Math.exp(-dt / 0.25)); // Doppler and occlusion smoothed (the closing speed jumps from one frame to the next); on open ground, nothing really masks
      const hoof = P.hoof && !o.lorry; k(v.eng.gain, hoof ? 0 : 1, 0.05); if (P.rex && !o.lorry) { if (racing && d < 60) { if (d < 30 && o.rpm > CARD.idle * 1.05) strides(v, dt, t, o.sp || 30, 0, 0.5, 7, v.lp); if (d < 30 && (v.voice = (v.voice ?? 4) - dt) < 0) { growl(t, v.lp, 9, 0.9, 52, 1.3); v.voice = 9 + Math.random() * 12; } } } else if (hoof && racing && d < 60 && P.chuff) chuffs(v, dt, t, o.sp || 30, 0.6, 0.6 * (CARD.chuff ?? 1), v.lp); else if (hoof && !P.own && racing && d < 60) { if (o.rpm > CARD.idle * 1.05) hooves(v, dt, t, clamp(Math.floor((o.sp || 30) / 14), 0, 3), 0.5, clamp(((car && car.ground || SEC).rollAmt) / 0.35, 0, 1), 9, v.lp); if (d < 30 && (v.voice = (v.voice ?? 6) - dt) < 0) { whinny(t, v.lp, 10); v.voice = 12 + Math.random() * 16; } } // 9: these voices are turned down with the distance, like an engine
      sleep(v, hoof || (o.lorry ? 0.2 : 0.18) / d < 1.2e-3); // beyond 150 to 200 m, -64 dB under the music: the physical engine stops computing
      if (v.node) { if (v.typ !== P) { v.node.port.postMessage(P); v.typ = P; } k(v.node.parameters.get('rpm'), (o.lorry ? o.rpm : tuned(P, o.rpm / CARD.red) * CARD.red) * v.dop, 0.04); k(v.node.parameters.get('load'), o.lorry ? 0.6 : 0.85, 0.1); }
      k(v.g.gain, (o.lorry ? 0.2 : 0.18) / d * (1 - 0.55 * v.oc), 0.05); k(v.lp.frequency, 9000 / (1 + d / 25) * (1 - 0.88 * v.oc), 0.1);
      if (v.pan.positionX) { k(v.pan.positionX, o.lat, 0.05); k(v.pan.positionZ, -o.fwd, 0.05); } else v.pan.setPosition(o.lat, 0, -o.fwd);
      k(v.wh.gain, (0.12 * clamp(o.vrel / 30, 0, 1) * clamp(1 - d / 14, 0, 1) ** 2 + (P.own && racing ? 0.07 * clamp(1 - d / 32, 0, 1) ** 2 : 0)) * (1 - v.oc), 0.04); // a rival on skis, or on magnets: the hiss of his passage, all there is to hear of him
      if (o.lorry && racing) { if (v.pf > 0 && o.fwd <= 0 && Math.abs(o.lat) < 8 && t - (AU.kt || 0) > 4) { AU.kt = t; klaxon(t + 0.12, gain(clamp(10 / d, 0.4, 1), v.pan)); } v.pf = o.fwd; } else v.pf = 0; } // we just overtook a truck: it honks
  }

  // One-off sounds (impact, gear change, backfire, landing…) each create 20 to 100 nodes; in a race, they are created just after the frame, in the next task, instead of inside the frame:
  // each creation can wait for the audio thread, and an impact at the start added up to 10 ms to the frame. The sound starts a few milliseconds later (its start time, already past, plays at once).
  // Offline (listening bench), they stay immediate: rendering does not wait for the next task
  const FILE = [], MC = new MessageChannel(); MC.port1.onmessage = () => { for (const f of FILE.splice(0)) f(); };
  const defer = f => function () { const a = arguments; if (!live) return f.apply(null, a); FILE.push(() => f.apply(null, a)); if (FILE.length === 1) MC.port2.postMessage(0); };
  impact = defer(impact); snowHit = defer(snowHit); clack = defer(clack); lever = defer(lever); backfire = defer(backfire); hiss = defer(hiss); boostFx = defer(boostFx); landing = defer(landing); breakFx = defer(breakFx); klaxon = defer(klaxon);
  document.addEventListener('visibilitychange', () => { if (AC && live) document.hidden ? AC.suspend() : AC.resume(); }); // no choppy music or frozen engine in the background
  window.SOUND = {
    spots, cheers, brief: spotHit, spotsState: () => SPOTS.map(l => [l.sound || l.hit, l.on ? +(l.g.gain.vv || 0).toFixed(3) : null]), // scenery sources; spotsState: test tap (target level of each source)
    init: initAudio, prepare: () => initAudio(undefined, true), initMenu: () => initAudio(undefined, true), frame: audioFrame, setStation, drawStation, mapDef, pump, mix: mixer, dj: djSt, beep, radio, stinger, arrival, quitGame, reprendre,
    crash: () => AC && crash(),
    quiet: s => { if (AC) quietT = AC.currentTime + s; }, // the music holds its breath for s seconds: a map asks for it once in its lap (extinction: between the flash and the blow)
    thunder: () => { if (!AC) return; const t = AC.currentTime + 0.4; nz(t, 2.4, 0.5, V.amb, 'lowpass', 140); nz(t, 1.2, 0.12, V.amb, 'bandpass', 600, 0.6); }, // rumble + crackle in the mids
    toggleMusic() { musicOn = !musicOn; if (AC) musicG.gain.value = musicOn ? 1 : 0; },
    volume(fmly, v) { vol[fmly] = v; if (V[fmly]) V[fmly].gain.value = famLevel(fmly); },
    raceEvent: () => { ambT = 0; },
    get live() { return live; },
    clack: down => AC && clack(down), lever: down => AC && lever(down), impact: v => AC && impact(v), contact: v => AC && contact(v), boost: () => AC && boostFx(), backfire: () => AC && backfire(), hiss: () => AC && hiss(), landing: l => AC && landing(l), broken: (m, force = 14, d = 0, side = 0) => AC && breakFx(m, force, d, side), klaxon: () => AC && klaxon(), horn: () => AC && (M.car.engine === 'rex' ? roarFx() : M.car.engine === 'hooves' ? klaxon(AC.currentTime, V.motorFam, [175, 262, 349], 0.7, 1500) /* a cornu */ : M.car.engine === 'steam' ? whistle() : klaxon(AC.currentTime, V.motorFam, [415, 523], 0.35, 3500)),
    monitor(v) { if (outG) outG.gain.value = OUT * v; }, get vu() { return vu; }, // listening bench gain: no effect on the game
    get vol() { return vol; }, get readyMs() { return readyMs; }, get recordings() { return Promise.all(Object.values(packs)); }, // recordings: those asked for so far, for the renders
    get stations() { return ST; }, get menus() { return MENUS; },
    get station() { return station; }, get label() { return ST[station].name; }, get fq() { return ST[station].fq; }, get genre() { return ST[station].genre; }, get musicOn() { return musicOn; },
    get beat() { return AC ? Math.max(0, (AC.currentTime - t0) / (4 * S16)) : 0; }, // time elapsed since the start of the station, locked to the kick
    get pulse() { return AC ? Math.exp(-(this.beat % 1) * 5) : 0; },
    get ana() { return ana; }, // spectrum analyser, for the HUD equaliser
    audition: EC, resync() { if (!AC) return Promise.resolve(); const p = loadRadios(ST); retune(AC.currentTime, 1); tuneG.gain.setTargetAtTime(lvl(), AC.currentTime, 0.05); return p; }, // returns the promise of the decoded recorded instruments // music editor: applies a station setting without restarting the track
    note(p, n, pn) { const st = ST[station]; if (!AC || menu) return; pn = pn || (st[p] && (p === 'd' ? st.d[0] : st[p].p)); const P = PATCH[pn]; if (!P || !strip[p]) return; // plays a note on a part's slice (piano roll, keyboard and the editor's instrument choice); pn: a timbre other than the part's own
      tone(pn, hz(n), AC.currentTime, P.s ? 0.4 : 0.25, pv(st, p) * (p === 'l' ? (P.lv || 0.15) * (st.lV == null ? 1 : st.lV) : p === 'b' ? 0.3 * (P.lv || 1) : 0.09 * (P.lv || 1)), strip[p].in); },
    strike(p, c) { if (!AC || menu) return; const st = ST[station], K = kitOf(st), t = AC.currentTime, v = pv(st, p); if (p === 'k') dKick(t, v * 0.7 * (c === 'g' ? 0.5 : 1), K); else if (p === 's') dSnare(t, v * 0.4, K, c); else if (p === 'h') dHat(t, v * 0.63, K, c); else dPerc(t, v, K, c); }, // plays a drum hit (editor)
    get backdrop() { return curRoot; }, // root of the current bar
    get stepSec() { return stp; }, get timbres() { return Object.keys(PATCH); }, get kits() { return Object.keys(KIT); },
    get ac() { return AC; }, get out() { return master; }, get patch() { return PATCH; }, get smp() { return Object.keys(smp); }, get tone() { return tone; }, get ins() { return Object.fromEntries(Object.entries(ins).map(([k, v]) => [k, Object.keys(v).length])); }, // prises de test
  };
})();
