'use strict';
/* A ship that is lost for good is seen to go down (stage 14.2; permadeath, js/home.js): a short film between the last shift's end card and
   the page that tells of it. It burns, lies over, settles by the stern and is gone. It can be left at any moment, and is not shown where there is no 3D view.
   `LOSS.pose(t)` → { roll, pitch, y } (rad, m), `LOSS.eye(t)`, `LOSS.says(t)`, `LOSS.wing(S)` and `LOSS.sweep(…)` (its aircraft go over the side) are pure; `LOSS.smoke(T, at, t, dt, sea)`: fires, blasts and foam (js/deck3d.js
   calls it; at(x, y, z): where a point of the ship is now); `LOSS.play(o)` → a promise: { name, frame(t, dt) }; `LOSS.skip()`.
   `LOSS.heard()` → what there is to hear of it since it was last asked (js/sound.js, `film`): { fires: [{ i, p, k }] that burn now, news: [{ what:
   'blast' | 'deep' (a blast under water) | 'hiss' (a fire goes under) | 'splash', p }] }. */
const LOSS = (() => {
  /* s: until nothing of it is seen, and all of it */
  const DOWN = 38,
    ALL = 45;
  const ease = (a, b, t) => {
    const u = clamp((t - a) / (b - a), 0, 1);
    return u * u * (3 - 2 * u);
  };
  const pose = t => ({
    /* (to port, toward who looks at it: its deck is seen) */
    roll: -(4 + 14 * ease(1, 19, t) + 14 * ease(19, 33, t)) * DEG,
    /* (the bow comes up) */
    pitch: (4 * ease(3, 19, t) + 23 * ease(18, 34, t)) * DEG,
    y: -3 * ease(1, 18, t) - 24 * ease(18, 29, t) - 125 * ease(27, DOWN, t),
    gone: t >= DOWN,
  });
  const says = t =>
    t < 1
      ? ''
      : t < 11
        ? 'The fires could not be stopped'
        : t < 23
          ? 'The crew has left the ship'
          : t < 27
            ? ''
            : 'Lost at sea';
  /* where it is looked at from: az, el (degrees), how far, and at what (js/deck3d.js, `cam`): nearer while the deck is swept clean */
  const eye = t => {
    const u = clamp(t / ALL, 0, 1),
      near = ease(6, 15, t) * (1 - ease(27, 38, t));
    return [
      -146 + 40 * u,
      9 + 5 * u + 4 * near,
      lerp(540 - 60 * u, 265, near),
      DECK.BOW * (0.46 + 0.08 * u - 0.05 * near),
      -14 * near,
    ];
  };
  /* where the deck burns: its share of the ship's length, m off the middle; how long and wide (m), how fiercely, from which second */
  const FIRES = [
      [0.27, 4, 48, 16, 1.3, 0],
      [0.5, 12, 34, 12, 1, 0],
      [0.14, -6, 32, 18, 1, 4],
      [0.68, -5, 28, 12, 0.8, 9],
    ],
    BLASTS = [
      [5, 0.27, 1, 4, 9],
      [12.5, 0.5, 1, 10, 7],
      [19.5, 0.2, 1, -4, 11],
    ];
  /* flames at their foot, and what they are higher up; the smoke starts among them */
  const FLAME = { life: 1, hex: 0x8a3a10, a: 0.62, heat: 1, rough: 0.75, quick: 1, tall: 1.5 },
    TONGUE = { life: 1, hex: 0x4a2412, a: 0.55, heat: 0.9, rough: 0.85, tall: 2.6 },
    SMOKE = { life: 9, hex: 0x2b2927, a: 0.32, rough: 0.9, drag: 0.1 },
    STEAM = { life: 4, hex: 0xdfe6ea, a: 0.2, rough: 0.9, drag: 0.5 },
    FOAM = { life: 5, hex: 0xdfe9ec, a: 0.24, rough: 1, drag: 0.6 },
    SPRAY = { life: 2, hex: 0xeef4f6, a: 0.42, rough: 1, drag: 0.25, quick: 1, fall: 9 };
  /* the openings in the side toward us through which the hangar burns */
  const doors = () =>
    Object.values(DECK.lifts)
      .filter(l => l.y1 < 0)
      .map(l => [(l.x0 + l.x1) / 2, l.y0 + 9, l.x1 - l.x0]);
  let last = -1,
    news = [],
    burns = [];
  const tell = (what, p) => news.push({ what, p: { x: p.x, y: p.y, z: p.z } });
  function heard() {
    const r = { fires: burns.filter(Boolean), news };
    news = [];
    return r;
  }
  function smoke(T, at, t, dt, sea) {
    if (!dt) return;
    const R = T.rnd,
      L = DECK.BOW;
    if (t < last) last = -1;
    for (const [when, x, y, z, r] of BLASTS)
      if (last < when && t >= when) {
        const p = at(x * L, y, z);
        tell(p.y > sea ? 'blast' : 'deep', p);
        if (p.y > sea) RAID.blast(T, p.x, p.y, p.z, r);
        T.shake();
      }
    last = t;
    for (const [i, [x, z, long, wide, k, from]] of FIRES.entries()) {
      if (t < from) continue;
      /* (it spreads) */
      const grown = 0.45 + 0.55 * ease(from, from + 12, t),
        mid = at(x * L, 0, z),
        over = mid.y > sea;
      if (burns[i] && !over) tell('hiss', mid);
      burns[i] = over && { i, p: { x: mid.x, y: mid.y, z: mid.z }, k: k * grown };
      for (let n = 170 * k * grown * dt + R(); n >= 1; n--) {
        /* each flame stands on the deck where that is now, the small ones far out, the tall ones in the middle */
        const u = (R() + R() - 1) * grown,
          v = (R() + R() - 1) * grown,
          core = 1 - Math.max(Math.abs(u), Math.abs(v)),
          p = at(x * L + (u * long) / 2, 0.2, z + (v * wide) / 2);
        if (p.y < sea) {
          if (R() < 0.12) {
            STEAM.life = 2.5 + 3 * R();
            T.puff(p.x, sea + 1, p.z, -3, 5 + 6 * R(), 0, 3.5, 4, STEAM);
          }
          continue;
        }
        FLAME.life = 0.3 + 0.45 * R();
        T.puff(p.x, p.y - 0.2, p.z, -0.8, 0.6 + 1.5 * R(), 0, (0.5 + 1.1 * R()) * (0.7 + core), 1, FLAME);
        if (R() < 0.4) {
          TONGUE.life = 0.35 + 0.6 * R();
          T.puff(p.x, p.y + 0.6, p.z, -2, 2 + 5 * core * R(), 0, (0.6 + 1.2 * R()) * (0.7 + core), 0.8, TONGUE);
        }
        if (R() < 0.12) {
          SMOKE.life = 7 + 6 * R();
          T.puff(p.x, p.y + 1.5 + 4 * core, p.z, -6 - 4 * R(), 6 + 5 * R(), R() - 0.5, 2.2 * k, 3.6, SMOKE);
        }
      }
      if (mid.y > sea) T.glow(mid.x, mid.y + 3, mid.z, 60 * k, 0xff7020, 0.6);
    }
    /* out of the hangar: licking up over the deck's edge */
    if (t > 2)
      for (const [x, z, wide] of doors())
        for (let n = 42 * ease(2, 9, t) * dt + R(); n >= 1; n--) {
          const p = at(x + (R() - 0.5) * wide * 0.8, -3.5 - 3 * R(), z);
          if (p.y < sea) continue;
          FLAME.life = 0.4 + 0.5 * R();
          T.puff(p.x, p.y, p.z, -1.5, 4 + 4 * R(), -2 - 2 * R(), 1.2, 1.8, FLAME);
          if (R() < 0.35) {
            SMOKE.life = 6 + 5 * R();
            T.puff(p.x, p.y + 4, p.z - 2, -5 - 3 * R(), 6 + 4 * R(), -1, 2, 3.4, SMOKE);
          }
        }
    /* the water it leaves: white along where it goes under, and for a while after */
    const w = ease(20, 30, t) * (1 - ease(DOWN + 1, ALL, t));
    for (let n = 95 * w * dt + R(); n >= 1 && w > 0; n--) {
      const u = R(),
        x = lerp(0.1, t < 30 ? 0.55 : 0.95, u) * L;
      FOAM.life = 3 + 4 * R();
      T.puff(
        x,
        sea - 0.5,
        (R() - 0.5) * 70,
        (R() - 0.5) * 4,
        0.3 + 5 * R() * R() * R(),
        (R() - 0.5) * 11,
        2.2 + 2 * R(),
        1.5,
        FOAM
      );
    }
  }

  /* ---- the aircraft on its deck: held by their chains until the deck leans too far, then down it and over the side ----
     `wing(S)`: as they stand; `sweep(all, t, dt, o)`: on by dt s — o: { at, sea, T }; each: { id, x, z, h (on the deck), mode: 'stands' | 'slides'
     | 'falls' | 'sinks' | 'gone', p, v (off the deck: where, how fast), spin (rad), dip (its nose down in the water, rad) } */
  const HOLD = [8.5, 19],
    RUB = 0.13,
    /* m under the water at which nothing of it is over it any more (its length, stood on its nose, and its folded wings) */
    UNDER = 15;
  function wing(S) {
    const o = { rs: 77 };
    return S.ac
      .filter(a => a.x !== undefined && a.state === 'parked')
      .map((a, i, all) => ({
        id: a.id,
        x: a.x,
        z: a.y,
        h: a.h,
        vx: 0,
        vz: 0,
        /* (one after another: those near the edge it leans to first) */
        hold: lerp(HOLD[0], HOLD[1], clamp(0.75 * ((a.y + 36) / 66) + 0.35 * chance(o), 0, 1)) * DEG,
        turn: (chance(o) - 0.5) * 0.5,
        mode: 'stands',
        p: null,
        v: null,
        spin: 0,
        roll: 0.7 + 0.8 * chance(o),
      }));
  }
  function sweep(all, t, dt, { at, sea, T }) {
    const q = pose(t),
      /* the way down the deck, as shares of g: aft as the bow comes up, to the side it leans to */
      gx = -Math.sin(q.pitch),
      gz = Math.sin(q.roll) * Math.cos(q.pitch),
      down = Math.hypot(gx, gz);
    for (const a of all) {
      if (a.mode === 'gone') continue;
      if (a.mode === 'sinks') {
        a.wet += dt;
        const still = Math.exp(-1.6 * dt),
          /* (it wants to lie so deep, and deeper the longer it takes water) */
          deep = sea - 0.8 - 0.55 * Math.max(0, a.wet - 1.2) ** 2;
        a.v.x *= still;
        a.v.z *= still;
        a.v.y += ((deep - a.p.y) * 3 - a.v.y * 2.4) * dt;
        for (const k of ['x', 'y', 'z']) a.p[k] += a.v[k] * dt;
        a.spin += a.roll * Math.exp(-1.5 * a.wet) * dt;
        a.dip = 0.75 * ease(0.8, 4.5, a.wet);
        if (T && a.p.y > sea - 9) wash(T, a.p, sea, dt);
        if (a.p.y < sea - UNDER) a.mode = 'gone';
        continue;
      }
      if (a.mode === 'stands' && Math.asin(down) > a.hold) a.mode = 'slides';
      if (a.mode === 'slides') {
        const g = 9.8 * Math.max(0, 1 - (RUB * Math.cos(Math.asin(down))) / down);
        a.vx += gx * g * dt;
        a.vz += gz * g * dt;
        a.x += a.vx * dt;
        a.z += a.vz * dt;
        a.h += a.turn * dt * Math.min(1, Math.hypot(a.vx, a.vz) / 4);
      }
      if (a.mode === 'falls') {
        a.v.y -= 9.8 * dt;
        for (const k of ['x', 'y', 'z']) a.p[k] += a.v[k] * dt;
        a.spin += a.roll * dt;
      } else {
        const p = at(a.x, 0, a.z);
        a.p = { x: p.x, y: p.y, z: p.z };
        if (a.mode === 'slides' && !GEOM.inside(DECK.outline, a.x, a.z)) {
          const n = at(a.x + a.vx, 0, a.z + a.vz);
          a.v = { x: n.x - a.p.x, y: n.y - a.p.y, z: n.z - a.p.z };
          a.mode = 'falls';
        }
      }
      if (a.p.y < sea + 0.5) {
        /* it does not vanish on the water: it lies there a moment, dips its nose and goes under */
        if (T) splash(T, a.p, sea, a.v ? 1 : 0.5);
        tell('splash', a.p);
        a.v = a.v ? { x: a.v.x * 0.3, y: a.v.y * 0.22, z: a.v.z * 0.3 } : { x: 0, y: 0, z: 0 };
        a.mode = 'sinks';
        a.wet = 0;
      }
    }
    return all;
  }
  /* the water about one that goes under */
  function wash(T, p, sea, dt) {
    const R = T.rnd;
    for (let n = 14 * dt + R(); n >= 1; n--) {
      const a = R() * TAU;
      FOAM.life = 1.5 + 2 * R();
      T.puff(
        p.x + 7 * Math.cos(a) * R(),
        sea,
        p.z + 7 * Math.sin(a) * R(),
        Math.cos(a),
        0.4 * R(),
        Math.sin(a),
        0.7 + 0.8 * R(),
        0.8,
        FOAM
      );
    }
  }
  function splash(T, p, sea, k) {
    const R = T.rnd;
    for (let i = 0; i < 60 * k; i++) {
      const a = R() * TAU,
        up = 5 + 12 * k * R() * R(),
        v = 1 + 4.5 * R();
      SPRAY.life = 0.7 + up / 8;
      T.puff(
        p.x + 7 * (R() - 0.5),
        sea,
        p.z + 7 * (R() - 0.5),
        Math.cos(a) * v,
        up,
        Math.sin(a) * v,
        0.5 + 0.7 * R(),
        0.9,
        SPRAY
      );
    }
    for (let i = 0; i < 16 * k; i++) {
      const a = R() * TAU,
        v = 3 + 5 * R();
      FOAM.life = 4 + 3 * R();
      T.puff(p.x, sea, p.z, Math.cos(a) * v, 0.2, Math.sin(a) * v, 2, 1.4, FOAM);
    }
  }

  /* ---- the film as it is shown ---- */
  let on = null;
  function play(o) {
    if (on) return Promise.resolve();
    last = -1;
    news = [];
    burns = [];
    const el = document.getElementById('film'),
      text = el.querySelector('p'),
      name = el.querySelector('b');
    name.textContent = o.name;
    el.hidden = false;
    return new Promise(done => {
      let t = 0,
        was = 0;
      on = { skip: false };
      const frame = now => {
        const dt = was ? Math.min(0.1, (now - was) / 1000) : 0;
        was = now;
        t += dt;
        const over = on.skip || t >= ALL;
        try {
          if (!over) o.frame(t, dt);
        } catch (e) {
          console.warn(e);
          on.skip = true;
        }
        const said = says(t);
        if (text.textContent !== said) text.textContent = said;
        el.className = (t > 27 ? 'end' : '') + (t < 1 || t > ALL - 1.2 ? ' dark' : '');
        if (!over) return requestAnimationFrame(frame);
        on = null;
        el.hidden = true;
        done();
      };
      requestAnimationFrame(frame);
    });
  }
  return {
    ALL,
    DOWN,
    pose,
    eye,
    says,
    smoke,
    wing,
    sweep,
    heard,
    play,
    skip: () => on && (on.skip = true),
    get on() {
      return !!on;
    },
  };
})();
