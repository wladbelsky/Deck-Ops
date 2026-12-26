// The rules without a page: the deck's geometry, ways, collisions and holds, the elevators and the hangar, the crews,
// the launch, the landing, whole shifts.
const { test, expect } = require('@playwright/test');
const load = require('./support/pure'),
  bot = require('./support/bot');

const G = load(),
  { SIM, DECK, ROUTE, TYPES, GEOM, SCENARIO } = G;
const SEED = Number(process.env.SEED || 1);

/* a state with these aircraft: 'K1' a parked one that is not flying (but with somebody in it: it taxis), 'K1!' one of
   the launch, { eta, fuel } one in the air, any other object as SIM.create takes it ({ at | below, event, spare,
   fuel, arm, pilot, … }); `more` goes to the scenario ({ bays, crew, tugs }) */
const deck = (list, launch, more) =>
  SIM.create({
    seed: SEED,
    launch: launch || { open: 0, close: 9999 },
    ...more,
    aircraft: list.map((d, i) =>
      typeof d === 'string'
        ? { modex: 100 + i, group: d.endsWith('!') ? 'launch' : 'stay', at: d.replace('!', ''), pilot: true }
        : d.eta !== undefined
          ? { modex: 300 + i, group: 'recover', ...d }
          : { modex: 400 + i, group: 'stay', ...d }
    ),
  });
const run = (S, sec, each) => {
  const n = Math.round(sec / SIM.DT);
  for (let i = 0; i < n && !S.over; i++) {
    if (each) each(i);
    SIM.tick(S);
  }
};
const feet = a => TYPES.foot(a.type, a.x, a.y, a.h, a.spread, 0);
/* the pairs of aircraft on deck that touch (true shapes, no margin): [[a, b]] */
const touching = S => {
  const on = S.ac.filter(SIM.onDeck),
    bad = [];
  for (let i = 0; i < on.length; i++)
    for (let j = i + 1; j < on.length; j++) if (GEOM.touch(feet(on[i]), feet(on[j]))) bad.push([on[i], on[j]]);
  return bad;
};
const told = (S, pairs) => pairs.map(([a, b]) => `${a.modex} (${a.state}) × ${b.modex} (${b.state}) at ${S.t}`);
const places = DECK.places.filter(p => p.kind !== 'trap').map(p => p.id);

/* ------------------------------------------------------------------ the deck */
test('no two places share room', () => {
  const bad = [],
    foot = p => TYPES.foot('fa18e', p.x, p.y, p.h, p.kind === 'cat');
  for (let i = 0; i < DECK.places.length; i++)
    for (let j = i + 1; j < DECK.places.length; j++) {
      const a = DECK.places[i],
        b = DECK.places[j];
      if (GEOM.touch(foot(a), foot(b))) bad.push(a.id + ' × ' + b.id);
    }
  expect(bad).toEqual([]);
  expect(DECK.places.filter(p => p.kind === 'lift').map(p => p.id)).toEqual(['E1', 'E2', 'E3', 'E4']);
});

test('on an empty deck every place is reached from every other', () => {
  const bad = [];
  for (const from of DECK.places.map(p => p.id)) {
    const S = deck([from]),
      seen = ROUTE.search(S, S.ac[0]);
    for (const to of places) if (to !== from && !ROUTE.arrive(S, S.ac[0], seen, to)) bad.push(from + ' → ' + to);
  }
  expect(bad).toEqual([]);
});

test('with every place at the edge taken the lanes stay open', () => {
  const edge = DECK.places.filter(p => p.kind === 'spot').map(p => p.id),
    bad = [];
  for (const from of ['T', 'K1', 'H1', 'B4']) {
    const S = deck([from, ...edge]),
      seen = ROUTE.search(S, S.ac[0]);
    for (const to of ['C1', 'C2', 'H1', 'H2', 'B1', 'B4', 'B5', 'B8', 'K1', 'K4', 'E1', 'E2', 'E3'])
      if (to !== from && !ROUTE.arrive(S, S.ac[0], seen, to)) bad.push(from + ' → ' + to);
  }
  expect(bad).toEqual([]);
});

/* ------------------------------------------------------------------ ways */
test('the head of the pack corks it, and says so', () => {
  const S = deck(['K1', 'K2!', 'K3!', 'F77!']);
  for (const id of [1, 2, 3]) {
    expect(ROUTE.plan(S, S.ac[id], 'H1'), S.ac[id].at).toBeNull();
    expect(SIM.reach(S, id).H1.ok).toBe(false);
  }
  expect(SIM.preview(S, 1, 'H1').by.map(a => a.modex)).toContain(S.ac[0].modex);
  /* the one at the fingers is shut in by the pack itself */
  expect(SIM.preview(S, 3, 'H1').by.map(a => a.modex)).toEqual(expect.arrayContaining([S.ac[1].modex]));
  SIM.order(S, 1, 'C1');
  SIM.order(S, 0, 'S221');
  run(S, 5);
  expect(S.ac[0].state).toBe('moving');
  run(S, 200);
  expect(S.ac[0].at).toBe('S221');
  expect(S.ac[1].state, 'the order waited, then went by itself').toBe('airborne');
  expect(S.score.crunches).toBe(0);
});

