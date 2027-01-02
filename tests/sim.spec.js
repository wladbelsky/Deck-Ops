// The rules without a page: the deck's geometry, ways, collisions and holds, the elevators and the hangar, the crews,
// the launch, the landing, whole shifts.
const { test, expect } = require('@playwright/test');
const load = require('./support/pure'),
  bot = require('./support/bot');

const G = load(),
  { SIM, DECK, ROUTE, TYPES, GEOM, SCENARIO, TOW, MISSION } = G;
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
const rough = a => TYPES.foot(a.type, a.x, a.y, a.h, a.spread, 0);
const feet = a => TYPES.slim(a.type, a.x, a.y, a.h, a.spread, 0);
/* the pairs of aircraft on deck that touch (true shapes, no margin): [[a, b]] */
const touching = S => {
  const on = S.ac.filter(SIM.onDeck),
    bad = [];
  for (let i = 0; i < on.length; i++)
    for (let j = i + 1; j < on.length; j++)
      if (GEOM.touch(rough(on[i]), rough(on[j])) && GEOM.touch(feet(on[i]), feet(on[j]))) bad.push([on[i], on[j]]);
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
  expect(S.ac[0].why).toContain('launch window');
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
  expect(S.ac[0].why).toContain('not on the launch list');
  expect(S.ac[1].state).toBe('ready');
  expect(S.ac[1].why).toContain('track blocked by ' + S.ac[2].modex);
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
  expect(S.log.some(l => l.text.includes(`Launch 2 is next. Bring up ${S.ac[1].modex} for fuel`))).toBe(true);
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
  expect(S.ac[0].why).toBe('not fueled');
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
  let S = deck(['S98', { eta: 30, fuel: 5, gripe: { kind: 'minor', what: 'flat tire' } }], null, open);
  SIM.order(S, 1, 'S200');
  run(S, 60);
  expect(S.ac[1].down).toMatchObject({ kind: 'minor', what: 'flat tire' });
  expect(S.log.some(l => l.text.includes('needs repair on deck: flat tire'))).toBe(true);
  run(S, 160);
  expect(S.ac[1].at).toBe('S200');
  expect(S.ac[1].down, 'the deck crew has mended it').toBeNull();

  S = deck(['S98', { eta: 30, fuel: 5, gripe: { kind: 'major', what: 'radar failure' } }], null, open);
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
  S.ac[0].down = { kind: 'major', left: 150, what: 'radar failure' };
  SIM.order(S, 1, 'C1');
  SIM.order(S, 2, 'C2');
  run(S, 60);
  expect(S.ac[1].state).toBe('airborne');
  expect([S.ac[0].event, S.ac[1].event]).toEqual([0, 1]);
  expect(S.ac[2].state, 'one spare for one that is down').toBe('ready');
  expect(S.ac[2].why).toBe('no aircraft to replace');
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
  expect(S.log.filter(l => l.text.includes('launched from catapult 3')).length).toBe(2);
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

test('an aircraft that needs a tractor waits until it is there; let go, the tractor drives home', () => {
  const S = deck([{ at: 'S98' }], null, { open: true, tugs: 2 }),
    a = S.ac[0],
    was = [a.x, a.y];
  SIM.order(S, 0, 'H1');
  /* the nearest of the two: the one that stands further aft */
  expect([a.tug, a.tow]).toEqual([true, 1]);
  const wait = SIM.fetching(S, a);
  expect(wait).toBeGreaterThan(ROUTE.START);
  expect(a.move.segs[0].dur).toBeCloseTo(wait, 6);
  /* it comes nearer all the while, and the aircraft stands still until then */
  let far = Infinity;
  while (SIM.fetching(S, a) > 0.2) {
    const p = SIM.tugAt(S, 1),
      d = Math.hypot(p.x - a.x, p.y - a.y);
    expect(d).toBeLessThanOrEqual(far + 0.5);
    far = d;
    expect([a.x, a.y]).toEqual(was);
    SIM.tick(S);
  }
  expect(far).toBeLessThan(11);
  run(S, a.move.total);
  expect([a.at, a.tug, a.tow]).toEqual(['H1', false, -1]);
  /* told to go on at once: the tractor beside it takes it, with no more wait than for any move */
  SIM.order(S, 0, 'B1');
  expect(a.tow).toBe(1);
  expect(SIM.fetching(S, a)).toBeCloseTo(ROUTE.START, 6);
  run(S, a.move.total + 90);
  const home = SIM.tugAt(S, 1);
  expect([home.x, home.y]).toEqual([DECK.era.tugs.home[0] + DECK.era.tugs.row, DECK.era.tugs.home[1]]);
});

test('a tractor drives curves it can drive, round what stands on deck, and leads what it tows without a jerk', () => {
  const from = { x: 150, y: 20, h: 0 },
    to = { x: 90, y: -10, h: 2 },
    wall = GEOM.box(0, 0, 9, 9, 118, 4, 0.3),
    way = TOW.drive(from, to, { walls: [wall], on: DECK.outline }),
    a = way.at(0),
    b = way.at(1);
  expect(Math.hypot(a.x - from.x, a.y - from.y)).toBeLessThan(0.01);
  expect(Math.hypot(b.x - to.x, b.y - to.y) + (Math.abs(b.h - to.h) % (2 * Math.PI))).toBeLessThan(0.01);
  let was = way.at(0);
  for (let f = 0.002; f <= 1; f += 0.002) {
    const p = way.at(f),
      dx = p.x - was.x,
      dy = p.y - was.y;
    expect(GEOM.inside(wall, p.x, p.y)).toBe(false);
    /* where it looks, never to the side; a turn as tight as its wheels allow and no tighter */
    expect(Math.abs(dy * Math.cos(p.h) - dx * Math.sin(p.h))).toBeLessThan(0.03);
    expect(Math.abs(p.h - was.h)).toBeLessThan(Math.hypot(dx, dy) / 4 + 0.01);
    was = { ...p };
  }
  /* before what it tows: from step to step never more than it can drive, and never folded up against the bar */
  const S = deck([{ at: 'K2' }], null, { open: true });
  SIM.order(S, 0, 'S98');
  const mv = S.ac[0].move,
    tr = TOW.track(mv);
  let last = null;
  for (let t = 0; t <= mv.total; t += 0.1) {
    const p = ROUTE.poseAt(mv, t),
      q = TOW.pose(tr, t, p.x, p.y, p.h);
    expect(Math.abs(q.bar)).toBeLessThan(Math.PI / 2);
    if (last) expect(Math.hypot(q.x - last.x, q.y - last.y)).toBeLessThan(0.9);
    last = q;
  }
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
  expect(S.log.some(l => l.text.includes('boarding for launch 1'))).toBe(true);
  expect(a.why).toContain('launch window');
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

test('orders for after: park, be fueled and armed, then to the catapult by itself', () => {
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

test('a new order to one under way takes the place of the old: it turns from where it is', () => {
  const S = deck(['K1'], null, { open: true }),
    a = S.ac[0];
  SIM.order(S, 0, 'B5');
  run(S, 12);
  expect([a.state, a.move.to]).toEqual(['moving', 'B5']);
  const x = a.x;
  /* where it could turn to now is what the board is told */
  expect(SIM.reach(S, 0).H1).toMatchObject({ ok: true });
  expect(SIM.preview(S, 0, 'H1')).toMatchObject({ ok: true });
  expect(SIM.preview(S, 0, 'H1').later).toBeUndefined();
  expect(SIM.order(S, 0, 'H1')).toMatchObject({ ok: true, turned: true });
  expect([a.state, a.move.to, a.order], 'no order left to wait').toEqual(['moving', 'H1', null]);
  expect(Math.abs(a.x - x), 'from where it is').toBeLessThan(0.01);
  let b5 = false;
  run(S, 60, () => {
    if (a.at === 'B5') b5 = true;
  });
  expect(b5, 'it never went to the first place').toBe(false);
  expect([a.state, a.at]).toEqual(['parked', 'H1']);
  /* sent below while under way: straight to an elevator from where it is */
  SIM.order(S, 0, 'B1');
  run(S, 6);
  SIM.order(S, 0, 'HANGAR');
  expect([a.state, DECK.nodes[a.move.to].kind, a.below, a.order]).toEqual(['moving', 'lift', true, null]);
  run(S, 120);
  expect(a.state).toBe('hangar');
  /* the new place is taken: it goes on to where it was going, and the order waits for it there */
  const T = deck(['K1', 'H1'], null, { open: true }),
    b = T.ac[0];
  SIM.order(T, 0, 'B5');
  run(T, 12);
  expect(SIM.order(T, 0, 'H1')).toMatchObject({ ok: true, turned: false });
  expect([b.state, b.move.to, b.order.to, b.order.why]).toEqual(['moving', 'B5', 'H1', 'occupied']);
  run(T, 60);
  expect([b.at, b.order.to]).toEqual(['B5', 'H1']);
  /* an order for after is still an order for after */
  SIM.cancel(T, 0);
  SIM.order(T, 0, 'B6');
  run(T, 3);
  SIM.order(T, 0, 'B7', { then: true });
  expect([b.move.to, b.queue]).toEqual(['B6', ['B7']]);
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
  expect(S.log.some(l => l.text.includes(`Spare ${S.ac[2].modex} replaces ${S.ac[1].modex}`))).toBe(true);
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
  /* (into the free bay nearest to the elevator) */
  expect([S.ac[0].state, S.ac[0].bay]).toEqual(['hangar', 6]);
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
  /* (four shifts, 48 launches: one of them may go some seconds after its window has closed) */
  let late = 0;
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
      { off: c.onTime + c.late, landed: c.traps, waveoffs: c.waveoffs, diverts: c.diverts, missed: c.missed },
      'seed ' + seed + ', over at ' + G.clockText(S.t)
    ).toEqual({ off: 12, landed: 6, waveoffs: 0, diverts: 0, missed: 0 });
    expect(c.crunches).toBe(0);
    expect(c.points).toBe(c.max - 50 * c.late);
    late += c.late;
    expect(waist.size, 'out of the pack some went off the waist catapults').toBeGreaterThan(0);
  }
  expect(late).toBeLessThanOrEqual(1);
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

/* ------------------------------------------------------------------ the air plan and the sky: stage 4 */
/* a deck with an air plan of its own: events as SIM.create takes them, aircraft with a pilot in each */
const plan = (events, aircraft, more) =>
  SIM.create({
    seed: SEED,
    open: true,
    events,
    ...more,
    aircraft: aircraft.map((d, i) => ({ modex: 500 + i, group: d.eta ? 'recover' : 'stay', pilot: true, ...d })),
  });

test('the generator of a day: every launch comes back after the next one and flies again two launches later', () => {
  expect(SCENARIO.day(3, 3)).toEqual(SCENARIO.day(3, 3));
  expect(JSON.stringify(SCENARIO.day(3, 3))).not.toBe(JSON.stringify(SCENARIO.day(4, 3)));
  expect([SCENARIO.day(1).events.length, SCENARIO.day(1, 9).events.length, SCENARIO.day(1, 1).events.length]).toEqual([
    2, 8, 1,
  ]);
  for (const n of [2, 3, 4, 6, 8]) {
    const sc = SCENARIO.day(SEED, n),
      S = SIM.create(sc),
      ev = sc.events;
    expect(ev.length).toBe(n);
    ev.forEach((e, i) => {
      expect(e.close).toBeGreaterThan(e.open);
      expect(e.end).toBeGreaterThan(e.close);
      /* it comes back after the next launch's window has opened, and is all down before the launch after that */
      if (i < n - 1) expect(e.back).toBeGreaterThan(ev[i + 1].open);
      else expect(e.back).toBeUndefined();
      if (i < n - 2) expect(e.back + 6 * 60).toBeLessThanOrEqual(ev[i + 2].open);
      expect(sc.aircraft.filter(d => d.plan && d.plan.includes(i + 1)).length, 'six a launch').toBe(6);
      expect(sc.aircraft.filter(d => (d.tanker || []).includes(i + 1)).length, 'one tanker a launch').toBe(1);
      expect(S.ac[S.events[i].tanker].plan).toContain(i + 1);
    });
    /* nobody is listed for two launches in a row, and whoever comes back knows what it comes back with */
    for (const d of sc.aircraft) {
      const p = d.plan || [];
      for (let k = 1; k < p.length; k++) expect(p[k] - p[k - 1]).toBeGreaterThanOrEqual(2);
      for (const e of p) if (e < n && !d.eta) expect(d.sorties[e].fuel).toBeGreaterThan(SIM.K.BINGO + SIM.K.PASS);
    }
    expect(S.score.max, 'a launch for every listing, a landing for everybody who comes back').toBe(
      100 * (6 * n + 6 + 6 * (n - 1))
    );
    expect(sc.wind.room).toBeGreaterThanOrEqual(780);
    expect(S.ship.fox).toBe(false);
    expect(SIM.wod(S).ok, 'off the wind when the day begins').toBe(false);
  }
});

test('an aircraft comes back with its launch, who flies again first and the tanker last, and flies again', () => {
  const S = plan(
    [
      { open: 0, close: 200, end: 300, back: 400 },
      { open: 500, close: 1200, end: 1300 },
    ],
    [
      { at: 'H1', plan: [1, 2], sorties: { 1: { fuel: 4.8, gripe: null } } },
      { at: 'H2', plan: [1], sorties: { 1: { fuel: 3.9, gripe: { kind: 'minor', what: 'flat tire' } } } },
      { at: 'B5', plan: [1], tanker: [1], sorties: { 1: { fuel: 3.2 } } },
    ],
    /* (a seed with which nobody misses the wires) */
    { seed: SEED + 1 }
  );
  const [a, b, t] = S.ac;
  expect(S.score.max).toBe(100 * (4 + 3));
  expect(S.events[0].tanker).toBe(2);
  SIM.order(S, 2, 'C2');
  SIM.order(S, 0, 'C1');
  run(S, 40);
  SIM.order(S, 1, 'C1');
  run(S, 90);
  expect(S.ac.map(x => [x.state, x.flew, x.rec])).toEqual([
    ['airborne', 1, 1],
    ['airborne', 1, 1],
    ['airborne', 1, 1],
  ]);
  expect(S.ac.every(x => SIM.away(S, x) && SIM.flown(x))).toBe(true);
  expect(SIM.tanker(S), 'its own tanker is overhead').toBe(S.events[0]);
  expect(S.events[0].score).toEqual({ onTime: 3, late: 0, missed: 0 });
  /* called into the stack two and a half minutes before the event's time */
  run(S, 400 - SIM.K.CALL - S.t - 1);
  expect(a.state).toBe('airborne');
  run(S, 2);
  expect([b.state, a.state, t.state]).toEqual(['inbound', 'inbound', 'inbound']);
  expect([a.eta, b.eta, t.eta], 'who flies again first, the tanker last').toEqual([400, 460, 520]);
  expect(b.fuel).toBeCloseTo(3.9, 1);
  expect(a.arm, 'what it carried is gone').toBe(0);
  expect(S.log.some(l => l.text.includes('Landings 1: 3 aircraft returning'))).toBe(true);
  expect(SIM.tanker(S), 'the tanker is in the stack itself now').toBe(null);
  /* each is told where to go once it is down */
  SIM.order(S, 0, 'H1');
  SIM.order(S, 1, 'S128');
  SIM.order(S, 2, 'S98');
  /* (long enough for one that misses the wires to come round again) */
  run(S, 500);
  expect(S.ac.map(x => [x.state, x.at, x.event])).toEqual([
    ['parked', 'H1', 2],
    ['parked', 'S128', 0],
    ['parked', 'S98', 0],
  ]);
  expect(b.pilot, 'it does not fly again: nobody stays in it').toBe(false);
  expect(S.recs[1]).toMatchObject({ traps: 3, waveoffs: 0 });
  /* the one that flies again is fueled and armed where it stands, and goes with launch 2 */
  expect(SIM.flown(a)).toBe(false);
  run(S, 200);
  expect(SIM.fit(a)).toBe(true);
  SIM.order(S, 0, 'C1');
  run(S, 60);
  expect([a.state, a.flew, SIM.away(S, a)], 'launch 2 does not come back in this shift').toEqual([
    'airborne',
    2,
    false,
  ]);
  expect(S.score).toMatchObject({ onTime: 4, traps: 3, missed: 0, points: 700 });
});

test('whoever has not flown a launch when it ends has missed it, and is listed for its next one', () => {
  const S = plan(
    [
      { open: 0, close: 100, end: 150 },
      { open: 300, close: 600, end: 700 },
    ],
    [
      { at: 'S200', plan: [1, 2] },
      { at: 'S210', plan: [1] },
    ]
  );
  run(S, 149);
  expect(S.score.missed).toBe(0);
  run(S, 3);
  expect(S.ac.map(a => a.event)).toEqual([2, 0]);
  expect([S.score.missed, S.events[0].score.missed, S.score.points]).toEqual([2, 2, -200]);
  expect(S.log.filter(l => l.text.includes('missed launch 1')).length).toBe(2);
  /* after the window but before the end it is late, not missed */
  const T = plan([{ open: 0, close: 30, end: 150 }], [{ at: 'H1', plan: [1] }]);
  run(T, 40);
  SIM.order(T, 0, 'C1');
  run(T, 60);
  expect(T.score).toMatchObject({ late: 1, missed: 0 });
});

test('the tanker saves one that is out of fuel for another pass; without it, it goes ashore', () => {
  const sky = up =>
    plan(
      [{ open: 0, close: 900 }],
      [
        { at: up ? 'H1' : 'S221', plan: [1], tanker: [1] },
        { at: 'K1', pilot: false },
        { eta: 60, fuel: 2.6 },
        { eta: 120, fuel: 5 },
      ]
    );
  /* the head of the pack fouls the landing area: the first landing is waved off with too little left */
  let S = sky(true);
  SIM.order(S, 0, 'C1');
  run(S, 55);
  expect(S.ac[0].state).toBe('airborne');
  expect(SIM.tanker(S)).toBe(S.events[0]);
  expect([S.ac[2].state, S.score.waveoffs, S.score.diverts, S.score.tanked]).toEqual(['inbound', 1, 0, 1]);
  expect(S.ac[2].fuel).toBeCloseTo(2.6 - SIM.K.PASS + SIM.K.SIP - 50 * SIM.K.BURN, 1);
  expect(S.ac[2].eta, 'it lands last').toBeGreaterThanOrEqual(120 + SIM.K.GAP);
  expect(S.events[0].give).toBeCloseTo(SIM.K.GIVE - SIM.K.SIP, 5);
  expect(S.log.some(l => l.text.includes('is refueling from tanker'))).toBe(true);
  /* sent there by hand: the tanker gives until it has no more */
  expect(SIM.tank(S, 3)).toEqual({ ok: true });
  expect(SIM.tank(S, 3), 'two sips and a bit is all it has').toMatchObject({ ok: false });
  expect(SIM.tank(S, 0), 'only one that is in the stack').toMatchObject({ ok: false });
  /* no tanker in the air */
  S = sky(false);
  run(S, 55);
  expect(SIM.tanker(S)).toBe(null);
  expect([S.ac[2].state, S.score.diverts, S.score.tanked]).toEqual(['diverted', 1, 0]);
  expect(SIM.tank(S, 3)).toEqual({ ok: false, why: 'no tanker with fuel in the air' });
});

test('the stack can be told to wait: everybody comes later and burns fuel for it', () => {
  const S = plan(
    [{ open: 0, close: 900 }],
    [
      { eta: 200, fuel: 4 },
      { eta: 260, fuel: 2.3 },
    ]
  );
  expect(SIM.delta(S), 'one of them has no fuel to wait with').toMatchObject({ ok: false });
  S.ac[1].fuel = 3;
  expect(SIM.delta(S)).toEqual({ ok: true });
  expect(S.ac.map(a => a.eta)).toEqual([200 + SIM.K.DELTA, 260 + SIM.K.DELTA]);
  expect(S.ac[0].fuel).toBeCloseTo(4 - SIM.K.HOLD, 5);
  expect(S.score.deltas).toBe(1);
  run(S, 200 + SIM.K.DELTA + 10);
  expect(S.ac[0].state).toBe('parked');
  const T = plan([{ open: 0, close: 900 }], [{ at: 'S200' }]);
  expect(SIM.delta(T)).toEqual({ ok: false, why: 'no aircraft waiting to land' });
});

test('nothing launches and nothing lands without wind over the deck; the ship holds the flying course only so long', () => {
  const wind = { from: 300, kt: 12, base: 30, room: 200 },
    S = plan(
      [{ open: 0, close: 900 }],
      [
        { at: 'H1', plan: [1] },
        { eta: 130, fuel: 5 },
        { eta: 420, fuel: 5 },
      ],
      { wind }
    );
  expect(SIM.wod(S)).toMatchObject({ ok: false });
  expect(Math.abs(SIM.wod(S).cross), 'the wind is across the deck').toBeGreaterThan(SIM.K.CROSS);
  SIM.order(S, 0, 'C1');
  run(S, 40);
  expect([S.ac[0].state, S.ac[0].why]).toEqual(['ready', 'no wind over the deck']);
  /* the turn takes its time: 90° at two degrees a second */
  expect(SIM.steer(S, true)).toEqual({ ok: true });
  run(S, 20);
  expect(S.ship.h).toBeCloseTo(350, 0);
  expect(S.ac[0].state).toBe('ready');
  run(S, 25);
  expect(S.ac[0].state, 'into the wind: it goes').toBe('airborne');
  expect(SIM.wod(S).head).toBeGreaterThan(SIM.K.WOD);
  /* a landing with the ship into the wind; nobody turns the ship under it */
  run(S, 122.5 - S.t);
  expect(S.ac[1].state).toBe('final');
  expect(SIM.steer(S, false)).toMatchObject({ ok: false });
  run(S, 20);
  expect(S.ac[1].state).toBe('parked');
  SIM.order(S, 1, 'S221');
  expect(SIM.steer(S, false)).toEqual({ ok: true });
  expect(S.ship.room).toBeLessThan(200 - 95);
  /* off the wind the room is won back fast, to the most there is */
  run(S, 30);
  expect(S.ship.room).toBe(200);
  /* held too long: the bridge turns away by itself, and may not come back at once */
  SIM.steer(S, true);
  run(S, 205);
  expect([S.ship.fox, S.ship.lock]).toEqual([false, true]);
  expect(S.log.some(l => l.text.includes('Out of sea room'))).toBe(true);
  expect(SIM.steer(S, true)).toEqual({ ok: false, why: 'no sea room' });
  /* the landing that comes now finds no wind: waved off */
  run(S, 420 - SIM.K.DECIDE - S.t + 1);
  expect([S.ac[2].state, S.score.waveoffs]).toEqual(['inbound', 1]);
  expect(S.log.some(l => l.text.includes(S.ac[2].modex + ' waved off: no wind over the deck'))).toBe(true);
  run(S, 30);
  expect(S.ship.lock).toBe(false);
  expect(SIM.steer(S, true)).toEqual({ ok: true });
  /* a shift without a bridge has the wind it needs */
  expect(SIM.wod(deck(['K1'])).ok).toBe(true);
  expect(SIM.steer(deck(['K1']), true)).toMatchObject({ ok: false });
});

test('a day can be played clean: every launch, every landing, the wind and the sea room minded', () => {
  for (const [seed, n] of [
    [SEED, 2],
    [SEED + 1, 2],
    [SEED + 2, 2],
    [SEED + 3, 2],
    [SEED, 3],
    [SEED + 1, 3],
  ]) {
    const S = SIM.create(SCENARIO.day(seed, n)),
      bad = [];
    let nowind = 0;
    run(S, S.limit, i => {
      if (i % 5 === 0) bot(G, S);
      if (i % 5 === 0 && bad.length < 3) bad.push(...told(S, touching(S)));
    });
    for (const l of S.log) if (l.text.includes('Out of sea room')) nowind++;
    const c = S.score,
      what = `seed ${seed}, ${n} launches, over at ${G.clockText(S.t)}`;
    expect(bad, what).toEqual([]);
    expect(
      { onTime: c.onTime, late: c.late, landed: c.traps, waveoffs: c.waveoffs, diverts: c.diverts, missed: c.missed },
      what
    ).toEqual({ onTime: 6 * n, late: 0, landed: 6 * n, waveoffs: c.waveoffs, diverts: 0, missed: 0 });
    /* (a wave-off in a day is the handler's own slip: the balance runs count them) */
    expect(c.waveoffs, what).toBeLessThanOrEqual(1);
    expect([c.crunches, c.points], what).toEqual([0, c.max - 50 * c.waveoffs]);
    expect(S.t, 'it ends by itself when the last recovery is aboard').toBeLessThan(S.limit);
    expect(S.events.map(e => e.score.onTime)).toEqual(Array(n).fill(6));
    expect(Object.values(S.recs).map(r => r.traps)).toEqual(Array(n).fill(6));
  }
});

/* ------------------------------------------------------------------ what goes wrong: stage 5 */
const radio = (S, text) => S.log.some(l => l.text.includes(text));

test('a catapult that is down launches nobody until it is up again', () => {
  const S = deck(['H1!'], null, { troubles: [{ kind: 'cat', t: 5, cat: 'C1', for: 60 }] });
  SIM.order(S, 0, 'C1');
  run(S, 50);
  expect(S.catDown.C1).toBe(65);
  expect([S.ac[0].state, S.ac[0].why]).toEqual(['ready', 'catapult out of order']);
  expect(radio(S, 'Catapult 1 is out of order until 1:05')).toBe(true);
  run(S, 20);
  expect(S.ac[0].state).toBe('airborne');
  expect(S.catDown.C1).toBeUndefined();
  expect(radio(S, 'Catapult 1 is working again')).toBe(true);
});

test('an elevator out of order takes nobody down or up; the way below is by another one', () => {
  const S = deck(['S168', { below: true }, 'E2'], null, {
    open: true,
    troubles: [{ kind: 'lift', t: 1, lift: 'E2', for: 80 }],
  });
  run(S, 2);
  expect(S.lift.E2.down).toBe(81);
  /* the one that stands on it stays up; the one at the edge is sent to another elevator */
  expect(SIM.check(S, 2, 'HANGAR').ok).toBe(true);
  expect(SIM.check(S, 0, 'HANGAR').to).not.toBe('E2');
  /* from below it waits for it */
  expect(SIM.check(S, 1, 'E2').ok).toBe(false);
  expect(SIM.reach(S, 1).E2).toMatchObject({ ok: false });
  SIM.order(S, 2, 'S128');
  run(S, 30);
  SIM.order(S, 1, 'E2');
  run(S, 20);
  expect([S.ac[1].state, S.ac[1].order.why]).toEqual(['hangar', 'out of order']);
  run(S, 80);
  expect([S.ac[1].state, S.ac[1].at]).toEqual(['parked', 'E2']);
  expect(radio(S, 'Elevator 2 is working again')).toBe(true);
});

test('one that will not start is towed off its catapult, mended at the edge, and goes then', () => {
  const S = plan(
    [{ open: 0, close: 900 }],
    [
      { at: 'H1', plan: [1] },
      { at: 'H2', plan: [1] },
    ],
    { troubles: [{ kind: 'dud', t: 0, event: 1, nth: 1 }] }
  );
  SIM.order(S, 0, 'C1');
  run(S, 12);
  SIM.order(S, 1, 'C2');
  run(S, 40);
  const a = S.ac[0];
  expect([a.state, a.why, a.dead, a.down.what]).toEqual(['ready', 'needs repair', true, 'engine fault']);
  expect(S.ac[1].state, 'only the first of them').toBe('airborne');
  expect(radio(S, `${a.modex} has an engine fault on catapult 1`)).toBe(true);
  /* nobody mends it on the catapult; it does not run, so a tractor takes it */
  run(S, 100);
  expect(a.down.left).toBe(SIM.K.FIX.start);
  expect(SIM.preview(S, 0, 'S210').mv.tug).toBe(true);
  SIM.order(S, 0, 'S210');
  run(S, 3);
  expect([a.state, a.tug]).toEqual(['moving', true]);
  run(S, 160);
  expect([a.at, a.down, a.dead, a.pilot]).toEqual(['S210', null, false, true]);
  SIM.order(S, 0, 'C1');
  run(S, 80);
  expect(a.state).toBe('airborne');
  expect(S.score.onTime).toBe(2);
});

test('a burst tire keeps the aircraft in the wires, and then it is towed', () => {
  const S = deck([
    { eta: 30, fuel: 5, tire: true },
    { eta: 90, fuel: 5 },
  ]);
  run(S, 60);
  const a = S.ac[0];
  expect([a.state, a.dead, a.down.what]).toEqual(['trapped', true, 'burst tire']);
  expect(a.until).toBeCloseTo(33 + SIM.K.TIRE, 0);
  expect(radio(S, 'burst a tire on landing')).toBe(true);
  /* the next one finds the deck foul */
  run(S, 25);
  expect(S.score.waveoffs).toBe(1);
  expect(a.state).toBe('parked');
  SIM.order(S, 0, 'S168');
  run(S, 5);
  expect([a.state, a.tug]).toEqual(['moving', true]);
  /* the deck crew mends it where it is parked */
  run(S, 200);
  expect([a.at, a.down, a.dead]).toEqual(['S168', null, false]);
});

test('a weapon that did not release: not below, and made safe only at the edge', () => {
  const S = deck([{ eta: 30, fuel: 5, hung: true }], null, { open: true }),
    a = S.ac[0];
  expect(SIM.order(S, 0, 'HANGAR'), 'asked while it is in the air').toMatchObject({ ok: false });
  run(S, 45);
  expect([a.state, a.at, a.hung]).toEqual(['parked', 'T', 1]);
  expect(radio(S, 'landed with a hung weapon')).toBe(true);
  expect(SIM.order(S, 0, 'HANGAR')).toMatchObject({ ok: false });
  expect(SIM.reach(S, 0).HANGAR.ok).toBe(false);
  /* in the pack nobody comes to it */
  SIM.order(S, 0, 'K1');
  run(S, 90);
  expect([a.at, a.hung]).toEqual(['K1', 1]);
  expect(S.crew.arm.every(m => m.ac === null)).toBe(true);
  SIM.order(S, 0, 'S128');
  run(S, 90);
  expect(a.at).toBe('S128');
  expect(S.crew.arm.some(m => m.ac === 0)).toBe(true);
  run(S, 75);
  expect(a.hung).toBe(0);
  expect(radio(S, `${a.modex}: weapon made safe`)).toBe(true);
  expect(SIM.order(S, 0, 'HANGAR')).toEqual({ ok: true });
});

test('emergency fuel: one of those in the air comes straight in, before its recovery', () => {
  const S = plan(
    [
      { open: 0, close: 200, end: 300, back: 900 },
      { open: 500, close: 1200, end: 1300 },
    ],
    [
      { at: 'H1', plan: [1], sorties: { 1: { fuel: 4.4 } } },
      { at: 'H2', plan: [1], sorties: { 1: { fuel: 4.2 } } },
    ],
    { troubles: [{ kind: 'fuel', t: 200, ac: 0 }] }
  );
  SIM.order(S, 0, 'C1');
  SIM.order(S, 1, 'C2');
  run(S, 199);
  expect(S.ac.map(a => a.state)).toEqual(['airborne', 'airborne']);
  run(S, 2);
  const a = S.ac[0];
  expect([a.state, a.eta, a.emerg, S.alarm]).toEqual(['inbound', 200 + SIM.K.EMERG, true, 1]);
  expect(a.fuel).toBeCloseTo(SIM.K.LOW, 1);
  expect(radio(S, `EMERGENCY FUEL: ${a.modex} lands at`)).toBe(true);
  expect(SIM.away(S, a)).toBe(false);
  run(S, 170);
  expect([a.state, S.score.traps]).toEqual(['parked', 1]);
  /* the rest of its launch comes back when the plan says */
  run(S, 900 - SIM.K.CALL - S.t + 1);
  expect([S.ac[1].state, S.ac[1].eta, S.recs[1].size]).toEqual(['inbound', 900, 2]);
  /* nobody to call: it never flew */
  const T = plan([{ open: 0, close: 200 }], [{ at: 'S200', plan: [1] }], { troubles: [{ kind: 'fuel', t: 5, ac: 0 }] });
  run(T, 10);
  expect([T.ac[0].state, T.alarm]).toEqual(['parked', 0]);
});

test('man overboard: nothing launches, and the stack waits for the search', () => {
  const S = deck(['H1!', { eta: 60, fuel: 5 }, { eta: 120, fuel: 5 }], null, {
    open: true,
    troubles: [{ kind: 'mob', t: 20, for: 60 }],
  });
  SIM.order(S, 0, 'C1');
  SIM.order(S, 1, 'S168');
  SIM.order(S, 2, 'S128');
  run(S, 45);
  expect([S.mob, S.alarm]).toEqual([80, 1]);
  expect([S.ac[0].state, S.ac[0].why]).toEqual(['ready', 'man overboard, no launches']);
  run(S, 10);
  /* the first of the stack was to be decided at 0:50: everybody comes 31 s later */
  expect(S.ac.slice(1).map(a => [a.state, a.eta])).toEqual([
    ['inbound', 91],
    ['inbound', 151],
  ]);
  expect(S.ac[1].fuel).toBeLessThan(5 - (31 / SIM.K.DELTA) * SIM.K.HOLD);
  expect(S.score.waveoffs).toBe(0);
  run(S, 30);
  expect([S.mob, S.ac[0].state]).toEqual([0, 'airborne']);
  expect(radio(S, 'Man rescued')).toBe(true);
  /* (long enough for one that misses the wires to come round again) */
  run(S, 300);
  expect([S.score.traps, S.score.waveoffs]).toEqual([2, 0]);
});

test('a fire: the aircraft burns where it is fueled, its neighbor is scorched unless it is taken away', () => {
  const fire = () =>
    plan(
      [{ open: 0, close: 900 }],
      [
        { at: 'S200', plan: [1], fuel: 2 },
        { at: 'S210', plan: [1] },
        { at: 'S128', plan: [1] },
      ],
      { troubles: [{ kind: 'fire', t: 10 }] }
    );
  let S = fire();
  run(S, 22);
  expect(S.fire, 'not before the fuel is pumped').toBe(null);
  run(S, 4);
  const a = S.ac[0],
    t0 = S.fire.t0;
  expect([S.fire.ac, a.burn, a.down.kind, S.alarm]).toEqual([0, true, 'major', 1]);
  expect(radio(S, `FIRE ON DECK: ${a.modex} at Corral 1`)).toBe(true);
  expect(SIM.order(S, 0, 'S168')).toEqual({ ok: false, why: 'on fire' });
  expect([SIM.nearFire(S, S.ac[1]), SIM.nearFire(S, S.ac[2])]).toEqual([true, false]);
  expect(
    S.crew.fuel.every(m => m.ac === null),
    'the fuel team is off it'
  ).toBe(true);
  expect(S.crew.fix[0].ac, 'the crash crew is on its way').toBe(0);
  /* left where it stands, the neighbor is scorched */
  run(S, t0 + SIM.K.SPREAD - S.t + 1);
  expect([S.ac[1].down.what, S.ac[2].down, S.score.scorched]).toEqual(['fire damage', null, 1]);
  run(S, 40);
  expect([S.fire, a.burn, a.down.what]).toEqual([null, false, 'fire damage']);
  expect(radio(S, 'The fire is out')).toBe(true);
  /* taken away in time, it is not */
  S = fire();
  run(S, 26);
  expect(SIM.order(S, 1, 'S168')).toEqual({ ok: true });
  run(S, 80);
  expect([S.fire, S.ac[1].down, S.score.scorched]).toEqual([null, null, 0]);
  /* with nobody to put it out it burns itself out */
  S = plan([{ open: 0, close: 900 }], [{ at: 'S200', plan: [1], fuel: 2 }], {
    troubles: [{ kind: 'fire', t: 10 }],
    crew: { fix: 0 },
  });
  run(S, 100);
  expect(!!S.fire).toBe(true);
  run(S, 100);
  expect(S.fire).toBe(null);
});

test('an alert launch: aircraft that were on no plan are to go at once', () => {
  const S = plan(
    [{ open: 0, close: 100, end: 150 }],
    [
      { at: 'S200', pilot: false },
      { at: 'S210', pilot: false },
      { at: 'H2', plan: [1] },
    ],
    { troubles: [{ kind: 'alert', t: 30, ac: [0, 1], n: 2, for: 120 }] }
  );
  run(S, 29);
  expect([S.events.length, S.score.max]).toEqual([1, 100]);
  run(S, 2);
  const ev = S.events[1];
  expect(ev).toMatchObject({ n: 2, alert: true, open: 30, close: 150, back: null });
  expect(S.ac.map(a => [a.event, a.pilot])).toEqual([
    [2, true],
    [2, true],
    [1, true],
  ]);
  expect([S.score.max, S.alarm]).toEqual([300, 1]);
  expect(radio(S, `ALERT: launch ${S.ac[0].modex} and ${S.ac[1].modex} within 2:00`)).toBe(true);
  SIM.order(S, 0, 'C1');
  run(S, 60);
  expect([S.ac[0].state, ev.score.onTime]).toEqual(['airborne', 1]);
  /* the other one never goes */
  run(S, 160);
  expect([S.ac[1].event, ev.score.missed, S.score.missed]).toEqual([0, 1, 2]);
  expect(radio(S, `${S.ac[1].modex} missed its urgent launch`)).toBe(true);
});

test('supplies by helicopter: its place has to be clear when it comes, and is its own for a while', () => {
  const sup = { troubles: [{ kind: 'helo', t: 200, place: 'B2', for: 60 }] };
  let S = deck(['H1!'], { open: 203, close: 900 }, sup);
  const h = S.ac[1];
  expect([S.ac.length, h.type, SIM.role(h), h.state]).toEqual([2, 'mh60', 'helo', 'airborne']);
  run(S, 19);
  expect(S.helo.told).toBe(false);
  run(S, 2);
  expect(
    radio(S, 'Supply helicopter lands on Bow 2 at 3:20. Clear the spot or choose another. It needs 1:00 to unload')
  ).toBe(true);
  expect(SIM.order(S, 1, 'HANGAR')).toMatchObject({ ok: false });
  SIM.order(S, 0, 'C1');
  run(S, 185);
  expect([h.state, h.at, S.helo.state, S.helo.until]).toEqual(['parked', 'B2', 'down', 260]);
  expect(SIM.free(S, 'B2', S.ac[0])).toBe(false);
  expect([S.ac[0].state, S.ac[0].why], 'nothing launches past it').toEqual(['ready', `track blocked by ${h.modex}`]);
  run(S, 60);
  expect([h.state, S.helo.state, S.ac[0].state, S.score.lost]).toEqual(['airborne', 'gone', 'airborne', 0]);
  /* its place is never cleared: the supplies go back */
  S = deck(['B2'], null, { ...sup, open: true });
  run(S, 205);
  expect(radio(S, 'Helicopter cannot land: Bow 2 is blocked')).toBe(true);
  run(S, 180);
  expect([S.helo.state, S.score.lost, S.score.points]).toEqual(['gone', 1, -100]);
});

/* (the user, 2027-01-02: "can we choose where helicopters land, too?") */
test('the helicopter with supplies lands where the player sends it, and where it was going to if nobody does', () => {
  const sup = { troubles: [{ kind: 'helo', t: 200, place: 'B2', for: 60 }], open: true },
    S = deck(['B2', 'S98'], null, sup),
    h = S.ac[2];
  run(S, 10);
  expect([SIM.guided(S, h), SIM.order(S, 2, 'S168').ok, SIM.reach(S, 2)], 'nobody has been told of it yet').toEqual([
    false,
    false,
    {},
  ]);
  run(S, 20);
  /* wherever its rotor has room, and to the spot it was going to, which has to be cleared */
  const to = SIM.reach(S, 2);
  expect([to.S168, to.B2, to.S98, to.C1, to.HANGAR]).toEqual([
    { ok: true, later: true },
    { ok: false, wait: true },
    undefined,
    undefined,
    undefined,
  ]);
  for (const p of ['S98', 'C1', 'HANGAR', 'E1']) expect(SIM.order(S, 2, p).ok, p).toBe(false);
  expect(S.helo.place).toBe('B2');
  expect([SIM.order(S, 2, 'S168').ok, S.helo.place]).toEqual([true, 'S168']);
  expect([SIM.order(S, 2, 'B2').ok, SIM.order(S, 2, 'S168').ok]).toEqual([true, true]);
  run(S, 171);
  expect([h.state, h.at, S.helo.state]).toEqual(['parked', 'S168', 'down']);
  expect(SIM.order(S, 2, 'B3').ok, 'it is down').toBe(false);
  run(S, 62);
  expect([S.helo.state, S.score.lost, S.score.crunches]).toEqual(['gone', 0, 0]);
});
test('a helicopter that hangs over a spot that is taken can be sent to another, and needs a moment to get there', () => {
  const S = deck(['B2'], null, { troubles: [{ kind: 'helo', t: 200, place: 'B2', for: 60 }], open: true }),
    h = S.ac[1];
  run(S, 210);
  expect([h.state, S.helo.late]).toEqual(['airborne', true]);
  expect(SIM.order(S, 1, 'S168').ok).toBe(true);
  run(S, 2);
  expect([h.state, S.helo.late]).toEqual(['airborne', false]);
  run(S, 15);
  expect([h.state, h.at, S.score.lost]).toEqual(['parked', 'S168', 0]);
});

test('rain, night and the sea: more landings miss the wires, and the deck works slower', () => {
  const wx = { night: true, sea: 2, squalls: [{ from: 0, to: 100 }] },
    S = plan(
      [{ open: 0, close: 900 }],
      [
        { at: 'S168', plan: [1], fuel: 2 },
        { at: 'H1', plan: [1] },
      ],
      { wx }
    ),
    T = plan(
      [{ open: 0, close: 900 }],
      [
        { at: 'S168', plan: [1], fuel: 2 },
        { at: 'H1', plan: [1] },
      ]
    );
  expect(SIM.weather(T)).toEqual({
    falls: false,
    snow: false,
    rain: false,
    night: false,
    sea: 0,
    bolter: SIM.K.BOLTER,
    work: 1,
  });
  const w = SIM.weather(S);
  expect([w.rain, w.night, w.sea]).toEqual([true, true, 2]);
  expect(w.bolter).toBeCloseTo(0.08 + 0.06 + 0.04 + 0.08, 5);
  expect(w.work).toBeCloseTo(0.55, 5);
  for (const X of [S, T]) SIM.order(X, 1, 'C1');
  run(S, 40);
  run(T, 40);
  /* the walk, the pump and the hook-up all take longer */
  expect(T.ac[0].fuel).toBeGreaterThan(S.ac[0].fuel + 1);
  expect([T.ac[1].state, S.ac[1].state]).toEqual(['airborne', 'hookup']);
  run(S, 70);
  expect(SIM.weather(S).work, 'the squall is over; it is still night').toBeCloseTo(0.8, 5);
});

test('what goes wrong is dealt by the difficulty, and the day itself stays the same', () => {
  const day = (h, n) => SCENARIO.day(SEED, n || 3, h),
    same = sc => JSON.stringify([sc.events, sc.wind, sc.aircraft.map(d => [d.modex, d.at, d.plan, d.tanker])]);
  expect(day(0).troubles).toBeUndefined();
  expect(JSON.stringify(day(0))).toBe(JSON.stringify(SCENARIO.day(SEED, 3)));
  expect(JSON.stringify(day(2))).toBe(JSON.stringify(day(2)));
  const light = ['cat', 'lift', 'dud'],
    all = light.concat('fuel', 'helo', 'mob', 'fire', 'alert');
  let harder = 0;
  for (let seed = SEED; seed < SEED + 6; seed++) {
    const tally = [1, 2, 3].map(h => {
      const sc = SCENARIO.day(seed, 3, h),
        base = SCENARIO.day(seed, 3, 0),
        marks = sc.aircraft.filter(d => d.tire || d.hung || Object.values(d.sorties || {}).some(o => o.tire || o.hung));
      expect(same(sc)).toBe(same(base));
      expect(sc.hard).toBe(h);
      for (const T of sc.troubles) expect(h > 1 ? all : light).toContain(T.kind);
      expect(sc.troubles.map(T => T.t)).toEqual(sc.troubles.map(T => T.t).sort((a, b) => a - b));
      expect(sc.troubles.length + marks.length).toBe(h + 2 + (h > 1 ? 1 : 0));
      expect(new Set(sc.troubles.map(T => T.kind)).size, 'each kind once').toBe(sc.troubles.length);
      expect(sc.wx.sea).toBeLessThanOrEqual(2);
      /* it can be played: the state is made, and whoever is named exists */
      const S = SIM.create(sc);
      for (const T of sc.troubles) {
        if (T.kind === 'fuel') expect(S.ac[T.ac].plan).not.toBe(null);
        if (T.kind === 'alert') expect(T.ac.map(i => sc.aircraft[i].idle)).toEqual([true, true]);
        if (T.kind === 'cat') expect(DECK.cats[T.cat]).toBeTruthy();
        if (T.kind === 'lift') expect(S.lift[T.lift]).toBeTruthy();
        if (T.kind === 'helo') expect(DECK.nodes[T.place].kind).toBe('bow');
      }
      return sc.troubles.length + marks.length;
    });
    if (tally[2] > tally[0]) harder++;
  }
  expect(harder).toBe(6);
});

test('a day with all that goes wrong is played through: nothing bent, nothing stuck, most of it flown', () => {
  for (const hard of [1, 2, 3])
    for (let seed = SEED; seed < SEED + 3; seed++) {
      const S = SIM.create(SCENARIO.day(seed, 2, hard)),
        bad = [];
      run(S, S.limit, i => {
        if (i % 5 === 0) bot(G, S);
        if (i % 5 === 0 && bad.length < 3) bad.push(...told(S, touching(S)));
      });
      const c = S.score,
        what = `seed ${seed}, difficulty ${hard}: ${JSON.stringify(c)}`;
      expect(bad, what).toEqual([]);
      expect([c.crunches, c.diverts, c.lost], what).toEqual([0, 0, 0]);
      expect(c.points, what).toBeGreaterThanOrEqual(0.7 * c.max);
      expect(S.t, what).toBeLessThan(S.limit);
      expect([S.fire, S.mob, Object.keys(S.catDown).length], what).toEqual([null, 0, 0]);
    }
});

/* --- the handler that plays by itself: stage 6 --- */

test('asking the handler what it would do changes nothing, and what it says is what it then does', () => {
  const { HANDLER } = G;
  for (const hard of [0, 3]) {
    const S = SIM.create(SCENARIO.day(SEED, 2, hard));
    let asked = 0,
      said = 0;
    run(S, 900, i => {
      if (i % 5) return;
      if (i % 100 === 0) {
        /* (the same state, to the last number: the stream of chance too) */
        const before = JSON.stringify(S),
          hints = HANDLER.hints(S);
        expect(JSON.stringify(S), `t=${S.t}`).toBe(before);
        asked++;
        said += hints.length;
        for (const h of hints) expect(['order', 'steer', 'delta']).toContain(h.kind);
        const fox = S.ship.fox;
        HANDLER.play(S);
        for (const h of hints) {
          const a = h.kind === 'order' ? S.ac[h.id] : null,
            goal = a && ((a.move && a.move.to) || (a.order && a.order.to) || a.call || (a.below ? 'HANGAR' : a.at));
          /* (below by way of an elevator) */
          const lift = a && h.to === 'HANGAR' && DECK.lifts[goal];
          if (a)
            expect([h.to, 'HANGAR'], `t=${S.t} ${a.modex} to ${h.to}`).toContain(a.below || lift ? 'HANGAR' : goal);
          if (h.kind === 'steer') expect(S.ship.fox, `t=${S.t}`).toBe(h.into);
          else if (h.kind !== 'order') expect(S.ship.fox).toBe(fox);
        }
      } else HANDLER.play(S);
    });
    expect(asked).toBeGreaterThan(80);
    expect(said, 'it had something to say').toBeGreaterThan(2);
  }
});

test('a copy of a state shares nothing with it and keeps what was shared inside it', () => {
  const { HANDLER } = G,
    S = SIM.create(SCENARIO.day(SEED, 2, 2));
  run(S, 120, i => i % 5 === 0 && HANDLER.play(S));
  const C = HANDLER.copy(S);
  expect(JSON.stringify(C)).toBe(JSON.stringify(S));
  expect(C).not.toBe(S);
  expect(C.ac[0]).not.toBe(S.ac[0]);
  /* the launch the deck works for is one of the events, in the copy too */
  expect(S.events).toContain(S.plan);
  expect(C.events).toContain(C.plan);
  run(C, 60);
  expect(C.t).toBeGreaterThan(S.t + 59);
  expect(JSON.stringify(C)).not.toBe(JSON.stringify(S));
});

test('the holding pattern: nobody comes nearer while it is on, it costs fuel, and one that runs low comes in by itself', () => {
  const S = SIM.create(SCENARIO.day(SEED, 2));
  run(S, 400);
  const stack = () => S.ac.filter(a => a.state === 'inbound');
  while (!stack().length) run(S, 5);
  expect(SIM.marshal(S, true).ok).toBe(true);
  const st = stack(),
    gaps = st.map(a => a.eta - S.t),
    fuel = st.map(a => a.fuel);
  run(S, 60);
  expect(st.every(a => a.state === 'inbound')).toBe(true);
  st.forEach((a, i) => expect(Math.abs(a.eta - S.t - gaps[i])).toBeLessThan(0.01));
  /* 60 s of holding cost half of what the stack's wait of 2:00 costs, on top of flying */
  st.forEach((a, i) => expect(fuel[i] - a.fuel).toBeGreaterThan(SIM.K.HOLD / 2));
  /* one with little fuel left leaves the pattern and lands; the rest still hold */
  const low = st[0];
  low.fuel = SIM.K.BINGO + 0.26;
  run(S, 5);
  expect(low.bingo).toBe(true);
  expect(S.log.some(l => l.text.includes('is low on fuel and has to land at'))).toBe(true);
  const eta = low.eta;
  run(S, 20);
  expect(low.eta).toBe(eta);
  expect(Math.abs(st[1].eta - S.t - gaps[1])).toBeLessThan(0.01);
  /* called in, they come as far apart as they were */
  expect(SIM.marshal(S, false).ok).toBe(true);
  const e2 = st[1].eta;
  run(S, 10);
  expect(st[1].eta).toBe(e2);
});

test('a squall: the sky closes before its rain, the deck is soaked by it and dries after it', () => {
  const { RAIN } = load(),
    wx = { squalls: [{ from: 300, to: 480 }] },
    at = t => RAIN.at(wx, t);
  expect(RAIN.at(null, 100)).toEqual({ fall: 0, wet: 0, gloom: 0, lie: 0, snow: false });
  expect(at(200)).toEqual({ fall: 0, wet: 0, gloom: 0, lie: 0, snow: false });
  expect(at(290).gloom).toBeGreaterThan(0.5);
  expect(at(290).fall).toBe(0);
  expect(at(400)).toEqual({ fall: 1, wet: 1, gloom: 1, lie: 0, snow: false });
  /* the rain is over, the deck is still wet */
  expect(at(500).fall).toBe(0);
  expect(at(500).wet).toBeGreaterThan(0.9);
  expect(at(480 + 10 + RAIN.T.dry)).toEqual({ fall: 0, wet: 0, gloom: 0, lie: 0, snow: false });
  /* a short shower does not soak it, and nothing ever jumps */
  expect(RAIN.at({ squalls: [{ from: 0, to: 15 }] }, 15).wet).toBeLessThan(0.5);
  let was = at(0);
  for (let t = 1; t < 900; t++) {
    const W = at(t);
    for (const k of ['fall', 'wet', 'gloom']) expect(Math.abs(W[k] - was[k])).toBeLessThan(0.25);
    was = W;
  }
});

test('a shift that is packed away and taken out again plays on just the same', () => {
  const L = load({ fast: true }),
    { SIM, SCENARIO, HANDLER, SAVE } = L,
    play = (S, sec) => {
      for (let i = 0; i < sec / SIM.DT && !S.over; i++) {
        if (Math.round(S.t / SIM.DT) % 5 === 0) HANDLER.play(S);
        SIM.tick(S);
      }
    };
  for (const [seed, hard] of [
    [1, 1],
    [4, 3],
  ]) {
    const S = SIM.create(SCENARIO.day(seed, 2, hard));
    play(S, 500);
    const text = SAVE.pack(S),
      R = SAVE.unpack(text);
    expect(R).toEqual(S);
    /* (what two things share they share again: an order changed in one place is changed in the other) */
    expect(SAVE.pack(R)).toBe(text);
    expect(text.length).toBeLessThan(200000);
    play(S, 700);
    play(R, 700);
    expect(R).toEqual(S);
  }
  /* what JSON has no words for */
  const odd = { a: Infinity, b: -Infinity, c: undefined, d: new Map([[1, new Set([2])]]), e: [[]] };
  odd.f = odd.e;
  const back = SAVE.unpack(SAVE.pack(odd));
  expect(back).toEqual(odd);
  expect(back.f).toBe(back.e);
});

test('every sign over an aircraft has its drawing, and a place is shown as serving where the crews do work', () => {
  const { SIM, SCENARIO, HANDLER, SIGNS, ICON, DECK } = load({ fast: true }),
    seen = new Set(),
    odd = new Set();
  let asked = 0;
  for (const seed of [1, 2, 3, 5]) {
    const S = SIM.create(SCENARIO.day(seed, 2, 3));
    for (let i = 0; i < 16000 && !S.over; i++) {
      if (i % 5 === 0) HANDLER.play(S);
      SIM.tick(S);
      if (i % 50) continue;
      for (const a of S.ac) {
        const T = SIGNS.of(S, a);
        if (T.icon) {
          seen.add(T.icon);
          if (!ICON.path(T.icon)) odd.add('no drawing: ' + T.icon);
        }
        if (!['', 'ok', 'wait', 'bad'].includes(T.tone)) odd.add('tone: ' + T.tone);
        for (const f of [...(T.bars || []), T.part === null ? 0 : T.part]) if (!(f >= 0)) odd.add('a bar of ' + f);
        /* (fuel, weapons and a small repair: the rules' own word for where that is done) */
        if (a.state !== 'parked' || !a.at || a.hung > 0 || S.fire || (a.down && a.down.kind === 'major')) continue;
        const does = SIGNS.serves(S, a, DECK.nodes[a.at]);
        if (does === null) continue;
        asked++;
        if (does !== SIM.served(a)) odd.add(`${a.at}: ${does}`);
      }
    }
  }
  expect([...odd]).toEqual([]);
  expect(asked).toBeGreaterThan(100);
  for (const icon of ['fix', 'up', 'cat', 'tug', 'check', 'arm']) expect([...seen]).toContain(icon);
});

/* ------------------------------------------------------------------ missions */
/* a deck with its launch made of missions; the launch is open from the start */
const flight = (ac, missions, more) => {
  const S = SIM.create({
    seed: 3,
    hard: 2,
    open: true,
    events: [{ open: 0, close: 300, end: 450, back: null }],
    aircraft: ac.map((d, i) =>
      typeof d === 'string' ? { modex: 200 + i, at: d, event: 1, pilot: true } : { modex: 200 + i, pilot: true, ...d }
    ),
    missions,
    limit: 3000,
    ...more,
  });
  return S;
};
const go = (S, id, at) => {
  const m = MISSION.of(S, S.ac[id]);
  S.ac[id].state = 'airborne';
  S.ac[id].at = null;
  S.ac[id].flew = S.ac[id].event;
  if (at !== undefined) S.t = at;
  MISSION.launched(S, S.ac[id]);
  return m;
};

test('a mission: its load is on from the start, another one is armed anew, and it is told how it went', () => {
  const S = flight(['S98', 'S128', { at: 'S168', event: 0 }], [{ kind: 'strike', ev: 1, need: 2, ac: [0, 1] }]);
  expect(S.ac.map(a => [a.load, a.arm])).toEqual([
    ['strike', 1],
    ['strike', 1],
    ['fighter', 1],
  ]);
  /* a third takes the place of the one that is least ready: it is armed anew, the other flies nothing */
  S.ac[1].fuel = 4;
  expect(MISSION.assign(S, 2, 1)).toMatchObject({ ok: true, out: 1 });
  expect([S.ac[2].event, S.ac[2].load, S.ac[2].arm]).toEqual([1, 'strike', 0]);
  expect([S.ac[1].event, S.missions.list[0].ac]).toEqual([0, [0, 2]]);
  expect(MISSION.assign(S, 2, 1)).toEqual({ ok: false, why: 'already assigned' });
  go(S, 0, 20);
  expect(S.missions.list[0].state).toBe('planned');
  go(S, 2, 40);
  expect(S.missions.list[0].state).toBe('flying');
  run(S, 270);
  expect(S.missions.list[0].state).toBe('done');
  expect(S.log.some(l => /^Strike (successful|partly|failed)/.test(l.text))).toBe(true);
});
test('two that change places between missions of one launch both keep a mission', () => {
  const S = flight(
    ['S98', 'S128'],
    [
      { kind: 'patrol', ev: 1, need: 1, ac: [0] },
      { kind: 'strike', ev: 1, need: 1, ac: [1] },
    ]
  );
  expect(MISSION.assign(S, 0, 2)).toMatchObject({ ok: true, out: 1 });
  expect(S.missions.list.map(m => m.ac)).toEqual([[1], [0]]);
  expect(S.ac.map(a => [a.event, a.load, a.arm])).toEqual([
    [1, 'strike', 0],
    [1, 'fighter', 0],
  ]);
});
test('what stands against a mission: too few, too late, no support — and support counts only when it goes in time', () => {
  const S = flight(
      ['S98', 'S128', 'S168', 'S200'],
      [
        { kind: 'strike', ev: 1, need: 2, ac: [0, 1], sam: true, cap: true },
        { kind: 'sead', ev: 1, need: 1, ac: [2], with: 1 },
        { kind: 'escort', ev: 1, need: 1, ac: [3], with: 1 },
      ]
    ),
    m = S.missions.list[0];
  go(S, 0, 100);
  go(S, 1, 120);
  const alone = MISSION.odds(S, m);
  expect(alone.why).toBe('no SEAD in time');
  expect(alone.risk).toBeGreaterThan(0.5);
  go(S, 2, 150);
  expect(MISSION.odds(S, m).why).toBe('no escort in time');
  /* (over a minute after the first of them: too late to be of use) */
  go(S, 3, 170);
  expect(MISSION.odds(S, m).why).toBe('no escort in time');
  S.missions.list[2].gone[0][1] = 90;
  const whole = MISSION.odds(S, m);
  expect([whole.why, whole.p > alone.p + 0.5, whole.risk < 0.05]).toEqual(['', true, true]);
  m.gone.pop();
  expect(MISSION.odds(S, m).why).toBe('1 of 2 aircraft launched');
});
test('Alert 5: who stands ready on a catapult is the one that goes when the threat comes', () => {
  const S = flight(
    [
      { at: 'S221', event: 0 },
      { at: 'S98', event: 0 },
    ],
    [],
    {
      calls: [
        { kind: 'alert5', t: 1, for: 900 },
        { kind: 'intercept', t: 400, n: 1, for: 250 },
      ],
    }
  );
  run(S, 5);
  const on = S.missions.list[0];
  expect([on.kind, on.ac]).toEqual(['alert5', [0]]);
  SIM.order(S, 0, 'C1');
  run(S, 90);
  expect([S.ac[0].state, S.ac[0].why]).toEqual(['ready', 'on alert']);
  run(S, 310);
  /* (the alert ends with the call, and somebody stood ready all the while) */
  expect(on.result).toBe('success');
  const m = S.missions.list[1];
  expect([m.kind, m.ac, m.gone.length]).toEqual(['intercept', [0], 1]);
  expect(m.gone[0][1]).toBeLessThan(410);
});
test('a threat that nobody meets attacks the ship: hits put something of hers out of order', () => {
  let hits = 0;
  for (let seed = 1; seed <= 6; seed++) {
    const S = flight(
        [
          { at: 'S221', event: 0 },
          { at: 'S98', event: 0 },
          { at: 'F56', event: 0 },
        ],
        [],
        {
          seed,
          calls: [{ kind: 'intercept', t: 1, n: 1, for: 250 }],
        }
      ),
      whole = () =>
        [
          Object.keys(S.catDown).length,
          Object.values(S.lift).filter(L => L.down).length,
          3 - S.tugs,
          2 - S.crew.fuel.length,
          2 - S.crew.arm.length,
          +!!S.ac.find(a => a.burn),
        ].reduce((a, b) => a + b, 0);
    run(S, 349);
    expect(S.missions.list[0]).toMatchObject({ kind: 'intercept', result: 'failed', why: 'not launched' });
    expect(S.raid.shots.length).toBeGreaterThan(2);
    expect(radio(S, 'MISSILES INBOUND')).toBe(true);
    let most = 0;
    for (let i = 0; i < 60; i++) {
      run(S, 0.5);
      most = Math.max(most, whole());
    }
    expect(S.score.hits).toBe(S.log.filter(l => l.text.startsWith('SHIP HIT')).length);
    if (S.score.hits) expect(most).toBeGreaterThan(0);
    hits += S.score.hits;
    expect(S.raid).toBeNull();
  }
  expect(hits).toBeGreaterThan(3);
});
test('days with missions are played through: every mission ends, nothing is bent, the harder the worse', () => {
  /* (in Node's own context: several times faster) */
  const F = load({ fast: true }),
    share = [];
  for (const hard of [0, 3]) {
    let got = 0,
      max = 0;
    for (let seed = 1; seed <= 4; seed++) {
      const S = F.SIM.create(F.SCENARIO.tasks(F.SCENARIO.day(seed, 2, hard)));
      for (let i = 0; !S.over; i++) {
        if (i % 5 === 0) F.HANDLER.play(S);
        F.SIM.tick(S);
      }
      expect(S.over).toBe(true);
      expect([S.score.crunches, S.missions.list.filter(m => m.state !== 'done')]).toEqual([0, []]);
      /* everybody listed for a mission is listed for its launch */
      for (const m of S.missions.list) for (const i of m.ac) expect(S.ac[i].id).toBe(i);
      if (!hard) expect(S.score.down).toBe(0);
      got += S.score.points;
      max += S.score.max;
    }
    share.push(got / max);
  }
  expect(share[0]).toBeGreaterThan(0.85);
  expect(share[1]).toBeGreaterThan(0.45);
  expect(share[1]).toBeLessThan(share[0]);
});

test('a day with missions is the same twice, and one kept and read back in the middle plays on the same', () => {
  const F = load({ fast: true }),
    play = (S, end) => {
      for (let i = 0; S.t < end - 0.01 && !S.over; i++) {
        if (i % 5 === 0) F.HANDLER.play(S);
        F.SIM.tick(S);
      }
      return S;
    },
    begin = () => F.SIM.create(F.SCENARIO.tasks(F.SCENARIO.day(4, 2, 3))),
    last = S =>
      JSON.stringify([S.score, S.missions.list, S.log.map(l => l.text), S.ac.map(a => [a.state, a.at, a.fuel])]);
  /* (at a moment when somebody stands on alert: that window has no end) */
  const S = begin();
  for (let i = 0; !S.events.some(e => e.hold && !e.over); i++) {
    if (i % 5 === 0) F.HANDLER.play(S);
    F.SIM.tick(S);
  }
  const t = Math.ceil(S.t / 5) * 5 + 5,
    a = play(begin(), t),
    b = F.SAVE.unpack(F.SAVE.pack(a));
  expect(b.events.find(e => e.hold).close).toBe(Infinity);
  const whole = last(play(a, 99999));
  expect(last(play(b, 99999))).toBe(whole);
  expect(last(play(begin(), 99999))).toBe(whole);
});

/* ------------------------------------------------------------------ the other types (stage 9.2) */
test('the types: an E-2D takes far more room with its wings out, a helicopter with its rotor turning', () => {
  const wide = (type, open) => {
    let y = 0;
    for (const p of TYPES.foot(type, 0, 0, 0, open, 0)) for (let i = 1; i < p.length; i += 2) y = Math.max(y, p[i]);
    return Math.round(y * 20) / 10;
  };
  expect(['fa18e', 'fa18f', 'ea18g', 'e2d', 'mh60s'].map(t => [wide(t, 0), wide(t, 1)])).toEqual([
    [9.3, 13.6],
    [9.3, 13.6],
    [9.3, 13.6],
    [10.7, 24.6],
    [4.4, 16.4],
  ]);
  for (const t of ['e2d', 'mh60s'])
    for (const s of [0, 1]) {
      const o = TYPES.outline(t, s);
      expect(o.length).toBeGreaterThan(10);
      expect(o.every(Number.isFinite)).toBe(true);
      /* (nothing of it is further from its middle than the ways allow for) */
      for (const p of TYPES.foot(t, 0, 0, 0, s))
        for (let i = 0; i < p.length; i += 2) expect(Math.hypot(p[i], p[i + 1])).toBeLessThanOrEqual(TYPES[t].reach);
    }
});
const calls = (ac, more) =>
  SIM.create({
    seed: 3,
    hard: 1,
    open: true,
    events: [{ open: 5000, close: 5300, end: 5450, back: null }],
    aircraft: ac.map((d, i) => ({ modex: 200 + i, pilot: true, event: 0, ...d })),
    missions: [],
    limit: 6000,
    ...more,
  });
test('a helicopter takes off where it stands once its rotor has room, comes back and lands on a spot', () => {
  const S = calls([{ at: 'S200', type: 'mh60s' }, { at: 'S210' }], {
    calls: [{ kind: 'medevac', t: 1, n: 1, for: 360 }],
  });
  run(S, 5);
  const h = S.ac[0],
    m = S.missions.list[0];
  expect([m.kind, m.ac, h.state, h.why]).toEqual(['medevac', [0], 'parked', 'rotor blocked by 201']);
  /* no catapult for it; it is towed */
  expect(SIM.order(S, 0, 'C1')).toMatchObject({ ok: false });
  expect(SIM.reach(S, 0).C1).toBeUndefined();
  SIM.order(S, 1, 'S98');
  run(S, 3);
  expect(h.state).toBe('parked');
  run(S, 60);
  expect(h.state).toBe('airborne');
  expect(m.gone.length).toBe(1);
  expect(S.score.onTime).toBe(1);
  /* it is back 7 minutes after the end of its launch, and is told where to land */
  run(S, S.events[1].back - S.t + 1 - 30);
  run(S, 25);
  expect(h.state).toBe('hover');
  expect(m.result).toBe('success');
  expect(SIM.order(S, 0, 'S168').ok).toBe(true);
  run(S, 40);
  expect([h.state, h.at, h.spread]).toEqual(['parked', 'S168', 0]);
  expect([S.score.traps, S.score.crunches]).toEqual([1, 0]);
});
test('a helicopter with nowhere to land waits, and lands as soon as there is a spot', () => {
  const S = calls([{ at: 'S128', type: 'mh60s' }, { at: 'S98' }], {
    calls: [{ kind: 'medevac', t: 1, n: 1, for: 60 }],
  });
  run(S, 60);
  expect(S.ac[0].state).toBe('airborne');
  const back = S.events[1].back;
  run(S, back - S.t - 40);
  SIM.order(S, 1, 'S128');
  run(S, 39);
  SIM.order(S, 0, 'S128');
  S.ac[0].after = 'S128';
  S.ac[0].found = false;
  run(S, 20);
  expect(S.ac[0].state).toBe('hover');
  expect(radio(S, '200 cannot land')).toBe(true);
  SIM.order(S, 0, 'S200');
  /* (it has to get over there first) */
  run(S, 2);
  expect(S.ac[0].state).toBe('hover');
  run(S, 30);
  expect([S.ac[0].state, S.ac[0].at]).toEqual(['parked', 'S200']);
});
test('an E-2D keeps its wings folded on a catapult until there is room beside it', () => {
  const S = calls(
    [
      { at: 'C1', type: 'e2d', event: 1 },
      { at: 'C2', event: 1 },
    ],
    { events: [{ open: 40, close: 900, end: 1000, back: null }] }
  );
  /* (they were put there: they are hooked up as if they had come) */
  for (const a of S.ac) {
    a.state = 'ready';
    a.spread = a.id;
  }
  run(S, 39);
  expect([S.ac[0].spread, S.ac[0].why]).toEqual([0, 'wings blocked by 201']);
  run(S, 12);
  expect(S.ac[0].spread).toBe(1);
  run(S, 20);
  expect(S.ac.map(a => a.state)).toEqual(['airborne', 'airborne']);
});
test('who flies what: each kind of mission has a type made for it, and some nothing else can fly', () => {
  const S = calls(
    [
      { at: 'S98', type: 'fa18e', event: 1 },
      { at: 'S128', type: 'ea18g' },
      { at: 'S168', type: 'mh60s' },
      { at: 'S200', type: 'e2d' },
    ],
    {
      missions: [
        { kind: 'sead', ev: 1, need: 1, ac: [0] },
        { kind: 'aew', ev: 1, need: 1, ac: [] },
      ],
    }
  );
  const [sead, aew] = S.missions.list;
  expect([0, 1, 2, 3].map(i => MISSION.could(S, i, sead.id))).toEqual([false, true, false, false]);
  expect([0, 1, 2, 3].map(i => MISSION.could(S, i, aew.id))).toEqual([false, false, false, true]);
  expect(MISSION.assign(S, 2, sead.id)).toEqual({ ok: false, why: 'SEAD needs an EA-18G' });
  go(S, 0, 5010);
  const plain = MISSION.odds(S, sead);
  expect(plain.why).toBe('no EA-18G');
  sead.gone[0][0] = 1;
  expect(MISSION.odds(S, sead).p).toBeGreaterThan(plain.p + 0.15);
  /* an E-2D in the air: better odds, and more time when a threat comes */
  const p = MISSION.odds(S, sead).p;
  S.ac[3].state = 'airborne';
  expect(MISSION.odds(S, sead).p).toBeGreaterThan(p);
  const m = MISSION.call(S, { kind: 'intercept', n: 1, for: 250 });
  expect(m.by - S.t).toBeCloseTo(250 + MISSION.T.eyes[0], 5);
});
test('a pilot who was shot down: a helicopter goes for the pilot, with an escort — and fast boats that nobody meets fire', () => {
  const S = calls([{ at: 'S128', type: 'mh60s' }, { at: 'S98' }, { at: 'S200' }], {
    calls: [{ kind: 'boats', t: 1, n: 1, for: 100 }],
  });
  run(S, 3);
  const h = S.ac[0];
  /* it wants its guns first */
  expect([h.load, h.arm]).toEqual(['guns', 0]);
  h.down = { kind: 'major', left: 200, what: 'engine damage' };
  run(S, 215);
  expect(S.missions.list[0]).toMatchObject({ kind: 'boats', result: 'failed', why: 'the aircraft was under repair' });
  expect(radio(S, 'MISSILES INBOUND')).toBe(true);
  h.down = null;
  const r = MISSION.call(S, { kind: 'rescue', n: 1, for: 300 });
  r.cap = true;
  const e = MISSION.call(S, { kind: 'csar', n: 1, for: 300, with: r.id });
  expect([S.ac[r.ac[0]].type, S.ac[e.ac[0]].type]).toEqual(['mh60s', 'fa18e']);
  go(S, 0);
  expect(MISSION.odds(S, r).why).toBe('no escort in time');
  go(S, e.ac[0]);
  expect(MISSION.odds(S, r).why).toBe('');
});
test('the air wing of a day: everybody can fly what they are listed for, and no number is there twice', () => {
  const F = load({ fast: true }),
    seen = new Set();
  for (let hard = 0; hard < 4; hard++)
    for (let seed = 1; seed <= 12; seed++) {
      const sc = F.SCENARIO.tasks(F.SCENARIO.day(seed, 2 + (seed % 3), hard)),
        n = sc.aircraft.map(d => d.modex);
      expect(new Set(n).size).toBe(n.length);
      for (const d of sc.aircraft) seen.add(d.type);
      for (const m of sc.missions) {
        expect(m.ac.length).toBe(m.need);
        for (const i of m.ac) expect(F.MISSION.suits(m.kind, sc.aircraft[i].type)).toBeGreaterThan(0.5);
      }
    }
  expect([...seen].sort()).toEqual(['e2d', 'ea18g', 'fa18e', 'fa18f', 'mh60s']);
});
test('at the edge a helicopter stands with all its wheels on the deck', () => {
  /* (its tail wheel is 7.93 m behind its mast, the main ones 0.85 m ahead of it and 1.35 m to a side: its file) */
  const T = TYPES.mh60s;
  for (const P of DECK.places) {
    if (P.kind !== 'spot') continue;
    const c = Math.cos(P.h),
      n = Math.sin(P.h);
    for (const [f, r] of [
      [T.mast - 7.93 - 0.2, 0],
      [T.mast + 0.85, 1.35],
      [T.mast + 0.85, -1.35],
    ])
      expect(GEOM.inside(DECK.outline, P.x + f * c - r * n, P.y + f * n + r * c), P.id).toBe(true);
  }
});

/* ------------------------------------------------------------------ the deployment (stage 9.3) */
const FAST = load({ fast: true });
test('operations: three to choose from, told in many ways, and nobody real is named', () => {
  const { OPERATION } = FAST,
    texts = new Set(),
    names = new Set(),
    real =
      /\b(America|Russia|China|Iran|Iraq|Syria|Ukraine|Korea|Israel|Libya|Yemen|Vietnam|Japan|Turkey|Afghan|Serbia|NATO)\w*/i;
  for (let hard = 0; hard < 4; hard++)
    for (let seed = 1; seed <= 60; seed++) {
      const list = OPERATION.offer(seed, hard);
      expect(new Set(list.map(op => op.kind)).size).toBe(3);
      for (const op of list) {
        const K = OPERATION.KINDS[op.kind],
          t = op.text.join(' ');
        expect(hard >= K.hard[0] && hard <= K.hard[1]).toBe(true);
        expect(t).not.toMatch(/[{}—]|undefined/);
        expect(t).not.toMatch(real);
        for (const x of op.text) expect(x[0]).toBe(x[0].toUpperCase());
        texts.add(t);
        names.add(op.name);
      }
    }
  expect(Object.keys(OPERATION.KINDS).length).toBe(10);
  expect(names.size).toBeGreaterThan(45);
  expect(texts.size).toBeGreaterThan(500);
  expect(OPERATION.offer(7, 2)).toEqual(OPERATION.offer(7, 2));
});
test('a deployment: as long as its difficulty has it, with its special task in it, and every shift can be dealt', () => {
  const { OPERATION, CAMPAIGN, SIM } = FAST,
    len = [[], [], [], []];
  for (let hard = 0; hard < 4; hard++)
    for (let seed = 1; seed <= 12; seed++) {
      const op = OPERATION.offer(seed, hard)[seed % 3],
        C = CAMPAIGN.begin(op, seed, hard),
        L = CAMPAIGN.LENGTH[hard];
      len[hard].push(C.shifts.length);
      expect(C.shifts.length).toBeGreaterThanOrEqual(L.shifts[0]);
      expect(C.shifts.length).toBeLessThanOrEqual(L.shifts[1]);
      expect(C.shifts.some(s => s.special)).toBe(true);
      expect(Math.max(...C.shifts.map(s => s.n))).toBeLessThanOrEqual(L.rare || L.n[1] + 1);
      for (C.at = 0; C.at < C.shifts.length; C.at++) {
        const sc = CAMPAIGN.shift(C),
          S = SIM.create(sc),
          here = S.ac.filter(a => a.tail >= 0 && a.state !== 'lost');
        expect(S.events.filter(e => !e.alert).length).toBe(C.shifts[C.at].n);
        expect(!!sc.special).toBe(C.shifts[C.at].special);
        /* nobody is there twice, and everybody is who the wing says */
        expect(new Set(here.map(a => a.tail)).size).toBe(here.length);
        for (const a of here) expect([a.modex, a.type]).toEqual([C.wing[a.tail].modex, C.wing[a.tail].type]);
      }
      /* it is plain data: what is kept is what there was */
      expect(JSON.parse(JSON.stringify(C))).toEqual(C);
    }
  expect(Math.max(...len[3])).toBeGreaterThan(Math.max(...len[0]));
});
test('what a shift leaves behind: losses and damage stay, a new aircraft lands first, confidence falls and is won back', () => {
  const { OPERATION, CAMPAIGN, SIM } = FAST,
    C = CAMPAIGN.begin(OPERATION.make('convoy', { rs: 5 }), 5, 2);
  C.shifts.forEach(s => ((s.n = 2), (s.special = false)));
  let S = SIM.create(CAMPAIGN.shift(C));
  const fly = S.ac.filter(a => TYPES[a.type].jet && a.tail >= 0),
    [lost, ...hurt] = fly.slice(0, 5);
  lost.state = 'lost';
  for (const a of hurt) a.down = { kind: 'major', left: 180, what: 'fire damage' };
  fly[6].down = { kind: 'minor', left: 60, what: 'flat tire' };
  Object.assign(S.score, { hits: 3, down: 1, points: 300, max: 1000 });
  const bad = CAMPAIGN.close(C, S);
  /* two scales: what hits the ship is not what fails before the command */
  /* (the second line is what was repaired overnight) */
  expect([bad.hull, bad.lines.filter(l => l.to === 'hull').length]).toEqual([84, 2]);
  expect(bad.trust).toBeLessThan(100);
  expect(C.wing[lost.tail].lost).toBe(true);
  /* (two are mended before the morning, what the deck can do is done) */
  expect(C.wing.filter(w => w.down).length).toBe(2);
  expect(C.wing[fly[6].tail].down).toBeNull();
  /* the next shift: the lost one is not there, the damaged stand below and fly nothing */
  C.ferry = [];
  S = SIM.create(CAMPAIGN.shift(C));
  expect(S.ac.some(a => a.tail === lost.tail)).toBe(false);
  for (const w of C.wing.filter(w => w.down)) {
    const a = S.ac.find(a => a.tail === w.tail);
    if (a) expect([a.state, a.event, a.down.kind]).toEqual(['hangar', 0, 'major']);
  }
  const plain = CAMPAIGN.shift(C);
  /* a replacement: everything is later by the time it takes to land, and the landing area is clear */
  C.wing.push({ tail: C.wing.length, type: lost.type, modex: 299, down: null, lost: false, out: false, shifts: 0 });
  C.ferry = [C.wing.length - 1];
  const sc = CAMPAIGN.shift(C),
    dt = sc.events[0].open - plain.events[0].open;
  expect(dt).toBeGreaterThan(150);
  expect(sc.limit - plain.limit).toBe(dt);
  expect(sc.events[0].close - sc.events[0].open).toBe(plain.events[0].close - plain.events[0].open);
  S = SIM.create(sc);
  /* (the deck is as it was left: there are five minutes to clear the landing area for it) */
  const eta = S.ac.find(a => a.modex === 299).eta;
  expect(eta).toBeLessThan(sc.events[0].open);
  expect(eta).toBeGreaterThan(300);
  /* a good shift wins some back; it never falls by more than forty in one */
  Object.assign(S.score, { points: 950, max: 1000 });
  for (const m of S.missions.list) Object.assign(m, { state: 'done', result: 'success' });
  expect(CAMPAIGN.close(C, S).trust).toBeGreaterThan(bad.trust);
  /* sixty hits take forty in one shift, not everything */
  const was = C.hull;
  S = SIM.create(CAMPAIGN.shift(C));
  S.score.hits = 60;
  S.score.max = 1000;
  C.skill.fuel = 2;
  expect(CAMPAIGN.close(C, S).hull).toBe(was - 40);
  C.hull = 3;
  C.at = Math.min(C.at, C.shifts.length - 1);
  S = SIM.create(CAMPAIGN.shift(C));
  S.score.hits = 60;
  CAMPAIGN.close(C, S);
  expect(C.cause).toBe('hull');
  expect(C.state).toBe('lost');
});
test('the special tasks of all ten operations come up, with what goes with them', () => {
  const { OPERATION, CAMPAIGN, SIM, MISSION } = FAST;
  for (const kind in OPERATION.KINDS) {
    const K = OPERATION.KINDS[kind],
      C = CAMPAIGN.begin(OPERATION.make(kind, { rs: 9 }), 9, K.hard[1]);
    C.at = C.shifts.findIndex(s => s.special);
    const S = SIM.create(CAMPAIGN.shift(C));
    expect(S.log.some(l => l.text.includes(K.task.name))).toBe(true);
    /* (nobody plays: the calls come all the same) */
    while (!S.over && S.missions.calls.some(c => !c.done)) SIM.tick(S);
    const got = S.missions.list.filter(m => m.special);
    for (const c of K.task.calls) {
      const m = got.find(m => m.kind === c.kind);
      expect(m, kind + ' ' + c.kind).toBeTruthy();
      expect(m.need).toBe(c.n);
      if (c.support) expect(got.some(s => s.kind === c.support.kind && s.with === m.id)).toBe(true);
      for (const i of m.ac) expect(MISSION.suits(m.kind, S.ac[i].type)).toBeGreaterThan(0);
    }
  }
});
test('the way home: the whole wing comes aboard and is put away', () => {
  const { OPERATION, CAMPAIGN, HOME, SIM, HANDLER } = FAST,
    H = HOME.create();
  /* (a wing that has been bought full: this is where it is a puzzle) */
  while (H.wing.length < 31) H.wing.push({ type: 'fa18e', modex: HOME.number(H.wing, 'fa18e'), shifts: 0 });
  const C = CAMPAIGN.begin(OPERATION.make('truce', { rs: 2 }), 2, 1, H);
  C.state = 'transit';
  const S = SIM.create(CAMPAIGN.shift(C));
  expect(S.ac.length).toBe(C.wing.length);
  expect(S.score.max).toBeGreaterThan(2000);
  for (let i = 0; !S.over; i++) {
    if (i % 5 === 0) HANDLER.play(S);
    SIM.tick(S);
  }
  expect(S.score.crunches).toBe(0);
  expect(SIM.packed(S).every(g => g.ok)).toBe(true);
  expect(S.score.points / S.score.max).toBeGreaterThan(0.6);
  expect(CAMPAIGN.close(C, S).goals.length).toBe(4);
  expect(C.state).toBe('won');
});

/* ------------------------------------------------------------------ the crews (stage 9.4) */
test('practiced crews: they walk, pump, arm, mend, drive and connect faster, and more landings take the wire', () => {
  const day = skill => SIM.create({ ...SCENARIO.day(3, 2, 1), skill, tugs: skill && skill.tug > 1 ? 4 : 3 }),
    old = day(null),
    best = day({ fuel: 3, arm: 3, fix: 3, tug: 3, cat: 3, land: 3 });
  for (const k of ['fuel', 'arm', 'fix', 'tug', 'cat', 'land']) {
    expect(SIM.speed(old, k)).toBe(1);
    expect(SIM.speed(best, k)).toBeGreaterThan(1.3);
  }
  expect(SIM.weather(best).bolter).toBeLessThan(SIM.weather(old).bolter);
  expect([SIM.tugsFree(old), SIM.tugsFree(best)]).toEqual([3, 4]);
  /* one aircraft fueled and armed from nothing */
  const time = skill => {
    const S = SIM.create({
      seed: 1,
      open: true,
      skill,
      events: [{ open: 5000, close: 5300, end: 5400, back: null }],
      aircraft: [{ modex: 200, at: 'S168', event: 1, fuel: 0, arm: 0 }],
      limit: 6000,
    });
    while (!SIM.fit(S.ac[0])) SIM.tick(S);
    return S.t;
  };
  expect(time({ fuel: 3, arm: 3 })).toBeLessThan(time(null) * 0.8);
});
test('initiative: each does its own job and no other, and leaves alone what the player has sent somewhere', () => {
  const F = load({ fast: true }),
    /* what has been moved to where, over the first ten minutes */
    seen = (help, mine) => {
      const sc = F.SCENARIO.day(5, 2, 0);
      sc.help = help;
      const S = F.SIM.create(sc),
        out = { below: 0, cat: 0, up: 0, fox: false, moved: new Set() };
      if (mine) for (const a of S.ac) a.mine = true;
      for (let i = 0; S.t < 900; i++) {
        F.SIM.tick(S);
        if (i % 5 === 0) F.HANDLER.help(S);
        for (const a of S.ac) {
          if (a.move) {
            out.moved.add(a.id);
            if (F.DECK.cats[a.move.to] || F.DECK.nodes[a.move.to].kind === 'hold') out.cat++;
          }
          if (a.state === 'lift' && a.below === false && a.event) out.up++;
          if (a.state === 'lift' && !a.event) out.below++;
        }
        out.fox = out.fox || S.ship.fox;
      }
      return out;
    };
  const none = seen({}),
    launch = seen({ launch: true }),
    strike = seen({ strike: true }),
    bridge = seen({ bridge: true });
  expect([none.moved.size, none.fox]).toEqual([0, false]);
  expect(launch.cat).toBeGreaterThan(0);
  expect([launch.below, launch.fox]).toEqual([0, false]);
  expect(strike.moved.size).toBeGreaterThan(0);
  expect([strike.cat, strike.fox]).toEqual([0, false]);
  expect([bridge.fox, bridge.moved.size]).toEqual([true, 0]);
  expect(seen({ park: true, strike: true, bring: true }, true).moved.size).toBe(0);
});
test('experience: earned by shifts, spent on steps and initiatives, two of these at a time', () => {
  const { OPERATION, CAMPAIGN, SIM: R } = FAST,
    C = CAMPAIGN.begin(OPERATION.make('convoy', { rs: 1 }), 1, 1);
  expect(C.xp).toBe(2);
  /* one kept from before there was experience */
  const old = JSON.parse(JSON.stringify(C));
  delete old.xp;
  delete old.skill;
  delete old.help;
  old.at = 2;
  expect(CAMPAIGN.mend(old)).toMatchObject({ xp: 6, skill: { fuel: 0 }, help: {} });
  expect(CAMPAIGN.learn(C, 'launch')).toBe(false);
  expect(CAMPAIGN.learn(C, 'fuel')).toBe(true);
  expect([C.xp, C.skill.fuel, CAMPAIGN.price(C, 'fuel')]).toEqual([1, 1, 2]);
  let S = R.create(CAMPAIGN.shift(C));
  expect(S.skill.fuel).toBe(1);
  Object.assign(S.score, { points: 900, max: 1000 });
  expect(CAMPAIGN.close(C, S).xp).toBeGreaterThanOrEqual(3);
  C.xp = 99;
  for (const k of ['strike', 'park', 'launch', 'tug', 'tug']) expect(CAMPAIGN.learn(C, k)).toBe(true);
  expect(CAMPAIGN.learn(C, 'strike')).toBe(false);
  expect(C.help).toEqual({ strike: true, park: true, launch: false });
  expect(CAMPAIGN.assign(C.help, 'launch')).toBe(false);
  expect(CAMPAIGN.assign(C.help, 'park')).toBe(true);
  expect(CAMPAIGN.assign(C.help, 'launch')).toBe(true);
  expect(CAMPAIGN.assign(C.help, 'bring')).toBe(false);
  S = R.create(CAMPAIGN.shift(C));
  expect([S.tugs, S.help]).toEqual([4, { strike: true, park: false, launch: true }]);
});

/* ------------------------------------------------------------------ the player's own ship (stage 9.5) */
test('the ship between deployments: the lost stay lost, the learned stays learned, and there are always jets to fly', () => {
  const { OPERATION, CAMPAIGN, HOME, SIM: R } = FAST,
    H = HOME.create(),
    op = OPERATION.make('nofly', { rs: 3 });
  expect(H.wing.length).toBe(20);
  let C = CAMPAIGN.begin(op, 3, 2, H);
  expect(C.wing.map(w => w.modex)).toEqual(H.wing.map(w => w.modex));
  /* a wing that is not full can be sent out all the same */
  for (C.at = 0; C.at < C.shifts.length; C.at++) R.create(CAMPAIGN.shift(C));
  C.at = 0;
  C.xp = 7;
  C.skill.arm = 2;
  C.help.park = true;
  C.wing.filter(w => w.type === 'fa18f').forEach(w => (w.lost = true));
  C.state = 'lost';
  C.cause = 'trust';
  const news = HOME.take(H, C);
  expect(H.wing.some(w => w.type === 'fa18f')).toBe(false);
  expect([H.xp, H.skill.arm, H.help.park, H.log.length]).toEqual([7, 2, true, 1]);
  expect(H.log[0]).toMatchObject({ kind: 'nofly', state: 'lost', cause: 'trust' });
  expect(HOME.jets(H.wing)).toBe(HOME.least(H));
  expect(news.length).toBe(1);
  expect(new Set(H.wing.map(w => w.modex)).size).toBe(H.wing.length);
  /* and off again with what there is */
  C = CAMPAIGN.begin(op, 4, 1, H);
  expect([C.wing.length, C.skill.arm, C.trust, C.hull]).toEqual([H.wing.length, 2, 100, 100]);
  expect([C.funds, C.escorts]).toEqual([H.funds, H.escorts]);
  C.skill.arm = 1;
  expect(H.skill.arm).toBe(2);
  expect(JSON.parse(JSON.stringify(H))).toEqual(H);
});
test('a ship badly hit may lose a crew: a step of its training is gone', () => {
  const { OPERATION, CAMPAIGN, SIM: R } = FAST;
  let gone = 0,
    light = 0;
  for (let seed = 1; seed <= 30; seed++)
    for (const hits of [5, 1]) {
      const C = CAMPAIGN.begin(OPERATION.make('convoy', { rs: seed }), seed, 2);
      C.skill = { fuel: 2, arm: 2, fix: 2, tug: 2, cat: 2, land: 2 };
      const S = R.create(CAMPAIGN.shift(C));
      Object.assign(S.score, { hits, max: 1000, points: 500 });
      CAMPAIGN.close(C, S);
      const left = Object.values(C.skill).reduce((a, b) => a + b, 0);
      expect(left).toBeGreaterThanOrEqual(11);
      if (hits > 1) gone += 12 - left;
      else light += 12 - left;
    }
  expect(gone).toBeGreaterThan(5);
  expect(gone).toBeLessThan(27);
  expect(light).toBe(0);
});
test('the port: aircraft are bought and sold, the ship is improved, repaired and escorted, for what there is', () => {
  const { HOME, CAMPAIGN } = FAST,
    H = HOME.create();
  expect(HOME.buy(H, 'f35c')).toBe(false);
  expect(HOME.buy(H, 'fa18f')).toBe(true);
  expect([H.funds, H.wing.length, new Set(H.wing.map(w => w.modex)).size]).toEqual([75, 21, 21]);
  H.funds = 5000;
  while (HOME.buy(H, 'f35c'));
  expect([H.wing.length, HOME.room(H)]).toEqual([HOME.most(H), 0]);
  /* a bigger hangar: room for two more */
  expect(HOME.improve(H, 'hangar')).toBe(true);
  expect(HOME.room(H)).toBe(2);
  for (const k in HOME.UP) while (HOME.improve(H, k));
  expect(Object.values(H.up)).toEqual(
    Object.keys(HOME.UP)
      .map(k => HOME.UP[k].most)
      .sort((a, b) => a - b)
  );
  /* each escort is dearer than the one before, and there are no more than eight */
  H.funds = 5000;
  const paid = [];
  for (let was = H.funds; HOME.hire(H); was = H.funds) paid.push(was - H.funds);
  expect([H.escorts, paid.length]).toEqual([8, 6]);
  expect(paid).toEqual(paid.slice().sort((a, b) => a - b));
  /* sold for half; never below what can fly a deployment */
  const jets = HOME.jets(H.wing);
  while (HOME.sell(H, 'f35c') || HOME.sell(H, 'fa18e') || HOME.sell(H, 'fa18f') || HOME.sell(H, 'ea18g'));
  expect(jets).toBeGreaterThan(HOME.least(H));
  expect(HOME.jets(H.wing)).toBe(HOME.least(H));
  /* repaired as far as the money goes */
  H.hull = 40;
  H.funds = 30;
  expect(HOME.repair(H)).toBe(true);
  expect([H.hull, H.funds]).toEqual([65, 0]);
  expect(HOME.repair(H)).toBe(false);
  const price = CAMPAIGN.prices();
  expect(price.f35c).toBeGreaterThan(2 * price.ea18g);
});
test('a ship out of action comes home for most of her money; a deployment that was won pays', () => {
  const { OPERATION, CAMPAIGN, HOME } = FAST,
    end = (state, cause, funds, hull) => {
      const H = HOME.create(),
        C = CAMPAIGN.begin(OPERATION.make('convoy', { rs: 1 }), 1, 2, H);
      Object.assign(C, { state, cause, funds, hull });
      HOME.take(H, C);
      return [H.funds, H.hull];
    };
  expect(end('lost', 'hull', 400, 0)).toEqual([120, 60]);
  expect(end('lost', 'hull', 40, 0)).toEqual([0, 60]);
  expect(end('lost', 'trust', 400, 70)).toEqual([400, 70]);
  /* (won with hardly a point: the smallest thanks) */
  expect(end('won', '', 400, 20)).toEqual([460, 40]);
});
test('the F-35C flies every jet mission equally well, and nothing of a helicopter or an E-2D', () => {
  const { MISSION } = FAST,
    p = k => Math.round(1000 * MISSION.KINDS[k].base * MISSION.suits(k, 'f35c'));
  const jets = Object.keys(MISSION.KINDS).filter(k => !['heli', 'eyes'].includes(MISSION.KINDS[k].only));
  expect(jets.length).toBeGreaterThan(12);
  expect(new Set(jets.map(p)).size).toBe(1);
  for (const k of ['rescue', 'medevac', 'boats', 'evac', 'airlift', 'aew']) expect(MISSION.suits(k, 'f35c')).toBe(0);
  expect(p('intercept')).toBeGreaterThan(1000 * MISSION.KINDS.intercept.base);
});
test('what is bought works: defense and escorts stop more, a bigger hangar holds more, elevators are faster', () => {
  const raids = more => {
    let hits = 0,
      stopped = 0,
      sunk = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const S = flight(
        [
          { at: 'S221', event: 0 },
          { at: 'S98', event: 0 },
        ],
        [],
        {
          seed,
          calls: [{ kind: 'intercept', t: 1, n: 1, for: 60 }],
          ...more,
        }
      );
      run(S, 220);
      hits += S.score.hits;
      stopped += +(S.missions.list[0].result === 'partial');
      sunk += S.score.escorts;
    }
    return { hits, stopped, sunk };
  };
  const bare = raids({}),
    guns = raids({ up: { guns: 3 } }),
    eight = raids({ escorts: 8 });
  expect([bare.stopped, bare.sunk]).toEqual([0, 0]);
  expect(guns.hits).toBeLessThan(bare.hits * 0.85);
  /* eight of them: about two threats in five, and somebody pays for it */
  expect(eight.stopped).toBeGreaterThan(12);
  expect(eight.stopped).toBeLessThan(36);
  expect(eight.hits).toBeLessThan(bare.hits * 0.6);
  expect(eight.sunk).toBeGreaterThan(3);
  /* a hangar of fourteen bays, none outside of it */
  const S = SIM.create({ ...SCENARIO.day(2, 2, 0), bays: 14, up: { lift: 3 } }),
    B = SIM.bays(S);
  expect(B.first + 13 * B.step).toBeLessThan(245);
  const old = SIM.create(SCENARIO.day(2, 2, 0)),
    down = T => {
      const a = T.ac.find(a => a.at === 'S98');
      SIM.order(T, a.id, 'HANGAR');
      while (a.state !== 'hangar' && !T.over) SIM.tick(T);
      expect(a.state).toBe('hangar');
      return T.t;
    };
  expect(down(S)).toBeLessThan(down(old));
});
test('colors: some are open, some are opened by deeds; names are what can be written on the models', () => {
  const { HOME, OPERATION, CAMPAIGN } = FAST,
    H = HOME.create();
  expect(HOME.dye(H, '', 'hull', 'dark')).toBe(true);
  expect(HOME.dye(H, 'fa18e', 'tail', 'red')).toBe(true);
  expect([H.look.hull, H.look.sq.fa18e.tail, H.look.sq.fa18f.tail]).toEqual(['dark', 'red', 'none']);
  /* (not opened yet; no such thing) */
  expect(HOME.dye(H, 'fa18e', 'paint', 'black')).toBe(false);
  expect(HOME.dye(H, 'fa18e', 'paint', 'pink')).toBe(false);
  expect(HOME.dye(H, '', 'tail', 'red')).toBe(false);
  for (const part of ['paint', 'camo', 'second', 'tail', 'stripe', 'hull', 'island', 'pattern', 'shade', 'lines'])
    for (const [id, c] of Object.entries(HOME.colors(part))) {
      expect(c.name.length).toBeGreaterThan(2);
      if (c.deed) expect(HOME.DEEDS[c.deed], id).toBeTruthy();
      expect(HOME.open(H, part, id)).toBe(!c.deed);
    }
  /* a deployment won without a loss and without a hit opens what it opens, once */
  const win = (hard, lost, hits) => {
    const C = CAMPAIGN.begin(OPERATION.make('nofly', { rs: 1 }), 1, hard, H);
    C.state = 'won';
    Object.assign(C.total, { lost, hits });
    return HOME.take(H, C).map(n => n.text);
  };
  expect(win(1, 0, 0).length).toBe(3);
  expect(Object.keys(H.deeds).sort()).toEqual(['clean', 'whole', 'win']);
  expect(win(3, 2, 1).sort()).toEqual(['Achievement unlocked: Win on Hard', 'Achievement unlocked: Win on Hardest']);
  expect(HOME.dye(H, 'fa18e', 'paint', 'black')).toBe(true);
  /* names */
  expect(HOME.rename(H, '', '  sea   wolf <b>99</b> and more')).toBe(true);
  expect(H.name).toBe('SEA WOLF B');
  expect(HOME.rename(H, 'mh60s', 'Night Herons')).toBe(true);
  expect(H.look.sq.mh60s.name).toBe('NIGHT HE');
  expect(HOME.rename(H, '', '«»')).toBe(false);
  expect([HOME.renumber(H, '7x5'), H.number, HOME.renumber(H, '0')]).toEqual([true, 75, false]);
  /* a ship kept from before there were any */
  const old = JSON.parse(JSON.stringify(H));
  delete old.look;
  delete old.deeds;
  old.name = 'Meridian';
  expect(HOME.mend(old)).toMatchObject({ name: 'MERIDIAN', look: { hull: 'gray' }, deeds: {} });
});
test("emblems are opened by the squadron itself, and the letters on the fins are the ship's", () => {
  const { HOME, OPERATION, CAMPAIGN, SIM: R } = FAST,
    H = HOME.create();
  expect(HOME.code(H)).toBe('MR');
  HOME.rename(H, '', 'Orca');
  expect(HOME.code(H)).toBe('OR');
  HOME.recode(H, 'z-9x');
  expect(HOME.code(H)).toBe('ZX');
  HOME.recode(H, 'z');
  expect(HOME.code(H)).toBe('OR');
  expect(HOME.dye(H, 'fa18e', 'emblem', 'shark')).toBe(true);
  expect(HOME.dye(H, 'fa18e', 'emblem', 'wolf')).toBe(false);
  /* (an emblem there is no more: the squadron's first one) */
  H.look.sq.fa18e.emblem = 'chevrons';
  H.look.hull = H.look.sq.e2d.paint = 'no such color';
  expect(HOME.mend(H).look.sq.fa18e.emblem).toBe('falcon');
  expect([H.look.hull, H.look.sq.e2d.paint]).toEqual(['gray', 'gray']);
  /* who has flown a mission that went well has it, once each */
  const C = CAMPAIGN.begin(OPERATION.make('nofly', { rs: 1 }), 1, 0, H),
    S = R.create(CAMPAIGN.shift(C)),
    m = S.missions.list.find(m => m.ac.length > 1);
  Object.assign(m, { state: 'done', result: 'success', gone: m.ac.map(i => [i, 1]) });
  CAMPAIGN.close(C, S);
  const type = S.ac[m.ac[0]].type;
  expect(C.merits[type]).toBe(1);
  C.state = 'won';
  C.merits = { fa18e: 7, e2d: 2 };
  let news = HOME.take(H, C).map(n => n.text);
  expect(news.some(t => /CURLEWS: new emblem unlocked, wolf/.test(t))).toBe(true);
  expect(news.some(t => /PETRELS/.test(t))).toBe(false);
  C.merits = { fa18e: 1 };
  news = HOME.take(H, C).map(n => n.text);
  expect(news.some(t => /PETRELS: new emblem unlocked, wolf/.test(t))).toBe(true);
  expect(HOME.dye(H, 'fa18e', 'emblem', 'wolf')).toBe(true);
  expect(HOME.need('fa18e', 'ace')).toBeGreaterThan(HOME.need('e2d', 'ace'));
});

test('stars: an aircraft earns them by its sorties, a new one has none, and the veterans are not sold', () => {
  const { HOME, OPERATION, CAMPAIGN, SIM: R } = FAST,
    H = HOME.create();
  expect([0, 1, 2, 5, 10, 20, 34, 35, 900].map(CAMPAIGN.stars)).toEqual([0, 0, 1, 2, 3, 4, 4, 5, 5]);
  const old = H.wing.find(w => w.type === 'fa18f');
  old.sorties = 34;
  const C = CAMPAIGN.begin(OPERATION.make('nofly', { rs: 1 }), 1, 0, H),
    S = R.create(CAMPAIGN.shift(C)),
    a = S.ac.find(a => a.tail >= 0 && C.wing[a.tail].modex === old.modex);
  expect(a.stars).toBe(4);
  expect(S.ac.filter(b => b !== a).every(b => b.stars === 0)).toBe(true);
  /* a mission it was launched for counts, also one that failed */
  const m = S.missions.list[0];
  Object.assign(m, { state: 'done', result: 'failed', ac: [a.id], gone: [[a.id, 1]] });
  for (const o of S.missions.list) if (o !== m) o.gone = [];
  CAMPAIGN.close(C, S);
  expect(C.wing[a.tail].sorties).toBe(35);
  expect(C.wing.filter(w => w.sorties).length).toBe(1);
  expect(JSON.stringify(C.last)).toContain(`A new star for ${old.modex}`);
  C.state = 'won';
  HOME.take(H, C);
  expect(HOME.best(H, 'fa18f')).toMatchObject({ modex: old.modex, sorties: 35 });
  HOME.buy(H, 'fa18f');
  while (H.wing.filter(w => w.type === 'fa18f').length > 1 && HOME.sell(H, 'fa18f'));
  expect(HOME.best(H, 'fa18f').modex).toBe(old.modex);
  /* a ship kept from before the sorties were counted */
  for (const w of H.wing) {
    delete w.sorties;
    w.shifts = 3;
  }
  expect(HOME.mend(H).wing.every(w => w.sorties === 3)).toBe(true);
});

test('permadeath: at 0% the ship is gone with all it had; what it has done stays, and another is made', () => {
  const { OPERATION, CAMPAIGN, HOME } = FAST,
    end = (H, cause, hull) => {
      const C = CAMPAIGN.begin(OPERATION.make('convoy', { rs: 1 }), 1, 2, H);
      expect(C.perma).toBe(H.perma);
      Object.assign(C, { state: cause ? 'lost' : 'won', cause, hull, funds: 400, merits: { fa18e: 20 } });
      return HOME.take(H, C);
    };
  let H = HOME.commission(null, { name: 'orca', number: '7', perma: true });
  expect([H.name, H.number, H.perma, H.sunk, H.fleet]).toEqual(['ORCA', 7, true, false, []]);
  /* it is won: the deed of a ship that could have sunk, and nobody repairs it for nothing */
  end(H, '', 20);
  expect([H.sunk, H.hull, H.deeds.perma]).toEqual([false, 20, true]);
  HOME.improve(H, 'guns');
  HOME.dye(H, 'fa18e', 'emblem', 'bull');
  /* called home is no end */
  end(H, 'trust', 20);
  expect(H.sunk).toBe(false);
  end(H, '', 20);
  const news = end(H, 'hull', 0);
  expect([H.sunk, H.funds, H.fleet.length]).toEqual([true, 0, 1]);
  expect(news.some(n => /ORCA is lost/.test(n.text))).toBe(true);
  expect(H.fleet[0]).toMatchObject({ name: 'ORCA', end: 'sunk', tours: 4, won: 2, perma: true });
  /* (its two wins are two, not four) */
  expect(H.deeds.three).toBeUndefined();
  /* the next one */
  const to = HOME.after(H);
  expect(to).toEqual({ era: 'now', name: 'MERIDIAN', number: 8 });
  const N = HOME.commission(H, { ...to, perma: false });
  expect([N.funds, N.up, N.xp, N.wing.length, N.log.length, N.hull]).toEqual([150, {}, 2, 20, 0, 100]);
  expect([N.deeds, N.merits, N.look]).toEqual([H.deeds, H.merits, H.look]);
  expect(N.look).not.toBe(H.look);
  expect(N.fleet).toEqual(H.fleet);
  /* without permadeath the same damage is repaired; one given up for another is retired */
  end(N, 'hull', 0);
  expect([N.sunk, N.hull]).toEqual([false, 60]);
  H = HOME.commission(N, { name: 'TERN', number: 5, perma: true });
  expect(H.fleet.map(f => [f.name, f.end])).toEqual([
    ['MERIDIAN', 'retired'],
    ['ORCA', 'sunk'],
  ]);
  /* one that has never sailed leaves no trace */
  expect(HOME.commission(H, { name: 'GULL', number: 6 }).fleet.length).toBe(2);
  /* turned on for a ship there is: once, with all it has */
  const all = JSON.stringify({ ...N, perma: true });
  expect([HOME.harden(N), HOME.harden(N), JSON.stringify(N) === all]).toEqual([true, false, true]);
  /* a ship kept from before there was a choice */
  for (const k of ['perma', 'sunk', 'fleet']) delete N[k];
  expect(HOME.mend(N)).toMatchObject({ perma: false, sunk: false, fleet: [] });
});

test('initiative keeps out of the way: it takes no selected aircraft, undoes no order and turns no ship back', () => {
  const F = load({ fast: true }),
    day = help => {
      const sc = F.SCENARIO.day(5, 2, 0);
      sc.help = help;
      return F.SIM.create(sc);
    },
    run = (S, until, keep) => {
      for (let i = 0; S.t < until; i++) {
        F.SIM.tick(S);
        if (i % 5 === 0) F.HANDLER.help(S, keep);
      }
    },
    gone = S => S.ac.filter(a => a.move || a.order).map(a => a.id);
  /* the first one the catapult crews would take */
  let S = day({ launch: true });
  while (!gone(S).length) run(S, S.t + 0.5);
  const id = gone(S)[0],
    t = S.t;
  S = day({ launch: true });
  run(S, t + 20, [id]);
  expect(gone(S)).not.toContain(id);
  /* no longer selected: it goes, though the player has parked it there */
  S.ac[id].mine = true;
  run(S, t + 21, []);
  expect(gone(S)).toContain(id);
  expect(S.ac[id].mine).toBe(false);
  /* what the player has taken over is not sent on, however long it stands there */
  S = day({ strike: true });
  while (!gone(S).length) run(S, S.t + 0.5);
  const b = gone(S)[0];
  F.SIM.cancel(S, b);
  S.ac[b].mine = true;
  while (S.ac[b].state === 'moving') run(S, S.t + 1, []);
  const at = S.ac[b].at;
  run(S, S.t + 60, []);
  expect([S.ac[b].order, S.ac[b].state, S.ac[b].at]).toEqual([null, 'parked', at]);
  /* the player turns the ship away from the wind: it stays so until the crew would do the same */
  S = day({ bridge: true });
  while (!S.ship.fox) run(S, S.t + 0.5);
  F.SIM.steer(S, false);
  S.ship.mine = true;
  run(S, S.t + 20);
  expect(S.ship.fox).toBe(false);
  for (const e of S.events) e.open = e.close = e.end = 1e6;
  for (const a of S.ac) if (a.state === 'inbound') a.eta = 1e6;
  run(S, S.t + 2);
  expect(S.ship.mine).toBe(false);
});

test('a place of the plan that the wing has nobody for is empty: it is no aircraft that was shot down', () => {
  const { HOME, OPERATION, CAMPAIGN, SIM: R } = FAST;
  let empty = 0;
  for (const seed of [1, 2, 5]) {
    const S = R.create(CAMPAIGN.shift(CAMPAIGN.begin(OPERATION.make('nofly', { rs: 1 }), seed, 3, HOME.create())));
    for (const a of S.ac.filter(a => a.state === 'lost')) {
      empty++;
      expect([a.rec, a.tail]).toEqual([-1, -1]);
    }
    expect(new Set(S.ac.filter(a => a.rec === 0).map(a => a.modex)).size).toBe(S.ac.filter(a => a.rec === 0).length);
  }
  expect(empty).toBeGreaterThan(0);
});

test('the escorts keep their places over the water while all turn, and one that draws a missile is hit by it', () => {
  const { MISSION: M, SCENARIO: C, SIM: R } = FAST,
    make = more => R.create({ ...C.tasks(C.day(3, 2, 1)), ...more }),
    S = make({ escorts: 8 }),
    all = M.fleet(S, 0);
  expect(all.length).toBe(8);
  /* none near the ship, near another, or in the way of whoever comes in astern */
  for (const q of all) {
    expect(Math.hypot(q.x - 166, q.z)).toBeGreaterThan(450);
    if (q.x < 0) expect(Math.abs(q.z)).toBeGreaterThan(350);
    for (const o of all) if (o !== q) expect(Math.hypot(o.x - q.x, o.z - q.z)).toBeGreaterThan(280);
  }
  /* turned by a right angle to starboard: who was ahead is now to port */
  const [f, r] = M.STATIONS[4],
    t = M.fleet(S, Math.PI / 2)[4];
  expect([t.x - 166, t.z].map(Math.round)).toEqual([r, -f]);
  /* in a single shift two sail along that the rules know nothing of; a deployment without any has none */
  expect([M.fleet(make({}), 0).length, make({}).escorts]).toEqual([2, 0]);
  expect(M.fleet(make({ escorts: 0 }), 0)).toEqual([]);
  /* attacks until one of them is sunk by it: the missile was on its way there from the beginning */
  let hit = null;
  for (let seed = 1; seed < 80 && !hit; seed++) {
    const A = make({ escorts: 8 });
    A.missions.rs = seed * 977;
    M.raid(A, A.t + 5, 4);
    const shot = A.raid.shots.find(s => s.off && s.off.sinks);
    if (!shot) continue;
    const i = A.raid.shots.indexOf(shot),
      end = M.missile(A.raid, i, shot.t - 0.01);
    expect(Math.hypot(end.x - shot.off.x, end.z - shot.off.z)).toBeLessThan(10);
    while (A.t < shot.t + 1) R.tick(A);
    hit = M.fleet(A, 0).find(q => q.i === shot.off.i);
    expect(hit).toMatchObject({ sunk: true });
    expect(hit.hit).toBeCloseTo(shot.t, 0);
    expect(A.score.escorts).toBeGreaterThan(0);
    expect(A.escorts).toBe(8 - A.score.escorts);
  }
  expect(hit).not.toBeNull();
});

test('an aircraft on its way past the landing area does not foul it now and then, and one that will be gone does not at all', () => {
  /* along the lane to the port bow catapult, which cuts the corner by less than a meter, a landing a minute off */
  let S = deck(['S128', { eta: 62, fuel: 6 }], null, { open: true });
  expect(SIM.order(S, 0, 'H2').ok).toBe(true);
  for (let i = 0; i < 480; i++) {
    SIM.tick(S);
    expect(
      SIM.foul(S).map(a => a.id),
      'at ' + S.t.toFixed(1)
    ).toEqual([]);
  }
  /* one that is still on its way over it then does, from the beginning and without a break */
  S = deck(['S128', { eta: 62, fuel: 6 }], null, { open: true });
  expect(SIM.order(S, 0, 'K1').ok).toBe(true);
  for (let i = 0; i < 400; i++) {
    SIM.tick(S);
    expect(
      SIM.foul(S).map(a => a.id),
      'at ' + S.t.toFixed(1)
    ).toEqual([0]);
  }
});

test('the first shift of a deployment: nobody comes back from a launch there was not, the wing flies in from shore', () => {
  const { HOME, OPERATION, CAMPAIGN, SIM: R } = FAST,
    C = CAMPAIGN.begin(OPERATION.make('nofly', { rs: 1 }), 3, 2, HOME.create()),
    S = R.create(CAMPAIGN.shift(C));
  expect(S.ashore).toBe(true);
  expect(S.ac.some(a => a.rec === 0)).toBe(true);
  expect(S.log.some(l => /flying in from shore/.test(l.text))).toBe(true);
  expect(S.ac.some(a => a.rec === 0 && a.hang)).toBe(false);
  C.at = 1;
  expect(R.create(CAMPAIGN.shift(C)).ashore).toBe(false);
  expect(R.create(FAST.SCENARIO.day(1, 2, 0)).ashore).toBe(false);
});

test('who is listed for a later launch is told apart, until the deck works for it', () => {
  const { SIGNS, SCENARIO: C, SIM: R, HANDLER: H } = FAST,
    S = R.create(C.day(4, 3, 0)),
    now = () => S.ac.filter(a => SIGNS.later(S, a));
  expect(S.plan.n).toBe(1);
  expect(now().length).toBeGreaterThan(3);
  for (const a of S.ac) {
    const n = SIGNS.later(S, a);
    if (n) expect([n, a.event]).toEqual([a.event, n]);
    if (a.event === 1) expect(n).toBe(0);
  }
  const second = now().filter(a => a.event === 2);
  for (let i = 0; S.plan.n < 2 && S.t < 1500; i++) {
    if (i % 5 === 0) H.play(S);
    R.tick(S);
  }
  expect(S.plan.n).toBe(2);
  for (const a of second) expect(SIGNS.later(S, a)).toBe(0);
});

test('camouflage is opened by achievements too, and a ship from before there was any has none', () => {
  const { HOME } = FAST,
    H = HOME.create();
  expect([H.look.pattern, H.look.sq.f35c.camo]).toEqual(['none', 'none']);
  expect([HOME.dye(H, 'f35c', 'camo', 'soft'), HOME.dye(H, 'f35c', 'second', 'light')]).toEqual([true, true]);
  expect([HOME.dye(H, 'f35c', 'camo', 'dazzle'), HOME.dye(H, '', 'pattern', 'dazzle')]).toEqual([false, false]);
  H.deeds.win = true;
  expect([HOME.dye(H, 'f35c', 'camo', 'dazzle'), HOME.dye(H, '', 'pattern', 'dazzle')]).toEqual([false, true]);
  expect([H.look.sq.f35c.camo, H.look.sq.f35c.second, H.look.pattern]).toEqual(['soft', 'light', 'dazzle']);
  const old = JSON.parse(JSON.stringify(H));
  delete old.look.pattern;
  delete old.look.shade;
  for (const t in old.look.sq) {
    delete old.look.sq[t].camo;
    delete old.look.sq[t].second;
  }
  old.look.sq.f35c.paint = 'light';
  HOME.mend(old);
  expect([old.look.pattern, old.look.shade]).toEqual(['none', 'dark']);
  expect(old.look.sq.f35c).toMatchObject({ paint: 'light', camo: 'none', second: 'dark' });
});

test('who takes off for an urgent flight after the others were called home comes back too', () => {
  for (const type of ['mh60s', 'fa18e']) {
    const jet = type === 'fa18e',
      S = calls([{ at: jet ? 'K2' : 'S200', type }], {
        calls: [{ kind: jet ? 'intercept' : 'medevac', t: 1, n: 1, for: 300, back: 120 }],
      }),
      a = S.ac[0];
    /* it is kept on deck until its recovery has been called with nobody in it */
    a.down = { kind: 'minor', left: 1e9, what: 'a test' };
    if (jet) SIM.order(S, 0, 'C1');
    const ev = () => S.events[S.events.length - 1];
    run(S, 2);
    run(S, ev().back - SIM.K.CALL - S.t + 5);
    expect([type, a.state === 'airborne', ev().called]).toEqual([type, false, true]);
    a.down = null;
    a.fuel = SIM.K.FULL;
    a.arm = 1;
    for (let i = 0; i < 100 && a.state !== 'airborne'; i++) run(S, 1);
    expect([type, a.state]).toEqual([type, 'airborne']);
    expect(SIM.away(S, a)).toBe(true);
    const back = SIM.homeAt(S, a);
    expect(back).toBeGreaterThan(S.t + 100);
    run(S, back - S.t - 20);
    expect(['hover', 'inbound', 'final']).toContain(a.state);
    run(S, 120);
    expect([type, ['airborne', 'inbound', 'hover', 'final'].includes(a.state)]).toEqual([type, false]);
    expect(S.score.traps).toBe(1);
  }
});
test('a spare that an urgent flight took is the spare again afterwards, whether it flew or missed it', () => {
  for (const flies of [true, false]) {
    const S = calls([{ at: 'S200', type: 'mh60s', spare: true }], {
        calls: [{ kind: 'medevac', t: 1, n: 1, for: 120 }],
      }),
      a = S.ac[0];
    if (!flies) a.down = { kind: 'minor', left: 1e9, what: 'a test' };
    run(S, 5);
    expect([a.spare, a.event > 0]).toEqual([false, true]);
    run(S, 115);
    expect(a.state).toBe(flies ? 'airborne' : 'parked');
    run(S, 800);
    expect([flies, a.state, a.event, a.spare]).toEqual([flies, 'parked', 0, true]);
  }
});
test('a launch waits for the aircraft that land late for it, and only for them', () => {
  const make = () =>
    plan(
      [
        { open: 0, close: 200, end: 300, back: 400 },
        { open: 500, close: 800, end: 950 },
      ],
      [
        { at: 'H1', plan: [1, 2], sorties: { 1: { fuel: 5, gripe: null } } },
        { at: 'H2', plan: [1], sorties: { 1: { fuel: 5, gripe: null } } },
      ]
    );
  /* on time: nothing is moved */
  const S = make(),
    go = S => {
      SIM.order(S, 0, 'C1');
      run(S, 40);
      SIM.order(S, 1, 'C1');
      run(S, 90);
      expect(S.ac.map(a => a.state)).toEqual(['airborne', 'airborne']);
      run(S, 260 - S.t);
    };
  go(S);
  expect([S.ac[0].eta, S.events[1].close, S.events[1].end]).toEqual([400, 800, 950]);
  /* the one that flies again is held for four minutes: the launch is moved, and the shift with it */
  const T = make();
  go(T);
  const limit = T.limit;
  T.ac[0].eta += 240;
  run(T, 2);
  expect(T.events[1].close).toBe(990);
  expect([T.events[1].end - 950, T.limit - limit]).toEqual([190, 190]);
  expect(radio(T, 'launch 2 now closes at 16:30')).toBe(true);
  /* … no further than four minutes, whatever happens */
  T.ac[0].eta += 1500;
  run(T, 2);
  expect(T.events[1].close).toBe(800 + SIM.K.SLIP);
  /* the other one has no launch to be late for */
  const U = make();
  go(U);
  U.ac[1].eta += 600;
  run(U, 2);
  expect(U.events[1].close).toBe(800);
});
test("an E-2D's wings go out beside the pointed nose of a jet on the elevator, and it launches past it", () => {
  const ready = at => {
    const S = calls(
      [
        { at: 'C1', type: 'e2d', event: 1 },
        { at, event: 0 },
      ],
      { events: [{ open: 5, close: 900, end: 1000, back: null }] }
    );
    S.ac[0].state = 'ready';
    S.ac[0].spread = 0;
    return S;
  };
  const S = ready('E1');
  run(S, 4);
  expect([S.ac[0].spread, S.ac[0].why]).toEqual([1, 'waiting for the launch window']);
  run(S, 20);
  expect(S.ac[0].state).toBe('airborne');
  expect(S.score.crunches).toBe(0);
  /* the slim shape lies within the boxes, and is a point ahead */
  for (const t of ['fa18e', 'f35c']) {
    const far = f => Math.max(...f.flatMap(p => p.filter((v, i) => i % 2 === 0))),
      tip = f => Math.max(...f.flatMap(p => p.filter((v, i) => i % 2 === 1 && p[i - 1] > far(f) - 0.5)));
    expect(far(TYPES.slim(t, 0, 0, 0, 0, 0))).toBeCloseTo(far(TYPES.foot(t, 0, 0, 0, 0, 0)), 5);
    expect(tip(TYPES.foot(t, 0, 0, 0, 0, 0))).toBeGreaterThan(1.8);
    expect(tip(TYPES.slim(t, 0, 0, 0, 0, 0))).toBeLessThan(1);
  }
});
test('a day begins in one of several ways, and nobody stands in anybody in any of them', () => {
  const { SCENARIO: C, SIM: R, TYPES: Y, GEOM: M } = FAST,
    ways = FAST.DECK.use().days.layouts,
    seen = new Set();
  expect(ways.length).toBeGreaterThan(3);
  for (const L of ways) expect([L.launch.length, L.idle.length, L.reserve.length]).toEqual([6, 2, 3]);
  for (let seed = 1; seed < 40; seed++) {
    const S = R.create(C.tasks(C.day(seed, 3, 1))),
      on = S.ac.filter(R.onDeck),
      foot = a => Y.foot(a.type, a.x, a.y, a.h, 0, 0.1);
    seen.add(on[0].at);
    for (const a of on)
      for (const b of on) if (a.id < b.id) expect(M.touch(foot(a), foot(b)), `${seed}: ${a.at} ${b.at}`).toBe(false);
  }
  expect(seen.size).toBe(ways.length);
});
test('the deck stays as it was left: places are kept, who was in the air lands first, a large wing is aboard as a whole', () => {
  const { CAMPAIGN: K, OPERATION: O, HOME: H, SIM: R, HANDLER: A, TYPES: Y, GEOM: M } = FAST;
  for (const more of [0, 9]) {
    const ship = H.create();
    if (more) {
      ship.up.hangar = 3;
      for (let i = 0; i < more; i++) ship.wing.push({ type: 'fa18e', modex: 350 + i, shifts: 0, sorties: 0 });
    }
    const C = K.begin(O.make('nofly', { rs: 1 }), 5, 1, ship);
    let S = R.create(K.shift(C));
    if (more) expect(S.ac.filter(a => a.tail >= 0 && a.state !== 'lost').length).toBe(ship.wing.length);
    for (let i = 0; !S.over && i < 60000; i++) {
      if (i % 5 === 0) A.play(S);
      R.tick(S);
    }
    K.close(C, S);
    const was = C.deck,
      there = S.ac.filter(a => a.state === 'parked' && a.at && a.at[0] !== 'C' && a.at !== 'T'),
      flying = Object.values(was).filter(w => w.air).length;
    expect(there.length).toBeGreaterThan(1);
    expect(flying).toBeGreaterThan(3);
    const sc = K.shift(C);
    S = R.create(sc);
    for (const a of there) {
      const now = S.ac.find(b => b.tail === a.tail);
      if (now && now.state === 'parked' && !(a.down && a.down.kind === 'major'))
        expect([a.modex, now.at]).toEqual([a.modex, a.at]);
    }
    const stood = there.filter(a => S.ac.some(b => b.tail === a.tail && b.at === a.at)).length;
    expect(stood).toBeGreaterThan(there.length / 2);
    /* most of those in the air come in now, and nobody lands who stood on deck */
    const coming = S.ac.filter(a => a.state === 'inbound');
    expect(coming.length).toBeGreaterThan(2);
    for (const a of coming) expect([a.modex, !!was[a.tail].at]).toEqual([a.modex, false]);
    /* the first launch stands on deck, with three minutes more to get at it */
    const first = S.ac.filter(a => a.event === 1 && a.state !== 'lost');
    expect(first.length).toBeGreaterThan(5);
    for (const a of first) expect([a.modex, a.state, R.fit(a)]).toEqual([a.modex, 'parked', true]);
    expect(S.events[0].open).toBe(SCENARIO.OPEN + 180);
    /* nobody in anybody, no more below than there are bays, everybody there once */
    const on = S.ac.filter(R.onDeck),
      foot = a => Y.foot(a.type, a.x, a.y, a.h, 0, 0);
    for (const a of on)
      for (const b of on) if (a.id < b.id) expect(M.touch(foot(a), foot(b)), a.at + ' ' + b.at).toBe(false);
    expect(S.ac.filter(a => a.state === 'hangar').length).toBeLessThanOrEqual(S.bays);
    const tails = S.ac.filter(a => a.tail >= 0).map(a => a.tail);
    expect(new Set(tails).size).toBe(tails.length);
    expect(tails.length).toBe(C.wing.filter(w => !w.lost).length);
    /* it is kept with the deployment */
    expect(JSON.parse(JSON.stringify(C)).deck).toEqual(was);
  }
});
test('an urgent flight takes one from a later launch when nobody is free, or says what it needs', () => {
  const list = [
      { at: 'S200', type: 'fa18f', plan: [2] },
      { at: 'S210', type: 'fa18f', plan: [1] },
      { at: 'S98', type: 'fa18e' },
      { at: 'F45', type: 'fa18f' },
    ],
    make = (ac, second) =>
      calls(
        ac.map(d => ({ ...d, event: undefined })),
        {
          events: [
            { open: 100, close: 400, end: 500, back: null },
            { open: second, close: second + 300, end: second + 400, back: null },
          ],
          missions: [
            { kind: 'patrol', ev: 1, need: 1, ac: [1] },
            { kind: 'strike', ev: 2, need: 1, ac: [0] },
          ],
        }
      ),
    recon = S => MISSION.call(S, { kind: 'recon', n: 1, for: 360 });
  /* somebody is free: the plan is left alone */
  let S = make(list, 900),
    m = recon(S);
  expect([m.ac, S.missions.list[1].ac]).toEqual([[3], [0]]);
  /* nobody is: the one of the later launch goes, another takes its place */
  S = make(list.slice(0, 3), 900);
  m = recon(S);
  expect([m.ac, S.missions.list[0].ac, S.missions.list[1].ac]).toEqual([[0], [1], [2]]);
  expect([S.ac[0].event, S.ac[1].event, S.ac[2].event]).toEqual([m.ev, 1, 2]);
  expect(radio(S, 'launch 200 within')).toBe(true);
  /* both are wanted at once: the player is told what is needed, and can say who goes */
  S = make(list.slice(0, 3), 300);
  m = recon(S);
  expect(m.ac).toEqual([]);
  expect(radio(S, 'launch one F/A-18F (choose which) within')).toBe(true);
  expect(MISSION.assign(S, 1, m.id).ok).toBe(true);
  expect([m.ac, S.ac[1].event]).toEqual([[1], m.ev]);
  /* there is none aboard at all: it is not asked for */
  S = make(
    [list[2], list[2]].map((d, i) => ({ ...d, at: ['S98', 'S200'][i], plan: [2 - i] })),
    900
  );
  expect(recon(S)).toBe(null);
  expect(S.events.length).toBe(2);
});
test('special liveries: opened by achievements that are counted, worn by the lead, who may be lost', () => {
  const { HOME, CAMPAIGN, OPERATION } = FAST,
    H = HOME.create(),
    all = HOME.colors('special');
  for (const [id, c] of Object.entries(all)) {
    expect(c.name.length).toBeGreaterThan(2);
    if (id !== 'none') expect([id, !!HOME.DEEDS[c.deed], c.says.length > 5]).toEqual([id, true, true]);
    expect(HOME.open(H, 'special', id, 'fa18e')).toBe(id === 'none');
  }
  for (const k in HOME.DEEDS) expect([k, HOME.done(H, k)]).toEqual([k, false]);
  /* every achievement opens something, and the last asks for all the others */
  const opened = ['paint', 'camo', 'tail', 'hull', 'lines', 'pattern', 'special', 'emblem'].flatMap(p =>
    Object.values(HOME.colors(p)).map(c => c.deed)
  );
  for (const k in HOME.DEEDS) expect(opened, k).toContain(k);
  expect(HOME.DEEDS.all.of).toBe(Object.keys(HOME.DEEDS).length - 1);
  /* the last upgrade is one, and it is known at once */
  const R = HOME.create();
  for (const k in HOME.UP) R.up[k] = HOME.UP[k].most;
  R.up.guns--;
  R.funds = 9999;
  expect(HOME.deeds(R)).toEqual([]);
  expect(HOME.improve(R, 'guns')).toBe(true);
  expect(HOME.deeds(R)).toEqual(['Buy every ship upgrade']);
  for (const k in HOME.DEEDS) if (k !== 'all') R.deeds[k] = true;
  expect(HOME.deeds(R)).toEqual(['Unlock every other achievement']);
  R.log.push({ state: 'won', kind: 'landing', hard: 0, lost: 1, hits: 1 });
  expect(HOME.done(R, 'beach')).toBe(true);
  H.tally.intercept = 24;
  expect(HOME.done(H, 'aces')).toBe(false);
  H.tally.intercept = 25;
  expect(HOME.done(H, 'aces')).toBe(true);
  H.deeds.aces = H.deeds.perma = true;
  expect(HOME.dye(H, 'fa18e', 'special', 'ribbon')).toBe(true);
  /* (a helicopter has no wing to be red) */
  expect([HOME.open(H, 'special', 'lone', 'mh60s'), HOME.open(H, 'special', 'lone', 'e2d')]).toEqual([false, true]);
  /* the lead: who has flown most, or the player's own; when it is gone, the next one */
  const mine = H.wing.filter(w => w.type === 'fa18e');
  mine[3].sorties = 9;
  mine[5].sorties = 4;
  expect(HOME.leads(H, H.wing).fa18e).toBe(mine[3].modex);
  expect(HOME.setLead(H, 'fa18e', mine[1].modex)).toBe(true);
  expect(HOME.setLead(H, 'fa18e', 999)).toBe(false);
  expect(HOME.leads(H, H.wing).fa18e).toBe(mine[1].modex);
  mine[1].lost = true;
  expect(HOME.leads(H, H.wing).fa18e).toBe(mine[3].modex);
  expect(HOME.leads(H, H.wing).f35c).toBeUndefined();
  expect(HOME.wearAll(H, 'fa18e', true) && H.look.sq.fa18e.all).toBe(true);
  /* a ship from before all this */
  const old = JSON.parse(JSON.stringify(HOME.create()));
  delete old.tally;
  for (const t in old.look.sq) for (const k of ['special', 'all', 'lead']) delete old.look.sq[t][k];
  HOME.mend(old);
  expect([old.tally, old.look.sq.e2d.special]).toEqual([{ ...CAMPAIGN.TALLY }, 'none']);
  /* a deployment brings what was counted in it */
  const C = CAMPAIGN.begin(OPERATION.make('nofly', { rs: 1 }), 1, 1, H);
  Object.assign(C.tally, { intercept: 3, night: 7, row: 12, best: 31 });
  HOME.take(H, C);
  expect(H.tally).toMatchObject({ intercept: 28, night: 7, row: 12, best: 31 });
  expect(CAMPAIGN.begin(OPERATION.make('nofly', { rs: 1 }), 2, 1, H).tally).toMatchObject({
    intercept: 0,
    row: 12,
    best: 0,
  });
});
test('landings in a row are counted from shift to shift, and a wave-off begins them anew', () => {
  const { CAMPAIGN, OPERATION, HOME, SIM: R, HANDLER } = FAST,
    C = CAMPAIGN.begin(OPERATION.make('nofly', { rs: 1 }), 5, 1, HOME.create());
  C.tally.row = 20;
  const S = R.create(CAMPAIGN.shift(C));
  expect(S.row).toEqual({ now: 20, best: 20 });
  let row = 20,
    best = 20,
    was = { traps: 0, waveoffs: 0 };
  for (let i = 0; !S.over && i < 60000; i++) {
    if (i % 5 === 0) HANDLER.play(S);
    R.tick(S);
    if (S.score.waveoffs > was.waveoffs) row = 0;
    row += S.score.traps - was.traps;
    best = Math.max(best, row);
    was = { traps: S.score.traps, waveoffs: S.score.waveoffs };
  }
  expect(S.score.traps).toBeGreaterThan(5);
  expect(S.row).toEqual({ now: row, best });
  CAMPAIGN.close(C, S);
  expect([C.tally.row, C.tally.best]).toEqual([row, best]);
});
test('on the way home the bridge turns into the wind by itself, and nothing else is done for the player', () => {
  const { CAMPAIGN, OPERATION, HOME, SIM: R, HANDLER } = FAST,
    C = CAMPAIGN.begin(OPERATION.make('nofly', { rs: 1 }), 5, 1, HOME.create());
  C.state = 'transit';
  const go = help => {
    C.help = help;
    const S = R.create(CAMPAIGN.shift(C));
    for (let i = 0; i < 1500; i++) {
      if (i % 5 === 0) HANDLER.help(S);
      R.tick(S);
    }
    return S;
  };
  const S = go({ bridge: true, park: true });
  expect([S.ship.fox, R.wod(S).ok]).toEqual([true, true]);
  expect(S.ac.some(a => a.order || a.move)).toBe(false);
  expect(go({ park: true }).ship.fox).toBe(false);
  /* the player's word comes first */
  S.ship.mine = true;
  R.steer(S, false);
  S.ship.mine = true;
  HANDLER.help(S);
  expect(S.ship.fox).toBe(false);
});
test('a deployment ends with the way home only when the wing is large, and not always then', () => {
  const { CAMPAIGN, OPERATION, HOME, SIM: R } = FAST,
    ends = more => {
      const seen = {};
      for (let seed = 1; seed < 25; seed++) {
        const H = HOME.create();
        for (let i = 0; i < more; i++) H.wing.push({ type: 'fa18e', modex: 350 + i, shifts: 0, sorties: 0 });
        const C = CAMPAIGN.begin(OPERATION.make('nofly', { rs: 1 }), seed, 1, H);
        C.at = C.shifts.length - 1;
        const S = R.create(CAMPAIGN.shift(C));
        Object.assign(S.score, { points: 900, max: 1000 });
        for (const m of S.missions.list) Object.assign(m, { state: 'done', result: 'success' });
        CAMPAIGN.close(C, S);
        seen[C.state] = (seen[C.state] || 0) + 1;
      }
      return seen;
    };
  expect(ends(0)).toEqual({ won: 24 });
  const large = ends(8);
  expect(large.won).toBeGreaterThan(4);
  expect(large.transit).toBeGreaterThan(8);
});
test('nothing left to launch or land: the shift may be skipped to what comes next, or ended', () => {
  const more = { events: [{ open: 5, close: 100, end: 150, back: null }], open: false, limit: 3000 };
  let S = calls([{ at: 'K2', event: 1 }, { at: 'S98' }], { ...more, calls: [{ kind: 'cas', t: 900, n: 1, for: 300 }] });
  expect(SIM.quiet(S)).toBe('');
  run(S, 151);
  expect([S.over, SIM.quiet(S)]).toEqual([false, 'wait']);
  run(S, 750);
  expect([S.t > 900, SIM.quiet(S)]).toEqual([true, '']);
  /* nothing comes up any more: it ends by itself; one with an order that waits for ever is ended by hand */
  S = calls([{ at: 'K2', event: 1 }, { at: 'S98' }, { at: 'S200' }], more);
  S.ac[1].order = { to: 'S200', n: 1, why: 'occupied' };
  run(S, 160);
  expect([S.over, SIM.quiet(S)]).toEqual([false, 'end']);
  /* one that is still to land is waited for */
  S = calls([{ at: 'S98' }, { eta: 400, fuel: 5, group: 'recover' }], more);
  run(S, 160);
  expect(SIM.quiet(S)).toBe('');
});
test('snow: slower work, ice on whoever stands in it, sprayed off on the catapult, melted in the hangar', () => {
  const make = (snow, more) => {
    const S = calls([{ at: 'H1', event: 1 }, { at: 'S98' }, { below: true }, { at: 'S200', type: 'mh60s' }], {
      events: [{ open: 5000, close: 5300, end: 5450, back: null }],
      wx: { night: false, sea: 0, snow, squalls: [{ from: 10, to: 1000 }] },
      ...more,
    });
    return S;
  };
  const S = make(true),
    T = make(false);
  run(S, 60);
  run(T, 60);
  const w = SIM.weather(S),
    r = SIM.weather(T);
  expect([w.falls, w.snow, w.rain]).toEqual([true, true, false]);
  expect([r.falls, r.snow, r.rain]).toEqual([true, false, true]);
  expect(w.work).toBeCloseTo(0.7, 5);
  expect(r.work).toBeCloseTo(0.75, 5);
  expect(w.bolter).toBe(r.bolter);
  /* three minutes of it, and no sooner; a helicopter and one in the hangar have none; rain leaves none */
  run(S, 120);
  expect(S.ac.map(a => SIM.iced(a))).toEqual([false, false, false, false]);
  run(S, 25);
  run(T, 145);
  expect(S.ac.map(a => SIM.iced(a))).toEqual([true, true, false, false]);
  expect(T.ac.some(a => SIM.iced(a))).toBe(false);
  expect(radio(S, 'icing up')).toBe(true);
  /* on the catapult: the spray first, twenty seconds of it at the pace there is, then the usual */
  const hook = Q => {
    SIM.order(Q, 0, 'C1');
    for (let i = 0; i < 200 && Q.ac[0].state !== 'hookup'; i++) run(Q, 0.5);
    expect(Q.ac[0].state).toBe('hookup');
    const t = Q.t;
    return [Q.ac[0].until - t, Q.ac[0].spray && Q.ac[0].spray.to - t];
  };
  const [cold, spray] = hook(S),
    [wet, none] = hook(T);
  expect(none).toBe(null);
  expect(spray).toBeCloseTo(SIM.K.ICE.spray / 0.7, 0);
  expect(cold - spray).toBeCloseTo(SIM.K.HOOKUP / 0.7, 0);
  expect(wet).toBeCloseTo(SIM.K.HOOKUP / 0.75, 0);
  expect(FAST.SIGNS.of(S, S.ac[0]).icon).toBe('snow');
  run(S, spray + 1);
  expect([S.ac[0].spray, SIM.iced(S.ac[0]), S.ac[0].state]).toEqual([null, false, 'hookup']);
  /* the hangar melts it; on deck it goes by itself when the snow has stopped, slowly */
  expect(FAST.SIGNS.ice(S, S.ac[1])).toBe(true);
  SIM.order(S, 1, 'HANGAR');
  for (let i = 0; i < 400 && S.ac[1].state !== 'hangar'; i++) run(S, 0.5);
  run(S, 1);
  expect([S.ac[1].state, S.ac[1].ice]).toEqual(['hangar', 0]);
  const Q = make(true, { wx: { night: false, sea: 0, snow: true, squalls: [{ from: 0, to: 200 }] } });
  run(Q, 200);
  expect(SIM.iced(Q.ac[1])).toBe(true);
  run(Q, 120);
  expect(SIM.iced(Q.ac[1])).toBe(false);
});
test('snow lies on the deck and goes again; it falls now and then in a single shift, and not in every sea', () => {
  const { RAIN, SCENARIO: C, CAMPAIGN, OPERATION, HOME } = FAST,
    wx = { snow: true, squalls: [{ from: 100, to: 500 }] },
    at = t => RAIN.at(wx, t);
  expect(at(0)).toMatchObject({ fall: 0, wet: 0, lie: 0, snow: true });
  expect(at(200).fall).toBe(1);
  expect(at(200).lie).toBeGreaterThan(0.1);
  expect(at(400)).toMatchObject({ wet: 0, lie: 1 });
  expect(at(560).lie).toBe(1);
  expect(at(800).lie).toBeGreaterThan(0.2);
  expect(at(1200).lie).toBe(0);
  expect(RAIN.at({ squalls: wx.squalls }, 400)).toMatchObject({ wet: 1, lie: 0, snow: false });
  expect(RAIN.seen(at(400))).toBeLessThan(RAIN.seen({ snow: false }));
  let snow = 0,
    rain = 0;
  for (let seed = 1; seed < 150; seed++) {
    const wx = C.day(seed, 2, 3).wx;
    if (wx.squalls.length) wx.snow ? snow++ : rain++;
    else expect(wx.snow).toBe(false);
  }
  expect(snow).toBeGreaterThan(10);
  expect(rain).toBeGreaterThan(snow * 2);
  const K = CAMPAIGN.begin(OPERATION.make('nofly', { rs: 1 }), 5, 3, HOME.create());
  for (K.at = 0; K.at < K.shifts.length; K.at++) expect(CAMPAIGN.shift(K).wx.snow).toBe(false);
});
test('the north: one operation in five, told with its own names; snow for rain and more shifts at night', () => {
  const { OPERATION: O, CAMPAIGN, HOME } = FAST;
  let north = 0,
    all = 0,
    some = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const three = O.offer(seed, 1 + (seed % 3));
    if (three.some(o => o.north)) some++;
    for (const op of three) {
      all++;
      expect(O.NORTH.includes(op.place)).toBe(op.north);
      expect(O.PLACES.includes(op.place)).toBe(!op.north);
      if (!op.north) continue;
      north++;
      /* (no town or strait of the south in it) */
      expect(op.text.join(' ')).not.toMatch(
        /Hadrin|Corvin|Merrow|Tarsk|Olvena|Dunmere|Sable|Vesna|Karstow|Ebbing|Orlen/
      );
    }
  }
  expect(north / all).toBeGreaterThan(0.13);
  expect(north / all).toBeLessThan(0.27);
  expect(some / 200).toBeGreaterThan(0.35);
  expect(some / 200).toBeLessThan(0.65);
  /* the weather of the shifts */
  const count = cold => {
    const n = { shifts: 0, night: 0, falls: 0, snow: 0, north: 0 };
    for (let seed = 1; seed < 30; seed++) {
      const C = CAMPAIGN.begin({ ...O.make('nofly', { rs: seed }), north: cold }, seed, 2, HOME.create());
      for (C.at = 0; C.at < C.shifts.length; C.at++) {
        const wx = CAMPAIGN.shift(C).wx;
        n.shifts++;
        if (wx.night) n.night++;
        if (wx.squalls.length) n.falls++;
        if (wx.snow) n.snow++;
        if (wx.north) n.north++;
      }
    }
    return n;
  };
  const N = count(true),
    S = count(false);
  expect([N.snow, N.north]).toEqual([N.shifts, N.shifts]);
  expect([S.snow, S.north]).toEqual([0, 0]);
  expect(N.night).toBeGreaterThan(S.night * 1.3);
  expect(N.falls).toBeGreaterThan(S.falls);
  /* an easy deployment there: the look of it, and nothing that makes it harder */
  const E = CAMPAIGN.begin({ ...O.make('nofly', { rs: 3 }), north: true }, 3, 0, HOME.create());
  for (E.at = 0; E.at < E.shifts.length; E.at++) {
    const wx = CAMPAIGN.shift(E).wx;
    expect([wx.north, wx.squalls.length]).toEqual([true, 0]);
  }
});

test('the supply helicopter is moved by nobody: no way is looked for, for it, that would never end', () => {
  const S = deck(['S168'], null, { open: true, troubles: [{ kind: 'helo', t: 1, place: 'B2', for: 60 }] });
  run(S, 400, () => S.ac.some(a => a.helo && a.state === 'parked'));
  const h = S.ac.find(a => a.helo);
  expect(h).toBeTruthy();
  Object.assign(h, { state: 'parked', at: 'B2', x: DECK.nodes.B2.x, y: DECK.nodes.B2.y, h: 0 });
  for (const P of DECK.places) {
    expect(ROUTE.plan(S, h, P.id, { free: true })).toBe(null);
    expect(SIM.preview(S, h.id, P.id)).toBe(null);
  }
});

/* (the user's: every landing of a shift kept the day before ended in an error, and that was the end of the game) */
test('a shift kept by an earlier version is played on to its end', () => {
  const { SIM, SAVE, CAMPAIGN, HANDLER } = FAST,
    old = require('./support/old-shift.json'),
    S = SIM.mend(SAVE.unpack(old.state)),
    C = CAMPAIGN.mend(old.C);
  expect(S.score.traps).toBe(0);
  for (let i = 0; !S.over; i++) {
    if (i % 5 === 0) HANDLER.play(S);
    SIM.tick(S);
  }
  expect(S.score.traps).toBeGreaterThan(4);
  expect(S.score.points / S.score.max).toBeGreaterThan(0.6);
  CAMPAIGN.close(C, S);
  expect(C.at).toBe(2);
  /* one that is of today is left as it is */
  const now = SIM.create(CAMPAIGN.shift(C)),
    was = SAVE.pack(now);
  expect(SAVE.pack(SIM.mend(now))).toBe(was);
});

/* (the user, twice: "again I have no spare", though one that had just landed was free) */
test('there is always a spare while somebody is free: named by itself, or by the player', () => {
  const { SIM, MISSION } = FAST,
    make = (list, more) =>
      SIM.create({
        seed: 3,
        open: true,
        limit: 9000,
        events: [{ open: 900, close: 1200, end: 1300, back: null }],
        aircraft: list.map((d, i) => ({ modex: 200 + i, group: 'stay', pilot: true, ...d })),
        missions: [{ kind: 'patrol', ev: 1, need: 2, ac: [0, 1] }],
        ...more,
      }),
    spares = S => S.ac.filter(a => a.spare).map(a => a.modex),
    two = [
      { at: 'S98', event: 1, group: 'launch' },
      { at: 'S128', event: 1, group: 'launch' },
    ];
  /* none from the start: the one on deck, not the one below, nor the helicopter */
  let S = make([
    ...two,
    { below: true },
    { at: 'S200', type: 'mh60s' },
    { at: 'S221', fuel: 12, arm: 1, load: 'fighter' },
  ]);
  run(S, 2);
  expect(spares(S)).toEqual([204]);
  expect(S.log.some(l => l.text === '204 is the spare aircraft now')).toBe(true);
  /* it is badly damaged: somebody else, and it is no spare any more */
  S.ac[4].down = { kind: 'major', left: 200, what: 'fire damage' };
  run(S, 2);
  expect(spares(S)).toEqual([202]);
  /* the player wants another; one that flies, or a helicopter, cannot be it */
  S.ac[4].down = null;
  expect(SIM.maySpare(S, S.ac[4])).toBe(true);
  expect(SIM.spare(S, 4).ok).toBe(true);
  expect(spares(S)).toEqual([204]);
  expect([0, 3, 4].map(i => SIM.maySpare(S, S.ac[i]))).toEqual([false, false, false]);
  /* one that has just landed */
  S = make([...two, { group: 'recover', at: undefined, eta: 40, fuel: 5, arm: 0.4 }]);
  run(S, 30);
  expect(spares(S)).toEqual([]);
  run(S, 60);
  expect(spares(S)).toEqual([202]);
  /* nothing left to launch, or a deck without missions: nobody */
  S = make([...two, { at: 'S221' }], { events: [{ open: -30, close: -20, end: -10, back: null }] });
  run(S, 5);
  expect(spares(S)).toEqual([]);
  expect(MISSION.reserve(S)).toBe(null);
  S = make([...two, { at: 'S221' }], { missions: undefined });
  run(S, 5);
  expect(spares(S)).toEqual([]);
});

/* (the user: "an order to one that is landing is not always carried out") */
test('an order given to one that is landing holds: the crews do not undo it, and it says why it has to wait', () => {
  const { SIM, HANDLER } = FAST,
    land = (to, at, jobs, more, o) => {
      const S = SIM.create({
          seed: 1,
          open: true,
          limit: 90000,
          events: [
            { open: -500, close: -400, end: -300, back: null },
            { open: 1500, close: 1800, end: 1900, back: null },
          ],
          aircraft: [
            { modex: 301, group: 'recover', eta: 60, fuel: 6, arm: 0.5, miss: false, event: 2, ...o },
            ...(more || []),
          ],
        }),
        a = S.ac[0];
      S.help = { strike: false, park: false, bring: false, bridge: false, launch: false, ...jobs };
      let told = false,
        came = 0,
        left = false;
      for (let i = 0; i < 4000; i++) {
        if (i % 5 === 0) HANDLER.help(S, []);
        SIM.tick(S);
        if (!told && S.t >= 60 + at) {
          told = true;
          a.mine = SIM.order(S, 0, to).ok;
        }
        const there = to === 'HANGAR' ? a.state === 'hangar' : a.at === to && a.state === 'parked';
        if (there) came = came || S.t;
        else if (came) left = true;
      }
      return { S, a, came: came > 0, left };
    };
  for (const at of [-50, -4, 1, 5])
    for (const [to, jobs, o] of [
      ['HANGAR', { bring: true }, {}],
      ['E1', { strike: true }, { event: 0 }],
      ['F87', { park: true }, {}],
      ['S200', { park: true, strike: true }, { event: 0 }],
    ]) {
      const r = land(to, at, jobs, null, o);
      expect([to, at, r.came, r.left]).toEqual([to, at, true, false]);
    }
  /* the spot is taken: it waits, and says so once */
  const w = land('S200', -20, {}, [{ modex: 120, group: 'stay', at: 'S200', pilot: true }]);
  expect(w.a.at).toBe('T');
  expect(w.S.log.filter(l => l.text === '301 waits on the landing area: Corral 1 is taken by 120').length).toBe(1);
  /* a hung weapon: not below, but the spot it was given before is not forgotten */
  const S = SIM.create({
    seed: 1,
    open: true,
    limit: 9000,
    events: [{ open: 1500, close: 1800, end: 1900, back: null }],
    aircraft: [{ modex: 301, group: 'recover', eta: 60, fuel: 6, arm: 0.5, hung: true }],
  });
  expect(SIM.order(S, 0, 'S200').ok).toBe(true);
  expect(SIM.order(S, 0, 'HANGAR').ok).toBe(false);
  expect(S.ac[0].after).toBe('S200');
});

/* (the user: an evacuation and an airlift look odd on a ship full of strike aircraft) */
test('every operation is played with the jets, and one that is no more is given another in its place', () => {
  const { OPERATION, CAMPAIGN, SIM, MISSION } = FAST;
  for (const [kind, K] of Object.entries(OPERATION.KINDS)) {
    const jets = K.task.calls.filter(c => MISSION.KINDS[c.kind].only !== 'heli').length;
    expect([kind, jets / K.task.calls.length >= 0.5]).toEqual([kind, true]);
    /* what is told of a mission belongs to the operation */
    for (const what in K.at || {})
      for (let i = 0; i < 20; i++) {
        const t = OPERATION.target(what, { rs: i * 77 + 5 }, { kind });
        expect(
          K.at[what].some(x => t.startsWith(x)),
          `${kind} ${what}: ${t}`
        ).toBe(true);
      }
  }
  const offered = new Set();
  for (let seed = 1; seed < 80; seed++) for (const op of OPERATION.offer(seed, 0)) offered.add(op.kind);
  expect([...offered].sort()).toEqual(['convoy', 'nofly', 'pirates', 'rescuers', 'truce']);
  /* a deployment that was begun with one of the old: on with another, the same whenever it is read, all else as it was */
  const C = CAMPAIGN.begin(OPERATION.make('convoy', { rs: 4 }), 4, 0);
  C.at = 1;
  C.op = { ...C.op, kind: 'relief', name: 'Operation Clean Water' };
  const text = JSON.stringify(C),
    A = CAMPAIGN.mend(JSON.parse(text)),
    B = CAMPAIGN.mend(JSON.parse(text));
  expect(A).toEqual(B);
  expect([A.op.kind, A.op.aim, A.at]).toEqual(['pirates', 'Stop the pirates', 1]);
  expect(CAMPAIGN.mend(JSON.parse(JSON.stringify(A)))).toEqual(A);
  expect(SIM.create(CAMPAIGN.shift(A)).events.length).toBeGreaterThan(0);
});

test('the map of a deployment is named after a place its text speaks of', () => {
  const { OPERATION } = FAST;
  for (const kind in OPERATION.KINDS)
    for (let i = 1; i < 60; i++) {
      const op = OPERATION.make(kind, { rs: i * 991 }),
        name = OPERATION.where(op),
        text = op.text.join(' ').toLowerCase();
      /* (a few name no place at all: then it is where the operation is) */
      if (name === op.place) continue;
      expect(text, `${kind} ${i}`).toContain(name.toLowerCase());
      expect(
        text.includes(op.place.toLowerCase()) && text.indexOf(op.place.toLowerCase()) < text.indexOf(name.toLowerCase())
      ).toBe(false);
    }
  const op = { place: 'the Gulf of Ombra' };
  const at = text => OPERATION.where({ ...op, text: [text] });
  expect(at('Pirates are attacking ships in the Hadrin Channel.')).toBe('the Hadrin Channel');
  expect(at('Two pilots are hiding near the Vesna Archipelago.')).toBe('the Vesna Archipelago');
  expect(at('Pirates control the coast near Vesna.')).toBe('Vesna');
  expect(at('The harbor at Port Sable is in enemy hands.')).toBe('Port Sable');
  expect(at('An enemy fleet left port during the night.')).toBe('the Gulf of Ombra');
});

/* ------------------------------------------------------------------ the ships (js/deck.js, js/ship-*.js) */
/* one test for whatever ships there are: a new one is tested by being added */
for (const id of Object.keys(FAST.DECK.eras)) {
  test(`ship ${id}: its file names places it has, everybody can get everywhere, a day can begin on it`, () => {
    const { DECK: D, TYPES: Y, GEOM: M, SIM: R, ROUTE: W, SCENARIO: C } = FAST,
      era = D.use(id),
      H = era.handler,
      is = (list, kinds, what) => {
        for (const p of list) expect(kinds, `${what}: ${p}`).toContain((D.nodes[p] || {}).kind);
      },
      stand = ['spot', 'pack', 'bow', 'hold'];
    is(H.bow, ['bow'], 'bow');
    for (const k of ['side', 'up', 'again', 'idle', 'pads', 'hung', 'wide', 'away']) is(H[k], stand, k);
    is(H.late, [...stand, 'lift', 'cat'], 'late');
    for (const k of ['hurt', 'landed', 'idle', 'up']) is(H.lifts[k], ['lift'], k);
    is(era.pads, stand, 'pads');
    is(era.days.cats, ['cat'], 'cats');
    is(era.days.supplies, ['bow'], 'supplies');
    is(era.keep.room.concat(era.keep.helis, era.keep.jets), stand, 'keep');
    /* (one may be left out: a helicopter's) */
    expect(new Set(era.keep.room).size).toBe(era.keep.room.length);
    expect(era.keep.room.length).toBeGreaterThan(
      D.places.filter(p => ['spot', 'pack', 'bow'].includes(p.kind)).length - 2
    );
    /* whoever flies nothing for now is not left on the landing area or on a catapult's track in every layout */
    for (const L of era.days.layouts) {
      expect(L.launch.length).toBe(era.days.wave);
      is([...L.launch, ...L.idle, ...L.reserve], stand, 'layout');
      for (const p of L.reserve) expect(D.nodes[p].foul, p).toBe(false);
    }
    /* the catapults on the bow have their tracks, the elevators and the hangar's bays are inside the ship */
    expect(Object.keys(D.tracks)).toEqual(D.bow);
    for (const c of D.bow) for (const p of D.tracks[c]) expect(D.nodes[p].x).toBeGreaterThan(D.cats[c].x);
    for (let n = era.hangar.bays; n < era.hangar.bays + 8; n += 2) {
      const S = R.create({ era: id, open: true, bays: n, launch: { open: 0, close: 1 }, aircraft: [] }),
        b = R.bays(S);
      expect(S.bays).toBe(n);
      expect(b.first).toBeGreaterThan(30);
      expect(b.first + (n - 1) * b.step).toBeLessThan(D.BOW - 30);
    }
    /* no two places share room */
    const all = D.places.filter(p => p.kind !== 'trap'),
      foot = p => Y.foot(era.wing.plan, p.x, p.y, p.h, 0);
    for (const a of all)
      for (const b of all) if (a.id < b.id) expect(M.touch(foot(a), foot(b)), `${a.id} ${b.id}`).toBe(false);
    /* from the wires to every place, and from every place to every catapult and elevator */
    const S = R.create({ era: id, open: true, launch: { open: 0, close: 1 }, aircraft: [] }),
      goes = (from, to) => {
        const N = D.nodes[from],
          me = { id: 0, type: era.wing.plan, at: from, x: N.x, y: N.y, h: N.h, pilot: true, state: 'parked' };
        return W.plan(S, me, to);
      };
    for (const p of all) expect(goes('T', p.id), 'T to ' + p.id).toBeTruthy();
    for (const p of all)
      for (const to of [...Object.keys(D.cats), ...Object.keys(D.lifts)])
        if (p.id !== to) expect(goes(p.id, to), `${p.id} to ${to}`).toBeTruthy();
    /* … with somebody waiting behind every bow catapult too: from the wires to every elevator, and off it again */
    const F = R.create({
      era: id,
      open: true,
      launch: { open: 0, close: 1 },
      aircraft: ['T', ...D.bow.map(c => D.cats[c].hold)].map((at, i) => ({ modex: i, group: 'stay', at, pilot: true })),
    });
    const cut = Object.keys(D.lifts).filter(e => {
      const N = D.nodes[e];
      return !(
        W.plan(F, F.ac[0], e) && era.handler.up.some(p => W.plan(F, { ...F.ac[0], at: e, x: N.x, y: N.y, h: N.h }, p))
      );
    });
    /* (today's first one lies forward of them) */
    expect(cut).toEqual({ now: ['E1'] }[id] || []);
    /* nobody stands in anybody on any day */
    for (let seed = 1; seed < 25; seed++) {
      const T = R.create(C.tasks(C.day(seed, 3, 1, id))),
        on = T.ac.filter(R.onDeck);
      expect(T.era).toBe(id);
      expect(T.ac.filter(a => a.state === 'hangar').length).toBeLessThanOrEqual(T.bays);
      for (const a of on)
        for (const b of on)
          if (a.id < b.id)
            expect(
              M.touch(Y.foot(a.type, a.x, a.y, a.h, 0, 0.1), Y.foot(b.type, b.x, b.y, b.h, 0, 0.1)),
              `${seed}: ${a.at} ${b.at}`
            ).toBe(false);
    }
  });
  test(`ship ${id}: the handler plays quiet days on it without a collision`, () => {
    const { SIM: R, SCENARIO: C, HANDLER: A } = FAST;
    let sum = 0;
    for (const seed of [2, 5, 6]) {
      const S = R.create(C.tasks(C.day(seed, 2, 0, id)));
      for (let i = 0; !S.over; i++) {
        if (i % 5 === 0) A.play(S);
        R.tick(S);
      }
      expect(S.score.crunches, 'seed ' + seed).toBe(0);
      sum += S.score.points / S.score.max / 3;
    }
    expect(sum).toBeGreaterThan(0.85);
  });
}
test('two ships at once: each state is played on its own deck', () => {
  const { SIM: R, SCENARIO: C, HANDLER: A, DECK: D } = FAST,
    begin = id => R.create(C.tasks(C.day(4, 2, 2, id))),
    step = (S, i) => {
      if (i % 5 === 0) A.play(S);
      R.tick(S);
    },
    ids = Object.keys(D.eras),
    alone = ids.map(id => {
      const S = begin(id);
      for (let i = 0; i < 6000; i++) step(S, i);
      return JSON.stringify(S);
    }),
    both = ids.map(begin);
  /* in turns, and with somebody looking at the other one in between */
  for (let i = 0; i < 6000; i++) for (const S of both) step(S, i);
  both.forEach((S, k) => expect(JSON.stringify(S) === alone[k], ids[k]).toBe(true));
});
test('a shift kept by a version with one ship only is today’s ship’s', () => {
  const { SIM: R, SCENARIO: C, DECK: D } = FAST,
    S = R.create(C.day(1, 2, 0));
  expect(S.era).toBe('now');
  delete S.era;
  D.use('60');
  R.mend(S);
  expect(S.era).toBe('now');
  R.tick(S);
  expect(D.era.id).toBe('now');
});
for (const id of Object.keys(FAST.DECK.eras))
  test(`ship ${id}: its wing: every mission has a type that is made for it, and everybody flies what it can`, () => {
    const { DECK: D, TYPES: Y, MISSION: K, SCENARIO: C, SIM: R } = FAST,
      W = D.use(id).wing,
      seen = new Set();
    for (const t of [...W.jets, W.plan, W.stand, W.jam, W.heli, W.eyes, ...W.extra.map(x => x.type)])
      expect(Y[t], t).toBeTruthy();
    for (const k in W.does) {
      expect(K.KINDS[k], k).toBeTruthy();
      for (const t in W.does[k]) expect(W.jets, `${k} ${t}`).toContain(t);
    }
    for (const k in K.KINDS) expect(K.suits(k, K.best(k)), k).toBe(1);
    for (let hard = 0; hard < 4; hard++)
      for (let seed = 1; seed <= 12; seed++) {
        const E = 2 + (seed % 3),
          sc = C.tasks(C.day(seed, E, hard, id)),
          n = sc.aircraft.map(d => d.modex);
        expect(new Set(n).size).toBe(n.length);
        for (const d of sc.aircraft) seen.add(d.type);
        for (const m of sc.missions) {
          expect(m.ac.length).toBe(m.need);
          for (const i of m.ac) {
            expect(K.suits(m.kind, sc.aircraft[i].type), `${hard} ${seed} ${m.kind}`).toBeGreaterThan(0.5);
            expect(sc.aircraft[i].plan).toContain(m.ev);
          }
        }
        /* one tanker and at most one radar aircraft a launch, and the rules know the tanker */
        const S = R.create(sc);
        for (let ev = 1; ev <= E; ev++) {
          const list = sc.missions.filter(m => m.ev === ev && m.kind === 'tanker');
          expect(list.length, `${hard} ${seed} ${ev}`).toBe(1);
          expect(S.events[ev - 1].tanker).toBe(list[0].ac[0]);
        }
      }
    expect([...seen].sort()).toEqual([...new Set([...W.jets, ...W.extra.map(x => x.type)])].sort());
  });

/* a deck of the 1960s' ship, with missions */
const old = (list, more) =>
  FAST.SIM.create({
    era: '60',
    seed: 3,
    open: true,
    limit: 3000,
    events: [{ open: 5, close: 900, end: 1000, back: null }],
    missions: [],
    ...more,
    aircraft: list.map((d, i) => ({ modex: 200 + i, group: 'stay', pilot: true, ...d })),
  });
const forth = (S, sec, play) => {
  for (let i = 0; i < sec * 10 && !S.over; i++) {
    if (play && i % 5 === 0) FAST.HANDLER.play(S);
    FAST.SIM.tick(S);
  }
};
test('a submarine: the helicopter is armed with torpedoes for it; if it is not met, its own run for the ship', () => {
  const { MISSION: K, SIM: R } = FAST,
    S = old([
      { type: 'sh3a', at: 'S112' },
      { type: 'a4e', at: 'S142' },
    ]),
    m = K.call(S, { kind: 'sub', n: 1, for: 320 }),
    h = S.ac[0];
  expect(m.ac).toEqual([0]);
  expect([h.load, h.arm]).toEqual(['torpedo', 0]);
  expect(S.log.some(l => /^SUBMARINE: .* Launch 200/.test(l.text))).toBe(true);
  expect(K.assign(S, 1, m.id).why).toBe('Submarine hunt needs an SH-3A');
  forth(S, 200);
  expect(h.state).toBe('airborne');
  forth(S, 130);
  expect(m.state).toBe('done');
  /* the same one, and nobody goes: it is told in time, and what they hit is out of order for long */
  let hits = 0,
    runs = 0;
  for (let seed = 1; seed < 12; seed++) {
    const T = old([{ type: 'sh3a', at: 'S112', fuel: 0, down: { kind: 'minor', left: 1e6 } }], { seed }),
      n = K.call(T, { kind: 'sub', n: 1, for: 100 });
    if (!n) continue;
    while (T.t < n.hit + 60 && !T.raid) R.tick(T);
    expect(T.raid.shots.map(s => s.torp)).toEqual([true, true]);
    runs++;
    const at = T.raid.t;
    while (!T.raid.told) R.tick(T);
    expect(at - T.t).toBeGreaterThan(20);
    expect(T.log[T.log.length - 1].text).toMatch(/^TORPEDOES IN THE WATER/);
    /* (it runs under the water, and nothing shoots at it) */
    expect(K.missile(T.raid, 0, at - 5).y).toBeLessThan(-16);
    forth(T, 60);
    const out = Object.values(T.catDown).filter(t => t > T.t).length + Object.values(T.lift).filter(L => L.down).length;
    expect(out).toBe(T.score.hits);
    hits += T.score.hits;
  }
  expect(runs).toBe(11);
  expect(hits).toBeGreaterThan(8);
  expect(hits).toBeLessThan(20);
});
test('at night the A-6A finds what others miss, on the ship of the 1960s only', () => {
  const { MISSION: K } = FAST,
    odds = (type, night) => {
      const S = old([{ type, at: 'C1' }], {
          wx: { night, sea: 0, squalls: [] },
          missions: [{ kind: 'strike', ev: 1, need: 1, ac: [0] }],
        }),
        m = S.missions.list[0];
      m.gone.push([0, 0]);
      return K.odds(S, m);
    };
  expect(odds('a6a', true).p).toBe(odds('a6a', false).p);
  expect(odds('a4e', false).p - odds('a4e', true).p).toBeCloseTo(0.2, 5);
  expect(odds('a4e', true).why).toBe('no A-6A at night');
  expect(FAST.DECK.use().wing.dark).toBe(undefined);
});
test('the operations of the 1960s: two of their own, nothing said in them that was not there yet', () => {
  const { OPERATION: O, DECK: D, MISSION: K, SCENARIO: C, SIM: R } = FAST;
  /* (another test may have left another ship's deck) */
  D.use('now');
  const today = O.kinds();
  D.use('60');
  const kinds = O.kinds();
  expect(kinds.filter(k => !today.includes(k)).sort()).toEqual(['blockade', 'hunt']);
  expect(today.filter(k => !kinds.includes(k)).sort()).toEqual(['nofly', 'pirates']);
  const late = /EA-18|F\/A-18|E-2D|MH-60|SEAD|no-fly|drone|satellite|GPS|corvette|cruise/i;
  for (const k of kinds)
    for (let i = 1; i < 60; i++) {
      const op = O.make(k, { rs: i * 991 }),
        text = [op.aim, op.name, ...op.text, op.task.name, op.task.says].join(' ');
      expect(text).not.toMatch(late);
      expect(text).not.toMatch(/[{}—]|undefined/);
      expect(text.length).toBeGreaterThan(120);
      for (const m in K.KINDS) expect(O.target(m, { rs: i * 77 }, op)).not.toMatch(late);
    }
  for (let hard = 0; hard < 4; hard++) expect(O.offer(5 + hard, hard).length).toBe(3);
  /* every one of them can be dealt, its special task too, and nobody is called for boats who has torpedoes to hang */
  for (const k of kinds) {
    const S = R.create(C.tasks(C.day(7, 3, 2, '60'), O.make(k, { rs: 7 }), true));
    expect(S.missions.calls.length, k).toBeGreaterThan(0);
    for (const c of S.missions.calls) expect(K.best(c.kind), `${k} ${c.kind}`).toBeTruthy();
  }
  D.use();
  expect(O.kinds()).toEqual(today);
});

/* ------------------------------------------------------------------ what the handler learned on the smaller deck (12.2) */
test('the handler tows away a wreck between two places, and takes off a catapult whoever has no weapons for a new mission', () => {
  const { SIM: R, MISSION: K } = FAST,
    S = old([
      { type: 'f4b', at: 'S112' },
      { type: 'f4b', at: 'S99', event: 1 },
    ]),
    a = S.ac[0];
  R.order(S, 0, 'C2');
  while (a.x < 180) R.tick(S);
  R.hold(S, 0);
  forth(S, 5);
  R.cancel(S, 0);
  expect([a.state, a.at]).toEqual(['parked', null]);
  a.down = { kind: 'major', left: 200, what: 'collision damage' };
  forth(S, 150, true);
  expect(['hangar', 'lift'].includes(a.state) || a.at).toBeTruthy();
  /* on the waist catapult with a fighter's weapons, and sent on a strike */
  const T = old([{ type: 'f4b', at: 'S99', event: 1, load: 'fighter' }], {
    missions: [{ kind: 'patrol', ev: 1, need: 1, ac: [0] }],
    events: [{ open: 400, close: 900, end: 1000, back: null }],
  });
  R.order(T, 0, 'C3');
  while (T.ac[0].state !== 'ready') R.tick(T);
  expect(T.ac[0].at).toBe('C3');
  K.assign(T, 0, K.add(T, { kind: 'strike', ev: 1, need: 1 }).id);
  expect(T.ac[0].arm).toBe(0);
  forth(T, 120, true);
  expect(T.ac[0].at).not.toBe('C3');
});
test('supplies: the helicopter does not come down on one that has only begun to leave', () => {
  const { SIM: R } = FAST,
    S = R.create({
      open: true,
      limit: 3000,
      launch: { open: 0, close: 2000 },
      troubles: [{ kind: 'helo', t: 200, place: 'B6', for: 100 }],
      aircraft: [{ modex: 100, group: 'stay', at: 'B6' }],
    });
  while (S.t < 197) R.tick(S);
  R.order(S, 0, 'S210');
  forth(S, 6);
  expect(S.ac[0].state).toBe('moving');
  expect(S.helo.state).toBe('due');
  forth(S, 60);
  expect(S.helo.state).toBe('down');
  expect(S.score.crunches).toBe(0);
});
test('every ship says how it is drawn: its files are there, and every type it has can be drawn and armed', () => {
  const { DECK: D, MISSION: K, TYPES: Y } = FAST,
    fs = require('fs'),
    path = require('path'),
    here = url => fs.existsSync(path.join(__dirname, '..', url.replace(/\?v=\d+$/, '')));
  for (const id of Object.keys(D.eras)) {
    const era = D.use(id),
      Q = era.three,
      W = era.wing;
    for (const url of [Q.ship, Q.decor, ...Object.values(Q.craft), ...(Q.armory ? [Q.armory] : [])]) {
      expect(url).toMatch(/\?v=\d+$/);
      expect(here(url), url).toBe(true);
    }
    for (const t of new Set([...W.jets, ...W.extra.map(x => x.type), W.supply])) {
      expect(Q.craft[Q.model[t] || t], t).toBeTruthy();
      if (t === W.supply) continue;
      const P = Q.points[t];
      expect(P.hose.length, t).toBe(3);
      if (Y[t].heli) continue;
      /* it hangs on a wire and on a catapult, and its lamps are where it is */
      for (const k of ['hook', 'bar', 'lamp']) expect(P[k], `${t} ${k}`).toBeGreaterThan(0);
      expect(P.hook).toBeLessThan(Y[t].len / 2 + 0.5);
      for (const k of ['tip', 'fin', 'tail']) expect(Math.abs(P[k][0]), `${t} ${k}`).toBeLessThan(Y[t].len / 2 + 0.3);
      expect(P.tip[2]).toBeCloseTo(Y[t].span / 2, 0);
    }
    expect(Q.lamps.floods.length).toBeGreaterThan(8);
    /* what is cut away to look below lies inside the ship, and every bay in it */
    const C = Q.hangar.cut;
    expect(era.hangar.first).toBeGreaterThan(C.x0);
    expect(era.hangar.first + (era.hangar.bays - 1) * era.hangar.step).toBeLessThan(C.x1);
  }
  D.use();
});

/* ------------------------------------------------------------------ a ship of each kind for the player (stage 12.4) */
for (const id of FAST.DECK.list)
  test(`ship ${id}: its port has a wing to begin with, prices and names, and a whole deployment of it can be dealt`, () => {
    const { DECK, HOME, CAMPAIGN, OPERATION, SIM: R, GEOM, TYPES } = FAST,
      P = DECK.ship(id).port,
      H = HOME.create(id);
    expect([H.era, H.name]).toEqual([id, DECK.ship(id).called.name.toUpperCase()]);
    expect(Object.keys(P.wing).sort()).toEqual(Object.keys(P.price).sort());
    for (const t in P.price) expect(TYPES[t], t).toBeTruthy();
    expect(P.price[P.lend]).toBeGreaterThan(0);
    expect(HOME.jets(H.wing)).toBeGreaterThan(HOME.least(H));
    expect(HOME.room(H)).toBeGreaterThan(2);
    expect(new Set(P.names).size).toBe(P.names.length);
    for (const n of P.names) expect(n).toMatch(/^[A-Z]{3,10}$/);
    for (const at of P.laid) expect(DECK.use(id) && DECK.nodes[at], at).toBeTruthy();
    /* bought full: no two have a number, and nobody is bought who does not belong there */
    H.funds = 1e5;
    for (let i = 0; HOME.room(H); i++)
      expect(HOME.buy(H, Object.keys(P.price)[i % Object.keys(P.price).length])).toBe(true);
    expect(new Set(H.wing.map(w => w.modex)).size).toBe(H.wing.length);
    DECK.use(id);
    const C = CAMPAIGN.begin(OPERATION.offer(4, 1)[0], 4, 1, H);
    expect(C.era).toBe(id);
    /* (`all`: before the first shift the hangar has no room for the whole of a full wing: the rest comes with the second) */
    const whole = (S, all) => {
      const on = S.ac.filter(a => a.at && a.state !== 'lost' && a.tail >= 0),
        foot = a => TYPES.foot(a.type, a.x, a.y, a.h, 0, 0);
      expect(S.era).toBe(id);
      const n = new Set(S.ac.filter(a => a.tail >= 0).map(a => a.tail)).size;
      expect(n).toBeGreaterThanOrEqual(H.wing.length - (all ? 0 : 4));
      for (const a of on)
        for (const b of on)
          if (a.id < b.id) expect([a.at, b.at, GEOM.touch(foot(a), foot(b))]).toEqual([a.at, b.at, false]);
    };
    for (C.at = 0; C.at < C.shifts.length; C.at++) whole(R.create(CAMPAIGN.shift(C)));
    /* the way home: everybody is there, whoever is aboard already stands apart */
    C.state = 'transit';
    whole(R.create(CAMPAIGN.shift(C)), true);
  });
test('a ship of each kind: what has been achieved is common to them, all else is each one’s own', () => {
  const { HOME, CAMPAIGN, OPERATION, DECK } = FAST,
    A = HOME.create('now'),
    B = HOME.commission(null, HOME.after(null, '60', [A]), [A]),
    win = (H, more) => {
      DECK.use(H.era);
      const C = CAMPAIGN.begin(OPERATION.offer(1, 1)[0], 1, 1, H);
      Object.assign(C, { state: 'won' }, more);
      return HOME.take(H, C);
    };
  expect([B.era, B.name, B.number]).toEqual(['60', 'HALVARD', 54]);
  win(A, { hull: 50, tally: { ...CAMPAIGN.TALLY, sead: 6, row: 9, best: 9 } });
  expect(A.deeds.win).toBe(true);
  expect(B.deeds.win).toBeUndefined();
  /* as it is read: with the others beside it */
  HOME.mend(B, [A]);
  expect([B.deeds.win, B.tally.sead, B.tally.best, B.tally.row]).toEqual([true, 6, 9, 0]);
  expect([B.funds, B.hull, B.log.length, B.wing.length]).toEqual([150, 100, 0, 19]);
  /* the wins of both count, each once, whichever is looked at */
  win(B, { tally: { ...CAMPAIGN.TALLY, sead: 4 } });
  expect(B.deeds.weasel).toBe(true);
  HOME.mend(A, [B]);
  expect([A.tally.sead, A.deeds.three]).toEqual([10, undefined]);
  win(A);
  expect(A.deeds.three).toBe(true);
  /* one that sinks is on the list of both, and counts no more than before */
  HOME.mend(B, [A]);
  B.perma = true;
  win(B, { state: 'lost', cause: 'hull' });
  expect([B.sunk, B.fleet.length, B.fleet[0].era]).toEqual([true, 1, '60']);
  HOME.mend(A, [B]);
  expect(A.fleet.map(f => f.name)).toEqual(['HALVARD']);
  expect(HOME.DEEDS.five.far(A)).toBe(3);
  /* the next of its kind has another name, and does not touch the other one */
  const N = HOME.commission(B, HOME.after(B, '60', [A]), [A]);
  expect([N.era, N.name, N.sunk, N.fleet.length]).toEqual(['60', 'KESTREL', false, 1]);
  expect(HOME.DEEDS.five.far(N)).toBe(3);
  /* a ship from when there was one kind */
  const old = HOME.create();
  delete old.era;
  expect(HOME.mend(old).era).toBe('now');
  expect(CAMPAIGN.mend({ op: OPERATION.make('convoy', { rs: 1 }), wing: [] }).era).toBe('now');
});
for (const id of FAST.DECK.list)
  test(`ship ${id}: every type of its wing has a squadron, and can be painted: letters and emblem lie on its fin`, () => {
    const { DECK, HOME } = FAST,
      E = DECK.ship(id),
      Q = E.port.squadrons,
      H = HOME.create(id);
    expect(Object.keys(Q).sort()).toEqual(Object.keys(E.port.price).sort());
    expect(Object.keys(E.three.paint).sort()).toEqual(Object.keys(Q).sort());
    expect(Object.keys(E.port.jobs).sort()).toEqual(Object.keys(Q).sort());
    const at = (pts, y) => {
      const i = Math.max(
          1,
          pts.findIndex(p => y <= p[0])
        ),
        [a, b] = [pts[i - 1], pts[i] || pts[pts.length - 1]];
      return a[1] + ((b[1] - a[1]) * (y - a[0])) / (b[0] - a[0] || 1);
    };
    for (const t in Q) {
      expect([t, Q[t].name.length <= Q[t].most]).toEqual([t, true]);
      /* its first emblem is open from the start, and all of them are something to fly for */
      expect(HOME.open(H, 'emblem', H.look.sq[t].emblem, t)).toBe(true);
      expect(HOME.need(t, 'ace')).toBeGreaterThan(10);
      const P = E.three.paint[t],
        [le, te] = P.edge,
        [s, y, h] = P.code,
        [u, v, w] = P.emblem;
      for (const pts of P.edge) for (let i = 1; i < pts.length; i++) expect(pts[i][0]).toBeGreaterThan(pts[i - 1][0]);
      expect([t, P.stripe[0] > P.tall[0] && P.stripe[1] < P.tall[1]]).toEqual([t, true]);
      /* (the letters are one and a half times as wide as high; an MH-60S has them partly on its boom) */
      if (t === 'mh60s') continue;
      for (const [x0, x1, y0, y1] of [
        [s - h * 0.7, s + h * 0.7, y - h / 2, y + h / 2],
        [u - w * 0.4, u + w * 0.4, v - w * 0.4, v + w * 0.4],
      ])
        for (const q of [y0, y1]) {
          expect([t, q, x0 > at(le, q) - 0.12]).toEqual([t, q, true]);
          expect([t, q, x1 < at(te, q) + 0.12]).toEqual([t, q, true]);
        }
      /* side by side */
      expect([t, Math.abs(s - u) > h * 0.7 + w * 0.35 || Math.abs(y - v) > (h + w) * 0.4]).toEqual([t, true]);
    }
    /* a ship that was made before its aircraft could be painted */
    const old = JSON.parse(JSON.stringify(H));
    old.look.sq = {};
    expect(HOME.mend(old).look.sq).toEqual(H.look.sq);
  });
for (const id of FAST.DECK.list)
  test(`ship ${id}: it sails with escorts of its own time, one for every station, whose files are there`, () => {
    const { DECK, MISSION } = FAST,
      E = DECK.ship(id).three.escorts,
      fs = require('fs'),
      path = require('path');
    expect(E.ships.length).toBe(MISSION.STATIONS.length);
    expect(new Set(E.ships.map(s => s[1])).size).toBe(E.ships.length);
    expect(new Set(E.ships.map(s => s[2])).size).toBe(E.ships.length);
    for (const [kind, name, no] of E.ships) {
      expect(name).toMatch(/^[A-Z]{3,10}$/);
      expect(no).toBeLessThan(100);
      for (const f of [E.far[kind], E.near[kind]])
        expect([f, fs.existsSync(path.join(__dirname, '..', f.split('?')[0]))]).toEqual([f, true]);
    }
    /* no two ships of one kind of carrier have the names of another's */
    for (const other of DECK.list)
      if (other !== id)
        for (const s of DECK.ship(other).three.escorts.ships) expect(E.ships.map(q => q[1])).not.toContain(s[1]);
  });

test('an order whose short way is shut by somebody who only stands there takes the long way; one that will clear is waited for', () => {
  const S = deck(
      [
        { at: 'E3', event: 2, fuel: 1 },
        { at: 'S128', type: 'mh60s' },
        { at: 'P108', event: 1 },
        { at: 'S98', event: 1 },
      ],
      null,
      { open: true }
    ),
    a = S.ac[0],
    pv = SIM.preview(S, 0, 'K1');
  /* what is shown is what will be done: a longer way, and round whom */
  expect(pv.ok).toBe(true);
  expect(pv.round.by.map(o => o.id)).toEqual([1, 2]);
  expect(pv.round.stays).toBe(true);
  /* it goes past, turns right round and comes back: that is drawn, or its way only seems to end */
  const back = ROUTE.turns(pv.mv);
  expect(back.length).toBe(1);
  expect(Math.round((Math.abs(back[0].d) * 180) / Math.PI)).toBe(180);
  const { arc, head } = ROUTE.loop(back[0], 3);
  for (let k = 0; k < arc.length; k += 2)
    expect(Math.hypot(arc[k] - back[0].x, arc[k + 1] - back[0].y)).toBeCloseTo(3, 6);
  expect(head.length).toBe(6);
  /* (a handler who only asks is not sent round) */
  expect(SIM.check(S, 0, 'K1').ok).toBe(false);
  SIM.order(S, 0, 'K1');
  run(S, 200);
  expect([a.at, a.order]).toEqual(['K1', null]);
  /* the one in the way is to leave: it is waited for, and the player is told for whom */
  const R = deck(
    [
      { at: 'E3', event: 2, fuel: 1 },
      { at: 'S128', type: 'mh60s' },
      { at: 'P108', event: 1 },
      { at: 'S98', event: 1 },
    ],
    null,
    { open: true }
  );
  R.ac[2].order = { to: 'S221', n: 1, why: 'occupied', hold: true };
  SIM.order(R, 0, 'K1');
  run(R, 3);
  expect([R.ac[0].state, R.ac[0].order.why, R.ac[0].order.by]).toEqual(['parked', 'blocked', [1, 2]]);
  expect(SIM.preview(R, 0, 'K1').round.stays).toBe(false);
});
test('somebody on Street 2 no longer sends an aircraft a long way round to the pack: there is a second way', () => {
  const S = deck(
      [
        { at: 'S98', event: 1 },
        { at: 'S128', type: 'mh60s' },
      ],
      null,
      { open: true }
    ),
    a = S.ac[0],
    pv = SIM.preview(S, 0, 'K1');
  expect([pv.ok, pv.round]).toEqual([true, null]);
  expect(ROUTE.turns(pv.mv)).toEqual([]);
  expect(pv.mv.total).toBeLessThan(ROUTE.ideal(S, a, 'K1'));
  /* it is for the player's orders: a handler who only asks goes by the usual ways, or its whole day would be another one */
  expect(SIM.check(S, 0, 'K1').ok).toBe(false);
  SIM.order(S, 0, 'K1');
  run(S, 60);
  expect([a.at, a.order]).toEqual(['K1', null]);
  /* where the usual way is free it is taken, though the second is shorter */
  const R = deck([{ at: 'S98', event: 1 }], null, { open: true });
  expect(SIM.preview(R, 0, 'K1').mv.segs.some(s => s.b === 'T128')).toBe(true);
});

test('the landing area is not clear while somebody is still on it, though it will be in time', () => {
  const S = deck(
    [
      { at: 'K2', event: 1 },
      { group: 'recover', eta: 70, fuel: 5 },
    ],
    null,
    { open: true }
  );
  /* it stands there and goes nowhere */
  expect(SIM.foul(S).map(a => a.id)).toEqual([0]);
  expect(SIM.leaving(S)).toBeNull();
  /* on its way off: not blocked, and not clear yet */
  SIM.order(S, 0, 'F87');
  run(S, 1);
  expect(SIM.foul(S)).toEqual([]);
  const L = SIM.leaving(S);
  expect(L.by.map(a => a.id)).toEqual([0]);
  expect(L.until).toBeGreaterThan(S.t);
  expect(L.until).toBeLessThan(S.ac[1].eta - SIM.K.DECIDE);
  run(S, L.until - S.t + 0.6);
  expect(SIM.leaving(S)).toBeNull();
  expect(SIM.foul(S)).toEqual([]);
});

test('the people at a catapult: called in, hooked up, thrown off, and nobody stands in the way of an aircraft', () => {
  const { DECK, SIM, SCENARIO, HANDLER, CATCREW, TYPES } = load({ fast: true });
  for (const era of DECK.list) {
    const S = SIM.create(SCENARIO.day(9, 2, 0, era)),
      seen = {},
      way = {};
    for (let n = 0; !S.over && S.t < 1500; n++) {
      if (n % 5 === 0) HANDLER.play(S);
      SIM.tick(S);
      for (const id in DECK.cats) {
        const L = CATCREW.plan(S, id, S.t, null),
          on = S.ac.find(a => a.at === id && a.state === 'stroke');
        if (on && L.find(q => q.who === 'officer').act !== 'launch') way[`${id} thrown off with no signal`] = 1;
        if (!L) way[`${id}: nobody`] = 1;
        if (!L) continue;
        if (L.length !== 4) way[`${id}: ${L.length} of them`] = 1;
        /* between two launches they wait out of the way, and nobody is gone (the user) */
        if (L.some(q => q.off && Math.abs(q.z) + 1 > Math.abs(DECK.edge(q.z > 0 ? 1 : -1, q.x))))
          way[`${id} waits overboard`] = 1;
        for (const q of L) {
          (seen[q.who] = seen[q.who] || new Set()).add(q.act);
          /* on deck, and never under one that taxis by */
          if (Math.abs(q.z) > Math.abs(DECK.edge(q.z > 0 ? 1 : -1, q.x))) way[`${id} ${q.who} overboard`] = 1;
          for (const a of S.ac) {
            if (a.state !== 'moving' || a.move.to === id) continue;
            const u = (q.x - a.x) * Math.cos(a.h) + (q.z - a.y) * Math.sin(a.h),
              v = (q.z - a.y) * Math.cos(a.h) - (q.x - a.x) * Math.sin(a.h);
            if (Math.abs(u) < TYPES[a.type].len / 2 && Math.abs(v) < 1.5) way[`${era} ${id} ${q.who} ${a.modex}`] = 1;
          }
        }
      }
    }
    expect(way).toEqual({});
    expect([...seen.director]).toEqual(expect.arrayContaining(['come', 'slow', 'stop', 'pass', 'stand']));
    expect([...seen.officer]).toEqual(expect.arrayContaining(['palm', 'wind', 'launch']));
    expect([...seen.near]).toEqual(expect.arrayContaining(['hook', 'ok']));
  }
});

test('a ship that is lost goes down steadily, by the stern, and is gone before the film ends', () => {
  const { LOSS, DECK } = load({ fast: true });
  let was = LOSS.pose(0);
  expect([Math.abs(was.y), was.gone]).toEqual([0, false]);
  for (let t = 0.5; t <= LOSS.ALL; t += 0.5) {
    const q = LOSS.pose(t);
    /* (never up again, and with no jump) */
    expect(q.y).toBeLessThanOrEqual(was.y);
    expect(q.pitch).toBeGreaterThanOrEqual(was.pitch);
    /* (to port, toward who looks at it) */
    expect(q.roll).toBeLessThanOrEqual(was.roll);
    expect(was.y - q.y).toBeLessThan(12);
    was = q;
  }
  /* nothing of either ship is over the water when it is taken away: its bow stands highest */
  const q = LOSS.pose(LOSS.DOWN);
  for (const era of DECK.list) {
    DECK.use(era);
    expect(DECK.BOW * 0.55 * Math.sin(q.pitch) + 20 * Math.cos(q.pitch) + q.y, era).toBeLessThan(0);
  }
  DECK.use('now');
  expect(q.gone).toBe(true);
  expect([3, 15, 30].map(LOSS.says)).toEqual([
    'The fires could not be stopped',
    'The crew has left the ship',
    'Lost at sea',
  ]);
});

test('a ship that goes down sheds its aircraft: one after another they slide, fall over the side and are gone', () => {
  const { LOSS, DECK, SIM, GEOM } = load({ fast: true });
  for (const era of DECK.list) {
    DECK.use(era);
    const S = SIM.create({
        era,
        seed: 1,
        open: true,
        events: [{ open: 1e9, close: 1e9 }],
        aircraft: DECK.era.port.laid
          .filter((_, i) => i % 2 === 0)
          .map((at, i) => ({ modex: 100 + i, type: DECK.era.wing.plan, at, event: 0 })),
      }),
      all = LOSS.wing(S),
      sea = -18,
      under = {},
      gone = [];
    expect(all.length).toBeGreaterThan(5);
    /* (the ship turned about where it floats, as js/deck3d.js does it) */
    const at = t => (x, y, z) => {
      const { roll, pitch, y: dy } = LOSS.pose(t),
        X = x - DECK.BOW * 0.45,
        Y = y - sea,
        up = X * Math.sin(pitch) + Y * Math.cos(pitch);
      return {
        x: X * Math.cos(pitch) - Y * Math.sin(pitch) + DECK.BOW * 0.45,
        y: up * Math.cos(roll) - z * Math.sin(roll) + sea + dy,
        z: up * Math.sin(roll) + z * Math.cos(roll),
      };
    };
    const slid = new Set(),
      told = [];
    LOSS.heard();
    for (let t = 0; t < LOSS.ALL; t += 1 / 30) {
      LOSS.sweep(all, t, 1 / 30, { at: at(t), sea });
      told.push(...LOSS.heard().news.map(n => n.what));
      for (const a of all) {
        if (a.mode === 'slides') {
          slid.add(a.id);
          expect(GEOM.inside(DECK.outline, a.x, a.z)).toBe(true);
        }
        if (a.mode === 'sinks') under[a.id] = under[a.id] || t;
        if (a.mode === 'gone' && !gone.some(g => g[0] === a.id)) {
          gone.push([a.id, t]);
          /* (not on the water: under it, some seconds after it has touched it) */
          expect(a.p.y).toBeLessThan(sea - 12);
          expect(t - under[a.id]).toBeGreaterThan(3);
        }
      }
      if (t < 6) expect(all.every(a => a.mode === 'stands')).toBe(true);
    }
    /* nobody is left, nobody vanished where it stood, and they did not go all at once */
    expect(gone.length, era).toBe(all.length);
    expect(slid.size).toBe(all.length);
    expect(gone[gone.length - 1][1] - gone[0][1]).toBeGreaterThan(6);
    expect(gone[gone.length - 1][1]).toBeLessThan(LOSS.DOWN);
    /* what there is to hear of it: each goes into the water once */
    expect(told).toEqual(all.map(() => 'splash'));
  }
  DECK.use('now');
});

test('the speed test: what the frames come to, what is said of it, and the text that is sent', () => {
  const { SPEED, DECK } = load({ fast: true });
  expect(SPEED.mid([])).toBe(null);
  expect(SPEED.mid([5, 1, 3])).toBe(3);
  /* (one long frame among twenty is the slow one, not the middle one) */
  const q = SPEED.sum({ gaps: [...Array(19).fill(20), 120], cpu: [9, 11, 10], gpu: [], calls: 1200, tris: 5e5 });
  expect(q).toMatchObject({ fps: 40, slow: 120, cpu: 10, gpu: null, calls: 1200 });
  const say = (quality, ...fps) => SPEED.verdict({ quality, scenes: fps.map(f => ({ fps: f })) });
  expect(say('high', 60, 45)).toBe('Runs well.');
  expect(say('medium', 60, 30)).toBe('Runs well with medium graphics.');
  expect(say('high', 60, 22)).toContain('Try medium');
  expect(say('medium', 60, 22)).toContain('Try low');
  expect(say('low', 60, 22)).toBe('Slow in the heaviest scenes.');
  expect(say('low', 60, 11)).toContain('2D plan');
  /* (the plan is always quick: it says nothing of the 3D view) */
  expect(SPEED.verdict({ quality: 'low', scenes: [{ plan: true, fps: 60 }] })).toBe('');
  const R = {
    version: '95',
    quality: 'low',
    agent: 'A browser',
    cores: 8,
    window: [800, 360],
    dpr: 2.625,
    size: [560, 252],
    api: 'WebGPU',
    card: '',
    loads: [{ era: '60', sec: 2.34 }],
    scenes: [{ name: 'Night', era: 'now', ...q }],
    stopped: true,
  };
  const text = SPEED.text(R);
  expect(text).toContain('Drawn 560 x 252, window 800 x 360');
  expect(text).toContain('Ship 60: ready in 2.3 s');
  expect(text).toMatch(/now Night +40 +120 +10 +- +1200 +500/);
  expect(text).toContain('Stopped before the end');
  expect(SPEED.page(null)).toContain('about a minute');
  expect(SPEED.page(R)).toContain(DECK.ship('now').name);
  /* every scene is of a ship there is; the last is one of the first over again */
  for (const s of SPEED.SCENES) expect(DECK.list).toContain(s.era);
  const last = SPEED.SCENES[SPEED.SCENES.length - 1];
  expect(SPEED.SCENES.find(s => s.name === 'Day' && s.era === last.era).cam).toEqual(last.cam);
});

test('the statistics: a shift is counted once it is over, records are told, and each ship has its own', () => {
  const { SIM, SCENARIO, HANDLER, STATS, DECK } = load({ fast: true }),
    T = STATS.create();
  const play = (seed, era, night) => {
    const sc = SCENARIO.tasks(SCENARIO.day(seed, 2, 1, era));
    if (night) sc.wx = { ...(sc.wx || { sea: 0, squalls: [] }), night: true };
    const S = SIM.create(sc);
    for (let n = 0; !S.over && n < 40000; n++) {
      if (n % 5 === 0) HANDLER.play(S);
      SIM.tick(S);
    }
    return S;
  };
  /* one that was ended before anything had flown is none */
  expect(STATS.add(T, SIM.create(SCENARIO.day(1, 2, 0)), { mode: 'shift', hard: 0 })).toEqual([]);
  expect(T).toEqual(STATS.create());
  const a = play(3, 'now'),
    b = play(4, '60', true);
  STATS.add(T, a, { mode: 'shift', hard: 1 });
  STATS.add(T, b, { mode: 'tour', hard: 1 });
  const N = STATS.sum(T, 'now'),
    off = a.score.onTime + a.score.late;
  expect([N.shifts, N.onTime + N.late, N.landed, N.points]).toEqual([1, off, a.score.traps, a.score.points]);
  /* everybody who took off is known by the type */
  expect(Object.values(N.types).reduce((n, k) => n + k, 0)).toBe(off);
  expect([N.night, STATS.sum(T, '60').night]).toEqual([0, b.score.onTime + b.score.late]);
  expect(STATS.sum(T).shifts).toBe(2);
  expect(STATS.sum(T).best).toBe(Math.max(N.best, STATS.sum(T, '60').best));
  /* kept as text and read again, a number it lacks is a nought */
  const U = JSON.parse(JSON.stringify(T));
  delete U.ships.now.stopped;
  expect(STATS.sum(U)).toEqual(STATS.sum(T));
  /* a record is worth a word once there are some shifts to compare with; twenty are kept one by one */
  for (let i = 0; i < 25; i++) expect(STATS.add(T, a, { mode: 'shift', hard: 1 })).toEqual([]);
  expect(T.last.length).toBe(20);
  a.row.best = 999;
  expect(STATS.add(T, a, { mode: 'shift', hard: 1 })).toEqual([
    { name: 'landings in a row, no wave-off', value: '999' },
  ]);
  /* the page of each says no word that is missing */
  for (const era of ['', ...DECK.list])
    expect(STATS.page(T, era, () => ({ tours: 1, won: 1, lost: 0, row: 3 }))).not.toMatch(/undefined|NaN|null/);
  expect(STATS.page(STATS.create(), '', () => ({ tours: 0, won: 0, lost: 0, row: 0 }))).toContain('Finish a shift');
});

test('the daily shift: out of the date alone, harder toward Sunday; the first try and the best are kept', () => {
  const { DAILY, DECK, SCENARIO, SIM } = load({ fast: true });
  /* the calendar, leap years and all */
  for (const [y, m, d] of [
    [1970, 1, 1],
    [2024, 2, 29],
    [2026, 12, 29],
    [2027, 3, 1],
    [2100, 2, 28],
  ]) {
    const n = DAILY.day(y, m, d);
    expect(n).toBe(Date.UTC(y, m - 1, d) / 86400000);
    expect(DAILY.date(n)).toEqual({ m, d });
  }
  const n = DAILY.day(2026, 12, 28),
    week = [0, 1, 2, 3, 4, 5, 6].map(k => DAILY.of(n + k));
  expect(week[0].name).toBe('Monday, December 28');
  expect(week.map(q => q.hard)).toEqual([0, 1, 1, 2, 2, 3, 3]);
  expect(week.map(q => DAILY.of(q.n))).toEqual(week);
  expect(new Set(week.map(q => q.seed)).size).toBe(7);
  /* both ships in turn, and all that is asked for can be dealt */
  expect(new Set(week.map(q => q.era))).toEqual(new Set(DECK.list));
  for (const q of week) expect(SIM.create(SCENARIO.day(q.seed, q.events, q.hard, q.era)).era).toBe(q.era);
  const D = DAILY.create(),
    p = (points, max = 1000) => ({ points, max });
  DAILY.put(D, n, p(600));
  DAILY.par(D, n, 800);
  DAILY.put(D, n, p(500));
  expect(D.days[n]).toEqual({ first: [600, 1000], best: [600, 1000], tries: 2, par: 800, beat: false });
  DAILY.put(D, n, p(900));
  expect(D.days[n]).toMatchObject({ first: [600, 1000], best: [900, 1000], tries: 3, beat: true });
  DAILY.put(D, n, p(950));
  /* a day counts once, however often it is played */
  expect([D.done, D.beat]).toEqual([1, 1]);
  /* old days are let go of, what they counted for is not */
  DAILY.put(D, n + 100, p(-50));
  expect([Object.keys(D.days).length, D.done, D.beat]).toEqual([1, 2, 1]);
  const html = DAILY.page(D, n + 100, { sky: 'day', min: 26, go: '' });
  expect(html).not.toMatch(/undefined|NaN|null/);
  expect(html.match(/<li class="[^"]*none/g).length).toBe(6);
});

test('initiative "Move up": who stands ready behind a catapult goes onto it when it is free, and nobody else moves', () => {
  const { SIM, DECK, HANDLER } = load({ fast: true }),
    make = (over, help) => {
      const S = SIM.create({
        seed: 3,
        open: true,
        help: help || { hold: true },
        events: [{ open: 400, close: 900, end: 1000, back: null }],
        aircraft: [
          { modex: 200, at: 'S200', event: 1 },
          { modex: 201, at: DECK.cats.C1.hold, event: 1, ...over },
          { modex: 202, at: 'S168', event: 1 },
        ].map(d => ({ pilot: true, ...d })),
        limit: 6000,
      });
      /* (the first of them is on the catapult when it begins) */
      Object.assign(S.ac[0], { at: 'C1', state: 'ready', x: DECK.cats.C1.x, y: DECK.cats.C1.y, h: DECK.cats.C1.h });
      return S;
    },
    go = (S, sec, keep) => {
      for (let i = 0; i < sec * 10; i++) {
        if (i % 5 === 0) HANDLER.help(S, keep);
        SIM.tick(S);
      }
      return S;
    };
  DECK.use('now');
  /* the catapult is taken: it waits; the other catapult is free, but it does not stand behind that one */
  const S = go(make(), 60);
  expect(S.ac.map(a => a.at)).toEqual(['C1', DECK.cats.C1.hold, 'S168']);
  /* the first one has gone: up it goes, though the player has put it there */
  S.ac[1].mine = true;
  while (S.ac[0].state !== 'airborne') go(S, 1);
  go(S, 60);
  expect(['hookup', 'ready', 'stroke', 'airborne']).toContain(S.ac[1].state);
  expect(S.ac[2].at).toBe('S168');
  /* not one without fuel, not the selected one, and not with the job off */
  for (const [over, help, keep] of [
    [{ fuel: 1 }, null, []],
    [{}, null, [1]],
    [{}, { hold: false }, []],
  ]) {
    const Q = make(over, help);
    Q.crew.fuel = [];
    Q.crew.arm = [];
    while (Q.ac[0].state !== 'airborne') go(Q, 1, keep);
    go(Q, 60, keep);
    expect(Q.ac[1].at).toBe(DECK.cats.C1.hold);
  }
});

test('the spare on a catapult goes for one in repair, though it is made for something else; for one that will do it waits', () => {
  const { SIM, SCENARIO, MISSION, DECK } = load({ fast: true });
  const make = (type, load, down, t) => {
    DECK.use('now');
    const S = SIM.create({
      seed: 3,
      open: true,
      events: [{ open: 100, close: 700, end: 850, back: null }],
      aircraft: [
        { modex: 104, type: 'fa18f', at: 'S168', event: 1, pilot: true, down },
        { modex: 501, type, at: 'S200', spare: true, pilot: true, load },
      ],
      missions: [{ kind: 'strike', ev: 1, need: 1, ac: [0] }],
      limit: 6000,
    });
    S.crew.fix = [];
    S.ac[1].load = load;
    S.ac[1].arm = 1;
    S.t = t;
    SIM.order(S, 1, 'C1');
    for (let i = 0; i < 900; i++) SIM.tick(S);
    return S;
  };
  const major = { kind: 'major', left: 200, what: 'engine damage' };
  /* an EA-18G with other weapons takes the place of a strike aircraft in the hangar's care */
  const S = make('ea18g', 'harm', major, 200),
    m = S.missions.list.find(m => m.kind === 'strike');
  expect(S.ac[1].state).toBe('airborne');
  expect([m.ac, m.odd, S.ac[0].spare]).toEqual([[1], 1, true]);
  expect(MISSION.odds(S, m).p).toBeLessThan(0.5);
  /* one with the right weapons does it no worse than the one it was */
  const good = make('fa18f', 'strike', major, 200);
  expect([good.ac[1].state, good.missions.list[0].odd]).toEqual(['airborne', undefined]);
  /* nobody is in need of it: it stands there and says so */
  const idle = make('ea18g', 'harm', null, 200);
  expect([idle.ac[1].state, idle.ac[1].why]).toEqual(['ready', 'no aircraft to replace']);
});

test('surge: the launches go on and come closer, who is lost is replaced, and three missed launches or a wreck end it', () => {
  const { SIM, SCENARIO, HANDLER, SURGE, STATS, DECK, SAVE } = load({ fast: true });
  for (const era of DECK.list) {
    let S = SIM.create(SCENARIO.surge(6, era));
    for (let n = 0; !S.over && S.t < 4200; n++) {
      if (n % 5 === 0) HANDLER.play(S);
      SIM.tick(S);
      /* (kept in the middle, it goes on as it was) */
      if (n === 9000) S = SAVE.unpack(SAVE.pack(S));
    }
    const E = S.events.filter(e => !e.alert && !e.hold),
      gaps = E.slice(2).map((e, i) => e.open - E[i + 1].open);
    /* two are always seen ahead, numbered one after another whatever comes between */
    expect(E.map(e => SIM.no(e))).toEqual(E.map((e, i) => i + 1));
    if (!S.over) expect(E.filter(e => e.open > S.t).length).toBe(2);
    expect(gaps.length).toBeGreaterThan(1);
    for (let i = 1; i < gaps.length; i++) expect(gaps[i]).toBeLessThanOrEqual(gaps[i - 1]);
    expect(SURGE.launched(S)).toBeGreaterThan(15);
    /* everybody who is listed for something is in a mission of it */
    for (const a of S.ac)
      if (a.event && !SIM.flown(a) && !S.over && !S.events[a.event - 1].alert)
        expect(S.missions.list.some(m => m.ev === a.event && m.ac.includes(a.id))).toBe(true);
  }
  /* one that is gone comes again from shore, with a number nobody has */
  const S = SIM.create(SCENARIO.surge(3, 'now')),
    a = S.ac[0],
    was = a.modex;
  Object.assign(a, { state: 'lost', event: 0, plan: null, at: null });
  for (let i = 0; i < 2600; i++) SIM.tick(S);
  expect(a.state).not.toBe('lost');
  expect(a.modex).not.toBe(was);
  expect(new Set(S.ac.map(o => o.modex)).size).toBe(S.ac.length);
  /* nobody flies the second launch: that is the end of it */
  while (!S.over && S.t < 4000) SIM.tick(S);
  expect([S.over, S.surge.why]).toEqual([true, 'missed']);
  /* … and so is a ship that is hit again and again */
  const W = SIM.create(SCENARIO.surge(3, 'now'));
  W.score.hits = 8;
  for (let i = 0; i < 10; i++) SIM.tick(W);
  expect([W.over, W.surge.why, W.surge.hull]).toEqual([true, 'hull', 0]);
  /* it is counted by itself: it has no points */
  const T = STATS.create();
  W.score.onTime = 12;
  STATS.add(T, W, { mode: 'surge' });
  expect([STATS.surge(T), STATS.surge(T, '60'), T.last.length, STATS.sum(T).shifts, STATS.sum(T).best]).toEqual([
    12, 0, 0, 1, 0,
  ]);
  W.score.onTime = 15;
  expect(STATS.add(T, W, { mode: 'surge' })).toEqual([{ name: 'aircraft launched in a Surge', value: '15' }]);
});

test('a mission nobody has flown says why: no such aircraft, nobody assigned, in repair, or simply not launched', () => {
  const { SIM, DECK } = load({ fast: true });
  const why = (aircraft, ac, change) => {
    DECK.use('now');
    const S = SIM.create({
      seed: 3,
      open: true,
      events: [{ open: 20, close: 60, end: 90, back: null }],
      aircraft,
      missions: [{ kind: 'recon', ev: 1, need: 1, ac }],
      limit: 6000,
    });
    if (change) change(S);
    S.crew.fix = [];
    for (let i = 0; i < 1000; i++) SIM.tick(S);
    const m = S.missions.list[0];
    expect(m.result).toBe('failed');
    return m.why;
  };
  const jet = (type, more) => ({ modex: 104, type, at: 'S168', pilot: true, ...more });
  /* only an F/A-18F flies recon */
  expect(why([jet('fa18e')], [])).toBe('no suitable aircraft available');
  expect(why([jet('fa18f', { event: 1 })], [0], S => (S.ac[0].state = 'lost'))).toBe('no suitable aircraft available');
  expect(why([jet('fa18f')], [], S => (S.missions.list[0].ac = []))).toBe('no aircraft assigned');
  const down = { kind: 'minor', left: 500, what: 'radio failure' };
  expect(why([jet('fa18f', { event: 1, down })], [0])).toBe('the aircraft was under repair');
  expect(why([jet('fa18f', { event: 1 })], [0])).toBe('not launched');
});

test('the sandbox: everybody finds room, whoever is on a catapult goes and comes back, every button does what it says', () => {
  const { SIM, SCENARIO, SANDBOX, DECK, SAVE } = load({ fast: true });
  const run = (S, sec) => {
    for (let i = 0; i < sec * 10; i++) SIM.tick(S);
    return S;
  };
  for (const era of DECK.list) {
    const W = DECK.ship(era).port.wing,
      S = SIM.create(SCENARIO.sandbox(3, era, {}));
    expect(S.ac.length).toBe(Object.values(SANDBOX.wing(era)).reduce((n, k) => n + k, 0));
    expect(new Set(S.ac.map(a => a.type)).size).toBe(Object.values(W).filter(w => w[0]).length);
    expect(S.ac.filter(a => a.at && ['pack', 'bow'].includes(DECK.nodes[a.at].kind))).toEqual([]);
    /* nobody stands in anybody, on the landing area or on a catapult's track, to begin with */
    expect(S.ac.filter(a => a.state === 'hangar').length).toBeLessThanOrEqual(DECK.ship(era).hangar.bays);
    run(S, 2);
    expect(S.score.crunches).toBe(0);
    /* a full one of a single type */
    const first = Object.keys(W)[0],
      full = SIM.create(SCENARIO.sandbox(3, era, { wing: { [first]: 99 } }));
    expect(full.ac.length).toBe(SANDBOX.most(era));
    SIM.steer(S, true);
    run(S, 60);
    const a = S.ac.find(
      o => SIM.onDeck(o) && TYPES[o.type].jet && !o.modex.toString().startsWith('6') && SIM.check(S, o.id, 'C2').ok
    );
    SIM.order(S, a.id, 'C2');
    for (let i = 0; i < 400 && a.state !== 'airborne'; i++) run(S, 1);
    expect(a.state).toBe('airborne');
    /* called home, with a tire that bursts */
    expect(SANDBOX.can(S, 'tire', null)).toBe('');
    SANDBOX.act(S, 'tire', a.id);
    SANDBOX.act(S, 'home', null);
    for (let i = 0; i < 700 && !a.dead; i++) run(S, 1);
    expect([a.dead, a.at]).toEqual([true, 'T']);
    SANDBOX.act(S, 'clear', null);
    expect(a.dead).toBe(false);
    /* it can fly again: it is listed for the next free flight */
    run(S, 2);
    expect([a.event > 0, SIM.flown(a)]).toEqual([true, false]);
    /* each of them, one after another, with nothing selected; asking changes nothing */
    for (const id in SANDBOX.ACTS) {
      const was = SAVE.pack(S);
      SANDBOX.can(S, id, null);
      expect(SAVE.pack(S)).toBe(was);
      expect(typeof SANDBOX.act(S, id, null)).toBe('string');
      run(S, 3);
    }
    expect(S.fire || S.ac.some(o => o.down)).toBeTruthy();
    expect(Object.keys(S.catDown).length).toBe(1);
    /* it goes on for ever, also after it was kept */
    const Q = run(SAVE.unpack(SAVE.pack(run(S, 1500))), 60);
    expect(Q.over).toBe(false);
  }
});

test('weapons: another mission with other weapons, and it is known what the aircraft had until the new ones are on', () => {
  const { SIM, MISSION, DECK } = load({ fast: true });
  DECK.use('now');
  const S = SIM.create({
      seed: 3,
      open: true,
      events: [{ open: 900, close: 1200, end: 1300, back: null }],
      aircraft: [
        { modex: 200, at: 'S168', event: 1, pilot: true, load: 'fighter' },
        { modex: 201, at: 'S200', event: 1, pilot: true, load: 'strike' },
      ],
      missions: [
        { kind: 'patrol', ev: 1, need: 1, ac: [0] },
        { kind: 'strike', ev: 1, need: 1, ac: [1] },
      ],
      limit: 6000,
    }),
    [a, b] = S.ac;
  expect(MISSION.assign(S, 0, 2).ok).toBe(true);
  /* they change places: each is armed anew */
  expect([a.load, a.had, a.arm, b.load, b.had]).toEqual(['strike', 'fighter', 0, 'fighter', 'strike']);
  /* back again before anybody has touched it: still the same that came off */
  MISSION.assign(S, 0, 1);
  expect([a.load, a.had]).toEqual(['fighter', 'fighter']);
  MISSION.assign(S, 0, 2);
  for (let i = 0; i < 3000 && a.had; i++) SIM.tick(S);
  expect([a.load, a.had, SIM.fit(a)]).toEqual(['strike', '', true]);
  expect([MISSION.weapons('strike'), MISSION.weapons('harm'), MISSION.weapons('none')]).toEqual([
    'Bombs',
    'Anti-radar',
    '',
  ]);
  DECK.use('60');
  expect(MISSION.weapons('harm')).toBe('Jamming pods');
});
