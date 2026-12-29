'use strict';
/* What is heard on deck: recordings of real aircraft, ships and machines (js/sounds.js, assets/audio/SOURCES.md).
   Reads the state once a frame and changes nothing.

   - Every sound has its cause in the picture. In 3D it comes from where the thing is drawn: nearer the camera it is
     louder and brighter, and it is heard from its side. On the plan all of it is even and quieter.
   - **The deck is loud at moments, not always**: under a launch or a landing lie some 15 dB of quiet. The beds and
     the engines at idle are kept low for that (`KIND`, `ONCE`, `beds`; tools/sound/record.js records the game to
     measure it).
   - What goes on (`wanted`): engines, rotors, tugs, elevators, each a loop at a place; of many of one kind the few
     that are heard best. Under them the sea, the ship and the wind (`beds`).
   - What happens once (`happens`): a stroke, the wires, one that goes around, chains. Told by comparing the states
     with those of the frame before. A landing is begun early: the recording has the approach in it (`SOUNDS.at`).
   - At 1x and 2x everything, faster than that only the beds. Paused, or under a card, the deck is still and the sea
     is far away. Nothing before the first touch, nothing while the page is hidden, and a loop's file is asked for when
     it is to be heard for the first time.
   - Not under automation, unless `?sound=1` asks for it; `?sound=0` never. */
