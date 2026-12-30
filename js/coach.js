'use strict';
/* A lesson on the page (js/school.js has the lessons): the line that says what to do, and what points at it.
   `begin(i)` → R, `update(G)` every frame: is the step done; draws the panel (`#coach`) and the ring round a control
   (`#coach-ring`); → what the deck marks, { ac: id, place } or null. `retry(G)` takes the step
   from its beginning, with the deck as it was then. `passed()`: the lessons that were played to the end; `page()`: the menu's. */
const COACH = (() => {
  const KEY = 'deckops.school',
    $ = id => document.getElementById(id);
  /* the controls a step may point at; `dock`: a telephone's button that slides out the panel it is in */
  const UI_AT = {
    hold: { at: '#hand [data-act="hold"], #info [data-act="hold"]' },
    speed: { at: '#speeds [data-speed="4"], #pace' },
    wind: { at: '#steer', dock: 'wind' },
    delta: { at: '#delta', dock: 'wind' },
    first: { at: '#hand [data-act="first"], #info [data-act="first"]' },
    below: { at: '#hand [data-act="below"], #info [data-act="below"], #strike' },
    queue: { at: '#hand [data-hand="queue"]' },
    spare: { at: '#hand [data-act="spare"], #info [data-act="spare"]' },
    /* (the first mission of the list: only one lesson has missions) */
    strike: { at: '#launch-list [data-mission="1"]', dock: 'launch' },
  };
  let R = null,
    back = '',
    /* the step that has failed last */
    failed = -1,
    /* the last of them has just been done */
    all5 = false;

  const passed = () =>
    (Array.isArray(SAVE.read(KEY)) ? SAVE.read(KEY) : []).filter(id => SCHOOL.LIST.some(L => L.id === id));
  /* (`me.told`: the ship hears of it) */
  function pass(id) {
    const all = passed();
    if (all.includes(id)) return;
    SAVE.write(KEY, [...all, id]);
    if (me.told) me.told();
    all5 = all.length === SCHOOL.LIST.length - 1;
  }
  const words = () => SCHOOL.words(TOUCH.used || TOUCH.phone, PREFS.now.taps === 2, TOUCH.phone);

  /* a step begins: the clock as it wants it, the eye where it happens */
  function set(G, s) {
    if (!s) return;
    G.paused = !!s.stop;
    if (s.stop || s.begin) G.speed = 1;
    if (s.look && G.three && DECK3D.ready) DECK3D.look(...s.look);
  }
  function next(G) {
    const s = SCHOOL.enter(R, G.S);
    if (R.over) {
      pass(SCHOOL.LIST[R.i].id);
      G.paused = false;
      G.speed = 1;
    } else back = SAVE.pack(G.S);
    set(G, s);
  }
  function begin(i, G) {
    R = SCHOOL.run(i);
    all5 = false;
    failed = -1;
    next(G);
    return R;
  }
  function retry(G) {
    G.S = SAVE.unpack(back);
    const twice = R.fail && failed === R.n;
    failed = R.fail ? R.n : -1;
    SCHOOL.again(R, G.S, twice);
    G.sel = G.hover = G.aim = null;
    G.group = [];
    G.drawer = '';
    G.rev++;
    set(G, SCHOOL.step(R));
  }

  /* where a control is on the page, if it can be seen */
  /* `ac`: one that is not seen on deck — its line in a list */
  function find(name, id, dock) {
    const seen = q =>
      [...document.querySelectorAll(q)].find(b => {
        const r = b.getBoundingClientRect(),
          x = r.left + r.width / 2,
          y = r.top + r.height / 2;
        return (
          r.width > 0 &&
          x > 0 &&
          y > 0 &&
          x < innerWidth &&
          y < innerHeight &&
          getComputedStyle(b).visibility !== 'hidden'
        );
      });
    const o =
      name === 'ac' ? { at: `#stack [data-id="${id}"], #panels [data-id="${id}"]`, dock: dock || '' } : UI_AT[name];
    return o && (seen(o.at) || (o.dock && seen(`#dock [data-drawer="${o.dock}"]`)));
  }
  function ring(name, id, dock) {
    const el = $('coach-ring'),
      b = name ? find(name, id, dock) : null;
    if (el.hidden === !!b) el.hidden = !b;
    if (!b) return;
    const r = b.getBoundingClientRect(),
      css = `left:${Math.round(r.left - 5)}px;top:${Math.round(r.top - 5)}px;width:${Math.round(r.width + 10)}px;height:${Math.round(r.height + 10)}px`;
    if (el.style.cssText !== css) el.style.cssText = css;
  }
  function panel() {
    const L = SCHOOL.LIST[R.i],
      s = SCHOOL.step(R),
      w = words(),
      b = (what, text, cls) => `<button data-coach="${what}" class="${cls || ''}">${text}</button>`,
      more = R.i < SCHOOL.LIST.length - 1,
      /* (nothing was pointed at until now) */
      note = !s
        ? ''
        : s.free && R.tip && R.tip.say
          ? 'Need a hand? Do what is marked in blue.'
          : s.note
            ? s.note(w)
            : '';
    const html = R.over
      ? `<h3>${ICON('check')}Lesson complete</h3><p>${L.end}</p>${all5 ? `<small>${ICON('star')}Achievement unlocked: all lessons complete. Your squadrons can now wear the Deck boss emblem.</small>` : ''}<footer>${b('leave', 'Lessons', more ? '' : 'go')}${b('again', 'Play again')}` +
        `${more ? b('next', 'Next lesson', 'go') : ''}</footer>`
      : R.fail
        ? `<h3>${ICON('warn')}${R.fail}</h3><footer>${b('retry', 'Try again', 'go')}</footer>`
        : `<h4><b>${L.name}</b><span>${R.n + 1} / ${L.steps.length}</span>${b('retry', 'Repeat step')}</h4>` +
          `<p>${s.says(w)}</p>${note ? `<small>${note}</small>` : ''}`;
    UI.set($('coach'), html);
    const cls = R.over ? 'ok' : R.fail ? 'bad' : '';
    if ($('coach').className !== cls) $('coach').className = cls;
  }
  function update(G) {
    const on = !!G.school && !G.card;
    if ($('coach').hidden === on) $('coach').hidden = !on;
    const shows = G.school ? 'lesson ' + SCHOOL.shows(R) : '';
    if ((document.body.dataset.school || '') !== shows) {
      document.body.dataset.school = shows;
      BOARD.fit();
    }
    if (!on) {
      ring('');
      return null;
    }
    const a = G.sel === null ? null : G.S.ac[G.sel],
      u = {
        sel: a ? a.modex : 0,
        speed: G.speed,
        touch: words().touch,
        queue: G.queue,
        now: performance.now() / 1000,
      },
      r = SCHOOL.check(R, G.S, u);
    if (r === 'fail') G.paused = true;
    else if (r) next(G);
    panel();
    const m = SCHOOL.points(R, G.S, u);
    const who = m.ac && G.S.ac.find(x => x.modex === m.ac),
      far = who && who.state === 'inbound',
      under = who && who.state === 'hangar' && G.three;
    if (far || under) ring('ac', who.id, far ? 'land' : 'launch');
    else ring(m.ui);
    return who || m.to ? { ac: who ? who.id : null, place: m.to || null } : null;
  }
  /* the lessons' page of the menu: the first that is not done yet is offered */
  function page() {
    const done = passed(),
      next = Math.max(
        0,
        SCHOOL.LIST.findIndex(L => !done.includes(L.id))
      ),
      one = (L, i) => {
        const ok = done.includes(L.id);
        return (
          `<button data-lesson="${i}" class="${i === next ? 'first' : ''}${ok ? ' ok' : ''}">${ICON(L.sign)}` +
          `<span><b>${i + 1}. ${L.name}</b><em>${L.about}</em></span>${ok ? ICON('check', 'done') : ''}</button>`
        );
      };
    return `<h2>Lessons</h2><div class="school">${SCHOOL.LIST.map(one).join('')}</div>`;
  }
  const me = { told: null, begin, update, retry, passed, find, page };
  return me;
})();
