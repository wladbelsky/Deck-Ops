'use strict';
/* The sandbox (stage 13.4): a shift with no plan, no points and no end. Whoever is put on a catapult is launched and comes home after a
   while; incidents, threats and planned launches come at a button. **Pure**: `SCENARIO.sandbox(seed, era, o)` deals it, `S.box` says
   that it is one (`{ rs }`), `step(S)` twice a second (out of js/sim.js) lists everybody for the free flights, `ACTS` are the buttons:
   `can(S, id, sel)` → '' or why not, `act(S, id, sel)` → what happened, in words. sel: the selected aircraft or null.
   A free flight is an event that is always open (`ev.box`): an aircraft that has flown one gets on the next. */
const SANDBOX = (() => {
  /* s an aircraft stays in the air */
  const STAY = 600,
    /* so many aircraft find room on a ship */
    most = era => DECK.ship(era).hangar.bays + 14;
  /* whom it begins with: the ship's own wing, and fewer of those there are most of where it would not leave the tracks and the landing
     area free */
  function wing(era) {
    const E = DECK.ship(era),
      out = Object.fromEntries(Object.entries(E.port.wing).map(([t, w]) => [t, w[0]])),
      n = () => Object.values(out).reduce((a, b) => a + b, 0);
    while (n() > E.hangar.bays + (E.handler.tight ? 6 : 11)) {
      const t = Object.keys(out).sort((a, b) => out[b] - out[a])[0];
      out[t]--;
    }
    return out;
  }
  const r = (S, n) => Math.floor(chance(S.box) * n),
    any = (S, list) => list[r(S, list.length)],
    grounded = a => ['parked', 'hookup', 'ready'].includes(a.state) && !a.helo;
  function free(S, n) {
    let ev = S.events.find(e => e.box === n);
    if (!ev) {
      ev = {
        n: S.events.length + 1,
        box: n,
        open: 0,
        close: Infinity,
        end: Infinity,
        back: 0,
        tanker: null,
        give: 0,
        called: true,
        score: { onTime: 0, late: 0, missed: 0 },
      };
      S.events.push(ev);
    }
    return ev;
  }
  function step(S) {
    for (const a of S.ac) {
      if (a.helo || ['airborne', 'stroke', 'spool', 'inbound', 'hover', 'final', 'rollout'].includes(a.state)) continue;
      if (a.state === 'lost' || a.state === 'diverted') {
        /* (nobody is gone for good here) */
        a.gone = a.gone || S.t;
        if (S.t > a.gone + 120) {
          a.gone = 0;
          SIM.arrive(S, a);
        }
        continue;
      }
      /* (a helicopter would be off at once: it wants to be told) */
      if ((a.event && !SIM.flown(a)) || (SIM.heli(a) && !a.fly)) continue;
      a.fly = false;
      a.round = (a.round || 0) + 1;
      const ev = free(S, a.round);
      Object.assign(a, { event: ev.n, plan: [ev.n], home: 0, spare: false });
    }
    for (const e of S.events) if (!e.box && S.t > e.end + 30) e.over = true;
  }
  /* the selected aircraft where it will do, else any that does */
  const onDeck = f => (S, a) => {
      const fits = o => o.at && grounded(o) && !o.burn && f(o);
      return a && fits(a) ? a : any(S, S.ac.filter(fits));
    },
    inAir = (S, a) => {
      const fits = o => SIM.away(S, o) && !SIM.heli(o);
      return a && fits(a) ? a : any(S, S.ac.filter(fits));
    },
    some = (find, why) => (S, a) => {
      /* (asked only: the stream of chance stays where it was) */
      const was = S.box.rs,
        ok = !!find(S, a);
      S.box.rs = was;
      return ok ? '' : why;
    },
    whole = onDeck(a => !a.down),
    light = onDeck(a => !a.down || a.down.kind !== 'major'),
    /* (who flies a planned launch or an urgent mission comes back with it) */
    up = S => S.ac.filter(a => SIM.away(S, a) && S.events[a.rec - 1].box && !(a.home && a.home <= S.t + SIM.K.CALL)),
    works = (S, id) => !(S.catDown[id] > S.t);
  const ACTS = {
    plan: {
      name: 'New launch',
      icon: 'clock',
      act(S) {
        const k = S.events.filter(e => e.no).length + 1,
          open = S.t + 240;
        SURGE.make(S, S.box, { k, open, close: open + 330, level: Math.min(3, Math.floor(k / 2)) });
        return `Launch ${k} opens in 4:00`;
      },
    },
    home: {
      name: 'Call home',
      icon: 'down',
      can: S => (up(S).length ? '' : 'no aircraft to call home'),
      act(S) {
        const all = up(S);
        for (const a of all) a.home = S.t + SIM.K.CALL;
        return `${all.length} aircraft called home`;
      },
    },
    fly: {
      name: 'Take off',
      icon: 'helo',
      can: (S, a) => (a && SIM.heli(a) && a.state === 'parked' && a.at && !a.down ? '' : 'select a helicopter on deck'),
      act(S, a) {
        a.fly = true;
        if (!SIM.pad(S, a, a.at)) return `${a.modex} needs more room for its rotor`;
        return SIM.fit(a) ? `${a.modex} is starting its engines` : `${a.modex} takes off once it is refueled`;
      },
    },
    serve: {
      name: 'Refuel all',
      icon: 'fuel',
      act(S) {
        for (const a of S.ac)
          if (!a.helo && (SIM.onDeck(a) || a.state === 'hangar')) Object.assign(a, { fuel: SIM.K.TANK, arm: 1 });
        return 'All aircraft aboard are fueled and armed';
      },
    },
    clear: {
      name: 'End incidents',
      icon: 'check',
      act(S) {
        for (const a of S.ac) if (a.down || a.hung || a.dead) Object.assign(a, { down: null, hung: 0, dead: false });
        if (S.fire) SIM.douse(S);
        for (const id in S.catDown) S.catDown[id] = S.t;
        for (const id in S.lift) if (S.lift[id].down) S.lift[id].down = S.t;
        if (S.mob) S.mob = S.t;
        S.raid = null;
        if (S.wx) S.wx.squalls = S.wx.squalls.filter(q => q.to < S.t);
        return 'Incidents on board are over';
      },
    },
    call: {
      name: 'Urgent call',
      icon: 'star',
      act(S) {
        const W = DECK.era.wing,
          kind = any(S, ['intercept', 'cas', W.also || 'boats', (W.turns && W.turns.medevac) || 'medevac']),
          m = MISSION.call(S, { kind, n: 1, for: 300, what: OPERATION.target(kind, S.box) });
        return m ? `Urgent mission: ${MISSION.name(m)}` : 'Nobody can fly it now';
      },
    },
    raid: {
      name: 'Attack',
      icon: 'raid',
      can: S => (S.raid ? 'an attack is under way' : ''),
      act(S) {
        MISSION.raid(S, S.t + 40, 3 + r(S, 3));
        return 'Missiles inbound';
      },
    },
    fire: {
      name: 'Fire',
      icon: 'fire',
      can: (S, a) => (S.fire ? 'there is a fire already' : some(whole, 'no undamaged aircraft on deck')(S, a)),
      act: (S, a) => (SIM.burn(S, whole(S, a).id), ''),
    },
    damage: {
      name: 'Damage',
      icon: 'fix',
      can: some(light, 'no aircraft to damage on deck'),
      /* (one that has a small fault already gets a large one) */
      act(S, sel) {
        const a = light(S, sel),
          major = !!a.down || r(S, 2) === 1;
        a.down = {
          kind: major ? 'major' : 'minor',
          left: SIM.K.FIX[major ? 'major' : 'minor'],
          what: any(S, major ? SCENARIO.MAJOR : SCENARIO.MINOR),
        };
        return `${a.modex} needs repair ${major ? 'in the hangar' : 'on deck'}: ${a.down.what}`;
      },
    },
    hung: {
      name: 'Hung weapon',
      icon: 'arm',
      can: some(inAir, 'no jet is out on a flight'),
      act: (S, a) => `${bring(inAir(S, a), 'hung').modex} returns with a hung weapon`,
    },
    tire: {
      name: 'Burst tire',
      icon: 'tire',
      can: some(inAir, 'no jet is out on a flight'),
      act: (S, a) => `${bring(inAir(S, a), 'tire').modex} will burst a tire on landing`,
    },
    low: {
      name: 'Low fuel',
      icon: 'warn',
      can: some(inAir, 'no jet is out on a flight'),
      act: (S, a) => (S.troubles.push({ kind: 'fuel', t: S.t, ac: inAir(S, a).id, done: false }), ''),
    },
    cat: {
      name: 'Catapult out',
      icon: 'cat',
      can: S => (Object.keys(DECK.cats).some(id => works(S, id)) ? '' : 'no catapult is working'),
      act(S) {
        const cat = any(
          S,
          Object.keys(DECK.cats).filter(id => works(S, id))
        );
        S.troubles.push({ kind: 'cat', t: S.t, cat, for: 180, done: false });
        return '';
      },
    },
    lift: {
      name: 'Elevator out',
      icon: 'lift',
      can: S => (Object.values(S.lift).some(L => !L.down) ? '' : 'no elevator is working'),
      act(S) {
        const lift = any(
          S,
          Object.keys(S.lift).filter(id => !S.lift[id].down)
        );
        S.troubles.push({ kind: 'lift', t: S.t, lift, for: 180, done: false });
        return '';
      },
    },
    mob: {
      name: 'Overboard',
      icon: 'man',
      can: S => (S.mob ? 'a search is under way' : ''),
      act: S => (S.troubles.push({ kind: 'mob', t: S.t, for: 90, done: false }), ''),
    },
    rain: {
      name: 'Squall',
      icon: 'rain',
      can: S => (S.wx.squalls.some(q => S.t < q.to) ? 'a squall is here already' : ''),
      act: S => (S.wx.squalls.push({ from: S.t + 20, to: S.t + 260 }), 'A squall is coming'),
    },
  };
  /* what it brings back from this flight */
  function bring(a, what) {
    const s = ((a.sorties = a.sorties || {})[a.rec] = a.sorties[a.rec] || { fuel: 4.5, gripe: null });
    s[what] = what === 'hung' ? 1 : true;
    return a;
  }
  const one = (S, sel) => (sel === null || sel === undefined ? null : S.ac[sel]);
  function can(S, id, sel) {
    const A = ACTS[id];
    return A && A.can ? A.can(S, one(S, sel)) : '';
  }
  function act(S, id, sel) {
    if (!S.box || !ACTS[id]) return '';
    const why = can(S, id, sel);
    if (why) return why[0].toUpperCase() + why.slice(1);
    const text = ACTS[id].act(S, one(S, sel));
    S.troubles = S.troubles.filter(T => !T.done);
    step(S);
    return text;
  }
  return { STAY, most, wing, ACTS, begin: seed => ({ rs: (seed | 0) * 8111 + 29 }), step, can, act };
})();
