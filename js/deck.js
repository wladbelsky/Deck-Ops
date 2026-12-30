'use strict';
/* The flight deck as the rules see it, and the ships there are. Pure.

   A ship is described in a file of its own (js/ship-now.js is today's, js/ship-60.js that of the 1960s), which hands it over
   with `DECK.add`: her deck, her hangar and whatever else names a place of hers — see the first of them for what each
   part means. Nothing outside these files may name a place, a catapult or an elevator: ask `DECK.era`, or what is worked
   out below (`bow`, `waist`, `tracks`, a node's `track` and `foul`). So a new ship is a new file, and no other changes.

   `DECK` is always the deck of one ship, the one in use. A state says whose it is (`S.era`; none: today's) and whatever
   the rules or the page are asked about it begins with `DECK.of(S)`: the modules hand over their functions through
   `DECK.bound`, which does that, so nobody has to think of it.

   Axes: x from the stern (0) to the bow (`BOW`), y across — port negative, starboard positive; a heading of 0 looks
   at the bow, a positive turn is toward starboard. 1 unit = 1 m.
   - `nodes`: every point of the graph of ways. A node with a `kind` other than 'lane' is a **place** an aircraft can
     stand at, with the heading `h` it stands at there. `pivot`: an aircraft may turn on the spot there. `track`: the
     catapult whose track it lies on, or that it waits behind. `foul`: whoever is parked there is on the landing area.
   - `cats[id]`: a catapult — its place, the place to wait behind it (the bow ones; `null` on the waist), its
     heading, where its track ends (`ex`, `ey`) and how long it is.
   - `out[id]`: the ways that leave a node: { to, dir, len }.
   Kinds of place: 'spot' (parked at the deck's edge, tail over the water), 'pack' (in a column on the landing area),
   'hold' (behind a catapult), 'cat' (on a catapult), 'bow' (parked on a catapult's track: first in, last out),
   'lift' (on an elevator to the hangar: backed onto like a place at the edge), 'trap' (where a landing ends; never
   an order's goal). */
