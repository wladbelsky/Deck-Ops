'use strict';
/* Ways over the deck. Pure.
   An aircraft goes from node to node of DECK's graph, nose first under its own power or tail first behind a tractor
   (its heading along a way is the way's direction or the opposite), and turns on the spot only where a node lets it.
   A way is good when the room the aircraft takes, tried every STEP metres at the time it would be there, meets no
   other aircraft: one that stands, or one that moves — where *that* one will be at that time (its own way is kept:
   whoever plans later gives way). So aircraft follow one another in trail, and nobody ever has to stop half way.
   A **move** is { segs, total, to, t0 }: `segs` are waits, turns and runs with their durations. */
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
    /* s: another aircraft's way is kept clear this long before and after it */
    TRAIL = [-3, 0, 3];
  /* the room an aircraft takes where a landing ends, its wings still spread */
  const TRAP = TYPES.foot('fa18e', DECK.nodes.T.x, DECK.nodes.T.y, DECK.nodes.T.h, 1);
  const DECKED = { parked: 1, moving: 1, hookup: 1, ready: 1, stroke: 1, rollout: 1, trapped: 1 };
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

  /* the room a standing aircraft takes, kept until it stands elsewhere */
  const kept = new WeakMap();
  function standing(a) {
    const key = a.x + '|' + a.y + '|' + a.h + '|' + a.spread;
    let c = kept.get(a);
    if (!c || c.key !== key) kept.set(a, (c = { key, foot: TYPES.foot(a.type, a.x, a.y, a.h, a.spread) }));
    return c.foot;
  }

  const tmp = {};
  /* what is in the way of `me` standing at x, y, h at the time t: an aircraft, 'landing', or null */
  function blocker(S, me, x, y, h, t, sc) {
    const others = sc.others,
      locks = sc.locks;
    let mine = null;
    const reach = TYPES[me.type].reach;
    for (const o of others) {
      const R = reach + TYPES[o.type].reach,
        R2 = R * R;
      if (!o.move) {
        const dx = o.x - x,
          dy = o.y - y;
        if (dx * dx + dy * dy > R2) continue;
        mine = mine || TYPES.foot(me.type, x, y, h, 0);
        if (GEOM.touch(mine, standing(o))) return o;
        continue;
      }
      for (const d of TRAIL) {
        const p = poseAt(o.move, t + d - o.move.t0, tmp),
          dx = p.x - x,
          dy = p.y - y;
        if (dx * dx + dy * dy > R2) continue;
        mine = mine || TYPES.foot(me.type, x, y, h, 0);
        if (GEOM.touch(mine, TYPES.foot(o.type, p.x, p.y, p.h, 0))) return o;
      }
    }
    if (!locks.length) return null;
    mine = mine || TYPES.foot(me.type, x, y, h, 0);
    for (const until of locks) if (t <= until && DECK.onLA(mine)) return 'landing';
    /* and where the landing ends an aircraft will stand, for longer than anyone can tell */
    return GEOM.touch(mine, TRAP) ? 'landing' : null;
  }

  /* what a way has to keep clear of: the other aircraft on deck, and the landing area until each landing under way
     is over */
  function scene(S, me, opt) {
    if (opt.free) return { others: [], locks: [] };
    return {
      others: S.ac.filter(o => o !== me && onDeck(o)),
      locks: S.ac.filter(o => o.state === 'final' || o.state === 'rollout').map(o => o.lock),
    };
  }

  const hk = h => {
    const d = Math.round(wrap(h) / DEG);
    return d === -180 ? 180 : d;
  };

  /* Every node and heading `me` can come to, and when: a map 'node|heading°' → { n, h, t, prev, rev, turn }.
     opt.free: as if the deck were empty. opt.from: { n, h, t } in place of where it stands now. */
  function search(S, me, opt) {
    opt = opt || {};
    const T = TYPES[me.type],
      sc = scene(S, me, opt),
      hit = (x, y, h, t) => blocker(S, me, x, y, h, t, sc),
      from = opt.from || { n: me.at, h: me.h, t: S.t + START },
      open = [{ n: from.n, h: from.h, t: from.t, prev: null, rev: 0, turn: 0 }],
      seen = new Map();
    while (open.length) {
      let bi = 0;
      for (let i = 1; i < open.length; i++) if (open[i].t < open[bi].t) bi = i;
      const cur = open.splice(bi, 1)[0],
        key = cur.n + '|' + hk(cur.h);
      if (seen.has(key)) continue;
      seen.set(key, cur);
      const A = DECK.nodes[cur.n];
      for (const e of DECK.out[cur.n])
        for (let rev = 0; rev < 2; rev++) {
          const he = rev ? wrap(e.dir + Math.PI) : e.dir,
            d = wrap(he - cur.h),
            turn = Math.abs(d);
          if (turn > FREE && !A.pivot) continue;
          if (seen.has(e.to + '|' + hk(he))) continue;
          const B = DECK.nodes[e.to];
          let t = cur.t,
            ok = true;
          if (turn > 1e-4) {
            const n = Math.max(1, Math.ceil(turn / PIVOT)),
              dur = turn / T.turn;
            for (let i = 1; i <= n && ok; i++) if (hit(A.x, A.y, cur.h + (d * i) / n, t + (dur * i) / n)) ok = false;
            t += dur;
          }
          if (!ok) continue;
          const v = rev ? T.tow : T.taxi,
            n = Math.max(1, Math.ceil(e.len / STEP));
          for (let i = 1; i <= n && ok; i++) {
            const f = i / n;
            if (hit(lerp(A.x, B.x, f), lerp(A.y, B.y, f), he, t + (e.len * f) / v)) ok = false;
          }
          if (!ok) continue;
          open.push({ n: e.to, h: he, t: t + e.len / v, prev: cur, rev, turn: turn > 1e-4 ? d : 0 });
        }
    }
    return seen;
  }

  /* the move that ends at the place `to`, out of what `search` found; null if there is none */
  function arrive(S, me, seen, to, opt) {
    opt = opt || {};
    const P = DECK.nodes[to],
      T = TYPES[me.type],
      sc = scene(S, me, opt);
    let best = null;
    for (const st of seen.values()) {
      if (st.n !== to || !st.prev) continue;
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
    /* it will stand there: nobody's way may lead through it later */
    const mine = TYPES.foot(me.type, P.x, P.y, P.h, 0);
    for (const o of sc.others) {
      if (!o.move) continue;
      for (let t = best.t; t <= o.move.t0 + o.move.total + 1; t += 1) {
        const p = poseAt(o.move, t - o.move.t0, tmp);
        if (GEOM.touch(mine, TYPES.foot(o.type, p.x, p.y, p.h, 0))) return null;
      }
    }
    const chain = [];
    for (let s = best.st; s.prev; s = s.prev) chain.unshift(s);
    const t0 = opt.from ? opt.from.t : S.t,
      first = chain[0].prev,
      segs = [];
    if (first.t > t0)
      segs.push({ k: 'wait', x: DECK.nodes[first.n].x, y: DECK.nodes[first.n].y, h: first.h, dur: first.t - t0 });
    for (const s of chain) {
      const A = DECK.nodes[s.prev.n],
        B = DECK.nodes[s.n];
      if (s.turn) segs.push({ k: 'turn', x: A.x, y: A.y, h0: s.prev.h, d: s.turn, dur: Math.abs(s.turn) / T.turn });
      segs.push({
        k: 'run',
        x0: A.x,
        y0: A.y,
        x1: B.x,
        y1: B.y,
        h: s.h,
        rev: s.rev,
        dur: Math.hypot(B.x - A.x, B.y - A.y) / (s.rev ? T.tow : T.taxi),
      });
    }
    if (best.last)
      segs.push({ k: 'turn', x: P.x, y: P.y, h0: best.st.h, d: best.last, dur: Math.abs(best.last) / T.turn });
    let total = 0;
    for (const s of segs) total += s.dur;
    return { segs, total, to, t0 };
  }

  /* s a move from one place to another takes on an empty deck */
  const ideals = new Map();
  function ideal(S, me, to) {
    const key = me.type + '|' + me.at + '|' + to;
    if (!ideals.has(key)) {
      const mv = arrive(S, me, search(S, me, { free: true }), to, { free: true });
      ideals.set(key, mv ? mv.total : Infinity);
    }
    return ideals.get(key);
  }

  return {
    START,
    ideal,
    onDeck,
    poseAt,
    search,
    arrive,
    /* a move of `me` to the place `to`, or null */
    plan(S, me, to, opt) {
      return arrive(S, me, search(S, me, opt), to, opt);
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
  };
})();
