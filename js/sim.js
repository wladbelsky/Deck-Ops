'use strict';
/* The game's rules. Pure and deterministic: a state `S` (plain data), commands, and `tick` — no DOM, no clock, and
   chance only from the state's own stream (`chance(S)`). The board draws a state; the tests play one without a page.

   An aircraft: { id, modex, type, group: 'launch' | 'stay' | 'recover' (where it began), event (the launch it is
   listed for, 0: none), spare, state, at, off, x, y, h, spread, move, order, queue, after, fuel, arm, down, pilot,
   tug, … }. States:
     parked    at a place (`at`), or stopped half way (`at` null, `off` says between which nodes)
     moving    along `move` (js/route.js)
     hookup    on a catapult, being made ready → ready → stroke (down the track) → airborne
     inbound   in the air, due at the ramp at `eta` → final (the deck was clear when it mattered) → rollout (in the
               wires) → trapped (stopped on the landing area, folding its wings) → parked at 'T'
     lift      riding an elevator (`at`: its place) → hangar (below, in the bay `bay`)
     diverted  sent ashore, out of fuel for another pass

   Nobody keeps two aircraft apart once they are under way: a way is checked when it is begun (js/route.js), and
   after that it is the player who holds one (`hold`) when two would meet — `S.warn` says who, and in how long. */
