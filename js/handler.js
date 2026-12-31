'use strict';
/* The handler that plays by itself: a careful deck handler, called every half second of the game. The tests play
   whole shifts with it, the page lets it play ("Watch") and asks it what it would do now (hints), and
   tools/balance.js plays thousands of days with it to see how hard they are.
   It gives an order only when the order begins at once and its way meets nothing that is under way (SIM.check), so
   it never needs to hold anybody and never leaves an order waiting.
    - whoever is not flying and stands on the landing area goes to a place at the edge, off it;
    - an aircraft listed for the launch the deck works for, once it is fueled and armed, goes to a catapult: out of
      the pack to a waist one while no landing is near, else to a bow one;
    - the spare goes to a catapult only while a listed aircraft is down for the hangar, and off it again otherwise;
    - aircraft listed for a later launch are brought up from the hangar to a place where the crews work;
    - a returning aircraft, once it has stopped: below if it is not flying again or needs the hangar, else to a
      place by the bow to be fueled and armed (in the first shift, where nothing flies twice: as far up the bow as
      it gets).
   What goes wrong (stage 5): one that will not start is towed off its catapult to the edge; a catapult that is down
   and an elevator out of order are left alone; one with a weapon that did not release goes to the edge and stays
   there; the helicopter's place is kept clear; whoever stands by a fire is taken away; an alert launch goes first;
   the stack waits for one that stands in the wires with a burst tire. */
