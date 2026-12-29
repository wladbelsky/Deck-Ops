'use strict';
/* The ship of the 1960s: 295 m, three catapults, three elevators — one of them in the middle of the deck. Pure.
   What each part means: js/ship-now.js. The same deck is written by tools/deck60.py for the model that is made in
   Blender (tools/blender/deck60.json); a test compares the two, so a change is made in both. */
DECK.add({
  id: '60',
  name: '1960s carrier',

  deck(make) {
    const BOW = 295,
      SLOPE = -Math.tan((7.5 * Math.PI) / 180),
      HALF = 12,
      y = x => 1 + SLOPE * x,
      /* the port edge follows the landing area's own, 1.4 m outside it; from 118 m on it stands 7 m further out: a row of
         aircraft parked along the angle then leaves the landing area's middle free to pass */
      angle = (x, more) => [x, y(x) - HALF / Math.cos((7.5 * Math.PI) / 180) - 1.4 - (more || 0)],
      D = make({
        bow: BOW,
        starboard: [
          [0, 17],
          [25, 19],
          [55, 20],
          [103, 21],
          [109, 30.5],
          [190, 30.5],
          [196, 19.5],
          [270, 19],
          [288, 17],
          [295, 12.5],
        ],
        port: [
          [0, -15],
          [20, -17],
          angle(45),
          angle(110),
          angle(118, 7),
          angle(174, 7),
          [177.5, -38],
          [194.5, -38],
          [201, -19.5],
          [270, -19],
          [288, -17],
          [295, -12.5],
        ],
        island: { x0: 150, x1: 172, y0: 21, y1: 28.5 },
        la: { x0: -2, x1: 174, half: HALF, h: Math.atan(SLOPE), y, touch: 43, wires: [30, 39, 48, 57] },
      }),
      { nodes, LA, node, link, chain, middle, along, side, lift, cat } = D;

    /* --- the landing area's own lane: the pack stands on it, the landing ends on it --- */
    middle('K3', 46.5, 'pack', 'Pack 3');
    middle('L57', 57, 'lane');
    middle('K2', 67.5, 'pack', 'Pack 2');
    middle('L78', 78, 'lane');
    middle('K1', 88.5, 'pack', 'Pack 1');
    middle('L99', 99, 'lane');
    middle('T', 116, 'trap', 'Landing area');
    chain(['K3', 'L57', 'K2', 'L78', 'K1', 'L99', 'T']);
    /* --- on along the angle to its end, past the aircraft parked at its port edge --- */
    middle('A130', 130, 'lane');
    middle('A140', 140.5, 'lane');
    middle('A151', 151, 'lane');
    middle('A161', 161.5, 'lane');
    chain(['T', 'A130', 'A140', 'A151', 'A161']);
    /* --- the waist catapult: on the landing area and along it, inboard of its middle. Nowhere to wait behind it --- */
    const WAIST = { from: 121, at: 128, end: 174, inboard: 3 };
    along('W3', WAIST.from, WAIST.inboard, 'lane', undefined, 0);
    along('C3', WAIST.at, WAIST.inboard, 'cat', 'Cat 3');
    chain(['T', 'W3', 'C3']);

    /* --- the street along the starboard side, and on past the island to the starboard bow catapult --- */
    const STREET = 5,
      SIDE = 13.5,
      /* an aircraft turns here with others waiting at H1 and H2: 1.5 m aft of the port elevator's middle, or it does not get
         round, and nobody reaches the elevator in the middle */
      CROSS = 184.5,
      LIFT2 = 186;
    for (const x of [112, 127, 142]) node('T' + x, x, STREET, 'lane');
    /* (past the island on a slant: the lane forward lies further out than the street) */
    node('T160', 160, 9, 'lane');
    node('T184', CROSS, SIDE, 'lane');
    node('H1', 205, SIDE, 'hold', 0, 'Hold 1');
    node('C1', 228, SIDE, 'cat', 0, 'Cat 1');
    chain(['T112', 'T127', 'T142', 'T160', 'T184', 'H1', 'C1']);
    /* --- the way to the port bow catapult --- */
    node('J2', CROSS, -SIDE, 'lane');
    node('H2', 205, -SIDE, 'hold', 0, 'Hold 2');
    node('C2', 228, -SIDE, 'cat', 0, 'Cat 2');
    chain(['J2', 'H2', 'C2']);
    /* --- the bow: places on the catapults' own tracks --- */
    [247.5, 267, 286.5].forEach((x, i) => {
      node('B' + (i + 1), x, SIDE, 'bow', 0, 'Bow ' + (i + 1));
      node('B' + (i + 4), x, -SIDE, 'bow', 0, 'Bow ' + (i + 4));
    });
    chain(['C1', 'B1', 'B2', 'B3']);
    chain(['C2', 'B4', 'B5', 'B6']);
    /* --- the crossing between the island and the elevator in the middle, which is entered from it; two others --- */
    node('M', CROSS, 0, 'lane');
    chain(['T184', 'M', 'J2']);
    link('L99', 'T112');
    link('T', 'T127');
    link('A161', 'J2');

    /* --- places at the edge --- */
    /* (the aftmost stands further out: the landing area comes nearest to the edge there) */
    side('S57', 57, 1, 'L57', 'Finger 1', 0.7);
    side('S67', 67.5, 1, 'K2', 'Finger 2');
    side('S78', 78, 1, 'L78', 'Finger 3');
    side('S88', 88.5, 1, 'K1', 'Finger 4');
    side('S99', 99, 1, 'L99', 'Finger 5');
    side('S112', 112, 1, 'T112', 'Street 1');
    side('S142', 142, 1, 'T142', 'Street 2');
    side('P130', 130, -1, 'A130', 'Port 1');
    side('P140', 140.5, -1, 'A140', 'Port 2');
    side('P151', 151, -1, 'A151', 'Port 3');
    side('P161', 161.5, -1, 'A161', 'Port 4');

    /* --- the elevators: in the middle of the deck behind the bow catapults, backed onto from astern; at the port edge
       where the angle ends; at the starboard edge ahead of the street's first place --- */
    const e2 = D.berth(CROSS, -1),
      e3 = D.berth(127, 1);
    lift(1, 207.5, 0, Math.PI, 'M', [195, 220, -8, 8]);
    lift(2, CROSS, e2, Math.PI / 2, 'J2', [LIFT2 - 8, LIFT2 + 8, e2 - 9, e2 + 10]);
    lift(3, 127, e3, -Math.PI / 2, 'T127', [119, 135, e3 - 9.5, e3 + 9]);

    cat(1, 'H1', BOW - 3 - nodes.C1.x);
    cat(2, 'H2', BOW - 3 - nodes.C2.x);
    cat(3, null, (WAIST.end - WAIST.at) / Math.cos(LA.h));
    return D.done();
  },

  hangar: { bays: 7, first: 60, step: 17, more: { first: 56, span: 114 } },
  tugs: { home: [171, 19.9], row: -7.7 },
  teams: { fuel: [158, 17.5], arm: [165, 17.5], fix: [172, 17.5] },
  pads: ['S57', 'S112', 'K1', 'K3', 'B3', 'B6', 'S142'],

  handler: {
    bow: ['B3', 'B6', 'B2', 'B5', 'B1', 'B4'],
    side: ['S99', 'S88', 'S78', 'S142', 'S112', 'S67', 'S57'],
    /* (one track of the bow is filled, the other left open) */
    up: ['S142', 'S112', 'B6', 'B5', 'B4'],
    /* (the way to the edge aft of the street runs back along the landing area: forward first) */
    again: ['S142', 'S112', 'B6', 'B5', 'B4', 'S99', 'S88', 'S78', 'B3', 'B2', 'B1'],
    /* a small deck: the places aft are reached only across the landing area, so it is crossed between two landings; whoever
       does not fly goes below; a catapult is not held for a later launch */
    tight: true,
    idle: ['S67'],
    pads: ['S57', 'S112', 'B3', 'B6', 'K1'],
    lifts: { hurt: ['E1', 'E3', 'E2'], landed: ['E3', 'E1', 'E2'], idle: ['E3', 'E1', 'E2'], up: ['E1', 'E3', 'E2'] },
    away: ['B6', 'B5', 'B4', 'S142', 'S99', 'S88', 'S78', 'H2'],
    late: ['S67', 'S57', 'S112', 'E2', 'C2', 'H1', 'P161', 'P151', 'P140', 'P130', 'K1', 'K2', 'K3'],
    hung: ['S142', 'S99', 'S88', 'S78', 'S112'],
    wide: ['S142', 'S112', 'S99', 'H2', 'P161', 'K2'],
  },

  days: {
    /* (a smaller ship: five at a time) */
    wave: 5,
    layouts: [
      /* the cork: the head of the pack stays */
      { launch: ['K2', 'K3', 'P130', 'P140', 'S99'], idle: ['K1'], reserve: ['S78', 'S88'] },
      /* the pack can go at once; one is left at the end of the angle */
      { launch: ['K1', 'K2', 'K3', 'S112', 'P130'], idle: ['P161'], reserve: ['S78', 'S88'] },
      /* the landing area's port side is full, one forgotten in the pack */
      { launch: ['P130', 'P140', 'P151', 'S99', 'S112'], idle: ['K3'], reserve: ['S78', 'S88'] },
      /* one behind a bow catapult already, another in the way of the port one */
      { launch: ['H1', 'P140', 'P151', 'S99', 'S112'], idle: ['B4'], reserve: ['S78', 'S88'] },
      /* the street is full, one stands at the end of the starboard track */
      { launch: ['S112', 'S142', 'S99', 'K1', 'P140'], idle: ['B3'], reserve: ['S78', 'S88'] },
    ],
    below: 4,
    wide: 'H2',
    heli: 'S57',
    cats: ['C1', 'C2', 'C1', 'C2', 'C3', 'C3'],
    supplies: ['B2', 'B5', 'B3', 'B6'],
  },

  keep: {
    room: 'S142 S99 S88 S78 S67 S57 S112 P161 P151 P140 P130 K3 K2 K1 B6 B5 B4 B3 B2 B1'.split(' '),
    helis: ['S112', 'S57'],
    jets: ['S99', 'S88', 'S78', 'K1'],
  },
});
