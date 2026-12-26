'use strict';
/* The shifts to play. Pure. A seed changes the side numbers, the fuel the returning aircraft have left, who comes
   back with a fault and where the wires are missed.
   - `first`: stage 1's shift — a deck set for a launch, with a recovery a few minutes behind it.
   - `cycle`: a whole cycle — a launch, the recovery of the event before, and a second launch made of aircraft that
     have just landed (to be fuelled and armed) and of aircraft that stand in the hangar (to be brought up).
   - `day`: the air plan of a day — two to four launches, each coming back after the next one; a tanker; the wind
     and the ship's course. */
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

  /* s from one launch to the next; s after a window closes that its launch is given up; s after the next launch's
     window has opened that an event's aircraft begin to come back */
  CYCLE: 750,
  GRACE: 150,
  BACK: 390,
  /* A day of cyclic operations with `n` launches (2 to 4): launch 1 stands ready; the event before comes back
     after it; every launch comes back after the launch that follows it, is turned round and flies again two
     launches later. The last launch does not come back in this shift. One aircraft of every launch is the tanker
     for the recovery that follows that launch. The wind and the ship's course are the day's own. */
  day(seed, n) {
    const E = Math.max(2, Math.min(4, n | 0 || 2)),
      o = { rs: (seed | 0) * 7919 + 43 },
      pickFrom = pool => pool.splice(Math.floor(chance(o) * pool.length), 1)[0],
      numbers = base => Array.from({ length: 12 }, (_, i) => base + i),
      launchNo = numbers(200),
      stayNo = numbers(100),
      backNo = numbers(300),
      belowNo = numbers(400),
      fuel = () => Math.round((3.7 + chance(o) * 1.4) * 10) / 10,
      fault = (kind, pool) => ({ kind, what: pool[Math.floor(chance(o) * pool.length)] }),
      events = [],
      aircraft = [];
    for (let i = 1; i <= E; i++) {
      const open = SCENARIO.OPEN + (i - 1) * SCENARIO.CYCLE,
        close = i === 1 ? SCENARIO.CLOSE : open + SCENARIO.CLOSE2 - SCENARIO.OPEN2;
      events.push({ open, close, end: close + SCENARIO.GRACE });
    }
    for (let i = 1; i < E; i++) events[i - 1].back = events[i].open + SCENARIO.BACK;
    /* who flies what: `lists[i]` — the aircraft of launch i + 1 */
    const lists = events.map(() => []),
      add = (d, ev) => {
        (d.plan = d.plan || []).push(ev);
        lists[ev - 1].push(d);
        return d;
      };
    /* launch 1: on deck, fuelled and armed */
    for (const at of ['K2', 'K3', 'K4', 'P119', 'P129', 'F77'])
      aircraft.push(add({ modex: pickFrom(launchNo), group: 'launch', at }, 1));
    /* not flying yet: the head of the pack and one on the port side stand on the landing area */
    const reserve = [];
    for (const at of ['K1', 'P108', 'S98', 'F45', 'F56']) {
      const d = { modex: pickFrom(stayNo), group: 'stay', at };
      aircraft.push(d);
      if (at[0] !== 'K' && at[0] !== 'P') reserve.push(d);
    }
    /* below: three for launch 2 and a spare, without fuel or weapons, and two more that fly only on a long day */
    const idle = [];
    for (let i = 0; i < 6; i++) {
      const d = { modex: pickFrom(belowNo), group: 'stay', below: true, spare: i === 3, fuel: i < 4 ? 2 : 0, arm: 0 };
      aircraft.push(i < 3 ? add(d, 2) : d);
      if (i > 3) idle.push(d);
    }
    /* the event before, coming back: three of them fly again in launch 2 */
    const before = [];
    for (let i = 0; i < 6; i++) {
      const d = { modex: pickFrom(backNo), group: 'recover', eta: SCENARIO.FIRST + i * SCENARIO.GAP, fuel: fuel() };
      before.push(d);
      aircraft.push(d);
    }
    const again = before.slice(),
      listed = [pickFrom(again), pickFrom(again), pickFrom(again)];
    for (const d of listed) add(d, 2);
    /* launch 3 and 4: four of those who flew two launches before, and two that have stood by */
    for (let ev = 3; ev <= E; ev++) {
      const pool = lists[ev - 3].slice();
      for (let k = 0; k < 4; k++) add(pickFrom(pool), ev);
      for (let k = 0; k < 2; k++) add((reserve.length ? reserve : idle).shift(), ev);
    }
    /* what each recovery brings: one of those who fly again comes back with a fault for the hangar, and one more
       aircraft with a fault the deck crew can mend */
    const faults = (back, flyAgain, set) => {
      const major = flyAgain[Math.floor(chance(o) * flyAgain.length)],
        rest = back.filter(d => d !== major),
        minor = rest[Math.floor(chance(o) * rest.length)];
      if (major) set(major, fault('major', SCENARIO.MAJOR));
      set(minor, fault('minor', SCENARIO.MINOR));
    };
    faults(before, listed, (d, g) => (d.gripe = g));
    for (let ev = 1; ev < E; ev++) {
      const back = lists[ev - 1];
      for (const d of back) (d.sorties = d.sorties || {})[ev] = { fuel: fuel(), gripe: null };
      faults(
        back,
        back.filter(d => d.plan.some(e => e > ev)),
        (d, g) => (d.sorties[ev].gripe = g)
      );
    }
    /* the tanker of every launch: one that does not fly again soon — it is the last to land */
    for (let ev = 1; ev <= E; ev++) {
      const list = lists[ev - 1],
        last = list.filter(d => d.plan[d.plan.length - 1] === ev && !d.eta),
        d = (last.length ? last : list)[Math.floor(chance(o) * (last.length || list.length))];
      (d.tanker = d.tanker || []).push(ev);
    }
    const from = Math.floor(chance(o) * 36) * 10,
      side = chance(o) < 0.5 ? -1 : 1;
    return {
      seed: seed | 0,
      events,
      limit: (E > 1 ? events[E - 2].back : events[0].close) + 12 * 60,
      wind: {
        from,
        kt: 8 + Math.floor(chance(o) * 9),
        base: (from + side * (80 + Math.floor(chance(o) * 8) * 10) + 360) % 360,
        /* the sea room, s: how long the ship can hold the flying course before it has to turn back — a launch and
           the recovery after it, if the bridge comes off the wind for a moment between them */
        room: 780 + Math.floor(chance(o) * 5) * 30,
      },
      aircraft,
    };
  },
};
