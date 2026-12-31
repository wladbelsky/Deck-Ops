// What a look over the rules changed (14.5.3): a deployment is not won by doing nothing, how well it is won counts, achievements
// can be had, another pilot takes time, the table after a shift adds up
const { test, expect } = require('@playwright/test');
const G = require('./support/pure')({ fast: true }),
  { SIM, DECK, MISSION, SCENARIO, CAMPAIGN, OPERATION, HOME, HANDLER } = G;

const close = (hard, o, C) => {
  C = C || CAMPAIGN.begin(OPERATION.make('convoy', { rs: 5 }), 5, hard);
  for (const s of C.shifts) Object.assign(s, { special: false, n: 2 });
  const S = SIM.create(CAMPAIGN.shift(C));
  Object.assign(S.score, { max: 1000, ...o });
  for (const m of S.missions.list) Object.assign(m, { state: 'done', result: 'success' });
  const was = { trust: C.trust, hull: C.hull };
  return { C, was, L: CAMPAIGN.close(C, S) };
};

test('a poor shift costs confidence, a disastrous one more; an ordinary one nothing', () => {
  const at = p =>
    close(1, { points: p })
      .L.lines.filter(l => /shift/.test(l.text))
      .map(l => [l.n, l.text]);
  expect(at(500)).toEqual([]);
  expect(at(300)).toEqual([[CAMPAIGN.POOR[0].n, 'a poor shift']]);
  expect(at(-300)).toEqual([[CAMPAIGN.POOR[1].n, 'a disastrous shift']]);
  expect(at(900)[0][0]).toBeGreaterThan(0);
});

test('nobody wins a deployment by doing nothing, not even on Easy', () => {
  for (const seed of [3, 8]) {
    const C = CAMPAIGN.begin(OPERATION.offer(seed, 0)[0], seed, 0, HOME.create('now'));
    while (C.state === 'running') {
      const S = SIM.create(CAMPAIGN.shift(C));
      while (!S.over) SIM.tick(S);
      CAMPAIGN.close(C, S);
    }
    expect([seed, C.state, C.cause]).toEqual([seed, 'lost', 'trust']);
  }
});

test('the lines after a shift add up to what the two scales have changed by', () => {
  for (const o of [
    { points: 950 },
    { points: 100, hits: 2, fires: 1 },
    { points: -900, hits: 20, down: 9, diverts: 5, crunches: 3 },
  ]) {
    const { C, was, L } = close(2, o),
      sum = to => L.lines.filter(l => l.to === to).reduce((n, l) => n + l.n, 0);
    expect(C.hull, JSON.stringify(L.lines)).toBe(Math.min(100, was.hull + sum('hull')));
    expect(C.trust, JSON.stringify(L.lines)).toBe(Math.min(100, was.trust + sum('trust')));
  }
  expect(close(2, { points: -900, hits: 20 }).L.lines.map(l => l.text)).toEqual(
    expect.arrayContaining(['never more than 40% in one shift', 'repairs overnight'])
  );
});

test('the reward goes by how well a deployment was won', () => {
  const pays = (points, trust, hull) => {
    const C = CAMPAIGN.begin(OPERATION.make('convoy', { rs: 1 }), 1, 2);
    Object.assign(C, { state: 'won', trust, hull });
    Object.assign(C.total, { points, max: 1000 });
    return [CAMPAIGN.grade(C), CAMPAIGN.bonus(C)];
  };
  expect(pays(500, 40, 90)).toEqual(['Accomplished', 60]);
  expect(pays(800, 90, 90)).toEqual(['Commended', 100]);
  expect(pays(950, 95, 90)).toEqual(['Outstanding', 150]);
});

test('an air defense is taken on from Normal up; what cannot be failed on Easy is not an achievement there', () => {
  const sead = hard => {
    let n = 0;
    for (let seed = 1; seed <= 40; seed++)
      n += SCENARIO.tasks(SCENARIO.day(seed, 2, hard)).missions.filter(m => m.kind === 'sead').length;
    return n;
  };
  expect(sead(0)).toBe(0);
  expect(sead(1)).toBeGreaterThan(5);
  const H = HOME.create('now');
  H.log = [{ state: 'won', hard: 0, lost: 0, hits: 0, perma: true }];
  const has = () => ['win', 'clean', 'whole', 'perma'].filter(k => HOME.DEEDS[k].ok(H));
  expect(has()).toEqual(['win']);
  H.log[0].hard = 1;
  expect(has()).toEqual(['win', 'clean', 'whole', 'perma']);
});

