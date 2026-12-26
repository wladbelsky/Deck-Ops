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
  const firstOf = (a, list) => list.some(p => !promised.has(p) && !shut(p) && go(a, p));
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
    /* short of room and no landing near: rest now, whoever waits on a catapult */
    if (short && !(next && next.eta - S.t < 200)) want = false;
    if (want !== sh.fox) SIM.steer(S, want);
  }

  /* a spare nobody needs any more does not keep a catapult, or the place behind one */
  for (const a of S.ac) {
    if (!a.spare || a.event || a.order || !a.at) continue;
    const kind = DECK.nodes[a.at].kind;
    if ((kind === 'cat' && a.state === 'ready' && a.why) || (kind === 'hold' && a.state === 'parked' && !needSpare))
      firstOf(a, SIDE);
  }
  for (const a of S.ac) {
    if (!idle(a) || !a.at) continue;
    const P = DECK.nodes[a.at];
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
    } else if ((a.event === S.plan.n || (a.spare && needSpare)) && SIM.fit(a) && (a.pilot || !S.ship)) {
      /* to its catapult: the one of its own track, the one it waits behind, or the one with the shorter queue */
      const queue = c =>
        S.ac.filter(o => {
          const to = (o.order && o.order.to) || (o.move && o.move.to) || o.at;
          return to === c || to === DECK.cats[c].hold;
        }).length;
      let cat = queue('C1') <= queue('C2') ? 'C1' : 'C2';
      if (P.kind === 'bow') cat = Number(P.id[1]) <= 4 ? 'C1' : 'C2';
      else if (P.kind === 'hold') cat = P.id === 'H1' ? 'C1' : 'C2';
      else if (onTrack(cat)) cat = cat === 'C1' ? 'C2' : 'C1';
      /* out of the pack the waist catapults are next door */
      if (calm && (P.kind === 'pack' || P.id[0] === 'P') && ['C3', 'C4'].some(c => !promised.has(c) && go(a, c)))
        continue;
      /* whoever stands on the track ahead of a catapult goes first: nothing launches past it; a spare does not
         wait behind a catapult */
      if (a.spare) {
        if (quiet && !onTrack(cat) && SIM.check(S, a.id, cat).to === cat) go(a, cat);
      } else if (P.kind === 'bow' || ((quiet || P.kind === 'hold') && !onTrack(cat))) go(a, cat);
    }
  }
  /* from below, once the first launch is away: those that fly, one elevator each */
  if (cycle && S.plan.n > 1)
    for (const a of S.ac) {
      if (a.state !== 'hangar' || a.order || a.call || !flies(a) || a.down) continue;
      for (const id of ['E2', 'E3', 'E1']) if (!promised.has(id) && go(a, id)) break;
    }
};