test('nobody is towed tail first along the lanes: an aircraft waits for its way instead', () => {
  const S = deck(['K1', 'K2!']),
    tows = a => a.move.segs.filter(s => s.k === 'run' && s.rev);
  SIM.order(S, 0, 'S221');
  SIM.order(S, 1, 'B8');
  run(S, 5);
  expect(S.ac[0].state).toBe('moving');
  /* backed into its place at the edge, and nowhere else */
  const runs = S.ac[0].move.segs.filter(s => s.k === 'run');
  expect(tows(S.ac[0])).toEqual([runs[runs.length - 1]]);
  /* the one behind does not turn round to be towed slowly after it: it stands until the way is open */
  expect(S.ac[1].state).toBe('parked');
  let seen = false;
  run(S, 120, () => {
    if (S.ac[1].state !== 'moving') return;
    seen = true;
    expect(tows(S.ac[1])).toEqual([]);
  });
  expect(seen).toBe(true);
  expect(S.ac[1].at).toBe('B8');
});

/* ------------------------------------------------------------------ collisions */
test('nobody keeps two aircraft apart once they are under way: they collide, and both are down', () => {
  /* one out of the pack, one off the port side: their ways meet where the second turns into the lane */
  const S = deck(['K2!', 'P119!']);
  expect(SIM.check(S, 0, 'C1')).toMatchObject({ ok: true, safe: true });
  SIM.order(S, 0, 'C1');
  const c = SIM.check(S, 1, 'C2');
  expect(c.ok, 'the order would be taken').toBe(true);
  expect(c.safe, 'but a careful handler sees it coming').toBe(false);
  expect(c.meet.with).toBe(S.ac[0]);
  expect(SIM.preview(S, 1, 'C2').meet.with).toBe(S.ac[0]);
  SIM.order(S, 1, 'C2');
  let warned = 0;
  run(S, 60, () => {
    if (!S.score.crunches && S.warn.length) warned++;
  });
  expect(warned, 'the warning stood for seconds before it happened').toBeGreaterThan(30);
  expect(S.score.crunches).toBe(1);
  expect(S.score.points).toBe(-200);
  expect(S.warn, 'it has happened: the warning is gone').toEqual([]);
  for (const a of S.ac) {
    expect([a.state, a.order, a.move]).toEqual(['parked', null, null]);
    expect(a.down.kind).toBe('major');
  }
  expect(S.log.some(l => l.text.includes('COLLISION'))).toBe(true);
  /* counted once, however long they stand against each other */
  run(S, 30);
  expect(S.score.crunches).toBe(1);
  /* and each can be pulled away from the other: to the hangar, where the damage is mended */
  expect(SIM.order(S, 0, 'HANGAR').ok).toBe(true);
  expect(SIM.order(S, 1, 'HANGAR').ok).toBe(true);
  run(S, 400);
  expect(S.ac.map(a => a.state)).toEqual(['hangar', 'hangar']);
  expect(S.score.crunches).toBe(1);
  run(S, 2 * SIM.K.FIX.crunch + 30);
  expect(S.ac.map(a => a.down)).toEqual([null, null]);
});

test('held in time, they do not collide: one stops where it is, and goes on when it is let go', () => {
  const S = deck(['K2!', 'P119!']);
  SIM.order(S, 0, 'C1');
  SIM.order(S, 1, 'C2');
  let held = 0;
  run(S, 40, () => {
    if (held || !S.warn.length || S.warn[0].in > 5) return;
    held = S.t;
    expect(SIM.hold(S, 0)).toBe(true);
  });
  expect(held).toBeGreaterThan(0);
  const a = S.ac[0],
    at = [a.x, a.y, a.h];
  expect([a.state, a.at, a.order.to, a.order.hold]).toEqual(['parked', null, 'C1', true]);
  expect(a.off, 'it knows between which nodes it stands').toBeTruthy();
  run(S, 20);
  expect([a.x, a.y, a.h], 'it has not moved').toEqual(at);
  expect(S.score.crunches).toBe(0);
  /* let go: on to where it was going */
  expect(SIM.hold(S, 0)).toBe(false);
  run(S, 150);
  expect(S.ac.map(a => a.state)).toEqual(['airborne', 'airborne']);
  expect(S.score.crunches).toBe(0);
});

test('an aircraft stopped half way can be sent elsewhere; one held before it has begun stays where it is', () => {
  const S = deck(['S98', 'K1'], null, { open: true });
  SIM.order(S, 0, 'S221');
  run(S, 20);
  SIM.hold(S, 0);
  const a = S.ac[0];
  expect([a.state, a.at]).toEqual(['parked', null]);
  expect(SIM.reach(S, 0).S168.ok).toBe(true);
  SIM.order(S, 0, 'S168');
  run(S, 80);
  expect(a.at).toBe('S168');
  /* a waiting order can be held as well: then it does not begin by itself */
  SIM.order(S, 1, 'S128');
  run(S, 1);
  SIM.hold(S, 1);
  expect(S.ac[1].at, 'stopped before it had rolled: back on its place').toBe('K1');
  run(S, 30);
  expect([S.ac[1].state, S.ac[1].at]).toEqual(['parked', 'K1']);
  SIM.hold(S, 1);
  run(S, 60);
  expect(S.ac[1].at).toBe('S128');
});

