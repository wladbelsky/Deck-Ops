// A careful handler that plays a shift by itself, for the tests: call it every half second of the game.
// It gives an order only when the order begins at once and its way meets nothing that is under way (SIM.check), so
// it never needs to hold anybody and never leaves an order waiting.
//  - whoever is not flying and stands on the landing area goes to a place at the edge, off it;
//  - an aircraft listed for the launch the deck works for, once it is fuelled and armed, goes to a catapult: out of
//    the pack to a waist one while no landing is near, else to a bow one;
//  - the spare goes to a catapult only while a listed aircraft is down for the hangar, and off it again otherwise;
//  - aircraft listed for a later launch are brought up from the hangar to a place where the crews work;
//  - a returning aircraft, once it has stopped: below if it is not flying again or needs the hangar, else to a place
//    by the bow to be fuelled and armed (in the first shift, where nothing flies twice: as far up the bow as it gets).
// What goes wrong (stage 5): one that will not start is towed off its catapult to the edge; a catapult that is down
// and an elevator out of order are left alone; one with a weapon that did not release goes to the edge and stays
// there; the helicopter's place is kept clear; whoever stands by a fire is taken away; an alert launch goes first;
// the stack waits for one that stands in the wires with a burst tyre.
const BOW = ['B4', 'B8', 'B3', 'B7', 'B2', 'B6', 'B1', 'B5'],
  SIDE = ['S221', 'S210', 'F66', 'S200', 'S168', 'S128', 'S98', 'F87', 'F77', 'F56', 'F45'],
  UP = ['S200', 'S168', 'S128', 'S210'],
  AGAIN = ['B1', 'B5', 'S210', 'S221', 'S200', 'S168', 'S128'];

