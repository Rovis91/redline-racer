// The hull of "orbital" (zone Z05): what the crews leave near the road on its deck, always tied down: cleats, hatches, tool boxes, coils of cable, lamps, lengths of handrail, and the suited figures on their cables. Context c: scenery-orbital.js.
(window.ORBITAL_ZONES = window.ORBITAL_ZONES || []).push(c => {
  const { P, M, LEN, Q, plan, across, hash, lerp, free, busy, take, put, spot, basis, dead, SIDES } = c, { PI, atan2, min, max } = Math, [from, to] = P.HULL;
  // a place on the deck, d metres beyond the edge of the road on the side s: +x along the road, +z towards it. The deck climbs to the road
  const deck = (m, s, d) => { const p = plan(m), w = p.q.w, e = realPoint(p.q, s * (w + 0.6))[1] - 0.5, [x, y, z] = across(p, s * (w + d), lerp(e, p.y - 1.5, min(1, max(0, (d - 0.6) / (31.4 - w))))); return { x, y, z, at: spot(x, y, z, atan2(-s * p.rx, -s * p.rz)) }; }, by = (q, x, z, ry = 0, y = 0) => q.at.clone().multiply(spot(x, y, z, ry));
  const open = (q, r) => free(q.x, q.z, r, q.y, q.y + 3) && !busy(q.x, q.y + 1.5, q.z, r + 1), SUITS = c.suits = [];
  for (let m = from + 10, k = 0; m < to - 8; m += 9, k++) for (const s of SIDES) { const q = deck(m, s, 4 + 4 * hash(k, s, 1)); if (!open(q, 3)) continue; take(q.x, q.z, 2.6, q.y, q.y + 3); const kind = (k + (s > 0 ? 3 : 0)) % 6, tint = { paint: [0xd87838, 0xd8a838, 0x8a949a, 0x5c8468][(k + (s > 0 ? 1 : 0)) % 4] };
    if (kind === 1) { put(['hatchLivingOrbital'], by(q, 0, 0)); put(['toolBoxLivingOrbital'], by(q, -2, 0.4, 0.3)); } else if (kind === 4) { put(['cableCoilLivingOrbital'], by(q, -1, 0, 0.5)); put(['workLampLivingOrbital', tint], by(q, 1.4, 0.2)); put(['toolBoxLivingOrbital'], by(q, 2.4, -0.5, -0.4)); } else put(['cleat' + (k + (s > 0 ? 1 : 0)) % 4 + 'LivingOrbital', tint], by(q, 0, 0, hash(k, s) < 0.5 ? 0 : PI));
    if (kind & 1 || kind === 2) SUITS.push({ at: by(q, 0.6 - 1.2 * hash(k, 2), 2.2, -PI / 2 + hash(k, s, 4) - 0.5, kind === 5 ? 0.5 : 0), pose: kind === 1 ? 'fix' : kind === 5 ? 'float' : 'hail', k: k + (s > 0 ? 5 : 0), hook: [-2.2, 0.4 - (kind === 5 ? 0.5 : 0), 0.3] }); }
  // handrails: lengths of 12 m along the road, two metres from its edge
  for (let m = from + 26, k = 0; m < to - 20; m += 34, k++) for (let j = 0; j < 4; j++) { const q = deck(m + j * 3.1, k % 2 ? 1 : -1, 2.4); if (open(q, 0.4)) put(['leanRailLivingOrbital'], q.at); }
  // those who work in the shelter of a dead panel of the main and of the hull, tied to it
  for (const [id, s, a, w, l] of M.panels) if (id[0] === 'B') for (const [f, e, pose] of [[0.3, 1, 'fix'], [0.7, -1, 'grip']]) SUITS.push({ at: c.onRoad(s + M.nose(w) + l * f, a + e * (w - 1.3), 0.05, e > 0 ? PI : 0), pose, k: id.charCodeAt(1) + e, hook: [1.8, 0.5, 0.6] });
});
