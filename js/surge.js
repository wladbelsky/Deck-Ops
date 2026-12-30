'use strict';
/* Surge (stage 13.3): a shift with no end. Launch after launch, each a little sooner after the last, more and more going wrong, until
   three aircraft have missed their launch or the ship is wrecked; what counts is how many were launched. **Pure.**
   `SCENARIO.surge` deals the beginning (two launches), `S.surge` = { rs, hull, wave } and `step(S)`, twice a second out of js/sim.js,
   do the rest: the next launches are made as the shift goes (`wave`), who was lost is replaced from shore, `over(S)` → why it is over,
   or ''. `missed(S)`: how many so far (an urgent mission nobody flew does harm enough by itself). */
const SURGE = (() => {
  /* s between two launches: from the third one on, less by so much each time, never less than that; how long the window is,
     of that time, and at most */
  const PACE = { first: 750, less: 25, least: 420, part: 0.6, most: 330, grace: 90 },
    MOST = 3,
    /* what the ship suffers, of 100 */
    HARM = { hits: 14, fires: 8, crunches: 6 },
    /* s until somebody comes from shore in place of one that is gone */
    AGAIN = 240,
    /* what a launch is made of, from the first ones on (support before what it supports) */
    WAYS = [
      ['patrol 2, strike 3', 'recon 1, strike 3, patrol 1'],
      ['escort 1, strike 3 cap, patrol 1', 'patrol 2, strike 3', 'recon 1, sead 1, strike 3 sam'],
      ['sead 1, strike 3 sam, patrol 1', 'escort 1, antiship 3 cap, patrol 1', 'recon 1, sead 1, strike 3 sam'],
      ['sead 1, escort 1, strike 3 sam cap', 'sead 2, antiship 3 sam', 'escort 2, antiship 3 cap'],
    ];
  const plain = S => S.events.filter(e => !e.alert && !e.hold),
    gap = n => Math.max(PACE.least, PACE.first - PACE.less * (n - 3)),
    level = n => Math.min(3, Math.floor((n - 1) / 2)),
    missed = S => plain(S).reduce((k, e) => k + e.score.missed, 0),
    launched = S => S.score.onTime + S.score.late,
    hull = S => Math.max(0, 100 - Object.keys(HARM).reduce((k, w) => k + HARM[w] * (S.score[w] || 0), 0));
  const over = S => (hull(S) <= 0 ? 'hull' : missed(S) >= MOST ? 'missed' : '');

  /* when an aircraft could be ready for another launch: s of the shift's clock (a guess that is a little generous) */
  function ready(S, a) {
    const last = Math.max(0, ...(a.plan || []), a.event || 0),
      ev = last && S.events[last - 1];
    if (ev && (!SIM.flown(a) || a.event !== last || SIM.away(S, a)))
      return (ev.back === null ? ev.close + 400 : ev.back) + 180 + SIM.K.TURN2;
    if (['inbound', 'final'].includes(a.state)) return a.eta + SIM.K.TURN2;
    return S.t + (a.down ? (a.down.kind === 'major' ? 420 : 180) : 0) + (SIM.fit(a) ? 0 : 200);
  }
  /* the next launch: two are always seen ahead */
  function wave(S) {
    const E = plain(S),
      last = E[E.length - 1],
      k = E.length + 1,
      cycle = gap(k),
      open = last.open + cycle,
      close = open + Math.min(PACE.most, Math.round(cycle * PACE.part));
    S.surge.wave = k;
    if (last.back === null) last.back = close + 60;
    make(S, S.surge, { k, open, close, level: level(k) });
    trouble(S, S.surge, { k, open, cycle });
  }
  /* a launch, with its missions and who flies them. U: the stream of chance; k: its number; level: 0 … 3 */
  function make(S, U, { k, open, close, level: grade }) {
    const n = S.events.length + 1,
      r = m => Math.floor(chance(U) * m),
      ev = {
        n,
        open,
        close,
        end: close + PACE.grace,
        /* (the next one says when: it comes home after that; nobody follows in a sandbox) */
        back: S.box ? close + 420 : null,
        tanker: null,
        give: 0,
        called: false,
        alert: false,
        score: { onTime: 0, late: 0, missed: 0 },
        /* (which launch it is for the player: urgent ones have numbers in between) */
        no: k,
      };
    S.events.push(ev);
    /* who can be ready for it, the best for each mission first */
    const pool = S.ac.filter(a => !a.helo && !SIM.heli(a) && !['lost', 'diverted'].includes(a.state) && !a.spare);
    const take = kind => {
      const cost = a =>
          Math.max(0, ready(S, a) - open - 60) * 1.5 + (1 - MISSION.suits(kind, a.type)) * 400 + (a.arm < 1 ? 20 : 0),
        a = pool.filter(a => MISSION.suits(kind, a.type) > 0).sort((x, y) => cost(x) - cost(y) || x.id - y.id)[0];
      if (!a || cost(a) > 900) return null;
      pool.splice(pool.indexOf(a), 1);
      return a;
    };
    const fly = (kind, need, more) => {
      const all = [];
      for (let i = 0; i < need; i++) {
        const a = take(kind);
        if (a) all.push(a);
      }
      if (!all.length) return null;
      const m = MISSION.add(S, {
        kind,
        ev: n,
        need: all.length,
        ac: all.map(a => a.id),
        what: OPERATION.target(kind, U),
        ...more,
      });
      for (const a of all) {
        MISSION.book(S, a, m);
        (a.sorties = a.sorties || {})[n] = {
          fuel: Math.round((3.7 + chance(U) * 1.4) * 10) / 10,
          gripe: null,
        };
      }
      S.score.max += 200 * all.length;
      return all;
    };
    /* the radar aircraft every other time, and a tanker: its own where the ship has one */
    const W = DECK.era.wing;
    if (k % 2 && W.eyes) fly('aew', 1);
    const tk = fly('tanker', 1);
    if (tk) {
      ev.tanker = tk[0].id;
      ev.give = TYPES[tk[0].type].give || SIM.K.GIVE;
    }
    const ways = WAYS[grade],
      way = ways[r(ways.length)].split(', ').map(x => x.split(' ')),
      all = [];
    let with_ = null;
    /* (the target first, so that its support knows what it goes with) */
    for (const [kind, need, ...over] of way
      .slice()
      .sort((a, b) => ['sead', 'escort'].includes(a[0]) - ['sead', 'escort'].includes(b[0]))) {
      const back = ['sead', 'escort'].includes(kind),
        got = fly(kind, Math.min(Number(need), DECK.era.days.wave - 1), {
          with: back && with_ ? with_ : 0,
          sam: over.includes('sam'),
          cap: over.includes('cap'),
        });
      if (!got) continue;
      if (['strike', 'antiship'].includes(kind)) with_ = S.missions.list[S.missions.list.length - 1].id;
      all.push(...got);
    }
    /* what they bring back with them, and what goes wrong meanwhile */
    const hit = f => all[r(all.length)] && f(all[r(all.length)].sorties[n]);
    if (all.length) {
      hit(s => (s.gripe = { kind: 'minor', what: SCENARIO.MINOR[r(SCENARIO.MINOR.length)] }));
      if (chance(U) < 0.25 + 0.1 * grade)
        hit(s => (s.gripe = { kind: 'major', what: SCENARIO.MAJOR[r(SCENARIO.MAJOR.length)] }));
      if (chance(U) < 0.12 * grade) hit(s => (s.tire = true));
      if (chance(U) < 0.15 * grade) hit(s => (s.hung = 1));
    }
  }
  /* … and what goes wrong about that time */
  function trouble(S, U, { k, open, cycle }) {
    const r = m => Math.floor(chance(U) * m),
      n = S.events.length,
      W = DECK.era.wing;
    const cats = Object.keys(DECK.cats),
      lifts = Object.keys(DECK.lifts),
      woes = ['cat', 'lift', 'dud', 'fire', 'mob'];
    for (let i = 0, m = level(k) - (chance(U) < 0.5 ? 1 : 0); i < m; i++) {
      const kind = woes.splice(r(level(k) > 1 ? woes.length : Math.min(3, woes.length)), 1)[0],
        T = { kind, t: open - 60 + r(Math.floor(cycle / 10)) * 10, done: false };
      if (kind === 'cat') Object.assign(T, { cat: cats[r(cats.length)], for: 120 + r(4) * 30 });
      else if (kind === 'lift') Object.assign(T, { lift: lifts[r(lifts.length)], for: 150 + r(4) * 30 });
      else if (kind === 'dud') Object.assign(T, { t: 0, event: n, nth: 1 + r(3) });
      else if (kind === 'mob') T.for = 60;
      S.troubles.push(T);
    }
    S.troubles = S.troubles.filter(T => !T.done || T.kind === 'helo');
    /* the calls: a threat, or help for those on the ground; the helicopters' turn now and then */
    const call = (kind, t, for_, m) =>
      S.missions.calls.push({
        kind,
        t,
        n: m || 1,
        for: Math.round((for_ * (W.notice || 1)) / 10) * 10,
        what: OPERATION.target(kind, U),
        done: false,
      });
    if (k > 3)
      call(
        W.also && k % 3 === 0 ? W.also : k % 2 ? 'cas' : 'intercept',
        open + r(Math.floor(cycle / 10)) * 10,
        k % 2 ? 420 : 260,
        1
      );
    if (k > 7) call('intercept', open + r(Math.floor(cycle / 10)) * 10, 250, 1 + r(2));
    if (k % 3 === 1) call((W.turns && W.turns.medevac) || 'medevac', open + 60 + r(12) * 10, 360);
    if (k > 3 && S.wx && chance(U) < 0.2) {
      const from = open + r(20) * 10;
      S.wx.squalls.push({ from, to: from + 180 + r(4) * 30 });
    }
  }
  function step(S) {
    const U = S.surge;
    if (!U || S.over) return;
    while (plain(S).filter(e => e.open > S.t).length < 2) wave(S);
    /* (the list shows what is still to be flown) */
    for (const e of S.events) if (!e.over && S.t > e.end + 30) e.over = true;
    for (const a of S.ac) {
      if (a.helo || (a.state !== 'lost' && a.state !== 'diverted')) continue;
      if (U.gone[a.id] === undefined) U.gone[a.id] = S.t;
      else if (S.t > U.gone[a.id] + AGAIN) {
        delete U.gone[a.id];
        SIM.arrive(S, a);
      }
    }
    U.hull = hull(S);
    U.why = over(S);
    if (U.why) SIM.end(S);
  }
  const begin = seed => ({ rs: (seed | 0) * 6007 + 71, wave: 2, hull: 100, gone: {}, why: '' });
  return { MOST, PACE, begin, make, step, missed, launched, hull, over, gap };
})();
