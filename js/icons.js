'use strict';
/* The small drawings of the interface: one line's width, in the colour of the words beside them. `ICON(name, cls)`
   → svg. Twenty units square about the middle. */
const ICON = (() => {
  const P = {
    fuel: 'M0 -8C4 -3 6 0 6 3A6 6 0 0 1 -6 3C-6 0 -4 -3 0 -8Z',
    arm: 'M-6 -2H4L8 0L4 2H-6ZM-6 -2L-8.5 -5H-5L-2.5 -2M-6 2L-8.5 5H-5L-2.5 2',
    pilot: 'M-3 -4.5A3 3 0 1 0 3 -4.5A3 3 0 1 0 -3 -4.5ZM-6.5 7V5A4 4 0 0 1 -2.5 1H2.5A4 4 0 0 1 6.5 5V7Z',
    fix: 'M3 -8A5 5 0 0 0 -1 -2L-8 5L-5 8L2 1A5 5 0 0 0 8 -3L4.5 -1.5L1.5 -4.5Z',
    fire: 'M0 -8.5C1 -4 6 -2 6 3A6 5.5 0 0 1 -6 3C-6 0 -4 -1 -4 -4C-2 -3 -1 -2 -1 -1C0 -3 0 -5 0 -8.5Z',
    tyre: 'M-7 0A7 7 0 1 0 7 0A7 7 0 1 0 -7 0ZM-3 0A3 3 0 1 0 3 0A3 3 0 1 0 -3 0Z',
    engine: 'M-7 -5H3L8 -2V2L3 5H-7ZM-3.5 -5V5M0 -5V5',
    helo: 'M-8 -6H8M0 -6V-3M-4 -3H2A5 5 0 0 1 7 2H-1A4 4 0 0 1 -4 -1ZM-4 -2H-9M-3 6H6M0 2V6',
    man: 'M-7 0A7 7 0 1 0 7 0A7 7 0 1 0 -7 0ZM-3 0A3 3 0 1 0 3 0A3 3 0 1 0 -3 0ZM-5 -5L-2 -2M5 -5L2 -2M-5 5L-2 2M5 5L2 2',
    cat: 'M-8 6H8M-6 2L6 -4M6 -4L1.5 -5.2M6 -4L3.5 0',
    lift: 'M-4 7V-7M-7 -4L-4 -7L-1 -4M4 -7V7M1 4L4 7L7 4',
    hangar: 'M-8 7V-1L0 -7L8 -1V7M-4.5 7V2H4.5V7',
    wind: 'M-8 -3H3A2.6 2.6 0 1 0 0.6 -6M-8 1H6A2.6 2.6 0 1 1 3.4 4M-8 5H-1',
    rain: 'M-5.5 1A3 3 0 0 1 -5 -5A4.2 4.2 0 0 1 3 -5.4A3.3 3.3 0 0 1 5.4 1ZM-3.4 4L-4.6 7M.4 4L-.8 7M4.2 4L3 7',
    night: 'M3.5 5.6A6.6 6.6 0 1 1 1.6 -6.6A5.4 5.4 0 0 0 3.5 5.6Z',
    sea: 'M-8 -2Q-6 -5 -4 -2T0 -2T4 -2T8 -2M-8 3Q-6 0 -4 3T0 3T4 3T8 3',
    clock: 'M-7 0A7 7 0 1 0 7 0A7 7 0 1 0 -7 0ZM0 -4V0L3 2',
    tug: 'M-8 3V-2H-1L1 -5H6V3ZM-7 4A2 2 0 1 0 -3 4A2 2 0 1 0 -7 4M2 4A2 2 0 1 0 6 4A2 2 0 1 0 2 4',
    hold: 'M-3 -6V6M3 -6V6',
    go: 'M-7 0H6M1 -5L6 0L1 5',
    cancel: 'M-5 -5L5 5M5 -5L-5 5',
    first: 'M0 -7.5L2.2 -2.4L7.5 -2L3.4 1.6L4.7 7L0 4L-4.7 7L-3.4 1.6L-7.5 -2L-2.2 -2.4Z',
    check: 'M-6 0L-2 5L7 -5',
    block: 'M-7 0A7 7 0 1 0 7 0A7 7 0 1 0 -7 0ZM-5 -5L5 5',
    warn: 'M0 -7L8 7H-8ZM0 -2V2.5M0 4.6V5',
    tanker: 'M-7 -6H1V7H-7ZM-5 -3H-1M1 0H3.5V4A1.6 1.6 0 0 0 6.7 4V-3L4 -6',
    stack: 'M6 -3A7 4 0 1 0 7 1M7 -6V-2H3',
    room: 'M-8 -5V5M8 -5V5M-6 0H6M-3 -3L-6 0L-3 3M3 -3L6 0L3 3',
    down: 'M0 -7V6M-5 1L0 6L5 1',
    up: 'M0 7V-6M-5 -1L0 -6L5 -1',
  };
  let plan = '';
  const jet = () => {
    if (!plan) {
      const o = TYPES.outline('fa18e', true);
      for (let i = 0; i < o.length; i += 2) plan += (i ? 'L' : 'M') + o[i].toFixed(1) + ' ' + o[i + 1].toFixed(1);
      plan += 'Z';
    }
    return plan;
  };
  const draw = (name, cls) =>
    name === 'jet'
      ? `<svg class="ic jet ${cls || ''}" viewBox="-11 -8 20 16"><path d="${jet()}"/></svg>`
      : `<svg class="ic ${cls || ''}" viewBox="-10 -10 20 20"><path d="${P[name] || ''}"/></svg>`;
  /* the bare path: for the plan, which draws on a canvas */
  draw.path = name => P[name];
  return draw;
})();