const HANDLER = (() => {
  /* The transit home: nothing flies, everybody comes aboard a minute apart and has to be put away — the bow's port
     track from its end, then the hangar, the edge, and what is left when the last one is down: the landing area. One
     fighter goes to the starboard catapult, whose track stays free. */
  function pack(S, log) {
    const L = DECK.era.handler,
      /* the catapult the fighter on guard stands on */
      G = DECK.bow[0],
      go = (a, to) => {
        const c = SIM.check(S, a.id, to);
        if (!c.ok || !c.safe || (to !== 'HANGAR' && c.to !== to && a.state !== 'hangar')) return false;
        SIM.order(S, a.id, to);
        if (log) log.push({ kind: 'order', id: a.id, to });
        return true;
      },
      into = v => {
        if (S.ship && S.ship.fox !== v && SIM.steer(S, v).ok && log) log.push({ kind: 'steer', into: v });
      },
      air = S.ac.filter(a => ['inbound', 'final', 'hover'].includes(a.state)),
      next = SIM.next(S),
      near = next ? next.eta - S.t : Infinity,
      idle = a => a.state === 'parked' && a.at && !a.order && !a.below,
      kind = a => DECK.nodes[a.at].kind;
    into(air.length > 0);
    for (const a of S.ac) {
      if (!idle(a)) continue;
      const hurt = a.down && a.down.kind === 'major',
        lift = kind(a) === 'lift';
      if (a.at === 'T' || (air.length && DECK.nodes[a.at].foul) || lift) {
        if (hurt && go(a, 'HANGAR')) continue;
        if (a.hung > 0) {
          if (L.hung.some(p => go(a, p))) continue;
        }
        /* (a wide one does not go on the bow's track, nor between two others) */
        const list = (TYPES[a.type].wide ? L.wide : L.away).filter(p => !(air.length && DECK.nodes[p].foul));
        /* (every third goes below: the bow is reached along the landing area's edge) */
        const deep = S.ac.filter(o => o.state === 'hangar').length < S.bays && a.id % 3 === 0 && !TYPES[a.type].wide;
        if (deep && go(a, 'HANGAR')) continue;
        if (list.some(p => go(a, p)) || go(a, 'HANGAR')) continue;
        if (!air.length || near > 100 || a.at === 'T')
          L.late.some(p => !(air.length && DECK.nodes[p].foul) && go(a, p));
      }
    }
    if (air.length) return;
    /* the fighter on guard: whoever is nearest to the catapult */
    const on = S.ac.some(a => a.at === G || (a.move && a.move.to === G) || (a.order && a.order.to === G));
    if (!on) {
      const c = DECK.nodes[G];
      for (const a of S.ac
        .filter(a => idle(a) && TYPES[a.type].jet && !a.down && !a.hung)
        .sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y)))
        if (go(a, G)) break;
    }
  }

  /* the way home with the crews' initiative on: only the bridge does its job — into the wind while somebody is to land —, as
     putting the deck in order is what that shift is about (the user: the ship did not turn by itself there) */
  function homeward(S, only) {
    const sh = S.ship,
      want = S.ac.some(a => a.state === 'inbound' || a.state === 'final');
    if (!sh || !only.bridge) return;
    if (want === sh.fox) sh.mine = false;
    else if (!sh.mine) SIM.steer(S, want);
  }
  /* The job 'hold' (the user, 2026-12-29): whoever stands behind a catapult and could fly goes onto it once it is free, also one that the
     player has put there. A later launch lets the one the deck works for go first */
  function moveUp(S, keep) {
    const n = (S.plan || S.events[0]).n,
      now = S.ac.some(o => o.event === n && SIM.onDeck(o) && !SIM.flown(o) && o.state !== 'ready');
    for (const id in DECK.cats) {
      const c = DECK.cats[id];
      if (!c.hold || S.catDown[id] > S.t || S.ac.some(o => o.at === id || (o.move && o.move.to === id))) continue;
      const a = S.ac.find(o => o.at === c.hold && o.state === 'parked' && !o.order && !o.move),
        ev = a && a.event && S.events[a.event - 1];
      if (!ev || a.helo || a.burn || a.down || a.hung > 0 || !a.pilot || !SIM.fit(a) || SIM.flown(a)) continue;
      if ((keep && keep.includes(a.id)) || (ev.n > n && !ev.alert && now)) continue;
      const r = SIM.check(S, a.id, id);
      if (r.ok && r.safe) SIM.order(S, a.id, id);
    }
  }
  /* `only`: { [job]: true } — the crews' own initiative (`help`): just these jobs are done, and not with an aircraft the
     player has sent somewhere — but once it is parked and ready, the catapult crews take it all the same —, nor with one
     that is selected (`keep`: its id), nor against the player's own word to the bridge. The jobs: 'strike' (below, or off the landing area, with whoever flies no more),
     'park' (who has landed and flies again goes where it is served), 'bring' (up from the hangar), 'launch' (to the
     catapults), 'bridge' (into the wind and off it) */
  function think(S, log, only, keep) {
    if (S.transit) return only ? homeward(S, only) : pack(S, log);
    let job = 'launch';
    /* the ship's own lists of places (js/ship-now.js says what each is); its catapults: on the bow, on the waist, all; of the
       bow ones, whichever is not `c` */
    const {
        bow: BOW,
        side: SIDE,
        up: UP,
        pads: PADS,
        again: AGAIN,
        idle: IDLE,
        lifts: LIFTS,
        tight: TIGHT,
        wide: WIDE,
      } = DECK.era.handler,
      CB = DECK.bow,
      CW = DECK.waist,
      CATS = CB.concat(CW),
      other = c => CB.find(x => x !== c) || c;
    const cycle = S.events.length > 1,
      promised = new Set();
    for (const a of S.ac) {
      if (a.order) promised.add(a.order.to);
      if (a.after) promised.add(a.after);
      if (a.move) promised.add(a.move.to);
      if (a.at) promised.add(a.at);
    }
    /* places nobody is sent to: the helicopter's, from the moment the deck is told; an elevator out of order;
       whatever is near a fire */
    const H = S.helo && S.helo.told && S.helo.state !== 'gone' ? S.helo : null,
      F = S.fire ? S.ac[S.fire.ac] : null,
      hot = p => !!F && Math.hypot(DECK.nodes[p].x - F.x, DECK.nodes[p].y - F.y) <= SIM.K.NEAR + 2,
      dead = c => (S.catDown[c] || 0) > S.t + 15;
    if (H) promised.add(H.place);
    for (const id in S.lift) if (S.lift[id].down) promised.add(id);
    /* the stack is told to wait */
    const wait = () => {
      if (only && (!only.bridge || S.marshal)) return false;
      const r = SIM.delta(S);
      if (r.ok && log) log.push({ kind: 'delta' });
      return r.ok;
    };
    /* give an order if it begins now and is safe → where it goes first, or null */
    const go = (a, to) => {
      if (only) {
        if (!only[job] || (keep && keep.includes(a.id))) return null;
        const kind = to === 'HANGAR' ? '' : DECK.nodes[to].kind,
          up = job === 'launch' && /cat|hold/.test(kind) && a.state === 'parked' && !!a.event && SIM.fit(a);
        if (a.mine && !up) return null;
      }
      /* (a large one has no room on the bow beside a turning rotor) */
      if (TIGHT && H && TYPES[a.type].wide && to !== 'HANGAR' && DECK.nodes[to].kind === 'bow') return null;
      /* (… and at some places at the edge its nose is on the landing area) */
      if (TIGHT && TYPES[a.type].wide && to !== 'HANGAR') {
        const P = DECK.nodes[to];
        if (P.kind === 'spot' && !P.foul && DECK.onLA(TYPES.foot(a.type, P.x, P.y, P.h, 0))) return null;
      }
      const c = SIM.check(S, a.id, to);
      if (!c.ok || !c.safe) return null;
      SIM.order(S, a.id, to === 'HANGAR' ? to : c.to);
      if (only) a.mine = false;
      if (log) log.push({ kind: 'order', id: a.id, to: to === 'HANGAR' ? to : c.to });
      promised.add(c.to);
      return c.to;
    };
    /* (a place on a catapult's track is not taken while somebody is on that catapult, or bound for it or for the
       place behind it: nothing launches past an aircraft parked ahead) */
    const shut = p => {
      const P = DECK.nodes[p];
      if (!P || P.kind !== 'bow') return false;
      const cat = P.track;
      return promised.has(cat) || promised.has(DECK.cats[cat].hold);
    };
    /* Does the way to a place keep off the landing area from end to end? On a small ship (`tight`: its places aft are reached
       only across it) one that is off it well before the next landing will do */
    const pose = {};
    const clear = (a, to) => {
      const c = SIM.check(S, a.id, to);
      if (!c.ok || !c.safe) return false;
      const mv = ROUTE.plan(S, a, c.to);
      if (!mv) return false;
      const free = TIGHT && next ? next.eta - SIM.K.DECIDE - 6 - mv.t0 : 0;
      for (let t = Math.max(0, free); t <= mv.total; t += 1) {
        ROUTE.poseAt(mv, t, pose);
        if (DECK.onLA(TYPES.foot(a.type, pose.x, pose.y, pose.h, 0))) return false;
      }
      return true;
    };
    /* the same, but never across the landing area with a landing near */
    const firstSafe = (a, list) =>
      list.some(p => !promised.has(p) && !shut(p) && !hot(p) && (quiet || clear(a, p)) && go(a, p));
    const firstOf = (a, list) => list.some(p => !promised.has(p) && !shut(p) && !hot(p) && go(a, p));
    const idle = a => a.state === 'parked' && !a.order && !a.below;
    /* a listed aircraft that will not make it: down for the hangar, or still not fit a minute into its window */
    const flown = SIM.flown,
      heli = SIM.heli,
      needSpare = S.ac.some(
        a =>
          a.event &&
          !heli(a) &&
          !flown(a) &&
          ((a.down && a.down.kind === 'major') ||
            (a.event === S.plan.n && S.t > S.plan.open + 60 && !SIM.fit(a) && a.state !== 'ready'))
      );
    const flies = a => a.event || a.spare;
    const alert = a => !!a.event && !!S.events[a.event - 1].alert,
      /* on alert: it stands on a bow catapult and waits to be called */
      held = a => !!a.event && !!S.events[a.event - 1].hold,
      /* support goes before what it supports */
      rank = a => {
        const m = MISSION.of(S, a);
        return m ? MISSION.KINDS[m.kind].first : 9;
      },
      byRank = S.missions ? S.ac.slice().sort((a, b) => rank(a) - rank(b) || a.id - b.id) : S.ac;
    /* it is to go now: listed for the launch the deck works for, for an alert, or for a launch whose window has
       opened and that it can still make late (it would not start, and has been mended) */
    const due = a =>
      a.event && !heli(a) && !flown(a) && (a.event === S.plan.n || alert(a) || S.t > S.events[a.event - 1].open);
    /* (a small deck has no room for the large tanker until its launch is the next one) */
    const later = a => TIGHT && !!TYPES[a.type].give && !!a.event && a.event > S.plan.n;
    /* not wanted on deck: it does not fly again, or it needs the hangar */
    const below = a => !flies(a) || (a.down && a.down.kind === 'major') || later(a);
    /* no landing in the next minutes: the way to the port catapult runs along the landing area's edge, and the waist
       catapults lie on it */
    const next = SIM.next(S),
      quiet = !next || next.eta - S.t > 100,
      calm = !next || next.eta - S.t > 170;
    /* is anybody parked on a catapult's own track, or going there */
    const onTrack = (cat, me) =>
      S.ac.some(o => {
        if (o === me) return false;
        const to = (o.move && o.move.to) || o.at,
          P = to && DECK.nodes[to];
        return P && P.kind === 'bow' && P.track === cat;
      });

    /* The bridge: into the wind a minute before somebody is to go off a catapult, and two before a landing; off it
       whenever neither is near — a leg on the flying course is only so long. When the sea room would not last the
       landings that are due, the stack is told to wait and the ship wins its room back first; a launch can wait. */
    if (S.ship) {
      const sh = S.ship,
        kind = id => (id && DECK.nodes[id] ? DECK.nodes[id].kind : ''),
        going = S.ac.some(
          a =>
            a.event &&
            !heli(a) &&
            !flown(a) &&
            S.t >= S.events[a.event - 1].open - 70 &&
            (a.state === 'hookup' ||
              a.state === 'ready' ||
              (a.move && /cat|hold/.test(kind(a.move.to))) ||
              (SIM.fit(a) && a.pilot && a.state === 'parked'))
        ),
        stack = S.ac.filter(a => a.state === 'inbound' || a.state === 'final'),
        soon = !!next && next.eta - S.t < 120,
        short = sh.room < Math.min(sh.max - 60, stack.length * 60 + 150);
      let want = going || soon;
      if (!sh.fox && soon && short && next.eta - S.t > 60 && wait()) want = false;
      /* short of room and no landing near: rest now, whoever waits on a catapult — and once resting, until there is
         room for a launch (or the ship would turn in and out for ever at the edge of "short") */
      if (short && !(next && next.eta - S.t < 200)) want = false;
      if (!sh.fox && !soon && sh.room < Math.min(sh.max - 30, 450)) want = false;
      /* (the player has turned the ship: the crew takes over again when it would have done the same) */
      if (only && want === sh.fox) sh.mine = false;
      if (want !== sh.fox && !(only && (!only.bridge || sh.mine)) && SIM.steer(S, want).ok && log)
        log.push({ kind: 'steer', into: want });
    }

    /* a catapult one can be sent to now: it works, nobody has it, nobody is parked ahead of it, and — on the waist —
       no landing is near */
    const open = c => !dead(c) && !promised.has(c) && !(DECK.cats[c].hold ? onTrack(c) : !calm);
    /* off its catapult to the edge (the way off a bow catapult is back through the place behind it: whoever waits
       there moves first — to another catapult, or aside) */
    const leave = a => {
      if (firstOf(a, SIDE) || (TIGHT && (firstOf(a, AGAIN) || go(a, 'HANGAR')))) return;
      const hold = DECK.cats[a.at].hold,
        o = hold && S.ac.find(x => x.at === hold && x.state === 'parked' && !x.order);
      if (o) CATS.some(c => c !== a.at && open(c) && go(o, c)) || firstOf(o, SIDE);
    };
    /* the stack waits for one that stands in the wires with a burst tire */
    const flat = S.ac.find(a => a.state === 'trapped' && a.dead);
    if (flat && next && next.state === 'inbound' && next.eta - SIM.K.DECIDE < flat.until + 30) wait();
    for (const a of S.ac) {
      if (a.helo || a.burn || a.order || !a.at) continue;
      const P = DECK.nodes[a.at];
      job = P.kind === 'cat' ? 'launch' : 'park';
      /* it will not start, or its catapult is down for long: off the catapult */
      if (P.kind === 'cat' && (a.state === 'ready' || a.state === 'hookup')) {
        if (a.down) leave(a);
        else if (dead(a.at) && S.catDown[a.at] - S.t > 60 && SIM.fit(a) && a.event)
          CATS.some(c => c !== a.at && open(c) && go(a, c));
        /* with nothing to fly (an alert it has missed): off it */ else if (a.state === 'ready' && !a.event && !a.spare)
          firstOf(a, SIDE) || firstOf(a, AGAIN) || go(a, 'HANGAR');
        /* sent on another mission as it stood there, and it has no weapons for that: to where it is armed */ else if (
          a.state === 'ready' &&
          a.event &&
          !SIM.fit(a)
        )
          /* (on the waist it is in the way of every landing: below, if there is no other place) */
          firstOf(a, SIDE) || firstOf(a, AGAIN) || (CW.includes(a.at) && go(a, 'HANGAR'));
        /* listed for a later launch, while somebody who is to go now waits for a catapult: it gives it up */ else if (
          (TIGHT || S.surge) &&
          a.state === 'ready' &&
          a.event &&
          !due(a) &&
          !alert(a) &&
          S.ac.some(o => due(o) && SIM.fit(o) && idle(o) && o.at && DECK.nodes[o.at].kind !== 'cat')
        )
          leave(a);
        continue;
      }
      if (a.state !== 'parked') continue;
      /* in the helicopter's place, or by the fire: away */
      if ((H && a.at === H.place) || (F && a !== F && SIM.nearFire(S, a))) firstOf(a, SIDE) || firstOf(a, BOW);
      /* a weapon that did not release: to the edge, and it stays there until it is safe */ else if (
        a.hung > 0 &&
        P.kind !== 'spot'
      )
        firstOf(a, SIDE);
    }

    /* a spare nobody needs any more does not keep a catapult, or the place behind one */
    job = 'launch';
    for (const a of S.ac) {
      if (!a.spare || a.event || a.order || !a.at) continue;
      const kind = DECK.nodes[a.at].kind;
      if (kind === 'cat' && a.state === 'ready' && a.why) leave(a);
      else if (kind === 'hold' && a.state === 'parked' && !needSpare) firstOf(a, SIDE);
    }
    /* somebody is fit to go and waits for a catapult: whoever stands behind one or on its track with nothing to fly
       now makes room */
    const waits = S.ac.some(a => due(a) && SIM.fit(a) && a.pilot && idle(a) && a.at && DECK.nodes[a.at].kind !== 'cat'),
      /* (one that is ready and cannot go for whoever is parked ahead of it) */
      fouled = c => S.ac.some(o => o.at === c && o.state === 'ready' && /track/.test(o.why || ''));
    /* ready, and somebody is parked ahead who has no way out but past it: it gives the catapult up */
    for (const c of CB) {
      const r = S.ac.find(o => o.at === c && o.state === 'ready' && /track/.test(o.why || '') && !o.order);
      if (r) CATS.some(x => x !== c && open(x) && go(r, x)) || firstSafe(r, SIDE);
    }
    if (waits || CB.some(fouled))
      for (const a of S.ac) {
        if (!idle(a) || !a.at || a.helo || a.burn || heli(a)) continue;
        const kind = DECK.nodes[a.at].kind,
          ahead = kind === 'bow' && fouled(DECK.nodes[a.at].track);
        /* one that is itself to go keeps its place in the queue — unless it stands in the way of one that is ready */
        if (!ahead && ((due(a) && SIM.fit(a)) || (a.spare && needSpare))) continue;
        if (kind !== 'hold' && kind !== 'bow') continue;
        /* (with one track free the other catapult will do: one that is being turned round ahead of it stays) */
        if (kind === 'bow' && !ahead && !CB.every(c => onTrack(c))) continue;
        if (firstSafe(a, SIDE) || (S.surge && !a.spare && go(a, 'HANGAR')) || kind !== 'bow') continue;
        /* nowhere to go, and both tracks are stood on: over to the other one, and this one is free */
        const next = other(DECK.nodes[a.at].track);
        if (onTrack(next)) firstSafe(a, DECK.tracks[next].slice().reverse());
      }
    /* one that has stopped between two places (after a collision) is in everybody's way: below, or to the edge */
    for (const a of S.ac)
      if (a.state === 'parked' && !a.at && a.off && !a.order && !a.helo && !a.burn) {
        job = 'strike';
        go(a, 'HANGAR') || firstOf(a, SIDE) || firstOf(a, AGAIN);
      }
    for (const a of byRank) {
      if (!idle(a) || !a.at || a.helo || a.burn || a.hung > 0) continue;
      const P = DECK.nodes[a.at];
      job = 'launch';
      if (heli(a)) {
        /* it flies from where its rotor has room, and else keeps to the edge, out of the way */
        if (a.down && a.down.kind === 'major') go(a, 'HANGAR');
        else if (a.event && a.pilot && SIM.fit(a) ? /rotor/.test(a.why) || P.kind === 'lift' : P.kind !== 'spot')
          firstSafe(
            a,
            PADS.filter(p => SIM.pad(S, a, p))
          ) ||
            (P.kind !== 'spot' && !a.event && go(a, 'HANGAR'));
        else if (a.event && !SIM.served(a)) firstSafe(a, PADS);
        continue;
      }
      if (alert(a) && SIM.fit(a) && a.pilot) {
        /* an alert launch goes before all else: in the middle of a recovery by the starboard bow catapult, which
           is reached along the street, clear of the landing area */
        const cats = held(a) ? CB.slice().reverse() : CB.concat(calm ? CW : []);
        cats.some(c => !dead(c) && !(held(a) && promised.has(c)) && !(DECK.cats[c].hold && onTrack(c, a)) && go(a, c));
        continue;
      }
      if (cycle && a.down && a.down.kind === 'major' && a.at !== 'T' && P.kind !== 'lift' && P.kind !== 'cat') {
        /* it needs the hangar, wherever it stands (burned, bent): below, once no landing is near */
        job = 'strike';
        if (quiet) go(a, 'HANGAR') || firstOf(a, LIFTS.hurt);
      } else if (a.at === 'T') {
        /* just landed */
        job = below(a) ? 'strike' : 'park';
        if (!cycle) firstOf(a, BOW);
        else if (below(a)) firstOf(a, LIFTS.landed) || firstOf(a, SIDE) || firstOf(a, AGAIN);
        /* (with every place of the turnaround taken: anywhere, but out of the wires) */
        else firstOf(a, AGAIN) || firstOf(a, SIDE) || firstOf(a, BOW) || (S.surge && firstOf(a, LIFTS.landed));
      } else if (cycle && P.kind === 'lift' && below(a)) {
        /* on an elevator, and not wanted on deck */
        job = 'strike';
        go(a, 'HANGAR');
      } else if (!flies(a)) {
        /* not flying: off the landing area */
        job = 'strike';
        if (!P.foul) {
          /* (a small deck has no room for whoever only stands there; a bay or two are left for repairs) */
          if (TIGHT && cycle && quiet && S.ac.filter(o => o.state === 'hangar' || o.below).length < S.bays - 2)
            go(a, 'HANGAR');
          continue;
        }
        if (!cycle) firstOf(a, SIDE);
        else firstOf(a, IDLE) || firstOf(a, LIFTS.idle) || firstOf(a, SIDE);
      } else if (P.kind === 'lift') {
        /* just come up */
        job = 'bring';
        firstOf(a, TIGHT && TYPES[a.type].wide ? WIDE : UP) || firstSafe(a, AGAIN) || firstSafe(a, SIDE);
      } else if ((due(a) || (a.spare && needSpare)) && SIM.fit(a) && (a.pilot || !S.ship)) {
        /* to its catapult: the one of its own track, the one it waits behind, or the one with the shorter queue */
        const queue = c =>
          S.ac.filter(o => {
            const to = (o.order && o.order.to) || (o.move && o.move.to) || o.at;
            return to === c || to === DECK.cats[c].hold;
          }).length;
        /* (one that stands on a catapult and is not going — a spare nobody needs — is no queue to join) */
        const stuck = c => (S.ac.some(o => o.at === c && o.state === 'ready' && o.why && (!due(o) || held(o))) ? 9 : 0),
          cost = c => queue(c) + (dead(c) ? 9 : 0) + stuck(c);
        let cat = CB.reduce((m, c) => (cost(c) < cost(m) ? c : m));
        /* (on a small deck one on the bow does not get off past those who stand further ahead: the other catapult, if that one
           is free) */
        const past =
          TIGHT && P.kind === 'bow' && onTrack(P.track, a) && !onTrack(other(P.track)) && !dead(other(P.track));
        if (past) cat = other(P.track);
        else if (P.kind === 'bow' || P.kind === 'hold') cat = P.track;
        else if (onTrack(cat) && !dead(other(cat))) cat = other(cat);
        /* out of the pack the waist catapults are next door; and they are all there is when both bow ones are down */
        const waist = P.foul || CB.every(dead) || (!!S.surge && CB.every(c => onTrack(c, a) || promised.has(c)));
        if (calm && waist && CW.some(c => !promised.has(c) && !dead(c) && go(a, c))) continue;
        if (dead(cat)) continue;
        /* whoever stands on the track ahead of a catapult goes first: nothing launches past it; a spare does not
           wait behind a catapult */
        if (a.spare) {
          if (quiet && !onTrack(cat, a) && SIM.check(S, a.id, cat).to === cat) go(a, cat);
        } else if (P.kind === 'bow' || ((quiet || P.kind === 'hold') && !onTrack(cat))) go(a, cat);
        else if (!quiet) {
          /* landings one after another: a catapult whose way never touches the landing area can still be used */
          for (const c of [cat, other(cat)]) if (!dead(c) && !onTrack(c) && clear(a, c) && go(a, c)) break;
        }
      } else if (P.foul && (S.surge || (S.missions && !quiet && !a.order))) {
        /* (everybody flies again some time: whoever waits for a later launch does not do so on the landing area) */
        job = 'strike';
        firstOf(a, SIDE) || firstOf(a, AGAIN) || firstOf(a, IDLE);
      }
    }
    job = 'bring';
    /* from below, once the first launch is away: those that fly, one elevator each */
    if (cycle && (S.plan.n > 1 || S.ac.some(a => a.state === 'hangar' && alert(a))))
      /* (a small deck: the large ones first, while there is a place they fit) */
      for (const a of TIGHT ? S.ac.slice().sort((a, b) => !!TYPES[b.type].wide - !!TYPES[a.type].wide) : S.ac) {
        if (a.state !== 'hangar' || a.order || a.call || !flies(a) || a.down || later(a)) continue;
        for (const id of LIFTS.up) if (!promised.has(id) && go(a, id)) break;
      }
  }

  /* a copy of a state that shares nothing with it (what is shared inside it stays shared inside the copy) */
  function copy(o, seen) {
    if (o === null || typeof o !== 'object') return o;
    seen = seen || new Map();
    if (seen.has(o)) return seen.get(o);
    if (o instanceof Set) {
      const s = new Set();
      seen.set(o, s);
      for (const v of o) s.add(copy(v, seen));
      return s;
    }
    if (o instanceof Map) {
      const m = new Map();
      seen.set(o, m);
      for (const [k, v] of o) m.set(copy(k, seen), copy(v, seen));
      return m;
    }
    const c = Array.isArray(o) ? [] : {};
    seen.set(o, c);
    for (const k in o) c[k] = copy(o[k], seen);
    return c;
  }

  /* The catapult an aircraft had best be sent to, for the player who only says "to a catapult" (key C): the one with the shortest
     queue and a clear way, none that is out of order. `queued`: how many have just been sent to each. → its name or null */
  function catapult(S, id, queued) {
    const a = S.ac[id],
      next = SIM.next(S);
    let best = null,
      least = Infinity;
    for (const c in DECK.cats) {
      const K = DECK.cats[c];
      if (S.catDown[c] > S.t) continue;
      const line = S.ac.filter(o => {
          const to = (o.order && o.order.to) || o.after || (o.state === 'moving' && o.move.to) || o.at;
          return o !== a && (to === c || to === K.hold);
        }).length,
        r = SIM.check(S, id, c),
        cost =
          45 * (line + ((queued && queued[c]) || 0)) +
          (r.ok ? (r.to === c ? 0 : 30) + (r.safe ? 0 : 60) : 150) +
          /* (the waist ones lie in the landing area) */
          (K.waist && next && next.eta - S.t < 150 ? 200 : 0) +
          Math.hypot(K.x - a.x, K.y - a.y) / 4;
      if (cost < least) [best, least] = [c, cost];
    }
    if (best && queued) queued[best] = (queued[best] || 0) + 1;
    return best;
  }

  return DECK.bound({
    /* give the orders the handler would give now */
    play(S) {
      think(S, null);
    },
    /* what it would do now, without doing it: [{ kind: 'order', id, to } | { kind: 'steer', into } |
       { kind: 'delta' }] */
    hints(S) {
      const log = [];
      think(copy(S), log);
      return log;
    },
    /* the crews' own initiative, twice a second: the jobs that are on (S.help); keep: [ids] the player has selected */
    help(S, keep) {
      if (!S.help || S.over) return;
      if (S.help.hold && !S.transit) moveUp(S, keep);
      if (Object.keys(S.help).some(k => k !== 'hold' && S.help[k])) think(S, null, S.help, keep);
    },
    copy,
    catapult,
  });
})();