test('a careful handler moves several at once and none touches another', () => {
  const S = deck(['K1!', 'K2!', 'K3!', 'K4!']);
  let moving = 0;
  const bad = [];
  run(S, 240, i => {
    if (i % 5 === 0) bot(G, S);
    moving = Math.max(moving, S.ac.filter(a => a.state === 'moving').length);
    bad.push(...told(S, touching(S)));
  });
  expect(moving, 'several under way at once').toBeGreaterThan(1);
  expect(bad).toEqual([]);
  expect(S.score.crunches).toBe(0);
  expect(S.ac.map(a => a.state)).toEqual(['airborne', 'airborne', 'airborne', 'airborne']);
});

test('whatever is ordered, every touch is a collision that was counted, and the state stays whole', () => {
  for (let seed = SEED; seed < SEED + 2; seed++) {
    const S = SIM.create(SCENARIO.cycle(seed)),
      o = { rs: seed * 31 + 5 },
      goals = [...places, 'HANGAR', 'HANGAR', 'HANGAR'],
      bad = [];
    const rode = new Set();
    let moved = 0;
    run(S, 500, i => {
      if (i % 30 === 0) {
        const a = S.ac[Math.floor(G.chance(o) * S.ac.length)],
          r = G.chance(o);
        if (r < 0.12) SIM.hold(S, a.id);
        else if (r < 0.16) SIM.cancel(S, a.id);
        else SIM.order(S, a.id, goals[Math.floor(G.chance(o) * goals.length)]);
      }
      if (i % 2 === 0 && bad.length < 5) {
        for (const [a, b] of touching(S))
          if (!S.touch[Math.min(a.id, b.id) + '|' + Math.max(a.id, b.id)]) bad.push(told(S, [[a, b]])[0]);
        for (const a of S.ac)
          if (![a.x, a.y, a.h, a.fuel, a.arm].every(Number.isFinite)) bad.push(`${a.modex}: not a number at ${S.t}`);
        const inHangar = S.ac.filter(a => a.state === 'hangar');
        if (inHangar.length > S.bays) bad.push('too many below at ' + S.t);
        if (new Set(inHangar.map(a => a.bay)).size !== inHangar.length) bad.push('two in a bay at ' + S.t);
        for (const id in S.lift) {
          const on = S.ac.filter(a => a.at === id && (a.state === 'lift' || a.state === 'parked'));
          if (on.length > 1) bad.push('two on ' + id + ' at ' + S.t);
        }
        for (const a of S.ac) if (a.state === 'lift') rode.add(a.id);
      }
      if (S.ac.some(a => a.state === 'moving')) moved++;
    });
    expect(bad, 'seed ' + seed).toEqual([]);
    expect(moved, 'things did move').toBeGreaterThan(500);
    expect(rode.size, 'and rode the elevators').toBeGreaterThan(3);
    const c = S.score;
    expect(c.points).toBe(
      100 * c.onTime +
        50 * c.late +
        100 * c.traps -
        50 * c.waveoffs -
        250 * c.diverts -
        200 * c.crunches -
        100 * c.missed
    );
    /* whoever has collided is down, or has been mended below since */
    expect(c.crunches, 'careless orders do collide').toBeGreaterThan(0);
  }
});

/* ------------------------------------------------------------------ the launch */
test('a launch: to the catapult, made ready, away — in the window on time, after it late', () => {
  const S = deck(['H1!', 'H2!'], { open: 40, close: 50 });
  SIM.order(S, 0, 'C1');
  run(S, 35);
  expect(S.ac[0].state, 'ready before the window opens: it waits').toBe('ready');
  expect(S.ac[0].why).toContain('launch time');
  SIM.order(S, 1, 'C2');
  run(S, 6);
  expect(S.ac[0].state === 'stroke' || S.ac[0].state === 'airborne').toBe(true);
  run(S, 40);
  expect(S.ac.map(a => a.state)).toEqual(['airborne', 'airborne']);
  expect([S.score.onTime, S.score.late]).toEqual([1, 1]);
  expect(SIM.free(S, 'C1'), 'the catapult takes the next one again').toBe(true);
});

test('an aircraft that is not of the launch is not launched; one parked on the track holds the catapult', () => {
  const S = deck(['H1', 'H2!', 'B6']);
  SIM.order(S, 0, 'C1');
  SIM.order(S, 1, 'C2');
  run(S, 60);
  expect(S.ac[0].state).toBe('ready');
  expect(S.ac[0].why).toContain('not on the air plan');
  expect(S.ac[1].state).toBe('ready');
  expect(S.ac[1].why).toContain('track fouled by ' + S.ac[2].modex);
});

test('told twice to go to its catapult, an aircraft goes there once: it never backs off it, and it launches', () => {
  /* the second order came while it was under way, and was left over when it arrived: with nobody behind it the
     aircraft backed off to the place behind the catapult, with somebody there it stood ready for ever */
  for (const behind of [false, true]) {
    const S = deck(behind ? ['S200!', 'S168!'] : ['S200!']);
    SIM.order(S, 0, 'C1');
    run(S, 5);
    expect(S.ac[0].state).toBe('moving');
    expect(SIM.order(S, 0, 'C1').ok).toBe(true);
    expect(S.ac[0].order, 'it is going there already').toBe(null);
    if (behind) SIM.order(S, 1, 'C1');
    let on = false;
    const left = [];
    run(S, 200, () => {
      const a = S.ac[0];
      if (a.at === 'C1') on = true;
      else if (on && a.state === 'moving') left.push(S.t);
    });
    expect(left, 'it left the catapult only down the track').toEqual([]);
    expect(S.ac.map(a => a.state)).toEqual(behind ? ['airborne', 'airborne'] : ['airborne']);
  }
  /* and an order that is still there when it arrives is done with */
  const S = deck(['H1!'], { open: 500, close: 900 });
  SIM.order(S, 0, 'C1');
  run(S, 2);
  S.ac[0].order = { to: 'C1', n: 99, why: '' };
  run(S, 60);
  expect([S.ac[0].state, S.ac[0].at, S.ac[0].order]).toEqual(['ready', 'C1', null]);
});

