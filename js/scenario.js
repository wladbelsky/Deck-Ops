'use strict';
/* The shifts to play. Pure. A seed changes the side numbers, the fuel the returning aircraft have left, who comes
   back with a fault and where the wires are missed.
   - `first`: stage 1's shift — a deck set for a launch, with a recovery a few minutes behind it.
   - `cycle`: a whole cycle — a launch, the recovery of the event before, and a second launch made of aircraft that
     have just landed (to be fueled and armed) and of aircraft that stand in the hangar (to be brought up).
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
  MINOR: ['brake failure', 'radio failure', 'hydraulic leak', 'stuck flap'],
  MAJOR: ['engine damage', 'hydraulic failure', 'radar failure'],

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
    /* event 1: as in the first shift, fueled and armed */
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
  /* What goes wrong on a day (stage 5), dealt by its difficulty `hard` (1…3) from a stream of its own — so that
     the day itself is the same at every difficulty. → sc.troubles, sc.wx; tires and weapons that did not release
     are marked on the aircraft that bring them back. `lists[i]`: the aircraft of launch i + 1; `before`: those
     in the air when the day begins. */
  deal(sc, lists, before, hard) {
    const o = { rs: (sc.seed | 0) * 104729 + hard * 31 + 7 },
      r = n => Math.floor(chance(o) * n),
      D = DECK.use(sc.era).days,
      ev = sc.events,
      E = ev.length,
      /* (a day of one launch: nothing of it comes back) */
      small = E < 2,
      index = d => sc.aircraft.indexOf(d),
      /* recovery i: who comes back in it, and when it begins */
      backs = [before].concat(lists.slice(0, E - 1)),
      backAt = i => (i ? ev[i - 1].back : SCENARIO.FIRST),
      kinds = (small ? ['cat', 'dud', 'tire', 'hung'] : ['cat', 'lift', 'dud', 'tire', 'hung']).concat(
        hard > 1 ? (small ? ['mob'] : ['fuel', 'helo', 'mob']) : [],
        hard > 2 ? ['fire', 'alert'] : []
      ),
      /* (from the balance runs: at 2 one more than a step up from 1, or the two played alike) */
      count = Math.min(kinds.length, hard + E - 1 + (hard > 1 ? 1 : 0)),
      marked = [],
      /* one that comes back, to bring something with it: → [aircraft, recovery] */
      comer = () => {
        for (;;) {
          const i = r(backs.length),
            d = backs[i][r(backs[i].length)];
          if (marked.includes(d)) continue;
          marked.push(d);
          return [d, i];
        }
      },
      mark = (what, [d, i]) => {
        if (i) d.sorties[i][what] = true;
        else d[what] = true;
      },
      troubles = [];
    for (let k = 0; k < count; k++) {
      const kind = kinds.splice(r(kinds.length), 1)[0];
      if (kind === 'cat')
        troubles.push({
          kind,
          t: ev[r(E)].open - 30 + r(16) * 10,
          cat: D.cats[r(D.cats.length)],
          for: 150 + r(4) * 30,
        });
      else if (kind === 'lift')
        troubles.push({
          kind,
          t: 200 + r(Math.floor(ev[E - 2].back / 10)) * 10,
          lift: 'E' + (1 + r(Object.keys(DECK.lifts).length)),
          for: 180 + r(5) * 30,
        });
      else if (kind === 'dud') troubles.push({ kind, t: 0, event: 1 + r(E), nth: 1 + r(4) });
      else if (kind === 'tire') mark('tire', comer());
      else if (kind === 'hung') mark('hung', comer());
      else if (kind === 'fuel') {
        /* one of launch i, while launch i + 1 is going: not its tanker */
        const i = 1 + r(E - 1),
          pool = lists[i - 1].filter(d => !(d.tanker || []).includes(i));
        troubles.push({ kind, t: ev[i].open + 20 + r(9) * 10, ac: index(pool[r(pool.length)]) });
      } else if (kind === 'helo')
        troubles.push({ kind, t: ev[1 + r(E - 1)].open - 60, place: D.supplies[r(D.supplies.length)], for: 150 });
      else if (kind === 'mob') troubles.push({ kind, t: ev[r(E)].open + 20 + r(7) * 10, for: 120 });
      /* (while those who have come back are fueled for their next launch) */
      else if (kind === 'fire') troubles.push({ kind, t: backAt(r(Math.max(1, E - 1))) + 200 + r(10) * 10 });
      else if (kind === 'alert')
        troubles.push({
          kind,
          t: backAt(r(E)) + 30 + r(10) * 10,
          ac: sc.aircraft.filter(d => d.idle).map(index),
          n: 2,
          for: 300,
        });
    }
    sc.troubles = troubles.sort((a, b) => a.t - b.t);
    /* the weather: squalls of rain, the sea's state, a night shift */
    const squalls = [],
      wet = [0, 0.35, 0.6, 0.85][hard];
    for (let k = 0; k < (hard > 2 ? 2 : 1); k++)
      if (chance(o) < wet) {
        const from = 120 + r(Math.floor((sc.limit - 600) / 30)) * 30;
        squalls.push({ from, to: from + 180 + r(5) * 30 });
      }
    sc.wx = {
      night: chance(o) < [0, 0, 0.35, 0.5][hard],
      sea: hard > 2 ? 1 + r(2) : hard > 1 ? r(2) : 0,
      squalls,
      /* (now and then it is snow; from a stream of its own: the day stays what it was) */
      snow: squalls.length > 0 && chance({ rs: (sc.seed | 0) * 9973 + 5 }) < 0.2,
    };
    /* (and then the sea is a northern one) */
    sc.wx.north = sc.wx.snow;
    return sc;
  },

  /* What the flights of a day are sent for (js/mission.js): the day as it was dealt, its launches made of missions —
     harder ones, with air defenses and fighters over the target, by the difficulty — and what will be called for in
     the middle of it. From a stream of its own: the day itself stays the same. */
  tasks(sc, op, special) {
    /* `op`: the deployment's operation (js/operation.js): it says what comes more often; `special`: its own task is
       in this shift */
    const hard = sc.hard | 0,
      D = DECK.use(sc.era).days,
      aim = op ? OPERATION.of(op.kind) : null,
      /* (what they are sent against, from a stream of its own) */
      words = { rs: ((sc.seed | 0) * 3571 + 19) | 0 },
      what = kind => OPERATION.target(kind, words, op),
      o = { rs: (sc.seed | 0) * 7907 + hard * 13 + 5 },
      r = n => Math.floor(chance(o) * n),
      E = sc.events.length,
      /* a launch's five that are not its tanker: [kind, how many, { sam, cap }] — support goes with the target
         that follows it; `sam`, `cap`: what is over the target */
      WAYS = [
        ['patrol 2, strike 3', 'recon 1, strike 3, patrol 1'],
        [
          'patrol 2, strike 3',
          'escort 1, strike 3 cap, patrol 1',
          'recon 1, strike 3, patrol 1',
          'sead 1, strike 3 sam, patrol 1',
        ],
        [
          'sead 1, strike 3 sam, patrol 1',
          'escort 1, antiship 3 cap, patrol 1',
          'sead 2, strike 3 sam',
          'recon 1, sead 1, strike 3 sam',
        ],
        [
          'sead 1, escort 1, strike 3 sam cap',
          'sead 2, antiship 3 sam',
          'escort 2, antiship 3 cap',
          'recon 1, sead 1, strike 3 sam',
        ],
      ][hard]
        .concat(aim ? ['patrol 3, recon 1, patrol 1', 'escort 1, recon 1, strike 3', 'patrol 2, antiship 3'] : [])
        .map(w =>
          w.split(', ').map(x => {
            const [kind, n, ...more] = x.split(' ');
            return [kind, Number(n), { sam: more.includes('sam'), cap: more.includes('cap') }];
          })
        );
    sc.missions = [];
    /* The air wing: whoever stands by from the start is of one squadron (its numbers begin with 1); the rest get their type with
       their first mission — whoever does it best, as long as there are any — and keep it. An aircraft that has its type goes where
       it does best. */
    const W = DECK.era.wing,
      wing = sc.aircraft,
      used = new Set(wing.map(d => d.modex)),
      retype = (d, type) => {
        d.type = type;
        const base = (W.numbers[type] || [])[0];
        if (base === undefined || Math.floor(d.modex / 100) * 100 === base) return;
        let k = base;
        while (used.has(k)) k++;
        used.add(k);
        d.modex = k;
      },
      /* (only so many of the special ones there are) */
      left = type => wing.filter(d => d.type === type).length < ((W.numbers[type] || [])[1] || Infinity),
      /* the best that is left for it */
      whose = kind =>
        W.jets
          .filter(t => left(t) && MISSION.suits(kind, t) > 0)
          .sort((a, b) => MISSION.suits(kind, b) - MISSION.suits(kind, a))[0] || W.jets[0],
      /* a tanker of its own goes with the launch n */
      tanks = n => W.extra.some(x => x.kind === 'tanker' && n >= x.from && (n - x.from) % 2 === 0);
    for (const d of wing) if (d.modex < 200) retype(d, W.stand);
    /* who fuels the launch n: whoever the day has dealt — but nobody when a tanker comes along, and only one that can */
    const fuels = (all, n) => {
      const has = d => (d.tanker || []).includes(n),
        was = all.find(has);
      if (!was || !W.buddy) return was;
      was.tanker = was.tanker.filter(i => i !== n);
      if (tanks(n)) return null;
      const d = [was, ...all].find(d => !d.type || MISSION.suits('tanker', d.type) >= 0.9) || was;
      if (!d.type) retype(d, W.buddy);
      (d.tanker = d.tanker || []).push(n);
      return d;
    };
    let last = -1;
    for (let n = 1; n <= E; n++) {
      const all = wing.filter(d => (d.plan || []).includes(n)),
        tk = fuels(all, n),
        rest = all.filter(d => d !== tk);
      /* (a launch with somebody in it who takes on air defenses has work for one, if any of the ways has) */
      const wanted = w =>
          WAYS[w].some(x => x[0] === 'sead' || (x[0] === 'escort' && MISSION.suits('escort', W.jam) === 1)),
        g = rest.some(d => d.type === W.jam);
      let w = r(WAYS.length);
      if (aim) {
        /* (by what the operation is about) */
        const like = WAYS.map(way => way.reduce((m, x) => m * (aim.likes[x[0]] || (x[0] === 'escort' ? 1 : 0.7)), 1));
        let u = chance(o) * like.reduce((a, b) => a + b, 0);
        w = like.findIndex(v => (u -= v) < 0);
        if (w < 0) w = 0;
      }
      for (let k = 0; k < WAYS.length && ((w === last && WAYS.length > 1) || (g && !wanted(w))); k++)
        w = (w + 1) % WAYS.length;
      last = w;
      if (tk) sc.missions.push({ kind: 'tanker', ev: n, need: 1, ac: [wing.indexOf(tk)] });
      /* (a mission is known by its number in the list: support by that of the target it goes with) */
      const base = sc.missions.length;
      WAYS[w].forEach(([kind, full, more], i) => {
        /* (a smaller ship's launch has fewer) */
        const need = Math.min(full, rest.length);
        if (!need) return;
        const target = WAYS[w].findIndex((x, j) => j > i && !['sead', 'escort', 'recon'].includes(x[0])),
          best = MISSION.best(kind),
          may = left(best),
          ac = [];
        for (let k = 0; k < need && rest.length; k++) {
          const cost = d =>
              d.type ? 1 - MISSION.suits(kind, d.type) + (d.type === best ? -0.1 : 0.02) : may ? 0 : 0.06,
            d = rest.slice().sort((a, b) => cost(a) - cost(b) || wing.indexOf(a) - wing.indexOf(b))[0];
          rest.splice(rest.indexOf(d), 1);
          if (!d.type) retype(d, may ? best : whose(kind));
          ac.push(wing.indexOf(d));
        }
        sc.missions.push({
          kind,
          ev: n,
          need,
          ac,
          with: ['sead', 'escort'].includes(kind) && target >= 0 ? base + target + 1 : 0,
          sam: more.sam,
          cap: more.cap,
          what: what(kind),
        });
      });
    }
    for (const d of wing) if (!d.type) retype(d, W.jets[0]);
    /* Who is aboard besides: the radar aircraft (and a tanker) go with every other launch and come back with it, the helicopters — one
       on deck, one in the hangar — fly when they are called for */
    for (const x of W.extra) {
      const d = { modex: x.modex, type: x.type, group: x.kind && x.at ? 'launch' : 'stay' };
      if (x.at) d.at = x.at;
      else d.below = true;
      if (x.fuel !== undefined) d.fuel = x.fuel;
      if (x.kind) {
        Object.assign(d, { plan: [], sorties: {} });
        for (let n = x.from; n <= E; n += 2) {
          d.plan.push(n);
          if (sc.events[n - 1].back) d.sorties[n] = { fuel: 6 + r(3), gripe: null };
          sc.missions.push({ kind: x.kind, ev: n, need: 1, ac: [wing.length] });
          if (x.kind === 'tanker') (d.tanker = d.tanker || []).push(n);
        }
      }
      if (d.plan && !d.plan.length) delete d.plan;
      wing.push(d);
    }
    /* the calls: an intercept above all, then help for those on the ground; from 2 on somebody stands on alert
       about the time a threat comes */
    sc.calls = [];
    const count = hard ? hard + (E > 2 ? 1 : 0) : 0,
      from = 420;
    /* (who is called for has to come back too: the shift is that much longer) */
    sc.limit += 150 * count;
    const span = sc.limit - 900 - from;
    let stood = 0;
    for (let i = 0; i < count; i++) {
      const t = from + Math.floor((span * (i + chance(o) * 0.7)) / count / 10) * 10,
        kind = W.also && i % 4 === 2 ? W.also : aim ? aim.calls[i % aim.calls.length] : i % 2 ? 'cas' : 'intercept';
      sc.calls.push({
        kind,
        t,
        n: kind === 'intercept' ? 1 + r(2) : kind === W.also ? 1 : 2,
        for: kind === 'intercept' ? 250 : MISSION.KINDS[kind].threat ? 300 : 420,
        what: what(kind),
      });
      const at = t - 200 - r(8) * 20;
      if (kind === 'intercept' && hard > 1 && at > Math.max(200, stood)) {
        sc.calls.push({ kind: 'alert5', t: at, for: 600 + r(4) * 60 });
        stood = t;
      }
    }
    /* … and what the helicopters are wanted for */
    const turn = kind => (W.turns && W.turns[kind]) || kind,
      /* (a single shift with no incidents has none of these either) */
      lifts = Math.max(hard || aim ? 1 : 0, hard - 1 + (E > 2 ? 1 : 0)),
      width = sc.limit - 1000 - 300;
    for (let i = 0; i < lifts; i++) {
      const kind = turn(aim ? aim.lifts[i % aim.lifts.length] : hard > 1 && i % 2 === 0 ? 'boats' : 'medevac');
      sc.calls.push({
        kind,
        what: what(kind),
        t: 300 + Math.floor((width * (i + 0.15 + chance(o) * 0.7)) / lifts / 10) * 10,
        n: 1,
        for: { boats: 260, sub: 320 }[kind] || 360,
      });
    }
    /* the special task: in place of the other calls — it is enough for one shift */
    if (aim && special) {
      sc.limit = Math.max(sc.limit, 2100);
      sc.calls = aim.task.calls.map(c => ({
        ...c,
        kind: turn(c.kind),
        t: Math.round((sc.limit * c.at) / 10) * 10,
        what: what(turn(c.kind)),
        special: true,
      }));
      sc.special = { name: aim.task.name, says: aim.task.says };
      if (aim.task.night) sc.wx = { sea: 0, squalls: [], ...sc.wx, night: true };
    }
    /* (a small deck gets more notice) */
    if (W.notice) for (const c of sc.calls) if (c.kind !== 'alert5') c.for = Math.round((c.for * W.notice) / 10) * 10;
    sc.calls.sort((a, b) => a.t - b.t);
    /* (the last of them are to be down before it ends: nothing is called for in this time) */
    if (hard || special) sc.limit += 240;
    /* (the plain alert of the days without missions is one of these now) */
    if (sc.troubles) sc.troubles = sc.troubles.filter(x => x.kind !== 'alert');
    return sc;
  },

  /* A sandbox (js/sandbox.js). o: { wing: { type: how many }, night, rain: '' | 'rain' | 'snow' }. Everybody stands ready: on the places the
     ship has for its wing in port, then along the edge, the rest below */
  sandbox(seed, era, o) {
    const E = DECK.use(era),
      have = o.wing || SANDBOX.wing(E.id),
      list = [],
      put = [],
      foot = (type, at) => TYPES.foot(type, DECK.nodes[at].x, DECK.nodes[at].y, DECK.nodes[at].h, 0, 0),
      places = E.port.laid.concat(DECK.places.filter(P => P.kind === 'spot').map(P => P.id)).filter((p, i, all) => {
        const P = DECK.nodes[p];
        return (
          !!P &&
          all.indexOf(p) === i &&
          P.kind !== 'cat' &&
          P.kind !== 'bow' &&
          P.kind !== 'lift' &&
          P.kind !== 'trap' &&
          P.kind !== 'hold' &&
          !P.foul &&
          !DECK.onLA(foot(DECK.era.wing.plan, p))
        );
      });
    /* with all of that taken: in the pack, then on the tracks of the bow, one of them after another (the last stays open) */
    const kind = k => DECK.places.filter(P => P.kind === k),
      rest = kind('pack')
        .concat(kind('bow').sort((a, b) => DECK.bow.indexOf(a.track) - DECK.bow.indexOf(b.track)))
        .map(P => P.id);
    let below = 0;
    /* (the large ones and a helicopter find room first) */
    const W = DECK.era.wing,
      size = t => (t === W.eyes || t === W.heli ? 2 : TYPES[t].wide ? 1 : 0);
    for (const type of Object.keys(E.port.wing).sort((a, b) => size(b) - size(a))) {
      const [, base] = E.port.wing[type];
      for (let i = 0; i < (have[type] || 0) && list.length < SANDBOX.most(E.id); i++) {
        const d = {
            modex: base[0] + i,
            type,
            group: 'stay',
            load: TYPES[type].jet ? 'strike' : 'none',
            pilot: true,
          },
          room = (all, clear) =>
            all.find(p => !put.some(q => GEOM.touch(q, foot(type, p))) && (!clear || !DECK.onLA(foot(type, p)))),
          first = !(i && type === W.heli) && list.length - below < 15 ? room(places, true) : null,
          at = first || (below < E.hangar.bays ? null : room(places, true) || room(rest));
        if (at) {
          put.push(foot(type, at));
          d.at = at;
        } else if (below < E.hangar.bays) {
          d.below = true;
          below++;
        } else continue;
        list.push(d);
      }
    }
    const from = 40;
    return {
      era: E.id,
      seed: seed | 0,
      hard: 1,
      box: true,
      open: true,
      limit: 1e7,
      /* (an event there has to be, for the rules) */
      events: [{ open: 1e8, close: 1e8, end: 1e8, back: null, hold: true, over: true }],
      missions: [],
      calls: [],
      troubles: [],
      wind: { from, kt: 14, base: (from + 110) % 360, room: 3600 },
      wx: {
        night: !!o.night,
        sea: 0,
        squalls: o.rain ? [{ from: -100, to: 1e7 }] : [],
        snow: o.rain === 'snow',
        north: o.rain === 'snow',
      },
      aircraft: list,
    };
  },

  /* the beginning of a shift with no end (js/surge.js): a day of two launches on which nothing goes wrong by itself */
  surge(seed, era) {
    const sc = SCENARIO.tasks(SCENARIO.day(seed, 2, 0, era)),
      o = { rs: (seed | 0) * 4441 + 3 };
    sc.surge = true;
    sc.limit = 1e7;
    sc.calls = [];
    sc.troubles = [];
    sc.wx = { night: chance(o) < 0.25, sea: 0, squalls: [] };
    /* (somebody flies all the time: the ship may stay on its course for longer) */
    sc.wind.room = 2400;
    return sc;
  },

  /* `era`: whose deck it is (js/deck.js; none: today's ship) */
  day(seed, n, hard, era) {
    const D = DECK.use(era).days,
      W = D.wave,
      E = Math.max(1, Math.min(8, n | 0 || 2)),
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
    /* launch 1: on deck, fueled and armed */
    const deck = D.layouts[Math.floor(chance({ rs: (seed | 0) * 6151 + 17 }) * D.layouts.length)];
    for (const at of deck.launch) aircraft.push(add({ modex: pickFrom(launchNo), group: 'launch', at }, 1));
    /* not flying yet */
    const reserve = [];
    for (const at of deck.idle) aircraft.push({ modex: pickFrom(stayNo), group: 'stay', at, idle: true });
    for (const at of deck.reserve) {
      const d = { modex: pickFrom(stayNo), group: 'stay', at };
      aircraft.push(d);
      reserve.push(d);
    }
    /* below: those of launch 2 that do not come out of the air and a spare, without fuel or weapons, and whoever flies only
       on a long day */
    const idle = [];
    for (let i = 0; i < D.below; i++) {
      const d = {
        modex: pickFrom(belowNo),
        group: 'stay',
        below: true,
        spare: i === W - 3,
        fuel: i < W - 2 ? 2 : 0,
        arm: 0,
      };
      aircraft.push(i < W - 3 && E > 1 ? add(d, 2) : d);
      if (i > W - 3) idle.push(d);
    }
    /* the event before, coming back: three of them fly again in launch 2 */
    const before = [];
    for (let i = 0; i < W; i++) {
      const d = { modex: pickFrom(backNo), group: 'recover', eta: SCENARIO.FIRST + i * SCENARIO.GAP, fuel: fuel() };
      before.push(d);
      aircraft.push(d);
    }
    const again = before.slice(),
      listed = [pickFrom(again), pickFrom(again), pickFrom(again)];
    if (E > 1) for (const d of listed) add(d, 2);
    /* launch 3 and 4: all but two of those who flew two launches before, and two that have stood by */
    for (let ev = 3; ev <= E; ev++) {
      const pool = lists[ev - 3].slice();
      for (let k = 0; k < W - 2; k++) add(pickFrom(pool), ev);
      /* (on a very long day nobody stands by any more: all six fly again) */
      for (let k = 0; k < 2; k++) add((reserve.length ? reserve : idle).shift() || pickFrom(pool), ev);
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
      side = chance(o) < 0.5 ? -1 : 1,
      H = Math.max(0, Math.min(3, hard | 0));
    const sc = {
      era: DECK.era.id,
      seed: seed | 0,
      hard: H,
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
    return H ? SCENARIO.deal(sc, lists, before, H) : sc;
  },
};
