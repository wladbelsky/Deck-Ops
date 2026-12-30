'use strict';
/* The speed test (stage 14.1): the same few scenes on every machine, some five seconds each, drawn by the game as it is played — the
   3D deck, the lists, the rules —, and what a frame of each took. Asked for in Settings; a page says what came of it, and gives it
   as text that can be sent. `SPEED.SCENES`, `SPEED.mid`, `SPEED.sum`, `SPEED.verdict` and `SPEED.text` are pure; `SPEED.run(api)` plays it: api: {
   put(S, scene): the shift is the game's now, step(dt): the rules go on, render(), done(R) }.
   (?size=1920x1080: drawn so large whatever the window is, for a comparison of two machines) */
const SPEED = (() => {
  const OPEN = { night: false, sea: 0, squalls: [] },
    RAIN_ON = [{ from: -400, to: 1e5 }],
    /* s that a scene settles before it is measured (its shaders are made, its pictures are read), and is measured */
    SETTLE = 2,
    LOOK = 5;
  /* cam: az°, el°, distance, x, z — looked at from the island's side, or from ahead */
  const SCENES = [
    { name: 'Plan', era: 'now', plan: true, wx: OPEN },
    { name: 'Day', era: 'now', wx: OPEN, cam: [-125, 32, 420, 166, 0] },
    { name: 'Day, on deck', era: 'now', wx: OPEN, cam: [-155, 9, 62, 215, 6] },
    { name: 'Night', era: 'now', wx: { ...OPEN, night: true }, cam: [-125, 32, 420, 166, 0] },
    { name: 'Night, rain', era: 'now', wx: { night: true, sea: 1, squalls: RAIN_ON }, cam: [-60, 22, 110, 90, 0] },
    {
      name: 'Snow',
      era: 'now',
      wx: { night: false, sea: 1, squalls: RAIN_ON, snow: true, north: true },
      cam: [-125, 20, 300, 166, 0],
    },
    { name: 'In port', era: 'now', wx: OPEN, port: true, cam: [-74, 8.6, 455, 160, 0] },
    { name: 'Day', era: '60', wx: OPEN, cam: [-125, 32, 360, 140, 0] },
    { name: 'Night, rain', era: '60', wx: { night: true, sea: 1, squalls: RAIN_ON }, cam: [-60, 22, 110, 90, 0] },
    /* the first one over again: a machine that gets hot is slower now */
    { name: 'Day, again', era: 'now', wx: OPEN, cam: [-125, 32, 420, 166, 0] },
  ];
  const sorted = a => [...a].sort((x, y) => x - y),
    /* the middle one, and the one that `q` of them do not reach */
    mid = (a, q) => (a.length ? sorted(a)[Math.min(a.length - 1, Math.floor(a.length * (q || 0.5)))] : null);
  /* what the frames of a scene come to: gaps, cpu, gpu: ms each */
  function sum(q) {
    const all = q.gaps.reduce((a, b) => a + b, 0);
    return {
      fps: q.gaps.length ? (1000 * q.gaps.length) / all : 0,
      /* one frame in twenty takes longer than this */
      slow: mid(q.gaps, 0.95),
      cpu: mid(q.cpu),
      gpu: mid(q.gpu),
      calls: q.calls || 0,
      tris: q.tris || 0,
    };
  }
  /* what to do about it: the slowest scene in 3D is what counts */
  function verdict(R) {
    const seen = R.scenes.filter(s => !s.plan && s.fps);
    if (!seen.length) return '';
    const least = Math.min(...seen.map(s => s.fps));
    if (least >= 29) return R.quality === 'high' ? 'Runs well.' : `Runs well with ${R.quality} graphics.`;
    if (R.quality !== 'low') return `Slow in places. Try ${R.quality === 'high' ? 'medium' : 'low'} graphics.`;
    return least >= 20 ? 'Slow in the heaviest scenes.' : 'Slow. The 2D plan is easier on this device.';
  }
  const n1 = v => (v === null || v === undefined ? '-' : v < 10 ? v.toFixed(1) : String(Math.round(v)));
  /* the whole of it, to be sent */
  function text(R) {
    const put = (s, n) => String(s).padEnd(n),
      num = (s, n) => String(s).padStart(n);
    return [
      `Deck Ops speed test, version ${R.version}, ${R.quality} graphics`,
      `${R.api}, ${R.card || 'graphics card not named'}`,
      `Drawn ${R.size.join(' x ')}, window ${R.window.join(' x ')}, pixel ratio ${+R.dpr.toFixed(2)}, ${R.cores} cores`,
      R.agent,
      ...R.loads.map(l => `Ship ${l.era}: ready in ${l.sec.toFixed(1)} s`),
      R.heap ? `Memory of the page ${Math.round(R.heap)} MB` : '',
      '',
      put('Scene', 20) + ['fps', 'slow ms', 'cpu ms', 'gpu ms', 'calls', 'k tris'].map(h => num(h, 9)).join(''),
      ...R.scenes.map(
        s =>
          put(`${s.era} ${s.name}`, 20) +
          [n1(s.fps), n1(s.slow), n1(s.cpu), n1(s.gpu), s.calls, Math.round(s.tris / 1000)].map(v => num(v, 9)).join('')
      ),
      R.stopped ? 'Stopped before the end' : '',
    ]
      .filter((l, i, all) => l || (i && i < all.length - 1 && all[i - 1]))
      .join('\n');
  }
  /* the page of the menu; R: null — not run yet */
  function page(R) {
    if (!R)
      return (
        '<h2>Speed test</h2><p>Plays ten scenes for about a minute and a half and measures how fast they are drawn. Close other ' +
        'programs first. On a phone, unplug the charger.</p>'
      );
    const ships = [...new Set(R.scenes.map(s => s.era))],
      line = s => `<tr><th>${s.name}</th><td><b>${n1(s.fps)}</b></td><td>${n1(s.cpu)}</td><td>${n1(s.gpu)}</td></tr>`;
    return (
      `<h2>Speed test</h2><p>${verdict(R)}</p><table class="speeds"><tr><th></th><td>Frames per second</td><td>Processor, ms</td>` +
      '<td>Graphics, ms</td></tr>' +
      ships
        .map(
          era =>
            `<tr class="of"><th colspan="4">${DECK.ship(era).name}</th></tr>` +
            R.scenes
              .filter(s => s.era === era)
              .map(line)
              .join('')
        )
        .join('') +
      '</table>'
    );
  }

  /* ---- the test as it is played ---- */
  const KEY = 'deckops.speed';
  let on = null;
  const last = () => {
    const R = SAVE.read(KEY);
    return R && R.scenes && R.scenes.length ? R : null;
  };
  const wait = sec => new Promise(r => setTimeout(r, sec * 1000));
  /* a shift in full swing, the same every time: the handler has played it for seven minutes */
  function shift(era) {
    const S = SIM.create(SCENARIO.day(1, 3, 0, era));
    for (let i = 0; S.t < 420 && !S.over; i++) {
      if (i % 5 === 0) HANDLER.play(S);
      SIM.tick(S);
    }
    return S;
  }
  /* the frames of `sec` seconds; `keep`: what they took is written down there */
  function play(api, sec, keep) {
    /* (however slow the machine: what is made for the first frames is not measured) */
    const least = keep ? 1 : 20;
    return new Promise(done => {
      let last = 0,
        t0 = 0,
        n = 0;
      const frame = now => {
        if (!on || on.stop) return done(false);
        t0 = t0 || now;
        if (DECK3D.late()) return requestAnimationFrame(frame);
        const dt = last ? now - last : 0;
        if (keep && dt) keep.gaps.push(dt);
        last = now;
        const a = performance.now();
        api.step(Math.min(0.1, dt / 1000));
        api.render();
        if (keep) {
          /* (what it was made of is known only until the next one begins) */
          keep.told = DECK3D.told();
          keep.cpu.push(performance.now() - a);
          /* (asked of the card now and then: the answer comes some frames later) */
          if (n++ % 4 === 0) DECK3D.gpu().then(ms => ms && keep.gpu.push(ms));
        } else if (n++ % 4 === 0) DECK3D.gpu();
        if (now - t0 >= sec * 1000 && (n >= least || now - t0 > 15000)) done(true);
        else requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });
  }
  async function run(api) {
    if (on) return null;
    on = { stop: false };
    const R = {
      version: api.version,
      quality: PREFS.now.quality,
      agent: navigator.userAgent,
      cores: navigator.hardwareConcurrency || 0,
      window: [innerWidth, innerHeight],
      dpr: window.devicePixelRatio || 1,
      size: [0, 0],
      loads: [],
      scenes: [],
    };
    const el = document.getElementById('speed'),
      says = el.querySelector('p');
    el.hidden = false;
    /* (a telephone must not go to sleep over it) */
    const lock = navigator.wakeLock ? await navigator.wakeLock.request('screen').catch(() => null) : null;
    let S = null,
      era = '';
    try {
      for (let i = 0; i < SCENES.length && !on.stop; i++) {
        const q = SCENES[i];
        says.textContent = `Speed test ${i + 1} of ${SCENES.length}: ${DECK.ship(q.era).name}, ${q.name.toLowerCase()}`;
        if (!q.plan && !DECK3D.has(q.era)) {
          const t = performance.now();
          if (!(await api.load(q.era))) throw new Error('The 3D view is not available');
          R.loads.push({ era: q.era, sec: (performance.now() - t) / 1000 });
        }
        if (era !== q.era || !S) S = shift((era = q.era));
        S.wx = { ...q.wx };
        api.put(S, q);
        DECK3D.timed(true);
        if (!(await play(api, SETTLE))) break;
        const keep = { gaps: [], cpu: [], gpu: [] };
        if (!(await play(api, LOOK, keep))) break;
        await wait(0.1);
        const had = q.plan ? {} : keep.told;
        if (had.size) Object.assign(R, { size: had.size, api: had.api, card: had.card });
        const row = {
          name: q.name,
          era: q.era,
          plan: !!q.plan,
          ...sum({ ...keep, ...had, gpu: q.plan ? [] : keep.gpu }),
        };
        R.scenes.push(row);
        /* (kept as it goes: a page that the browser gives up on still has something to show) */
        SAVE.write(KEY, { ...R, stopped: true });
      }
      R.stopped = on.stop;
    } catch (e) {
      console.warn(e);
      R.error = e.message;
      R.stopped = true;
    }
    if (performance.memory) R.heap = performance.memory.usedJSHeapSize / 1048576;
    DECK3D.timed(false);
    if (lock) lock.release().catch(() => {});
    el.hidden = true;
    on = null;
    if (R.scenes.length) SAVE.write(KEY, R);
    api.done(R);
    return R;
  }
  return {
    SCENES,
    mid,
    sum,
    verdict,
    text,
    page,
    run,
    last,
    stop: () => on && (on.stop = true),
    get on() {
      return !!on;
    },
  };
})();
