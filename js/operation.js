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
    /* in the north: snow for rain, more nights, ice on the water (`north` of an operation) */
    NORTH = ['the Skerrow Fjords', 'Cape Isvik', 'the Varn Islands'],
    NORTHERN = ['Isvik', 'Skerrow', 'Varnes', 'Holm Bay'],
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
    STRAITS = ['the Orlen Strait', 'the Narrows of Vesna', 'the Hadrin Channel'],
    NARROWS = 'the Varn Narrows',
    ENEMY = [
      'the coastal forces',
      'the northern forces',
      'the separatists',
      'the rebel forces',
      'the occupying forces',
    ];
  /* a kind of operation: `names` it may have; `hard` from … to: where it is offered; `say`: its sentences, one of each
     list is taken ({place}, {town}, {enemy} are filled in); `likes`: how much more often a launch has such a mission;
     `calls`, `lifts`: what the urgent calls and the helicopters' are, in turn; `at`: what its missions are sent against, where
     that is not the usual (`TARGETS`); `task`: the special one */
  const KINDS = {
    landing: {
      aim: 'Support a landing',
      names: ['Windbreaker', 'Open Gate', 'High Water', 'Stone Lantern', 'First Tide'],
      hard: [1, 3],
      say: [
        [
          '{enemy} have captured the port of {town}.',
          'An allied force is on its way to free {place}.',
          '{enemy} control the coast around {place}.',
          'The harbor at {town} is in enemy hands.',
        ],
        [
          'Marines will land on a nearby beach in a few days.',
          'The landing force is sailing with us.',
          'There is only one beach where a landing can succeed.',
        ],
        [
          'Destroy the coastal defenses before the marines go ashore.',
          'Strike the shore batteries and keep enemy aircraft away.',
          'Weaken the defenders, shift by shift.',
        ],
        [
          'On landing day the marines will need air cover.',
          'When the boats go in, keep aircraft over the beach.',
          'Without air cover the landing will be called off.',
        ],
      ],
      likes: { strike: 3, sead: 2, recon: 1.5 },
      calls: ['cas', 'intercept'],
      lifts: ['medevac'],
      task: {
        name: 'Landing day',
        says: 'Four aircraft must be on their way to the beach in time.',
        calls: [{ kind: 'cover', n: 4, at: 0.42, for: 600 }],
      },
    },
    /* (the user, 2026-12-29: a carrier's wing is strike aircraft, and an evacuation and an airlift by its two helicopters looked odd:
       these two took their places) */
    rescuers: {
      aim: 'Protect a rescue team',
      names: ['Safe Harbor', 'Warm Hands', 'Steady Light', 'Good Neighbor', 'Open Door'],
      hard: [0, 2],
      say: [
        [
          'An earthquake has destroyed {town}. Rescue teams are digging in the ruins.',
          'A dam has burst above {town}. Rescue teams are searching for survivors.',
          'A hurricane has hit {place}. Rescue teams are already on the ground.',
        ],
        [
          'There has been a war in the region for years.',
          '{enemy} control the roads in the area.',
          'Armed groups are robbing the aid trucks.',
        ],
        [
          'Keep fighters over the rescue camp.',
          'Keep {enemy} away from the rescue camp.',
          'Watch the roads and stop every attack on the camp.',
        ],
        [
          'If the camp is not safe, the teams will have to leave.',
          'When they call for help, answer fast.',
          'Every quiet day saves lives.',
        ],
      ],
      likes: { patrol: 3, recon: 2, escort: 1.5, strike: 0.8 },
      calls: ['cas', 'cas', 'intercept'],
      lifts: ['medevac', 'airlift', 'boats'],
      at: {
        station: ['the rescue camp'],
        cas: ['a rescue team under fire', 'an aid convoy under fire', 'guards at the camp', 'a surrounded village'],
      },
      task: {
        name: 'Over the camp',
        says: 'Keep two fighters over the camp, and send two aircraft when it calls for help.',
        calls: [
          { kind: 'station', n: 2, at: 0.18, for: 330 },
          { kind: 'cas', n: 2, at: 0.35, for: 400 },
          { kind: 'station', n: 2, at: 0.52, for: 330 },
        ],
      },
    },
    convoy: {
      aim: 'Protect a convoy',
      names: ['Long Rope', 'Slow Bell', 'Lamplighter', 'Bread and Salt', 'Quiet Wake'],
      hard: [0, 3],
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
          '{enemy} will attack with fast boats and aircraft.',
          '{enemy} have threatened to sink every ship.',
          'Expect fast boats and air attacks.',
        ],
        [
          'Escort it all the way to port.',
          'Every ship that gets through counts.',
          'Stay with the convoy until it is safe in port.',
        ],
      ],
      likes: { patrol: 2.5, antiship: 2.5, escort: 1.5 },
      calls: ['intercept', 'cas'],
      lifts: ['boats', 'boats', 'medevac'],
      task: {
        name: 'Through the strait',
        says: 'Keep two fighters over the convoy in the strait, and a helicopter ready.',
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
          'Civilians near {place} are being bombed from the air.',
          'A no-fly zone has been declared over {place}.',
          '{enemy} have been bombing towns around {place}.',
        ],
        [
          '{enemy} refuse to stop flying.',
          'We expect {enemy} to test us.',
          '{enemy} still send aircraft there every night.',
        ],
        [
          'Keep fighters in the air around the clock.',
          'Intercept every aircraft that enters the zone.',
          'Turn back anyone who comes close.',
        ],
        [
          'The zone only works while we are there.',
          'If one bomber gets through, people die.',
          'People on the ground are counting on us.',
        ],
      ],
      likes: { patrol: 3.5, escort: 1.5, sead: 1.2 },
      calls: ['intercept', 'intercept', 'cas'],
      lifts: ['medevac', 'boats'],
      at: { station: ['the zone'] },
      task: {
        name: 'Unbroken patrol',
        says: 'Each pair of fighters stays until the next pair is on its way.',
        calls: [
          { kind: 'station', n: 2, at: 0.18, for: 330 },
          { kind: 'station', n: 2, at: 0.36, for: 330 },
          { kind: 'station', n: 2, at: 0.54, for: 330 },
        ],
      },
    },
    blind: {
      aim: 'Break the air defenses',
      names: ['Broken Lantern', 'Night Garden', 'Deaf Ear', 'Cut Wire', 'Blackout'],
      hard: [2, 3],
      say: [
        [
          'Radars and missile batteries guard {place}.',
          '{enemy} have the strongest air defenses in the region.',
          'Three transports have been shot down near {place} this month.',
        ],
        [
          'No aircraft can get through while the defenses are active.',
          'The ground offensive cannot start until the defenses are gone.',
          'Every other operation is waiting for this one.',
        ],
        [
          'Find the radars and destroy them one by one.',
          'Force the radars to switch on, then hit them.',
          'Start with the early warning radars.',
        ],
        [
          'One massed strike at night will finish the job.',
          'Then a large night strike will destroy what is left.',
          'It ends with one large strike at night.',
        ],
      ],
      likes: { sead: 4, recon: 2, strike: 1.5 },
      calls: ['intercept', 'cas'],
      lifts: ['boats', 'medevac'],
      task: {
        name: 'Night strike',
        says: 'One massed strike, with an EA-18G going in first.',
        calls: [{ kind: 'wave', n: 4, at: 0.42, for: 660, sam: true, support: { kind: 'sead', n: 1 } }],
        night: true,
      },
    },
    fleet: {
      aim: 'Stop a fleet',
      names: ['Iron Tide', 'Deep Anchor', 'Gray Line', 'Cold Harbor', 'Breakwater'],
      hard: [2, 3],
      say: [
        [
          'An enemy fleet of fourteen warships has left port.',
          'An enemy fleet left port during the night.',
          'An enemy fleet is heading for {place}.',
        ],
        [
          'It will arrive within a week.',
          'We are the only force that can stop it.',
          'The garrison ashore cannot hold it off alone.',
        ],
        ['Find the fleet and wear it down.', 'Sink its escorts first.', 'Track it and strike at every opportunity.'],
        [
          'The flagship is the main target.',
          'Without its flagship the fleet will retreat.',
          'Sink the flagship and the rest will turn back.',
        ],
      ],
      likes: { antiship: 4, recon: 2, escort: 1.5 },
      calls: ['intercept', 'intercept', 'cas'],
      lifts: ['boats', 'boats', 'medevac'],
      task: {
        name: 'The flagship',
        says: 'Recon finds the flagship, then three aircraft and an escort attack together.',
        calls: [
          { kind: 'recon', n: 1, at: 0.15, for: 360 },
          { kind: 'flagship', n: 3, at: 0.42, for: 600, cap: true, support: { kind: 'escort', n: 1 } },
        ],
      },
    },
    truce: {
      aim: 'Protect a truce',
      names: ['Quiet Bridge', 'Steady Hand', 'Level Table', 'Long Silence', 'Paper Shield'],
      hard: [0, 2],
      say: [
        [
          'A ceasefire holds around {place}, for now.',
          'Both sides have agreed to peace talks in {town}.',
          'For the first time in years, the guns around {place} are silent.',
        ],
        [
          'Both sides are watching the sky.',
          'A single shot could start the war again.',
          'Some on both sides want peace to fail.',
        ],
        [
          'Patrol the area, but do not provoke anyone.',
          'Make our presence known, but hold your fire.',
          'Watch both sides and report what you see.',
        ],
        [
          'Be ready to intercept at any moment.',
          'If someone attacks, be in the air first.',
          'Keep an interceptor ready at all times.',
        ],
      ],
      likes: { patrol: 4, recon: 3, strike: 0.15, antiship: 0.15, sead: 0.6 },
      calls: ['intercept'],
      lifts: ['medevac', 'boats'],
      task: {
        name: 'Signing day',
        says: 'Keep interceptors ready. Someone will try to stop the signing.',
        calls: [
          { kind: 'alert5', n: 1, at: 0.05, for: 700 },
          { kind: 'intercept', n: 1, at: 0.34, for: 250 },
          { kind: 'intercept', n: 1, at: 0.6, for: 250 },
        ],
      },
    },
    pirates: {
      aim: 'Stop the pirates',
      names: ['Safe Passage', 'Long Net', 'Clean Sweep', 'Fair Wind', 'Morning Watch'],
      hard: [0, 2],
      say: [
        [
          'Pirates have captured four ships near {place}.',
          'Pirates are attacking ships in {strait}.',
          'Pirates control the coast near {town}.',
        ],
        [
          'They are holding the crews for ransom.',
          'Merchant ships no longer dare to sail there.',
          'They have fast boats, missiles and hideouts along the coast.',
        ],
        [
          'Find their hideouts and destroy their boats.',
          'Hit their boats and fuel depots, shift by shift.',
          'Patrol the shipping lanes and sink every boat that attacks.',
        ],
        [
          'A strike on their main base will finish the job.',
          'Once we find their main base, we destroy it.',
          'It ends with a strike on their main base.',
        ],
      ],
      likes: { antiship: 3, recon: 2, patrol: 1.5, strike: 1.3, sead: 0.3 },
      calls: ['cas'],
      lifts: ['boats', 'boats', 'medevac'],
      at: {
        cas: ['a tanker under attack', 'a freighter under attack', 'a boarding team under fire'],
        antiship: ['two missile boats', 'four fast boats', 'a supply boat', 'a mother ship', 'an armed trawler'],
        strike: ['a boatyard', 'a fuel depot', 'an ammunition dump', 'a radio mast', 'a pier', 'a warehouse'],
        recon: ['the harbor', 'the coast road', 'a hidden bay', 'the islands', 'a fishing village'],
        wave: ['the pirate base'],
      },
      task: {
        name: 'The pirate base',
        says: 'Answer a call for help, then strike the pirate base with three aircraft.',
        calls: [
          { kind: 'cas', n: 2, at: 0.17, for: 400 },
          { kind: 'wave', n: 3, at: 0.42, for: 660 },
        ],
      },
    },
    crew: {
      aim: 'Bring a crew home',
      names: ['Lost Shepherd', 'Candle in the Window', 'Wayfinder', 'Long Night', 'Second Morning'],
      hard: [1, 3],
      say: [
        [
          'A patrol aircraft with a crew of five has gone down near {place}.',
          'Two pilots have been hiding near {town} for nine days.',
          'A transport was shot down near {place}. Its crew is alive.',
        ],
        [
          'They send a short radio signal every night.',
          'A local family is hiding them.',
          'They move by night and hide by day.',
        ],
        ['{enemy} are looking for them too.', 'Find them before {enemy} do.', 'Keep {enemy} busy elsewhere.'],
        ['The crew knows we are coming.', 'A helicopter will pick them up at dawn.', 'Bring them all home.'],
      ],
      likes: { recon: 4, escort: 2, strike: 1.3 },
      calls: ['cas', 'intercept'],
      lifts: ['medevac', 'boats'],
      task: {
        name: 'Pickup at dawn',
        says: 'Recon finds the crew, then the helicopter goes in with its escort.',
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
          'An allied division is falling back to the coast near {town}.',
          'Six thousand allied soldiers are retreating toward {place}.',
          'The front near {place} has collapsed, and allied troops are retreating.',
        ],
        [
          'They are carrying their wounded.',
          'They are almost out of fuel and ammunition.',
          'The ships that will pick them up are two days away.',
        ],
        [
          'Keep {enemy} off their backs.',
          'Hold the road open behind them.',
          'Slow {enemy} down by hitting bridges and supply columns.',
        ],
        [
          'When they call for support, answer fast.',
          'They can only hold with air support.',
          'Stay until the rearguard is out.',
        ],
      ],
      likes: { strike: 2.5, escort: 2, sead: 1.5 },
      calls: ['cas', 'cas', 'intercept'],
      lifts: ['medevac', 'evac', 'boats'],
      task: {
        name: 'The rearguard',
        says: 'Calls for support keep coming. Keep aircraft armed for CAS.',
        calls: [
          { kind: 'cas', n: 2, at: 0.18, for: 400 },
          { kind: 'cas', n: 2, at: 0.36, for: 400 },
          { kind: 'cas', n: 2, at: 0.55, for: 400 },
        ],
      },
    },
  };

  /* The ship in use may have other words, and other operations (`words` in js/ship-*.js): `ops[kind]` — what is said otherwise in it, or
     a kind of its own, or null: there is none here; `targets[kind]` */
  const words = () => DECK.era.words || {};
  const of = kind => {
    const own = (words().ops || {})[kind];
    return own === undefined ? KINDS[kind] : own && { ...KINDS[kind], ...own };
  };
  const kinds = () => [...new Set([...Object.keys(KINDS), ...Object.keys(words().ops || {})])].filter(of);

  /* what a mission is sent against */
  const TARGETS = {
    strike: [
      'a fuel depot',
      'a rail bridge',
      'an ammunition dump',
      'a command post',
      'an airfield',
      'a vehicle depot',
      'coastal guns',
      'a radio mast',
      'a supply column',
      'a repair depot',
      'hangars',
      'a road junction',
    ],
    sead: ['a radar site', 'a missile battery', 'an early warning radar', 'launchers in the hills', 'a command van'],
    antiship: ['a missile corvette', 'a minelayer', 'two patrol ships', 'a supply ship', 'a landing ship', 'a frigate'],
    recon: ['the harbor', 'the coast road', 'an airfield', 'the hills', 'the front line', 'a rail yard'],
    cas: [
      'a surrounded platoon',
      'a convoy under fire',
      'a hilltop outpost',
      'marines at a bridge',
      'a pinned-down patrol',
    ],
    patrol: ['the northern sector', 'the southern sector', 'the shipping lane', 'the coast'],
    medevac: ['a sailor with a broken back', 'a burned engineer', 'two wounded marines', 'an injured pilot'],
    boats: ['four boats', 'six boats', 'three boats'],
    sub: ['a submarine'],
    evac: ['a field hospital', 'a cut-off platoon', 'a damaged convoy'],
    airlift: ['doctors', 'medicine', 'generators', 'search dogs'],
    cover: ['the beach'],
    wave: ['the radar line'],
    flagship: ['the flagship'],
    station: ['the convoy'],
  };
  const one = (list, o) => list[Math.floor(chance(o) * list.length)];
  /* → '' or something like "a fuel depot near Olvena" */
  function target(kind, o, op) {
    /* (an operation may have its own: `at`) */
    const own = op && of(op.kind) && of(op.kind).at,
      T = (own && own[kind]) || (words().targets || {})[kind] || TARGETS[kind];
    if (!T) return '';
    const what = one(T, o);
    return ['strike', 'sead', 'recon', 'cas', 'evac', 'airlift'].includes(kind)
      ? `${what} near ${one(TOWNS, o)}`
      : what;
  }

  const cap = s => s[0].toUpperCase() + s.slice(1);
  /* an operation of that kind: { kind, name, aim, place, text: [sentences], task } */
  function make(kind, o) {
    /* (one in five is there; from a stream of its own, so that the others stay what they were) */
    const cold = { rs: (o.rs * 31 + 907) | 0 },
      north = chance(cold) < 0.2,
      K = of(kind),
      usual = one(PLACES, o),
      town = one(TOWNS, o),
      place = north ? one(NORTH, cold) : usual,
      fill = {
        place,
        town: north ? one(NORTHERN, cold) : town,
        enemy: one(ENEMY, o),
        strait: one(STRAITS, o),
      };
    /* (a place is not told twice in one breath: the town and the strait are others) */
    if (north) fill.strait = NARROWS;
    return {
      kind,
      north,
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
      pool = kinds().filter(k => hard >= of(k).hard[0] && hard <= of(k).hard[1]),
      out = [];
    while (out.length < 3 && pool.length) out.push(make(pool.splice(Math.floor(chance(o) * pool.length), 1)[0], o));
    return out;
  }
  /* one that is no longer among them, of a deployment that is under way: another in its place, always the same for it */
  const GONE = { evacuation: 'rescuers', relief: 'pirates' };
  const mend = op => (of(op.kind) ? op : make(GONE[op.kind] || 'convoy', { rs: op.seed | 0 }));
  /* the place its text speaks of, for the map under it: the first that is named there (a town or a strait may be told of alone) */
  const NAMES = [...PLACES, ...NORTH, ...STRAITS, NARROWS, ...TOWNS, ...NORTHERN].sort((a, b) => b.length - a.length);
  function where(op) {
    const text = op.text.join(' ').toLowerCase();
    let best = op.place,
      at = Infinity;
    for (const name of NAMES) {
      const i = text.search(new RegExp(`\\b${name.toLowerCase()}\\b`));
      /* (the longer name first: Vesna is in the Vesna Archipelago too) */
      if (i >= 0 && i < at) [best, at] = [name, i];
    }
    return best;
  }
  return { KINDS, of, kinds, NORTH, PLACES, TOWNS, TARGETS, offer, make, mend, target, where };
})();
