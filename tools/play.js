// The tests' bot plays a shift without a page and prints what happened:
// node tools/play.js [seed] [day|day3|day4|cycle|first] [v: verbose | q: the score only | -] [difficulty 0…3]
const load = require('../tests/support/pure'),
  bot = require('../tests/support/bot');
const G = load(),
  { SIM, SCENARIO } = G,
  seed = Number(process.argv[2] || 1),
  verbose = process.argv[4],
  kind = process.argv[3] || 'day',
  S = SIM.create(
    /^day/.test(kind)
      ? SCENARIO.day(seed, Number(kind[3]) || 2, Number(process.argv[5] || 0), process.env.SHIP)
      : SCENARIO[kind](seed)
  );
let last = null;
for (let i = 0; !S.over; i++) {
  if (i % 5 === 0) bot(G, S);
  SIM.tick(S);
  /* (the log keeps only its last lines) */
  for (let k = S.log.indexOf(last) + 1; k < S.log.length; k++) {
    last = S.log[k];
    if (verbose !== 'q') console.log(G.clockText(last.t).padStart(5), last.text);
  }
  if (verbose === 'v' && i % 300 === 0)
    console.log(
      G.clockText(S.t).padStart(5),
      S.ac
        .map(
          a =>
            `${a.modex}:${a.state[0]}${a.at || (a.move ? '>' + a.move.to : '')}${a.order ? '(' + a.order.to + ' ' + a.order.why + ')' : ''}${a.event ? ' f' + a.fuel.toFixed(0) + 'w' + Math.round(a.arm * 100) : ''}`
        )
        .join(' ')
    );
}
if (S.troubles.length || S.wx)
  console.log(
    'dealt:',
    S.troubles.map(T => T.kind + (T.t ? '@' + G.clockText(T.t) : '')).join(' '),
    S.ac.filter(a => a.hung || a.dead).length,
    JSON.stringify(S.wx)
  );
console.log(G.clockText(S.t), JSON.stringify(S.score));
for (const ev of S.events) console.log('launch', ev.n, JSON.stringify(ev.score));
for (const n in S.recs) console.log('recovery', n, JSON.stringify(S.recs[n]));
