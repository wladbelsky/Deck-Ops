'use strict';
/* The shifts to play. Pure. Stage 1 has one: a deck set for a launch, with a recovery a few minutes behind it.
   A seed changes the side numbers, the fuel the returning aircraft have left and where the wires are missed. */
const SCENARIO = {
  /* s after the start: the launch's window, the first landing, the time between landings */
  OPEN: 60,
  CLOSE: 300,
  FIRST: 390,
  GAP: 60,

  first(seed) {
    const o = { rs: (seed | 0) * 7919 + 17 },
      pickFrom = pool => pool.splice(Math.floor(chance(o) * pool.length), 1)[0],
      numbers = base => Array.from({ length: 12 }, (_, i) => base + i),
      launchNo = numbers(200),
      stayNo = numbers(100),
      backNo = numbers(300),
      aircraft = [];
    /* the launch: three in the pack behind an aircraft that is not going, two on the port side, one at the fingers */
    for (const at of ['K2', 'K3', 'K4', 'P119', 'P129', 'F77'])
      aircraft.push({ modex: pickFrom(launchNo), group: 'launch', at });
    /* not flying this event: the head of the pack and one on the port side stand on the landing area */
    for (const at of ['K1', 'P108', 'S98', 'S128', 'S168', 'S200', 'S210', 'F45', 'F56', 'F87'])
      aircraft.push({ modex: pickFrom(stayNo), group: 'stay', at });
    /* the event before, coming back */
    for (let i = 0; i < 6; i++)
      aircraft.push({
        modex: pickFrom(backNo),
        group: 'recover',
        eta: SCENARIO.FIRST + i * SCENARIO.GAP,
        fuel: Math.round((3.7 + chance(o) * 1.4) * 10) / 10,
      });
    return { seed: seed | 0, launch: { open: SCENARIO.OPEN, close: SCENARIO.CLOSE }, aircraft };
  },
};
