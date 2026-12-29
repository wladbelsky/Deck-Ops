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
    /* m its nose wheel is ahead of its middle: there a tug has it */
    wheel: 3.6,
    /* m/s under its own power, m/s pushed back by a tractor, m/s towed nose first (nobody in it), rad/s turning
       on the spot. Towed nose first is as fast as taxiing on purpose: orders that wait begin by themselves, and
       a slower aircraft ahead would be run into from behind by every one that follows it out of the pack. */
    taxi: 3,
    tow: 1.5,
    pull: 3,
    turn: 20 * DEG,
    /* [cx, hx, hy folded, hy spread]: fuselage, wing, tailplane. (Older than the model's present shape, which lies within them to a
       hand's breadth: every way about the deck was tried with these) */
    boxes: [
      [0, 9.15, 1.9, 1.9],
      [-1.4, 3.3, 4.65, 6.8],
      [-7.4, 1.75, 3.4, 3.4],
    ],
    /* the plan view, one side (y ≥ 0), nose first; `tip` marks the two points of the wing tip. Read off the model (2026-12-29) */
    plan: [
      [9.15, 0],
      [8.2, 0.4],
      [6.4, 0.52],
      [4.8, 0.58],
      [3.8, 0.92],
      [2.6, 1.39],
      [1.2, 1.76],
      [-0.1, 2],
      [-2.75, 6.55, 'tip'],
      [-4.2, 6.55, 'tip'],
      [-4.4, 1.55],
      [-5.4, 1.85],
      [-6.2, 2.08],
      [-7.8, 3.56],
      [-8.85, 3.56],
      [-9.1, 3.2],
      [-7.95, 1.1],
      [-8.3, 0.95],
      [-8.32, 0],
    ],
  },

  /* the eyes in the air: wings that fold back along the body, and are wider than any other's when they are out.
     `open`: the rectangles with its wings spread; `planOpen`: the plan view then; `bare`: it is not armed; `wide`:
     room beside others has to be asked for */
  e2d: {
    key: 'e2d',
    name: 'E-2D',
    bare: true,
    wide: true,
    len: 17.6,
    span: 24.6,
    folded: 10.7,
    reach: 13.4,
    wheel: 7.3,
    taxi: 3,
    tow: 1.5,
    pull: 3,
    turn: 20 * DEG,
    boxes: [
      [0, 8.8, 1.6],
      [3.7, 0.8, 5.35],
      [-3.5, 5.1, 4.75],
      [-7.7, 1.1, 4.45],
    ],
    open: [
      [0, 8.8, 1.6],
      [3.7, 0.8, 5.35],
      [0.35, 1.85, 8],
      [0, 1.02, 12.3],
      [-7.7, 1.1, 4.45],
    ],
    plan: [
      [8.8, 0],
      [8.4, 0.39],
      [7.6, 0.61],
      [6.6, 0.86],
      [5.8, 1],
      [2.15, 1],
      [2.1, 2.8],
      [4.2, 2.85],
      [4.2, 3.6],
      [3, 3.8],
      [1.6, 3.85],
      [1.5, 4.24],
      [-6.2, 4.7],
      [-6.2, 3.6],
      [-1.8, 3.1],
      [-1.8, 0.98],
      [-6.5, 0.5],
      [-6.95, 4.1],
      [-7.6, 4.45],
      [-8.5, 4.45],
      [-8.75, 3.8],
      [-8.55, 0.5],
      [-8.5, 0],
    ],
    planOpen: [
      [8.8, 0],
      [8.4, 0.39],
      [7.6, 0.61],
      [6.6, 0.86],
      [5.8, 1],
      [2.15, 1],
      [2.1, 2.8],
      [4.2, 2.85],
      [4.2, 3.6],
      [3, 3.8],
      [1.6, 3.85],
      [0.4, 12.28],
      [-0.85, 12.28],
      [-1.5, 4.2],
      [-1.75, 0.98],
      [-6.5, 0.5],
      [-6.95, 4.1],
      [-7.6, 4.45],
      [-8.5, 4.45],
      [-8.75, 3.8],
      [-8.55, 0.5],
      [-8.5, 0],
    ],
  },

  /* the player's own helicopter: its blades folded back it takes little room and is towed; it takes off and lands
     where it stands, if there is room for its rotor */
  mh60s: {
    key: 'mh60s',
    name: 'MH-60S',
    heli: true,
    bare: true,
    len: 15.5,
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
      [5, 3.9, 1.6],
      [-2.8, 3.9, 2.2],
    ],
    open: [
      [4.2, 8.2, 8.2],
      [-5.2, 1.3, 2.2],
    ],
    plan: [
      [8.86, 0],
      [8.6, 0.67],
      [8.2, 0.94],
      [7.2, 1.2],
      [5.7, 1.42],
      [5.0, 1.4],
      [4.6, 1.23],
      [2.7, 1.2],
      [0.7, 0.45],
      [-3.5, 0.25],
      [-4.65, 0.25],
      [-4.75, 2.19],
      [-5.6, 2.19],
      [-5.7, 0.25],
      [-6.55, 0.15],
      [-6.6, 0],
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
      [4.66, 0],
      [4.4, 0.67],
      [4, 0.94],
      [3, 1.2],
      [1.5, 1.42],
      [0.8, 1.4],
      [0.4, 1.23],
      [-1.5, 1.2],
      [-3.5, 0.45],
      [-7.7, 0.25],
      [-8.85, 0.25],
      [-8.95, 2.19],
      [-9.8, 2.19],
      [-9.9, 0.25],
      [-10.75, 0.15],
      [-10.8, 0],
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
    /* (`linesOpen`: with its wings or its tail out; a fourth number of a ring: it is that long, not round) */
    if (T.lines) return { lines: (spread && T.linesOpen) || T.lines, rings: T.rings || [] };
    if (key === 'e2d') return { lines: both([[3.9, 1.3, 3.9, 5.3, 1]]), rings: [[-1.45, 0, 3.65]] };
    if (key !== 'mh60s' && key !== 'mh60') return null;
    const m = T.mast || 0,
      tail = [m - 11.5, 0.45, m - 8.3, 0.45, 1];
    return {
      lines:
        key === 'mh60s' && !spread
          ? both([
              [m, 0.25, m - 7.9, 0.85, 2],
              [m, 0.5, m - 6, 2.5, 2],
            ]).concat([tail])
          : [tail],
      rings: [[m, 0, 0.7]],
    };
  },

  /* has it weapons to be hung before it is fit to go with this load: what carries none has nothing to wait for, but a
     helicopter's guns and torpedoes */
  arms: (key, load) => !TYPES[key].bare || load === 'guns' || load === 'torpedo',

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
  len: 15.6,
  span: 13.1,
  folded: 9.5,
  reach: 9.6,
  wheel: 4.3,
  boxes: [
    [0, 7.85, 1.9],
    [-1.9, 2.5, 4.8],
    [-6.4, 1.4, 4.3],
  ],
  open: [
    [0, 7.85, 1.9],
    [-1.9, 2.5, 6.6],
    [-6.4, 1.4, 4.3],
  ],
  plan: [
    [7.85, 0],
    [7, 0.39],
    [6, 0.55],
    [4.6, 0.72],
    [3.7, 0.87],
    [3.5, 1.55],
    [2, 1.7],
    [0.8, 1.75],
    [0.5, 2],
    [-1.35, 4.8],
    [-4.35, 4.8],
    [-5.05, 2.1],
    [-6.45, 4.3],
    [-7, 4.3],
    [-7.8, 0.92],
    [-6.6, 0.85],
    [-6.15, 0.6],
    [-6.15, 0],
  ],
  planOpen: [
    [7.85, 0],
    [7, 0.39],
    [6, 0.55],
    [4.6, 0.72],
    [3.7, 0.87],
    [3.5, 1.55],
    [2, 1.7],
    [0.8, 1.75],
    [0.5, 2],
    [-2.5, 6.55],
    [-3.95, 6.55],
    [-5.05, 2.1],
    [-6.45, 4.3],
    [-7, 4.3],
    [-7.8, 0.92],
    [-6.6, 0.85],
    [-6.15, 0.6],
    [-6.15, 0],
  ],
};
