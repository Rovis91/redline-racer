// The mass driver of "orbital" (zone Z06): the braking hall at its end. Context c: scenery-orbital.js.
(window.ORBITAL_ZONES = window.ORBITAL_ZONES || []).push(c => {
  const { hall, section, gate, P } = c, brake = hall('H_BRAKE', { walls: ['mWallWhiteB', 'mWallWhiteA'], roofs: ['mRoofB', 'mRoofA'], frame: 'MD', floor: 'white', back: 'white', lamp: 0xffffff });
  brake.end(1, 1, gate('MD_GATE')); const q = brake.C.at(-1); brake.end(-1, -1, [q.L, q.R, -12, q.top]); // the wall under the floor of the return dock
});
