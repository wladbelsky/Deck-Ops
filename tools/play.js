// The tests' bot plays a shift without a page and prints what happened: node tools/play.js [seed] [verbose]
const load = require('../tests/support/pure'),
  bot = require('../tests/support/bot');
const G = load(),
  { SIM, SCENARIO } = G,
  seed = Number(process.argv[2] || 1),
  verbose = process.argv[3],
  S = SIM.create(SCENARIO.first(seed));
let said = 0;
for (let i = 0; !S.over; i++) {
  if (i % 5 === 0) bot(G, S);
  SIM.tick(S);
  for (; said < S.log.length; said++) console.log(G.clockText(S.log[said].t).padStart(5), S.log[said].text);
  if (verbose && i % 300 === 0)
    console.log(
      G.clockText(S.t).padStart(5),
      S.ac
        .map(
          a =>
            `${a.modex}:${a.state[0]}${a.at || (a.move ? '>' + a.move.to : '')}${a.order ? '(' + a.order.to + ' ' + a.order.why + ')' : ''}`
        )
        .join(' ')
    );
}
console.log(JSON.stringify(S.score));
