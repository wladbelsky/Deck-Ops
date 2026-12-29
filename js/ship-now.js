'use strict';
/* Today's ship: 333 m, four catapults, four elevators at the deck's edge. Pure.
   **The pattern for every other one** — a ship's file says:
   - `id` (what a state, a deployment and a save know it by: never change it), `name`; `three`: js/deck3d.js has a model of it;
   - `deck(make)` → her deck (js/deck.js);
   - `hangar`: her bays along the ship — how many, where the first is, how far apart; `more`: over which length they are
     spread out once there are more of them;
   - `tugs`: where the first tractor stands at home, the others `row` m from one another; `teams`: where the crews wait;
   - `pads`: where a helicopter looks for room to land, the best first;
   - `handler`: the lists of places js/handler.js goes through, the best first; `tight`: how it plays a small deck;
   - `wing`: who flies from it and what each is good at (js/mission.js); `words`: what the operations say otherwise than usual
     (js/operation.js);
   - `days`: how the deck of a day may stand (js/scenario.js) and what can go wrong where;
   - `keep`: what js/campaign.js asks when it puts the wing on deck. */
DECK.add({
  id: 'now',
  name: 'Modern carrier',
  three: true,

  deck(make) {
    const BOW = 333,
      D = make({
        bow: BOW,
        plan: 'fa18e',
        starboard: [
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
        port: [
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
        ],
        island: { x0: 138, x1: 160, y0: 21, y1: 33 },
        /* it runs from the stern out over the port side */
        la: {
          x0: -2,
          x1: 215,
          half: 14,
          h: Math.atan2(-1, 6),
          y: x => 3 - (x - 5) / 6,
          touch: 62,
          wires: [50, 61, 72, 83],
        },
      }),
      { nodes, LA, node, link, chain, middle, along, side, lift, cat } = D;

    /* --- the landing area's own lane, along its middle: the pack stands on it --- */
    middle('K4', 45.5, 'pack', 'Pack 4');
    middle('L56', 56, 'lane');
    middle('K3', 66.5, 'pack', 'Pack 3');
    middle('L77', 77, 'lane');
    middle('K2', 87.5, 'pack', 'Pack 2');
    middle('K1', 108.5, 'pack', 'Pack 1');
    middle('L119', 119, 'lane');
    middle('L129', 129.5, 'lane');
    middle('T', 140, 'trap', 'Landing area');
    chain(['K4', 'L56', 'K3', 'L77', 'K2', 'K1', 'L119', 'L129', 'T']);

    /* --- the street: the lane along the starboard side, clear of the landing area --- */
    const STREET = 9;
    for (const x of [98, 113, 128.5, 168, 186, 200, 210.5, 221, 233.5]) node('T' + Math.floor(x), x, STREET, 'lane');
    node('H1', 214, STREET, 'hold', 0, 'Hold 1');
    node('C1', 236, STREET, 'cat', 0, 'Cat 1');
    chain(['T98', 'T113', 'T128', 'T168', 'T186', 'T200', 'T210', 'H1', 'T221', 'T233', 'C1']);

    /* --- the way to the port bow catapult --- */
    node('J2', 200, -STREET, 'lane');
    node('H2', 214, -STREET, 'hold', 0, 'Hold 2');
    node('C2', 236, -STREET, 'cat', 0, 'Cat 2');
    chain(['J2', 'H2', 'C2']);

    /* --- the bow: places on the catapults' own tracks --- */
    [258, 278, 298, 318].forEach((x, i) => {
      node('B' + (i + 1), x, STREET, 'bow', 0, 'Bow ' + (i + 1));
      node('B' + (i + 5), x, -STREET, 'bow', 0, 'Bow ' + (i + 5));
    });
    chain(['C1', 'B1', 'B2', 'B3', 'B4']);
    chain(['C2', 'B5', 'B6', 'B7', 'B8']);

    /* --- the waist catapults: on the landing area and along it, one inboard and one outboard of its middle. An
       aircraft on one fouls the landing area. No place to wait behind them: that is where a landing ends. --- */
    const WAIST = { from: 153, at: 163, end: 208, inboard: 6.5, outboard: -8.5 };
    along('W3', WAIST.from, WAIST.inboard, 'lane');
    along('C3', WAIST.at, WAIST.inboard, 'cat', 'Cat 3');
    along('W4', WAIST.from, WAIST.outboard, 'lane');
    along('C4', WAIST.at, WAIST.outboard, 'cat', 'Cat 4');
    chain(['T', 'W3', 'C3']);
    chain(['T', 'W4', 'C4']);
    link('T168', 'W3');

    /* --- crossings between the lanes --- */
    link('K1', 'T128');
    link('T', 'T168');
    link('T', 'J2');
    link('T186', 'J2');

    /* --- places at the edge --- */
    side('S98', 98, 1, 'T98', 'Street 1');
    side('S128', 128.5, 1, 'T128', 'Street 2');
    side('S168', 168, 1, 'T168', 'Street 3');
    side('S200', 200, 1, 'T200', 'Corral 1');
    side('S210', 210.5, 1, 'T210', 'Corral 2');
    side('S221', 221, 1, 'T221', 'Corral 3');
    side('F45', 45.5, 1, 'K4', 'Finger 1');
    side('F56', 56, 1, 'L56', 'Finger 2');
    side('F66', 66.5, 1, 'K3', 'Finger 3');
    side('F77', 77, 1, 'L77', 'Finger 4');
    side('F87', 87.5, 1, 'K2', 'Finger 5');
    side('P108', 108.5, -1, 'K1', 'Port 1');
    side('P119', 119, -1, 'L119', 'Port 2');
    side('P129', 129.5, -1, 'L129', 'Port 3');

    /* --- the elevators: three at the starboard edge, one outboard of the port side abeam the pack --- */
    lift(1, 233.5, D.berth(233.5, 1), -Math.PI / 2, 'T233');
    lift(2, 186, D.berth(186, 1), -Math.PI / 2, 'T186');
    lift(3, 113, D.berth(113, 1), -Math.PI / 2, 'T113');
    lift(4, 66.5, -33, Math.PI / 2, 'K3');

    cat(1, 'H1', BOW - 3 - nodes.C1.x);
    cat(2, 'H2', BOW - 3 - nodes.C2.x);
    cat(3, null, (WAIST.end - WAIST.at) / Math.cos(LA.h));
    cat(4, null, (WAIST.end - WAIST.at) / Math.cos(LA.h));
    return D.done();
  },

  hangar: { bays: 10, first: 84, step: 17, more: { first: 80, span: 161 } },
  /* (along the island) */
  tugs: { home: [159, 19.9], row: -7.7 },
  teams: { fuel: [146, 17.5], arm: [153, 17.5], fix: [160, 17.5] },
  pads: ['S128', 'S98', 'S168', 'K3', 'K2', 'K1', 'B2', 'B6', 'B3', 'B7', 'F56'],

  handler: {
    /* in a shift where nothing flies twice: as far up the bow as it gets */
    bow: ['B4', 'B8', 'B3', 'B7', 'B2', 'B6', 'B1', 'B5'],
    /* off the landing area, and out of the way */
    side: ['S221', 'S210', 'F66', 'S200', 'S168', 'S128', 'S98', 'F87', 'F77', 'F56', 'F45'],
    /* who has just come up from the hangar; who has landed and flies again */
    up: ['S200', 'S168', 'S128', 'S210'],
    again: ['S210', 'S221', 'S200', 'S168', 'S128', 'B1', 'B5'],
    /* who stands in the pack and does not fly: here before an elevator is taken for it */
    idle: ['S221'],
    /* where a helicopter has room for its rotor */
    pads: ['S128', 'S98', 'S168', 'B2', 'B6', 'F56', 'K3', 'K2'],
    /* the elevators: for one that needs the hangar, one that has just landed, one that does not fly, and up from below */
    lifts: {
      hurt: ['E1', 'E2', 'E3'],
      landed: ['E2', 'E3', 'E1'],
      idle: ['E3', 'E2', 'E1'],
      up: ['E2', 'E3', 'E1'],
    },
    /* the way home: the bow's port track from its end, then the edge; what is left when the last one is down; one with a
       hung weapon; a wide one, which does not go on the bow's track nor between two others */
    away: ['B8', 'B7', 'B6', 'B5', 'S221', 'S210', 'S200', 'S168', 'H2'],
    late: ['F87', 'F77', 'F66', 'E4', 'E1', 'C2', 'H1', 'P129', 'P119', 'P108', 'K1', 'K2', 'K3', 'K4'],
    hung: ['S221', 'S210', 'S200', 'S168', 'F87'],
    wide: ['S168', 'S221', 'F87', 'H2', 'P119', 'K2'],
  },

  /* who flies from it. `jets`: every jet type, the first is whoever has nothing special to do; `plan`: the type its places
     are drawn and measured with; `numbers`: where a type's side numbers begin and how many of it a day may have; `stand`:
     whoever stands by at the start of a day; `jam`: the one for air defenses; `heli`, `eyes`: the helicopter, the radar aircraft.
     `all`: does every jet's mission, so well; `only`: a mission nothing else can fly; `does`: how well each does it (1 where
     nothing is said); `extra`: who is aboard besides the launches' own, `kind` — flies that with every second launch, `from`
     which on */
  wing: {
    jets: ['fa18e', 'fa18f', 'ea18g'],
    plan: 'fa18e',
    numbers: { fa18f: [100, 11], ea18g: [500, 4] },
    stand: 'fa18f',
    jam: 'ea18g',
    heli: 'mh60s',
    eyes: 'e2d',
    all: { f35c: 0.96 },
    only: { recon: 'fa18f' },
    does: {
      intercept: { fa18f: 0.95, ea18g: 0.6 },
      alert5: { fa18f: 0.95, ea18g: 0.6 },
      patrol: { ea18g: 0.7 },
      station: { ea18g: 0.7 },
      csar: { ea18g: 0.8 },
      strike: { fa18e: 0.92, ea18g: 0.6 },
      wave: { fa18e: 0.92, ea18g: 0.6 },
      cas: { fa18e: 0.92, ea18g: 0.6 },
      cover: { fa18e: 0.95, ea18g: 0.6 },
      flagship: { ea18g: 0.6 },
      antiship: { ea18g: 0.6 },
      sead: { fa18e: 0.75, fa18f: 0.75 },
      tanker: { ea18g: 0.8 },
    },
    extra: [
      { type: 'e2d', modex: 600, at: 'S168', kind: 'aew', from: 1 },
      { type: 'mh60s', modex: 620, at: 'S128' },
      { type: 'mh60s', modex: 621, below: true },
    ],
  },

  days: {
    /* how many aircraft a launch has, and as many come back; three or more */
    wave: 6,
    /* How the deck of a day may stand when it begins: `launch` — those of launch 1, `idle` — two that fly nothing and are
       in somebody's way, `reserve` — three that may fly later. The user met the same cork at the start of every shift:
       three for the launch in the landing area behind one that stays */
    layouts: [
      /* the cork: the head of the pack stays */
      { launch: ['K2', 'K3', 'K4', 'P119', 'P129', 'F77'], idle: ['K1', 'P108'], reserve: ['S98', 'F45', 'F56'] },
      /* the landing area is clear; two on the bow stand in the catapults' way */
      { launch: ['P108', 'P119', 'P129', 'S200', 'S210', 'F87'], idle: ['B4', 'B8'], reserve: ['F45', 'F56', 'F66'] },
      /* the pack can go at once, the last of it stays */
      { launch: ['K1', 'K2', 'K3', 'F66', 'F77', 'F87'], idle: ['K4', 'P129'], reserve: ['S98', 'F45', 'F56'] },
      /* all along the edges, one forgotten in the wires */
      {
        launch: ['S200', 'S210', 'S221', 'P108', 'P119', 'F87'],
        idle: ['K3', 'P129'],
        reserve: ['S98', 'F56', 'F77'],
      },
      /* two behind the bow catapults already */
      { launch: ['H1', 'H2', 'S200', 'P119', 'P129', 'F77'], idle: ['K1', 'B6'], reserve: ['S98', 'F45', 'F66'] },
    ],
    /* how many stand below as well: three for launch 2, a spare, the rest fly only on a long day */
    below: 6,
    /* which catapult goes out of order, by chance; where the supplies are flown to */
    cats: ['C1', 'C2', 'C1', 'C2', 'C3', 'C4'],
    supplies: ['B2', 'B6', 'B3', 'B7'],
  },

  keep: {
    /* where there may be room, the best first */
    room: 'S168 S200 S210 S221 S98 F87 F77 F66 F56 F45 P108 P119 P129 K4 K3 K2 K1 B8 B7 B6 B5 B4 B3 B2 B1'.split(' '),
    /* the way home: the helicopters, and the jets that are aboard already */
    helis: ['S128', 'S98'],
    jets: ['F45', 'F56', 'F66', 'F77', 'K1'],
  },
});
