'use strict';
/* "How to play" in pictures: a few leaves, each a small moving drawing and a line or two. `LESSONS.all` →
   [{ name, says, draw() → svg or html }], `says(L)` its lines and `name(L)` its name for the mouse or for fingers (a line is a text, or
   w → a text; w: SCHOOL.words), `start(el)` sets the drawings in it going. The drawings are SVG, in meters of the deck:
   160 × 76, an aircraft is 18 long. (The lessons one plays are stage 10.) */
const LESSONS = (() => {
  let body = '';
  /* with fingers there are no keys: what is pressed is a button, shown with its sign (a telephone's has no more than that) */
  const words = () => SCHOOL.words(TOUCH.used || TOUCH.able, PREFS.now.taps === 2, TOUCH.phone),
    button = (name, icon) => `<b class="press">${ICON(icon)}${name}</b>`,
    ON = { Shift: 'Queue', H: 'Stop', W: 'Wind', D: 'Hold', M: 'Map' };
  const shape = () => {
    if (body) return body;
    const o = TYPES.outline('fa18e', true);
    for (let i = 0; i < o.length; i += 2) body += (i ? 'L' : 'M') + o[i].toFixed(1) + ' ' + o[i + 1].toFixed(1);
    return (body += 'Z');
  };
  /* What moves says so in a mark inside it: `v` its values and `t` when (0 … 1), over `sec` seconds, for ever;
     `start` sets all of a drawing going. (Not SVG's own animation: Chrome let the first drawing stand still for
     five seconds — the user.) */
  const run = (what, sec, v, t, delay) =>
    `<desc class="run" data-run='${JSON.stringify({ what, sec, v, t, delay: delay || 0 })}'></desc>`;
  const shift = (sec, v, t) => run('shift', sec, v, t);
  const spin = (sec, v, t) => run('spin', sec, v, t);
  const fade = (sec, v, t) => run('fade', sec, v, t);
  const grow = (sec, v, t) => run('grow', sec, v, t);
  /* along a path, its nose first: `v` the shares of its length */
  const ride = (path, sec, v, t, delay) => run(path, sec, v, t, delay);
  const FRAME = {
    shift: v => ({ transform: `translate(${v.split(' ').join('px, ')}px)` }),
    spin: v => ({ transform: `rotate(${v}deg)` }),
    fade: v => ({ opacity: v }),
    grow: v => ({ width: v + 'px' }),
  };
  function along(d, v, t) {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'),
      out = [],
      N = 90;
    p.setAttribute('d', d);
    const len = p.getTotalLength();
    let was = null;
    for (let i = 0; i <= N; i++) {
      const f = i / N;
      let k = 1;
      while (k < t.length - 1 && t[k] < f) k++;
      const u = lerp(v[k - 1], v[k], clamp((f - t[k - 1]) / (t[k] - t[k - 1] || 1), 0, 1)) * len,
        a = p.getPointAtLength(Math.max(0, u - 0.4)),
        b = p.getPointAtLength(Math.min(len, u + 0.4));
      let h = Math.atan2(b.y - a.y, b.x - a.x) / DEG;
      /* (the short way round from the last) */
      if (was !== null) h = was + wrap((h - was) * DEG) / DEG;
      was = h;
      const q = p.getPointAtLength(u);
      out.push({
        offset: f,
        transform: `translate(${q.x.toFixed(2)}px, ${q.y.toFixed(2)}px) rotate(${h.toFixed(1)}deg)`,
      });
    }
    return out;
  }
  function start(root) {
    for (const m of root.querySelectorAll('desc.run')) {
      const r = JSON.parse(m.dataset.run),
        frames = FRAME[r.what] ? r.v.map((v, i) => ({ offset: r.t[i], ...FRAME[r.what](v) })) : along(r.what, r.v, r.t);
      m.parentNode.animate(frames, { duration: r.sec * 1000, delay: r.delay * 1000, iterations: Infinity });
    }
  }
  const jet = (cls, h, more) => `<path class="j ${cls}" d="${shape()}" transform="rotate(${h || 0})"/>${more || ''}`;
  const at = (x, y, what) => `<g transform="translate(${x} ${y})">${what}</g>`;
  const cap = (x, y, letter, more) => {
    const key = words().touch ? ON[letter] : letter;
    return at(
      x,
      y,
      `<g class="cap"><rect x="${-3.2 - key.length * 1.7}" y="-5" width="${6.4 + key.length * 3.4}" height="10" rx="1.6"/>` +
        `<text y="2.4">${key}</text>${more || ''}</g>`
    );
  };
  const place = (x, y, h, cls, more) =>
    at(x, y, `<g class="p ${cls}"><path d="${shape()}" transform="rotate(${h})"/>${more || ''}</g>`);
  const svg = what => `<svg class="lesson" viewBox="0 0 160 76">${what}</svg>`;
  const pointer = () =>
    words().touch
      ? '<circle r="4.5" fill="#fff" opacity="0.75"/>'
      : '<path class="ptr" d="M0 0L0 9L2.5 6.8L4.2 10.6L6 9.8L4.3 6.1L7.4 5.8Z"/>';

  const GESTURES = [
    ['Tap', 'select an aircraft, send it to a spot'],
    ['Hold an aircraft', 'select several'],
    ['Hold a button', 'see what it does'],
    ['Two fingers', 'zoom and move'],
    ['One finger in 3D', 'rotate the view'],
  ];

  const all = [
    {
      name: 'The job',
      says: ['Send the aircraft up, bring them back, and get them ready to go again.'],
      draw: () => {
        const way = 'M22 44H60H128C158 44 156 14 124 14H46C8 14 -4 40 22 44Z',
          fly = delay =>
            `<path class="j launch" d="${shape()}">${ride(way, 9, [0, 0.12, 0.16, 0.36, 0.62, 0.94, 1], [0, 0.16, 0.3, 0.42, 0.62, 0.92, 1], delay)}</path>`;
        return svg(
          '<path class="deck" d="M8 35H128L136 39V49L128 53H8Z"/><path class="cat" d="M62 44H130"/>' +
            [24, 29, 34].map(x => `<path class="wire" d="M${x} 37V51"/>`).join('') +
            fly(0) +
            fly(-4.5) +
            '<rect class="bar" x="8" y="64" width="144" height="5"/><rect class="win" x="44" y="64" width="34" height="5"/>' +
            '<rect class="win" x="112" y="64" width="30" height="5"/>' +
            `<path class="now" d="M0 62V71">${shift(9, ['8 0', '152 0'], [0, 1])}</path>`
        );
      },
    },
    {
      name: 'The plan',
      says: [
        '<b class="c-launch">Launch window</b>: all listed aircraft must take off before it closes. Late launches score less.',
        '<b class="c-recover">Landing time</b>: aircraft return to the ship with about a minute between them.',
      ],
      draw: () => {
        /* the time line of the top bar, and what happens on deck as the clock runs along it */
        const sec = 10,
          x = f => 8 + 144 * f,
          land = [0.56, 0.68, 0.8],
          off = [0.16, 0.25, 0.34];
        return svg(
          '<path class="deck" d="M8 33H128L136 37V49L128 53H8Z"/><path class="cat" d="M66 43H130"/>' +
            [26, 31, 36].map(v => `<path class="wire" d="M${v} 35V51"/>`).join('') +
            off
              .map(
                f =>
                  `<g>${shift(sec, ['66 43', '66 43', '66 43', '190 34', '190 34'], [0, f - 0.05, f, f + 0.07, 1])}` +
                  `<g>${fade(sec, [0, 0, 1, 1, 0, 0], [0, f - 0.05, f - 0.045, f + 0.069, f + 0.07, 1])}${jet('launch')}</g></g>`
              )
              .join('') +
            land
              .map(
                f =>
                  `<g>${shift(sec, ['-20 30', '-20 30', '26 43', '58 43', '58 43', '58 62', '58 62'], [0, f - 0.07, f, f + 0.03, f + 0.05, f + 0.1, 1])}` +
                  `<g>${fade(sec, [0, 0, 1, 1, 0, 0], [0, f - 0.07, f - 0.065, f + 0.06, f + 0.1, 1])}${jet('recover')}</g></g>`
              )
              .join('') +
            '<rect class="bar" x="8" y="8" width="144" height="13"/>' +
            `<rect class="win" x="${x(0.12)}" y="9" width="${144 * 0.28}" height="6"/>` +
            `<text x="${x(0.26)}" y="14">LAUNCH</text>` +
            land.map(f => `<rect class="tick" x="${x(f) - 0.5}" y="13" width="1.4" height="8"/>`).join('') +
            `<text class="cap-l" x="${x(0.68)}" y="11.6">LANDINGS</text>` +
            `<path class="now" d="M0 6V23">${shift(sec, [x(0) + ' 0', x(1) + ' 0'], [0, 1])}</path>`
        );
      },
    },
    {
      name: 'Orders',
      says: [
        w =>
          w.touch
            ? `Tap an aircraft, then ${w.again ? 'tap a spot to see the path. Tap the spot again to send it' : 'tap where it should go'}.`
            : 'Click an aircraft, then click where it should go.',
        '<b class="ok">Green</b>: goes now. <b class="warn">Orange</b>: waits, takes the long way around, or may hit a moving aircraft. <b class="bad">Red</b>: no path.',
      ],
      draw: () =>
        svg(
          '<path class="deck" d="M4 8H156V68H4Z"/>' +
            place(82, 22, 90, 'ok', fade(6, [0, 0, 1, 1, 0, 0], [0, 0.22, 0.24, 0.8, 0.84, 1])) +
            place(110, 22, 90, 'warn', fade(6, [0, 0, 1, 1, 0, 0], [0, 0.22, 0.24, 0.5, 0.54, 1])) +
            place(138, 22, 90, 'bad', fade(6, [0, 0, 1, 1, 0, 0], [0, 0.22, 0.24, 0.5, 0.54, 1])) +
            `<circle class="ring" r="11" cx="26" cy="48">${fade(6, [0, 0, 1, 1, 0, 0], [0, 0.2, 0.22, 0.5, 0.54, 1])}</circle>` +
            `<g>${shift(6, ['26 48', '26 48', '82 48', '82 22', '82 22'], [0, 0.52, 0.72, 0.84, 1])}` +
            `<g>${spin(6, [0, 0, 0, 90, 90], [0, 0.52, 0.68, 0.74, 1])}${jet('launch')}</g></g>` +
            `<g>${shift(6, ['60 66', '28 50', '28 50', '84 26', '84 26', '60 66'], [0, 0.18, 0.26, 0.42, 0.8, 1])}${pointer()}</g>`
        ),
    },
    {
      name: 'Queued orders',
      says: [
        w =>
          w.touch
            ? `Tap ${button('Queue', 'clock')} to give the next order in advance.`
            : 'Hold <kbd>Shift</kbd> and click to give the next order in advance.',
      ],
      draw: () =>
        svg(
          '<path class="deck" d="M4 8H156V68H4Z"/><path class="cat" d="M112 48H156"/>' +
            place(72, 24, 90, 'ok') +
            `<path class="way" d="M22 48H72V36"/><path class="way then" d="M72 36V48H108"/>` +
            cap(94, 58, 'Shift', fade(7, [0.25, 0.25, 1, 1, 0.25, 0.25], [0, 0.1, 0.14, 0.3, 0.34, 1])) +
            '<g class="no"><circle cx="86" cy="18" r="5"/><text x="86" y="20.4">1</text><circle cx="124" cy="36" r="5"/><text x="124" y="38.4">2</text></g>' +
            `<g>${shift(
              7,
              ['22 48', '22 48', '72 48', '72 24', '72 24', '72 48', '112 48', '112 48', '180 48', '180 48'],
              [0, 0.14, 0.28, 0.36, 0.58, 0.66, 0.78, 0.86, 0.92, 1]
            )}<g>${spin(7, [0, 0, 90, 90, 0, 0], [0, 0.27, 0.31, 0.64, 0.68, 1])}${jet('launch')}</g></g>` +
            `<rect class="fuel" x="58" y="10" width="0" height="2.4">${grow(7, [0, 0, 12, 12, 0, 0], [0, 0.36, 0.56, 0.6, 0.62, 1])}</rect>`
        ),
    },
    {
      name: 'Collisions',
      says: [
        '<b class="bad">Pilots may not see each other.</b> Preventing collisions is your job.',
        w =>
          w.touch
            ? `Tap ${button('Stop', 'hold')} to stop the selected aircraft and ${button('Continue', 'go')} to let it go on.`
            : '<kbd>H</kbd> stops the selected aircraft. Press it again to let it go on.',
      ],
      draw: () =>
        svg(
          '<path class="deck" d="M4 4H156V72H4Z"/>' +
            '<path class="way" d="M8 28H152"/><path class="way" d="M96 72V4"/>' +
            `<path class="clash" d="M56 28L96 58">${fade(6, [0, 0, 1, 0.3, 1, 0, 0], [0, 0.14, 0.18, 0.24, 0.3, 0.34, 1])}</path>` +
            `<g>${shift(6, ['12 28', '60 28', '148 28', '170 28'], [0, 0.32, 0.72, 1])}${jet('launch')}</g>` +
            `<g>${shift(6, ['96 84', '96 58', '96 58', '96 -14'], [0, 0.3, 0.68, 1])}${jet('recover', -90)}` +
            `<circle class="ring bad" r="12">${fade(6, [0, 0, 1, 1, 0, 0], [0, 0.3, 0.32, 0.66, 0.68, 1])}</circle></g>` +
            cap(
              120,
              58,
              'H',
              fade(6, [0.2, 0.2, 1, 1, 0.2, 0.2, 1, 1, 0.2], [0, 0.28, 0.3, 0.38, 0.42, 0.64, 0.66, 0.72, 1])
            )
        ),
    },
    {
      name: 'Turnaround',
      says: [
        '<b class="c-fuel">Fuel</b> and <b class="c-arm">weapons</b> are loaded only on deck. The hangar only does repairs.',
        w =>
          `${w.touch ? 'Tap ' + button('Serve first', 'first') : 'Press <kbd>P</kbd>'} to send the crews to the selected aircraft first.`,
      ],
      draw: () => {
        const man = (x, y, cls) =>
          `<g class="man ${cls}" transform="translate(${x} ${y})"><circle r="2.1"/><rect x="-1.9" y="2.4" width="3.8" height="5.4" rx="1"/></g>`;
        return svg(
          '<path class="deck" d="M4 6H156V40H4Z"/><path class="under" d="M4 46H156V72H4Z"/><text class="cap-s" x="8" y="13">DECK</text><text class="cap-s" x="8" y="53">HANGAR</text>' +
            at(80, 24, jet('launch')) +
            `<g>${shift(7, ['20 26', '66 32', '66 32', '20 26'], [0, 0.2, 0.86, 1])}${man(0, 0, 'fuel')}${man(-6, 1, 'fuel')}</g>` +
            `<g>${shift(7, ['140 10', '94 12', '94 12', '140 10'], [0, 0.24, 0.86, 1])}${man(0, 0, 'arm')}${man(6, 1, 'arm')}</g>` +
            '<rect class="bar" x="68" y="9" width="24" height="2"/><rect class="bar" x="68" y="12.4" width="24" height="2"/>' +
            `<rect class="fuel" x="68" y="9" height="2">${grow(7, [0, 0, 24, 24], [0, 0.22, 0.6, 1])}</rect>` +
            `<rect class="arm" x="68" y="12.4" height="2">${grow(7, [0, 0, 24, 24], [0, 0.26, 0.8, 1])}</rect>` +
            at(60, 60, jet('stay')) +
            at(104, 60, jet('stay')) +
            man(76, 56, 'fix') +
            '<g class="cross"><circle class="fuel" cx="132" cy="59" r="4"/><circle class="arm" cx="144" cy="59" r="4"/><path d="M126 66L150 52"/></g>'
        );
      },
    },
    {
      name: 'Wind',
      says: [
        'Only helicopters can launch or land without wind over the deck.',
        w =>
          `${w.touch ? 'Tap ' + button('Turn into wind', 'wind') : 'Press <kbd>W</kbd> to turn the ship into the wind'}. ${w.touch ? 'The ship' : 'It'} can hold that course only for a limited time.`,
      ],
      draw: () => {
        let o = '';
        DECK.use();
        const p = DECK.outline;
        for (let i = 0; i < p.length; i += 2)
          o += (i ? 'L' : 'M') + ((p[i] - 166) * 0.26).toFixed(1) + ' ' + (p[i + 1] * 0.26).toFixed(1);
        const gust = [12, 26, 40, 54, 68]
          .map(
            (y, i) =>
              `<path class="gust" d="M0 ${y}H26">${shift(2.2 + (i % 3) * 0.4, ['170 0', '-40 0'], [0, 1])}</path>`
          )
          .join('');
        return svg(
          gust +
            `<g transform="translate(76 38)"><g>${spin(9, [62, 62, 0, 0, 62], [0, 0.14, 0.42, 0.86, 1])}<path class="ship" d="${o}Z"/></g></g>` +
            cap(20, 14, 'W', fade(9, [0.25, 0.25, 1, 1, 0.25, 0.25], [0, 0.1, 0.12, 0.2, 0.24, 1])) +
            `<circle class="lamp bad" cx="146" cy="14" r="5">${fade(9, [1, 1, 0, 0, 1, 1], [0, 0.4, 0.43, 0.88, 0.92, 1])}</circle>` +
            `<circle class="lamp ok" cx="146" cy="14" r="5">${fade(9, [0, 0, 1, 1, 0, 0], [0, 0.4, 0.43, 0.88, 0.92, 1])}</circle>` +
            '<rect class="bar" x="112" y="66" width="40" height="3"/>' +
            `<rect class="room" x="112" y="66" height="3">${grow(9, [40, 40, 14, 40], [0, 0.42, 0.88, 1])}</rect>`
        );
      },
    },
    {
      name: 'Landings',
      says: [
        'Keep the landing area clear. <b class="bad">Red</b>: blocked, aircraft go around. <b class="warn">Orange</b>: will be clear in time. <b class="ok">Green</b>: clear.',
        '<b class="warn">Bolter</b>: the hook missed the wires, the aircraft goes around.',
      ],
      draw: () =>
        svg(
          '<path class="deck" d="M18 14H156V68H18Z"/>' +
            `<path class="strip bad" d="M18 50L140 26V46L18 70Z">${fade(7, [1, 1, 0, 0, 1], [0, 0.11, 0.13, 0.97, 1])}</path>` +
            `<path class="strip warn" d="M18 50L140 26V46L18 70Z">${fade(7, [0, 0, 1, 1, 0, 0], [0, 0.11, 0.13, 0.34, 0.38, 1])}</path>` +
            `<path class="strip ok" d="M18 50L140 26V46L18 70Z">${fade(7, [0, 0, 1, 1, 0], [0, 0.34, 0.38, 0.97, 1])}</path>` +
            [40, 46, 52].map(x => `<path class="wire" d="M${x} ${(50 - (x - 18) * 0.197).toFixed(1)}v20"/>`).join('') +
            `<g>${shift(7, ['88 46', '88 46', '96 22', '96 22'], [0, 0.12, 0.36, 1])}<g>${spin(7, [-11, -11, -72, -90, -90], [0, 0.1, 0.16, 0.36, 1])}${jet('stay')}</g></g>` +
            `<g>${shift(7, ['-26 69', '18 60', '88 46', '96 44', '96 44'], [0, 0.42, 0.62, 0.72, 1])}${jet('recover', -11)}</g>`
        ),
    },
    {
      name: 'Waiting to land',
      says: [
        'Aircraft waiting to land burn fuel.',
        w =>
          w.touch
            ? `${button('Hold landings', 'stack')} keeps all of them waiting. ${button('Send to tanker', 'tanker')} refuels the selected aircraft in the air.`
            : '<kbd>D</kbd> puts all of them on hold. <kbd>T</kbd> sends the selected aircraft to the tanker.',
      ],
      draw: () => {
        const oval = 'M50 14H104C134 14 134 46 104 46H50C20 46 20 14 50 14Z',
          one = (b, f) =>
            `<path class="j recover" d="${shape()}">${ride(oval, 12, [0, 1], [0, 1], b)}</path>` +
            at(
              26 + f * 40,
              64,
              `<rect class="bar" width="28" height="3"/><rect class="fuel" height="3">${grow(12, [28 - f * 5, 4 + f * 5], [0, 1])}</rect>`
            );
        return svg(
          `<path class="way" d="${oval}"/>` +
            one(0, 0) +
            one(-4, 1) +
            one(-8, 2) +
            cap(77, 30, 'D', fade(3, [0.35, 1, 0.35], [0, 0.5, 1]))
        );
      },
    },
    {
      name: 'Missions',
      says: [
        'Every aircraft in a launch has a mission. Urgent missions are marked in red.',
        w =>
          `To change who flies, select an aircraft and ${w.click.toLowerCase()} the mission. ${w.touch ? button('Map', 'map') : '<kbd>M</kbd>'} ${w.touch ? 'shows where they fly' : 'opens the map'}.`,
        'The new pilot needs a few minutes to get ready. Only the pilot of the spare is already aboard.',
      ],
      draw: () => {
        /* a threat comes for the ship and is met; the strike goes the other way when that is done */
        const sec = 9,
          sign = (name, x, y, cls) =>
            at(
              x,
              y,
              `<circle class="aim ${cls}" r="8"/><path class="aim ${cls}" transform="scale(0.55)" d="${ICON.path(name)}"/>`
            );
        return svg(
          `<path class="deck" d="M62 32H92L98 35V41L92 44H62Z"/>` +
            '<path class="way bad" d="M62 38H8"/><path class="way" d="M98 38L138 16"/>' +
            sign('strike', 146, 13, '') +
            sign('intercept', 74, 14, 'bad') +
            `<g>${shift(sec, ['4 38', '30 38', '30 38'], [0, 0.45, 1])}<g>${fade(sec, [1, 1, 0, 0], [0, 0.44, 0.47, 1])}<path class="threat" d="M9 0L-7 -6L-3 0L-7 6Z"/></g></g>` +
            `<g>${shift(sec, ['70 38', '70 38', '42 38', '42 38'], [0, 0.18, 0.44, 1])}<g>${fade(sec, [1, 1, 0, 0], [0, 0.5, 0.6, 1])}${jet('launch', 180)}</g></g>` +
            `<g>${fade(sec, [0, 0, 1, 0, 0], [0, 0.44, 0.47, 0.6, 1])}<circle class="ring bad" cx="32" cy="38" r="9"/></g>` +
            `<g>${shift(sec, ['86 38', '86 38', '132 20', '132 20'], [0, 0.6, 0.95, 1])}<g>${fade(sec, [1, 1, 0], [0, 0.9, 1])}${jet('launch', -25)}</g></g>` +
            cap(20, 64, 'M')
        );
      },
    },
    {
      name: 'Aircraft types',
      says: [
        'Each type has its own missions. Helicopters take off and land wherever the rotor has room.',
        '<b>CAS</b>: support for ground troops. <b>SEAD</b>: attacks on air defenses. <b>AEW</b>: early warning.',
      ],
      draw: () => {
        const plan = (type, open) => {
            const o = TYPES.outline(type, open);
            let d = '';
            for (let i = 0; i < o.length; i += 2) d += (i ? 'L' : 'M') + o[i].toFixed(1) + ' ' + o[i + 1].toFixed(1);
            return d + 'Z';
          },
          /* (the dish and the propellers of the one, the tail rotor of the other) */
          marks = type => {
            const M = TYPES.marks(type, true);
            return !M
              ? ''
              : `<g transform="rotate(-90)">${M.rings.map(r => `<circle class="mark" cx="${r[0]}" cy="${r[1]}" r="${r[2]}"/>`).join('')}` +
                  `${M.lines.map(l => `<path class="mark" d="M${l[0]} ${l[1]}L${l[2]} ${l[3]}"/>`).join('')}</g>`;
          },
          one = (x, y, type, cls, name, what, more) => {
            const r = TYPES[type].span / 2 + 3;
            return (
              at(
                x,
                y,
                `<path class="j ${cls}" d="${plan(type, true)}" transform="rotate(-90)"/>${marks(type)}${more || ''}`
              ) +
              `<text class="type" x="${x + r}" y="${y - 0.5}">${name}</text><text class="what" x="${x + r}" y="${y + 6}">${what}</text>`
            );
          };
        return svg(
          one(11, 20, 'fa18e', 'launch', 'F/A-18E', 'Intercept, patrol') +
            one(67, 20, 'fa18f', 'launch', 'F/A-18F', 'Strike, recon') +
            one(120, 20, 'ea18g', 'launch', 'EA-18G', 'SEAD') +
            one(
              22,
              56,
              'e2d',
              'recover',
              'E-2D',
              'Early warning',
              `<g>${fade(3, [0, 0.8, 0], [0, 0.4, 1])}<circle class="ring" r="14.5"/></g>`
            ) +
            one(
              93,
              56,
              'mh60s',
              'recover',
              'MH-60S',
              'Rescue, medevac, boats',
              `<g transform="translate(0 ${-TYPES.mh60s.mast})"><g>${spin(1.2, [0, 360], [0, 1])}<path class="rotor" d="M-8.2 0H8.2M0 -8.2V8.2"/></g></g>`
            )
        );
      },
    },
    {
      name: 'Deployment',
      says: [
        'A deployment is one operation played in several shifts. Damage and losses stay with you.',
        'Hits lower ship condition, failed missions lower command confidence. If either reaches 0%, it is over.',
      ],
      draw: () => {
        const pts = [
            [16, 50],
            [44, 40],
            [72, 30],
            [100, 32],
            [128, 24],
          ],
          sec = 8,
          star = ICON.path('star');
        return svg(
          '<path class="deck" d="M0 0H160V12L130 9L96 16L60 8L30 15L0 9Z"/>' +
            `<path class="way" d="M${pts.map(p => p.join(' ')).join('L')}"/>` +
            pts
              .slice(1)
              .map(([x, y], i) =>
                i === 3
                  ? at(x, y, `<path class="aim bad" transform="scale(0.6)" d="${star}"/>`)
                  : at(x, y, '<circle class="aim" r="3.4"/>')
              )
              .join('') +
            `<g>${shift(
              sec,
              pts.concat([pts[4]]).map(p => p.join(' ')),
              [0, 0.2, 0.42, 0.64, 0.86, 1]
            )}<circle class="ship" r="4.6"/></g>` +
            '<rect class="bar" x="16" y="64" width="112" height="4"/>' +
            `<rect class="ready" x="16" y="64" height="4">${grow(sec, [112, 112, 84, 84, 95, 95], [0, 0.4, 0.44, 0.62, 0.66, 1])}</rect>`
        );
      },
    },
    {
      name: 'Incidents',
      says: [w => `Active incidents are listed at the top ${w.phone ? 'right' : 'left'}. What to do in each case:`],
      draw: () =>
        `<div class="woes"><div><svg viewBox="0 0 50 44"><circle class="ring bad" cx="22" cy="22" r="15" stroke-dasharray="3 2"/>` +
        at(22, 22, jet('fire')) +
        `<g>${shift(5, ['22 38', '22 38', '62 38', '62 38'], [0, 0.2, 0.7, 1])}${jet('stay')}</g></svg><b class="bad">Fire</b>Move nearby aircraft away</div>` +
        `<div><svg viewBox="0 0 50 44"><path class="deck" d="M0 0H50V34H0Z"/><path class="edge" d="M0 34H50"/>` +
        `<g>${shift(5, ['14 14', '14 14', '34 14', '34 27', '34 27'], [0, 0.15, 0.45, 0.65, 1])}<g>${spin(5, [0, 0, -90, -90], [0, 0.44, 0.54, 1])}${jet('launch')}<circle class="arm" r="2.4" cy="4"/></g></g></svg><b class="warn">Hung weapon</b>Park it at the deck edge</div>` +
        `<div><svg viewBox="0 0 50 44"><path class="deck" d="M0 0H50V44H0Z"/><path class="cat" d="M10 14H50"/>` +
        `<g>${shift(5, ['24 14', '24 14', '24 34', '24 34'], [0, 0.25, 0.7, 1])}${jet('launch')}<rect class="tug" x="-17" y="-2" width="6" height="4"/></g></svg><b class="warn">Engine fault</b>Tow it off the catapult</div></div>`,
    },
    {
      name: w => (w.touch ? 'Gestures' : 'Keys'),
      says: [],
      draw: () =>
        `<div class="keys${words().touch ? ' touch' : ''}">` +
        (words().touch
          ? GESTURES
          : [
              ['Space', 'pause'],
              ['1 – 4', 'speed'],
              ['V', '3D / plan'],
              ['G', 'hangar (3D)'],
              ['M', 'map'],
              ['H', 'stop / continue'],
              ['X', 'cancel order'],
              ['Ctrl+Z', 'undo last order'],
              ['P', 'serve first'],
              ['W', 'turn into wind'],
              ['D', 'hold landings'],
              ['T', 'send to tanker'],
              ['Q', 'show hints'],
              ['E', 'apply hints'],
              ['Wheel', 'zoom'],
            ]
        )
          .map(([k, t]) => (words().touch ? `<div><b>${k}</b>${t}</div>` : `<div><kbd>${k}</kbd>${t}</div>`))
          .join('') +
        '</div>',
    },
  ];
  return {
    all,
    start,
    name: L => (typeof L.name === 'function' ? L.name(words()) : L.name),
    says(L) {
      const w = words();
      return L.says.map(t => (typeof t === 'function' ? t(w) : t));
    },
  };
})();
