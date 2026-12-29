'use strict';
/* The squadrons' crests (stage 9.5.3): a round patch with the squadron's name along its rim and a picture in the middle,
   drawn from flat shapes in a few colors, so that it takes on the squadron's own. `CREST.draw(ctx, id, name, colors,
   size, stars)`; `CREST.of(q)` — the colors out of a squadron's look; `CREST.url(q, id, size)` — a picture for the menu. The pictures are ours. */
const CREST = (() => {
  /* A picture: [[path, color, how], …] about its middle, y down, 62 to the rim. Colors: k — the outline, m — the main
     one, d — its shadow, l — light, a — the accent. how: 1 — drawn on both sides of the middle line; 0 — once */
  const ART = {
    wolf: [
      ['M0 -33L9 -37L21 -61L36 -52L40 -24L52 0L41 14L35 31L17 48L0 60Z', 'k', 1],
      ['M0 -27L11 -31L23 -53L32 -46L35 -21L45 -1L34 10L29 27L13 42L0 53Z', 'm', 1],
      ['M23 -53L32 -46L35 -21L45 -1L34 10L29 27L22 34L27 12L31 0L24 -20Z', 'd', 1],
      ['M20 -31L24 -44L28 -38L27 -22Z', 'k', 1],
      ['M0 6L9 3L20 10L38 3L30 13L26 26L13 39L0 48Z', 'l', 1],
      ['M0 -27L5 -24L3 -10L0 -2Z', 'd', 1],
      ['M3 -9L12 -17L33 -19L38 -8L22 0L9 1Z', 'k', 1],
      ['M13 -9L31 -14L27 -6L17 -3Z', 'a', 1],
      ['M0 -6L6 -3L10 14L8 22L0 24Z', 'm', 1],
      ['M0 14L10 15L8 23L3 27L0 28Z', 'k', 1],
      ['M0 31L10 30L20 22L18 34L10 41L0 43Z', 'k', 1],
      ['M8 31L14 27L12 38Z', 'l', 1],
      ['M0 32L4 32L3 37L0 37Z', 'l', 1],
      ['M0 39L5 39L0 43Z', 'a', 1],
    ],
    owl: [
      ['M0 -42L13 -45L38 -62L38 -42L50 -16L49 12L36 38L16 55L0 61Z', 'k', 1],
      ['M0 -36L15 -39L33 -53L33 -40L44 -15L43 11L32 34L13 49L0 54Z', 'm', 1],
      ['M33 -40L44 -15L43 11L32 34L13 49L24 28L36 6L36 -16Z', 'd', 1],
      ['M0 -20L8 -34L33 -47L28 -30L12 -16L0 -8Z', 'l', 1],
      ['M19 -23A19 19 0 1 0 19 15A19 19 0 1 0 19 -23Z', 'k', 1],
      ['M19 -19A15 15 0 1 0 19 11A15 15 0 1 0 19 -19Z', 'a', 1],
      ['M19 -13A9 9 0 1 0 19 5A9 9 0 1 0 19 -13Z', 'k', 1],
      ['M23 -11A3 3 0 1 0 23 -5A3 3 0 1 0 23 -11Z', 'l', 1],
      ['M0 -24L16 -33L38 -36L30 -22L10 -14L0 -8Z', 'k', 1],
      ['M0 -29L15 -36L36 -46L31 -31L11 -20L0 -15Z', 'l', 1],
      ['M0 -8L9 2L6 19L0 29Z', 'k', 1],
      ['M0 -3L6 4L4 16L0 24Z', 'a', 1],
      ['M0 33L9 27L9 33L0 40ZM13 25L23 19L22 26L13 32ZM0 44L7 39L7 44L0 50ZM11 37L20 30L18 37L11 42Z', 'l', 1],
    ],
    falcon: [
      ['M0 -34L10 -38L34 -50L62 -46L59 -36L62 -30L53 -25L55 -18L45 -15L46 -7L36 -6L35 2L25 2L17 12L0 16Z', 'k', 1],
      ['M0 -29L11 -33L35 -45L55 -42L53 -37L30 -34L10 -20L0 -14Z', 'm', 1],
      ['M12 -18L31 -31L56 -34L55 -30L47 -28L49 -22L40 -20L41 -12L31 -11L30 -3L22 -3L14 7L8 6Z', 'l', 1],
      ['M34 -30L47 -28L49 -22L40 -20ZM25 -25L36 -20L41 -12L31 -11ZM17 -19L26 -11L30 -3L22 -3Z', 'd', 1],
      ['M0 18L13 26L24 56L12 50L0 58Z', 'k', 1],
      ['M0 20L9 28L16 47L8 43L0 49Z', 'm', 1],
      ['M7 33L10 32L16 47L11 45ZM0 32L3 32L4 45L0 47Z', 'd', 1],
      ['M0 -46L10 -40L14 -24L15 6L9 26L0 34Z', 'k', 1],
      ['M0 -38L6 -34L10 -22L11 5L6 22L0 28Z', 'l', 1],
      ['M0 -14L4 -10L0 -5ZM5 -6L9 -2L4 4L1 0ZM0 6L4 10L0 15ZM5 13L7 17L3 22L1 18Z', 'd', 1],
      ['M0 -47L8 -41L11 -29L4 -23L0 -25Z', 'k', 1],
      ['M0 -43L6 -38L8 -31L3 -27L0 -29Z', 'm', 1],
      ['M0 -60L6 -47L5 -40L0 -37Z', 'k', 1],
      ['M0 -55L3 -46L3 -42L0 -41Z', 'a', 1],
      ['M4 -38L7 -36L6 -33L3 -35Z', 'a', 1],
    ],
    skull: [
      ['M20 -10L44 -40L62 -44L58 -30L64 -24L56 -14L59 -6L48 2L48 10L34 14L22 12Z', 'k', 1],
      ['M24 -8L45 -35L56 -38L52 -29L34 -10L24 0Z', 'a', 1],
      ['M27 1L42 -14L57 -24L51 -15L53 -8L43 -1L43 6L32 9Z', 'l', 1],
      ['M40 -10L52 -20L47 -12ZM36 0L48 -9L42 0Z', 'd', 1],
      ['M0 -50C24 -50 36 -34 35 -14C35 -2 31 4 26 9L27 24L20 36L0 40Z', 'k', 1],
      ['M0 -44C20 -44 30 -31 29 -14C29 -4 26 1 20 5L21 20L16 30L0 34Z', 'l', 1],
      ['M22 -36C28 -30 30 -22 29 -14C29 -4 26 1 20 5L21 20L16 30L12 31L15 14L20 -4L24 -18Z', 'd', 1],
      ['M4 -12L25 -22L28 -8L19 3L8 1Z', 'k', 1],
      ['M12 -9L22 -14L22 -8L16 -3Z', 'a', 1],
      ['M0 -2L6 9L3 12L0 10Z', 'k', 1],
      ['M0 17L17 15L16 19L0 21ZM4 15L6 15L6 31L4 31ZM10 15L12 15L11 30L9 30ZM-0.8 15L0.8 15L0.8 32L-0.8 32Z', 'k', 1],
      ['M0 -44L5 -43L3 -30L6 -24L0 -20Z', 'd', 1],
    ],
    knight: [
      ['M0 -46L4 -63C24 -66 44 -52 48 -24L36 -34L38 -14L28 -28Z', 'k', 1],
      ['M2 -48L7 -58C22 -58 36 -48 42 -32L31 -40L32 -24L22 -36Z', 'a', 1],
      ['M0 -47L17 -43L33 -26L36 8L24 42L0 60Z', 'k', 1],
      ['M0 -41L15 -38L28 -23L30 7L20 37L0 52Z', 'l', 1],
      ['M15 -38L28 -23L30 7L20 37L8 46L14 30L20 6L19 -18Z', 'm', 1],
      ['M23 -26L28 -23L30 7L20 37L16 40L22 10Z', 'd', 1],
      ['M3 -14L33 -22L34 -9L5 -1Z', 'k', 1],
      ['M9 -10L28 -15L28 -11L10 -6Z', 'a', 1],
      ['M0 -47L4 -46L5 46L0 60Z', 'k', 1],
      ['M0 -42L2 -41L2 44L0 52Z', 'm', 1],
      [
        'M9 8L12 7L12 18L9 20ZM15 6L18 5L18 15L15 17ZM21 4L24 3L23 12L21 13ZM9 24L12 22L12 31L9 34ZM15 21L18 19L17 27L15 29Z',
        'k',
        1,
      ],
    ],
    shark: [
      ['M0 -64L9 -50L13 -38L0 -34Z', 'k', 1],
      ['M0 -55L5 -46L7 -38L0 -36Z', 'd', 1],
      ['M0 -49C18 -45 32 -27 39 -6L63 15L44 20L39 35C31 51 15 59 0 59Z', 'k', 1],
      ['M0 -42C14 -38 26 -23 32 -3L50 12L37 14L33 31C26 45 12 53 0 53Z', 'm', 1],
      ['M20 -25C26 -18 30 -10 32 -3L50 12L37 14L33 31L30 34L31 8L26 -8Z', 'd', 1],
      ['M0 -10C13 -9 25 0 30 13L30 30C24 44 12 53 0 53Z', 'l', 1],
      ['M0 -2C14 -1 24 9 27 22C24 38 13 47 0 47Z', 'k', 1],
      ['M0 14C9 15 15 20 16 26C13 34 7 37 0 37Z', 'a', 1],
      ['M0 0L3 11L6 2L10 14L13 5L16 18L19 11L21 23L25 20C21 8 12 0 0 0Z', 'l', 1],
      ['M0 45L3 34L6 43L9 32L12 40L15 29L18 35L20 27L24 28C20 39 11 45 0 45Z', 'l', 1],
      ['M13 -14L30 -11L26 -3L17 -5Z', 'k', 1],
      ['M17 -11L27 -9L24 -5L19 -7Z', 'a', 1],
      ['M4 -27L8 -23L5 -20Z', 'k', 1],
      ['M0 -42L3 -41L2 -22L0 -20Z', 'd', 1],
    ],
    serpent: [
      ['M0 -62L10 -44L8 -34L18 -36L24 -54L36 -40L32 -18L18 -10L8 -12L8 52L0 62Z', 'k', 1],
      ['M0 -54L5 -43L4 -28L14 -30L21 -34L25 -44L30 -38L27 -21L16 -15L4 -17L4 50L0 55Z', 'a', 1],
      [
        'M-34 -2C-20 -18 20 -2 34 -14L42 0C28 14 -8 0 -18 10C-10 18 22 8 36 22C44 34 30 50 12 48L-6 40C10 42 26 38 24 30C14 20 -22 32 -36 16C-42 8 -40 2 -34 -2Z',
        'k',
        0,
      ],
      [
        'M-31 3C-18 -11 20 5 33 -8L36 0C24 8 -10 -4 -24 10C-14 26 20 12 32 26C36 34 26 43 12 43C24 42 32 34 28 27C16 16 -20 26 -32 13C-36 8 -34 5 -31 3Z',
        'm',
        0,
      ],
      [
        'M-26 4L-20 0L-19 7ZM-14 0L-7 -1L-9 5ZM0 1L7 2L3 7ZM13 3L20 1L18 7ZM-22 17L-15 16L-18 21ZM-8 18L0 17L-4 22ZM6 17L13 18L9 22ZM19 21L25 24L20 27Z',
        'l',
        0,
      ],
      ['M30 -16L48 -26L60 -16L56 -10L44 -8L56 -4L46 6L34 2Z', 'k', 0],
      ['M34 -12L47 -20L55 -15L42 -10L38 -4L48 -2L44 1L36 -1Z', 'm', 0],
      ['M43 -16L49 -17L45 -13Z', 'a', 0],
      ['M48 -9L52 -11L51 -6ZM44 -5L47 -4L45 -8Z', 'l', 0],
    ],
    anchor: [
      ['M6 -15L30 -19L60 -32L58 -17L51 -8L42 0L30 2L6 4Z', 'k', 1],
      ['M10 -10L32 -14L54 -24L52 -17L43 -13L45 -8L35 -7L36 -3L10 0Z', 'l', 1],
      ['M12 -8L32 -11L43 -13L45 -8L35 -7L12 -4Z', 'd', 1],
      ['M0 -44L8 -44L8 25C15 23 20 20 24 16L18 8L44 2L42 28L36 24C29 42 14 53 0 60Z', 'k', 1],
      ['M0 -38L4 -38L4 32C16 29 25 24 31 16L27 12L39 8L38 19L34 17C28 35 14 46 0 53Z', 'a', 1],
      ['M0 -33L25 -33L25 -19L0 -19Z', 'k', 1],
      ['M0 -29L21 -29L21 -23L0 -23Z', 'm', 1],
      ['M0 -63A12 12 0 0 1 0 -39Z', 'k', 1],
      ['M0 -59A8 8 0 0 1 0 -43Z', 'a', 1],
      ['M0 -55A4 4 0 0 1 0 -47Z', 'k', 1],
    ],
    /* the one who directs aircraft on deck: a helmet, a vest, both arms up with a lit wand in each hand */
    boss: [
      ['M26 -14L29 -54L42 -48L39 -10Z', 'k', 1],
      ['M30 -18L32.6 -48L38.4 -45.4L35.6 -16Z', 'a', 1],
      ['M32 -30L33.4 -47.6L35.6 -46.6L34 -28Z', 'l', 1],
      ['M8 0L24 1L27 -20L43 -16L38 16L22 24L8 20Z', 'k', 1],
      ['M10 4L27 5L31 -8L39 -6L34 13L21 19L10 16Z', 'm', 1],
      ['M27 5L31 -8L39 -6L34 13L28 16Z', 'd', 1],
      ['M27 -18L41 -14L39 -4L26 -7Z', 'l', 1],
      ['M0 -4L18 -2L25 8L22 60L0 62Z', 'k', 1],
      ['M0 0L16 2L21 10L18 57L0 58Z', 'm', 1],
      ['M0 2L13 3L16 10L14 58L0 58Z', 'a', 1],
      ['M7 2L12 2.6L12 58L7 58Z', 'l', 1],
      ['M0 28L15 28L14.8 35L0 35Z', 'l', 1],
      ['M0 -46C14 -46 20 -37 20 -26L19 -14C17 -4 8 1 0 1Z', 'k', 1],
      ['M0 -17L14 -17C13 -8 7 -3 0 -3Z', 'l', 1],
      ['M0 -42C11 -42 16 -35 16 -27L0 -27Z', 'm', 1],
      ['M8 -40C13 -38 16 -33 16 -27L11 -27C11 -32 10 -36 8 -40Z', 'd', 1],
      ['M0 -28L17 -28L16 -16L6 -16L0 -19Z', 'k', 1],
      ['M2 -25L13 -25L12.5 -19L6 -19L2 -21Z', 'a', 1],
      ['M15 -28L22 -28L22 -13L15 -12Z', 'k', 1],
      ['M17 -25.5L20 -25.5L20 -15.5L17 -15Z', 'a', 1],
    ],
    bull: [
      ['M12 -26L34 -28L45 -40L44 -60L58 -48L62 -30L51 -14L30 -7L14 -9Z', 'k', 1],
      ['M18 -20L36 -22L50 -36L50 -50L56 -44L57 -30L47 -18L28 -12L18 -13Z', 'l', 1],
      ['M22 -10L50 -7L43 9L24 6Z', 'k', 1],
      ['M26 -5L42 -3L38 5L26 2Z', 'd', 1],
      ['M0 -38L15 -36L28 -21L29 0L21 24L23 42L13 55L0 58Z', 'k', 1],
      ['M0 -32L12 -30L22 -18L23 0L15 23L17 40L10 49L0 52Z', 'm', 1],
      ['M22 -18L23 0L15 23L16 32L9 22L14 0L12 -14Z', 'd', 1],
      ['M0 -32L12 -30L9 -14L5 -19L3 -9L0 -4Z', 'l', 1],
      ['M7 -5L23 -13L22 0L12 4Z', 'k', 1],
      ['M11 -3L20 -8L19 -2L13 1Z', 'a', 1],
      ['M0 26L13 25L17 40L10 49L0 52Z', 'l', 1],
      ['M4 33L12 30L12 38L6 40Z', 'k', 1],
      ['M3 40L11 43L13 52L8 61L0 64L0 57L5 55L7 50L6 46L1 44Z', 'k', 1],
      ['M4 42L9 45L10 52L6 58L0 61L0 59L5 56L8 51L7 46L3 44Z', 'a', 1],
    ],
    cobra: [
      ['M0 -57L12 -55L21 -45L38 -35L52 -12L50 13L36 31L23 39L25 60L0 63Z', 'k', 1],
      ['M0 -50L9 -48L17 -39L34 -30L46 -11L44 11L32 26L16 35L18 55L0 57Z', 'm', 1],
      ['M34 -30L46 -11L44 11L32 26L25 30L36 9L37 -11L25 -33Z', 'd', 1],
      ['M24 -20L35 -12L35 5L26 15L29 -2Z', 'a', 1],
      [
        'M0 6L14 3L15 10L0 13ZM0 17L15 14L15 21L0 24ZM0 28L13 25L13 32L0 35ZM0 39L13 36L14 43L0 46ZM0 50L14 47L15 54L0 57Z',
        'l',
        1,
      ],
      ['M0 -53L14 -47L21 -30L17 -10L9 -1L0 1Z', 'k', 1],
      ['M0 -47L11 -42L15 -30L12 -14L6 -7L0 -5Z', 'm', 1],
      ['M0 -47L4 -45L3 -30L0 -26Z', 'd', 1],
      ['M4 -28L18 -37L17 -24L9 -20Z', 'k', 1],
      ['M8 -27L15 -32L14 -26L10 -23Z', 'a', 1],
      ['M0 -17L11 -18L9 -6L0 -1Z', 'k', 1],
      ['M4 -17L8 -17L6 -4Z', 'l', 1],
      ['M0 -9L2 -9L2 2L6 11L1 5L0 5Z', 'a', 1],
    ],
    scorpion: [
      ['M18 20L30 13L34 18L21 28ZM20 32L33 30L34 36L19 39Z', 'k', 1],
      [
        'M10 46L30 51L42 40L41 28L33 20L30 4L37 -14L50 -22L47 -8L52 -4L58 -16L62 2L57 20L51 27L53 43L36 60L12 57Z',
        'k',
        1,
      ],
      ['M14 50L33 55L48 41L46 26L38 18L35 5L40 -8L44 -11L43 -3L51 3L56 -3L56 4L52 17L46 23Z', 'm', 1],
      ['M0 -63L11 -51L9 -39L13 -32L12 10L0 12Z', 'k', 1],
      ['M0 -56L6 -48L4 -40L0 -39Z', 'a', 1],
      ['M0 -34L8 -34L9 -26L0 -26ZM0 -23L8 -23L8 -15L0 -15ZM0 -12L8 -12L8 -4L0 -4ZM0 -1L8 -1L8 7L0 7Z', 'm', 1],
      ['M5 -34L8 -34L9 -26L6 -26ZM5 -23L8 -23L8 -15L5 -15ZM5 -12L8 -12L8 -4L5 -4ZM5 -1L8 -1L8 7L5 7Z', 'd', 1],
      ['M0 7L19 11L25 27L19 47L9 57L0 59Z', 'k', 1],
      ['M0 12L15 16L19 27L14 43L6 51L0 53Z', 'm', 1],
      ['M15 16L19 27L14 43L6 51L11 38L13 26Z', 'd', 1],
      ['M0 20L17 22L17 25L0 23ZM0 30L17 31L16 34L0 33Z', 'k', 1],
      ['M3 43L9 40L8 45L4 48Z', 'a', 1],
    ],
    tiger: [
      ['M0 -43L14 -43L27 -58L44 -51L43 -30L51 -8L47 19L35 41L18 55L0 59Z', 'k', 1],
      ['M0 -37L16 -37L29 -51L38 -46L37 -27L45 -7L41 16L30 37L15 49L0 53Z', 'm', 1],
      ['M37 -27L45 -7L41 16L30 37L22 43L31 17L33 -6Z', 'd', 1],
      ['M24 -39L31 -45L33 -34Z', 'k', 1],
      [
        'M0 -37L3 -37L2 -22L0 -17ZM7 -36L13 -36L10 -24L5 -20ZM46 -9L31 -4L44 0ZM44 7L29 8L40 15ZM38 21L26 19L32 30Z',
        'k',
        1,
      ],
      ['M8 -17L27 -25L31 -16L14 -10Z', 'l', 1],
      ['M8 -12L30 -18L27 -5L14 -2Z', 'k', 1],
      ['M13 -9L26 -13L23 -6L16 -5Z', 'a', 1],
      ['M0 8L12 6L23 16L21 31L11 42L0 44Z', 'l', 1],
      ['M0 -14L4 -12L7 4L0 6Z', 'l', 1],
      ['M0 3L13 2L8 16L0 21Z', 'k', 1],
      ['M0 6L8 5L5 13L0 16Z', 'a', 1],
      ['M0 25L10 22L19 24L15 37L6 42L0 42Z', 'k', 1],
      ['M7 23L13 23L10 35ZM4 41L8 40L6 32Z', 'l', 1],
      ['M0 33L4 34L3 40L0 40Z', 'a', 1],
    ],
    kraken: [
      ['M10 -6L33 -9L47 -22L43 -33L37 -31L39 -23L32 -24L29 -37L40 -46L55 -38L60 -20L45 3L24 11L10 9Z', 'k', 1],
      ['M14 3L41 -1L55 -20L51 -35L40 -41L34 -35L41 -37L47 -33L51 -21L35 -5L14 -1Z', 'm', 1],
      ['M8 0L28 9L45 9L58 22L52 41L36 44L33 32L42 35L47 25L38 21L22 23L6 15Z', 'k', 1],
      ['M10 5L27 14L43 14L53 23L48 37L40 39L48 24L40 17L24 18L10 11Z', 'm', 1],
      ['M0 2L10 7L21 26L21 43L31 53L25 63L9 55L7 36L0 26Z', 'k', 1],
      ['M2 6L7 11L17 28L17 46L26 55L23 58L13 52L12 34L3 20Z', 'm', 1],
      [
        'M22 15L26 17L22 19ZM31 16L36 17L32 20ZM10 24L14 28L10 30ZM11 35L15 38L11 41ZM24 3L29 2L26 6ZM35 -1L40 -4L39 1Z',
        'l',
        1,
      ],
      ['M0 -60L15 -52L28 -31L26 -8L18 5L0 8Z', 'k', 1],
      ['M0 -53L11 -47L22 -29L20 -10L13 0L0 2Z', 'm', 1],
      ['M11 -47L22 -29L20 -10L13 0L8 1L14 -20Z', 'd', 1],
      ['M2 -44L6 -42L4 -37ZM7 -36L11 -33L8 -29ZM1 -32L4 -30L1 -27Z', 'l', 1],
      ['M4 -13L21 -22L20 -7L10 -3Z', 'k', 1],
      ['M8 -12L18 -17L17 -9L11 -7Z', 'a', 1],
    ],
    reaper: [
      ['M54 -58C20 -70 -38 -66 -61 -12C-32 -36 10 -40 54 -32Z', 'k', 0],
      ['M49 -53C20 -64 -30 -61 -52 -25C-28 -42 10 -46 49 -37Z', 'l', 0],
      ['M41 -56L54 -56L54 40L41 52Z', 'k', 0],
      ['M45 -52L50 -52L50 38L45 44Z', 'a', 0],
      ['M0 -59L20 -49L35 -22L38 10L50 34L40 52L0 61Z', 'k', 1],
      ['M0 -52L17 -43L29 -19L32 11L43 34L36 46L0 55Z', 'm', 1],
      ['M17 -43L29 -19L32 11L43 34L36 46L26 49L31 33L25 8L23 -17Z', 'd', 1],
      ['M0 -42L15 -33L21 -12L17 15L0 30Z', 'k', 1],
      ['M0 -29C11 -29 16 -21 15 -10L12 2L10 14L0 19Z', 'l', 1],
      ['M3 -9L13 -14L12 -3L5 -1Z', 'k', 1],
      ['M6 -8L11 -10L10 -5L7 -4Z', 'a', 1],
      ['M0 -3L3 3L0 5Z', 'k', 1],
      ['M0 9L9 7L9 9L0 11ZM3 7L4.2 7L4.2 16L3 16ZM6.5 7L7.7 7L7.4 15L6.4 15Z', 'k', 1],
      ['M4 40L10 32L14 35L8 47ZM17 36L22 28L25 31L20 42Z', 'd', 1],
    ],
    phoenix: [
      ['M0 -8L9 -18L14 -46L23 -36L33 -61L38 -45L54 -49L50 -30L62 -23L52 -8L56 5L39 11L23 16L12 28L0 30Z', 'k', 1],
      ['M5 -5L13 -13L17 -36L24 -25L33 -49L35 -37L47 -41L43 -25L53 -20L45 -9L48 0L33 5L18 10L8 20Z', 'a', 1],
      ['M8 -1L17 -10L20 -22L25 -14L31 -31L32 -23L39 -26L35 -15L42 -13L35 -7L37 -3L26 0L14 4Z', 'l', 1],
      ['M0 24L11 20L20 39L15 44L22 60L8 54L0 64Z', 'k', 1],
      ['M0 30L8 26L14 39L10 44L14 53L6 48L0 56Z', 'a', 1],
      ['M0 36L4 34L7 42L3 45L0 49Z', 'l', 1],
      ['M0 -38L9 -30L13 -10L11 17L0 36Z', 'k', 1],
      ['M0 -29L5 -25L8 -8L6 14L0 28Z', 'm', 1],
      ['M0 -14L4 -10L0 -5ZM0 -1L4 3L0 8ZM0 12L3 15L0 19Z', 'l', 1],
      ['M0 -51L9 -44L11 -32L0 -22Z', 'k', 1],
      ['M0 -46L5 -41L6 -33L0 -28Z', 'm', 1],
      ['M0 -36L4 -34L0 -26Z', 'a', 1],
      ['M2 -40L6 -39L4 -36Z', 'l', 1],
      ['M0 -65L6 -52L4 -45L0 -43Z', 'k', 1],
      ['M0 -59L3 -51L0 -46Z', 'a', 1],
    ],
    ace: [
      ['M14 -8L40 -30L62 -30L56 -20L62 -14L53 -7L56 1L44 4L42 12L28 13L16 24Z', 'k', 1],
      ['M18 -2L41 -25L54 -25L49 -19L32 -4L20 8Z', 'l', 1],
      ['M21 12L38 -4L55 -14L48 -7L50 -2L40 0L38 7L27 8Z', 'm', 1],
      ['M0 -40C14 -22 34 -14 34 8C34 24 18 32 7 22L9 38L18 46L0 46Z', 'k', 1],
      ['M0 -31C12 -16 28 -9 28 8C28 19 16 25 4 15L4 40L0 40Z', 'm', 1],
      ['M16 -14C24 -7 28 0 28 8C28 19 16 25 4 15L12 14C20 12 21 0 16 -14Z', 'd', 1],
      ['M0 -8L3 0L11 0L5 5L7 13L0 8Z', 'a', 1],
      ['M0 -62L6 -52L14 -58L18 -42L0 -38Z', 'k', 1],
      ['M0 -55L5 -47L12 -52L14 -45L0 -42Z', 'a', 1],
      ['M0 49L24 46L28 52L20 58L0 60Z', 'k', 1],
      ['M0 51L21 49L20 54L0 57Z', 'a', 1],
    ],
  };
  const R = { rim: 99, ring: 92, text: 74, field: 67 };
  const css = hex => '#' + hex.toString(16).padStart(6, '0');
  const mix = (a, b, f) => {
    let out = 0;
    for (const s of [16, 8, 0]) out |= Math.round(lerp((a >> s) & 255, (b >> s) & 255, f)) << s;
    return out;
  };
  /* the five colors out of a squadron's two: `main` its fins', `accent` its stripes' */
  const shades = (main, accent) => ({
    k: mix(main, 0x0a0c0f, 0.82),
    m: mix(main, 0x8a949b, 0.34),
    d: mix(main, 0x14181c, 0.3),
    l: 0xe6e9ea,
    a: accent,
    field: mix(main, 0x0d1013, 0.45),
    ring: main,
  });
  /* q: a squadron's look (js/home.js). With plain gray fins a crest is navy and gold */
  function of(q) {
    const tail = HOME.colors('tail')[q.tail].hex,
      line = HOME.colors('stripe')[q.stripe].hex,
      main = tail === null ? 0x1c2b47 : tail,
      accent = tail === null ? 0xc79518 : line === null ? 0x8a949b : line;
    return shades(main, accent === main ? 0xe6e9ea : accent);
  }
  const urls = new Map();
  function url(q, id, size, stars) {
    const c = of(q),
      key = [id, q.name, c.ring, c.a, size, stars || 0].join('|');
    if (!urls.has(key)) {
      const cv = document.createElement('canvas');
      cv.width = cv.height = size;
      draw(cv.getContext('2d'), id, q.name, c, size, stars);
      if (urls.size > 200) urls.clear();
      urls.set(key, cv.toDataURL());
    }
    return urls.get(key);
  }
  const bright = hex => 0.299 * (hex >> 16) + 0.587 * ((hex >> 8) & 255) + 0.114 * (hex & 255) > 135;
  const cut = {};
  function draw(x, id, name, c, size, stars) {
    const k = size / 200,
      disc = (r, hex) => {
        x.beginPath();
        x.arc(0, 0, r, 0, TAU);
        x.fillStyle = css(hex);
        x.fill();
      };
    x.save();
    x.translate(size / 2, size / 2);
    x.scale(k, k);
    /* (its edge is the accent: on a fin of the crest's own color it has to stand out) */
    disc(R.rim, c.a);
    disc(R.ring, c.k);
    disc(R.ring - 2.5, c.ring);
    disc(R.field + 4, c.k);
    disc(R.field + 2, c.a);
    disc(R.field, c.field);
    /* the field: rays out of the middle, a shade lighter */
    x.save();
    x.beginPath();
    x.arc(0, 0, R.field, 0, TAU);
    x.clip();
    x.fillStyle = css(mix(c.field, c.ring, 0.55));
    for (let i = 0; i < 12; i++) {
      x.beginPath();
      x.moveTo(0, 0);
      x.arc(0, 0, R.field, (i / 12) * TAU, ((i + 0.5) / 12) * TAU);
      x.fill();
    }
    x.restore();
    for (const [path, hue, both] of ART[id] || []) {
      const p = cut[path] || (cut[path] = new Path2D(path));
      x.fillStyle = css(c[hue]);
      x.fill(p);
      if (!both) continue;
      x.save();
      x.scale(-1, 1);
      x.fill(p);
      x.restore();
    }
    /* the name along the upper rim */
    x.fillStyle = css(bright(c.ring) ? c.k : c.l);
    x.textAlign = 'center';
    x.textBaseline = 'alphabetic';
    x.font = 'bold 21px Bahnschrift, "DIN Condensed", "Roboto Condensed", "Arial Narrow", Arial, sans-serif';
    const wide = [...name].map(t => x.measureText(t).width + 3.2),
      all = wide.reduce((a, b) => a + b, 0),
      /* (never more than two thirds of the way round) */
      f = Math.min(1, (TAU * 0.66 * R.text) / all);
    let a = (-all * f) / 2 / R.text;
    [...name].forEach((t, i) => {
      a += (wide[i] * f) / 2 / R.text;
      x.save();
      x.rotate(a);
      x.translate(0, -R.text);
      x.scale(f, 1);
      x.fillText(t, 0, 0);
      x.restore();
      a += (wide[i] * f) / 2 / R.text;
    });
    /* the stars below: how much this aircraft has flown (CAMPAIGN.stars), none on a new one */
    x.fillStyle = css(bright(c.ring) === bright(c.a) ? (bright(c.ring) ? c.k : c.l) : c.a);
    const n = stars || 0,
      gap = Math.min(0.32, (2 * (Math.PI - Math.abs(a)) - 0.5) / Math.max(1, n - 1));
    for (let i = 0; i < n; i++) {
      x.save();
      x.rotate((i - (n - 1) / 2) * gap);
      x.translate(0, R.text + 6.5);
      x.scale(0.95, 0.95);
      x.fill(new Path2D(ICON.path('star')));
      x.restore();
    }
    x.restore();
  }
  return { ART, draw, of, url };
})();
