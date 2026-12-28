'use strict';
/* The player's own ship between two deployments (stage 9.5). Pure. Plain data H = { v, name, number, hull, wing: [{ type,
   modex, shifts }], xp, skill, help, log: [{ op, kind, hard, state, cause, points, max, shifts, of }] }.
   `create()` a new one; `take(H, C)` what a deployment that is over (or was given up) has left of her: who was lost stays
   lost, what the crews have learnt stays learnt; → what there is to say of it. */
const HOME = (() => {
  /* the command never leaves her with fewer jets than that: the rest it lends for nothing */
  const LEAST = 14;
  const blank = () => ({ fuel: 0, arm: 0, fix: 0, tug: 0, cat: 0, land: 0 });
  function create() {
    return {
      v: 1,
      name: 'Meridian',
      number: 97,
      hull: 100,
      wing: CAMPAIGN.wing().map(w => ({ type: w.type, modex: w.modex, shifts: 0 })),
      xp: 2,
      skill: blank(),
      help: {},
      log: [],
    };
  }
  /* a side number of a type that nobody has */
  function number(wing, type) {
    const from = { fa18e: [200, 300, 400], fa18f: [100], ea18g: [500], e2d: [600], mh60s: [620] }[type];
    for (let k = 0; k < 90; k++) for (const base of from) if (!wing.some(w => w.modex === base + k)) return base + k;
    return from[0] + 99;
  }
  const jets = wing => wing.filter(w => TYPES[w.type].jet).length;
  function take(H, C) {
    const news = [];
    H.wing = C.wing.filter(w => !w.lost).map(w => ({ type: w.type, modex: w.modex, shifts: w.shifts }));
    H.xp = C.xp;
    H.skill = { ...C.skill };
    H.help = { ...C.help };
    H.log.unshift({
      op: C.op.name,
      kind: C.op.kind,
      hard: C.hard,
      state: C.state === 'won' || C.state === 'lost' ? C.state : 'left',
      cause: C.cause || '',
      points: C.total.points,
      max: C.total.max,
      shifts: C.shifts.filter(s => s.result).length,
      of: C.shifts.length,
    });
    H.log.length = Math.min(H.log.length, 30);
    let lent = 0;
    while (jets(H.wing) < LEAST) {
      H.wing.push({ type: 'fa18e', modex: number(H.wing, 'fa18e'), shifts: 0 });
      lent++;
    }
    if (lent) news.push({ tone: 'ok', text: `The command sends ${lent} F/A-18E` });
    /* (repairs cost nothing until there is a port to pay them in: 9.5.2) */
    H.hull = 100;
    return news;
  }
  return { LEAST, create, take, number, jets };
})();
