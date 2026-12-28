'use strict';
/* The lessons one plays (stage 10). Pure: what stands on deck in each, and its steps. A step has one thing to do; it is over
   when that is done, whichever way it was done, so there is no "next" button.
   `LIST` = [{ id, name, about, sign, deal() → a scenario, steps, end }], a step:
     says(w) → the line; note(w) → a smaller one; w — the words for what the player's hands do (`words`);
     stop: the clock stands still as the step begins; look: [x, y], where the 3D camera goes; show: panels that are seen from
     now on ('launch', 'wind'); begin(S): what the lesson itself does then;
     mark(S, u) → { ac, to, ui }: what is pointed at — a side number, a place, a control (js/coach.js);
     done(S, u), fail(S) → a line, or ''. u: { sel: the side number selected or 0, speed }.
   `run(i)` → R, plain data: { i, n, fail, over }; `enter(R, S)`, `check(R, S, u)` → 'next' | 'fail' | 'over' | ''. */
const SCHOOL = (() => {
  const by = (S, modex) => S.ac.find(a => a.modex === modex),
    up = a => a.state === 'stroke' || a.state === 'airborne',
    /* where it is going in the end */
    goal = a => (a.order ? a.order.to : a.move ? a.move.to : a.at),
    /* select it, then the place */
    send = (modex, to) => (S, u) => (goal(by(S, modex)) === to ? {} : u.sel === modex ? { to } : { ac: modex }),
    held = a => !!(a.order && a.order.hold),
    stopIt = modex => (S, u) => (u.sel === modex ? { ui: 'hold' } : { ac: modex });

  /* what the hands do: with the mouse, or with fingers (`twice`: the first tap on a place only shows the way); a telephone
     has buttons at the left in place of the panels */
  const words = (touch, twice, phone) => ({
    touch,
    phone,
    click: touch ? 'Tap' : 'Click',
    again: touch && twice ? ' Tap it again to confirm.' : '',
    /* (a telephone's button is a sign alone: it is shown) */
    key: (letter, button) =>
      touch
        ? `tap <b>${button}</b>${phone ? ' ' + ICON(button === 'Stop' ? 'hold' : 'go') : ''}`
        : `press <kbd>${letter}</kbd>`,
  });

  const jet = (modex, at, more) => ({ modex, group: 'stay', at, pilot: true, ...more }),
    flies = (modex, at) => jet(modex, at, { group: 'launch', event: 1, load: 'fighter' }),
    FAR = 36000;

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
            const ev = S.events[0];
            ev.open = S.t + 60;
            ev.close = S.t + 600;
            ev.end = S.t + 660;
            S.limit = S.t + 1200;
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
  ];

  const run = i => ({ i, n: -1, crashes: 0, fail: '', over: false }),
    step = R => LIST[R.i].steps[R.n];
  /* on to the next step */
  function enter(R, S) {
    R.n++;
    R.fail = '';
    R.crashes = S.score.crunches;
    const s = step(R);
    if (!s) R.over = true;
    else if (s.begin) s.begin(S);
    return s;
  }
  function check(R, S, u) {
    if (R.over || R.fail) return '';
    const s = step(R);
    if (S.score.crunches > R.crashes) R.fail = 'The aircraft collided.';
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
