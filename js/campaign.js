'use strict';
/* The deployment (stage 9.3). Pure. One operation (js/operation.js), its shifts one after another, the air wing that
   flies them all, and two scales: the ship's condition (hits, fires, collisions: at nought she
   is out of action) and the command's confidence (failed missions and losses; good work wins it back: at nought she is
   called home).
   `begin(op, seed, hard)` → C, plain data that is kept as a shift is; `shift(C)` → the scenario of the next shift, or
   of the transit home; `close(C, S)` takes its outcome: what was damaged, who is lost, what it did to the two scales.
   C = { op, seed, hard, shifts: [{ n, special, seed, result }], at, hull, trust, cause, wing: [{ tail, type, modex, down, lost, out,
   shifts, sorties }], ferry: [tails that arrive with the next shift], last: what the last shift changed, state: 'running' |
   'transit' | 'won' | 'lost', total } */
const CAMPAIGN = (() => {
  /* by difficulty: how many shifts, how many launches in one (the longest: once in a while) */
  const LENGTH = [
      { shifts: [4, 4], n: [1, 2] },
      { shifts: [5, 8], n: [2, 3] },
      { shifts: [7, 12], n: [2, 5] },
      { shifts: [8, 16], n: [2, 6], rare: 8 },
    ],
    /* what each thing does to the ship's condition … */
    HULL = { hit: -6, fire: -4, crash: -2 },
    /* … and to the command's confidence; how hard a difficulty makes the losses */
    COST = { down: -4, divert: -1, urgent: -4, half: -1, plain: -2, task: [-26, 10] },
    /* a shift with less than so much of its points: what it costs (the last that fits). There was none: Easy was won by whoever did nothing */
    POOR = [
      { under: 0.4, n: -10, text: 'a poor shift' },
      { under: 0, n: -25, text: 'a disastrous shift' },
    ],
    WEIGH = [0.6, 0.8, 0.9, 0.9],
    /* never more than that in one shift: a deployment is not lost by one */
    WORST = -40,
    /* so much of her condition the ship's own people mend between two shifts; a shift that has cost her as much as
       that may cost a crew a step of what it has learned, too */
    NIGHT = 2,
    GRAVE = 12,
    /* the chance that a lost aircraft is replaced between two shifts, and how many of the badly damaged are mended */
    AGAIN = [0.7, 0.5, 0.4, 0.3],
    MEND = [3, 2, 2, 1];

  /* Experience: what the crews learn from shift to shift, and what is left to them. A crew has three steps, each
     dearer than the one before; an initiative is bought once and can be switched off on deck. */
  const CREWS = {
      fuel: { name: 'Fuel crews', says: 'walk and refuel 12% faster' },
      arm: { name: 'Weapons crews', says: 'walk and load weapons 12% faster' },
      fix: { name: 'Repair crews', says: 'repair 15% faster, on deck and in the hangar' },
      tug: { name: 'Tug drivers', says: 'reach aircraft 20% faster, 4th tug at level 2' },
      cat: { name: 'Catapult crews', says: 'connect and reset 15% faster' },
      land: { name: 'Landing crew', says: 'clear the wires 15% faster, fewer bolters' },
    },
    HELP = {
      strike: { name: 'Clear the deck', cost: 2, says: 'Finished aircraft go to the hangar' },
      park: { name: 'Park after landing', cost: 2, says: 'Aircraft that fly again go to the crews' },
      bring: { name: 'Empty the hangar', cost: 2, says: 'Aircraft for the next launch come up' },
      bridge: { name: 'Handle the wind', cost: 2, says: 'Turns the ship when you need wind' },
      launch: { name: 'Fill the catapults', cost: 4, says: 'Ready aircraft go to a free catapult' },
      hold: { name: 'Move up', cost: 1, says: 'Aircraft behind a catapult move onto it' },
    },
    STEPS = [1, 2, 3],
    /* so many initiatives at once: all of them together would play the game by themselves */
    MOST = 2;
  const busy = help => Object.values(help || {}).filter(Boolean).length;
  /* what the next step of a crew, or an initiative, costs: 0 — there is nothing more to learn */
  const price = (C, what) =>
    HELP[what] ? (C.help[what] === undefined ? HELP[what].cost : 0) : STEPS[C.skill[what]] || 0;
  function learn(C, what) {
    const n = price(C, what);
    if (!n || n > C.xp) return false;
    C.xp -= n;
    if (HELP[what]) C.help[what] = busy(C.help) < MOST;
    else C.skill[what]++;
    return true;
  }

  /* the air wing a ship begins with: not a full one */
  function wing(era) {
    const list = [],
      W = DECK.ship(era).port.wing;
    for (const type in W) {
      const [n, from] = W[type];
      for (let i = 0; i < n; i++)
        list.push({
          tail: list.length,
          type,
          modex: from[i % from.length] + Math.floor(i / from.length),
          down: null,
          lost: false,
          out: false,
          shifts: 0,
          sorties: 0,
        });
    }
    return list;
  }
  /* what an aircraft costs; what a shift and a deployment that is won bring in */
  const prices = era => DECK.ship(era).port.price;
  const pay = (C, S) => Math.max(0, Math.round((S.score.points / 100) * (1 + 0.1 * C.hard)));
  /* (the better it was won, the more) */
  const THANKS = { Outstanding: 1.5, Commended: 1, Accomplished: 0.6 },
    bonus = C => (C.state === 'won' ? Math.round(((50 + 25 * C.hard) * THANKS[grade(C)]) / 5) * 5 : 0);
  /* intercepts and SEAD missions that went well, sorties flown at night, landings in a row with no wave-off (now, the most),
     shifts with every point made, attacks beaten off without a hit */
  const TALLY = { intercept: 0, sead: 0, night: 0, row: 0, best: 0, full: 0, saved: 0 };
  /* H: the player's ship (js/home.js) as she sails; without her: a new one of today */
  function begin(op, seed, hard, H) {
    const o = { rs: ((seed | 0) * 4099 + hard * 7 + 3) | 0 },
      r = n => Math.floor(chance(o) * n),
      L = LENGTH[hard],
      count = L.shifts[0] + r(L.shifts[1] - L.shifts[0] + 1),
      shifts = [];
    for (let i = 0; i < count; i++)
      shifts.push({
        n: L.rare && r(12) === 0 ? L.rare : L.n[0] + r(L.n[1] - L.n[0] + 1),
        special: false,
        seed: 1 + r(99999),
        result: null,
      });
    /* the special task: toward the end; on a long deployment another one half way */
    shifts[count - 1 - r(Math.max(1, Math.ceil(count / 3)))].special = true;
    if (count > 8) shifts[Math.floor(count * 0.4)].special = true;
    /* (one with its task in it is no shorter than two launches, and no longer than three) */
    for (const s of shifts) if (s.special) s.n = clamp(s.n, 2, 3);
    const own = H || { hull: 100, wing: wing(), xp: 2, skill: null, help: {} };
    return {
      /* whose deployment it is (js/deck.js) */
      era: own.era || 'now',
      op,
      seed: seed | 0,
      hard,
      shifts,
      at: 0,
      hull: own.hull,
      trust: 100,
      /* why it was lost: 'hull' or 'trust' */
      cause: '',
      wing: own.wing.map((w, tail) => ({
        tail,
        type: w.type,
        modex: w.modex,
        down: null,
        lost: false,
        out: false,
        shifts: w.shifts || 0,
        sorties: w.sorties || 0,
      })),
      ferry: [],
      /* experience to spend; the crews' steps; the initiatives there are, each on or off */
      xp: own.xp,
      skill: { fuel: 0, arm: 0, fix: 0, tug: 0, cat: 0, land: 0, ...own.skill },
      help: { ...own.help },
      funds: own.funds || 0,
      earned: 0,
      merits: {},
      /* what is counted for the achievements (js/home.js) */
      tally: { ...TALLY, row: (own.tally && own.tally.row) || 0 },
      up: { ...own.up },
      escorts: own.escorts || 0,
      perma: !!own.perma,
      last: null,
      state: 'running',
      total: { points: 0, max: 0, lost: 0, hits: 0, missions: 0, done: 0 },
    };
  }

  /* the stars an aircraft wears on its crest: none on a new one, five on a veteran of several deployments */
  const RANKS = [2, 5, 10, 20, 35];
  const stars = n => RANKS.filter(k => (n || 0) >= k).length;

  /* ---- the next shift ---- */
  function shift(C) {
    DECK.use(C.era);
    const sc = C.state === 'transit' ? transit(C) : next(C);
    sc.era = DECK.era.id;
    sc.skill = { ...C.skill };
    sc.help = { ...C.help };
    sc.up = { ...C.up };
    sc.row = C.tally ? C.tally.row : 0;
    sc.escorts = C.escorts || 0;
    if (C.up && C.up.hangar) sc.bays = DECK.era.hangar.bays + 2 * C.up.hangar;
    if (C.skill.tug > 1) sc.tugs = SIM.K.TUGS + 1;
    return sc;
  }
  function next(C) {
    const s = C.shifts[C.at],
      /* (the first one is a little easier) */
      hard = C.at ? C.hard : Math.max(0, C.hard - 1),
      sc = SCENARIO.tasks(SCENARIO.day(s.seed, s.n, hard, C.era), C.op, s.special);
    weather(C, sc, s);
    man(C, sc);
    if (C.at) stand(C, sc);
    if (C.ferry.length) arrive(C, sc);
    if (!C.at) {
      /* (nothing has been launched before the first shift: the rest of the wing flies aboard from shore, as it does when a
         carrier has left port — with no weapon to come back with) */
      sc.ashore = true;
      for (const d of sc.aircraft) if (d.group === 'recover') delete d.hung;
    }
    return sc;
  }
  /* what the place makes of the day's weather: it snows in the north only, where it falls more often and more of the shifts
     are at night. The first shift, and an easy deployment, have the look of it and no more than was dealt */
  function weather(C, sc, s) {
    const north = !!C.op.north;
    if (!north && !sc.wx) return;
    const wx = (sc.wx = { night: false, sea: 0, squalls: [], ...sc.wx, snow: north, north }),
      o = { rs: (s.seed * 4409 + 71) | 0 };
    if (!north) return;
    if (chance(o) < 0.55) wx.night = true;
    if (C.hard && !wx.squalls.length && chance(o) < 0.5) {
      const from = 240 + Math.floor(chance(o) * 14) * 60;
      wx.squalls.push({ from, to: from + 240 + Math.floor(chance(o) * 5) * 60 });
    }
  }
  /* who of the wing stands in which place of the scenario: those that fly first get theirs first; a badly damaged one
     stands in the hangar, where it is mended. A place that nobody is left for is empty (`gone`) */
  function man(C, sc) {
    const free = C.wing.filter(w => !w.lost && !C.ferry.includes(w.tail)),
      list = sc.aircraft,
      all = DECK.era.wing.all || {},
      flies = d => (d.plan || []).length > 0,
      /* (those who are still in the air when a shift begins come before those who only stand about) */
      rank = d => (flies(d) ? d.plan[0] : d.spare ? 20 : d.group === 'recover' && C.deck ? 25 : d.below ? 40 : 30),
      kinds = i => sc.missions.filter(m => m.ac.includes(i)).map(m => m.kind),
      order = list.map((d, i) => i).sort((a, b) => rank(list[a]) - rank(list[b]) || a - b),
      hurt = w => !!(w.down && w.down.kind === 'major');
    for (const i of order) {
      const d = list[i],
        need = kinds(i),
        nurse = d.below && !flies(d) && !d.spare,
        was = w => (C.deck && C.deck[w.tail]) || {},
        /* (who was in the air when the last shift ended lands first in this one; the first launch is made of those who
           stand on deck, when they are as good for it) */
        near = w =>
          d.group === 'recover'
            ? was(w).air
              ? -60
              : 0
            : (was(w).air ? 40 : 0) +
              (flies(d) && d.plan[0] === 1 && was(w).at ? -15 : 0) +
              (d.below && was(w).below ? -8 : 0),
        cost = w => {
          if (hurt(w) !== nurse && hurt(w)) return Infinity;
          if (w.type !== d.type) {
            if (!TYPES[w.type].jet || !TYPES[d.type].jet) return Infinity;
            if (need.some(k => MISSION.suits(k, w.type) < 0.5)) return Infinity;
          }
          return (
            near(w) +
            (nurse && !hurt(w) ? 50 : 0) +
            /* (one that flies every mission is not left to stand about) */
            (all[w.type] ? (need.length ? -5 : 40) : w.type !== d.type ? 20 : 0) +
            w.shifts +
            w.tail / 100
          );
        },
        w = free.slice().sort((a, b) => cost(a) - cost(b) || a.tail - b.tail)[0];
      if (!w || cost(w) === Infinity) {
        d.gone = true;
        d.tail = -1;
        delete d.tanker;
        d.plan = [];
        d.spare = false;
        continue;
      }
      free.splice(free.indexOf(w), 1);
      d.tail = w.tail;
      d.type = w.type;
      d.modex = w.modex;
      d.stars = stars(w.sorties);
      if (w.down) d.down = { ...w.down };
    }
    for (const m of sc.missions) m.ac = m.ac.filter(i => !list[i].gone);
    /* a large wing has more aircraft than the plan has places: the rest are aboard too, and fly nothing for now */
    let bays = DECK.era.hangar.bays + 2 * ((C.up && C.up.hangar) || 0) - list.filter(d => d.below && !d.gone).length;
    for (const w of free) {
      if (!C.deck && bays-- < 1) break;
      list.push({
        modex: w.modex,
        type: w.type,
        tail: w.tail,
        stars: stars(w.sorties),
        group: 'stay',
        below: true,
        down: w.down ? { ...w.down } : undefined,
      });
    }
    /* (trouble finds nobody who is not there) */
    if (sc.troubles) sc.troubles = sc.troubles.filter(t => t.kind !== 'fuel' || !list[t.ac].gone);
  }
  /* ---- the deck as it was left (the user's idea: "keep the places of the last shift") ---- */
  /* where each of the wing is when a shift ends: { [tail]: { at } | { below } | { air } }; one that rolls has the place it was
     going to; whoever stands on a catapult or in the wires is put somewhere else by the morning ({}) */
  function left(S) {
    const out = {};
    for (const a of S.ac) {
      if (a.tail < 0 || a.state === 'lost') continue;
      const at = a.move ? a.move.to : a.at,
        P = at && DECK.nodes[at];
      out[a.tail] =
        a.state === 'hangar' || a.state === 'lift' || a.below
          ? { below: true }
          : ['airborne', 'inbound', 'hover', 'final', 'diverted', 'stroke', 'spool'].includes(a.state)
            ? { air: true }
            : P && P.place && KEPT[P.kind]
              ? { at }
              : {};
    }
    return out;
  }
  const KEPT = { spot: 1, pack: 1, bow: 1, hold: 1, lift: 1 },
    /* s more before the first launch: the deck may have to be put in order */
    TIDY = 180;
  function stand(C, sc) {
    const put = [],
      bays = DECK.era.hangar.bays + 2 * ((C.up && C.up.hangar) || 0),
      here = sc.aircraft.filter(d => !d.gone && d.group !== 'recover'),
      was = d => (C.deck || {})[d.tail] || {},
      hurt = d => !!(d.down && d.down.kind === 'major'),
      foot = (d, at, pad) => {
        const P = DECK.nodes[at];
        return TYPES.foot(d.type, P.x, P.y, P.h, 0, pad);
      },
      place = (d, at) => {
        const mine = foot(d, at, 0.25);
        if (put.some(q => q.at === at || GEOM.touch(mine, q.foot))) return false;
        delete d.below;
        d.at = at;
        put.push({ at, foot: foot(d, at, 0) });
        return true;
      };
    let below = 0;
    const under = d => {
      if (below >= bays) return false;
      below++;
      d.below = true;
      delete d.at;
      return true;
    };
    const rest = [];
    for (const d of here) if (hurt(d)) under(d);
    for (const d of here) {
      if (hurt(d)) continue;
      if (!(was(d).at && place(d, was(d).at))) rest.push(d);
    }
    /* (whoever flies first is brought up in the night) */
    const first = d => (d.plan || [])[0] === 1;
    for (const d of rest.slice().sort((a, b) => first(b) - first(a))) {
      const own = d.at;
      if (!first(d) && (was(d).below || (d.below && !was(d).at)) && under(d)) continue;
      if (own && place(d, own)) continue;
      /* (no room anywhere: it stays ashore for this shift; without its number, or it would count as lost) */
      if (!DECK.era.keep.room.some(at => place(d, at)) && !under(d))
        Object.assign(d, { gone: true, tail: -1, plan: [], spare: false });
    }
    later(sc, TIDY);
  }
  /* everything of a shift dt s later */
  function later(sc, dt) {
    for (const e of sc.events)
      for (const k of ['open', 'close', 'end', 'back']) if (typeof e[k] === 'number') e[k] += dt;
    for (const m of sc.missions || []) if (typeof m.by === 'number') m.by += dt;
    for (const t of sc.troubles || []) t.t += dt;
    for (const c of sc.calls || []) c.t += dt;
    if (sc.wx)
      for (const q of sc.wx.squalls) {
        q.from += dt;
        q.to += dt;
      }
    for (const d of sc.aircraft) if (d.eta) d.eta += dt;
    sc.limit += dt;
  }
  /* Replacements land before anything else (the user's idea): the whole shift is moved back by as long as that takes,
     and there are five minutes to clear the landing area for them */
  function arrive(C, sc) {
    const dt = 150 + 60 * C.ferry.length;
    later(sc, dt);
    sc.ferry = C.ferry.length;
    C.ferry.forEach((tail, i) => {
      const w = C.wing[tail];
      sc.aircraft.push({
        modex: w.modex,
        type: w.type,
        stars: stars(w.sorties),
        tail,
        group: 'recover',
        eta: 135 + TIDY + i * 60,
        fuel: 5.5,
      });
    });
  }

  /* ---- the transit home: no launches, the whole wing comes aboard and has to be put away ---- */
  function transit(C) {
    const s = { rs: (C.seed * 31 + 5) | 0 },
      all = C.wing.filter(w => !w.lost),
      heli = all.filter(w => TYPES[w.type].heli),
      rest = all.filter(w => !TYPES[w.type].heli),
      hurt = rest.filter(w => w.down && w.down.kind === 'major'),
      well = rest.filter(w => !hurt.includes(w)),
      aircraft = [],
      put = (w, more) =>
        aircraft.push({ modex: w.modex, type: w.type, tail: w.tail, group: 'stay', down: w.down, ...more });
    /* some are aboard already: the damaged and a few more below, the helicopters and four others on deck */
    hurt.slice(0, 6).forEach(w => put(w, { below: true }));
    for (let i = hurt.length; i < 3 && well.length; i++) put(well.shift(), { below: true });
    heli.forEach((w, i) => put(w, { at: DECK.era.keep.helis[i] }));
    for (const at of DECK.era.keep.jets) if (well.length) put(well.shift(), { at });
    /* the radar aircraft first: it is wide, and wants a spot while there are some */
    well.sort((a, b) => !!TYPES[b.type].wide - !!TYPES[a.type].wide || a.tail - b.tail);
    well.forEach((w, i) =>
      put(w, { group: 'recover', eta: 180 + i * 75, fuel: Math.round((6 + chance(s) * 1.6 + i * 0.15) * 10) / 10 })
    );
    const from = Math.floor(chance(s) * 36) * 10;
    return {
      seed: C.seed,
      hard: 0,
      transit: true,
      /* (an event there has to be, for the rules: nobody flies it) */
      events: [{ open: Infinity, close: Infinity, end: Infinity, back: null, hold: true }],
      limit: 180 + well.length * 75 + 900,
      wind: { from, kt: 12, base: (from + 100) % 360, room: 3600 },
      wx: { night: false, sea: C.hard > 1 ? 1 : 0, squalls: [], snow: !!C.op.north, north: !!C.op.north },
      aircraft,
    };
  }

  /* ---- a shift is over ---- */
  function close(C, S) {
    DECK.of(S);
    const c = S.score,
      lines = [],
      /* `why`: what it is, for the last page of one that is lost (C.toll) */
      add = (n, text, why, to = 'trust') => {
        n = Math.round(n);
        if (!n) return;
        lines.push({ n, text, to });
        if (n < 0) C.toll[to][why] = (C.toll[to][why] || 0) - n;
      },
      /* (a long shift has more missions, and more goes wrong: each counts for less) */
      long = S.events.filter(e => !e.alert).length,
      k = WEIGH[C.hard] * Math.min(1, 2.4 / Math.max(1, long)),
      M = S.missions ? S.missions.list : [];
    C.toll = C.toll || { trust: {}, hull: {} };
    const fund = pay(C, S);
    C.funds += fund;
    C.earned += fund;
    C.escorts = S.escorts;
    /* what each squadron has done: a mission that went well counts for every type that flew it */
    for (const m of M)
      if (m.result === 'success')
        for (const t of new Set(m.gone.map(q => S.ac[q[0]].type))) C.merits[t] = (C.merits[t] || 0) + 1;
    const N = (C.tally = { ...TALLY, ...C.tally });
    for (const m of M) if (m.result === 'success' && (m.kind === 'intercept' || m.kind === 'sead')) N[m.kind]++;
    if (S.wx && S.wx.night) N.night += c.onTime + c.late;
    N.row = S.row.now;
    N.best = Math.max(N.best, S.row.best);
    if (c.max > 0 && c.points >= c.max) N.full++;
    if (S.raided && !c.hits) N.saved++;
    /* … and each aircraft: a mission it was launched for is a sortie, however it went */
    const had = C.wing.map(w => stars(w.sorties));
    for (const m of M)
      for (const [i] of m.gone) {
        const w = C.wing[S.ac[i].tail];
        if (w) w.sorties++;
      }
    C.rise = C.wing.filter((w, i) => stars(w.sorties) > had[i]).map(w => w.tail);
    C.total.points += c.points;
    C.total.max += c.max;
    C.total.lost += c.down;
    C.total.hits += c.hits;
    for (const a of S.ac) {
      const w = C.wing[a.tail];
      if (!w || a.tail < 0) continue;
      w.shifts++;
      if (a.state === 'lost') w.lost = true;
      /* (what the deck's crew mends is mended by the morning) */
      w.down =
        a.down && a.down.kind === 'major' && !w.lost ? { kind: 'major', left: a.down.left, what: a.down.what } : null;
    }
    C.deck = left(S);
    if (C.state === 'transit') {
      const goals = SIM.packed(S);
      C.state = 'won';
      C.last = { transit: true, goals, points: c.points, max: c.max, lines: [], hull: C.hull, trust: C.trust, fund };
      return C.last;
    }
    /* the special task counts as a whole */
    const task = M.filter(m => m.special && !['sead', 'escort', 'csar', 'alert5', 'recon'].includes(m.kind)),
      won = m => ({ success: 1, partial: 0.5 })[m.result] || 0;
    if (task.length) {
      const f = task.reduce((n, m) => n + won(m), 0) / task.length;
      C.shifts[C.at].task = f;
      add(
        f > 0.72 ? COST.task[1] * f : COST.task[0] * (1 - f) * WEIGH[C.hard],
        f > 0.72 ? 'special task completed' : f > 0.4 ? 'special task partly completed' : 'special task failed',
        'task'
      );
    }
    const others = M.filter(m => !m.special && m.kind !== 'tanker'),
      failed = others.filter(m => m.result === 'failed'),
      bad = failed.filter(m => m.urgent).length;
    add(COST.urgent * bad * k, bad > 1 ? `${bad} urgent missions failed` : 'an urgent mission failed', 'urgent');
    const plain = failed.length - bad;
    add(COST.plain * plain * k, plain > 1 ? `${plain} missions failed` : 'a mission failed', 'plain');
    const half = others.filter(m => m.result === 'partial').length;
    add(COST.half * half * k, half > 1 ? `${half} missions partly completed` : 'a mission partly completed', 'plain');
    add(COST.down * c.down * k, c.down > 1 ? `${c.down} aircraft shot down` : 'an aircraft shot down', 'down');
    add(COST.divert * c.diverts * k, 'aircraft diverted', 'divert');
    add(-3 * (c.escorts || 0) * k, c.escorts > 1 ? `${c.escorts} escorts sunk` : 'an escort sunk', 'sunk');
    const share = c.points / Math.max(1, c.max);
    const poor = c.max > 0 && POOR.filter(q => share < q.under).pop();
    if (poor) add(poor.n, poor.text, 'poor');
    if (share >= 0.65) add(share >= 0.85 ? 7 : 4, share >= 0.85 ? 'an excellent shift' : 'a good shift', 'good');
    /* what was done to the ship herself (a hit is a hit: it does not count for less in a long shift) */
    const w = WEIGH[C.hard] * (1 - 0.12 * ((C.up && C.up.dam) || 0));
    add(HULL.hit * c.hits * w, c.hits > 1 ? `${c.hits} hits on the ship` : 'a hit on the ship', 'hit', 'hull');
    add(HULL.fire * (c.fires || 0) * w, c.fires > 1 ? `${c.fires} fires on deck` : 'a fire on deck', 'fire', 'hull');
    add(
      HULL.crash * c.crunches * w,
      c.crunches > 1 ? `${c.crunches} collisions on deck` : 'a collision on deck',
      'crash',
      'hull'
    );
    const sum = to => {
        const n = lines.reduce((n, l) => n + (l.to === to ? l.n : 0), 0);
        /* (what is over the limit is given back in a line of its own: the table adds up) */
        if (n < WORST) lines.push({ n: WORST - n, text: `never more than ${-WORST}% in one shift`, to });
        return Math.max(WORST, n);
      },
      harm = -sum('hull');
    C.trust = clamp(C.trust + sum('trust'), 0, 100);
    C.hull = clamp(C.hull - harm, 0, 100);
    /* what the crews have learned: from the work itself, from work done well, from the special task */
    const xp = 1 + (share >= 0.5 ? 1 : 0) + (share >= 0.75 ? 1 : 0) + (C.shifts[C.at].task > 0.72 ? 1 : 0);
    C.xp += xp;
    /* (what was switched on deck stays so) */
    if (S.help) for (const k in C.help) C.help[k] = !!S.help[k];
    C.total.missions += others.length + task.length;
    C.total.done += others.concat(task).filter(m => m.result === 'success').length;
    C.shifts[C.at].result = { points: c.points, max: c.max, hull: C.hull, trust: C.trust };
    const now = { hull: C.hull, trust: C.trust };
    C.last = { lines, xp, fund, ...now, points: c.points, max: c.max, news: between(C, harm) };
    if (C.hull > now.hull) lines.push({ n: C.hull - now.hull, text: 'repairs overnight', to: 'hull' });
    C.at++;
    if (now.hull <= 0 || now.trust <= 0) {
      C.state = 'lost';
      C.cause = now.hull <= 0 ? 'hull' : 'trust';
    } else if (C.at >= C.shifts.length) C.state = full(C) ? 'transit' : 'won';
    return C.last;
  }
  /* Does a deployment end with the whole wing coming aboard? Only when there are enough of them to be a puzzle, and not every
     time then (the user: with a small wing it was rather dull) */
  const FULL = 0.6;
  const full = C =>
    C.wing.filter(w => !w.lost).length >= DECK.ship(C.era).port.full && chance({ rs: (C.seed * 6421 + 77) | 0 }) < FULL;
  /* between two shifts: the hangar mends some, and now and then a new aircraft is sent for a lost one */
  function between(C, harm) {
    const o = { rs: (C.shifts[C.at].seed * 577 + 41) | 0 },
      PRICE = prices(C.era),
      news = [];
    C.ferry = [];
    /* badly hit: a crew may be gone, and those who take its place have to learn it anew */
    const known = Object.keys(C.skill).filter(k => C.skill[k] > 0);
    if (harm >= GRAVE && known.length && chance(o) < 0.25 + harm / 100) {
      const k = known[Math.floor(chance(o) * known.length)];
      C.skill[k]--;
      news.push({ tone: 'bad', text: `${CREWS[k].name} took losses and lost a level of training` });
    }
    if (C.hull > 0 && C.hull < 100) C.hull = Math.min(100, C.hull + NIGHT);
    const up = (C.rise || []).map(t => C.wing[t]).filter(w => !w.lost);
    C.rise = [];
    if (up.length)
      news.push({
        tone: 'ok',
        text: `A new star for ${up
          .slice(0, 5)
          .map(w => w.modex)
          .join(', ')}${up.length > 5 ? ` and ${up.length - 5} more` : ''}`,
      });
    const hurt = C.wing.filter(w => !w.lost && w.down);
    for (const w of hurt.slice(0, MEND[C.hard])) {
      w.down = null;
      news.push({ tone: 'ok', text: `${w.modex} is repaired` });
    }
    for (const w of hurt.slice(MEND[C.hard])) news.push({ tone: 'warn', text: `${w.modex} is still under repair` });
    for (const w of C.wing.slice()) {
      if (!w.lost || w.out || C.ferry.length > 1 || C.at + 1 >= C.shifts.length) continue;
      /* (it is paid for) */
      if (C.funds < PRICE[w.type] || chance(o) > AGAIN[C.hard]) continue;
      C.funds -= PRICE[w.type];
      /* (this one is answered for: a new number of the same squadron) */
      w.out = true;
      const base = Math.floor(w.modex / 100) * 100;
      let n = w.modex;
      while (C.wing.some(x => x.modex === n)) n = base + ((n - base + 1) % 100);
      const tail = C.wing.length;
      C.wing.push({ tail, type: w.type, modex: n, down: null, lost: false, out: false, shifts: 0, sorties: 0 });
      C.ferry.push(tail);
      news.push({
        tone: 'ok',
        text: `${n}, a new ${TYPES[w.type].name}, lands at the start of the next shift (${PRICE[w.type]} funds)`,
      });
    }
    return news;
  }
  /* how it went in the end: a word for the last page */
  function grade(C) {
    const f = C.total.points / Math.max(1, C.total.max);
    return C.state === 'lost'
      ? 'Relieved'
      : f > 0.88 && C.trust > 80 && C.hull > 50
        ? 'Outstanding'
        : f > 0.75
          ? 'Commended'
          : 'Accomplished';
  }
  /* what has cost a deployment the most of the scale it was lost by: [[words, %]], three at most */
  const CAUSES = {
    task: 'special tasks failed',
    urgent: 'urgent missions failed',
    plain: 'other missions failed',
    down: 'aircraft shot down',
    divert: 'aircraft diverted',
    sunk: 'escorts sunk',
    poor: 'poor shifts',
    hit: 'hits on the ship',
    fire: 'fires on deck',
    crash: 'collisions on deck',
  };
  const causes = C =>
    Object.entries((C.toll && C.toll[C.cause || 'trust']) || {})
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([k, n]) => [CAUSES[k], n]);
  /* the wing in numbers: { fit, hurt, lost } */
  const strength = C => ({
    fit: C.wing.filter(w => !w.lost && !w.down).length,
    hurt: C.wing.filter(w => !w.lost && w.down).length,
    lost: C.wing.filter(w => w.lost).length,
  });
  /* a deployment that was begun before there was anything to learn goes on with what it has earned since */
  function mend(C) {
    if (C) DECK.use((C.era = C.era || 'now'));
    if (C && !C.skill)
      Object.assign(C, { xp: 2 + 2 * C.at, skill: { fuel: 0, arm: 0, fix: 0, tug: 0, cat: 0, land: 0 }, help: {} });
    /* (from when there was one scale) */
    if (C && C.funds === undefined) Object.assign(C, { funds: 0, earned: 0, up: {}, escorts: 0 });
    if (C && !C.merits) C.merits = {};
    if (C) for (const w of C.wing) if (w.sorties === undefined) w.sorties = w.shifts || 0;
    if (C) C.op = OPERATION.mend(C.op);
    if (C && C.trust === undefined) Object.assign(C, { hull: 100, trust: C.ready, cause: '' });
    return C;
  }
  /* switch one on or off, in C.help or S.help: false — there are as many as there may be */
  function assign(help, what) {
    if (!help || help[what] === undefined || (!help[what] && busy(help) >= MOST)) return false;
    help[what] = !help[what];
    return true;
  }
  return {
    TALLY,
    POOR,
    LENGTH,
    CREWS,
    HELP,
    STEPS,
    MOST,
    mend,
    assign,
    price,
    learn,
    wing,
    begin,
    shift,
    close,
    prices,
    RANKS,
    stars,
    bonus,
    grade,
    strength,
    causes,
  };
})();