test('a single shift with no incidents has no urgent mission either', () => {
  for (let seed = 1; seed <= 20; seed++) {
    expect(SCENARIO.tasks(SCENARIO.day(seed, 3, 0)).calls || []).toEqual([]);
    expect(SCENARIO.tasks(SCENARIO.day(seed, 3, 1)).calls.length).toBeGreaterThan(0);
  }
});

test('the port says when there are more aircraft than the deck has room to work with', () => {
  const H = HOME.create('now');
  expect(HOME.crowd(H)).toBe(0);
  while (H.wing.length < 31) H.wing.push({ ...H.wing[0] });
  expect(HOME.crowd(H)).toBe(3);
  H.up.hangar = 1;
  expect(HOME.crowd(H)).toBe(1);
  H.up.hangar = 2;
  expect(HOME.crowd(H)).toBe(0);
});

test('another pilot takes time to get ready; the spare’s is ready, and well ahead it costs nothing', () => {
  /* one shift in which the first launch is manned */
  const day = () => {
    const S = SIM.create(SCENARIO.tasks(SCENARIO.day(4, 2, 1)));
    while (S.t < 5) SIM.tick(S);
    return S;
  };
  const S = day(),
    m = S.missions.list.find(m => m.ev === 1 && m.kind === 'strike'),
    free = S.ac.filter(a => MISSION.could(S, a.id, m.id) && !a.event);
  const other = free.find(a => !a.spare);
  expect(other).toBeTruthy();
  const r = MISSION.assign(S, other.id, m.id);
  expect(r.ok).toBe(true);
  expect(other.pilot).toBe(false);
  while (S.t < 5 + SIM.K.BRIEF - 2) SIM.tick(S);
  expect(other.pilot).toBe(false);
  while (S.t < 5 + SIM.K.BRIEF + 2) SIM.tick(S);
  expect(other.pilot).toBe(true);
  expect(S.score.swaps).toBe(1);
  const paid = S.score.points;
  S.score.swaps = 0;
  SIM.tick(S);
  expect(S.score.points - paid).toBe(SIM.K.SWAP);
  /* the spare: at once */
  const T = day(),
    spare = T.ac.find(a => a.spare),
    n = T.missions.list.find(m => m.ev === 1 && MISSION.could(T, spare.id, m.id));
  expect(MISSION.assign(T, spare.id, n.id).ok).toBe(true);
  while (T.t < 6) SIM.tick(T);
  expect(spare.pilot).toBe(true);
  /* a launch that is far off: everybody boards when its pilots do */
  const U = day(),
    far = U.missions.list.find(
      m => m.ev === 2 && m.kind !== 'tanker' && U.ac.some(a => MISSION.could(U, a.id, m.id) && !a.event && !a.spare)
    ),
    who = U.ac.find(a => MISSION.could(U, a.id, far.id) && !a.event && !a.spare);
  MISSION.assign(U, who.id, far.id);
  expect(U.score.swaps).toBe(0);
  expect(U.t + SIM.K.BRIEF).toBeLessThan(U.events[1].open - SIM.K.MANUP);
});

test('the last page of a lost deployment knows what it was lost by', () => {
  const C = CAMPAIGN.begin(OPERATION.make('convoy', { rs: 5 }), 5, 2);
  close(2, { points: -900, down: 3 }, C);
  close(2, { points: 100, hits: 4 }, C);
  C.cause = 'trust';
  const [first, second] = CAMPAIGN.causes(C);
  expect(first[0]).toBe('poor shifts');
  expect(first[1]).toBe(-CAMPAIGN.POOR[0].n - CAMPAIGN.POOR[1].n);
  expect(second[0]).toBe('aircraft shot down');
  C.cause = 'hull';
  expect(CAMPAIGN.causes(C)[0][0]).toBe('hits on the ship');
  /* (one from before this was counted) */
  delete C.toll;
  expect(CAMPAIGN.causes(C)).toEqual([]);
});
