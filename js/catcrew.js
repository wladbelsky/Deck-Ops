'use strict';
/* The people at a catapult (stage 12.7): what each of them does while an aircraft comes up, is hooked up and goes — by hand
   signals, as it is done on a real deck, a little plainer. **The first half is pure**: `CATCREW.plan(S, id, t, bar)` → what is
   to be seen at the catapult `id` at the time t: [{ who, x, z, h, act }], `off`: between two launches they wait by the deck's edge (bar: how far
   ahead of its middle an aircraft of a type is hooked up). The second half draws it, for js/deck3d.js:
   `CATCREW.draw(S, now, dt, T)`, `clear()`, `wands(dot)` at night, `few(n)`: at most so many at one catapult.
   Nobody here is in the way of anything: they are drawn, no rule knows of them. */
const CATCREW = (() => {
  /* m ahead of where the aircraft is hooked up, and to the side of its track (the side where there is room): the director on the
     track itself and out of the way after, the catapult's officer, the two in green */
  const AT = { call: [19, 2.2], aside: [19, 8.6], officer: [14, 8.6], wait: [10.2, 8.8], by: 1.05 },
    /* s: he calls it in from so far off; holds it; hands it over; they run to its nose wheel, and away from it before it goes; the arm
       that goes round before a launch; they stay after one */
    SEC = { call: 14, slow: 4.5, stop: 2.4, pass: 1.3, away: 5.5, ok: 3, wind: 4.5, stay: 7, kneel: 1.4 };
  /* on which side of the track they stand: on deck, and clear of the next catapult's track */
  const sides = {};
  function side(id) {
    const key = DECK.era.id + id;
    if (sides[key]) return sides[key];
    const c = DECK.cats[id],
      first = c.waist || c.y > 0 ? 1 : -1,
      ok = s =>
        [AT.wait, AT.officer, AT.aside].every(([u]) => {
          const p = place(c, u, s * 8.8),
            on = Math.abs(p.z) + 1 < Math.abs(DECK.edge(p.z > 0 ? 1 : -1, p.x));
          return (
            on &&
            Object.values(DECK.cats).every(
              o => o === c || Math.abs((p.z - o.y) * Math.cos(o.h) - (p.x - o.x) * Math.sin(o.h)) > 7
            )
          );
        });
    return (sides[key] = ok(first) || !ok(-first) ? first : -first);
  }
  /* Where they wait between two launches (the user, 2026-12-29: they vanished after each): four in a row by the nearest edge of the deck, or
     beside the landing area, off it: nobody parks there, nobody lands there, no track runs by. Worked out once for a deck */
  const rests = {};
  function rest(id) {
    const key = DECK.era.id + id;
    if (rests[key]) return rests[key];
    const c = DECK.cats[id],
      from = place(c, AT.officer[0], side(id) * AT.officer[1]),
      P = {},
      /* (each catapult's people by themselves) */
      before = Object.keys(DECK.cats)
        .filter(k => k < id)
        .map(rest),
      taken = [];
    /* (any type that finds room on a place may stand there) */
    for (const k in DECK.nodes) {
      const n = DECK.nodes[k];
      if (n.kind && n.kind !== 'lane') taken.push([n, Math.cos(n.h || 0), Math.sin(n.h || 0)]);
    }
    const free = (x, z) =>
      Math.abs(z) + 1.6 < Math.abs(DECK.edge(z > 0 ? 1 : -1, x)) &&
      !DECK.onLA([[x - 3, z - 3, x + 3, z - 3, x + 3, z + 3, x - 3, z + 3]]) &&
      Object.values(DECK.cats).every(o => {
        const u = (x - o.x) * Math.cos(o.h) + (z - o.y) * Math.sin(o.h),
          v = (z - o.y) * Math.cos(o.h) - (x - o.x) * Math.sin(o.h);
        return Math.abs(v) > 8 || u < -14;
      }) &&
      Object.values(DECK.lifts).every(L => x < L.x0 - 1 || x > L.x1 + 1 || z < L.y0 - 1 || z > L.y1 + 1) &&
      !(x > DECK.island.x0 - 2 && x < DECK.island.x1 + 2 && z > DECK.island.y0 - 2 && z < DECK.island.y1 + 2) &&
      taken.every(([n, h, s]) => {
        const u = (x - n.x) * h + (z - n.y) * s,
          v = (z - n.y) * h - (x - n.x) * s;
        return Math.abs(u) > 11 || Math.abs(v) > (u > 2 ? 3 : 6);
      });
    P.d = Infinity;
    for (let x = c.x - 60; x <= c.x + 80; x += 2)
      for (let z = -44; z <= 44; z += 1) {
        const d = Math.hypot(x - from.x, z - from.z);
        if (
          d >= P.d ||
          before.some(q => Math.abs(q.x - x) < 9 && Math.abs(q.z - z) < 4) ||
          ![0, 1.2, 2.4, 3.6].every(k => free(x + k, z))
        )
          continue;
        Object.assign(P, { x, z, d });
      }
    return (rests[key] = P);
  }
  const place = (c, u, v) => ({
    x: c.x + Math.cos(c.h) * u - Math.sin(c.h) * v,
    z: c.y + Math.sin(c.h) * u + Math.cos(c.h) * v,
  });
  /* would it go by itself in so many seconds */
  function goes(S, a, sec) {
    const ev = a.event && S.events[a.event - 1];
    return (
      !!ev &&
      !ev.hold &&
      !a.order &&
      !a.down &&
      S.t + sec >= ev.open &&
      !(S.catDown[a.at] > S.t) &&
      !(S.mob > S.t) &&
      (!a.why || a.why === 'waiting for the launch window') &&
      SIM.wod(S).ok
    );
  }
  function plan(S, id, t, bar) {
    const c = DECK.cats[id],
      s = side(id),
      pace = SIM.speed(S, 'cat'),
      on = S.ac.find(a => a.at === id && (a.state === 'hookup' || a.state === 'ready' || a.state === 'stroke')),
      next = on ? null : S.ac.find(a => a.state === 'moving' && a.move && a.move.to === id),
      due = next ? next.move.t0 + next.move.total - t : Infinity,
      /* (when the last one left: the rules know only when the catapult is ready again) */
      since = S.cat[id] ? t - (S.cat[id] - SIM.K.RESET / pace) : Infinity,
      after = since >= -0.5 && since < SEC.stay;
    const wait = rest(id);
    /* (they come back in time for the next one) */
    if (!on && !after && !(due < SEC.call + 2 + wait.d / 4)) {
      const to = place(c, 0, 0);
      return ['officer', 'director', 'near', 'far'].map((who, i) => {
        /* (not in a row like soldiers) */
        const q = {
          who,
          x: wait.x + [0, 0.95, 2.6, 3.5][i],
          z: wait.z + [0.1, -0.4, 0.35, -0.15][i],
          act: i ? 'rest' : 'look',
          off: true,
        };
        q.h = Math.atan2(to.z - q.z, to.x - q.x) + [0, 0.8, -0.5, 0.35][i];
        dodge(S, id, q);
        return q;
      });
    }
    const face = (p, q) => Math.atan2(q.z - p.z, q.x - p.x),
      nose = place(c, 9, 0),
      out = [],
      put = (who, at, act, to) => {
        const p = place(c, at[0], at[1]);
        out.push({ who, x: p.x, z: p.z, h: to === undefined ? face(p, nose) : to, act });
      },
      mine = q => [q[0], q[1] * s],
      hook = on && on.state === 'hookup',
      left = hook ? on.until - t : 0,
      /* (ice is sprayed off first: nobody goes under it before that is done) */
      ice = hook && on.spray ? on.spray.to - on.spray.from : 0,
      gone = hook ? ice + SIM.K.HOOKUP / (pace * SIM.weather(S).work) - left : 0,
      soon = hook ? left < SEC.wind && goes(S, on, left) : !!on && on.state === 'ready' && goes(S, on, SEC.wind),
      stroke = !!on && on.state === 'stroke',
      officer = place(c, ...mine(AT.officer));
    /* in yellow: calls it in, stops it, hands it over to the officer and gets out of the way */
    if (next && !after) put('director', mine(AT.call), due < SEC.slow ? 'slow' : due < SEC.call ? 'come' : 'stand');
    else if (hook && gone < SEC.stop) put('director', mine(AT.call), 'stop');
    else if (hook && gone < SEC.stop + SEC.pass)
      put('director', mine(AT.call), 'pass', face(place(c, ...mine(AT.call)), officer));
    else put('director', mine(AT.aside), 'stand');
    /* the officer, in yellow too: a palm while they work at it, an arm that goes round, down on a knee and along the track */
    if (stroke || (after && since < SEC.kneel)) put('officer', mine(AT.officer), 'launch', c.h);
    else if (soon) put('officer', mine(AT.officer), 'wind');
    else if (hook) put('officer', mine(AT.officer), 'palm');
    else put('officer', mine(AT.officer), on ? 'look' : 'stand');
    /* two in green hook it up: from both sides of the nose wheel, then away, and an arm up: ready */
    const at = hook && gone > SEC.stop + ice && left > SEC.away,
      ready = (hook && left < SEC.away - 1.5) || (!!on && on.state === 'ready' && t - on.until < SEC.ok);
    for (const k of [1, -1]) {
      const b = (on && bar && bar(on.type)) || 5.6;
      if (at) put(k > 0 ? 'near' : 'far', [b + 0.35, k * s * AT.by], 'hook', wrap(c.h - (k * s * Math.PI) / 2));
      else put(k > 0 ? 'near' : 'far', mine([AT.wait[0] + (k > 0 ? 0 : 1.3), AT.wait[1]]), ready ? 'ok' : 'stand');
    }
    for (const q of out) dodge(S, id, q);
    return out;
  }
  const onDeck = q => Math.abs(q.z) + 0.8 < Math.abs(DECK.edge(q.z > 0 ? 1 : -1, q.x));
  /* whoever stands where another aircraft comes through steps out of its way; beside one that is thrown off they crouch */
  function dodge(S, id, q) {
    for (const a of S.ac) {
      if (a.at === id || (a.state !== 'moving' && a.state !== 'stroke') || (a.move && a.move.to === id)) continue;
      const c = Math.cos(a.h),
        s = Math.sin(a.h),
        u = (q.x - a.x) * c + (q.z - a.y) * s,
        v = (q.z - a.y) * c - (q.x - a.x) * s,
        T = TYPES[a.type],
        half = (a.spread ? T.span : T.folded || T.span) / 2 + 1.2;
      if (a.state === 'stroke') {
        if (Math.abs(v) < half + 1.5 && u > -T.len) q.act = 'duck';
        continue;
      }
      if (Math.abs(v) > half || u < -T.len / 2 - 1.5 || u > T.len / 2 + 9) continue;
      const to = k => ({ x: q.x - s * (k * half - v), z: q.z + c * (k * half - v) }),
        near = to(v < 0 ? -1 : 1);
      Object.assign(q, onDeck(near) ? near : to(v < 0 ? 1 : -1));
    }
  }

  /* ---- drawn ---- */
  /* a limb: [degrees forward and up, degrees about the way he looks (out when it hangs, in when it is up), degrees turned outward]; `lean`: degrees forward */
  const wave = (t, f) => 0.5 + 0.5 * Math.sin(t * f),
    REST = {
      armL: [4, 3, 0],
      armR: [4, 3, 0],
      foreL: 8,
      foreR: 8,
      legL: 0,
      legR: 0,
      shinL: 0,
      shinR: 0,
      lean: 0,
    },
    ACT = {
      stand: () => ({}),
      /* between two launches: hands on his hips, arms folded, a hand at his headset — each for a while */
      rest(t) {
        return [
          {},
          { armL: [-22, 26, 0], armR: [-22, 26, 0], foreL: 78, foreR: 78, legL: 5, legR: -5 },
          { armL: [32, 4, -34], armR: [32, 4, -34], foreL: 96, foreR: 96 },
          { armR: [60, 6, 0], foreR: 122, legL: -5 },
          { armL: [-8, 4, 0], foreL: 22, legL: 12, shinL: -14, legR: -4 },
        ][Math.floor(t / 13) % 5];
      },
      come(t) {
        const w = 40 + 78 * wave(t, 7);
        return { armL: [78, 0, 24], armR: [78, 0, 24], foreL: w, foreR: w };
      },
      slow(t) {
        const w = 66 + 34 * wave(t, 3.4);
        return { armL: [66, 0, 34], armR: [66, 0, 34], foreL: w, foreR: w };
      },
      /* crossed over the head */
      stop: () => ({ armL: [168, 27], armR: [160, 27], foreL: 4, foreR: 4 }),
      pass: () => ({ armR: [88, 0], foreR: 2, armL: [120, 20], foreL: 60 }),
      palm: () => ({ armR: [92, 6], foreR: 0 }),
      wind: t => ({
        armR: [170 + 17 * Math.cos(t * 12), 4 + 19 * Math.sin(t * 12)],
        foreR: 4,
        armL: [-14, 34],
        foreL: 82,
      }),
      launch: () => ({
        armR: [100, 2],
        foreR: 0,
        armL: [-24, 18],
        foreL: 16,
        legL: 84,
        shinL: -88,
        legR: -6,
        shinR: -84,
        lean: 14,
      }),
      hook: t => ({
        armL: [58, 0],
        armR: [64, 0],
        foreL: 24 + 22 * wave(t, 6),
        foreR: 30 + 22 * wave(t, 7.3),
        legL: 96,
        shinL: -132,
        legR: 84,
        shinR: -128,
        lean: 20,
      }),
      duck: () => ({
        armL: [70, 10],
        armR: [70, 10],
        foreL: 100,
        foreR: 100,
        legL: 96,
        shinL: -128,
        legR: 80,
        shinR: -134,
        lean: 26,
      }),
      ok: () => ({ armR: [172, -5], foreR: 2 }),
      look: () => ({}),
    },
    SHIRT = { director: 0xe5b92a, officer: 0xe5b92a, near: 0x3c8c4c, far: 0x3c8c4c },
    ORDER = ['officer', 'director', 'near', 'far'],
    /* m/s they run; degrees a second a limb follows; rad a second they turn */
    /* m from the eye: a man is some four pixels high there */
    FAR = 380,
    RATE = { run: 4.6, limb: 520, turn: 7 };
  const gangs = {};
  let most = 4,
    shown = null;
  const Z = [0, 0, 1],
    Y = [0, 1, 0],
    X = [1, 0, 0];
  let qx = null,
    qz = null,
    ax = null;
  function limb(f, k, fwd, out, yaw) {
    const n = f.g.nodes[k];
    if (!n) return;
    qz.setFromAxisAngle(ax.fromArray(Z), fwd * DEG);
    n.quaternion.copy(qz);
    if (out) n.quaternion.premultiply(qx.setFromAxisAngle(ax.fromArray(X), (k.endsWith('R') ? -out : out) * DEG));
    if (yaw) n.quaternion.premultiply(qx.setFromAxisAngle(ax.fromArray(Y), (k.endsWith('R') ? -yaw : yaw) * DEG));
  }
  function draw(S, now, dt, T) {
    if (!qx) {
      qx = new THREE.Quaternion();
      qz = new THREE.Quaternion();
      ax = new THREE.Vector3();
    }
    const hers = (gangs[DECK.era.id] = gangs[DECK.era.id] || {});
    if (shown !== hers) hide(shown);
    shown = hers;
    for (const id in DECK.cats) {
      const list = plan(S, id, now, T.bar);
      if (!list) {
        for (const w in hers[id] || {}) hers[id][w].g.root.visible = false;
        continue;
      }
      const gang = (hers[id] = hers[id] || {});
      for (const q of list) {
        if (ORDER.indexOf(q.who) >= most) {
          if (gang[q.who]) gang[q.who].g.root.visible = false;
          continue;
        }
        let f = gang[q.who];
        if (!f) {
          f = gang[q.who] = T.make(SHIRT[q.who]);
          f.g.root.rotation.order = 'YZX';
          f.now = null;
          /* (they do not wave in step) */
          f.beat = ORDER.indexOf(q.who) * 1.7 + Object.keys(hers).length;
        }
        one(f, q, now, dt, T);
      }
    }
  }
  function one(f, q, now, dt, T) {
    f.off = !!q.off;
    const r = f.g.root,
      far = f.now ? Math.hypot(q.x - f.now.x, q.z - f.now.z) : Infinity,
      /* (just come, the clock has jumped, or the page stands still: they are there at once) */
      jump = !r.visible || !f.now || !dt || far > 40;
    if (jump) f.now = { x: q.x, z: q.z, h: q.h, step: f.beat % 2, pose: { ...REST } };
    const at = f.now,
      way = Math.min(far, RATE.run * dt),
      runs = !jump && far > 0.12;
    let want = q.h,
      P = { ...REST, ...ACT[q.act](now + f.beat) };
    if (runs) {
      const k = way / far;
      want = Math.atan2(q.z - at.z, q.x - at.x);
      at.x += (q.x - at.x) * k;
      at.z += (q.z - at.z) * k;
      at.step = (at.step + Math.min(0.35, way / 0.95)) % 2;
      const g = T.gait(at.step);
      P = { ...REST, ...g, armL: [g.armL * 1.3, 4], armR: [g.armR * 1.3, 4], foreL: 62, foreR: 62, lean: 7 };
    } else if (q.act === 'look') want += 0.75 * Math.sin((now + f.beat) * 0.9);
    const d = wrap(want - at.h);
    at.h = jump ? want : at.h + Math.sign(d) * Math.min(Math.abs(d), RATE.turn * dt);
    for (const k of ['armL', 'armR']) P[k] = [P[k][0], P[k][1], P[k][2] || 0];
    const step = jump ? Infinity : (runs ? 900 : RATE.limb) * dt,
      to = (was, v, s) => (Math.abs(v - was) <= s ? v : was + Math.sign(v - was) * s);
    for (const k in P) {
      at.pose[k] = Array.isArray(P[k])
        ? P[k].map((v, i) => to([].concat(at.pose[k])[i] || 0, v, step))
        : to(at.pose[k], P[k], step);
    }
    const p = at.pose;
    r.visible = !T.cut({ x: at.x, y: 0, z: at.z }) && Math.hypot(at.x - T.eye.x, at.z - T.eye.z, T.eye.y) < FAR;
    r.position.set(at.x, stands(f, p), at.z);
    r.rotation.set(0, -at.h, -p.lean * DEG);
    for (const k of ['armL', 'armR']) limb(f, k, ...p[k]);
    for (const k of ['foreL', 'foreR', 'legL', 'legR', 'shinL', 'shinR']) limb(f, k, p[k], 0);
  }
  /* how high he has to be for the lowest of his feet and knees to be on the deck */
  function stands(f, p) {
    const hip = f.rest.legL.y,
      thigh = -f.rest.shinL.y,
      shin = hip - thigh,
      s = Math.sin(p.lean * DEG),
      c = Math.cos(p.lean * DEG);
    let low = Infinity;
    for (const k of ['L', 'R']) {
      const a = p['leg' + k] * DEG,
        b = a + p['shin' + k] * DEG,
        x = thigh * Math.sin(a),
        y = hip - thigh * Math.cos(a);
      low = Math.min(low, y * c - x * s - 0.07, (y - shin * Math.cos(b)) * c - (x + shin * Math.sin(b)) * s);
    }
    return -low;
  }
  function hide(all) {
    for (const id in all || {}) for (const w in all[id]) all[id][w].g.root.visible = false;
  }
  /* at night a wand in each hand: the director's amber, the officer's green; those in green have a small white lamp */
  const LAMP = { director: 0xffa02a, officer: 0x38ff8a, near: 0xeaf2ff, far: 0xeaf2ff };
  let spot = null;
  function wands(dot) {
    spot = spot || new THREE.Vector3();
    for (const id in shown || {})
      for (const w in shown[id]) {
        const f = shown[id][w];
        if (!f.g.root.visible || f.off) continue;
        f.g.root.updateMatrixWorld(true);
        const lead = w === 'director' || w === 'officer';
        for (const k of lead ? ['foreL', 'foreR'] : ['foreR']) {
          if (!f.g.nodes[k]) continue;
          f.g.nodes[k].localToWorld(spot.set(0, -0.42, 0));
          dot(spot.x, spot.y, spot.z, lead ? 0.28 : 0.16, LAMP[w], lead ? 1.8 : 1.1);
        }
      }
  }
  return {
    plan,
    side,
    draw,
    wands,
    few: n => (most = n),
    clear() {
      hide(shown);
      for (const id in shown || {}) for (const w in shown[id]) shown[id][w].now = null;
    },
    /* for the tests: who is seen at a catapult, where, and how high their hands are */
    seen: id =>
      Object.entries((shown && shown[id]) || {})
        .filter(([, f]) => f.g.root.visible)
        .map(([who, f]) => ({
          who,
          x: f.now.x,
          z: f.now.z,
          h: f.now.h,
          armR: f.now.pose.armR[0],
          y: f.g.root.position.y,
        })),
  };
})();