test('held on its way to the place behind a catapult, it still goes to the catapult in the end', () => {
  const S = deck(['S128!', 'S200!']);
  SIM.order(S, 1, 'C1');
  run(S, 1);
  SIM.order(S, 0, 'C1');
  expect(S.ac[0].move.to, 'the catapult is promised: behind it first').toBe('H1');
  run(S, 7);
  expect(SIM.hold(S, 0)).toBe(true);
  expect(S.ac[0].order).toMatchObject({ to: 'C1', hold: true });
  run(S, 4);
  expect(SIM.hold(S, 0)).toBe(false);
  run(S, 200);
  expect(S.ac.map(a => a.state)).toEqual(['airborne', 'airborne']);
});

test('one told to leave its catapult does not launch while it waits; with the order taken back it does', () => {
  /* to a place that is taken: it waits on the catapult, and says so */
  const S = deck(['H1!', 'S221']);
  SIM.order(S, 0, 'C1');
  run(S, 15);
  SIM.order(S, 0, 'S221');
  run(S, 60);
  expect([S.ac[0].state, S.ac[0].order.to, S.ac[0].order.why]).toEqual(['ready', 'S221', 'occupied']);
  SIM.cancel(S, 0);
  run(S, 5);
  expect(S.ac[0].state).toBe('airborne');
  /* held in the seconds before it rolls off, then the order taken back: it is on the catapult still, hooked up
     again, and goes when it may */
  const T = deck(['H1!'], { open: 120, close: 900 });
  SIM.order(T, 0, 'C1');
  run(T, 40);
  SIM.order(T, 0, 'B2');
  run(T, 1);
  expect(T.ac[0].state).toBe('moving');
  expect(SIM.hold(T, 0)).toBe(true);
  expect([T.ac[0].state, T.ac[0].at, T.ac[0].spread]).toEqual(['hookup', 'C1', 1]);
  SIM.cancel(T, 0);
  run(T, 100);
  expect(T.ac[0].state).toBe('airborne');
});

test('the deck is told when the next launch stands below with nothing in it', () => {
  const S = deck(['H1!', { below: true, event: 2, fuel: 2, arm: 0 }], null, {
    events: [
      { open: 0, close: 100 },
      { open: 200, close: 900 },
    ],
  });
  SIM.order(S, 0, 'C1');
  run(S, 60);
  expect(S.plan.n).toBe(2);
  expect(S.log.some(l => l.text.includes(`${S.ac[1].modex} in the hangar has no fuel`))).toBe(true);
});

/* ------------------------------------------------------------------ the crews */
test('a launch needs fuel and weapons: the crews give them where an aircraft is parked, two at a time', () => {
  const dry = at => ({ at, event: 1, fuel: 2, arm: 0 }),
    S = deck([dry('H1'), dry('S200'), dry('S210')], null, { open: true });
  expect(S.ac.map(SIM.fit)).toEqual([false, false, false]);
  run(S, 4);
  expect(S.crew.fuel.map(t => t.ac).sort()).toEqual([0, 1]);
  expect(S.crew.arm.map(t => t.ac).sort()).toEqual([0, 1]);
  expect(S.ac[0].fuel, 'a team has to walk there and set up').toBe(2);
  /* on the catapult nobody works on it, and it does not go */
  SIM.order(S, 0, 'C1');
  run(S, 60);
  expect(S.ac[0].state).toBe('ready');
  expect(S.ac[0].why).toBe('not fuelled');
  expect(S.crew.fuel.map(t => t.ac).sort()).toEqual([1, 2]);
  expect(S.ac[1].fuel).toBeGreaterThan(4);
  expect(S.ac[1].arm).toBeGreaterThan(0.2);
  expect(S.ac[0].fuel).toBe(2);
  /* back behind the catapult it is served, then it goes */
  SIM.order(S, 0, 'H1');
  run(S, 220);
  expect(S.ac.map(SIM.fit)).toEqual([true, true, true]);
  expect(S.ac[1].fuel).toBe(SIM.K.FULL);
  expect(S.crew.fuel.map(t => t.ac)).toEqual([null, null]);
  SIM.order(S, 0, 'C1');
  run(S, 40);
  expect(S.ac[0].state).toBe('airborne');
});

test('the crews take the aircraft of the nearer launch first, and before all the one that was put first', () => {
  const dry = (at, event) => ({ at, event, fuel: 2, arm: 0 }),
    S = SIM.create({
      seed: 1,
      events: [
        { open: 0, close: 900 },
        { open: 600, close: 900 },
      ],
      crew: { fuel: 1, arm: 1 },
      open: true,
      aircraft: [dry('S200', 2), dry('S210', 1), dry('S168', 2)].map((d, i) => ({
        modex: 100 + i,
        group: 'stay',
        ...d,
      })),
    });
  run(S, 2);
  expect(S.crew.fuel[0].ac, 'launch 1 before launch 2').toBe(1);
  SIM.prefer(S, 2);
  run(S, 120);
  expect(SIM.fit(S.ac[1])).toBe(true);
  expect(S.crew.fuel[0].ac, 'then the one put first').toBe(2);
  expect(S.ac[0].fuel).toBe(2);
});

