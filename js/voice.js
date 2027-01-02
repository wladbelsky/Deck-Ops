'use strict';
/* The voices (stage 11.4): the radio and the ship's loudspeakers spoken aloud. Our own, made on the second PC (assets/voices/SOURCES.md);
   js/voices.js says where each piece lies. Reads the state once a frame and changes nothing.

   - **Only what the player may not have noticed and has not asked for** (the user): a catapult that works again, the first aircraft that comes in;
     not "turning into the wind" to somebody who has just pressed the key, no landings on hold, no "landed". A pilot says that the launch went
     well: that was taken out, and missed.
   - **What is spoken comes out of the radio's log** (`VOICE.of(S, line)`, pure): who says it, which phrase, about which aircraft, and how much it
     matters. A line nobody speaks gives null. Three things are not in the log: a launch window that opens, an aircraft on its approach —
     the first of a group above all —, an attack that is over (`sees`).
   - **One at a time** (`RANK`): what stops the clock (3) goes first and breaks in; what the player should know (2) waits its turn; what can
     be done without (1) is let go when others have more to say. Whatever has waited too long is not said at all.
   - **Put together of pieces**: an aircraft's number out of single digits — each there as it is said at the beginning, in the middle and at
     the end —, then what has happened. Under all of it lies the radio's own hiss (`bed`), or one would hear the joints.
   - An aircraft has the same pilot every time (`PILOTS`, by its number).
   - Faster than 2x what the player should know is spoken, but no take-offs, landings and turns (`PASSING`); with the game paused only what stops the clock. Nothing in the main menu. The music goes down under a
     voice (`VOICE.on`, js/music.js). A speaker's file is read when a shift has begun, and not while the volume is nought. */
