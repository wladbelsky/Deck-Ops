'use strict';
/* Flat geometry. Pure. A polygon is a flat list of numbers [x0, y0, x1, y1, …], convex wherever `overlap` is asked. */
const GEOM = {
  /* a rectangle of a body (centre cx, cy and half sizes hx, hy in the body's frame, x forward) with the body at
     x, y turned by h → its four corners */
  box(cx, cy, hx, hy, x, y, h) {
    const c = Math.cos(h),
      s = Math.sin(h),
      ax = cx + hx,
      bx = cx - hx,
      ay = cy + hy,
      by = cy - hy;
    return [
      x + ax * c - ay * s,
      y + ax * s + ay * c,
      x + ax * c - by * s,
      y + ax * s + by * c,
      x + bx * c - by * s,
      y + bx * s + by * c,
      x + bx * c - ay * s,
      y + bx * s + ay * c,
    ];
  },
  /* is there a side of `a` with all of `b` beyond it */
  apart(a, b) {
    const n = a.length,
      m = b.length;
    for (let i = 0; i < n; i += 2) {
      const j = (i + 2) % n,
        nx = a[j + 1] - a[i + 1],
        ny = a[i] - a[j];
      let amin = Infinity,
        amax = -Infinity,
        bmin = Infinity,
        bmax = -Infinity;
      for (let k = 0; k < n; k += 2) {
        const d = a[k] * nx + a[k + 1] * ny;
        if (d < amin) amin = d;
        if (d > amax) amax = d;
      }
      for (let k = 0; k < m; k += 2) {
        const d = b[k] * nx + b[k + 1] * ny;
        if (d < bmin) bmin = d;
        if (d > bmax) bmax = d;
      }
      if (amax <= bmin || bmax <= amin) return true;
    }
    return false;
  },
  /* do two convex polygons overlap */
  overlap(a, b) {
    return !GEOM.apart(a, b) && !GEOM.apart(b, a);
  },
  /* do two bodies overlap, each a list of convex polygons */
  touch(A, B) {
    for (const a of A) for (const b of B) if (GEOM.overlap(a, b)) return true;
    return false;
  },
  /* is a point in a polygon (any polygon: even–odd) */
  inside(p, x, y) {
    let in_ = false;
    for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
      const xi = p[i],
        yi = p[i + 1],
        xj = p[j],
        yj = p[j + 1];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) in_ = !in_;
    }
    return in_;
  },
};
