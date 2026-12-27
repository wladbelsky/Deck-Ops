# Deck Ops — a browser game (not a wallpaper)

The player runs the flight deck of an aircraft carrier: spots aircraft, launches the air plan's events and keeps the
landing area clear for the recoveries. A management puzzle about space and time, with active pause. Design:
`CONCEPT.md` (the whole concept and the questions still open; this file is what is true now + the plan).
Reply to the user in Russian; code, docs and commits stay English. Remote: `github.com/wladbelsky/Deck-Ops` (personal
git identity, set locally). **Commit and push only when the user asks.**

**Status (2026-12-27): stages 0–6 are built and pushed (the user: "what I play now is already rather
interesting"). Stage 7 — the deck in 3D — is begun, in small parts with a stop after each (see the plan). Part 7.1,
the F/A-18E written as formulas and shown in the showroom, is built and pushed with the holding pattern (key D).
**Next, on the user's other PC: the same aircraft made in Blender — read "Next: the F/A-18E in Blender" below
before anything else.** The user plays from a checkout: nothing reaches them without a push, and a push only when
asked.**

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
- **Depth** (after playing stage 1): rearming, repair, hangars, elevators "and so on" — stage 2 was re-cut to that.
- **Collisions must be possible**: "then it is not just queue every order and walk away, one has to watch
  everything". So nobody keeps aircraft under way apart; the player holds them. Do not bring automatic separation
  back.
- **Fuel and weapons on deck only, the hangar only mends** — kept after the user asked how it is in reality.
  To be shown better (stages 7–8): see "Crews" below.
- Not yet answered, built on the proposal: the five rules of `CONCEPT.md` §2, shifts of 10–20 minutes, combat only as
  pressure from outside.

## Stack & layout
Plain JavaScript, classic scripts sharing the global scope — no modules, no build step, `'use strict'` in every file.
Stage 1 draws on a 2D canvas; three.js comes with stage 7.

Script order (checked by `tests/repo.spec.js`):
`core → geom → types → deck → route → sim → scenario → handler → board → ui → main`

| File | What |
|---|---|
| `js/core.js` | `DEG`, `clamp`, `lerp`, `wrap`, `chance(o)` (the seeded stream, kept as `o.rs`), `clockText` |
| `js/geom.js` | `GEOM`: rotated boxes, convex overlap, point in polygon |
| `js/types.js` | `TYPES`: sizes, speeds, the room an aircraft takes (`foot`), its outline to draw |
| `js/deck.js` | `DECK`: the deck's edge, the landing area, the graph of nodes and ways, the places, the catapults, the elevators |
| `js/route.js` | `ROUTE`: ways over the graph, checked when begun; `meet` — where a way would run into one under way |
| `js/sim.js` | `SIM`: the rules — `create`, `tick`, `order`, `cancel`, `hold`, `prefer`, `reach`, `preview`, `check`, `teamAt`, `tugsFree`, `keptFor`, `flown`, `away`, `wod`, `steer`, `delta`, `tank`, `tanker`, `weather`, `nearFire`, the score |
| `js/scenario.js` | `SCENARIO.day(seed, n, hard)`: the air plan of a day with 2–4 launches (the page's default), `hard` 0…3 is how much goes wrong; `deal(sc, lists, before, hard)` deals it; `cycle(seed)`: the shift of stage 2; `first(seed)`: the short one of stage 1 |
| `js/handler.js` | `HANDLER`: the handler that plays by itself — `play(S)` gives its orders, `hints(S)` says them without giving them, `copy(S)` |
| `js/board.js` | `BOARD`: the deck from above and the hangar under it on a 2D canvas, and what is under the pointer |
| `js/ui.js` | `UI`: the top bar, the time line (the air plan), the lists, the crews, the bridge, the radio's log, the cards |
| `js/main.js` | `GAME`: the clock, the selection (one aircraft or several), keys and clicks; `window.__t` for the tests |

**The 3D side (stage 7, not in `index.html` yet)** — `models.html` is the showroom:
`lib/three.min.js` (three.js r187 with `WebGPURenderer`, TSL and add-ons as one global `THREE` — Pit Wall's build,
copied; never edited, outside `js/` so Prettier leaves it) `→ core → types → mesh → airframes → show`.

| File | What |
|---|---|
| `js/mesh.js` | `MESH`: the mesher — models written as formulas. Closed skins (`loft`, `spin`, `tube`, `ball`, `plate`, `box`, `wing`, `section`, `curve`) turned outside out by their volume, `both` for the two sides, parts with a pivot and an axis, normals by a crease angle, colours per vertex (given, or asked of the paint). **Pure** |
| `js/airframes.js` | `MODELS.fa18e()` → `{ parts: [{ name, parent, pivot, axis, groups: [{ mat, pos, nrm, col }] }], lo, hi, tris, poses }`. Model space: x forward, y up, z to starboard, the middle of its length at x = 0, the wheels on y = 0. `poses` (`parked`, `spread`, `launch`, `flight`): degrees by the kind of part (`wing` the folding panel, `flap`, `ail`, `slat`, `slat2`, `stab`, `rud`, `canopy`, `bar`, `hook`). **Pure** |
| `js/show.js` | the showroom: the model as a tree of groups, materials by kind (`paint`, `gloss`, `metal`, `rubber`, `dark`, `light`, `glass`), a piece of deck, the sky, the sun; `?m= &pose= &az= &el= &d= &y= &hour= &gl=webgl2 &off=tank,pilot`, `window.__show` |

The first eight are **pure** (no DOM, no clock, no `Math.random`, no `Date` — a test checks it) and run in Node:
`tests/support/pure.js` loads them into a bare `vm` context. `board`, `ui` and `main` only read the state and hand
orders to `SIM`.

**Cache-buster**: every `<script>` and `<link>` in `index.html` carries `?v=N`; bump them all together with every
change the user will look at. Current: `v=11`.

**Comments** go on a line of their own or at a line's end — never in the middle of a line before code. Do not rewrite
files with PowerShell's `Get-Content`/`Set-Content` (it breaks UTF-8): use Python or the edit tools.

## The rules as built (stages 1–5)
- **Axes**: x from the stern (0) to the bow (333 m), y across (port negative, starboard positive), heading 0 looks at
  the bow, a positive turn is toward starboard. 1 unit = 1 m. The board shows the bow to the right, starboard down,
  the hangar as a strip of bays under the deck.
- **The deck is a graph** drawn by hand (`js/deck.js`): lane nodes and **places** (kinds `spot` at the edge, `pack` on
  the landing area's centre line, `hold` behind a catapult, `cat`, `bow` on a catapult's track, `lift` on an
  elevator — `E1`…`E4`, `trap` where a landing ends).
- **Four catapults** (`DECK.cats[id] = { id, n, hold, x, y, h, len, ex, ey, waist }`): `C1`, `C2` on the bow, each
  with a hold behind it and bow places on its track; `C3`, `C4` on the waist, along the landing area's line, with
  no hold (an order to one that is taken waits where the aircraft stands). An aircraft on a waist catapult stands
  on the landing area and fouls it. The deflector behind each catapult is only drawn.
- **Moving**: an aircraft goes nose first (3 m/s — under its own power, or towed when nobody sits in it: the same
  speed on purpose, a slower one ahead is run into by every waiting order that begins behind it) along the ways and
  turns on the spot (20°/s) only at lane, pack and trap nodes. Tail first behind a tractor (1.5 m/s) only where it
  has to: backing straight out of where it stands until it has turned or gone ahead, and backing into a place with
  no room to turn (the edge, an elevator).
  Never along the lanes in the middle of a move — the search once took the slow tow as a way to wait for a gap, and
  aircraft crossed the deck backwards.
- **Nobody keeps aircraft under way apart** (the user's decision). A way is checked only when it is begun: against
  aircraft that stand (footprint + 0.5 m, every 2 m), and for its first `ROUTE.NEAR` = 12 s against where aircraft
  under way are *at that moment*. After that two ways may cross.
  - `S.warn` — collisions that will happen within `K.WARN` = 12 s if nobody is held (`[{ a, b, in }]`, twice a
    second): the board ties the two with a red line and counts down, the page shows an alarm.
  - **Hold** (`SIM.hold`, key H): an aircraft under way stops where it is, between nodes (`a.at` null, `a.off` the
    way it stands on), keeping its order as held; again — it goes on, or can be sent elsewhere. A waiting order can
    be held too.
  - **Collision**: the true shapes touch → both stop, their orders are dropped, both are **down** (major, 200 s of
    work in the hangar), −200 points, the page stops the clock. Counted once per pair (`S.touch`) until they part.
  - `SIM.check(S, id, to)` → `{ ok, safe, to, meet }` and `preview().meet`: what a careful handler looks at — would
    this way, over its whole length, run into one that is under way. The board draws such a way amber, "would meet
    N in 0:09". The tests' bot gives only safe orders, and so never has to hold anybody.
- **Tractors**: three (`K.TUGS`, `S.tugs`). A move needs one if any part of it is tail first or nobody sits in the
  aircraft (`move.tug`; `a.tug` while it has it). None free → the order waits (`why: 'tractor'`, "NO TRACTOR").
- **Pilots** (`a.pilot`): they man up five minutes (`K.MANUP`) before their launch's window — the radio says so —
  and a spare with the first launch. Until then an aircraft is towed and does not launch (`why: 'no pilot'`). One
  that has landed and does not fly again loses its pilot where it first stops.
- **Orders** (`SIM.order(S, id, place)`): one that cannot begin now **waits** and is tried again twice a second,
  oldest first (`order.why`: `blocked` | `occupied` | `held` | `tractor`); a way more than 1.25× + 15 s longer than
  over an empty deck is not taken. An order to a bow catapult that is taken goes to its hold first. An order to an
  aircraft still in the air is where it taxis once it is down (`a.after`).
  - **A plain order replaces what the aircraft is doing** (the user, 2026-12-27: "an order by click must overwrite
    the current one, not be added to a queue"): one under way stops, and after the 3 s every move begins with it
    turns to the new place from where it is (`turnTo`; `order()` → `turned`). Only when no way there can begin now
    does it go on to where it was going, with the order waiting for it there — the page says so. `reach` and
    `preview` answer for one under way as if it stood where it is (`halted`). Queueing is Shift+click only.
  - **No order is ever left over for the place an aircraft stands at or is going to** (`order` drops it, so do the
    arrival and `attempt`). One left over on a catapult once made the aircraft back off to the hold, or — with the
    hold taken — stand "READY" for ever: an aircraft with an order does not launch. The user met both.
  - **A place is kept for the order that waits for it** (`SIM.keptFor`: the oldest such order, or the aircraft in
    the air it was promised to): nobody else is offered it or can take it. A catapult is kept for nobody — they
    queue.
  - **Orders for after** (`SIM.order(S, id, place, { then: true })`, `a.queue`, at most `K.QUEUE` = 4): given one
    by one as the aircraft becomes idle. One to a catapult is given only once a listed or spare aircraft is fit
    and manned — "park there, then the catapult" is the whole turnaround in two clicks. A plain order, X or a
    collision clears the queue.
  - **Several aircraft at once** (the page only, `G.group`): Shift+click adds an aircraft; a click on a catapult
    queues them all for it, on the hangar sends all below, on another place gives it to the one clicked last and
    the nearest free places of its kind to the rest. Shift+click on a place is an order for after. H, P, X act on
    all that are chosen. They set off at once — nobody keeps them apart.
  - An aircraft that is told to leave its catapult and has to wait does not launch (the board says WAITS / BLOCKED /
    HELD there, not READY); X takes the order back and it goes. Held before it has rolled off, it is hooked up
    again. A hold keeps the order's last goal (the catapult, not the hold it was passing).
- **The hangar and the elevators**: `order(S, id, 'HANGAR')` strikes an aircraft below — it goes to the elevator it
  reaches soonest (`a.below`) and rides down by itself; or put it on an elevator and then send it below. An
  elevator takes 15 s between the decks and 10 s to roll an aircraft off or on below; while it is away its place is
  a hole nobody can be sent to. The hangar has ten bays. An aircraft below is ordered to an elevator, or straight to
  a place on deck (it comes up by the elevator nearest to that place, then taxis on). One aircraft an elevator.
- **Crews**: two fuel teams, two weapons teams, one repair team on deck, one in the hangar. They work by themselves
  on aircraft that are **parked at the edge, in the pack, behind or ahead of a catapult** — not on a catapult, an
  elevator or in the wires — and only on those listed for a launch or spare: nearest launch first; `SIM.prefer`
  (key P) puts one before the others. **A team walks** (`K.WALK` = 3 m/s) from where it stands — at first by the
  island, later where its last aircraft was — to its work; each aircraft that waits gets the nearest free team
  (`SIM.teamAt(S, team)` is where it is; the board draws three figures in the shirt's colour). Then 5 s to set
  up, fuel 0.12 a second up to 12, weapons in 80 s. So where an aircraft is parked matters: one put far from the
  teams is served later.
  **Nobody fuels or arms in the hangar** (it only mends): the deck's room is what the turnaround costs. The user
  first kept everything below and waited — so the page says it everywhere: the hangar's caption, "BRING UP" under
  an unfit aircraft below, its line in the launch list, the idle teams ("3 wait in the hangar"), the radio when the
  deck turns to a launch that stands below, the start card. **The user (2026-12-26): keep the rule as it is** (it
  is close to how real carriers work: weapons go on up on the flight deck, fuel mostly so) — and show it better
  later; the 3D deck should make it plain by itself (teams, hoses and weapon carts seen on deck and not below).
- **Down**: some aircraft come back with a fault. Minor: the deck's repair team mends it where it is parked (90 s).
  Major (and collision damage): only the hangar's team, below (150 / 200 s). A **spare** that is fit and put on a
  catapult flies in place of the listed aircraft that is least ready: one that is down (for the hangar before all),
  else one that still lacks fuel or weapons — and that one is the spare from then on. With every listed aircraft
  fit the spare stands on the catapult as "not on the air plan".
- **Launch**: on the catapult 20 s to hook up, then it goes by itself if it is listed for a launch whose window has
  opened, is fuelled, armed, manned and not down, and the track ahead is clear (aircraft parked on the bow foul
  it); 10 s
  before the catapult takes the next. `a.why` says what holds it.
- **Recovery**: 10 s before the ramp the landing area must be clear — of whoever stands on it and of whoever's way
  still leads over it — or the landing is waved off: 0.8 of fuel, round again in 100 s, and under 2.0 it diverts
  ashore. 8 % of landings miss the wires (seeded). From the decision until the landing has stopped no way may begin
  that enters the landing area. It stops at `T`, folds for 6 s, and has to be taxied clear before the next.
- **Score**: launched in the window +100, late +50, never −100; trapped +100; a wave-off for a foul deck −50; a
  diversion −250; a collision −200. The shift ends when nothing is left to do, at its limit, or by "End shift".
- **The air plan** (stage 4; `SCENARIO.day(seed, n)`, the page's default, `n` = 2…4 launches chosen on the start
  card or by `?events=`): launch 1 stands ready; the launch before the shift comes back after it; **every launch
  comes back after the launch that follows it**, is turned round and flies again two launches later (four of its
  six, with two that stood by); the last launch does not come back in the shift. A cycle is 750 s: window n opens
  at 1:00 + (n − 1) × 12:30, recovery n begins 6:30 after window n + 1 opens. 2 launches ≈ 26 min, 3 ≈ 39, 4 ≈ 52.
  - An aircraft: `plan` (the launches it is listed for), `event` (the one it is listed for now), `flew` (the one
    it last flew), `rec` (the recovery it comes back in, 0: the one before the shift, −1: none), `sorties[n]`
    (`fuel` and `gripe` it comes back with from launch n — dealt by the scenario, so a seed is a whole day).
    `SIM.flown(a)`: it has flown the launch it is listed for; once it is back aboard `event` is its next one.
    `SIM.away(S, a)`: in the air on a sortie it comes back from.
  - An event: `{ n, open, close, end, back, tanker, give, called, score: { onTime, late, missed } }`. Whoever has
    not flown it at `end` (2:30 after `close`) **has missed it** (−100 at once, `score.scrub`) and is listed for its
    next one; between `close` and `end` a launch is late. `S.recs[n]` is a recovery's tally.
  - **The stack**: 2:30 before `back` an event's aircraft are called (`airPlan`): the least fuel first, the tanker
    last, a minute apart. `SIM.delta(S)` (key D) makes the whole stack wait 2:00 for 0.4 of fuel each — refused if
    one of them has no fuel to wait with. (The handler's; the page's D is the holding pattern.)
  - **The holding pattern** (`SIM.marshal(S, on)`, `S.marshal`, key D / "Hold the stack"; the user, 2026-12-27:
    "they come, they are waved off, and I have one sitting at the edge with a hung weapon"): while it is on
    nobody in the stack comes nearer (`eta` moves with the clock) and each burns `K.HOLD` a `K.DELTA` on top of
    flying; one left with fuel only to come in (`BINGO` + 0.25) leaves the pattern by itself (`bingo`, said on
    the radio), one on emergency fuel never joins. Called in, they come as far apart as they were. The trouble
    list says "STACK HOLDING" with how long the lowest can hold, and offers it ("HOLD THE STACK?") when a landing
    is near and the landing area is foul.
  - **The tanker**: one aircraft of every launch (`ev.tanker`; it is one that does not fly again soon). While it
    is in the air it has 6.0 to give, 2.4 a visit: an aircraft that is out of fuel for another pass goes to it by
    itself instead of ashore, and lands last (3 min later); `SIM.tank(S, id)` (key T) sends one from the stack.
    The tanker of launch n serves the recovery that follows launch n. No tanker in the air (it was not launched) →
    ashore as before. A spare that stands in for the tanker is the tanker.
  - **The wind and the ship** (`S.wind { from, kt }`, `S.ship { h, base, fox, room, max, lock }`; null in the old
    shifts, where the wind is always right): `SIM.wod(S)` → kt down the deck (20 of the ship + the wind's part),
    kt across, `ok` (≥ 25 down, ≤ 8 across). **Nothing launches (`why: 'no wind over the deck'`) and no landing is
    taken (waved off, −50) without it.** `SIM.steer(S, into)` (key W) asks the bridge for the flying course or to
    come off it; the ship turns 2°/s (the day's own course is 80–150° off the wind: about a minute), not while one
    is landing or on the stroke. **Sea room** is how long one leg on the flying course can be (13–15 min, the
    day's own): it runs down on the flying course and is won back 8× as fast off it; at nought the bridge turns
    away by itself and may not come back before 300 s are won back. The plan is dense — something flies most of
    the time — so it had to be the length of a leg, not a sum for the day (a sum was tried: it ran out in the
    middle of every recovery). On a 2-launch day it is rarely felt; on 3–4 a rest has to be planned.
- **What goes wrong** (stage 5; `S.troubles = [{ kind, t, …, done }]`, looked at twice a second by `troubles(S)`;
  none in the old shifts and at `hard` 0, where a day is exactly stage 4's). Every one is said on the radio, drawn
  on the board and listed at the board's top left (`#trouble`) while it lasts:
  - `cat { cat, for }` — **a catapult down** (`S.catDown[id]` = until): whoever is ready on it waits (`why: 'the
    catapult is down'`) or is sent to another.
  - `lift { lift, for }` — **an elevator out of order** (`S.lift[id].down`): it stays up; nobody is lowered or
    brought up by it, and orders through it take another (`order.why: 'out of order'`).
  - `dud { event, nth }` — **will not start**: the nth aircraft made ready for that launch is `dead` and down
    (minor, 60 s, 'it will not start'). It blocks its catapult until a tractor has towed it to a parking place,
    where the deck's repair team mends it.
  - **A burst tyre** (a mark on a returning aircraft, `tyre`): it stops in the wires `dead`, cannot be moved for
    `K.TYRE` = 40 s, then only by a tractor; down, minor. The landing area is foul meanwhile: the stack's wait (D)
    is what saves the next landing.
  - **A weapon that did not release** (`hung`, a mark too; 1 → 0): not below, and nobody works on it until a
    weapons team has made it safe (`K.SAFE` = 45 s) — which it does only at an edge place (`spot`), not in the pack
    or by a catapult.
  - `fuel { ac }` — **emergency fuel**: one that is away comes in at once (150 s) with fuel for one pass
    (`emerg`, fuel 2.5).
  - `mob { for }` — **man overboard** (`S.mob` = until): no launch (`why: 'man overboard: no flying'`), and the
    whole stack is pushed past the search, at the cost of the fuel it burns.
  - `fire {}` — **a fire** starts at an aircraft that is being fuelled (`S.fire { ac, t0, left, spread }`, `burn`):
    it is down (major). The deck's repair team is the crash crew: 30 s of work puts it out; with nobody coming it
    burns out in 150 s. At `t0 + K.SPREAD` (40 s) whatever stands within `K.NEAR` = 16 m and is not already down
    is scorched (down, minor) — so the neighbours are moved away. No team fuels, arms or mends inside the ring
    (`SIM.nearFire`).
  - `alert { ac, n, for }` — **an alert launch** in the middle of the plan: an event of its own (`alert: true`,
    `back: null`, tab "A"), pilots at once, +100 each (`score.max` grows), missed 90 s after its window.
  - `helo { place, for }` — **supplies by helicopter** (`S.helo`, an aircraft of its own: `TYPES.mh60`, `helo`,
    not the player's to move): the deck is told 180 s before; it lands if its place (one on a bow catapult's
    track) is free, stays `for` s, waits up to 180 s for it, else goes back ashore (`score.lost`, −100).
  - **Weather** (`S.wx { night, sea, squalls: [{ from, to }] }`; `SIM.weather(S)` → `{ rain, night, sea, bolter,
    work }`): rain, night and a pitching deck make more landings miss the wires (8 % + 6 + 4 + 4 a sea state) and
    the deck's work slower (pumping, arming, repairs, walking, hooking up: −25 % rain, −20 % night). The bridge
    panel says both numbers; the time line shows the squalls.
  - `S.alarm` counts those that cannot wait (emergency fuel, man overboard, fire, alert): the page stops the clock
    for each, as for a collision.
  - **Dealing** (`SCENARIO.deal`): from a stream of its own, so the day is the same at every difficulty. `hard` 1:
    catapult, elevator, no start, tyre, hung weapon; 2: + emergency fuel, helicopter, man overboard; 3: + fire,
    alert. Each kind at most once a day, `hard + launches − 1` of them (one more at 2 and 3); squalls, night and the sea
    by chance that grows with `hard`. The start card picks it ("nothing / a little / a lot / everything"; the page
    opens with "a little"), `?hard=0…3`; `?night` makes any day a night shift, to look at.
- **The handler** (stage 6; `js/handler.js`, pure, with no memory of its own: it looks at the state and gives
  orders, twice a second). It was the tests' bot; now the game has it.
  - `HANDLER.play(S)` — what a careful handler does now: only orders that begin at once and whose way meets nothing
    under way (`SIM.check`), so it holds nobody and leaves no order waiting. What it knows is listed at the top of
    the file; what it learned from the balance runs: one that stands on a catapult and is not going (a spare nobody
    needs, an alert it missed) leaves it — and whoever waits behind a bow catapult makes way first; whoever stands
    behind a catapult or on its track with nothing to fly now makes room for one that waits; during a recovery a
    catapult is still used when the way to it never touches the landing area; one that comes up by an elevator and
    finds its usual places taken goes to any place where the crews work.
  - `HANDLER.hints(S)` → `[{ kind: 'order', id, to } | { kind: 'steer', into } | { kind: 'delta' }]`: the same
    thinking on `HANDLER.copy(S)` (a copy that shares nothing), so asking changes nothing — a test compares the
    state to the last number.
  - **The page**: **Q** shows what it would do now (a box at the board's bottom right, a dashed blue line from each
    aircraft to its place), **E** does it. **No "Watch"** (the user, 2026-12-27: "this is not a wallpaper
    after all" — it was built with a button, key A and `?watch`, and taken out the same day; do not bring it
    back). After a day the player gave orders in (`G.played`), the end card says what the handler made of
    the same day (`G.par`, played a few ms a frame behind the card; `__t.par()` plays it at once).
  - `ROUTE.search` keeps its last answer for an aircraft while nothing on deck has changed (the handler tries one
    place after another): a day is played about twice as fast.
- **The shift of stage 2** (`SCENARIO.cycle`, `?shift=cycle`; the page tests about the deck use it): launch 1 (six on deck, three of them in the pack behind an
  aircraft that is not flying, window 1:00–5:00); six come back from 6:30, a minute apart — three of them are
  listed for launch 2, one of those with a major fault, another aircraft with a minor one; launch 2 (window
  13:30–19:00) is those three and three that stand in the hangar unfuelled and unarmed, with a spare beside them.
  Limit 23 minutes; played clean it is over at about 16. `?shift=first` is stage 1's short shift (one launch, one
  recovery, nothing to service). A seed changes side numbers, fuel, faults and bolters.

## Testing
No local Node: everything runs in the Playwright Docker image.
- `powershell -ExecutionPolicy Bypass -File tools/test.ps1` — the suite; `… tools/test.ps1 tests/sim.spec.js` — one
  file. `tools/format.ps1` — Prettier (the suite fails on an unformatted file).
- `tools/fuzz.js [runs]` (run it with `node` inside the image; written for the catapult bugs the user met) — a
  careless player round the catapults (orders given twice, holds, cancels), then a calm one: nobody leaves a
  catapult by itself, no order to where an aircraft stands, and in the runs without a collision everybody launches
  in the end. It prints what it found; nothing printed but `crunched` and `never launched after a collision` is
  a clean run.
- `tests/sim.spec.js` — the rules without a page: geometry, the cork, no tows along the lanes, collisions (two ways
  that meet collide and are counted; held in time they do not; stopping half way), a fuzz of random orders, holds
  and strikes (every touch was counted as a collision, the state stays whole), launch, crews, faults and the spare,
  elevators and the hangar, the waist catapults, tractors, pilots, kept places, orders for after, teams that
  walk, recovery, determinism, and `tests/support/bot.js` — a careful handler that must play both shifts clean
  on several seeds (it uses the waist catapults while no landing is near, the spare when a listed aircraft will
  not make its window, asks the bridge for the wind, rests the ship when the sea room is short and tells the
  stack to wait for it; checked with `tools/play.js` on seeds 1–8: `first`, `cycle`, `day` and `day3` all clean,
  `day4` 86–100 % then; since stage 6 the handler is `js/handler.js` and `tools/balance.js` measures it). Stage 4's own tests: the
  generator, an aircraft that comes back and flies again, a missed launch, the tanker, the stack's wait, the
  wind and the sea room. Stage 5's: one test for every trouble, the weather, the dealing, and the bot on days of
  two launches at `hard` 1–3 (no touch, no diversion, no supplies lost, ≥ 70 % of the points; for the whole picture see
  `tools/balance.js` below). In `deck([...])` a place given as a
  string is an aircraft with its pilot in it; one given as an object has nobody in it unless it says so. A test deck is made with `open: true` so that the shift does not end by
  itself. `tests/page.spec.js` — the page; `tests/repo.spec.js` — the repository; `tests/models.spec.js` — the models (size as `TYPES` has it, whole skins, parts and poses).
- `tools/balance.js [days a cell] [first seed] [launches] [difficulties] [bad]` (run it with `node` inside the
  image; it shares the days out between the processors and loads the rules with `load({ fast: true })` — in
  Node's own context, several times faster than the bare one the tests use): the handler plays every length of
  day at every difficulty and the table gives the share of the points it made — mean, median, the worst tenth,
  the worst day — what it lost them on, and the seeds of the days under `bad` (0.7), to replay with
  `tools/play.js`. 1200 days take about five minutes.
  **The table on 2026-12-27** (100 days a cell; mean / worst tenth / worst day, % of the day's points):

  | launches | nothing | a little | a lot | everything |
  |---|---|---|---|---|
  | 2 | 100 / 100 / 90 | 98 / 96 / 85 | 96 / 88 / 52 | 91 / 81 / 48 |
  | 3 | 100 / 100 / 74 | 98 / 94 / 88 | 96 / 90 / 64 | 91 / 79 / 61 |
  | 4 | 97 / 94 / 78 | 94 / 88 / 49 | 91 / 80 / 41 | 86 / 72 / 37 |

  Before the handler's mistakes were mended the same table had whole days lost (down to −46 %); what is left in
  the worst days is mostly a launch missed behind a trouble at a bad moment. Run it again after any change to the
  handler or to the rules, and look at the days it names.
- Pictures to look at: `tools/test.ps1 -c tools/preview.config.js` → `review/*.png` (the handler plays in the page; a
  collision in three pictures; `30`–`38`: one of every trouble, at night; `41`–`42`: a hint, the end card; `50`–`54`: the F/A-18E in the showroom). `tools/play.js [seed] [day|day3|day4|cycle|first] [v|q|-] [0…3]` (the last: how much goes wrong) prints a shift played by the bot, its score and
  every event's (run it
  with `node` inside the image).
- **The PC is shared**: the Earth Fleet Task Force and Flight Level sessions run their own Docker tests (the user,
  2026-12-26: coordinate with them). Look at `docker ps` before a run and wait while another Playwright container is
  up; one run at a time; hold runs when one of them announces a frame-time measurement.
- Preview: `deck-ops` in `../.claude/launch.json` (`tools/serve.py`, port 8789). `?seed=N` picks the shift,
  `?shift=first` the short one, `?events=2…4` the day's length, `?hard=0…3` how much goes wrong, `?noloop` leaves the clock to the tests (`window.__t`: `G`, `step(sec)`,
  `render()`, `at(x, y)` / `at('HANGAR')`, `ac(id)`).

## Next: the F/A-18E in Blender (the user, 2026-12-27) — the task of the next session
The user wants to try **the same model made in Blender**, to compare with the one written as formulas, and goes on
with it on another PC (the one with the discrete graphics card), in a new session that knows only this repository.

**What that PC needs** (ask the user for whatever is missing; do not install anything unasked):
- This repository checked out, and Python 3 for the preview server: `python tools/serve.py 8789`, then
  `http://localhost:8789/models.html` (on the first PC it is the `deck-ops` entry of `../.claude/launch.json`,
  which is not in the repository).
- **Blender** (4.x) and **an MCP connection to it** that lets the session run Python (`bpy`) in the open Blender
  and get pictures of the viewport back. Without the connection Blender can still be driven headless
  (`blender --background --python script.py`), which is slower to look at.
- Docker with the image `mcr.microsoft.com/playwright:v1.63.0-noble` for the tests and Prettier — or the tests are
  run later on the first PC; say which in the report.

**What to make**
- The F/A-18E Super Hornet, 1 unit = 1 m, **the same frame as the formula model**: the nose toward +x of the model
  (in Blender: decide the axes once and write them here; glTF's export turns Blender's Z-up into Y-up), the middle
  of its length at x = 0, the wheels on the ground plane, 18.3 m long, 13.6 m span, 4.9 m high, 9.3 m folded
  (`TYPES.fa18e`). Detailed, as the user asked: true proportions from references, bevels, panel lines, a cockpit.
- **The same parts by the same names, each turning about its own origin** — the game and the showroom address them
  by name: `wingL/R` (the folding outer panel; `slat2L/R` and `ailL/R` are its children), `flapL/R`, `slatL/R`,
  `stabL/R`, `rudL/R`, `canopy`, `noseGear` (child `bar`, the launch bar), `gearL/R`, `hook`, `pilot`, `tank`;
  everything fixed in one object. What each does, and how far it turns in every pose (`parked`, `spread`,
  `launch`, `flight`), is in `js/airframes.js` (`poses`) — keep the axes so that the same angles work, or write the
  new angles into the poses.
- Materials: PBR, textures where they earn their place (panel lines, wear, markings of **our own** squadron — no
  real unit's insignia), the canopy as glass. A sensible budget for a game with twenty aircraft on screen: about
  40–80 thousand triangles, textures up to 2048².
- **Files** (the user: assets need not be packed into scripts): the Blender source in `assets/src/fa18e.blend`, the
  export in `assets/models/fa18e.glb` (glTF binary, +Y up, with the parts as named nodes). If the `.blend` grows
  past some tens of MB, ask the user before committing it.

**How it joins what exists**
- `lib/three.min.js` has no glTF loader: add `GLTFLoader` to the build (`../pit-wall/tools/three-entry.js` and
  `build_three.ps1` are how the bundle is made — copy them into `tools/` here and add the loader), or load it as a
  module beside the bundle; write down which.
- The showroom (`js/show.js`) gets a second entry, "F/A-18E (Blender)", beside the formula one, so the user can
  look at both: the same poses, the same lights. Poses are applied by node name.
- Keep `js/mesh.js` and `js/airframes.js` until the user has chosen; the mesher stays useful for the deck and for
  simple things whichever way the aircraft go.
- Then pictures of both models from the same views (`tools/preview.spec.js`, `50`–`54` and new ones), a short
  report in Russian, and **stop**: the user compares and decides how the other models are made.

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
1. ~~**Grey-box of the loop — the gate**~~ — done 2026-12-26: the board, aircraft as outlines, places and ways, two
   catapults and the landing area, one launch and one recovery, active pause. The user played it: wants more depth
   (rearming, repair, hangars, elevators) and collisions.
2. ~~**Depth and collisions**~~ — done 2026-12-26, re-cut to what the user asked for: four elevators and the
   hangar, fuel and weapons teams, faults and repairs on deck and below, a spare, two launches in a shift; no
   automatic separation — warnings, hold / go, collisions. The user played it: "plays nicely, needs more work".
3. **The whole deck and its people** — built 2026-12-26: four catapults with their deflectors, the waist ones in
   the landing area, tractors as a resource, orders for after and for several aircraft, a place kept for the
   order that waits, the teams as figures by shirt colour that walk to their work, pilots who man up before
   their window. The user played it (2026-12-27) and asked that a plain order replace the current
   one. What the user meant by stage 2 "needs more work"
   (2026-12-26): the look, the interface and how plainly the game explains itself — "we will fix it as we go, it
   is not the final product": no extra stage for it, stages 7–8 are where it is answered, but keep every new
   rule readable on the board as it is added. Left out on purpose: the deflector as a rule (jet blast behind a
   catapult) — it belongs with "What goes wrong".
4. **The air plan and the sky** — built 2026-12-27: the generator of a day (2–4 launches that come back and fly
   again), the time line as the air plan, the stack by fuel state, the tanker, the stack's wait, wind over the
   deck and the ship's course with its sea room, every event's own score. Pushed 2026-12-27; the user asked for the next stage without a word on this one.
   Not done: the wind does not change during a day, and the landing order cannot be set by hand.
5. **What goes wrong** — built 2026-12-27: the ten of `CONCEPT.md` §5 (a catapult down, an elevator out, will
   not start, a burst tyre, a hung weapon, emergency fuel, man overboard, a fire, an alert launch, supplies by
   helicopter), dealt in by a difficulty number 0…3 chosen on the start card; rain, night and the sea as rules
   (more bolters, slower work). Pushed 2026-12-27 (`acfabd5`), again with no word from the user on it. Not done: the wind still does not change during
   a day; jet blast behind a catapult (dropped: it could not be shown on this board — it belongs to the 3D deck).
6. **The handler that plays by itself** — built 2026-12-27: the tests' bot moved into the game (`js/handler.js`),
   hints (Q / E), the handler's score of the same day on the end card, `tools/balance.js`. The balance
   runs found the handler's own mistakes first (days lost whole to a deadlock at a catapult); those are mended.
   **Waits for the user to play it.** The curve as measured is in "Testing". Tuned from it: difficulty 2 deals one
   more trouble than it did (it played like 1). Not done: the handler does not hold or queue (it never needs to),
   plans no further ahead than the launch the deck works for, and a hint does not say why.
7. **The deck in 3D, realistic** (see above). The user (2026-12-27): "go slowly, split it into small parts,
   begin with the models, work on them so that they are detailed" — so it is cut into parts, **each with something
   to look at, a report and a stop**:
   - 7.1 **The F/A-18E** — the showroom (`models.html`), the mesher, the airframe with what moves on it. Built
     and pushed 2026-12-27 (21 000 triangles, plain paint). The user looked at the pictures and asked for **the
     same model made in Blender**, to compare: "Next: the F/A-18E in Blender" above — that comes before 7.2.
   - 7.2 Its surface: panel lines, markings of our own squadrons, wear; the pilot and the cockpit.
   - 7.3 The other models: the MH-60S, a tractor, the deck's people by shirt colour, weapons and carts.
   - 7.4 The ship: the deck at 1 unit = 1 m with its markings, the island, catapults, deflectors, wires,
     elevators, the hangar; the sea and the sky.
   - 7.5 The game drawn in 3D from the same state: aircraft where `SIM` has them, the free camera, picking
     and orders in the 3D view, the board kept as the second view.
   - 7.6 What moves: the launch and the landing animated, folding wings, crews and tractors at work, elevators.
   - 7.7 Night and weather: the lights (a measurement on the UHD 770 chooses the way), rain, the wet deck.
   **Assets may be files** (the user: this is not a wallpaper and will not be run without a web server): models,
   textures, sounds need not be packed into scripts — `assets/` when there are any.
8. **The interface** — cards, state icons over aircraft, alerts, the radio's subtitles, shortcuts, speeds, settings;
   a tablet's layout. Where an aircraft can be served and where not must be seen at a glance (the user's ask).
9. **The campaign** — the deployment's shifts, the debrief and the score, experience and delegation, saves.
10. **Lessons** — the five lessons, hints from the handler. **With pictures** (the user, 2026-12-27: "now it
    is simply a great deal of text"): the start card's wall of text goes; each rule is shown — a picture or a
    short animation of the board with the thing pointed at — and tried by the player, one at a time.
11. **Sound** — the deck, the catapult, the wire, the radio; music.
12. **More to play** — helicopters as aircraft of the player's own, surge days, more types in the air wing,
    a second ship with another puzzle (a smaller deck with vertical landings).
    **The transit** (the user's idea, 2026-12-27): after a long operation (several shifts) the ship leaves for
    another station and the whole air wing comes aboard — every aircraft lands and has to be put somewhere: a
    puzzle of packing the deck and the hangar tight (no launches; who goes below, who is chained down where,
    what must stay reachable). True to life: a carrier in transit carries its whole wing, the hangar holds less
    than half of it, and the deck is packed. It fits the campaign as the last shift of an operation.
13. **Modes** — Surge, the daily plan, a sandbox, statistics.
14. **The finish** — performance on both PCs, the app (PWA), a telephone, the README and a trailer; then, if wanted,
    a desktop build for a store.
