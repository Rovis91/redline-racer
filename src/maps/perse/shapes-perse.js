// Shapes specific to "perse" (Royal Road): completes the shapes.js catalogue (same conventions: simple shape = geometry, assembly = list of boxes with zones).
// Pieces along the track (arcade, stall): origin on the ground at the middle of the façade, X along the track, Z moving away from it.
// Pieces set on the road (gate): the road's frame (scenery.js's marker), X across, Z towards the back (where the car comes from).
(function () {
  const B = (w, h, d, H = h) => { const g = new THREE.BoxGeometry(w, h, d); g.userData.dim = [w, H, d]; return g; };
  Object.assign(SHAPES, {
    // REFS §12: broken transverse arch of the covered bazaar (road frame): two piers and the arch in six segments, from the springing at 3.8 m up to the keystone at 6.2 m; the piers stand in the wall, 10 cm proud: the cars drive right up to it; between two arches the dome rises to 7.9 m
    arcBazaar: (W = 10) => { const n = 6, R0 = W - 0.45, pt = k => { const t = k / n, x = R0 * (1 - t); return [x, 3.8 + 2.4 * Math.pow(t, 0.62)]; }, segs = [];
      for (let k = 0; k < n; k++) { const [x0, y0] = pt(k), [x1, y1] = pt(k + 1), l = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0); for (const sd of [-1, 1]) segs.push(['brick', l + 0.3, 0.7, 1.1, sd * (x0 + x1) / 2, (y0 + y1) / 2, 0, [0, 0, sd > 0 ? a : -a]]); }
      return [...[-1, 1].flatMap(sd => [['brick', 0.9, 3.8, 1.2, sd * (W + 0.35), 1.9, 0], ['ceramic', 1, 0.4, 1.3, sd * R0, 3.7, 0]]), ...segs]; },
    // simple cypress, borrowed by egee: keep its name, zones and look
    cypress: () => { const g = new THREE.ConeGeometry(1.3, 12, 6, 1); g.translate(0, 6.6, 0); return g; },
    // REFS §10: round garden basin: rim (low ring), the water is a disc set apart
    wellCurb: () => { const g = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true); g.translate(0, 0.5, 0); return g; },
    disc: () => { const g = new THREE.CircleGeometry(1, 16); g.rotateX(-Math.PI / 2); return g; },
    // REFS §12: bazaar lantern
    lantern: () => B(0.5, 0.8, 0.5),
    drum: () => { const g = new THREE.CylinderGeometry(1, 1, 1, 16); g.translate(0, 0.5, 0); return g; },
    // flat panel in the distance (cloud scrolls, crowd): vertical plane facing +Z
    signPanel: () => new THREE.PlaneGeometry(1, 1),
    // REFS §12, §10, §15: dome cap (bazaar roofs), round crown (orange trees), qanat cone, fountain jet, cone (spices, Zagros)
    domeCap: () => new THREE.SphereGeometry(1, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2),
    jet: () => { const g = new THREE.CylinderGeometry(0.06, 0.25, 1, 6); g.translate(0, 0.5, 0); return g; },
    cone: () => { const g = new THREE.ConeGeometry(1, 1, 8); g.translate(0, 0.5, 0); return g; },
  });
})();
