// The balance: the handler plays many seeded days without a page, and the table says how hard they are.
// node tools/balance.js [days a cell: 50] [first seed: 1] [launches: 2,3,4] [difficulties: 0,1,2,3] [bad: 0.7]
// A cell is one length of day at one difficulty; it prints the share of the day's points the handler made (mean,
// median, the worst tenth, the worst day), what it lost them on, a day, and the seeds of the days under `bad`.
// SHIP=60 in the environment: on the ship of the 1960s (js/ship-60.js); MISSIONS=1: with missions, as the page deals
// them.
// The days are shared out between the machine's processors.
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads'),
  os = require('os');

if (!isMainThread) {
  const { SIM, SCENARIO, HANDLER } = require('../tests/support/pure')({ fast: true });
  parentPort.on('message', ({ seed, n, hard }) => {
    const day = SCENARIO.day(seed, n, hard, process.env.SHIP),
      S = SIM.create(process.env.MISSIONS ? SCENARIO.tasks(day) : day);
    for (let i = 0; !S.over; i++) {
      if (i % 5 === 0) HANDLER.play(S);
      SIM.tick(S);
    }
    parentPort.postMessage({ seed, n, hard, score: S.score, t: S.t });
  });
  return;
}
const runs = Number(process.argv[2] || 50),
  first = Number(process.argv[3] || 1),
  lengths = (process.argv[4] || '2,3,4').split(',').map(Number),
  hards = (process.argv[5] || '0,1,2,3').split(',').map(Number),
  bad = Number(process.argv[6] || 0.7),
  jobs = [],
  cells = {};
/* (the long days first: the queue ends evenly) */
for (const n of lengths.slice().sort((a, b) => b - a))
  for (const hard of hards) for (let seed = first; seed < first + runs; seed++) jobs.push({ seed, n, hard });
const total = jobs.length,
  t0 = Date.now();
let done = 0;
const pad = (v, n) => String(v).padStart(n),
  mean = a => a.reduce((s, v) => s + v, 0) / a.length,
  at = (a, q) => a[Math.min(a.length - 1, Math.floor(a.length * q))];
function report() {
  console.log('launches hard |  mean median   p10 worst | missed late waved bolter ashore crunch lost scorch | min');
  for (const n of lengths)
    for (const hard of hards) {
      const c = cells[n + '|' + hard].sort((a, b) => a.p - b.p),
        share = c.map(r => r.p),
        pc = v => pad(Math.round(v * 100), 5) + '%',
        per = k => pad(mean(c.map(r => r.score[k])).toFixed(1), 6);
      console.log(
        `${pad(n, 8)} ${pad(hard, 4)} |${pc(mean(share))} ${pc(at(share, 0.5))} ${pc(at(share, 0.1))} ${pc(share[0])} |` +
          `${per('scrub')}${per('late')}${per('waveoffs')}${per('bolters')}${per('diverts')}${per('crunches')}${per('lost')}` +
          `${per('scorched')}  |${pad(Math.round(mean(c.map(r => r.t)) / 60), 4)}` +
          (share[0] < bad
            ? '   under: ' +
              c
                .filter(r => r.p < bad)
                .slice(0, 12)
                .map(r => r.seed + ':' + Math.round(r.p * 100))
                .join(' ')
            : '')
      );
    }
  console.log(`${total} days in ${Math.round((Date.now() - t0) / 1000)} s`);
}
for (let i = 0; i < Math.min(total, Math.max(1, os.cpus().length - 2)); i++) {
  const w = new Worker(__filename, { workerData }),
    next = () => (jobs.length ? w.postMessage(jobs.shift()) : w.terminate());
  w.on('message', r => {
    (cells[r.n + '|' + r.hard] = cells[r.n + '|' + r.hard] || []).push({ ...r, p: r.score.points / r.score.max });
    if (++done === total) report();
    next();
  });
  next();
}