test('a small fault is mended on deck, a big one only below; a spare flies in place of one that is down', () => {
  const open = { open: true };
  let S = deck(['S98', { eta: 30, fuel: 5, gripe: { kind: 'minor', what: 'a soft tyre' } }], null, open);
  SIM.order(S, 1, 'S200');
  run(S, 60);
  expect(S.ac[1].down).toMatchObject({ kind: 'minor', what: 'a soft tyre' });
  expect(S.log.some(l => l.text.includes('is down: a soft tyre'))).toBe(true);
  run(S, 160);
  expect(S.ac[1].at).toBe('S200');
  expect(S.ac[1].down, 'the deck crew has mended it').toBeNull();

  S = deck(['S98', { eta: 30, fuel: 5, gripe: { kind: 'major', what: 'the radar' } }], null, open);
  SIM.order(S, 1, 'S200');
  run(S, 400);
  expect(S.ac[1].down.left, 'nobody on deck can mend it').toBe(SIM.K.FIX.major);
  SIM.order(S, 1, 'HANGAR');
  run(S, 80);
  expect(S.ac[1].state).toBe('hangar');
  run(S, SIM.K.FIX.major + 5);
  expect(S.ac[1].down).toBeNull();

  /* the listed one is down; the spare, fit, is put on the catapult and takes its place in the launch */
  S = deck([
    { at: 'S200', event: 1 },
    { at: 'H1', spare: true },
    { at: 'H2', spare: true },
  ]);
  S.ac[0].down = { kind: 'major', left: 150, what: 'the radar' };
  SIM.order(S, 1, 'C1');
  SIM.order(S, 2, 'C2');
  run(S, 60);
  expect(S.ac[1].state).toBe('airborne');
  expect([S.ac[0].event, S.ac[1].event]).toEqual([0, 1]);
  expect(S.ac[2].state, 'one spare for one that is down').toBe('ready');
  expect(S.ac[2].why).toBe('not on the air plan');
  expect([S.score.onTime, S.score.max]).toEqual([1, 100]);
});

test('a team walks to its work: the nearest free one goes, and the work begins when it is there', () => {
  const dry = at => ({ at, event: 1, fuel: 2, arm: 0 }),
    S = deck([dry('S200'), dry('S128')], null, { open: true, crew: { fuel: 2, arm: 0, fix: 0 } });
  const [t0, t1] = S.crew.fuel,
    home = SIM.teamAt(S, t1);
  run(S, 1);
  expect([t0.ac, t1.ac], 'each aircraft gets the team that stands nearer').toEqual([1, 0]);
  const far = Math.hypot(t1.x - home.x, t1.y - home.y);
  expect(far).toBeGreaterThan(40);
  expect(t1.t1 - t1.t0).toBeCloseTo(far / SIM.K.WALK, 1);
  run(S, 8);
  const now = SIM.teamAt(S, t1);
  expect(now.x, 'on its way').toBeGreaterThan(home.x + 15);
  expect(now.x).toBeLessThan(t1.x - 15);
  expect(S.ac[0].fuel).toBe(2);
  run(S, far / SIM.K.WALK + SIM.K.RIG);
  expect(S.ac[0].fuel).toBeGreaterThan(2);
  /* its aircraft is taken away: it stays where it is, and from there it goes to the next */
  SIM.order(S, 0, 'H1');
  run(S, 2);
  expect(t1.ac).toBe(null);
  expect(SIM.teamAt(S, t1).x).toBeCloseTo(t1.x, 3);
});

/* ------------------------------------------------------------------ the whole deck: stage 3 */
test('the waist catapults launch along the landing area, and whoever is on one fouls it', () => {
  const S = deck(['K1!', 'P108!'], null, { open: true });
  expect(Object.keys(DECK.cats)).toEqual(['C1', 'C2', 'C3', 'C4']);
  expect(DECK.cats.C3.hold, 'nowhere to wait behind a waist catapult').toBe(null);
  SIM.order(S, 0, 'C3');
  SIM.order(S, 1, 'C3');
  expect(S.ac[1].order, 'the second waits where it stands').toMatchObject({ to: 'C3', why: 'occupied' });
  let fouled = false,
    side = 0;
  run(S, 150, () => {
    if (S.ac[0].state === 'hookup' && SIM.foul(S).includes(S.ac[0])) fouled = true;
    if (S.ac[0].state === 'stroke') side = Math.min(side, S.ac[0].y);
  });
  expect(fouled, 'on the catapult it stands on the landing area').toBe(true);
  expect(side, 'and it goes off over the port side, down the angle').toBeLessThan(DECK.nodes.C3.y - 4);
  expect(S.ac.map(a => a.state)).toEqual(['airborne', 'airborne']);
  expect(S.log.filter(l => l.text.includes('airborne off catapult 3')).length).toBe(2);
  /* two side by side, both away */
  const T = deck(['K1!', 'P108!'], null, { open: true });
  SIM.order(T, 0, 'C4');
  run(T, 12);
  SIM.order(T, 1, 'C3');
  run(T, 120);
  expect(T.ac.map(a => a.state)).toEqual(['airborne', 'airborne']);
  expect(T.score.crunches).toBe(0);
});