const VOICE = (() => {
  const DIR = 'assets/voices/',
    /* the files' own version: raised when they change */
    V = 4,
    PILOTS = ['young', 'woman', 'veteran'],
    /* by how much it matters: s it may wait, s of quiet before it, and how loud it is */
    RANK = {
      1: { wait: 7, quiet: 1, vol: 0.9 },
      2: { wait: 9, quiet: 0.5, vol: 1 },
      3: { wait: 16, quiet: 0.15, vol: 1.2 },
    },
    /* what is over before it has been said when the clock runs fast, and s anything else may wait then */
    PASSING = /^(first|into|away|tank|room)#?$/,
    HURRY = 5,
    /* who speaks over the radio does not shout on a calm deck ("very loud over calm music": the user): how loud, when the deck's din is as small and as
       great as this; what stops the clock is never said softly, though the deck is still then */
    SPEAK = { calm: 0.65, loud: 1.2, from: 0.012, to: 0.1, alarm: 1.05 },
    /* s an alarm is heard before somebody speaks (js/sound.js); s between two digits, and between a number and what follows */
    ALARM = 1.1,
    /* s after the end of the stroke a pilot says so: the catapult is loud until then */
    CLIMB = 1.6,
    /* (two digits run into each other a little, as they do in speech) */
    GAP = { digit: -0.02, word: 0.01 },
    /* s before the ramp an approach is told; s without a landing after which one is the first of a group again */
    FINAL = 38,
    GROUP = 170,
    /* measured (2027-01-02, loudness as BS.1770 has it): the game is at some -24 between two blows and at -16 in its loudest tenth; a voice at -21
       stands over what is lowered under it. At 2.4 it was at -14, louder than an attack ("really much louder than everything": the user) */
    LOUD = 1.05;

  /* ---- what a line of the log is, spoken: [what it looks like, who, which phrase, how much it matters]. `#`: an aircraft's number goes before it.
     Of several that fit the first one counts ---- */
  const LINES = [
    /* what stops the clock */
    [/^FIRE ON DECK/, 'boss', 'fire', 3],
    [/^COLLISION/, 'boss', 'crash', 3],
    [/^MAN OVERBOARD/, 'bridge', 'overboard', 3],
    [/^EMERGENCY FUEL: (\d+)/, 'marshal', 'emergency#', 3],
    [/^AIRCRAFT LOST/, 'combat', 'lost', 3],
    [/^MISSILES? INBOUND|^\d+ MISSILES INBOUND/, 'combat', 'missiles', 3],
    [/TORPEDOES IN THE WATER|^Torpedoes in the water/, 'combat', 'torpedoes', 3],
    [/TORPEDO IN THE WATER/, 'combat', 'torpedo', 3],
    [/^SHIP HIT/, 'bridge', 'hit', 3],
    [/^INTERCEPT:/, 'combat', 'intercept', 3],
    [/^FAST BOATS:/, 'combat', 'boats', 3],
    [/^SUBMARINE:/, 'combat', 'sub', 3],
    [/^CAS:/, 'combat', 'cas', 3],
    [/^COMBAT RESCUE:.* pilot$/, 'combat', 'rescue', 3],
    [/^RESCUE ESCORT:/, 'combat', 'csar', 3],
    [/^MEDEVAC: (a|an|one) /, 'combat', 'medevac', 3],
    [/^[A-Z][A-Z -]+: .*(L|l)aunch .* within /, 'combat', 'urgent', 3],
    /* what the player should know */
    [/^(\d+) waved off: no wind/, 'paddles', 'nowind', 2],
    [/^(\d+) waved off/, 'paddles', 'foul', 2],
    [/^(\d+) bolter/, 'paddles', 'bolter', 2],
    [/^(\d+) burst a tire/, 'deck', 'tire#', 2],
    [/^(\d+) landed with a hung weapon/, 'pilot', 'hung#', 2],
    [/^(\d+) has an engine fault/, 'deck', 'fault#', 2],
    [/^(\d+) is low on fuel.* diverted ashore/, 'marshal', 'divert#', 2],
    [/^(\d+) is low on fuel/, 'pilot', 'low#', 2],
    [/^(\d+) waits on the landing area/, 'deck', 'waits#', 2],
    [/^(\d+) was damaged by the fire/, 'deck', 'scorched#', 2],
    [/^(\d+) missed /, 'deck', 'missed#', 2],
    [/^Catapult ([1-4]) is out of order/, 'deck', 'cat', 2],
    [/^Elevator ([1-4]) is out of order/, 'deck', 'lift', 2],
    [/^Out of sea room/, 'bridge', 'noroom', 2],
    [/^Man rescued/, 'bridge', 'rescued', 2],
    [/^The fire is out/, 'boss', 'fireout', 2],
    [/^No tanker for these/, 'marshal', 'notanker', 2],
    [/^ESCORT SUNK/, 'combat', 'sunk', 2],
    [/^An escort was hit/, 'combat', 'escorthit', 2],
    [/^The escorts stopped/, 'combat', 'escorts', 2],
    [/^Alert 5:/, 'combat', 'alert', 2],
    [/^Supply helicopter lands/, 'bridge', 'supply', 2],
    [/^Aircraft on deck are icing/, 'bridge', 'ice', 2],
    [/^Shift over/, 'boss', 'over', 2],
    [/^Catapult ([1-4]) is working/, 'deck', 'catok', 2],
    [/^Elevator ([1-4]) is working/, 'deck', 'liftok', 2],
    [/^(\d+) needs repair in the hangar/, 'deck', 'below#', 2],
    [/^(\d+) needs repair/, 'deck', 'repair#', 2],
    [/^(\d+) is repaired/, 'deck', 'fixed#', 2],
    [/^(\d+) is refueling/, 'marshal', 'tank#', 2],
    /* (the bridge's own turns: `asked`) */
    [/^The ship is turning into/, 'bridge', 'into', 2],
    [/^The ship is turning away/, 'bridge', 'away', 2],
    /* what can be done without */
    [/^(\d+) (launched|took off)/, 'pilot', 'airborne#', 1],
    [/^(\d+): weapon made safe/, 'deck', 'safe#', 1],
    [/^(\d+) is flying in from shore/, 'marshal', 'shore#', 1],
    [/aircraft returning|^(Landings \d+: )?\d+ is returning/, 'marshal', 'returning', 1],
    [/^Landings delayed by the search/, 'marshal', 'delay', 1],
    [/^Sea room is available/, 'bridge', 'room', 1],
    [/^Supplies delivered/, 'bridge', 'supplied', 1],
    [/^Pilots are boarding/, 'boss', 'pilots', 1],
  ];
  /* how a mission went, by its name ("mission successful" alone sounded as if the game were won: the user): the names of js/mission.js, `KINDS`, and the
     ships' own. Who holds a station is on patrol */
  const ENDED = /^([A-Z][\w -]*?) (successful|partly successful|failed)\b/,
    HOW = { successful: 'ok', 'partly successful': 'part', failed: 'bad' },
    DID = {
      ...{ Intercept: 'intercept', 'Boat hunt': 'boats', 'Submarine hunt': 'sub', 'Combat rescue': 'rescue' },
      ...{ Medevac: 'medevac', 'Landing cover': 'cover', 'Massed strike': 'wave', 'Flagship strike': 'flagship' },
      ...{ 'On station': 'patrol', Evacuation: 'evac', Airlift: 'airlift', 'Rescue escort': 'csar', CAS: 'cas' },
      ...{ 'Early warning': 'aew', SEAD: 'sead', Jamming: 'jam', Escort: 'escort', Recon: 'recon' },
      ...{ 'Anti-ship': 'antiship', Strike: 'strike', Patrol: 'patrol', Tanker: 'tanker', 'Alert 5': 'alert' },
    };
  /* what the player has asked for needs no telling: the ship turns by itself only when the bridge does that job (js/handler.js, `HELP`), and an
     aircraft goes to the tanker by itself only when it could not land a moment ago */
  function asked(S, line, key) {
    if (key === 'into' || key === 'away') return !(S.help && S.help.bridge && S.ship && !S.ship.mine);
    if (key !== 'tank#') return false;
    const was = S.log[S.log.indexOf(line) - 1];
    return !(was && was.t === line.t && parseInt(was.text, 10) === parseInt(line.text, 10));
  }
  /* → { who, key, n: an aircraft's number or 0, rank, by: whom it is about } or null */
  function of(S, line) {
    const did = ENDED.exec(line.text);
    if (did && DID[did[1]]) return say('combat', DID[did[1]] + HOW[did[2]], 0, 2);
    for (const [re, who, key, rank] of LINES) {
      const m = re.exec(line.text);
      if (!m) continue;
      if (asked(S, line, key)) return null;
      const no = Number(m.find((g, i) => i && /^\d+$/.test(g || ''))) || 0;
      /* (the catapults and the elevators are told apart by the phrase itself) */
      if (/^(cat|lift)/.test(key)) return { who, key: key + no, n: 0, rank, by: 0 };
      const one = key === 'missiles' && /^(1 )?MISSILE INBOUND/.test(line.text);
      return say(who, one ? 'missile' : key, no, rank);
    }
    return null;
  }
  function say(who, key, no, rank) {
    return { who: who === 'pilot' ? PILOTS[no % 3] : who, key, n: key.endsWith('#') ? no : 0, rank, by: no };
  }
  /* the ways there are to say it: the names of their pieces */
  const WAYS = {};
  for (const who in VOICES)
    for (const name in VOICES[who]) {
      const m = /^([a-z]+\d?)([_-])\d$/.exec(name);
      if (m) ((WAYS[who] = WAYS[who] || {})[m[1] + (m[2] === '_' ? '#' : '')] ||= []).push(name);
    }
  /* a message as its pieces, one after another: [{ name, after: s of silence before it }] */
  function pieces(m) {
    const ways = WAYS[m.who][m.key];
    if (!ways) return null;
    /* (they take turns, and do not begin with the same one in every shift) */
    const k = m.who + m.key;
    turn[k] = turn[k] === undefined ? Math.floor(Math.random() * ways.length) : turn[k] + 1;
    const out = [],
      no = m.n ? String(m.n) : '';
    [...no].forEach((d, i) =>
      out.push({ name: 'd' + d + (i === 0 ? 0 : i === no.length - 1 ? 2 : 1), after: i ? GAP.digit : 0 })
    );
    out.push({ name: ways[turn[k] % ways.length], after: no ? GAP.word : 0 });
    return out;
  }
  const turn = {};

  /* ---- the files ---- */
  const files = new Map();
  let low = null;
  function read(ctx, who) {
    const f = files.get(who);
    if (f) return f.buf;
    const w = { buf: null, bad: false };
    files.set(who, w);
    /* (decoded at the rate they were made with they take a third of the memory: all nine 26 MB) */
    try {
      low = low || new OfflineAudioContext(1, 1, 16000);
    } catch {
      low = ctx;
    }
    fetch(`${DIR}${who}.mp3?v=${V}`)
      .then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.status))))
      .then(b => low.decodeAudioData(b))
      .then(b => (w.buf = b))
      .catch(() => (w.bad = true));
    return null;
  }

  /* ---- speaking ---- */
  let bus = null,
    /* who speaks: { m, end (the context's time), g, srcs } */
    on = null,
    free = 0,
    queue = [];
  const spoken = [],
    last = {};
  function begin(ctx, m, t) {
    const buf = read(ctx, m.who),
      list = buf && pieces(m);
    if (!list) return false;
    const g = ctx.createGain(),
      srcs = [],
      all = VOICES[m.who],
      put = (name, at, loop) => {
        const s = ctx.createBufferSource(),
          [from, long] = all[name];
        s.buffer = buf;
        if (loop) {
          s.loop = true;
          s.loopStart = from;
          s.loopEnd = from + long;
          s.connect(g);
          s.start(at, from + Math.random() * long);
        } else {
          s.connect(g);
          s.start(at, from, long);
        }
        srcs.push(s);
        return at + long;
      };
    const vol = RANK[m.rank].vol;
    g.gain.value = vol;
    g.connect(bus);
    /* (a radio is switched on a moment before the first word) */
    let end = t + (all.bed ? 0.12 : 0);
    for (const p of list) end = put(p.name, end + p.after);
    if (all.bed) {
      put('bed', t, true);
      end += 0.14;
      g.gain.setValueAtTime(vol, end - 0.03);
      g.gain.linearRampToValueAtTime(0, end);
    }
    for (const s of srcs) s.stop(end + 0.05);
    srcs[srcs.length - 1].onended = () => g.disconnect();
    on = { m, end, g, srcs };
    spoken.push({ who: m.who, key: m.key, n: m.n, says: list.map(p => p.name), t, end });
    if (spoken.length > 60) spoken.shift();
    last[m.key + m.by] = t;
    return true;
  }
  function hush(ctx) {
    if (!on) return;
    const t = ctx.currentTime;
    on.g.gain.cancelScheduledValues(t);
    on.g.gain.setTargetAtTime(0, t, 0.02);
    for (const s of on.srcs) s.stop(t + 0.12);
    on = null;
  }
  function add(ctx, m, late) {
    if (!m || !WAYS[m.who] || !WAYS[m.who][m.key]) return;
    const t = ctx.currentTime;
    /* (the same again so soon — an aircraft that still waits, one missile after another) */
    if (t - (last[m.key + m.by] ?? -1e9) < 25 && m.rank < 3) return;
    /* of two things about one aircraft at the same moment the one that matters more: it has landed, and it has burst a tire */
    const twin = m.by && queue.find(q => q.by === m.by && t - q.t < 1);
    if (twin && twin.rank >= m.rank) return;
    if (twin) queue.splice(queue.indexOf(twin), 1);
    if (queue.some(q => q.key === m.key && q.by === m.by)) return;
    queue.push({ ...m, t, due: t + (late || 0) });
  }

  /* ---- what has happened ---- */
  const was = { S: null, line: null, t: 0, raid: false, final: new Map(), group: -1e9 };
  /* on the approach: seconds from the ramp, and not taken out of it by a hold */
  const comes = (S, a) =>
    !a.helo && (a.state === 'final' || (a.state === 'inbound' && !S.marshal)) && a.eta - S.t < FINAL && a.eta > S.t;
  function reset(S) {
    Object.assign(was, { S, line: S.log[S.log.length - 1] || null, t: S.t, raid: !!(S.raid && S.raid.told) });
    was.final.clear();
    /* (whoever is on the approach already has been seen) */
    was.group = -1e9;
    for (const a of S.ac) if (comes(S, a)) (was.final.set(a.id, a.passes), (was.group = S.t));
    queue = [];
  }
  function hears(ctx, S) {
    const log = S.log,
      at = was.line ? log.lastIndexOf(was.line) : -1;
    /* (the state was put back: what it says has been said) */
    if (was.line && at < 0) return reset(S);
    for (const l of log.slice(at + 1)) {
      const m = of(S, l);
      if (m && m.key === 'bolter' && Math.random() < 0.4) add(ctx, say('paddles', 'bolter#', m.by, 2));
      else add(ctx, m, !m ? 0 : m.rank === 3 ? ALARM : m.key === 'airborne#' ? CLIMB : 0);
    }
    was.line = log[log.length - 1] || null;
  }
  function sees(ctx, S) {
    for (const ev of S.events)
      if (
        !ev.alert &&
        !ev.box &&
        ev.open > was.t &&
        ev.open <= S.t &&
        S.ac.some(a => a.event === ev.n && !SIM.flown(a))
      )
        add(ctx, say('boss', 'open', 0, 2));
    const told = !!(S.raid && S.raid.told);
    if (was.raid && !told) add(ctx, say('combat', 'clear', 0, 2));
    was.raid = told;
    for (const a of S.ac) {
      /* (once for each time it comes in: after a bolter again) */
      if (a.state !== 'inbound' && a.state !== 'final') was.final.delete(a.id);
      if (!comes(S, a) || was.final.get(a.id) === a.passes) continue;
      was.final.set(a.id, a.passes);
      /* the first of a group is what a player who is busy elsewhere misses; the others tell it themselves, or the signal officer does */
      const first = S.t - was.group > GROUP,
        heli = !!TYPES[a.type].heli;
      was.group = S.t;
      if (first) add(ctx, say('marshal', 'first#', a.modex, 2));
      else add(ctx, say(heli || was.final.size % 2 ? 'pilot' : 'paddles', 'final#', a.modex, 1));
    }
    was.t = S.t;
  }

  let near = SPEAK.calm;
  function speakUp() {
    const k = clamp(Math.log(SOUND.din / SPEAK.from + 1e-9) / Math.log(SPEAK.to / SPEAK.from), 0, 1);
    near = Math.max(lerp(SPEAK.calm, SPEAK.loud, k), on && on.m.rank === 3 ? SPEAK.alarm : 0);
  }

  /* every frame of the page. `menu`: the main menu is open, or a film is played */
  function frame(G, menu) {
    const ctx = SOUND.state !== 'off' && SOUND.ctx;
    if (!ctx || document.hidden) return;
    const S = G.S,
      t = ctx.currentTime,
      vol = PREFS.now.voices;
    if (!bus) {
      bus = ctx.createGain();
      bus.connect(SOUND.way);
    }
    speakUp();
    bus.gain.setTargetAtTime(vol * LOUD * SOUND.small.voices * near, t, 0.12);
    if (on && t >= on.end) {
      free = on.end;
      on = null;
    }
    /* (the end card comes with "Shift over") */
    const shut = menu || !vol || G.skip || (G.card && !(G.card === 'end' && S.over));
    if (shut) {
      if (menu || !vol) hush(ctx);
      was.S = null;
      queue = [];
      return;
    }
    for (const who in VOICES) read(ctx, who);
    if (was.S !== S) reset(S);
    hears(ctx, S);
    sees(ctx, S);
    const fast = G.speed > 2,
      least = S.over ? 2 : G.paused ? 3 : fast ? 2 : 1;
    queue = queue.filter(
      m =>
        m.rank >= least &&
        t - m.due < (fast && m.rank < 3 ? HURRY : RANK[m.rank].wait) &&
        !(fast && PASSING.test(m.key))
    );
    const ready = queue.filter(m => t >= m.due).sort((a, b) => b.rank - a.rank || a.t - b.t),
      m = ready[0];
    if (!m) return;
    if (on) {
      if (m.rank < 3 || on.m.rank >= 3) return;
      hush(ctx);
      free = 0;
    }
    if (t - free < RANK[m.rank].quiet) return;
    if (begin(ctx, m, t + 0.02)) queue.splice(queue.indexOf(m), 1);
    else if (files.get(m.who).bad) queue.splice(queue.indexOf(m), 1);
  }

  /* how loud it is now: the volume has just been set (js/menu.js) */
  function test(tries = 60) {
    const ctx = SOUND.state !== 'off' && SOUND.ctx;
    if (!ctx || !PREFS.now.voices) return;
    if (!bus) {
      bus = ctx.createGain();
      bus.connect(SOUND.way);
    }
    bus.gain.value = PREFS.now.voices * LOUD * SOUND.small.voices;
    hush(ctx);
    if (!begin(ctx, { who: 'paddles', key: 'final#', n: 207, by: 0, rank: 1 }, ctx.currentTime + 0.05) && tries)
      setTimeout(test, 50, tries - 1);
  }

  return {
    of,
    frame,
    test,
    PILOTS,
    LINES,
    DID,
    WAYS,
    offline: () => Object.keys(VOICES).map(who => `${DIR}${who}.mp3?v=${V}`),
    /* somebody is speaking (js/music.js is lower then) */
    get on() {
      return !!on;
    },
    /* for the tests: what has been said, what waits */
    spoken,
    get queue() {
      return queue.map(({ who, key, n, rank }) => ({ who, key, n, rank }));
    },
  };
})();
