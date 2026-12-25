// "autoroute", zone 1: Le boulevard (row 0, heading east, 34 m between its facades): the start, the army checkpoint, the facade fallen from the north side,
// the wrecks and trams pushed against the facades, and the dip to the water. The lane runs between two barriers (edge() in scenery-autoroute.js); what stands behind them is the map's decor, built by real().
// Here only what hangs over it out of reach: creeper falling from the motorway deck where it crosses the boulevard.
(window.AUTOROUTE = window.AUTOROUTE || {}).boulevard = ({ vine, HH }) => {
  for (let k = 0; k < 9; k++) vine(207 + k * 3.4 + HH(k, 1), 18.2, (HH(k, 2) < 0.5 ? -1 : 1) * (17.5 + HH(k, 3) * 3), k & 1 ? 0.2 : -0.3, 3 + 5 * HH(k, 4), k, 0.7 + HH(k, 5) * 0.5);
};
