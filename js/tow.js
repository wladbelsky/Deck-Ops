'use strict';
/* TOW: how a tractor drives. Pure: the rules know where a tractor is and when it is needed (js/sim.js); this says
   what way it goes there and how it stands before the aircraft it tows, for whoever draws it (js/deck3d.js).

   TOW.track(mv, wheel) → { dt, bar, tug }: along a move (js/route.js), every `dt` s, the angle of the tow bar and of the
     tractor to the aircraft's own heading, rad (`wheel`: m its nose wheel is ahead of its middle). The rules say where the nose wheel is at every moment. A wheel goes
     where its bar points, so the bar lies along the nose wheel's path; the bar's other end is the tractor's hook,
     and a tractor goes where it looks, so its heading lies along the hook's path. Seen ahead and behind (`WIDE`),
     so that it swings out before a turn and not after it.
   TOW.pose(tr, tau, x, y, h, out) → { x, y, h, bar }: where the tractor is `tau` s into the move with the
     aircraft at x, y, h, and how far it is turned from its bar (rad)
   TOW.drive(from, to, o) → { len, legs, at(f, out) }: a way for a tractor by itself from one { x, y, h } to
     another: curves it can drive (`R`), round what stands on deck (o.walls: polygons; o.on: the deck's outline),
     and — unless o.ahead — the last of it astern, to put its bar on a nose wheel. at(f): where it is with the share
     f of its time gone, { x, y, h, run } (`run`: m driven, less those astern: how its wheels have turned) */
