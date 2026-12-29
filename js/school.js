'use strict';
/* The lessons one plays (stage 10). Pure: what stands on deck in each, and its steps. A step has one thing to do; it is over
   when that is done, whichever way it was done, so there is no "next" button.
   `LIST` = [{ id, name, about, sign, deal() → a scenario, steps, end }], a step:
     says(w) → the line; note(w) → a smaller one; w — the words for what the player's hands do (`words`);
     stop: the clock stands still as the step begins; look: [x, y], where the 3D camera goes; show: panels that are seen from
     now on ('launch', 'wind', 'land', 'crews'); begin(S): what the lesson itself does then;
     mark(S, u) → { ac, to, ui }: what is pointed at — a side number, a place, a control (js/coach.js);
     done(S, u), fail(S) → a line, or ''. u: { sel: the side number selected or 0, speed, touch, queue: the next
       orders are queued (fingers) }.
   `run(i)` → R, plain data: { i, n, fail, over }; `enter(R, S)`, `check(R, S, u)` → 'next' | 'fail' | 'over' | ''. */
const SCHOOL = (() => {
  const by = (S, modex) => S.ac.find(a => a.modex === modex),
    up = a => a.state === 'stroke' || a.state === 'airborne',
    /* where it is going in the end (one in the air: where it taxis once it is down) */
    goal = a => a.after || (a.order ? a.order.to : a.move ? a.move.to : a.at),
    /* select it, then the place */
    send = (modex, to) => (S, u) => (goal(by(S, modex)) === to ? {} : u.sel === modex ? { to } : { ac: modex }),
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
    again: touch && twice ? ' Tap it again to confirm.' : '',
    /* (a telephone's button is a sign alone: it is shown) */
    key: (letter, button) =>
      touch ? `tap <b>${button}</b>${phone ? ' ' + ICON(SIGN[button]) : ''}` : `press <kbd>${letter}</kbd>`,
  });

  const jet = (modex, at, more) => ({ modex, group: 'stay', at, pilot: true, ...more }),
    flies = (modex, at) => jet(modex, at, { group: 'launch', event: 1, load: 'fighter' }),
    FAR = 36000;

  const back = (modex, eta, miss) => ({ modex, group: 'recover', eta, fuel: 6, arm: 0.5, miss });
  /* one to be fueled and armed for the launch */
  const hungry = (modex, at, fuel, arm, more) => ({ ...flies(modex, at), fuel, arm, ...more });
  /* the launch's window, from now on */
  const openFor = (S, wait, long) => {
    const ev = S.events[0];
    ev.open = S.t + wait;
    ev.close = ev.open + long;
    ev.end = ev.close + 60;
    S.limit = ev.end + 600;
  };

  const LIST = [
    {
      id: 'launch',
      name: 'Moving and launch',
      about: 'Move aircraft around the deck and send them up',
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
            '<b class="ok">Green</b>: goes now. <b class="warn">Amber</b>: has to wait. <b class="bad">Red</b>: no path.',
          stop: true,
          mark: send(201, 'S200'),
          done: S => goal(by(S, 201)) === 'S200',
        },
        {
          says: w => `It taxis there by itself. ${w.click} <b>${w.touch ? '1×' : '4×'}</b> to speed up time.`,
          note: w =>
            `${w.touch ? 'The pause button' : '<kbd>Space</kbd>'} stops time. You can give orders while the game is paused.`,
          mark: (S, u) => (u.speed > 1 ? { to: 'S200' } : { ui: 'speed' }),
          done: S => by(S, 201).at === 'S200' && by(S, 201).state === 'parked',
        },
        {
          says: () => 'Now <b>102</b> and <b>103</b> are moving. Pilots may not see each other.',
          note: () => 'Preventing collisions is your job.',
          look: [115, -15],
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
          says: w => `Wait until <b>103</b> has passed. Then select <b>102</b> and ${w.key('H', 'Continue')} again.`,
          mark: (S, u) => (by(S, 103).at === 'P108' && held(by(S, 102)) ? stopIt(102)(S, u) : {}),
          done: S => by(S, 103).at === 'P108' && !held(by(S, 102)) && !S.warn.length,
        },
        {
          says: w =>
            `Nothing launches without wind over the deck. ${w.touch ? 'Tap <b>Turn into wind</b>.' : 'Press <kbd>W</kbd> to turn the ship.'}`,
          note: () => 'The ship can hold this course only for a limited time.',
          show: ['wind'],
          mark: () => ({ ui: 'wind' }),
          done: S => S.ship.fox,
        },
        {
          says: w => `Send <b>201</b> to <b>Cat 1</b>.${w.again}`,
          note: w =>
            w.phone
              ? 'The top left button shows the time until the launch window.'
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
      end: 'All four are in the air. You can move aircraft, prevent collisions and launch in time.',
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
          note: () => 'The landing area is the long strip that runs across the deck to the left.',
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
          stop: true,
          mark: send(102, 'F87'),
          done: S => goal(by(S, 102)) === 'F87',
        },
        {
          says: w =>
            `Give <b>301</b> a spot: select it in the ${w.phone ? 'landings list' : 'list on the right'} and send it to <b>Corral 1</b>.`,
          note: () => 'It goes there by itself after landing. Port spots are no good: they block the landing area.',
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
          says: () => '<b>302</b> is next. Watch the hook.',
          begin: S => (by(S, 302).eta = S.t + 30),
          mark: () => ({ ac: 302 }),
          done: S => S.score.bolters > 0,
        },
        {
          says: w =>
            `<b>104</b> is crossing the landing area and <b>303</b> is close. ${w.touch ? 'Tap <b>Hold landings</b>' : 'Press <kbd>D</kbd> to hold all landings'}.`,
          note: () => '<b class="warn">Bolter</b>: the hook of 302 missed the wires. It goes around and tries again.',
          stop: true,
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
            `Wait until <b>104</b> is off the landing area. Then ${w.touch ? 'tap <b>Resume landings</b>' : 'press <kbd>D</kbd> again'}.`,
          note: () => 'Aircraft on hold burn more fuel. Do not keep them waiting for long.',
          mark: S => (SIM.foul(S).length ? { ac: 104 } : { ui: 'delta' }),
          done: S => !S.marshal && !SIM.foul(S).length,
        },
        {
          says: () => 'Two more to land. Give <b>303</b> and <b>302</b> a spot and keep the landing area clear.',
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
      end: 'Everyone is aboard. You can keep the landing area clear, assign spots early and hold landings.',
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
          note: () => 'Crews work on filled spots. On outlined spots they do not.',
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
          mark: (S, u) => (u.sel === 202 ? { ui: 'below' } : { ac: 202 }),
          done: S => inHangar(by(S, 202)),
        },
        {
          says: () =>
            '<b>203</b> is in the hangar and flies too. Bring it up: select it and send it to <b>Corral 2</b>.',
          note: () => 'Fuel and weapons are loaded only on deck.',
          mark: send(203, 'S210'),
          done: S => goal(by(S, 203)) === 'S210',
        },
        {
          says: () => 'Launch all four. Send each one to a catapult when it is ready.',
          note: w => `A green tick means ready.${w.touch ? '' : ' Speed up time while the crews work.'}`,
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
      end: 'You can refuel, rearm and repair aircraft, and send them up again.',
    },
  ];

  const run = i => ({ i, n: -1, crashes: 0, waves: 0, fail: '', over: false }),
    step = R => LIST[R.i].steps[R.n];
  /* on to the next step */
  function enter(R, S) {
    R.n++;
    R.fail = '';
    R.crashes = S.score.crunches;
    R.waves = S.score.waveoffs;
    const s = step(R);
    if (!s) R.over = true;
    else if (s.begin) s.begin(S);
    return s;
  }
  function check(R, S, u) {
    if (R.over || R.fail) return '';
    const s = step(R);
    if (S.score.crunches > R.crashes) R.fail = 'The aircraft collided.';
    else if (LIST[R.i].lands && S.score.waveoffs > R.waves)
      R.fail = 'The landing area was blocked. The aircraft had to go around.';
    else if (s.done(S, u)) return R.n === LIST[R.i].steps.length - 1 ? 'over' : 'next';
    else if (s.fail) R.fail = s.fail(S);
    return R.fail ? 'fail' : '';
  }
  /* the panels that are seen by now */
  const shows = R =>
    LIST[R.i].steps
      .slice(0, R.n + 1)
      .flatMap(s => s.show || [])
      .join(' ');
  return { LIST, words, run, step, enter, check, shows };
})();
