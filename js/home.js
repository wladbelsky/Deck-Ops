'use strict';
/* The player's own ship between two deployments (stage 9.5). Pure. Plain data H = { v, name, number, funds, hull, up, escorts, wing: [{ type,
   modex, shifts }], xp, skill, help, log: [{ op, kind, hard, state, cause, points, max, shifts, of }] }.
   `create()` a new one; `take(H, C)` what a deployment that is over (or was given up) has left of her: who was lost stays
   lost, what the crews have learnt stays learnt; → what there is to say of it. */
const HOME = (() => {
  /* the command never leaves her with fewer jets than that: the rest it lends for nothing */
  const LEAST = 14,
    /* so many aircraft find room aboard; each step of the hangar two more */
    MOST = 31;
  /* what can be improved: three steps each (the hangar two) */
  const UP = {
      guns: { name: 'Defence', says: 'Stops 7% more missiles', most: 3 },
      dam: { name: 'Damage control', says: 'Shorter fires, lighter hits', most: 3 },
      radar: { name: 'Radar', says: 'Threats seen 25 s earlier', most: 3 },
      cats: { name: 'Catapults', says: 'Breakdowns are 25% shorter', most: 3 },
      lift: { name: 'Elevators', says: 'Move 15% faster', most: 3 },
      hangar: { name: 'Hangar', says: 'Two more bays, two more aircraft', most: 2 },
    },
    STEP = [80, 140, 220],
    /* escorts: how many there may be, what the first bought one costs, and how much dearer each next one is */
    ESCORTS = { most: 8, first: 120, more: 0.3 },
    /* a percent of her condition */
    PERCENT = 1.2;
  const blank = () => ({ fuel: 0, arm: 0, fix: 0, tug: 0, cat: 0, land: 0 });
  function create() {
    return {
      v: 1,
      name: 'Meridian',
      number: 97,
      funds: 150,
      up: {},
      escorts: 2,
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
    const from = { fa18e: [200, 300, 400], fa18f: [100], ea18g: [500], e2d: [600], mh60s: [620], f35c: [700] }[type];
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
    /* the money: what was earned on the way, and the thanks for a deployment that was won */
    H.funds = (C.funds || 0) + CAMPAIGN.bonus(C);
    H.escorts = C.escorts || 0;
    if (C.cause === 'hull') {
      /* out of action: she is mended enough to sail again, for most of what there is */
      const cost = Math.max(Math.min(H.funds, 100), Math.round(H.funds * 0.7));
      H.funds -= cost;
      H.hull = 60;
      news.push({ tone: 'bad', text: `The ship is repaired to 60% for ${cost} funds` });
    } else {
      H.hull = Math.max(40, C.hull);
      if (C.hull < 40) news.push({ tone: 'ok', text: 'The command repairs the ship to 40%' });
    }
    return news;
  }
  /* ---- in port: each is false when there is no money or no room for it ---- */
  /* a ship kept from before there was a port */
  function mend(H) {
    if (H && H.funds === undefined) Object.assign(H, { funds: 150, up: {}, escorts: 2 });
    return H;
  }
  const room = H => MOST + 2 * (H.up.hangar || 0) - H.wing.length;
  const spend = (H, n) => n > 0 && H.funds >= n && ((H.funds -= n), true);
  function buy(H, type) {
    if (room(H) < 1 || !spend(H, CAMPAIGN.PRICE[type])) return false;
    H.wing.push({ type, modex: number(H.wing, type), shifts: 0 });
    return true;
  }
  /* for half of what it cost: the one that has flown most */
  function sell(H, type) {
    const all = H.wing.filter(w => w.type === type).sort((a, b) => b.shifts - a.shifts);
    if (!all.length || (TYPES[type].jet && jets(H.wing) <= LEAST)) return false;
    H.wing.splice(H.wing.indexOf(all[0]), 1);
    H.funds += Math.round(CAMPAIGN.PRICE[type] / 2);
    return true;
  }
  /* what the next one costs: 0 — there is no next one */
  const step = (H, k) => ((H.up[k] || 0) < UP[k].most ? STEP[H.up[k] || 0] : 0);
  const escort = H =>
    H.escorts < ESCORTS.most
      ? Math.round((ESCORTS.first * (1 + ESCORTS.more * Math.max(0, H.escorts - 2))) / 5) * 5
      : 0;
  const mending = H => Math.ceil((100 - H.hull) * PERCENT);
  function improve(H, k) {
    if (!spend(H, step(H, k))) return false;
    H.up[k] = (H.up[k] || 0) + 1;
    return true;
  }
  function hire(H) {
    if (!spend(H, escort(H))) return false;
    H.escorts++;
    return true;
  }
  /* all of it, or as much as there is money for */
  function repair(H) {
    const n = Math.min(100 - H.hull, Math.floor(H.funds / PERCENT));
    if (n < 1) return false;
    H.funds -= Math.ceil(n * PERCENT);
    H.hull += n;
    return true;
  }
  return {
    LEAST,
    MOST,
    UP,
    ESCORTS,
    mend,
    room,
    buy,
    sell,
    step,
    improve,
    escort,
    hire,
    mending,
    repair,
    create,
    take,
    number,
    jets,
  };
})();
