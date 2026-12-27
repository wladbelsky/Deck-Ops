'use strict';
/* ===== The mesher: models written as formulas, turned into triangles =====
   A model is a list of parts (what moves by itself: a wing's outer panel, a flap, a wheel leg), every part a few
   buckets of triangles by material. Everything is made of closed skins (`loft`: rings of points joined one to the
   next), which are turned outside out by their volume, so a mirrored half needs no care. Normals are worked out at
   the end: smooth over an edge flatter than the crease angle, sharp over a steeper one. Colours are sRGB, per
   vertex: given with the skin, or asked of the part's paint with the point and its normal.
   Model space: x forward, y up, z to starboard, metres. Pure. */
const MESH = (() => {
  let parts, part, mat, xf, col;
  const CREASE = Math.cos(38 * DEG);

  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k],
    dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    len = a => Math.hypot(a[0], a[1], a[2]),
    unit = a => {
      const l = len(a) || 1;
      return [a[0] / l, a[1] / l, a[2] / l];
    },
    mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
    /* 0xrrggbb → [r, g, b] */
    hex = h => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];

  function open() {
    parts = [];
    part = null;
    mat = 'paint';
    xf = null;
    col = null;
  }
  /* a new part: what follows is its; `pivot` and `axis` are where and about what it turns, `paint` its colours */
  function begin(name, o = {}) {
    part = {
      name,
      parent: o.parent || null,
      pivot: o.pivot || [0, 0, 0],
      axis: o.axis ? unit(o.axis) : [0, 0, 1],
      paint: o.paint || null,
      g: {},
    };
    parts.push(part);
    mat = 'paint';
    col = null;
    return part;
  }
  /* the material, and the colour (a number, or null: ask the paint) of what follows */
  function use(m, c = null) {
    mat = m;
    col = c;
  }
  /* what is made inside `fn` is moved by `f` (a point → a point); these nest */
  function place(f, fn) {
    const was = xf;
    xf = was ? p => was(f(p)) : f;
    fn();
    xf = was;
  }
  /* both sides: fn(s, side) with s = 1 to starboard and −1 to port, everything made in it mirrored */
  function both(fn) {
    for (const s of [1, -1])
      place(
        p => [p[0], p[1], p[2] * s],
        () => fn(s, s > 0 ? 'R' : 'L')
      );
  }
  /* a point as it will stand (for a part's pivot given inside `place` or `both`) */
  const P = p => (xf ? xf(p) : p);

  /* triangles of one closed skin: turned so that they face out, then put into the bucket */
  function emit(tris, extra, inside) {
    let vol = 0;
    for (const t of tris.concat(extra || [])) vol += dot(t[0], cross(t[1], t[2]));
    const flip = vol < 0 !== !!inside,
      b = part.g[mat] || (part.g[mat] = { P: [], C: [] }),
      c = col === null ? null : typeof col === 'number' ? hex(col) : col;
    for (const t of tris) {
      const q = flip ? [t[0], t[2], t[1]] : t;
      for (const p of q) {
        b.P.push(p[0], p[1], p[2]);
        if (c) b.C.push(c[0], c[1], c[2]);
        else b.C.push(NaN, NaN, NaN);
      }
    }
  }
  const fan = (ring, out) => {
    const c = mul(
      ring.reduce((a, p) => add(a, p), [0, 0, 0]),
      1 / ring.length
    );
    for (let i = 0; i < ring.length; i++) out.push([c, ring[i], ring[(i + 1) % ring.length]]);
  };
  /* rings of as many points each, joined one to the next; `capA` / `capB` (default: closed) shut the ends;
     `inside`: seen from within (a duct) */
  function loft(rings, o = {}) {
    const R = rings.map(r => r.map(P)),
      tris = [],
      caps = [],
      n = R[0].length;
    for (let i = 0; i + 1 < R.length; i++)
      for (let k = 0; k < n; k++) {
        const a = R[i][k],
          b = R[i][(k + 1) % n],
          c = R[i + 1][(k + 1) % n],
          d = R[i + 1][k];
        tris.push([a, b, c], [a, c, d]);
      }
    const A = [],
      B = [];
    fan(R[0].slice().reverse(), A);
    fan(R[R.length - 1], B);
    (o.capA === false ? caps : tris).push(...A);
    (o.capB === false ? caps : tris).push(...B);
    emit(tris, caps, o.inside);
  }
  /* a body of revolution about the line from p0 along `dir`: prof = [[how far along, radius], …] */
  function spin(p0, dir, prof, n = 16, o = {}) {
    const d = unit(dir),
      u = unit(cross(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])),
      v = cross(d, u);
    loft(
      prof.map(([t, r]) =>
        Array.from({ length: n }, (_, k) => {
          const a = (k / n) * Math.PI * 2;
          return add(add(p0, mul(d, t)), add(mul(u, Math.cos(a) * r), mul(v, Math.sin(a) * r)));
        })
      ),
      o
    );
  }
  const tube = (a, b, r0, r1 = r0, n = 10) =>
    spin(
      a,
      sub(b, a),
      [
        [0, r0],
        [len(sub(b, a)), r1],
      ],
      n
    );
  /* a ball, or an egg: radii along x, y, z */
  function ball(c, rx, ry = rx, rz = rx, n = 14) {
    const rings = [];
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI,
        r = Math.sin(a) || 1e-4;
      rings.push(
        Array.from({ length: n }, (_, k) => {
          const b = (k / n) * Math.PI * 2;
          return [c[0] + Math.cos(a) * rx, c[1] + Math.cos(b) * r * ry, c[2] + Math.sin(b) * r * rz];
        })
      );
    }
    loft(rings);
  }
  /* a flat outline (points in space, in order) given a thickness: `off` is the vector to its other face */
  const plate = (outline, off) => loft([outline, outline.map(p => add(p, off))]);
  const box = (c, hx, hy, hz) =>
    plate(
      [
        [c[0] - hx, c[1] - hy, c[2] - hz],
        [c[0] + hx, c[1] - hy, c[2] - hz],
        [c[0] + hx, c[1] + hy, c[2] - hz],
        [c[0] - hx, c[1] + hy, c[2] - hz],
      ],
      [0, 0, 2 * hz]
    );

  /* ---- a lifting surface ----
     A station: { le: the leading edge's point, chord (along −x), t: thickness as a part of the chord, up: the unit
     vector its thickness is measured along }. The piece between the chord fractions a and b, m points a side. */
  const foil = (u, t) =>
    5 * t * (0.2969 * Math.sqrt(u) - 0.126 * u - 0.3516 * u * u + 0.2843 * u ** 3 - 0.1036 * u ** 4);
  function foilRing(st, a, b, m) {
    const top = [],
      bot = [];
    for (let i = 0; i <= m; i++) {
      /* closer points toward the leading edge, where it curves */
      const f = i / m,
        u = a + (b - a) * (a === 0 ? f * f : f),
        h = Math.max(foil(u, st.t), 0.0012) * st.chord,
        p = [st.le[0] - u * st.chord, st.le[1], st.le[2]];
      top.push(add(p, mul(st.up, h)));
      bot.push(add(p, mul(st.up, -h)));
    }
    return top.concat(bot.reverse());
  }
  /* stations from the root out; between the chord fractions a…b */
  const wing = (stations, a = 0, b = 1, m = 10) => loft(stations.map(st => foilRing(st, a, b, m)));
  /* the station a part t of the way from one to another */
  const between = (A, B, t) => ({
    le: mix(A.le, B.le, t),
    chord: A.chord + (B.chord - A.chord) * t,
    t: A.t + (B.t - A.t) * t,
    up: unit(mix(A.up, B.up, t)),
  });
  /* a point on a station: chord fraction u, on its middle line */
  const onChord = (st, u) => [st.le[0] - u * st.chord, st.le[1], st.le[2]];

  /* ---- a curve through keys [[s, value], …]: monotone between them (no overshoot) ---- */
  function curve(keys) {
    const n = keys.length,
      d = [],
      m = new Array(n);
    for (let i = 0; i + 1 < n; i++) d.push((keys[i + 1][1] - keys[i][1]) / (keys[i + 1][0] - keys[i][0]));
    m[0] = d[0];
    m[n - 1] = d[n - 2];
    for (let i = 1; i + 1 < n; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
    return s => {
      if (s <= keys[0][0]) return keys[0][1];
      if (s >= keys[n - 1][0]) return keys[n - 1][1];
      let i = 0;
      while (s > keys[i + 1][0]) i++;
      const h = keys[i + 1][0] - keys[i][0],
        t = (s - keys[i][0]) / h,
        t2 = t * t,
        t3 = t2 * t;
      return (
        (2 * t3 - 3 * t2 + 1) * keys[i][1] +
        (t3 - 2 * t2 + t) * h * m[i] +
        (-2 * t3 + 3 * t2) * keys[i + 1][1] +
        (t3 - t2) * h * m[i + 1]
      );
    };
  }
  /* a rounded cross-section in the plane x = const: its middle (y, z), half width, heights above and below the
     middle, and how square it is above and below (2: an ellipse; more: a box with round corners) */
  function section(x, yc, zc, hw, up, down, eu = 2, ed = eu, n = 32) {
    const ring = [];
    for (let k = 0; k < n; k++) {
      const a = ((k + 0.5) / n) * Math.PI * 2,
        c = Math.cos(a),
        s = Math.sin(a),
        e = s >= 0 ? eu : ed;
      ring.push([
        x,
        yc + (s >= 0 ? up : down) * Math.sign(s) * Math.abs(s) ** (2 / e),
        zc + hw * Math.sign(c) * Math.abs(c) ** (2 / e),
      ]);
    }
    return ring;
  }

  /* ---- the end: normals, colours, the arrays ---- */
  function close(paint) {
    const out = [];
    let lo = [1e9, 1e9, 1e9],
      hi = [-1e9, -1e9, -1e9],
      count = 0;
    for (const pt of parts) {
      const groups = [];
      for (const m in pt.g) {
        const { P: p, C: c } = pt.g[m],
          nt = p.length / 9,
          fn = [],
          at = new Map(),
          keep = [];
        for (let t = 0; t < nt; t++) {
          const a = [p[t * 9], p[t * 9 + 1], p[t * 9 + 2]],
            b = [p[t * 9 + 3], p[t * 9 + 4], p[t * 9 + 5]],
            d = [p[t * 9 + 6], p[t * 9 + 7], p[t * 9 + 8]],
            n = cross(sub(b, a), sub(d, a));
          fn.push(n);
          /* (a ring drawn into one point makes triangles of no area: left out) */
          if (len(n) < 1e-9) continue;
          keep.push(t);
          for (let k = 0; k < 3; k++) {
            const key =
              Math.round(p[t * 9 + k * 3] * 2e3) +
              ',' +
              Math.round(p[t * 9 + k * 3 + 1] * 2e3) +
              ',' +
              Math.round(p[t * 9 + k * 3 + 2] * 2e3);
            let l = at.get(key);
            if (!l) at.set(key, (l = []));
            l.push(t);
          }
        }
        const pos = new Float32Array(keep.length * 9),
          nrm = new Float32Array(keep.length * 9),
          colr = new Float32Array(keep.length * 9);
        keep.forEach((t, i) => {
          const f = unit(fn[t]);
          for (let k = 0; k < 3; k++) {
            const o = t * 9 + k * 3,
              q = [p[o], p[o + 1], p[o + 2]],
              key = Math.round(q[0] * 2e3) + ',' + Math.round(q[1] * 2e3) + ',' + Math.round(q[2] * 2e3);
            let n = [0, 0, 0];
            /* the area's weight is in the cross product's length */
            for (const j of at.get(key)) if (dot(f, unit(fn[j])) > CREASE) n = add(n, fn[j]);
            n = unit(n);
            const cc = Number.isNaN(c[o]) ? (pt.paint || paint)(q, n) : [c[o], c[o + 1], c[o + 2]];
            pos.set(q, i * 9 + k * 3);
            nrm.set(n, i * 9 + k * 3);
            colr.set(cc, i * 9 + k * 3);
            for (let x = 0; x < 3; x++) {
              lo[x] = Math.min(lo[x], q[x]);
              hi[x] = Math.max(hi[x], q[x]);
            }
          }
        });
        count += keep.length;
        groups.push({ mat: m, pos, nrm, col: colr });
      }
      out.push({ name: pt.name, parent: pt.parent, pivot: pt.pivot, axis: pt.axis, groups });
    }
    return { parts: out, lo, hi, tris: count };
  }

  return {
    open,
    begin,
    use,
    place,
    both,
    P,
    loft,
    spin,
    tube,
    ball,
    plate,
    box,
    wing,
    foilRing,
    between,
    onChord,
    curve,
    section,
    close,
    hex,
    v: { add, sub, mul, dot, cross, unit, len, mix },
  };
})();
