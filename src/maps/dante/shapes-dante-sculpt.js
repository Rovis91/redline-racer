// The works and sculptures of "dante" (Dante's Descent) as assemblies { zone: geometry }: models of shapes-dante-blender.js (tools/blender/dante.py, where each is described). Zones: skin-dante.js.
// SHAPES.<model>Dante(). Metres, Y up, origin at the foot, the front towards +Z; what spans the road has X across it. SHAPES.DANTE_SIZE[model] = [width of the front, depth, height], for the placing to fit a model into a footprint.
(function () {
  const TILE = { stone: 6, stoneDark: 6, rock: 8, basalt: 6, gold: 4, ice: 8, iceDark: 12, flesh: 10, carved: 4, bone: 5, cap: 6, stalk: 4, copper: 4, bark: 2, wood: 3, woodDark: 3, lava: 12 }, size = {};
  for (const [name, m] of Object.entries(window.DANTE_MODELS)) { const unit = /^(rock|stone_)/.test(name), b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const { v } of Object.values(m.z)) for (let i = 0; i < v.length; i++) { const k = i % 3; b[k] = Math.min(b[k], v[i] / m.u); b[k + 3] = Math.max(b[k + 3], v[i] / m.u); }
    size[name] = [b[3] - b[0], b[5] - b[2], b[4]]; SHAPES[name + 'Dante'] = () => SHAPES.sculpt(m, { tile: Object.fromEntries(Object.keys(m.z).map(z => [z, unit ? 0.5 : TILE[z] || 2])) }); } // the loose rocks are 1 x 1 x 1, stretched by the placing
  SHAPES.DANTE_SIZE = size;
  // what the engine lays on the headframe of the start (gantry in tools/blender/dante.py, placed by scenery-dante-works.js), zones of startLine (shapes.js): the line, the painted name, the three lights
  SHAPES.startMineDante = W => [['ground', 2 * W, 0.06, 4, 0, 0, 0], ['label', 2 * W, 1.4, 0.4, 0, 10.1, 0], ...[-1, 1].flatMap(q => [-1, 0, 1].map(i => ['light' + (i + 1), 0.9, 0.9, 0.1, i * 1.7, 7.9, q]))];
})();
