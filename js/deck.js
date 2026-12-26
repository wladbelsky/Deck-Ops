'use strict';
/* The flight deck as the rules see it. Pure.
   Axes: x from the stern (0) to the bow (333 m), y across — port negative, starboard positive; a heading of 0 looks
   at the bow, a positive turn is toward starboard. 1 unit = 1 m.
   - `nodes`: every point of the graph of ways. A node with a `kind` other than 'lane' is a **place** an aircraft can
     stand at, with the heading `h` it stands at there. `pivot`: an aircraft may turn on the spot there.
   - `cats[id]`: a catapult — its place, the place to wait behind it (the bow ones; `null` on the waist), its
     heading, where its track ends (`ex`, `ey`) and how long it is.
   - `out[id]`: the ways that leave a node: { to, dir, len }.
   Kinds of place: 'spot' (parked at the deck's edge, tail over the water), 'pack' (in a column on the landing area),
   'hold' (behind a catapult), 'cat' (on a catapult), 'bow' (parked on a catapult's track: first in, last out),
   'lift' (on an elevator to the hangar: backed onto like a place at the edge), 'trap' (where a landing ends; never
   an order's goal). */
const DECK = (() => {
  /* the deck's edge, stern to bow */
  const STARBOARD = [
      [0, 22],
      [40, 26],
      [80, 30],
      [100, 33],
      [245, 33],
      [250, 30],
      [262, 19],
      [300, 18],
      [333, 14],
    ],
    PORT = [
      [0, -18],
      [20, -22],
      [55, -27],
      [85, -30],
      [110, -38],
      [150, -43],
      [205, -43],
      [222, -36],
      [232, -20],
      [250, -19],
      [300, -18],
      [333, -14],
    ];
  const BOW = 333;
  const edge = (chain, x) => {
    for (let i = 1; i < chain.length; i++)
      if (x <= chain[i][0]) {
        const a = chain[i - 1],
          b = chain[i];
        return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
      }
    return chain[chain.length - 1][1];
  };
  const outline = [];
  for (const p of STARBOARD) outline.push(p[0], p[1]);
  for (let i = PORT.length - 1; i >= 0; i--) outline.push(PORT[i][0], PORT[i][1]);

  /* The landing area: a strip `half` wide each side of a line that runs from the stern out over the port side. */
  const LA = {
    x0: -2,
    x1: 215,
    half: 14,
    h: Math.atan2(-1, 6),
    y: x => 3 - (x - 5) / 6,
    /* where the hook meets the deck, where the arresting wires lie */
    touch: 62,
    wires: [50, 61, 72, 83],
  };
  {
    const nx = -Math.sin(LA.h) * LA.half,
      ny = Math.cos(LA.h) * LA.half,
      a = [LA.x0, LA.y(LA.x0)],
      b = [LA.x1, LA.y(LA.x1)];
    LA.poly = [a[0] + nx, a[1] + ny, b[0] + nx, b[1] + ny, b[0] - nx, b[1] - ny, a[0] - nx, a[1] - ny];
  }

  /* how far a parked aircraft's middle stands in from the edge: its tail hangs over the water */
  const INBOARD = 4.5;

  const nodes = {},
    out = {},
    edges = [];
  const node = (id, x, y, kind, h, name) => {
    nodes[id] = {
      id,
      x,
      y,
      kind,
      h: h === undefined ? 0 : h,
      name: name || id,
      pivot: kind === 'lane' || kind === 'pack' || kind === 'trap',
      place: kind !== 'lane',
    };
    out[id] = [];
    return nodes[id];
  };
  const link = (a, b) => {
    const A = nodes[a],
      B = nodes[b],
      len = Math.hypot(B.x - A.x, B.y - A.y),
      dir = Math.atan2(B.y - A.y, B.x - A.x);
    out[a].push({ to: b, dir, len });
    out[b].push({ to: a, dir: wrap(dir + Math.PI), len });
    edges.push([a, b]);
  };
  const chainOf = ids => {
    for (let i = 1; i < ids.length; i++) link(ids[i - 1], ids[i]);
  };

  /* --- the landing area's own lane, along its middle: the pack stands on it --- */
  const cl = (id, x, kind, name) => node(id, x, LA.y(x), kind, kind === 'lane' ? 0 : LA.h, name);
  cl('K4', 45.5, 'pack', 'Pack 4');
  cl('L56', 56, 'lane');
  cl('K3', 66.5, 'pack', 'Pack 3');
  cl('L77', 77, 'lane');
  cl('K2', 87.5, 'pack', 'Pack 2');
  cl('K1', 108.5, 'pack', 'Pack 1');
  cl('L119', 119, 'lane');
  cl('L129', 129.5, 'lane');
  cl('T', 140, 'trap', 'Landing area');
  chainOf(['K4', 'L56', 'K3', 'L77', 'K2', 'K1', 'L119', 'L129', 'T']);

  /* --- the street: the lane along the starboard side, clear of the landing area --- */
  const STREET = 9;
  for (const x of [98, 113, 128.5, 168, 186, 200, 210.5, 221, 233.5]) node('T' + Math.floor(x), x, STREET, 'lane');
  node('H1', 214, STREET, 'hold', 0, 'Hold 1');
  node('C1', 236, STREET, 'cat', 0, 'Cat 1');
  chainOf(['T98', 'T113', 'T128', 'T168', 'T186', 'T200', 'T210', 'H1', 'T221', 'T233', 'C1']);

  /* --- the way to the port bow catapult --- */
  node('J2', 200, -STREET, 'lane');
  node('H2', 214, -STREET, 'hold', 0, 'Hold 2');
  node('C2', 236, -STREET, 'cat', 0, 'Cat 2');
  chainOf(['J2', 'H2', 'C2']);

  /* --- the bow: places on the catapults' own tracks --- */
  [258, 278, 298, 318].forEach((x, i) => {
    node('B' + (i + 1), x, STREET, 'bow', 0, 'Bow ' + (i + 1));
    node('B' + (i + 5), x, -STREET, 'bow', 0, 'Bow ' + (i + 5));
  });
  chainOf(['C1', 'B1', 'B2', 'B3', 'B4']);
  chainOf(['C2', 'B5', 'B6', 'B7', 'B8']);

  /* --- the waist catapults: on the landing area and along it, one inboard and one outboard of its middle. An
     aircraft on one fouls the landing area. No place to wait behind them: that is where a landing ends. --- */
  const WAIST = { from: 153, at: 163, end: 208, inboard: 6.5, outboard: -8.5 };
  const along = (id, x, off, kind, name) =>
    node(id, x - Math.sin(LA.h) * off, LA.y(x) + Math.cos(LA.h) * off, kind, LA.h, name);
  along('W3', WAIST.from, WAIST.inboard, 'lane');
  along('C3', WAIST.at, WAIST.inboard, 'cat', 'Cat 3');
  along('W4', WAIST.from, WAIST.outboard, 'lane');
  along('C4', WAIST.at, WAIST.outboard, 'cat', 'Cat 4');
  chainOf(['T', 'W3', 'C3']);
  chainOf(['T', 'W4', 'C4']);
  link('T168', 'W3');

  /* --- crossings between the lanes --- */
  link('K1', 'T128');
  link('T', 'T168');
  link('T', 'J2');
  link('T186', 'J2');

  /* --- places at the edge: nose inboard, backed in from the lane abeam --- */
  const side = (id, x, chain, sign, access, name) => {
    node(id, x, edge(chain, x) - sign * INBOARD, 'spot', (-sign * Math.PI) / 2, name);
    link(access, id);
  };
  side('S98', 98, STARBOARD, 1, 'T98', 'Street 1');
  side('S128', 128.5, STARBOARD, 1, 'T128', 'Street 2');
  side('S168', 168, STARBOARD, 1, 'T168', 'Street 3');
  side('S200', 200, STARBOARD, 1, 'T200', 'Corral 1');
  side('S210', 210.5, STARBOARD, 1, 'T210', 'Corral 2');
  side('S221', 221, STARBOARD, 1, 'T221', 'Corral 3');
  side('F45', 45.5, STARBOARD, 1, 'K4', 'Finger 1');
  side('F56', 56, STARBOARD, 1, 'L56', 'Finger 2');
  side('F66', 66.5, STARBOARD, 1, 'K3', 'Finger 3');
  side('F77', 77, STARBOARD, 1, 'L77', 'Finger 4');
  side('F87', 87.5, STARBOARD, 1, 'K2', 'Finger 5');
  side('P108', 108.5, PORT, -1, 'K1', 'Port 1');
  side('P119', 119, PORT, -1, 'L119', 'Port 2');
  side('P129', 129.5, PORT, -1, 'L129', 'Port 3');

  /* --- the elevators: three at the starboard edge, one outboard of the port side abeam the pack --- */
  const lifts = {};
  const lift = (n, x, y, h, access) => {
    const id = 'E' + n,
      P = node(id, x, y, 'lift', h, 'Elevator ' + n),
      /* how far the platform reaches fore and aft of the aircraft's middle, and inboard of its nose */
      out = h < 0 ? 1 : -1;
    link(access, id);
    lifts[id] = { id, n, name: 'EL ' + n, x0: x - 8, x1: x + 8, y0: Math.min(y - out * 12.5, y + out * 10), y1: 0 };
    lifts[id].y1 = lifts[id].y0 + 22.5;
    return P;
  };
  lift(1, 233.5, edge(STARBOARD, 233.5) - INBOARD, -Math.PI / 2, 'T233');
  lift(2, 186, edge(STARBOARD, 186) - INBOARD, -Math.PI / 2, 'T186');
  lift(3, 113, edge(STARBOARD, 113) - INBOARD, -Math.PI / 2, 'T113');
  lift(4, 66.5, -33, Math.PI / 2, 'K3');

  /* a catapult: its place, the place to wait behind it, its heading, where its track ends */
  const cats = {};
  const cat = (n, hold, len) => {
    const P = nodes['C' + n];
    cats[P.id] = {
      id: P.id,
      n,
      hold,
      x: P.x,
      y: P.y,
      h: P.h,
      len,
      ex: P.x + Math.cos(P.h) * len,
      ey: P.y + Math.sin(P.h) * len,
      waist: !hold,
    };
  };
  cat(1, 'H1', BOW - 3 - nodes.C1.x);
  cat(2, 'H2', BOW - 3 - nodes.C2.x);
  cat(3, null, (WAIST.end - WAIST.at) / Math.cos(LA.h));
  cat(4, null, (WAIST.end - WAIST.at) / Math.cos(LA.h));

  return {
    BOW,
    STARBOARD,
    PORT,
    outline,
    LA,
    nodes,
    out,
    edges,
    cats,
    places: Object.values(nodes).filter(n => n.place),
    /* id → { id, n, name, x0, x1, y0, y1 }: the platform, to draw */
    lifts,
    island: { x0: 138, x1: 160, y0: 21, y1: 33 },
    /* is any of a body (a list of polygons) on the landing area */
    onLA(body) {
      for (const p of body) if (GEOM.overlap(p, LA.poly)) return true;
      return false;
    },
  };
})();
