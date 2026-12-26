// The rules without a page: the deck's geometry, ways and their reservation, the launch, the landing, a whole shift.
const { test, expect } = require('@playwright/test');
const load = require('./support/pure'),
  bot = require('./support/bot');

const G = load(),
  { SIM, DECK, ROUTE, TYPES, GEOM, SCENARIO } = G;
const SEED = Number(process.env.SEED || 1);

/* a state with these aircraft: 'K1' a parked one that is not flying, 'K1!' one of the launch, { eta, fuel } one in the air */
const deck = (list, launch) =>
  SIM.create({
    seed: SEED,
    launch: launch || { open: 0, close: 9999 },
    aircraft: list.map((d, i) =>
      typeof d === 'string'
        ? { modex: 100 + i, group: d.endsWith('!') ? 'launch' : 'stay', at: d.replace('!', '') }
        : { modex: 300 + i, group: 'recover', eta: d.eta, fuel: d.fuel }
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
/* the pairs of aircraft on deck that touch (true shapes, no margin) */
const touching = S => {
  const on = S.ac.filter(SIM.onDeck),
    bad = [];
  for (let i = 0; i < on.length; i++)
    for (let j = i + 1; j < on.length; j++)
      if (GEOM.touch(feet(on[i]), feet(on[j])))
        bad.push(`${on[i].modex} (${on[i].state}) × ${on[j].modex} (${on[j].state}) at ${S.t}`);
  return bad;
};
const places = DECK.places.filter(p => p.kind !== 'trap').map(p => p.id);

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
    for (const to of ['C1', 'C2', 'H1', 'H2', 'B1', 'B4', 'B5', 'B8', 'K1', 'K4'])
      if (to !== from && !ROUTE.arrive(S, S.ac[0], seen, to)) bad.push(from + ' → ' + to);
  }
  expect(bad).toEqual([]);
});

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
});

test('aircraft follow one another in trail, and none ever touches another', () => {
  const S = deck(['K1!', 'K2!', 'K3!', 'K4!']);
  for (const id of [0, 1, 2, 3]) SIM.order(S, id, id % 2 ? 'C2' : 'C1');
  let moving = 0;
  const bad = [];
  run(S, 60, () => {
    moving = Math.max(moving, S.ac.filter(a => a.state === 'moving').length);
    bad.push(...touching(S));
  });
  expect(moving, 'several under way at once').toBeGreaterThan(2);
  expect(bad).toEqual([]);
});

test('whatever is ordered, no two aircraft ever touch', () => {
  for (let seed = SEED; seed < SEED + 2; seed++) {
    const S = SIM.create(SCENARIO.first(seed)),
      o = { rs: seed * 31 + 5 },
      bad = [];
    let moved = 0;
    run(S, 500, i => {
      if (i % 40 === 0) {
        const a = S.ac[Math.floor(G.chance(o) * S.ac.length)];
        SIM.order(S, a.id, places[Math.floor(G.chance(o) * places.length)]);
      }
      if (i % 2 === 0 && bad.length < 5) bad.push(...touching(S));
      if (S.ac.some(a => a.state === 'moving')) moved++;
    });
    expect(bad, 'seed ' + seed).toEqual([]);
    expect(moved, 'things did move').toBeGreaterThan(500);
  }
});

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
  expect(S.ac[1].state).toBe('ready');
  expect(S.ac[1].why).toContain('track fouled by ' + S.ac[2].modex);
});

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

test('the same seed and the same orders give the same shift', () => {
  const play = () => {
    const S = SIM.create(SCENARIO.first(SEED));
    run(S, 300, i => i % 5 === 0 && bot(G, S));
    return JSON.stringify([S.score, S.ac.map(a => [a.modex, a.state, a.at, a.x, a.y, a.h, a.fuel])]);
  };
  expect(play()).toBe(play());
});

test('the first shift can be played clean: every launch on time, every landing on its first clear pass', () => {
  for (let seed = SEED; seed < SEED + 4; seed++) {
    const S = SIM.create(SCENARIO.first(seed)),
      bad = [];
    run(S, SIM.K.LIMIT, i => {
      if (i % 5 === 0) bot(G, S);
      if (i % 5 === 0 && bad.length < 3) bad.push(...touching(S));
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

test('doing nothing loses the launch and the landings', () => {
  const S = SIM.create(SCENARIO.first(SEED));
  run(S, SIM.K.LIMIT);
  expect(S.over).toBe(true);
  expect(S.score.onTime + S.score.late).toBe(0);
  expect(S.score.traps).toBe(0);
  expect(S.score.missed).toBe(6);
  expect(S.score.points).toBeLessThan(0);
});
