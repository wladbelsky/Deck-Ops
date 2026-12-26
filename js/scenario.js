'use strict';
/* The shifts to play. Pure. A seed changes the side numbers, the fuel the returning aircraft have left, who comes
   back with a fault and where the wires are missed.
   - `first`: stage 1's shift — a deck set for a launch, with a recovery a few minutes behind it.
   - `cycle`: a whole cycle — a launch, the recovery of the event before, and a second launch made of aircraft that
     have just landed (to be fuelled and armed) and of aircraft that stand in the hangar (to be brought up). */
const SCENARIO = {
  /* s after the start: the launch's window, the first landing, the time between landings */
  OPEN: 60,
  CLOSE: 300,
  FIRST: 390,
  GAP: 60,
  /* the second launch's window */
  OPEN2: 13.5 * 60,
  CLOSE2: 19 * 60,
  MINOR: ['a soft tyre', 'a dead radio', 'a weeping seal', 'a stuck flap'],
  MAJOR: ['an engine that surged', 'the hydraulics', 'the radar'],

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

  cycle(seed) {
    const o = { rs: (seed | 0) * 7919 + 29 },
      pickFrom = pool => pool.splice(Math.floor(chance(o) * pool.length), 1)[0],
      numbers = base => Array.from({ length: 12 }, (_, i) => base + i),
      launchNo = numbers(200),
      stayNo = numbers(100),
      backNo = numbers(300),
      belowNo = numbers(400),
      aircraft = [];
    /* event 1: as in the first shift, fuelled and armed */
    for (const at of ['K2', 'K3', 'K4', 'P119', 'P129', 'F77'])
      aircraft.push({ modex: pickFrom(launchNo), group: 'launch', at });
    /* not flying: the head of the pack and one on the port side stand on the landing area */
    for (const at of ['K1', 'P108', 'S98', 'F45', 'F56']) aircraft.push({ modex: pickFrom(stayNo), group: 'stay', at });
    /* below: three listed for event 2 and a spare, all without fuel or weapons, and two that are nobody's concern */
    for (let i = 0; i < 6; i++)
      aircraft.push({
        modex: pickFrom(belowNo),
        group: 'stay',
        below: true,
        event: i < 3 ? 2 : 0,
        spare: i === 3,
        fuel: i < 4 ? 2 : 0,
        arm: 0,
      });
    /* the event before, coming back: three of them fly again in event 2; one of those comes back with a fault that
       needs the hangar, and one of the six with a fault the deck crew can mend */
    const again = [0, 1, 2, 3, 4, 5],
      listed = [pickFrom(again), pickFrom(again), pickFrom(again)],
      major = listed[Math.floor(chance(o) * 3)],
      rest = [0, 1, 2, 3, 4, 5].filter(i => i !== major),
      minor = rest[Math.floor(chance(o) * rest.length)];
    for (let i = 0; i < 6; i++)
      aircraft.push({
        modex: pickFrom(backNo),
        group: 'recover',
        event: listed.includes(i) ? 2 : 0,
        eta: SCENARIO.FIRST + i * SCENARIO.GAP,
        fuel: Math.round((3.7 + chance(o) * 1.4) * 10) / 10,
        gripe:
          i === major
            ? { kind: 'major', what: SCENARIO.MAJOR[Math.floor(chance(o) * SCENARIO.MAJOR.length)] }
            : i === minor
              ? { kind: 'minor', what: SCENARIO.MINOR[Math.floor(chance(o) * SCENARIO.MINOR.length)] }
              : null,
      });
    return {
      seed: seed | 0,
      events: [
        { open: SCENARIO.OPEN, close: SCENARIO.CLOSE },
        { open: SCENARIO.OPEN2, close: SCENARIO.CLOSE2 },
      ],
      limit: 23 * 60,
      aircraft,
    };
  },
};
