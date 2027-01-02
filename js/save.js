'use strict';
/* What the game keeps between two visits. `SAVE.pack(S)` → text and `SAVE.unpack(text)` → the same state are pure:
   a state is plain objects, arrays, sets and maps, and a thing that two of them share is shared again after. The
   rest is the browser's own store (`localStorage`), and does without it where there is none.
   RULES goes up whenever a state of the older rules would not play on: such a shift is dropped. */
const SAVE = (() => {
  const RULES = 5,
    KEY = 'deckops.shift',
    /* a deployment and the shift of it that was left: kept beside the single shift */
    TOUR = 'deckops.deployment',
    TOUR_RULES = 1,
    /* the player's ship (js/home.js) */
    SHIP = 'deckops.ship',
    /* which of the player's ships is the one in hand: its kind (js/deck.js, `id`) */
    AT = 'deckops.at',
    /* the deck as it was before the last press, until that has gone well; what is left of one that has not */
    BOX = 'deckops.box',
    REPORT = 'deckops.report',
    /* the numbers of all the shifts (js/stats.js) */
    NUMBERS = 'deckops.stats',
    /* what was made of the daily shifts (js/daily.js) */
    DAYS = 'deckops.daily',
    /* what is this device's own */
    LOCAL = /^deckops\.(settings|box|report|speed|hello)$/;
  /* a number JSON has no word for, a hole; a list of one number is "the thing with that number" */
  const code = v => (v === undefined ? ['u'] : v !== v ? ['n'] : v > 0 ? ['+'] : ['-']),
    word = { u: undefined, n: NaN, '+': Infinity, '-': -Infinity };
  function pack(S) {
    const seen = new Map(),
      out = [];
    const put = v => {
      if (v === undefined || (typeof v === 'number' && !isFinite(v))) return code(v);
      if (v === null || typeof v !== 'object') return v;
      if (seen.has(v)) return [seen.get(v)];
      const i = out.length;
      seen.set(v, i);
      out.push(null);
      if (Array.isArray(v)) out[i] = ['a', ...v.map(put)];
      else if (v instanceof Set) out[i] = ['s', ...[...v].map(put)];
      else if (v instanceof Map) out[i] = ['m', ...[...v].flat().map(put)];
      else {
        const o = {};
        for (const k in v) o[k] = put(v[k]);
        out[i] = o;
      }
      return [i];
    };
    put(S);
    return JSON.stringify(out);
  }
  function unpack(text) {
    const from = JSON.parse(text),
      made = [];
    const get = v => {
      if (!Array.isArray(v)) return v;
      if (typeof v[0] === 'string') return word[v[0]];
      const i = v[0];
      if (i in made) return made[i];
      const f = from[i];
      if (!Array.isArray(f)) {
        const o = (made[i] = {});
        for (const k in f) o[k] = get(f[k]);
        return o;
      }
      const kind = f[0];
      if (kind === 'a') {
        const a = (made[i] = []);
        for (let j = 1; j < f.length; j++) a.push(get(f[j]));
        return a;
      }
      if (kind === 's') {
        const s = (made[i] = new Set());
        for (let j = 1; j < f.length; j++) s.add(get(f[j]));
        return s;
      }
      const m = (made[i] = new Map());
      for (let j = 1; j < f.length; j += 2) m.set(get(f[j]), get(f[j + 1]));
      return m;
    };
    return get([0]);
  }

  /* ---- the browser's store ---- */
  const read = key => {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch (e) {
      return null;
    }
  };
  const write = (key, v) => {
    try {
      if (v === null) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(v));
      return true;
    } catch (e) {
      /* (no room: a report goes first; if there is none for the game itself, that is said) */
      if (v !== null && key !== BOX && key !== REPORT) {
        try {
          localStorage.removeItem(BOX);
          localStorage.removeItem(REPORT);
          localStorage.setItem(key, JSON.stringify(v));
          return true;
        } catch (e) {}
        if (me.full) me.full();
      }
      return false;
    }
  };
  /* The player may have a ship of each kind, each with its deployment and the shift of it that was left. Today's are kept under
     the names there were when it was the only one; another's have its kind after them */
  let hand = '';
  const at = () => hand || (hand = DECK.ship(read(AT)).id),
    of = (key, id) => ((id || at()) === 'now' ? key : key + '.' + (id || at())),
    slot = tour => (tour ? of(KEY + '.tour') : KEY);
  /* a shift kept under rules 4 differs in the spelling alone (t-y-r-e, before the project went over to American) */
  const respell = text => text.replace(/\bty(?=re\b)/g, 'ti');
  const me = {
    RULES,
    /* called when something could not be kept */
    full: null,
    pack,
    unpack,
    read,
    write,
    /* the one shift that is kept; `about`: how it was dealt and what the menu says of it */
    keep(S, about) {
      return write(slot(about.tour), { rules: RULES, about, state: pack(S) });
    },
    /* → { about, load() } or null */
    kept(tour) {
      const k = read(slot(tour));
      if (!k || !(k.rules === RULES || k.rules === RULES - 1) || !k.state || !k.about) return null;
      return { about: k.about, load: () => SIM.mend(unpack(k.rules === RULES ? k.state : respell(k.state))) };
    },
    drop(tour) {
      write(slot(tour), null);
    },
    /* The black box: a page that hangs cannot say so itself. `box(about, S)` before a press is answered, `box(null)` when all
       has gone well; one that is found as the page opens is a report. → is there a report */
    box(about, S) {
      write(BOX, about && { rules: RULES, about, state: pack(S) });
    },
    boxed() {
      const b = read(BOX);
      if (b) {
        write(REPORT, b);
        write(BOX, null);
      }
      return !!read(REPORT);
    },
    /* has nobody ever played here: asked once */
    fresh() {
      try {
        if (Object.keys(localStorage).some(k => k.startsWith('deckops.'))) return false;
      } catch (e) {
        return false;
      }
      return write('deckops.hello', true);
    },
    /* All the progress there is, for a file of the player's own: ships, deployments, shifts, statistics, lessons. Not the settings, which
       are this device's, nor reports. `restore(data)` puts it in the place of what is here → is it one of ours */
    all() {
      const data = {};
      for (const k of Object.keys(localStorage))
        if (/^deckops\./.test(k) && !LOCAL.test(k)) data[k] = localStorage.getItem(k);
      return { game: 'deck-ops', saved: new Date().toISOString(), data };
    },
    /* what such a file is, in words for the player: null — it is none of ours */
    look(file) {
      if (!file || file.game !== 'deck-ops' || !file.data || typeof file.data !== 'object') return null;
      if (Object.entries(file.data).some(([k, v]) => !/^deckops\./.test(k) || typeof v !== 'string')) return null;
      const names = [];
      for (const k in file.data)
        if (/^deckops\.ship(\.\w+)?$/.test(k) && !/\.bad$/.test(k))
          try {
            names.push(String(JSON.parse(file.data[k]).name).replace(/[^\w «»'-]/g, ''));
          } catch (e) {}
      return { saved: String(file.saved || '').slice(0, 10), names };
    },
    restore(file) {
      if (!me.look(file)) return false;
      for (const k of Object.keys(localStorage)) if (/^deckops\./.test(k) && !LOCAL.test(k)) localStorage.removeItem(k);
      for (const [k, v] of Object.entries(file.data)) if (!LOCAL.test(k)) localStorage.setItem(k, v);
      return true;
    },
    /* a report: read, or kept (an error was caught) */
    report(about, S) {
      return about ? write(REPORT, { rules: RULES, about, state: pack(S) }) : read(REPORT);
    },
    /* the kind of the ship in hand: all that follows, and a deployment's shift above, is that ship's */
    get at() {
      return at();
    },
    /* another one is taken in hand */
    board(id) {
      hand = DECK.ship(id).id;
      write(AT, hand);
    },
    /* the player's ship: read (null: there is none yet), or kept; `id`: the one of that kind */
    ship(H, id) {
      return H === undefined ? read(of(SHIP, id)) : write(of(SHIP, id), H);
    },
    /* the numbers of all the shifts: read, or kept */
    stats(T) {
      return T ? write(NUMBERS, T) : { ...STATS.create(), ...read(NUMBERS) };
    },
    /* the daily shifts: read, or kept */
    daily(D) {
      return D ? write(DAYS, D) : { ...DAILY.create(), ...read(DAYS) };
    },
    /* Is what is kept of the ships (one kind: `id`) still to be read? `can`: { ship(H), tour(C) }, which throw when it is not. What
       cannot be read is set aside, never thrown away, so that the game begins; it is taken back as soon as it can be (a
       later version of the game). → what was set aside: 'ship', 'deployment' */
    sift(id, can) {
      const out = [];
      for (const [key, what, get] of [
        [of(SHIP, id), 'ship', v => can.ship(v)],
        [of(TOUR, id), 'deployment', v => v.rules === TOUR_RULES && v.C && can.tour(v.C)],
      ]) {
        const good = v => {
            try {
              get(v);
              return true;
            } catch (e) {
              console.warn(`What is kept of the ${what} cannot be read`, e);
              return false;
            }
          },
          bad = key + '.bad',
          now = read(key),
          was = now ? null : read(bad);
        if (now && !good(now)) {
          write(bad, read(key));
          write(key, null);
          out.push(what);
        } else if (was && good(was)) {
          write(key, read(bad));
          write(bad, null);
        }
      }
      return out;
    },
    /* the kinds the player has a ship of */
    ships: () => DECK.list.filter(id => read(of(SHIP, id))),
    /* the deployment (js/campaign.js: plain data): kept, read (null: none), given up */
    tour(C, id) {
      if (C === undefined) {
        const k = read(of(TOUR, id));
        return k && k.rules === TOUR_RULES ? k.C : null;
      }
      return write(of(TOUR, id), C && { rules: TOUR_RULES, C });
    },
  };
  return me;
})();

/* the player's settings: PREFS.now is what they are, `set` keeps them */
const PREFS = (() => {
  const KEY = 'deckops.settings',
    /* what may be chosen; the first is what one begins with */
    MAY = {
      quality: ['medium', 'low', 'high'],
      fps: [60, 30, 120, 0],
      view: ['3d', 'board'],
      text: [1, 1.15, 1.3],
      hints: [false, true],
      /* fingers: how many taps on a spot send an aircraft there (the first one shows the way) */
      taps: [2, 1],
      /* … and whether the full screen is offered whenever it is lost */
      ask: [true, false],
      /* (the player has taken it: the touch that opens the game takes it again, without a word) */
      whole: [false, true],
      /* a line about what happens for the first time (js/firsts.js) */
      tips: [true, false],
    },
    /* how loud, anything from 0 to 1: the deck, the alarms with the page's own clicks (js/sound.js), the voices (js/voice.js), the music (js/music.js); what one
       begins with */
    LOUD = { deck: 0.7, alarms: 0.7, voices: 0.7, music: 0.6 },
    fits = (k, v) => (k in LOUD ? typeof v === 'number' && v >= 0 && v <= 1 : !!MAY[k] && MAY[k].includes(v)),
    now = {};
  const old = SAVE.read(KEY) || {};
  /* a telephone begins with what it can do well (js/touch.js knows one the same way, but is read later) */
  const small =
      typeof matchMedia === 'function' &&
      matchMedia('(pointer: coarse)').matches &&
      Math.min(screen.width, screen.height) <= 520,
    first = small ? { quality: 'medium', fps: 30, view: 'board' } : {};
  for (const k in MAY) now[k] = fits(k, old[k]) ? old[k] : k in first ? first[k] : MAY[k][0];
  for (const k in LOUD) now[k] = fits(k, old[k]) ? old[k] : LOUD[k];
  return {
    MAY,
    now,
    /* a small screen with fine pixels (js/deck3d.js draws more of them) */
    phone: small,
    set(k, v) {
      if (!fits(k, v)) return false;
      now[k] = v;
      SAVE.write(KEY, now);
      return true;
    },
  };
})();