const TOW = (() => {
  /* the nose wheel ahead of the aircraft's middle, if nobody says (`TYPES[…].wheel`); the bar; the hook behind the tractor's middle, m */
  const NOSE = 4.4,
    BAR = 4.5,
    HOOK = 1.74,
    DT = 0.1,
    /* the most the bar stands from the aircraft's middle line, and the tractor from its bar, rad */
    MOST = 60 * DEG,
    BEND = 85 * DEG,
    /* s over which the bar's angle is smoothed, and the tractor's */
    WIDE = 3,
    WIDE2 = 0.8,
    /* the tightest curve a tractor drives, m; how it is tried, m; a step of the search, rad */
    R = 4.2,
    STEP = 0.6,
    TURN = Math.PI / 12;

  /* the mean over `sec` s about each moment, twice over: no corners left */
  function soft(v, sec) {
    const k = Math.max(1, Math.round(sec / DT / 2));
    for (let pass = 0; pass < 2; pass++) {
      const sum = [0];
      for (let i = 0; i < v.length; i++) sum.push(sum[i] + v[i]);
      v = v.map((_, i) => {
        const a = Math.max(0, i - k),
          b = Math.min(v.length, i + k + 1);
        return (sum[b] - sum[a]) / (b - a);
      });
    }
    return v;
  }
  /* what is not known (null) is as the next that is, or the last */
  function fill(v) {
    let next = null;
    for (let i = v.length - 1; i >= 0; i--) {
      if (v[i] === null) v[i] = next;
      else next = v[i];
    }
    let last = 0;
    for (let i = 0; i < v.length; i++) {
      if (v[i] === null) v[i] = last;
      else last = v[i];
    }
    return v;
  }
  function track(mv, nose) {
    const wheel = nose === undefined ? NOSE : nose,
      n = Math.ceil(mv.total / DT) + 1,
      P = [],
      N = [];
    for (let i = 0; i < n; i++) {
      const p = ROUTE.poseAt(mv, Math.min(mv.total, i * DT), {});
      P.push(p);
      N.push([p.x + Math.cos(p.h) * wheel, p.y + Math.sin(p.h) * wheel]);
    }
    const way = (A, i) => {
      const a = A[Math.max(0, i - 1)],
        b = A[Math.min(n - 1, i + 1)],
        dx = b[0] - a[0],
        dy = b[1] - a[1];
      return Math.hypot(dx, dy) < 0.04 ? null : Math.atan2(dy, dx);
    };
    /* the bar: along the way of the nose wheel; pushed astern it points the other way */
    let bar = P.map((p, i) => {
      const d = way(N, i);
      if (d === null) return null;
      let v = wrap(d - p.h);
      if (Math.abs(v) > 100 * DEG) v = wrap(v + Math.PI);
      return clamp(v, -MOST, MOST);
    });
    bar = soft(fill(bar), WIDE);
    /* the tractor: along the way of its hook, ahead or astern — whichever is nearer to how it stood */
    const H = P.map((p, i) => [N[i][0] + Math.cos(p.h + bar[i]) * BAR, N[i][1] + Math.sin(p.h + bar[i]) * BAR]);
    let was = 0,
      tug = P.map((p, i) => {
        const d = way(H, i);
        if (d === null) return null;
        let v = wrap(d - p.h - bar[i]);
        if (Math.abs(wrap(v + Math.PI) - was) < Math.abs(v - was)) v = wrap(v + Math.PI);
        return (was = clamp(v, -BEND, BEND));
      });
    tug = soft(fill(tug), WIDE2).map((v, i) => v + bar[i]);
    return { dt: DT, bar, tug, wheel };
  }
  function pose(tr, tau, x, y, h, out) {
    const f = clamp(tau / tr.dt, 0, tr.bar.length - 1),
      i = Math.min(tr.bar.length - 2, Math.floor(f)),
      u = tr.bar.length > 1 ? f - i : 0,
      get = v => (v.length > 1 ? lerp(v[i], v[i + 1], u) : v[0]);
    return stand(get(tr.bar), get(tr.tug), x, y, h, out, tr.wheel);
  }
  /* with the bar and the tractor at these angles to the aircraft */
  function stand(bar, tug, x, y, h, out, nose) {
    const wheel = nose === undefined ? NOSE : nose;
    out = out || {};
    out.x = x + Math.cos(h) * wheel + Math.cos(h + bar) * BAR + Math.cos(h + tug) * HOOK;
    out.y = y + Math.sin(h) * wheel + Math.sin(h + bar) * BAR + Math.sin(h + tug) * HOOK;
    out.h = h + tug;
    out.bar = tug - bar;
    return out;
  }

  /* ---- a way of its own ---- */
  const mod = v => ((v % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  /* The shortest curves from one pose to another going ahead only: an arc, a straight, an arc, each turn to either
     side → [[turn, m], …] of the four kinds, the shortest first */
  function curves(a, b) {
    const dx = b.x - a.x,
      dy = b.y - a.y,
      d = Math.hypot(dx, dy) / R,
      t = Math.atan2(dy, dx),
      al = mod(a.h - t),
      be = mod(b.h - t),
      sa = Math.sin(al),
      sb = Math.sin(be),
      ca = Math.cos(al),
      cb = Math.cos(be),
      cab = Math.cos(al - be),
      out = [];
    let p2 = 2 + d * d - 2 * cab + 2 * d * (sa - sb),
      k;
    if (p2 >= 0) {
      k = Math.atan2(cb - ca, d + sa - sb);
      out.push([1, mod(k - al), Math.sqrt(p2), 1, mod(be - k)]);
    }
    p2 = 2 + d * d - 2 * cab + 2 * d * (sb - sa);
    if (p2 >= 0) {
      k = Math.atan2(ca - cb, d - sa + sb);
      out.push([-1, mod(al - k), Math.sqrt(p2), -1, mod(k - be)]);
    }
    p2 = d * d - 2 + 2 * cab + 2 * d * (sa + sb);
    if (p2 >= 0) {
      const p = Math.sqrt(p2);
      k = Math.atan2(-ca - cb, d + sa + sb) - Math.atan2(-2, p);
      out.push([1, mod(k - al), p, -1, mod(k - be)]);
    }
    p2 = d * d - 2 + 2 * cab - 2 * d * (sa + sb);
    if (p2 >= 0) {
      const p = Math.sqrt(p2);
      k = Math.atan2(ca + cb, d - sa - sb) - Math.atan2(2, p);
      out.push([-1, mod(al - k), p, 1, mod(be - k)]);
    }
    return out
      .map(c => ({
        len: (c[1] + c[2] + c[4]) * R,
        parts: [
          [c[0], c[1] * R],
          [0, c[2] * R],
          [c[3], c[4] * R],
        ],
      }))
      .sort((p, q) => p.len - q.len);
  }
  /* on by `s` m from a pose, turning `k` (1, 0, −1), ahead (g = 1) or astern (−1) */
  function on(p, k, s, g) {
    const h = p.h + (k * s * g) / R;
    return k
      ? { x: p.x + (Math.sin(h) - Math.sin(p.h)) * R * k, y: p.y - (Math.cos(h) - Math.cos(p.h)) * R * k, h }
      : { x: p.x + Math.cos(p.h) * s * g, y: p.y + Math.sin(p.h) * s * g, h };
  }
  function drive(from, to, o) {
    o = o || {};
    const walls = (o.walls || []).map(w => {
        let x = 0,
          y = 0,
          r = 0;
        for (let i = 0; i < w.length; i += 2) {
          x += (w[i] * 2) / w.length;
          y += (w[i + 1] * 2) / w.length;
        }
        for (let i = 0; i < w.length; i += 2) r = Math.max(r, Math.hypot(w[i] - x, w[i + 1] - y));
        return { w, x, y, r2: r * r };
      }),
      /* (where it stands now and where it has to come to are never too near to anything) */
      clear = p => {
        if (Math.hypot(p.x - from.x, p.y - from.y) < 2.5 || Math.hypot(p.x - to.x, p.y - to.y) < 2.5) return true;
        for (const c of walls) {
          const dx = p.x - c.x,
            dy = p.y - c.y;
          if (dx * dx + dy * dy <= c.r2 && GEOM.inside(c.w, p.x, p.y)) return false;
        }
        return !o.on || GEOM.inside(o.on, p.x, p.y);
      },
      free = (p, k, len, g) => {
        for (let s = STEP; s < len; s += STEP) if (!clear(on(p, k, s, g))) return false;
        return clear(on(p, k, len, g));
      },
      /* the last of it: from a point ahead of where it has to stand, back */
      ends = (o.ahead ? [0] : [4, 7, 11, 2]).map(b => ({ b, p: on(to, 0, b, 1) }));
    /* from a pose straight to the end by arcs and a straight; blind: whatever stands in the way */
    const shot = (p, blind) => {
      let best = null;
      for (const e of ends) {
        if (e.b && !blind && !free(e.p, 0, e.b, -1)) continue;
        for (const c of curves(p, e.p)) {
          const len = c.len + e.b * 1.5;
          if (best && len >= best.len) break;
          let q = p,
            ok = true;
          for (const [k, s] of c.parts) {
            if (s < 1e-6) continue;
            if (!blind && !free(q, k, s, 1)) {
              ok = false;
              break;
            }
            q = on(q, k, s, 1);
          }
          if (!ok) continue;
          const parts = c.parts.map(([k, s]) => [k, s, 1]);
          if (e.b) parts.push([0, e.b, -1]);
          best = { len, parts };
          break;
        }
      }
      return best;
    };
    /* a search over short arcs, ahead and astern, until the rest can be driven at one go */
    let parts = null;
    const open = [{ p: from, g: 0, f: 0, dir: 1, prev: null, part: null }],
      seen = new Set();
    let best = null;
    for (let i = 0; open.length && i < 400; i++) {
      let bi = 0;
      for (let j = 1; j < open.length; j++) if (open[j].f < open[bi].f) bi = j;
      const c = open[bi];
      open[bi] = open[open.length - 1];
      open.pop();
      if (best && c.f >= best.len) break;
      const key = Math.round(c.p.x / 1.5) + '|' + Math.round(c.p.y / 1.5) + '|' + Math.round(mod(c.p.h) / TURN) + c.dir;
      if (seen.has(key)) continue;
      seen.add(key);
      const s = shot(c.p, false);
      if (s && (!best || c.g + s.len < best.len)) best = { len: c.g + s.len, from: c, parts: s.parts };
      /* (one good way is enough once it has been looked for a little) */
      if (best && i > 20) break;
      for (const g of [1, -1])
        for (const k of [0, 1, -1]) {
          const len = R * TURN * 2;
          if (!free(c.p, k, len, g)) continue;
          const p = on(c.p, k, len, g),
            cost = c.g + len * (g < 0 ? 1.6 : 1) + (g !== c.dir ? 4 : 0) + (k ? 0.3 : 0);
          open.push({ p, g: cost, f: cost + Math.hypot(p.x - to.x, p.y - to.y), dir: g, prev: c, part: [k, len, g] });
        }
    }
    if (best) {
      parts = best.parts;
      for (let c = best.from; c.prev; c = c.prev) parts.unshift(c.part);
    } else parts = shot(from, true).parts;
    /* one leg after another, each driven one way: it starts and stops at the end of each */
    const legs = [];
    let p = from,
      len = 0;
    for (const [k, s, g] of parts) {
      if (s < 1e-6) continue;
      let L = legs[legs.length - 1];
      if (!L || L.g !== g) legs.push((L = { g, len: 0, parts: [] }));
      L.parts.push({ p, k, s, at: L.len });
      L.len += s;
      len += s;
      p = on(p, k, s, g);
    }
    let sum = 0;
    for (const L of legs) sum += L.w = L.len + 3;
    return {
      len,
      legs,
      at(f, out) {
        out = out || {};
        if (!legs.length) return Object.assign(out, { x: to.x, y: to.y, h: to.h, run: 0 });
        let w = clamp(f, 0, 1) * sum,
          run = 0,
          i = 0;
        while (i < legs.length - 1 && w > legs[i].w) {
          w -= legs[i].w;
          run += legs[i].len * legs[i].g;
          i++;
        }
        const L = legs[i],
          u = clamp(w / L.w, 0, 1),
          /* gathering way for `e` of the leg, steady, slowing for as long */
          e = clamp(3 / L.len, 0.12, 0.5),
          v = 1 / (1 - e),
          s =
            L.len *
            (u < e ? (v * u * u) / (2 * e) : u > 1 - e ? 1 - (v * (1 - u) * (1 - u)) / (2 * e) : v * (u - e / 2));
        let j = L.parts.length - 1;
        while (j > 0 && L.parts[j].at > s) j--;
        const q = L.parts[j];
        Object.assign(out, on(q.p, q.k, clamp(s - q.at, 0, q.s), L.g));
        out.run = run + s * L.g;
        return out;
      },
    };
  }

  return { NOSE, BAR, HOOK, track, pose, stand, drive };
})();
