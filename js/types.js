'use strict';
/* The aircraft types: sizes in meters, how fast they move about the deck, and the room one takes — a few rectangles
   in the aircraft's own frame (x forward, y to its right), with wings folded or spread. Pure. */
const TYPES = {
  /* m kept free round every rectangle when ways are planned */
  PAD: 0.5,
  fa18e: {
    key: 'fa18e',
    name: 'F/A-18E',
    /* goes on any jet's mission */
    jet: true,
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

  /* the eyes in the air: wings that fold back along the body, and are wider than any other's when they are out.
     `open`: the rectangles with its wings spread; `planOpen`: the plan view then; `bare`: it is not armed */
  e2d: {
    key: 'e2d',
    name: 'E-2D',
    bare: true,
    len: 17.6,
    span: 24.6,
    folded: 10.7,
    reach: 13.4,
    taxi: 3,
    tow: 1.5,
    pull: 3,
    turn: 20 * DEG,
    boxes: [
      [0, 8.8, 1.6],
      [2.6, 1.2, 5.35],
      [-3.4, 4.6, 3.3],
      [-7.4, 1.3, 4],
    ],
    open: [
      [0, 8.8, 1.6],
      [1, 1.7, 12.3],
      [-7.4, 1.3, 4],
    ],
    plan: [
      [8.8, 0],
      [8.3, 0.75],
      [6.8, 1.2],
      [4.4, 1.3],
      [4.4, 2.4],
      [5, 2.5],
      [5, 4.1],
      [4.2, 4.3],
      [1.4, 4.2],
      [0.8, 3.6],
      [-6.2, 3.5],
      [-6.2, 2.3],
      [-0.6, 2],
      [-0.6, 1.35],
      [-6.6, 1],
      [-6.9, 4.1],
      [-8.3, 4.1],
      [-8.6, 0.7],
      [-8.8, 0],
    ],
    planOpen: [
      [8.8, 0],
      [8.3, 0.75],
      [6.8, 1.2],
      [3.1, 1.3],
      [3, 2.5],
      [5, 2.6],
      [5, 4],
      [2.8, 4.1],
      [2.2, 12.3],
      [0.5, 12.3],
      [-0.3, 4.2],
      [-1.4, 3.9],
      [-1.4, 2.7],
      [-0.7, 2.5],
      [-0.9, 1.35],
      [-6.6, 1],
      [-6.9, 4.1],
      [-8.3, 4.1],
      [-8.6, 0.7],
      [-8.8, 0],
    ],
  },

  /* the player's own helicopter: its blades folded back it takes little room and is towed; it takes off and lands
     where it stands, if there is room for its rotor */
  mh60s: {
    key: 'mh60s',
    name: 'MH-60S',
    heli: true,
    bare: true,
    len: 16.2,
    span: 16.4,
    folded: 4.4,
    reach: 15.8,
    rotor: 8.2,
    /* m from the point it is moved by to its mast: at the deck's edge its tail wheel has to stand on the deck */
    mast: 4.2,
    taxi: 1.5,
    tow: 1.5,
    pull: 3,
    turn: 20 * DEG,
    boxes: [
      [5.5, 4.3, 1.6],
      [-2.6, 3.9, 2.2],
    ],
    open: [
      [4.2, 8.2, 8.2],
      [-5.2, 1.3, 2.2],
    ],
    plan: [
      [9.8, 0],
      [9.5, 0.8],
      [8.5, 1.3],
      [6.8, 1.5],
      [2.8, 1.5],
      [1.6, 1.1],
      [0.6, 0.55],
      [-4, 0.4],
      [-4.2, 2.2],
      [-5.4, 2.2],
      [-5.6, 0.5],
      [-6.3, 0.45],
      [-6.4, 0],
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
      [5.3, 0.8],
      [4.3, 1.3],
      [2.6, 1.5],
      [-1.4, 1.5],
      [-2.6, 1.1],
      [-3.6, 0.55],
      [-8.2, 0.4],
      [-8.4, 2.2],
      [-9.6, 2.2],
      [-9.8, 0.5],
      [-10.5, 0.45],
      [-10.6, 0],
    ],
  },

  /* the room an aircraft takes at x, y, heading h: a list of convex polygons */
  foot(key, x, y, h, spread, pad) {
    const T = TYPES[key],
      p = pad === undefined ? TYPES.PAD : pad,
      out = [];
    if (spread && T.open) for (const b of T.open) out.push(GEOM.box(b[0], 0, b[1] + p, b[2] + p, x, y, h));
    else for (const b of T.boxes) out.push(GEOM.box(b[0], 0, b[1] + p, (spread ? b[3] : b[2]) + p, x, y, h));
    return out;
  },

  /* What is drawn on that outline to know the type by, in the aircraft's frame: { lines: [[x0, y0, x1, y1, thick]],
     rings: [[x, y, r]] } — an E-2D's dish and propellers, a helicopter's blades laid back along its tail (turning,
     they are drawn by whoever has a clock) and its tail rotor. null: nothing */
  marks(key, spread) {
    const T = TYPES[key],
      both = list => list.concat(list.map(l => [l[0], -l[1], l[2], -l[3], l[4]]));
    if (key === 'e2d') return { lines: both([[5.05, 1.3, 5.05, 5.3, 1]]), rings: [[-1.4, 0, 3.65]] };
    if (key !== 'mh60s' && key !== 'mh60') return null;
    const m = T.mast || 0,
      tail = [m - 10.9, 0.9, m - 8.7, 0.9, 1];
    return {
      lines:
        key === 'mh60s' && !spread
          ? both([
              [m, 0.25, m - 8.1, 1, 2],
              [m, 0.5, m - 7.4, 2.3, 2],
            ]).concat([tail])
          : [tail],
      rings: [[m, 0, 0.7]],
    };
  },

  /* the same nearer to its true shape: a jet's nose is a point, not a box as wide as its body (an E-2D's wings were blocked
     by 10 cm of air beside one; the user). For what touches and what does not; ways keep to the boxes */
  slim(key, x, y, h, spread, pad) {
    const T = TYPES[key];
    if (!T.jet) return TYPES.foot(key, x, y, h, spread, pad);
    const p = pad === undefined ? TYPES.PAD : pad;
    if (!Object.hasOwn(T, 'nose')) {
      const [, L, W] = T.boxes[0],
        from = 3,
        step = (L - from) / 5,
        half = at => {
          for (let i = 1; i < T.plan.length; i++) {
            const [a, u] = T.plan[i - 1],
              [b, v] = T.plan[i];
            if (at <= a && at >= b) return a === b ? Math.max(u, v) : u + ((v - u) * (a - at)) / (a - b);
          }
          return W;
        };
      T.nose = [[(from - L) / 2, (from + L) / 2, W]];
      for (let i = 0; i < 5; i++)
        T.nose.push([from + (i + 0.5) * step, step / 2, Math.min(W, Math.max(0.3, half(from + i * step)))]);
    }
    const out = TYPES.foot(key, x, y, h, spread, p).slice(1);
    for (const b of T.nose) out.push(GEOM.box(b[0], 0, b[1] + p, b[2] + p, x, y, h));
    return out;
  },
  /* the outline to draw, in the aircraft's frame: [x0, y0, …], folded wings cut off at the fold */
  outline(key, spread) {
    const T = TYPES[key],
      half = [],
      fold = T.folded / 2;
    const plan = (spread && T.planOpen) || T.plan;
    for (let i = 0; i < plan.length; i++) {
      const p = plan[i];
      if (p[2] !== 'tip' || spread) {
        half.push([p[0], p[1]]);
        continue;
      }
      /* the point where the fold line crosses the edge from / to the wing's root */
      const q = plan[i + (plan[i - 1][2] === 'tip' ? 1 : -1)],
        t = (fold - q[1]) / (p[1] - q[1]);
      half.push([q[0] + (p[0] - q[0]) * t, fold]);
    }
    const out = [];
    for (const p of half) out.push(p[0], p[1]);
    for (let i = half.length - 1; i >= 0; i--) out.push(half[i][0], -half[i][1]);
    return out;
  },
};
/* the two-seaters take the room of the F/A-18E */
TYPES.fa18f = { ...TYPES.fa18e, key: 'fa18f', name: 'F/A-18F' };
TYPES.ea18g = { ...TYPES.fa18e, key: 'ea18g', name: 'EA-18G' };
/* the all-rounder: every jet's mission with the same good chance */
TYPES.f35c = {
  ...TYPES.fa18e,
  key: 'f35c',
  name: 'F-35C',
  len: 15.7,
  span: 13.1,
  folded: 9.5,
  reach: 9.6,
  boxes: [
    [0, 7.85, 2],
    [-1.2, 3, 4.75],
    [-6, 1.8, 3.5],
  ],
  open: [
    [0, 7.85, 2],
    [-1.2, 3, 6.55],
    [-6, 1.8, 3.5],
  ],
  plan: [
    [7.85, 0],
    [5.4, 1],
    [3.4, 2],
    [1.9, 2.2],
    [0.2, 4.75],
    [-3.4, 4.75],
    [-4, 2.4],
    [-5, 2.4],
    [-6, 3.5],
    [-7.6, 3.5],
    [-7.2, 1.2],
    [-7.85, 0.6],
  ],
  planOpen: [
    [7.85, 0],
    [5.4, 1],
    [3.4, 2],
    [1.9, 2.2],
    [-1.4, 6.55],
    [-3, 6.55],
    [-4, 2.4],
    [-5, 2.4],
    [-6, 3.5],
    [-7.6, 3.5],
    [-7.2, 1.2],
    [-7.85, 0.6],
  ],
};