module.exports = function bot(G, S) {
  const { SIM, DECK } = G,
    cycle = S.events.length > 1,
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
  /* give an order if it begins now and is safe → where it goes first, or null */
  const go = (a, to) => {
    const c = SIM.check(S, a.id, to);
    if (!c.ok || !c.safe) return null;
    SIM.order(S, a.id, to === 'HANGAR' ? to : c.to);
    promised.add(c.to);
    return c.to;
  };
  /* (a place on a catapult's track is not taken while somebody is on that catapult, or bound for it or for the
     place behind it: nothing launches past an aircraft parked ahead) */
  const shut = p => {
    const P = DECK.nodes[p];
    if (!P || P.kind !== 'bow') return false;
    const cat = Number(P.id[1]) <= 4 ? 'C1' : 'C2';
    return promised.has(cat) || promised.has(DECK.cats[cat].hold);
  };
  const firstOf = (a, list) => list.some(p => !promised.has(p) && !shut(p) && !hot(p) && go(a, p));
  const idle = a => a.state === 'parked' && !a.order && !a.below;
  /* a listed aircraft that will not make it: down for the hangar, or still not fit a minute into its window */
  const flown = SIM.flown,
    needSpare = S.ac.some(
      a =>
        a.event &&
        !flown(a) &&
        ((a.down && a.down.kind === 'major') ||
          (a.event === S.plan.n && S.t > S.plan.open + 60 && !SIM.fit(a) && a.state !== 'ready'))
    );
  const flies = a => a.event || a.spare;
  const alert = a => !!a.event && !!S.events[a.event - 1].alert;
  /* it is to go now: listed for the launch the deck works for, for an alert, or for a launch whose window has
     opened and that it can still make late (it would not start, and has been mended) */
  const due = a => a.event && !flown(a) && (a.event === S.plan.n || alert(a) || S.t > S.events[a.event - 1].open);
  /* not wanted on deck: it does not fly again, or it needs the hangar */
  const below = a => !flies(a) || (a.down && a.down.kind === 'major');
  /* no landing in the next minutes: the way to the port catapult runs along the landing area's edge, and the waist
     catapults lie on it */
  const next = SIM.next(S),
    quiet = !next || next.eta - S.t > 100,
    calm = !next || next.eta - S.t > 170;
  /* is anybody parked on a catapult's own track, or going there */
  const onTrack = cat =>
    S.ac.some(o => {
      const to = (o.move && o.move.to) || o.at,
        P = to && DECK.nodes[to];
      return P && P.kind === 'bow' && (Number(P.id[1]) <= 4 ? 'C1' : 'C2') === cat;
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
    if (!sh.fox && soon && short && next.eta - S.t > 60 && SIM.delta(S).ok) want = false;
    /* short of room and no landing near: rest now, whoever waits on a catapult — and once resting, until there is
       room for a launch (or the ship would turn in and out for ever at the edge of "short") */
    if (short && !(next && next.eta - S.t < 200)) want = false;
    if (!sh.fox && !soon && sh.room < Math.min(sh.max - 30, 450)) want = false;
    if (want !== sh.fox) SIM.steer(S, want);
  }

  /* the stack waits for one that stands in the wires with a burst tyre */
  const flat = S.ac.find(a => a.state === 'trapped' && a.dead);
  if (flat && next && next.state === 'inbound' && next.eta - SIM.K.DECIDE < flat.until + 30) SIM.delta(S);
  for (const a of S.ac) {
    if (a.helo || a.burn || a.order || !a.at) continue;
    const P = DECK.nodes[a.at];
    /* it will not start, or its catapult is down for long: off the catapult */
    if (P.kind === 'cat' && (a.state === 'ready' || a.state === 'hookup')) {
      if (a.down) {
        /* (the way off a bow catapult is back through the place behind it: whoever waits there moves first) */
        const hold = DECK.cats[a.at].hold,
          o = hold && S.ac.find(x => x.at === hold && x.state === 'parked' && !x.order);
        if (!firstOf(a, SIDE) && o)
          ['C1', 'C2', 'C3', 'C4'].some(c => c !== a.at && !dead(c) && !promised.has(c) && go(o, c)) ||
            firstOf(o, SIDE);
      } else if (dead(a.at) && S.catDown[a.at] - S.t > 60 && SIM.fit(a) && a.event)
        ['C1', 'C2', 'C3', 'C4'].some(c => c !== a.at && !dead(c) && !promised.has(c) && go(a, c));
      /* with nothing to fly (an alert it has missed): off it */ else if (a.state === 'ready' && !a.event && !a.spare)
        firstOf(a, SIDE);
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
  for (const a of S.ac) {
    if (!a.spare || a.event || a.order || !a.at) continue;
    const kind = DECK.nodes[a.at].kind;
    if ((kind === 'cat' && a.state === 'ready' && a.why) || (kind === 'hold' && a.state === 'parked' && !needSpare))
      firstOf(a, SIDE);
  }
  for (const a of S.ac) {
    if (!idle(a) || !a.at || a.helo || a.burn || a.hung > 0) continue;
    const P = DECK.nodes[a.at];
    if (alert(a) && SIM.fit(a) && a.pilot) {
      /* an alert launch goes before all else: in the middle of a recovery by the starboard bow catapult, which
         is reached along the street, clear of the landing area */
      const cats = ['C1', 'C2'].concat(calm ? ['C3', 'C4'] : []);
      cats.some(c => !dead(c) && !(DECK.cats[c].hold && onTrack(c)) && go(a, c));
      continue;
    }
    if (a.at === 'T') {
      /* just landed */
      if (!cycle) firstOf(a, BOW);
      else if (below(a)) firstOf(a, ['E2', 'E3', 'E1']) || firstOf(a, SIDE);
      else firstOf(a, AGAIN);
    } else if (cycle && P.kind === 'lift' && below(a)) {
      /* on an elevator, and not wanted on deck */
      go(a, 'HANGAR');
    } else if (!flies(a)) {
      /* not flying: off the landing area */
      if (P.kind !== 'pack' && P.id[0] !== 'P') continue;
      if (!cycle) firstOf(a, SIDE);
      else firstOf(a, ['S221']) || firstOf(a, ['E3', 'E2', 'E1']) || firstOf(a, SIDE);
    } else if (P.kind === 'lift') {
      /* just come up */
      firstOf(a, UP);
    } else if ((due(a) || (a.spare && needSpare)) && SIM.fit(a) && (a.pilot || !S.ship)) {
      /* to its catapult: the one of its own track, the one it waits behind, or the one with the shorter queue */
      const queue = c =>
        S.ac.filter(o => {
          const to = (o.order && o.order.to) || (o.move && o.move.to) || o.at;
          return to === c || to === DECK.cats[c].hold;
        }).length;
      let cat = queue('C1') + (dead('C1') ? 9 : 0) <= queue('C2') + (dead('C2') ? 9 : 0) ? 'C1' : 'C2';
      if (P.kind === 'bow') cat = Number(P.id[1]) <= 4 ? 'C1' : 'C2';
      else if (P.kind === 'hold') cat = P.id === 'H1' ? 'C1' : 'C2';
      else if (onTrack(cat) && !dead(cat === 'C1' ? 'C2' : 'C1')) cat = cat === 'C1' ? 'C2' : 'C1';
      /* out of the pack the waist catapults are next door; and they are all there is when both bow ones are down */
      const waist = P.kind === 'pack' || P.id[0] === 'P' || (dead('C1') && dead('C2'));
      if (calm && waist && ['C3', 'C4'].some(c => !promised.has(c) && !dead(c) && go(a, c))) continue;
      if (dead(cat)) continue;
      /* whoever stands on the track ahead of a catapult goes first: nothing launches past it; a spare does not
         wait behind a catapult */
      if (a.spare) {
        if (quiet && !onTrack(cat) && SIM.check(S, a.id, cat).to === cat) go(a, cat);
      } else if (P.kind === 'bow' || ((quiet || P.kind === 'hold') && !onTrack(cat))) go(a, cat);
    }
  }
  /* from below, once the first launch is away: those that fly, one elevator each */
  if (cycle && (S.plan.n > 1 || S.ac.some(a => a.state === 'hangar' && alert(a))))
    for (const a of S.ac) {
      if (a.state !== 'hangar' || a.order || a.call || !flies(a) || a.down) continue;
      for (const id of ['E2', 'E3', 'E1']) if (!promised.has(id) && go(a, id)) break;
    }
};
