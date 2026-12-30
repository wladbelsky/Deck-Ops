'use strict';
/* Small things every file uses. Pure: no DOM, no clock, no Math.random. */
const TAU = Math.PI * 2,
  DEG = Math.PI / 180;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
  lerp = (a, b, t) => a + (b - a) * t;

/* an angle brought into (−π, π] */
function wrap(a) {
  a = (a + Math.PI) % TAU;
  if (a <= 0) a += TAU;
  return a - Math.PI;
}

/* The game's chance: a stream kept as one integer in the object given (`o.rs`), so that a state can be copied and
   played again. mulberry32. */
function chance(o) {
  o.rs = (o.rs + 0x6d2b79f5) | 0;
  let t = Math.imul(o.rs ^ (o.rs >>> 15), 1 | o.rs);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/* seconds → 'm:ss' */
function clockText(sec) {
  const s = Math.max(0, Math.floor(sec));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}

/* the word for so many of a thing: 1 → 'launch', else 'launches' */
const plural = (n, one, more) => (n === 1 ? one : more || one + 's');
