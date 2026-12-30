'use strict';
/* Ways over the deck. Pure.
   An aircraft goes from node to node of DECK's graph, nose first under its own power or tail first behind a tractor
   (its heading along a way is the way's direction or the opposite), and turns on the spot only where a node lets it.
   Tail first only where it has to: backing out of where it stands until it has turned or gone ahead, and backing
   into a place with no room to turn. Never along the lanes in the middle of a move.

   A way is good **when it is begun**: the room the aircraft takes, tried every STEP meters, meets no aircraft that
   stands, and — for the first NEAR seconds of the way — none that is under way, where that one is now. After that
   nobody keeps the way clear: two ways may cross, an aircraft may park in another's way, and then they collide unless
   one is held (js/sim.js). `meet` says beforehand whether a way would run into what is known now.

   An aircraft with nobody in it (`pilot` false) is towed all the way. `tug`: the move needs a tractor —
   it is towed, or some of it is tail first.

   A **move** is { segs, total, to, t0, tug }: `segs` are waits, turns and runs with their durations. A run knows the nodes
   it joins (`a`, `b`), a turn its node (`n`), so that an aircraft stopped half way knows where it is: its `off` is
   { from, to, rev } — on the way between two nodes (the same node twice: turning on it). */
const ROUTE = (() => {
  const STEP = 2,
    /* rad between the headings a turn on the spot is tried at */
    PIVOT = 10 * DEG,
    /* s before a standing aircraft moves off: chocks and chains */
    START = 3,
    /* a change of heading this small is steering, not a turn on the spot */
    FREE = 20 * DEG,
    /* a place is entered at its own heading, to this much */
    SAME = 3 * DEG,
    /* s of a way that are kept clear of where the aircraft under way are when it is begun */
    NEAR = 12;
  /* the room an aircraft takes where a landing ends, its wings still spread */
  const traps = {},
    trap = () => {
      const T = DECK.nodes.T,
        id = DECK.era.id;
      return traps[id] || (traps[id] = TYPES.foot(DECK.era.wing.plan, T.x, T.y, T.h, 1));
    };
  /* m/s along a way: tail first behind a tractor, towed nose first, or under its own power */
  const speed = (me, rev) => (rev ? TYPES[me.type].tow : towed(me) ? TYPES[me.type].pull : TYPES[me.type].taxi);
  const DECKED = { parked: 1, moving: 1, hookup: 1, ready: 1, stroke: 1, rollout: 1, trapped: 1, spool: 1, settle: 1 };
  /* nobody sits in it, it does not run, or it is a helicopter: a tractor takes it all the way */
  const towed = me => me.pilot === false || !!me.dead || !!TYPES[me.type].heli;
  const onDeck = a => DECKED[a.state] === 1;

  /* where a move has its aircraft `tau` seconds after its start → out { x, y, h } */
  function poseAt(mv, tau, out) {
    out = out || {};
    let t = tau;
    for (const s of mv.segs) {
      if (t < s.dur || s === mv.segs[mv.segs.length - 1]) {
        const f = s.dur > 0 ? clamp(t / s.dur, 0, 1) : 1;
        if (s.k === 'run') {
          out.x = lerp(s.x0, s.x1, f);
          out.y = lerp(s.y0, s.y1, f);
          out.h = s.h;
        } else {
          out.x = s.x;
          out.y = s.y;
          out.h = s.k === 'turn' ? s.h0 + s.d * f : s.h;
        }
        return out;
      }
      t -= s.dur;
    }
    return out;
  }
  /* the part of a move its aircraft is in `tau` seconds after its start */
  function segAt(mv, tau) {
    let t = tau;
    for (const s of mv.segs) {
      if (t < s.dur) return s;
      t -= s.dur;
    }
    return mv.segs[mv.segs.length - 1];
  }

  /* the room a standing aircraft takes, kept until it stands elsewhere */
  const kept = new WeakMap();
  function standing(a) {
    const key = a.x + '|' + a.y + '|' + a.h + '|' + a.spread;
    let c = kept.get(a);
    if (!c || c.key !== key) kept.set(a, (c = { key, foot: TYPES.foot(a.type, a.x, a.y, a.h, a.spread) }));
    return c.foot;
  }

  /* what is in the way of `me` standing at x, y, h at the time t: an aircraft, 'landing', or null */
  function blocker(S, me, x, y, h, t, sc) {
    let mine = null;
    const reach = TYPES[me.type].reach;
    for (const o of sc.others) {
      if (o.move && t > sc.t0 + NEAR) continue;
      const R = reach + TYPES[o.type].reach,
        dx = o.x - x,
        dy = o.y - y,
        d2 = dx * dx + dy * dy;
      if (d2 > R * R) continue;
      /* one it stands against already (after a collision, or held close by): it may move away from it */
      const d0 = sc.close.get(o);
      if (d0 !== undefined && d2 >= d0 - 1e-6) continue;
      mine = mine || TYPES.foot(me.type, x, y, h, 0);
      if (GEOM.touch(mine, o.move ? TYPES.foot(o.type, o.x, o.y, o.h, 0) : standing(o))) return o;
    }
    if (!sc.locks.length) return null;
    mine = mine || TYPES.foot(me.type, x, y, h, 0);
    for (const until of sc.locks) if (t <= until && DECK.onLA(mine)) return 'landing';
    /* and where the landing ends an aircraft will stand, for longer than anyone can tell */
    return GEOM.touch(mine, trap()) ? 'landing' : null;
  }

  /* what a way has to keep clear of: the other aircraft on deck, and the landing area until each landing under way
     is over */
  function scene(S, me, opt) {
    const sc = { others: [], locks: [], t0: S.t, close: new Map() };
    if (opt.free) return sc;
    sc.others = S.ac.filter(o => o !== me && onDeck(o));
    sc.locks = S.ac.filter(o => o.state === 'final' || o.state === 'rollout').map(o => o.lock);
    if (opt.from || me.x === undefined) return sc;
    const mine = TYPES.foot(me.type, me.x, me.y, me.h, 0);
    for (const o of sc.others) {
      const dx = o.x - me.x,
        dy = o.y - me.y,
        R = TYPES[me.type].reach + TYPES[o.type].reach;
      if (dx * dx + dy * dy > R * R) continue;
      if (GEOM.touch(mine, TYPES.foot(o.type, o.x, o.y, o.h, o.move ? 0 : o.spread)))
        sc.close.set(o, dx * dx + dy * dy);
    }
    return sc;
  }

  const hk = h => {
    const d = Math.round(wrap(h) / DEG);
    return d === -180 ? 180 : d;
  };

  /* where a way of `me` can begin: the node it stands at, or — stopped half way between two — either of them, with
     the stretch that leads there (`lead`) */
  function roots(S, me, opt, sc) {
    if (opt.from) return [{ n: opt.from.n, h: opt.from.h, t: opt.from.t, lead: null }];
    const t = S.t + START;
    if (me.at) return [{ n: me.at, h: me.h, t, lead: null }];
    const off = me.off;
    if (!off) return [];
    if (off.from === off.to) return [{ n: off.from, h: me.h, t, lead: null }];
    const out = [];
    for (const [n, behind, rev] of [
      [off.to, off.from, off.rev ? 1 : 0],
      [off.from, off.to, off.rev ? 0 : 1],
    ]) {
      const N = DECK.nodes[n],
        len = Math.hypot(N.x - me.x, N.y - me.y),
        v = speed(me, rev),
        steps = Math.max(1, Math.ceil(len / STEP));
      let ok = true;
      for (let i = 1; i <= steps && ok; i++) {
        const f = i / steps;
        if (blocker(S, me, lerp(me.x, N.x, f), lerp(me.y, N.y, f), me.h, t + (len * f) / v, sc)) ok = false;
      }
      if (ok)
        out.push({
          n,
          h: me.h,
          t: t + len / v,
          lead: { k: 'run', x0: me.x, y0: me.y, x1: N.x, y1: N.y, h: me.h, rev, a: behind, b: n, dur: len / v },
        });
    }
    return out;
  }

  /* Every node and heading `me` can come to, and when: a map 'node|heading°|backing' → { n, h, t, prev, rev, turn,
     back, lead }. `back`: it has only backed straight out so far, and may go on tail first.
     opt.free: as if the deck were empty; opt.side: by the side ways, too. opt.from: { n, h, t } in place of where it stands now. */
  function search(S, me, opt) {
    const side = !!(opt && opt.side),
      found = side ? sided : usual;
    if (opt && (opt.free || opt.from)) return look(S, me, opt);
    /* asked again before anything has changed (a handler tries one place after another): the same answer */
    let sig = S.t + '|' + me.at + '|' + me.x + '|' + me.y + '|' + me.h + '|' + me.pilot + '|' + !!me.dead;
    for (const o of S.ac)
      if (o !== me && onDeck(o))
        sig += '|' + o.id + ',' + o.x + ',' + o.y + ',' + o.h + ',' + o.spread + (o.move ? 'm' : '');
      else if (o.state === 'final' || o.state === 'rollout') sig += '|L' + o.lock;
    const c = found.get(me);
    if (c && c.sig === sig) return c.seen;
    const seen = look(S, me, { side });
    found.set(me, { sig, seen });
    return seen;
  }
  const usual = new WeakMap(),
    sided = new WeakMap();
  function look(S, me, opt) {
    const T = TYPES[me.type],
      sc = scene(S, me, opt),
      hit = (x, y, h, t) => blocker(S, me, x, y, h, t, sc),
      open = roots(S, me, opt, sc).map(r => ({
        n: r.n,
        h: r.h,
        t: r.t,
        prev: null,
        rev: 0,
        turn: 0,
        back: 1,
        lead: r.lead,
      })),
      seen = new Map();
    while (open.length) {
      let bi = 0;
      for (let i = 1; i < open.length; i++) if (open[i].t < open[bi].t) bi = i;
      const cur = open.splice(bi, 1)[0],
        key = cur.n + '|' + hk(cur.h) + '|';
      if (seen.has(key + cur.back)) continue;
      seen.set(key + cur.back, cur);
      /* one still backing out can do all that one that is not can: coming here again later, nose first, is no gain
         (it would be backing off and rolling up again just to pass the time) */
      if (cur.back && !seen.has(key + 0)) seen.set(key + 0, cur);
      const A = DECK.nodes[cur.n];
      for (const e of DECK.out[cur.n])
        for (let rev = 0; rev < 2; rev++) {
          if (e.side && !opt.side) continue;
          const he = rev ? wrap(e.dir + Math.PI) : e.dir,
            d = wrap(he - cur.h),
            turn = Math.abs(d);
          if (turn > FREE && !A.pivot) continue;
          const B = DECK.nodes[e.to],
            back = rev && cur.back && turn <= FREE ? 1 : 0;
          if (rev && !back && B.pivot) continue;
          if (seen.has(e.to + '|' + hk(he) + '|' + back)) continue;
          let t = cur.t,
            ok = true;
          if (turn > 1e-4) {
            const n = Math.max(1, Math.ceil(turn / PIVOT)),
              dur = turn / T.turn;
            for (let i = 1; i <= n && ok; i++) if (hit(A.x, A.y, cur.h + (d * i) / n, t + (dur * i) / n)) ok = false;
            t += dur;
          }
          if (!ok) continue;
          const v = speed(me, rev),
            n = Math.max(1, Math.ceil(e.len / STEP));
          for (let i = 1; i <= n && ok; i++) {
            const f = i / n;
            if (hit(lerp(A.x, B.x, f), lerp(A.y, B.y, f), he, t + (e.len * f) / v)) ok = false;
          }
          if (!ok) continue;
          open.push({ n: e.to, h: he, t: t + e.len / v, prev: cur, rev, turn: turn > 1e-4 ? d : 0, back, lead: null });
        }
    }
    return seen;
  }

  /* A way that is much longer than the straight one: more than so many times as long, and s besides */
  const LONG = { times: 1.25, slack: 15 };
  const long = (S, me, to, mv) => mv.total > LONG.times * ideal(S, me, to) + LONG.slack;
  /* The move that ends at the place `to`, out of what `search` found; null if there is none. opt.side: by a side way (`link` in
     js/deck.js), too, where the usual ones are shut or a long way round. That is for the player's orders: the handler plays by the usual
     ways (js/handler.js: with one more it put the aircraft elsewhere, and those that had landed found no room at the edge) */
  function arrive(S, me, seen, to, opt) {
    const mv = come(S, me, seen, to, opt);
    if (!opt || !opt.side || !DECK.sides || (mv && !long(S, me, to, mv))) return mv;
    const by = come(S, me, search(S, me, { side: true }), to, opt);
    return by && (!mv || by.total < mv.total) ? by : mv;
  }
  function come(S, me, seen, to, opt) {
    opt = opt || {};
    const P = DECK.nodes[to],
      T = TYPES[me.type],
      sc = scene(S, me, opt);
    let best = null;
    for (const st of seen.values()) {
      if (st.n !== to) continue;
      /* (it stands there already) */
      if (!st.prev && (opt.from || me.at === to)) continue;
      const d = wrap(P.h - st.h),
        turn = Math.abs(d);
      let t = st.t,
        last = 0;
      if (turn > SAME) {
        if (!P.pivot) continue;
        const n = Math.ceil(turn / PIVOT),
          dur = turn / T.turn;
        let ok = true;
        for (let i = 1; i <= n && ok; i++)
          if (blocker(S, me, P.x, P.y, st.h + (d * i) / n, t + (dur * i) / n, sc)) ok = false;
        if (!ok) continue;
        t += dur;
        last = d;
      }
      if (!best || t < best.t) best = { st, t, last };
    }
    if (!best) return null;
    const chain = [];
    let root = best.st;
    for (let s = best.st; s.prev; s = s.prev) {
      chain.unshift(s);
      root = s.prev;
    }
    const t0 = opt.from ? opt.from.t : S.t,
      segs = [];
    if (!opt.from) segs.push({ k: 'wait', x: me.x, y: me.y, h: me.h, dur: START, at: me.at, off: me.off || null });
    if (root.lead) segs.push(root.lead);
    for (const s of chain) {
      const A = DECK.nodes[s.prev.n],
        B = DECK.nodes[s.n];
      if (s.turn)
        segs.push({ k: 'turn', x: A.x, y: A.y, h0: s.prev.h, d: s.turn, n: A.id, dur: Math.abs(s.turn) / T.turn });
      segs.push({
        k: 'run',
        x0: A.x,
        y0: A.y,
        x1: B.x,
        y1: B.y,
        h: s.h,
        rev: s.rev,
        a: A.id,
        b: B.id,
        dur: Math.hypot(B.x - A.x, B.y - A.y) / speed(me, s.rev),
      });
    }
    if (best.last)
      segs.push({ k: 'turn', x: P.x, y: P.y, h0: best.st.h, d: best.last, n: P.id, dur: Math.abs(best.last) / T.turn });
    let total = 0,
      tug = towed(me);
    for (const s of segs) {
      total += s.dur;
      if (s.rev) tug = true;
    }
    /* (the supply helicopter is moved by nobody: it has no speed, and its way would never end) */
    return isFinite(total) ? { segs, total, to, t0, tug } : null;
  }

  /* s a move from one place to another takes on an empty deck (from half way between two: no saying) */
  const ideals = new Map();
  function ideal(S, me, to) {
    if (!me.at) return Infinity;
    const key = DECK.era.id + '|' + me.type + '|' + me.at + '|' + to + (towed(me) ? '|towed' : '');
    if (!ideals.has(key)) {
      const mv = arrive(S, me, search(S, me, { free: true }), to, { free: true });
      ideals.set(key, mv ? mv.total : Infinity);
    }
    return ideals.get(key);
  }

  const pa = {},
    pb = {};
  /* Would a move of `me`, begun now, run into anything that is known now — an aircraft under way, where its own way
     has it at that time, or where it comes to rest — or would one of those run into `me` where it comes to rest?
     → { with: aircraft, t: seconds from now } or null. Nobody enforces this: it is what a careful handler looks at. */
  function meet(S, me, mv) {
    const movers = S.ac.filter(o => o !== me && o.state === 'moving' && o.move),
      reach = TYPES[me.type].reach;
    if (!movers.length) return null;
    let end = mv.t0 + mv.total;
    for (const o of movers) end = Math.max(end, o.move.t0 + o.move.total);
    for (let t = Math.max(S.t, mv.t0); t <= end + 1; t += 0.5) {
      poseAt(mv, t - mv.t0, pa);
      let mine = null;
      for (const o of movers) {
        poseAt(o.move, t - o.move.t0, pb);
        const R = reach + TYPES[o.type].reach,
          dx = pb.x - pa.x,
          dy = pb.y - pa.y;
        if (dx * dx + dy * dy > R * R) continue;
        mine = mine || TYPES.foot(me.type, pa.x, pa.y, pa.h, 0);
        if (GEOM.touch(mine, TYPES.foot(o.type, pb.x, pb.y, pb.h, 0))) return { with: o, t: t - S.t };
      }
    }
    return null;
  }

  return DECK.bound({
    START,
    NEAR,
    LONG,
    ideal,
    long,
    onDeck,
    poseAt,
    segAt,
    search,
    arrive,
    meet,
    /* a move of `me` to the place `to`, or null */
    plan(S, me, to, opt) {
      return arrive(S, me, search(S, me, opt && opt.side ? null : opt), to, opt);
    },
    /* who stands or passes in a move's way right now: the aircraft it would meet */
    blockers(S, me, mv) {
      const by = [],
        others = S.ac.filter(o => o !== me && onDeck(o)),
        p = {};
      for (let t = 0; t <= mv.total + 0.5; t += 0.5) {
        poseAt(mv, t, p);
        const mine = TYPES.foot(me.type, p.x, p.y, p.h, 0);
        for (const o of others)
          if (!by.includes(o) && GEOM.touch(mine, TYPES.foot(o.type, o.x, o.y, o.h, o.spread))) by.push(o);
      }
      return by;
    },
    /* where a move turns right round and goes back the way it came: [{ x, y, h0, d }] — on a drawing the two ways are one line */
    turns(mv) {
      const S = mv.segs;
      return S.filter(
        (s, i) =>
          s.k === 'turn' && Math.abs(s.d) > 150 * DEG && i && S[i - 1].k === 'run' && S[i + 1] && S[i + 1].k === 'run'
      ).map(({ x, y, h0, d }) => ({ x, y, h0, d }));
    },
    /* … drawn there as an arrow that goes round, of the radius r (m), or the line only seems to end: → { arc, head }, corners as `trace` gives them */
    loop(t, r) {
      const way = Math.sign(t.d) || 1,
        sweep = way * Math.PI * 1.45,
        /* (open where the way comes in and goes out) */
        from = t.h0 + way * (Math.PI + 0.5),
        at = (a, k) => [t.x + r * k * Math.cos(a), t.y + r * k * Math.sin(a)],
        arc = [];
      for (let i = 0; i <= 20; i++) arc.push(...at(from + (sweep * i) / 20, 1));
      const a = from + sweep,
        on = way * 0.62;
      return { arc, head: [...at(a + on, 1.08), ...at(a - on * 0.12, 1.5), ...at(a - on * 0.12, 0.5)] };
    },
    /* the corners of a move, to draw it: [x0, y0, x1, y1, …] */
    trace(mv) {
      const out = [];
      for (const s of mv.segs)
        if (s.k === 'run') {
          if (!out.length) out.push(s.x0, s.y0);
          out.push(s.x1, s.y1);
        }
      return out;
    },
  });
})();