test('an aircraft with nobody in it is towed, and a push back needs a tractor too: there are only so many', () => {
  const S = deck([{ at: 'S98' }, { at: 'S128' }, 'K1'], null, { open: true, tugs: 1 });
  expect(S.ac.map(a => a.pilot)).toEqual([false, false, true]);
  expect(SIM.tugsFree(S)).toBe(1);
  SIM.order(S, 0, 'H1');
  expect([S.ac[0].state, S.ac[0].tug, S.ac[0].move.tug]).toEqual(['moving', true, true]);
  expect(SIM.tugsFree(S)).toBe(0);
  /* the second has to wait for the tractor */
  SIM.order(S, 1, 'H2');
  expect(S.ac[1].order).toMatchObject({ to: 'H2', why: 'tractor' });
  expect(SIM.check(S, 1, 'H2')).toMatchObject({ ok: false, why: 'tractor' });
  /* one with a pilot goes nose first without one — but not back into a place at the edge */
  expect(SIM.check(S, 2, 'B5').ok).toBe(true);
  expect(SIM.preview(S, 2, 'B5').mv.tug).toBe(false);
  expect(SIM.preview(S, 2, 'S221').mv.tug).toBe(true);
  expect(SIM.check(S, 2, 'S221')).toMatchObject({ ok: false, why: 'tractor' });
  run(S, S.ac[0].move.total + 2);
  expect([S.ac[0].at, S.ac[0].tug]).toEqual(['H1', false]);
  expect([S.ac[1].state, S.ac[1].tug], 'the tractor is free: the one that waited has it').toEqual(['moving', true]);
  expect(SIM.tugsFree(S)).toBe(0);
});

test('pilots man up five minutes before their window: until then an aircraft is towed and does not launch', () => {
  const S = deck([{ at: 'H1', event: 1 }], { open: 400, close: 900 }, { open: true });
  const a = S.ac[0];
  expect(a.pilot).toBe(false);
  SIM.order(S, 0, 'C1');
  expect(a.move.tug, 'towed onto the catapult').toBe(true);
  run(S, 60);
  expect([a.state, a.why]).toEqual(['ready', 'no pilot']);
  run(S, 45);
  expect(a.pilot, 'five minutes before the window').toBe(true);
  expect(S.log.some(l => l.text.includes('manning up for launch 1'))).toBe(true);
  expect(a.why).toContain('launch time');
  run(S, 300);
  expect(a.state).toBe('airborne');
  /* one that has landed and does not fly again: its pilot gets out where it first stops */
  const T = deck([{ eta: 30, fuel: 5 }], null, { open: true });
  SIM.order(T, 0, 'H1');
  run(T, 45);
  expect([T.ac[0].state, T.ac[0].pilot, T.ac[0].tug]).toEqual(['moving', true, false]);
  run(T, 60);
  expect([T.ac[0].at, T.ac[0].pilot]).toEqual(['H1', false]);
  SIM.order(T, 0, 'B1');
  expect(T.ac[0].move.tug).toBe(true);
});

test('a place is kept for the order that waits for it', () => {
  const S = deck(['K2', 'K1', 'S98'], null, { open: true });
  SIM.order(S, 0, 'S221');
  expect(S.ac[0].order, 'the head of the pack is in its way').toMatchObject({ to: 'S221', why: 'blocked' });
  expect(SIM.keptFor(S, 'S221')).toBe(S.ac[0]);
  expect(SIM.free(S, 'S221', S.ac[2])).toBe(false);
  expect(SIM.reach(S, 2).S221, 'not offered to anybody else').toBeUndefined();
  SIM.order(S, 2, 'S221');
  expect(S.ac[2].order).toMatchObject({ to: 'S221', why: 'occupied' });
  run(S, 20);
  expect(S.ac[2].at, 'it does not take the place').toBe('S98');
  /* a catapult is kept for nobody: they queue */
  expect(SIM.keptFor(S, 'C1')).toBe(null);
  /* the first order taken back, the second gets the place */
  SIM.cancel(S, 0);
  run(S, 90);
  expect(S.ac[2].at).toBe('S221');
  /* a place promised to one in the air is not promised twice */
  const T = deck(
    [
      { eta: 60, fuel: 5 },
      { eta: 120, fuel: 5 },
    ],
    null,
    { open: true }
  );
  expect(SIM.order(T, 0, 'B4').ok).toBe(true);
  expect(SIM.order(T, 1, 'B4')).toMatchObject({ ok: false });
  expect(SIM.order(T, 1, 'B3').ok).toBe(true);
});

