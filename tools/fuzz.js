// a careless player round the catapults, then a calm one: node tools/fuzz.js [runs] [one seed, told in full]
const load = require('../tests/support/pure');
const G = load(),
  { SIM, DECK } = G;
const RUNS = Number(process.argv[2] || 200),
  ONLY = process.argv[3] ? Number(process.argv[3]) : null;
const GENTLE = Number(process.argv[4] || 1);
const START = ['S128', 'S168', 'S200', 'S210', 'S221', 'K1', 'B2', 'B6'];
const GOALS = ['C1', 'C1', 'C1', 'C2', 'C2', 'C2', 'H1', 'H2', 'B1', 'B5', 'S200', 'S210', 'E1'];
function rng(seed) {
  let s = (seed * 2654435761) % 4294967296;
  return () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
}
const found = {};
const note = (kind, seed, text) => {
  (found[kind] = found[kind] || []).push(seed);
  if (ONLY !== null || found[kind].length <= 3) console.log(`[${kind}] seed ${seed}: ${text}`);
};
for (let seed = 1; seed <= RUNS; seed++) {
  if (ONLY !== null && seed !== ONLY) continue;
  const r = rng(seed),
    n = 3 + Math.floor(r() * 4);
  const S = SIM.create({
    seed,
    launch: { open: 0, close: 9999 },
    open: true,
    limit: 99999,
    aircraft: START.slice()
      .sort(() => r() - 0.5)
      .slice(0, n)
      .map((at, i) => ({ modex: 100 + i, group: 'launch', at })),
  });
  const arrived = {},
    cmd = {},
    said = {};
  const act = (a, what, to) => {
    cmd[a.id] = S.t;
    if (ONLY !== null)
      console.log(
        S.t.toFixed(1),
        a.modex,
        what,
        to || '',
        '| was',
        a.state,
        a.at || (a.move && '>' + a.move.to),
        a.order && a.order.to
      );
    if (what === 'order') SIM.order(S, a.id, to);
    else if (what === 'hold') SIM.hold(S, a.id);
    else SIM.cancel(S, a.id);
  };
  const prev = S.ac.map(a => a.state);
  const step = () => {
    SIM.tick(S);
    for (const a of S.ac) {
      const k = a.at && DECK.nodes[a.at].kind;
      /* just come onto a catapult: what order does it still carry */
      if (a.state === 'hookup' && prev[a.id] === 'moving')
        arrived[a.id] = { t: S.t, cat: a.at, queued: a.order ? a.order.to : null };
      if (a.state === 'moving' && (prev[a.id] === 'hookup' || prev[a.id] === 'ready')) {
        const A = arrived[a.id];
        if (A && !(cmd[a.id] > A.t) && (A.queued === null || A.queued === A.cat))
          note(
            'left the catapult by itself',
            seed,
            `${a.modex} at ${S.t.toFixed(1)} from ${A.cat} to ${a.move.to}, order ${a.order && a.order.to}`
          );
      }
      if (a.order && a.at === a.order.to && !said['s' + a.id]) {
        said['s' + a.id] = 1;
        note('order to where it stands', seed, `${a.modex} at ${S.t.toFixed(1)} on ${a.at} (${a.state})`);
      }
      if (k === 'cat' && a.state === 'parked' && !a.down && !a.order && !said['p' + a.id]) {
        said['p' + a.id] = 1;
        note('parked on a catapult, not hooked up', seed, `${a.modex} at ${S.t.toFixed(1)}`);
      }
      prev[a.id] = a.state;
    }
  };
  /* careless */
  for (let i = 0; i < 1500; i++) {
    if (r() < 0.035) {
      const a = S.ac[Math.floor(r() * n)];
      if (a.state !== 'airborne' && a.state !== 'stroke') {
        const p = r(),
          alone = !S.ac.some(o => o !== a && o.state === 'moving');
        if (p < 0.5) {
          const to = GOALS[Math.floor(r() * GOALS.length)];
          if (a.state === 'moving') {
            if (r() < 0.5) act(a, 'order', to);
          } else {
            const c = SIM.check(S, a.id, to);
            if (c.ok && c.safe) act(a, 'order', to);
            else if (GENTLE < 2 && r() < 0.3 && alone) act(a, 'order', to);
          }
        } else if (p < 0.75 && (a.order || a.move)) act(a, 'order', (a.order && a.order.to) || a.move.to);
        else if (p < 0.92) {
          if (alone || (a.order && a.state !== 'moving')) act(a, 'hold');
        } else act(a, 'cancel');
      }
    }
    step();
  }
  const crunched = S.score.crunches > 0;
  /* calm: take every order back, then send everybody to a catapult, one safe order at a time; whoever stands
     ready behind one parked on its track makes room for it */
  for (const a of S.ac) if (a.order || a.below) act(a, 'cancel');
  const track = c =>
    S.ac.some(o => {
      const to = (o.move && o.move.to) || o.at,
        P = to && DECK.nodes[to];
      return P && P.kind === 'bow' && (Number(P.id[1]) <= 4 ? 'C1' : 'C2') === c;
    });
  const safe = (a, to) => {
    const ch = SIM.check(S, a.id, to);
    if (ch.ok && ch.safe && ch.to === to) {
      act(a, 'order', to);
      return true;
    }
    return false;
  };
  for (let i = 0; i < 6000; i++) {
    if (i % 5 === 0)
      for (const a of S.ac) {
        if (a.state === 'airborne' || a.state === 'stroke' || a.down || a.order) continue;
        if (a.state === 'ready' && a.why.startsWith('track fouled')) {
          [DECK.cats[a.at].hold, 'S221', 'S210', 'S200', 'S168', 'S128', 'S98'].some(p => safe(a, p));
          continue;
        }
        if (a.state !== 'parked') continue;
        const P = a.at && DECK.nodes[a.at];
        if (P && P.kind === 'bow') {
          safe(a, Number(P.id[1]) <= 4 ? 'C1' : 'C2');
          continue;
        }
        for (const c of r() < 0.5 ? ['C1', 'C2'] : ['C2', 'C1']) if (!track(c) && safe(a, c)) break;
      }
    step();
  }
  const left = S.ac.filter(a => a.state !== 'airborne' && !a.down);
  if (left.length && !S.score.crunches)
    note(
      'never launched',
      seed,
      left
        .map(
          a =>
            `${a.modex} ${a.state}@${a.at || '-'} order ${a.order ? a.order.to + ' ' + a.order.why + (a.order.hold ? ' held' : '') : '-'} why '${a.why}'`
        )
        .join('; ')
    );
  else if (left.length)
    note(
      'never launched after a collision',
      seed,
      left
        .map(
          a =>
            `${a.modex} ${a.state}@${a.at || '-'} order ${a.order ? a.order.to + ' ' + a.order.why : '-'} why '${a.why}'`
        )
        .join('; ')
    );
  if (crunched) (found.crunched = found.crunched || []).push(seed);
}
for (const k in found)
  console.log(k + ':', found[k].length, 'runs', k === 'crunched' ? '' : found[k].slice(0, 12).join(' '));
