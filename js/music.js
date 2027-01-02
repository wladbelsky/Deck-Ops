'use strict';
/* The music (stage 11.3): the main theme over the menu, calm pieces under a shift, and what is faster or heavier while something
   is going on. Our own, made on the second PC (assets/music/SOURCES.md). Reads the state once a frame and changes nothing.

   - **It is always there and seldom in front**: a calm piece follows another with a breath between them. `MUSIC.wish(S)` (pure) says what a
     shift wants: 'battle' — the ship is under attack —, 'fast' — a fire, somebody in the water, an aircraft on emergency fuel, an urgent
     launch not yet off —, else 'calm'.
   - **The menu has the main theme and nothing else, round and round** (the user). There, and while something is going on, the next
     piece is read in good time and comes in over the last chord of the one before (`OUT`: the bar at which that chord begins to
     die away; every piece ends and begins on E minor), so there is no silence.
   - It goes up at once and comes down late (`HOLD`, seconds of the player's, not of the deck: at 8x events are short), so it
     does not flutter.
   - **One melody goes on through all of it** (the user): all the pieces are the main theme on the same bars, each at its own pace
     (`GRID`: beats a minute, and the second its first bar begins at). One that takes over comes in at the bar the other has got to: it is begun unheard
     a moment before, brought into step (`meet`), and heard from a beat of the other one's — from a whole bar where there is no hurry.
   - Under a card, or paused, it is lower and duller. Faster than 2x it goes on as at 1x.
   - A piece is read when it is its turn, whole, and has a version of its own (`V`): it does not change with the game's. What a shift may
     want at once is read ahead, but not on a telephone. Nothing is read while the volume is nought.
   - The film of a ship that is lost has a piece of its own, as long as the film; it begins and goes with it. */