test('orders for after: park, be fuelled and armed, then to the catapult by itself', () => {
  const S = deck([{ at: 'K1', event: 1, fuel: 2, arm: 0 }], null, { open: true });
  const a = S.ac[0];
  SIM.order(S, 0, 'S200');
  expect(SIM.order(S, 0, 'C1', { then: true })).toMatchObject({ ok: true, queued: true });
  expect(a.queue).toEqual(['C1']);
  run(S, 90);
  expect([a.at, a.order, a.queue], 'not fit yet: it stays where the crews work').toEqual(['S200', null, ['C1']]);
  let waited = true;
  run(S, 200, () => {
    if (a.state === 'moving' && a.at !== 'S200' && !SIM.fit(a)) waited = false;
  });
  expect(waited, 'it left for the catapult only once it was fit').toBe(true);
  expect(a.state).toBe('airborne');
  /* several in turn; a plain order or X takes them all back */
  const T = deck(['S98'], null, { open: true });
  SIM.order(T, 0, 'S128');
  SIM.order(T, 0, 'S168', { then: true });
  SIM.order(T, 0, 'HANGAR', { then: true });
  expect(T.ac[0].queue).toEqual(['S168', 'HANGAR']);
  run(T, 300);
  expect(T.ac[0].state).toBe('hangar');
  SIM.order(T, 0, 'E2');
  SIM.order(T, 0, 'S200', { then: true });
  SIM.order(T, 0, 'S210', { then: true });
  SIM.cancel(T, 0);
  expect([T.ac[0].order, T.ac[0].queue]).toEqual([null, []]);
  SIM.order(T, 0, 'E2');
  SIM.order(T, 0, 'S200', { then: true });
  SIM.order(T, 0, 'E3');
  expect(T.ac[0].queue, 'a plain order starts anew').toEqual([]);
});

test('the spare takes the place of the listed aircraft that is least ready, and that one is the spare from then on', () => {
  const S = deck([
    { at: 'S200', event: 1 },
    { at: 'S210', event: 1, fuel: 2, arm: 0 },
    { at: 'H1', spare: true },
  ]);
  SIM.order(S, 2, 'C1');
  run(S, 40);
  expect(S.ac[2].state).toBe('airborne');
  expect(S.ac.map(a => [a.event, a.spare])).toEqual([
    [1, false],
    [0, true],
    [1, false],
  ]);
  expect(S.log.some(l => l.text.includes(`${S.ac[2].modex} flies in place of ${S.ac[1].modex}`))).toBe(true);
});

/* ------------------------------------------------------------------ the elevators */
test('an elevator takes an aircraft below and brings one up; while it is away its place is a hole', () => {
  const K = SIM.K,
    S = deck(['S200', { below: true }, { below: true }], null, { open: true });
  expect(S.ac[1].bay).toBe(0);
  expect(SIM.reach(S, 0).HANGAR.ok).toBe(true);
  expect(SIM.preview(S, 0, 'HANGAR').lift).toBe('E2');
  SIM.order(S, 0, 'HANGAR');
  expect(S.ac[0].move.to).toBe('E2');
  run(S, 60);
  expect(S.ac[0].state).toBe('lift');
  expect(S.lift.E2.phase).not.toBe('idle');
  expect(SIM.free(S, 'E2')).toBe(false);
  expect(SIM.reach(S, 1).E2).toEqual({ ok: false, wait: true });
  /* the one below asks for this elevator meanwhile: it rides it up as soon as the other is off */
  SIM.order(S, 1, 'E2');
  expect(S.ac[1].order.why).toBe('occupied');
  run(S, K.LIFT + K.STOW);
  expect([S.ac[0].state, S.ac[0].bay]).toEqual(['hangar', 2]);
  expect(S.ac[1].state).toBe('lift');
  run(S, K.LIFT + K.STOW + 2);
  expect([S.ac[1].state, S.ac[1].at]).toEqual(['parked', 'E2']);
  expect(S.lift.E2.phase).toBe('idle');
  /* straight to a place on deck: by the elevator nearest to it, then on by itself */
  SIM.order(S, 2, 'S98');
  expect([S.ac[2].call, S.ac[2].after]).toEqual(['E3', 'S98']);
  run(S, 2 * K.LIFT + K.STOW + 60);
  expect(S.ac[2].at).toBe('S98');
  expect(S.ac[0].state).toBe('hangar');
});

test('the hangar holds so many and no more', () => {
  const S = deck(['E2', 'E3', { below: true }], null, { bays: 2, open: true });
  expect(SIM.order(S, 0, 'HANGAR').ok).toBe(true);
  expect(S.ac[0].state).toBe('lift');
  expect(SIM.order(S, 1, 'HANGAR')).toEqual({ ok: false, why: 'the hangar is full' });
  expect(SIM.reach(S, 1).HANGAR.ok).toBe(false);
});

/* ------------------------------------------------------------------ the recovery */
test('a foul deck waves the landing off; a clear one traps it', () => {
  let S = deck(['K2', { eta: 30, fuel: 5 }]);
  run(S, 25);
  expect(S.score.waveoffs).toBe(1);
  expect(S.ac[1].state).toBe('inbound');
  expect(S.ac[1].eta).toBeGreaterThan(100);
  expect(S.ac[1].fuel).toBeLessThan(4.3);
  expect(SIM.foul(S).map(a => a.modex)).toEqual([S.ac[0].modex]);

  S = deck(['S98', { eta: 30, fuel: 5 }]);
  SIM.order(S, 1, 'B4');
  expect(SIM.foul(S)).toEqual([]);
  run(S, 400);
  expect(S.score.waveoffs).toBe(0);
  expect(S.score.traps).toBe(1);
  expect(S.ac[1].at, 'it went where it was promised once unhooked').toBe('B4');
  expect(S.over).toBe(true);
});

