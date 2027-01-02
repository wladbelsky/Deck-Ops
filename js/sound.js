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
   - An attack on the ship is worked out from `S.raid` as js/raid.js draws it: the missiles, her guns, what she and the
     escorts fire, every blast (`attack`). A fire burns where the aircraft stands.
   - **The alarms and the page's clicks have a way out of their own** (`calls`, `PREFS.alarms`): an alarm stops the clock,
     and with it the deck, but it has to be heard. `alarms` compares the counters of the state, at any speed.
   - At 1x and 2x everything, faster than that only the beds. Paused, or under a card, the deck is still and the sea
     is far away. Nothing before the first touch, nothing while the page is hidden, and a loop's file is asked for when
     it is to be heard for the first time.
   - Not under automation, unless `?sound=1` asks for it; `?sound=0` never. */
const SOUND = (() => {
  const DIR = 'assets/audio/',
    /* (the files' own, as the music's: raised when one of them changes. By the game's number all 6 MB were read anew at each push) */
    VER = 107,
    asked = new URLSearchParams(location.search).get('sound'),
    allowed = asked ? asked !== '0' : !navigator.webdriver;
  /* of each kind at most so many at once; how far off, in m, it is half as loud; how loud it is */
  const KIND = {
      idle: { most: 3, half: 55, vol: 0.6 },
      idle35: { most: 2, half: 55, vol: 0.62 },
      power: { most: 3, half: 170, vol: 1.1 },
      props: { most: 2, half: 65, vol: 0.65 },
      /* (heard from far off, before it is seen) */
      rotor: { most: 2, half: 190, vol: 1.1 },
      tug: { most: 2, half: 22, vol: 0.35 },
      lift: { most: 2, half: 40, vol: 0.45 },
      fire: { most: 1, half: 70, vol: 2 },
      /* (a missile that comes in: a jet, higher) */
      missile: { most: 1, half: 160, vol: 0.45, file: 'power' },
    },
    ONCE = {
      stroke: { of: ['stroke1', 'stroke2'], half: 150, vol: 1.45, big: 0.7 },
      trap: { of: ['trap1', 'trap2'], half: 140, vol: 1.35 },
      trap35: { of: ['trap3'], half: 140, vol: 1.35 },
      flyby: { of: ['flyby'], half: 200, vol: 1.4 },
      /* (the same of the one with propellers) */
      strokeProps: { of: ['stroke3'], half: 150, vol: 1.05, big: 0.8 },
      trapProps: { of: ['trap4'], half: 140, vol: 1.3 },
      flybyProps: { of: ['flyby2'], half: 200, vol: 1.1 },
      steam: { of: ['steam'], half: 40, vol: 0.5 },
      chain: { of: ['chain1', 'chain2', 'chain3'], half: 14, vol: 0.5 },
      ignite: { of: ['ignite'], half: 60, vol: 1.2 },
      skid: { of: ['skid'], half: 60, vol: 1 },
      sam: { of: ['sam1', 'sam2'], half: 240, vol: 0.8, big: 0.7 },
      gun: { of: ['burst1', 'burst2', 'burst3'], half: 200, vol: 0.53, big: 0.6 },
      /* (a ship with single large guns: a shot now and then from each) */
      cannon: { of: ['round1', 'round2'], half: 200, vol: 0.9, big: 0.6 },
      round: { of: ['round1', 'round2'], half: 420, vol: 0.53, big: 0.8 },
      blast: { of: ['blast1', 'blast2', 'blast3'], half: 330, vol: 2, big: 0.25 },
      /* (under water: the same, lower and duller) */
      torpedo: { of: ['blast1', 'blast2', 'blast3'], half: 330, vol: 2, big: 0.25, rate: 0.66 },
      boom: { of: ['boom1', 'boom2'], half: 480, vol: 1.3, big: 0.5 },
      /* the film of a ship that is lost (js/loss.js), seen from far off: a fire that goes under, an aircraft that goes into the water */
      hiss: { of: ['steam'], half: 260, vol: 1.1, rate: 0.8 },
      splash: { of: ['wave1', 'wave2', 'wave3', 'wave4'], half: 260, vol: 0.6, rate: 0.9 },
      /* (these through `calls`: they are heard though the clock has stopped) */
      crash: { of: ['crash'], half: 90, vol: 2.4, call: true },
      /* (measured: at 0.4 an alarm was the quietest thing in its own scene, 10 dB under the voice that comes after it) */
      whoop: { of: ['whoop'], flat: 0.6, call: true },
      horn: { of: ['horn'], flat: 0.65, call: true },
      call: { of: ['call'], flat: 0.55, call: true },
      call60: { of: ['call60'], flat: 0.55, call: true },
      buzz: { of: ['buzz'], flat: 0.55, call: true },
      click: { of: ['click1'], flat: 0.35, call: true },
      press: { of: ['click2'], flat: 0.3, call: true },
      wave: { of: ['wave1', 'wave2', 'wave3', 'wave4'], half: 90, vol: 0.35, air: true },
      thunder: { of: ['thunder1', 'thunder2', 'thunder3'], half: 500, vol: 0.9, air: true },
    },
    /* on the plan: how loud, and what is left of the highs */
    PLAN = { gain: 0.3, cut: 6500 },
    /* on a telephone: its own speakers give nothing of what is low, and the quiet parts were lost beside the loud ones (measured with all
       under 400 Hz taken away: the calm music 5 dB less). So what is quiet is louder there, and the deck stays as it is */
    SMALL = PREFS.phone
      ? { music: 1.6, air: 1.5, voices: 1.25, alarms: 1.25 }
      : { music: 1, air: 1, voices: 1, alarms: 1 },
    /* Hz the sounds are kept at there: decoded whole they took 130 MB, more than all the rest of the game; by its speakers nobody hears the difference */
    LOW = 24000,
    /* s in which a thing's loop comes and goes; and the deck as a whole */
    EASE = 0.35,
    FADE = 0.25;
  let ctx = null,
    out = null,
    works = null,
    air = null,
    calls = null,
    heavy = null,
    /* how loud the deck is now (js/voice.js speaks up beside an engine) */
    meter = null,
    touched = false;
  const files = new Map(),
    loops = new Map(),
    was = { S: null, states: new Map(), trap: new Map() };

  /* ---- the files ---- */
  /* what is decoded, or null while it is not (or never will be) here */
  let reader = null;
  function decode(b) {
    if (!reader && PREFS.phone)
      try {
        reader = new OfflineAudioContext(1, 1, LOW);
      } catch {
        /* (not a browser that can: as it is, then) */
      }
    return (reader || ctx).decodeAudioData(b);
  }
  function sound(name) {
    const f = files.get(name);
    if (f) return f.buf;
    const w = { buf: null, bad: false };
    files.set(name, w);
    fetch(`${DIR}${name}.mp3?v=${VER}`)
      .then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.status))))
      .then(decode)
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
  function heard(p, half, big) {
    if (!ear.on) return { gain: PLAN.gain, pan: clamp((p.x - DECK.BOW / 2) / 260, -0.6, 0.6), cut: PLAN.cut };
    const dx = p.x - ear.x,
      dy = p.y - ear.y,
      dz = p.z - ear.z,
      d = Math.hypot(dx, dy, dz) || 1,
      side = (dx * ear.rx + dz * ear.rz) / d;
    return {
      gain: half / (half + d),
      pan: 0.75 * side * clamp(d / 25, 0, 1),
      cut: 700 + 17000 * Math.exp(-d / (big ? 1000 : 320)),
    };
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
      out.threshold.value = -4;
      out.knee.value = 3;
      out.ratio.value = 20;
      out.attack.value = 0.002;
      out.release.value = 0.16;
      /* (a limiter lets the first thousandths of a blow through) */
      const last = ctx.createGain();
      last.gain.value = 0.86;
      out.connect(last).connect(ctx.destination);
      works = bus();
      air = bus();
      calls = bus();
      heavy = bus();
      meter = ctx.createAnalyser();
      meter.fftSize = 2048;
      works.connect(meter);
      heavy.connect(meter);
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
  /* how far down the rest is pushed by something large, and until when */
  let dip = { to: 1, until: 0 };
  function once(kind, p, skip, vol) {
    const K = ONCE[kind],
      name = K.of[Math.floor(Math.random() * K.of.length)],
      v = voice(name, K.call ? calls : K.big ? heavy : K.air ? air : works, !K.flat);
    if (!v) return;
    played[kind] = (played[kind] || 0) + 1;
    const h = K.flat ? { gain: K.flat } : heard(p, K.half, K.big),
      from = SOUNDS[name].at + skip,
      t = ctx.currentTime + Math.max(0, -from);
    if (v.lp) {
      v.lp.frequency.value = h.cut;
      v.pan.pan.value = h.pan;
    }
    /* (what begins with a blow keeps it; what is cut into begins softly) */
    v.g.gain.setValueAtTime(0, t);
    v.g.gain.linearRampToValueAtTime(h.gain * (K.vol || 1) * (vol || 1), t + (SOUNDS[name].at > 0.2 ? 0.04 : 0.002));
    v.src.playbackRate.value = K.flat ? 1 : (K.rate || 1) * (0.96 + Math.random() * 0.08);
    v.src.start(t, Math.max(0, from));
    /* (tools/sound/record.js writes down what was begun when) */
    if (SOUND.heed) SOUND.heed(name, h.gain * (K.vol || 1) * (vol || 1));
    if (K.big && h.gain * K.vol > 0.25 && !(ctx.currentTime < dip.until && dip.to < K.big))
      dip = { to: K.big, until: t + (K.big < 0.5 ? 1.4 : 0.5) };
    v.src.onended = () => v.g.disconnect();
    return v;
  }

  /* ---- what is to be heard ---- */
  /* what an aircraft sounds like: by what it is on its ship, but for the jets with one engine, which have their own */
  const SINGLE = { f35c: 1, a4e: 1 },
    heli = a => !!(a.helo || TYPES[a.type].heli),
    props = a => a.type === DECK.era.wing.eyes;
  /* where an aircraft is: as it is drawn in 3D, also in the air near the ship; on the plan where the rules have it */
  function place(S, a) {
    const p = ear.on ? DECK3D.at(a.id) : null;
    if (p) return p;
    return ear.on || ['airborne', 'inbound', 'diverted', 'lost', 'hangar'].includes(a.state)
      ? null
      : { x: a.x, y: 0, z: a.y };
  }
  /* 0 … 1: the engines run up before the stroke, for one that is about to go: hooked up in a moment, or its window opens */
  const RUN = 7;
  function runUp(S, a) {
    if ((a.state !== 'hookup' && a.state !== 'ready') || !a.pilot || !a.event || a.down || a.order || a.arm < 1)
      return 0;
    const ev = S.events[a.event - 1];
    if (!ev || !SIM.wod(S).ok || S.mob > S.t || (a.state === 'ready' && a.why && !/window/.test(a.why))) return 0;
    const left = Math.max(a.state === 'hookup' ? a.until : S.t, ev.open) - S.t;
    return clamp(1 - left / RUN, 0, 1);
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
      if (heli(a)) {
        const up = a.state === 'spool' ? clamp(1 - (a.until - S.t) / SIM.K.SPOOL, 0, 1) : 1;
        if (['spool', 'hover', 'settle', 'airborne', 'inbound'].includes(a.state) || (a.helo && a.state === 'parked'))
          add(a.id, 'rotor', p, 0.35 + 0.65 * up, 0.72 + 0.28 * up);
        continue;
      }
      const prop = props(a),
        idle = prop ? 'props' : SINGLE[a.type] ? 'idle35' : 'idle',
        up = runUp(S, a);
      if (['stroke', 'final', 'rollout', 'airborne', 'inbound'].includes(a.state)) {
        /* (a landing's own recording has its engines) */
        const k = a.state === 'final' ? 0.4 : a.state === 'rollout' ? 0.55 : 1;
        add(a.id, prop ? 'props' : 'power', p, k * (prop ? 1.4 : 1), prop ? 1.12 : own);
      } else if (up > 0)
        add(a.id, prop ? 'props' : 'power', p, prop ? 0.8 + 0.6 * up : 0.15 + 0.85 * up, (0.78 + 0.22 * up) * own);
      else if (a.pilot && ['moving', 'parked', 'hookup', 'ready', 'trapped'].includes(a.state) && !a.tug)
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
    const f = S.fire && S.ac[S.fire.ac];
    if (f) {
      add('f', 'fire', { x: f.x, y: 2, z: f.y }, 1);
    }
    return L;
  }
  /* the ship under attack: → what goes on, for `wanted` — and what has happened since `from` (s of the shift) */
  let salvo = 0;
  /* the bursts that go on now, by their guns */
  const bursts = new Map();
  /* when the next of each is due, by the context's clock (the guns: by their place) */
  const next = { wave: 0, thunder: 0 };
  /* the guns whose key says no to `still` fall silent */
  function cease(still) {
    for (const [key, v] of bursts) {
      if (still && still(key)) continue;
      v.g.gain.cancelScheduledValues(ctx.currentTime);
      v.g.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
      next[key] = 0;
      bursts.delete(key);
    }
  }
  /* one gun fires burst after burst with hardly a pause (the last second and a half of a file is its echo) */
  function burst(key, p, vol) {
    if (ctx.currentTime < (next[key] || 0)) return;
    const v = once('gun', p, 0, vol);
    if (!v) return;
    bursts.set(key, v);
    next[key] = ctx.currentTime + v.src.buffer.duration / v.src.playbackRate.value - 1.5 + Math.random() * 0.4;
  }
  function attack(S, L, from) {
    const R = S.raid,
      F = S.fleet && S.fleet.shot;
    if (F > from && F <= S.t)
      for (const s of [0, -1.8]) once('sam', { x: DECK.BOW + 90, y: 0, z: 380 * (R ? R.side : 1) }, s);
    if (!R) return cease();
    /* (an attack is known some time before it comes) */
    sound('power');
    let near = null;
    const B = DECK.era.three,
      box = B.boxes.find(([side]) => side === R.side) || B.boxes[0];
    R.shots.forEach((s, i) => {
      /* (nothing is heard of a torpedo until it hits) */
      if (s.torp) {
        const e = s.hit && s.t > from && s.t <= S.t && MISSION.missile(R, i, s.t - 0.01);
        if (e) once('torpedo', e, 0);
        return;
      }
      const p = MISSION.missile(R, i, S.t),
        up = s.t - 5.5;
      if (p) {
        L.push({ key: 'm' + i, name: 'missile', p, vol: 1, rate: 1.3 });
        if (!near || p.d < near.d) near = p;
      }
      if (box && s.sam && !s.hit && up > from && up <= S.t) once('sam', { x: box[1], y: -4, z: 40 * box[0] }, 0);
      if (s.t > from && s.t <= S.t) {
        const e = MISSION.missile(R, i, s.t - 0.01);
        if (e) once(s.hit ? 'blast' : 'boom', e, 0);
      }
    });
    /* the guns of the side it comes from, for as long as there is a missile near enough (the user), and still in the moment
       there is none; those of the escorts it passes, as js/raid.js has them (none over the carrier); and now and then a round of a main gun */
    const open = RAID.open || 1500,
      mine = near && near.d < open ? RAID.guns().filter(g => g[2] * R.side > 0) : [],
      theirs =
        near && ear.on
          ? FLEET.company.filter(
              q => q.ciws.some(p => RAID.free(p, near)) && Math.hypot(q.x - near.x, q.z - near.z) < 1300
            )
          : [];
    cease(key => (key[0] === 'g' ? mine.length : theirs.some(q => key === 'e' + q.i)));
    if (!near) return;
    for (const [x, y, z] of mine.slice(0, 2)) {
      const key = 'g' + Math.round(x);
      if (!B.turrets) burst(key, { x, y, z }, 1);
      else if (ctx.currentTime >= (next[key] || 0) && once('cannon', { x, y, z }, 0))
        next[key] = ctx.currentTime + 1.7 + Math.random() * 1.2;
    }
    for (const q of theirs.slice(0, 2)) burst('e' + q.i, { x: q.x, y: -8, z: q.z }, 1.3);
    const by = ear.on ? FLEET.company.filter(c => c.guns.some(p => RAID.free(p, near))) : [];
    if (by.length && ctx.currentTime > salvo) {
      const c = by[Math.floor(Math.random() * by.length)];
      once('round', { x: c.x, y: -8, z: c.z }, 0);
      salvo = ctx.currentTime + 1.1 + Math.random() * 1.6;
    }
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
  /* under everything: the water, the ship, the wind, the rain. The sea is what is heard when nothing else is going on
     (the user missed it): it is lower only for an eye that is very high up, and beside the hull there is the wash */
  function beds(S, G) {
    const w = SIM.wod(S),
      kt = Math.hypot(w.head, w.cross),
      blow = clamp((kt - 8) / 30, 0, 1),
      rough = (S.wx && S.wx.sea) || 0,
      W = RAIN.at(S.wx, S.t),
      rain = S.wx && S.wx.snow ? 0 : W.fall,
      out = Math.hypot(
        Math.max(0, -ear.x, ear.x - DECK.BOW),
        Math.max(0, Math.abs(ear.z) - 38),
        Math.max(0, ear.y + 6)
      ),
      high = ear.on ? clamp(1 - ear.y / 700, 0.4, 1) : 0.55,
      gone = ear.on ? clamp(1 - out / 900, 0.15, 1) : 0.5,
      flat = vol => ({ gain: vol });
    const L = {
      sea: 0.18 * high,
      rough: 0.15 * high * rough,
      wash: ear.on ? (0.18 * 45) / (45 + out) : 0.02,
      way: 0.07 * gone,
      wind: 0.1 * blow * (ear.on ? 1 : 0.6) * (1 + 0.7 * W.fall),
      masts: ear.on ? 0.12 * blow * blow * gone : 0,
      rain: 0.4 * rain * (ear.on ? 1 : 0.6),
      hangar: ear.on && G.below ? 0.4 : 0,
    };
    for (const k in L) {
      if (L[k] > 0.004) hold(k, k, flat(L[k]), 1, 1, 0.8, air);
      else if (loops.has(k)) drop(k, loops.get(k));
    }
  }
  /* … and now and then: a sea that breaks against the hull, thunder far off in a squall */
  function nowAndThen(S) {
    const t = ctx.currentTime,
      rough = (S.wx && S.wx.sea) || 0,
      side = Math.random() < 0.5 ? -1 : 1;
    if (ear.on && t > next.wave) {
      /* (at the bow more often than along the sides) */
      const x = Math.random() < 0.6 ? DECK.BOW - 11 : 60 + Math.random() * (DECK.BOW - 100);
      if (next.wave) once('wave', { x, y: -17, z: side * (x > DECK.BOW - 33 ? 9 : 34) }, 0, 0.6 + 0.4 * rough);
      next.wave = t + (3 + Math.random() * 6) / (1 + 0.5 * rough);
    }
    const W = RAIN.at(S.wx, S.t);
    if (W.fall > 0) ONCE.thunder.of.forEach(sound);
    if (W.fall < 0.5 || S.wx.snow) next.thunder = t + 12 + Math.random() * 30;
    else if (t > next.thunder) {
      once('thunder', { x: DECK.BOW / 2 + side * 500, y: 300, z: 400 * (Math.random() - 0.5) }, 0);
      next.thunder = t + 35 + Math.random() * 60;
    }
  }
  /* the alarms: whatever the state counts one up for, at any speed and with the clock stopped by it */
  const told = { S: null, alarm: 0, crunches: 0 },
    /* (whatever else stops the clock is an urgent mission) */
    TOLD = [
      [/^(MISSILE|TORPEDO)/, 'whoop'],
      [/^FIRE/, 'horn'],
      [/^(EMERGENCY FUEL|MAN OVERBOARD|AIRCRAFT LOST)/, 'buzz'],
    ];
  function alarms(S) {
    if (told.S !== S) {
      Object.assign(told, { S, alarm: S.alarm, crunches: S.score.crunches });
      return;
    }
    if (S.score.crunches > told.crunches) {
      const a = S.ac[Number(Object.keys(S.touch).pop()?.split(/\D+/)[0])] || S.ac.find(a => a.down && SIM.onDeck(a)),
        p = a ? { x: a.x, y: 1, z: a.y } : { x: DECK.BOW / 2, y: 1, z: 0 };
      once('crash', p, 0);
    }
    if (S.alarm > told.alarm) {
      const l = S.log.filter(l => l.tone === 'bad').pop();
      const kind = (TOLD.find(([re]) => l && re.test(l.text)) || [0, 'call'])[1];
      once((DECK.era.sounds || {})[kind] || kind, null, 0);
    }
    told.alarm = S.alarm;
    told.crunches = S.score.crunches;
  }
  /* what has happened since the frame before */
  function happens(S, speed) {
    const states = was.states;
    if (was.S !== S) {
      was.S = S;
      was.fire = S.fire;
      states.clear();
      was.trap.clear();
      for (const a of S.ac) states.set(a.id, a.state);
      return;
    }
    if (S.fire && !was.fire) once('ignite', { x: S.ac[S.fire.ac].x, y: 2, z: S.ac[S.fire.ac].y }, 0);
    was.fire = S.fire;
    for (const a of S.ac) {
      const old = states.get(a.id),
        now = a.state;
      if (now === 'final' && !heli(a) && was.trap.get(a.id) !== a.eta) {
        /* (the recording begins with the approach) */
        const kind = props(a) ? 'trapProps' : SINGLE[a.type] ? 'trap35' : 'trap',
          left = (a.eta - S.t) / speed,
          lead = SOUNDS[ONCE[kind].of[0]].at;
        if (left <= lead) {
          was.trap.set(a.id, a.eta);
          once(kind, { x: DECK.LA.touch + 25, y: 1, z: DECK.LA.y(DECK.LA.touch + 25) }, -left);
        }
      }
      if (old === now) continue;
      states.set(a.id, now);
      if (now === 'stroke') {
        const c = DECK.cats[a.at],
          at = { x: lerp(c.x, c.ex, 0.4), y: 1, z: lerp(c.y, c.ey, 0.4) };
        once(props(a) ? 'strokeProps' : 'stroke', at, -0.1);
        once('steam', { x: c.x, y: 1, z: c.y }, -SIM.K.STROKE / speed);
      } else if (now === 'rollout' && a.tire) once('skid', { x: a.x + 40, y: 1, z: a.y }, -0.7);
      else if (old === 'final' && now === 'inbound')
        once(props(a) ? 'flybyProps' : 'flyby', { x: DECK.BOW * 0.7, y: 25, z: DECK.LA.y(DECK.BOW * 0.7) }, 0);
      else if (now === 'parked' && (old === 'moving' || old === 'settle'))
        once('chain', { x: a.x, y: 1, z: a.y }, -1.2);
    }
  }

  /* how loud it is now: a volume has just been set (js/menu.js). The deck says it with a helicopter's blades (the user's choice), as loud as
     from the usual place of the camera; the alarms and clicks with the menu's own click. By a way of its own, as the deck is still then */
  const TEST = { deck: { name: 'rotor', vol: 0.55, sec: 1.5 }, alarms: { name: 'click2', vol: ONCE.press.flat } };
  let trial = null;
  function test(k) {
    if (!allowed || !ctx || !TEST[k]) return;
    const T = TEST[k],
      mine = {},
      gain = T.vol * PREFS.now[k] * (k === 'alarms' ? SMALL.alarms : 1);
    if (trial && trial.v) trial.v.g.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
    trial = mine;
    const begin = left => {
      if (trial !== mine || !gain) return;
      const v = (mine.v = voice(T.name, out));
      /* (the first time its file has to be read) */
      if (!v) return void (left && setTimeout(begin, 50, left - 1));
      const t = ctx.currentTime;
      /* (what is cut out of a loop begins softly) */
      v.g.gain.setValueAtTime(T.sec ? 0 : gain, t);
      if (T.sec) v.g.gain.linearRampToValueAtTime(gain, t + 0.12);
      v.src.start(t, (SOUNDS[T.name].loop || [SOUNDS[T.name].at])[0]);
      if (T.sec) {
        v.g.gain.setTargetAtTime(0, t + T.sec, 0.16);
        v.src.stop(t + T.sec + 1);
      }
      v.src.onended = () => v.g.disconnect();
      played['test-' + k] = (played['test-' + k] || 0) + 1;
      if (SOUND.heed) SOUND.heed(T.name, gain);
    };
    begin(60);
  }

  /* every frame of the page. `menu`: the main menu is open, and what is seen behind it is a film */
  function frame(G, menu) {
    if (!allowed || !touched || !ctx || document.hidden) return;
    const S = G.S,
      vol = PREFS.now.deck,
      loud = PREFS.now.alarms;
    /* (of the ship this shift is played on) */
    DECK.of(S);
    listen(!menu && G.three && DECK3D.ready);
    const runs = !menu && !G.paused && !G.card && !G.skip && !S.over,
      all = runs && G.speed <= 2,
      t = ctx.currentTime,
      /* (the deck is lower under a voice, or nobody hears it beside an engine or a gun) */
      under = VOICE.on ? 0.6 : 1;
    /* (what is large pushes the rest down for a moment: a limiter alone would press it flat) */
    dip = t < dip.until ? dip : { to: 1, until: 0 };
    works.gain.setTargetAtTime(all ? vol * dip.to * under : 0, t, dip.to < 1 ? 0.03 : FADE);
    heavy.gain.setTargetAtTime(all ? vol * under : 0, t, FADE);
    air.gain.setTargetAtTime(vol * SMALL.air * under * (runs ? dip.to : 0.35), t, dip.to < 1 ? 0.03 : FADE * 2);
    calls.gain.setTargetAtTime(loud * SMALL.alarms, t, 0.02);
    if (loud > 0) for (const k in ONCE) if (ONCE[k].call) ONCE[k].of.forEach(sound);
    /* (behind the main menu there is a film, and a card is another shift's until it is closed) */
    if (menu || G.card) told.S = G.card && told.S === S ? S : null;
    else alarms(S);
    if (vol > 0) {
      beds(S, G);
      if (runs) nowAndThen(S);
    }
    if (all && vol > 0) {
      /* (what happens once cannot wait for its file: all of those are read as the deck begins to be heard, half a MB) */
      for (const k in ONCE) if (k !== 'thunder' && !ONCE[k].call) ONCE[k].of.forEach(sound);
      happens(S, G.speed);
    } else was.S = null; // (nothing of what was missed is made up for)
    const list = all && vol > 0 ? wanted(S) : [];
    if (all && vol > 0) attack(S, list, was.t === undefined ? S.t : was.t);
    was.t = all ? S.t : undefined;
    const L = best(list),
      keep = new Set(L.map(w => w.key));
    for (const w of L) hold(w.key, KIND[w.name].file || w.name, w.h, KIND[w.name].vol * w.vol, w.rate, EASE, works);
    for (const [k, v] of loops) if (!keep.has(k) && !(SOUNDS[v.name].loop && k === v.name && vol > 0)) drop(k, v);
  }

  /* a frame of the film of a ship that is lost (js/main.js, `founder`): what burns, the blasts, its aircraft, the water that closes over it.
     No engines, no alarms: the ship is dead. The music (`lost`) is in front of all but the blasts. `H`: LOSS.heard() */
  const FILM = { fire: 0.55, half: 200, sea: 0.16, wind: 0.05, water: 0.3 };
  let splashed = 0;
  function film(t, H) {
    if (!allowed || !touched || !ctx || document.hidden) return;
    const vol = PREFS.now.deck,
      now = ctx.currentTime,
      flat = gain => ({ gain });
    was.S = told.S = null;
    was.t = undefined;
    listen(true);
    dip = now < dip.until ? dip : { to: 1, until: 0 };
    for (const b of [works, air]) b.gain.setTargetAtTime(vol * dip.to, now, dip.to < 1 ? 0.03 : FADE);
    heavy.gain.setTargetAtTime(vol, now, FADE);
    const keep = new Set();
    if (vol > 0) {
      for (const k of ['blast', 'boom', 'hiss', 'splash']) ONCE[k].of.forEach(sound);
      const bed = (k, gain) => gain > 0.004 && (keep.add(k), hold(k, k, flat(gain), 1, 1, 0.8, air)),
        /* it is loudest as the last of it goes under, and then there is only the sea */
        closes = clamp((t - 17) / 14, 0, 1) * clamp((LOSS.DOWN + 3 - t) / 7, 0, 1);
      bed('sea', FILM.sea);
      bed('wind', FILM.wind);
      bed('wash', FILM.water * closes);
      bed('rough', 0.8 * FILM.water * closes);
      H.fires
        .map(f => ({ key: 'lost' + f.i, h: heard(f.p, FILM.half), k: f.k }))
        .sort((a, b) => b.h.gain * b.k - a.h.gain * a.k)
        .slice(0, 2)
        .forEach(f => {
          keep.add(f.key);
          hold(f.key, 'fire', f.h, FILM.fire * f.k, 0.92, EASE, works);
        });
      for (const n of H.news) {
        if (n.what === 'blast') {
          once('blast', n.p, 0);
          once('boom', n.p, -0.45, 0.8);
        } else if (n.what === 'deep') once('torpedo', n.p, 0);
        else if (n.what !== 'splash' || now - splashed > 0.2) {
          if (n.what === 'splash') splashed = now;
          once(n.what, n.p, 0);
        }
      }
    }
    for (const [k, v] of loops) if (!keep.has(k)) drop(k, v);
  }

  if (allowed) {
    /* (a touch is a click to the browser only when the finger is lifted) */
    for (const e of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'])
      addEventListener(e, open, { passive: true, capture: true });
    /* the page's own: a button is a switch; what a card or the menu leads to is a heavier one */
    addEventListener(
      'click',
      e => {
        const b = ctx && e.target.closest && e.target.closest('button, [role="button"], [data-do], [data-act]');
        if (b && !b.disabled && PREFS.now.alarms > 0) once(b.closest('#card, #menu') ? 'press' : 'click', null, 0);
      },
      { passive: true, capture: true }
    );
    document.addEventListener('visibilitychange', () => {
      if (!ctx) return;
      if (document.hidden) ctx.suspend().catch(() => {});
      else ctx.resume().catch(() => {});
    });
  }
  return {
    /* what the installed game keeps for when there is no network (js/app.js) */
    offline: () => Object.keys(SOUNDS).map(name => `${DIR}${name}.mp3?v=${VER}`),
    heed: null,
    frame,
    film,
    test,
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
    /* (for js/music.js: the context, once there is one, and where to put it) */
    get ctx() {
      return touched ? ctx : null;
    },
    get way() {
      return out;
    },
    /* the deck as it is heard now: 0.005 when it is calm, 0.2 beside a launch */
    get din() {
      if (!meter) return 0;
      const x = new Float32Array(meter.fftSize);
      meter.getFloatTimeDomainData(x);
      return Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length);
    },
    /* … and how much louder than elsewhere it is on this device (js/voice.js as well) */
    small: SMALL,
    get state() {
      return !allowed ? 'off' : ctx ? ctx.state : 'waits';
    },
  };
})();
