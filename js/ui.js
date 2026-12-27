'use strict';
/* The page round the board: the clock and the speeds, the time line, the lists of the launch and of the recovery, the
   crews, the radio's log, and the cards a shift begins and ends with. It reads a state of SIM and writes HTML; it
   changes nothing in the game — what is clicked is handed to main.js. */
const UI = (() => {
  const $ = id => document.getElementById(id);
  /* write an element's HTML only when it has changed: the lists stay still under the pointer */
  const set = (el, html) => {
    if (el._html === html) return;
    el._html = html;
    el.innerHTML = html;
  };
  const name = id => (id === 'HANGAR' ? 'the hangar' : DECK.nodes[id].name);
  const left = s => clockText(Math.max(0, Math.ceil(s)));

  /* why an order waits */
  const WAITS = { occupied: 'waits, it is taken', tractor: 'waits for a tractor', held: 'held' };
  /* what an aircraft is doing, in words: { text, tone: '' | 'ok' | 'warn' | 'bad' } — and what it is to do after */
  function status(S, a) {
    const st = doing(S, a);
    if (a.queue.length) st.text += ' · then ' + a.queue.map(name).join(', ');
    return st;
  }
  function doing(S, a) {
    switch (a.state) {
      case 'airborne':
        return SIM.away(S, a)
          ? { text: `airborne · back from ${clockText(S.events[a.rec - 1].back)}`, tone: 'ok' }
          : { text: 'airborne', tone: 'ok' };
      case 'diverted':
        return { text: 'diverted ashore', tone: 'bad' };
      case 'inbound':
        return {
          text:
            (a.emerg ? 'EMERGENCY FUEL · ' : '') +
            `at the ramp in ${left(a.eta - S.t)}` +
            (a.passes ? `, pass ${a.passes + 1}` : ''),
          tone: a.emerg ? 'bad' : a.fuel - SIM.K.PASS < SIM.K.BINGO ? 'warn' : '',
        };
      case 'final':
        return { text: 'on final', tone: 'warn' };
      case 'rollout':
        return { text: 'in the wires', tone: 'ok' };
      case 'trapped':
        return a.dead
          ? { text: `in the wires with a burst tyre: a tractor can take it in ${left(a.until - S.t)}`, tone: 'bad' }
          : { text: 'trapped, folding its wings', tone: 'ok' };
      case 'moving':
        if (SIM.fetching(S, a) > 1)
          return { text: `waits for its tractor: ${left(SIM.fetching(S, a))} — then ${name(a.move.to)}`, tone: '' };
        return { text: (a.below ? 'going below by ' : 'taxiing to ') + name(a.move.to), tone: '' };
      case 'hookup':
        if (a.order) break;
        return { text: `on ${name(a.at)}, hooking up`, tone: '' };
      case 'stroke':
        return { text: 'launching', tone: 'ok' };
      case 'ready':
        /* (told to leave the catapult: it does not launch, and says what it waits for) */
        if (a.order) break;
        return a.why
          ? { text: `on ${name(a.at)}: ${a.why}`, tone: 'warn' }
          : { text: `ready on ${name(a.at)}`, tone: 'ok' };
      case 'lift':
        return { text: 'on ' + name(a.at), tone: '' };
      case 'hangar':
        if (a.down) return { text: 'in the hangar, down: ' + a.down.what, tone: 'bad' };
        if (a.call) return { text: `in the hangar: ${name(a.call)} is coming down for it`, tone: '' };
        if (a.order) return { text: `in the hangar: waits for ${name(a.order.to)}`, tone: 'warn' };
        if ((a.event || a.spare) && !SIM.fit(a))
          return { text: 'in the hangar — bring it up to fuel and arm', tone: 'warn' };
        return { text: 'in the hangar', tone: '' };
    }
    const where = a.at ? name(a.at) : 'stopped on the way';
    if (a.helo) return { text: `on ${where}, unloading: off in ${left(S.helo.until - S.t)}`, tone: '' };
    if (a.burn) return { text: `${where}: ON FIRE`, tone: 'bad' };
    if (a.order)
      return {
        text: `${where} → ${name(a.order.to)}: ` + (WAITS[a.order.why] || 'the way is blocked'),
        tone: 'warn',
      };
    if (a.hung > 0)
      return {
        text:
          `${where}: a weapon that did not release — ` +
          (a.at && DECK.nodes[a.at].kind === 'spot' ? 'the red shirts make it safe' : 'park it at the edge'),
        tone: 'bad',
      };
    if (a.down) return { text: `${where}, down: ${a.down.what}`, tone: 'bad' };
    if (a.below && a.why) return { text: `${where}: ${a.why}`, tone: 'warn' };
    return { text: where, tone: a.at === 'T' || !a.at ? 'warn' : '' };
  }
  /* what an aircraft that is to fly still lacks, short: '' when it lacks nothing */
  function lacks(a) {
    const out = [];
    if (a.down) out.push(a.down.kind === 'minor' ? 'down' : 'down (hangar)');
    if (a.hung > 0) out.push('hung weapon');
    if (a.fuel < SIM.K.FULL - 1e-6) out.push('fuel ' + a.fuel.toFixed(1));
    if (a.arm < 1 - 1e-6) out.push('wpn ' + Math.round(a.arm * 100) + '%');
    if (!a.pilot) out.push('no pilot');
    return out.join(' · ');
  }

  const row = (S, a, sel, extra) => {
    const st = status(S, a),
      gone = a.state === 'airborne' || a.state === 'diverted';
    return (
      `<li data-id="${a.id}" class="${st.tone}${sel === a.id ? ' sel' : ''}${gone ? ' gone' : ''}">` +
      `<b>${a.modex}</b><span>${st.text}</span><i>${extra || ''}</i></li>`
    );
  };

  /* is it the tanker of the launch it is listed for (or is flying) */
  const isTanker = (S, a) => a.event > 0 && S.events[a.event - 1].tanker === a.id;
  /* the recovery the list shows: the one that is landing, else the next one due, else the last there was */
  function recovery(S) {
    let now = -1,
      due = -1,
      last = -1;
    for (const a of S.ac) {
      if (a.rec < 0) continue;
      const landing = ['inbound', 'final', 'rollout', 'trapped'].includes(a.state);
      if (landing && (now < 0 || a.rec < now)) now = a.rec;
      if (SIM.away(S, a) && (due < 0 || a.rec < due)) due = a.rec;
      if (a.state !== 'airborne') last = Math.max(last, a.rec);
    }
    return now >= 0 ? now : due >= 0 ? due : last;
  }

  function lists(G) {
    const S = G.S,
      sel = G.sel,
      ev = S.events[(G.tab || S.plan.n) - 1],
      flown = SIM.flown,
      launch = S.ac.filter(a => a.event === ev.n),
      n = recovery(S),
      back = S.ac.filter(a => a.rec === n),
      away = ev.score.onTime + ev.score.late,
      total = away + ev.score.missed + launch.filter(a => !flown(a)).length,
      aboard = back.filter(a => !['airborne', 'inbound', 'final', 'rollout', 'diverted'].includes(a.state)).length,
      open = S.t < ev.open ? `opens in ${left(ev.open - S.t)}` : null,
      close = S.t <= ev.close ? `closes in ${left(ev.close - S.t)}` : 'closed',
      tabs =
        S.events.length > 1
          ? S.events
              .map(e => `<button data-ev="${e.n}" class="${e.n === ev.n ? 'on' : ''}">${e.alert ? 'A' : e.n}</button>`)
              .join('')
          : '',
      tk = SIM.tanker(S),
      tanker = !S.ship ? '' : tk ? ` · tanker ${S.ac[tk.tanker].modex}: ${tk.give.toFixed(1)} to give` : ' · no tanker';
    set(
      $('launch-head'),
      `${ev.alert ? 'Alert' : 'Launch'} ${tabs}<em>${away} of ${total} away · window ${open || close}</em>`
    );
    set(
      $('launch-list'),
      launch
        .map(a =>
          row(
            S,
            a,
            sel,
            [
              isTanker(S, a) ? 'tanker' : '',
              flown(a) ? '' : lacks(a) || (a.state === 'hangar' || SIM.onDeck(a) ? 'fit' : ''),
            ]
              .filter(Boolean)
              .join(' · ')
          )
        )
        .join('')
    );
    set(
      $('recover-head'),
      `Recovery${S.ship && n >= 0 ? ' ' + n : ''} <em>${aboard} of ${back.length} aboard${tanker}</em>`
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
            [
              a.event && !flown(a) ? (S.events[a.event - 1].alert ? 'alert' : `ev ${a.event}`) : '',
              a.state === 'inbound' || a.state === 'final' ? `fuel ${a.fuel.toFixed(1)}` : '',
            ]
              .filter(Boolean)
              .join(' · ')
          )
        )
        .join('')
    );
  }

  function crews(S, sel) {
    const NAMES = { fuel: 'Fuel', arm: 'Weapons', fix: 'Repair', hangar: 'Hangar crew' },
      rows = [],
      /* work a team cannot get at: aircraft that are to fly and lack what it gives, but stand where nobody works */
      lack = { fuel: a => a.fuel < SIM.K.FULL - 1e-6, arm: a => a.arm < 1 - 1e-6 },
      away = kind => {
        const out = { below: 0, deck: 0 };
        if (!lack[kind]) return out;
        for (const a of S.ac) {
          if (!(a.event || a.spare) || !lack[kind](a) || (a.down && a.down.kind === 'major')) continue;
          if (a.state === 'hangar') out.below++;
          else if ((a.state === 'parked' || a.state === 'hookup' || a.state === 'ready') && !SIM.served(a)) out.deck++;
        }
        return out;
      };
    for (const kind in S.crew)
      S.crew[kind].forEach((t, i) => {
        const a = t.ac === null ? null : S.ac[t.ac],
          n = S.crew[kind].length > 1 ? ' ' + (i + 1) : '';
        const far = away(kind);
        /* an idle team says what it cannot get at */
        let what =
          '<span>idle</span>' +
          (far.below
            ? `<i class="warn">${far.below} wait${far.below > 1 ? '' : 's'} in the hangar</i>`
            : far.deck
              ? `<i class="warn">${far.deck} not parked</i>`
              : '');
        if (a) {
          const doing =
            S.t < t.t1
              ? 'on the way'
              : S.t < t.until
                ? 'setting up'
                : kind === 'fuel'
                  ? `${a.fuel.toFixed(1)} of ${SIM.K.FULL}`
                  : a.burn
                    ? `fighting the fire: ${left(S.fire.left)}`
                    : kind === 'arm' && a.hung > 0
                      ? `making it safe: ${Math.round((1 - a.hung) * 100)}%`
                      : kind === 'arm'
                        ? Math.round(a.arm * 100) + '%'
                        : left(a.down ? a.down.left : 0) + ' left';
          what = `<span><u>${a.modex}</u> ${doing}</span>`;
        }
        rows.push(
          `<li ${a ? `data-id="${a.id}"` : ''} class="${a && sel === a.id ? 'sel' : ''}">` +
            `<b class="c-${kind}">${NAMES[kind]}${n}</b>${what}</li>`
        );
      });
    const lifts = Object.values(S.lift)
      .map(L => {
        const text = { idle: 'up', lower: 'going down', stow: 'below', load: 'below', raise: 'coming up' }[L.phase];
        return L.down
          ? `<span class="bad">${DECK.lifts[L.id].name} out ${left(L.down - S.t)}</span>`
          : `<span class="${L.phase === 'idle' ? '' : 'warn'}">${DECK.lifts[L.id].name} ${text}</span>`;
      })
      .join(' · ');
    const free = SIM.tugsFree(S);
    rows.push(
      `<li><b class="c-tug">Tractors</b><span class="${free ? '' : 'warn'}">${free} of ${S.tugs} free</span></li>`
    );
    set($('crew-list'), rows.join('') + `<li class="lifts"><span>${lifts}</span></li>`);
  }

  function timeline(S) {
    let end = 0;
    for (const ev of S.events) end = Math.max(end, ev.close + 60);
    for (const ev of S.events) if (ev.back !== null) end = Math.max(end, ev.back + 7 * 60);
    for (const a of S.ac) if (a.state === 'inbound' || a.state === 'final') end = Math.max(end, a.eta + 45);
    end = Math.max(end, S.t + 30);
    const at = t => ((100 * t) / end).toFixed(2) + '%';
    let html = '';
    for (const ev of S.events) {
      /* a launch that is over says how it went */
      const c = ev.score,
        done = S.t > ev.close && !S.ac.some(a => a.event === ev.n && !SIM.flown(a)),
        text = done
          ? `${c.onTime + c.late} away` + (c.late ? `, ${c.late} late` : '') + (c.missed ? `, ${c.missed} missed` : '')
          : `${clockText(ev.open)}–${clockText(ev.close)}`;
      html +=
        `<div class="win${done ? ' done' : ''}" style="left:${at(ev.open)};width:${at(ev.close - ev.open)}">` +
        `${ev.alert ? 'alert' : 'launch'} ${ev.alert ? '' : S.events.length > 1 ? ev.n + ' · ' : ''}${ev.alert && !done ? '' : text}</div>`;
      if (ev.back !== null && !ev.called)
        html += `<div class="rec" style="left:${at(ev.back)};width:${at(6 * 60)}">recovery ${ev.n}</div>`;
    }
    for (const a of S.ac)
      if (a.state === 'inbound' || a.state === 'final')
        html += `<div class="land" style="left:${at(a.eta)}"><s></s>${a.modex}</div>`;
    /* the squalls the day's forecast has */
    if (S.wx)
      for (const q of S.wx.squalls)
        if (q.from < end)
          html += `<div class="rain" style="left:${at(q.from)};width:${at(Math.min(q.to, end) - q.from)}" title="rain"></div>`;
    html += `<div class="now" style="left:${at(S.t)}"></div>`;
    set($('timeline'), html);
  }

  const SEA = ['calm sea', 'the deck moves', 'a pitching deck'];
  /* the weather in a line, and what it does: '' on a fine day */
  function sky(S) {
    if (!S.wx) return '';
    const w = SIM.weather(S),
      next = S.wx.squalls.filter(q => q.from > S.t).sort((a, b) => a.from - b.from)[0],
      parts = [w.night ? 'Night' : 'Day', SEA[w.sea]];
    if (w.rain) parts.push('rain');
    else if (next) parts.push(`rain from ${clockText(next.from)}`);
    const slow = w.work < 1 ? ` · the deck works at ${Math.round(w.work * 100)}%` : '';
    return (
      `<span class="${w.rain || w.night || w.sea ? 'wx' : ''}">${parts.join(' · ')}${slow} · ` +
      `${Math.round(w.bolter * 100)}% miss the wires</span>`
    );
  }
  /* what is wrong right now, each with what it asks of the player and how long it lasts */
  function trouble(G, V) {
    const S = G.S,
      K = SIM.K,
      out = [],
      add = (tone, head, text) => out.push(`<li class="${tone}"><b>${head}</b>${text}</li>`);
    /* the next landing, and whether it would find the landing area clear */
    if (V && V.next) {
      out.push(`<li class="next">Next at the ramp: <b>${V.next.modex}</b> in ${left(V.next.eta - S.t)}</li>`);
      if (V.landing)
        out.push(
          V.foul.length
            ? `<li class="next bad"><b>FOUL DECK</b>${V.foul.map(a => (a.helo ? 'the helicopter' : a.modex)).join(', ')}</li>`
            : '<li class="next ok"><b>CLEAR DECK</b></li>'
        );
    }
    if (S.marshal) {
      const st = S.ac.filter(a => a.state === 'inbound' && !a.emerg && !a.bingo),
        low = st.reduce((m, a) => (!m || a.fuel < m.fuel ? a : m), null);
      add(
        'warn',
        'STACK HOLDING',
        low
          ? `${st.length} wait — ${low.modex} can hold ${left(((low.fuel - K.BINGO - 0.25) / K.HOLD) * K.DELTA)} more · ` +
              '<kbd>D</kbd> calls them in'
          : 'nobody is left in it · <kbd>D</kbd> ends it'
      );
    } else if (V && V.landing && V.foul.length && S.ac.some(a => a.state === 'inbound'))
      add('warn', 'HOLD THE STACK?', 'the landing area is foul · <kbd>D</kbd> makes them wait');
    if (S.mob) add('bad', 'MAN OVERBOARD', `no launch and no landing for ${left(S.mob - S.t)}`);
    if (S.fire) {
      const f = S.ac[S.fire.ac],
        t = S.fire.t0 + K.SPREAD - S.t;
      add(
        'bad',
        'FIRE',
        `${f.modex} at ${name(f.at)} — ` +
          (t > 0 ? `move its neighbours out of the ring: ${left(t)}` : 'the crash crew puts it out')
      );
    }
    for (const ev of S.events) {
      if (!ev.alert || S.t > ev.end) continue;
      const who = S.ac.filter(a => a.event === ev.n && !SIM.flown(a));
      if (who.length)
        add(
          'bad',
          'ALERT LAUNCH',
          `${who.map(a => a.modex).join(', ')}: ` + (S.t <= ev.close ? `${left(ev.close - S.t)} left` : 'late')
        );
    }
    for (const a of S.ac) {
      const kind = a.at ? DECK.nodes[a.at].kind : '';
      if (a.emerg && (a.state === 'inbound' || a.state === 'final'))
        add('bad', 'EMERGENCY FUEL', `${a.modex} at the ramp in ${left(a.eta - S.t)}: one pass`);
      else if (a.state === 'trapped' && a.dead)
        add('bad', 'BURST TYRE', `${a.modex} in the wires: a tractor can take it in ${left(a.until - S.t)}`);
      else if (a.dead && kind === 'cat')
        add('bad', 'NO START', `${a.modex} on ${name(a.at)}: tow it to a parking place`);
      else if (a.dead && kind === 'trap') add('bad', 'BURST TYRE', `${a.modex}: tow it clear of the landing area`);
      if (a.hung > 0 && a.state !== 'trapped')
        add(
          'warn',
          'HUNG WEAPON',
          `${a.modex}: ` + (kind === 'spot' ? 'being made safe' : 'park it at the edge — not in the pack, not below')
        );
    }
    for (const id in S.catDown) add('warn', name(id).toUpperCase() + ' DOWN', `back in ${left(S.catDown[id] - S.t)}`);
    for (const id in S.lift)
      if (S.lift[id].down) add('warn', name(id).toUpperCase() + ' OUT', `back in ${left(S.lift[id].down - S.t)}`);
    const H = S.helo;
    if (H && H.told && H.state === 'down') add('warn', 'HELICOPTER', `on ${name(H.place)} for ${left(H.until - S.t)}`);
    else if (H && H.told && H.state === 'due' && S.t < H.at)
      add('warn', 'HELICOPTER', `in ${left(H.at - S.t)} on ${name(H.place)}: keep it clear`);
    else if (H && H.told && H.state === 'due')
      add('bad', 'HELICOPTER', `waits for ${name(H.place)}: ${left(H.at + K.HELOWAIT - S.t)} — clear it`);
    if (S.wx && SIM.weather(S).rain) {
      const q = S.wx.squalls.find(x => S.t >= x.from && S.t < x.to);
      add('', 'RAIN', `until ${clockText(q.to)}: slower work, more bolters`);
    }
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
        ? `<li><b>${S.ac[h.id].modex}</b> → ${h.to === 'HANGAR' ? 'below' : name(h.to)}</li>`
        : h.kind === 'steer'
          ? `<li><b>Bridge</b> ${h.into ? 'turn into the wind' : 'come off the wind'}</li>`
          : '<li><b>Stack</b> wait 2:00</li>'
    );
    set(
      el,
      '<b>THE HANDLER WOULD</b>' +
        (lines.length
          ? `<ul>${lines.join('')}</ul><button><kbd>E</kbd> Do it</button>`
          : '<ul><li class="none">nothing now: wait</li></ul>')
    );
  }

  /* the bridge: the wind over the deck, the ship's course, the sea room, and what can be asked of it */
  function bridge(G) {
    const S = G.S,
      el = $('bridge');
    el.hidden = !S.ship || !!G.card;
    if (!S.ship) return;
    const sh = S.ship,
      w = SIM.wod(S),
      steady = sh.h === (sh.fox ? S.wind.from : sh.base),
      state = sh.fox
        ? w.ok
          ? 'on the flying course'
          : 'coming into the wind'
        : steady
          ? 'off the wind'
          : 'coming off the wind',
      part = Math.round((100 * sh.room) / sh.max),
      a = G.sel === null ? null : S.ac[G.sel],
      stack = S.ac.some(o => o.state === 'inbound'),
      /* north up: the ship's bow points where it heads, the arrow flies with the wind */
      compass =
        '<svg viewBox="-34 -34 68 68" width="68" height="68">' +
        '<circle r="30" class="ring"/><text y="-21" class="n">N</text>' +
        `<g transform="rotate(${sh.h})"><path d="M0 -17 L5 -6 L5 15 L-5 15 L-5 -6 Z" class="ship"/></g>` +
        `<g transform="rotate(${S.wind.from})"><path d="M0 -30 L0 -19 M-3.5 -23.5 L0 -19 L3.5 -23.5" class="wind"/></g>` +
        '</svg>';
    set(
      el,
      compass +
        `<div><b class="${w.ok ? 'ok' : 'warn'}">${w.ok ? 'WIND OVER THE DECK' : 'NO WIND OVER THE DECK'}</b>` +
        `<span>${Math.round(w.head)} kt down the deck, ${Math.abs(Math.round(w.cross))} across · needs ` +
        `${SIM.K.WOD}, at most ${SIM.K.CROSS} across</span>` +
        `<span>Wind ${S.wind.kt} kt from ${String(S.wind.from).padStart(3, '0')}° · course ` +
        `${String(Math.round(sh.h) % 360).padStart(3, '0')}° · ${state}</span>` +
        `<span class="room${sh.lock || part < 25 ? ' bad' : ''}">Sea room ${left(sh.room)}` +
        `<u><s style="width:${part}%"></s></u>${sh.lock ? 'none yet' : ''}</span>` +
        sky(S) +
        `<p><button id="steer"${sh.fox ? '' : sh.lock ? ' disabled' : ' class="go"'}><kbd>W</kbd> ` +
        `${sh.fox ? 'Come off the wind' : 'Turn into the wind'}</button>` +
        `<button id="delta"${stack || S.marshal ? '' : ' disabled'}${S.marshal ? ' class="go"' : ''}><kbd>D</kbd> ` +
        `${S.marshal ? 'Call the stack in' : 'Hold the stack'}</button>` +
        `<button id="tank"${a && a.state === 'inbound' && SIM.tanker(S) ? '' : ' disabled'}><kbd>T</kbd> To the tanker</button></p></div>`
    );
  }

  const KEYS =
    '<p><kbd>Space</kbd> pause · <kbd>1</kbd>–<kbd>4</kbd> speed · <kbd>H</kbd> hold / go · <kbd>P</kbd> serve first · ' +
    '<kbd>X</kbd> take the orders back · <kbd>Esc</kbd> let go · <kbd>Shift</kbd>+click: one more aircraft, or a ' +
    'place to go to <i>after</i> · <kbd>W</kbd> the wind · <kbd>D</kbd> hold the stack / call it in · <kbd>T</kbd> to the tanker · ' +
    '<kbd>Q</kbd> what would the handler do · <kbd>E</kbd> do it · <kbd>V</kbd> the deck in 3D · ' +
    '<kbd>G</kbd> there: look into the hangar</p>';
  function info(S, sel, group) {
    const a = sel === null ? null : S.ac[sel];
    if (group && group.length > 1) {
      set(
        $('info'),
        `<h2>${group.length} aircraft <em>${group.map(id => S.ac[id].modex).join(', ')}</em></h2>` +
          '<p>Click a catapult: they queue for it in the order you chose them. Click the hangar: all go below. Click ' +
          'any other place: they take it and the free places of its kind next to it.</p>' +
          '<p class="warn">They all set off at once — nobody keeps them apart.</p>' +
          KEYS
      );
      return;
    }
    if (!a) {
      set(
        $('info'),
        '<h2>Orders</h2><p>Click an aircraft, then click where it should go: a place, an elevator, the hangar. Green can ' +
          'be reached now; over a red place you see who is in the way; amber means the way crosses one that is under ' +
          'way — nobody stops them for you.</p>' +
          KEYS
      );
      return;
    }
    const st = status(S, a),
      role = SIM.role(a),
      what =
        role === 'helo'
          ? 'supplies: not yours to move'
          : role === 'launch'
            ? S.events[a.event - 1].alert
              ? 'the alert launch'
              : `launch ${a.event}`
            : role === 'recover'
              ? 'coming back' + (a.event ? `, flies again in launch ${a.event}` : '')
              : role === 'spare'
                ? 'spare: flies in place of one that is down'
                : 'not flying',
      air = !SIM.onDeck(a) && a.state !== 'hangar' && a.state !== 'lift',
      flies = (a.event || a.spare) && a.state !== 'airborne',
      need = flies ? lacks(a) : '',
      where = SIM.served(a)
        ? ''
        : a.state === 'hangar' && need && !(a.down && a.down.kind === 'major')
          ? ' <b>Nobody fuels or arms in the hangar</b> (it only mends): bring it up and park it at the edge, in the ' +
            'pack or by a catapult.'
          : (a.state === 'parked' || a.state === 'hookup' || a.state === 'ready') && (need || a.down)
            ? ' The crews do not work here: not on a catapult, an elevator or in the wires.'
            : '';
    set(
      $('info'),
      `<h2>${a.modex} <em>${TYPES[a.type].name} · ${what}</em></h2><p class="${st.tone}">${st.text}</p>` +
        (a.queue.length && DECK.nodes[a.queue[0]] && DECK.nodes[a.queue[0]].kind === 'cat' && !a.order
          ? '<p>It goes on to the catapult by itself once it is fit to fly.</p>'
          : '') +
        (a.burn
          ? '<p class="bad">It burns. The crash crew — the green shirts — puts it out; whatever still stands inside ' +
            'the red ring when the count is over is scorched. Move the neighbours away.</p>'
          : '') +
        (a.hung > 0
          ? '<p class="bad">A weapon did not release. Park it <b>at the edge</b> — not in the pack, not by a catapult, ' +
            `not below: there the red shirts make it safe in ${clockText(SIM.K.SAFE)}, before anybody else works on it.</p>`
          : '') +
        (a.dead && SIM.onDeck(a)
          ? '<p class="bad">It does not run: a tractor tows it, and the deck crew mends it at a parking place.</p>'
          : '') +
        (!a.pilot && SIM.onDeck(a) && !a.helo
          ? `<p>Nobody is in it: it is towed, and every move needs a tractor.${
              a.event && S.t < S.events[a.event - 1].open - SIM.K.MANUP
                ? ` Its pilot comes ${left(S.events[a.event - 1].open - SIM.K.MANUP - S.t)} from now.`
                : ''
            }</p>`
          : '') +
        (flies
          ? `<p>${need ? 'Lacks: ' + need + '.' : 'Fit to fly.'}${a.first ? ' <b>Served first.</b>' : ''}${where}</p>`
          : '') +
        (a.down && !flies ? `<p class="bad">Down: ${a.down.what}.${where}</p>` : '') +
        (a.down && a.down.kind === 'major' && a.state !== 'hangar'
          ? '<p>Only the hangar can mend it: send it below.</p>'
          : '') +
        (a.after ? `<p>Goes to ${name(a.after)} once it is ${a.state === 'hangar' ? 'up' : 'down'}.</p>` : '') +
        (a.state === 'inbound' && S.ship
          ? `<p>Fuel ${a.fuel.toFixed(1)}: a pass costs ${SIM.K.PASS}, under ${SIM.K.BINGO} it cannot try again. ` +
            (SIM.tanker(S)
              ? `<kbd>T</kbd> sends it to the tanker: +${SIM.K.SIP}, and it lands last.</p>`
              : 'No tanker is overhead: it would divert ashore.</p>')
          : '') +
        `<p>${
          a.helo || a.burn
            ? ''
            : air
              ? 'Click the place it should taxi to after it has landed.'
              : a.state === 'hangar'
                ? 'Click an elevator, or a place on deck, to bring it up.'
                : 'Click a place to send it there.'
        }</p>` +
        KEYS
    );
  }

  function log(S) {
    set(
      $('log-list'),
      S.log
        .slice(-9)
        .reverse()
        .map(l => `<li class="${l.tone}"><b>${clockText(l.t)}</b><span>${l.text}</span></li>`)
        .join('')
    );
  }

  const CARDS = {
    start: (S, G) =>
      S.ship
        ? '<h1>Deck Ops</h1><h3>The air plan of a day</h3>' +
          `<p class="pick">Launches today: ${[2, 3, 4]
            .map(n => `<button data-events="${n}" class="${S.events.length === n ? 'on' : ''}">${n}</button>`)
            .join('')} <em>${S.events.length} launches is about ${Math.round(S.limit / 60) - 6} minutes at 1×` +
          `${S.events.length > 2 ? ' — a long day' : ''}</em></p>` +
          `<p class="pick">What goes wrong: ${['nothing', 'a little', 'a lot', 'everything']
            .map((t, h) => `<button data-hard="${h}" class="${G.hard === h ? 'on' : ''}">${t}</button>`)
            .join('')}${
            S.wx
              ? ` <em>today: ${sky(S)
                  .replace(/<[^>]+>/g, '')
                  .split(' · ')
                  .slice(0, 3)
                  .join(', ')
                  .toLowerCase()}</em>`
              : ''
          }</p>` +
          '<p><b class="c-launch">Launch 1</b> stands ready. Every launch <b class="c-recover">comes back</b> after the ' +
          'launch that follows it, is fuelled and armed again and flies two launches later. The time line on top is the plan.</p>' +
          '<ul><li>Click an aircraft, then a place, an elevator or the hangar. A catapult launches whoever is on it, is listed ' +
          'for the launch and is fit: <b class="c-fuel">fuelled</b>, <b class="c-arm">armed</b>, not down, its pilot in it. ' +
          '<kbd>Shift</kbd>+click a place: go there <i>after</i>.</li>' +
          '<li><b>The wind.</b> Nothing launches and nothing lands without wind over the deck: ask the bridge to turn ' +
          'into the wind with <kbd>W</kbd> — the turn takes about a minute. The ship can hold that course only for so ' +
          'long (<b>sea room</b>); a minute and a half off the wind wins it back. Come off it whenever nothing flies.</li>' +
          '<li><b>The stack.</b> Those who come back land a minute apart, the one with the least fuel first. A wave-off ' +
          'costs fuel; with too little left an aircraft goes to the <b>tanker</b> — one aircraft of every launch — or, with ' +
          'no tanker overhead, ashore. <kbd>T</kbd> sends one there yourself, <kbd>D</kbd> puts the whole stack in the <b>holding pattern</b> until you call it in — for when the landing area cannot be cleared in time; it costs them fuel.</li>' +
          '<li>Whoever has not flown a launch two and a half minutes after its window is closed has missed it.</li>' +
          '<li>The crews work on deck only — <b>nobody fuels or arms in the hangar</b>. Three tractors; pilots come five ' +
          'minutes before their window. Nobody stops two aircraft under way from running into each other: <kbd>H</kbd> holds one.</li>' +
          (G.hard
            ? '<li><b>What goes wrong</b> is said on the radio and stays listed at the top left until it is over: a ' +
              'catapult or an elevator out of order; an aircraft that <b class="bad">will not start</b> (tow it off its ' +
              'catapult), a <b class="bad">burst tyre</b> in the wires, a <b class="bad">weapon that did not release</b> ' +
              '(park it at the edge, not below)' +
              (G.hard > 1 ? '; emergency fuel, a helicopter that needs its place clear, a man overboard' : '') +
              (G.hard > 2 ? '; a fire, an alert launch' : '') +
              '. Rain, night and the sea make the deck slower and more landings miss the wires.</li>'
            : '') +
          '</ul>' +
          '<p>The clock is stopped: look round, give your first orders, then press <kbd>Space</kbd>. Stuck? ' +
          '<kbd>Q</kbd> shows what the handler would do now.</p>' +
          '<button id="card-go">Take the deck</button>'
        : S.events.length < 2
          ? '<h1>Deck Ops</h1><h3>First shift — a launch and a recovery</h3>' +
            '<p>You run the flight deck. <b class="c-launch">Six aircraft</b> must be launched inside the launch window; a few ' +
            'minutes later <b class="c-recover">six more</b> come back, a minute apart, each with fuel for only a pass or two.</p>' +
            '<ul><li>Click an aircraft, then a place. A catapult launches whoever is on it and is due to fly.</li>' +
            '<li>No two aircraft share a place, and one that is in the way has to be moved first.</li>' +
            '<li><b>Nobody stops two aircraft that are under way from running into each other</b> — hold one with ' +
            '<kbd>H</kbd> when the red warning shows.</li>' +
            '<li>A landing needs the whole landing area clear ten seconds before it — or it is waved off and comes round again.</li></ul>' +
            '<p>The clock is stopped: look round, give your first orders, then press <kbd>Space</kbd>.</p>' +
            '<button id="card-go">Take the deck</button>'
          : '<h1>Deck Ops</h1><h3>A whole cycle — two launches and a recovery between them</h3>' +
            '<p><b class="c-launch">Launch 1</b> stands ready on deck. Then <b class="c-recover">six come back</b>, and ' +
            '<b class="c-launch">launch 2</b> is made of three of them and of three that stand in the hangar.</p>' +
            '<ul><li>Click an aircraft, then a place, an elevator or the hangar. A catapult launches whoever is on it, is listed ' +
            'for the launch and is fit: <b class="c-fuel">fuelled</b>, <b class="c-arm">armed</b>, not down, its pilot in it.</li>' +
            '<li><b>Four catapults</b>: two on the bow, two on the waist — those lie on the landing area, and an aircraft on ' +
            'one fouls it.</li>' +
            '<li>An aircraft with nobody in it is towed, and so is every push back into a place at the edge or onto an ' +
            'elevator: there are <b>three tractors</b>. Pilots come five minutes before their window.</li>' +
            '<li><kbd>Shift</kbd>+click a place gives an order for <i>after</i>: "park there, then the catapult" — it goes on ' +
            'to the catapult once it is fit. <kbd>Shift</kbd>+click aircraft to choose several.</li>' +
            '<li>The crews work by themselves, two aircraft at a time each, on whatever is parked <b>on deck</b> — not on a ' +
            'catapult, an elevator or in the wires. <b>Nobody fuels or arms in the hangar</b>: it keeps aircraft out of ' +
            'the way and mends them. Bring up early what is to fly. <kbd>P</kbd> puts an aircraft first.</li>' +
            '<li>Some come back <b class="bad">down</b>. A small fault is mended on deck; a big one only in the hangar — or the ' +
            'spare flies in its place: put it on a catapult.</li>' +
            '<li><b>Nobody stops two aircraft that are under way from running into each other.</b> A way is checked when it ' +
            'is begun; after that, hold one with <kbd>H</kbd> when the red warning shows. A collision puts both down.</li>' +
            '<li>A landing needs the landing area clear ten seconds before it.</li></ul>' +
            '<p>The clock is stopped: look round, give your first orders, then press <kbd>Space</kbd>.</p>' +
            '<button id="card-go">Take the deck</button>',
    end: (S, G) => {
      const c = S.score,
        p = G.par,
        par = !p
          ? ''
          : !p.done
            ? '<p class="par">The handler is playing the same day to compare…</p>'
            : `<p class="par">The handler made <b>${p.S.score.points}</b> of this same day — you ` +
              (c.points > p.S.score.points
                ? `beat it by ${c.points - p.S.score.points}.`
                : c.points === p.S.score.points
                  ? 'matched it.'
                  : `are ${p.S.score.points - c.points} short of it.`) +
              '</p>',
        line = (n, text, each) =>
          n ? `<tr><td>${n}</td><td>${text}</td><td>${each * n > 0 ? '+' : ''}${each * n}</td></tr>` : '';
      return (
        `<h1>Shift over — ${c.points} of ${c.max}</h1><h3>${clockText(S.t)} on the clock</h3><table>` +
        line(c.onTime, 'launched in the window', 100) +
        line(c.late, 'launched late', 50) +
        line(c.missed, 'never launched', -100) +
        line(c.traps, 'trapped', 100) +
        line(c.waveoffs, 'waved off a foul deck', -50) +
        line(c.diverts, 'diverted ashore', -250) +
        line(c.crunches, 'collisions on deck', -200) +
        line(c.lost, 'supplies that went back ashore', -100) +
        (c.scorched ? `<tr><td>${c.scorched}</td><td>scorched by the fire</td><td></td></tr>` : '') +
        (c.bolters ? `<tr><td>${c.bolters}</td><td>missed the wires (not your doing)</td><td></td></tr>` : '') +
        (c.tanked ? `<tr><td>${c.tanked}</td><td>sent to the tanker</td><td></td></tr>` : '') +
        '</table>' +
        (S.events.length > 1
          ? '<table class="events">' +
            (S.recs[0] && S.ship
              ? `<tr><td>0</td><td>the launch before this shift</td><td>back: ${S.recs[0].traps} trapped` +
                (S.recs[0].waveoffs ? `, ${S.recs[0].waveoffs} waved off` : '') +
                (S.recs[0].tanked ? `, ${S.recs[0].tanked} to the tanker` : '') +
                (S.recs[0].diverts ? `, <b class="bad">${S.recs[0].diverts} ashore</b>` : '') +
                '</td></tr>'
              : '') +
            S.events
              .map(ev => {
                const e = ev.score,
                  r = S.recs[ev.n];
                return (
                  `<tr><td>${ev.alert ? 'A' : ev.n}</td><td>${ev.alert ? 'alert ' : ''}launch: ${e.onTime} on time` +
                  (e.late ? `, ${e.late} late` : '') +
                  (e.missed ? `, <b class="bad">${e.missed} missed</b>` : '') +
                  '</td><td>' +
                  (r
                    ? `back: ${r.traps} trapped` +
                      (r.waveoffs ? `, ${r.waveoffs} waved off` : '') +
                      (r.tanked ? `, ${r.tanked} to the tanker` : '') +
                      (r.diverts ? `, <b class="bad">${r.diverts} ashore</b>` : '')
                    : ev.back === null
                      ? ev.alert
                        ? ''
                        : 'still out when the shift ended'
                      : '') +
                  '</td></tr>'
                );
              })
              .join('') +
            '</table>'
          : '') +
        par +
        '<button id="card-again">The same shift again</button> <button id="card-next">Another shift</button>'
      );
    },
  };

  return {
    status,
    lacks,
    /* everything but the board, from the state */
    update(G, V) {
      const S = G.S;
      set($('clock'), clockText(S.t));
      set($('score'), `${S.score.points} <em>of ${S.score.max}</em>`);
      $('pause').classList.toggle('on', G.paused);
      for (const b of document.querySelectorAll('#speeds [data-speed]'))
        b.classList.toggle('on', !G.paused && Number(b.dataset.speed) === G.speed);
      $('paused').hidden = !G.paused || !!G.card || S.over;
      const w = S.warn[0];
      $('alarm').hidden = !w || !!G.card || S.over;
      if (w)
        set($('alarm'), `COLLISION in ${Math.ceil(w.in)} s: ${S.ac[w.a].modex} and ${S.ac[w.b].modex} — hold one (H)`);
      timeline(S);
      trouble(G, V);
      hints(G, V);
      document.body.classList.toggle('night', SIM.weather(S).night);
      bridge(G);
      lists(G);
      crews(S, G.sel);
      info(S, G.sel, G.group);
      log(S);
    },
    /* show a card ('start' | 'end'), or none */
    card(kind, S, G) {
      const el = $('card');
      el.hidden = !kind;
      if (kind) set($('card-body'), CARDS[kind](S, G));
    },
    /* a line that fades: why an order was not taken */
    flash(text) {
      const el = $('flash');
      el.textContent = text;
      el.classList.remove('show');
      void el.offsetWidth;
      el.classList.add('show');
    },
  };
})();