test('an aircraft crossing the landing area fouls it; nobody may enter it under a landing', () => {
  let S = deck(['S98', { eta: 30, fuel: 5 }]);
  run(S, 12);
  SIM.order(S, 0, 'F77');
  run(S, 10);
  expect(S.score.waveoffs, 'on its way across when it mattered').toBe(1);

  S = deck(['F87', { eta: 30, fuel: 5 }]);
  run(S, 22);
  expect(S.ac[1].state).toBe('final');
  SIM.order(S, 0, 'K2');
  run(S, 4);
  expect(S.ac[0].state, 'held until the landing is over').toBe('parked');
  expect(S.ac[0].order.why).toBe('blocked');
  run(S, 60);
  expect(S.ac[0].at, 'then it goes').toBe('K2');
  expect(S.score.traps).toBe(1);
});

test('out of fuel for another pass, it is sent ashore', () => {
  const S = deck(['K2', { eta: 30, fuel: 2.5 }]);
  run(S, 25);
  expect(S.ac[1].state).toBe('diverted');
  expect(S.score.diverts).toBe(1);
  expect(S.score.points).toBe(-300);
});

/* ------------------------------------------------------------------ whole shifts */
test('the same seed and the same orders give the same shift', () => {
  const play = () => {
    const S = SIM.create(SCENARIO.cycle(SEED));
    run(S, 600, i => i % 5 === 0 && bot(G, S));
    return JSON.stringify([
      S.score,
      S.lift,
      S.ac.map(a => [a.modex, a.state, a.at, a.x, a.y, a.h, a.fuel, a.arm, a.bay]),
    ]);
  };
  expect(play()).toBe(play());
});

test('the first shift can be played clean: every launch on time, every landing on its first clear pass', () => {
  for (let seed = SEED; seed < SEED + 4; seed++) {
    const S = SIM.create(SCENARIO.first(seed)),
      bad = [];
    run(S, SIM.K.LIMIT, i => {
      if (i % 5 === 0) bot(G, S);
      if (i % 5 === 0 && bad.length < 3) bad.push(...told(S, touching(S)));
    });
    const c = S.score;
    expect(bad, 'seed ' + seed).toEqual([]);
    expect(
      { onTime: c.onTime, late: c.late, landed: c.traps, waveoffs: c.waveoffs, diverts: c.diverts, missed: c.missed },
      'seed ' + seed + ', over at ' + G.clockText(S.t)
    ).toEqual({ onTime: 6, late: 0, landed: 6, waveoffs: 0, diverts: 0, missed: 0 });
    expect(S.t, 'a shift of some ten minutes').toBeLessThan(17 * 60);
    expect(c.points).toBe(c.max);
  }
});

test('the whole cycle can be played clean: both launches on time, every landing, nothing bent', () => {
  for (let seed = SEED; seed < SEED + 4; seed++) {
    const sc = SCENARIO.cycle(seed),
      S = SIM.create(sc),
      bad = [];
    /* as the plan has it: six on deck for launch 1; three from below and three of the six that come back for
       launch 2, a spare below; one that comes back needs the hangar, one the deck crew */
    expect(S.ac.filter(a => a.event === 1).map(a => a.state)).toEqual(Array(6).fill('parked'));
    expect(
      S.ac
        .filter(a => a.event === 2)
        .map(a => a.state)
        .sort()
    ).toEqual(['hangar', 'hangar', 'hangar', 'inbound', 'inbound', 'inbound']);
    expect(S.ac.filter(a => a.spare).map(a => a.state)).toEqual(['hangar']);
    expect(
      sc.aircraft
        .filter(d => d.gripe)
        .map(d => d.gripe.kind + (d.event ? '!' : ''))
        .sort()[0]
    ).toBe('major!');
    expect(S.score.max).toBe(1800);
    const waist = new Set();
    run(S, S.limit, i => {
      if (i % 5 === 0) bot(G, S);
      if (i % 5 === 0 && bad.length < 3) bad.push(...told(S, touching(S)));
      for (const a of S.ac) if (a.state === 'stroke' && DECK.cats[a.at].waist) waist.add(a.id);
    });
    const c = S.score;
    expect(bad, 'seed ' + seed).toEqual([]);
    expect(
      { onTime: c.onTime, late: c.late, landed: c.traps, waveoffs: c.waveoffs, diverts: c.diverts, missed: c.missed },
      'seed ' + seed + ', over at ' + G.clockText(S.t)
    ).toEqual({ onTime: 12, late: 0, landed: 6, waveoffs: 0, diverts: 0, missed: 0 });
    expect(c.crunches).toBe(0);
    expect(c.points).toBe(c.max);
    expect(waist.size, 'out of the pack some went off the waist catapults').toBeGreaterThan(0);
  }
});

test('doing nothing loses the launch and the landings', () => {
  let S = SIM.create(SCENARIO.first(SEED));
  run(S, SIM.K.LIMIT);
  expect(S.over).toBe(true);
  expect(S.score.onTime + S.score.late).toBe(0);
  expect(S.score.traps).toBe(0);
  expect(S.score.missed).toBe(6);
  expect(S.score.points).toBeLessThan(0);

  S = SIM.create(SCENARIO.cycle(SEED));
  run(S, S.limit);
  expect(S.over).toBe(true);
  expect(S.t, 'it runs to the end of the second window').toBeGreaterThan(SCENARIO.CLOSE2);
  expect([S.score.onTime, S.score.traps, S.score.missed]).toEqual([0, 0, 12]);
});
