'use strict';
/* The daily shift (stage 13.2): one a day, out of the date alone, so that it is the same for everybody; easy on Monday, hard on
   Sunday. **Pure**: a day is a number (days since 1970-01-01, `day(y, m, d)`; the page asks the player's own calendar), `of(n)`
   → how its shift is dealt. What was made of it: `create()` → D, plain data (`SAVE.daily`), `put(D, n, score)` once a shift of that day
   is over, `par(D, n, points)` the handler's, `page`, `says` the words for the menu and the end card.
   As many tries as one likes: the first one goes into the row of days, the best stands beside it. */
const DAILY = (() => {
  /* from Monday: how much goes wrong, how many launches */
  const WEEK = [
      [0, 2],
      [1, 2],
      [1, 3],
      [2, 2],
      [2, 3],
      [3, 2],
      [3, 3],
    ],
    DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    MONTHS = 'January,February,March,April,May,June,July,August,September,October,November,December'.split(','),
    INCIDENTS = ['No incidents', 'A few incidents', 'Many incidents', 'All kinds of incidents'],
    /* so many days are kept */
    KEEP = 60;
  /* (a year begins in March here: its last day is the one that may be missing) */
  function day(y, m, d) {
    const Y = m > 2 ? y : y - 1,
      e = Math.floor(Y / 400),
      in400 = Y - e * 400,
      ofYear = Math.floor((153 * (m > 2 ? m - 3 : m + 9) + 2) / 5) + d - 1;
    return e * 146097 + in400 * 365 + Math.floor(in400 / 4) - Math.floor(in400 / 100) + ofYear - 719468;
  }
  function date(n) {
    const z = n + 719468,
      e = Math.floor(z / 146097),
      r = z - e * 146097,
      y = Math.floor((r - Math.floor(r / 1460) + Math.floor(r / 36524) - Math.floor(r / 146096)) / 365),
      of = r - (365 * y + Math.floor(y / 4) - Math.floor(y / 100)),
      m = Math.floor((5 * of + 2) / 153);
    return { m: m < 10 ? m + 3 : m - 9, d: of - Math.floor((153 * m + 2) / 5) + 1 };
  }
  const weekday = n => (((n + 3) % 7) + 7) % 7;
  function of(n) {
    const o = { rs: n * 7907 + 11 },
      [hard, events] = WEEK[weekday(n)],
      sky = chance(o) < 0.3 ? 'night' : 'day',
      w = chance(o),
      { m, d } = date(n);
    return {
      n,
      seed: 1 + Math.floor(chance(o) * 99999),
      /* (seven is odd: a day of the week has each ship in turn) */
      era: DECK.list[n % DECK.list.length],
      hard,
      events,
      sky,
      rain: w < 0.5 ? 'clear' : w < 0.72 ? 'dealt' : w < 0.88 ? 'rain' : 'snow',
      name: `${DAYS[weekday(n)]}, ${MONTHS[m - 1]} ${d}`,
    };
  }

  const create = () => ({ days: {}, done: 0, beat: 0 }),
    share = q => (q && q[1] > 0 ? Math.max(0, Math.round((100 * q[0]) / q[1])) : 0);
  function put(D, n, score) {
    const q = [score.points, score.max],
      r = D.days[n] || (D.days[n] = { first: q, best: q, tries: 0, par: null, beat: false });
    if (!r.tries) D.done++;
    r.tries++;
    if (q[0] > r.best[0]) r.best = q;
    beaten(D, r);
    for (const k of Object.keys(D.days)) if (k <= n - KEEP) delete D.days[k];
    return r;
  }
  function beaten(D, r) {
    if (r.beat || r.par === null || r.best[0] <= r.par) return;
    r.beat = true;
    D.beat++;
  }
  function par(D, n, points) {
    const r = D.days[n];
    if (!r) return;
    r.par = points;
    beaten(D, r);
  }
  /* what there is to say of a day that was played */
  const says = r =>
    r
      ? `<p class="tries"><span>First try <b>${share(r.first)}%</b></span>` +
        (r.tries > 1 ? `<span>Best of ${r.tries} <b>${share(r.best)}%</b></span>` : '') +
        (r.par === null ? '' : `<span>Computer <b>${share([r.par, r.best[1]])}%</b></span>`) +
        '</p>'
      : '';
  /* the last seven days: how the first try of each went */
  const row = (D, n) =>
    '<ol class="week">' +
    [6, 5, 4, 3, 2, 1, 0]
      .map(k => {
        const r = D.days[n - k],
          p = r ? share(r.first) : 0,
          q = of(n - k);
        return (
          `<li class="${k ? '' : 'now'}${r ? '' : ' none'}" title="${q.name}: ${r ? `first try ${p}%, best ${share(r.best)}%` : 'not played'}">` +
          `<b>${r ? p + '%' : '–'}</b><i><u style="height:${r ? Math.max(3, Math.min(100, p)) : 0}%"></u></i><span>${DAYS[weekday(n - k)].slice(0, 3)}</span></li>`
        );
      })
      .join('') +
    '</ol>';
  /* `sky`: what the sky will do (a word, or two with a comma), `min`: how long it takes; go: the button */
  function page(D, n, { sky, min, go }) {
    const q = of(n);
    return (
      `<div class="daily"><h3>${q.name}</h3><ul><li>${DECK.ship(q.era).name}</li><li>${q.events} launches, about ${min} minutes at 1×</li><li>${INCIDENTS[q.hard]}</li><li>${sky[0].toUpperCase() + sky.slice(1)}${sky.includes(',') ? '' : ', no rain'}</li></ul>` +
      row(D, n) +
      says(D.days[n]) +
      `</div>${go}`
    );
  }
  return { day, date, of, create, put, par, says, page, share };
})();
