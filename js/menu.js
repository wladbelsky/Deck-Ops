'use strict';
/* What is seen before a shift and round it: the loading screen (`LOADING`), the main menu with its pages and the
   menu of a paused shift (`MENU`), and the shift that plays by itself behind the main menu (`REEL`). The page's own
   doings (js/main.js) are given to `MENU.init` as functions: the menu only asks. */

/* ---- the loading screen: the ship's plan is drawn as her files are read, an aircraft comes up the deck, and when
   all is there it is launched ---- */
const LOADING = (() => {
  const SAYS = [
    'Only helicopters can launch or land without wind over the deck.',
    'Fuel and weapons are loaded on deck, never in the hangar.',
    'Pilots may not see each other. Preventing collisions is your job.',
    'The landing area must be clear ten seconds before touchdown.',
    'The aircraft that flies again soonest lands first.',
    'Park with the next launch in mind.',
    'An aircraft without a pilot needs a tug.',
  ];
  let el = null,
    timer = 0,
    n = 0,
    done = null,
    cat = null,
    of = '';
  function build(era) {
    el = document.getElementById('loading');
    /* (the plan of the ship that is read) */
    of = era || 'now';
    DECK.use(era);
    cat = DECK.cats.C1;
    /* (the player's own ship; the first one has not been made yet) */
    const H = SAVE.ship(undefined, of) || DECK.era.called;
    const pts = a => {
        let s = '';
        for (let i = 0; i < a.length; i += 2) s += (i ? 'L' : 'M') + a[i].toFixed(1) + ' ' + a[i + 1].toFixed(1);
        return s + 'Z';
      },
      LA = DECK.LA,
      line = (x0, y0, x1, y1, c) => `<path class="${c}" pathLength="1" d="M${x0} ${y0}L${x1} ${y1}"/>`,
      I = DECK.island,
      cats = Object.values(DECK.cats)
        .map(c => line(c.x, c.y, c.ex, c.ey, 'cat'))
        .join(''),
      wires = LA.wires.map(x => line(x - 2, LA.y(x) - 12, x + 2, LA.y(x) + 12, 'wire')).join('');
    /* (her frames, every 20 m, numbered from the stern as on a drawing) */
    let frames = '';
    for (let x = 0; x <= DECK.BOW; x += 20)
      frames +=
        `<path class="frame" d="M${x} -50V-46M${x} 40V44"/>` + (x % 100 ? '' : `<text x="${x}" y="51">${x}</text>`);
    el.innerHTML =
      '<div class="trim"></div><div class="load">' +
      `<div class="head"><div class="mark">DECK OPS</div><p>Flight deck <b>${H.name}</b> · ${H.number}</p></div>` +
      '<svg viewBox="-8 -52 372 106" aria-hidden="true">' +
      frames +
      `<path class="ghost" d="${pts(DECK.outline)}"/>` +
      Object.values(DECK.lifts)
        .map(l => `<rect class="ghost" x="${l.x0}" y="${l.y0}" width="${l.x1 - l.x0}" height="${l.y1 - l.y0}"/>`)
        .join('') +
      `<path class="edge" pathLength="1" d="${pts(DECK.outline)}"/>` +
      `<path class="area" pathLength="1" d="M${LA.x0 + 4} ${LA.y(LA.x0 + 4)}L${LA.x1 - 6} ${LA.y(LA.x1 - 6)}"/>` +
      cats +
      wires +
      `<rect class="isle" x="${I.x0}" y="${I.y0}" width="${I.x1 - I.x0}" height="${I.y1 - I.y0}"/>` +
      `<g id="loading-jet"><path d="${pts(TYPES.outline(DECK.era.wing.plan, true))}"/></g></svg>` +
      '<div class="run"><i></i></div>' +
      '<div class="foot"><span id="loading-text"></span><span id="loading-part"></span></div>' +
      '<div class="says" id="loading-says"></div></div>';
  }
  function say() {
    const s = document.getElementById('loading-says');
    s.classList.remove('in');
    setTimeout(() => {
      s.textContent = SAYS[n++ % SAYS.length];
      s.classList.add('in');
    }, 350);
  }
  function put(part) {
    el.style.setProperty('--part', part);
    /* up the starboard side of the deck to the first catapult */
    document.getElementById('loading-jet').style.transform = `translate(${lerp(14, cat.x, part)}px, ${cat.y}px)`;
  }
  return {
    show(era) {
      if (!el || of !== (era || 'now')) build(era);
      if (!el.hidden && timer) return;
      clearTimeout(done);
      n = Math.floor(performance.now()) % SAYS.length;
      el.className = '';
      el.hidden = false;
      put(0);
      document.getElementById('loading-text').textContent = 'Coming aboard';
      document.getElementById('loading-part').textContent = '';
      say();
      timer = setInterval(say, 4200);
    },
    step(k, of, what) {
      if (!el || el.hidden) return;
      put(k / of);
      document.getElementById('loading-text').textContent = what[0].toUpperCase() + what.slice(1);
      document.getElementById('loading-part').textContent = Math.round((100 * k) / of) + '%';
    },
    /* the last of it: `now` — gone at once */
    hide(now) {
      if (!el || el.hidden) return;
      clearInterval(timer);
      timer = 0;
      if (now) return (el.hidden = true);
      put(1);
      document.getElementById('loading-text').textContent = 'Launch';
      el.className = 'go';
      done = setTimeout(() => (el.hidden = true), 1300);
    },
    get on() {
      return !!el && !el.hidden && timer !== 0;
    },
  };
})();

/* ---- the shift behind the main menu: the handler plays it, and it is cut like a film — a launch, a landing, the
   crews at work, the ship from afar; between two shots the screen is dark for a moment and the clock runs on to the
   next thing worth seeing ---- */
