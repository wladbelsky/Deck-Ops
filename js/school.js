'use strict';
/* The lessons one plays (stage 10). Pure: what stands on deck in each, and its steps. A step has one thing to do; it is over
   when that is done, whichever way it was done, so there is no "next" button.
   `LIST` = [{ id, name, about, sign, deal() → a scenario, steps, end }], a step:
     says(w) → the line; note(w) → a smaller one; w — the words for what the player's hands do (`words`);
     stop: the clock stands still as the step begins; look: [x, y], where the 3D camera goes; show: panels that are seen from
     now on ('launch', 'wind', 'land', 'crews'); begin(S): what the lesson itself does then;
     mark(S, u) → { ac, to, ui }: what is pointed at — a side number, a place, a control (js/coach.js);
     free: nothing is pointed at until the player is stuck (`points`);
     done(S, u), fail(S) → a line, or ''. u: { sel: the side number selected or 0, speed, touch, queue: the next
       orders are queued (fingers) }.
   `run(i)` → R, plain data: { i, n, fail, over }; `enter(R, S)`, `check(R, S, u)` → 'next' | 'fail' | 'over' | ''. */
const SCHOOL = (() => {
  const by = (S, modex) => S.ac.find(a => a.modex === modex),
    up = a => a.state === 'stroke' || a.state === 'airborne',
    /* where it is going in the end (one in the air: where it taxis once it is down) */
    goal = a => a.after || (a.order ? a.order.to : a.move ? a.move.to : a.at),
    /* select it, then the place */
    send = (modex, to) =>
      Object.assign((S, u) => (goal(by(S, modex)) === to ? {} : u.sel === modex ? { to } : { ac: modex }), {
        /* (what the lesson wants of it: `again`) */
        sent: [[modex, to]],
      }),
    air = a => ['inbound', 'final', 'rollout', 'trapped'].includes(a.state),
    inHangar = a => a.below || a.state === 'lift' || a.state === 'hangar',
    held = a => !!(a.order && a.order.hold),
    stopIt = modex => (S, u) => (u.sel === modex ? { ui: 'hold' } : { ac: modex });

  /* what the hands do: with the mouse, or with fingers (`twice`: the first tap on a place only shows the way); a telephone
     has buttons at the left in place of the panels */
  const SIGN = { Stop: 'hold', Continue: 'go', 'Serve first': 'first' };
  const words = (touch, twice, phone) => ({
    touch,
    phone,
    click: touch ? 'Tap' : 'Click',
    again: touch && twice ? ' Tap the spot again to confirm.' : '',
    /* (what the ship and the landings are told: on a telephone that is in a panel of its own) */
    wind: button => (phone ? `Open the wind panel ${ICON('wind')} and tap <b>${button}</b>` : `Tap <b>${button}</b>`),
    /* (a telephone's button is a sign alone: it is shown) */
    key: (letter, button) =>
      touch ? `tap <b>${button}</b>${phone ? ' ' + ICON(SIGN[button]) : ''}` : `press <kbd>${letter}</kbd>`,
  });

  const jet = (modex, at, more) => ({ modex, group: 'stay', at, pilot: true, ...more }),
    flies = (modex, at, more) => jet(modex, at, { group: 'launch', event: 1, load: 'fighter', ...more }),
    /* is it on that mission */
    given = (S, kind, modex) => S.missions.list.some(m => m.kind === kind && m.ac.includes(by(S, modex).id)),
    FAR = 36000;

  const back = (modex, eta, miss) => ({ modex, group: 'recover', eta, fuel: 6, arm: 0.5, miss });
  /* one to be fueled and armed for the launch */
  const hungry = (modex, at, fuel, arm, more) => ({ ...flies(modex, at), fuel, arm, ...more });
  /* the launch's window, from now on */
  const openFor = (S, wait, long, i) => {
    const ev = S.events[i || 0];
    ev.open = S.t + wait;
    ev.close = ev.open + long;
    ev.end = ev.close + 60;
    S.limit = ev.end + 600;
  };

  const LIST = [
    {
      id: 'launch',
      name: 'Moving and launch',
      about: 'Move aircraft around the deck and launch them',
      sign: 'up',
      deal: () => ({
        seed: 7,
        open: true,
        limit: FAR,
        /* (the window is set when the lesson comes to it) */
        events: [{ open: FAR - 600, close: FAR - 300, end: FAR - 200, back: null }],
        wind: { from: 40, kt: 14, base: 110, room: 3600 },
        aircraft: [
          flies(201, 'S128'),
          flies(202, 'S168'),
          flies(203, 'S98'),
          flies(204, 'S210'),
          jet(102, 'P129'),
          jet(103, 'K1'),
          jet(104, 'F45', { pilot: false }),
          jet(105, 'F56', { pilot: false }),
        ],
      }),
      steps: [
        {
          says: w => `${w.click} aircraft <b>201</b> to select it.`,
          stop: true,
          mark: () => ({ ac: 201 }),
          done: (S, u) => u.sel === 201 || goal(by(S, 201)) === 'S200',
        },
        {
          says: w => `${w.click} the green spot <b>Corral 1</b> to send it there.${w.again}`,
          note: () =>
            '<b class="ok">Green</b>: goes now. <b class="warn">Orange</b>: waits, takes the long way around, or may hit a moving aircraft. <b class="bad">Red</b>: no path.',
          stop: true,
          mark: send(201, 'S200'),
          done: S => goal(by(S, 201)) === 'S200',
        },
        {
          says: w =>
            `It taxis there by itself. ${w.click} the <b>${w.phone ? '1×' : '4×'}</b> button to speed up time.`,
          note: w =>
            `${w.touch ? 'The pause button' : '<kbd>Space</kbd>'} stops time. You can give orders while the game is paused.`,
          mark: (S, u) => (u.speed > 1 ? { to: 'S200' } : { ui: 'speed' }),
          done: S => by(S, 201).at === 'S200' && by(S, 201).state === 'parked',
        },
        {
          says: () => 'Now <b>102</b> and <b>103</b> are moving. Pilots may not see each other.',
          note: () => 'Preventing collisions is your job.',
          look: [115, -15],
          sent: [
            [102, 'K2'],
            [103, 'P108'],
          ],
          begin(S) {
            SIM.order(S, by(S, 102).id, 'K2');
            SIM.order(S, by(S, 103).id, 'P108');
          },
          done: S => S.warn.length > 0,
        },
        {
          says: w => `They will collide. Select <b>102</b> and ${w.key('H', 'Stop')}${w.touch ? '' : ' to stop it'}.`,
          note: () => 'The red line connects the two aircraft. The number is the time left.',
          stop: true,
          mark: stopIt(102),
          done: S => held(by(S, 102)),
        },
        {
          says: w =>
            `Wait until <b>103</b> has passed. Then select <b>102</b> and ${w.key('H', 'Continue')}${w.touch ? '' : ' again'}.`,
          mark: (S, u) => (by(S, 103).at === 'P108' && held(by(S, 102)) ? stopIt(102)(S, u) : {}),
          done: S => by(S, 103).at === 'P108' && !held(by(S, 102)) && !S.warn.length,
        },
        {
          says: w =>
            `A catapult launch needs wind over the deck. ${w.touch ? w.wind('Turn into wind') + '.' : 'Press <kbd>W</kbd> to turn the ship into the wind.'}`,
          note: () => 'The ship can hold this course only for a limited time.',
          show: ['wind'],
          mark: () => ({ ui: 'wind' }),
          done: S => S.ship.fox,
        },
        {
          says: w => `Send <b>201</b> to <b>Cat 1</b>.${w.again}`,
          note: w =>
            w.phone
              ? 'The first button on the left shows the time until the launch window opens.'
              : 'It is on the launch list. The yellow bar at the top is the launch window.',
          look: [215, 5],
          show: ['launch'],
          begin(S) {
            openFor(S, 60, 540);
          },
          mark: send(201, 'C1'),
          done: S => goal(by(S, 201)) === 'C1' || up(by(S, 201)),
        },
        {
          says: () => 'Send <b>202</b> to <b>Cat 1</b> too. It waits behind the catapult for its turn.',
          mark: send(202, 'C1'),
          done: S => goal(by(S, 202)) === 'C1' || up(by(S, 202)),
        },
        {
          says: () => 'A ready aircraft launches by itself when the window is open.',
          note: () => 'The catapult crew needs a few seconds to hook it up.',
          mark: () => ({ to: 'C1' }),
          done: S => up(by(S, 201)),
        },
        {
          says: () => 'Launch <b>203</b> and <b>204</b> before the window closes. <b>Cat 2</b> is free.',
          mark: (S, u) => {
            /* (only one whose way meets nobody: whoever does as told must not run into the other) */
            const next = [204, 203].find(
              n => !up(by(S, n)) && !DECK.cats[goal(by(S, n))] && SIM.check(S, by(S, n).id, 'C2').safe
            );
            return next ? send(next, 'C2')(S, u) : {};
          },
          done: S => [201, 202, 203, 204].every(n => up(by(S, n))),
          fail: S => (S.t > S.events[0].close ? 'The launch window has closed.' : ''),
        },
      ],
      end: 'All four are in the air. Now you know how to move aircraft, prevent collisions and launch on time.',
    },
    {
      id: 'landings',
      name: 'Landings',
      about: 'Clear the landing area and bring the aircraft home',
      sign: 'down',
      deal: () => ({
        seed: 11,
        open: true,
        limit: FAR,
        events: [{ open: FAR - 600, close: FAR - 300, end: FAR - 200, back: null }],
        /* (the ship is on the flying course already) */
        wind: { from: 40, kt: 14, base: 40, room: 3600 },
        aircraft: [
          jet(101, 'K1'),
          jet(102, 'K2'),
          jet(104, 'S98'),
          jet(105, 'F66', { pilot: false }),
          jet(106, 'S210', { pilot: false }),
          back(301, 150, false),
          back(302, 600, true),
          back(303, 720, false),
        ],
      }),
      /* a landing that is waved off for a foul deck: the step is taken again */
      lands: true,
      steps: [
        {
          says: () => '<b>301</b> is coming in and the landing area is blocked. Send <b>101</b> to <b>Street 2</b>.',
          note: () => 'The landing area is the long strip at an angle to the deck.',
          stop: true,
          show: ['wind', 'land'],
          begin(S) {
            S.ship.fox = true;
            by(S, 301).eta = S.t + 150;
          },
          mark: send(101, 'S128'),
          done: S => goal(by(S, 101)) === 'S128',
        },
        {
          says: () => 'Now clear <b>102</b>: send it to <b>Finger 5</b>.',
          note: () =>
            'Landing area: <b class="bad">red</b> is blocked, <b class="warn">orange</b> will be clear in time, <b class="ok">green</b> is clear.',
          stop: true,
          /* (near enough for the area to show its color) */
          begin: S => (by(S, 301).eta = S.t + 85),
          mark: send(102, 'F87'),
          done: S => goal(by(S, 102)) === 'F87',
        },
        {
          says: w =>
            `Give <b>301</b> a spot: select it in the ${w.phone ? 'landings list' : 'list on the right'} and send it to <b>Corral 1</b>.`,
          note: () => 'It goes there after landing. Do not use the Port spots: they block the landing area.',
          stop: true,
          begin: S => (by(S, 301).eta = S.t + 75),
          mark: send(301, 'S200'),
          done: S => !!by(S, 301).after,
        },
        {
          says: () => '<b>301</b> lands and goes to its spot.',
          note: () => 'If the landing area is blocked, the aircraft has to go around.',
          look: [110, 0],
          mark: () => ({ ac: 301 }),
          done: S => !air(by(S, 301)) && by(S, 301).state === 'parked',
        },
        {
          says: () => '<b>302</b> is next. Watch it land.',
          begin: S => (by(S, 302).eta = S.t + 30),
          mark: () => ({ ac: 302 }),
          done: S => S.score.bolters > 0,
        },
        {
          says: w =>
            `<b>104</b> is crossing the landing area and <b>303</b> is close. ${w.touch ? w.wind('Hold landings') : 'Press <kbd>D</kbd> to hold all landings'}.`,
          note: () => '<b class="warn">Bolter</b>: 302 missed the wires with its hook. It goes around and tries again.',
          stop: true,
          sent: [[104, 'F45']],
          begin(S) {
            SIM.order(S, by(S, 104).id, 'F45');
            by(S, 303).eta = S.t + 40;
            by(S, 302).eta = S.t + 130;
          },
          mark: () => ({ ui: 'delta' }),
          done: S => S.marshal,
        },
        {
          says: w =>
            `Wait until <b>104</b> is off the landing area. ${w.touch ? w.wind('Resume landings') : 'Then press <kbd>D</kbd> again'}.`,
          note: () => 'Aircraft on hold burn more fuel. Do not keep them waiting for long.',
          mark: S => (SIM.foul(S).length ? { ac: 104 } : { ui: 'delta' }),
          done: S => !S.marshal && !SIM.foul(S).length,
        },
        {
          says: () =>
            'Two more to land. Give each of them a spot, first <b>303</b>, then <b>302</b>, and keep the landing area clear.',
          mark: (S, u) => {
            const lost = [303, 302].find(n => {
              const a = by(S, n);
              return !goal(a) || goal(a) === 'T';
            });
            return lost ? send(lost, lost === 303 ? 'S221' : 'S168')(S, u) : {};
          },
          done: S =>
            [302, 303].every(n => by(S, n).state === 'parked' && by(S, n).at && by(S, n).at !== 'T') &&
            !SIM.foul(S).length,
        },
      ],
      end: 'All aircraft are aboard. Now you know how to clear the landing area, assign spots early and hold landings.',
    },
    {
      id: 'turnaround',
      name: 'Turnaround',
      about: 'Fuel, weapons, repairs and the hangar',
      sign: 'fuel',
      deal: () => ({
        seed: 13,
        open: true,
        limit: FAR,
        events: [{ open: FAR - 600, close: FAR - 300, end: FAR - 200, back: null }],
        wind: { from: 40, kt: 14, base: 40, room: 3600 },
        aircraft: [
          hungry(201, 'T', 8, 0.3),
          jet(202, 'S98', { down: { kind: 'major', left: 150, what: 'engine damage' } }),
          hungry(203, undefined, 9, 0.6, { below: true }),
          hungry(204, 'S128', 6, 0.4),
          hungry(205, 'S221', 6, 0.4),
          jet(104, 'F56', { pilot: false }),
          jet(105, 'F66', { pilot: false }),
        ],
      }),
      steps: [
        {
          says: () =>
            '<b>201</b> has landed and flies again soon. It needs fuel and weapons. Send it to <b>Street 3</b>.',
          note: () => 'Crews work only at the solid spots, not at the outlined ones.',
          stop: true,
          show: ['launch', 'wind'],
          begin(S) {
            S.ship.fox = true;
            openFor(S, 420, 1800);
          },
          mark: send(201, 'S168'),
          done: S => goal(by(S, 201)) === 'S168',
        },
        {
          says: w =>
            w.touch
              ? `Give <b>201</b> its next order now: select it, tap <b>Queue</b>${w.phone ? ' ' + ICON('clock') : ''}, then <b>Cat 1</b>.${w.again}`
              : 'Give it the next order now: select <b>201</b>, hold <kbd>Shift</kbd> and click <b>Cat 1</b>.',
          note: () => 'It goes to the catapult by itself when it has fuel and weapons.',
          stop: true,
          sent: [[201, 'C1']],
          mark: (S, u) =>
            u.sel !== 201 ? { ac: 201 } : u.touch && !u.queue ? { ui: 'queue' } : { to: 'C1', then: true },
          done: S => by(S, 201).queue.includes('C1') && goal(by(S, 201)) === 'S168',
        },
        {
          says: w =>
            `The crews are busy with <b>204</b> and <b>205</b>. Select <b>201</b> and ${w.key('P', 'Serve first')} to put it next in line.`,
          note: () =>
            '<b class="c-fuel">Purple</b>: fuel. <b class="c-arm">Red</b>: weapons. Crews come by themselves.',
          stop: true,
          show: ['crews'],
          mark: (S, u) => (u.sel === 201 ? { ui: 'first' } : { ac: 201 }),
          done: S => by(S, 201).first,
        },
        {
          says: w =>
            `<b>202</b> has engine damage. Only the hangar can repair it. Select it and ${w.click.toLowerCase()} <b>To hangar</b>${w.phone ? ' ' + ICON('hangar') : ''}.`,
          note: () => 'An elevator takes it down. Smaller faults are repaired on deck.',
          sent: [[202, 'HANGAR']],
          mark: (S, u) => (u.sel === 202 ? { ui: 'below' } : { ac: 202 }),
          done: S => inHangar(by(S, 202)),
        },
        {
          says: () =>
            '<b>203</b> has to fly too, and it is in the hangar. Bring it up: select it and send it to <b>Corral 2</b>.',
          note: () => 'Fuel and weapons are loaded only on deck.',
          mark: send(203, 'S210'),
          done: S => goal(by(S, 203)) === 'S210',
        },
        {
          says: () => 'Launch all four. Send each aircraft to a catapult when it is ready.',
          note: w => `A green check mark means ready.${w.touch ? '' : ' Speed up time while the crews work.'}`,
          look: [205, 5],
          begin(S) {
            const ev = S.events[0];
            ev.open = Math.min(ev.open, S.t + 60);
          },
          mark: (S, u) => {
            const next = [201, 205, 203, 204].find(n => {
              const a = by(S, n);
              return (
                !up(a) &&
                SIM.fit(a) &&
                a.state === 'parked' &&
                !a.order &&
                !a.queue.length &&
                !DECK.cats[a.at] &&
                SIM.check(S, a.id, 'C2').safe
              );
            });
            return next ? send(next, 'C2')(S, u) : {};
          },
          done: S => [201, 203, 204, 205].every(n => up(by(S, n))),
          fail: S => (S.t > S.events[0].close ? 'The launch window has closed.' : ''),
        },
      ],
      end: 'Now you know how to refuel, rearm and repair aircraft, and launch them again.',
    },
    {
      id: 'incidents',
      name: 'Incidents',
      about: 'A fire, a burst tire, a hung weapon, a catapult out of order',
      sign: 'fire',
      deal: () => ({
        seed: 17,
        open: true,
        limit: FAR,
        events: [{ open: FAR - 600, close: FAR - 300, end: FAR - 200, back: null }],
        wind: { from: 40, kt: 14, base: 40, room: 3600 },
        aircraft: [
          jet(201, 'S200'),
          jet(202, 'S210'),
          flies(203, 'C1'),
          jet(104, 'F45', { pilot: false }),
          jet(105, 'F56', { pilot: false }),
          { ...back(301, 900, false), tire: true },
          { ...back(302, 1200, false), hung: true },
        ],
      }),
      lands: true,
      steps: [
        {
          says: () => '<b>201</b> is on fire, and <b>202</b> is next to it. Send <b>202</b> to <b>Street 2</b>.',
          note: () => 'The fire damages aircraft that stay close to it.',
          stop: true,
          look: [205, 20],
          show: ['wind', 'land'],
          begin(S) {
            S.ship.fox = true;
            SIM.burn(S, by(S, 201).id);
          },
          mark: send(202, 'S128'),
          done: S => goal(by(S, 202)) === 'S128',
        },
        {
          says: () => 'The repair crew puts the fire out by itself.',
          note: () => 'Other crews do not work near a fire.',
          mark: () => ({ ac: 201 }),
          done: S => !S.fire,
        },
        {
          says: () => '<b>301</b> is next. Watch it land.',
          look: [120, -5],
          begin: S => (by(S, 301).eta = S.t + 25),
          mark: () => ({ ac: 301 }),
          done: S => by(S, 301).dead,
        },
        {
          says: w =>
            `A tire burst. <b>301</b> blocks the landing area, and <b>302</b> is close. ${w.touch ? w.wind('Hold landings') : 'Press <kbd>D</kbd> to hold landings'}.`,
          stop: true,
          begin: S => (by(S, 302).eta = S.t + 60),
          mark: () => ({ ui: 'delta' }),
          done: S => S.marshal,
        },
        {
          says: () => '<b>301</b> cannot taxi. Send it to <b>Street 3</b>, and a tug tows it there.',
          note: () => `A tug can move it ${SIM.K.TIRE} s after the landing.`,
          stop: true,
          mark: send(301, 'S168'),
          done: S => goal(by(S, 301)) === 'S168',
        },
        {
          says: w =>
            `Wait until <b>301</b> is off the landing area. ${w.touch ? w.wind('Resume landings') : 'Then press <kbd>D</kbd> again'}.`,
          note: () => 'The repair crew changes the tire on deck.',
          mark: S => (SIM.foul(S).length ? { ac: 301 } : { ui: 'delta' }),
          done: S => !S.marshal && !SIM.foul(S).length,
        },
        {
          says: () => 'The landing area is clear. <b>302</b> is next. Watch it land.',
          look: [120, -5],
          /* (it has waited for long enough) */
          begin(S) {
            const a = by(S, 302);
            if (a.state === 'inbound') a.eta = Math.min(a.eta, S.t + 30);
          },
          mark: () => ({ ac: 302 }),
          done: S => ['trapped', 'moving', 'parked'].includes(by(S, 302).state),
        },
        {
          says: () =>
            '<b>302</b> landed with a hung weapon: it did not release. Send the aircraft to the deck edge, <b>Corral 2</b>.',
          note: () => 'It cannot go to the hangar until the weapon is safe.',
          stop: true,
          mark: send(302, 'S210'),
          done: S => goal(by(S, 302)) === 'S210',
        },
        {
          says: () => 'The weapons crew makes the weapon safe at the deck edge.',
          mark: () => ({ ac: 302 }),
          done: S => by(S, 302).state === 'parked' && !by(S, 302).hang && !(by(S, 302).hung > 0),
        },
        {
          says: () => '<b>Cat 1</b> is out of order, and <b>203</b> has to launch. Send it to <b>Cat 2</b>.',
          note: () => 'The same goes for an elevator: use another one.',
          stop: true,
          look: [215, 0],
          show: ['launch'],
          begin(S) {
            S.catDown.C1 = S.t + 1200;
            openFor(S, 0, 300);
          },
          mark: send(203, 'C2'),
          done: S => up(by(S, 203)),
          fail: S => (S.t > S.events[0].close ? 'The launch window has closed.' : ''),
        },
      ],
      end: 'Now you know what to do about a fire, a burst tire, a hung weapon and a catapult out of order.',
    },
    {
      id: 'plan',
      name: 'Changing the plan',
      about: 'Another aircraft for a mission, and the spare',
      sign: 'spare',
      deal: () => ({
        seed: 19,
        open: true,
        limit: FAR,
        brief: 40,
        events: [{ open: FAR - 600, close: FAR - 300, end: FAR - 200, back: null }],
        wind: { from: 40, kt: 14, base: 40, room: 3600 },
        aircraft: [
          flies(101, 'S221', {
            type: 'fa18f',
            load: 'strike',
            down: { kind: 'major', left: 150, what: 'engine damage' },
          }),
          flies(102, 'S128', { type: 'fa18f', load: 'strike' }),
          flies(201, 'S210'),
          flies(202, 'S98'),
          jet(103, 'S168', { type: 'fa18f', load: 'strike' }),
          jet(203, 'S200', { spare: true, load: 'fighter' }),
          jet(104, 'F56', { type: 'fa18f', load: 'strike' }),
        ],
        missions: [
          { kind: 'strike', ev: 1, need: 2, ac: [0, 1] },
          { kind: 'patrol', ev: 1, need: 2, ac: [2, 3] },
        ],
      }),
      steps: [
        {
          says: () => '<b>101</b> has engine damage and will miss the launch. <b>103</b> is free. Select <b>103</b>.',
          note: w =>
            `${w.phone ? 'The launches button opens the list of' : 'The list at the bottom left shows'} who flies which mission.`,
          stop: true,
          show: ['launch', 'wind', 'crews'],
          begin(S) {
            S.ship.fox = true;
            openFor(S, 240, 1800);
          },
          mark: () => ({ ac: 103 }),
          done: (S, u) => u.sel === 103 || given(S, 'strike', 103),
        },
        {
          says: w =>
            `The missions it can fly are green now. ${w.phone ? 'Open the launches and tap' : w.click} <b>Strike</b>: <b>103</b> takes the place of <b>101</b>.`,
          note: () => 'The new pilot needs time to get ready, and so do other weapons.',
          stop: true,
          mark: (S, u) => (u.sel === 103 ? { ui: 'strike' } : { ac: 103 }),
          done: S => given(S, 'strike', 103),
        },
        {
          says: w => `Now it is in the plan. Send <b>103</b> to <b>Cat 1</b>.${w.again}`,
          /* (it gets there before the next one sets off: their ways cross) */
          mark: send(103, 'C1'),
          done: S => ['hookup', 'ready', 'stroke', 'airborne'].includes(by(S, 103).state),
        },
        {
          says: () => 'Now <b>201</b> has a radio failure. <b>203</b> is the spare. Send it to <b>Cat 2</b>.',
          note: () =>
            'Its pilot is already aboard. Once the spare is on a catapult, it replaces an aircraft that is not ready.',
          stop: true,
          begin: S => (by(S, 201).down = { kind: 'minor', left: 900, what: 'radio failure' }),
          mark: send(203, 'C2'),
          done: S => goal(by(S, 203)) === 'C2',
        },
        {
          says: () => 'Watch <b>203</b> take over the mission of <b>201</b>.',
          look: [236, -9],
          mark: () => ({ ac: 203 }),
          done: S => given(S, 'patrol', 203),
        },
        {
          says: w =>
            `You can choose the next spare yourself. Select <b>104</b> and ${w.click.toLowerCase()} <b>Make spare</b>${w.phone ? ' ' + ICON('spare') : ''}.`,
          note: () => 'If you do not, the game chooses one.',
          stop: true,
          mark: (S, u) => (u.sel === 104 ? { ui: 'spare' } : { ac: 104 }),
          done: S => by(S, 104).spare,
        },
        {
          says: () => 'Launch the others too: <b>102</b> from <b>Cat 1</b> and <b>202</b> from <b>Cat 2</b>.',
          begin(S) {
            const ev = S.events[0];
            ev.open = Math.min(ev.open, S.t + 20);
          },
          sent: [
            [102, 'C1'],
            [202, 'C2'],
          ],
          mark: (S, u) => {
            for (const [n, c] of [
              [102, 'C1'],
              [202, 'C2'],
            ])
              if (!up(by(S, n)) && goal(by(S, n)) !== c) return send(n, c)(S, u);
            return {};
          },
          done: S => [102, 103, 202, 203].every(n => up(by(S, n))),
          fail: S => (S.t > S.events[0].close ? 'The launch window has closed.' : ''),
        },
      ],
      end: 'Now you know how to give a mission to another aircraft and how the spare works.',
    },
    {
      id: 'cycle',
      name: 'Full cycle',
      about: 'Launch, land and launch again, on your own',
      sign: 'station',
      deal: () => ({
        seed: 19,
        open: true,
        limit: FAR,
        events: [
          { open: FAR - 600, close: FAR - 300, end: FAR - 200, back: null },
          { open: FAR - 600, close: FAR - 300, end: FAR - 200, back: null },
        ],
        wind: { from: 40, kt: 14, base: 110, room: 3600 },
        aircraft: [
          flies(201, 'S128'),
          flies(202, 'S168'),
          flies(203, 'S210'),
          jet(101, 'K2'),
          jet(104, 'F45', { pilot: false }),
          jet(105, 'F56', { pilot: false }),
          ...[301, 302, 303].map((n, i) => ({ ...back(n, 900 + i * 75, false), event: 2 })),
        ],
      }),
      lands: true,
      steps: [
        {
          says: () => 'Launch <b>201</b>, <b>202</b> and <b>203</b>.',
          note: () => 'You are on your own now. If you get stuck, the game shows you what to do.',
          free: true,
          stop: true,
          show: ['launch', 'wind', 'land', 'crews'],
          begin: S => openFor(S, 60, 720),
          done: S => [201, 202, 203].every(n => up(by(S, n))),
          fail: S => (S.t > S.events[0].close ? 'The launch window has closed.' : ''),
        },
        {
          says: () => 'Bring <b>301</b>, <b>302</b> and <b>303</b> home and clear the landing area after each landing.',
          note: () => 'They fly again soon: park them where the crews work.',
          free: true,
          begin(S) {
            [301, 302, 303].forEach((n, i) => (by(S, n).eta = S.t + 150 + i * 75));
            openFor(S, 600, 900, 1);
          },
          /* (one may be on its way up again before the last is down) */
          done: S => [301, 302, 303].every(n => !air(by(S, n)) && by(S, n).at !== 'T' && goal(by(S, n)) !== 'T'),
        },
        {
          says: () => 'Refuel and rearm all three, then launch them.',
          free: true,
          begin(S) {
            const ev = S.events[1];
            ev.open = Math.min(ev.open, S.t + 120);
          },
          done: S => [301, 302, 303].every(n => up(by(S, n))),
          fail: S => (S.t > S.events[1].close ? 'The launch window has closed.' : ''),
        },
      ],
      end: 'That was a full cycle. Every shift is made up of cycles like this. You are ready for a deployment.',
    },
  ];

  const run = i => ({ i, n: -1, crashes: 0, waves: 0, fail: '', over: false, idle: null, tip: null }),
    step = R => LIST[R.i].steps[R.n];
  /* on to the next step */
  function enter(R, S) {
    R.n++;
    R.fail = '';
    R.crashes = S.score.crunches;
    R.waves = S.score.waveoffs;
    R.idle = R.tip = null;
    const s = step(R);
    if (!s) R.over = true;
    else if (s.begin) s.begin(S);
    return s;
  }
  /* The step is taken again, S: the deck as it was when it began. Whoever was under way then with an order the lesson did not ask
     for stops and forgets it, or it would drive into the same collision (the user, 2026-12-29). Where the player is on their own
     (`free`) every order is their own: those stay, unless it has failed a second time (`all`). A window that has little time
     left is held open */
  function again(R, S, all) {
    const steps = LIST[R.i].steps.slice(0, R.n + 1),
      want = {};
    for (const s of steps)
      for (const [modex, to] of s.sent || (s.mark && s.mark.sent) || []) (want[modex] = want[modex] || []).push(to);
    R.fail = '';
    R.crashes = S.score.crunches;
    R.waves = S.score.waveoffs;
    R.idle = R.tip = null;
    if (all || !step(R).free)
      for (const a of S.ac) {
        if (a.state === 'moving' || a.order || a.queue.length || a.after || a.below || a.call) {
          const asked = to => (want[a.modex] || []).includes(to);
          if (!all && asked(a.below ? 'HANGAR' : goal(a)) && a.queue.every(asked)) continue;
          if (a.state === 'moving') SIM.hold(S, a.id);
          SIM.cancel(S, a.id);
        }
      }
    for (const ev of S.events)
      if (S.t > ev.open && S.t < ev.close && ev.close < S.t + 300) {
        ev.close = S.t + 300;
        ev.end = ev.close + 60;
        S.limit = Math.max(S.limit, ev.end + 600);
      }
  }
  /* A step with nothing pointed at (`free`): the player is on their own, and is helped when nothing has been ordered for a
     while — by the clock of the deck or by their own (`u.now`: s) — with what the handler would do; sooner the next time */
  const STUCK = 30;
  function watch(R, S, u) {
    const now = u.now || 0,
      sig =
        S.ac.map(a => goal(a) + (held(a) ? 'h' : a.below ? 'b' : '') + a.queue.length).join() + S.ship.fox + S.marshal;
    if (!R.idle || R.idle.sig !== sig) {
      R.idle = { sig, t: S.t, now, wait: R.tip ? STUCK / 2 : STUCK };
      R.tip = R.tip && { at: -1, say: null };
    }
    if (Math.max(S.t - R.idle.t, now - R.idle.now) < R.idle.wait) return;
    if (!R.tip || R.tip.at < 0 || S.t - R.tip.at >= 1) R.tip = { at: S.t, say: HANDLER.hints(S)[0] || null };
  }
  /* what is pointed at now → { ac, to, ui } */
  function points(R, S, u) {
    const s = step(R);
    if (!s || R.fail) return {};
    if (!s.free) return s.mark ? s.mark(S, u) : {};
    const h = R.tip && R.tip.say;
    if (!h) return {};
    if (h.kind === 'steer') return { ui: 'wind' };
    if (h.kind === 'delta') return { ui: 'delta' };
    const { modex, state } = S.ac[h.id];
    /* (it is on its way below already) */
    if (state === 'lift') return {};
    return u.sel !== modex ? { ac: modex } : h.to === 'HANGAR' ? { ui: 'below' } : { to: h.to };
  }
  function check(R, S, u) {
    if (R.over || R.fail) return '';
    const s = step(R);
    if (S.score.crunches > R.crashes) R.fail = 'The aircraft collided.';
    else if (LIST[R.i].lands && S.score.waveoffs > R.waves)
      R.fail = `${SIM.wod(S).ok ? 'The landing area was blocked' : 'There was no wind over the deck'}. The aircraft had to go around.`;
    else if (s.done(S, u)) return R.n === LIST[R.i].steps.length - 1 ? 'over' : 'next';
    else if (s.fail) R.fail = s.fail(S);
    if (s.free && !R.fail) watch(R, S, u);
    return R.fail ? 'fail' : '';
  }
  /* the panels that are seen by now */
  const shows = R =>
    LIST[R.i].steps
      .slice(0, R.n + 1)
      .flatMap(s => s.show || [])
      .join(' ');
  return { LIST, words, run, step, enter, again, check, points, shows };
})();
