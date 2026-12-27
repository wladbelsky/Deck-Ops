'use strict';
/* The aircraft types: sizes in metres, how fast they move about the deck, and the room one takes — a few rectangles
   in the aircraft's own frame (x forward, y to its right), with wings folded or spread. Pure. */
const TYPES = {
  /* m kept free round every rectangle when ways are planned */
  PAD: 0.5,
  fa18e: {
    key: 'fa18e',
    name: 'F/A-18E',
    len: 18.3,
    span: 13.6,
    folded: 9.3,
    /* m: no part of it is farther from its middle (with PAD) */
    reach: 10.2,
    /* m/s under its own power, m/s pushed back by a tractor, m/s towed nose first (nobody in it), rad/s turning
       on the spot. Towed nose first is as fast as taxiing on purpose: orders that wait begin by themselves, and
       a slower aircraft ahead would be run into from behind by every one that follows it out of the pack. */
    taxi: 3,
    tow: 1.5,
    pull: 3,
    turn: 20 * DEG,
    /* [cx, hx, hy folded, hy spread]: fuselage, wing, tailplane */
    boxes: [
      [0, 9.15, 1.9, 1.9],
      [-1.4, 3.3, 4.65, 6.8],
      [-7.4, 1.75, 3.4, 3.4],
    ],
    /* the plan view, one side (y ≥ 0), nose first; `tip` marks the two points of the wing tip */
    plan: [
      [9.15, 0],
      [6.4, 0.9],
      [3.4, 1.3],
      [1.6, 2.2],
      [-1.2, 6.8, 'tip'],
      [-3.6, 6.8, 'tip'],
      [-4.4, 2.0],
      [-5.6, 1.6],
      [-7.6, 3.4],
      [-8.9, 3.4],
      [-8.4, 1.2],
      [-9.15, 0.9],
    ],
  },

  /* the helicopter that brings supplies: the room it takes is its rotor's, which turns while it is on deck. It is
     never moved about the deck. */
  mh60: {
    key: 'mh60',
    name: 'MH-60S',
    len: 19.8,
    span: 16.4,
    folded: 16.4,
    reach: 12.2,
    rotor: 8.2,
    taxi: 0,
    tow: 0,
    pull: 0,
    turn: 0,
    boxes: [[0, 8.2, 8.2, 8.2]],
    plan: [
      [5.6, 0],
      [5.0, 0.9],
      [2.4, 1.2],
      [-1.6, 1.2],
      [-3.2, 0.45],
      [-9.6, 0.3],
      [-9.9, 1.6],
      [-10.6, 1.6],
      [-10.4, 0],
    ],
  },

  /* the room an aircraft takes at x, y, heading h: a list of convex polygons */
  foot(key, x, y, h, spread, pad) {
    const T = TYPES[key],
      p = pad === undefined ? TYPES.PAD : pad,
      out = [];
    for (const b of T.boxes) out.push(GEOM.box(b[0], 0, b[1] + p, (spread ? b[3] : b[2]) + p, x, y, h));
    return out;
  },

  /* the outline to draw, in the aircraft's frame: [x0, y0, …], folded wings cut off at the fold */
  outline(key, spread) {
    const T = TYPES[key],
      half = [],
      fold = T.folded / 2;
    for (let i = 0; i < T.plan.length; i++) {
      const p = T.plan[i];
      if (p[2] !== 'tip' || spread) {
        half.push([p[0], p[1]]);
        continue;
      }
      /* the point where the fold line crosses the edge from / to the wing's root */
      const q = T.plan[i + (T.plan[i - 1][2] === 'tip' ? 1 : -1)],
        t = (fold - q[1]) / (p[1] - q[1]);
      half.push([q[0] + (p[0] - q[0]) * t, fold]);
    }
    const out = [];
    for (const p of half) out.push(p[0], p[1]);
    for (let i = half.length - 1; i >= 0; i--) out.push(half[i][0], -half[i][1]);
    return out;
  },
};