const REEL = (() => {
  const DARK = 0.55,
    SKIES = [
      { night: false, squalls: [] },
      { night: true, squalls: [] },
      { night: false, squalls: [] },
      { night: true, squalls: [{ from: -200, to: 1e5 }] },
      { night: false, squalls: [{ from: -200, to: 1e5 }] },
      { night: false, squalls: [{ from: -400, to: 1e5 }], snow: true, north: true },
      { night: true, squalls: [], north: true },
    ];
  let S = null,
    owed = 0,
    ticks = 0,
    phase = 'seek',
    left = 0,
    shot = null,
    turn = 0,
    cuts = 0,
    seekTo = 0;
  const pick = a => a[Math.floor(Math.random() * a.length)];
  function deal() {
    S = SIM.create(SCENARIO.day(1 + Math.floor(Math.random() * 500), 3, 0, SAVE.at));
    S.wx = { sea: 0, ...SKIES[cuts++ % SKIES.length] };
    /* (whoever sails with the player's ship) */
    const H = SAVE.ship();
    if (H && !H.sunk) S.fleet.n = H.escorts || 0;
    owed = ticks = 0;
    /* the first launch is about to go */
    while (S.t < 52) tick();
  }
  function tick() {
    if (ticks++ % 5 === 0) HANDLER.play(S);
    SIM.tick(S);
  }
  /* what there is to be seen now: a shot { kind, id, for, x, z, az, el, d, by, follow } or null */
  function event() {
    for (const a of S.ac) {
      if (a.state === 'hookup' && a.until - S.t < 4 && DECK.cats[a.at]) {
        const c = DECK.cats[a.at],
          /* (the island stands to starboard of the waist: from there one looks from port) */
          v = pick(
            c.waist
              ? [
                  [-155, 9, 62],
                  [-100, 12, 70],
                ]
              : [
                  [-152, 11, 66],
                  [158, 9, 62],
                  [-28, 7, 78],
                ]
          );
        return {
          kind: 'launch',
          n: c.n,
          id: a.id,
          for: 17,
          x: c.x + 6,
          z: c.y,
          az: v[0],
          el: v[1],
          d: v[2],
          by: 9,
          follow: 0.62,
        };
      }
      if (a.state === 'final' && a.eta - S.t < 9 && a.eta - S.t > 5) {
        const v = pick([
          [-160, 8, 105],
          [-62, 9, 90],
          [-20, 10, 120],
        ]);
        return {
          kind: 'landing',
          id: a.id,
          for: 17,
          x: DECK.LA.wires[3] + 9,
          z: DECK.LA.y(DECK.LA.wires[3] + 9),
          az: v[0],
          el: v[1],
          d: v[2],
          by: 8,
          follow: 0.12,
        };
      }
    }
    return null;
  }
  function calm() {
    for (const k of ['arm', 'fuel'])
      for (const m of S.crew[k] || []) {
        if (m.ac === null || S.t < m.t1 + 3) continue;
        const a = S.ac[m.ac];
        if (SIM.onDeck(a) && !a.move && turn % 2)
          return {
            kind: 'crew',
            id: a.id,
            for: 11,
            x: a.x,
            z: a.y,
            az: a.y > 0 ? -115 : 100,
            el: 13,
            d: 36,
            by: 22,
            follow: 0,
          };
      }
    const v = pick([
      [-128, 14, 400],
      [-60, 11, 330],
      [-150, 24, 360],
      [115, 9, 380],
    ]);
    return { kind: 'ship', id: null, for: 12, x: DECK.BOW / 2, z: 0, az: v[0], el: v[1], d: v[2], by: 14, follow: 0 };
  }
  /* the ship's own cameras: what this one is called, and what the deck does just now */
  const NAMES = { launch: 'CATAPULT', landing: 'RAMP', crew: 'FLIGHT DECK', ship: 'PLANE GUARD' };
  let told = 0;
  function tell() {
    const put = (id, text) => {
        const el = document.getElementById(id);
        if (el.textContent !== text) el.textContent = text;
      },
      a = shot.id === null ? null : S.ac[shot.id],
      n = f => S.ac.filter(f).length,
      ev = S.events.find(e => S.t < e.close),
      wod = S.ship ? Math.round(SIM.wod(S).head) : 0;
    put('cam-name', NAMES[shot.kind] + (shot.n ? ' ' + shot.n : '') + (a ? ' · ' + a.modex : ''));
    put('cam-time', clockText(S.t));
    put(
      'cam-says',
      [
        `ON DECK ${n(x => SIM.onDeck(x))}`,
        `HANGAR ${n(x => x.state === 'hangar')}`,
        `AIRBORNE ${n(x => x.state === 'airborne' || x.state === 'inbound' || x.state === 'final')}`,
        `WIND ${wod} KT`,
        ev ? (S.t < ev.open ? `LAUNCH ${ev.n} IN ${clockText(ev.open - S.t)}` : `LAUNCH ${ev.n} OPEN`) : 'LANDINGS',
      ].join('   ·   ')
    );
  }
  /* The studio: the ship at the quay, with some of its wing on deck (the user, 2026-12-29: found it strange that it left port to be
     painted). `studio(what, H)`: a type (one aircraft that stands by itself, looked at from near by) or 'ship' for the page where they are
     painted, 'port' for the others, or null for the film again; H — the ship it is of */
  let still = null,
    around = 0;
  /* how far the picture is moved aside for the menu's panel, a share of its width; none before the title has made way */
  const ASIDE = 0.19;
  let free = ASIDE,
    aside = ASIDE;
  /* what the port shows of a ship: when it changes, the scene is laid anew */
  const moor = H => (H ? H.era + H.escorts + ':' + H.wing.map(w => w.type).join() : '');
  /* some of the wing on deck, wings folded, along the edge and in the pack; the rest is below. `but`: the one that is painted, on K1:
     nobody stands round it, or they would hide it */
  function parked(H, but) {
    const wing = ((H && H.wing) || []).filter(w => w !== but).slice(0, 40),
      /* (one of each kind first, so that whatever there is is seen) */
      seen = new Set(),
      first = wing.filter(w => !seen.has(w.type) && seen.add(w.type)),
      rest = wing.filter(w => !first.includes(w));
    const free = DECK.use(H && H.era).port.laid.filter(
        p =>
          DECK.nodes[p] &&
          (!but || Math.hypot(DECK.nodes[p].x - DECK.nodes.K1.x, DECK.nodes[p].y - DECK.nodes.K1.y) > 48)
      ),
      put = [];
    for (const w of first.concat(rest)) {
      if (put.length > 11) break;
      /* (one with wide wings does not go everywhere) */
      const foot = at => TYPES.foot(w.type, DECK.nodes[at].x, DECK.nodes[at].y, DECK.nodes[at].h, 0, 0),
        at = free.find(p => !put.some(q => GEOM.touch(q.foot, foot(p))));
      if (!at) continue;
      free.splice(free.indexOf(at), 1);
      put.push({ w, at, foot: foot(at) });
    }
    return put.map(({ w, at }) => ({
      modex: w.modex,
      type: w.type,
      at,
      event: 0,
      stars: CAMPAIGN.stars(w.sorties),
    }));
  }
  function studio(what, H, fancy) {
    if (!what) {
      if (still) phase = 'seek';
      still = null;
      return;
    }
    /* (of a squadron: its lead where its special livery is looked at, else the one of the others that has flown most) */
    const T = TYPES[what],
      no = T && H ? HOME.leads(H, H.wing)[what] : 0,
      all =
        T && H ? H.wing.filter(w => w.type === what).sort((a, b) => b.sorties - a.sorties || a.modex - b.modex) : [],
      top = all.find(w => (fancy ? w.modex === no : w.modex !== no)),
      who = what + (T ? (top ? top.modex : fancy) : '');
    if (still && still.who === who && still.S.era === SAVE.at && still.of === moor(H)) return;
    const s = SIM.create({
      era: SAVE.at,
      seed: 1,
      open: true,
      events: [{ open: Infinity, close: Infinity, end: Infinity, back: null, hold: true }],
      aircraft: T
        ? [
            {
              /* (nobody but the lead: another number, so that it is not taken for it) */
              modex: top ? top.modex : (no && !fancy ? 1 : 0) + HOME.number([], what),
              stars: top ? CAMPAIGN.stars(top.sorties) : 0,
              type: what,
              at: 'K1',
            },
            ...parked(H, top || {}),
          ]
        : parked(H),
      limit: 1e9,
    });
    s.wx = { night: false, sea: 0, squalls: [] };
    /* (one that stands for the squadron, not for its lead) */
    s.bare = !!T && !fancy;
    s.fleet.n = 0;
    if (T) s.ac[0].spread = 1;
    still = {
      what,
      who,
      S: s,
      d: what === 'e2d' ? 46 : 34,
      el: 13,
      of: moor(H),
      n: (H && H.escorts) || 0,
    };
    around = T ? 128 : 0;
    document.getElementById('cam-name').textContent = T ? T.name : 'IN PORT';
    /* (nothing is launched here) */
    for (const id of ['cam-says', 'cam-time']) document.getElementById(id).textContent = '';
    told = 0;
    dark(false);
  }
  /* a telephone: into the middle of what the panel leaves free (its edge is aslant) */
  function beside() {
    const r = document.querySelector('#menu > .deck').getBoundingClientRect();
    return clamp((r.right - r.height * 0.084) / innerWidth / 2, 0, 0.45);
  }
  function pose(dt, three, draw) {
    around += dt * (still.what === 'ship' ? 5 : 11);
    /* (by the clock of the scene, so that the sea goes by) */
    owed += Math.min(dt, 0.1);
    while (owed >= SIM.DT) {
      still.S.t += SIM.DT;
      owed -= SIM.DT;
    }
    DECK.of(still.S);
    if (three && still.what === 'port') {
      /* from over the harbor, along the pier and back: the quay and the hills behind it */
      const u = Math.sin(around * 0.0045);
      DECK3D.cam(-74 + 24 * u, 8.6 - 1.2 * u, 455 - 75 * u, 160 + 40 * u, 0);
    } else if (three && still.what === 'ship') {
      /* … nearer, and from the bow round to the stern: the side toward the water */
      const u = Math.sin(around * 0.012);
      DECK3D.cam(-74 + 52 * u, 13, TOUCH.phone ? 520 : 400, DECK.BOW / 2, 0);
    } else if (three) {
      const a = still.S.ac[0];
      DECK3D.cam(around, still.el, still.d, a.x, a.y);
    }
    draw(still.S, {
      part: owed / SIM.DT,
      bare: true,
      aside: TOUCH.phone ? beside() : still.what === 'port' ? 0.25 : 0.29,
      /* (a telephone has the quay, and nobody at the pier: 2 MB each) */
      port: TOUCH.phone ? 0.5 : Math.max(0.5, still.n),
      group: [],
      foul: [],
      sel: null,
      hover: null,
    });
  }
  const dark = on => document.getElementById('menu-dark').classList.toggle('on', on);

  return {
    /* (js/main.js: what stands on a deck that goes down) */
    parked,
    /* begin with another day, on a shot of the ship */
    begin() {
      deal();
      turn = 0;
      shot = calm();
      left = shot.for;
      phase = 'play';
      dark(false);
    },
    studio,
    /* the whole picture is free (the title stands over it), or the menu comes in on the left: then it moves over by itself */
    clear(on, slowly) {
      free = on ? 0 : ASIDE;
      if (on && !slowly) aside = 0;
    },
    stop() {
      still = null;
      S = null;
      dark(false);
    },
    get S() {
      return S;
    },
    get shot() {
      return shot;
    },
    /* `dt` s of it; draw(S, V) shows it. three: the 3D deck is there, and has a camera to be moved */
    frame(dt, three, draw) {
      if (still) return pose(dt, three, draw);
      if (!S) this.begin();
      if (phase === 'seek') {
        const t0 = performance.now();
        /* (a few ms a frame: what plays unseen may not hold the page up) */
        while (performance.now() - t0 < 8) {
          const next = turn % 2 || S.t > seekTo ? calm() : event();
          if (next) {
            shot = next;
            left = shot.for;
            told = 0;
            phase = 'play';
            turn++;
            dark(false);
            break;
          }
          if (S.over || S.t > 2300) {
            deal();
            seekTo = S.t + 500;
          }
          tick();
        }
        if (phase === 'seek') return;
      }
      owed += Math.min(dt, 0.1);
      while (owed >= SIM.DT) {
        tick();
        owed -= SIM.DT;
      }
      left -= dt;
      if ((told -= dt) <= 0) {
        told = 0.25;
        tell();
      }
      if (left < DARK) dark(true);
      if (left <= 0) {
        phase = 'seek';
        seekTo = S.t + 500;
      }
      if (three) {
        const f = 1 - clamp(left / shot.for, 0, 1),
          at = shot.id === null ? null : DECK3D.at(shot.id);
        shot.fx = shot.fx || 0;
        shot.fz = shot.fz || 0;
        if (at && shot.follow) {
          const k = 1 - Math.exp(-2.6 * dt);
          shot.fx += ((at.x - shot.x) * shot.follow - shot.fx) * k;
          shot.fz += ((at.z - shot.z) * shot.follow - shot.fz) * k;
        }
        DECK3D.cam(shot.az + shot.by * f, shot.el, shot.d * (1 - 0.06 * f), shot.x + shot.fx, shot.z + shot.fz);
      }
      aside = free + (aside - free) * Math.exp(-5 * dt);
      if (Math.abs(aside - free) < 1e-4) aside = free;
      draw(S, { part: owed / SIM.DT, bare: true, aside, group: [], foul: [], sel: null, hover: null });
    },
  };
})();

