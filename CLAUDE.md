# Deck Ops — a browser game (not a wallpaper)

The player runs the flight deck of an aircraft carrier: spots aircraft, launches the air plan's events and keeps the
landing area clear for the recoveries. A management puzzle about space and time, with active pause. Design:
`CONCEPT.md` (the whole concept and the questions still open; this file is what is true now + the plan).
Reply to the user in Russian; code, docs and commits stay English. Remote: `github.com/wladbelsky/Deck-Ops` (personal
git identity, set locally). **Commit and push only when the user asks.**

**Status (2026-12-26): stages 0 and 1 are built — a grey-box of the loop, waiting for the user to play it and say
whether it is fun (the gate). Nothing after stage 1 is started.**

**What this is:** a video game, entertainment — not a simulation, a model or a tool for anything real. **Original work
in its genre**: our own ship, squadrons, names and callsigns; nothing copied from an existing game.

**A game, so the wallpapers' limits do not hold**: keys, the wheel, dragging, sound and a free camera are all allowed;
it is not made to run for days untouched. What does hold: a pure `SIM`, seeded chance, tests in Docker, Prettier.

Sibling projects, same author: `../CarrierWallpaper` (the ship's look, airframes, water, weather, radio — its deck is a
small-scale backdrop with two catapults and seven places, not reusable as the game's deck), `../Code 3` (units over a
graph, a dispatcher), `../Motherbase` (figures, `SIM`, saves), `../pit-wall` (the frame's machinery — the reference).

## Decisions (user, 2026-12-26)
- **Name**: Deck Ops (was the working title Cyclic Ops).
- **Aircraft**: real types (stage 1 has the F/A-18E only).
- **Platform**: a browser game for now. **Language**: English only.
- **Graphics: realistic, not Carrier Strike Group's stylised look** — see "The 3D deck" below. Stage 1's board is a
  grey-box and is not the game's look.
- Not yet answered, built on the proposal: the five rules of `CONCEPT.md` §2, shifts of 10–20 minutes, combat only as
  pressure from outside.

## Stack & layout
Plain JavaScript, classic scripts sharing the global scope — no modules, no build step, `'use strict'` in every file.
Stage 1 draws on a 2D canvas; three.js comes with stage 7.

Script order (checked by `tests/repo.spec.js`):
`core → geom → types → deck → route → sim → scenario → board → ui → main`

| File | What |
|---|---|
| `js/core.js` | `DEG`, `clamp`, `lerp`, `wrap`, `chance(o)` (the seeded stream, kept as `o.rs`), `clockText` |
| `js/geom.js` | `GEOM`: rotated boxes, convex overlap, point in polygon |
| `js/types.js` | `TYPES`: sizes, speeds, the room an aircraft takes (`foot`), its outline to draw |
| `js/deck.js` | `DECK`: the deck's edge, the landing area, the graph of nodes and ways, the places, the catapults |
| `js/route.js` | `ROUTE`: ways over the graph with space-time reservation |
| `js/sim.js` | `SIM`: the rules — `create`, `tick`, `order`, `cancel`, `reach`, `preview`, the score |
| `js/scenario.js` | `SCENARIO.first(seed)`: the one shift of stage 1 |
| `js/board.js` | `BOARD`: the deck from above on a 2D canvas, and what is under the pointer |
| `js/ui.js` | `UI`: the top bar, the time line, the lists, the radio's log, the cards |
| `js/main.js` | `GAME`: the clock, the selection, keys and clicks; `window.__t` for the tests |

The first seven are **pure** (no DOM, no clock, no `Math.random`, no `Date` — a test checks it) and run in Node:
`tests/support/pure.js` loads them into a bare `vm` context. `board`, `ui` and `main` only read the state and hand
orders to `SIM`.

**Cache-buster**: every `<script>` and `<link>` in `index.html` carries `?v=N`; bump them all together with every
change the user will look at. Current: `v=1`.

**Comments** go on a line of their own or at a line's end — never in the middle of a line before code. Do not rewrite
files with PowerShell's `Get-Content`/`Set-Content` (it breaks UTF-8): use Python or the edit tools.

## The rules as built (stage 1)
- **Axes**: x from the stern (0) to the bow (333 m), y across (port negative, starboard positive), heading 0 looks at
  the bow, a positive turn is toward starboard. 1 unit = 1 m. The board shows the bow to the right, starboard down.
- **The deck is a graph** drawn by hand (`js/deck.js`): lane nodes and **places** (kinds `spot` at the edge, `pack` on
  the landing area's centre line, `hold` behind a catapult, `cat`, `bow` on a catapult's track, `trap` where a landing
  ends). Two bow catapults; the waist ones, the elevators and the hangar are stage 2 (the elevators are only drawn).
- **Moving**: an aircraft goes nose first (3 m/s) or tail first behind a tractor (1.5 m/s) along the ways, and turns
  on the spot (20°/s) only at lane, pack and trap nodes; places at the edge are backed into. A way is good when the
  aircraft's footprint (three rectangles + 0.5 m), tried every 2 m at the time it would be there, meets nobody:
  standing aircraft where they stand, moving ones where *they* will be at that time ± 3 s. So aircraft taxi in trail
  and a move, once begun, is never interrupted. Whoever plans later gives way.
- **Orders** (`SIM.order(S, id, place)`): one that cannot be carried out now **waits** and is tried again twice a
  second, oldest first (`order.why`: `blocked` | `occupied`); a way more than 1.25× + 15 s longer than over an empty
  deck is not taken — the aircraft waits for the straight one. An order to a catapult that is taken goes to its hold
  first. An order to an aircraft still in the air is where it taxis once it is down (`a.after`).
- **Launch**: on the catapult 20 s to hook up, then it goes by itself if it belongs to the launch, the window has
  opened and the track ahead is clear (aircraft parked on the bow foul it); 10 s before the catapult takes the next.
- **Recovery**: 10 s before the ramp the landing area must be clear — of whoever stands on it and of whoever's way
  still leads over it — or the landing is waved off: 0.8 of fuel, round again in 100 s, and under 2.0 it diverts
  ashore. 8 % of landings miss the wires (seeded). From the decision until the landing has stopped no way may enter
  the landing area. It stops at `T`, folds for 6 s, and has to be taxied clear before the next.
- **Score**: launched in the window +100, late +50, never −100; trapped +100; a wave-off for a foul deck −50; a
  diversion −250. The shift ends when nothing is left to do, or at 20 minutes, or by the "End shift" button.
- **The first shift** (`SCENARIO.first`): sixteen aircraft on deck, six of them to launch between 1:00 and 5:00 —
  three in the pack behind an aircraft that is not flying (the cork), two on the port side, one at the fingers; six
  come back from 6:30, a minute apart. A seed changes side numbers, fuel and bolters.

## Testing
No local Node: everything runs in the Playwright Docker image.
- `powershell -ExecutionPolicy Bypass -File tools/test.ps1` — the suite; `… tools/test.ps1 tests/sim.spec.js` — one
  file. `tools/format.ps1` — Prettier (the suite fails on an unformatted file).
- `tests/sim.spec.js` — the rules without a page: geometry (no two places share room, every place reachable, the
  lanes stay open with every edge place taken), the cork, trail-following, a fuzz of random orders (no two aircraft
  ever touch), launch and recovery rules, determinism, and `tests/support/bot.js` — a plain handler that must play
  the first shift clean on several seeds. `tests/page.spec.js` — the page; `tests/repo.spec.js` — the repository.
- Pictures to look at: `tools/test.ps1 -c tools/preview.config.js` → `review/*.png` (the bot plays in the page).
  `tools/play.js [seed] [v]` prints a shift played by the bot (run it with `node` inside the image).
- **The PC is shared**: the Earth Fleet Task Force and Flight Level sessions run their own Docker tests (the user,
  2026-12-26: coordinate with them). Look at `docker ps` before a run and wait while another Playwright container is
  up; one run at a time; hold runs when one of them announces a frame-time measurement.
- Preview: `deck-ops` in `../.claude/launch.json` (`tools/serve.py`, port 8789). `?seed=N` picks the shift,
  `?noloop` leaves the clock to the tests (`window.__t`: `G`, `step(sec)`, `render()`, `at(x, y)`).

## The 3D deck (stage 7) — what the user asked for
- **Realistic, not stylised**: true proportions at 1 unit = 1 m; physically based materials (worn non-skid, painted
  lines, tyre and oil marks, wet steel after rain); colour management and tone mapping as Pit Wall has them; the
  aircraft modelled as the real types. **Concept first**: one aircraft and a piece of the deck, shown to the user,
  before the rest is built.
- **Many lights at night** (floodlights from the island, deck-edge and centre-line lights, the wands, aircraft lights,
  afterburners). Two ways are known from the siblings; choose with a measurement on the UHD 770:
  1. *Carrier Strike Group*: three.js's clustered (Forward+) lighting — `renderer.lighting = new
     THREE.ClusteredLighting(128, 32, 16, 32)` on WebGPU: the screen in 32 px tiles × 16 depth slices, at most 32
     lights a cluster, sorted by a compute pass each frame, so point and spot lights without shadows come and go
     with no shader recompiled. A pool of 96 point lights (`GLOW` in its `js/effects.js`) is lit from requests made
     each step, the strongest on screen winning. Its `tools/three-clustered.js` only corrects the cluster bounds for
     an orthographic camera — a perspective camera, as this game will have, does not need it. On WebGL 2 there is no
     clustering: the set of lights must not change (fixed pools).
  2. *Sleeper*: its own light field (`LAMPS`) — lamps read off the models, the strongest 255 in a texture, a 7 m grid
     keeping the 8 strongest a cell; the same on WebGPU and WebGL 2; no shadows; about 7.5 ms on Intel gen 12 at
     1080p.
  A deck is small (333 × 77 m) and its lights are mostly fixed, which suits either; shadows come from the sun or the
  moon and a few floodlights only.

## Plan (stages) — keep this list, it is the source of truth
**Stop rule: after each stage give the user something to play or look at and a short report, and STOP. Move on only
when the user says so.** Stages 1–6 are grey-box on purpose: the game is proved before it is dressed.

0. ~~**Skeleton**~~ — done 2026-12-26: the folder, git, the stack, the tests in Docker, a launch config, the pure
   `SIM` and the seeded stream.
1. **Grey-box of the loop — the gate.** Built 2026-12-26: the board, aircraft as outlines, places and ways with
   reservation, two catapults and the landing area, one launch and one recovery, active pause. **The user plays it
   ten minutes and says whether it is fun; if not, the design changes here.**
2. **The whole deck** — four catapults with their deflectors, the waist ones in the landing area, four elevators and
   the hangar's board, folded and spread footprints, tractors, queued and group orders.
3. **Service and crews** — fuel, weapons, repair, pilots; the teams by shirt colour as a limited resource that walks;
   aircraft that are down.
4. **The air plan and the sky** — the generator of events, the time line, the returning stack with fuel states, the
   tanker, bolters and wave-offs, wind over the deck and the ship's course; the score of an event.
5. **What goes wrong** — the list in `CONCEPT.md` §5, dealt in by a difficulty number; weather and night as rules.
6. **The handler that plays by itself** — used for hints, for "Watch", and for the balance: thousands of seeded shifts
   without graphics, the difficulty curve tuned from them.
7. **The deck in 3D, realistic** (see above) — the new ship at 1 unit = 1 m, the airframes, the launch and the
   landing animated, figures by shirt colour, tractors; the free camera; night lighting; the board kept as the
   second view.
8. **The interface** — cards, state icons over aircraft, alerts, the radio's subtitles, shortcuts, speeds, settings;
   a tablet's layout.
9. **The campaign** — the deployment's shifts, the debrief and the score, experience and delegation, saves.
10. **Lessons** — the five lessons, hints from the handler.
11. **Sound** — the deck, the catapult, the wire, the radio; music.
12. **More to play** — helicopters and supplies by air, alert launches and surge days, more types in the air wing,
    a second ship with another puzzle (a smaller deck with vertical landings).
13. **Modes** — Surge, the daily plan, a sandbox, statistics.
14. **The finish** — performance on both PCs, the app (PWA), a telephone, the README and a trailer; then, if wanted,
    a desktop build for a store and a Wallpaper Engine edition of "Watch".
