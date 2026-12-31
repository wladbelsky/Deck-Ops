'use strict';
/* What the aircraft are sent for (stage 9). Pure. A launch is made of flights: `S.missions.list` = [{ id, kind, ev,
   need, ac, by, prio, state, gone, … }]; a day without them (`S.missions` null) is played as before.
   A mission is flown by the aircraft listed for its launch (`ac`), wants one load of weapons, and has a time by
   which it must be off. Some time after its last aircraft has gone it is known how it went — by how many flew, how
   late, what supported it, and chance (a stream of its own: the rest of the day stays the same). Urgent ones come
   up in the middle of a shift, with a launch of their own. An interceptor on alert stands ready on a catapult.
   An intercept that fails ends in an attack on the ship (`S.raid`): something of hers is out of order. */
const MISSION = (() => {
  /* load: what hangs under it; out: s from its last launch until it is known how it went; base: how likely it is to
     succeed when all is right; points; `first`: the order they should go in */
  /* `only`: nothing but the helicopter ('heli') or the radar aircraft ('eyes') can; who that is, what else only one type can and how
     well each does the rest is the ship's (`wing`, js/ship-now.js). `threat`: something comes for the ship, and is there if it is
     not met; `deep`: under water, where no radar sees it. `short`: its name where there is little room */
  const KINDS = {
    intercept: {
      name: 'Intercept',
      load: 'fighter',
      out: 70,
      base: 0.85,
      points: 300,
      urgent: true,
      first: 0,
      threat: true,
    },
    boats: {
      name: 'Boat hunt',
      load: 'guns',
      out: 70,
      base: 0.92,
      points: 200,
      urgent: true,
      first: 0,
      threat: true,
      only: 'heli',
    },
    /* (missed: its torpedoes run for the ship) */
    sub: {
      name: 'Submarine hunt',
      short: 'Sub hunt',
      load: 'torpedo',
      out: 110,
      base: 0.88,
      points: 250,
      urgent: true,
      first: 0,
      threat: true,
      deep: true,
      only: 'heli',
    },
    rescue: {
      name: 'Combat rescue',
      load: 'rescue',
      out: 200,
      base: 0.95,
      points: 200,
      urgent: true,
      first: 0,
      only: 'heli',
    },
    medevac: { name: 'Medevac', load: 'rescue', out: 160, base: 1, points: 150, urgent: true, first: 0, only: 'heli' },
    /* the special tasks of a deployment (js/operation.js) */
    cover: {
      name: 'Landing cover',
      load: 'strike',
      out: 240,
      base: 0.95,
      points: 400,
      urgent: true,
      first: 1,
    },
    wave: {
      name: 'Massed strike',
      load: 'strike',
      out: 260,
      base: 0.95,
      points: 400,
      urgent: true,
      first: 2,
    },
    flagship: {
      name: 'Flagship strike',
      load: 'ship',
      out: 260,
      base: 0.95,
      points: 400,
      urgent: true,
      first: 2,
    },
    station: {
      name: 'On station',
      load: 'fighter',
      out: 300,
      base: 1,
      points: 150,
      urgent: true,
      first: 1,
    },
    evac: { name: 'Evacuation', load: 'rescue', out: 80, base: 1, points: 150, urgent: true, first: 0, only: 'heli' },
    airlift: { name: 'Airlift', load: 'rescue', out: 80, base: 1, points: 150, urgent: true, first: 0, only: 'heli' },
    csar: {
      name: 'Rescue escort',
      load: 'fighter',
      out: 200,
      base: 1,
      points: 100,
      urgent: true,
      first: 1,
    },
    cas: {
      name: 'CAS',
      load: 'strike',
      out: 200,
      base: 0.9,
      points: 250,
      urgent: true,
      first: 2,
    },
    aew: { name: 'Early warning', short: 'AEW', load: 'none', out: 300, base: 1, points: 100, first: 3, only: 'eyes' },
    sead: { name: 'SEAD', load: 'harm', out: 240, base: 0.9, points: 100, first: 3 },
    escort: { name: 'Escort', load: 'fighter', out: 240, base: 1, points: 50, first: 4 },
    recon: { name: 'Recon', load: 'fighter', out: 240, base: 0.95, points: 100, first: 5 },
    antiship: { name: 'Anti-ship', load: 'ship', out: 260, base: 0.85, points: 250, first: 5 },
    strike: {
      name: 'Strike',
      load: 'strike',
      out: 260,
      base: 0.9,
      points: 200,
      first: 6,
    },
    patrol: { name: 'Patrol', load: 'fighter', out: 300, base: 0.97, points: 100, first: 7 },
    tanker: { name: 'Tanker', load: 'tanker', out: 60, base: 1, points: 50, first: 8 },
    alert5: {
      name: 'Alert 5',
      load: 'fighter',
      out: 0,
      base: 1,
      points: 100,
      first: 9,
    },
  };
  /* how well a type does a kind of mission: 0 — not at all */
  const wing = () => DECK.era.wing;
  /* the one type that can fly it, or null */
  const only = kind => {
    const W = wing(),
      k = KINDS[kind];
    return kind in W.only ? W.only[kind] : (k.only && W[k.only]) || null;
  };
  const suits = (kind, type) => {
    const k = KINDS[kind],
      W = wing();
    if (!k) return 1;
    const o = only(kind);
    /* (the F-35C does whatever a jet does, everything as well) */
    if (W.all && W.all[type]) return o && !TYPES[o].jet ? 0 : W.all[type] / k.base;
    if (o) return o === type ? 1 : 0;
    /* (a tanker aircraft of its own is no jet for the rest) */
    if (!TYPES[type].jet) return kind === 'tanker' && TYPES[type].give ? 1 : 0;
    return (W.does[kind] || {})[type] || 1;
  };
  /* the type a mission is best flown with */
  const best = kind => only(kind) || wing().jets.find(t => suits(kind, t) === 1);
  /* what it is called here: SEAD was not a word yet in the 1960s; `word`: in the middle of a sentence */
  const called = kind => (wing().names || {})[kind] || KINDS[kind].name;
  const word = kind => (/^[A-Z]{2}/.test(called(kind)) ? called(kind) : called(kind).toLowerCase());
  const an = type => (/^[AEFHMS]/.test(TYPES[type].name) ? 'an ' : 'a ') + TYPES[type].name;
  /* Is it too dark for whoever has no radar for it: → who can (types), or null */
  const dark = (S, kind) => {
    const D = wing().dark;
    if (!D || !D.kinds.includes(kind)) return null;
    const w = SIM.weather(S);
    return w.night || w.rain ? D.types : null;
  };
  /* an E-2D in the air: threats are seen earlier, and everybody is led better */
  /* how far the ship herself has been improved (js/home.js) */
  const up = (S, what) => (S.up && S.up[what]) || 0;
  const eyes = S => S.ac.some(a => a.type === wing().eyes && a.state === 'airborne');
  const T = {
    /* an intercept: s from the call to the missiles, and how long before them it must be off to meet the threat */
    threat: 360,
    meet: 110,
    /* CAS and a rescue: s to be off in; how long after its call a rescue helicopter is back with the pilot */
    cas: 420,
    rescue: 300,
    pilot: 520,
    /* support has to be off no later than so many s after what it supports */
    with: 60,
    /* an aircraft may be taken from a launch that opens no sooner than so many s from now */
    ahead: 480,
    /* … a rescue helicopter waits longer for its escort; how much earlier an E-2D sees a threat, and what it adds to
       the odds */
    cover: 180,
    eyes: [80, 0.08],
    /* an urgent flight comes back so long after its launch window */
    back: 420,
    /* the attack: s of warning, between two missiles, and the share of them the ship's guns stop */
    warn: 14,
    gap: 2.4,
    guns: 0.5,
    /* s what is hit stays out of order */
    out: [180, 300],
  };
  const of = (S, a) => {
    if (!S.missions || !a.event) return null;
    return S.missions.list.find(m => m.ev === a.event && m.ac.includes(a.id)) || null;
  };
  const get = (S, id) => S.missions.list.find(m => m.id === id) || null;
  const roll = S => chance(S.missions);
  const name = m => called(m.kind);

  /* ---- a shift begins ---- */
  function create(S, sc) {
    if (!sc.missions) return null;
    const M = {
      rs: ((sc.seed | 0) * 50021 + 977) | 0,
      list: [],
      calls: (sc.calls || []).map(c => ({ ...c, done: false })),
      hits: 0,
      lost: [],
      seq: 1,
      hard: sc.hard | 0,
      seed: sc.seed | 0,
    };
    S.missions = M;
    if (sc.special) SIM.say(S, `Special task: ${sc.special.name}. ${sc.special.says}`, 'warn');
    if (sc.ferry)
      SIM.say(
        S,
        `${sc.ferry > 1 ? sc.ferry + ' new aircraft land' : 'A new aircraft lands'} before the first launch`,
        'warn'
      );
    for (const d of sc.missions) add(S, d);
    for (const a of S.ac) {
      const m = of(S, a);
      if (m) a.load = KINDS[m.kind].load;
      else if (TYPES[a.type].bare) a.load = TYPES[a.type].heli ? 'rescue' : 'none';
    }
    return M;
  }
  function add(S, d) {
    const k = KINDS[d.kind],
      m = {
        id: S.missions.seq++,
        kind: d.kind,
        ev: d.ev,
        need: d.need || (d.ac || []).length || 1,
        ac: (d.ac || []).slice(),
        by: d.by !== undefined ? d.by : S.events[d.ev - 1].close,
        urgent: !!k.urgent,
        /* what it supports; a target with air defenses or fighters of its own */
        with: d.with || 0,
        sam: !!d.sam,
        cap: !!d.cap,
        /* what it is sent against, in words; is it the deployment's special task */
        what: d.what || '',
        special: !!d.special,
        /* who has gone, and when: [[id, t], …] */
        gone: [],
        state: 'planned',
        result: '',
        why: '',
        at: 0,
        held: 0,
        until: d.until || 0,
        hit: d.hit || 0,
        points: 0,
      };
    S.missions.list.push(m);
    S.score.max += k.points;
    return m;
  }

  /* ---- who flies it ---- */
  /* an aircraft gets the mission's load; one that carries another is armed anew */
  function load(a, kind) {
    const want = KINDS[kind].load;
    if (a.load === want) return;
    /* (what comes off it first: told until the new ones are on) */
    if (a.arm > 0) a.had = a.load;
    a.load = want;
    /* (what carries no weapons has nothing to wait for) */
    a.arm = TYPES.arms(a.type, want) ? 0 : 1;
  }
  /* weapons in a word or two, as the player reads them ('': it carries none) */
  const LOADS = {
    fighter: 'Air-to-air',
    strike: 'Bombs',
    ship: 'Anti-ship',
    harm: 'Anti-radar',
    guns: 'Guns',
    torpedo: 'Torpedoes',
    tanker: 'Fuel pods',
  };
  const weapons = load => (wing().loads && wing().loads[load]) || LOADS[load] || '';
  const can = (S, a) =>
    !a.helo &&
    !a.burn &&
    !['airborne', 'diverted', 'lost', 'stroke', 'spool'].includes(a.state) &&
    !(a.event && SIM.flown(a));
  /* the aircraft `id` is put on the mission `mid`. One that flew another changes places with whoever makes room;
     else that one is listed for nothing */
  function assign(S, id, mid) {
    const a = S.ac[id],
      m = S.missions && get(S, mid);
    if (!a || !m) return { ok: false, why: 'no such mission' };
    if (m.state === 'done') return { ok: false, why: 'the mission is over' };
    if (m.state !== 'planned' || m.gone.length >= m.need) return { ok: false, why: 'the mission is under way' };
    if (!can(S, a)) return { ok: false, why: 'not available' };
    if (!suits(m.kind, a.type)) return { ok: false, why: `${name(m)} needs ${an(best(m.kind))}` };
    if (m.ac.includes(id)) return { ok: false, why: 'already assigned' };
    const was = of(S, a),
      free = m.ac.filter(i => !m.gone.some(g => g[0] === i));
    let out = null;
    if (m.ac.length >= m.need) {
      if (!free.length) return { ok: false, why: 'the mission is full' };
      /* (whoever is least ready makes room) */
      out = S.ac[free.sort((x, y) => ready(S.ac[x]) - ready(S.ac[y]))[0]];
      m.ac.splice(m.ac.indexOf(out.id), 1);
    }
    /* Another pilot has to be told what it is about and walk to it (the user: with this for nothing the game was too easy). The spare
       is there for this: its pilot sits in it. A place nobody has yet costs nothing, either */
    const brief = o => {
      o.brief = S.t + (S.brief || SIM.K.BRIEF);
      SIM.leave(S, o);
    };
    if ((out || was) && !a.spare) brief(a);
    /* (time alone was no price: whoever swaps has it. Before the pilots board a plan is changed for nothing) */
    if (out && S.manned[m.ev]) S.score.swaps = (S.score.swaps || 0) + 1;
    if (was) was.ac.splice(was.ac.indexOf(id), 1);
    m.ac.push(id);
    const ev = a.event;
    list(S, a, m);
    if (out) {
      if (was && suits(was.kind, out.type)) {
        was.ac.push(out.id);
        list(S, out, was);
        brief(out);
      } else {
        out.event = 0;
        out.plan = null;
        out.sorties = null;
        out.spare = !!a.spare;
      }
    }
    a.spare = false;
    return { ok: true, out: out ? out.id : null, from: ev };
  }
  /* the load it is to carry: its mission's, or what it has */
  const wants = (S, a) => {
    const m = of(S, a);
    return m ? KINDS[m.kind].load : a.load;
  };
  /* could the aircraft `id` be put on it now (`assign` without doing it) */
  function could(S, id, mid) {
    const a = S.ac[id],
      m = get(S, mid);
    return (
      !!m &&
      m.state === 'planned' &&
      !m.ac.includes(id) &&
      can(S, a) &&
      suits(m.kind, a.type) > 0 &&
      (m.ac.length < m.need || m.ac.some(i => !m.gone.some(g => g[0] === i)))
    );
  }
  const ready = a => (a.down ? -2 : 0) + a.arm + a.fuel / 12 + (a.state === 'ready' || a.state === 'hookup' ? 5 : 0);
  function list(S, a, m) {
    a.event = m.ev;
    /* (what it was to fly after that it still flies) */
    a.plan = [m.ev].concat((a.plan || []).filter(n => n > m.ev));
    load(a, m.kind);
    if (S.events[m.ev - 1].tanker !== null && m.kind === 'tanker') S.events[m.ev - 1].tanker = a.id;
    if (S.events[m.ev - 1].hold) S.manned[m.ev] = 1;
  }
  /* Who could be the spare: a jet that is aboard, listed for nothing and not badly damaged */
  const free = (S, a) =>
    can(S, a) &&
    !!TYPES[a.type].jet &&
    !a.event &&
    (SIM.onDeck(a) || a.state === 'hangar') &&
    a.state !== 'rollout' &&
    !(a.down && a.down.kind === 'major') &&
    !(a.hung > 0 || a.hang);
  /* the kinds of missions still to be launched, each as often as an aircraft is listed for it; those of the next launch twice */
  function ahead(S) {
    const out = [];
    for (const m of S.missions.list) {
      const ev = S.events[m.ev - 1];
      if (m.state !== 'planned' || ev.alert || ev.hold || S.t > ev.close) continue;
      for (const i of m.ac) if (!m.gone.some(g => g[0] === i)) out.push(m.kind, ...(ev.n === S.plan.n ? [m.kind] : []));
    }
    return out;
  }
  /* the best of them for what is still to be launched, or null */
  function reserve(S) {
    const want = ahead(S),
      good = a => want.filter(k => suits(k, a.type) >= 0.9).length,
      cost = a =>
        (SIM.onDeck(a) ? 0 : 70) +
        (1 - a.arm) * 40 +
        Math.max(0, SIM.K.FULL - a.fuel) * 5 +
        (a.down ? 60 : 0) +
        (want.some(k => KINDS[k].load === a.load) ? 0 : 30) -
        (60 * good(a)) / want.length;
    if (!want.length) return null;
    return S.ac.filter(a => free(S, a) && good(a) > 0).sort((a, b) => cost(a) - cost(b) || a.id - b.id)[0] || null;
  }
  /* The spare stands in only for one with the same weapons: one that has others than anybody is to fly with is armed for what is
     flown most, of what it flies well. One that is ready as it is stays so: an urgent flight may want it */
  function fitOut(S, a) {
    const n = {},
      want = ahead(S).filter(k => suits(k, a.type) >= 0.9);
    if (a.arm >= 1 || want.some(k => KINDS[k].load === a.load)) return;
    for (const k of want) n[k] = (n[k] || 0) + 1;
    const kind = Object.keys(n).sort((x, y) => n[y] - n[x])[0];
    if (kind) load(a, kind);
  }
  /* a spare stands in for another: in its mission too */
  function swap(S, a, b) {
    if (!S.missions) return;
    for (const m of S.missions.list) {
      const i = m.ac.indexOf(b.id);
      if (i < 0 || m.gone.some(g => g[0] === b.id)) continue;
      m.ac[i] = a.id;
      if (m.ev !== a.event) continue;
      /* (on the catapult it goes with what it carries) */
      if (a.state !== 'ready') load(a, m.kind);
      else if (a.load !== KINDS[m.kind].load) m.odd = (m.odd || 0) + 1;
    }
  }
  /* it is to fly the mission `m` too, after what it is listed for already (a launch that is made as the shift goes) */
  function book(S, a, m) {
    const busy =
      a.event &&
      !S.events[a.event - 1].box &&
      (!SIM.flown(a) ||
        ['stroke', 'spool', 'airborne', 'inbound', 'hover', 'final', 'rollout', 'trapped', 'settle'].includes(a.state));
    a.plan = (a.plan || (a.event ? [a.event] : [])).concat(m.ev);
    if (busy) return;
    a.event = m.ev;
    load(a, m.kind);
  }
  /* a listing for a later launch begins: another load, perhaps */
  function turn(S, a) {
    const m = of(S, a);
    if (m && a.arm === 0) a.load = KINDS[m.kind].load;
    else if (m) load(a, m.kind);
  }

  /* ---- what happens to it ---- */
  function launched(S, a) {
    const m = of(S, a);
    if (!m) return;
    m.gone.push([a.id, S.t]);
    if (m.gone.length >= m.ac.length) off(S, m);
  }
  /* nobody more will go */
  function off(S, m) {
    m.state = 'flying';
    m.at = S.t + KINDS[m.kind].out;
    /* (a threat is met before it is here, or not at all) */
    if (KINDS[m.kind].threat) m.at = Math.max(S.t, Math.min(m.at, m.hit - T.warn - 4));
  }
  /* the launch it belongs to is over: whoever has not gone does not go */
  function closed(S, ev) {
    if (!S.missions) return;
    for (const m of S.missions.list) {
      if (m.ev !== ev.n || m.state !== 'planned' || m.kind === 'alert5') continue;
      /* (a threat nobody met is `step`'s: it comes on) */
      if (KINDS[m.kind].threat && !m.gone.length) continue;
      if (m.gone.length) off(S, m);
      else done(S, m, 'failed', grounded(S, m));
    }
  }
  /* did its support go in time: before it, or a little after */
  const early = (S, m, kind, first) =>
    S.missions.list.some(
      o =>
        o.with === m.id &&
        (o.kind === kind || (o.kind === 'csar' && kind === 'escort')) &&
        o.gone.length &&
        o.gone[0][1] <= first + (o.kind === 'csar' ? T.cover : T.with)
    );
  /* how likely it is to go well, and what stands most against it */
  function odds(S, m) {
    const k = KINDS[m.kind],
      late = m.gone.filter(g => g[1] > m.by).length,
      first = m.gone.length ? m.gone[0][1] : 0;
    let p = k.base,
      risk = 0.01;
    const bad = [],
      less = (d, why) => {
        p -= d;
        bad.push([d, why]);
      };
    if (m.gone.length < m.need)
      less(0.55 * (1 - m.gone.length / m.need), `${m.gone.length} of ${m.need} aircraft launched`);
    if (late) less((0.35 * late) / m.need, 'launched late');
    /* the wrong types for it */
    const mean = m.gone.reduce((n, g) => n + suits(m.kind, S.ac[g[0]].type), 0) / Math.max(1, m.gone.length);
    if (m.gone.length && mean < 0.9)
      less(
        k.base * (1 - mean),
        `${m.gone.some(g => suits(m.kind, S.ac[g[0]].type) >= 0.9) ? 'too few' : 'no'} ${TYPES[best(m.kind)].name}`
      );
    else p *= m.gone.length ? mean : 1;
    if (m.odd) less((k.base * 0.3 * m.odd) / Math.max(1, m.gone.length), 'the spare had the wrong weapons');
    if (eyes(S) && !only(m.kind)) p += T.eyes[1];
    const can = dark(S, m.kind);
    if (can && m.gone.length) {
      const blind = m.gone.filter(g => !can.includes(S.ac[g[0]].type)).length / m.gone.length;
      if (blind)
        less(
          wing().dark.less * blind,
          `${blind < 1 ? 'too few' : 'no'} ${TYPES[can[0]].name} ${SIM.weather(S).night ? 'at night' : 'in the rain'}`
        );
    }
    if (m.sam && !early(S, m, 'sead', first)) {
      less(0.35, `no ${word('sead')} in time`);
      risk += 0.4;
    }
    if (m.cap && !early(S, m, 'escort', first)) {
      less(0.2, 'no escort in time');
      risk += 0.25;
    }
    bad.sort((a, b) => b[0] - a[0]);
    return { p: clamp(p, 0, 1), risk, why: bad.length ? bad[0][1] : '' };
  }
  /* why nobody has gone (the user, 2026-12-29: "not launched" was said of a mission there was no aircraft for, too) */
  function grounded(S, m) {
    const mine = m.ac.map(i => S.ac[i]).filter(a => !['lost', 'diverted'].includes(a.state));
    if (!mine.length)
      return S.ac.some(
        a =>
          can(S, a) &&
          !a.event &&
          suits(m.kind, a.type) >= 0.5 &&
          (SIM.onDeck(a) || a.state === 'hangar') &&
          !(a.down && a.down.kind === 'major')
      )
        ? 'no aircraft assigned'
        : 'no suitable aircraft available';
    return mine.every(a => a.down) ? `the aircraft ${mine.length > 1 ? 'were' : 'was'} under repair` : 'not launched';
  }
  function done(S, m, result, why) {
    const k = KINDS[m.kind];
    m.state = 'done';
    m.result = result;
    m.why = why || '';
    m.points = result === 'success' ? k.points : result === 'partial' ? k.points / 2 : k.urgent ? -k.points / 2 : 0;
    S.score.mission += m.points;
    if (m.kind === 'escort' || m.kind === 'tanker' || m.kind === 'aew' || m.kind === 'csar') {
      if (result === 'failed') SIM.say(S, `${name(m)} failed: ${why}`, 'warn');
      return;
    }
    const said = { success: 'successful', partial: 'partly successful', failed: 'failed' }[result];
    SIM.say(
      S,
      `${name(m)} ${said}${result !== 'success' && why ? ': ' + why : m.what ? ': ' + m.what : ''}`,
      { success: 'ok', partial: 'warn', failed: 'bad' }[result]
    );
  }
  /* what went wrong when it went half well (else as when it failed) */
  const NEARLY = {
    boats: 'some boats got away',
    recon: 'few clear pictures',
    rescue: 'found late',
  };
  function resolve(S, m) {
    const o = odds(S, m),
      u = roll(S);
    const result = u < o.p ? 'success' : u < o.p + (1 - o.p) * 0.45 ? 'partial' : 'failed';
    done(
      S,
      m,
      result,
      o.why ||
        (result === 'partial' && NEARLY[m.kind]) ||
        (m.kind === 'rescue' && m.special ? 'the crew was not found' : '') ||
        {
          intercept: 'the threat got through',
          boats: 'the boats got through',
          sub: 'the submarine got away',
          recon: 'no clear pictures',
          patrol: 'an aircraft got past',
          station: 'an aircraft got past',
          escort: 'a fighter got through',
          csar: 'enemy troops came close',
          rescue: 'the pilot was not found',
          aew: 'the radar failed',
          tanker: 'the fuel hose failed',
          medevac: 'engine trouble on the way',
          evac: 'engine trouble on the way',
          airlift: 'engine trouble on the way',
        }[m.kind] ||
        (result === 'partial' ? 'target only damaged' : 'target missed')
    );
    /* somebody may not come back from it */
    if (
      S.missions.hard &&
      ['strike', 'cas', 'antiship', 'sead', 'intercept'].includes(m.kind) &&
      roll(S) < o.risk + (result === 'failed' ? 0.12 : 0)
    )
      down(S, S.ac[m.gone[Math.floor(roll(S) * m.gone.length)][0]]);
    if (KINDS[m.kind].threat && result !== 'success' && escorts(S, m)) return;
    if (m.kind === 'intercept' && result === 'failed') raid(S, m.hit, 2 + Math.floor(roll(S) * 3), m);
    else if (m.kind === 'intercept' && result === 'partial') raid(S, m.hit, 1, m);
    else if (m.kind === 'boats' && result === 'failed') raid(S, m.hit, 2, m);
    else if (m.kind === 'sub') raid(S, m.hit, result === 'failed' ? 2 : result === 'partial' ? 1 : 0, m, true);
  }
  /* shot down: it is lost, and its pilot is to be fetched */
  function down(S, a) {
    if (!a || a.state !== 'airborne') return;
    a.state = 'lost';
    a.event = 0;
    a.plan = null;
    S.missions.lost.push(a.id);
    S.score.down++;
    S.alarm++;
    SIM.say(S, `AIRCRAFT LOST: ${a.modex} was shot down, the pilot ejected`, 'bad');
    /* (not at the very end: nobody would come back in time) */
    if (S.t + T.pilot + 200 >= S.limit) return;
    /* a helicopter goes for the pilot, with an escort; on a ship without one help comes from elsewhere */
    const r = S.ac.some(o => heliOk(S, o)) ? call(S, { kind: 'rescue', n: 1, for: T.rescue }) : null;
    if (r) r.cap = true;
    call(S, { kind: 'csar', n: 1, for: T.rescue, with: r ? r.id : 0 });
  }

  const heliOk = (S, a) => SIM.heli(a) && can(S, a) && !(a.down && a.down.kind === 'major');

  /* ---- urgent missions: a launch of their own ---- */
  /* the aircraft that could go soonest: on alert, else fit and on deck, else whoever is nearest to it */
  /* listed for nothing (a free flight of the sandbox can wait) */
  const idle = (S, a) => !a.event || (!!S.events[a.event - 1].box && !SIM.flown(a));
  function pick(S, kind, n) {
    const want = KINDS[kind].load,
      sees = dark(S, kind),
      cost = a =>
        (sees && !sees.includes(a.type) ? 60 : 0) +
        (a.load === want ? 0 : 90) +
        (1 - suits(kind, a.type)) * 300 +
        (SIM.onDeck(a) ? 0 : 70) +
        (1 - a.arm) * 80 +
        Math.max(0, SIM.K.FULL - a.fuel) * 9 +
        (a.down ? 400 : 0) +
        (a.spare ? 40 : 0);
    return S.ac
      .filter(
        a =>
          can(S, a) &&
          suits(kind, a.type) > 0 &&
          idle(S, a) &&
          a.state !== 'inbound' &&
          a.state !== 'hover' &&
          a.state !== 'final' &&
          !(a.down && a.down.kind === 'major')
      )
      .sort((a, b) => cost(a) - cost(b) || a.id - b.id)
      .slice(0, n);
  }
  function event(S, o) {
    const ev = {
      n: S.events.length + 1,
      open: S.t,
      close: S.t + o.for,
      end: S.t + o.for + SIM.K.ALERT,
      back: S.t + o.for + (o.back || T.back) < S.limit - 400 ? S.t + o.for + (o.back || T.back) : null,
      tanker: null,
      give: 0,
      called: false,
      alert: true,
      score: { onTime: 0, late: 0, missed: 0 },
      ...o.more,
    };
    S.events.push(ev);
    return ev;
  }
  /* Nobody is free for an urgent flight: one that is listed for a launch well ahead goes, and somebody else takes its place
     there, if there is anybody. The user was given a recon that no aircraft went with: every F/A-18F was on the plan */
  function borrow(S, kind) {
    const late = a => {
        const ev = a.event && S.events[a.event - 1];
        return ev && !ev.alert && !ev.hold && ev.open > S.t + T.ahead ? ev.open : 0;
      },
      [a] = S.ac
        .filter(
          a =>
            can(S, a) &&
            suits(kind, a.type) > 0.5 &&
            late(a) &&
            !['inbound', 'hover', 'final'].includes(a.state) &&
            !(a.down && a.down.kind === 'major')
        )
        .sort((a, b) => late(b) - late(a) || suits(kind, b.type) - suits(kind, a.type) || b.arm - a.arm || a.id - b.id);
    if (!a) return null;
    const was = of(S, a);
    if (was) {
      was.ac.splice(was.ac.indexOf(a.id), 1);
      a.event = 0;
      const [r] = pick(S, was.kind, 2).filter(b => b !== a);
      if (r) {
        was.ac.push(r.id);
        list(S, r, was);
        r.spare = false;
      }
    }
    return a;
  }
  function call(S, c) {
    const M = S.missions,
      n = c.n || 2;
    /* (seen from the air: there is more time) */
    if (KINDS[c.kind].threat && !KINDS[c.kind].deep && eyes(S)) c = { ...c, for: c.for + T.eyes[0], seen: true };
    if (KINDS[c.kind].threat && !KINDS[c.kind].deep && up(S, 'radar')) c = { ...c, for: c.for + 25 * up(S, 'radar') };
    /* (nobody to send) */
    if (only(c.kind) === wing().heli && !S.ac.some(a => heliOk(S, a))) return null;
    const fit = a =>
      suits(c.kind, a.type) > 0 && !['lost', 'diverted'].includes(a.state) && !(a.down && a.down.kind === 'major');
    if (!S.ac.some(fit)) return null;
    if (c.kind === 'alert5') {
      const [a] = pick(S, 'alert5', 1);
      if (!a) return;
      const ev = event(S, { for: 0, more: { open: Infinity, close: Infinity, end: Infinity, back: null, hold: true } }),
        m = add(S, {
          kind: 'alert5',
          ev: ev.n,
          need: 1,
          ac: [a.id],
          by: S.t + 300,
          until: S.t + c.for,
          special: c.special,
        });
      list(S, a, m);
      SIM.say(S, `Alert 5: keep ${a.modex} ready on a catapult until ${clockText(m.until)}`, 'warn');
      return;
    }
    const k = KINDS[c.kind],
      ev = event(S, { for: c.for, back: c.back }),
      m = add(S, {
        kind: c.kind,
        ev: ev.n,
        need: n,
        by: ev.close,
        hit: k.threat ? S.t + c.for + T.meet : 0,
        with: c.with || 0,
        sam: c.sam,
        cap: c.cap,
        what: c.what,
        special: c.special,
      });
    /* whoever stands on alert goes first */
    if (c.kind === 'intercept')
      for (const o of M.list) {
        if (o.kind !== 'alert5' || o.state !== 'planned') continue;
        for (const i of o.ac.slice()) {
          if (m.ac.length >= n) break;
          o.ac.splice(o.ac.indexOf(i), 1);
          m.ac.push(i);
          list(S, S.ac[i], m);
        }
        finish(S, o);
      }
    for (const a of pick(S, c.kind, n - m.ac.length)) {
      m.ac.push(a.id);
      list(S, a, m);
      if (a.spare) a.lent = true;
      a.spare = false;
    }
    while (m.ac.length < n) {
      const a = borrow(S, c.kind);
      if (!a) break;
      m.ac.push(a.id);
      list(S, a, m);
    }
    S.manned[ev.n] = 1;
    S.score.max += 100 * m.ac.length * (ev.back !== null ? 2 : 1);
    S.alarm++;
    const no = m.ac.map(i => S.ac[i].modex),
      /* (all of them are in the air or on the launch now: the player has to say which) */
      lack = n - no.length,
      kin = TYPES[best(c.kind)].name,
      more = lack ? (lack > 1 ? `${lack} ${kin}` : `one ${no.length ? 'more ' : ''}${kin}`) + ' (choose which)' : '',
      all = no.map(String).concat(more || []),
      who = all.length > 1 ? all.slice(0, -1).join(', ') + ' and ' + all[all.length - 1] : all[0];
    SIM.say(
      S,
      {
        boats: `FAST BOATS: boats are closing in. Launch ${who} within ${clockText(c.for)}`,
        sub: `SUBMARINE: a submarine is closing in on the ship. Launch ${who} within ${clockText(c.for)}`,
        medevac: `MEDEVAC: ${c.what || 'a patient'} must go ashore. Launch ${who} within ${clockText(c.for)}`,
        rescue: `COMBAT RESCUE: launch ${who} within ${clockText(c.for)} to pick up the ${c.special ? 'crew' : 'pilot'}`,
        intercept: `INTERCEPT: ${c.seen ? `the ${TYPES[wing().eyes].name} sees a threat` : 'threat inbound'}. Launch ${who} within ${clockText(c.for)}`,
        cas: `CAS: ${c.what ? 'support for ' + c.what : 'allies need support'}. Launch ${who} within ${clockText(c.for)}`,
        csar: `RESCUE ESCORT: launch ${who} within ${clockText(c.for)} to cover the helicopter`,
      }[c.kind] ||
        `${called(c.kind).toUpperCase()}: ${c.what ? c.what + '. L' : 'l'}aunch ${who} within ${clockText(c.for)}`,
      'bad'
    );
    /* what goes with it: its SEAD, its escort */
    if (c.support) call(S, { ...c.support, for: c.for, with: m.id, special: c.special });
    return m;
  }
  /* a launch waits for those who land late: so do its missions; `was`: when it was to close */
  function wait(S, ev, was) {
    if (S.missions) for (const m of S.missions.list) if (m.ev === ev.n && m.by === was) m.by = ev.close;
  }
  /* an alert is over: how much of it somebody stood ready */
  function finish(S, m) {
    const span = Math.max(1, Math.min(S.t, m.until) - m.by),
      part = clamp(m.held / span, 0, 1),
      ev = S.events[m.ev - 1];
    for (const i of m.ac) {
      const a = S.ac[i];
      if (a.event === m.ev) a.event = 0;
    }
    ev.close = ev.end = S.t;
    ev.over = true;
    done(
      S,
      m,
      S.t < m.by || part > 0.8 ? 'success' : part > 0.3 ? 'partial' : 'failed',
      part > 0.3 ? 'not ready all the time' : 'no aircraft ready on a catapult'
    );
  }
  /* is somebody ready for it on a catapult */
  const stands = (S, m) => m.ac.some(i => S.ac[i].state === 'ready' && !S.ac[i].down && SIM.fit(S.ac[i]));

  /* ---- the attack on the ship ---- */
  /* missiles at the time `t`: each is stopped by her guns or hits. `S.raid`: { t, n, shots: [{ t, hit, what, name }],
     side, i } — the views draw it from this */
  /* ---- where they go, for the map: a bearing (rad, clockwise from north) and how far (0 … 1, the map's edge) ---- */
  const share = (S, n) => chance({ rs: ((S.missions.seed + n * 7331) * 2654435 + 101) | 0 });
  const coast = S => share(S, 0) * TAU;
  function spot(S, m) {
    if (m.with) {
      const o = get(S, m.with);
      if (o) return spot(S, o);
    }
    const c = coast(S),
      far = share(S, m.id),
      /* (each next one well away from the last) */
      wide = 2 * ((m.id * 0.618 + share(S, 99)) % 1) - 1;
    if (KINDS[m.kind].threat) return threat(S, m, m.at || undefined);
    if (m.kind === 'aew') return { b: c - 0.9, r: 0.3 };
    if (m.kind === 'medevac') return { b: c - 0.9, r: 0.62 };
    if (m.kind === 'tanker') return { b: c + 2.4, r: 0.3 };
    if (m.kind === 'patrol') return { b: c + Math.PI + 1.1 * wide, r: 0.42 + 0.12 * far };
    if (m.kind === 'antiship') return { b: c + Math.PI + 1.2 * wide, r: 0.66 + 0.2 * (m.id % 2) };
    return { b: c + 0.75 * wide, r: 0.74 + 0.14 * far };
  }
  /* an enemy on its way to the ship: from the map's edge when it is called to the ship when it would hit */
  function threat(S, m, t) {
    const from = S.events[m.ev - 1].open,
      k = clamp((m.hit - (t === undefined ? S.t : t)) / Math.max(1, m.hit - from), 0, 1);
    return { b: coast(S) + Math.PI * (0.5 + share(S, m.id)), r: (KINDS[m.kind].deep ? 0.6 : 0.95) * k };
  }
  /* how a missile comes: m/s, from how far off it is seen (m), and how far from the ship her own missiles and her
     guns stop one */
  const FLY = { v: 270, from: 2500, sam: 1250, gun: 420 },
    /* … and a torpedo: nothing stops it, but it may miss; `y`: m, how deep it runs under the deck; `warn`: s it is heard before */
    TORP = { v: 24, from: 700, y: -17, warn: 26, hits: 0.5 };
  /* where the i-th missile of an attack is at the time t, in the deck's frame (y up, z to starboard):
     { x, y, z, h, d: m to go } or null — not to be seen yet, or gone */
  function missile(R, i, t) {
    const s = R.shots[i],
      F = s.torp ? TORP : FLY,
      d = (s.at - t) * F.v;
    if (d > F.from || t >= s.t) return null;
    const far = Math.max(0, d),
      /* (one that an escort draws comes in at her) */
      to = s.off || { x: R.x + s.dx, z: R.side * (s.torp ? 19 : 31) },
      /* low over the sea, up a little before it comes in */
      y = s.torp ? TORP.y : -14 + 8 * clamp(1 - far / 900, 0, 1) + 16 * Math.sin(Math.PI * clamp(far / 900, 0, 1));
    return {
      x: to.x + Math.sin(s.b) * far,
      y,
      z: to.z + R.side * Math.cos(s.b) * far,
      h: Math.atan2(-R.side * Math.cos(s.b), -Math.sin(s.b)),
      d: far,
    };
  }
  /* n missiles from the mission `m` that failed; `torp`: torpedoes */
  function raid(S, t, n, m, torp) {
    if (!n) return;
    const M = S.missions,
      warn = torp ? TORP.warn : T.warn,
      t0 = Math.max(S.t + warn, t),
      shots = [];
    for (let i = 0; i < n; i++) {
      const at = t0 + i * T.gap,
        hit = torp ? roll(S) < TORP.hits : roll(S) > T.guns + 0.07 * up(S, 'guns'),
        sam = i % 2 === 0;
      /* `t`: when it hits, or is stopped; dx, b: along the ship, and off the beam (rad) */
      shots.push({
        at,
        t: hit || torp ? at : at - (sam ? FLY.sam : FLY.gun) / FLY.v,
        hit,
        sam,
        torp: !!torp,
        dx: (roll(S) - 0.5) * 70,
        b: (roll(S) - 0.5) * 0.7,
        what: '',
        name: '',
        id: '',
      });
    }
    /* (from the side of the ship the threat came from) */
    let side = S.raid ? S.raid.side : roll(S) < 0.5 ? -1 : 1;
    if (!S.raid && m && S.ship) side = Math.sin(threat(S, m).b - S.ship.h * DEG) < 0 ? -1 : 1;
    for (const s of shots) if (s.hit) s.off = draws(S, side);
    if (S.raid) {
      S.raid.shots.push(...shots);
      S.raid.shots.sort((a, b) => a.t - b.t);
      if (torp && S.raid.told) SIM.say(S, 'Torpedoes in the water', 'bad');
      return;
    }
    shots.sort((a, b) => a.t - b.t);
    S.raided = true;
    S.raid = { t: t0, warn, side, x: 90 + 160 * roll(S), shots, told: false, i: 0 };
    M.raids = (M.raids || 0) + 1;
  }
  /* The escorts (`S.escorts`): each has a small chance to stop a threat that nobody has met — which is worth half —,
     and takes some of the missiles, which may sink it */
  const ESCORT = { stops: 0.05, takes: 0.05, sinks: 0.4 };
  function escorts(S, m) {
    if (!S.escorts || roll(S) >= S.escorts * ESCORT.stops) return false;
    if (S.fleet) S.fleet.shot = S.t;
    SIM.say(S, `The escorts stopped the ${{ boats: 'boats', sub: 'submarine' }[m.kind] || 'threat'}`, 'ok');
    return true;
  }
  /* a missile that was to hit goes for an escort: said when the attack begins, so that it is seen to fly there */
  function draws(S, side) {
    if (!S.escorts || roll(S) >= S.escorts * ESCORT.takes) return null;
    /* (a shift kept from before they were counted one by one) */
    if (!S.fleet) S.fleet = { n: S.escorts, hits: [] };
    const all = fleet(S, S.ship && S.wind ? (S.ship.h - S.wind.from) * DEG : 0).filter(q => !q.sunk),
      near = q => (q.z * side > 0 ? 0 : 4000) + Math.hypot(q.x - 166, q.z);
    if (!all.length) return null;
    const q = all.sort((a, b) => near(a) - near(b))[0];
    return { i: q.i, x: q.x, z: q.z, sinks: roll(S) < ESCORT.sinks };
  }
  function stopped(S, s) {
    if (!s.torp) S.score.stopped = (S.score.stopped || 0) + 1;
    SIM.say(S, s.torp ? 'Torpedo missed' : 'Missile shot down', 'ok');
  }
  function taken(S, s) {
    const F = S.fleet;
    /* (it has been sunk by another in the meantime: this one finds nothing) */
    if (F.hits.some(h => h.i === s.off.i && h.sunk)) return stopped(S, s);
    F.hits.push({ i: s.off.i, t: S.t, sunk: s.off.sinks });
    if (s.off.sinks) {
      S.escorts--;
      S.score.escorts++;
    }
    SIM.say(
      S,
      s.off.sinks ? `ESCORT SUNK: hit by a ${s.torp ? 'torpedo' : 'missile'}` : 'An escort was hit but stays afloat',
      'bad'
    );
  }
  /* Where they sail, m ahead of the carrier and to starboard of her, on the flying course: clear of whoever comes in astern
     and of whoever has just been launched. They all turn at once and keep their places over the water, so that on
     another course they are seen elsewhere from the deck */
  const STATIONS = [
    [470, -430],
    [-330, 440],
    [560, 560],
    [-240, -620],
    [980, 60],
    [110, 820],
    [-700, -560],
    [330, -960],
  ];
  /* → [{ i, x, z (the deck's frame, her middle), hit: when or null, sunk }]; h: rad the carrier is off the flying course */
  function fleet(S, h) {
    const F = S.fleet || { n: S.escorts || 0, hits: [] },
      c = Math.cos(h || 0),
      s = Math.sin(h || 0),
      out = [];
    for (let i = 0; i < Math.min(F.n, STATIONS.length); i++) {
      const [f, r] = STATIONS[i],
        mine = F.hits.filter(q => q.i === i),
        lost = mine.find(q => q.sunk);
      out.push({
        i,
        x: 166 + f * c + r * s,
        z: r * c - f * s,
        hit: lost ? lost.t : mine.length ? mine[mine.length - 1].t : null,
        sunk: !!lost,
      });
    }
    return out;
  }
  /* what a hit puts out of order: whatever still works, by chance */
  function strike(S, shot) {
    const M = S.missions,
      long = (T.out[0] + (T.out[1] - T.out[0]) * roll(S)) * (1 - 0.2 * up(S, 'dam')) * (shot.torp ? 1.5 : 1),
      pool = [];
    for (const id in DECK.cats) if (!(S.catDown[id] > S.t)) pool.push(['cat', id]);
    for (const id in S.lift) if (!S.lift[id].down) pool.push(['lift', id]);
    /* (a torpedo shakes the ship: what is built into her breaks, and for longer) */
    if (!shot.torp && S.tugs > 1) pool.push(['tug', '']);
    for (const k of ['fuel', 'arm']) if (!shot.torp && S.crew[k].length > 1) pool.push(['crew', k]);
    const parked = S.ac.filter(a => a.state === 'parked' && a.at && !a.burn && !a.helo && SIM.onDeck(a));
    if (!shot.torp && !S.fire && parked.length) pool.push(['fire', ''], ['fire', '']);
    if (!pool.length) return;
    const [what, id] = pool[Math.floor(roll(S) * pool.length)];
    M.hits++;
    S.score.hits++;
    shot.what = what;
    shot.id = what === 'cat' || what === 'lift' ? id : '';
    if (what === 'cat') {
      S.catDown[id] = S.t + long;
      shot.name = DECK.nodes[id].name;
    } else if (what === 'lift') {
      S.lift[id].down = S.t + long;
      shot.name = DECK.nodes[id].name;
    } else if (what === 'tug') {
      /* (the last of them: one that is towing goes on) */
      S.tugs--;
      shot.name = 'a tug';
    } else if (what === 'crew') {
      SIM.dismiss(S, id);
      shot.name = id === 'fuel' ? 'a fuel crew' : 'a weapons crew';
    } else {
      const a = parked[Math.floor(roll(S) * parked.length)];
      SIM.ignite(S, a);
      shot.name = a.modex + ' on fire';
      shot.ac = a.id;
    }
    SIM.say(
      S,
      `SHIP HIT: ${shot.name}${what === 'cat' || what === 'lift' ? ' is out of order' : what === 'fire' ? '' : ' is lost'}`,
      'bad'
    );
  }

  /* ---- twice a second ---- */
  function step(S) {
    const M = S.missions;
    if (!M) return;
    for (const c of M.calls)
      if (!c.done && S.t >= c.t) {
        c.done = true;
        call(S, c);
      }
    for (const m of M.list) {
      if (m.kind === 'alert5' && m.state === 'planned') {
        if (S.t >= m.by && stands(S, m)) m.held += SIM.K.RETRY;
        if (S.t >= m.until) finish(S, m);
        continue;
      }
      if (m.state === 'flying' && S.t >= m.at) resolve(S, m);
      /* the threat is past the point where it could be met, and nobody has gone */
      else if (KINDS[m.kind].threat && m.state === 'planned' && S.t >= m.hit - T.warn - 4) {
        if (m.gone.length) resolve(S, m);
        else {
          const saved = escorts(S, m);
          done(
            S,
            m,
            saved ? 'partial' : 'failed',
            saved ? `${grounded(S, m)}, the escorts dealt with it` : grounded(S, m)
          );
          if (!saved && KINDS[m.kind].deep) raid(S, m.hit, 2, m, true);
          else if (!saved) raid(S, m.hit, m.kind === 'boats' ? 2 : 3 + Math.floor(roll(S) * 2), m);
          /* (whoever was listed for it has nothing to meet any more) */
          const ev = S.events[m.ev - 1];
          ev.close = Math.min(ev.close, S.t);
          ev.end = S.t;
        }
      }
    }
    const R = S.raid;
    if (R) {
      if (!R.told && S.t >= R.t - (R.warn || T.warn)) {
        R.told = true;
        S.alarm++;
        SIM.say(
          S,
          `${R.shots.every(s => s.torp) ? plural(R.shots.length, 'TORPEDO', 'TORPEDOES') + ' IN THE WATER' : plural(R.shots.length, 'MISSILE', 'MISSILES') + ' INBOUND'}: the ship is under attack`,
          'bad'
        );
      }
      while (R.i < R.shots.length && S.t >= R.shots[R.i].t) {
        const s = R.shots[R.i++];
        if (s.off) taken(S, s);
        else if (s.hit) strike(S, s);
        else stopped(S, s);
      }
      if (R.i >= R.shots.length && S.t > R.shots[R.shots.length - 1].t + 8) S.raid = null;
    }
  }
  /* is there still something to be told or to come */
  const pending = S =>
    !!S.raid ||
    (!!S.missions && S.missions.calls.some(c => !c.done && c.t < S.limit - 600)) ||
    (!!S.missions && S.missions.list.some(m => m.state === 'flying' || (m.kind === 'alert5' && m.state === 'planned')));

  return DECK.bound({
    wait,
    free,
    reserve,
    fitOut,
    STATIONS,
    fleet,
    KINDS,
    T,
    suits,
    best,
    only,
    called,
    weapons,
    word,
    dark,
    eyes,
    create,
    add,
    book,
    of,
    get,
    name,
    assign,
    could,
    swap,
    turn,
    wants,
    launched,
    closed,
    odds,
    call,
    raid,
    missile,
    coast,
    spot,
    threat,
    step,
    pending,
    stands,
  });
})();
