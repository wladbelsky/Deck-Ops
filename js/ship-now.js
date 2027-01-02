'use strict';
/* Today's ship: 333 m, four catapults, four elevators at the deck's edge. Pure.
   **The pattern for every other one** — a ship's file says:
   - `id` (what a state, a deployment and a save know it by: never change it), `name`; `called`: what is written on its model until it is named; `three`: how it is drawn in 3D;
   - `sounds`: what it has of its own in place of a usual sound, by the kinds of js/sound.js;
   - `deck(make)` → her deck (js/deck.js);
   - `hangar`: her bays along the ship — how many, where the first is, how far apart; `more`: over which length they are
     spread out once there are more of them;
   - `tugs`: where the first tractor stands at home, the others `row` m from one another; `teams`: where the crews wait;
   - `pads`: where a helicopter looks for room to land, the best first;
   - `handler`: the lists of places js/handler.js goes through, the best first; `tight`: how it plays a small deck;
   - `wing`: who flies from it and what each is good at (js/mission.js); `words`: what the operations say otherwise than usual
     (js/operation.js);
   - `days`: how the deck of a day may stand (js/scenario.js) and what can go wrong where;
   - `keep`: what js/campaign.js asks when it puts the wing on deck;
   - `port`: what the player has of it between two deployments (js/home.js): who it begins with, what is sold there. */
