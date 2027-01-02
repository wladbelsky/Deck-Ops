'use strict';
/* The game as it runs in the page: the clock that drives SIM, what is chosen and pointed at, the keys and the clicks.
   It opens with the main menu (js/menu.js); under ?noloop with its page of a new shift.
   ?seed=N picks the day, ?events=2…4 its length, ?hard=0…3 how much goes wrong (?night: a night shift whatever
   the day has dealt); ?shift=cycle is stage 2's shift and ?shift=first the short one of
   stage 1; ?noloop leaves the clock to the tests (window.__t); ?view=3d opens the deck in 3D (key V; ?gl=webgl2
   draws it with WebGL 2); ?ship=60 begins with a single shift on the ship of the 1960s. */
const GAME = (() => {
  const query = new URLSearchParams(location.search),
    NOLOOP = query.has('noloop'),
    KIND = ['first', 'cycle'].includes(query.get('shift')) ? query.get('shift') : 'day',
    SPEEDS = [1, 2, 4, 8];
  /* the day of the daily shift: the player's own calendar's (?day=N for the tests) */
  const today = () => {
    const d = new Date();
    return Number(query.get('day')) || DAILY.day(d.getFullYear(), d.getMonth() + 1, d.getDate());
  };
  const G = {
    S: null,
    /* the day whose daily shift this is (js/daily.js), or null; what was chosen for a shift of the player's own meanwhile */
    daily: null,
    own: null,
    /* a shift with no end (js/surge.js) */
    surge: false,
    /* a sandbox (js/sandbox.js), and the aircraft that were chosen for it: { [kind of ship]: { type: how many } } */
    box: false,
    wing: {},
    /* what of the shift that is over was better than ever (js/stats.js) */
    records: [],
    /* the deployment this shift belongs to (js/campaign.js); null: a single shift */
    C: null,
    seed: 1,
    /* the ship a single shift is played on (js/deck.js): the one the player has in hand, unless another is chosen */
    era: DECK.eras[query.get('ship')] ? query.get('ship') : SAVE.at,
    /* launches in a day */
    events: Math.max(2, Math.min(4, Number(query.get('events')) || 2)),
    /* how much goes wrong: 0 nothing … 3 everything */
    hard: query.has('hard') ? clamp(Number(query.get('hard')) | 0, 0, 3) : 1,
    /* the time of the day and the weather: as the day deals them, or as the player wants them */
    sky: query.has('night') ? 'night' : 'dealt',
    rain: query.has('snow') ? 'snow' : query.has('rain') ? 'rain' : 'dealt',
    speed: 1,
    paused: true,
    /* the id of the chosen aircraft (of several: the last one); all that are chosen, in the order they were; what
       is under the pointer: { ac } | { place } */
    sel: null,
    group: [],
    hover: null,
    /* the launch the list shows: 0 — the one the deck works for */
    tab: 0,
    /* what stands before the deck: 'menu' (js/menu.js), 'pause' — the same over a shift that waits —, 'end', null */
    card: 'menu',
    /* goes up with every order: what was worked out for the board is stale */
    rev: 0,
    /* what the handler would do now is shown (hints); what it made of this very day, once it has been worked
       out: { S, done }. (It does not play for the player: "this is not a wallpaper" — the user, 2026-12-27) */
    hint: false,
    par: null,
    /* the deck is asked for in 3D (key V): js/deck3d.js draws it once its files are read, the board until then */
    three: false,
    /* how much of the rules' next step has gone by, 0 … 1: the 3D deck draws what moves that far on its way */
    part: 1,
    /* the deck is cut away in 3D: the hangar is looked into */
    below: false,
    /* fingers: the next orders are queued; a tap adds an aircraft to those selected; the place a first tap has shown */
    queue: false,
    many: false,
    aim: null,
    /* a telephone: the panel that is slid out */
    drawer: '',
    /* the lesson that is played (js/coach.js), or null */
    school: null,
  };
  const V = {
    sel: null,
    group: [],
    hover: null,
    reach: null,
    preview: null,
    next: null,
    foul: [],
    /* who is on the landing area, but will be off it in time (js/sim.js) */
    leaving: null,
    landing: false,
    hints: null,
    /* s: for what blinks; for what moves by itself, and stops with the game */
    clock: 0,
    run: 0,
    part: 1,
    below: false,
    /* what a lesson points at: { ac, place } */
    mark: null,
  };
  let key = '',
    canvas,
    canvas3,
    crunches = 0,
    alarms = 0,
    hits = 0;

  function deal(seed, era) {
    /* (a deployment deals its own) */
    if (G.C) return CAMPAIGN.shift(G.C);
    if (G.surge) return SCENARIO.surge(seed, era || G.era);
    if (G.box)
      return SCENARIO.sandbox(seed, era || G.era, {
        wing: G.wing[era || G.era],
        night: G.sky === 'night',
        rain: G.rain === 'rain' || G.rain === 'snow' ? G.rain : '',
      });
    let sc = SCENARIO[KIND](seed, G.events, G.hard, era || G.era);
    /* (?missions=0: the plain launches of the first stages) */
    if (KIND === 'day' && query.get('missions') !== '0') sc = SCENARIO.tasks(sc);
    if (!sc.wind || (G.sky === 'dealt' && G.rain === 'dealt' && !query.has('north'))) return sc;
    sc.wx = { night: false, sea: 0, squalls: [], ...sc.wx };
    if (G.sky !== 'dealt') sc.wx.night = G.sky === 'night';
    if (G.rain === 'clear') sc.wx.squalls = [];
    if (G.rain === 'rain' || G.rain === 'snow') sc.wx.squalls = [{ from: -100, to: sc.limit || 3600 }];
    if (G.rain !== 'dealt') sc.wx.snow = sc.wx.north = G.rain === 'snow';
    if (query.has('north')) sc.wx.north = true;
    return sc;
  }
  /* a shift that is over is counted (js/stats.js); C: the deployment it belongs to */
  function count(S, C) {
    if (G.school || S.box) return;
    const T = SAVE.stats();
    C = C || G.C;
    G.records = STATS.add(T, S, {
      mode: C ? 'tour' : G.daily ? 'daily' : S.surge ? 'surge' : 'shift',
      hard: C ? C.hard : G.hard,
    });
    SAVE.stats(T);
    if (S.surge) TOUR.taught();
    if (C || !G.daily || !(S.score.onTime + S.score.late + S.score.traps)) return;
    const D = SAVE.daily(),
      r = DAILY.put(D, G.daily, S.score);
    SAVE.daily(D);
    /* (what the handler makes of it is worked out once a day) */
    G.par =
      r.par === null
        ? { S: SIM.create(deal(G.seed, S.era)), done: false }
        : { S: { score: { points: r.par } }, done: true };
    TOUR.taught();
  }
  /* 'daily': today's; else the player's own choices again */
  function mode(what) {
    const mine = ({ events, hard, sky, rain, era, seed }) => ({ events, hard, sky, rain, era, seed });
    if (what === 'shift') alone();
    else {
      if (!G.own) G.own = mine(G);
      G.daily = null;
      G.surge = what === 'surge';
      G.box = what === 'box';
      if (G.box) Object.assign(G, { sky: 'day', rain: 'clear' });
      else if (G.surge) G.seed = Number(query.get('seed')) || 1 + Math.floor(Math.random() * 9999);
      else {
        const q = DAILY.of(today());
        Object.assign(G, mine(q), { daily: q.n });
      }
    }
    shift(G.seed);
  }
  const alone = () => {
    Object.assign(G, G.own);
    G.daily = G.own = null;
    G.surge = G.box = false;
  };
  function shift(seed) {
    if (G.C && G.own) alone();
    G.school = null;
    G.seed = seed;
    G.S = SIM.create(deal(seed));
    G.par = null;
    G.records = [];
    /* (did the player give an order: only then is the handler's score something to compare with) */
    G.played = false;
    alarms = hits = 0;
    G.paused = true;
    G.why = null;
    G.skip = false;
    G.sel = G.hover = null;
    G.group = [];
    G.tab = 0;
    G.hint = PREFS.now.hints;
    crunches = 0;
    G.rev++;
  }

  /* a lesson: a deck of its own, nothing of it is kept, and the shift or the deployment that was left stays as it is */
  function lesson(i) {
    G.C = null;
    shift(G.seed);
    G.S = SIM.create(SCHOOL.LIST[i].deal());
    G.hint = false;
    see((query.get('view') || PREFS.now.view) === '3d');
    G.school = COACH.begin(i, G);
    closeCard();
  }
  const COACHED = {
    retry: () => {
      COACH.retry(G);
      crunches = G.S.score.crunches;
      alarms = G.S.alarm;
    },
    again: () => lesson(G.school.i),
    next: () => lesson(G.school.i + 1),
    leave: () => {
      openMenu('main');
      MENU.open('school');
    },
  };

  /* what the board needs beyond the state: worked out twice a second of the game, and when something is chosen */
  function view() {
    const S = G.S,
      place = G.hover && G.hover.place,
      k = [G.sel, place, Math.floor(S.t * 2), G.rev, G.hint].join('|');
    V.sel = G.sel;
    V.group = G.group;
    V.hover = G.hover;
    V.clock = performance.now() / 1000;
    V.part = G.part;
    V.below = G.below;
    if (k === key) return V;
    key = k;
    V.reach = G.sel === null ? null : SIM.reach(S, G.sel);
    V.preview = G.sel !== null && place ? SIM.preview(S, G.sel, place) : null;
    V.next = SIM.next(S);
    V.foul = SIM.foul(S);
    V.leaving = SIM.leaving(S);
    V.landing = !!V.next && V.next.eta - S.t < 90;
    V.hints = G.hint && !S.over ? HANDLER.hints(S) : null;
    return V;
  }

  /* The game has stopped by itself, and that very moment somebody presses pause: they meant to stop it, not to go on (the alarm
     went away unread). (Under ?noloop tests press at once) */
  let stopped = -1e9;
  const pause = () => {
    if (!NOLOOP && G.paused && G.why && performance.now() - stopped < 700) return;
    G.paused = !G.paused;
  };
  /* why the game has stopped by itself: the last n bad news, as large as they matter. They stay until the game goes on or
     the player does something on the deck */
  function stop(n) {
    const S = G.S,
      who = text => {
        /* (the helicopters of the 1960s have two digits, and so has a time) */
        const no = (text.replace(/\d+:\d\d/g, '').match(/\b\d{2,3}\b/g) || []).map(Number),
          a = /^Helicopter cannot land/.test(text)
            ? S.ac.find(a => SIM.guided(S, a))
            : S.ac.find(a => no.includes(a.modex) && !['airborne', 'diverted', 'lost'].includes(a.state));
        return a ? { id: a.id, no: a.modex } : null;
      };
    G.paused = true;
    G.skip = false;
    stopped = performance.now();
    G.why = S.log
      .filter(l => l.tone === 'bad')
      .slice(-n)
      .map(l => {
        const i = l.text.indexOf(':'),
          rest = l.text.slice(i + 1).trim();
        return {
          head: i < 0 ? 'INCIDENT' : l.text.slice(0, i),
          text: rest[0].toUpperCase() + rest.slice(1),
          ac: who(l.text),
        };
      });
  }
  /* What goes wrong without stopping the clock — a wave-off, a launch that was missed — is said over the deck as well: on a
     telephone the radio is put away, and only the score told of it. There its button counts what has not been read */
  let heard = null;
  function news(S) {
    const last = S.log[S.log.length - 1];
    if (heard === null || heard.S !== S) heard = { S, last };
    if (G.drawer === 'radio' || !TOUCH.phone) G.unread = 0;
    if (heard.last === last) return;
    const fresh = S.log.slice(S.log.lastIndexOf(heard.last) + 1).filter(l => l.tone === 'bad');
    heard.last = last;
    if (!fresh.length || G.why || G.card || G.skip) return;
    if (TOUCH.phone && G.drawer !== 'radio') G.unread = (G.unread || 0) + fresh.length;
    UI.flash(fresh[fresh.length - 1].text);
  }
  function render() {
    V.mark = COACH.update(G);
    if ((!NOLOOP || query.has('firsts')) && !SPEED.on) FIRSTS.update(G);
    const S = G.S;
    if (!G.paused || G.card) G.why = null;
    const gone = id => ['airborne', 'diverted', 'lost', 'stroke'].includes(S.ac[id].state) && !SIM.guided(S, S.ac[id]);
    if (G.group.some(gone)) G.group = G.group.filter(id => !gone(id));
    if (G.sel !== null && gone(G.sel)) G.sel = G.group.length ? G.group[G.group.length - 1] : null;
    /* a collision stops the clock: look at what has happened */
    if (S.score.crunches > crunches && G.school) crunches = S.score.crunches;
    else if (S.score.crunches > crunches) {
      crunches = S.score.crunches;
      stop(1);
      G.why[0].head = 'COLLISION ON DECK';
    }
    /* so does what cannot wait: a fire, a man overboard, an alert, emergency fuel */
    /* (in a sandbox the player has asked for it) */
    if (S.alarm > alarms && (G.school || S.box)) alarms = S.alarm;
    else if (S.alarm > alarms) {
      const n = S.alarm - alarms;
      alarms = S.alarm;
      /* (an urgent flight is what the list shows now) */
      const ev = S.events[S.events.length - 1];
      if (ev.alert && !ev.hold && S.t - ev.open < 1) G.tab = ev.n;
      stop(Math.min(3, n));
    }
    /* (a hit does not: it is to be seen) */
    if (S.score.hits > hits) {
      hits = S.score.hits;
      UI.flash('Ship hit');
    }
    if (S.over && !G.card) {
      G.card = 'end';
      count(S);
      /* the handler plays the same day, a little every frame: its score is what the player's is set against */
      if (G.C) {
        CAMPAIGN.close(G.C, S);
        SAVE.tour(G.C);
      }
      if (G.played && KIND === 'day' && !G.par && !G.C && !G.school && !S.surge && !S.box)
        G.par = { S: SIM.create(deal(G.seed, S.era)), done: false };
      if (!NOLOOP || G.C) SAVE.drop(!!G.C);
      UI.card('end', S, G);
    }
    const v = view();
    news(S);
    if (G.three && there()) DECK3D.draw(S, v);
    else BOARD.draw(S, v);
    below(S, v);
    MAP.show(S, G.map && !G.card, G.sel);
    UI.update(G, v);
    hand(v);
    dock(v);
    const all = document.getElementById('whole'),
      large = !G.three && BOARD.zoom > 1 && !G.card;
    if (all.hidden === large) all.hidden = !large;
  }
  function map() {
    G.map = !G.map && !!G.S.missions;
    if (G.map) G.why = null;
  }
  /* The hangar in 3D, where it is under the deck: one button says how many stand below and cuts the deck away
     to look at them (key G; one is chosen there by a click, then a place on deck or an elevator is clicked), the
     other sends what is chosen down — or says how what is chosen below comes up */
  function below(S, v) {
    const r = v.reach && v.reach.HANGAR,
      n = S.ac.filter(a => a.state === 'hangar').length,
      three = G.three && there() && !G.card,
      a = G.sel === null ? null : S.ac[G.sel],
      put = (id, text, cls, on) => {
        const b = document.getElementById(id);
        b.hidden = !on;
        UI.set(b, text);
        if (b.className !== cls) b.className = cls;
      },
      who = G.group.length > 1 ? 'them' : a ? a.modex : '';
    put('below', `${ICON('hangar')}Hangar ${n}/${S.bays}<kbd>G</kbd>`, G.below ? 'on' : '', three);
    if (a && a.state === 'hangar')
      put('strike', `${who}: ${TOUCH.used ? 'tap' : 'click'} an elevator or a spot on deck`, 'note', three);
    else if (r && r.ok) put('strike', `${who} to hangar`, 'ok', three);
    else put('strike', 'No path to the hangar', 'full', three && !!r);
  }
  /* the deck in 3D, or the board again. The 3D deck is made when it is first asked for (its files are some
     8 MB); until it is ready the board is drawn with the loading screen over it, and it stays the view if the
     3D deck cannot be made here */
  /* a button of the bar: a sign, and what it is for when it is pointed at or held */
  function sign(id, icon, tip) {
    const b = document.getElementById(id);
    b.innerHTML = ICON(icon);
    b.dataset.tip = tip;
    b.setAttribute('aria-label', tip.replace(/ \(.*/, ''));
  }
  function shown() {
    /* (behind the main menu it is the 3D deck whenever there is one, whatever the shift was looked at in) */
    const three = (G.three || MENU.main) && there();
    canvas3.hidden = !three;
    document.getElementById('tags').hidden = !three;
    canvas.hidden = three;
    /* (the button shows what a press leads to) */
    sign('view', G.three ? 'plan' : 'cube', G.three ? 'Plan (V)' : '3D view (V)');
    document.body.classList.toggle('three', three);
    if (!three) BOARD.fit();
  }
  /* are the models read of the ship that is to be seen: this shift's, behind the main menu today's (js/menu.js, `REEL`) */
  const there = () => DECK3D.has(MENU.main ? SAVE.at : G.S.era);
  /* is there a model of the ship this shift is on */
  const has3d = era => !!DECK.ship(era || G.S.era).three;
  /* so many are being read just now */
  let reading = 0;
  /* `era`: the ship to be read (none: the one the shift is played on) */
  let views = 0;
  function view3d(on, era) {
    views++;
    era = era || G.S.era;
    if (on && DECK3D.lost) {
      blind(true);
      return Promise.resolve(false);
    }
    if (on && !has3d(era)) {
      UI.flash('This ship has no 3D view yet');
      on = false;
    }
    G.three = !!on;
    G.hover = null;
    shown();
    if (!G.three) LOADING.hide(true);
    else if (!DECK3D.has(era)) LOADING.show(era);
    if (!MENU.main) render();
    if (!G.three) return Promise.resolve(false);
    const first = !DECK3D.ready;
    const opt = {
      era,
      webgl: query.get('gl') === 'webgl2',
      still: NOLOOP,
      progress: LOADING.step,
      tags: document.getElementById('tags'),
      lost: blind,
    };
    reading++;
    return DECK3D.start(canvas3, opt).then(
      () => {
        reading--;
        shown();
        if (!MENU.main) {
          render();
          LOADING.hide(NOLOOP);
        } else if (NOLOOP) LOADING.hide(true);
        if (first && G.three && !MENU.main)
          UI.flash(
            TOUCH.used || TOUCH.able
              ? 'One finger rotates, two fingers move and zoom'
              : 'Drag to rotate, right button to move, wheel to zoom'
          );
        return G.three;
      },
      e => {
        reading--;
        G.three = false;
        shown();
        LOADING.hide(true);
        UI.flash('3D is not available: ' + (e && e.message ? e.message : e));
        return false;
      }
    );
  }

  /* what the player has to know at once: `yes` (its words, what it does) beside a plain way out */
  let agreed = null;
  function notice(head, text, no, yes, go) {
    const el = document.getElementById('notice'),
      b = document.getElementById('notice-yes');
    el.querySelector('h2').textContent = head;
    el.querySelector('p').textContent = text;
    b.textContent = yes || '';
    b.hidden = !yes;
    document.getElementById('notice-no').textContent = no;
    agreed = go || null;
    el.hidden = false;
    G.paused = true;
    document.getElementById(yes ? 'notice-yes' : 'notice-no').focus();
  }
  function noticed(yes) {
    document.getElementById('notice').hidden = true;
    if (yes && agreed) agreed();
    agreed = null;
  }
  /* The graphics are gone (a telephone takes them from a page that was put away, or there was no memory left), and three.js
     cannot begin again on the same page. The game goes on in the plan; a page read anew has 3D again, and the shift. */
  function blind(asked) {
    const was = G.three || asked === true;
    if (LOSS.on) LOSS.skip();
    if (SPEED.on) SPEED.stop();
    G.three = false;
    LOADING.hide(true);
    shown();
    if (!MENU.main) render();
    /* (who plays in the plan has lost only the picture behind the menu) */
    if (!was) return;
    notice(
      'The 3D view has stopped',
      'The browser has taken back the graphics memory. Reload the game to get 3D back, or go on in the plan.' +
        (G.school ? ' The lesson will start over.' : MENU.main ? '' : ' Your shift is saved.'),
      'Use the plan',
      'Reload',
      anew
    );
  }
  const AGAIN = 'deckops.again';
  function anew() {
    G.three = true;
    PREFS.set('view', '3d');
    try {
      sessionStorage.setItem(AGAIN, !MENU.main && keep() ? (G.C ? 'tour' : 'shift') : '');
    } catch (e) {}
    location.reload();
  }
  /* the shift that was on as the page was read anew goes on */
  function goOn() {
    let was = '';
    try {
      was = sessionStorage.getItem(AGAIN);
      sessionStorage.removeItem(AGAIN);
    } catch (e) {}
    if (was === 'tour' ? !TOUR.open() || !SAVE.kept(true) : was !== 'shift' || !SAVE.kept()) return false;
    resumeKept(was === 'tour');
    return true;
  }
  /* what is kept of each ship is tried before the game begins with it: what cannot be read would stop it for good */
  function sift() {
    const bad = new Set();
    for (const id of DECK.list)
      for (const what of SAVE.sift(id, {
        ship(H) {
          H = HOME.mend(H, []);
          HOME.deeds(H);
          HOME.leads(H, H.wing);
        },
        tour(C) {
          C = CAMPAIGN.mend(C);
          CAMPAIGN.strength(C);
          if (C.state === 'running' || C.state === 'transit') SIM.create(CAMPAIGN.shift(C));
        },
      }))
        bad.add(what);
    return [...bad];
  }

  /* one step of the rules; twice a second the crews do what is left to them (S.help) */
  function tick() {
    SIM.tick(G.S);
    if (Math.round(G.S.t / SIM.DT) % 5 === 0) HANDLER.help(G.S, chosen());
  }
  function step(sec) {
    const n = Math.round(sec / SIM.DT);
    for (let i = 0; i < n && !G.S.over; i++) tick();
  }
  /* Nothing is left to launch or to land (`SIM.quiet`): the shift is played on as fast as it goes, until something comes up
     or it is over; where nothing can come up any more it ends at once. ms: of work at a time (all of it with no limit) */
  function skip(ms) {
    const S = G.S,
      t0 = performance.now();
    while (G.skip && (ms === undefined || performance.now() - t0 < ms)) {
      const now = SIM.quiet(S);
      if (now === 'end') SIM.end(S);
      if (now !== 'wait') {
        G.skip = false;
        break;
      }
      for (let i = 0; i < 10 && !S.over && S.alarm === alarms && S.score.crunches === crunches; i++) tick();
      if (S.over || S.alarm > alarms || S.score.crunches > crunches) G.skip = false;
    }
  }
  /* the handler's own day, for the end card: `ms` of work at a time (all of it with no limit) */
  function par(ms) {
    const p = G.par,
      t0 = performance.now();
    if (!p || p.done) return;
    while (!p.S.over && (ms === undefined || performance.now() - t0 < ms))
      for (let i = 0; i < 50 && !p.S.over; i++) {
        /* (it is asked twice a second) */
        if (Math.round(p.S.t / SIM.DT) % 5 === 0) HANDLER.play(p.S);
        SIM.tick(p.S);
      }
    if (!p.S.over) return;
    p.done = true;
    if (G.daily) {
      const D = SAVE.daily();
      DAILY.par(D, G.daily, p.S.score.points);
      SAVE.daily(D);
      TOUR.taught();
    }
    if (G.card === 'end') UI.card('end', G.S, G);
  }
  /* do what the handler would do now */
  function doHints() {
    if (G.S.over || G.school) return;
    HANDLER.play(G.S);
    G.played = true;
    G.rev++;
  }

  /* --- what the player does --- */
  const none = () => {
    G.sel = null;
    G.group = [];
    letGo();
  };
  const letGo = () => {
    if (G.aim) G.hover = null;
    G.aim = null;
    G.queue = G.many = false;
  };
  /* choose an aircraft; `add`: with those chosen already (again: no longer) */
  function choose(id, add) {
    const a = G.S.ac[id];
    if (!a || (a.state === 'airborne' && !SIM.guided(G.S, a)) || a.state === 'diverted' || a.state === 'lift') return;
    if (!add) {
      const again = G.sel === id && G.group.length < 2;
      G.group = again ? [] : [id];
      G.sel = again ? null : id;
      return;
    }
    const i = G.group.indexOf(id);
    if (i >= 0) G.group.splice(i, 1);
    else G.group.push(id);
    G.sel = G.group.length ? G.group[G.group.length - 1] : null;
  }
  /* Where each of several goes when one place is clicked: a catapult or the hangar takes them all, one after
     another; of any other kind of place they take the clicked one and the free ones of its kind nearest to it. */
  function share(ids, place) {
    DECK.of(G.S);
    const P = DECK.nodes[place];
    if (ids.length < 2 || !P || P.kind === 'cat') return ids.map(() => place);
    const near = DECK.places
      .filter(Q => Q.kind === P.kind && (Q === P || SIM.free(G.S, Q.id)))
      .sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y));
    return ids.map((_, i) => (near[i] ? near[i].id : null));
  }
  /* The last order can be taken back (Ctrl+Z; X with nothing selected; a button for fingers): while the clock stands still the deck is
     as it was before it; else the aircraft are told what they had been told before, or stop where they are */
  const UNDO = 20000;
  const undoable = () => {
    const u = G.undo;
    return !!u && u.S === G.S && !G.card && (u.t === G.S.t || performance.now() - u.at < UNDO);
  };
  function undo() {
    if (!undoable()) return UI.flash('No order to undo');
    const S = G.S,
      u = G.undo;
    G.undo = null;
    if (u.t === S.t) {
      const was = SAVE.unpack(u.was);
      for (const k of Object.keys(S)) delete S[k];
      Object.assign(S, was);
    } else
      for (const q of u.list) {
        const a = S.ac[q.id];
        if (SIM.guided(S, a)) {
          SIM.order(S, a.id, q.to);
          continue;
        }
        if (['airborne', 'diverted', 'lost', 'stroke', 'lift'].includes(a.state)) continue;
        if (u.then) {
          a.queue.pop();
          continue;
        }
        if (a.state === 'moving') SIM.hold(S, a.id);
        SIM.cancel(S, a.id);
        a.mine = true;
        if (q.to) SIM.order(S, a.id, q.to);
        for (const to of q.queue) SIM.order(S, a.id, to, { then: true });
      }
    const ids = u.list.map(q => q.id);
    G.group = ids.filter(id => SIM.onDeck(S.ac[id]) || S.ac[id].state === 'hangar');
    G.sel = G.group.length ? G.group[G.group.length - 1] : null;
    G.rev++;
    UI.flash(`Order undone: ${ids.map(id => S.ac[id].modex).join(', ')}`);
  }
  /* `then`: after what each is doing now */
  function send(place, then, each) {
    const S = G.S,
      ids = G.group.length ? G.group.slice() : [G.sel],
      to = each || share(ids, place),
      said = [],
      u = {
        S,
        t: S.t,
        at: performance.now(),
        was: SAVE.pack(S),
        then: !!then,
        place: place || to[0],
        list: ids.map(id => {
          const a = S.ac[id];
          return {
            id,
            to: a.helo
              ? S.helo.place
              : a.below
                ? 'HANGAR'
                : a.order
                  ? a.order.to
                  : a.after || (a.state === 'moving' ? a.move.to : ''),
            queue: a.queue.slice(),
          };
        }),
      };
    let done = false;
    ids.forEach((id, i) => {
      const a = S.ac[id];
      if (!to[i]) return said.push(`${a.modex}: no free spot`);
      const r = SIM.order(S, id, to[i], then ? { then: true } : undefined);
      G.played = true;
      /* (from now on it is the player's: the crews leave it alone) */
      if (r.ok) a.mine = done = true;
      if (!r.ok) said.push(`${a.modex}: ${r.why}`);
      else if (r.queued) said.push(`${a.modex}: queued, ${to[i] === 'HANGAR' ? 'hangar' : DECK.nodes[to[i]].name}`);
      else if (a.order && a.state === 'moving')
        /* under way and no way to the new place from here: it goes on, and the order waits where it stops */
        said.push(`${a.modex} goes to ${DECK.nodes[a.move.to].name} first: no path from here`);
      else if (a.order && a.state !== 'hangar')
        said.push(
          `${a.modex} waits: ` +
            (a.order.why === 'occupied'
              ? 'the spot is taken'
              : a.order.why === 'tractor'
                ? 'no free tug'
                : UI.blocked(S, a))
        );
    });
    if (done) G.undo = u;
    G.rev++;
    if (said.length) UI.flash(said.slice(0, 3).join(' · '));
    none();
  }
  /* a click on what the board or the 3D deck says is there: { ac } | { place } | null */
  function act(p, shift) {
    G.why = null;
    if (p && p.ac !== undefined) choose(p.ac, shift);
    else if (p && G.sel !== null) send(p.place, shift);
    else none();
  }
  /* The same with fingers. There is no hovering: the first tap on a place shows the way there, as the mouse does over it,
     the second sends (PREFS.taps: or the first). A finger that stays on an aircraft adds it, and so do the taps after it */
  function tap(p) {
    G.why = null;
    if (G.drawer) G.drawer = '';
    if (p && p.ac !== undefined) {
      G.hover = G.aim = null;
      choose(p.ac, G.many);
      if (G.sel === null) letGo();
    } else if (p && G.sel !== null) {
      if (PREFS.now.taps === 1 || G.aim === p.place) return sendAimed(p.place);
      G.hover = { place: p.place };
      G.aim = p.place;
    } else none();
  }
  function sendAimed(place) {
    const ids = G.group.length ? G.group.slice() : [G.sel],
      sel = G.sel,
      queue = G.queue;
    G.hover = null;
    send(place, queue);
    /* (one order after another is queued for the same aircraft) */
    if (queue) Object.assign(G, { group: ids, sel, queue });
  }
  function stay(p) {
    if (!p || p.ac === undefined) return tap(p);
    G.hover = G.aim = null;
    if (!G.group.includes(p.ac)) choose(p.ac, true);
    G.many = G.sel !== null;
  }
  /* What fingers have instead of Shift and the right button, while an aircraft is selected */
  function hand(v) {
    const b = document.getElementById('hand'),
      back = TOUCH.used && G.sel === null && undoable() && (G.paused || performance.now() - G.undo.at < 6000),
      on = back || (TOUCH.used && G.sel !== null && !G.card);
    if (b.hidden === on) b.hidden = !on;
    b.classList.toggle('back', back);
    if (!on) return;
    if (back) {
      const u = G.undo,
        n = u.list.length;
      return UI.set(
        b,
        `<b>${n > 1 ? n + ' aircraft' : G.S.ac[u.list[0].id].modex}</b><em>${u.place === 'HANGAR' ? 'Hangar' : DECK.nodes[u.place].name}</em>` +
          `<button data-hand="undo" title="Undo the last order">${ICON('undo')}<span>Undo</span></button>`
      );
    }
    const some = TOUCH.phone && G.group.length < 2 ? UI.strip(G.S, G.S.ac[G.sel]) : null,
      n = G.group.length,
      a = G.S.ac[G.sel],
      to = G.aim && (G.aim === 'HANGAR' ? 'Hangar' : DECK.nodes[G.aim].name),
      r = G.aim && v.reach && v.reach[G.aim],
      w = v.preview,
      /* (green: now, amber: it would wait or meet somebody, red: taken) */
      tone = !r || !(r.ok || r.wait) ? 'bad' : r.ok && !(w && (w.meet || w.noTug || w.round || !w.ok)) ? 'ok' : 'warn',
      html =
        `<b>${n > 1 ? n + ' aircraft' : a.modex}</b>${some ? some.says : ''}` +
        (to
          ? `<button data-hand="send" class="${tone}">${ICON('go')}<span>${G.queue ? 'Queue' : 'Send'}: ${to}</span></button>`
          : `<em>${G.many ? 'Tap aircraft to add them' : G.queue ? 'Tap a spot to queue it' : 'Tap a spot'}</em>`) +
        (some ? some.acts : '') +
        `<button data-hand="queue" title="Queue the next orders" class="${G.queue ? 'on' : ''}">${ICON('clock')}<span>Queue</span></button>` +
        `<button data-hand="many" title="Add more aircraft" class="${G.many ? 'on' : ''}">${ICON('jet')}<span>Add</span></button>` +
        `<button data-hand="none" title="Deselect">${ICON('cancel')}</button>`;
    UI.set(b, html);
  }
  /* A telephone has no room for the panels: a button for each at the left edge, which says the most of it, and slides it
     out (`G.drawer`) */
  function dock(v) {
    const D = document.getElementById('dock'),
      on = TOUCH.phone && !G.card,
      open = on && G.drawer ? G.drawer : '';
    if (D.hidden === on) D.hidden = !on;
    if (document.body.dataset.drawer !== open) document.body.dataset.drawer = open;
    if (!on) return;
    const S = G.S,
      ev = S.plan.box || (S.box && S.plan.hold) ? null : S.events[S.plan.n - 1],
      wait = ev && S.t < ev.open ? ev.open - S.t : 0,
      wod = S.ship ? SIM.wod(S) : null,
      b = (id, icon, text, tone, title) =>
        `<button data-drawer="${id}" title="${title}" class="${tone}${G.drawer === id ? ' on' : ''}">${ICON(icon)}<span>${text}</span></button>`,
      html =
        b('launch', 'up', ev ? UI.left(wait || Math.max(0, ev.close - S.t)) : '', wait ? '' : 'ok', 'Launches') +
        b(
          'land',
          'down',
          v.next ? UI.left(v.next.eta - S.t) : '',
          !v.landing ? '' : v.foul.length ? 'bad' : v.leaving ? 'warn' : '',
          'Landings'
        ) +
        b('crews', 'fix', `${SIM.tugsFree(S)}/${S.tugs}`, SIM.tugsFree(S) ? '' : 'warn', 'Crews, tugs and elevators') +
        (wod ? b('wind', 'wind', wod.ok ? 'OK' : 'No', wod.ok ? 'ok' : 'warn', 'Wind and landings') : '') +
        b('radio', 'radio', G.unread || '', G.unread ? 'bad' : '', 'Radio log') +
        b('hints', 'hint', '', G.hint ? 'on' : '', 'Hints');
    UI.set(D, html);
    document.getElementById('log-list').classList.toggle('all', open === 'radio');
    const pace = document.getElementById('pace');
    if (pace.textContent !== G.speed + '×') pace.textContent = G.speed + '×';
  }
  const HAND = {
    send: () => G.aim && sendAimed(G.aim),
    queue: () => (G.queue = !G.queue),
    many: () => (G.many = !G.many),
    none: () => none(),
    undo: () => undo(),
  };
  function setSpeed(v) {
    G.speed = v;
    G.paused = false;
  }
  /* all that are chosen */
  const chosen = () => (G.group.length ? G.group : G.sel === null ? [] : [G.sel]);
  function holdSel() {
    for (const id of chosen()) {
      const a = G.S.ac[id],
        held = SIM.hold(G.S, id);
      a.mine = true;
      if (held) UI.flash(`${a.modex} stopped`);
      else if (a.state === 'moving') UI.flash(`${a.modex} continues`);
      else if (a.order) UI.flash(`${a.modex} continues when the path is clear`);
    }
    G.rev++;
  }
  /* what is asked of the bridge and of the stack: said back in a line when it is refused */
  function ask(r, done) {
    G.rev++;
    if (!r.ok) UI.flash(r.why[0].toUpperCase() + r.why.slice(1));
    else if (done) UI.flash(done);
  }
  const steer = () => {
    const r = SIM.steer(G.S, !(G.S.ship && G.S.ship.fox));
    /* (the bridge's own initiative does not turn it back) */
    if (r.ok) G.S.ship.mine = true;
    ask(r);
  };
  /* the holding pattern, on and off */
  const delta = () => {
    const on = !G.S.marshal;
    ask(SIM.marshal(G.S, on), on ? 'Landings on hold' : 'Landings resumed');
  };
  const tank = () => {
    if (G.sel === null) return UI.flash('Select an aircraft waiting to land');
    ask(SIM.tank(G.S, G.sel));
  };
  /* on with the shift there is, or with another day */
  /* what can be asked of all that are chosen, by a key or by a button */
  const each = f => {
    for (const id of chosen()) f(G.S, id);
    G.rev++;
  };
  const ACTS = {
    hold: () => holdSel(),
    /* Everything it was told: one under way stops where it is (the button did nothing to be seen there: the user, 2026-12-29).
       (What the crews had ordered they do not order again) */
    cancel() {
      const had = chosen().filter(id => {
        const a = G.S.ac[id];
        return a.state === 'moving' || a.order || a.queue.length || a.after || a.below || a.call;
      });
      each((S, id) => {
        const a = S.ac[id];
        if (a.state === 'moving') SIM.hold(S, id);
        SIM.cancel(S, id);
        a.mine = true;
      });
      if (had.length)
        UI.flash(
          had.length > 1 ? `${had.length} aircraft: orders canceled` : `${G.S.ac[had[0]].modex}: order canceled`
        );
    },
    /* it is given back to them */
    crews: () => {
      each((S, id) => (S.ac[id].mine = false));
      none();
    },
    first() {
      each(SIM.prefer);
      const all = chosen().map(id => G.S.ac[id]);
      if (all.length)
        UI.flash(
          `${all.length > 1 ? all.length + ' aircraft' : all[0].modex}: ${all[0].first ? 'served first' : 'served in turn'}`
        );
    },
    spare() {
      const a = G.S.ac[G.sel],
        r = SIM.spare(G.S, G.sel);
      G.rev++;
      UI.flash(r.ok ? `${a.modex} is the spare aircraft now` : `${a.modex}: ${r.why}`);
    },
    below: () => send('HANGAR'),
    /* each to the catapult that suits it best (js/handler.js): the order given most often, without looking for one */
    cat(then) {
      const line = {},
        ids = G.group.length ? G.group : [G.sel],
        to = ids.map(id => (SIM.heli(G.S.ac[id]) ? null : HANDLER.catapult(G.S, id, line)));
      if (to.every(c => !c))
        return UI.flash(
          ids.every(id => SIM.heli(G.S.ac[id]))
            ? 'Helicopters take off from where they stand'
            : 'All catapults are out of order'
        );
      if (!to[0]) {
        /* (who cannot go stays as it is) */
        const all = ids.filter((id, i) => to[i]);
        Object.assign(G, { group: all, sel: all[all.length - 1] });
        return send('', then, to.filter(Boolean));
      }
      send('', then, to);
    },
    tank: () => tank(),
  };
  /* Where there are fingers the game is played on the whole screen (a telephone's browser takes a third of the height for
     itself), lying on its side. It is offered as the page opens and whenever it has been lost: a browser that was put
     away comes back without it (`#offer`; the user's wish). "Not now" holds until then, and a shift does not take it by
     itself; "Don't ask again" (`PREFS.ask`) until the player turns it on in Settings */
  let refused = false,
    /* the player has turned it off in Settings: that is no loss */
    meant = false;
  const small = () =>
    (TOUCH.able || TOUCH.used) &&
    !APP.on &&
    !document.fullscreenElement &&
    !!document.documentElement.requestFullscreen;
  const enter = () =>
    document.documentElement
      .requestFullscreen({ navigationUI: 'hide' })
      .then(() => PREFS.now.whole || PREFS.set('whole', true))
      .then(() => TOUCH.phone && screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape'))
      .catch(() => {});
  function whole() {
    if (!NOLOOP && !refused && PREFS.now.ask && small()) enter();
  }
  function offer() {
    const el = document.getElementById('offer');
    /* (the browser may say only later that it would install the game) */
    document.getElementById('offer-app').hidden = !APP.can;
    if (NOLOOP || document.hidden || MENU.title) return;
    const on = small() && PREFS.now.ask && !refused;
    if (el.hidden === !on) return;
    el.hidden = !on;
    /* (nothing goes on behind it) */
    if (on) G.paused = true;
  }
  /* the touch on the title: whoever has played in the full screen before is not asked */
  function touch() {
    if (PREFS.now.whole && PREFS.now.ask && small()) enter();
  }
  /* it was lost, or the page is seen again */
  function lost() {
    if (document.hidden) return;
    refused = meant;
    meant = false;
    offer();
  }
  const OFFER = {
    'offer-yes': enter,
    'offer-app': () => APP.install(),
    'offer-no': () => (refused = true),
    'offer-never': () => (PREFS.set('ask', false), PREFS.set('whole', false)),
  };
  function closeCard(seed) {
    if (seed !== undefined) shift(seed);
    const menu = MENU.main;
    whole();
    MENU.close();
    REEL.stop();
    G.card = null;
    UI.card(null);
    shown();
    /* (behind the menu the camera went its own ways) */
    if (menu && DECK3D.ready) DECK3D.home();
    render();
  }
  function openMenu(name) {
    G.card = name === 'pause' ? 'pause' : 'menu';
    G.below = false;
    /* (a lesson that is left for the main menu is over) */
    if (name !== 'pause') G.school = null;
    UI.card(null);
    MENU.open(name);
    if (name !== 'pause' && G.three) behold();
    shown();
    /* (behind the main menu nothing of the shift is drawn any more: what the menu does not cover has to go now) */
    render();
  }

  /* the ship in hand is seen behind the menu: in 3D it is read for that, and what the shifts are played in stays as it was */
  function behold() {
    if (NOLOOP || DECK3D.lost || DECK3D.has(SAVE.at)) return;
    const was = G.three,
      done = view3d(true, SAVE.at),
      n = views;
    done.then(() => {
      /* (unless the player has asked for a view while it was read: it went back to the plan by itself) */
      if (views === n) G.three = was;
      shown();
    });
  }

  /* ---- the shift that is kept (js/save.js): one, written every few seconds and whenever it is left ---- */
  let kept = 0;
  function keep() {
    const S = G.S;
    if (leaving || !S || S.over || S.t === 0 || KIND !== 'day' || G.school || SPEED.on || LOSS.on) return false;
    kept = performance.now();
    const { events, hard, sky, rain, seed, played, daily, own } = G;
    return SAVE.keep(S, {
      events,
      hard,
      sky,
      rain,
      seed,
      played,
      daily,
      own,
      tour: !!G.C,
      t: S.t,
      points: S.score.points,
      launched: S.surge ? SURGE.launched(S) : 0,
      three: G.three,
      says:
        G.box && !G.C
          ? 'sandbox'
          : G.surge && !G.C
            ? 'Surge'
            : daily && !G.C
              ? 'daily shift'
              : S.wx && S.wx.night
                ? 'night'
                : '',
    });
  }
  function resumeKept(tour) {
    const k = SAVE.kept(tour);
    if (!tour) G.C = null;
    let S = null;
    try {
      S = k && k.load();
    } catch (e) {
      console.warn('The saved shift cannot be loaded', e);
    }
    if (!S) {
      SAVE.drop(tour);
      return MENU.draw();
    }
    const { events, hard, sky, rain, seed, played } = k.about;
    Object.assign(G, { events, hard, sky, rain, era: S.era || 'now' });
    Object.assign(G, { daily: k.about.daily || null, own: k.about.own || null, surge: !!S.surge, box: !!S.box });
    shift(seed);
    G.S = S;
    /* (what was learned or switched since it was left) */
    if (G.C) {
      S.skill = { ...G.C.skill };
      S.help = { ...G.C.help };
    }
    G.played = played;
    crunches = S.score.crunches;
    alarms = S.alarm;
    see(k.about.three);
    closeCard();
  }
  /* ---- the black box (js/save.js): the deck before each press, forgotten when the game still runs after it ---- */
  let pressed = 0;
  const box = more => ({
    v: (document.querySelector('script[src*="main.js"]').src.match(/v=(\d+)/) || [])[1],
    t: G.S.t,
    ...{ sel: G.sel, group: G.group, aim: G.aim, hover: G.hover, hint: G.hint, speed: G.speed, three: G.three },
    ...{ school: G.school && G.school.i, seed: G.seed, size: [innerWidth, innerHeight], agent: navigator.userAgent },
    ...more,
  });
  function press(e) {
    if (NOLOOP || G.card || !G.S || SPEED.on) return;
    const on = e.target.closest('[data-id], button, canvas') || e.target;
    SAVE.box(box({ at: [e.clientX, e.clientY], on: on.id || on.outerHTML.slice(0, 120) }), G.S);
    pressed = performance.now();
  }
  function wasWell() {
    if (pressed) SAVE.box(null);
    pressed = 0;
  }
  /* a file the player can send */
  function report() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(SAVE.report())], { type: 'text/plain' }));
    a.download = 'deck-ops-report.txt';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }
  /* the player's progress as a file, and back again */
  function backup() {
    keep();
    const a = document.createElement('a'),
      all = SAVE.all();
    a.href = URL.createObjectURL(new Blob([JSON.stringify(all)], { type: 'application/json' }));
    a.download = `deck-ops-progress-${all.saved.slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }
  function bring() {
    const pick = document.createElement('input');
    pick.type = 'file';
    pick.accept = '.json,application/json';
    pick.addEventListener('change', async () => {
      let file = null;
      try {
        file = JSON.parse(await pick.files[0].text());
      } catch (e) {}
      const what = SAVE.look(file);
      if (!what)
        return notice(
          'This is not a Deck Ops save',
          'Choose a file that was saved with "Save to file" in Settings.',
          'OK'
        );
      notice(
        'Replace your progress?',
        `The file was saved on ${what.saved}${what.names.length ? `, ${what.names.length > 1 ? 'ships' : 'ship'} ${what.names.join(' and ')}` : ', no ship'}. Everything on this device now will be replaced.`,
        'Cancel',
        'Replace',
        () => {
          leaving = true;
          SAVE.restore(file);
          location.reload();
        }
      );
    });
    pick.click();
  }
  /* (the page is read anew: what is on it must not be written over what has just come) */
  let leaving = false;
  /* the speed test (js/speed.js): its shifts take the place of the one there is, which is put back afterwards */
  function measure() {
    if (SPEED.on) return null;
    const was = { ...G },
      had = [crunches, alarms, hits],
      size = (query.get('size') || '').match(/^(\d+)x(\d+)$/);
    if (size) DECK3D.fix([Number(size[1]), Number(size[2])]);
    return SPEED.run({
      version: box().v,
      load: era => view3d(true, era),
      put(S, q) {
        Object.assign(G, { S, C: null, school: null, card: null, paused: false, three: !q.plan, below: false });
        Object.assign(G, { sel: null, group: [], hover: null, hint: false, map: false, why: null, tab: 0 });
        G.rev++;
        [crunches, alarms, hits] = [S.score.crunches, S.alarm, S.score.hits];
        V.port = q.port ? 0.5 : 0;
        if (MENU.page) {
          MENU.close();
          REEL.stop();
          UI.card(null);
        }
        shown();
        if (q.cam) DECK3D.cam(...q.cam);
      },
      /* (as `draw` does it) */
      owed: 0,
      step(dt) {
        this.owed += dt;
        while (this.owed >= SIM.DT) {
          tick();
          this.owed -= SIM.DT;
        }
        G.part = this.owed / SIM.DT;
        G.paused = false;
        V.run += dt;
      },
      render,
      done() {
        DECK3D.fix(null);
        V.port = 0;
        Object.assign(G, was);
        [crunches, alarms, hits] = had;
        G.rev++;
        openMenu('main');
        MENU.open('settings');
        MENU.open('speed');
      },
    });
  }
  /* a ship that is lost for good goes down (js/loss.js) → a promise; at once where there is nothing to see it with */
  function founder(H) {
    const was = { ...G },
      S = SIM.create({
        era: H.era,
        seed: 1,
        open: true,
        events: [{ open: Infinity, close: Infinity, end: Infinity, back: null, hold: true }],
        aircraft: REEL.parked(H),
        limit: 1e9,
      });
    S.wx = { night: false, sea: 1, squalls: [] };
    S.fleet.n = H.escorts || 0;
    S.tugs = 0;
    for (const k in S.crew) S.crew[k] = [];
    if (!has3d(H.era)) return Promise.resolve(false);
    Object.assign(G, { S, card: 'film', three: true, paused: true, sel: null, group: [], hover: null, below: false });
    UI.card(null);
    MENU.close();
    REEL.stop();
    document.body.classList.add('menu');
    const back = () => {
      document.body.classList.remove('menu');
      Object.assign(G, was);
      G.rev++;
    };
    return view3d(true, H.era)
      .then(on => {
        if (!on) return false;
        shown();
        return LOSS.play({
          name: H.name,
          frame(t, dt) {
            S.t += dt;
            DECK3D.cam(...LOSS.eye(t));
            DECK3D.draw(S, { part: 1, bare: true, group: [], foul: [], sel: null, hover: null, lost: { t } });
            SOUND.film(t, LOSS.heard());
          },
        }).then(() => true);
      })
      .then(
        r => (back(), r),
        e => (console.warn(e), back(), false)
      );
  }
  /* ---- the deployment (js/campaign.js): what its pages in the menu ask for ---- */
  const TOUR = {
    seed: Number(query.get('seed')) || 1 + Math.floor(Math.random() * 99999),
    /* how far a ship's deployment is: '' — there is none */
    far: C =>
      !C
        ? ''
        : C.state === 'running'
          ? `shift ${C.at + 1} of ${C.shifts.length}`
          : C.state === 'transit'
            ? 'the way home'
            : 'deployment over',
    /* what the main menu says of the ship in hand (which one it is: once there are several) */
    says() {
      const C = CAMPAIGN.mend(SAVE.tour()),
        H = SAVE.ship();
      return [
        H && SAVE.ships().length > 1 ? H.name : C ? C.op.name.replace('Operation ', '') : '',
        TOUR.far(C) || (H && SAVE.ships().length > 1 ? (H.sunk ? 'lost' : 'in port') : ''),
      ]
        .filter(Boolean)
        .join(' · ');
    },
    /* the ship that sails: the one that is kept, or a new one */
    home: () => TOUR.ship() || HOME.create(SAVE.at),
    /* the player's other ships */
    others: () =>
      SAVE.ships()
        .filter(id => id !== SAVE.at)
        .map(id => SAVE.ship(undefined, id)),
    /* … or null; `ashore`: there is none, or it has sunk, and one has to be made */
    ship: () => HOME.mend(SAVE.ship(), TOUR.others()),
    ashore: () => (H => !H || H.sunk)(TOUR.ship()),
    /* every kind of ship there is: { era, H: the player's own or null, far: how far its deployment is } */
    kinds: () =>
      DECK.list.map(era => ({
        era,
        H: SAVE.ship(undefined, era),
        far: TOUR.far(SAVE.tour(undefined, era)),
      })),
    /* another of the player's ships is taken in hand */
    board(era) {
      G.C = null;
      TOUR.news = [];
      SAVE.board(era);
      G.era = era;
      if (G.own) G.own.era = era;
      REEL.stop();
      if (G.three || DECK3D.ready) behold();
    },
    /* a name for the next ship of a kind */
    after(era) {
      const all = SAVE.ships().map(id => SAVE.ship(undefined, id));
      return HOME.after(
        SAVE.ship(undefined, era),
        era,
        all.filter(H => H.era !== era)
      );
    },
    commission(draft) {
      TOUR.board(draft.era);
      TOUR.dress(HOME.commission(TOUR.ship(), draft, TOUR.others()));
      TOUR.taught();
    },
    /* the lessons that were done count for an achievement: of the ship there is, or of the next one */
    taught() {
      const H = TOUR.ship(),
        n = COACH.passed().length,
        { done, beat } = SAVE.daily(),
        surge = STATS.surge(SAVE.stats());
      if (!H || (H.lessons === n && H.surge === surge && H.daily && H.daily.done === done && H.daily.beat === beat))
        return;
      H.surge = surge;
      H.lessons = n;
      H.daily = { done, beat };
      const news = HOME.deeds(H);
      SAVE.ship(H);
      if (news.length && !G.school) UI.flash(`Achievement unlocked: ${news.join(', ')}`);
    },
    /* the 3D scene in the ship's colors; who leads each squadron is asked of the aircraft there are now */
    clothe(H) {
      const C = SAVE.tour(undefined, H.era),
        wing = C && C.state !== 'won' && C.state !== 'lost' ? C.wing : H.wing;
      return DECK3D.dress({ ...H, leads: HOME.leads(H, wing) });
    },
    lead(type, modex) {
      const H = TOUR.home();
      if (HOME.setLead(H, type, modex)) TOUR.dress(H);
    },
    all(type, on) {
      const H = TOUR.home();
      if (HOME.wearAll(H, type, on)) TOUR.dress(H);
    },
    /* the ship is painted and named: at once in the 3D scene, too */
    dye(type, part, id) {
      const H = TOUR.home();
      if (HOME.dye(H, type, part, id)) TOUR.dress(H);
    },
    write(type, what, text) {
      const H = TOUR.home();
      const f = { number: HOME.renumber, code: HOME.recode }[what];
      if (f ? f(H, text) : HOME.rename(H, type, text)) TOUR.dress(H);
    },
    dress(H) {
      SAVE.ship(H);
      TOUR.clothe(H);
    },
    /* what there is to say in port; what is bought there */
    news: [],
    port(what, id) {
      const H = TOUR.home();
      const done = HOME[what](H, id) ? HOME.deeds(H) : null;
      if (done) SAVE.ship(H);
      /* (the last upgrade is an achievement) */
      TOUR.news = (done || []).map(d => ({ tone: 'ok', text: `Achievement unlocked: ${d}` }));
    },
    offers: hard => (DECK.use(SAVE.at), OPERATION.offer(TOUR.seed, hard)),
    reroll: () => (TOUR.seed = 1 + Math.floor(Math.random() * 99999)),
    begin(hard, i) {
      G.C = CAMPAIGN.begin(TOUR.offers(hard)[i], TOUR.seed, hard, TOUR.home());
      SAVE.tour(G.C);
      SAVE.drop(true);
      TOUR.next();
    },
    /* the shift that comes next, as it is dealt */
    next() {
      if (G.C.state === 'running' || G.C.state === 'transit') shift(G.C.at + 1);
    },
    /* take up the one that is kept; false: there is none */
    open() {
      G.C = CAMPAIGN.mend(SAVE.tour());
      if (G.C) TOUR.next();
      return !!G.C;
    },
    /* s into the shift that was left, or null */
    left() {
      const k = SAVE.kept(true);
      return k ? k.about.t : null;
    },
    go() {
      if (SAVE.kept(true)) return resumeKept(true);
      see((query.get('view') || PREFS.now.view) === '3d');
      closeCard();
    },
    /* from the end card to the next briefing, or to the end of it */
    on() {
      TOUR.next();
      const C = G.C,
        go = () => openMenu(C.state === 'won' || C.state === 'lost' ? 'over' : 'brief');
      if (C.state === 'lost' && C.cause === 'hull' && C.perma && !NOLOOP)
        founder({ ...TOUR.home(), escorts: C.escorts }).then(go);
      else go();
    },
    learn(what) {
      if (G.C) return CAMPAIGN.learn(G.C, what) && TOUR.changed();
      const H = TOUR.home();
      if (CAMPAIGN.learn(H, what)) SAVE.ship(H);
    },
    assign(what) {
      if (G.C) return CAMPAIGN.assign(G.C.help, what) && TOUR.changed();
      const H = TOUR.home();
      if (CAMPAIGN.assign(H.help, what)) SAVE.ship(H);
    },
    /* (the shift that comes next is dealt with it; one that was left takes it over when it goes on) */
    changed() {
      SAVE.tour(G.C);
      TOUR.next();
    },
    leave: () => (G.C = null),
    /* over, or given up: what is left of it is the ship's */
    end() {
      const C = G.C || CAMPAIGN.mend(SAVE.tour()),
        k = SAVE.kept(true);
      if (C) {
        /* (a shift that was left in the middle: what has happened in it has happened) */
        if (k && C.state === 'running') {
          const S = k.load();
          CAMPAIGN.close(C, S);
          count(S, C);
        }
        const H = TOUR.home();
        TOUR.news = HOME.take(H, C);
        SAVE.ship(H);
      }
      G.C = null;
      SAVE.tour(null);
      SAVE.drop(true);
    },
  };
  /* the view a shift is played in; the 3D deck is read now if it was not yet */
  function see(three) {
    if (NOLOOP) return;
    three = three && has3d();
    G.three = !!three;
    if (three && !DECK3D.has(G.S.era)) view3d(true);
  }
  /* what a setting changes at once */
  function apply(k) {
    if (k === 'quality' || !k) DECK3D.quality(PREFS.now.quality);
    if (k === 'text' || !k) {
      document.documentElement.style.setProperty('--zoom', PREFS.now.text);
      document.body.classList.toggle('large', PREFS.now.text > 1);
    }
    if (k === 'hints') {
      G.hint = PREFS.now.hints;
      G.rev++;
    }
    BOARD.fit();
  }

  function wire() {
    const local = e => {
      const r = canvas.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    /* the plan and the map under a mouse: the wheel enlarges them about the pointer, a press that moves takes them along → was the
       last press such a one */
    const mouse = (el, on) => {
      let from = null,
        moved = false;
      el.addEventListener(
        'wheel',
        e => {
          e.preventDefault();
          const r = el.getBoundingClientRect();
          on.grow(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top, 0, 0);
        },
        { passive: false }
      );
      el.addEventListener('pointerdown', e => {
        if (e.pointerType !== 'mouse') return;
        from = [e.clientX, e.clientY];
        moved = false;
      });
      window.addEventListener('pointermove', e => {
        if (!from || e.pointerType !== 'mouse') return;
        const dx = e.clientX - from[0],
          dy = e.clientY - from[1];
        if (!moved && Math.hypot(dx, dy) < 5) return;
        moved = true;
        from = [e.clientX, e.clientY];
        on.move(dx, dy);
      });
      window.addEventListener('pointerup', () => (from = null));
      return () => moved && on.zoom > 1;
    };
    const dragged = mouse(canvas, BOARD),
      draggedMap = mouse(document.getElementById('map'), MAP);
    canvas.addEventListener('mousemove', e => (G.hover = BOARD.pick(G.S, ...local(e))));
    canvas.addEventListener('mouseleave', () => (G.hover = null));
    canvas.addEventListener('click', e => dragged() || act(BOARD.pick(G.S, ...local(e)), e.shiftKey));
    canvas.addEventListener('contextmenu', e => {
      e.preventDefault();
      if (!dragged()) none();
    });
    /* the deck in 3D: the same clicks — but a press that moved the camera is no click */
    const local3 = e => {
      const r = canvas3.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    canvas3.addEventListener('mousemove', e => (G.hover = e.buttons ? G.hover : DECK3D.pick(G.S, ...local3(e))));
    canvas3.addEventListener('mouseleave', () => (G.hover = null));
    canvas3.addEventListener('click', e => {
      if (!DECK3D.dragged()) act(DECK3D.pick(G.S, ...local3(e)), e.shiftKey);
    });
    canvas3.addEventListener('contextmenu', e => {
      e.preventDefault();
      if (!DECK3D.dragged()) none();
    });
    /* (a finger is broader than an aircraft on a telephone: with none chosen, the nearest is meant) */
    const close = (on, x, y) => {
      const p = on.pick(G.S, x, y);
      if ((p && p.ac !== undefined) || G.sel !== null) return p;
      const id = on.near(G.S, x, y, 22);
      return id === null ? p : { ac: id };
    };
    /* fingers: the same on the plan and in 3D */
    TOUCH.watch(canvas, {
      tap: (x, y) => tap(close(BOARD, x, y)),
      hold: (x, y) => stay(close(BOARD, x, y)),
      drag: BOARD.move,
      pinch: BOARD.grow,
    });
    TOUCH.watch(canvas3, {
      tap: (x, y) => tap(close(DECK3D, x, y)),
      hold: (x, y) => stay(close(DECK3D, x, y)),
      drag: DECK3D.turn,
      pinch(f, x, y, dx, dy) {
        DECK3D.pan(dx, dy);
        DECK3D.nearer(f);
      },
    });
    TOUCH.watch(document.getElementById('map'), {
      click: true,
      drag: MAP.move,
      pinch: MAP.grow,
    });
    TOUCH.tips(document.body);
    sign('hint', 'hint', 'Hints (Q)');
    sign('open-map', 'map', 'Tactical map (M)');
    sign('open-menu', 'menu', 'Menu (Esc)');
    sign('view', 'cube', '3D view (V)');
    document.getElementById('whole').addEventListener('click', BOARD.whole);
    document.getElementById('hand').addEventListener('click', e => {
      const b = e.target.closest('[data-hand]');
      if (b) return HAND[b.dataset.hand]();
      const act = e.target.closest('[data-act]');
      if (act) ACTS[act.dataset.act](act.dataset.act === 'cat' && G.queue);
    });
    document.getElementById('dock').addEventListener('click', e => {
      const b = e.target.closest('[data-drawer]');
      if (!b) return;
      if (b.dataset.drawer === 'hints') {
        G.hint = !G.hint;
        G.rev++;
      } else G.drawer = G.drawer === b.dataset.drawer ? '' : b.dataset.drawer;
    });
    document.getElementById('hint').addEventListener('click', () => {
      G.hint = !G.hint;
      G.rev++;
    });
    /* one button for the speeds: the next one, and round again */
    document
      .getElementById('pace')
      .addEventListener('click', () => setSpeed(SPEEDS[(SPEEDS.indexOf(G.speed) + 1) % SPEEDS.length]));
    const shaped = () => {
      TOUCH.shape();
      /* (held upright it asks to be turned, and nothing goes on behind that) */
      if (TOUCH.upright) G.paused = true;
      BOARD.fit();
    };
    TOUCH.change = shaped;
    shaped();
    window.addEventListener('resize', shaped);
    document.getElementById('offer').addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      OFFER[b.id]();
      /* (the full screen comes a little later: until then this is not asked again) */
      document.getElementById('offer').hidden = true;
    });
    document.addEventListener('fullscreenchange', () => {
      if (!document.fullscreenElement) lost();
      else document.getElementById('offer').hidden = true;
      if (MENU.page === 'settings') MENU.draw();
    });
    document.addEventListener('visibilitychange', lost);
    document.getElementById('below').addEventListener('click', () => (G.below = !G.below));
    const strike = document.getElementById('strike');
    strike.addEventListener('mouseenter', () => TOUCH.used || (G.hover = { place: 'HANGAR' }));
    strike.addEventListener('mouseleave', () => (G.hover = null));
    strike.addEventListener('click', e => {
      if (G.sel !== null && G.S.ac[G.sel].state !== 'hangar') send('HANGAR', e.shiftKey || G.queue);
    });
    document.getElementById('notice-yes').addEventListener('click', () => noticed(true));
    document.getElementById('notice-no').addEventListener('click', () => noticed(false));
    window.addEventListener('keydown', e => {
      if (!document.getElementById('notice').hidden) return e.code === 'Escape' && noticed(false);
      if (SPEED.on) return e.code === 'Escape' && SPEED.stop();
      if (LOSS.on) return /^(Escape|Space|Enter)$/.test(e.code) && LOSS.skip();
      if (LOADING.on) return;
      if (MENU.page) return MENU.key(e);
      if (G.card) return;
      if (e.code === 'Space') {
        e.preventDefault();
        pause();
      } else if (/^Digit[1234]$/.test(e.code)) setSpeed(SPEEDS[Number(e.code[5]) - 1]);
      else if (e.code === 'Escape') {
        /* (first what is chosen is let go, then the menu) */
        if (G.sel !== null) none();
        else openMenu('pause');
      } else if (e.code === 'KeyQ') {
        G.hint = !G.hint && !G.school;
        G.rev++;
      } else if (e.code === 'KeyE') doHints();
      else if (e.code === 'KeyV') view3d(!G.three);
      else if (e.code === 'KeyM') map();
      else if (e.code === 'KeyG') {
        if (G.three) G.below = !G.below;
      } else if (e.code === 'KeyW') steer();
      else if (e.code === 'KeyD') delta();
      else if (e.code === 'KeyT') tank();
      else if (e.code === 'KeyZ' && (e.ctrlKey || e.metaKey)) undo();
      else if (e.code === 'KeyX' && G.sel === null) undo();
      else if (G.sel === null) return;
      else if (e.code === 'KeyX') ACTS.cancel();
      else if (e.code === 'KeyC' && !e.ctrlKey && !e.metaKey) ACTS.cat(e.shiftKey);
      else if (e.code === 'KeyH') ACTS.hold();
      else if (e.code === 'KeyP') ACTS.first();
    });
    document.getElementById('pause').addEventListener('click', pause);
    document.getElementById('speeds').addEventListener('click', e => {
      const b = e.target.closest('[data-speed]');
      if (b) setSpeed(Number(b.dataset.speed));
    });
    document.getElementById('open-menu').addEventListener('click', () => !G.card && openMenu('pause'));
    document.getElementById('view').addEventListener('click', () => view3d(!G.three));
    document.getElementById('open-map').addEventListener('click', map);
    /* a mission on the map: its launch is what the list shows */
    document.getElementById('map').addEventListener('click', e => {
      if (e.target.closest('button')) return map();
      if (draggedMap()) return;
      const b = e.target.closest('[data-mission]');
      if (b) G.tab = MISSION.get(G.S, Number(b.dataset.mission)).ev;
    });
    document.getElementById('hints').addEventListener('click', e => {
      if (e.target.closest('button')) doHints();
    });
    document.getElementById('bridge').addEventListener('click', e => {
      const b = e.target.closest('button');
      if (b && !b.disabled) ({ steer, delta })[b.id]();
    });
    /* the card of what is chosen: the same as the keys */
    document.getElementById('info').addEventListener('click', e => {
      const b = e.target.closest('[data-act]');
      if (b) ACTS[b.dataset.act]();
    });
    /* what is left to the crews: on and off */
    /* (pressed, not clicked: the list is written anew while the button is down) */
    /* (with a finger when it lets go: one that stays only reads what it is) */
    const crews = document.getElementById('crew-list');
    crews.addEventListener('pointerdown', e => e.pointerType === 'mouse' && switched(e));
    crews.addEventListener('pointerup', e => e.pointerType !== 'mouse' && !TOUCH.tipped && switched(e));
    const switched = e => {
      const b = e.target.closest('[data-help]');
      if (!b) return;
      const k = b.dataset.help;
      if (!CAMPAIGN.assign(G.S.help, k))
        return UI.flash(`Only ${CAMPAIGN.MOST} initiatives at a time. Turn one off first`);
      if (G.C) {
        G.C.help[k] = G.S.help[k];
        SAVE.tour(G.C);
      }
      UI.flash(`${CAMPAIGN.HELP[k].name}: ${G.S.help[k] ? 'on' : 'off'}`);
    };
    document.getElementById('stack').addEventListener('click', e => {
      const li = e.target.closest('li[data-id]');
      if (li) choose(Number(li.dataset.id), e.shiftKey || G.many);
    });
    /* what is wrong: a click shows where */
    document.getElementById('trouble').addEventListener('click', e => {
      const li = e.target.closest('li');
      if (!li) return;
      const a = li.dataset.ac === undefined ? null : G.S.ac[li.dataset.ac],
        at =
          a && SIM.guided(G.S, a)
            ? DECK.nodes[G.S.helo.place]
            : a && (SIM.onDeck(a) || a.state === 'trapped')
              ? a
              : li.dataset.place
                ? DECK.nodes[li.dataset.place]
                : null;
      if (a && G.sel !== a.id) choose(a.id);
      if (at && G.three && there()) DECK3D.look(at.x, at.y);
    });
    document.getElementById('coach').addEventListener('click', e => {
      const b = e.target.closest('[data-coach]');
      if (b) COACHED[b.dataset.coach]();
    });
    document.getElementById('skip').addEventListener('click', () => {
      G.skip = true;
      G.paused = false;
      if (NOLOOP) skip();
    });
    document.getElementById('why').addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.why === 'go') G.paused = false;
      const a = b.dataset.why === 'show' ? G.S.ac[b.dataset.ac] : null;
      if (a && G.sel !== a.id) choose(a.id);
      if (a && SIM.onDeck(a) && G.three && there()) DECK3D.look(a.x, a.y);
      G.why = null;
    });
    document.getElementById('first').addEventListener('click', e => e.target.closest('button') && FIRSTS.close());
    /* the radio: its last words, or a longer list of them */
    document.getElementById('log-list').addEventListener('click', e => e.currentTarget.classList.toggle('all'));
    document.getElementById('launch-head').addEventListener('click', e => {
      const b = e.target.closest('[data-ev]');
      if (b) G.tab = Number(b.dataset.ev) === G.S.plan.n && !G.S.box ? 0 : Number(b.dataset.ev);
    });
    document.getElementById('launch-list').addEventListener('click', e => {
      const b = e.target.closest('[data-box]');
      if (!b) return;
      const text = SANDBOX.act(G.S, b.dataset.box, G.sel);
      if (text) UI.flash(text);
      G.rev++;
      render();
    });
    /* a mission, with an aircraft chosen: it is put on that mission */
    document.getElementById('launch-list').addEventListener('click', e => {
      const b = e.target.closest('[data-mission]');
      if (!b || G.sel === null) return;
      const a = G.S.ac[G.sel],
        m = MISSION.get(G.S, Number(b.dataset.mission)),
        was = G.S.score.swaps,
        r = MISSION.assign(G.S, a.id, m.id);
      G.rev++;
      G.played = true;
      /* (what it costs is said at once: the new pilot has to get there) */
      const wait = r.ok && a.brief > G.S.t && G.S.manned[a.event] ? Math.ceil(a.brief - G.S.t) : 0;
      UI.flash(
        r.ok
          ? `${a.modex} assigned: ${MISSION.name(m)}${wait ? `. Pilot ready in ${UI.left(wait)}` : ''}${G.S.score.swaps > was ? `, -${SIM.K.SWAP} points` : ''}`
          : `${a.modex}: ${r.why}`
      );
    });
    for (const id of ['launch-list', 'recover-list', 'crew-list'])
      document.getElementById(id).addEventListener('click', e => {
        const li = e.target.closest('[data-id]');
        if (li) choose(Number(li.dataset.id), e.shiftKey || G.many);
      });
    document.getElementById('card').addEventListener('click', e => {
      if (e.target.id === 'card-again') closeCard(G.seed);
      else if (e.target.id === 'card-next') closeCard(G.seed + 1);
      else if (e.target.id === 'card-days') {
        mode('daily');
        openMenu('main');
        MENU.open('new');
      } else if (e.target.id === 'card-menu') openMenu('main');
      else if (e.target.id === 'card-tour') TOUR.on();
    });
    MENU.init({
      G,
      direct: NOLOOP,
      /* the same seed dealt again: another length, more that goes wrong, another sky — or another seed */
      deal(o) {
        Object.assign(G, o);
        shift(G.seed);
      },
      mode,
      today,
      /* (the shift that was kept is given up only here) */
      go() {
        SAVE.drop();
        see((query.get('view') || PREFS.now.view) === '3d');
        closeCard();
      },
      kept() {
        const k = SAVE.kept();
        return k && { t: k.about.t, points: k.about.points, sky: k.about.says, launched: k.about.launched };
      },
      resumeKept: () => resumeKept(false),
      tour: TOUR,
      resume: () => closeCard(),
      restart: () => (G.school ? lesson(G.school.i) : closeCard(G.seed)),
      lesson,
      report,
      backup,
      bring,
      measure,
      end() {
        closeCard();
        SIM.end(G.S);
        render();
      },
      leave() {
        keep();
        MENU.close();
        openMenu('main');
      },
      apply,
      /* (the full screen is offered once the title has made way) */
      entered: offer,
      touch,
      /* Settings: whoever turns it on there wants to be asked again when it is lost */
      full(on) {
        if (on) {
          PREFS.set('ask', true);
          refused = false;
          return enter();
        }
        meant = true;
        PREFS.set('whole', false);
        return document.fullscreenElement ? document.exitFullscreen() : (meant = false);
      },
      /* what is painted has to be seen: the 3D deck is read for it, whatever the shifts are played in */
      model: behold,
    });
    /* (a page that is left may never be heard of again) */
    const off = () => {
      wasWell();
      if (!NOLOOP && !MENU.main) keep();
    };
    document.addEventListener('pointerdown', press, true);
    window.addEventListener('pagehide', off);
    document.addEventListener('visibilitychange', () => document.hidden && off());
  }

  /* behind the main menu a shift plays by itself on the ship in hand — in 3D once that is there, else on the board */
  function behind(dt) {
    const three = DECK3D.has(SAVE.at);
    if (reading && !three) return;
    REEL.frame(dt, three, (S, v) => {
      if (three) DECK3D.draw(S, v);
      else
        BOARD.draw(S, {
          ...V,
          run: performance.now() / 1000,
          ...v,
          reach: null,
          preview: null,
          next: null,
          landing: false,
          hints: null,
        });
      /* (the first frame has every shader made: the loading screen stays until it is seen) */
      if (LOADING.on) LOADING.hide();
    });
  }

  function start() {
    canvas = document.getElementById('board');
    canvas3 = document.getElementById('deck3d');
    BOARD.init(canvas);
    SAVE.boxed();
    const bad = sift();
    shift(Number(query.get('seed')) || 1);
    wire();
    document.querySelector('#speed button').addEventListener('click', SPEED.stop);
    document.getElementById('film').addEventListener('click', LOSS.skip);
    apply();
    for (const { era, H } of TOUR.kinds()) TOUR.clothe(H ? HOME.mend(H) : HOME.create(era));
    COACH.told = TOUR.taught;
    TOUR.taught();
    openMenu(NOLOOP ? 'new' : SAVE.fresh() ? 'hello' : 'main');
    const on = !NOLOOP && goOn();
    /* (an address that says what is to be seen leads straight to it) */
    if (!NOLOOP && !on && (query.has('title') || !query.has('view'))) MENU.gate();
    APP.changed = () => {
      MENU.told();
      offer();
    };
    offer();
    if (bad.length)
      notice(
        bad.length > 1 ? 'Your ship and deployment cannot be loaded' : `Your ${bad[0]} cannot be loaded`,
        'The saved data is damaged. It was set aside, not deleted, and the rest of your progress is safe.',
        'OK'
      );
    SAVE.full = () => {
      SAVE.full = null;
      notice(
        'Progress is not being saved',
        'The browser has no space left for it or does not allow it. What you do now will be lost when you close the game.',
        'OK'
      );
    };
    if (NOLOOP) {
      if (query.get('view') === '3d') view3d(true);
      return;
    }
    if (!on && (query.get('view') || PREFS.now.view) === '3d' && has3d(SAVE.at)) view3d(true, SAVE.at);
    /* ms between two pictures of it */
    const REST = 125,
      /* … and how long the main menu waits for somebody */
      LEFT = 120000,
      asked = () => ['offer', 'notice', 'loading'].some(id => !document.getElementById(id).hidden);
    let last = performance.now(),
      touched = last,
      busy = last,
      due = 0,
      owed = 0;
    /* (an error must not be the last frame there is: the game goes on with nothing selected, and says what it was) */
    let said = '';
    const frame = now => {
      requestAnimationFrame(frame);
      try {
        draw(now);
        if (pressed && now - pressed > 1500) wasWell();
      } catch (e) {
        none();
        owed = 0;
        if (said !== e.message) {
          console.error(e);
          SAVE.report(box({ error: String(e.stack) }), G.S);
        }
        UI.flash(`Error: ${(said = e.message)}. You can save a report in Settings`);
      }
    };
    const draw = now => {
      /* (the speed test draws its own frames, and so does the film of a ship that is lost) */
      if (LOSS.on) (VOICE.frame(G, true), MUSIC.frame(G, true));
      if (SPEED.on || LOSS.on) return (last = now);
      /* the limit of the frame rate: a frame that comes too soon is let go by */
      const gap = PREFS.now.fps ? 1000 / PREFS.now.fps : 0;
      if (now < due - 1.5 || DECK3D.late()) return;
      /* (a game that stands still and is not touched is drawn a few times a second: it is played paused for a good part, and
         a telephone got warm over the same picture. The music goes on by its own clock) */
      if (G.paused && !MENU.main && !G.school && now - touched > 2500 && now - last < REST)
        return (VOICE.frame(G, false), MUSIC.frame(G, false));
      due = Math.max(due + gap, now);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (G.skip && !G.card) {
        skip(12);
        owed = 0;
      } else if (!G.paused && !G.card && !G.S.over) {
        owed += dt * G.speed;
        while (owed >= SIM.DT) {
          tick();
          owed -= SIM.DT;
          /* (a collision stops the clock at once, not a frame later) */
          if (G.S.score.crunches > crunches || G.S.alarm > alarms) owed = 0;
        }
        G.part = owed / SIM.DT;
        V.run += dt;
      }
      if (MENU.main) {
        /* (nobody is there: the name stands over the film again) */
        if (now - touched > LEFT && MENU.page === 'main' && !MENU.title && !asked()) MENU.gate(true);
        /* (somebody who leaves the end card at once wants to know it all the same) */
        if (G.daily) par(3);
        behind(dt);
      } else {
        par(6);
        render();
        if (!G.paused && now - kept > 10000) keep();
      }
      SOUND.frame(G, !!MENU.main);
      VOICE.frame(G, !!MENU.main);
      MUSIC.frame(G, !!MENU.main);
      /* (somebody who has paused and gone away does not need the light on) */
      if (!G.paused) busy = now;
      APP.awake(!MENU.main && !G.card && !G.S.over && now - busy < 180000);
    };
    for (const k of ['pointermove', 'pointerdown', 'pointerup', 'wheel', 'keydown', 'resize', 'touchmove'])
      window.addEventListener(k, () => (touched = performance.now()), { capture: true, passive: true });
    requestAnimationFrame(frame);
  }

  window.addEventListener('DOMContentLoaded', start);
  /* for the tests */
  window.__t = {
    G,
    step,
    render,
    par,
    keep,
    lesson,
    founder,
    menu: openMenu,
    /* the deck in 3D (true) or the board: a promise of which it is once it is there */
    view: view3d,
    /* where a point of the deck is on the page when it is shown in 3D, in client pixels (null: out of sight) */
    at3(x, y) {
      const r = canvas3.getBoundingClientRect(),
        p = DECK3D.screen(x, 0, y);
      return p && [r.left + p[0], r.top + p[1]];
    },
    /* where a place, the hangar ('HANGAR') or a point of the deck is on the page, in client pixels */
    at(x, y) {
      const r = canvas.getBoundingClientRect(),
        p =
          x === 'HANGAR'
            ? BOARD.screen((BOARD.HANGAR.x0 + BOARD.HANGAR.x1) / 2, BOARD.HANGAR.y1 - 2)
            : BOARD.screen(x, y);
      return [r.left + p[0], r.top + p[1]];
    },
    /* where an aircraft is drawn, in client pixels */
    ac(id) {
      const r = canvas.getBoundingClientRect(),
        w = BOARD.where(G.S, G.S.ac[id]),
        p = BOARD.screen(w.x, w.y);
      return [r.left + p[0], r.top + p[1]];
    },
  };
  return { G };
})();
