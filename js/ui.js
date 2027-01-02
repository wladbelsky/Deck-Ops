'use strict';
/* The page round the board: the clock and the speeds, the time line, the lists of the launch and of the recovery, the
   crews, the radio's log, and the cards a shift begins and ends with. It reads a state of SIM and writes HTML; it
   changes nothing in the game — what is clicked is handed to main.js. */
const UI = (() => {
  const $ = id => document.getElementById(id);
  /* Write an element's HTML when it has changed, and only what has changed in it: whatever else is there stays the same
     element. Written anew as a whole, a list lost what was under the pointer with every second of its times — at 8× the
     light under the mouse flickered (the user), and a click that began on one button ended on another */
  const sheet = document.createElement('template');
  function mend(was, now) {
    let a = was.firstChild,
      b = now.firstChild;
    while (b) {
      const next = b.nextSibling;
      if (!a) was.append(b);
      else {
        const after = a.nextSibling;
        if (a.nodeName !== b.nodeName) a.replaceWith(b);
        else if (a.nodeType !== 1) {
          if (a.data !== b.data) a.data = b.data;
        } else {
          for (const { name } of [...a.attributes]) if (!b.hasAttribute(name)) a.removeAttribute(name);
          for (const { name, value } of b.attributes) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
          mend(a, b);
        }
        a = after;
      }
      b = next;
    }
    while (a) {
      const after = a.nextSibling;
      a.remove();
      a = after;
    }
  }
  const set = (el, html) => {
    if (el._html === html) return;
    el._html = html;
    sheet.innerHTML = html;
    mend(el, sheet.content);
  };
  const name = id => (id === 'HANGAR' ? 'Hangar' : DECK.nodes[id].name);
  const left = s => clockText(Math.max(0, Math.ceil(s)));

  /* why an order waits */
  const WAITS = { occupied: 'the spot is taken', tractor: 'waiting for a tug', held: 'stopped' };
  /* what an aircraft is doing, in words: { text, tone: '' | 'ok' | 'warn' | 'bad' } — and what it is to do after */
  function status(S, a) {
    const st = doing(S, a);
    if (a.queue.length) st.text += ', then ' + a.queue.map(name).join(', ');
    return st;
  }
  function doing(S, a) {
    switch (a.state) {
      case 'airborne':
        if (SIM.guided(S, a))
          return S.helo.late
            ? { text: 'Cannot land: the spot is blocked', tone: 'bad' }
            : { text: `Supplies, lands in ${left(S.helo.at - S.t)}`, tone: '' };
        return SIM.away(S, a)
          ? { text: `Airborne, returns at ${clockText(SIM.homeAt(S, a))}`, tone: 'ok' }
          : { text: 'Airborne, returns after this shift', tone: 'ok' };
      case 'diverted':
        return { text: 'Diverted ashore', tone: 'bad' };
      case 'lost':
        return { text: 'Shot down', tone: 'bad' };
      case 'inbound':
        return {
          text:
            (a.emerg ? 'Emergency fuel. ' : '') +
            `Lands in ${left(a.eta - S.t)}` +
            (a.passes ? `, attempt ${a.passes + 1}` : ''),
          tone: a.emerg ? 'bad' : a.fuel - SIM.K.PASS < SIM.K.BINGO ? 'warn' : '',
        };
      case 'final':
        return { text: 'Landing', tone: 'warn' };
      case 'hover':
        return S.t < a.eta
          ? { text: `Lands in ${left(a.eta - S.t)}`, tone: '' }
          : { text: 'Waiting for a spot with room for its rotor', tone: 'warn' };
      case 'spool':
        return { text: `${name(a.at)}, taking off`, tone: 'ok' };
      case 'settle':
        return { text: `${name(a.at)}, folding the rotor`, tone: 'ok' };
      case 'rollout':
        return { text: 'Landed', tone: 'ok' };
      case 'trapped':
        return a.dead
          ? { text: `Burst tire. A tug can move it in ${left(a.until - S.t)}`, tone: 'bad' }
          : { text: 'Landed, folding wings', tone: 'ok' };
      case 'moving':
        if (SIM.fetching(S, a) > 1)
          return { text: `Tug arrives in ${left(SIM.fetching(S, a))}, then to ${name(a.move.to)}`, tone: '' };
        return { text: (a.below ? 'Moving to the hangar via ' : 'Moving to ') + name(a.move.to), tone: '' };
      case 'hookup':
        if (a.order) break;
        return { text: `${name(a.at)}, connecting to the catapult`, tone: '' };
      case 'stroke':
        return { text: 'Launching', tone: 'ok' };
      case 'ready':
        /* (told to leave the catapult: it does not launch, and says what it waits for) */
        if (a.order) break;
        return a.why
          ? { text: `${name(a.at)}: ${a.why}`, tone: 'warn' }
          : { text: `${name(a.at)}, ready to launch`, tone: 'ok' };
      case 'lift':
        return { text: name(a.at), tone: '' };
      case 'hangar':
        if (a.down) return { text: 'Hangar, under repair: ' + a.down.what, tone: 'bad' };
        if (a.call) return { text: `Hangar, ${name(a.call)} is on its way`, tone: '' };
        if (a.order) return { text: `Hangar, waiting for ${name(a.order.to)}`, tone: 'warn' };
        if ((a.event || a.spare) && !SIM.fit(a))
          return { text: 'Hangar. Bring it up for fuel and weapons', tone: 'warn' };
        return { text: 'Hangar', tone: '' };
    }
    const where = a.at ? name(a.at) : 'Stopped on the way';
    if (a.helo) return { text: `${where}, unloading, leaves in ${left(S.helo.until - S.t)}`, tone: '' };
    if (a.burn) return { text: `${where}, on fire`, tone: 'bad' };
    if (a.order)
      return {
        text: `${where}, ordered to ${name(a.order.to)}: ` + (WAITS[a.order.why] || blocked(S, a)),
        tone: 'warn',
      };
    if (a.hung > 0)
      return {
        text:
          `${where}, hung weapon: ` +
          (a.at && DECK.nodes[a.at].kind === 'spot' ? 'being made safe' : 'park it at the deck edge'),
        tone: 'bad',
      };
    if (a.down) return { text: `${where}, needs repair: ${a.down.what}`, tone: 'bad' };
    if (a.below && a.why) return { text: `${where}: ${a.why}`, tone: 'warn' };
    return { text: where, tone: a.at === 'T' || !a.at ? 'warn' : '' };
  }
  /* ---- in short: an icon and two or three words (all of it is said by `status`, when the row is pointed at) ---- */
  function brief(S, a) {
    const st = (icon, text, tone, long) => ({ icon, text, tone: tone || '', long: long || text }),
      place = a.at ? name(a.at) : 'On the way',
      cat = a.at && DECK.nodes[a.at].kind === 'cat';
    if (a.burn) return st('fire', 'On fire', 'bad');
    switch (a.state) {
      case 'airborne':
        if (SIM.guided(S, a))
          return S.helo.late
            ? st('hold', 'Blocked', 'bad', 'Cannot land: the spot is blocked')
            : st('clock', left(S.helo.at - S.t), '', `Lands in ${left(S.helo.at - S.t)}`);
        return SIM.away(S, a)
          ? st('jet', `Back ${clockText(SIM.homeAt(S, a))}`, 'ok')
          : st('jet', 'Airborne', 'ok', 'Airborne, returns after this shift');
      case 'diverted':
        return st('cancel', 'Diverted ashore', 'bad');
      case 'lost':
        return st('cancel', 'Shot down', 'bad');
      case 'inbound':
        return st(
          a.emerg ? 'fuel' : 'clock',
          left(a.eta - S.t),
          a.emerg ? 'bad' : a.fuel - SIM.K.PASS < SIM.K.BINGO ? 'warn' : '',
          `Lands in ${left(a.eta - S.t)}`
        );
      case 'final':
        return st('down', 'Landing', 'warn');
      case 'hover':
        return S.t < a.eta
          ? st('clock', left(a.eta - S.t), '', `Lands in ${left(a.eta - S.t)}`)
          : st('hold', 'No spot', 'bad', 'Waiting for a spot');
      case 'spool':
        return st('helo', 'Taking off', 'ok');
      case 'settle':
        return st('helo', 'Landed', 'ok');
      case 'rollout':
        return st('check', 'Landed', 'ok');
      case 'trapped':
        return a.dead ? st('tire', `Burst tire ${left(a.until - S.t)}`, 'bad') : st('check', 'Landed', 'ok');
      case 'moving':
        return SIM.fetching(S, a) > 1
          ? st('tug', left(SIM.fetching(S, a)), '', `Tug in ${left(SIM.fetching(S, a))}`)
          : st('go', a.below ? 'Hangar' : name(a.move.to));
      case 'stroke':
        return st('cat', 'Launching', 'ok');
      case 'lift':
        return st('lift', place);
      case 'hangar':
        if (a.down) return st('fix', left(a.down.left), 'bad', `Repair ${left(a.down.left)}`);
        if (a.call) return st('lift', name(a.call));
        if (a.order) return st('hold', name(a.order.to), 'warn');
        return (a.event || a.spare) && !SIM.fit(a) ? st('up', 'In hangar', 'warn') : st('hangar', 'In hangar');
    }
    if (a.helo) return st('helo', left(S.helo.until - S.t));
    if (cat && a.dead) return st('engine', 'Engine fault', 'bad');
    /* (whose fault it is is said by the panel, and here where there is none: on a telephone) */
    if (a.order && TOUCH.phone && a.order.why === 'blocked' && (a.order.by || []).length)
      return st('hold', `Blocked by ${S.ac[a.order.by[0]].modex}`, 'warn');
    if (a.order) return st('hold', name(a.order.to), 'warn');
    if (a.hung > 0) return st('arm', 'Hung weapon', 'bad');
    if (a.down) return st('fix', a.down.kind === 'minor' ? 'Needs repair' : 'Hangar repair', 'bad');
    if (a.state === 'hookup') return st('cat', place);
    if (a.state === 'ready') return a.why ? st('hold', place, 'warn') : st('check', place, 'ok');
    return st('', place, a.at === 'T' || !a.at ? 'warn' : '');
  }
  /* what an aircraft that is to fly has of fuel and weapons, and whether its pilot is there */
  const bar = (cls, f, tip) =>
    `<u class="g ${cls}" title="${tip}"><s style="width:${Math.round(100 * clamp(f, 0, 1))}%"></s></u>`;
  function gauges(a) {
    if (SIM.fit(a) && a.pilot) return ICON('check', 'ok');
    return (
      (a.pilot ? '' : ICON('pilot', 'off')) +
      '<span class="two">' +
      bar('fuel', a.fuel / SIM.K.FULL, `Fuel ${a.fuel.toFixed(1)} of ${SIM.K.FULL}`) +
      bar('arm', a.arm, `Weapons ${Math.round(a.arm * 100)}%`) +
      '</span>'
    );
  }

  const row = (S, a, sel, extra) => {
    const st = brief(S, a),
      gone = a.state === 'airborne' || a.state === 'diverted';
    return (
      `<li data-id="${a.id}" class="${st.tone}${sel === a.id ? ' sel' : ''}${gone ? ' gone' : ''}" title="${status(S, a).text}">` +
      `<b>${a.modex}</b>${st.icon ? ICON(st.icon) : ''}<span>${st.text}` +
      `${a.queue.length ? ICON('go', 'then') : ''}</span><i>${extra || ''}</i></li>`
    );
  };

  /* ---- a flight: its mission, how many it wants, and its aircraft under it. With an aircraft chosen that could fly
     it, a click on the mission puts it there ---- */
  function flight(S, m, sel) {
    const k = MISSION.KINDS[m.kind],
      a = sel === null ? null : S.ac[sel],
      open = m.state === 'planned' && !!a && MISSION.could(S, a.id, m.id),
      /* (it can, but others do it better: made for it, or able to see at night) */
      sees = m.state === 'planned' ? MISSION.dark(S, m.kind) : null,
      poor = open && (MISSION.suits(m.kind, a.type) < 0.9 || (!!sees && !sees.includes(a.type))),
      tone = { success: 'ok', partial: 'warn', failed: 'bad' }[m.result] || '',
      target = m.with ? MISSION.get(S, m.with) : null,
      tip =
        `${MISSION.name(m)}${m.what ? ': ' + m.what : ''}. ${m.special ? 'Special task. ' : ''}${MISSION.only(m.kind) ? 'Only' : 'Best with'} ${TYPES[MISSION.best(m.kind)].name}` +
        (target ? `, supports the ${MISSION.name(target).toLowerCase()}: launch it first` : '') +
        (m.sam ? `. Air defenses: needs ${MISSION.word('sead')}` : '') +
        (m.cap ? '. Enemy fighters: needs an escort' : '') +
        (sees
          ? `. ${SIM.weather(S).night ? 'At night' : 'In the rain'} an ${TYPES[sees[0]].name} finds the target best`
          : '') +
        (m.result
          ? `. ${cap({ success: 'successful', partial: 'partly successful' }[m.result] || m.result)}${m.why && m.result !== 'success' ? ': ' + m.why : ''}`
          : `. ${m.gone.length} of ${m.need} launched`),
      mark =
        m.state === 'done'
          ? ICON(m.result === 'success' ? 'check' : m.result === 'partial' ? 'warn' : 'cancel', tone)
          : m.state === 'flying'
            ? ICON('jet')
            : (m.sam ? ICON('sead', 'need') : '') + (m.cap ? ICON('escort', 'need') : ''),
      ask = m.state === 'planned' ? mark : '';
    return (
      `<li class="flight ${k.urgent ? 'urgent' : ''} ${m.state} ${open ? 'open' : ''} ${poor ? 'poor' : ''}" style="--n:${m.need > 1 ? 1.15 : 1}">` +
      `<div class="for ${tone}" data-mission="${m.id}" title="${tip}">${ICON(m.special ? 'star' : m.kind)}<b>${k.short || MISSION.name(m)}</b>${open ? ask + ICON('plus') : mark}</div>` +
      m.ac
        .map(i => {
          const o = S.ac[i],
            gone = m.gone.some(g => g[0] === i),
            st = brief(S, o);
          return (
            `<div class="one ${gone ? 'gone' : st.tone}${sel === i ? ' sel' : ''}" data-id="${i}" title="${TYPES[o.type].name}. ${cap(status(S, o).text)}">` +
            `<b>${o.modex}</b>${gone ? ICON('jet') : (st.icon ? ICON(st.icon) : '<svg class="ic"></svg>') + gauges(o)}</div>`
          );
        })
        .join('') +
      Array.from(
        { length: Math.max(0, m.need - m.ac.length) },
        () =>
          `<div class="one none">${m.state === 'planned' ? `Needs ${MISSION.only(m.kind) || m.need === 1 ? TYPES[MISSION.best(m.kind)].name : '1 more'}` : m.ac.length ? '–' : 'No aircraft'}</div>`
      ).join('') +
      '</li>'
    );
  }
  /* flights of one aircraft share a column, two and two */
  function columns(list) {
    const out = [],
      small = list.filter(m => m.need === 1);
    for (const m of list) {
      if (m.need > 1 || list.length < 4) out.push([m]);
      else if (small.indexOf(m) % 2 === 0) out.push([m, small[small.indexOf(m) + 1]].filter(Boolean));
    }
    return out;
  }
  /* (listed for the launch and in no flight of it: there should be none) */
  const loose = (S, launch, flights, sel) =>
    launch
      .filter(a => !flights.some(m => m.ac.includes(a.id)))
      .map(
        a =>
          `<li class="flight"><div class="one${sel === a.id ? ' sel' : ''}" data-id="${a.id}"><b>${a.modex}</b>${gauges(a)}</div></li>`
      )
      .join('');

  /* is it the tanker of the launch it is listed for (or is flying) */
  const isTanker = (S, a) => a.event > 0 && S.events[a.event - 1].tanker === a.id;
  /* the recovery the list shows: the one that is landing, else the next one due, else the last there was */
  function recovery(S) {
    let now = -1,
      due = -1,
      last = -1;
    for (const a of S.ac) {
      if (a.rec < 0) continue;
      const landing = ['inbound', 'hover', 'final', 'rollout', 'trapped'].includes(a.state);
      if (landing && (now < 0 || a.rec < now)) now = a.rec;
      if (SIM.away(S, a) && (due < 0 || a.rec < due)) due = a.rec;
      if (a.state !== 'airborne') last = Math.max(last, a.rec);
    }
    return now >= 0 ? now : due >= 0 ? due : last;
  }

  /* the sandbox: its buttons, in place of a launch (js/sandbox.js); what cannot be done now says why */
  const box = (S, sel) =>
    Object.entries(SANDBOX.ACTS)
      .map(([id, A]) => {
        const why = SANDBOX.can(S, id, sel);
        return `<li class="act${why ? ' off' : ''}" title="${A.name}${why ? ': ' + why : ''}"><button data-box="${id}">${ICON(A.icon)}<span>${A.name}</span></button></li>`;
      })
      .join('');
  function lists(G) {
    const S = G.S,
      desk = !!S.box && !G.tab,
      sel = G.sel,
      ev = S.events[(G.tab || S.plan.n) - 1],
      flown = SIM.flown,
      launch = S.ac.filter(a => a.event === ev.n),
      n = recovery(S),
      back = S.ac.filter(a => a.rec === n),
      away = ev.score.onTime + ev.score.late,
      /* (with those that are still to be chosen for an urgent flight) */
      lack =
        S.missions && ev.alert
          ? S.missions.list
              .filter(m => m.ev === ev.n && m.state === 'planned')
              .reduce((n, m) => n + Math.max(0, m.need - m.ac.length), 0)
          : 0,
      total = away + ev.score.missed + launch.filter(a => !flown(a)).length + lack,
      aboard = back.filter(
        a => !['airborne', 'inbound', 'hover', 'final', 'rollout', 'diverted', 'lost'].includes(a.state)
      ).length,
      open = ev.hold ? 'on alert' : S.t < ev.open ? `opens in ${left(ev.open - S.t)}` : null,
      close = S.t <= ev.close ? `closes in ${left(ev.close - S.t)}` : 'closed',
      tabs =
        S.events.length > 1
          ? S.events
              .filter(e => !e.over && !e.box && !(e.alert && S.missions && S.t > e.end))
              .map(e => {
                const m = e.alert && S.missions && S.missions.list.find(x => x.ev === e.n);
                return `<button data-ev="${e.n}" class="${e.n === ev.n && !desk ? 'on' : ''}"${m ? ` title="${MISSION.name(m)}"` : ''}>${m ? ICON(m.kind) : e.alert ? 'A' : SIM.no(e)}</button>`;
              })
              .join('')
          : '',
      /* (more than three beside the time are too many for a telephone: a row of their own there) */
      choice = all => (all ? `<span class="evs${all.split('<button').length > 4 ? ' many' : ''}">${all}</span>` : ''),
      tk = SIM.tanker(S),
      tanker = !S.ship
        ? ''
        : `<span class="${tk ? '' : 'off'}" title="${tk ? `Tanker ${S.ac[tk.tanker].modex} can give ${tk.give.toFixed(1)} fuel` : 'No tanker with fuel in the air'}">${ICON('tanker')}</span>`;
    set(
      $('launch-head'),
      `${ev.alert && !S.missions ? 'Alert' : 'Launch'} ${choice(tabs)}<em>${away} / ${total}<span class="${S.t < ev.open ? '' : S.t <= ev.close ? 'ok' : 'bad'}">${open || close}</span></em>`
    );
    if (S.transit) set($('launch-head'), 'The way home');
    if (S.box) {
      const all = `Sandbox ${choice(`<button data-ev="0" class="${desk ? 'on' : ''}" title="Incidents and orders">${ICON('star')}</button>${tabs}`)}`;
      set($('launch-head'), desk ? all : `${all}<em>${away} / ${total}<span>${open || close}</span></em>`);
    }
    $('launch-list').classList.toggle('box', desk);
    const flights = S.missions && !desk ? S.missions.list.filter(m => m.ev === ev.n) : [];
    $('launch-list').classList.toggle('flights', flights.length > 0);
    set(
      $('launch-list'),
      desk
        ? box(S, sel)
        : S.transit
          ? SIM.packed(S)
              .map(
                g => `<li class="goal ${g.ok ? 'ok' : ''}">${ICON(g.ok ? 'check' : 'hold')}<span>${g.name}</span></li>`
              )
              .join('')
          : flights.length
            ? columns(flights)
                .map(c =>
                  c.length > 1
                    ? `<div class="pair">${c.map(m => flight(S, m, sel)).join('')}</div>`
                    : flight(S, c[0], sel)
                )
                .join('') + loose(S, launch, flights, sel)
            : launch
                .map(a =>
                  row(
                    S,
                    a,
                    sel,
                    (isTanker(S, a) ? ICON('tanker') : '') + (flown(a) || a.state === 'stroke' ? '' : gauges(a))
                  )
                )
                .join('')
    );
    set(
      $('recover-head'),
      `${S.ashore && n === 0 ? 'From shore' : 'Landings' + (S.ship && n >= 0 && !S.box && !(n && S.events[n - 1].alert) ? ' ' + (n ? SIM.no(S.events[n - 1]) : 0) : '')} <em>${aboard} / ${back.length}${tanker}</em>`
    );
    set(
      $('recover-list'),
      back
        .slice()
        .sort((a, b) => (SIM.onDeck(a) ? 0 : a.eta) - (SIM.onDeck(b) ? 0 : b.eta))
        .map(a =>
          row(
            S,
            a,
            sel,
            a.state === 'inbound' || a.state === 'final'
              ? bar('fuel', a.fuel / 6, `Fuel ${a.fuel.toFixed(1)}`)
              : a.event && !flown(a)
                ? `<em title="Flies again in launch ${SIM.no(S.events[a.event - 1])}">${ICON('cat')}${S.events[a.event - 1].alert ? 'A' : SIM.no(S.events[a.event - 1])}</em>`
                : ''
          )
        )
        .join('')
    );
  }

  /* the crews, the tractors and the elevators: a strip of small signs, a bar for how far the work is */
  function crews(S, sel) {
    const NAMES = { fuel: 'Fuel crew', arm: 'Weapons crew', fix: 'Repair crew', hangar: 'Hangar crew' },
      SIGN = { fuel: 'fuel', arm: 'arm', fix: 'fix', hangar: 'hangar' },
      out = [],
      lack = { fuel: a => a.fuel < SIM.K.FULL - 1e-6, arm: a => a.arm < 1 - 1e-6 };
    for (const kind in S.crew)
      S.crew[kind].forEach((t, i) => {
        const a = t.ac === null ? null : S.ac[t.ac],
          n = NAMES[kind] + (S.crew[kind].length > 1 ? ' ' + (i + 1) : '');
        if (!a) {
          /* (an idle crew says how many wait below, where it cannot get at them) */
          const far = !lack[kind]
            ? 0
            : S.ac.filter(
                o =>
                  o.state === 'hangar' && (o.event || o.spare) && lack[kind](o) && !(o.down && o.down.kind === 'major')
              ).length;
          out.push(
            `<li class="idle" title="${n}: idle${far ? `. ${far} aircraft in the hangar have to be brought up` : ''}">${ICON(SIGN[kind], 'c-' + kind)}` +
              `<span>${far ? `${ICON('up', 'warn')}${far}` : '–'}</span></li>`
          );
          return;
        }
        const going = S.t < t.t1,
          f =
            going || S.t < t.until
              ? 0
              : a.burn
                ? 1 - S.fire.left / SIM.K.FIRE
                : kind === 'fuel'
                  ? a.fuel / SIM.K.FULL
                  : kind === 'arm'
                    ? a.hung > 0
                      ? 1 - a.hung
                      : a.arm
                    : 0,
          says = going
            ? 'on the way'
            : S.t < t.until
              ? 'setting up'
              : a.burn
                ? 'fighting the fire'
                : kind === 'fuel'
                  ? `${a.fuel.toFixed(1)} of ${SIM.K.FULL}`
                  : kind === 'arm'
                    ? a.hung > 0
                      ? 'making the weapon safe'
                      : Math.round(a.arm * 100) + '%'
                    : left(a.down ? a.down.left : 0) + ' left';
        out.push(
          `<li data-id="${a.id}" class="${sel === a.id ? 'sel' : ''}" title="${n}: ${a.modex}, ${says}">${ICON(SIGN[kind], 'c-' + kind)}` +
            `<span>${a.modex}</span>${going ? ICON('go', 'dim') : kind === 'fix' || kind === 'hangar' ? `<em>${left(a.down ? a.down.left : 0)}</em>` : bar(kind, f, says)}</li>`
        );
      });
    const free = SIM.tugsFree(S);
    out.push(
      `<li class="tugs${free ? '' : ' warn'}" title="Tugs: ${free} of ${S.tugs} free">${ICON('tug')}<span>${free}/${S.tugs}</span></li>`
    );
    out.push(
      `<li class="lifts">${ICON('lift')}` +
        Object.values(S.lift)
          .map(L => {
            const text = {
              idle: 'up',
              lower: 'going down',
              stow: 'at the hangar',
              load: 'at the hangar',
              raise: 'coming up',
            }[L.phase];
            return (
              `<b class="${L.down ? 'bad' : L.phase === 'idle' ? '' : 'warn'}" title="Elevator ${DECK.lifts[L.id].n}: ` +
              `${L.down ? `out of order, ${left(L.down - S.t)}` : text}">${DECK.lifts[L.id].n}</b>`
            );
          })
          .join('') +
        '</li>'
    );
    /* what they do without being told (a deployment's: js/campaign.js) */
    for (const k in S.help || {})
      out.push(
        `<li class="help ${S.help[k] ? 'on' : ''}${out.some(h => /class="help/.test(h)) ? '' : ' first'}" data-help="${k}" title="${CAMPAIGN.HELP[k].name}: ${S.help[k] ? 'on' : 'off'}. ${CAMPAIGN.HELP[k].says}">${ICON(VOYAGE.JOB[k])}</li>`
      );
    set($('crew-list'), out.join(''));
  }

  /* those that come back, as small aircraft down the side of the deck: the next one on top */
  function stack(G) {
    const S = G.S,
      el = $('stack'),
      /* (the one with supplies keeps its time and its spot in S.helo) */
      due = a => (a.helo ? S.helo.at : a.eta),
      air = S.ac
        .filter(a => a.state === 'inbound' || a.state === 'final' || a.state === 'hover' || SIM.guided(S, a))
        .sort((a, b) => due(a) - due(b));
    el.hidden = !air.length || !!G.card;
    set(
      el,
      air
        .map(a => {
          const low = a.fuel - SIM.K.PASS < SIM.K.BINGO,
            tone = a.emerg || (a.helo && S.helo.late) ? 'bad' : low ? 'warn' : '',
            to = a.helo ? S.helo.place : a.after;
          return (
            `<li data-id="${a.id}" class="${tone}${(G.group || []).includes(a.id) || G.sel === a.id ? ' sel' : ''}" title="${status(S, a).text}, fuel ${a.fuel.toFixed(1)}">` +
            `${ICON(a.helo || SIM.heli(a) ? 'helo' : 'jet')}<b>${a.modex}</b><span>${a.state === 'final' ? 'Landing' : left(due(a) - S.t)}</span>` +
            bar('fuel', a.fuel / 6, `Fuel ${a.fuel.toFixed(1)}`) +
            (to
              ? `<em>${ICON('go')}${name(to)}</em>`
              : a.state === 'hover'
                ? `<em class="ask">${ICON('go')}Choose spot</em>`
                : '') +
            '</li>'
          );
        })
        .join('')
    );
  }

  /* px of the air plan, measured when the window is another */
  let plot = [0, 0];
  const plotted = () => {
    if (plot[0] !== innerWidth || !plot[1]) plot = [innerWidth, $('timeline').clientWidth];
    return plot[1];
  };
  function timeline(S) {
    let end = 0;
    /* (a shift with no end: only what is near) */
    const from = S.surge || S.box ? Math.max(0, S.t - 240) : 0;
    for (const ev of S.events) if (!ev.hold && !ev.box) end = Math.max(end, ev.close + 60);
    for (const ev of S.events) if (ev.back !== null && !ev.box) end = Math.max(end, ev.back + 7 * 60);
    for (const a of S.ac) if (a.state === 'inbound' || a.state === 'final') end = Math.max(end, a.eta + 45);
    end = Math.max(end, S.t + (S.box ? 900 : 30));
    const wide = t => ((100 * t) / (end - from)).toFixed(2) + '%',
      at = t => wide(t - from);
    let html = '';
    for (const ev of S.events) {
      if (ev.hold || ev.box || (S.surge && Math.max(ev.close, ev.called ? 0 : ev.back || 0) < from + 30)) continue;
      /* a launch that is over says how it went */
      const c = ev.score,
        done = S.t > ev.close && !S.ac.some(a => a.event === ev.n && !SIM.flown(a)),
        /* (an urgent one is a sign, and lies under the names of the others) */
        m = ev.alert && S.missions && S.missions.list.find(m => m.ev === ev.n),
        text = done
          ? `${c.onTime + c.late} launched` +
            (c.late ? `, ${c.late} late` : '') +
            (c.missed ? `, ${c.missed} missed` : '')
          : `${clockText(ev.open)}–${clockText(ev.close)}`;
      html +=
        `<div class="win${done ? ' done' : ''}${m ? ' call' : ''}"${m ? ` title="${MISSION.name(m)}"` : ''} style="left:${at(ev.open)};width:${wide(ev.close - ev.open)}">` +
        (m
          ? ICON(m.kind)
          : `${ev.alert ? 'alert' : 'launch'} ${ev.alert ? '' : S.events.length > 1 ? SIM.no(ev) + ' · ' : ''}${ev.alert && !done ? '' : text}`) +
        '</div>';
      if (ev.back !== null && !ev.called)
        html += `<div class="rec" style="left:${at(ev.back)};width:${wide(m ? 60 * m.need : 6 * 60)}">${m ? '' : 'landings ' + SIM.no(ev)}</div>`;
    }
    /* (a number is written where there is room for it before the next: they lay on one another) */
    const px = plotted() / (end - from),
      due = S.ac.filter(a => a.state === 'inbound' || a.state === 'final').sort((a, b) => a.eta - b.eta);
    due.forEach((a, i) => {
      const room = i + 1 === due.length || (due[i + 1].eta - a.eta) * px > 22;
      html += `<div class="land" style="left:${at(a.eta)}"${room ? '' : ` title="${a.modex}"`}><s></s>${room ? a.modex : ''}</div>`;
    });
    /* the squalls the day's forecast has */
    if (S.wx)
      for (const q of S.wx.squalls)
        if (q.from < end && q.to > from)
          html += `<div class="rain${S.wx.snow ? ' snow' : ''}" style="left:${at(q.from)};width:${wide(Math.min(q.to, end) - q.from)}" title="${S.wx.snow ? 'Snow' : 'Rain'}"></div>`;
    html += `<div class="now" style="left:${at(S.t)}"></div>`;
    set($('timeline'), html);
  }

  const SEA = ['calm sea', 'moderate sea', 'rough sea'];
  /* the weather in signs, all of it in words when it is pointed at */
  function sky(S) {
    if (!S.wx) return '';
    const w = SIM.weather(S),
      next = S.wx.squalls.filter(q => q.from > S.t).sort((a, b) => a.from - b.from)[0],
      parts = [w.night ? 'Night' : 'Day', SEA[w.sea]];
    const kind = S.wx.snow ? 'snow' : 'rain';
    if (w.falls) parts.push(kind);
    else if (next) parts.push(`${kind} from ${clockText(next.from)}`);
    const tip = `${parts.join(', ')}. Deck crews work at ${Math.round(w.work * 100)}% speed, bolter chance ${Math.round(w.bolter * 100)}%`;
    return (
      `<div class="sky" title="${tip}">` +
      (w.night ? ICON('night') : '') +
      (w.sea ? ICON('sea') : '') +
      (w.falls ? ICON(kind, 'on') : next ? `${ICON(kind)}<em>${clockText(next.from)}</em>` : '') +
      '</div>'
    );
  }
  /* what is wrong right now: a sign, who or what, the time there is, and what to do in a few words. A click on it
     shows where it is (`data-ac`, `data-place`) */
  /* what has stopped the clock, in large letters: G.why = [{ head, text, ac: { id, no } | null }] */
  const SIGN = {
    'EMERGENCY FUEL': 'fuel',
    'MAN OVERBOARD': 'man',
    'FIRE ON DECK': 'fire',
    'MISSILES INBOUND': 'raid',
    'MISSILE INBOUND': 'raid',
    'TORPEDOES IN THE WATER': 'raid',
    'TORPEDO IN THE WATER': 'raid',
    SUBMARINE: 'sub',
    'AIRCRAFT LOST': 'down',
    'FAST BOATS': 'boats',
    'COMBAT RESCUE': 'helo',
    'RESCUE ESCORT': 'csar',
    MEDEVAC: 'medevac',
    INTERCEPT: 'intercept',
    CAS: 'cas',
    ALERT: 'cat',
  };
  function why(G) {
    const el = $('why'),
      list = G.why && !G.card && !G.S.over ? G.why : null;
    el.hidden = !list;
    if (!list) return;
    set(
      el,
      list
        .map(
          q =>
            `<div>${ICON(SIGN[q.head] || 'warn')}<p><b>${q.head}</b><span>${q.text}</span></p>` +
            `${q.ac ? `<button data-why="show" data-ac="${q.ac.id}">Select ${q.ac.no}</button>` : ''}</div>`
        )
        .join('') +
        '<footer><span>Game paused</span><button data-why="close">Close</button>' +
        '<button data-why="go" class="go">Continue<kbd>Space</kbd></button></footer>'
    );
  }
  function trouble(G, V) {
    const S = G.S,
      K = SIM.K,
      out = [],
      add = (tone, icon, head, time, text, to) =>
        out.push(
          `<li class="${tone}" title="${head}${text ? '. ' + text : ''}"${to === undefined ? '' : typeof to === 'number' ? ` data-ac="${to}"` : ` data-place="${to}"`}>` +
            `${ICON(icon)}<div><b>${head}</b>${time ? `<time>${time}</time>` : ''}${text ? `<span>${text}</span>` : ''}</div></li>`
        );
    /* the next landing, and whether it would find the landing area clear */
    if (V && V.next && V.landing)
      V.foul.length
        ? add(
            'bad',
            'warn',
            'Landing area blocked',
            left(V.next.eta - S.t),
            `Move ${V.foul.map(a => (a.helo ? 'the helicopter' : a.modex)).join(', ')}`,
            V.foul[0].id
          )
        : V.leaving
          ? add(
              'warn',
              'clock',
              'Landing area clearing',
              left(V.next.eta - S.t),
              `${V.leaving.by.map(a => a.modex).join(', ')} out in ${left(V.leaving.until - S.t)}`,
              V.leaving.by[0].id
            )
          : add('ok', 'check', 'Landing area clear', left(V.next.eta - S.t), '', V.next.id);
    if (S.marshal) {
      const st = S.ac.filter(a => a.state === 'inbound' && !a.emerg && !a.bingo),
        low = st.reduce((m, a) => (!m || a.fuel < m.fuel ? a : m), null);
      add(
        'warn',
        'stack',
        'Landings on hold',
        low ? left((low.fuel - K.BINGO - 0.25) / (K.HOLD / K.DELTA + K.BURN)) : '',
        low ? `${low.modex} is lowest on fuel` : 'No aircraft waiting'
      );
    }
    if (S.raid && S.raid.told)
      add(
        'bad',
        'raid',
        S.raid.shots.every(q => q.torp)
          ? plural(S.raid.shots.length, 'Torpedo', 'Torpedoes') + ' in the water'
          : plural(S.raid.shots.length, 'Missile') + ' inbound',
        S.t < S.raid.t ? left(S.raid.t - S.t) : '',
        'The ship is under attack'
      );
    if (S.mob) add('bad', 'man', 'Man overboard', left(S.mob - S.t), 'Only helicopters can fly');
    if (S.fire) {
      const f = S.ac[S.fire.ac],
        t = S.fire.t0 + K.SPREAD - S.t;
      add(
        'bad',
        'fire',
        `Fire · ${f.modex}`,
        t > 0 ? left(t) : '',
        t > 0 ? 'Move nearby aircraft away' : 'Repair crew is on it',
        f.id
      );
    }
    for (const ev of S.events) {
      if (!ev.alert || ev.hold || S.t > ev.end) continue;
      const who = S.ac.filter(a => a.event === ev.n && !SIM.flown(a) && a.state !== 'spool');
      if (who.length)
        add(
          'bad',
          'cat',
          `${S.missions ? MISSION.name(MISSION.of(S, who[0]) || { kind: 'intercept' }) : 'Alert launch'} · ${who.map(a => a.modex).join(', ')}`,
          S.t <= ev.close ? left(ev.close - S.t) : 'Late',
          'Launch now',
          who[0].id
        );
    }
    for (const a of S.ac) {
      const kind = a.at ? DECK.nodes[a.at].kind : '';
      if (a.emerg && (a.state === 'inbound' || a.state === 'final'))
        add('bad', 'fuel', `Emergency fuel · ${a.modex}`, left(a.eta - S.t), 'Fuel for one attempt', a.id);
      else if (a.state === 'trapped' && a.dead)
        add('bad', 'tire', `Burst tire · ${a.modex}`, left(a.until - S.t), 'Then tow it off', a.id);
      else if (a.dead && kind === 'cat')
        add('bad', 'engine', `Engine fault · ${a.modex}`, '', 'Tow it off the catapult', a.id);
      else if (a.dead && kind === 'trap')
        add('bad', 'tire', `Burst tire · ${a.modex}`, '', 'Tow it off the landing area', a.id);
      if (a.hung > 0 && a.state !== 'trapped')
        add(
          'warn',
          'arm',
          `Hung weapon · ${a.modex}`,
          '',
          kind === 'spot' ? 'Being made safe' : 'Park it at the deck edge',
          a.id
        );
    }
    for (const id in S.catDown) add('warn', 'cat', `${name(id)} out of order`, left(S.catDown[id] - S.t), '', id);
    for (const id in S.lift)
      if (S.lift[id].down) add('warn', 'lift', `${name(id)} out of order`, left(S.lift[id].down - S.t), '', id);
    const H = S.helo;
    if (H && H.told && H.state === 'down')
      add('warn', 'helo', `Helicopter · ${name(H.place)}`, left(H.until - S.t), 'Unloading', H.place);
    else if (H && H.told && H.state === 'due' && !H.late)
      add(
        'warn',
        'helo',
        `Helicopter · ${name(H.place)}`,
        left(H.at - S.t),
        'Keep the spot clear or choose another',
        H.ac
      );
    else if (H && H.told && H.state === 'due')
      add(
        'bad',
        'helo',
        `Helicopter · ${name(H.place)}`,
        left(H.at + K.HELOWAIT - S.t),
        'Clear the spot or choose another',
        H.ac
      );
    /* (a telephone has no list of those who come back: here one of your own is pressed, to choose where it lands) */
    if (TOUCH.phone)
      for (const a of S.ac)
        if (a.state === 'hover' && (!a.after || a.found))
          add(
            a.passes ? 'bad' : 'warn ask',
            'helo',
            `${a.modex} · Choose spot`,
            S.t < a.eta ? left(a.eta - S.t) : 'No spot',
            a.after ? `Lands on ${name(a.after)} if you do not` : 'Choose where it lands',
            a.id
          );
    const el = $('trouble');
    el.hidden = !out.length || !!G.card || S.over;
    set(el, out.join(''));
  }

  /* what the handler would do now (Q), one line an order */
  function hints(G, V) {
    const S = G.S,
      el = $('hints');
    el.hidden = !!G.card || S.over || !V.hints;
    if (el.hidden) return;
    const lines = V.hints.map(h =>
      h.kind === 'order'
        ? `<li><b>${S.ac[h.id].modex}</b>${ICON('go')}${name(h.to)}</li>`
        : h.kind === 'steer'
          ? `<li>${ICON('wind')}${h.into ? 'Turn into the wind' : 'Turn away from the wind'}</li>`
          : `<li>${ICON('stack')}Hold landings</li>`
    );
    set(
      el,
      '<b>Hints</b>' +
        (lines.length
          ? `<ul>${lines.join('')}</ul><button><kbd>E</kbd> Apply</button>`
          : '<ul><li class="none">Nothing to do now</li></ul>')
    );
  }

  /* the bridge: is there wind over the deck, how long it can last, and what can be asked; the numbers when it is
     pointed at */
  function bridge(G) {
    const S = G.S,
      el = $('bridge');
    el.hidden = !S.ship || !!G.card;
    if (!S.ship) return;
    const sh = S.ship,
      w = SIM.wod(S),
      steady = sh.h === (sh.fox ? S.wind.from : sh.base),
      deg = v => String(Math.round(v) % 360).padStart(3, '0') + '°',
      part = Math.round((100 * sh.room) / sh.max),
      stacked = S.ac.some(o => o.state === 'inbound'),
      head = w.ok ? 'Wind OK' : steady ? 'No wind' : 'Turning',
      tip =
        `Wind over the deck: ${Math.round(w.head)} kt ahead (needs ${SIM.K.WOD}), ${Math.abs(Math.round(w.cross))} kt across ` +
        `(at most ${SIM.K.CROSS}). Wind ${S.wind.kt} kt from ${deg(S.wind.from)}, course ${deg(sh.h)}`,
      /* north up: the ship's bow points where it heads, the arrow flies with the wind */
      compass =
        '<svg class="compass" viewBox="-34 -34 68 68">' +
        '<circle r="30" class="ring"/>' +
        `<g transform="rotate(${sh.h})"><path d="M0 -19 L6 -7 L6 16 L-6 16 L-6 -7 Z" class="ship"/></g>` +
        `<g transform="rotate(${S.wind.from})"><path d="M0 -31 L0 -18 M-4.5 -23.5 L0 -18 L4.5 -23.5" class="wind"/></g>` +
        '</svg>';
    set(
      el,
      `<div class="wod ${w.ok ? 'ok' : steady ? 'warn' : ''}" title="${tip}">${compass}<b>${head}</b></div>` +
        `<div class="room${sh.lock || part < 25 ? ' bad' : ''}" title="Sea room: how long the ship can stay on this course">` +
        `${ICON('room')}<u class="g"><s style="width:${part}%"></s></u><time>${sh.lock ? 'None' : left(sh.room)}</time></div>` +
        sky(S) +
        `<p><button id="steer"${sh.fox ? '' : sh.lock ? ' disabled' : ' class="go"'}>${ICON('wind')}` +
        `${sh.fox ? 'Turn away' : 'Turn into wind'}<kbd>W</kbd></button>` +
        `<button id="delta"${stacked || S.marshal ? '' : ' disabled'}${S.marshal ? ' class="go"' : ''}>${ICON('stack')}` +
        `${S.marshal ? 'Resume landings' : 'Hold landings'}<kbd>D</kbd></button></p>`
    );
  }

  /* ---- what is chosen: who it is, what it has, what it wants next, and what can be asked of it ---- */
  const cap = t => (t ? t[0].toUpperCase() + t.slice(1) : t);
  const press = () => (TOUCH.used ? 'Tap' : 'Click');
  /* whose fault it is that an order waits */
  const blocked = (S, a) => {
    const by = ((a.order && a.order.by) || []).map(i => S.ac[i].modex);
    return by.length ? `the path is blocked by ${by.slice(0, 2).join(' and ')}` : 'the path is blocked';
  };
  function advice(S, a) {
    const minor = a.down && a.down.kind === 'minor',
      flies = (a.event || a.spare) && a.state !== 'airborne',
      need = flies && !SIM.fit(a),
      still = a.state === 'parked' || a.state === 'hookup' || a.state === 'ready';
    if (SIM.guided(S, a)) return [`${press()} a spot to land on: the rotor needs room`, S.helo.late ? 'bad' : ''];
    if (a.helo) return ['Supply helicopter', ''];
    if (a.burn) return ['Move nearby aircraft away', 'bad'];
    if (a.state === 'inbound' || a.state === 'final') return [`${press()} a spot to park after landing`, ''];
    if (a.state === 'hover') return [`${press()} a spot to land on: the rotor needs room`, a.after ? '' : 'warn'];
    if (a.state === 'spool' || a.state === 'settle') return ['', ''];
    if (a.state === 'airborne' || a.state === 'stroke' || a.state === 'diverted') return ['', ''];
    if (a.order && a.state !== 'moving') {
      const why = a.order.why;
      return a.order.hold
        ? ['Stopped by your order', 'warn']
        : [
            why === 'occupied' ? 'The spot is taken' : why === 'tractor' ? 'Waiting for a tug' : cap(blocked(S, a)),
            'warn',
          ];
    }
    if (a.hung > 0 && a.state !== 'trapped')
      return a.at && DECK.nodes[a.at].kind === 'spot'
        ? ['Weapon is being made safe', 'warn']
        : ['Park it at the deck edge', 'bad'];
    if (a.dead && a.state === 'trapped') return [`A tug can move it in ${left(a.until - S.t)}`, 'bad'];
    if (a.dead && SIM.onDeck(a) && a.state !== 'moving' && !SIM.served(a)) return ['Tow it to a parking spot', 'bad'];
    if (a.state === 'hangar') {
      if (a.down) return ['Under repair', 'warn'];
      return need ? ['Bring it up: crews work at solid spots', 'warn'] : [`${press()} an elevator to bring it up`, ''];
    }
    if (a.below) return ['On its way to the hangar', ''];
    if (a.down && !minor) return ['Send it to the hangar for repair', 'bad'];
    if (a.spray) return [`De-icing, ${left(a.spray.to - S.t)} left`, 'warn'];
    if (a.state === 'ready' && a.why) return [cap(a.why), 'warn'];
    if (still && (need || a.down) && !SIM.served(a)) return ['Move it: crews work at solid spots', 'warn'];
    if (a.state === 'moving') return ['', ''];
    if (a.down)
      return S.crew.fix.some(t => t.ac === a.id) ? ['Being repaired', ''] : ['Waiting for the repair crew', 'warn'];
    /* (a crew has it, or all of them are busy with others) */
    if (need)
      return ['fuel', 'arm'].some(k => S.crew[k].some(t => t.ac === a.id))
        ? ['Being fueled and armed', '']
        : ['Waiting for a crew', ''];
    if (flies && !a.pilot && a.event) {
      const t = Math.max(S.events[a.event - 1].open - SIM.K.MANUP, a.brief || 0) - S.t;
      return t > 0 ? [`Pilot boards in ${left(t)}`, ''] : ['Pilot is boarding', ''];
    }
    if (a.state === 'ready' || a.state === 'hookup')
      return flies ? ['Launches automatically', 'ok'] : ['Not on the launch list', 'warn'];
    if (SIM.heli(a) && flies && a.state === 'parked' && !SIM.served(a))
      return ['Move it to a spot: it cannot take off here', 'warn'];
    if (SIM.heli(a) && flies && a.state === 'parked')
      return /rotor/.test(a.why)
        ? [`${cap(a.why)}: move one of them`, 'warn']
        : ['Takes off from where it stands', 'ok'];
    if (flies && a.state === 'parked')
      return SIGNS.ice(S, a)
        ? ['Ready, but iced: the launch takes longer', 'warn']
        : ['Ready: send it to a catapult', 'ok'];
    return ['', ''];
  }
  const act = (what, key, icon, text, on) =>
    `<button data-act="${what}" title="${text}" class="${on ? 'go' : ''}">${ICON(icon)}${text}<kbd>${key}</kbd></button>`;
  /* could it go to a catapult: it flies, stands on deck and is neither there nor on its way */
  const flying = (S, a) =>
    (a.event || a.spare) &&
    !SIM.heli(a) &&
    !a.helo &&
    SIM.onDeck(a) &&
    a.state === 'parked' &&
    !(a.down && a.down.kind === 'major') &&
    !a.burn &&
    !(a.order && DECK.cats[a.order.to]) &&
    !(a.at && DECK.cats[a.at]);
  /* what can be asked of an aircraft: the same buttons in its panel and in a telephone's strip */
  function acts(S, a, air) {
    return air
      ? SIM.tanker(S) && a.state !== 'hover'
        ? act('tank', 'T', 'tanker', 'Send to tanker')
        : ''
      : (a.state === 'moving' || a.order
          ? act('hold', 'H', a.order && a.order.hold ? 'go' : 'hold', a.order && a.order.hold ? 'Continue' : 'Stop') +
            act('cancel', 'X', 'cancel', 'Cancel order')
          : '') +
          (flying(S, a) ? act('cat', 'C', 'cat', 'To catapult', SIM.fit(a) && a.pilot) : '') +
          (need(a) ? act('first', 'P', 'first', 'Serve first', a.first) : '') +
          (SIM.onDeck(a) && a.state !== 'moving' && !(a.hung > 0)
            ? act('below', '', 'hangar', 'To hangar').replace('<kbd></kbd>', '')
            : '') +
          (SIM.maySpare(S, a) ? act('spare', '', 'spare', 'Make spare').replace('<kbd></kbd>', '') : '') +
          (a.mine && Object.values(S.help || {}).some(Boolean)
            ? act('crews', '', 'tug', 'Leave to crews').replace('<kbd></kbd>', '')
            : '');
  }
  /* what hangs under it, and while it is armed anew what it had before (the user, 2026-12-29) */
  function carries(S, a) {
    if (!S.missions || a.helo) return '';
    const on = a.arm >= 1 - 1e-6,
      now = MISSION.weapons(a.load),
      had = !on && a.had && a.had !== a.load ? MISSION.weapons(a.had) : '',
      wants = on || a.event || a.spare;
    if (!wants || (!now && !had)) return '';
    const says = on ? `Armed: ${now}` : had ? `Changing weapons: ${had} to ${now || 'none'}` : `Needs weapons: ${now}`;
    return `<span class="load${on ? '' : ' off'}" title="${says}">${ICON('arm')}${had ? `<s>${had}</s>${ICON('go')}` : ''}<b>${now || 'None'}</b></span>`;
  }
  function info(S, sel, group) {
    const el = $('info');
    if (group && group.length > 1) {
      set(
        el,
        `<div class="who"><b>${group.length} aircraft</b><span>${group.map(id => S.ac[id].modex).join(', ')}</span></div>` +
          `<p>${press()} a spot, a catapult or an elevator</p>` +
          `<div class="acts">${act('hold', 'H', 'hold', 'Stop')}${act('cancel', 'X', 'cancel', 'Cancel order')}${act('first', 'P', 'first', 'Serve first')}</div>`
      );
      return;
    }
    if (sel === null) return set(el, `<div class="none">${ICON('jet')}<span>Select an aircraft</span></div>`);
    const a = S.ac[sel],
      st = brief(S, a),
      [word, tone] = advice(S, a),
      say = word || (SIGNS.ice(S, a) ? 'Iced: the launch takes longer' : ''),
      role = SIM.role(a),
      what =
        role === 'launch'
          ? MISSION.of(S, a)
            ? MISSION.name(MISSION.of(S, a)) +
              (S.events[a.event - 1].alert ? '' : `, launch ${SIM.no(S.events[a.event - 1])}`)
            : S.events[a.event - 1].alert
              ? 'Alert launch'
              : `Launch ${SIM.no(S.events[a.event - 1])}`
          : role === 'recover'
            ? (S.ashore && a.rec === 0 ? 'From shore' : 'Returning') +
              (a.event ? `, then launch ${SIM.no(S.events[a.event - 1])}` : '')
            : role === 'spare'
              ? 'Spare'
              : role === 'helo'
                ? 'Supplies'
                : S.missions
                  ? 'No mission'
                  : 'Not flying today',
      air = a.state === 'inbound' || a.state === 'final' || a.state === 'hover',
      mine = !a.helo && !['airborne', 'stroke', 'diverted', 'lost', 'spool'].includes(a.state),
      meter = (icon, cls, f, text) =>
        `<li>${ICON(icon, 'c-' + cls)}<u class="g ${cls}"><s style="width:${Math.round(100 * clamp(f, 0, 1))}%"></s></u><time>${text}</time></li>`;
    set(
      el,
      `<div class="who ${role}"><b>${a.modex}</b><span>${TYPES[a.type].name}</span>${a.stars ? `<i title="Stars for the sorties it has flown">${'★'.repeat(a.stars)}</i>` : ''}${SIGNS.ice(S, a) ? `<i class="iced" title="Iced: the catapult crew sprays it off before the launch. The hangar melts it">${ICON('snow')}</i>` : ''}<em>${what}${isTanker(S, a) && !S.missions ? ', tanker' : ''}</em></div>` +
        `<div class="at ${st.tone}">${st.icon ? ICON(st.icon) : ''}<span>${st.long}</span>` +
        (a.down && ['Needs repair', 'Hangar repair', 'In hangar'].includes(st.text) ? `<em>${a.down.what}</em>` : '') +
        a.queue.map(q => `${ICON('go', 'then')}<span>${name(q)}</span>`).join('') +
        (SIM.guided(S, a) ? `${ICON('go', 'then')}<span>${name(S.helo.place)}</span>` : '') +
        (a.after ? `${ICON('go', 'then')}<span>${name(a.after)}</span>` : '') +
        carries(S, a) +
        '</div>' +
        (a.helo
          ? ''
          : '<ul class="meters">' +
            meter('fuel', 'fuel', a.fuel / SIM.K.FULL, a.fuel.toFixed(1)) +
            (air ? '' : meter('arm', 'arm', a.arm, Math.round(a.arm * 100) + '%')) +
            (air
              ? ''
              : `<li class="${a.pilot ? 'ok' : ''}">${ICON('pilot')}<span>${a.pilot ? 'Pilot aboard' : 'No pilot'}</span></li>`) +
            '</ul>') +
        `<p class="${tone}">${say}</p>` +
        (mine ? '<div class="acts">' + acts(S, a, air) + '</div>' : '')
    );
  }
  const need = a => (a.event || a.spare) && (!SIM.fit(a) || (a.down && a.down.kind === 'minor'));

  function log(S) {
    const el = $('log-list');
    set(
      el,
      S.log
        .slice(el.classList.contains('all') ? -16 : -3)
        .reverse()
        .map(l => `<li class="${l.tone}"><time>${clockText(l.t)}</time><span>${l.text}</span></li>`)
        .join('')
    );
  }

  /* a surge is over: what counts, and why it ended */
  function surged(S, G) {
    const c = S.score,
      good = S.missions.list.filter(m => m.result === 'success').length,
      line = (n, text) => (n ? `<tr><td>${n}</td><td>${text}</td><td></td></tr>` : '');
    return (
      `<h1>${{ missed: `${SURGE.missed(S)} aircraft missed their launch`, hull: 'The ship is out of action' }[S.surge.why] || 'Surge ended'}</h1>` +
      `<h3>${SURGE.launched(S)} aircraft launched, ${clockText(S.t)}</h3>` +
      (G.records.length
        ? `<p class="par">New record: ${G.records.map(r => `${r.name} <b>${r.value}</b>`).join(', ')}</p>`
        : '') +
      '<table>' +
      line(c.onTime, 'launched on time') +
      line(c.late, 'launched late') +
      line(SURGE.missed(S), 'missed their launch') +
      line(c.traps, 'landed') +
      line(c.waveoffs, 'waved off') +
      line(c.diverts, 'diverted ashore') +
      line(good, plural(good, 'mission') + ' successful') +
      line(c.stopped, plural(c.stopped, 'missile') + ' shot down') +
      line(c.hits, plural(c.hits, 'hit') + ' on the ship') +
      line(c.down, 'aircraft shot down') +
      line(c.crunches, plural(c.crunches, 'collision')) +
      line(c.fires, plural(c.fires, 'fire')) +
      '</table><footer><button id="card-next">New Surge</button> <button id="card-menu">Main menu</button></footer>'
    );
  }

  const CARDS = {
    end: (S, G) => {
      if (S.surge) return surged(S, G);
      const c = S.score,
        p = G.par,
        par = !p
          ? ''
          : !p.done
            ? '<p class="par">Calculating the computer\'s score for this shift…</p>'
            : `<p class="par">The computer's score for this shift: <b>${p.S.score.points}</b>. ` +
              (c.points === p.S.score.points
                ? 'You matched it.'
                : `You are ${Math.abs(c.points - p.S.score.points)} points ${c.points > p.S.score.points ? 'ahead' : 'behind'}.`) +
              '</p>',
        all = S.missions ? S.missions.list.filter(m => m.kind !== 'tanker') : [],
        /* (many: only those that did not go well, and the special ones) */
        told = all.length > 10 ? all.filter(m => m.result !== 'success' || m.special) : all,
        line = (n, text, each) =>
          n ? `<tr><td>${n}</td><td>${text}</td><td>${each * n > 0 ? '+' : ''}${each * n}</td></tr>` : '';
      return (
        `<h1>Shift over</h1><h3>${c.points} of ${c.max} points, ${clockText(S.t)}</h3>` +
        (G.C ? VOYAGE.after(G.C) : '') +
        (G.daily && !G.C
          ? `<p class="par">Daily shift, ${DAILY.of(G.daily).name}</p>${DAILY.says(SAVE.daily().days[G.daily])}`
          : '') +
        (G.records.length
          ? `<p class="par">New record: ${G.records.map(r => `${r.name} <b>${r.value}</b>`).join(', ')}</p>`
          : '') +
        '<table>' +
        line(c.onTime, 'launched on time', 100) +
        line(c.late, 'launched late', 50) +
        line(c.missed, 'not launched', -100) +
        line(c.traps, 'landed', 100) +
        line(c.waveoffs, 'waved off', -50) +
        line(c.diverts, 'diverted ashore', -250) +
        line(c.crunches, plural(c.crunches, 'collision'), -200) +
        line(c.swaps, `${plural(c.swaps, 'aircraft', 'aircraft')} swapped after boarding`, -SIM.K.SWAP) +
        line(c.lost, `supply ${plural(c.lost, 'delivery', 'deliveries')} lost`, -100) +
        line(c.hits, plural(c.hits, 'hit') + ' on the ship', -300) +
        line(c.down, 'aircraft shot down', -200) +
        (S.transit
          ? SIM.packed(S)
              .map(g => line(g.ok ? 1 : 0, g.name.toLowerCase(), 150))
              .join('')
          : '') +
        (S.missions && c.mission
          ? `<tr><td></td><td>missions</td><td>${c.mission > 0 ? '+' : ''}${c.mission}</td></tr>`
          : '') +
        (c.scorched ? `<tr><td>${c.scorched}</td><td>damaged by fire</td><td></td></tr>` : '') +
        (c.bolters ? `<tr><td>${c.bolters}</td><td>${plural(c.bolters, 'bolter')} (random)</td><td></td></tr>` : '') +
        (c.tanked ? `<tr><td>${c.tanked}</td><td>refueled by the tanker</td><td></td></tr>` : '') +
        '</table>' +
        /* (in a deployment, and on a long day, the missions say enough) */
        (S.events.length > 1 && !G.C && S.events.filter(ev => !ev.alert).length < 5
          ? '<table class="events">' +
            (S.recs[0] && S.ship
              ? `<tr><td>0</td><td>${S.ashore ? 'from shore' : 'previous launch'}</td><td>${S.ashore ? '' : 'returned: '}${S.recs[0].traps} landed` +
                (S.recs[0].waveoffs ? `, ${S.recs[0].waveoffs} waved off` : '') +
                (S.recs[0].tanked ? `, ${S.recs[0].tanked} refueled` : '') +
                (S.recs[0].diverts ? `, <b class="bad">${S.recs[0].diverts} diverted</b>` : '') +
                '</td></tr>'
              : '') +
            S.events
              /* (the urgent ones are among the missions below) */
              .filter(ev => !(ev.alert && S.missions))
              .map(ev => {
                const e = ev.score,
                  r = S.recs[ev.n];
                return (
                  `<tr><td>${ev.alert ? 'A' : ev.n}</td><td>${ev.alert ? 'alert launch' : 'launch'}: ${e.onTime} on time` +
                  (e.late ? `, ${e.late} late` : '') +
                  (e.missed ? `, <b class="bad">${e.missed} missed</b>` : '') +
                  '</td><td>' +
                  (r
                    ? `returned: ${r.traps} landed` +
                      (r.waveoffs ? `, ${r.waveoffs} waved off` : '') +
                      (r.tanked ? `, ${r.tanked} refueled` : '') +
                      (r.diverts ? `, <b class="bad">${r.diverts} diverted</b>` : '')
                    : ev.back === null
                      ? ev.alert
                        ? ''
                        : 'in the air at the end of the shift'
                      : '') +
                  '</td></tr>'
                );
              })
              .join('') +
            '</table>'
          : '') +
        (S.missions
          ? (told.length < all.length
              ? `<p class="well">${ICON('check', 'ok')}${all.length - told.length} other ${plural(all.length - told.length, 'mission')} successful</p>`
              : '') +
            '<table class="events tasks">' +
            told
              .map(
                m =>
                  `<tr class="${{ success: 'ok', partial: 'warn', failed: 'bad' }[m.result] || ''}"><td>${ICON(m.kind)}</td><td>${MISSION.name(m)}${m.special ? ICON('star') : ''}</td>` +
                  `<td>${{ success: 'successful', partial: 'partly successful', failed: 'failed' }[m.result] || 'not finished'}${m.why && m.result !== 'success' ? ': ' + m.why : ''}</td></tr>`
              )
              .join('') +
            '</table>'
          : '') +
        (G.C ? '' : par) +
        '<footer>' +
        (G.C
          ? '<button id="card-tour">Continue</button>'
          : (G.daily
              ? '<button id="card-again">Try again</button> <button id="card-days">All days</button> '
              : '<button id="card-again">Restart shift</button> <button id="card-next">Next shift</button> ') +
            '<button id="card-menu">Main menu</button>') +
        '</footer>'
      );
    },
  };

  return DECK.bound({
    status,
    brief,
    blocked,
    /* the strip of a telephone: what it is doing, its fuel and weapons, what can be asked of it */
    strip(S, a) {
      const st = brief(S, a),
        air = ['inbound', 'final', 'hover'].includes(a.state),
        gone = a.helo || ['airborne', 'stroke', 'diverted', 'lost', 'spool'].includes(a.state);
      return {
        says: `<span class="${st.tone}">${st.icon ? ICON(st.icon) : ''}${st.text}</span>${a.helo ? '' : bar('fuel', a.fuel / SIM.K.FULL, 'Fuel ' + a.fuel.toFixed(1))}${air || a.helo ? '' : bar('arm', a.arm, 'Weapons ' + Math.round(a.arm * 100) + '%')}`,
        acts: gone ? '' : acts(S, a, air),
      };
    },
    left,
    /* everything but the board, from the state */
    update(G, V) {
      const S = G.S;
      set($('clock'), clockText(S.t));
      set(
        $('score'),
        S.box
          ? `Sandbox <em>${SURGE.launched(S)} launched, ${S.score.traps} landed</em>`
          : S.surge
            ? `${SURGE.launched(S)} <em>launched</em><span class="strikes" title="${Math.min(SURGE.missed(S), SURGE.MOST)} of ${SURGE.MOST} aircraft missed their launch">` +
              Array.from({ length: SURGE.MOST }, (_, i) => `<i class="${i < SURGE.missed(S) ? 'on' : ''}"></i>`).join(
                ''
              ) +
              `</span><em class="${S.surge.hull < 50 ? 'bad' : ''}" title="Ship condition">${ICON('ship')}${S.surge.hull}%</em>`
            : `${S.score.points} <em>of ${S.score.max}</em>`
      );
      $('pause').classList.toggle('on', G.paused);
      for (const b of document.querySelectorAll('#speeds [data-speed]'))
        b.classList.toggle('on', !G.paused && Number(b.dataset.speed) === G.speed);
      $('paused').hidden = !G.paused || !!G.why || !!G.card || S.over;
      why(G);
      const still = !G.card && !G.why && !S.over ? SIM.quiet(S) : '';
      $('skip').hidden = !still;
      if (still)
        set(
          $('skip'),
          `<span>No launches or landings left</span><b>${ICON('go')}${G.skip ? 'Skipping' : still === 'end' ? 'End shift' : 'Skip ahead'}</b>`
        );
      const w = S.warn[0];
      $('alarm').hidden = !w || !!G.card || S.over;
      if (w) set($('alarm'), `COLLISION IN ${Math.ceil(w.in)} s: ${S.ac[w.a].modex} and ${S.ac[w.b].modex}`);
      timeline(S);
      trouble(G, V);
      hints(G, V);
      document.body.classList.toggle('night', SIM.weather(S).night);
      bridge(G);
      lists(G);
      crews(S, G.sel);
      stack(G);
      info(S, G.sel, G.group);
      log(S);
    },
    /* show a card (there is one: 'end'), or none */
    card(kind, S, G) {
      const el = $('card');
      el.hidden = !kind;
      if (kind) set($('card-body'), CARDS[kind](S, G));
    },
    set,
    /* a line that fades: why an order was not taken */
    flash(text) {
      const el = $('flash');
      el.textContent = text;
      el.classList.remove('show');
      void el.offsetWidth;
      el.classList.add('show');
    },
  });
})();
