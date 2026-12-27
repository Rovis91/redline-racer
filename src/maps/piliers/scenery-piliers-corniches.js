// "piliers", zone 2: Corniches des deux tours (PK 735 to 1710, +182 to +215 m, 16 m wide). Only the scenery of this zone; the helpers are described in scenery-piliers.js.
// Relief and rock (scenery-piliers.js): the road turns round P2 (rock face on the right, retaining wall and cliff edge 12 m from the left parapet), runs through a 10 m bedded cut, then wraps P3 (face on the left, the ravine notch on the right).
(window.PILIERS = window.PILIERS || {}).corniches = ({ at, pine, wood }) => {
  // low growth on the open side where the ledge is wide: shrubs and a few small trees, never a wall of trees
  wood(1320, 1, 12, 30, 90, 0); wood(1600, 1, 12, 26, 80, 0); wood(880, 1, 22, 30, 60, 0);
  // rare pines on the open side, off the critical angles: two together, one leaning over the edge
  for (const p of [1040, 1380, 1530]) for (const [da, o, ht] of [[0, 8, 14], [5, 10.5, 10]]) { const s = at(p + da), [x, z] = PLACERS.edgePt(s, 1, roadEdge(s, 1) + o); pine(x, z, ht); }
};
