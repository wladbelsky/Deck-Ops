'use strict';
/* A ship that is lost for good is seen to go down (stage 14.2; permadeath, js/home.js): a short film between the last shift's end card and
   the page that tells of it. It burns, lies over, settles by the stern and is gone. It can be left at any moment, and is not shown where there is no 3D view.
   `LOSS.pose(t)` → { roll, pitch, y } (rad, m) and `LOSS.says(t)` are pure; `LOSS.smoke(T, at, t, dt, sea)`: fires, blasts and foam (js/deck3d.js
   calls it; at(x, y, z): where a point of the ship is now); `LOSS.play(o)` → a promise: { name, frame(t, dt) }; `LOSS.skip()`. */
const LOSS = (() => {
  /* s: until nothing of it is seen, and all of it */
  const DOWN = 38,
    ALL = 45;
  const ease = (a, b, t) => {
    const u = clamp((t - a) / (b - a), 0, 1);
    return u * u * (3 - 2 * u);
  };
  const pose = t => ({
    roll: (4 + 9 * ease(1, 20, t) + 13 * ease(20, 34, t)) * DEG,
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
  /* where it burns: its share of the ship's length, how high over the deck (m), m off the middle, how large, from which second */
  const FIRES = [
      [0.3, 1, 6, 1.5, 0],
      [0.52, 2, 14, 1.2, 0],
      [0.16, 0, -8, 1.2, 4],
      [0.68, 1, -6, 1, 9],
    ],
    BLASTS = [
      [5, 0.27, 3, 4, 9],
      [12.5, 0.5, 2, 10, 7],
      [19.5, 0.2, 1, -4, 11],
    ];
  const FLAME = { life: 1, hex: 0x1c1a19, a: 1, heat: 1, rough: 1 },
    SMOKE = { life: 9, hex: 0x2b2927, a: 0.34, rough: 0.9, drag: 0.1 },
    STEAM = { life: 4, hex: 0xdfe6ea, a: 0.2, rough: 0.9, drag: 0.5 },
    FOAM = { life: 5, hex: 0xdfe9ec, a: 0.24, rough: 1, drag: 0.6 };
  let last = -1;
  function smoke(T, at, t, dt, sea) {
    if (!dt) return;
    const R = T.rnd,
      L = DECK.BOW;
    if (t < last) last = -1;
    for (const [when, x, y, z, r] of BLASTS)
      if (last < when && t >= when) {
        const p = at(x * L, y, z);
        if (p.y > sea) RAID.blast(T, p.x, p.y, p.z, r);
        T.shake();
      }
    last = t;
    for (const [x, y, z, k, from] of FIRES) {
      if (t < from) continue;
      const p = at(x * L, y, z),
        up = p.y - sea;
      if (up > 0) {
        for (let n = 34 * k * dt + R(); n >= 1; n--) {
          const a = (R() - 0.5) * 16 * k,
            b = (R() - 0.5) * 9 * k;
          FLAME.life = 0.6 + 0.8 * R();
          T.puff(p.x + a, p.y + 1, p.z + b, -1.5, 5 + 5 * R(), 0, 2.4 * k, 1.6, FLAME);
          SMOKE.life = 7 + 7 * R();
          if (R() < 0.55) T.puff(p.x + a, p.y + 7, p.z + b, -6 - 4 * R(), 8 + 5 * R(), R() - 0.5, 4 * k, 4, SMOKE);
        }
        T.glow(p.x, p.y + 4, p.z, 60 * k, 0xff7020, 0.6);
      } else if (up > -14)
        for (let n = 24 * k * dt + R(); n >= 1; n--) {
          STEAM.life = 2.5 + 3 * R();
          T.puff(p.x + (R() - 0.5) * 26, sea + 1, p.z + (R() - 0.5) * 18, -3, 6 + 7 * R(), 0, 4, 4, STEAM);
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

  /* ---- the film as it is shown ---- */
  let on = null;
  function play(o) {
    if (on) return Promise.resolve();
    last = -1;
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
    says,
    smoke,
    play,
    skip: () => on && (on.skip = true),
    get on() {
      return !!on;
    },
  };
})();