const DECK = (() => {
  /* how far a parked aircraft's middle stands in from the edge: its tail hangs over the water */
  const INBOARD = 4.5;

  const edge = (chain, x) => {
    for (let i = 1; i < chain.length; i++)
      if (x <= chain[i][0]) {
        const a = chain[i - 1],
          b = chain[i];
        return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
      }
    return chain[chain.length - 1][1];
  };

  /* A deck to be furnished: { bow, starboard, port (the edge, stern to bow: [x, y]), island, la, plan (the type its
     places are made for) } — the landing area is a
     strip `half` wide each side of a line `y(x)` with the heading `h`, from `x0` to `x1`; `touch`: where the hook meets
     the deck, `wires`: where the arresting wires lie. → what a ship's file builds with */
  function make({ bow, starboard, port, island, la, plan }) {
    const outline = [],
      LA = { ...la },
      nodes = {},
      out = {},
      edges = [],
      cats = {},
      lifts = {};
    for (const p of starboard) outline.push(p[0], p[1]);
    for (let i = port.length - 1; i >= 0; i--) outline.push(port[i][0], port[i][1]);
    {
      const nx = -Math.sin(LA.h) * LA.half,
        ny = Math.cos(LA.h) * LA.half,
        a = [LA.x0, LA.y(LA.x0)],
        b = [LA.x1, LA.y(LA.x1)];
      LA.poly = [a[0] + nx, a[1] + ny, b[0] + nx, b[1] + ny, b[0] - nx, b[1] - ny, a[0] - nx, a[1] - ny];
    }
    const onLA = body => {
      for (const p of body) if (GEOM.overlap(p, LA.poly)) return true;
      return false;
    };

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
        track: null,
        foul: false,
      };
      out[id] = [];
      return nodes[id];
    };
    /* `side`: a way for when the usual one is shut; how long a way ought to take is not measured by it (ROUTE.ideal) */
    let sides = false;
    const link = (a, b, side) => {
      if (side) sides = true;
      const A = nodes[a],
        B = nodes[b],
        len = Math.hypot(B.x - A.x, B.y - A.y),
        dir = Math.atan2(B.y - A.y, B.x - A.x);
      out[a].push({ to: b, dir, len, side: !!side });
      out[b].push({ to: a, dir: wrap(dir + Math.PI), len, side: !!side });
      edges.push([a, b]);
    };
    const kit = {
      nodes,
      LA,
      node,
      link,
      chain(ids) {
        for (let i = 1; i < ids.length; i++) link(ids[i - 1], ids[i]);
      },
      /* on the landing area's middle line */
      middle: (id, x, kind, name) => node(id, x, LA.y(x), kind, kind === 'lane' ? 0 : LA.h, name),
      /* … and `off` m to starboard of it, along it */
      along: (id, x, off, kind, name, h) =>
        node(id, x - Math.sin(LA.h) * off, LA.y(x) + Math.cos(LA.h) * off, kind, h === undefined ? LA.h : h, name),
      /* a place at the edge (sign 1: starboard, −1: port): nose inboard, backed in from the lane abeam;
         `further`: m further out than the others */
      side(id, x, sign, access, name, further) {
        const chain = sign > 0 ? starboard : port;
        node(id, x, edge(chain, x) - sign * (INBOARD - (further || 0)), 'spot', (-sign * Math.PI) / 2, name);
        link(access, id);
      },
      /* where such a one stands, m across */
      berth: (x, sign) => edge(sign > 0 ? starboard : port, x) - sign * INBOARD,
      /* an elevator, backed onto from the lane abeam. `box`: its platform [x0, x1, y0, y1]; none: 16 × 22.5 m at an edge */
      lift(n, x, y, h, access, box) {
        const id = 'E' + n;
        node(id, x, y, 'lift', h, 'Elevator ' + n);
        link(access, id);
        /* how far the platform reaches fore and aft of the aircraft's middle, and inboard of its nose */
        const o = h < 0 ? 1 : -1,
          y0 = box ? box[2] : Math.min(y - o * 12.5, y + o * 10);
        lifts[id] = {
          id,
          n,
          name: 'EL ' + n,
          x0: box ? box[0] : x - 8,
          x1: box ? box[1] : x + 8,
          y0,
          y1: box ? box[3] : y0 + 22.5,
        };
      },
      /* a catapult at the node C<n>, with the place behind it (null: on the waist) */
      cat(n, hold, len) {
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
      },
      done() {
        const bow_ = Object.keys(cats).filter(c => !cats[c].waist),
          tracks = {};
        for (const c of bow_) {
          nodes[c].track = c;
          nodes[cats[c].hold].track = c;
          /* the places on its track, the nearest to it first */
          tracks[c] = Object.values(nodes)
            .filter(n => n.kind === 'bow' && Math.abs(n.y - cats[c].y) < 1)
            .sort((a, b) => a.x - b.x)
            .map(n => n.id);
          for (const id of tracks[c]) nodes[id].track = c;
        }
        for (const n of Object.values(nodes))
          n.foul = n.kind === 'pack' || (n.kind === 'spot' && onLA(TYPES.foot(plan, n.x, n.y, n.h, 0)));
        return {
          BOW: bow,
          STARBOARD: starboard,
          PORT: port,
          outline,
          LA,
          nodes,
          out,
          edges,
          /* is there a side way on it */
          sides,
          cats,
          /* the catapults on the bow and on the waist, by number; the places on the track of each bow one */
          bow: bow_,
          waist: Object.keys(cats).filter(c => cats[c].waist),
          tracks,
          places: Object.values(nodes).filter(n => n.place),
          /* id → { id, n, name, x0, x1, y0, y1 }: the platform, to draw */
          lifts,
          island,
          /* is any of a body (a list of polygons) on the landing area */
          onLA,
        };
      },
    };
    return kit;
  }

  const eras = {},
    built = {};
  let first = null;
  const D = {
    /* the ships there are, by their ids; their ids in the order they came; the one in use, as its file describes it */
    eras,
    list: [],
    era: null,
    add(era) {
      eras[era.id] = era;
      D.list.push(era.id);
      first = first || era.id;
      if (!D.era) D.use(era.id);
    },
    /* from now on `DECK` is the deck of this one (none: today's) → its description */
    use(id) {
      id = id || first;
      if (D.era && D.era.id === id) return D.era;
      const era = eras[id];
      if (!era) throw new Error('No such ship: ' + id);
      Object.assign(D, (built[id] = built[id] || era.deck(make)));
      return (D.era = era);
    },
    /* one as its file describes it, with nothing changed over to it (one there is not: today's) */
    ship: id => eras[id] || eras[first],
    /* m off the ship's middle line her deck ends at x, to starboard (1) or to port (-1) */
    edge(sgn, x) {
      const C = sgn > 0 ? D.STARBOARD : D.PORT;
      for (let i = 1; i < C.length; i++)
        if (x <= C[i][0]) return lerp(C[i - 1][1], C[i][1], (x - C[i - 1][0]) / (C[i][0] - C[i - 1][0]));
      return C[C.length - 1][1];
    },
    /* … of the one a state is played on */
    of: S => D.use(S.era),
    /* the functions of a module: each that is given a state looks at that state's deck */
    bound(api) {
      for (const k of Object.keys(api)) {
        const f = Object.getOwnPropertyDescriptor(api, k).value;
        if (typeof f !== 'function') continue;
        api[k] = (...a) => {
          /* (only a state has these two) */
          if (a[0] && a[0].lift && a[0].crew) D.use(a[0].era);
          return f(...a);
        };
      }
      return api;
    },
  };
  return D;
})();
