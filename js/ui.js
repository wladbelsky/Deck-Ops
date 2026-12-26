'use strict';
/* The page round the board: the clock and the speeds, the time line, the lists of the launch and of the recovery, the
   radio's log, and the cards a shift begins and ends with. It reads a state of SIM and writes HTML; it changes
   nothing in the game — what is clicked is handed to main.js. */
const UI = (() => {
  const $ = id => document.getElementById(id);
  /* write an element's HTML only when it has changed: the lists stay still under the pointer */
  const set = (el, html) => {
    if (el._html === html) return;
    el._html = html;
    el.innerHTML = html;
  };
  const name = id => DECK.nodes[id].name;

  /* what an aircraft is doing, in words: { text, tone: '' | 'ok' | 'warn' | 'bad' } */
  function status(S, a) {
    switch (a.state) {
      case 'airborne':
        return { text: 'airborne', tone: 'ok' };
      case 'diverted':
        return { text: 'diverted ashore', tone: 'bad' };
      case 'inbound':
        return {
          text: `at the ramp in ${clockText(Math.ceil(a.eta - S.t))}` + (a.passes ? `, pass ${a.passes + 1}` : ''),
          tone: a.fuel - SIM.K.PASS < SIM.K.BINGO ? 'warn' : '',
        };
      case 'final':
        return { text: 'on final', tone: 'warn' };
      case 'rollout':
        return { text: 'in the wires', tone: 'ok' };
      case 'trapped':
        return { text: 'trapped, folding its wings', tone: 'ok' };
      case 'moving':
        return { text: 'taxiing to ' + name(a.move.to), tone: '' };
      case 'hookup':
        return { text: `on ${name(a.at)}, hooking up`, tone: '' };
      case 'stroke':
        return { text: 'launching', tone: 'ok' };
      case 'ready':
        return a.why
          ? { text: `on ${name(a.at)}: ${a.why}`, tone: 'warn' }
          : { text: `ready on ${name(a.at)}`, tone: 'ok' };
    }
    if (a.order)
      return {
        text:
          `${name(a.at)} → ${name(a.order.to)}: ` +
          (a.order.why === 'occupied' ? 'waits, it is taken' : 'the way is blocked'),
        tone: 'warn',
      };
    return { text: name(a.at), tone: a.at === 'T' ? 'warn' : '' };
  }

  const row = (S, a, sel, extra) => {
    const st = status(S, a),
      gone = a.state === 'airborne' || a.state === 'diverted';
    return (
      `<li data-id="${a.id}" class="${st.tone}${sel === a.id ? ' sel' : ''}${gone ? ' gone' : ''}">` +
      `<b>${a.modex}</b><span>${st.text}</span><i>${extra || ''}</i></li>`
    );
  };

  function lists(S, sel) {
    const launch = S.ac.filter(a => a.group === 'launch'),
      back = S.ac.filter(a => a.group === 'recover'),
      away = launch.filter(a => a.state === 'airborne' || a.state === 'stroke').length,
      aboard = back.filter(a => SIM.onDeck(a)).length,
      open = S.t < S.plan.open ? `opens in ${clockText(Math.ceil(S.plan.open - S.t))}` : null,
      close = S.t <= S.plan.close ? `closes in ${clockText(Math.ceil(S.plan.close - S.t))}` : 'closed';
    set($('launch-head'), `Launch <em>${away} of ${launch.length} away · window ${open || close}</em>`);
    set($('launch-list'), launch.map(a => row(S, a, sel)).join(''));
    set($('recover-head'), `Recovery <em>${aboard} of ${back.length} aboard</em>`);
    set(
      $('recover-list'),
      back
        .slice()
        .sort((a, b) => (SIM.onDeck(a) ? 0 : a.eta) - (SIM.onDeck(b) ? 0 : b.eta))
        .map(a => row(S, a, sel, a.state === 'inbound' || a.state === 'final' ? `fuel ${a.fuel.toFixed(1)}` : ''))
        .join('')
    );
  }

  function timeline(S) {
    let end = S.plan.close + 60;
    for (const a of S.ac) if (a.state === 'inbound' || a.state === 'final') end = Math.max(end, a.eta + 45);
    end = Math.max(end, S.t + 30);
    const at = t => ((100 * t) / end).toFixed(2) + '%';
    let html =
      `<div class="win" style="left:${at(S.plan.open)};width:${at(S.plan.close - S.plan.open)}">` +
      `launch ${clockText(S.plan.open)}–${clockText(S.plan.close)}</div>`;
    for (const a of S.ac)
      if (a.state === 'inbound' || a.state === 'final')
        html += `<div class="land" style="left:${at(a.eta)}"><s></s>${a.modex}</div>`;
    html += `<div class="now" style="left:${at(S.t)}"></div>`;
    set($('timeline'), html);
  }

  function info(S, sel) {
    const a = sel === null ? null : S.ac[sel];
    if (!a) {
      set(
        $('info'),
        '<h2>Orders</h2><p>Click an aircraft, then click where it should go. Green places can be reached now; over a red ' +
          'one you see who is in the way.</p><p><kbd>Space</kbd> pause · <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> speed · ' +
          '<kbd>Esc</kbd> let go · <kbd>X</kbd> take the order back</p>'
      );
      return;
    }
    const st = status(S, a),
      what = {
        launch: 'to launch in this window',
        stay: 'not flying this event',
        recover: 'coming back from the last event',
      }[a.group],
      air = !SIM.onDeck(a);
    set(
      $('info'),
      `<h2>${a.modex} <em>${TYPES[a.type].name} · ${what}</em></h2><p class="${st.tone}">${st.text}</p>` +
        (a.after ? `<p>Goes to ${name(a.after)} once it is down.</p>` : '') +
        `<p>${air ? 'Click the place it should taxi to after it has landed.' : 'Click a place to send it there.'}` +
        (a.group === 'launch' ? ' A catapult launches it.' : '') +
        '</p>'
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
    start: () =>
      '<h1>Deck Ops</h1><h3>First shift — a grey-box of the game</h3>' +
      '<p>You run the flight deck. <b class="c-launch">Six aircraft</b> must be launched inside the launch window; a few ' +
      'minutes later <b class="c-recover">six more</b> come back, a minute apart, each with fuel for only a pass or two.</p>' +
      '<ul><li>Click an aircraft, then a place. A catapult launches whoever is on it and is due to fly.</li>' +
      '<li>No two aircraft share a place, and one that is in the way has to be moved first.</li>' +
      '<li>A landing needs the whole landing area clear ten seconds before it — or it is waved off and comes round again.</li>' +
      '<li>Tell a returning aircraft where to go before it lands, so that it clears the wires for the next.</li></ul>' +
      '<p>The clock is stopped: look round, give your first orders, then press <kbd>Space</kbd>.</p>' +
      '<button id="card-go">Take the deck</button>',
    end: S => {
      const c = S.score,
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
        (c.bolters ? `<tr><td>${c.bolters}</td><td>missed the wires (not your doing)</td><td></td></tr>` : '') +
        '</table><button id="card-again">The same shift again</button> <button id="card-next">Another shift</button>'
      );
    },
  };

  return {
    status,
    /* everything but the board, from the state */
    update(G) {
      const S = G.S;
      set($('clock'), clockText(S.t));
      set($('score'), `${S.score.points} <em>of ${S.score.max}</em>`);
      $('pause').classList.toggle('on', G.paused);
      for (const b of document.querySelectorAll('#speeds [data-speed]'))
        b.classList.toggle('on', !G.paused && Number(b.dataset.speed) === G.speed);
      $('paused').hidden = !G.paused || !!G.card || S.over;
      timeline(S);
      lists(S, G.sel);
      info(S, G.sel);
      log(S);
    },
    /* show a card ('start' | 'end'), or none */
    card(kind, S) {
      const el = $('card');
      el.hidden = !kind;
      if (kind) set($('card-body'), CARDS[kind](S));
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
