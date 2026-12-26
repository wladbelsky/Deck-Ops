'use strict';
/* The game's rules. Pure and deterministic: a state `S` (plain data), commands, and `tick` — no DOM, no clock, and
   chance only from the state's own stream (`chance(S)`). The board draws a state; the tests play one without a page.

   An aircraft: { id, modex, type, group: 'launch' | 'stay' | 'recover', state, at, x, y, h, spread, move, order,
   after, fuel, eta, … }. States:
     parked    at a place (`at`)
     moving    along `move` (js/route.js)
     hookup    on a catapult, being made ready → ready → stroke (down the track) → airborne
     inbound   in the air, due at the ramp at `eta` → final (the deck was clear when it mattered) → rollout (in the
               wires) → trapped (stopped on the landing area, folding its wings) → parked at 'T'
     diverted  sent ashore, out of fuel for another pass */
const SIM = (() => {
  const DT = 0.1;
  const K = {
    /* s on the catapult before it can go; s down the track; s before the catapult takes the next */
    HOOKUP: 20,
    STROKE: 2.5,
    RESET: 10,
    /* s before the ramp at which a landing is waved off if the deck is foul; s in the wires; s to fold and unhook */
    DECIDE: 10,
    ROLL: 3,
    FOLD: 6,
    /* fuel (thousands of pounds) a pass costs, the least to try one more with, burnt a second in the pattern */
    PASS: 0.8,
    BINGO: 2.0,
    BURN: 0.1 / 60,
    /* s round the pattern after a wave-off, s between two landings, the share of landings that miss the wires */
    AROUND: 100,
    GAP: 60,
    BOLTER: 0.08,
    /* s between two tries of an order that waits; the longest shift */
    RETRY: 0.5,
    /* a way may be this many times longer than over an empty deck, and this many seconds more */
    DETOUR: 1.25,
    SLACK: 15,
    LIMIT: 20 * 60,
  };
  const onDeck = ROUTE.onDeck;

  function put(a, place) {
    const P = DECK.nodes[place];
    a.at = place;
    a.x = P.x;
    a.y = P.y;
    a.h = P.h;
  }
  function say(S, text, tone) {
    S.log.push({ t: S.t, text, tone: tone || '' });
    if (S.log.length > 60) S.log.shift();
  }

  /* sc: { seed, launch: { open, close }, aircraft: [{ modex, group, at } | { modex, group: 'recover', eta, fuel }] } */
  function create(sc) {
    const S = {
      t: 0,
      rs: sc.seed | 0,
      seq: 1,
      ac: [],
      cat: { C1: 0, C2: 0 },
      plan: { open: sc.launch.open, close: sc.launch.close },
      log: [],
      score: { onTime: 0, late: 0, traps: 0, waveoffs: 0, bolters: 0, diverts: 0, missed: 0, points: 0, max: 0 },
      over: false,
    };
    sc.aircraft.forEach((d, i) => {
      const a = {
        id: i,
        modex: d.modex,
        type: d.type || 'fa18e',
        group: d.group,
        state: d.at ? 'parked' : 'inbound',
        at: null,
        x: 0,
        y: 0,
        h: 0,
        spread: 0,
        move: null,
        order: null,
        after: null,
        fuel: d.fuel || 0,
        eta: d.eta || 0,
        passes: 0,
        t0: 0,
        until: 0,
        lock: 0,
        bolted: 0,
        why: '',
      };
      if (d.at) put(a, d.at);
      S.ac.push(a);
    });
    S.score.max = 100 * S.ac.filter(a => a.group !== 'stay').length;
    return S;
  }

  /* can `me` be sent to a place: nobody stands there, nobody is on the way there, a catapult is not being reset */
  function free(S, place, me) {
    const P = DECK.nodes[place];
    if (!P || !P.place || P.kind === 'trap') return false;
    if (P.kind === 'cat' && S.cat[place] > S.t) return false;
    for (const a of S.ac) {
      if (a === me) continue;
      if (a.at === place || (a.move && a.move.to === place)) return false;
    }
    return true;
  }

  /* Who fouls the landing area: whoever stands on it now, and whoever's way leads over it before that way ends —
     an aircraft that has landed stands in the wires for a while, and a way planned before it came down knows
     nothing of it. */
  function fouling(S, me) {
    const by = [],
      p = {};
    for (const o of S.ac) {
      if (o === me || !onDeck(o)) continue;
      if (DECK.onLA(TYPES.foot(o.type, o.x, o.y, o.h, o.spread, 0))) {
        by.push(o);
        continue;
      }
      if (!o.move) continue;
      for (let k = 2; S.t + k <= o.move.t0 + o.move.total + 2; k += 2) {
        ROUTE.poseAt(o.move, S.t + k - o.move.t0, p);
        if (DECK.onLA(TYPES.foot(o.type, p.x, p.y, p.h, 0, 0))) {
          by.push(o);
          break;
        }
      }
    }
    return by;
  }

  /* what stands on a catapult's track before `a` (wings spread), now or in the next seconds */
  function trackFouled(S, a) {
    const cat = DECK.cats[a.at],
      p = {};
    for (let x = cat.x; x <= cat.end; x += 6) {
      const mine = TYPES.foot(a.type, x, cat.y, 0, 1);
      for (const o of S.ac) {
        if (o === a || !onDeck(o)) continue;
        if (GEOM.touch(mine, TYPES.foot(o.type, o.x, o.y, o.h, o.spread))) return o;
        if (!o.move) continue;
        for (let k = 1; k <= 4; k++) {
          ROUTE.poseAt(o.move, S.t + k - o.move.t0, p);
          if (GEOM.touch(mine, TYPES.foot(o.type, p.x, p.y, p.h, 0))) return o;
        }
      }
    }
    return null;
  }

  function begin(S, a, mv, goal) {
    mv.t0 = S.t;
    mv.to = goal;
    a.move = mv;
    a.state = 'moving';
    a.at = null;
    a.spread = 0;
    a.why = '';
    if (a.order && a.order.to === goal) a.order = null;
  }

  /* try to start what an aircraft was told to do; false: it waits (a.order.why says for what) */
  function attempt(S, a) {
    if (!a.order || (a.state !== 'parked' && a.state !== 'hookup' && a.state !== 'ready')) return false;
    const to = a.order.to,
      P = DECK.nodes[to],
      hold = P.kind === 'cat' ? DECK.cats[to].hold : null;
    let goal = null;
    if (free(S, to, a)) goal = to;
    else if (hold && a.at !== hold && free(S, hold, a)) goal = hold;
    if (!goal) {
      a.order.why = 'occupied';
      return false;
    }
    /* a way that is much longer than the straight one is not taken: it waits for the straight one to clear */
    const way = g => {
      const m = ROUTE.plan(S, a, g);
      return m && m.total <= K.DETOUR * ROUTE.ideal(S, a, g) + K.SLACK ? m : null;
    };
    let mv = way(goal);
    if (!mv && goal === to && hold && a.at !== hold && free(S, hold, a)) {
      goal = hold;
      mv = way(goal);
    }
    if (!mv) {
      a.order.why = 'blocked';
      return false;
    }
    begin(S, a, mv, goal);
    return true;
  }

  /* --- commands --- */
  function order(S, id, to) {
    const a = S.ac[id],
      P = DECK.nodes[to];
    if (!a || !P || !P.place || P.kind === 'trap') return { ok: false, why: 'no such place' };
    if (a.state === 'airborne' || a.state === 'diverted' || a.state === 'stroke') return { ok: false, why: 'gone' };
    if (!onDeck(a) || a.state === 'rollout' || a.state === 'trapped') {
      /* still in the air, or not yet unhooked: where it goes once it is down */
      a.after = to;
      return { ok: true, later: true };
    }
    if (a.at === to) {
      a.order = null;
      return { ok: true };
    }
    a.order = { to, n: S.seq++, why: '' };
    if (a.state !== 'moving') attempt(S, a);
    return { ok: true };
  }
  function cancel(S, id) {
    const a = S.ac[id];
    if (!a) return;
    a.order = null;
    a.after = null;
  }

  /* --- the air --- */
  function around(S, a) {
    a.passes++;
    a.fuel -= K.PASS;
    if (a.fuel < K.BINGO) {
      a.state = 'diverted';
      S.score.diverts++;
      say(S, `${a.modex} is out of fuel for another pass: diverted ashore`, 'bad');
      return;
    }
    let last = 0;
    for (const o of S.ac) if (o !== a && (o.state === 'inbound' || o.state === 'final')) last = Math.max(last, o.eta);
    a.eta = Math.max(S.t + K.AROUND, last + K.GAP);
    a.state = 'inbound';
  }
  function decide(S, a) {
    const by = fouling(S, a);
    if (by.length) {
      S.score.waveoffs++;
      say(S, `Foul deck: ${a.modex} waved off (${by.map(o => o.modex).join(', ')} on the landing area)`, 'bad');
      around(S, a);
      return;
    }
    a.state = 'final';
    a.lock = a.eta + K.ROLL + 1;
  }

  function advance(S, a) {
    switch (a.state) {
      case 'moving': {
        const tau = S.t - a.move.t0;
        if (tau < a.move.total) {
          ROUTE.poseAt(a.move, tau, a);
          break;
        }
        const to = a.move.to;
        a.move = null;
        put(a, to);
        if (DECK.nodes[to].kind === 'cat') {
          a.state = 'hookup';
          a.until = S.t + K.HOOKUP;
          a.spread = 1;
        } else a.state = 'parked';
        break;
      }
      case 'hookup':
        if (S.t >= a.until) a.state = 'ready';
        break;
      case 'ready': {
        if (a.order || a.group !== 'launch') break;
        if (S.t < S.plan.open) {
          a.why = 'waiting for the launch time';
          break;
        }
        const o = trackFouled(S, a);
        if (o) {
          a.why = `track fouled by ${o.modex}`;
          break;
        }
        a.why = '';
        a.state = 'stroke';
        a.t0 = S.t;
        if (S.t <= S.plan.close) S.score.onTime++;
        else S.score.late++;
        break;
      }
      case 'stroke': {
        const cat = DECK.cats[a.at],
          f = (S.t - a.t0) / K.STROKE;
        a.x = cat.x + (cat.end - cat.x) * Math.min(1, f) * Math.min(1, f);
        if (f >= 1) {
          S.cat[a.at] = S.t + K.RESET;
          say(S, `${a.modex} airborne off catapult ${cat.n}` + (a.t0 > S.plan.close ? ' (late)' : ''), 'ok');
          a.state = 'airborne';
          a.at = null;
        }
        break;
      }
      case 'inbound':
        a.fuel -= K.BURN * DT;
        if (S.t >= a.eta - K.DECIDE) decide(S, a);
        break;
      case 'final':
        a.fuel -= K.BURN * DT;
        if (S.t < a.eta) break;
        /* (once an aircraft at most: a diversion is never the dice's doing alone) */
        if (!a.bolted && chance(S) < K.BOLTER) {
          a.bolted = 1;
          S.score.bolters++;
          say(S, `${a.modex} missed the wires: bolter`, 'warn');
          around(S, a);
          break;
        }
        a.state = 'rollout';
        a.t0 = S.t;
        a.spread = 1;
        a.h = DECK.LA.h;
        a.x = DECK.LA.touch;
        a.y = DECK.LA.y(a.x);
        break;
      case 'rollout': {
        const f = Math.min(1, (S.t - a.t0) / K.ROLL),
          s = 1 - (1 - f) * (1 - f);
        a.x = DECK.LA.touch + (DECK.nodes.T.x - DECK.LA.touch) * s;
        a.y = DECK.LA.y(a.x);
        if (f >= 1) {
          put(a, 'T');
          a.state = 'trapped';
          a.until = S.t + K.FOLD;
          S.score.traps++;
          say(S, `${a.modex} trapped`, 'ok');
        }
        break;
      }
      case 'trapped':
        if (S.t < a.until) break;
        a.state = 'parked';
        a.spread = 0;
        if (a.after) {
          a.order = { to: a.after, n: S.seq++, why: '' };
          a.after = null;
        }
        break;
    }
  }

  function points(S) {
    const c = S.score;
    c.missed = S.over ? S.ac.filter(a => a.group === 'launch' && a.state !== 'airborne').length : 0;
    c.points = 100 * c.onTime + 50 * c.late + 100 * c.traps - 50 * c.waveoffs - 250 * c.diverts - 100 * c.missed;
    return c;
  }

  function finished(S) {
    if (S.t >= K.LIMIT) return true;
    for (const a of S.ac) {
      if (a.order) return false;
      if (a.group === 'recover' && !(a.state === 'diverted' || (a.state === 'parked' && a.at !== 'T'))) return false;
      if (a.state === 'moving' || a.state === 'hookup' || a.state === 'stroke') return false;
      if (a.state === 'ready' && a.group === 'launch') return false;
    }
    return true;
  }
  function end(S) {
    if (S.over) return;
    S.over = true;
    points(S);
    say(S, 'The shift is over');
  }

  function tick(S) {
    if (S.over) return;
    S.t = Math.round((S.t + DT) * 10) / 10;
    for (const a of S.ac) advance(S, a);
    if (Math.round(S.t * 10) % Math.round(K.RETRY * 10) === 0) {
      const waiting = S.ac.filter(a => a.order && a.state !== 'moving').sort((a, b) => a.order.n - b.order.n);
      for (const a of waiting) attempt(S, a);
    }
    points(S);
    if (finished(S)) end(S);
  }

  /* --- what the board asks --- */
  /* Where could `a` be sent: place id → { ok: a way is free now, later: it is not on deck yet, wait: the place is
     taken (a catapult: it will queue behind it) }. Places it cannot be sent to at all are left out. */
  function reach(S, id) {
    const a = S.ac[id],
      res = {};
    if (!a || a.state === 'airborne' || a.state === 'diverted' || a.state === 'stroke') return res;
    const later = !onDeck(a) || a.state === 'rollout' || a.state === 'trapped',
      seen = later || a.state === 'moving' ? null : ROUTE.search(S, a);
    for (const P of DECK.places) {
      if (P.kind === 'trap' || P.id === a.at) continue;
      const isFree = free(S, P.id, a);
      if (!isFree && P.kind !== 'cat') continue;
      if (!seen) res[P.id] = { ok: true, later: true };
      else res[P.id] = { ok: isFree && !!ROUTE.arrive(S, a, seen, P.id), wait: !isFree };
    }
    return res;
  }
  /* the way `a` would take to a place: { mv, ok, by: [aircraft in the way] } — the free way if there is one, else the
     way over an empty deck and who stands in it */
  function preview(S, id, to) {
    const a = S.ac[id];
    if (!a || !DECK.nodes[to]) return null;
    if (!onDeck(a) || a.state === 'rollout' || a.state === 'trapped' || a.state === 'moving') {
      const from =
          a.state === 'moving'
            ? { n: a.move.to, h: DECK.nodes[a.move.to].h, t: S.t }
            : { n: 'T', h: DECK.LA.h, t: S.t },
        mv = from.n === to ? null : ROUTE.plan(S, a, to, { free: true, from });
      return mv ? { mv, ok: true, by: [], later: true } : null;
    }
    if (a.at === to) return null;
    let mv = free(S, to, a) ? ROUTE.plan(S, a, to) : null;
    if (mv) return { mv, ok: true, by: [] };
    mv = ROUTE.plan(S, a, to, { free: true });
    return mv ? { mv, ok: false, by: ROUTE.blockers(S, a, mv) } : null;
  }

  return {
    DT,
    K,
    create,
    tick,
    order,
    cancel,
    end,
    free,
    reach,
    preview,
    onDeck,
    /* who fouls the landing area for a landing that would be decided now */
    foul: S => fouling(S, null),
    /* the next aircraft due at the ramp, or null */
    next(S) {
      let n = null;
      for (const a of S.ac) if ((a.state === 'inbound' || a.state === 'final') && (!n || a.eta < n.eta)) n = a;
      return n;
    },
  };
})();
