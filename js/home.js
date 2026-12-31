'use strict';
/* The player's own ship between two deployments (stage 9.5). Pure. The player may have one of each kind there is (js/deck.js, `era`), each
   with its own port, wing, money and deployment; what has been achieved is common to them (`join`). Plain data H = { v, era, name, number, funds, hull, up, escorts, wing: [{ type,
   modex, shifts, sorties }], xp, skill, help, log: [{ op, kind, hard, state, cause, points, max, shifts, of }] }.
   `create(era)` a new one; `take(H, C)` what a deployment that is over (or was given up) has left of her: who was lost stays
   lost, what the crews have learned stays learned; → what there is to say of it. */
const HOME = (() => {
  /* what a ship's own file says of its port: whom the command lends, how many find room, what is sold there */
  const yard = H => DECK.ship(H.era).port;
  /* what can be improved: three steps each (the hangar two) */
  const UP = {
      guns: { name: 'Defense', says: 'Stops 7% more missiles', most: 3 },
      dam: { name: 'Damage control', says: 'Shorter fires, lighter hits', most: 3 },
      radar: { name: 'Radar', says: 'Boats and aircraft seen 25 s earlier', most: 3 },
      cats: { name: 'Catapults', says: 'Breakdowns are 25% shorter', most: 3 },
      lift: { name: 'Elevators', says: 'Rides are 15% shorter', most: 3 },
      hangar: { name: 'Hangar', says: 'Two more bays, two more aircraft', most: 2 },
    },
    STEP = [80, 140, 220],
    /* escorts: how many there may be, what the first bought one costs, and how much dearer each next one is */
    ESCORTS = { most: 8, first: 120, more: 0.3 },
    /* a percent of her condition */
    PERCENT = 1.2;
  /* ---- how she and her aircraft look (stage 9.5.3): nothing of it is sold, some of it is opened by deeds ---- */
  const DEEDS = {
      win: { name: 'Win a deployment', ok: H => H.log.some(l => l.state === 'won') },
      /* (the ships before this one count; one that has just sunk is among them already) */
      three: { name: 'Win three deployments', of: 3, far: H => victories(H) },
      /* (nobody is shot down on Easy, and there it was won by doing next to nothing) */
      clean: {
        name: 'Win on Normal or higher, no aircraft lost',
        ok: H => H.log.some(l => l.state === 'won' && l.hard > 0 && l.lost === 0),
      },
      whole: {
        name: 'Win on Normal or higher, no hit on the ship',
        ok: H => H.log.some(l => l.state === 'won' && l.hard > 0 && l.hits === 0),
      },
      hard: { name: 'Win on Hard', ok: H => H.log.some(l => l.state === 'won' && l.hard > 1) },
      hardest: { name: 'Win on Hardest', ok: H => H.log.some(l => l.state === 'won' && l.hard > 2) },
      veteran: { name: 'Fly an aircraft to five stars', ok: H => H.wing.some(w => CAMPAIGN.stars(w.sorties) > 4) },
      aces: { name: 'Complete 25 intercepts', of: 25, far: H => H.tally.intercept },
      smooth: { name: 'Land 50 in a row, no wave-off', of: 50, far: H => H.tally.best },
      trio: {
        name: 'Fly three aircraft to five stars',
        of: 3,
        far: H => H.wing.filter(w => CAMPAIGN.stars(w.sorties) > 4).length,
      },
      old: { name: 'Fly one aircraft 100 times', of: 100, far: H => Math.max(0, ...H.wing.map(w => w.sorties)) },
      proud: {
        name: 'Win on Hard, no aircraft lost',
        ok: H => H.log.some(l => l.state === 'won' && l.hard > 1 && l.lost === 0),
      },
      perma: {
        name: 'Win on Normal or higher with permadeath',
        ok: H => H.log.some(l => l.state === 'won' && l.hard > 0 && l.perma),
      },
      five: { name: 'Win five deployments', of: 5, far: H => victories(H) },
      beach: {
        name: 'Win a beach landing deployment',
        ok: H => H.log.some(l => l.state === 'won' && l.kind === 'landing'),
      },
      full: { name: 'Score every point in a shift', ok: H => H.tally.full > 0 },
      nights: { name: 'Fly 50 sorties at night', of: 50, far: H => H.tally.night },
      weasel: { name: 'Win 10 SEAD or jamming missions', of: 10, far: H => H.tally.sead },
      shield: { name: 'Stop an attack without a hit', ok: H => H.tally.saved > 0 },
      built: {
        name: 'Buy every ship upgrade',
        of: Object.values(UP).reduce((n, u) => n + u.most, 0),
        far: H => Object.keys(UP).reduce((n, k) => n + (H.up[k] || 0), 0),
      },
      /* (told by the page: js/main.js, `taught`) */
      school: { name: 'Complete all lessons', of: 6, far: H => H.lessons || 0 },
      week: { name: 'Finish seven daily shifts', of: 7, far: H => (H.daily ? H.daily.done : 0) },
      beat: { name: 'Beat the computer on a daily shift', ok: H => !!H.daily && H.daily.beat > 0 },
      surge: { name: 'Launch 50 aircraft in a Surge', of: 50, far: H => H.surge || 0 },
      /* (the last of them: it asks for all the others) */
      all: {
        name: 'Unlock every other achievement',
        of: 24,
        far: H => Object.keys(DEEDS).filter(k => k !== 'all' && H.deeds[k]).length,
      },
    },
    /* colors: of an aircraft's whole paint, of its fins and their stripes, of the ship. `hex` null: as it was made;
       `deed`: what opens it */
    COLORS = {
      paint: {
        gray: { name: 'Standard gray', hex: null },
        light: { name: 'Light gray', hex: 0x98a1a6 },
        dark: { name: 'Dark gray', hex: 0x454c52 },
        sand: { name: 'Sand', hex: 0x9c8a68, deed: 'win' },
        olive: { name: 'Olive', hex: 0x59603f, deed: 'three' },
        navy: { name: 'Navy blue', hex: 0x2c3f5e, deed: 'clean' },
        white: { name: 'White', hex: 0xc4c9cb, deed: 'hard' },
        black: { name: 'Black', hex: 0x202327, deed: 'hardest' },
        crimson: { name: 'Crimson', hex: 0x6e2226, deed: 'veteran' },
        bronze: { name: 'Bronze', hex: 0x8c6c33, deed: 'perma' },
        brown: { name: 'Earth brown', hex: 0x5f4a35, deed: 'win' },
        sky: { name: 'Sky blue', hex: 0x7f9fb6, deed: 'whole' },
      },
      /* camouflage: where the second color lies (js/camo.js); `only`: the color it has, whatever is chosen */
      camo: {
        none: { name: 'Plain' },
        two: { name: 'Two-tone' },
        soft: { name: 'Soft' },
        splinter: { name: 'Splinter', deed: 'win' },
        waves: { name: 'Waves', deed: 'whole' },
        digital: { name: 'Digital', deed: 'hard' },
        tiger: { name: 'Tiger', deed: 'veteran' },
        winter: { name: 'Winter', only: 0xc9ced1, deed: 'three' },
        dazzle: { name: 'Dazzle', deed: 'hardest' },
      },
      /* special liveries (js/special.js): worn by one aircraft of a squadron, or by all; `wing`: nothing for a helicopter */
      special: {
        none: { name: 'None' },
        lone: { name: 'Lone Wing', deed: 'perma', says: 'Gray, with one red wing', wing: true },
        blue: { name: 'Blue Wings', deed: 'veteran', says: 'Gray, with blue wings', wing: true },
        ribbon: { name: 'Ribbon', deed: 'aces', says: 'Light gray, with a blue ribbon' },
        yellow: { name: 'Yellow Tips', deed: 'trio', says: 'Camouflage, with a yellow nose and tips' },
        ghost: { name: 'Night Ghost', deed: 'hardest', says: 'Black, lined with red' },
        claws: { name: 'Three Claws', deed: 'proud', says: 'Dark gray, three strokes on each fin' },
        king: { name: 'Old King', deed: 'old', says: 'Dark, with orange tips' },
        airshow: { name: 'Airshow', deed: 'smooth', says: 'Deep blue and yellow' },
        stars: { name: 'Star Show', deed: 'three', says: 'White, with red and blue wedges' },
        free: { name: 'Independence', deed: 'win', says: 'Red, white and blue, with stars' },
        red: { name: 'Red Show', deed: 'full', says: 'Red, with a white arrow' },
        black: { name: 'Black Jet', deed: 'nights', says: 'Black, with a white line' },
        skull: { name: 'Black Tail', deed: 'weasel', says: 'Gray, black fins edged in yellow' },
        pacific: { name: 'Pacific', deed: 'shield', says: 'Sea blue over white, as in 1944' },
        bands: { name: 'Stripes', deed: 'beach', says: 'Gray, with black and white bands' },
        gull: { name: 'Gull Gray', deed: 'five', says: 'Gray over white with a bright fin, as in the 1960s' },
        test: { name: 'Test Flight', deed: 'built', says: 'White and orange, a prototype' },
        gold: { name: 'Gold', deed: 'all', says: 'Dark, lined with gold' },
      },
      /* … and the ship's */
      pattern: {
        none: { name: 'Plain' },
        two: { name: 'Two-tone' },
        dazzle: { name: 'Dazzle', deed: 'win' },
      },
      tail: {
        none: { name: 'As the aircraft', hex: null },
        navy: { name: 'Navy blue', hex: 0x1c2b47 },
        red: { name: 'Red', hex: 0x8e2320 },
        green: { name: 'Green', hex: 0x1f4a33 },
        black: { name: 'Black', hex: 0x17191c },
        yellow: { name: 'Yellow', hex: 0xc79518, deed: 'win' },
        orange: { name: 'Orange', hex: 0xb4541a, deed: 'three' },
        violet: { name: 'Violet', hex: 0x46306b, deed: 'clean' },
        white: { name: 'White', hex: 0xcfd4d6, deed: 'whole' },
        teal: { name: 'Teal', hex: 0x1d5f66, deed: 'veteran' },
        copper: { name: 'Copper', hex: 0x86503a, deed: 'week' },
        mint: { name: 'Mint', hex: 0x86b8a2, deed: 'beat' },
      },
      ship: {
        gray: { name: 'Standard gray', hex: null },
        light: { name: 'Light gray', hex: 0x9aa4aa },
        dark: { name: 'Dark gray', hex: 0x535c64 },
        blue: { name: 'Sea blue', hex: 0x3e566b, deed: 'win' },
        sand: { name: 'Sand', hex: 0x9a8a6c, deed: 'three' },
        white: { name: 'White', hex: 0xc9ced0, deed: 'whole' },
        black: { name: 'Black', hex: 0x24282c, deed: 'hardest' },
        rust: { name: 'Rust red', hex: 0x6b3a30, deed: 'perma' },
        green: { name: 'Deep green', hex: 0x3f5247, deed: 'surge' },
      },
      lines: {
        yellow: { name: 'Yellow', hex: null },
        white: { name: 'White', hex: 0xc9c7bd },
        orange: { name: 'Orange', hex: 0xc65a14, deed: 'win' },
        green: { name: 'Green', hex: 0x3f8a4a, deed: 'clean' },
        blue: { name: 'Blue', hex: 0x3a76ad, deed: 'hard' },
        violet: { name: 'Violet', hex: 0x7d5fa6, deed: 'beat' },
      },
    };
  /* a squadron's emblem, the picture on its crest (js/crests.js): opened by its own missions that went well — `need` of
     them for the two F/A-18s, fewer for those who are fewer (`share` of a squadron) */
  const EMBLEMS = {
    none: { name: 'No emblem', need: 0 },
    falcon: { name: 'Falcon', need: 0 },
    shark: { name: 'Shark', need: 0 },
    serpent: { name: 'Serpent', need: 0 },
    anchor: { name: 'Anchor', need: 0 },
    wolf: { name: 'Wolf', need: 8 },
    bull: { name: 'Bull', need: 15 },
    owl: { name: 'Owl', need: 25 },
    cobra: { name: 'Cobra', need: 35 },
    scorpion: { name: 'Scorpion', need: 50 },
    tiger: { name: 'Tiger', need: 65 },
    knight: { name: 'Knight', need: 80 },
    kraken: { name: 'Kraken', need: 100 },
    reaper: { name: 'Reaper', need: 120 },
    skull: { name: 'Skull', need: 145 },
    phoenix: { name: 'Phoenix', need: 170 },
    ace: { name: 'Ace of spades', need: 200 },
    /* (this one by an achievement) */
    boss: { name: 'Deck boss', need: 0, deed: 'school' },
  };
  /* the squadron of a type, as its ship's file has it: { name, most: how long that may be, emblem: the first one, share } */
  const squad = type => DECK.ship(DECK.list.find(id => type in DECK.ship(id).port.squadrons)).port.squadrons[type];
  const need = (type, id) => Math.ceil(EMBLEMS[id].need * squad(type).share);
  /* the two letters on every fin: the ship's, as a real air wing's are — the player's own, or out of her name */
  const code = H => {
    if (H.code) return H.code;
    const t = H.name.replace(/[^A-Z]/g, '');
    return ((t[0] || 'X') + (t.slice(1).match(/[^AEIOUY]/) || [t[1] || 'X'])[0]).slice(0, 2);
  };
  function recode(H, text) {
    const t = String(text)
      .toUpperCase()
      .replace(/[^A-Z]/g, '')
      .slice(0, 2);
    /* (nothing: out of her name again) */
    H.code = t.length === 2 ? t : '';
    return true;
  }
  /* the squadrons that are painted: those of the types there are aboard such a ship */
  const squads = era => Object.keys(DECK.ship(era).port.squadrons);
  const looks = era => {
    const sq = {};
    for (const t of squads(era))
      sq[t] = {
        name: squad(t).name,
        paint: 'gray',
        camo: 'none',
        second: 'dark',
        tail: 'none',
        stripe: 'yellow',
        emblem: squad(t).emblem,
        special: 'none',
        all: false,
        lead: 0,
      };
    return { hull: 'gray', island: 'gray', pattern: 'none', shade: 'dark', lines: 'yellow', sq };
  };
  /* which list a part takes its colors from */
  /* an achievement: done, or how far it is (`far` of `of`) */
  const done = (H, k) => (DEEDS[k].ok ? DEEDS[k].ok(H) : DEEDS[k].far(H) >= DEEDS[k].of);
  const LIST = {
    special: 'special',
    paint: 'paint',
    camo: 'camo',
    second: 'paint',
    tail: 'tail',
    stripe: 'tail',
    hull: 'ship',
    island: 'ship',
    pattern: 'pattern',
    shade: 'ship',
    lines: 'lines',
  };
  const colors = part => (part === 'emblem' ? EMBLEMS : COLORS[LIST[part]]);
  const open = (H, part, id, type) => {
    if (part === 'emblem') {
      const e = EMBLEMS[id];
      return !!e && !!type && (e.deed ? !!H.deeds[e.deed] : (H.merits[type] || 0) >= need(type, id));
    }
    const c = colors(part)[id];
    if (c && c.wing && type && TYPES[type].heli) return false;
    return !!c && (!c.deed || !!H.deeds[c.deed]);
  };
  /* what has been done opens what it opens: → the names of the new ones */
  function deeds(H) {
    const out = [];
    for (const k in DEEDS)
      if (!H.deeds[k] && done(H, k)) {
        H.deeds[k] = true;
        out.push(DEEDS[k].name);
      }
    return out;
  }
  /* what an achievement opens: [what kind of thing, its names], for the page of them */
  const OPENS = {
    special: 'Special livery',
    emblem: 'Emblem',
    paint: 'Paint',
    camo: 'Pattern',
    tail: 'Tail color',
    ship: 'Ship color',
    pattern: 'Ship pattern',
    lines: 'Deck lines',
  };
  const opens = k =>
    Object.keys(OPENS)
      .map(p => [
        OPENS[p],
        Object.values(p === 'emblem' ? EMBLEMS : COLORS[p])
          .filter(c => c.deed === k)
          .map(c => c.name),
      ])
      .filter(q => q[1].length);
  /* paint a part: `type` — a squadron's aircraft, '' — the ship */
  function dye(H, type, part, id) {
    if (!open(H, part, id, type)) return false;
    const L = type ? H.look.sq[type] : H.look;
    if (!L || L[part] === undefined) return false;
    L[part] = id;
    return true;
  }
  /* the special livery: on all of the squadron, or on its lead alone; who leads: a side number, 0: whoever has flown most */
  function wearAll(H, type, all) {
    if (!H.look.sq[type]) return false;
    H.look.sq[type].all = !!all;
    return true;
  }
  function setLead(H, type, modex) {
    if (!H.look.sq[type] || (modex && !H.wing.some(w => w.type === type && w.modex === modex))) return false;
    H.look.sq[type].lead = modex || 0;
    return true;
  }
  /* → { [type]: the side number of its lead }, out of the aircraft there are now */
  function leads(H, wing) {
    const out = {};
    for (const t in H.look.sq) {
      const all = wing.filter(w => w.type === t && !w.lost).sort((a, b) => b.sorties - a.sorties || a.modex - b.modex),
        w = all.find(w => w.modex === H.look.sq[t].lead) || all[0];
      if (w) out[t] = w.modex;
    }
    return out;
  }
  /* only what can be written on them: capitals, figures, a dash, a point */
  const clean = (text, most) =>
    String(text)
      .toUpperCase()
      .replace(/[^A-Z0-9 .-]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, most)
      .trim();
  /* a ship's name or number as it can be written, or what it was */
  const fit = (what, text, was) =>
    (what === 'name' ? clean(text, 10) : Number(String(text).replace(/\D/g, '').slice(0, 2))) || was;
  function rename(H, type, text) {
    const t = clean(text, type ? squad(type).most : 10);
    if (!t) return false;
    if (type) H.look.sq[type].name = t;
    else H.name = t;
    return true;
  }
  function renumber(H, text) {
    const n = fit('number', text, 0);
    if (!(n > 0)) return false;
    H.number = n;
    return true;
  }

  const blank = () => ({ fuel: 0, arm: 0, fix: 0, tug: 0, cat: 0, land: 0 });
  function create(era) {
    const E = DECK.ship(era);
    return {
      v: 1,
      era: E.id,
      /* permadeath: chosen when the ship is made, or turned on in port, for good; `sunk`: it is gone, another has to be made; `fleet`: the ships
         before this one, of every kind, the last first: [{ name, number, era, perma, end: 'sunk' | 'retired', op, tours, won, shifts }] */
      perma: false,
      sunk: false,
      fleet: [],
      name: E.port.names[0],
      number: E.called.number,
      funds: 150,
      up: {},
      escorts: 2,
      hull: 100,
      wing: CAMPAIGN.wing(E.id).map(w => ({ type: w.type, modex: w.modex, shifts: 0, sorties: 0 })),
      xp: 2,
      skill: blank(),
      help: {},
      log: [],
      deeds: {},
      merits: {},
      tally: { ...CAMPAIGN.TALLY },
      code: '',
      look: looks(E.id),
    };
  }
  /* permadeath for a ship there is: on, and never off again */
  const harden = H => !H.perma && !H.sunk && (H.perma = true);
  const wins = H => H.log.filter(l => l.state === 'won').length;
  /* … with all the ships there were (one that has just sunk is among them already), and with the player's others */
  const own = H => (H.sunk ? 0 : wins(H)),
    victories = H => H.fleet.reduce((n, f) => n + f.won, own(H) + (H.others || 0));
  /* What the player has achieved is common to all the ships: each file has it as it was when that ship was last kept, and none of it is
     ever taken back — so whatever is further on in any of them is how it is now. `others`: the player's other ships */
  function join(H, others) {
    for (const O of others || []) {
      Object.assign(H.deeds, O.deeds);
      for (const k in CAMPAIGN.TALLY) if (k !== 'row') H.tally[k] = Math.max(H.tally[k], (O.tally && O.tally[k]) || 0);
      if (O.fleet && O.fleet.length > H.fleet.length) H.fleet = O.fleet.map(f => ({ ...f }));
      if (O.lessons > (H.lessons || 0)) H.lessons = O.lessons;
      if (O.surge > (H.surge || 0)) H.surge = O.surge;
      if (O.daily && O.daily.done > (H.daily ? H.daily.done : -1)) H.daily = { ...O.daily };
    }
    H.others = (others || []).reduce((n, O) => n + own(O), 0);
    return H;
  }
  /* what the next ship of a kind might be called: a name none has had. H: the one it takes the place of, or null */
  function after(H, era, others) {
    const E = DECK.ship(era || (H && H.era)),
      all = [H, ...(others || [])].filter(Boolean),
      had = all.concat(...all.map(o => o.fleet || [])).map(f => f.name),
      names = E.port.names;
    return {
      era: E.id,
      name: names.find(n => !had.includes(n)) || names[had.length % names.length],
      number: H ? (H.number % 99) + 1 : E.called.number,
    };
  }
  /* what there is to say of all the ships there were, of one kind (`era`) or of any: { tours, won, lost, row }; `ships`: those there are */
  function career(ships, era) {
    const mine = o => !era || (o.era || 'now') === era,
      gone = ships.reduce((all, H) => (H.fleet.length > all.length ? H.fleet : all), []).filter(mine),
      here = ships.filter(H => mine(H) && !H.sunk);
    return {
      tours: gone.reduce((n, f) => n + f.tours, 0) + here.reduce((n, H) => n + H.log.length, 0),
      won: gone.reduce((n, f) => n + f.won, 0) + here.reduce((n, H) => n + wins(H), 0),
      lost: gone.filter(f => f.end === 'sunk').length,
      row: Math.max(0, ...ships.map(H => (H.tally && H.tally.best) || 0)),
    };
  }
  const record = (H, end) => ({
    name: H.name,
    number: H.number,
    era: H.era || 'now',
    perma: H.perma,
    end,
    op: H.log.length ? H.log[0].op : '',
    tours: H.log.length,
    won: wins(H),
    shifts: H.log.reduce((n, l) => n + l.shifts, 0),
  });
  /* a new ship in place of `was`, one of its kind (null: the first of them): the deeds, what the squadrons have done and how they look
     go over to it, nothing else. One that has never sailed leaves no trace. `others`: the ships that stay */
  function commission(was, { name, number, perma, era }, others) {
    const H = create(era || (was && was.era));
    if (was) {
      const { deeds, merits, look, tally } = JSON.parse(JSON.stringify(was));
      Object.assign(H, { deeds, merits, look, tally: { ...CAMPAIGN.TALLY, ...tally } });
      H.fleet = was.fleet;
    }
    join(H, others);
    if (was && !was.sunk && was.log.length) H.fleet = [record(was, 'retired'), ...H.fleet];
    rename(H, '', name);
    renumber(H, number);
    H.perma = !!perma;
    return H;
  }
  /* a side number of a type that nobody has */
  function number(wing, type) {
    const from = Object.values(DECK.eras).find(E => type in E.port.wing).port.wing[type][1];
    for (let k = 0; k < 90; k++) for (const base of from) if (!wing.some(w => w.modex === base + k)) return base + k;
    return from[0] + 99;
  }
  const jets = wing => wing.filter(w => TYPES[w.type].jet).length;
  function take(H, C) {
    const news = [];
    H.wing = C.wing
      .filter(w => !w.lost)
      .map(w => ({ type: w.type, modex: w.modex, shifts: w.shifts, sorties: w.sorties }));
    H.xp = C.xp;
    H.skill = { ...C.skill };
    H.help = { ...C.help };
    H.log.unshift({
      op: C.op.name,
      kind: C.op.kind,
      hard: C.hard,
      perma: H.perma,
      state: C.state === 'won' || C.state === 'lost' ? C.state : 'left',
      cause: C.cause || '',
      points: C.total.points,
      max: C.total.max,
      lost: C.total.lost,
      hits: C.total.hits,
      shifts: C.shifts.filter(s => s.result).length,
      of: C.shifts.length,
    });
    H.log.length = Math.min(H.log.length, 30);
    H.sunk = H.perma && C.cause === 'hull';
    let lent = 0;
    const { least, lend } = yard(H);
    while (!H.sunk && jets(H.wing) < least) {
      H.wing.push({ type: lend, modex: number(H.wing, lend), shifts: 0, sorties: 0 });
      lent++;
    }
    if (lent) news.push({ tone: 'ok', text: `Command sends ${lent} ${TYPES[lend].name}` });
    /* the money: what was earned on the way, and the thanks for a deployment that was won */
    H.funds = (C.funds || 0) + CAMPAIGN.bonus(C);
    H.escorts = C.escorts || 0;
    if (H.sunk) {
      H.funds = H.hull = 0;
      H.fleet.unshift(record(H, 'sunk'));
      news.push({ tone: 'bad', text: `${H.name} is lost` });
    } else if (C.cause === 'hull') {
      /* out of action: she is mended enough to sail again, for most of what there is */
      const cost = Math.max(Math.min(H.funds, 100), Math.round(H.funds * 0.7));
      H.funds -= cost;
      H.hull = 60;
      news.push({ tone: 'bad', text: `The ship is repaired to 60% for ${cost} funds` });
    } else {
      /* (with permadeath nobody repairs it for nothing) */
      H.hull = H.perma ? C.hull : Math.max(40, C.hull);
      if (C.hull < 40 && !H.perma) news.push({ tone: 'ok', text: 'Command repairs the ship to 40%' });
    }
    for (const t in C.merits || {}) {
      const was = H.merits[t] || 0,
        now = (H.merits[t] = was + C.merits[t]);
      if (H.look.sq[t])
        for (const id in EMBLEMS)
          if (need(t, id) > was && need(t, id) <= now)
            news.push({
              tone: 'ok',
              text: `${H.look.sq[t].name}: new emblem unlocked, ${EMBLEMS[id].name.toLowerCase()}`,
            });
    }
    if (C.tally) {
      for (const k in CAMPAIGN.TALLY) if (k !== 'row' && k !== 'best') H.tally[k] += C.tally[k];
      H.tally.row = C.tally.row;
      H.tally.best = Math.max(H.tally.best, C.tally.best);
    }
    for (const d of deeds(H)) news.push({ tone: 'ok', text: `Achievement unlocked: ${d}` });
    return news;
  }
  /* ---- in port: each is false when there is no money or no room for it ---- */
  /* a ship as it was kept, maybe by an earlier version; `others`: the player's other ships */
  function mend(H, others) {
    /* (from when there was one kind) */
    if (H && !H.era) H.era = 'now';
    if (H && H.funds === undefined) Object.assign(H, { funds: 150, up: {}, escorts: 2 });
    if (H) for (const w of H.wing) if (w.sorties === undefined) w.sorties = w.shifts || 0;
    if (H && !H.fleet) Object.assign(H, { perma: false, sunk: false, fleet: [] });
    if (H) H.tally = { ...CAMPAIGN.TALLY, ...H.tally };
    if (H && H.look) {
      if (!H.merits) Object.assign(H, { merits: {}, code: '' });
      /* (a color or an emblem there is no more: the first one) */
      const fresh = looks(H.era);
      for (const k of ['hull', 'island', 'pattern', 'shade', 'lines']) if (!colors(k)[H.look[k]]) H.look[k] = fresh[k];
      /* (a type that could not be painted yet) */
      for (const t in fresh.sq) if (!H.look.sq[t]) H.look.sq[t] = fresh.sq[t];
      for (const t in H.look.sq)
        for (const k of ['paint', 'camo', 'second', 'tail', 'stripe', 'emblem', 'special'])
          if (!colors(k)[H.look.sq[t][k]]) H.look.sq[t][k] = fresh.sq[t][k];
    }
    if (H && !H.look)
      Object.assign(H, { deeds: {}, merits: {}, code: '', look: looks(H.era), name: clean(H.name, 10) });
    return H && join(H, others);
  }
  /* So many more aircraft than the deck has room to work with, 0: none. A full wing without the larger hangar stands in its own way
     (measured: 31 aircraft made 72 % where 20 made 86 %; with both steps of the hangar 92 %) */
  const crowd = H =>
    Math.max(0, H.wing.length - (yard(H).most - 3 + ((H.up.hangar || 0) > 1 ? 9 : 2 * (H.up.hangar || 0))));
  const room = H => yard(H).most + 2 * (H.up.hangar || 0) - H.wing.length;
  const spend = (H, n) => n > 0 && H.funds >= n && ((H.funds -= n), true);
  function buy(H, type) {
    if (room(H) < 1 || !spend(H, yard(H).price[type])) return false;
    H.wing.push({ type, modex: number(H.wing, type), shifts: 0, sorties: 0 });
    return true;
  }
  /* the aircraft of a type that has flown most, or undefined */
  const best = (H, type) =>
    H.wing.filter(w => w.type === type).sort((a, b) => b.sorties - a.sorties || a.modex - b.modex)[0];
  /* for half of what it cost: the one that has flown least (the veterans stay) */
  function sell(H, type) {
    const all = H.wing.filter(w => w.type === type).sort((a, b) => a.sorties - b.sorties || b.modex - a.modex);
    if (!all.length || (TYPES[type].jet && jets(H.wing) <= yard(H).least)) return false;
    H.wing.splice(H.wing.indexOf(all[0]), 1);
    H.funds += Math.round(yard(H).price[type] / 2);
    return true;
  }
  /* what the next one costs: 0 — there is no next one */
  const step = (H, k) => ((H.up[k] || 0) < UP[k].most ? STEP[H.up[k] || 0] : 0);
  const escort = H =>
    H.escorts < ESCORTS.most
      ? Math.round((ESCORTS.first * (1 + ESCORTS.more * Math.max(0, H.escorts - 2))) / 5) * 5
      : 0;
  const mending = H => Math.ceil((100 - H.hull) * PERCENT);
  function improve(H, k) {
    if (!spend(H, step(H, k))) return false;
    H.up[k] = (H.up[k] || 0) + 1;
    return true;
  }
  function hire(H) {
    if (!spend(H, escort(H))) return false;
    H.escorts++;
    return true;
  }
  /* all of it, or as much as there is money for */
  function repair(H) {
    const n = Math.min(100 - H.hull, Math.floor(H.funds / PERCENT));
    if (n < 1) return false;
    H.funds -= Math.ceil(n * PERCENT);
    H.hull += n;
    return true;
  }
  return {
    career,
    done,
    deeds,
    wearAll,
    setLead,
    leads,
    DEEDS,
    opens,
    squad,
    colors,
    open,
    dye,
    rename,
    renumber,
    recode,
    best,
    code,
    need,
    squads,
    least: H => yard(H).least,
    most: H => yard(H).most,
    UP,
    ESCORTS,
    mend,
    room,
    buy,
    sell,
    step,
    improve,
    escort,
    hire,
    mending,
    crowd,
    repair,
    create,
    after,
    fit,
    commission,
    harden,
    take,
    number,
    jets,
  };
})();
