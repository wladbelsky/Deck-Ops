'use strict';
/* The small drawings of the interface: one line's width, in the color of the words beside them. `ICON(name, cls)`
   → svg. Twenty units square about the middle. */
const ICON = (() => {
  const P = {
    fuel: 'M0 -8C4 -3 6 0 6 3A6 6 0 0 1 -6 3C-6 0 -4 -3 0 -8Z',
    arm: 'M-6 -2H4L8 0L4 2H-6ZM-6 -2L-8.5 -5H-5L-2.5 -2M-6 2L-8.5 5H-5L-2.5 2',
    pilot: 'M-3 -4.5A3 3 0 1 0 3 -4.5A3 3 0 1 0 -3 -4.5ZM-6.5 7V5A4 4 0 0 1 -2.5 1H2.5A4 4 0 0 1 6.5 5V7Z',
    fix: 'M3 -8A5 5 0 0 0 -1 -2L-8 5L-5 8L2 1A5 5 0 0 0 8 -3L4.5 -1.5L1.5 -4.5Z',
    fire: 'M0 -8.5C1 -4 6 -2 6 3A6 5.5 0 0 1 -6 3C-6 0 -4 -1 -4 -4C-2 -3 -1 -2 -1 -1C0 -3 0 -5 0 -8.5Z',
    tire: 'M-7 0A7 7 0 1 0 7 0A7 7 0 1 0 -7 0ZM-3 0A3 3 0 1 0 3 0A3 3 0 1 0 -3 0Z',
    engine: 'M-7 -5H3L8 -2V2L3 5H-7ZM-3.5 -5V5M0 -5V5',
    helo: 'M-8 -6H8M0 -6V-3M-4 -3H2A5 5 0 0 1 7 2H-1A4 4 0 0 1 -4 -1ZM-4 -2H-9M-3 6H6M0 2V6',
    man: 'M-7 0A7 7 0 1 0 7 0A7 7 0 1 0 -7 0ZM-3 0A3 3 0 1 0 3 0A3 3 0 1 0 -3 0ZM-5 -5L-2 -2M5 -5L2 -2M-5 5L-2 2M5 5L2 2',
    cat: 'M-8 6H8M-6 2L6 -4M6 -4L1.5 -5.2M6 -4L3.5 0',
    lift: 'M-4 7V-7M-7 -4L-4 -7L-1 -4M4 -7V7M1 4L4 7L7 4',
    hangar: 'M-8 7V-1L0 -7L8 -1V7M-4.5 7V2H4.5V7',
    wind: 'M-8 -3H3A2.6 2.6 0 1 0 0.6 -6M-8 1H6A2.6 2.6 0 1 1 3.4 4M-8 5H-1',
    snow: 'M0 -8V8M-7 -4L7 4M-7 4L7 -4M-2.2 -6.6L0 -4.6L2.2 -6.6M-2.2 6.6L0 4.6L2.2 6.6M-6.8 -1.2L-4 -2.3L-4.6 -5.3M6.8 1.2L4 2.3L4.6 5.3M-6.8 1.2L-4 2.3L-4.6 5.3M6.8 -1.2L4 -2.3L4.6 -5.3',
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
    undo: 'M-3.5 -7L-7.5 -3L-3.5 1M-7.5 -3H2.5A4.7 4.7 0 0 1 2.5 6.4H-3',
    plus: 'M0 -6V6M-6 0H6',
    spare: 'M-7.5 -3.5H6M2.5 -7L6 -3.5L2.5 0M7.5 3.5H-6M-2.5 0L-6 3.5L-2.5 7',
    block: 'M-7 0A7 7 0 1 0 7 0A7 7 0 1 0 -7 0ZM-5 -5L5 5',
    warn: 'M0 -7L8 7H-8ZM0 -2V2.5M0 4.6V5',
    tanker: 'M-7 -6H1V7H-7ZM-5 -3H-1M1 0H3.5V4A1.6 1.6 0 0 0 6.7 4V-3L4 -6',
    stack: 'M6 -3A7 4 0 1 0 7 1M7 -6V-2H3',
    room: 'M-8 -5V5M8 -5V5M-6 0H6M-3 -3L-6 0L-3 3M3 -3L6 0L3 3',
    /* what a flight is sent for (js/mission.js) */
    intercept: 'M-6 0A6 6 0 1 0 6 0A6 6 0 1 0 -6 0ZM0 -9V-4M0 9V4M-9 0H-4M9 0H4',
    cas: 'M0 -8L7 -5V0C7 4 4 7 0 8.5C-4 7 -7 4 -7 0V-5ZM0 -3.5V4M-3.5 0.2H3.5',
    csar: 'M-8 -5H6M-1 -5V-2M-5 -2H1A4.5 4.5 0 0 1 5.5 2.5H-2A3 3 0 0 1 -5 0ZM0 5V9M-2 7H2',
    sead: 'M-6 7L2 -1M-7 -1A8 8 0 0 0 1 7M-1.5 -7.5A9 9 0 0 1 7.5 1.5M-1.5 -4A5.5 5.5 0 0 1 4 1.5',
    escort: 'M0 -8L7 -5V0C7 4 4 7 0 8.5C-4 7 -7 4 -7 0V-5Z',
    funds:
      'M-7 0A7 7 0 1 0 7 0A7 7 0 1 0 -7 0ZM2.8 -3.4C-0.6 -5 -3.6 -3 -2.4 -1.2C-1.4 0.4 2 -0.2 2.6 1.6C3.2 3.6 -0.8 4.8 -3 3.2M0 -5.6V5.6',
    minus: 'M-6 0H6',
    lock: 'M-5.5 -1H5.5V7H-5.5ZM-3.5 -1V-4A3.5 3.5 0 0 1 3.5 -4V-1',
    ship: 'M-9 1H9L6.5 6H-6.5ZM-4 1V-3H3V1M-1 -3V-7',
    park: 'M-7.5 -7.5H7.5V7.5H-7.5ZM-2.5 5V-4.5H1A2.7 2.7 0 0 1 1 1H-2.5',
    menu: 'M-7 -5H7M-7 0H7M-7 5H7',
    cube: 'M0 -8.5L7.5 -4.2V4.2L0 8.5L-7.5 4.2V-4.2ZM-7.5 -4.2L0 0L7.5 -4.2M0 0V8.5',
    plan: 'M-8.5 -4H2L8.5 -2V4H-8.5ZM-5 1.5L3 -1M4.5 1.5H7',
    hint: 'M-3 4.5C-3 2 -5.5 1 -5.5 -2.5A5.5 5.5 0 0 1 5.5 -2.5C5.5 1 3 2 3 4.5ZM-2.5 7.5H2.5',
    radio: 'M-7 -2H7V7.5H-7ZM-4 -2L3 -8M-4 1.2H1M-4 4.2H1M4 2.8V2.9',
    skull:
      'M-6.8 1.5C-9.5 -4 -5.5 -8.8 0 -8.8C5.5 -8.8 9.5 -4 6.8 1.5L4.2 3.6V8H-4.2V3.6ZM-4.6 -1.6A1.7 1.7 0 1 0 -1.2 -1.6A1.7 1.7 0 1 0 -4.6 -1.6ZM1.2 -1.6A1.7 1.7 0 1 0 4.6 -1.6A1.7 1.7 0 1 0 1.2 -1.6ZM-1.4 5.2V8M1.4 5.2V8',
    star: 'M0 -8.5L2.5 -2.9L8.5 -2.4L3.9 1.6L5.3 7.6L0 4.4L-5.3 7.6L-3.9 1.6L-8.5 -2.4L-2.5 -2.9Z',
    anchor: 'M-2 -6.5A2 2 0 1 0 2 -6.5A2 2 0 1 0 -2 -6.5ZM0 -4.5V8M-4 -1.5H4M-7.5 2C-7 6 -3.5 8 0 8C3.5 8 7 6 7.5 2',
    cover: 'M-9 7C-6 5 -4 9 -1 7C2 5 5 9 9 7M-7 3H7L5 -1H-5ZM0 -1V-8M0 -8L5 -5.5L0 -3.5',
    wave: 'M-6 6L-1 1L-6 -4M0 6L5 1L0 -4M-8 -8H8',
    flagship: 'M-9 3H9L6 8H-6ZM-5 3V-1H5V3M0 -1V-8L6 -6L0 -4',
    station: 'M-7 1A7 7 0 0 1 5 -5M7 -1A7 7 0 0 1 -5 5M5 -8V-5H2M-5 8V5H-2M0 -3V0L2.5 2',
    evac: 'M-3 -4.5A3 3 0 1 0 3 -4.5A3 3 0 1 0 -3 -4.5ZM-7 8V4.5A3.5 3.5 0 0 1 -3.5 1H3.5A3.5 3.5 0 0 1 7 4.5V8M0 3V8',
    airlift: 'M-6 0H6V8H-6ZM-6 0L0 -8L6 0M0 0V8M-6 4H6',
    aew: 'M-8 -3A8 2.6 0 1 0 8 -3A8 2.6 0 1 0 -8 -3ZM0 -0.4V3M-4 7L0 3L4 7',
    recon: 'M-8 -4H-4L-2 -7H2L4 -4H8V6H-8ZM-3.2 1A3.2 3.2 0 1 0 3.2 1A3.2 3.2 0 1 0 -3.2 1Z',
    rescue:
      'M-7 0A7 7 0 1 0 7 0A7 7 0 1 0 -7 0ZM-3 0A3 3 0 1 0 3 0A3 3 0 1 0 -3 0ZM-5 -5L-2.1 -2.1M5 -5L2.1 -2.1M-5 5L-2.1 2.1M5 5L2.1 2.1',
    medevac: 'M-2.5 -7.5H2.5V-2.5H7.5V2.5H2.5V7.5H-2.5V2.5H-7.5V-2.5H-2.5Z',
    sub: 'M-9 3C-9 0 -7 -1 -5 -1H-2V-5H2V-1H5C8 -1 9 1 9 3C9 5 7 6 4 6H-5C-8 6 -9 5 -9 3ZM0 -5V-8H3',
    boats: 'M-8 1H8L5 6H-6ZM-3 1L-1 -3H4L6 1M-9 -6C-7 -8 -5 -4 -3 -6C-1 -8 1 -4 3 -6',
    antiship: 'M-9 2H9L6 7H-6ZM-4 2V-3H3V2M-1 -3V-7',
    strike: 'M-7 0A7 7 0 1 0 7 0A7 7 0 1 0 -7 0ZM-3 0A3 3 0 1 0 3 0A3 3 0 1 0 -3 0Z',
    patrol: 'M-7 1A7 7 0 0 1 5 -5M7 -1A7 7 0 0 1 -5 5M5 -8V-5H2M-5 8V5H-2',
    alert5: 'M2 -9L-5 1H0L-2 9L5 -1H0Z',
    raid: 'M-8 -8L3 3M3 3L2 -2M3 3L-2 2M6 -8L8 -3M-8 6L-3 8M5 5L8 8',
    map: 'M-8 -6L-3 -8L3 -6L8 -8V6L3 8L-3 6L-8 8ZM-3 -8V6M3 -6V8',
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