/* ---- the menus ---- */
const MENU = (() => {
  const $ = id => document.getElementById(id);
  let api = null,
    page = null,
    from = [],
    leaf = 0,
    /* the difficulty of a new deployment */
    level = 1,
    /* what is being painted: 'ship', or a type */
    part = 'ship',
    /* … and of a squadron: its own colors, or the special livery */
    fancy = false,
    /* a livery that is not open yet, asked about */
    peek = '',
    /* a new ship while it is being made: { era, name, number, perma }; `own`: its name was written by the player */
    draft = null,
    /* the statistics: of which kind of ship ('': all) */
    whose = '',
    /* the page that is seen */
    drawn = '',
    /* the title before the menu: 'gate' while it waits for a touch, 'come' while it makes way, else '' */
    title = '',
    coming = 0,
    going = 0;
  /* small drawings: an aircraft from above (its nose to the right), and what the sky does */
  let plan = '';
  const jet = () => {
    if (!plan) {
      const o = TYPES.outline('fa18e', true);
      for (let i = 0; i < o.length; i += 2) plan += (i ? 'L' : 'M') + o[i].toFixed(1) + ' ' + o[i + 1].toFixed(1);
    }
    return `<svg class="jet" viewBox="-11 -8 20 16"><path d="${plan}Z"/></svg>`;
  };
  const ray = [0, 45, 90, 135, 180, 225, 270, 315]
      .map(a => `<path d="M0 -6.4V-8.6" transform="rotate(${a})"/>`)
      .join(''),
    cloud = '<path d="M-5.5 2.5a3 3 0 0 1 .4-6 4.2 4.2 0 0 1 8-.4 3.3 3.3 0 0 1 2.4 6.4z"/>',
    icon = (d, cls) => `<svg class="icon ${cls || ''}" viewBox="-10 -10 20 20">${d}</svg>`,
    ICON = {
      day: icon('<circle r="3.8"/>' + ray),
      night: icon('<path d="M3.5 5.6A6.6 6.6 0 1 1 1.6 -6.6 5.4 5.4 0 0 0 3.5 5.6z"/>'),
      clear: icon('<circle r="3.8"/>' + ray),
      /* two arrows round: others in their place */
      renew: icon(
        '<path d="M-6.6 -1.4A6.8 6.8 0 0 1 5.6 -3.9M6.6 1.4A6.8 6.8 0 0 1 -5.6 3.9M6.3 -8V-3.6H1.9M-6.3 8V3.6H-1.9"/>',
        'renew'
      ),
      rain: icon(cloud + '<path d="M-3.4 5l-1.2 3M.4 5l-1.2 3M4.2 5L3 8"/>'),
      snow: icon(cloud + '<path d="M-3.6 5v3M-5 6.5h2.8M.2 5.6v3M-1.2 7.1h2.8M4 5v3M2.6 6.5h2.8"/>'),
      dealt: icon(
        '<rect x="-5.6" y="-5.6" width="11.2" height="11.2" rx="2.4"/><circle cx="-2.4" cy="-2.4" r=".7"/><circle cx="2.4" cy="2.4" r=".7"/><circle r=".7"/>'
      ),
    };
  /* (each stands on a track of its own: the aircraft before it is its catapult's) */
  const item = (act, text, note, cls) =>
    `<button class="item ${cls || ''}" data-do="${act}">${jet()}<b>${text}</b>${note ? `<span>${note}</span>` : ''}</button>`;
  /* how loud something is: a slider that is heard as it is let go */
  const loud = v => (v ? Math.round(v * 100) + '%' : 'Off'),
    slider = (name, key, v) =>
      `<div class="pick slide"><label for="loud-${key}">${name}</label><div><input type="range" id="loud-${key}" data-loud="${key}" ` +
      `min="0" max="100" step="5" value="${Math.round(v * 100)}" style="--v: ${Math.round(v * 100)}%" />` +
      `<output for="loud-${key}">${loud(v)}</output></div></div>`;
  /* a row of choices, one of them taken: [[value, word], …] */
  const row = (name, key, now, all, note) =>
    `<div class="pick by-${key}"><label>${name}</label><div>${all
      .map(([v, w]) => `<button data-${key}="${v}" class="${String(v) === String(now) ? 'on' : ''}">${w}</button>`)
      .join('')}</div>${note ? `<em>${note}</em>` : ''}</div>`;
  const back = '<button class="back" data-do="back">Back <kbd>Esc</kbd></button>';

  const LEAVES = LESSONS.all;
  const lessons = () => {
    const n = COACH.passed().length;
    return n ? `${n} of ${SCHOOL.LIST.length} complete` : '';
  };

  /* the player's ships, one of them in hand; a new one is made from here, too */
  const ships = () => VOYAGE.ships(api.tour.kinds(), SAVE.at);

  /* how many of the achievements are done */
  const deeds = () => {
    const H = api.tour.ship(),
      n = H ? Object.keys(HOME.DEEDS).filter(k => H.deeds[k]).length : 0;
    return n ? `${n} of ${Object.keys(HOME.DEEDS).length}` : '';
  };

  /* which one this is: an app that was kept may be an older one */
  const version = () => (document.querySelector('script[src*="menu.js"]').src.match(/v=(\d+)/) || [])[1] || '';

  const PAGES = {
    main() {
      const k = api.kept();
      return (
        (k
          ? item(
              'continue',
              'Continue',
              `${clockText(k.t)}${k.sky === 'sandbox' ? '' : ' · ' + (k.launched ? k.launched + ' launched' : k.points + ' points')}${k.sky ? ' · ' + k.sky : ''}`,
              'first'
            )
          : '') +
        item('tour', 'Deployment', api.tour.says(), k ? '' : 'first') +
        item('new', 'Single shift', SAVE.daily().days[api.today()] ? '' : 'new daily shift') +
        item('school', 'Lessons', lessons()) +
        item('deeds', 'Achievements', deeds()) +
        item('stats', 'Statistics') +
        item('rules', 'How to play') +
        item('settings', 'Settings')
      );
    },
    deeds: () => VOYAGE.deeds(api.tour.home()) + back,
    stats: () =>
      STATS.page(SAVE.stats(), whose, era =>
        HOME.career(
          SAVE.ships().map(id => HOME.mend(SAVE.ship(undefined, id))),
          era
        )
      ) + back,
    /* the game is opened for the first time: the first lesson is offered, once */
    hello: () =>
      '<h2>Welcome</h2><p class="hello">You run the flight deck of an aircraft carrier. Move the aircraft, launch them on time and bring them home. The first lesson takes about five minutes.</p>' +
      item('hello', 'Start the first lesson', '', 'first') +
      item('home', 'Main menu'),
    pause: () =>
      '<h2>Paused</h2>' +
      item('resume', 'Resume', '', 'first') +
      /* (in a deployment what has happened has happened) */
      (api.G.C
        ? ''
        : item('restart', api.G.school ? 'Restart lesson' : api.G.box ? 'Restart sandbox' : 'Restart shift')) +
      item('rules', 'How to play') +
      item('settings', 'Settings') +
      (api.G.school || api.G.box ? '' : item('end', 'End shift')) +
      item('leave', 'Main menu', api.G.school ? '' : 'progress will be saved'),
    commission() {
      const T = api.tour,
        all = T.kinds(),
        now = all.find(q => q.era === SAVE.at);
      /* (a second ship is of another kind: that one is offered first) */
      if (!draft) {
        const free = now.H && !now.H.sunk && all.find(q => !q.H);
        draft = { ...T.after(free ? free.era : SAVE.at), perma: false };
      }
      const of = all.find(q => q.era === draft.era),
        /* (a ship on a deployment is not given up) */
        busy = !!(of.H && of.far);
      return (
        ships() +
        VOYAGE.commission(all, draft, now.H && now.H.sunk ? T.news : null) +
        row(
          'Permadeath',
          'perma',
          draft.perma,
          [
            [false, 'Off'],
            [true, 'On'],
          ],
          draft.perma
            ? 'At 0% condition the ship sinks for good. This cannot be changed later'
            : 'At 0% condition the ship is repaired for most of its funds'
        ) +
        `<button id="card-go" class="go" data-do="launch"${busy ? ' disabled' : ''}>Commission the ship` +
        jet() +
        '</button>' +
        back +
        VOYAGE.fleet(T.ship() || T.others()[0])
      );
    },
    port: () =>
      ships() +
      VOYAGE.port(api.tour.home(), api.tour.news) +
      '<button id="card-go" class="go" data-do="orders">Choose an operation' +
      jet() +
      '</button><div class="foot">' +
      back +
      (api.tour.home().perma
        ? ''
        : `<button class="back" data-do="harden">${VOYAGE.skull()}Turn on permadeath</button>`) +
      '</div>',
    harden: () =>
      `<h2 class="harden">${VOYAGE.skull()}Turn on permadeath?</h2>` +
      '<p>At 0% condition the ship sinks for good, with its aircraft, funds and upgrades. Command no longer repairs the ship for free. This cannot be turned off again.</p>' +
      item('hardened', 'Turn it on', '', '') +
      item('back', 'Leave it off', '', 'first'),
    looks: () => VOYAGE.looks(api.tour.home(), part, fancy, peek) + back,
    offer() {
      return (
        '<h2>New deployment</h2>' +
        VOYAGE.ship(api.tour.home()) +
        row(
          'Difficulty',
          'level',
          level,
          [
            [0, 'Easy'],
            [1, 'Normal'],
            [2, 'Hard'],
            [3, 'Hardest'],
          ],
          ['4 short shifts', '5 to 8 shifts', '7 to 12 longer shifts', '8 to 16 shifts, up to 8 launches each'][level]
        ) +
        VOYAGE.offer(api.tour.offers(level)) +
        `<button class="back again" data-do="reroll">${ICON.renew}Request new orders</button> ` +
        back
      );
    },
    brief() {
      const C = api.G.C,
        t = api.tour.left();
      return (
        ships() +
        VOYAGE.brief(C, api.G.S, t) +
        `<button id="card-go" class="go" data-do="sail">${t === null ? 'Take the deck' : 'Continue'}${jet()}</button>` +
        '<button class="back" data-do="abandon">Abandon deployment</button> ' +
        back
      );
    },
    crews: () => VOYAGE.crews(api.G.C || api.tour.home()) + back,
    abandon: () =>
      '<h2>Abandon the deployment?</h2><p>The ship returns to port. Damage and losses stay, including those from a shift you left.</p>' +
      item('scuttle', 'Abandon', '', '') +
      item('back', 'Continue deployment', '', 'first'),
    over: () =>
      VOYAGE.over(api.G.C) +
      '<button id="card-go" class="go" data-do="finish">' +
      (api.G.C.perma && api.G.C.cause === 'hull' ? 'New ship' : 'Into port') +
      jet() +
      '</button>',
    new() {
      const G = api.G,
        S = G.S,
        day = !!S.ship,
        wx = S.wx,
        sky = !day
          ? ''
          : (wx && wx.night ? 'night' : 'day') +
            (wx && wx.squalls.length
              ? wx.squalls[0].from <= 0
                ? `, ${wx.snow ? 'snow' : 'rain'}`
                : `, ${wx.snow ? 'snow' : 'rain'} from ${clockText(wx.squalls[0].from)}`
              : '');
      const go = `<button id="card-go" class="go" data-do="go">Take the deck${jet()}</button>`,
        modes = `<div class="pick by-mode"><div>${[
          ['shift', 'Custom'],
          ['daily', 'Daily'],
          ['surge', 'Surge'],
          ['box', 'Sandbox'],
        ]
          .map(
            ([v, w]) =>
              `<button data-mode="${v}" class="${v === (G.daily ? 'daily' : G.surge ? 'surge' : G.box ? 'box' : 'shift') ? 'on' : ''}">${w}</button>`
          )
          .join('')}</div></div>`;
      if (G.box) {
        const W = DECK.ship(G.era).port.wing,
          have = G.wing[G.era] || SANDBOX.wing(G.era),
          n = Object.values(have).reduce((a, b) => a + b, 0);
        return (
          '<h2>New shift</h2>' +
          modes +
          '<p class="aim">No plan, no points, no end. Turn into the wind, put an aircraft on a catapult, and it launches. Press a button to start an incident or a mission.</p>' +
          row(
            'Ship',
            'era',
            G.era,
            DECK.list.map(id => [id, DECK.ship(id).name])
          ) +
          row('Time', 'sky', G.sky, [
            ['day', ICON.day + 'Day'],
            ['night', ICON.night + 'Night'],
          ]) +
          row('Weather', 'rain', G.rain, [
            ['clear', ICON.clear + 'Clear'],
            ['rain', ICON.rain + 'Rain'],
            ['snow', ICON.snow + 'Snow'],
          ]) +
          `<div class="pick by-wing"><label>Aircraft<small>${n} of ${SANDBOX.most(G.era)}</small></label><ul>` +
          Object.keys(W)
            .map(
              t =>
                `<li><span>${TYPES[t].name}</span><button data-less="${t}"${have[t] ? '' : ' disabled'}>−</button><b>${have[t] || 0}</b><button data-more="${t}"${n < SANDBOX.most(G.era) ? '' : ' disabled'}>+</button></li>`
            )
            .join('') +
          `</ul></div>${go}` +
          back
        );
      }
      if (G.surge) {
        const best = STATS.surge(SAVE.stats(), G.era);
        return (
          '<h2>New shift</h2>' +
          modes +
          `<div class="daily surge"><h3>Launch as many aircraft as you can</h3><ul><li>Launches come faster and faster</li>` +
          `<li>More and more goes wrong</li><li>It ends when three aircraft miss their launch or the ship is wrecked</li></ul>` +
          row(
            'Ship',
            'era',
            G.era,
            DECK.list.map(id => [id, DECK.ship(id).name])
          ) +
          (best ? `<p class="tries"><span>Your record <b>${best}</b></span></p>` : '') +
          `</div>${go}` +
          back
        );
      }
      if (G.daily)
        return (
          '<h2>New shift</h2>' +
          modes +
          FIRSTS.page('daily') +
          DAILY.page(SAVE.daily(), G.daily, { sky, min: Math.round(S.limit / 60) - 6, go }) +
          back
        );
      return (
        `<h2>New shift</h2>` +
        (day ? modes : '') +
        (day
          ? row(
              'Ship',
              'era',
              G.era,
              DECK.list.map(id => [id, DECK.ship(id).name])
            ) +
            row(
              'Launches',
              'events',
              G.events,
              [2, 3, 4].map(n => [n, n]),
              `about ${Math.round(S.limit / 60) - 6} minutes at 1×`
            ) +
            row('Incidents', 'hard', G.hard, [
              [0, 'None'],
              [1, 'A few'],
              [2, 'Many'],
              [3, 'All kinds'],
            ]) +
            row('Time', 'sky', G.sky, [
              ['dealt', ICON.dealt + 'Random'],
              ['day', ICON.day + 'Day'],
              ['night', ICON.night + 'Night'],
            ]) +
            row(
              'Weather',
              'rain',
              G.rain,
              [
                ['dealt', ICON.dealt + 'Random'],
                ['clear', ICON.clear + 'Clear'],
                ['rain', ICON.rain + 'Rain'],
                ['snow', ICON.snow + 'Snow'],
              ],
              sky
            ) +
            `<div class="pick"><label>Seed</label><div><button data-seed="-1">‹</button><output id="menu-seed">${G.seed}` +
            `</output><button data-seed="1">›</button><button data-seed="0">Any</button></div></div>`
          : `<p>${S.events.length < 2 ? 'First shift: one launch, then landings.' : 'A whole cycle: a launch, landings, another launch.'}</p>`) +
        go +
        back
      );
    },
    settings: () =>
      '<h2>Settings</h2>' +
      /* (only where the browser offers it) */
      (APP.can
        ? '<div class="pick by-app"><label>App</label><div><button data-do="install">Install</button></div><em>Opens full screen, works offline</em></div>'
        : '') +
      /* (only when there is one: the game has hung or met an error) */
      (SAVE.report()
        ? '<div class="pick by-app"><label>Problem report</label><div><button data-do="report">Save file</button></div><em>For when the game freezes or shows an error</em></div>'
        : '') +
      row('Graphics', 'quality', PREFS.now.quality, [
        ['low', 'Low'],
        ['medium', 'Medium'],
        ['high', 'High'],
      ]) +
      row('Frame limit', 'fps', PREFS.now.fps, [
        [30, '30'],
        [60, '60'],
        [120, '120'],
        [0, 'None'],
      ]) +
      row('Default view', 'view', PREFS.now.view, [
        ['3d', '3D'],
        ['board', '2D plan'],
      ]) +
      row('Text', 'text', PREFS.now.text, [
        [1, 'Normal'],
        [1.15, 'Large'],
        [1.3, 'Larger'],
      ]) +
      slider('Deck sounds', 'deck', PREFS.now.deck) +
      slider('Alarms, clicks', 'alarms', PREFS.now.alarms) +
      slider('Voices', 'voices', PREFS.now.voices) +
      slider('Music', 'music', PREFS.now.music) +
      row('Hints', 'hints', PREFS.now.hints, [
        [false, 'Off'],
        [true, 'On'],
      ]) +
      row(
        'Tips',
        'tips',
        PREFS.now.tips,
        [
          [false, 'Off'],
          [true, 'On'],
        ],
        'Explain new things once'
      ) +
      /* (only where there are fingers) */
      (TOUCH.able || TOUCH.used
        ? row(
            'Move orders',
            'taps',
            PREFS.now.taps,
            [
              [2, 'Two taps'],
              [1, 'One tap'],
            ],
            PREFS.now.taps === 2 ? 'The first tap shows the path, the second gives the order' : ''
          )
        : '') +
      row('Full screen', 'full', !!document.fullscreenElement, [
        [false, 'Off'],
        [true, 'On'],
      ]) +
      '<div class="pick by-app"><label>Progress</label><div><button data-do="backup">Save to file</button><button data-do="bring">Load</button></div><em>To keep it safe or move it to another device</em></div>' +
      /* (it plays shifts of its own: not over one that waits) */
      ((from[0] || page) === 'pause'
        ? ''
        : '<div class="pick by-app"><label>Speed test</label><div><button data-do="speed">Open</button></div></div>') +
      `<p class="version">Version ${version()}</p>` +
      back,
    /* how fast this device draws the game (js/speed.js) */
    speed: () => {
      const R = SPEED.last();
      return (
        SPEED.page(R) +
        `<div class="ask"><button class="go" data-do="measure">${R ? 'Run again' : 'Start'}</button>` +
        (R ? '<button data-do="copy">Copy the report</button>' : '') +
        '</div>' +
        back
      );
    },
    /* the lessons one plays: the first that is not done yet is offered */
    school: () => COACH.page() + back,
    rules() {
      const L = LEAVES[leaf];
      return (
        `<h2>${LESSONS.name(L)}</h2><div class="leaf">${L.draw()}${LESSONS.says(L)
          .map(t => `<p>${t}</p>`)
          .join('')}</div>` +
        `<div class="leaves"><button data-leaf="-1"${leaf ? '' : ' disabled'}>‹</button>` +
        LEAVES.map((r, i) => `<i class="${i === leaf ? 'on' : ''}"></i>`).join('') +
        `<button data-leaf="1"${leaf < LEAVES.length - 1 ? '' : ' disabled'}>›</button><button class="learn" data-do="school">Play the lessons</button></div>` +
        back
      );
    },
  };

  function draw() {
    const root = from[0] || page;
    $('menu').hidden = false;
    $('menu').className =
      (root === 'pause' ? 'pause' : 'main') +
      (['port', 'offer', 'brief', 'crews', 'over', 'commission', 'deeds', 'stats'].includes(page)
        ? ' wide'
        : page === 'looks'
          ? ' wide paint'
          : '') +
      (page === 'main' || page === 'pause' ? '' : ' sub') +
      ' p-' +
      page +
      (title && ' ' + title);
    document.body.classList.toggle('menu', root !== 'pause');
    const html = PAGES[page](),
      first = page === 'new' && api.G.daily ? '' : FIRSTS.page(page);
    /* (a line under the title the first time a page is opened) */
    $('menu-body').innerHTML = first ? html.replace('</h2>', () => '</h2>' + first) : html;
    /* (another page begins at its top) */
    if (drawn !== page) $('menu').querySelector('.side').scrollTop = 0;
    drawn = page;
    LESSONS.start($('menu-body'));
    room();
    /* the pages of a ship in port have the port behind them (a telephone's cover it: it is not read there) */
    const home = ['port', 'commission', 'harden'].includes(page) || (['offer', 'crews'].includes(page) && !api.G.C);
    REEL.studio(page === 'looks' ? part : home && !TOUCH.phone ? 'port' : null, api.tour.home(), fancy);
    sign();
  }
  /* what the camera says stands beside the slanted panel, or not at all */
  function room() {
    const cam = $('menu-cam');
    cam.classList.remove('no-room');
    cam.classList.toggle('no-room', cam.offsetWidth < 200);
  }
  /* the ship's own name and number on the menu's deck */
  function sign() {
    const H = api.tour.home();
    $('menu').querySelector('.hull').textContent = H.number;
    $('menu').querySelector('.head p b').textContent = H.name;
  }
  function open(name) {
    if (page && page !== name) from.push(page);
    page = name;
    draw();
    first();
  }
  /* The title: the game opens with its name over the ship, and the first touch or key brings the menu in. A browser lets nothing
     be heard before that, so the music begins with it (the user, 2027-01-02) */
  const COME = 1250;
  /* `back`: nobody has touched the menu for a while, and it goes the way it came (the user, 2027-01-02) */
  function gate(back) {
    settle();
    title = 'gate';
    REEL.clear(true, back);
    $('menu').classList.toggle('back', !!back);
    $('gate').innerHTML =
      `<span><em>${TOUCH.able || TOUCH.used ? 'Tap anywhere' : 'Click or press any key'}</em><i>${jet()}</i></span>`;
    if (back) $('menu').classList.add('gate');
    else draw();
    middle();
    if (back) coming = setTimeout(() => $('menu').classList.remove('back'), COME);
    $('gate').focus({ preventScroll: true });
  }
  /* where the name stands then: it is the menu's own, moved and made larger, so that it ends exactly in its place */
  function middle() {
    const head = $('menu').querySelector('.head'),
      mark = head.querySelector('.mark'),
      under = head.querySelector('p');
    /* (measured where it belongs; from there it goes, where it is to be seen going) */
    head.style.transition = under.style.transition = 'none';
    head.style.transform = under.style.transform = 'none';
    const r = head.getBoundingClientRect(),
      z = r.width / head.offsetWidth || 1,
      k = clamp((innerWidth * 0.5) / r.width, 1, 2.6);
    head.style.transition = under.style.transition = '';
    head.style.transform = `translate(${(innerWidth / 2 - r.left - r.width / 2) / z}px, ${(innerHeight * 0.4 - r.top - r.height / 2) / z}px) scale(${k})`;
    under.style.transform = `translateX(${(mark.offsetWidth - under.offsetWidth) / 2}px)`;
  }
  function enter() {
    if (title !== 'gate') return;
    title = 'come';
    clearTimeout(coming);
    api.touch();
    REEL.clear(false);
    $('menu').classList.remove('back');
    $('menu').classList.replace('gate', 'come');
    /* (a page that has no title of its own: it goes where it stands) */
    if (!TOUCH.phone || page === 'main')
      for (const e of $('menu').querySelectorAll('.head, .head p')) e.style.transform = '';
    first();
    coming = setTimeout(() => (settle(), api.entered()), COME);
  }
  function settle() {
    clearTimeout(coming);
    title = '';
    REEL.clear(false);
    $('menu').classList.remove('gate', 'come', 'back');
    for (const e of $('menu').querySelectorAll('.head, .head p')) e.style.transform = '';
  }
  function first() {
    const b = $('menu-body').querySelector('.first, .go');
    if (b) b.focus({ preventScroll: true });
  }
  function close() {
    settle();
    REEL.studio(null);
    page = null;
    from = [];
    $('menu').hidden = true;
    document.body.classList.remove('menu');
  }
  function goBack() {
    if (from.length) {
      page = from.pop();
      draw();
    } else if (page === 'pause') api.resume();
    else if (page !== 'main' && !api.direct) {
      page = 'main';
      draw();
    }
  }
  const DO = {
    /* (dealt anew: what stands on deck may be a shift that was left) */
    new: () => (
      api.tour.leave(),
      api.G.daily ? api.mode('daily') : api.G.surge ? api.mode('surge') : api.G.box ? api.mode('box') : api.deal({}),
      open('new')
    ),
    /* a deployment there is goes on; else one is chosen */
    tour: () =>
      api.tour.open()
        ? open(api.G.C.state === 'won' || api.G.C.state === 'lost' ? 'over' : 'brief')
        : api.tour.ashore()
          ? DO.commission()
          : open('port'),
    commission: () => ((draft = null), page === 'commission' ? draw() : open('commission')),
    install: () => APP.install(),
    report: () => api.report(),
    backup: () => api.backup(),
    bring: () => api.bring(),
    speed: () => open('speed'),
    measure: () => void api.measure(),
    copy: () =>
      navigator.clipboard
        .writeText(SPEED.text(SPEED.last()))
        .then(() => UI.flash('Report copied'))
        .catch(() => UI.flash('The browser does not allow copying')),
    harden: () => open('harden'),
    hardened: () => (api.tour.port('harden'), goBack()),
    launch: () => {
      api.tour.commission(draft);
      from = ['main'];
      page = 'port';
      part = 'ship';
      draw();
    },
    orders: () => open('offer'),
    looks: () => (open('looks'), api.model()),
    deeds: () => open('deeds'),
    stats: () => open('stats'),
    reroll: () => (api.tour.reroll(), draw()),
    sail: () => api.tour.go(),
    abandon: () => open('abandon'),
    crews: () => open('crews'),
    /* over, or given up: into port */
    scuttle: () => DO.finish(),
    finish: () => {
      api.tour.end();
      from = ['main'];
      draft = null;
      page = api.tour.ashore() ? 'commission' : 'port';
      draw();
    },
    rules: () => ((leaf = 0), open('rules')),
    school: () => open('school'),
    hello: () => api.lesson(0),
    enter,
    home: goBack,
    settings: () => open('settings'),
    back: goBack,
    go: () => api.go(),
    continue: () => api.resumeKept(),
    resume: () => api.resume(),
    restart: () => api.restart(),
    end: () => api.end(),
    leave: () => api.leave(),
  };
  function click(e) {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    const d = b.dataset;
    if (d.do) {
      /* (what is chosen goes off its catapult first) */
      if (api.direct || title || !b.querySelector('.jet')) return DO[d.do]();
      if (going) return;
      b.classList.add('shot');
      going = setTimeout(() => {
        going = 0;
        b.classList.remove('shot');
        DO[d.do]();
      }, 330);
      return;
    }
    if (d.lesson !== undefined) return api.lesson(Number(d.lesson));
    /* another of the player's ships: its deployment, its port, or a new one in its place */
    if (d.ship) {
      if (d.ship === SAVE.at && page !== 'commission') return;
      api.tour.board(d.ship);
      from = ['main'];
      page = 'main';
      part = 'ship';
      return DO.tour();
    }
    if (d.mode) api.mode(d.mode);
    else if (d.less || d.more) {
      const t = d.less || d.more,
        have = { ...(api.G.wing[api.G.era] || SANDBOX.wing(api.G.era)) };
      have[t] = Math.max(0, (have[t] || 0) + (d.more ? 1 : -1));
      api.G.wing[api.G.era] = have;
      api.deal({});
    } else if (d.stat !== undefined) whose = d.stat;
    else if (d.op !== undefined) {
      api.tour.begin(level, Number(d.op));
      from = ['main'];
      page = 'brief';
    } else if (d.level) level = Number(d.level);
    else if (d.era && page === 'commission')
      draft = { ...api.tour.after(d.era), ...(draft.own && { name: draft.name, own: true }), perma: draft.perma };
    else if (d.era) api.deal({ era: d.era });
    else if (d.perma) draft.perma = d.perma === 'true';
    else if (d.learn) api.tour.learn(d.learn);
    else if (d.assign) api.tour.assign(d.assign);
    else if (d.port) api.tour.port(d.port, d.id);
    else if (d.peek) peek = d.peek;
    else if (d.part) {
      part = d.part;
      peek = '';
    } else if (d.fancy) fancy = d.fancy === 'true';
    else if (d.lead) api.tour.lead(part, Number(d.lead));
    else if (d.all) api.tour.all(part, d.all === 'true');
    else if (d.dye) {
      peek = '';
      api.tour.dye(part === 'ship' ? '' : part, d.dye, d.color);
    } else if (d.leaf) leaf = clamp(leaf + Number(d.leaf), 0, LEAVES.length - 1);
    else if (d.events) api.deal({ events: Number(d.events) });
    else if (d.hard) api.deal({ hard: Number(d.hard) });
    else if (d.sky) api.deal({ sky: d.sky });
    else if (d.rain) api.deal({ rain: d.rain });
    else if (d.seed) {
      const n = Number(d.seed);
      api.deal({ seed: n ? Math.max(1, api.G.seed + n) : 1 + Math.floor(Math.random() * 9999) });
    } else if (d.full) {
      /* (it answers a little later, and the page is drawn again then) */
      api.full(d.full === 'true');
      return;
    } else
      for (const k in PREFS.MAY)
        if (d[k] !== undefined) {
          PREFS.set(
            k,
            PREFS.MAY[k].find(v => String(v) === d[k])
          );
          api.apply(k);
        }
    draw();
  }
  /* a key while a menu is open: taken by it, or not */
  function key(e) {
    if (title === 'gate') {
      /* (not what belongs to the browser or only goes with another key) */
      if (e.ctrlKey || e.altKey || e.metaKey || /^(F\d+|Shift|CapsLock|Dead|Unidentified)$/.test(e.key)) return;
      e.preventDefault();
      return $('gate').click();
    }
    /* (the key that is still held down chooses nothing) */
    if (title && e.repeat) return e.preventDefault();
    /* (a slider is moved by the keys to the left and right, and left by the others) */
    const slides = e.target.type === 'range';
    if (slides && /^Arrow(Left|Right)$/.test(e.code)) return;
    /* (a name is being written) */
    if (e.target.tagName === 'INPUT' && !slides) {
      if (e.code === 'Enter' || e.code === 'Escape') e.target.blur();
      return;
    }
    if (e.code === 'Escape') goBack();
    else if (e.code === 'Enter' && document.activeElement.tagName !== 'BUTTON') {
      const b = $('menu-body').querySelector('.first, .go');
      if (b) b.click();
    } else if (page === 'rules' && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) {
      leaf = clamp(leaf + (e.code === 'ArrowRight' ? 1 : -1), 0, LEAVES.length - 1);
      draw();
    } else if (/^Arrow/.test(e.code)) {
      const all = [...$('menu-body').querySelectorAll('button:not(:disabled), input[type="range"]')],
        i = all.indexOf(document.activeElement),
        n = i + (e.code === 'ArrowDown' || e.code === 'ArrowRight' ? 1 : -1);
      if (all.length) all[(n + all.length) % all.length].focus();
    } else return;
    e.preventDefault();
  }

  return {
    init(a) {
      api = a;
      $('menu').addEventListener('click', click);
      window.addEventListener('resize', () => page && (room(), title === 'gate' && middle()));
      /* a slider: what goes on is louder or quieter while it is moved, and a sound says how loud it is when it is let go */
      $('menu').addEventListener('input', e => {
        const k = e.target.dataset.loud;
        if (!k) return;
        PREFS.set(k, Number(e.target.value) / 100);
        e.target.style.setProperty('--v', e.target.value + '%');
        e.target.nextElementSibling.value = loud(PREFS.now[k]);
      });
      $('menu').addEventListener('change', e => {
        if (e.target.dataset.loud) {
          const k = e.target.dataset.loud;
          return k === 'voices' ? VOICE.test() : SOUND.test(k);
        }
        const w = e.target.dataset.write;
        if (!w) return;
        if (page === 'commission') {
          draft[w] = HOME.fit(w, e.target.value, draft[w]);
          if (w === 'name') draft.own = true;
        } else api.tour.write(part === 'ship' ? '' : part, w, e.target.value);
        draw();
      });
    },
    open,
    close,
    draw,
    /* the browser would install the game now, or no longer: Settings has a line for it */
    told: () => page === 'settings' && draw(),
    key,
    gate,
    /* the title is still there, or on its way */
    get title() {
      return title;
    },
    get page() {
      return page;
    },
    /* the main menu, or a page reached from it: the shift behind it is the reel's */
    get main() {
      return page !== null && (from[0] || page) !== 'pause';
    },
  };
})();