const SIM = (() => {
  const DT = 0.1;
  const K = {
    /* s on the catapult before it can go; s down the track; s before the catapult takes the next */
    HOOKUP: 20,
    /* s under falling snow until an aircraft on deck is iced, and s more its catapult then takes to spray the ice off */
    ICE: { after: 180, spray: 20 },
    STROKE: 2.5,
    RESET: 10,
    /* s before the ramp at which a landing is waved off if the deck is foul; s in the wires; s to fold and unhook */
    DECIDE: 10,
    ROLL: 3,
    FOLD: 6,
    /* fuel (thousands of pounds) a pass costs, the least to try one more with, burned a second in the pattern */
    PASS: 0.8,
    BINGO: 2.0,
    BURN: 0.1 / 60,
    /* s round the pattern after a wave-off, s between two landings, the share of landings that miss the wires */
    AROUND: 100,
    GAP: 60,
    BOLTER: 0.08,
    /* s between two tries of an order that waits; the longest shift */
    RETRY: 0.5,
    /* a way may be this many times longer than over an empty deck, and this many seconds more */
    DETOUR: ROUTE.LONG.times,
    SLACK: ROUTE.LONG.slack,
    LIMIT: 20 * 60,
    /* s ahead a collision is seen coming */
    WARN: 12,
    /* s an elevator takes between the decks; s to roll an aircraft on or off it below */
    LIFT: 15,
    STOW: 10,
    /* fuel to launch with and a full load; pumped a second; s to hang a full load of weapons; s a team takes to set
       up at an aircraft */
    FULL: 12,
    TANK: 14,
    PUMP: 0.12,
    ARM: 80,
    RIG: 5,
    /* m/s a team walks across the deck */
    WALK: 3,
    /* s of work: a fault the deck crew can mend, one that needs the hangar, a collision's damage (the hangar too) */
    FIX: { minor: 90, major: 150, crunch: 200, start: 60 },
    /* tractors: one for every aircraft that is towed or pushed back; s before a window opens the pilots man up */
    TUGS: 3,
    MANUP: 300,
    /* s until the new pilot is aboard when an aircraft that is not the spare takes over another's mission */
    BRIEF: 180,
    /* … and the points it costs once the pilots of that launch have boarded */
    SWAP: 100,
    /* a tractor drives to its aircraft, which waits for it: m/s, how much longer its way is than the straight one,
       s to put the bar on, and to be `off` an elevator before that goes down; let go, it stands there for a while and then drives home, m/s (where that is, each ship's file says) */
    TUG: { fast: 11, round: 1.15, hook: 1.2, stay: 6, slow: 5, ahead: 6.2, off: 4 },
    /* the most orders an aircraft keeps for later */
    QUEUE: 4,
    /* s before a recovery's time its aircraft are called into the stack */
    CALL: 150,
    /* … and one that took off when the others had been called already: s it is away before it is called by itself */
    ALONE: 120,
    /* s an aircraft needs from its landing to its next launch, and how far a launch waits for those who land late */
    TURN2: 330,
    SLIP: 240,
    /* the tanker: fuel it has to give, what one aircraft takes, s the visit costs it */
    GIVE: 6,
    SIP: 2.4,
    TANKING: 180,
    /* the stack told to wait: s, and the fuel that costs each */
    DELTA: 120,
    HOLD: 0.4,
    /* the ship: kt it makes, deg/s it turns; kt of wind a launch or a landing needs down the deck, and the most
       across it. Sea room is how long one leg on the flying course can be: s of it won back for each second off
       the wind (a minute and a half wins it all back), and s it needs before it may come back in. The air plan is
       dense — something flies most of the time — so it is the length of a leg that is short, not the day's sum. */
    SHIP: 20,
    TURN: 2,
    WOD: 25,
    CROSS: 8,
    REGAIN: 8,
    ROOM: 300,
    /* what goes wrong (stage 5). s the red shirts need to make safe a weapon that did not release; s before an
       aircraft with a burst tire can be towed out of the wires; from the call to the ramp for one with emergency
       fuel, and the fuel it has */
    SAFE: 45,
    TIRE: 40,
    EMERG: 150,
    LOW: 2.5,
    /* a fire: s of work to put it out; s after which whatever stands within NEAR m of it is scorched; s it burns
       if nobody comes */
    FIRE: 30,
    SPREAD: 40,
    NEAR: 16,
    BURNOUT: 150,
    /* the helicopter with supplies: s before it comes that the deck is told; s it waits for its place */
    HELOWARN: 180,
    HELOWAIT: 180,
    /* the player's own helicopters: s until its rotor is up to speed and it lifts off; until its blades are folded
       after a landing; how long before it is back it looks for a spot */
    SPOOL: 25,
    SETTLE: 20,
    SEEK: 25,
    /* one that is told another spot when it is nearer than `from` s flies over there first: `s` s and its way at `by` m/s */
    OVER: { from: 30, s: 2, by: 20 },
    /* s after an alert launch's time in which it is late but not missed */
    ALERT: 90,
    /* the weather: what rain, night and each step of the sea's state add to the share of landings that miss the
       wires, and what rain and night take off the speed of all work on deck */
    WX: { rain: [0.06, 0.25], snow: [0.06, 0.3], night: [0.04, 0.2], sea: 0.04 },
    /* the teams: purple shirts (fuel), red (weapons), green (repairs on deck), and the hangar's own */
    CREW: { fuel: 2, arm: 2, fix: 1, hangar: 1 },
  };
  /* kinds of place where an aircraft is fueled, armed and mended: not on a catapult, an elevator or in the wires */
  const SERVED = { spot: 1, pack: 1, bow: 1, hold: 1 };
  const AIR = { inbound: 1, hover: 1, final: 1, rollout: 1, trapped: 1 };
  const GONE = { airborne: 1, diverted: 1, stroke: 1, lost: 1 };
  const onDeck = ROUTE.onDeck;
  /* has it flown the launch it is listed for (once it is back aboard it is listed for its next one, or for none) */
  /* a launch's number as it is told: in a surge urgent ones lie between the others (js/surge.js) */
  const no = ev => ev.no || ev.n;
  const flown = a => a.event > 0 && a.flew === a.event;
  /* what an aircraft is to the plan right now: 'recover' (coming back), 'launch' (listed for a launch), 'spare',
     'stay' */
  const role = a =>
    a.helo
      ? 'helo'
      : AIR[a.state]
        ? 'recover'
        : a.event
          ? 'launch'
          : a.spare
            ? 'spare'
            : a.rec >= 0
              ? 'recover'
              : 'stay';
  const fit = a => !a.down && a.fuel >= K.FULL - 1e-6 && a.arm >= 1 - 1e-6;
  const heli = a => !!TYPES[a.type].heli;
  const kindAt = a => (a.at ? DECK.nodes[a.at].kind : null);

  function put(a, place) {
    const P = DECK.nodes[place];
    a.at = place;
    a.off = null;
    a.x = P.x;
    a.y = P.y;
    a.h = P.h;
  }
  function say(S, text, tone) {
    S.log.push({ t: S.t, text, tone: tone || '' });
    if (S.log.length > 60) S.log.shift();
  }

  /* where the deck's teams stand when a shift begins: by the island, inboard of it */
  /* where a team works at an aircraft, in the aircraft's own frame: the fuel at its right side, the weapons under
     the left wing, the repair at the nose */
  const POST = { fuel: [1.5, 4.5], arm: [-1.5, -5.5], fix: [7, 2.5] };

  /* sc: { seed, events: [{ open, close, end, back }] (or launch: { open, close }), limit, open, bays, tugs, crew:
     { fuel, arm, fix, hangar }, wind: { from, kt, base, room }, aircraft: [{ modex, group, at | below, event | plan:
     [events], tanker: [events], sorties: { [event]: { fuel, gripe } }, spare, fuel, arm, pilot } | { modex, group:
     'recover', eta, fuel, event | plan, gripe: { kind, what } }] } */
  function create(sc) {
    DECK.use(sc.era);
    /* an event: its launch window; `end` — when whoever has not flown it has missed it; `back` — when its aircraft
       begin to come back, if they do in this shift; `tanker` — the aircraft that flies it as the tanker, and what
       that one has left to give; `called` — its aircraft are in the stack */
    const events = (sc.events || [sc.launch]).map((e, i) => ({
      n: i + 1,
      open: e.open,
      close: e.close,
      end: e.end !== undefined ? e.end : Infinity,
      back: e.back !== undefined ? e.back : null,
      tanker: null,
      give: K.GIVE,
      called: false,
      hold: !!e.hold,
      ...(e.over && { over: true }),
      score: { onTime: 0, late: 0, missed: 0 },
    }));
    const S = {
      t: 0,
      rs: sc.seed | 0,
      seq: 1,
      ac: [],
      /* when each catapult takes the next one */
      cat: {},
      /* tractors in all, and where each was let go; the launches whose pilots have been told to man up */
      tugs: sc.tugs !== undefined ? sc.tugs : K.TUGS,
      pool: [],
      manned: {},
      /* (a lesson: its new pilot is quicker) */
      brief: sc.brief || K.BRIEF,
      events,
      /* the recoveries, by the number of the launch that comes back (0: the one that was in the air already) */
      recs: {},
      /* the ship: its course now, the course it keeps when nothing flies, is the flying course wanted (`fox`), the
         sea room left on it (s) and the most there is, and `lock` — it has run out and may not turn in yet.
         The wind: where it blows from, and how hard. null: a shift without a bridge — the wind is always right. */
      ship: sc.wind
        ? { h: sc.wind.base, base: sc.wind.base, fox: false, room: sc.wind.room, max: sc.wind.room, lock: false }
        : null,
      wind: sc.wind ? { from: sc.wind.from, kt: sc.wind.kt } : null,
      /* what goes wrong, in the order it is dealt: [{ kind, t, … , done }] (see `troubles`); the weather: { night,
         sea: 0…2, squalls: [{ from, to }] } or null; catapults that are down: id → until; the fire: { ac, t0, left,
         spread } or null; man overboard: no flying until; the helicopter with supplies: { ac, place, at, until,
         state: 'due' | 'down' | 'gone', told, late } or null; `alarm` counts what the page stops the clock for */
      troubles: (sc.troubles || []).map(d => ({ ...d, done: false })),
      wx: sc.wx
        ? {
            night: !!sc.wx.night,
            snow: !!sc.wx.snow,
            north: !!sc.wx.north,
            sea: sc.wx.sea | 0,
            squalls: (sc.wx.squalls || []).map(q => ({ ...q })),
          }
        : null,
      catDown: {},
      fire: null,
      mob: 0,
      /* the stack is in the holding pattern */
      marshal: false,
      helo: null,
      /* what the flights are sent for, and the attack on the ship there is now: js/mission.js; null: a day without */
      missions: null,
      raid: null,
      /* the way home: nothing is launched, the whole wing comes aboard (js/campaign.js) */
      transit: !!sc.transit,
      /* a deployment's first shift: whoever comes in first flies out from shore */
      ashore: !!sc.ashore,
      /* the crews' experience, and what is done without asking: { [job]: is it on } (js/handler.js, `help`) */
      skill: sc.skill ? { ...sc.skill } : null,
      help: sc.help ? { ...sc.help } : null,
      /* whose deck it is (js/deck.js) */
      era: DECK.era.id,
      /* what the ship has been improved by, step by step (js/home.js); the ships that sail with her */
      up: sc.up ? { ...sc.up } : null,
      escorts: sc.escorts || 0,
      /* landings since the last one that was waved off, and the most there were (js/home.js counts them for an achievement) */
      row: { now: sc.row || 0, best: sc.row || 0 },
      /* launches by type (js/stats.js) */
      sorties: {},
      /* a shift with no end (js/surge.js) */
      surge: sc.surge ? SURGE.begin(sc.seed) : null,
      /* a sandbox (js/sandbox.js) */
      box: sc.box ? SANDBOX.begin(sc.seed) : null,
      /* which of them there are to be seen (js/mission.js, `fleet`): in a single shift two that only sail along */
      fleet: { n: sc.escorts === undefined ? 2 : sc.escorts, hits: [] },
      special: sc.special || null,
      alarm: 0,
      /* the event the deck works for now */
      plan: events[0],
      limit: sc.limit || K.LIMIT,
      /* it does not end by itself before the limit: for the tests */
      open: !!sc.open,
      bays: sc.bays || DECK.era.hangar.bays,
      lift: {},
      crew: {},
      /* pairs that have collided and still stand against each other: 'id|id' */
      touch: {},
      /* collisions seen coming: [{ a, b, in }] */
      warn: [],
      log: [],
      score: {
        onTime: 0,
        late: 0,
        traps: 0,
        waveoffs: 0,
        bolters: 0,
        diverts: 0,
        crunches: 0,
        /* missions given to another aircraft after the pilots had boarded */
        swaps: 0,
        missed: 0,
        /* given up when their event ended; sent to the tanker; times the stack was told to wait */
        scrub: 0,
        tanked: 0,
        deltas: 0,
        /* supplies that went back ashore; aircraft scorched by a fire */
        lost: 0,
        scorched: 0,
        fires: 0,
        escorts: 0,
        /* what the missions brought; hits on the ship; aircraft shot down (js/mission.js) */
        mission: 0,
        hits: 0,
        stopped: 0,
        down: 0,
        points: 0,
        max: 0,
      },
      over: false,
    };
    for (const id in DECK.cats) S.cat[id] = 0;
    /* (`down`: out of order until then) */
    for (const id in DECK.lifts) S.lift[id] = { id, phase: 'idle', until: 0, ac: null, down: 0 };
    /* a team: the aircraft it works on (or walks to), when the work begins, and where it is — on its way from
       (fx, fy) to (x, y) between t0 and t1; the hangar's team has no place on deck */
    for (const kind in K.CREW) {
      const n = sc.crew && sc.crew[kind] !== undefined ? sc.crew[kind] : K.CREW[kind],
        home = DECK.era.teams[kind];
      S.crew[kind] = Array.from({ length: n }, (_, i) => {
        const x = home ? home[0] + i * 3.5 : null,
          y = home ? home[1] : null;
        return { ac: null, until: 0, x, y, fx: x, fy: y, t0: 0, t1: 0 };
      });
    }
    let bay = 0;
    sc.aircraft.forEach((d, i) => {
      const a = {
        id: i,
        modex: d.modex,
        type: d.type || DECK.era.wing.jets[0],
        group: d.group,
        event: d.event !== undefined ? d.event : d.plan ? d.plan[0] : d.group === 'launch' ? 1 : 0,
        /* the launches it is listed for, in turn (null: only `event`); the launch it last flew; the recovery it
           comes back in (-1: none); what each sortie brings it back with: { [event]: { fuel, gripe } } */
        plan: d.plan ? d.plan.slice() : null,
        flew: 0,
        rec: d.group === 'recover' && !d.gone ? 0 : -1,
        sorties: d.sorties || null,
        spare: !!d.spare,
        /* (`gone`: the deployment has lost it; its number in the list is kept) */
        state: d.gone ? 'lost' : d.below ? 'hangar' : d.at ? 'parked' : 'inbound',
        at: null,
        off: null,
        x: 0,
        y: 0,
        h: 0,
        spread: 0,
        move: null,
        order: null,
        /* places to go to after that, in turn */
        queue: [],
        after: null,
        /* somebody sits in it: it moves under its own power, and it can be launched; a tractor is on it */
        pilot: d.pilot !== undefined ? !!d.pilot : !d.at && !d.below,
        tug: false,
        /* … and which of them it has (−1: none) */
        tow: -1,
        /* it is to go below once it stands on an elevator; the elevator that is coming down for it; its bay */
        below: false,
        call: null,
        bay: d.below ? bay++ : -1,
        fuel: d.fuel !== undefined ? d.fuel : d.group === 'recover' ? 0 : K.TANK,
        arm: d.arm !== undefined ? d.arm : d.group === 'recover' ? 0 : 1,
        /* null, or { kind: 'minor' | 'major', left: s of work, what } */
        down: d.down ? { ...d.down } : null,
        /* which of the deployment's aircraft it is (js/campaign.js) */
        tail: d.tail === undefined ? -1 : d.tail,
        /* how many stars it wears (js/campaign.js): nothing in the rules asks */
        stars: d.stars || 0,
        /* what it is armed with, or is to be */
        load: d.load || 'fighter',
        gripe: d.gripe || null,
        /* what else it comes back with: a tire that bursts in the wires, a weapon that did not release; `hung`: 1 →
           0 as that weapon is made safe; `dead`: it does not run and is towed; `emerg`: it came in on emergency
           fuel; `burn`: it is on fire; `helo`: the helicopter, not ours to move */
        tire: !!d.tire,
        hang: !!d.hung,
        hung: 0,
        dead: false,
        emerg: false,
        /* it left the holding pattern for want of fuel */
        bingo: false,
        burn: false,
        helo: false,
        /* the player has said where it goes: nobody else moves it (js/handler.js, `help`) */
        mine: false,
        /* served before the others */
        first: false,
        eta: d.eta || 0,
        passes: 0,
        t0: 0,
        until: 0,
        lock: 0,
        bolted: 0,
        /* does its hook miss the wires: null: the dice say (a lesson knows it beforehand) */
        miss: d.miss === undefined ? null : !!d.miss,
        why: '',
      };
      if (d.at && !d.gone) put(a, d.at);
      S.ac.push(a);
      for (const n of d.tanker || []) {
        events[n - 1].tanker = i;
        events[n - 1].give = TYPES[a.type].give || K.GIVE;
      }
    });
    for (let i = 0; i < S.tugs; i++) S.pool.push({ ...tugHome(i), t: 0 });
    const sup = S.troubles.find(T => T.kind === 'helo');
    if (sup) {
      const h = {
        ...S.ac[0],
        id: S.ac.length,
        modex: 610 + (S.rs & 7),
        type: DECK.era.wing.supply,
        group: 'helo',
        helo: true,
      };
      Object.assign(h, {
        tail: -1,
        event: 0,
        plan: null,
        rec: -1,
        sorties: null,
        spare: false,
        state: 'airborne',
        at: null,
      });
      Object.assign(h, { pilot: true, bay: -1, fuel: K.TANK, arm: 1, gripe: null, tire: false, hang: false, eta: 0 });
      h.queue = [];
      S.ac.push(h);
      /* (`plan`: where it lands unless the player has sent it elsewhere) */
      h.above = sup.place;
      S.helo = {
        ac: h.id,
        place: sup.place,
        plan: sup.place,
        at: sup.t,
        until: 0,
        state: 'due',
        told: false,
        late: false,
      };
    }
    /* a launch for every listing, a landing for everybody who comes back */
    let all = 0;
    for (const a of S.ac) {
      if (a.state === 'lost') continue;
      const list = a.plan || (a.event ? [a.event] : []);
      all += list.length + (a.rec === 0 ? 1 : 0);
      for (const n of list) if (events[n - 1] && events[n - 1].back !== null) all++;
    }
    S.score.max = 100 * all + (S.transit ? 600 : 0);
    if (S.ac.some(a => a.rec === 0)) {
      recOf(S, { rec: 0 });
      if (S.ashore) say(S, 'The rest of the air wing is flying in from shore');
    }
    MISSION.create(S, sc);
    manUp(S);
    return S;
  }

  /* is there a bay for one more below */
  /* s an elevator takes between the decks (an improved one is faster) */
  const liftSec = S => K.LIFT * (1 - 0.15 * ((S.up && S.up.lift) || 0));
  /* where the bays are along the ship: with more of them they stand closer together */
  const bays = S => {
    const H = DECK.era.hangar;
    return S.bays > H.bays ? { first: H.more.first, step: H.more.span / (S.bays - 1) } : H;
  };
  const room = S => S.ac.filter(a => a.state === 'hangar' || a.state === 'lift').length < S.bays;
  /* … the one nearest to the elevator `id` */
  function freeBay(S, id) {
    const used = {},
      x = DECK.nodes[id].x;
    for (const a of S.ac) if (a.state === 'hangar') used[a.bay] = 1;
    let best = 0,
      bd = Infinity;
    for (let i = 0; i < S.bays; i++) {
      const d = Math.abs(bays(S).first + i * bays(S).step - x);
      if (used[i] || d >= bd) continue;
      bd = d;
      best = i;
    }
    return best;
  }

  /* can `me` be sent to a place: nobody stands there, nobody is on the way there, a catapult is not being reset, an
     elevator is up */
  function free(S, place, me) {
    const P = DECK.nodes[place];
    if (!P || !P.place || P.kind === 'trap') return false;
    if (P.kind === 'cat' && S.cat[place] > S.t) return false;
    if (P.kind === 'lift' && S.lift[place].phase !== 'idle') return false;
    for (const a of S.ac) {
      if (a === me) continue;
      if (a.at === place || (a.move && a.move.to === place)) return false;
    }
    return !keptFor(S, place, me);
  }
  /* The aircraft a place is kept for: one whose order waits for it (of two, the older order), or one that was
     promised it for when it is down or up. A catapult is kept for nobody: they queue behind it. */
  function keptFor(S, place, me) {
    if (DECK.nodes[place].kind === 'cat') return null;
    for (const a of S.ac) {
      if (a === me || GONE[a.state]) continue;
      if (a.after === place) return a;
      if (!a.order || a.order.to !== place) continue;
      if (me && me.order && me.order.to === place && me.order.n < a.order.n) continue;
      return a;
    }
    return null;
  }
  const tugsFree = S => S.tugs - S.ac.filter(a => a.tug).length;

  /* --- the tractors --- */
  /* Each has a place on deck: at home by the island, on its way to an aircraft (which waits for it), on its nose
     wheel, where it was let go, or on its way home. They are drawn from this and are in nobody's way: a tractor is
     low and goes round. S.pool[i] = { x, y, t }: where the i-th was let go, and when. */
  const nose = (a, out) => {
    const ahead = (TYPES[a.type].wheel || 4.4) + K.TUG.ahead;
    out.x = a.x + Math.cos(a.h) * ahead;
    out.y = a.y + Math.sin(a.h) * ahead;
    return out;
  };
  /* s until the tractor `a` waits for is on its nose wheel; 0: it is there, or none is coming */
  function fetching(S, a) {
    return a.move && a.tug && a.move.fetch ? Math.max(0, a.move.t0 + a.move.fetch.wait - S.t) : 0;
  }
  /* where the i-th tractor stands at home */
  const tugHome = i => ({ x: DECK.era.tugs.home[0] + i * DECK.era.tugs.row, y: DECK.era.tugs.home[1] });
  /* where the i-th tractor is now → out { x, y } */
  function tugAt(S, i, out) {
    out = out || {};
    const T = K.TUG,
      a = S.ac.find(a => a.tug && a.tow === i);
    if (a) {
      const f = a.move && a.move.fetch;
      nose(a, out);
      if (f && fetching(S, a) > 0) {
        const u = clamp((S.t - a.move.t0) / Math.max(0.1, f.wait - T.hook), 0, 1);
        out.x = lerp(f.x, out.x, u);
        out.y = lerp(f.y, out.y, u);
      }
      return out;
    }
    const p = S.pool[i],
      { x: hx, y: hy } = tugHome(i),
      d = Math.hypot(hx - p.x, hy - p.y),
      u = d > 0 ? clamp(((S.t - p.t - T.stay) * T.slow) / (d * T.round), 0, 1) : 1;
    out.x = lerp(p.x, hx, u);
    out.y = lerp(p.y, hy, u);
    return out;
  }
  /* a move that needs a tractor gets the nearest free one, and does not begin before it is there */
  const at1 = {},
    at2 = {};
  function fetch(S, a, mv) {
    if (!mv || !mv.tug || tugsFree(S) < 1) return mv;
    let best = -1,
      bd = Infinity;
    nose(a, at1);
    for (let i = 0; i < S.tugs; i++) {
      if (S.ac.some(o => o.tug && o.tow === i)) continue;
      tugAt(S, i, at2);
      const d = Math.hypot(at2.x - at1.x, at2.y - at1.y);
      if (d >= bd) continue;
      bd = d;
      best = i;
      mv.fetch = { i, x: at2.x, y: at2.y, wait: 0 };
    }
    if (best < 0) return mv;
    const T = K.TUG,
      wait = Math.max(ROUTE.START, bd < 2 ? 0 : T.hook + (bd * T.round) / (T.fast * speed(S, 'tug')));
    mv.total += wait - mv.segs[0].dur;
    mv.segs[0].dur = mv.fetch.wait = wait;
    return mv;
  }
  /* it is let go where it is */
  /* Snow lies on whoever stands in it (js/rain.js shows it); after a while it is ice, which has to be sprayed off on the
     catapult before the launch. The hangar melts it, and it goes by itself, slowly, once it has stopped snowing.
     `a.ice`: s of snow on it; `a.spray`: { from, to } while it is sprayed */
  const iced = a => (a.ice || 0) >= K.ICE.after;
  function hookedUp(S, a) {
    const pace = weather(S).work * speed(S, 'cat'),
      more = iced(a) ? K.ICE.spray / pace : 0;
    a.spray = more ? { from: S.t, to: S.t + more } : null;
    return S.t + more + K.HOOKUP / pace;
  }
  function frost(S) {
    if (!S.wx || !S.wx.snow) return;
    const falls = weather(S).snow;
    for (const a of S.ac) {
      if (a.helo || heli(a)) continue;
      if (a.spray && (kindAt(a) !== 'cat' || S.t >= a.spray.to)) {
        if (S.t >= a.spray.to) a.ice = 0;
        a.spray = null;
      }
      if (!onDeck(a)) a.ice = 0;
      else if (a.spray) continue;
      else if (falls) a.ice = Math.min(K.ICE.after * 1.5, (a.ice || 0) + K.RETRY);
      else a.ice = Math.max(0, (a.ice || 0) - K.RETRY / 3);
      if (iced(a) && !S.froze) {
        S.froze = true;
        say(S, 'Aircraft on deck are icing up, and their launch takes longer. The hangar melts the ice', 'warn');
      }
    }
  }
  function unhook(S, a) {
    if (a.tug && a.tow >= 0) {
      /* (off an elevator at once: it is wanted) */
      const p = tugAt(S, a.tow, {});
      S.pool[a.tow] = { x: p.x, y: p.y, t: S.t - (kindAt(a) === 'lift' ? K.TUG.stay : 0) };
    }
    a.tug = false;
    a.tow = -1;
  }

  /* Who fouls the landing area at the time `at` (now, or when the next landing is decided): whoever stands on it, and
     whoever's way leads over it from then on or ends on it — a way planned before one came down knows nothing of
     it. One that will have left it by then does not count, nor one that only cuts its corner by less than a meter
     (the lane to the port bow catapult does). Its way is looked at every second of its own time: at the same
     points whenever this is asked, or one was in the way at one moment and not at the next (the user's bug) */
  const CORNER = -1;
  function due(S) {
    let n = null;
    for (const a of S.ac) if ((a.state === 'inbound' || a.state === 'final') && (!n || a.eta < n.eta)) n = a;
    return n;
  }
  function fouling(S, me, at) {
    const by = [],
      p = {},
      on = o => DECK.onLA(TYPES.foot(o.type, p.x, p.y, p.h, 0, CORNER));
    for (const o of S.ac) {
      if (o === me || !onDeck(o)) continue;
      if (!o.move) {
        if (DECK.onLA(TYPES.foot(o.type, o.x, o.y, o.h, o.spread, 0))) by.push(o);
        continue;
      }
      const from = Math.max(S.t, at || 0) - o.move.t0,
        end = o.move.total;
      let hit = false;
      for (let t = Math.min(end, from); !hit; t = Math.min(end, Math.floor(t) + 1)) {
        ROUTE.poseAt(o.move, t, p);
        hit = on(o);
        if (!(t < end)) break;
      }
      if (hit) by.push(o);
    }
    return by;
  }

  /* what stands on a catapult's track before `a` (wings spread), now or in the next seconds */
  function trackFouled(S, a) {
    const cat = DECK.cats[a.at],
      ux = Math.cos(cat.h),
      uy = Math.sin(cat.h),
      p = {};
    for (let d = 0; d <= cat.len; d += 6) {
      const mine = TYPES.foot(a.type, cat.x + ux * d, cat.y + uy * d, cat.h, 1);
      for (const o of S.ac) {
        if (o === a || !onDeck(o)) continue;
        if (GEOM.touch(mine, TYPES.slim(o.type, o.x, o.y, o.h, o.spread, 0.2))) return o;
        if (!o.move) continue;
        for (let k = 1; k <= 4; k++) {
          ROUTE.poseAt(o.move, S.t + k - o.move.t0, p);
          if (GEOM.touch(mine, TYPES.foot(o.type, p.x, p.y, p.h, 0))) return o;
        }
      }
    }
    return null;
  }

  /* Whom its wings or its rotor would touch where it stands (x, y, h), spread; those under way are looked at `sec`
     seconds ahead. null: there is room */
  function crowded(S, a, P, sec) {
    const mine = TYPES.foot(a.type, P.x, P.y, P.h, 1, 0.5),
      p = {};
    for (const o of S.ac) {
      if (o === a || !onDeck(o)) continue;
      if (!o.move) {
        if (GEOM.touch(mine, TYPES.slim(o.type, o.x, o.y, o.h, o.spread, 0))) return o;
        continue;
      }
      /* (twice a second of its way: one that turns at a corner sweeps round in a moment) */
      const R = TYPES[a.type].reach + TYPES[o.type].reach;
      for (let k = 0; k <= Math.min(sec, o.move.t0 + o.move.total - S.t + 1); k += 0.5) {
        ROUTE.poseAt(o.move, S.t + k - o.move.t0, p);
        if (Math.hypot(p.x - P.x, p.y - P.y) > R) continue;
        if (GEOM.touch(mine, TYPES.foot(o.type, p.x, p.y, p.h, 0, 0.3))) return o;
      }
    }
    return null;
  }
  /* on a catapult: its wings go out if there is room beside a wide one (two of the usual size never touch) */
  function unfold(S, a) {
    a.spread = 1;
    if (!S.ac.some(o => TYPES[o.type].wide && onDeck(o))) return null;
    const o = crowded(S, a, a, 0);
    if (o) a.spread = 0;
    return o;
  }

  function begin(S, a, mv, goal) {
    mv.t0 = S.t;
    mv.to = goal;
    a.move = mv;
    a.state = 'moving';
    a.at = null;
    a.off = null;
    a.spread = 0;
    a.why = '';
    a.tug = !!mv.tug;
    a.tow = mv.tug && mv.fetch ? mv.fetch.i : -1;
    if (a.order && a.order.to === goal) a.order = null;
  }
  /* stop an aircraft under way where it is: it stands there, half way, until it is told to go on */
  function stop(S, a) {
    const seg = ROUTE.segAt(a.move, S.t - a.move.t0);
    unhook(S, a);
    a.move = null;
    a.state = 'parked';
    if (seg.k === 'wait') {
      a.at = seg.at;
      a.off = seg.off;
      /* it had not left its catapult yet: it is hooked up again */
      if (kindAt(a) === 'cat') {
        a.state = 'hookup';
        a.until = hookedUp(S, a);
        a.spread = 1;
      }
    } else if (seg.k === 'turn') {
      a.at = null;
      a.off = { from: seg.n, to: seg.n, rev: 0 };
    } else {
      a.at = null;
      a.off = { from: seg.a, to: seg.b, rev: seg.rev ? 1 : 0 };
    }
  }

  /* what `stop` takes from one under way, to give it back */
  function under(a) {
    const { move, tug, tow, state, at, off, until, spread } = a;
    return { move, tug, tow, state, at, off, until, spread };
  }
  /* What `fn` finds with `a` stopped where it is at this moment; `a` is under way again after it. */
  function halted(S, a, fn) {
    const was = under(a);
    stop(S, a);
    const r = fn();
    Object.assign(a, was);
    return r;
  }
  /* A new order to one that is under way takes the place of what it is doing: it stops and turns to the new place
     from where it is (the user: "an order by click must overwrite the current one, not be added to a queue").
     Only when no way there can begin now does it go on to where it was going, and the order waits for it there —
     better than an aircraft left standing in a lane or on the landing area. → has it turned. */
  function turnTo(S, a, to) {
    const was = under(a);
    stop(S, a);
    a.order = { to, n: S.seq++, why: '' };
    if (attempt(S, a)) return true;
    Object.assign(a, was);
    return false;
  }
  /* where an order would take `a` now, and how: { goal, mv } or { why } — the place itself, or, for a catapult that
     is taken, the place to wait behind it */
  /* A way much longer than the straight one: → { by: who is in the straight one, stays: they only stand there, so that waiting for
     them is waiting for ever } or null: it is not */
  function round(S, a, to, mv) {
    if (mv && mv.total <= K.DETOUR * ROUTE.ideal(S, a, to) + K.SLACK) return null;
    const free = ROUTE.plan(S, a, to, { free: true }),
      by = free ? ROUTE.blockers(S, a, free) : [];
    return { by, stays: by.length > 0 && by.every(o => o.state === 'parked' && !o.order && !o.burn) };
  }
  /* `given`: an order that has been given (a handler that only asks is told of the straight ways alone) */
  function route(S, a, to, given) {
    const P = DECK.nodes[to],
      hold = P.kind === 'cat' ? DECK.cats[to].hold : null;
    let goal = null;
    if (free(S, to, a)) goal = to;
    else if (hold && a.at !== hold && free(S, hold, a)) goal = hold;
    if (!goal) return { why: 'occupied' };
    /* a way that is much longer than the straight one is not taken: it waits for the straight one to clear — unless those in
       it only stand there (the user, 2026-12-29: shown a green way, the aircraft stood "blocked" for ever) */
    let by = null;
    const way = g => {
      const m = ROUTE.plan(S, a, g, { side: !!given });
      if (m && m.total <= K.DETOUR * ROUTE.ideal(S, a, g) + K.SLACK) return m;
      if (!given) return null;
      const r = round(S, a, g, m);
      by = by || r.by;
      return m && r.stays ? m : null;
    };
    let mv = way(goal);
    if (!mv && goal === to && hold && a.at !== hold && free(S, hold, a)) {
      goal = hold;
      mv = way(goal);
    }
    if (!mv) return { why: 'blocked', by };
    /* towed, or pushed back some of the way: a tractor has to be free */
    if (mv.tug && tugsFree(S) < 1) return { why: 'tractor' };
    return { goal, mv: fetch(S, a, mv) };
  }

  /* --- the elevators --- */
  /* the elevator `a` would best take below: the one it reaches soonest, else the nearest */
  function liftFrom(S, a) {
    let best = null,
      bt = Infinity;
    if (a.state !== 'moving') {
      const seen = ROUTE.search(S, a);
      for (const id in S.lift) {
        if (!free(S, id, a) || S.lift[id].down) continue;
        const mv = ROUTE.arrive(S, a, seen, id);
        if (mv && mv.total < bt) {
          bt = mv.total;
          best = id;
        }
      }
      if (best) return best;
    }
    const from = a.state === 'moving' ? DECK.nodes[a.move.to] : a;
    for (const id in S.lift) {
      const N = DECK.nodes[id],
        d =
          Math.hypot(N.x - from.x, N.y - from.y) + (S.lift[id].phase !== 'idle' ? 60 : 0) + (S.lift[id].down ? 500 : 0);
      if (d < bt) {
        bt = d;
        best = id;
      }
    }
    return best;
  }
  /* the elevator that brings an aircraft up nearest to a place */
  function liftTo(S, a, to) {
    let best = null,
      bt = Infinity;
    for (const id in S.lift) {
      const t =
        ROUTE.ideal(S, { type: a.type, at: id, h: DECK.nodes[id].h, pilot: a.pilot }, to) +
        (free(S, id, a) ? 0 : liftSec(S) * 2 + K.STOW) +
        (S.lift[id].down ? S.lift[id].down - S.t : 0);
      if (t < bt) {
        bt = t;
        best = id;
      }
    }
    return best;
  }
  /* an aircraft standing on an elevator goes down with it */
  function lower(S, a) {
    const L = S.lift[a.at];
    if (!L || L.phase !== 'idle') return false;
    if (L.down) {
      a.why = 'the elevator is out of order';
      return false;
    }
    if (!room(S)) {
      a.why = 'the hangar is full';
      return false;
    }
    L.phase = 'lower';
    L.until = S.t + (L.sec = liftSec(S));
    L.ac = a.id;
    a.state = 'lift';
    a.below = false;
    a.order = null;
    a.why = '';
    return true;
  }
  /* an aircraft below calls an elevator down for itself */
  function call(S, a) {
    const L = S.lift[a.order.to];
    if (!L) {
      a.order = null;
      return false;
    }
    if (L.phase !== 'idle' || !free(S, L.id, a)) {
      a.order.why = 'occupied';
      return false;
    }
    if (L.down) {
      a.order.why = 'out of order';
      return false;
    }
    L.phase = 'lower';
    L.until = S.t + (L.sec = liftSec(S));
    L.ac = a.id;
    a.call = L.id;
    a.order = null;
    return true;
  }
  function lifts(S) {
    for (const id in S.lift) {
      const L = S.lift[id];
      if (L.phase === 'idle' || S.t < L.until) continue;
      const a = L.ac === null ? null : S.ac[L.ac];
      if (L.phase === 'lower') {
        if (a && a.state === 'lift') {
          L.phase = 'stow';
          L.until = S.t + K.STOW;
        } else if (a && a.state === 'hangar' && a.call === id) {
          a.state = 'lift';
          a.call = null;
          a.bay = -1;
          put(a, id);
          L.phase = 'load';
          L.until = S.t + K.STOW;
        } else {
          L.ac = null;
          L.phase = 'raise';
          L.until = S.t + (L.sec = liftSec(S));
        }
      } else if (L.phase === 'stow') {
        a.state = 'hangar';
        a.at = null;
        a.bay = freeBay(S, id);
        say(S, `${a.modex} is in the hangar`);
        L.ac = null;
        L.phase = 'raise';
        L.until = S.t + (L.sec = liftSec(S));
        /* whoever waits below for this elevator rides it up at once */
        let w = null;
        for (const o of S.ac)
          if (o.state === 'hangar' && o.order && !o.order.hold && o.order.to === id && (!w || o.order.n < w.order.n))
            w = o;
        if (w) {
          w.state = 'lift';
          w.bay = -1;
          w.order = null;
          put(w, id);
          L.ac = w.id;
          L.phase = 'load';
          L.until = S.t + K.STOW;
        }
      } else if (L.phase === 'load') {
        L.phase = 'raise';
        L.until = S.t + (L.sec = liftSec(S));
      } else {
        L.phase = 'idle';
        L.ac = null;
        if (a && a.state === 'lift') {
          a.state = 'parked';
          put(a, id);
          say(S, `${a.modex} is on deck, ${DECK.nodes[id].name.toLowerCase()}`);
          if (a.after) {
            const to = a.after;
            a.after = null;
            order(S, a.id, to, { keep: true });
          }
        }
      }
    }
  }

  /* try to start what an aircraft was told to do; false: it waits (a.order.why says for what) */
  function attempt(S, a) {
    if (!a.order || a.order.hold || a.burn) return false;
    if (a.state === 'hangar') return call(S, a);
    if (a.state !== 'parked' && a.state !== 'hookup' && a.state !== 'ready') return false;
    /* (it stands there already: nothing to do — and never by way of the place behind the catapult) */
    if (a.at === a.order.to) {
      a.order = null;
      return false;
    }
    const r = route(S, a, a.order.to, true);
    if (!r.mv) {
      a.order.why = r.why;
      /* who is in the way, by their ids: for the player */
      a.order.by = (r.by || []).map(o => o.id);
      return false;
    }
    begin(S, a, r.mv, r.goal);
    return true;
  }

  /* --- commands --- */
  function strike(S, a) {
    if (a.state === 'hangar') return { ok: false, why: 'already in the hangar' };
    if (a.hung > 0 || a.hang) {
      /* (asked while it was still in the air: it stays where it lands, or goes to the spot it was given before) */
      if (a.after === 'HANGAR') a.after = null;
      return { ok: false, why: 'hung weapon, park it at the deck edge first' };
    }
    if (!room(S)) return { ok: false, why: 'the hangar is full' };
    if (!onDeck(a) || a.state === 'rollout' || a.state === 'trapped') {
      a.after = 'HANGAR';
      return { ok: true, later: true };
    }
    a.below = true;
    a.after = null;
    if (a.state === 'moving') {
      if (DECK.nodes[a.move.to].kind === 'lift') a.order = null;
      else
        turnTo(
          S,
          a,
          halted(S, a, () => liftFrom(S, a))
        );
      return { ok: true };
    }
    if (kindAt(a) === 'lift' && !S.lift[a.at].down) {
      a.order = null;
      lower(S, a);
      return { ok: true };
    }
    a.order = { to: liftFrom(S, a), n: S.seq++, why: '' };
    attempt(S, a);
    return { ok: true };
  }
  /* has it nothing to do: it stands somewhere and no order of any kind is left */
  const idle = a =>
    ((a.state === 'parked' && !!a.at) || a.state === 'hookup' || a.state === 'ready' || a.state === 'hangar') &&
    !a.order &&
    !a.below &&
    !a.call &&
    !a.after;
  /* The helicopter with supplies can be sent to another spot from the moment the deck is told until it is down (the user,
     2027-01-02); one nobody sends lands where it was going to */
  const guided = (S, a) => !!(a.helo && S.helo && S.helo.ac === a.id && S.helo.told && S.helo.state === 'due');
  function guide(S, a, to) {
    const H = S.helo;
    if (!guided(S, a)) return { ok: false, why: 'the supply helicopter takes no orders' };
    if (to !== H.plan && !pad(S, a, to))
      return { ok: false, why: to === 'HANGAR' ? 'it unloads on deck' : 'no room for its rotor there' };
    over(S, a, to, H.at);
    H.place = to;
    H.late = false;
    return { ok: true, later: true };
  }
  /* a helicopter that is due at `at` is to land on `to`: near by already, it has to get over there first (`slide`: when it is) */
  function over(S, a, to, at) {
    const P = DECK.nodes[a.above || DECK.era.pads[0]],
      Q = DECK.nodes[to];
    if (P !== Q) a.slide = S.t < at - K.OVER.from ? 0 : S.t + K.OVER.s + Math.hypot(P.x - Q.x, P.y - Q.y) / K.OVER.by;
    a.above = to;
  }
  /* Send an aircraft to a place; 'HANGAR': below, by the elevator it reaches soonest.
     opt.then: after what it is doing now — it is kept in `queue` and given when the aircraft has come to rest. */
  function order(S, id, to, opt) {
    const a = S.ac[id];
    if (!a) return { ok: false, why: 'no such aircraft' };
    if (a.helo) return guide(S, a, to);
    if (GONE[a.state]) return { ok: false, why: 'not on board' };
    if (a.burn) return { ok: false, why: 'on fire' };
    const P = DECK.nodes[to];
    if (to !== 'HANGAR' && (!P || !P.place || P.kind === 'trap')) return { ok: false, why: 'no such spot' };
    if (heli(a)) {
      if (P && P.kind === 'cat') return { ok: false, why: 'takes off from where it stands' };
      if (a.state === 'spool') return { ok: false, why: 'taking off' };
      if (a.state === 'hover') {
        /* (below: once it is down) */
        if (to === 'HANGAR') {
          a.queue = ['HANGAR'];
          return { ok: true, later: true };
        }
        if (!SERVED[P.kind]) return { ok: false, why: `cannot land on ${P.name}` };
        a.found = false;
        if (!keptFor(S, to, a)) over(S, a, to, a.eta);
      }
    }
    if (opt && opt.then && !(idle(a) && !a.queue.length)) {
      if (a.queue.length >= K.QUEUE) return { ok: false, why: 'the order queue is full' };
      a.queue.push(to);
      return { ok: true, queued: true };
    }
    if (a.state === 'lift') return { ok: false, why: 'on the elevator' };
    if (!(opt && opt.keep)) a.queue = [];
    if (to === 'HANGAR') return strike(S, a);
    a.below = false;
    a.call = null;
    if (a.state === 'hangar') {
      /* up by the elevator named, or by the one nearest to where it is wanted */
      a.after = null;
      if (P.kind === 'lift') a.order = { to, n: S.seq++, why: '' };
      else {
        a.order = { to: liftTo(S, a, to), n: S.seq++, why: '' };
        a.after = to;
      }
      attempt(S, a);
      return { ok: true };
    }
    if (!onDeck(a) || a.state === 'rollout' || a.state === 'trapped') {
      /* still in the air, or not yet unhooked: where it goes once it is down */
      const o = keptFor(S, to, a);
      if (o) return { ok: false, why: `${P.name} is reserved for ${o.modex}` };
      a.after = to;
      return { ok: true, later: true };
    }
    if (a.at === to) {
      a.order = null;
      return { ok: true };
    }
    /* told again to go where it is going: one that has an order left over when it arrives would wait on its
       catapult for a way to where it stands, or back off it to the place behind */
    if (a.state === 'moving' && a.move.to === to) {
      a.order = null;
      return { ok: true };
    }
    if (a.state === 'moving') return { ok: true, turned: turnTo(S, a, to) };
    a.order = { to, n: S.seq++, why: '' };
    attempt(S, a);
    return { ok: true };
  }
  function cancel(S, id) {
    const a = S.ac[id];
    if (!a) return;
    a.order = null;
    a.queue = [];
    a.after = null;
    a.below = false;
    a.call = null;
  }
  /* Hold an aircraft: one under way stops where it is, one that waits for its way stays put. Again: it goes on.
     → true if it is held now */
  function hold(S, id) {
    const a = S.ac[id];
    if (!a || a.helo) return false;
    if (a.state === 'moving') {
      /* where it was going in the end: the catapult, not the place behind it where it would have waited */
      const to = a.order ? a.order.to : a.move.to;
      stop(S, a);
      a.order = { to, n: S.seq++, why: 'held', hold: true };
      return true;
    }
    if (!a.order) return false;
    a.order.hold = !a.order.hold;
    a.order.why = a.order.hold ? 'held' : '';
    if (!a.order.hold) attempt(S, a);
    return !!(a.order && a.order.hold);
  }
  /* serve this one before the others (again: no longer) */
  function prefer(S, id) {
    const a = S.ac[id];
    if (a) a.first = !a.first;
  }

  /* --- collisions --- */
  const pairKey = (a, b) => (a.id < b.id ? a.id + '|' + b.id : b.id + '|' + a.id);
  const pa = {},
    pb = {};
  /* who will run into whom in the next seconds if nobody is held: [{ a, b, in }] */
  function conflicts(S) {
    const out = [],
      on = S.ac.filter(onDeck),
      done = {};
    for (const a of on) {
      if (a.state !== 'moving') continue;
      for (const o of on) {
        if (o === a || o.state === 'stroke' || o.state === 'rollout') continue;
        const key = pairKey(a, o);
        if (done[key] || S.touch[key]) continue;
        done[key] = 1;
        const R = TYPES[a.type].reach + TYPES[o.type].reach;
        for (let k = 0.5; k <= K.WARN; k += 0.5) {
          ROUTE.poseAt(a.move, S.t + k - a.move.t0, pa);
          if (o.move) ROUTE.poseAt(o.move, S.t + k - o.move.t0, pb);
          else {
            pb.x = o.x;
            pb.y = o.y;
            pb.h = o.h;
          }
          const dx = pa.x - pb.x,
            dy = pa.y - pb.y;
          if (dx * dx + dy * dy > R * R) continue;
          if (meet(a, pa, 0, o, pb, o.move ? 0 : o.spread, 0.15)) {
            out.push({ a: a.id, b: o.id, in: k });
            break;
          }
        }
      }
    }
    return out;
  }
  function crunch(S, a, o) {
    S.touch[pairKey(a, o)] = 1;
    S.score.crunches++;
    say(S, `COLLISION: ${a.modex} and ${o.modex}, both need repair`, 'bad');
    for (const x of [a, o]) {
      if (x.state === 'moving') stop(S, x);
      x.order = null;
      x.queue = [];
      x.after = null;
      x.below = false;
      x.down = { kind: 'major', left: K.FIX.crunch, what: 'collision damage' };
    }
    /* it has happened: no longer a warning */
    S.warn = S.warn.filter(w => w.a !== a.id && w.b !== a.id && w.a !== o.id && w.b !== o.id);
  }
  /* do two that stand there touch: asked of their boxes first, as that is far quicker, then of their true shapes */
  const meet = (a, p, sa, b, q, sb, pad) =>
    GEOM.touch(TYPES.foot(a.type, p.x, p.y, p.h, sa, pad), TYPES.foot(b.type, q.x, q.y, q.h, sb, pad)) &&
    GEOM.touch(TYPES.slim(a.type, p.x, p.y, p.h, sa, pad), TYPES.slim(b.type, q.x, q.y, q.h, sb, pad));
  function collide(S) {
    const on = S.ac.filter(onDeck),
      near = (a, b) => meet(a, a, a.spread, b, b, b.spread, 0);
    for (const key in S.touch) {
      const [i, j] = key.split('|'),
        a = S.ac[i],
        b = S.ac[j];
      if (!onDeck(a) || !onDeck(b) || !near(a, b)) delete S.touch[key];
    }
    for (const a of on) {
      if (a.state !== 'moving') continue;
      for (const o of on) {
        if (o === a || o.state === 'stroke' || o.state === 'rollout') continue;
        if (o.state === 'moving' && o.id < a.id) continue;
        const R = TYPES[a.type].reach + TYPES[o.type].reach,
          dx = a.x - o.x,
          dy = a.y - o.y;
        if (dx * dx + dy * dy > R * R || S.touch[pairKey(a, o)]) continue;
        if (!near(a, o)) continue;
        crunch(S, a, o);
        break;
      }
    }
  }

  /* --- the crews --- */
  /* How practiced the crews are (a deployment's: js/campaign.js, `S.skill`: { fuel, arm, fix, tug, cat, land }, 0 … 3):
     how many times as fast as on the first day */
  const LEARN = { fuel: 0.12, arm: 0.12, fix: 0.15, tug: 0.2, cat: 0.15, land: 0.15 };
  const speed = (S, kind) => 1 + ((S.skill && S.skill[kind]) || 0) * (LEARN[kind] || 0);

  const served = a => a.state === 'parked' && SERVED[kindAt(a)] === 1;
  /* is it too near the fire for anybody to work on it */
  const nearFire = (S, a) => {
    if (!S.fire) return false;
    const f = S.ac[S.fire.ac];
    return Math.hypot(a.x - f.x, a.y - f.y) <= K.NEAR;
  };
  function wants(S, a, kind) {
    if (kind === 'hangar') return a.state === 'hangar' && !!a.down;
    /* one that burns: the crash crew (the deck's repair team) and nobody else, wherever it stands */
    if (a.burn) return kind === 'fix';
    /* a weapon that did not release: the red shirts make it safe, at the edge only, before anybody else comes */
    if (a.hung > 0) return kind === 'arm' && a.state === 'parked' && kindAt(a) === 'spot' && !nearFire(S, a);
    if (!served(a) || nearFire(S, a)) return false;
    if (kind === 'fix') return !!a.down && a.down.kind === 'minor';
    if (!(a.event || a.spare) || (a.down && a.down.kind === 'major')) return false;
    return kind === 'fuel' ? a.fuel < K.FULL - 1e-6 : a.arm < 1 - 1e-6;
  }
  /* where a team is now → out { x, y }; null for the hangar's */
  function teamAt(S, team, out) {
    if (team.x === null) return null;
    const f = team.t1 > team.t0 ? clamp((S.t - team.t0) / (team.t1 - team.t0), 0, 1) : 1;
    out = out || {};
    out.x = lerp(team.fx, team.x, f);
    out.y = lerp(team.fy, team.y, f);
    return out;
  }
  const here = {};
  /* a team is sent to an aircraft (it walks there, then sets up), or let go where it stands */
  function send(S, kind, team, a) {
    team.ac = a ? a.id : null;
    if (team.x === null) {
      team.until = a ? S.t + K.RIG : 0;
      return;
    }
    teamAt(S, team, here);
    team.fx = here.x;
    team.fy = here.y;
    team.t0 = team.t1 = S.t;
    team.x = here.x;
    team.y = here.y;
    team.until = 0;
    if (!a) return;
    const c = Math.cos(a.h),
      n = Math.sin(a.h),
      post = POST[kind];
    team.x = a.x + post[0] * c - post[1] * n;
    team.y = a.y + post[0] * n + post[1] * c;
    team.t1 = S.t + Math.hypot(team.x - team.fx, team.y - team.fy) / (K.WALK * weather(S).work * speed(S, kind));
    team.until = team.t1 + K.RIG;
  }
  function crews(S) {
    const work = weather(S).work;
    for (const kind in S.crew) {
      const teams = S.crew[kind];
      /* whoever has lost its aircraft is free where it stands */
      for (const team of teams) if (team.ac !== null && !wants(S, S.ac[team.ac], kind)) send(S, kind, team, null);
      /* the aircraft that wait: what the player put first, then by the launch they fly in, then as they stand in
         the list — each gets the free team that is nearest to it */
      if (teams.some(t => t.ac === null)) {
        const busy = teams.map(t => t.ac),
          rank = o => (o.burn || o.hung > 0 ? -100 : 0) + (o.first ? 0 : 100) + (o.event || 50),
          waiting = S.ac.filter(o => !busy.includes(o.id) && wants(S, o, kind)).sort((a, b) => rank(a) - rank(b));
        for (const a of waiting) {
          let best = null,
            bd = Infinity;
          for (const team of teams) {
            if (team.ac !== null) continue;
            const at = teamAt(S, team, here),
              d = at ? Math.hypot(a.x - at.x, a.y - at.y) : 0;
            if (d < bd) {
              bd = d;
              best = team;
            }
          }
          if (!best) break;
          send(S, kind, best, a);
        }
      }
      for (const team of teams) {
        if (team.ac === null || S.t < team.until) continue;
        const a = S.ac[team.ac],
          rate = kind === 'hangar' ? speed(S, 'fix') : work * speed(S, kind);
        if (a.burn) {
          S.fire.left -= DT;
          if (S.fire.left <= 0) out(S);
        } else if (kind === 'fuel') a.fuel = Math.min(K.FULL, a.fuel + K.PUMP * DT * rate);
        else if (kind === 'arm' && a.hung > 0) {
          a.hung -= (DT / K.SAFE) * rate;
          if (a.hung <= 0) {
            a.hung = 0;
            say(S, `${a.modex}: weapon made safe`, 'ok');
          }
        } else if (kind === 'arm') {
          a.arm = Math.min(1, a.arm + (DT / K.ARM) * rate);
          /* (the steps add up to a hair less than one) */
          if (a.arm >= 1 - 1e-6) a.had = '';
        } else {
          a.down.left -= DT * rate;
          if (a.down.left <= 0) {
            a.down = null;
            a.dead = false;
            say(S, `${a.modex} is repaired`, 'ok');
          }
        }
      }
    }
  }

  /* --- the pilots --- */
  /* Five minutes before a launch's window opens its pilots man up; a spare is manned with the first of them. An
     aircraft with nobody in it is towed and cannot be launched. */
  /* one whose pilot is another now: whoever sat in it has left (not out of one that rolls or flies: once it stands) */
  function leave(S, a) {
    if (a.pilot && a.brief > S.t && ['parked', 'hangar', 'hookup', 'ready'].includes(a.state)) a.pilot = false;
  }
  function manUp(S) {
    let any = false;
    for (const a of S.ac) leave(S, a);
    for (const ev of S.events) {
      if (S.t < ev.open - K.MANUP) continue;
      if (!ev.alert) any = true;
      if (S.manned[ev.n]) continue;
      S.manned[ev.n] = 1;
      if (S.t > 0 && !ev.alert && S.ac.some(a => a.event === ev.n && !a.pilot && !GONE[a.state]))
        say(S, `Pilots are boarding for launch ${no(ev)}`);
    }
    /* (a spare that was taken for an urgent flight is the spare again when that is over) */
    for (const a of S.ac)
      if (a.lent && !a.event && !GONE[a.state] && a.state !== 'rollout') {
        a.lent = false;
        if (!S.ac.some(isSpare)) a.spare = true;
      }
    for (const a of S.ac)
      if (!a.pilot && !(a.brief > S.t) && !GONE[a.state] && ((a.event && S.manned[a.event]) || (a.spare && any)))
        a.pilot = true;
  }
  /* One that has landed and cannot go yet where it was told stands on the landing area: it says why, or the order seems lost */
  function slow(S) {
    for (const a of S.ac) {
      if (!a.asked) continue;
      if (!a.order || a.state !== 'parked') a.asked = 0;
      else if (S.t - a.asked >= 6) {
        a.asked = 0;
        const to = a.order.to,
          o = S.ac.find(o => o !== a && (o.at === to || (o.move && o.move.to === to))),
          why =
            a.order.why === 'occupied' && o
              ? `${DECK.nodes[to].name} is taken by ${o.modex}`
              : a.order.why === 'tractor'
                ? 'no free tug'
                : `the path to ${DECK.nodes[to].name} is blocked`;
        say(S, `${a.modex} waits on the landing area: ${why}`, 'warn');
      }
    }
  }
  /* There is always a spare while there is somebody to be one and something left to launch (the user, twice: theirs was gone — on
     an urgent flight, badly damaged, or there was none from the start — and one that had just landed stood idle) */
  const isSpare = a => a.spare && !GONE[a.state] && !(a.down && a.down.kind === 'major');
  function reserve(S) {
    if (!S.missions || S.transit || S.box || S.ac.some(isSpare)) return;
    const a = MISSION.reserve(S);
    if (!a) return;
    makeSpare(S, a);
    S.named = true;
    say(S, `${a.modex} is the spare aircraft now`, 'ok');
  }
  function makeSpare(S, a) {
    for (const o of S.ac) o.spare = o.lent = false;
    a.spare = true;
    MISSION.fitOut(S, a);
  }
  /* the player says which one it is to be */
  const maySpare = (S, a) => !!S.missions && !S.transit && !a.spare && !a.helo && MISSION.free(S, a);
  function spare(S, id) {
    const a = S.ac[id];
    if (!a || !maySpare(S, a)) return { ok: false, why: 'it cannot be the spare' };
    makeSpare(S, a);
    return { ok: true };
  }
  /* the orders kept for later: the next one is given when the aircraft has come to rest — one to a catapult only
     once the aircraft is fit to fly */
  function queued(S) {
    for (const a of S.ac) {
      if (!a.queue.length || !idle(a)) continue;
      const P = DECK.nodes[a.queue[0]];
      if (P && P.kind === 'cat' && (a.event || a.spare) && !(fit(a) && a.pilot)) continue;
      order(S, a.id, a.queue.shift(), { keep: true });
    }
  }

  /* --- the air --- */
  /* the tally of the recovery an aircraft belongs to */
  function recOf(S, a) {
    const n = Math.max(0, a.rec);
    return S.recs[n] || (S.recs[n] = { n, traps: 0, waveoffs: 0, bolters: 0, diverts: 0, tanked: 0, size: 0 });
  }
  /* the event whose tanker is overhead now with something left to give, or null */
  function tanker(S) {
    for (const ev of S.events) {
      const t = ev.tanker === null ? null : S.ac[ev.tanker];
      if (t && t.state === 'airborne' && t.flew === ev.n && ev.give >= K.SIP - 1e-6) return ev;
    }
    return null;
  }
  /* the end of the stack: after everybody who is due, and not before `t` */
  function behind(S, a, t) {
    let last = 0;
    for (const o of S.ac) if (o !== a && (o.state === 'inbound' || o.state === 'final')) last = Math.max(last, o.eta);
    return Math.max(t, last + K.GAP);
  }
  /* to the tanker, if one is overhead: it comes back to the end of the stack with fuel for three more passes */
  function refuel(S, a) {
    const ev = tanker(S);
    if (!ev) return false;
    ev.give -= K.SIP;
    a.fuel += K.SIP;
    a.eta = behind(S, a, S.t + K.TANKING);
    a.state = 'inbound';
    S.score.tanked++;
    recOf(S, a).tanked++;
    say(S, `${a.modex} is refueling from tanker ${S.ac[ev.tanker].modex}, lands at ${clockText(a.eta)}`, 'warn');
    return true;
  }
  function around(S, a) {
    a.passes++;
    a.fuel -= K.PASS;
    if (a.fuel < K.BINGO) {
      if (refuel(S, a)) return;
      a.state = 'diverted';
      S.score.diverts++;
      recOf(S, a).diverts++;
      say(S, `${a.modex} is low on fuel, no tanker with fuel in the air: diverted ashore`, 'bad');
      return;
    }
    a.eta = behind(S, a, S.t + K.AROUND);
    a.state = 'inbound';
  }
  function decide(S, a) {
    if (S.mob > S.t) {
      /* nobody lands during the search: the whole stack comes that much later, and burns fuel for it */
      const need = S.mob - S.t + 1;
      for (const o of S.ac) {
        if (o.state !== 'inbound') continue;
        o.eta += need;
        o.fuel = Math.max(0.3, o.fuel - (need / K.DELTA) * K.HOLD);
      }
      say(S, `Landings delayed by the search: ${a.modex} lands at ${clockText(a.eta)}`, 'warn');
      return;
    }
    if (!wod(S).ok) {
      S.score.waveoffs++;
      S.row.now = 0;
      recOf(S, a).waveoffs++;
      say(S, `${a.modex} waved off: no wind over the deck`, 'bad');
      around(S, a);
      return;
    }
    const by = fouling(S, a);
    if (by.length) {
      S.score.waveoffs++;
      S.row.now = 0;
      recOf(S, a).waveoffs++;
      say(S, `${a.modex} waved off: landing area blocked by ${by.map(o => o.modex).join(', ')}`, 'bad');
      around(S, a);
      return;
    }
    a.state = 'final';
    a.lock = a.eta + K.ROLL + 1;
  }
  /* A spare on a catapult takes the place of the listed aircraft that is least ready — one that is down (for the
     hangar before all), else one that still lacks fuel or weapons — and that one is the spare from then on. With
     every listed aircraft fit there is nobody to stand in for. */
  function standIn(S, a) {
    const need = b => (b.down ? (b.down.kind === 'major' ? 3 : 2) : fit(b) ? 0 : 1);
    /* for one with the same weapons whose mission it flies well; failing that for one that is damaged and will not make it, though it
       is not made for that mission or carries the wrong weapons: worse odds are better than nobody (the user, 2026-12-29: a spare stood on
       the catapult, one of the launch was in repair, and it was not let go) */
    const find = any => {
      let best = null;
      for (const b of S.ac) {
        if (!b.event || flown(b) || kindAt(b) === 'cat' || !need(b)) continue;
        if (S.missions) {
          const fits = MISSION.suits((MISSION.of(S, b) || {}).kind, a.type);
          if (!any && (MISSION.wants(S, b) !== a.load || fits < 0.9)) continue;
          if (any && (!(fits > 0) || !b.down || (b.down.kind !== 'major' && S.t < S.events[b.event - 1].open)))
            continue;
          if (any && S.events[b.event - 1].open > S.t + 60) continue;
        }
        if (!best || b.event < best.event || (b.event === best.event && need(b) > need(best))) best = b;
      }
      return best;
    };
    const best = find() || (S.missions ? find(true) : null);
    if (!best) return;
    a.event = best.event;
    a.plan = best.plan;
    a.sorties = best.sorties;
    a.spare = false;
    best.event = 0;
    best.plan = best.sorties = null;
    best.spare = true;
    MISSION.swap(S, a, best);
    for (const ev of S.events) if (ev.tanker === best.id && ev.n >= a.event) ev.tanker = a.id;
    say(S, `Spare ${a.modex} replaces ${best.modex}`, 'ok');
  }

  /* --- the player's own helicopters (twice a second) --- */
  function rotors(S) {
    for (const a of S.ac) {
      if (!heli(a)) continue;
      if (a.state === 'parked') spool(S, a);
      else if (a.state === 'hover') touchDown(S, a);
    }
  }
  /* it takes off where it stands, as soon as it is fit, its time has come and its rotor has room */
  function spool(S, a) {
    a.why = '';
    if (!a.event || flown(a) || a.order || a.below || a.burn || a.down || !fit(a) || !a.pilot || !served(a)) return;
    const ev = S.events[a.event - 1];
    if (S.t < ev.open) {
      a.why = 'waiting for the launch window';
      return;
    }
    const o = crowded(S, a, a, K.SPOOL * 1.8);
    if (o) {
      a.why = `rotor blocked by ${o.modex}`;
      return;
    }
    a.state = 'spool';
    a.spread = 1;
    a.until = S.t + K.SPOOL / weather(S).work;
  }
  function liftOff(S, a) {
    const ev = S.events[a.event - 1],
      late = S.t > ev.close;
    a.state = 'airborne';
    a.at = null;
    a.mine = false;
    a.flew = a.event;
    a.t0 = S.t;
    if (ev.back !== null) a.rec = ev.n;
    S.score[late ? 'late' : 'onTime']++;
    ev.score[late ? 'late' : 'onTime']++;
    say(S, `${a.modex} took off` + (late ? ' (late)' : ''), 'ok');
    S.sorties[a.type] = (S.sorties[a.type] || 0) + 1;
    MISSION.launched(S, a);
  }
  /* can a helicopter come down there: a spot that is free, with room for the rotor */
  function pad(S, a, id) {
    const P = DECK.nodes[id];
    return !!P && SERVED[P.kind] === 1 && free(S, id, a) && !crowded(S, a, P, K.SEEK);
  }
  /* It is back: it lands on the spot it was promised, else on one it finds itself, and hovers until there is one */
  function touchDown(S, a) {
    if (S.t < a.eta - K.SEEK) return;
    if (a.after && a.found && !pad(S, a, a.after)) a.after = null;
    if (!a.after) {
      const n = S.ac.filter(o => o.state === 'inbound' || o.state === 'final').some(o => o.eta - S.t < 150),
        track = c => S.ac.some(o => (o.move ? o.move.to : o.at) === c || (o.order && o.order.to === c));
      a.after =
        DECK.era.pads.find(
          id =>
            !(n && DECK.nodes[id].kind === 'pack') &&
            !(DECK.nodes[id].kind === 'bow' && track(DECK.nodes[id].track)) &&
            pad(S, a, id)
        ) || null;
      a.found = !!a.after;
      if (a.after) over(S, a, a.after, a.eta);
    }
    if (S.t < Math.max(a.eta, a.slide || 0)) return;
    if (a.after && pad(S, a, a.after)) {
      put(a, a.after);
      a.after = a.above = null;
      a.found = false;
      a.state = 'settle';
      a.spread = 1;
      a.until = S.t + K.SETTLE;
      a.passes = 0;
      S.score.traps++;
      recOf(S, a).traps++;
      say(S, `${a.modex} landed on ${DECK.nodes[a.at].name}`, 'ok');
      if (flown(a)) a.event = listed(a, a.flew);
      MISSION.turn(S, a);
      return;
    }
    if (!a.passes) {
      a.passes = 1;
      say(
        S,
        `${a.modex} cannot land: ${a.after ? DECK.nodes[a.after].name + ' is blocked' : 'no spot has room for its rotor'}`,
        'bad'
      );
    }
    if (a.fuel < K.BINGO) {
      a.state = 'diverted';
      a.after = null;
      S.score.diverts++;
      recOf(S, a).diverts++;
      say(S, `${a.modex} is low on fuel: diverted ashore`, 'bad');
    }
  }

  function advance(S, a) {
    switch (a.state) {
      case 'parked':
        if (a.below && !a.order && kindAt(a) === 'lift' && S.t >= a.until) lower(S, a);
        break;
      case 'moving': {
        const tau = S.t - a.move.t0;
        if (tau < a.move.total) {
          ROUTE.poseAt(a.move, tau, a);
          break;
        }
        const to = a.move.to;
        put(a, to);
        unhook(S, a);
        a.move = null;
        if (a.order && a.order.to === to) a.order = null;
        /* one that has landed and does not fly again: its pilot gets out where it first stops */
        if (a.pilot && a.rec >= 0 && !a.event && !a.spare) a.pilot = false;
        if (DECK.nodes[to].kind === 'cat') {
          a.state = 'hookup';
          a.until = hookedUp(S, a);
          unfold(S, a);
        } else {
          a.state = 'parked';
          if (DECK.nodes[to].kind === 'lift') a.until = S.t + K.TUG.off;
        }
        break;
      }
      case 'hookup':
        if (S.t < a.until) break;
        a.state = 'ready';
        dud(S, a);
        break;
      case 'ready': {
        if (a.order) break;
        if (a.down) a.why = 'needs repair';
        else if (a.fuel < K.FULL - 1e-6) a.why = 'not fueled';
        else if (a.arm < 1 - 1e-6) a.why = 'no weapons';
        else {
          if (!a.event && a.spare) standIn(S, a);
          a.why = !a.event
            ? a.spare
              ? 'no aircraft to replace'
              : 'not on the launch list'
            : a.pilot
              ? ''
              : 'no pilot';
        }
        if (a.why) break;
        if (!a.spread) {
          const o = unfold(S, a);
          if (o) {
            a.why = `wings blocked by ${o.modex}`;
            break;
          }
        }
        const ev = S.events[a.event - 1];
        if (S.t < ev.open) {
          a.why = ev.hold ? 'on alert' : 'waiting for the launch window';
          break;
        }
        if (S.mob > S.t) {
          a.why = 'man overboard, no launches';
          break;
        }
        if (S.catDown[a.at] > S.t) {
          a.why = 'catapult out of order';
          break;
        }
        if (!wod(S).ok) {
          a.why = 'no wind over the deck';
          break;
        }
        const o = trackFouled(S, a);
        if (o) {
          a.why = `track blocked by ${o.modex}`;
          break;
        }
        a.state = 'stroke';
        a.t0 = S.t;
        a.flew = a.event;
        /* it comes back in this shift: with its event's recovery */
        if (ev.back !== null) a.rec = ev.n;
        if (S.t <= ev.close) {
          S.score.onTime++;
          ev.score.onTime++;
        } else {
          S.score.late++;
          ev.score.late++;
        }
        break;
      }
      case 'stroke': {
        const cat = DECK.cats[a.at],
          f = (S.t - a.t0) / K.STROKE,
          s = Math.min(1, f) * Math.min(1, f);
        a.x = cat.x + (cat.ex - cat.x) * s;
        a.y = cat.y + (cat.ey - cat.y) * s;
        if (f >= 1) {
          S.cat[a.at] = S.t + K.RESET / speed(S, 'cat');
          const late = a.t0 > S.events[a.event - 1].close;
          say(S, `${a.modex} launched from catapult ${cat.n}` + (late ? ' (late)' : ''), 'ok');
          a.emerg = false;
          a.state = 'airborne';
          a.at = null;
          /* (whatever was asked of it before it flew is done with; what is asked while it comes in is not: the crews once undid it) */
          a.mine = false;
          S.sorties[a.type] = (S.sorties[a.type] || 0) + 1;
          MISSION.launched(S, a);
        }
        break;
      }
      case 'spool':
        if (S.t < a.until) break;
        liftOff(S, a);
        break;
      case 'settle':
        if (S.t < a.until) break;
        a.state = 'parked';
        a.spread = 0;
        if (a.pilot && !a.event) a.pilot = false;
        break;
      case 'hover':
        a.fuel -= K.BURN * DT;
        break;
      case 'inbound':
        a.fuel -= K.BURN * DT;
        if (S.marshal) {
          /* the holding pattern: it comes no nearer, and burns fuel as for the stack's wait — until it has only
             enough left to come in, when it leaves the pattern by itself; one on emergency fuel never joins */
          if (!a.emerg && !a.bingo && a.fuel - (K.HOLD / K.DELTA) * DT > K.BINGO + 0.25) {
            a.eta += DT;
            a.fuel -= (K.HOLD / K.DELTA) * DT;
          } else if (!a.emerg && !a.bingo) {
            a.bingo = true;
            say(S, `${a.modex} is low on fuel and has to land at ${clockText(a.eta)}`, 'bad');
          }
        }
        if (S.t >= a.eta - K.DECIDE) decide(S, a);
        break;
      case 'final':
        a.fuel -= K.BURN * DT;
        if (S.t < a.eta) break;
        /* (once an aircraft at most: a diversion is never the dice's doing alone) */
        if (!a.bolted && (typeof a.miss === 'boolean' ? a.miss : chance(S) < weather(S).bolter)) {
          a.bolted = 1;
          S.score.bolters++;
          recOf(S, a).bolters++;
          say(S, `${a.modex} bolter, going around`, 'warn');
          around(S, a);
          break;
        }
        a.state = 'rollout';
        a.t0 = S.t;
        a.spread = 1;
        a.h = DECK.LA.h;
        a.x = DECK.LA.touch;
        a.y = DECK.LA.y(a.x);
        break;
      case 'rollout': {
        const f = Math.min(1, (S.t - a.t0) / K.ROLL),
          s = 1 - (1 - f) * (1 - f);
        a.x = DECK.LA.touch + (DECK.nodes.T.x - DECK.LA.touch) * s;
        a.y = DECK.LA.y(a.x);
        if (f >= 1) {
          put(a, 'T');
          a.state = 'trapped';
          a.until = S.t + K.FOLD / speed(S, 'land');
          S.score.traps++;
          S.row.now++;
          S.row.best = Math.max(S.row.best, S.row.now);
          recOf(S, a).traps++;
          say(S, `${a.modex} landed`, 'ok');
          /* back from the launch it was listed for: now it is listed for its next one, if it has one */
          if (flown(a)) a.event = listed(a, a.flew);
          MISSION.turn(S, a);
          if (a.gripe) {
            a.down = { kind: a.gripe.kind, left: K.FIX[a.gripe.kind], what: a.gripe.what };
            a.gripe = null;
            const how = a.down.kind === 'major' ? 'in the hangar' : 'on deck';
            say(S, `${a.modex} needs repair ${how}: ${a.down.what}`, 'warn');
          }
          if (a.tire) {
            /* it stands in the wires until a tractor can take it, and does not run */
            a.tire = false;
            a.dead = true;
            a.until = S.t + K.TIRE / speed(S, 'land');
            if (!a.down) a.down = { kind: 'minor', left: K.FIX.minor, what: 'burst tire' };
            say(S, `${a.modex} burst a tire on landing. A tug can move it in ${clockText(a.until - S.t)}`, 'bad');
          }
          if (a.hang) {
            a.hang = false;
            a.hung = 1;
            say(S, `${a.modex} landed with a hung weapon. Park it at the deck edge`, 'bad');
          }
        }
        break;
      }
      case 'trapped':
        if (S.t < a.until) break;
        a.state = 'parked';
        a.spread = 0;
        if (a.after) {
          const to = a.after;
          a.after = null;
          const r = order(S, a.id, to, { keep: true });
          if (!r.ok)
            say(S, `${a.modex} cannot go to ${to === 'HANGAR' ? 'the hangar' : DECK.nodes[to].name}: ${r.why}`, 'warn');
          else a.asked = S.t;
        }
        break;
    }
  }

  function points(S) {
    const c = S.score;
    c.missed = c.scrub + (S.over ? S.ac.filter(a => a.event && !flown(a)).length : 0);
    c.bonus = S.transit && S.over ? packed(S).filter(g => g.ok).length * 150 : 0;
    c.points =
      c.bonus +
      100 * c.onTime +
      50 * c.late +
      100 * c.traps -
      50 * c.waveoffs -
      250 * c.diverts -
      200 * c.crunches -
      K.SWAP * (c.swaps || 0) -
      100 * c.missed -
      100 * c.lost +
      c.mission -
      300 * c.hits -
      200 * c.down;
    return c;
  }

  /* the event the deck works for: the first whose window is not over and that still has aircraft to send */
  function current(S) {
    for (const ev of S.events)
      if (!ev.hold && S.t <= ev.close && S.ac.some(a => a.event === ev.n && !flown(a))) return ev;
    for (const ev of S.events) if (!ev.hold && S.t <= ev.close) return ev;
    return S.plan && !S.plan.hold ? S.plan : S.events[0];
  }

  /* the deck turns to another launch: who of it still stands below with nothing in it */
  function brief(S) {
    const below = S.ac.filter(a => a.event === S.plan.n && a.state === 'hangar' && !fit(a) && !a.down);
    if (below.length)
      say(
        S,
        `Launch ${no(S.plan)} is next. Bring up ${below.map(a => a.modex).join(', ')} for fuel and weapons`,
        'warn'
      );
  }

  /* The transit: is everybody aboard, and is the deck as it has to be for the way home → [{ name, ok }] */
  function packed(S) {
    const out = [],
      here = S.ac.filter(a => a.state !== 'lost' && a.state !== 'diverted'),
      still = here.every(a => ['parked', 'ready', 'hookup', 'hangar'].includes(a.state) && !a.order),
      guard = DECK.bow.some(c => {
        const a = S.ac.find(o => o.at === c && (o.state === 'ready' || o.state === 'hookup'));
        return a && TYPES[a.type].jet && !a.down && !trackFouled(S, a);
      }),
      clear = Object.keys(S.lift).filter(id => !here.some(a => a.at === id)).length;
    out.push({ name: 'All aircraft aboard', ok: here.length > 0 && here.every(a => !AIR[a.state]) });
    out.push({ name: 'Fighter ready on a bow catapult', ok: guard });
    out.push({ name: 'Two elevators free', ok: clear >= 2 });
    out.push({ name: 'Nothing moving', ok: still });
    return out;
  }
  /* Is there nothing left to launch or to land? '' — there is; 'wait' — not now, but the shift is not over yet: something
     may still come up; 'end' — nothing will. (The user had the deck in order and the shift did not end: it waited for a call
     that nobody knew of.) */
  function quiet(S) {
    if (S.surge || S.box || S.over || S.open || S.fire || S.mob > S.t || S.raid || S.helo) return '';
    for (const a of S.ac) {
      if (a.state === 'lost' || a.state === 'diverted') continue;
      if (AIR[a.state] || away(S, a) || ['stroke', 'spool', 'settle'].includes(a.state) || a.at === 'T') return '';
      const ev = a.event && !flown(a) && S.events[a.event - 1];
      if (ev && (ev.hold || S.t <= ev.end)) return '';
    }
    if (S.transit) return 'end';
    if (S.missions && S.missions.list.some(m => m.state === 'flying')) return '';
    return MISSION.pending(S) || S.troubles.some(T => !T.done && T.kind === 'helo' && T.t < S.limit - 300)
      ? 'wait'
      : 'end';
  }
  function finished(S) {
    /* (that one says itself when it is over: js/surge.js) */
    if (S.surge || S.box) return false;
    if (S.t >= S.limit) return true;
    /* (the player puts the deck in order as long as they like) */
    if (S.transit) return packed(S).every(g => g.ok);
    if (S.open) return false;
    if (S.fire || S.mob || MISSION.pending(S)) return false;
    for (const ev of S.events) if (S.t <= ev.close && S.ac.some(a => a.event === ev.n && !flown(a))) return false;
    for (const id in S.lift) if (S.lift[id].phase !== 'idle') return false;
    for (const a of S.ac) {
      if (a.order || a.below || a.call) return false;
      if (AIR[a.state] || away(S, a)) return false;
      if (a.state === 'parked' && a.at === 'T') return false;
      if (a.state === 'spool' || a.state === 'settle') return false;
      if (a.state === 'moving' || a.state === 'hookup' || a.state === 'stroke' || a.state === 'lift') return false;
      if (a.state === 'ready' && a.event) return false;
    }
    return true;
  }
  function end(S) {
    if (S.over) return;
    S.over = true;
    points(S);
    say(S, 'Shift over');
  }

  /* --- the air plan --- */
  /* the launch an aircraft is listed for after launch `n`: 0 — none */
  const listed = (a, n) => (a.plan && a.plan.find(e => e > n)) || 0;
  /* A shift that was kept by an earlier version of the game: what the rules have come to need since is put into it. Whatever a
     state gains and the rules read without asking belongs here (tests/support/old-shift.json is such a shift) */
  function mend(S) {
    /* (whose deck it is: there was one ship only) */
    if (!S.era) S.era = 'now';
    if (!S.fleet) S.fleet = { n: S.escorts === undefined ? 2 : S.escorts, hits: [] };
    if (!S.sorties) S.sorties = {};
    if (S.row) return S;
    S.row = { now: 0, best: 0 };
    /* (each landing ended in an error for want of it: whoever is down is listed for its next launch) */
    for (const a of S.ac)
      if (['trapped', 'parked', 'moving', 'hangar', 'lift'].includes(a.state) && flown(a)) a.event = listed(a, a.flew);
    return S;
  }
  /* is it in the air on a sortie it comes back from in this shift */
  const away = (S, a) => a.state === 'airborne' && a.rec > 0 && a.rec === a.flew;
  /* when that one is back: with its launch's recovery, or by itself when it took off too late for that */
  const homeAt = (S, a) => {
    const ev = S.events[a.rec - 1];
    if (ev && ev.box) return a.home || a.t0 + SANDBOX.STAY;
    return ev.called ? Math.max(ev.back, a.t0 + K.ALONE + K.CALL) : ev.back;
  };
  /* An event's aircraft are called into the stack: who flies again soonest first, the tanker last, a minute
     apart from the event's time on. Whoever has not flown an event when it ends has missed it. */
  /* what an aircraft comes back with from the sortie it is on */
  function home(S, a) {
    const so = (a.sorties && a.sorties[a.rec]) || {};
    a.fuel = so.fuel !== undefined ? so.fuel : 4.5;
    a.arm = TYPES.arms(a.type, a.load) ? 0 : 1;
    a.had = '';
    a.gripe = so.gripe || null;
    a.tire = !!so.tire;
    a.hang = !!so.hung;
    a.passes = a.bolted = 0;
    a.first = false;
  }
  /* the launch an aircraft that is still in the air has next */
  const nextOf = a => (flown(a) ? listed(a, a.flew) : a.event);
  /* A launch waits for its aircraft when the landings are late: its window closes so much later that the last of them can
     still be made ready (the user: "they want to launch though they are only just landing"). With landings on time nothing
     changes */
  function slip(S, ev) {
    if (ev.alert || ev.hold || S.t > ev.close || ev.open > S.t + 900) return;
    let need = 0;
    for (const a of S.ac)
      if ((a.state === 'inbound' || a.state === 'final') && nextOf(a) === ev.n) need = Math.max(need, a.eta + K.TURN2);
    if (need <= ev.close) return;
    if (ev.due === undefined) ev.due = ev.close;
    const to = Math.min(ev.due + K.SLIP, Math.ceil(need / 30) * 30),
      more = to - ev.close;
    if (more <= 0) return;
    const was = ev.close;
    ev.close = to;
    ev.end += more;
    S.limit += more;
    MISSION.wait(S, ev, was);
    if (ev.told === undefined || to - ev.told >= 60) {
      ev.told = to;
      say(S, `Landings are late, launch ${no(ev)} now closes at ${clockText(to)}`, 'warn');
    }
  }
  /* Another aircraft of that type flies in from shore in place of one that is gone (a surge); one that was diverted comes back itself */
  function arrive(S, a) {
    const lost = a.state === 'lost';
    if (lost) {
      const used = new Set(S.ac.map(o => o.modex));
      while (used.has(a.modex)) a.modex++;
    }
    Object.assign(a, {
      event: 0,
      plan: null,
      sorties: null,
      flew: 0,
      rec: Math.max(0, ...S.events.filter(ev => ev.called).map(ev => ev.n)),
      state: 'inbound',
      at: null,
      off: null,
      move: null,
      order: null,
      queue: [],
      after: null,
      spare: false,
      lent: false,
      down: null,
      gripe: null,
      tire: false,
      hang: false,
      hung: 0,
      dead: false,
      emerg: false,
      bingo: false,
      mine: false,
      pilot: true,
      fuel: 5,
      arm: TYPES.arms(a.type, a.load) ? 0 : 1,
      passes: 0,
      bolted: 0,
      why: '',
    });
    a.eta = slot(S, a, S.t + K.CALL);
    recOf(S, a).size++;
    say(S, `${a.modex} is flying in from shore, lands at ${clockText(a.eta)}`, 'warn');
  }
  function airPlan(S) {
    for (const ev of S.events) slip(S, ev);
    for (const ev of S.events) {
      if (S.t > ev.end)
        for (const a of S.ac) {
          if (a.event !== ev.n || flown(a) || a.state === 'stroke' || a.state === 'spool') continue;
          if (ev.hold) {
            a.event = listed(a, ev.n);
            continue;
          }
          S.score.scrub++;
          ev.score.missed++;
          a.event = listed(a, ev.n);
          say(S, `${a.modex} missed ${ev.alert ? 'its urgent launch' : 'launch ' + no(ev)}`, 'bad');
        }
      if (S.t > ev.end && !ev.shut) {
        ev.shut = true;
        MISSION.closed(S, ev);
      }
      if (ev.back === null || S.t < ev.back - K.CALL) continue;
      /* (who took off when the rest had been called is called alone: the user lost aircraft that stayed in the air for
         good) */
      const all = S.ac.filter(a => away(S, a) && a.rec === ev.n && (!ev.called || S.t >= homeAt(S, a) - K.CALL)),
        stack = all.filter(a => !heli(a));
      if (!all.length && ev.called) continue;
      const at = ev.called ? S.t + K.CALL : ev.back;
      ev.called = true;
      /* (helicopters do not wait for the wires) */
      for (const a of all) {
        if (!heli(a)) continue;
        home(S, a);
        a.eta = at;
        a.state = 'hover';
        a.above = null;
        a.slide = 0;
        recOf(S, a).size++;
        say(S, `${a.modex} is returning, lands at ${clockText(a.eta)}`, 'warn');
      }
      if (!stack.length) continue;
      for (const a of stack) home(S, a);
      /* (who flies again soonest lands first, the tanker last; then the least fuel) */
      const soon = a => listed(a, ev.n) || 99;
      stack.sort(
        (a, b) => (a.id === ev.tanker) - (b.id === ev.tanker) || soon(a) - soon(b) || a.fuel - b.fuel || a.id - b.id
      );
      const t0 = behind(S, null, at);
      stack.forEach((a, i) => {
        a.eta = t0 + i * K.GAP;
        a.state = 'inbound';
      });
      recOf(S, stack[0]).size += stack.length;
      say(
        S,
        `${ev.box || ev.alert ? '' : `Landings ${no(ev)}: `}${stack.length > 1 ? `${stack.length} aircraft returning, ${stack[0].modex}` : `${stack[0].modex} is returning,`} lands at ${clockText(stack[0].eta)}`,
        'warn'
      );
      if (!tanker(S) && !ev.box) say(S, 'No tanker for these landings', 'warn');
    }
  }

  /* --- the ship and the wind --- */
  const turn = d => (((d % 360) + 540) % 360) - 180;
  /* the wind over the deck: kt down it, kt across it, and is that enough to launch and to land */
  function wod(S) {
    if (!S.ship) return { head: K.WOD, cross: 0, ok: true };
    const d = (S.wind.from - S.ship.h) * DEG,
      head = K.SHIP + S.wind.kt * Math.cos(d),
      cross = S.wind.kt * Math.sin(d);
    return { head, cross, ok: head >= K.WOD && Math.abs(cross) <= K.CROSS };
  }
  /* somebody is where the ship may not turn under it */
  const committed = S => S.ac.some(a => a.state === 'final' || a.state === 'stroke' || a.state === 'rollout');
  function sail(S) {
    const sh = S.ship;
    if (!sh) return;
    if (sh.fox) {
      sh.room = Math.max(0, sh.room - DT);
      /* out of sea room: the bridge turns away by itself, once nobody is on final */
      if (sh.room <= 0 && !committed(S)) {
        sh.fox = false;
        sh.lock = true;
        say(S, 'Out of sea room, the ship is turning away from the wind', 'bad');
      }
    } else {
      sh.room = Math.min(sh.max, sh.room + K.REGAIN * DT);
      if (sh.lock && sh.room >= Math.min(K.ROOM, sh.max)) {
        sh.lock = false;
        say(S, 'Sea room is available again');
      }
    }
    const to = sh.fox ? S.wind.from : sh.base,
      d = turn(to - sh.h),
      step = K.TURN * DT;
    sh.h = Math.abs(d) <= step ? to : (sh.h + Math.sign(d) * step + 360) % 360;
  }
  /* ask the bridge for the flying course (`into`), or to come off it */
  function steer(S, into) {
    const sh = S.ship;
    if (!sh) return { ok: false, why: 'not available in this shift' };
    if (!!into === sh.fox) return { ok: true };
    if (into && sh.lock) return { ok: false, why: 'no sea room' };
    if (!into && committed(S)) return { ok: false, why: 'an aircraft is landing or launching' };
    sh.fox = !!into;
    say(S, into ? 'The ship is turning into the wind' : 'The ship is turning away from the wind');
    return { ok: true };
  }
  /* the stack waits: everybody in it comes later, and burns fuel for it */
  function delta(S) {
    const stack = S.ac.filter(a => a.state === 'inbound');
    if (!stack.length) return { ok: false, why: 'no aircraft waiting to land' };
    const low = stack.find(a => a.fuel - K.HOLD < K.BINGO);
    if (low) return { ok: false, why: `${low.modex} is too low on fuel to wait` };
    for (const a of stack) {
      a.eta += K.DELTA;
      a.fuel -= K.HOLD;
    }
    S.score.deltas++;
    say(S, `Landings delayed by ${clockText(K.DELTA)}`, 'warn');
    return { ok: true };
  }
  /* the holding pattern (the user, 2026-12-27: "they come, they are waved off, and I have one sitting at the
     edge with a hung weapon"): while it is on nobody in the stack comes nearer; taken off, they come as they
     were, as far apart */
  function marshal(S, on) {
    if (!!on === !!S.marshal) return { ok: true };
    if (on && !S.ac.some(a => a.state === 'inbound')) return { ok: false, why: 'no aircraft waiting to land' };
    S.marshal = !!on;
    for (const a of S.ac) a.bingo = false;
    if (on) S.score.deltas++;
    say(S, on ? 'Landings on hold' : 'Landings resumed', 'warn');
    return { ok: true };
  }
  /* send one that is in the stack to the tanker */
  function tank(S, id) {
    const a = S.ac[id];
    if (!a || a.state !== 'inbound') return { ok: false, why: 'only for aircraft waiting to land' };
    return refuel(S, a) ? { ok: true } : { ok: false, why: 'no tanker with fuel in the air' };
  }

  /* --- what goes wrong --- */
  /* the weather now: is it raining, is it night, the sea's state; the share of landings that miss the wires, and
     how fast the deck's people work (1: as on a fine day) */
  function weather(S) {
    const w = S.wx,
      /* (what falls: rain, or snow in the cold) */
      falls = !!w && w.squalls.some(q => S.t >= q.from && S.t < q.to),
      snow = falls && !!w.snow,
      rain = falls && !snow,
      wet = falls ? K.WX[snow ? 'snow' : 'rain'] : [0, 0],
      night = !!w && w.night,
      sea = w ? w.sea : 0;
    return {
      falls,
      snow,
      rain,
      night,
      sea,
      bolter: (K.BOLTER + wet[0] + (night ? K.WX.night[0] : 0) + sea * K.WX.sea) / speed(S, 'land') ** 1.5,
      work: 1 - wet[1] - (night ? K.WX.night[1] : 0),
    };
  }
  /* a time at the ramp, not before `t`, that is a landing's gap away from everybody else's */
  function slot(S, a, t) {
    const near = () =>
      S.ac.some(o => o !== a && (o.state === 'inbound' || o.state === 'final') && Math.abs(o.eta - t) < K.GAP);
    while (near()) t += 10;
    return t;
  }
  /* an aircraft that has just been made ready on a catapult: the one the day has dealt does not start */
  function dud(S, a) {
    if (!a.event || !fit(a) || !a.pilot) return;
    for (const T of S.troubles) {
      if (T.done || T.kind !== 'dud' || T.event !== a.event) continue;
      T.count = (T.count || 0) + 1;
      if (T.count < T.nth) continue;
      T.done = true;
      a.down = { kind: 'minor', left: K.FIX.start, what: 'engine fault' };
      a.dead = true;
      const n = DECK.cats[a.at].n;
      say(S, `${a.modex} has an engine fault on catapult ${n}. Tow it to a parking spot`, 'bad');
    }
  }
  /* the fire is out */
  function out(S) {
    const a = S.ac[S.fire.ac];
    a.burn = false;
    S.fire = null;
    say(S, `The fire is out. ${a.modex} needs repair in the hangar`, 'ok');
  }
  /* an aircraft burns where it stands: the crash crew drops what it does */
  function ignite(S, a) {
    cancel(S, a.id);
    a.burn = true;
    S.score.fires++;
    a.down = { kind: 'major', left: K.FIX.major, what: 'fire damage' };
    S.fire = { ac: a.id, t0: S.t, left: K.FIRE * (1 - 0.2 * ((S.up && S.up.dam) || 0)), spread: false };
    for (const m of S.crew.fix) send(S, 'fix', m, null);
  }
  function burn(S, id) {
    const a = S.ac[id];
    ignite(S, a);
    S.alarm++;
    say(S, `FIRE ON DECK: ${a.modex} at ${DECK.nodes[a.at].name}. Move nearby aircraft away`, 'bad');
  }
  /* one crew of a kind is gone: one that is idle, if there is one */
  function dismiss(S, kind) {
    const T = S.crew[kind],
      i = T.findIndex(t => t.ac === null);
    T.splice(i < 0 ? T.length - 1 : i, 1);
  }
  function troubles(S) {
    for (const T of S.troubles) {
      if (T.done || T.kind === 'dud' || T.kind === 'helo' || S.t < T.t) continue;
      if (T.kind === 'cat') {
        /* a catapult is down for a while: whoever is on it waits, or is taken to another */
        if (S.ac.some(a => a.state === 'stroke' && a.at === T.cat)) continue;
        T.done = true;
        T.for *= 1 - 0.25 * ((S.up && S.up.cats) || 0);
        S.catDown[T.cat] = S.t + T.for;
        say(S, `Catapult ${DECK.cats[T.cat].n} is out of order until ${clockText(S.t + T.for)}`, 'bad');
      } else if (T.kind === 'lift') {
        /* an elevator stays where it is, up */
        const L = S.lift[T.lift];
        if (L.phase !== 'idle') continue;
        T.done = true;
        L.down = S.t + T.for;
        say(S, `${DECK.nodes[T.lift].name} is out of order until ${clockText(L.down)}`, 'bad');
      } else if (T.kind === 'fuel') {
        /* one of those in the air is short of fuel and comes straight in, before its recovery */
        T.done = true;
        const a = S.ac[T.ac];
        if (!a || !away(S, a)) continue;
        home(S, a);
        a.fuel = K.LOW;
        a.emerg = true;
        a.eta = slot(S, a, S.t + K.EMERG);
        a.state = 'inbound';
        recOf(S, a).size++;
        S.alarm++;
        say(S, `EMERGENCY FUEL: ${a.modex} lands at ${clockText(a.eta)}, fuel for one attempt`, 'bad');
      } else if (T.kind === 'mob') {
        T.done = true;
        S.mob = S.t + T.for;
        S.alarm++;
        say(S, `MAN OVERBOARD: only helicopters can fly until ${clockText(S.mob)}`, 'bad');
      } else if (T.kind === 'fire') {
        /* where fuel is being pumped: the aircraft burns until the crash crew has put it out */
        if (S.t > T.t + 400) {
          T.done = true;
          continue;
        }
        const team = S.crew.fuel.find(m => m.ac !== null && S.t >= m.until && S.ac[m.ac].state === 'parked');
        if (!team || S.fire) continue;
        T.done = true;
        burn(S, team.ac);
      } else if (T.kind === 'alert') {
        /* an alert launch: aircraft that were not on the plan are to go at once */
        T.done = true;
        const can = a => !a.helo && !a.event && !a.spare && !a.down && !a.burn && a.rec < 0 && !GONE[a.state],
          pool = (T.ac || []).map(i => S.ac[i]).filter(a => a && can(a)),
          more = S.ac.filter(a => can(a) && !pool.includes(a) && onDeck(a) && fit(a)),
          list = pool.concat(more).slice(0, T.n || 2);
        if (!list.length) continue;
        const ev = {
          n: S.events.length + 1,
          open: S.t,
          close: S.t + T.for,
          end: S.t + T.for + K.ALERT,
          back: null,
          tanker: null,
          give: 0,
          called: false,
          alert: true,
          score: { onTime: 0, late: 0, missed: 0 },
        };
        S.events.push(ev);
        for (const a of list) {
          a.event = ev.n;
          a.plan = [ev.n];
          a.sorties = null;
        }
        S.score.max += 100 * list.length;
        S.alarm++;
        say(S, `ALERT: launch ${list.map(a => a.modex).join(' and ')} within ${clockText(T.for)}`, 'bad');
      }
    }
    for (const id in S.catDown)
      if (S.t >= S.catDown[id]) {
        delete S.catDown[id];
        say(S, `Catapult ${DECK.cats[id].n} is working again`, 'ok');
      }
    for (const id in S.lift) {
      const L = S.lift[id];
      if (!L.down || S.t < L.down) continue;
      L.down = 0;
      say(S, `${DECK.nodes[id].name} is working again`, 'ok');
    }
    if (S.mob && S.t >= S.mob) {
      S.mob = 0;
      say(S, 'Man rescued, launches and landings resume', 'ok');
    }
    if (S.fire) {
      const F = S.fire,
        f = S.ac[F.ac];
      if (!F.spread && S.t >= F.t0 + K.SPREAD) {
        F.spread = true;
        for (const o of S.ac) {
          if (o === f || !onDeck(o) || o.down || o.helo || Math.hypot(o.x - f.x, o.y - f.y) > K.NEAR) continue;
          if (o.state === 'moving') continue;
          o.down = { kind: 'minor', left: K.FIX.minor, what: 'fire damage' };
          S.score.scorched++;
          say(S, `${o.modex} was damaged by the fire, needs repair on deck`, 'bad');
        }
      }
      if (S.t >= F.t0 + K.BURNOUT) out(S);
    }
    /* the helicopter with supplies: it needs its place clear when it comes, and keeps it for a while */
    const H = S.helo;
    if (H && H.state !== 'gone') {
      const h = S.ac[H.ac],
        T = S.troubles.find(x => x.kind === 'helo'),
        name = DECK.nodes[H.place].name;
      if (!H.told && S.t >= H.at - K.HELOWARN) {
        H.told = true;
        say(
          S,
          `Supply helicopter lands on ${name} at ${clockText(H.at)}. Clear the spot or choose another. It needs ${clockText(T.for)} to unload`,
          'warn'
        );
      }
      if (H.state === 'due' && S.t >= Math.max(H.at, h.slide || 0)) {
        /* (one that has only begun to leave is still there) */
        if (free(S, H.place, h) && !crowded(S, h, DECK.nodes[H.place], 0)) {
          put(h, H.place);
          h.state = 'parked';
          H.state = 'down';
          H.until = S.t + T.for;
          say(S, `Helicopter landed on ${name}, leaves at ${clockText(H.until)}`);
        } else if (S.t > H.at + K.HELOWAIT) {
          H.state = 'gone';
          T.done = true;
          S.score.lost++;
          say(S, `${name} was not cleared, supplies lost`, 'bad');
        } else if (!H.late) {
          H.late = true;
          say(S, `Helicopter cannot land: ${name} is blocked. It waits ${clockText(K.HELOWAIT)}`, 'bad');
        }
      } else if (H.state === 'down' && S.t >= H.until) {
        h.state = 'airborne';
        h.at = null;
        H.state = 'gone';
        T.done = true;
        say(S, 'Supplies delivered', 'ok');
      }
    }
  }

  function tick(S) {
    if (S.over) return;
    S.t = Math.round((S.t + DT) * 10) / 10;
    sail(S);
    for (const a of S.ac) advance(S, a);
    collide(S);
    lifts(S);
    crews(S);
    if (Math.round(S.t * 10) % Math.round(K.RETRY * 10) === 0) {
      troubles(S);
      frost(S);
      MISSION.step(S);
      if (S.surge) SURGE.step(S);
      if (S.box) SANDBOX.step(S);
      airPlan(S);
      reserve(S);
      manUp(S);
      rotors(S);
      queued(S);
      const waiting = S.ac
        .filter(a => a.order && !a.order.hold && a.state !== 'moving' && a.state !== 'lift')
        .sort((a, b) => a.order.n - b.order.n);
      for (const a of waiting) attempt(S, a);
      slow(S);
      S.warn = conflicts(S);
    }
    const plan = current(S);
    if (plan !== S.plan) {
      S.plan = plan;
      brief(S);
    }
    points(S);
    if (finished(S)) end(S);
  }

  /* --- what the board asks --- */
  /* Where could `a` be sent: place id → { ok: a way is free now, later: it is not on deck yet, wait: the place is
     taken (a catapult: it will queue behind it) }, and HANGAR → { ok } for one that could go below. Places it cannot
     be sent to at all are left out. */
  function reach(S, id) {
    const a = S.ac[id],
      res = {};
    if (a && guided(S, a)) {
      res[S.helo.plan] = { ok: false, wait: true };
      for (const P of DECK.places) if (pad(S, a, P.id)) res[P.id] = { ok: true, later: true };
      return res;
    }
    if (!a || GONE[a.state] || a.state === 'lift' || a.state === 'spool' || a.helo || a.burn) return res;
    if (a.state === 'hover') {
      for (const P of DECK.places) if (pad(S, a, P.id)) res[P.id] = { ok: true, later: true };
      res.HANGAR = { ok: room(S) };
      return res;
    }
    if (a.state === 'hangar') {
      for (const P of DECK.places) {
        if (P.kind === 'trap') continue;
        const isFree = free(S, P.id, a);
        if (P.kind === 'lift') res[P.id] = { ok: isFree && !S.lift[P.id].down, wait: !isFree || !!S.lift[P.id].down };
        else if (isFree) res[P.id] = { ok: true, later: true };
      }
      return res;
    }
    const later = !onDeck(a) || a.state === 'rollout' || a.state === 'trapped',
      places = () => {
        const seen = later ? null : ROUTE.search(S, a);
        for (const P of DECK.places) {
          if (P.kind === 'trap' || P.id === a.at || (heli(a) && P.kind === 'cat')) continue;
          const isFree = free(S, P.id, a);
          if (!isFree && P.kind !== 'cat') continue;
          if (!seen) res[P.id] = { ok: true, later: true };
          else res[P.id] = { ok: isFree && !!ROUTE.arrive(S, a, seen, P.id, { side: true }), wait: !isFree };
        }
      };
    /* one under way: where it could turn to from where it is now */
    if (a.state === 'moving') halted(S, a, places);
    else places();
    res.HANGAR = { ok: room(S) && !(a.hung > 0 || a.hang) };
    return res;
  }
  /* the way `a` would take to a place: { mv, ok, by: [aircraft in the way], meet: { with, t } | null } — the free way
     if there is one (`meet`: what it would run into, of what is under way now), else the way over an empty deck and
     who stands in it. 'HANGAR': the way to the elevator it would take (`lift`). */
  function preview(S, id, to) {
    const a = S.ac[id];
    if (!a || GONE[a.state] || a.state === 'lift' || a.state === 'hover' || a.state === 'spool') return null;
    let lift = null;
    if (a.state === 'hangar') {
      if (to === 'HANGAR' || !DECK.nodes[to]) return null;
      if (DECK.nodes[to].kind === 'lift') return null;
      lift = liftTo(S, a, to);
      const mv = ROUTE.plan(S, a, to, { free: true, from: { n: lift, h: DECK.nodes[lift].h, t: S.t } });
      return mv ? { mv, ok: true, by: [], meet: null, later: true, lift } : null;
    }
    if (to === 'HANGAR') {
      if (!onDeck(a) || a.state === 'rollout' || a.state === 'trapped' || kindAt(a) === 'lift') return null;
      lift = to = a.state === 'moving' ? halted(S, a, () => liftFrom(S, a)) : liftFrom(S, a);
    }
    if (!DECK.nodes[to]) return null;
    if (a.state === 'moving') {
      /* it would turn there from where it is, if a way can begin now */
      if (a.move.to === to) return null;
      const r = halted(S, a, () => {
        const mv = free(S, to, a) ? fetch(S, a, ROUTE.plan(S, a, to, { side: true })) : null;
        return mv && { mv, ok: true, by: [], meet: ROUTE.meet(S, a, mv), lift, noTug: mv.tug && tugsFree(S) < 1 };
      });
      if (r && !r.noTug) return r;
    }
    if (!onDeck(a) || a.state === 'rollout' || a.state === 'trapped' || a.state === 'moving') {
      const from =
          a.state === 'moving'
            ? { n: a.move.to, h: DECK.nodes[a.move.to].h, t: S.t }
            : { n: 'T', h: DECK.LA.h, t: S.t },
        mv = from.n === to ? null : ROUTE.plan(S, a, to, { free: true, from });
      return mv ? { mv, ok: true, by: [], meet: null, later: true, lift } : null;
    }
    if (a.at === to) return null;
    let mv = free(S, to, a) ? fetch(S, a, ROUTE.plan(S, a, to, { side: true })) : null;
    if (mv)
      return {
        mv,
        ok: true,
        by: [],
        meet: ROUTE.meet(S, a, mv),
        lift,
        noTug: mv.tug && tugsFree(S) < 1,
        /* a long way round: whom it goes round, or whom it would wait for */
        round: a.at ? round(S, a, to, mv) : null,
      };
    if (!a.at) return null;
    mv = ROUTE.plan(S, a, to, { free: true });
    return mv ? { mv, ok: false, by: ROUTE.blockers(S, a, mv), meet: null, lift } : null;
  }
  /* Would an order begin at once, and would its way stay clear of all that is under way now?
     → { ok, safe, to: where it would go first, meet }. What a careful handler asks before every order. */
  function check(S, id, to) {
    const a = S.ac[id];
    if (!a || GONE[a.state] || a.state === 'lift') return { ok: false };
    if (a.state === 'hangar') {
      const P = DECK.nodes[to];
      if (!P || !P.place) return { ok: false };
      const lift = P.kind === 'lift' ? to : liftTo(S, a, to);
      return { ok: free(S, lift, a) && !S.lift[lift].down, safe: true, to: lift };
    }
    if (a.state !== 'parked' && a.state !== 'hookup' && a.state !== 'ready') return { ok: false };
    if (a.helo || a.burn || (heli(a) && DECK.cats[to])) return { ok: false };
    if (to === 'HANGAR') {
      if (!room(S) || a.hung > 0) return { ok: false };
      if (kindAt(a) === 'lift' && !S.lift[a.at].down)
        return { ok: S.lift[a.at].phase === 'idle', safe: true, to: a.at };
      to = liftFrom(S, a);
    }
    const P = DECK.nodes[to];
    if (!P || !P.place || P.kind === 'trap' || a.at === to) return { ok: false };
    const r = route(S, a, to);
    if (!r.mv) return { ok: false, why: r.why };
    const m = ROUTE.meet(S, a, r.mv);
    return { ok: true, safe: !m, to: r.goal, meet: m };
  }

  return DECK.bound({
    mend,
    maySpare,
    leave,
    spare,
    iced,
    quiet,
    /* a fire at an aircraft (js/school.js) */
    burn,
    DT,
    K,
    create,
    tick,
    order,
    cancel,
    hold,
    prefer,
    end,
    free,
    reach,
    preview,
    check,
    onDeck,
    role,
    fit,
    /* is this a place where the crews work on an aircraft */
    served,
    room,
    teamAt,
    tugsFree,
    tugAt,
    tugHome,
    fetching,
    freeBay,
    keptFor,
    flown,
    away,
    homeAt,
    wod,
    steer,
    delta,
    marshal,
    tank,
    tanker,
    weather,
    nearFire,
    say,
    ignite,
    dismiss,
    packed,
    bays,
    speed,
    heli,
    guided,
    /* has a helicopter room to land or take off there */
    pad,
    /* who will foul the landing area when the next landing is taken or waved off (now, if that is near) */
    foul(S) {
      const n = due(S);
      return fouling(S, null, n ? n.eta - K.DECIDE : S.t);
    },
    /* … and who is on it now but will be off it by then: → { by, until: when the last of them is } or null (the user, 2026-12-29: it was
       green with an aircraft in it) */
    leaving(S) {
      const n = due(S),
        by = n ? fouling(S, null, S.t) : [];
      if (!by.length || fouling(S, null, n.eta - K.DECIDE).length) return null;
      let until = S.t;
      while (until < n.eta - K.DECIDE && fouling(S, null, until).length) until += 0.5;
      return { by, until };
    },
    /* the next aircraft due at the ramp, or null */
    next: due,
    arrive,
    /* a fire is out at once */
    douse: out,
    no,
  });
})();
