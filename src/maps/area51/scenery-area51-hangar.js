// "area51", zone 1: Hangars (start on the apron lane in front of H3 and H2, chicane in the fire alley, then H1 crossed east to west; 0 to +1.5 m, 20 m wide). Real scenery (V2).
// The placers are described in scenery-area51.js; the shapes are in shapes-area51-hall.js, -sculpt.js and -airfield.js.
// The row faces the runway (north) and its hangars are open: the black prototypes are what this base is for, and they are what the player must see. Sizes are set for reading from the lane, larger than the blocks of the blockout.
(window.AREA51 = window.AREA51 || {}).hangar = ({ h, set, put, people, pools, surf, MAT, idx }) => {
  const PI = Math.PI, IN = { y: 1.3 }, OUT = { y: -0.2 }, BAY = { y: 0.4 };
  set('hallArea51', 1710, 880, { y: 0 });                                                      // H1, a 300 × 116 m hall with a door in each gable: its floor is 0.2 m under the lane
  // four bays in H1, alternately south and north of the weaving lane, each outlined in yellow: a needle nose to the wall, the wing along the wall, something round under a tarpaulin and its guards, a second needle
  const stand = (x, z, w, d) => { for (const sd of [-1, 1]) { surf('yellow', x + sd * w / 2, z, 0.5, d, 1.38, 0.08); surf('yellow', x, z + sd * d / 2, w, 0.5, 1.38, 0.08); } };
  const work = (x, z) => h.emis(idx(x, z), x * h.M.sc, 5, z * h.M.sc, 0xfff0d8, 30, 1.2); // work lamps low under each prototype (real engine lights)
  put([['aiguilleArea51', 1795, 906, 0, { ...IN, s: 1.6 }], ['aileArea51', 1725, 842, 0, IN], ['bacheArea51', 1655, 914, 0.4, { ...IN, s: 1.45 }], ['aiguilleArea51', 1585, 856, PI, { ...IN, s: 1.5 }]]);
  stand(1795, 906, 34, 56); stand(1725, 842, 58, 26); stand(1655, 913, 34, 34); stand(1585, 854, 32, 52); for (const [x, z] of [[1795, 906], [1725, 842], [1655, 913], [1585, 854]]) work(x, z);
  // the crews and their gear: a ladder at each cockpit, carts, cases, tool bays along the walls, work lights on the thing under the tarpaulin
  put([['escabeauArea51', 1802, 924, PI, IN], ['escabeauArea51', 1592, 836, PI, IN], ['escabeauArea51', 1733, 849, PI, IN], ['groupeSolArea51', 1776, 916, 0.3, IN], ['groupeSolArea51', 1602, 868, 2.2, IN], ['groupeSolArea51', 1752, 836, 1.2, IN], ['caissesArea51', 1812, 916, 0.4, { ...IN, a: [0] }], ['caissesArea51', 1690, 838, 1.2, { ...IN, a: [1] }], ['caissesArea51', 1631, 925, 0.8, { ...IN, a: [1] }],
    ['projecteurArea51', 1677, 902, -0.5, IN], ['projecteurArea51', 1634, 899, PI + 0.7, IN], ['tracteurArea51', 1760, 858, 0.2, IN], ['tracteurArea51', 1622, 844, -0.6, IN], ['etabliArea51', 1840, 936, PI, IN], ['etabliArea51', 1740, 936, PI, IN], ['etabliArea51', 1690, 936, PI, IN], ['etabliArea51', 1790, 824, 0, IN], ['etabliArea51', 1660, 824, 0, IN], ['etabliArea51', 1625, 824, 0, IN]]);
  people([['tech', 1781, 912, -0.6, IN], ['kneel', 1786, 903, 0.4, IN], ['tech', 1808, 921, 2.6, IN], ['tech', 1735, 853, 2, IN], ['kneel', 1716, 850, 1.4, IN], ['coat', 1748, 852, 2.6, IN], ['guard', 1642, 896, 1.6, IN], ['guard', 1668, 896, 1.6, IN], ['coat', 1656, 899, -1.6, IN], ['coat', 1659, 899.6, -2, IN], ['tech', 1598, 862, 2.4, IN], ['guard', 1851, 906, 0, IN]]);
  // H2 and H3, open on the apron, east of the fire alley the chicane takes: the wing in H2, two needles in H3, noses out
  set('shedOpenArea51', 2040, 880, { y: 0, a: [120, 20, 100, 2] }); set('shedOpenArea51', 2180, 880, { y: 0, a: [120, 20, 100, 3] });
  put([['aileArea51', 2040, 872, PI, { ...BAY, s: 1.5 }], ['aiguilleArea51', 2152, 880, PI, { ...BAY, s: 1.5 }], ['aiguilleArea51', 2208, 880, PI, { ...BAY, s: 1.5 }], ['escabeauArea51', 2050, 850, PI, BAY], ['groupeSolArea51', 2018, 846, 0.4, BAY], ['caissesArea51', 2070, 846, 0.3, BAY], ['escabeauArea51', 2160, 862, PI, BAY], ['groupeSolArea51', 2180, 846, 1.2, BAY], ['caissesArea51', 2228, 842, 1, { ...BAY, a: [1] }]]);
  people([['tech', 2047, 846, 1.4, BAY], ['kneel', 2030, 850, 0.5, BAY], ['coat', 2066, 842, 1.9, BAY], ['tech', 2170, 846, 1.2, BAY], ['tech', 2196, 850, 2.4, BAY]]);
  // the apron before the door of H1: three arrowheads parked north of the lane, a needle further west, refuellers and tugs at work, containers and a power cart along the wall of H1
  put([...[2050, 1975, 1900].map(x => ['flecheArea51', x, 727, PI / 2, { ...OUT, s: 1.6 }]), ['aiguilleArea51', 1710, 734, PI / 2, { ...OUT, s: 1.3 }], ['citerneArea51', 2110, 802, 0.15, { ...OUT, s: 1.25 }], ['citerneArea51', 1998, 714, 0.7, { ...OUT, s: 1.25, a: [0xc8a860] }], ['tracteurArea51', 2078, 727, PI, { ...OUT, s: 1.2 }], ['groupeSolArea51', 2030, 712, 0.4, { ...OUT, s: 1.3 }], ['groupeSolArea51', 1925, 741, 2, { ...OUT, s: 1.3 }], ['escabeauArea51', 1983, 738, 2.4, OUT], ['caissesArea51', 1940, 716, 0.4, { ...OUT, s: 1.3 }],
    ['patrouilleArea51', 2214, 806, 2.7, { ...OUT, s: 1.15 }], ['patrouilleArea51', 1868, 802, 0.5, { ...OUT, s: 1.15 }], ['groupeArea51', 1725, 804, 0, OUT]]);
  people([['tech', 2036, 716, 0.6, OUT], ['tech', 1990, 720, -0.8, OUT], ['coat', 1960, 739, 0.4, OUT], ['guard', 1884, 744, -1.2, OUT], ['guard', 2116, 795, 1.6, OUT], ['tech', 2104, 796, 1.2, OUT]]);
  [[1770, 806, 0], [1783, 806, 0], [1776, 806, 2.6], [1800, 806, 0], [1650, 806, 0], [1663, 806, 0]].forEach(([x, z, dy]) => set('container', x, z, { skin: dy ? MAT.amber : MAT.tin, y: -0.2 + 1.3 + dy }));
  // what the fire-alley chicane goes round: a parked crash tender in red and a foam-monitor island
  set('citerneArea51', 1887, 818, { ry: -0.5, s: 1.4, a: [0xc8402c] }); set('ilotMousseArea51', 1930, 905); set('personneArea51', 1895, 812, { ry: 0.8, a: ['suit', 0] });
  set('shedArea51', 1710, 995, { a: [200, 8, 30] }); surf('tarmac', 1960, 1000, 140, 50, null, 3); // back shops and motor pool, across the service road behind the row
  for (let i = 0; i < 6; i++) set(i % 3 === 2 ? 'convoiArea51' : 'patrouilleArea51', 1905 + i * 20, 998 + i % 2 * 4, { ry: PI / 2, dy: 0.2 });
  set('waterTower', 1650, 1090, { s: 0.72 });                                                  // on the first rise above the base
  pools([['#ffb85a', 2040, -0.12, 822, 26], ['#ffb85a', 2180, -0.12, 822, 26]]); // the light of the two open hangars on the apron
};
