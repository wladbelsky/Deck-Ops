'use strict';
/* the game's recordings (assets/audio/), written by tools/sound/build.py: where a loop begins and ends in its
   file, and where in a single sound the thing itself happens, in s */
const SOUNDS = {
  idle: { loop: [0.15, 23.15] },
  idle35: { loop: [0.15, 5.75] },
  power: { loop: [0.15, 24.15] },
  props: { loop: [0.15, 12.35] },
  rotor: { loop: [0.15, 22.15] },
  tug: { loop: [0.15, 11.95] },
  lift: { loop: [0.15, 9.65] },
  hangar: { loop: [0.15, 22.65] },
  wind: { loop: [0.15, 23.15] },
  masts: { loop: [0.15, 41.15] },
  way: { loop: [0.15, 29.15] },
  sea: { loop: [0.15, 41.15] },
  stroke1: { at: 0.5 },
  stroke2: { at: 0.4 },
  trap1: { at: 2.0 },
  trap2: { at: 1.85 },
  trap3: { at: 1.7 },
  flyby: { at: 0.5 },
  steam: { at: 0 },
  chain1: { at: 0.3 },
  chain2: { at: 0.2 },
  chain3: { at: 0.2 },
};
