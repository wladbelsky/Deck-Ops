'use strict';
/* What a deployment is for (stage 9.3). Pure. An operation has a name, an aim told in a few sentences put together from
   parts, places of our own invention, and a way of its own to be played: which missions come more often, which calls,
   and a special task. `OPERATION.offer(seed, hard)` → three to choose from; `OPERATION.target(kind, o, op)` → what a
   mission is sent against, in words. Nobody real is named: the places are ours, the enemy has no country. */
const OPERATION = (() => {
  const PLACES = [
      'the Tarsk Islands',
      'the Orlen Strait',
      'Cape Merrow',
      'the Sable Coast',
      'the Republic of Kelvary',
      'Port Hadrin',
      'the Vesna Archipelago',
      'the Gulf of Ombra',
      'Saint Corvin',
      'the Dunmere Peninsula',
      'the Kestrel Shoals',
      'Lower Aldmark',
    ],
    TOWNS = [
      'Hadrin',
      'Corvin',
      'Merrow',
      'Tarsk Bay',
      'Olvena',
      'Dunmere',
      'Port Sable',
      'Vesna',
      'Karstow',
      'Ebbing',
    ],
    ENEMY = ['the coastal forces', 'the northern fleet', 'the breakaway army', 'the junta', 'the occupying forces'];
  /* a kind of operation: `names` it may have; `hard` from … to: where it is offered; `say`: its sentences, one of each
     list is taken ({place}, {town}, {enemy} are filled in); `likes`: how much more often a launch has such a mission;
     `calls`, `lifts`: what the urgent calls and the helicopters' are, in turn; `task`: the special one */
  const KINDS = {
    landing: {
      aim: 'Support a landing',
      names: ['Windbreaker', 'Open Gate', 'High Water', 'Stone Lantern', 'First Tide'],
      hard: [1, 3],
      say: [
        [
          '{place} has lost its only deep-water port.',
          '{enemy} took {town} in a single night.',
          'Allied marines are waiting off {place}.',
          'The harbour at {town} feeds half of {place}, and it is closed.',
        ],
        [
          'They land in a few days.',
          'The landing force sails with us.',
          'A beach has been chosen, and there is no second one.',
          'Everything depends on one morning on one beach.',
        ],
        [
          'Clear the coast and keep the sky closed.',
          'Silence the batteries on the shore before the boats go in.',
          'Take the coast apart, a little every shift.',
        ],
        [
          'Be overhead when the boats go in.',
          'If the beach is not covered at the hour, they turn back.',
          'Without air cover nobody gets off that beach.',
        ],
      ],
      likes: { strike: 3, sead: 2, recon: 1.5 },
      calls: ['cas', 'intercept'],
      lifts: ['medevac'],
      task: {
        name: 'The hour of the landing',
        says: 'Four aircraft have to be on their way to the beach by the hour.',
        calls: [{ kind: 'cover', n: 4, at: 0.42, for: 600 }],
      },
    },
    evacuation: {
      aim: 'Evacuate a city',
      names: ['Safe Harbor', 'Long Table', 'Open Door', 'White Ferry', 'Homeward'],
      hard: [0, 2],
      say: [
        [
          '{town} is surrounded, with thousands of people inside.',
          'The road out of {town} was cut this morning.',
          'The airport at {town} is closed for good.',
          'Eight hundred people are waiting on the roofs of {town}.',
        ],
        [
          'The only way out is by sea.',
          'Our helicopters are the only ones in reach.',
          'The hospital goes first, then the families.',
        ],
        [
          'Bring them out before {enemy} close the ring.',
          'Keep {enemy} away from the pickup points.',
          'Hold the sky over the city while they leave.',
        ],
        ['Nobody is left behind.', 'Every seat counts.', 'It ends when the last of them is aboard.'],
      ],
      likes: { escort: 2.5, patrol: 2, recon: 1.5 },
      calls: ['cas', 'intercept'],
      lifts: ['medevac', 'evac', 'evac'],
      task: {
        name: 'The last day in the city',
        says: 'The helicopters fly one trip after another. Keep spots clear for them.',
        calls: [
          { kind: 'evac', n: 1, at: 0.2, for: 300, back: 120 },
          { kind: 'evac', n: 1, at: 0.33, for: 300, back: 120 },
          { kind: 'evac', n: 1, at: 0.46, for: 300, back: 120 },
          { kind: 'evac', n: 1, at: 0.59, for: 300, back: 120 },
        ],
      },
    },
    convoy: {
      aim: 'Protect a convoy',
      names: ['Long Rope', 'Slow Bell', 'Lamplighter', 'Bread and Salt', 'Quiet Wake'],
      hard: [0, 3],
      say: [
        [
          'Eleven ships carry grain and fuel to {place}.',
          'A convoy is on its way to {place}, slow and heavy.',
          '{place} has food for two more weeks.',
        ],
        [
          'It has to pass {strait}, eight miles wide.',
          'The only way leads through {strait}.',
          'It keeps to {strait}, within sight of the shore.',
        ],
        [
          '{enemy} have boats in every cove.',
          'Mines, fast boats and aircraft are waiting for it.',
          '{enemy} have said that nothing will pass.',
        ],
        ['See it through.', 'Every ship that arrives is a month of bread.', 'Stay with it until it is in port.'],
      ],
      likes: { patrol: 2.5, antiship: 2.5, escort: 1.5 },
      calls: ['intercept', 'cas'],
      lifts: ['boats', 'boats', 'medevac'],
      task: {
        name: 'Through the strait',
        says: 'While the ships are in the strait, two fighters are always over them.',
        calls: [
          { kind: 'station', n: 2, at: 0.2, for: 330 },
          { kind: 'station', n: 2, at: 0.38, for: 330 },
          { kind: 'station', n: 2, at: 0.56, for: 330 },
          { kind: 'boats', n: 1, at: 0.47, for: 260 },
        ],
      },
    },
    nofly: {
      aim: 'Enforce a no-fly zone',
      names: ['Glass Ceiling', 'Closed Window', 'High Fence', 'Empty Sky', 'Thin Air'],
      hard: [0, 3],
      say: [
        [
          'Aircraft have been bombing villages in {place}.',
          'Nothing may fly over {place} from tonight on.',
          'The sky over {place} has been closed by agreement of its neighbours.',
        ],
        [
          '{enemy} have not signed it.',
          '{enemy} are going to test it.',
          '{enemy} fly every night, a little further each time.',
        ],
        ['Keep a pair up there day and night.', 'Meet everything that takes off.', 'Turn back whoever comes near.'],
        [
          'One bomber that gets through, and it was for nothing.',
          'It holds only as long as somebody is there.',
          'The people under it have begun to sleep at night again.',
        ],
      ],
      likes: { patrol: 3.5, escort: 1.5, sead: 1.2 },
      calls: ['intercept', 'intercept', 'cas'],
      lifts: ['medevac', 'boats'],
      task: {
        name: 'Relief in the air',
        says: 'Each pair stays until the next one is on its way.',
        calls: [
          { kind: 'station', n: 2, at: 0.18, for: 330 },
          { kind: 'station', n: 2, at: 0.36, for: 330 },
          { kind: 'station', n: 2, at: 0.54, for: 330 },
        ],
      },
    },
    blind: {
      aim: 'Break the air defences',
      names: ['Broken Lantern', 'Night Garden', 'Deaf Ear', 'Cut Wire', 'Blackout'],
      hard: [2, 3],
      say: [
        [
          'A wall of radars and missiles stands along {place}.',
          '{enemy} have the best air defences on this sea.',
          'Three transports were shot down over {place} this month.',
        ],
        [
          'No help can fly in while it stands.',
          'The offensive on land cannot begin before it is gone.',
          'Everything else waits for this.',
        ],
        ['Find the radars, one by one.', 'Make them switch on, and hit what answers.', 'Take their eyes first.'],
        [
          'Then comes one night for all the rest.',
          'It has to be done before the moon is full.',
          'When it is dark over there, the others go in.',
        ],
      ],
      likes: { sead: 4, recon: 2, strike: 1.5 },
      calls: ['intercept', 'cas'],
      lifts: ['boats', 'medevac'],
      task: {
        name: 'The night without radars',
        says: 'One great strike in a single wave, with an EA-18G ahead of it.',
        calls: [{ kind: 'wave', n: 4, at: 0.42, for: 660, sam: true, support: { kind: 'sead', n: 1 } }],
        night: true,
      },
    },
    fleet: {
      aim: 'Stop a fleet',
      names: ['Iron Tide', 'Deep Anchor', 'Grey Line', 'Cold Harbour', 'Breakwater'],
      hard: [2, 3],
      say: [
        [
          'A fleet of fourteen warships has put to sea.',
          'During the night a whole fleet left port.',
          'A fleet is heading for {place}.',
        ],
        [
          'It reaches {place} within a week.',
          'Nothing stands between it and {place} but us.',
          'The islands have a garrison of two hundred.',
        ],
        [
          'Find it, slow it down, turn it back.',
          'Take away its escorts first.',
          'Follow it and strike whenever there is a chance.',
        ],
        [
          'Its flagship is the one that matters.',
          'If the flagship turns, they all turn.',
          'It will not stop for anything less than its flagship.',
        ],
      ],
      likes: { antiship: 4, recon: 2, escort: 1.5 },
      calls: ['intercept', 'intercept', 'cas'],
      lifts: ['boats', 'boats', 'medevac'],
      task: {
        name: 'The flagship',
        says: 'Recon finds the flagship. Then three aircraft and their escort attack at once.',
        calls: [
          { kind: 'recon', n: 1, at: 0.15, for: 360 },
          { kind: 'flagship', n: 3, at: 0.42, for: 600, cap: true, support: { kind: 'escort', n: 1 } },
        ],
      },
    },
    truce: {
      aim: 'Keep a truce',
      names: ['Quiet Bridge', 'Steady Hand', 'Level Table', 'Long Silence', 'Paper Shield'],
      hard: [0, 2],
      say: [
        [
          'For the first time in years nobody is shooting in {place}.',
          'The two sides are talking at {town}.',
          'A truce holds in {place}, for now.',
        ],
        [
          'Both of them are watching the sky.',
          'One shot would end it.',
          'There are people on both sides who want it to fail.',
        ],
        ['Be seen, and be calm.', 'Watch everything, touch nothing.', 'Show them that somebody is there.'],
        [
          'And be ready when somebody loses patience.',
          'If it comes to it, be in the air first.',
          'The best shift here is one in which nothing happens.',
        ],
      ],
      likes: { patrol: 4, recon: 3, strike: 0.15, antiship: 0.15, sead: 0.6 },
      calls: ['intercept'],
      lifts: ['medevac', 'boats'],
      task: {
        name: 'The day of the signing',
        says: 'An interceptor stands ready on a catapult all day. Somebody will try.',
        calls: [
          { kind: 'alert5', n: 1, at: 0.05, for: 700 },
          { kind: 'intercept', n: 1, at: 0.34, for: 250 },
          { kind: 'intercept', n: 1, at: 0.6, for: 250 },
        ],
      },
    },
    relief: {
      aim: 'Bring help',
      names: ['Warm Hands', 'Clean Water', 'Good Neighbour', 'Dry Blanket', 'Bright Morning'],
      hard: [0, 1],
      say: [
        [
          'An earthquake has levelled {town}.',
          'A storm has gone over {place}, and no road is left.',
          'The dam above {town} broke during the night.',
        ],
        [
          'Forty thousand people are without water.',
          'The hospital stands, but it has no power.',
          'The nearest airport is two days away.',
        ],
        [
          'Fly in what they need, fly out the wounded.',
          'Water first, then doctors, then blankets.',
          'Our helicopters are the bridge.',
        ],
        [
          'There is no enemy here, only time.',
          'Every trip counts.',
          'Some have used the disorder to arm themselves: keep an eye open.',
        ],
      ],
      likes: { patrol: 2, recon: 4, strike: 0.3 },
      calls: ['intercept'],
      lifts: ['airlift', 'medevac', 'airlift'],
      task: {
        name: 'The air bridge',
        says: 'Load after load, without a break. The helicopters need their spots.',
        calls: [
          { kind: 'airlift', n: 1, at: 0.15, for: 300, back: 120 },
          { kind: 'airlift', n: 1, at: 0.28, for: 300, back: 120 },
          { kind: 'medevac', n: 1, at: 0.41, for: 300, back: 120 },
          { kind: 'airlift', n: 1, at: 0.54, for: 300, back: 120 },
        ],
      },
    },
    crew: {
      aim: 'Bring a crew home',
      names: ['Lost Shepherd', 'Candle in the Window', 'Wayfinder', 'Long Night', 'Second Morning'],
      hard: [1, 3],
      say: [
        [
          'A patrol aircraft came down behind {place} with a crew of five.',
          'Two pilots have been hiding near {town} for nine days.',
          'The crew of a downed transport is somewhere in {place}.',
        ],
        [
          'Their radio is heard for a minute every night.',
          'A shepherd is hiding them.',
          'They move at night and sleep by day.',
        ],
        ['{enemy} are looking for them as well.', 'Find them before {enemy} do.', 'Keep {enemy} busy somewhere else.'],
        ['They know that we are coming.', 'Then there will be one short window at dawn.', 'Bring all of them home.'],
      ],
      likes: { recon: 4, escort: 2, strike: 1.3 },
      calls: ['cas', 'intercept'],
      lifts: ['medevac', 'boats'],
      task: {
        name: 'The window at dawn',
        says: 'Recon marks the place. Then the helicopter goes in with its escort.',
        calls: [
          { kind: 'recon', n: 1, at: 0.15, for: 360 },
          { kind: 'rescue', n: 1, at: 0.45, for: 360, cap: true, support: { kind: 'csar', n: 2 } },
        ],
      },
    },
    retreat: {
      aim: 'Cover a retreat',
      names: ['Last Light', 'Slow Step', 'Rearguard', 'Closing Door', 'Far Shore'],
      hard: [1, 3],
      say: [
        [
          'An allied division is falling back to the sea at {town}.',
          'Six thousand soldiers are walking towards {place}.',
          'The front in {place} has broken.',
        ],
        [
          'They carry their wounded with them.',
          'Their last tanks ran out of fuel yesterday.',
          'The ships that are to take them are still two days away.',
        ],
        ['Keep {enemy} off their backs.', 'Hold the road open behind them.', 'Slow {enemy} down at every bridge.'],
        [
          'They will call, and somebody has to come.',
          'They hold only while we are overhead.',
          'The rearguard goes last.',
        ],
      ],
      likes: { strike: 2.5, escort: 2, sead: 1.5 },
      calls: ['cas', 'cas', 'intercept'],
      lifts: ['medevac', 'medevac', 'boats'],
      task: {
        name: 'The rearguard',
        says: 'They call for support again and again. Keep aircraft armed for CAS.',
        calls: [
          { kind: 'cas', n: 2, at: 0.18, for: 400 },
          { kind: 'cas', n: 2, at: 0.36, for: 400 },
          { kind: 'cas', n: 2, at: 0.55, for: 400 },
        ],
      },
    },
  };

  /* what a mission is sent against */
  const TARGETS = {
    strike: [
      'a fuel depot',
      'a rail bridge',
      'an ammunition dump',
      'a command post',
      'an airfield',
      'a truck park',
      'coastal guns',
      'a radio mast',
      'a supply column',
      'a workshop',
      'hangars',
      'a road junction',
    ],
    sead: ['a radar site', 'a missile battery', 'an early warning radar', 'launchers in the hills', 'a command van'],
    antiship: ['a missile corvette', 'a minelayer', 'two patrol ships', 'a supply ship', 'a landing ship', 'a frigate'],
    recon: ['the harbour', 'the coast road', 'an airfield', 'the hills', 'the front line', 'a railway yard'],
    cas: ['a surrounded platoon', 'a convoy under fire', 'a hill post', 'marines at a bridge', 'a pinned-down patrol'],
    patrol: ['the northern sector', 'the southern sector', 'the shipping lane', 'the coast'],
    medevac: ['a sailor with a broken back', 'a burnt engineer', 'two wounded marines', 'an injured pilot'],
    boats: ['four boats', 'six boats', 'three boats'],
    evac: ['a school', 'the hospital roof', 'the stadium', 'the harbour wall'],
    airlift: ['water', 'a field hospital', 'generators', 'blankets', 'doctors'],
    cover: ['the beach'],
    wave: ['the radar line'],
    flagship: ['the flagship'],
    station: ['the convoy', 'the zone'],
  };
  const one = (list, o) => list[Math.floor(chance(o) * list.length)];
  /* → '' or something like "a fuel depot near Olvena" */
  function target(kind, o, op) {
    const T = TARGETS[kind];
    if (!T) return '';
    if (kind === 'station') return op && op.kind === 'nofly' ? T[1] : T[0];
    const what = one(T, o);
    return ['strike', 'sead', 'recon', 'cas', 'evac', 'airlift'].includes(kind)
      ? `${what} near ${one(TOWNS, o)}`
      : what;
  }

  const cap = s => s[0].toUpperCase() + s.slice(1);
  /* an operation of that kind: { kind, name, aim, place, text: [sentences], task } */
  function make(kind, o) {
    const K = KINDS[kind],
      place = one(PLACES, o),
      fill = {
        place,
        town: one(TOWNS, o),
        enemy: one(ENEMY, o),
        strait: one(['the Orlen Strait', 'the Narrows of Vesna', 'the Hadrin Channel'], o),
      };
    /* (a place is not told twice in one breath: the town and the strait are others) */
    return {
      kind,
      name: 'Operation ' + one(K.names, o),
      aim: K.aim,
      place,
      enemy: fill.enemy,
      seed: Math.floor(chance(o) * 1e6),
      text: K.say.map(list => cap(one(list, o).replace(/\{(\w+)\}/g, (_, k) => fill[k]))),
      task: { name: K.task.name, says: K.task.says },
    };
  }
  /* three to choose from, no two of a kind */
  function offer(seed, hard) {
    const o = { rs: ((seed | 0) * 6151 + hard * 97 + 11) | 0 },
      pool = Object.keys(KINDS).filter(k => hard >= KINDS[k].hard[0] && hard <= KINDS[k].hard[1]),
      out = [];
    while (out.length < 3 && pool.length) out.push(make(pool.splice(Math.floor(chance(o) * pool.length), 1)[0], o));
    return out;
  }
  return { KINDS, PLACES, TOWNS, TARGETS, offer, make, target };
})();