const MUSIC = (() => {
  const DIR = 'assets/music/',
    V = 1;
  /* each mood: its pieces — in this order with `row`, else dealt out by chance —, how loud, s to come in and to go */
  const MOOD = {
      menu: {
        of: ['main'],
        vol: 0.75,
        come: 1.2,
        go: 2.5,
        row: true,
        flow: true,
      },
      calm: { of: ['calm1', 'calm2', 'calm3', 'calm4', 'calm5'], vol: 0.6, come: 3, go: 2 },
      fast: { of: ['fast1', 'fast2'], vol: 0.95, come: 0.5, go: 4, flow: true },
      battle: { of: ['battle1', 'battle2', 'battle3', 'battle4'], vol: 1.4, come: 0.3, go: 5, flow: true },
      lost: { of: ['lost'], vol: 0.9, come: 0.2, go: 0.8, row: true },
    },
    HIGH = { menu: 0, calm: 0, fast: 1, battle: 2 },
    GRID = {
      main: [118, 0.686],
      battle1: [142, 0.57],
      battle2: [134, 0.604],
      battle3: [134, 0.604],
      battle4: [134, 0.604],
      fast1: [142, 0.57],
      fast2: [142, 0.57],
      calm1: [84, 0.05],
      calm2: [80, 0.05],
      calm3: [84, 0.05],
      calm4: [70, 0.05],
      calm5: [88, 0.05],
    },
    BARS = 58,
    /* the bar at which the last chord of each begins to die away (measured) */
    OUT = {
      main: 57,
      battle1: 57.5,
      battle2: 58.25,
      battle3: 57.5,
      battle4: 58,
      fast1: 56.25,
      fast2: 57.5,
      calm1: 58.25,
      calm2: 57.25,
      calm3: 58,
      calm4: 58.25,
      calm5: 57.5,
    },
    /* s that a mood stays once it has come; s that something lower has to be wanted before it is taken; s between two calm pieces */
    HOLD = { menu: 0, calm: 0, fast: 35, battle: 45, low: 7 },
    BREATH = 2.5,
    /* s that a piece runs unheard before it takes over */
    LEAD = 0.7,
    /* s before that last chord dies away that the next piece is asked for */
    EARLY = 20;
  const allowed = SOUND.state !== 'off';

  /* what a shift wants to hear */
  function wish(S) {
    if (S.raid && S.raid.told) return 'battle';
    if (S.fire || S.mob > S.t) return 'fast';
    if (S.ac.some(a => a.emerg && (a.state === 'airborne' || a.state === 'inbound' || a.state === 'final')))
      return 'fast';
    const waits = ev =>
      ev.alert &&
      !ev.hold &&
      S.t < ev.close &&
      S.ac.some(a => a.event === ev.n && !SIM.flown(a) && a.state !== 'lost' && a.state !== 'diverted');
    return S.events.some(waits) ? 'fast' : 'calm';
  }

  /* where in the tune a piece is at its second `sec`, in bars, and the second of a bar */
  const bar = (name, sec) => ((sec - GRID[name][1]) * GRID[name][0]) / 240,
    second = (name, b) => GRID[name][1] + (b * 240) / GRID[name][0];
  /* the second at which the last chord of a piece begins to die away */
  const leaves = name => second(name, OUT[name]);
  /* the bar at which `name` takes over from another that is at bar `b`: the same one, or — near the end — one of the same place in its phrase */
  function fit(name, b) {
    let to = b;
    while (to > BARS - 10) to -= 16;
    while (to < 0 || second(name, to) < LEAD + 1) to += 4;
    return to;
  }

  let bus = null,
    lid = null,
    /* what is heard, and what is about to take over from it: { p, at (the context's time), from, to (bars) } */
    on = null,
    meet = null,
    mood = '',
    since = 0,
    lower = 0,
    quiet = 0,
    again = 0,
    row = 0,
    /* (for the tests) how the last one took over */
    last = null;
  const bags = {},
    ahead = {},
    files = new Map(),
    all = new Set();
  /* the next piece of a mood: each once before any comes again, and none twice running */
  function next(m) {
    const M = MOOD[m];
    if (M.row) return M.of[row++ % M.of.length];
    if (ahead[m]) {
      const name = ahead[m];
      ahead[m] = '';
      return name;
    }
    if (!bags[m] || !bags[m].length) {
      const was = bags[m] && bags[m].last;
      bags[m] = [...M.of].sort(() => Math.random() - 0.5);
      if (bags[m][0] === was) bags[m].push(bags[m].shift());
    }
    const name = bags[m].shift();
    bags[m].last = name;
    return name;
  }
  /* a file → a promise of its address in the page; read once (all thirteen are 25 MB) */
  function read(name) {
    if (!files.has(name))
      files.set(
        name,
        fetch(`${DIR}${name}.mp3?v=${V}`)
          .then(r => (r.ok ? r.blob() : Promise.reject(new Error(r.status))))
          .then(b => URL.createObjectURL(b))
          .catch(e => (files.delete(name), Promise.reject(e)))
      );
    return files.get(name);
  }
  function open(ctx, way) {
    bus = ctx.createGain();
    bus.gain.value = 0;
    lid = ctx.createBiquadFilter();
    lid.type = 'lowpass';
    lid.frequency.value = 18000;
    lid.Q.value = 0.3;
    bus.connect(lid).connect(way);
  }
  /* a piece: played by an element of the page (decoded whole, three minutes would take 60 MB) */
  function piece(ctx, name, m) {
    const p = { name, mood: m, el: new Audio(), g: ctx.createGain(), ready: false, bad: false, over: false };
    p.g.gain.value = 0;
    p.el.preload = 'auto';
    ctx.createMediaElementSource(p.el).connect(p.g).connect(bus);
    p.el.addEventListener('ended', () => (p.over = true));
    p.el.addEventListener('error', () => (p.bad = !p.dead));
    p.el.addEventListener('canplay', () => (p.ready = true), { once: true });
    all.add(p);
    read(name).then(
      url => p.dead || (p.el.src = url),
      () => (p.bad = true)
    );
    return p;
  }
  function end(p) {
    if (!p || p.dead) return;
    p.dead = true;
    p.el.pause();
    p.g.disconnect();
    p.el.removeAttribute('src');
    all.delete(p);
  }
  /* heard from `t` on, in `sec`; gone from `t` on, in `sec` */
  function rise(p, t, sec) {
    p.g.gain.cancelScheduledValues(t);
    p.g.gain.setValueAtTime(0, t);
    p.g.gain.setTargetAtTime(MOOD[p.mood].vol, t, sec / 3);
  }
  function fall(p, t, sec, now) {
    p.g.gain.cancelScheduledValues(t);
    p.g.gain.setTargetAtTime(0, t, sec / 4);
    setTimeout(end, (t - now + sec) * 1000 + 300, p);
  }
  const plays = p => p && p.ready && !p.over && !p.bad && !p.el.paused;
  /* another mood */
  function turn(ctx, m) {
    if (meet) end(meet.p);
    if (m === 'menu' || m === 'lost') row = 0;
    mood = m;
    since = ctx.currentTime;
    lower = quiet = 0;
    const p = piece(ctx, next(m), m);
    if (plays(on)) {
      meet = { p, at: 0 };
      /* (what cannot be joined goes at once: a film begins at its first second) */
      if (!GRID[p.name] || !GRID[on.name]) meet.cut = true;
    } else {
      end(on);
      meet = null;
      on = p;
    }
  }
  /* the one that takes over: begun unheard, brought into step, heard from the beat they meet on */
  function join(ctx) {
    const { p } = meet,
      t = ctx.currentTime,
      up = HIGH[p.mood] > HIGH[on.mood];
    /* (one that cannot be read: the other goes on) */
    if (p.bad && plays(on)) {
      end(p);
      meet = null;
      return;
    }
    if (p.bad || !plays(on)) {
      end(on);
      on = p;
      meet = null;
      return;
    }
    if (!p.ready) return;
    if (meet.cut) {
      p.el.play().catch(() => {});
      rise(p, t, MOOD[p.mood].come);
      fall(on, t, 0.8, t);
      p.begun = true;
      on = p;
      meet = null;
      return;
    }
    /* (the next one from its beginning, over the last chord of this one) */
    if (meet.flow) {
      if (on.el.currentTime < leaves(on.name) - GRID[p.name][1]) return;
      p.el.play().catch(() => {});
      rise(p, t, MOOD[p.mood].come);
      fall(on, t, 4, t);
      last = { from: on.name, to: p.name, flow: true };
      p.begun = true;
      on = p;
      meet = null;
      return;
    }
    const pace = GRID[on.name][0] / 240;
    if (!meet.at) {
      /* a beat of the one that is heard, or its next bar */
      const step = up ? 0.25 : 1,
        here = bar(on.name, on.el.currentTime);
      meet.from = Math.ceil((here + LEAD * pace) / step) * step;
      meet.to = fit(p.name, meet.from);
      meet.at = t + (meet.from - here) / pace;
      meet.begun = t;
      p.el.currentTime = second(p.name, meet.to) - (meet.at - t);
      p.el.play().catch(() => {});
      return;
    }
    /* (an element begins some hundredths of a second late: it is hurried or held back while nobody hears it) */
    const left = meet.at - t;
    if (left > 0.08) {
      if (!p.el.paused && t - meet.begun > 0.15) {
        const at = t + (meet.from - bar(on.name, on.el.currentTime)) / pace;
        meet.at = Math.abs(at - meet.at) < 0.3 ? at : meet.at;
        p.el.playbackRate = clamp((second(p.name, meet.to) - p.el.currentTime) / Math.max(0.05, meet.at - t), 0.5, 2);
      }
      return;
    }
    if (!meet.set) {
      meet.set = true;
      rise(p, Math.max(t, meet.at), up ? 0.15 : MOOD[p.mood].come);
      fall(on, Math.max(t, meet.at), up ? 0.8 : 2.4, t);
    }
    if (left > 0) return;
    p.el.playbackRate = 1;
    last = {
      from: on.name,
      to: p.name,
      was: bar(on.name, on.el.currentTime) - meet.from + meet.to,
      is: bar(p.name, p.el.currentTime),
    };
    p.begun = true;
    on = p;
    meet = null;
  }

  /* every frame of the page. `menu`: the main menu is open; also while a film is played */
  function frame(G, menu) {
    const ctx = allowed && SOUND.ctx;
    if (!ctx || document.hidden) return;
    if (!bus) open(ctx, SOUND.way);
    const vol = PREFS.now.music,
      t = ctx.currentTime,
      film = LOSS.on,
      low = !film && !menu && (G.paused || G.card);
    /* (and lower under a voice; a calm piece only a little, or the voice stands alone in the silence and seems to shout) */
    bus.gain.setTargetAtTime(
      vol * SOUND.small.music * (low ? 0.6 : 1) * (VOICE.on ? (mood === 'calm' ? 0.7 : 0.5) : 1),
      t,
      VOICE.on ? 0.08 : 0.3
    );
    lid.frequency.setTargetAtTime(low ? 1500 : 18000, t, 0.25);
    if (!vol) {
      for (const p of [...all]) end(p);
      on = meet = null;
      mood = '';
      return;
    }
    let want = film ? 'lost' : menu ? 'menu' : G.S.over ? 'calm' : wish(G.S);
    /* up at once; down when it has stayed a while and is no longer wanted for some seconds */
    if (want !== mood && HIGH[want] < HIGH[mood]) {
      lower = lower || t;
      if (!menu && (t - since < HOLD[mood] || t - lower < HOLD.low)) want = mood;
    } else lower = 0;
    if (want !== mood) turn(ctx, want);
    /* (whatever has stopped a piece — the page was hidden as it took over, a call, another program's sound — it goes on by itself:
       once stopped it was silent for good) */
    if (on && on.begun && !on.dead && !on.over && !on.bad && on.el.paused && t > again) {
      again = t + 1;
      on.el.play().catch(() => {});
    }
    if (meet) return join(ctx);
    /* (faded out for one that never came) */
    if (on && on.dead) on = null;
    if (on && on.ready && !on.begun) {
      on.begun = true;
      on.el.play().catch(() => {});
      rise(on, t, MOOD[on.mood].come);
    }
    if (MOOD[mood].flow && plays(on) && !on.asked && OUT[on.name] && on.el.currentTime > leaves(on.name) - EARLY) {
      on.asked = true;
      meet = { p: piece(ctx, next(mood), mood), flow: true };
      return;
    }
    /* what a shift may want from one moment to the next */
    if (mood === 'calm' && t - since > 10 && !TOUCH.phone)
      for (const m of ['fast', 'battle'])
        if (!ahead[m]) {
          ahead[m] = next(m);
          read(ahead[m]).catch(() => {});
        }
    if (on && !on.over && !on.bad) return;
    /* the piece is over (a film has only one); one that cannot be read is not asked for again and again */
    if (film) return;
    quiet = quiet || t;
    if (t - quiet < (on && on.bad ? 20 : HIGH[mood] ? 0.2 : BREATH)) return;
    end(on);
    quiet = 0;
    on = piece(ctx, next(mood), mood);
  }

  if (allowed)
    document.addEventListener('visibilitychange', () => {
      for (const p of all) {
        if (document.hidden) p.el.pause();
        else if (p.begun && !p.over) p.el.play().catch(() => {});
      }
    });
  return {
    /* what the installed game keeps for when there is no network: a piece or two of each mood, not all 26 MB */
    offline: () => ['main', 'calm1', 'calm3', 'fast1', 'battle1', 'lost'].map(name => `${DIR}${name}.mp3?v=${V}`),
    MOOD,
    GRID,
    OUT,
    HOLD,
    wish,
    bar,
    second,
    fit,
    frame,
    /* for the tests: what is heard now and where in the tune, and how the last one took over (two bars that should be one) */
    get now() {
      const at = on && on.ready ? on.el.currentTime : 0;
      return (
        on && {
          mood,
          name: on.name,
          at,
          bar: GRID[on.name] && bar(on.name, at),
          gain: on.g.gain.value,
          playing: !!plays(on),
        }
      );
    },
    get last() {
      return last;
    },
  };
})();