DECK.add({
  id: 'now',
  name: 'Modern carrier',
  called: { name: 'Meridian', number: 97 },
  /* How it is drawn in 3D (js/deck3d.js; none: on the plan only). `ship`, `decor`: its own model and what stands about in its hangar;
     `craft`: every type's, by its key (`model`: a type drawn from another's); `armory`: the file what hangs under them is in, if not
     the common one. `stores`: for each load of the missions (js/mission.js) a set of the type's file, or stores by hard point; `else`:
     any other load. `points`: m ahead of a type's middle, up, to a side — `nozzle`: where the flames of full power stand (none: it has no
     afterburner); `hook`: how far behind its middle its hook takes a wire; `bar`: how far ahead a shuttle takes it (`bridle`: by a wire
     rope from there to these points under it); `tip`, `fin`, `tail`: its lamps on a wing's tip, the red beacon, the white one astern;
     `lamp`: the landing light on its nose leg; `hose`: where a fuel hose is put on; `work`: how much nearer together (or further apart)
     than at an F/A-18 the crews stand. `shuttle`: m from where a catapult has an aircraft to where its shuttle waits in the file.
     `hangar`: an aircraft stands slantwise in its bay, its nose to port, `z` m off the middle line and turned by `h` (`long`: one that
     is too long for that); along the starboard side a lane is left, `lane` m off it; `cut`: what is taken off the ship to look inside —
     the deck over the hangar, from its walls up — and `y` how far below the deck that ends (the hangar's ceiling).
     `escorts`: whom it sails with — the i-th of `ships` [what it is, its name, its number] keeps
     the i-th station (`MISSION.STATIONS`); their files, for afar and for the port; `arms`: their missiles lie on open launchers, so many degrees
     up; `paint`: where things are on each type's picture (below); `lamps`: its floodlights (js/lamps.js) and the red one on the mast's head. `guns`, `boxes`: where its guns fire from and its
     missiles leave (js/raid.js): [side, x, m out of the edge]. */
  three: {
    ship: 'assets/models/ship.glb?v=9',
    decor: 'assets/models/hangar.glb?v=1',
    craft: {
      fa18e: 'assets/models/fa18e.glb?v=10',
      fa18f: 'assets/models/fa18f.glb?v=6',
      ea18g: 'assets/models/ea18g.glb?v=6',
      f35c: 'assets/models/f35c.glb?v=5',
      e2d: 'assets/models/e2d.glb?v=3',
      mh60: 'assets/models/mh60s.glb?v=6',
    },
    model: { mh60s: 'mh60' },
    stores: {
      all: {
        harm: { tip: 'aam2', out: 'harm', mid: 'harm', cheek: 'aam', center: 'tank' },
        ship: { tip: 'aam2', out: 'aam', mid: 'harm', in: 'harm', cheek: 'aam', center: 'tank' },
      },
      ea18g: { harm: 'jamming', fighter: 'escort', else: 'escort' },
      f35c: {
        fighter: 'missiles',
        harm: 'missiles',
        strike: 'strike',
        ship: 'strike',
        tanker: 'clean',
        else: 'missiles',
      },
    },
    points: {
      ...Object.fromEntries(
        ['fa18e', 'fa18f', 'ea18g'].map(t => [
          t,
          {
            nozzle: [-8.32, 1.98, 0.55],
            hook: 6.7,
            bar: 4.35,
            tip: [-2.7, 2.34, 6.6],
            fin: [-6.4, 4.95, -2],
            tail: [-6.8, 3.4, 1.5],
            lamp: 3.7,
            hose: [-0.3, 1.5, 1.39],
          },
        ])
      ),
      f35c: {
        /* (it has one engine) */
        nozzle: [-6.15, 1.8, 0],
        hook: 5,
        bar: 4.95,
        tip: [-3.2, 1.95, 6.6],
        fin: [-6.5, 4.55, -2.35],
        tail: [-6.9, 3.3, 1.9],
        lamp: 4.4,
        hose: [2.4, 1.4, 1.61],
      },
      e2d: {
        hook: 7.35,
        bar: 7.97,
        tip: [-0.2, 3.2, 12.3],
        fin: [-1.45, 5.65, 0],
        tail: [-8.75, 3.6, 3.9],
        lamp: 7.4,
        hose: [5.2, 1.4, 0.96],
      },
      /* (from where the rules have it: its mast is ahead of that) */
      mh60s: { hose: [3.6, 1, 1.22] },
    },
    shuttle: 6.5,
    hangar: { z: -5.2, h: -40 * DEG, lane: 9, cut: { x0: 51.9, x1: 250.1, z0: -15.1, z1: 15.1, y: -3.6 } },
    lamps: {
      floods: [
        { at: [153.2, 31, 25.6], to: [290, 0, 0], angle: 0.26, power: 3957 },
        { at: [153.2, 31, 25.6], to: [236, 0, 2], angle: 0.36, power: 961 },
        { at: [153.2, 31, 25.6], to: [200, 0, -10], angle: 0.5, power: 461 },
        { at: [152, 31, 25.6], to: [176, 0, -24], angle: 0.62, power: 564 },
        { at: [151, 31, 25.6], to: [134, 0, -22], angle: 0.62, power: 420 },
        { at: [149.8, 31, 25.6], to: [108, 0, -10], angle: 0.5, power: 545 },
        { at: [149.8, 31, 25.6], to: [72, 0, 0], angle: 0.36, power: 793 },
        { at: [149.8, 31, 25.6], to: [28, 0, 2], angle: 0.27, power: 3258 },
        { at: [161.4, 17, 27], to: [190, 0, 22], angle: 0.8, power: 220 },
        { at: [137.5, 17, 27], to: [108, 0, 22], angle: 0.8, power: 225 },
        { at: [149, 17, 20.5], to: [149, 0, 8], angle: 1.05, power: 84 },
      ],
      mast: [151.5, 47.2, 27.6],
    },
    guns: [
      [-1, 17, 5.5],
      [1, 274, 4.6],
      [-1, 226, 4.5],
      [1, 92, 4.2],
    ],
    boxes: [
      [1, 15, 5],
      [-1, 270, 4.6],
    ],
    /* whom it sails with (js/fleet.js, js/harbor.js) */
    escorts: {
      ships: [
        ['destroyer', 'TARSK', 31],
        ['frigate', 'MERROW', 74],
        ['cruiser', 'KELVARY', 58],
        ['destroyer', 'DUNMERE', 33],
        ['destroyer', 'VESNA', 36],
        ['supply', 'ORLEN', 12],
        ['frigate', 'HADRIN', 77],
        ['cruiser', 'CORVIN', 59],
      ],
      far: {
        destroyer: 'assets/models/destroyer.glb?v=4',
        cruiser: 'assets/models/cruiser.glb?v=3',
        frigate: 'assets/models/frigate.glb?v=2',
        supply: 'assets/models/supply.glb?v=4',
      },
      near: {
        destroyer: 'assets/models/destroyer_near.glb?v=4',
        cruiser: 'assets/models/cruiser_near.glb?v=3',
        frigate: 'assets/models/frigate_near.glb?v=2',
        supply: 'assets/models/supply_near.glb?v=4',
      },
    },
    /* The player's colors (js/paint.js, js/special.js): where things are on a type's picture and on its body, in meters — s aft of the
       nose, y up from the deck, as the picture was made (one that stands nose high was level then). half: the nose is so far ahead
       of the model's middle; k: pixels a meter along and up; row, top: the row where the side view begins and the height there;
       low: the row where the view from below begins; `under`: undersides that lie elsewhere, k pixels a meter: [s, z, their
       corner and size in pixels];
       `edge`: the fins' leading and trailing edge as [height, station] points, `tall`: from which height to which they are painted;
       stripe: the band across them; old: a mark the file has there, to be painted over; caps: the colors it has there, which a
       special livery takes away; spine: the back has the fins' color, too; on: the part that carries them, if it folds;
       code: the middle of the two letters, how high they are; emblem: the crest's middle and how wide it is;
       turn: the height where the back turns into the side; waist: where the lower color of a two-tone one begins;
       gray: how light its gray is (0 … 1; 0.45); flat: what is lighter than that takes the color as it is;
       body: its shape for the special liveries — the wing from station a to b, out from the root to the tip; the tailplane the same;
       how long the nose is; the height of a stripe along the side, and where that stops */
    paint: {
      ...Object.fromEntries(
        ['fa18e', 'fa18f', 'ea18g'].map(t => [
          t,
          {
            half: 9.15,
            k: [110, 104],
            row: 1520,
            top: 5,
            low: 760,
            edge: [
              [
                [2.47, 12.6],
                [4.97, 14.965],
              ],
              [
                [2.47, 15.75],
                [4.97, 16.425],
              ],
            ],
            tall: [2.95, 4.95],
            stripe: [4.48, 4.7],
            old: [14.2, 3.22, 15.3, 4.08],
            code: [14.35, 3.25, 0.62],
            emblem: [14.7, 3.9, 0.62],
            spine: true,
            turn: 2.6,
            waist: 1.88,
            body: { wing: [8.2, 13.9, 1.85, 6.6], tail: [14.2, 18.3, 1.4, 3.56], nose: 1.55, line: 2.3, end: 14 },
          },
        ])
      ),
      f35c: {
        half: 7.85,
        k: [110, 104],
        row: 1520,
        top: 5,
        low: 760,
        edge: [
          [
            [2.02, 11.48],
            [4.62, 13.781],
          ],
          [
            [2.07, 14.01],
            [4.57, 15.2175],
          ],
        ],
        tall: [2.5, 4.55],
        stripe: [4.12, 4.3],
        old: [12.95, 3.42, 14.05, 3.96],
        code: [14.08, 3.5, 0.46],
        emblem: [13.36, 3.5, 0.58],
        turn: 2.4,
        waist: 1.7,
        body: { wing: [7, 13.1, 1.9, 6.55], tail: [12.6, 15.7, 1.6, 4.3], nose: 1.35, line: 2, end: 12 },
      },
      e2d: {
        half: 8.8,
        k: [110, 91],
        row: 1520,
        top: 5.8,
        low: 1370,
        edge: [
          [
            [1.4, 16.392],
            [3.55, 15.62],
            [4.95, 16.172],
          ],
          [
            [1.4, 17.65],
            [4.95, 17.65],
          ],
        ],
        tall: [1.4, 4.95],
        stripe: [4.5, 4.72],
        old: [16.1, 3.72, 17.25, 4.32],
        code: [17.08, 4.0, 0.46],
        emblem: [16.4, 4.0, 0.58],
        turn: 2.9,
        waist: 1.9,
        body: { wing: [6.6, 10.7, 1.3, 12.3], tail: [15.3, 17.5, 0.6, 4.4], nose: 1, line: 1.85, end: 15 },
      },
      mh60s: {
        half: 4.66,
        k: [130, 130],
        row: 620,
        top: 4.45,
        low: 310,
        edge: [
          [
            [1.58, 12.55],
            [3.75, 14.785],
          ],
          [
            [1.63, 14.42],
            [2.1, 14.785],
            [2.5, 14.8],
            [3.75, 15.7625],
          ],
        ],
        tall: [1.75, 3.75],
        stripe: [3.1, 3.3],
        old: [13.6, 2.1, 14.65, 2.66],
        code: [14.1, 2.28, 0.48],
        emblem: [14.42, 2.8, 0.46],
        turn: 2.4,
        waist: 1.2,
        body: { wing: null, tail: [13.4, 14.7, 0.4, 2.2], nose: 1.1, line: 1.4, end: 11.8 },
      },
    },
  },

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
    /* (a second way to the pack: with somebody on Street 2 there is no room to turn at T128, and it was a long way round) */
    link('K1', 'T113', true);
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
     whoever stands by at the start of a day; `jam`: the one for air defenses; `heli`, `eyes`: the helicopter, the radar aircraft; `supply`:
     the helicopter that brings supplies.
     `all`: does every jet's mission, so well; `only`: a mission nothing else can fly; `does`: how well each does it (1 where
     nothing is said); `notice`: a small deck needs longer for an urgent launch: so many
     times as long is it given; `extra`: who is aboard besides the launches' own, `kind` — flies that with every second launch, `from`
     which on */
  wing: {
    jets: ['fa18e', 'fa18f', 'ea18g'],
    plan: 'fa18e',
    numbers: { fa18f: [100, 11], ea18g: [500, 4] },
    stand: 'fa18f',
    jam: 'ea18g',
    heli: 'mh60s',
    supply: 'mh60',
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

  /* In port (js/home.js, js/campaign.js). `says`: a line for whoever chooses a ship; `wing`: who a new one sails with — how many of
     a type, where its side numbers begin; `price`: what can be bought, in the order it is listed; `jobs`: what each is for; `squadrons`: who flies each type — name, `most`: how long the
     player may make it, `emblem`: the first one, `share`: how many of the missions an emblem costs them; `lend`: whom the command sends for
     nothing when there are fewer than `least` jets; `most`: so many aircraft find room (each step of the hangar two more); `full`: with
     so many the deployment may end with the whole wing coming aboard; `names`: what the next ship may be called; `laid`: where some of
     the wing stand while it lies at the quay */
  port: {
    says: '333 m, four catapults, elevators at the deck edge. Hornets and long range radar. Stealth jets can be bought.',
    wing: {
      fa18e: [10, [200, 300, 400]],
      fa18f: [5, [100]],
      ea18g: [2, [500]],
      e2d: [1, [600]],
      mh60s: [2, [620]],
      f35c: [0, [700]],
    },
    price: { fa18e: 60, fa18f: 75, mh60s: 50, ea18g: 100, e2d: 140, f35c: 220 },
    jobs: {
      fa18e: 'Intercept, patrol, escort',
      fa18f: 'Strike, CAS, recon',
      mh60s: 'Rescue, medevac, boats',
      ea18g: 'SEAD',
      e2d: 'Early warning',
      f35c: 'All jet missions',
    },
    squadrons: {
      fa18e: { name: 'PETRELS', most: 9, emblem: 'falcon', share: 1 },
      fa18f: { name: 'GANNETS', most: 9, emblem: 'shark', share: 1 },
      ea18g: { name: 'NIGHTJARS', most: 9, emblem: 'serpent', share: 0.4 },
      f35c: { name: 'MERLINS', most: 9, emblem: 'falcon', share: 0.5 },
      e2d: { name: 'CURLEWS', most: 9, emblem: 'serpent', share: 0.25 },
      mh60s: { name: 'TERNS', most: 8, emblem: 'anchor', share: 0.35 },
    },
    lend: 'fa18e',
    least: 14,
    most: 31,
    full: 25,
    names: [
      'MERIDIAN',
      'HALCYON',
      'ALBATROSS',
      'SOLSTICE',
      'NORTHSTAR',
      'TEMPEST',
      'LONGWATCH',
      'AURORA',
      'PILGRIM',
      'CORSAIR',
      'LODESTAR',
      'EVENTIDE',
    ],
    laid: 'S98 S128 S168 S200 S210 S221 F56 F66 F77 F87 K1 K2 K3 P108 P119'.split(' '),
  },
});
