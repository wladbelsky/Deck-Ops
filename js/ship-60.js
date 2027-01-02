'use strict';
/* The ship of the 1960s: 295 m, three catapults, three elevators — one of them in the middle of the deck. Pure.
   What each part means: js/ship-now.js. The same deck is written by tools/deck60.py for the model that is made in
   Blender (tools/blender/deck60.json); a test compares the two, so a change is made in both. */
DECK.add({
  id: '60',
  name: '1960s carrier',
  called: { name: 'Halvard', number: 54 },
  sounds: { call: 'call60' },

  three: {
    ship: 'assets/models/ship60.glb?v=3',
    decor: 'assets/models/hangar60.glb?v=1',
    armory: 'assets/models/ordnance60.glb?v=4',
    craft: {
      f4b: 'assets/models/f4b.glb?v=4',
      a4e: 'assets/models/a4e.glb?v=1',
      a6a: 'assets/models/a6a.glb?v=8',
      ea6a: 'assets/models/ea6a.glb?v=6',
      e1b: 'assets/models/e1b.glb?v=1',
      ka3b: 'assets/models/ka3b.glb?v=1',
      sh3a: 'assets/models/sh3a.glb?v=2',
    },
    model: { sh3: 'sh3a' },
    stores: {
      all: {},
      f4b: { fighter: 'fighter', strike: 'strike', ship: 'strike', guns: 'strike', tanker: 'ferry', else: 'fighter' },
      a4e: { strike: 'strike', ship: 'bombs', guns: 'strike', tanker: 'tanker', fighter: 'clean', else: 'strike' },
      a6a: { strike: 'strike', ship: 'heavy', guns: 'strike', tanker: 'ferry', fighter: 'clean', else: 'strike' },
      ea6a: { harm: 'jamming', else: 'escort' },
      sh3a: { torpedo: 'torpedo', else: 'clean' },
    },
    points: {
      f4b: {
        nozzle: [-4.6, 1.79, 0.64],
        hook: 7.1,
        bar: 3.6,
        bridle: [0.6, 1.35, 1.3],
        tip: [-3.3, 1.87, 5.88],
        fin: [-7.9, 5.05, 0],
        tail: [-8.85, 3.14, 0],
        lamp: 5.9,
        hose: [2.6, 1.6, 1.36],
      },
      a4e: {
        hook: 4.45,
        bar: 2.6,
        bridle: [0.1, 1.1, 1.1],
        tip: [-2.2, 1.31, 4.19],
        fin: [-6.2, 4.65, 0],
        tail: [-6.6, 3, 0],
        lamp: 3.5,
        hose: [1.8, 1.6, 0.78],
        work: 0.74,
      },
      a6a: {
        hook: 6.5,
        bar: 6.9,
        tip: [-0.2, 2.33, 8.1],
        fin: [-6.65, 5.05, 0],
        tail: [-8.3, 2.36, 0],
        lamp: 6.2,
        hose: [2, 1.6, 1.26],
        work: 0.9,
      },
      ea6a: {
        hook: 6.4,
        bar: 7,
        tip: [-0.1, 2.33, 8.1],
        fin: [-6.85, 5.3, 0],
        tail: [-8.35, 2.36, 0],
        lamp: 6.3,
        hose: [2, 1.6, 1.26],
        work: 0.9,
      },
      e1b: {
        hook: 5.9,
        bar: 4.6,
        bridle: [2, 1.1, 1],
        tip: [1.6, 3.39, 11.04],
        fin: [-1.2, 5.1, 0],
        tail: [-6.8, 4.3, 3.6],
        lamp: 6.3,
        hose: [4.2, 1.5, 0.9],
        work: 0.8,
      },
      ka3b: {
        hook: 5.9,
        bar: 3.4,
        bridle: [-0.6, 1.2, 1.1],
        tip: [-5, 2.28, 11.05],
        fin: [-6.3, 4.4, 0],
        tail: [-11.5, 3.9, 0],
        lamp: 6.8,
        hose: [5.2, 1.7, 1.06],
        work: 1.15,
      },
      sh3a: { hose: [3.4, 1.2, 1.12] },
    },
    shuttle: 6.5,
    hangar: {
      z: -4.7,
      h: -40 * DEG,
      /* (a KA-3B is longer than a bay is wide: straight across the ship) */
      long: { z: -1.6, h: -90 * DEG },
      lane: 8.1,
      cut: { x0: 39.9, x1: 222.1, z0: -13.6, z1: 13.6, y: -3.1 },
    },
    lamps: {
      floods: [
        { at: [163.5, 30, 23.5], to: [262, 0, 0], angle: 0.3, power: 1900 },
        { at: [163.5, 30, 23.5], to: [216, 0, 0], angle: 0.42, power: 430 },
        { at: [163.5, 30, 23.5], to: [186, 0, -12], angle: 0.55, power: 260 },
        { at: [162.5, 30, 23.5], to: [170, 0, -26], angle: 0.62, power: 400 },
        { at: [161.5, 30, 23.5], to: [136, 0, -20], angle: 0.62, power: 380 },
        { at: [161, 30, 23.5], to: [112, 0, -10], angle: 0.5, power: 500 },
        { at: [161, 30, 23.5], to: [76, 0, -4], angle: 0.36, power: 1000 },
        { at: [161, 30, 23.5], to: [28, 0, 0], angle: 0.27, power: 3300 },
        { at: [172.2, 9.5, 22], to: [196, 0, 14], angle: 0.85, power: 150 },
        { at: [150, 9.5, 22], to: [124, 0, 16], angle: 0.85, power: 170 },
        { at: [161, 8, 20.6], to: [161, 0, 8], angle: 1.05, power: 60 },
      ],
      mast: [162.2, 41.6, 24.9],
    },
    /* six single guns that turn (`gun1`… of the file); no missiles of its own yet; the funnel's smoke */
    guns: [
      [1, 22],
      [1, 214],
      [1, 246],
      [-1, 36],
      [-1, 214],
      [-1, 246],
    ],
    turrets: true,
    boxes: [],
    smoke: [154.8, 20.6, 24.9],
    /* whom it sails with (js/fleet.js, js/harbor.js) */
    escorts: {
      ships: [
        ['destroyer', 'HOLLIN', 22],
        ['frigate', 'WENDRY', 84],
        ['cruiser', 'ASTREY', 19],
        ['destroyer', 'EBBING', 24],
        ['destroyer', 'OLVENA', 27],
        ['supply', 'BRISKA', 43],
        ['frigate', 'ALDMARK', 88],
        ['cruiser', 'OMBRA', 21],
      ],
      far: {
        destroyer: 'assets/models/destroyer60.glb?v=3',
        cruiser: 'assets/models/cruiser60.glb?v=3',
        frigate: 'assets/models/frigate60.glb?v=3',
        supply: 'assets/models/supply60.glb?v=2',
      },
      near: {
        destroyer: 'assets/models/destroyer60_near.glb?v=3',
        cruiser: 'assets/models/cruiser60_near.glb?v=3',
        frigate: 'assets/models/frigate60_near.glb?v=3',
        supply: 'assets/models/supply60_near.glb?v=2',
      },
      arms: 18,
    },
    paint: {
      f4b: {
        half: 8.875,
        k: [110, 104],
        row: 1520,
        top: 5,
        low: 760,
        gray: 0.655,
        flat: true,
        edge: [
          [
            [3.27, 12.68],
            [4.86, 16.19],
            [4.99, 16.8],
          ],
          [
            [3.27, 17.47],
            [4.99, 17.54],
          ],
        ],
        tall: [3.33, 5],
        stripe: [4.36, 4.5],
        caps: [[14.9, 4.5, 17.7, 5]],
        code: [16.62, 3.72, 0.56],
        emblem: [15.45, 3.72, 0.62],
        turn: 2.6,
        waist: 1.62,
        body: { wing: [5.9, 13.2, 1.22, 5.85], tail: [14.8, 17.7, 0.4, 2.5], nose: 1.62, line: 2.1, end: 12.8 },
      },
      a4e: {
        half: 6.11,
        k: [150, 115],
        row: 1520,
        top: 5.3,
        low: 760,
        gray: 0.655,
        flat: true,
        edge: [
          [
            [2.95, 8.83],
            [4.97, 11.13],
            [5.17, 11.7],
          ],
          [
            [3.02, 11.85],
            [3.54, 12.2],
            [5.2, 12.22],
          ],
        ],
        tall: [3.1, 5.19],
        stripe: [4.46, 4.58],
        caps: [
          [10.6, 4.58, 12.26, 5.28],
          [11.6, 4.08, 12.26, 4.36],
        ],
        code: [11.6, 3.7, 0.42],
        emblem: [10.75, 3.7, 0.52],
        turn: 2.1,
        waist: 1.72,
        body: { wing: [4.3, 8.7, 0.62, 4.15], tail: [10.1, 12.3, 0.1, 1.8], nose: 0.52, line: 1.97, end: 11.2 },
      },
      a6a: {
        half: 8.345,
        row: 1520,
        top: 5.35,
        low: 760,
        k: [92, 98],
        gray: 0.655,
        flat: true,
        edge: [
          [
            [2.76, 12.78],
            [4.97, 15],
          ],
          [
            [2.63, 16.6],
            [4.93, 16.29],
          ],
        ],
        tall: [2.85, 4.97],
        stripe: [4.45, 4.6],
        caps: [
          [13.8, 4.36, 16.6, 5.05],
          [15.1, 3.55, 16.8, 4.05],
        ],
        code: [15.7, 3.25, 0.44],
        emblem: [14.75, 3.5, 0.6],
        turn: 2.5,
        waist: 1.45,
        body: { wing: [4, 9.6, 0.86, 8.1], tail: [12.8, 15.8, 0.35, 3.25], nose: 1.75, line: 2, end: 12 },
      },
      /* (the same with a pod on its fin: the picture is the same) */
      ea6a: {
        half: 8.45,
        row: 1520,
        top: 5.35,
        low: 760,
        k: [92, 98],
        gray: 0.655,
        flat: true,
        edge: [
          [
            [2.76, 12.78],
            [4.97, 15],
          ],
          [
            [2.63, 16.6],
            [4.93, 16.29],
          ],
        ],
        tall: [2.85, 4.97],
        stripe: [4.45, 4.6],
        caps: [
          [13.8, 4.36, 16.6, 5.05],
          [15.1, 3.55, 16.8, 4.05],
        ],
        code: [15.7, 3.25, 0.44],
        emblem: [14.75, 3.5, 0.6],
        turn: 2.5,
        waist: 1.45,
        body: { wing: [4, 9.6, 0.86, 8.1], tail: [12.8, 15.8, 0.35, 3.25], nose: 1.75, line: 2, end: 12 },
      },
      /* (its fins stand on the tailplane's tips) */
      e1b: {
        half: 6.78,
        k: [120, 110],
        row: 1470,
        top: 5.2,
        low: 1340,
        gray: 0.655,
        flat: true,
        edge: [
          [
            [2.28, 12.38],
            [2.53, 12.08],
            [3.41, 11.75],
            [3.66, 11.7],
            [4.89, 12.11],
            [5.05, 12.4],
          ],
          [
            [2.28, 13.42],
            [2.53, 13.5],
            [4.89, 13.5],
            [5.05, 13.35],
          ],
        ],
        tall: [2.3, 5.06],
        stripe: [4.24, 4.42],
        caps: [[11.6, 4.5, 13.6, 5.15]],
        code: [12.98, 3.4, 0.4],
        emblem: [12.25, 3.4, 0.56],
        turn: 2.4,
        waist: 1.55,
        body: { wing: [3.85, 6.95, 0.95, 11.05], tail: [11.4, 13.2, 0.3, 3.8], nose: 0.6, line: 1.85, end: 11.2 },
      },
      ka3b: {
        half: 11.4,
        k: [92, 118],
        row: 1132,
        top: 7.8,
        low: 1024,
        under: {
          k: 40,
          parts: [
            [6, 1, 0, 130, 434, 406],
            [16.9, 0, 0, 560, 212, 162],
          ],
        },
        gray: 0.655,
        flat: true,
        edge: [
          [
            [4.17, 15.8],
            [4.64, 16.8],
            [5.06, 17.29],
            [6.24, 18.77],
            [7.04, 19.76],
            [7.51, 20.35],
            [7.68, 20.6],
            [7.75, 20.95],
          ],
          [
            [3.4, 20.73],
            [5.4, 21.33],
            [7.4, 21.84],
            [7.75, 21.6],
          ],
        ],
        tall: [4.2, 7.76],
        stripe: [6.75, 6.98],
        caps: [[18.4, 7.05, 22.26, 7.8]],
        on: 'fin',
        code: [20.35, 5.45, 0.78],
        emblem: [19.05, 5.45, 0.92],
        turn: 3.3,
        waist: 2,
        body: { wing: [6.8, 16.6, 1.1, 11.05], tail: [17.3, 22.1, 0.3, 3.8], nose: 1.05, line: 2.5, end: 16.5 },
      },
      sh3a: {
        half: 5.09,
        k: [120, 120],
        row: 600,
        top: 5.2,
        low: 300,
        gray: 0.655,
        flat: true,
        edge: [
          [
            [3.2, 14.5],
            [3.21, 14.5],
            [4.42, 15.77],
          ],
          [
            [2.52, 15.52],
            [3.9, 16.74],
            [4.42, 16.6],
          ],
        ],
        tall: [2.75, 4.43],
        stripe: [3.72, 3.88],
        caps: [[15.1, 3.86, 16.8, 4.5]],
        on: 'pylon',
        code: [15.3, 3.02, 0.4],
        emblem: [15.62, 3.5, 0.46],
        turn: 2.6,
        waist: 1.3,
        body: { wing: null, tail: [15.3, 16.5, 0.1, 2.1], nose: 0.9, line: 1.72, end: 13.2 },
      },
    },
  },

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
        plan: 'f4b',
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
    /* (the port one 1.5 m further out on its platform: a KA-3B's nose reached into the lane forward) */
    const e2 = D.berth(CROSS, -1) - 1.5,
      e3 = D.berth(127, 1);
    lift(1, 207.5, 0, Math.PI, 'M', [195, 220, -8, 8]);
    lift(2, CROSS, e2, Math.PI / 2, 'J2', [LIFT2 - 8, LIFT2 + 8, e2 - 7.5, e2 + 11.5]);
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
    up: ['S142', 'S112', 'S99', 'B6'],
    /* (the way to the edge aft of the street runs back along the landing area: forward first) */
    again: ['S142', 'S112', 'S99', 'B6', 'S88', 'S78', 'B5', 'B4', 'B3', 'B2', 'B1'],
    /* a small deck: the places aft are reached only across the landing area, so it is crossed between two landings; whoever
       does not fly goes below; a catapult is not held for a later launch */
    tight: true,
    idle: ['S67'],
    pads: ['S57', 'S112', 'B3', 'B6', 'K1'],
    lifts: { hurt: ['E1', 'E3', 'E2'], landed: ['E3', 'E1', 'E2'], idle: ['E3', 'E1', 'E2'], up: ['E1', 'E3', 'E2'] },
    away: ['B6', 'B5', 'B4', 'S142', 'S99', 'S88', 'S78', 'S67', 'S57', 'S112', 'H2'],
    late: ['C2', 'B3', 'B2', 'B1', 'E2', 'H1', 'P161', 'P151', 'P140', 'P130', 'K1', 'K2', 'K3'],
    hung: ['S142', 'S99', 'S88', 'S78', 'S112'],
    wide: ['S112', 'S142', 'H2', 'S99', 'B6', 'B3', 'P161', 'K2'],
  },

  wing: {
    /* (its weapons where they are called otherwise: js/mission.js, `LOADS`) */
    loads: { harm: 'Jamming pods' },
    jets: ['a4e', 'f4b', 'a6a', 'ea6a'],
    plan: 'f4b',
    numbers: { a4e: [300], f4b: [200, 10], a6a: [500, 4], ea6a: [600, 2] },
    stand: 'f4b',
    jam: 'ea6a',
    heli: 'sh3a',
    supply: 'sh3',
    eyes: 'e1b',
    /* who fuels the others when the tanker is not with them */
    buddy: 'a4e',
    only: { recon: 'f4b', boats: null },
    /* the fighter, the light attack aircraft, the heavy one, the one that jams */
    does: {
      intercept: { a4e: 0.5, a6a: 0.3, ea6a: 0.2 },
      alert5: { a4e: 0.5, a6a: 0.3, ea6a: 0.2 },
      patrol: { a4e: 0.65, a6a: 0.55, ea6a: 0.55 },
      station: { a4e: 0.8, a6a: 0.6, ea6a: 0.5 },
      escort: { a4e: 0.65, a6a: 0.55, ea6a: 0.55 },
      csar: { a4e: 0.95, a6a: 0.7, ea6a: 0.6 },
      strike: { a4e: 0.92, f4b: 0.8, ea6a: 0.55 },
      wave: { a4e: 0.92, f4b: 0.85, ea6a: 0.55 },
      cas: { a6a: 0.95, f4b: 0.85, ea6a: 0.55 },
      cover: { a6a: 0.95, f4b: 0.9, ea6a: 0.55 },
      flagship: { a4e: 0.92, f4b: 0.8, ea6a: 0.55 },
      antiship: { a4e: 0.95, f4b: 0.8, ea6a: 0.55 },
      boats: { a6a: 0.9, f4b: 0.85, ea6a: 0.55 },
      sead: { a4e: 0.75, a6a: 0.7, f4b: 0.6 },
      tanker: { a6a: 0.9, f4b: 0.4, ea6a: 0.55 },
    },
    /* at night and in the rain only these find a target on the ground or on the water: so much less for the others */
    dark: {
      types: ['a6a', 'ea6a'],
      less: 0.2,
      kinds: ['strike', 'wave', 'cas', 'cover', 'flagship', 'antiship', 'boats'],
    },
    names: { sead: 'Jamming' },
    /* what its helicopters are called for in place of boats, and what its jets are besides */
    turns: { boats: 'sub' },
    also: 'boats',
    notice: 1.25,
    extra: [
      { type: 'e1b', modex: 710, at: 'H2', kind: 'aew', from: 1 },
      { type: 'ka3b', modex: 610, below: true, fuel: 2, kind: 'tanker', from: 2 },
      { type: 'sh3a', modex: 52, at: 'S57' },
      { type: 'sh3a', modex: 53, below: true },
    ],
  },

  words: {
    /* (what the common ones say of today's things is said otherwise; two make way for two of this time) */
    ops: {
      nofly: null,
      pirates: null,
      blind: {
        task: {
          name: 'Night strike',
          says: 'One massed strike, with an EA-6A going in first to jam the radars.',
          calls: [{ kind: 'wave', n: 4, at: 0.42, for: 660, sam: true, support: { kind: 'sead', n: 1 } }],
          night: true,
        },
      },
      convoy: {
        say: [
          [
            'A convoy of eleven ships is carrying food and fuel to {place}.',
            'People around {place} have food for two more weeks. A convoy is on its way.',
            'A relief convoy is heading for {place}, slow and heavily loaded.',
          ],
          [
            'Its only route runs through {strait}.',
            'It has to pass {strait}, close to the enemy coast.',
            'The dangerous part is {strait}.',
          ],
          [
            '{enemy} will attack with submarines and aircraft.',
            '{enemy} have threatened to sink every ship.',
            'Expect submarines and air attacks.',
          ],
          [
            'Escort it all the way to port.',
            'Every ship that gets through counts.',
            'Stay with the convoy until it is safe in port.',
          ],
        ],
      },
      blockade: {
        aim: 'Hold a blockade',
        names: ['Picket Line', 'Locked Harbor', 'Hard Shore', 'Second Fence', 'Cold Gate'],
        hard: [0, 3],
        say: [
          [
            'Ships with weapons on board are on their way to {place}.',
            '{enemy} are bringing weapons to {place} by sea.',
            'A line has been drawn across the sea off {place}. No weapons may pass it.',
          ],
          [
            'Every ship will be stopped and searched.',
            'Ships that do not turn back will be stopped.',
            'Freighters are easy to stop. Their escorts are not.',
          ],
          [
            'Find every ship before it reaches the line.',
            'Watch the sea day and night and photograph every ship.',
            'Submarines are sailing with them. Force the submarines to the surface.',
          ],
          [
            'Nobody wants a war, but everybody is ready for one.',
            'One mistake could start a war.',
            'If the line holds for a week, they will turn back.',
          ],
        ],
        likes: { patrol: 2.5, recon: 3, antiship: 2, strike: 0.3, sead: 0.5 },
        calls: ['intercept', 'cas'],
        lifts: ['sub', 'sub', 'medevac'],
        at: {
          station: ['the line'],
          cas: ['a boarding team under fire', 'a patrol ship under attack', 'a destroyer under attack'],
          recon: ['a convoy', 'the harbor', 'three freighters', 'a tanker', 'a merchant ship'],
        },
        task: {
          name: 'The line holds',
          says: 'Keep two fighters over the line, and a helicopter ready for submarines.',
          calls: [
            { kind: 'station', n: 2, at: 0.18, for: 330 },
            { kind: 'sub', n: 1, at: 0.33, for: 320 },
            { kind: 'station', n: 2, at: 0.46, for: 330 },
            { kind: 'sub', n: 1, at: 0.6, for: 320 },
          ],
        },
      },
      hunt: {
        aim: 'Hunt submarines',
        names: ['Deep Water', 'Long Listen', 'Black Current', 'Lead Line', 'Still Waters'],
        hard: [1, 3],
        say: [
          [
            'Submarines have sunk six freighters near {place}.',
            'At least five enemy submarines are hiding in the waters around {place}.',
            'Four enemy submarines have left the base at {town}.',
          ],
          [
            'They attack at night and hide during the day.',
            'A carrier is the target they want most.',
            'Nobody knows where they are until a torpedo hits.',
          ],
          [
            'Find them with sonar and sink them.',
            'Keep a helicopter ready at all times.',
            'Sink their supply ships, and they will have to come up.',
          ],
          [
            'Then the freighters can sail again.',
            'Without fuel they cannot stay for long.',
            'When the last one is gone, the sea is open again.',
          ],
        ],
        likes: { patrol: 2, antiship: 3, recon: 1.5, strike: 0.7 },
        calls: ['cas', 'intercept'],
        lifts: ['sub', 'sub', 'medevac'],
        at: {
          cas: ['a freighter under attack', 'a damaged tanker', 'a destroyer under attack'],
          antiship: ['a supply ship', 'a submarine on the surface', 'a tanker', 'a minelayer', 'two patrol ships'],
          recon: ['the submarine base', 'the harbor', 'a hidden bay', 'the islands'],
        },
        task: {
          name: 'The pack',
          says: 'Three submarines attack, one after another. Keep your helicopters ready.',
          calls: [
            { kind: 'sub', n: 1, at: 0.2, for: 320 },
            { kind: 'sub', n: 1, at: 0.36, for: 320 },
            { kind: 'sub', n: 1, at: 0.55, for: 320 },
          ],
        },
      },
    },
    targets: {
      sead: ['a radar site', 'a missile battery', 'an early warning radar', 'searchlights and guns', 'gun batteries'],
      antiship: ['a gunboat', 'a minelayer', 'two patrol ships', 'a supply ship', 'a landing ship', 'a destroyer'],
      medevac: ['a sailor with a broken back', 'a burned engineer', 'two wounded marines', 'an injured pilot'],
    },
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
    below: 3,
    cats: ['C1', 'C2', 'C1', 'C2', 'C3', 'C3'],
    supplies: ['B2', 'B5', 'B3', 'B6'],
  },

  keep: {
    room: 'S142 S99 S88 S78 S67 S57 S112 P161 P151 P140 P130 K3 K2 K1 B6 B5 B4 B3 B2 B1'.split(' '),
    helis: ['S112', 'S57'],
    jets: ['S99', 'S88', 'S78', 'K1'],
  },

  port: {
    says: '295 m, three catapults, an elevator in the middle of the deck. Phantoms, Skyhawks and submarine hunts.',
    wing: {
      a4e: [5, [300]],
      f4b: [6, [200]],
      a6a: [3, [500]],
      ea6a: [1, [600]],
      e1b: [1, [710]],
      ka3b: [1, [610]],
      sh3a: [2, [52]],
    },
    price: { f4b: 70, a4e: 45, a6a: 85, ea6a: 100, sh3a: 55, e1b: 120, ka3b: 110 },
    jobs: {
      f4b: 'Intercept, patrol, recon',
      a4e: 'Strike, CAS, boats',
      a6a: 'Strike at night',
      ea6a: 'Jamming',
      e1b: 'Early warning',
      ka3b: 'Tanker',
      sh3a: 'Submarines, rescue',
    },
    squadrons: {
      f4b: { name: 'SKUAS', most: 9, emblem: 'falcon', share: 1 },
      a4e: { name: 'PLOVERS', most: 9, emblem: 'shark', share: 1 },
      a6a: { name: 'BITTERNS', most: 9, emblem: 'serpent', share: 0.6 },
      ea6a: { name: 'WRYNECKS', most: 9, emblem: 'serpent', share: 0.35 },
      e1b: { name: 'LAPWINGS', most: 9, emblem: 'falcon', share: 0.25 },
      ka3b: { name: 'FULMARS', most: 9, emblem: 'anchor', share: 0.25 },
      sh3a: { name: 'DIPPERS', most: 8, emblem: 'anchor', share: 0.35 },
    },
    lend: 'a4e',
    least: 11,
    most: 22,
    full: 20,
    names: [
      'HALVARD',
      'KESTREL',
      'STANHOPE',
      'MARATHON',
      'WAYFARER',
      'TRIDENT',
      'CARDINAL',
      'MONARCH',
      'RAMPART',
      'CRESCENT',
      'PALADIN',
      'BRIGHTON',
    ],
    laid: 'S142 S112 S99 S88 S78 S67 S57 P161 P151 P140 P130 K1 K2 K3 B6 B5'.split(' '),
  },
});
