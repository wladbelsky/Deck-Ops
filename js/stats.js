'use strict';
/* The player's numbers over all the shifts (stage 13.1): what was launched, landed and lost, on each kind of ship, the best there
   was, and the last twenty shifts. **Pure**: `STATS.create()` → T, plain data, kept by `SAVE.stats`; `STATS.add(T, S, about)` counts
   a shift that is over and → what was better than ever ([{ name, value }]); `STATS.sum(T, era)` → the numbers of one kind of ship,
   or of all; `STATS.page(T, era, more)` → the page of the menu.
   A new number wants a line in ZERO: what was kept before it is given a nought. */
const STATS = (() => {
  const LAST = 20,
    /* (so many shifts before a record is worth a word) */
    SOON = 3,
    ZERO = {
      shifts: 0,
      time: 0,
      points: 0,
      max: 0,
      onTime: 0,
      late: 0,
      missed: 0,
      night: 0,
      landed: 0,
      bolters: 0,
      waveoffs: 0,
      diverts: 0,
      tasks: 0,
      done: 0,
      stopped: 0,
      hits: 0,
      down: 0,
      crunches: 0,
      fires: 0,
      full: 0,
      /* the best: the share of a shift's points, launches in a shift, landings in a row */
      best: 0,
      most: 0,
      row: 0,
    },
    BEST = ['best', 'most', 'row'];
  const create = () => ({ ships: {}, last: [] }),
    share = (n, of) => (of > 0 ? Math.max(0, Math.round((100 * n) / of)) : 0);
  function sum(T, era) {
    const out = { ...ZERO, types: {} };
    for (const id in T.ships) {
      if (era && id !== era) continue;
      const o = T.ships[id];
      for (const k in ZERO) out[k] = BEST.includes(k) ? Math.max(out[k], o[k] || 0) : out[k] + (o[k] || 0);
      for (const t in o.types) out.types[t] = (out.types[t] || 0) + o.types[t];
    }
    return out;
  }
  /* the most aircraft launched in one surge (js/surge.js): on one kind of ship, or on any */
  const surge = (T, era) =>
    Math.max(0, ...Object.keys(T.surge || {}).map(id => (era && id !== era ? 0 : T.surge[id].most)));
  /* about: { mode: 'shift' | 'daily' | 'surge' | 'tour', hard } */
  function add(T, S, about) {
    const c = S.score,
      off = c.onTime + c.late;
    /* (one that was ended before anything had flown is none) */
    if (!off && !c.traps) return [];
    const was = sum(T),
      era = S.era || 'now',
      o = (T.ships[era] = { ...ZERO, types: {}, ...T.ships[era] }),
      tasks = S.missions ? S.missions.list.filter(m => m.result && m.kind !== 'tanker') : [],
      is = {
        best: c.max > 0 ? share(c.points, c.max) : 0,
        most: off,
        row: S.row.best,
      };
    o.shifts++;
    o.time += Math.round(S.t);
    /* (a surge has no points: it is counted by itself) */
    const plain = about.mode !== 'surge';
    if (plain) {
      o.points += c.points;
      o.max += c.max;
    }
    for (const k of ['onTime', 'late', 'missed', 'bolters', 'waveoffs', 'diverts', 'hits', 'down', 'crunches', 'fires'])
      o[k] += c[k] || 0;
    o.landed += c.traps;
    o.stopped += c.stopped || 0;
    if (S.wx && S.wx.night) o.night += off;
    o.tasks += tasks.length;
    o.done += tasks.filter(m => m.result === 'success').length;
    if (plain && c.max > 0 && c.points >= c.max) o.full++;
    if (!plain) is.best = is.most = 0;
    for (const k of BEST) o[k] = Math.max(o[k], is[k]);
    for (const t in S.sorties) o.types[t] = (o.types[t] || 0) + S.sorties[t];
    if (!plain) {
      T.surge = T.surge || {};
      const q = T.surge[era] || (T.surge[era] = { most: 0, played: 0 }),
        old = q.most;
      q.played++;
      q.most = Math.max(old, off);
      return off > old && old ? [{ name: 'aircraft launched in a Surge', value: String(off) }] : [];
    }
    T.last.push({ era, mode: about.mode, hard: about.hard, points: c.points, max: c.max, off });
    if (T.last.length > LAST) T.last.splice(0, T.last.length - LAST);
    if (was.shifts < SOON) return [];
    const news = [];
    if (is.best > was.best) news.push({ name: 'best shift', value: is.best + '%' });
    if (is.most > was.most) news.push({ name: 'most launches in a shift', value: String(is.most) });
    if (is.row > was.row) news.push({ name: 'landings in a row, no wave-off', value: String(is.row) });
    return news;
  }

  /* ---- the page ---- */
  const HARD = {
      tour: ['Easy', 'Normal', 'Hard', 'Hardest'],
      shift: ['no incidents', 'a few incidents', 'many incidents', 'all kinds of incidents'],
    },
    long = s => {
      const m = Math.round(s / 60);
      return m >= 600
        ? `${Math.round(m / 60)} h`
        : m < 60
          ? `${m} min`
          : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`;
    },
    big = (n, name) => `<li><b>${n}</b><span>${name}</span></li>`,
    line = (name, n) => `<li class="${n === 0 ? 'none' : ''}"><span>${name}</span><b>${n}</b></li>`,
    block = (name, rows) =>
      `<section><h3>${name}</h3><ul class="lines">${rows.map(r => line(...r)).join('')}</ul></section>`;
  /* the last shifts: how much of the points each made */
  function chart(T, era) {
    const all = T.last.filter(q => !era || q.era === era),
      mean = share(
        all.reduce((n, q) => n + Math.max(0, q.points), 0),
        all.reduce((n, q) => n + q.max, 0)
      );
    if (!all.length) return '';
    return (
      `<section class="last"><h3>Last ${all.length === 1 ? 'shift' : all.length + ' shifts'}<small>${mean}% of the points</small></h3>` +
      `<div class="bars"><i style="bottom:100%"></i><i style="bottom:50%"></i><em style="bottom:100%">100%</em><em style="bottom:50%">50%</em>` +
      all
        .map((q, i) => {
          const p = share(q.points, q.max),
            says = `${q.points} of ${q.max} points, ${p}%. ${q.off} ${plural(q.off, 'launch', 'launches')}. ${{ tour: 'Deployment', daily: 'Daily shift' }[q.mode] || 'Single shift'}, ${DECK.ship(q.era).name}, ${HARD[q.mode === 'tour' ? 'tour' : 'shift'][q.hard]}`;
          return `<u title="${says}"><s style="height:${Math.max(2, Math.min(100, p))}%"></s>${i === all.length - 1 ? `<b style="bottom:${Math.min(100, p)}%">${p}%</b>` : ''}</u>`;
        })
        .join('') +
      '</div></section>'
    );
  }
  /* who has flown: the types by their launches, at most eight lines */
  function types(N) {
    let all = Object.entries(N.types)
      .filter(([t]) => TYPES[t])
      .sort((a, b) => b[1] - a[1])
      .map(([t, n]) => [TYPES[t].name, n]);
    if (all.length > 8) all = [...all.slice(0, 7), ['Others', all.slice(7).reduce((n, q) => n + q[1], 0)]];
    const top = Math.max(...all.map(q => q[1]));
    return all.length
      ? '<section class="who"><h3>Launches by type</h3><ul>' +
          all
            .map(([t, n]) => `<li><span>${t}</span><i><u style="width:${(100 * n) / top}%"></u></i><b>${n}</b></li>`)
            .join('') +
          '</ul></section>'
      : '';
  }
  /* `more(era)` → { tours, won, lost, row }: what the ships' own files know (js/home.js, `career`) */
  function page(T, era, more) {
    const N = sum(T, era),
      off = N.onTime + N.late,
      had = DECK.list.filter(id => T.ships[id]),
      W = more(era);
    if (!sum(T).shifts)
      return '<h2>Statistics</h2><p class="hello">Finish a shift, and its numbers will appear here.</p>';
    return (
      '<h2>Statistics</h2>' +
      (had.length > 1
        ? '<div class="pick by-stat"><div>' +
          [['', 'All ships'], ...had.map(id => [id, DECK.ship(id).name])]
            .map(([v, w]) => `<button data-stat="${v}" class="${v === era ? 'on' : ''}">${w}</button>`)
            .join('') +
          '</div></div>'
        : '') +
      `<div class="stats"><ul class="big">${big(N.shifts, N.shifts === 1 ? 'shift' : 'shifts')}${big(long(N.time), 'on deck')}${big(off, plural(off, 'launch', 'launches'))}${big(N.landed, plural(N.landed, 'landing'))}</ul>` +
      chart(T, era) +
      types(N) +
      block('Records', [
        ['Best shift', N.best + '%'],
        ['Most launches in a shift', N.most],
        ['Landings in a row, no wave-off', Math.max(N.row, era ? 0 : W.row)],
        ['Shifts with every point', N.full],
      ]) +
      block('Launches', [
        ['On time', share(N.onTime, off + N.missed) + '%'],
        ['Late', N.late],
        ['Not launched', N.missed],
        ['At night', N.night],
      ]) +
      block('Landings', [
        ['Bolters', N.bolters],
        ['Waved off', N.waveoffs],
        ['Diverted ashore', N.diverts],
      ]) +
      block('Missions', [
        ['Completed', `${N.done} of ${N.tasks}`],
        ['Missiles shot down', N.stopped],
        ['Hits on the ship', N.hits],
        ['Aircraft shot down', N.down],
      ]) +
      block('Deck', [
        ['Collisions', N.crunches],
        ['Fires', N.fires],
      ]) +
      (surge(T, era) ? block('Surge', [['Most aircraft launched', surge(T, era)]]) : '') +
      (W.tours
        ? block('Deployments', [
            ['Won', `${W.won} of ${W.tours}`],
            ['Ships lost', W.lost],
          ])
        : '') +
      '</div>'
    );
  }
  return { create, add, sum, page, surge };
})();