const SOUND = (() => {
  const DIR = 'assets/audio/',
    VER = (/[?&]v=(\d+)/.exec((document.currentScript && document.currentScript.src) || '') || [0, 1])[1],
    asked = new URLSearchParams(location.search).get('sound'),
    allowed = asked ? asked !== '0' : !navigator.webdriver;
  /* of each kind at most so many at once; how far off, in m, it is half as loud; how loud it is */
  const KIND = {
      idle: { most: 3, half: 45, vol: 0.34 },
      idle35: { most: 2, half: 45, vol: 0.36 },
      power: { most: 3, half: 170, vol: 0.8 },
      props: { most: 2, half: 60, vol: 0.45 },
      rotor: { most: 2, half: 75, vol: 0.6 },
      tug: { most: 2, half: 22, vol: 0.35 },
      lift: { most: 2, half: 40, vol: 0.45 },
    },
    ONCE = {
      stroke: { of: ['stroke1', 'stroke2'], half: 150, vol: 1.8 },
      trap: { of: ['trap1', 'trap2'], half: 140, vol: 1.35 },
      trap35: { of: ['trap3'], half: 140, vol: 1.35 },
      flyby: { of: ['flyby'], half: 200, vol: 1.4 },
      steam: { of: ['steam'], half: 40, vol: 0.5 },
      chain: { of: ['chain1', 'chain2', 'chain3'], half: 14, vol: 0.5 },
    },
    /* on the plan: how loud, and what is left of the highs */
    PLAN = { gain: 0.3, cut: 6500 },
    /* s in which a thing's loop comes and goes; and the deck as a whole */
    EASE = 0.35,
    FADE = 0.25;
  let ctx = null,
    out = null,
    works = null,
    air = null,
    touched = false;
  const files = new Map(),
    loops = new Map(),
    was = { S: null, states: new Map(), trap: new Map() };

  /* ---- the files ---- */
  /* what is decoded, or null while it is not (or never will be) here */
  function sound(name) {
    const f = files.get(name);
    if (f) return f.buf;
    const w = { buf: null, bad: false };
    files.set(name, w);
    fetch(`${DIR}${name}.mp3?v=${VER}`)
      .then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.status))))
      .then(b => ctx.decodeAudioData(b))
      .then(b => (w.buf = b))
      .catch(() => (w.bad = true));
    return null;
  }

  /* ---- the ear ---- */
  const ear = { on: false, x: 0, y: 0, z: 0, rx: 1, rz: 0 };
  function listen(three) {
    ear.on = three;
    if (!three) return;
    const C = DECK3D.C,
      c = Math.cos(C.el);
    ear.x = C.tgt.x + C.d * c * Math.cos(C.az);
    ear.y = C.tgt.y + C.d * Math.sin(C.el);
    ear.z = C.tgt.z + C.d * c * Math.sin(C.az);
    /* to the right of who looks from there at the point */
    ear.rx = Math.sin(C.az);
    ear.rz = -Math.cos(C.az);
  }
  /* how something at a place (m: x along the deck, y up, z to starboard) is heard → { gain, pan, cut } */
  function heard(p, half) {
    if (!ear.on) return { gain: PLAN.gain, pan: clamp((p.x - 166) / 260, -0.6, 0.6), cut: PLAN.cut };
    const dx = p.x - ear.x,
      dy = p.y - ear.y,
      dz = p.z - ear.z,
      d = Math.hypot(dx, dy, dz) || 1,
      side = (dx * ear.rx + dz * ear.rz) / d;
    return { gain: half / (half + d), pan: 0.75 * side * clamp(d / 25, 0, 1), cut: 700 + 17000 * Math.exp(-d / 320) };
  }

  /* ---- the graph ---- */
  function open() {
    touched = true;
    if (!ctx) {
      const A = window.AudioContext || window.webkitAudioContext;
      if (!A) return;
      ctx = new A();
      /* two launches and a landing at once are held under full scale */
      out = ctx.createDynamicsCompressor();
      out.threshold.value = -9;
      out.knee.value = 6;
      out.ratio.value = 12;
      out.attack.value = 0.004;
      out.release.value = 0.3;
      out.connect(ctx.destination);
      works = bus();
      air = bus();
    }
    if (ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {});
  }
  function bus() {
    const g = ctx.createGain();
    g.gain.value = 0;
    g.connect(out);
    return g;
  }
  function voice(name, to, place) {
    const buf = sound(name);
    if (!buf) return null;
    const v = { src: ctx.createBufferSource(), g: ctx.createGain(), name };
    v.src.buffer = buf;
    v.g.gain.value = 0;
    if (place) {
      v.lp = ctx.createBiquadFilter();
      v.lp.type = 'lowpass';
      v.pan = ctx.createStereoPanner();
      v.src.connect(v.lp).connect(v.pan).connect(v.g).connect(to);
    } else v.src.connect(v.g).connect(to);
    return v;
  }
  function toward(v, h, vol, rate, ease) {
    const t = ctx.currentTime;
    v.g.gain.setTargetAtTime(h.gain * vol, t, ease);
    if (v.lp) {
      v.lp.frequency.setTargetAtTime(h.cut, t, 0.1);
      v.pan.pan.setTargetAtTime(h.pan, t, 0.1);
    }
    v.src.playbackRate.setTargetAtTime(rate, t, 0.3);
  }
  function drop(key, v) {
    loops.delete(key);
    v.g.gain.setTargetAtTime(0, ctx.currentTime, EASE);
    v.src.stop(ctx.currentTime + EASE * 6);
    v.src.onended = () => v.g.disconnect();
  }
  /* a loop that goes on as long as it is wanted: `key` is whose it is */
  function hold(key, name, h, vol, rate, ease, to) {
    let v = loops.get(key);
    if (v && v.name !== name) {
      drop(key, v);
      v = null;
    }
    if (!v) {
      v = voice(name, to, to === works);
      if (!v) return;
      const [a, b] = SOUNDS[name].loop;
      v.src.loop = true;
      v.src.loopStart = a;
      v.src.loopEnd = b;
      v.src.playbackRate.value = rate;
      if (v.lp) {
        v.lp.frequency.value = h.cut;
        v.pan.pan.value = h.pan;
      }
      /* (two of a kind are not at the same point of the recording) */
      v.src.start(0, a + Math.random() * (b - a));
      loops.set(key, v);
    }
    toward(v, h, vol, rate, ease);
  }
  /* once: `skip` s of its beginning are left out, or it waits so long when that is less than nothing */
  const played = {};
  function once(kind, p, skip, vol) {
    const K = ONCE[kind],
      name = K.of[Math.floor(Math.random() * K.of.length)],
      v = voice(name, works, true);
    if (!v) return;
    played[kind] = (played[kind] || 0) + 1;
    const h = heard(p, K.half),
      from = SOUNDS[name].at + skip,
      t = ctx.currentTime + Math.max(0, -from);
    v.lp.frequency.value = h.cut;
    v.pan.pan.value = h.pan;
    v.g.gain.setValueAtTime(0, t);
    v.g.gain.linearRampToValueAtTime(h.gain * K.vol * (vol || 1), t + 0.04);
    v.src.playbackRate.value = 0.96 + Math.random() * 0.08;
    v.src.start(t, Math.max(0, from));
    v.src.onended = () => v.g.disconnect();
  }

  /* ---- what is to be heard ---- */
  const JET = { fa18e: 'idle', fa18f: 'idle', ea18g: 'idle', f35c: 'idle35', e2d: 'props' },
    HELI = { mh60s: 1, mh60: 1 };
  /* where an aircraft is: as it is drawn in 3D, also in the air near the ship; on the plan where the rules have it */
  function place(S, a) {
    const p = ear.on ? DECK3D.at(a.id) : null;
    if (p) return p;
    return ear.on || ['airborne', 'inbound', 'diverted', 'lost', 'hangar'].includes(a.state)
      ? null
      : { x: a.x, y: 0, z: a.y };
  }
  function wanted(S) {
    const L = [],
      add = (key, name, p, vol, rate) => p && L.push({ key, name, p, vol, rate: rate || 1 });
    for (const a of S.ac) {
      if (a.dead) continue;
      const p = place(S, a),
        /* (no two engines turn quite alike) */
        own = 0.96 + ((a.id * 37) % 9) / 100;
      if (!p) continue;
      if (HELI[a.type]) {
        const up = a.state === 'spool' ? clamp(1 - (a.until - S.t) / SIM.K.SPOOL, 0, 1) : 1;
        if (['spool', 'hover', 'settle', 'airborne', 'inbound'].includes(a.state) || (a.helo && a.state === 'parked'))
          add(a.id, 'rotor', p, 0.35 + 0.65 * up, 0.72 + 0.28 * up);
        continue;
      }
      const idle = JET[a.type] || 'idle',
        prop = idle === 'props';
      if (['stroke', 'final', 'rollout', 'airborne', 'inbound'].includes(a.state)) {
        /* (a landing's own recording has its engines) */
        const k = a.state === 'final' ? 0.4 : a.state === 'rollout' ? 0.55 : 1;
        add(a.id, prop ? 'props' : 'power', p, k * (prop ? 1.4 : 1), prop ? 1.12 : own);
      } else if (a.pilot && ['moving', 'parked', 'hookup', 'ready', 'trapped'].includes(a.state) && !a.tug)
        add(
          a.id,
          idle,
          p,
          a.state === 'parked' ? 0.45 : a.state === 'moving' ? 1 : 0.85,
          own * (a.state === 'ready' ? 1.06 : 1)
        );
    }
    for (const a of S.ac)
      if (a.tug && a.tow >= 0 && a.state === 'moving') {
        const p = SIM.tugAt(S, a.tow, {});
        add('t' + a.tow, 'tug', { x: p.x, y: 1, z: p.y }, 1, 1.05);
      }
    for (const id in S.lift) {
      const N = DECK.nodes[id],
        phase = S.lift[id].phase;
      if (phase === 'lower' || phase === 'raise')
        add('l' + id, 'lift', { x: N.x, y: -4, z: N.y }, 1, phase === 'raise' ? 1 : 0.94);
    }
    return L;
  }
  /* the few of each kind that are heard best */
  function best(L) {
    const by = {};
    for (const w of L) {
      w.h = heard(w.p, KIND[w.name].half);
      (by[w.name] = by[w.name] || []).push(w);
    }
    return Object.keys(by).flatMap(name =>
      by[name].sort((a, b) => b.h.gain * b.vol - a.h.gain * a.vol).slice(0, KIND[name].most)
    );
  }
  function beds(S, G) {
    const w = SIM.wod(S),
      kt = Math.hypot(w.head, w.cross),
      blow = clamp((kt - 8) / 30, 0, 1),
      /* the sea is far below the deck, and further below an eye that is high up */
      low = ear.on ? clamp(1 - (ear.y - 10) / 260, 0.25, 1) : 0.45,
      gone = ear.on ? clamp(1 - Math.hypot(ear.x - 166, ear.z) / 900, 0.15, 1) : 0.5,
      flat = vol => ({ gain: vol });
    const L = {
      sea: 0.15 * low * (1 + 0.25 * ((S.wx && S.wx.sea) || 0)),
      way: 0.11 * gone,
      wind: 0.17 * blow * (ear.on ? 1 : 0.5),
      masts: ear.on ? 0.14 * blow * blow * gone : 0,
      hangar: ear.on && G.below ? 0.4 : 0,
    };
    for (const k in L) {
      if (L[k] > 0.004) hold(k, k, flat(L[k]), 1, 1, 0.8, air);
      else if (loops.has(k)) drop(k, loops.get(k));
    }
  }
  /* what has happened since the frame before */
  function happens(S, speed) {
    const states = was.states;
    if (was.S !== S) {
      was.S = S;
      states.clear();
      was.trap.clear();
      for (const a of S.ac) states.set(a.id, a.state);
      return;
    }
    for (const a of S.ac) {
      const old = states.get(a.id),
        now = a.state;
      if (now === 'final' && !HELI[a.type] && was.trap.get(a.id) !== a.eta) {
        /* (the recording begins with the approach) */
        const kind = a.type === 'f35c' ? 'trap35' : 'trap',
          left = (a.eta - S.t) / speed,
          lead = SOUNDS[ONCE[kind].of[0]].at;
        if (left <= lead) {
          was.trap.set(a.id, a.eta);
          once(
            kind,
            { x: DECK.LA.touch + 25, y: 1, z: DECK.LA.y(DECK.LA.touch + 25) },
            -left,
            a.type === 'e2d' ? 0.7 : 1
          );
        }
      }
      if (old === now) continue;
      states.set(a.id, now);
      if (now === 'stroke') {
        const c = DECK.cats[a.at],
          at = { x: lerp(c.x, c.ex, 0.4), y: 1, z: lerp(c.y, c.ey, 0.4) };
        once('stroke', at, -0.1, a.type === 'e2d' ? 0.6 : 1);
        once('steam', { x: c.x, y: 1, z: c.y }, -SIM.K.STROKE / speed);
      } else if (old === 'final' && now === 'inbound') once('flyby', { x: 230, y: 25, z: DECK.LA.y(230) }, 0);
      else if (now === 'parked' && (old === 'moving' || old === 'settle'))
        once('chain', { x: a.x, y: 1, z: a.y }, -1.2);
    }
  }

  /* every frame of the page. `menu`: the main menu is open, and what is seen behind it is a film */
  function frame(G, menu) {
    if (!allowed || !touched || !ctx || document.hidden) return;
    const S = G.S,
      vol = PREFS.now.deck;
    listen(!menu && G.three && DECK3D.ready);
    const runs = !menu && !G.paused && !G.card && !G.skip && !S.over,
      all = runs && G.speed <= 2,
      t = ctx.currentTime;
    works.gain.setTargetAtTime(all ? vol : 0, t, FADE);
    air.gain.setTargetAtTime(vol * (runs ? 1 : 0.35), t, FADE * 2);
    if (vol > 0) beds(S, G);
    if (all && vol > 0) {
      /* (what happens once cannot wait for its file: all of those are read as the deck begins to be heard, half a MB) */
      for (const k in ONCE) ONCE[k].of.forEach(sound);
      happens(S, G.speed);
    } else was.S = null; // (nothing of what was missed is made up for)
    const L = all && vol > 0 ? best(wanted(S)) : [],
      keep = new Set(L.map(w => w.key));
    for (const w of L) hold(w.key, w.name, w.h, KIND[w.name].vol * w.vol, w.rate, EASE, works);
    for (const [k, v] of loops) if (!keep.has(k) && !(SOUNDS[v.name].loop && k === v.name && vol > 0)) drop(k, v);
  }

  if (allowed) {
    /* (a touch is a click to the browser only when the finger is lifted) */
    for (const e of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'])
      addEventListener(e, open, { passive: true, capture: true });
    document.addEventListener('visibilitychange', () => {
      if (!ctx) return;
      if (document.hidden) ctx.suspend().catch(() => {});
      else ctx.resume().catch(() => {});
    });
  }
  return {
    frame,
    heard,
    listen,
    /* for the tests: what goes on now, how often each single sound was begun, the files asked for */
    get now() {
      return [...loops].map(([key, v]) => ({ key: String(key), name: v.name, gain: v.g.gain.value }));
    },
    get played() {
      return { ...played };
    },
    get files() {
      return [...files].map(([name, f]) => ({ name, ok: !!f.buf, bad: f.bad }));
    },
    get state() {
      return !allowed ? 'off' : ctx ? ctx.state : 'waits';
    },
  };
})();
