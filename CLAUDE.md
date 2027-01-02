# Deck Ops — a browser game (not a wallpaper)

The player runs the flight deck of an aircraft carrier: spots aircraft, launches the air plan's events and keeps the
landing area clear for the recoveries. A management puzzle about space and time, with active pause. Design:
`CONCEPT.md` (the whole concept and the questions still open; this file is what is true now + the plan).
Reply to the user in Russian; code, docs and commits stay English. Remote: `github.com/wladbelsky/Deck-Ops` (personal
git identity, set locally). **Commit and push only when the user asks.**

**Status (2026-12-28): 7.7 is under way on the first PC (the second is off): the frame measured, the night's
lights built and pushed, rain and the wet deck built, then the whole of stage 8 (the menu, the panels, the signs, the words) — read the plan; then 9.1, the missions, pushed, and 9.2, the other types, pushed, 9.3, the deployment, pushed; 9.4, the crews, pushed; 9.5.2, the port, pushed; 9.5.3, colors, pushed; 9.5.4, permadeath, pushed; 9.6, the words, pushed (the user will test the crews' initiatives more later: they may want another balance); then the touch interface: T1–T3, gestures, a tablet, a telephone, pushed (the user has tested them on the telephone); T4, the menu, built; the escorts are in the game (7.8), pushed; the port (7.9) stands behind the menu's pages, pushed; then 9.7: its plan first; the escorts' models (7.8) were built on the second PC and pushed 2026-12-28; the port (7.9) is built there as a model the same day and pushed, with the suite and Prettier not run there on it (not behind the port's page yet): it waits for the user; the wing of the 1960s is made there too (plan 12: the F-4B, the A-6A, the EA-6A and the A-4E pushed; the E-1B pushed; the SH-3A built and pushed 2026-12-29; then the KA-3B, built and pushed the same day, in the showroom only; then the ship of that time: her deck written as numbers, shown to the user as a plan and agreed on with a wider middle elevator, and her model built 2026-12-29 with horns for the bridles, guns and a crane that turn, and her hangar's furniture, in the showroom only; pushed the same day when the user said so; then the aircraft made before drawings were laid over them — the F/A-18E, F and G, the F-35C, the E-2D, the F-4B, the MH-60S — compared with drawings and corrected there, 2026-12-29, and pushed the same day to the branch `models-to-drawings`, not to main (the first PC asked for it and the user agreed: the game draws five of them, and its numbers have to move first), with the suite and Prettier not run there: what the game's side has to move for them is the first PC's, done on that branch, and the user lets both go to main together). Before that (2026-12-27): stages 0–6 are built and pushed (the user: "what I play now is already rather
interesting"). Stage 7 — the deck in 3D — is begun, in small parts with a stop after each (see the plan). Part 7.1,
the F/A-18E written as formulas and shown in the showroom, is built and pushed with the holding pattern (key D).
**The user chose Blender for the models (2026-12-27) and then said to finish the F/A-18E and go on. Both are done
on the second PC: the F/A-18E is finished, and 7.3 is built — the MH-60S, a tractor, the deck's people, the
weapons on their carts. The user looked and asked for changes, all made the same day: better faces, the
helicopter's door behind its main leg and blades that fold, the F/A-18F and the EA-18G beside the E, the words on
a model and what hangs under an aircraft made for the game to change, wheels' bolts as a picture. Then, the
same day again: a lower canopy on the two-seaters that runs into the spine, other aircraft of the air wing (the
E-2D and the F-35C are built), the same lightening of small details on every aircraft, and the livery kept
apart from the rest of the skin so that skins can be added. And after photographs of the real F-35: a
windscreen on the F/A-18s that rises out of the nose as a long wedge, a rounded spine on the F-35C's back, and
its canopy ending in a shallow point. The user then said to commit and push it (done 2026-12-27, as it stood:
the suite and Prettier had not been run there — the session on the first PC was asked to run them; read "The
models made in Blender" below) and to go on to 7.4, the ship.** **7.4, the ship, is built on the second PC the same day (read "The ship" below). The user looked at the
first cut ("otherwise it looks good") and asked for three things, all made: plating, streaks and rust on her
sides and the island; rails, ladders and nets (as see-through pictures); the sea taken from `../fishy`, with
foam and a wake (`js/sea.js`). The user looked again ("otherwise good"): from far off the elevators
flickered and the foam "looks so-so" — both mended the same day (read "The ship"). The user then said to commit and push
it (done 2026-12-27, again with the suite and Prettier not run here) and to go on to 7.5.** The first PC's session ran the suite on that push: 83 passed, the
preview's pictures too; Prettier moved one line of `tests/models.spec.js` (made here as well) and it found the
letters on every model nearly black under the baked shadows (mended, the models rebuilt). What was not run
since: the suite and Prettier on the ship's work and on `js/sea.js` (the ten tests of `tests/models.spec.js`
passed in the browser's console, through `review/standin.js` — a stand-in for Node and `test`, not in git;
`tests/repo.spec.js` was not run and may want `js/sea.js` named somewhere). **7.5 is built the same day, in two parts (read "The game in 3D" below): the game's state drawn in 3D (key V),
with a loading screen the user asked for; the user looked ("otherwise fine"), named four faults — the tow
bar, ragged movement at 1×, where the tractors stand, the ship not turning — which are mended, and said to
go on: picking and orders in the 3D view. Pushed 2026-12-27 (`f905a2f`) when the user said so; the first PC's
session ran it: 86 passed, the 3D page test steady on WebGL 2 (12–26 s), Prettier moved four chains (made
here by hand). 7.6 — what moves — is built the same day (read "What moves" in "The game in 3D"): it waits
for the user. The user looked and named four things, made the same day: tractors still drove crookedly and
came after their aircraft had set off (now the aircraft waits for its tractor — a rule — and `js/tow.js` says
how one drives), the label of an aircraft gone below stayed, how one is brought up from the hangar was not
plain ("an x-ray by the hangar's button, the deck cut away": built, key G), a few decorations in the hangar.
Pushed 2026-12-28 when the user said so, with the next stage put off ("without the next stage for now"); none
of 7.6 had been run in Docker then. The first PC's session ran it on 2026-12-28: 88 of 89 passed (one test's
own minute was 0.8 s short with the wait for the tractor), Prettier moved one line, the pictures all made; its
findings are mended and pushed the same day.** The user plays
from a checkout: nothing
reaches them without a push, and a push only when asked.**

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
  gray-box and is not the game's look.
- **Depth** (after playing stage 1): rearming, repair, hangars, elevators "and so on" — stage 2 was re-cut to that.
- **Collisions must be possible**: "then it is not just queue every order and walk away, one has to watch
  everything". So nobody keeps aircraft under way apart; the player holds them. Do not bring automatic separation
  back.
- **Fuel and weapons on deck only, the hangar only mends** — kept after the user asked how it is in reality.
  To be shown better (stages 7–8): see "Crews" below.
- **Models are made in Blender** (the user, 2026-12-27, after comparing the two F/A-18Es): as scripts that drive
  it, `tools/blender/`, with the files in `assets/`. The mesher (`js/mesh.js`) stays for the deck and for simple
  things; the formula F/A-18E (`js/airframes.js`) is kept only until the game draws the Blender one.
- Not yet answered, built on the proposal: the five rules of `CONCEPT.md` §2, shifts of 10–20 minutes, combat only as
  pressure from outside.

## Stack & layout
Plain JavaScript, classic scripts sharing the global scope — no modules, no build step, `'use strict'` in every file.
The board is a 2D canvas; the deck in 3D (stage 7.5, key V) is three.js, made only when it is asked for.

Script order (checked by `tests/repo.spec.js`):
`core → geom → types → types-60 → deck → ship-now → ship-60 → route → sim → mission → operation → surge → sandbox → scenario → school → campaign → home → handler → save → stats → daily → speed → icons → signs → raid → board → touch → map → ui → glb → herd → sea → tow → lamps → rain → crests → camo → special → paint → fleet → harbor → north → catcrew → loss → deck3d → sounds → sound → voices → voice → music → app → lessons → voyage → menu → coach → firsts → main`
(`lib/three.min.js` before them all; `glb`, `sea`, `lamps`, `rain` and `deck3d` are in the table of the 3D side below)

| File | What |
|---|---|
| `js/core.js` | `DEG`, `clamp`, `lerp`, `wrap`, `chance(o)` (the seeded stream, kept as `o.rs`), `clockText` |
| `js/geom.js` | `GEOM`: rotated boxes, convex overlap, point in polygon |
| `js/types.js` | `TYPES`: sizes, speeds, the room an aircraft takes (`foot`), its outline to draw |
| `js/types-60.js` | the seven types of the 1960s, read off their models; their outlines on the plan follow the models from above, trailing edges and all (the user, 2026-12-29: drawn with straight ones a KA-3B looked larger than it is, a folded E-1B a square). **Pure** |
| `js/deck.js` | `DECK`: the deck of the ship in use — its edge, the landing area, the graph of nodes and ways, the places, the catapults, the elevators — and the list of ships; read "The ships" below |
| `js/ship-now.js`, `js/ship-60.js` | a ship each: its deck, hangar, tractors' home, the handler's places, how a day may begin. **Pure** |
| `js/route.js` | `ROUTE`: ways over the graph, checked when begun; `meet` — where a way would run into one under way |
| `js/sim.js` | `SIM`: the rules — `create`, `tick`, `order`, `cancel`, `hold`, `prefer`, `reach`, `preview`, `check`, `teamAt`, `tugsFree`, `keptFor`, `flown`, `away`, `wod`, `steer`, `delta`, `tank`, `tanker`, `weather`, `nearFire`, the score |
| `js/mission.js` | `MISSION`: what the aircraft are sent for, how it goes, the attack on the ship, where things are on the map. **Pure**; read "Missions" below |
| `js/operation.js` | `OPERATION`: the deployment's operations, their texts and special tasks. **Pure** |
| `js/campaign.js` | `CAMPAIGN`: the deployment, shift after shift. **Pure**; read "The deployment" below |
| `js/special.js` | `SPECIAL`: the special liveries, and their small pictures for the menu |
| `js/camo.js` | `CAMO`: the camouflage patterns: `mask` for a model's picture, `url` for the menu |
| `js/home.js` | `HOME`: the player's own ship between deployments. **Pure** |
| `js/voyage.js` | `VOYAGE`: the deployment's pages in the menu |
| `js/scenario.js` | `SCENARIO.tasks(sc)` turns a dealt day into missions (the page does it for `day`; `?missions=0` does not); `SCENARIO.day(seed, n, hard)`: the air plan of a day with 2–4 launches (the page's default), `hard` 0…3 is how much goes wrong; `deal(sc, lists, before, hard)` deals it; `cycle(seed)`: the shift of stage 2; `first(seed)`: the short one of stage 1 |
| `js/school.js` | `SCHOOL`: the lessons one plays, their decks and steps. **Pure**; read "The lessons" below |
| `js/coach.js` | `COACH`: a lesson on the page |
| `js/firsts.js` | `FIRSTS`: a line the first time something happens; read "The lessons" |
| `js/handler.js` | `HANDLER`: the handler that plays by itself — `play(S)` gives its orders, `hints(S)` says them without giving them, `copy(S)` |
| `js/save.js` | `SAVE`: `pack(S)` → text, `unpack(text)` → the same state with what is shared shared again (**pure**); `keep(S, about)`, `kept()`, `drop()` — the one shift kept in `localStorage`, dropped when `RULES` differs: **raise it when a state of older rules would not play on**. `PREFS.now`, `PREFS.set(k, v)`: the player's settings |
| `js/stats.js` | `STATS`: the numbers of all the shifts, their records and the menu's page of them. **Pure**; read "Statistics" below |
| `js/surge.js` | `SURGE`: a shift with no end: its next launches, incidents, replacements, and when it is over. **Pure**; read "Surge" below |
| `js/sandbox.js` | `SANDBOX`: a shift with no plan, points or end, and its buttons. **Pure**; read "The sandbox" below |
| `js/daily.js` | `DAILY`: the shift of the day, out of the date, and what was made of it. **Pure**; read "The daily shift" below |
| `js/speed.js` | `SPEED`: the speed test of Settings: ten fixed scenes, what a frame of each takes, the page and the text of it. The numbers are pure; read "The speed test" below |
| `js/icons.js` | `ICON(name, cls)` → svg: the small signs of the interface, 20 × 20 about the middle, in the color of the words |
| `js/signs.js` | `SIGNS`: what an aircraft shows over itself on deck, and where it is served. **Pure** |
| `js/board.js` | `BOARD`: the deck from above and the hangar under it on a 2D canvas, and what is under the pointer |
| `js/touch.js` | `TOUCH`: what fingers do, told as gestures (`watch(el, { tap, hold, drag, pinch })`), and what a `title` says to a finger that stays (`tips`). The mouse is not heard here; read "Fingers" below |
| `js/sounds.js`, `js/sound.js` | the list of the recordings (written by `tools/sound/build.py`) and `SOUND`: what is heard on deck; read "The sound" below |
| `js/voices.js`, `js/voice.js` | the list of what is spoken (written by `tools/sound/voices.py`) and `VOICE`: who says what when; `VOICE.of(S, line)` is **pure**; read "The voices" below |
| `js/music.js` | `MUSIC`: the music (`assets/music/`); `wish(S)` is **pure**; read "The music" below |
| `js/app.js`, `sw.js`, `manifest.webmanifest` | `APP`: the game installed from the browser and played without a network; read "The app" below |
| `js/map.js` | `MAP.show(S, on, sel)`: the tactical map (key M), SVG, north up |
| `js/ui.js` | `UI`: the top bar, the time line (the air plan), the lists, the crews, the bridge, the radio's log, the cards |
| `js/main.js` | `GAME`: the clock, the selection (one aircraft or several), keys and clicks; which view is shown (`G.three`, key V, the button `#view`, `?view=3d`, `?gl=webgl2`) and the loading screen while the 3D deck is made (`#loading`); a click is the same in both views (`act` on what `BOARD.pick` or `DECK3D.pick` says), the hangar's button in 3D (`#below`); `G.part` — how much of the rules' next step has gone by; `window.__t` for the tests (`__t.view(on)` → a promise, `__t.at3(x, y)` — a point of the deck on the page in 3D) |

**The 3D side (stage 7)** — the game loads `glb`, `sea`, `lamps`, `rain` and `deck3d`; `models.html` is the showroom:
`lib/three.min.js` (three.js r187 with `WebGPURenderer`, TSL and add-ons as one global `THREE` — built by
`tools/build_three.ps1` from `tools/three-entry.js`; never edited, outside `js/` so Prettier leaves it) `→ core → types → mesh → airframes → glb → sea → show`.

| File | What |
|---|---|
| `js/mesh.js` | `MESH`: the mesher — models written as formulas. Closed skins (`loft`, `spin`, `tube`, `ball`, `plate`, `box`, `wing`, `section`, `curve`) turned outside out by their volume, `both` for the two sides, parts with a pivot and an axis, normals by a crease angle, colors per vertex (given, or asked of the paint). **Pure** |
| `js/airframes.js` | `MODELS.fa18e()` → `{ parts: [{ name, parent, pivot, axis, groups: [{ mat, pos, nrm, col }] }], lo, hi, tris, poses }`. Model space: x forward, y up, z to starboard, the middle of its length at x = 0, the wheels on y = 0. `poses` (`parked`, `spread`, `launch`, `flight`): degrees by the kind of part (`wing` the folding panel, `flap`, `ail`, `slat`, `slat2`, `stab`, `rud`, `canopy`, `bar`, `hook`). **Pure** |
| `js/herd.js` | `HERD`: aircraft, people, tugs and stores, all of a kind drawn at once; read "Faster" below |
| `js/glb.js` | `GLB.load(url)` → `{ root, nodes, extras, materials, scene, tris, lo, hi }`: our own small reader of a `.glb` (the bundle has no glTF loader and the second PC has no Node to rebuild it — the user may still prefer three.js's own). It reads what Blender's exporter writes for us and no more: one buffer, meshes, named nodes, metallic-roughness materials with their pictures, `extras`. `GLB.write(g, word, text)` writes a word a model shows anew (`number`, `squadron`, `ship`; `GLB.number(g, n)` is the side number), `GLB.hang(g, point, armory, store)` hangs a store out of the weapons' file on a hard point (rolled by the point's `roll` and leaned by its `pitch`, degrees: an aircraft that stands nose high) and `GLB.arm(g, armory, set)` a whole set, `GLB.tint(g, name, hex)` sets the color of a material by its name (a shirt), `GLB.skin(g, url)` puts another livery on the material `paint` (a promise; nothing given — the file's own again), `GLB.copy(g, { own, mats })` is another of the same model for a scene that shows many — it shares the geometry and the materials but for the parts named in `own` (`names`: `GLB.write` moves their uv) and the materials named in `mats` (a shirt, a skin), and has nodes and `extras` of its own; a material worn by a picture may have no livery under it and uv of its own for the wear (`TEXCOORD_1` → `uv1`, `occlusionTexture.texCoord`): the deck's paint |
| `js/sea.js` | `SEA`: the sea, for the showroom now and the game later — fishy's sea (`../fishy/js/water.js`, `wake.js`) taken as the basis (the user, 2026-12-27). `SEA.ship({ outline, stern, stem, speed })` first (the ship that steams through it: her waterline as [x, half breadth] points), then `SEA.mesh({ sky: { top, mid }, sun, light })` → a flat mesh, level at its own y = 0; `SEA.step(dt)` runs its clock and moves the sea past the ship; `SEA.turn(head, pivot, anew)` turns the scene in the sea's frame — the ship on another heading — about a point of her middle line; `SEA.height(x, z)` the same sea asked from JS (its three longest waves); `SEA.sky`, `SEA.light`, `SEA.dusk(k)` (how much light is on the water: its own colors and its foam, 0.2 at night), `SEA.amp` (the sea's state). One seeded table of a dozen waves for JS and TSL (`WAVES`), each fading as a pixel outgrows it; the water's color modeled by the waves' slope against a lowered sun, the sky mirrored by Fresnel, the sun's path, haze to the horizon; foam where crests pile up (`FOAM`), torn by a lace, older foam trailing — and **from afar** (the user found it a static of dashes there) only the waves a pixel can show say where it breaks, a whitecap is the whole heart of its patch and old foam a veil (`LOOK.heart`, `unseen`, `veil`). **The ship's water is analytic in her frame** (`WAKE`), and astern it is written about her track, which bends when she turns (`trail`: where her stern has been; `track` → `off`, 24 offsets 50 m apart, and `live`, how far astern it runs before it comes back alongside): the wash along her waterline, the bow wave's ridge, the churned band astern that thins into lace and a slick, her foam graded by its thickness over water milky with air (`wk.air`, `COL.milk`, `LOOK.film`, `milk` — it was one flat white), the Kelvin waves from stem and stern. Her shadow lies on it (a lighting model that gives out the shadow alone; the color is made in `outputNode` — a uniform met only inside the lighting model is written once in r187, and the sea stood still). Noise is three seeded 256² tiles (`chance`), no files |
| `js/show.js` | the showroom: the model as a tree of groups, materials by kind (`paint`, `gloss`, `metal`, `rubber`, `dark`, `light`, `glass`), a piece of deck, the sky, the sun; `MODELS` (formulas) and `FILES` (made in Blender: `fa18e_b`, `fa18f`, `ea18g`, `f35c`, `e2d`, `f4b`, `a6a`, `ea6a`, `a4e`, `e1b`, `sh3a`, `ka3b`, `ordnance60`, `mh60s`, `tractor`, `crew`, `ordnance`, the ships `ship` and `ship60`, the escorts, `port`) side by side — a file says of itself what the menu offers (poses, what can be taken off, colors, sets of stores, words to type anew); the skins it offers are listed in `FILES` (`skins: { cag: 'assets/skins/…' }`); `?m= &pose= &az= &el= &d= &y= &hour= &gl=webgl2 &off=pilot &tint=red &load=strike &skin=cag &no=315 &squadron= &ship= &x= &z= &alone`, `window.__show` (`show(name)`, `tint(group, name)`, `arm(set)`, `skin(name)`, `write(word, text)`, `S.shown`); the ship (`FILES.ship`) stands in the sea (`ocean()`: `SEA` with her waterline out of her file at 20 kt, stepped by the page's loop — not under `&noloop`) where the others stand on a piece of deck — her file's `sea` says how far below the deck — with the camera's limits, the sky and the sun's shadows sized to her (`fit`, `S.lim`); `__show.cam(az, el, d, y, x, z)` looks at any point |
| `js/tow.js` | `TOW`: how a tractor drives. **Pure.** `track(mv)` — along a move, the angles of the bar and of the tractor to the aircraft; `pose(track, tau, x, y, h)` → `{ x, y, h, bar }`; `drive(from, to, { walls, on, ahead })` → `{ len, legs, at(f) }` — a way of its own, on curves it can drive, round what stands on deck, the last of it astern |
| `js/lamps.js` | `LAMPS`: the lights of a night shift. `LAMPS.lighting()` — three.js's clustered lighting, put on the renderer when it draws with WebGPU; `make(scene, clustered)`, `night(on)`; every frame `begin(eye)`, then whatever carries a lamp asks: `point(x, y, z, hex, power, reach)`, `beam(…)`, `dot(…)` (only the glow that is seen), then `end()`; `count` for the tests |
| `js/rain.js` | `RAIN`: a squall. `RAIN.at(wx, t)` → `{ fall, wet, gloom }`, 0 … 1 each — **pure**, a function of the time alone; `soak(mats, noise, outside)` makes materials that get wet (with `noise`: water stands on them), `make(scene)` the drops and the fog, `show(W, veil, light, time)` every frame |
| `js/catcrew.js` | `CATCREW`: the people at a catapult and their signals: `plan(S, id, t, bar)` → `[{ who, x, z, h, act }]` or null (**pure**), `draw(S, now, dt, T)`, `clear()`, `wands(dot)`, `few(n)`, `seen(id)` for the tests |
| `js/loss.js` | `LOSS`: a ship that is lost for good goes down: how it lies at any second (**pure**), its fires and the film |
| `js/raid.js` | `RAID`: the attack on the ship in 3D. `RAID.guns()` → [[x, y, z]] in the deck's frame, out of the ship's file (`three.guns`, `boxes`); the escorts have their own (`FLEET.company`); `make(scene, missile)`, `draw(S, now, dt, T)`, `clear()`, `count()` for the tests |
| `js/deck3d.js` | `DECK3D`: the game drawn in 3D, and what is under the pointer there — read "The game in 3D" below. `start(canvas, { webgl, still, progress, tags })` → a promise (once), `draw(S, V)`, `pick(S, px, py)` → `{ ac }` \| `{ place }` \| null, `dragged()`, `screen(x, y, z)`, `where(S, a)` → `{ x, y, z, h, pitch }` or null (where the rules have it), `at(id)` → `{ x, y, z, h }` or null (where it is drawn: also what the rules do not follow — the climb off a catapult, a pass that came to nothing), `cam(az, el, d, x, z)`, `C` (the camera), `ready`, `scene` |
| `js/lessons.js` | `LESSONS.all`: "How to play" — a leaf is `{ name, says, draw() }`: a drawing that moves (SVG, in meters, 160 × 76; what moves carries a mark that `LESSONS.start(el)` turns into the page's own animations — SVG's own stood still for five seconds in Chrome) and a line or two |
| `js/menu.js` | `LOADING` (the loading screen), `REEL` (the shift that plays behind the main menu), `MENU` (its pages, the pause menu): read "The menu" below |

Up to `handler` all are **pure** (no DOM, no clock, no `Math.random`, no `Date` — a test checks it) and run in Node:
`tests/support/pure.js` loads them into a bare `vm` context. `board`, `ui` and `main` only read the state and hand
orders to `SIM`.

**Cache-buster**: every `<script>` and `<link>` in `index.html` carries `?v=N`; bump them all together with every
change the user will look at. Current: `v=132` (`models.html` has its own: `v=48`).

**Comments** go on a line of their own or at a line's end — never in the middle of a line before code. Do not rewrite
files with PowerShell's `Get-Content`/`Set-Content` (it breaks UTF-8): use Python or the edit tools.

## The rules as built (stages 1–5)
- **Axes**: x from the stern (0) to the bow (333 m), y across (port negative, starboard positive), heading 0 looks at
  the bow, a positive turn is toward starboard. 1 unit = 1 m. The board shows the bow to the right, starboard down,
  the hangar as a strip of bays under the deck.
- **The deck is a graph** drawn by hand (`js/deck.js`): lane nodes and **places** (kinds `spot` at the edge, `pack` on
  the landing area's center line, `hold` behind a catapult, `cat`, `bow` on a catapult's track, `lift` on an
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
  aircraft crossed the deck backward.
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
  aircraft (`move.tug`; `a.tug` while it has it, `a.tow` which one). None free → the order waits
  (`why: 'tractor'`, "NO TRACTOR"). **The aircraft waits until its tractor is there** (the user, 2026-12-27: "the
  aircraft sets off and only then the tractor comes"): each has a place on deck (`S.pool`, `SIM.tugAt`), the nearest
  free one comes at 11 m/s (`K.TUG`; `mv.fetch.wait`, in place of the 3 s every move begins with, if longer;
  `SIM.fetching` — s left, "TRACTOR 0:05"). Let go, it stands there 6 s — an order given at once finds it — and
  drives home to the island at 5 m/s. It is in nobody's way: no way is checked against it. An elevator goes down
  4 s after an aircraft has come onto it, so that the tractor is off.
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
  - **A way much longer than the straight one** (`K.DETOUR`) is waited out — unless those in the straight one only stand there: then an
    order that has been given takes the long way (`round` in `js/sim.js`; the user, 2026-12-29: shown a green way, the aircraft stood
    "blocked" for ever). `preview().round` says whom it goes round or waits for, `order.by` who shuts the way: both are shown.
    `SIM.check` (the handler) knows the straight ways alone. (A lane from K2 to T113 was tried in its place: more wave-offs.)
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
  a hole nobody can be sent to. The hangar has ten bays (`hangar` in the ship's file; one struck below gets the free bay nearest to its
  elevator, `SIM.freeBay`). An aircraft below is ordered to an elevator, or straight to
  a place on deck (it comes up by the elevator nearest to that place, then taxis on). One aircraft an elevator.
- **Crews**: two fuel teams, two weapons teams, one repair team on deck, one in the hangar. They work by themselves
  on aircraft that are **parked at the edge, in the pack, behind or ahead of a catapult** — not on a catapult, an
  elevator or in the wires — and only on those listed for a launch or spare: nearest launch first; `SIM.prefer`
  (key P) puts one before the others. **A team walks** (`K.WALK` = 3 m/s) from where it stands — at first by the
  island, later where its last aircraft was — to its work; each aircraft that waits gets the nearest free team
  (`SIM.teamAt(S, team)` is where it is; the board draws three figures in the shirt's color). Then 5 s to set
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
  opened, is fueled, armed, manned and not down, and the track ahead is clear (aircraft parked on the bow foul
  it); 10 s
  before the catapult takes the next. `a.why` says what holds it.
- **Recovery**: 10 s before the ramp the landing area must be clear — of whoever stands on it and of whoever's way
  still leads over it — or the landing is waved off: 0.8 of fuel, round again in 100 s, and under 2.0 it diverts
  ashore. 8 % of landings miss the wires (seeded). From the decision until the landing has stopped no way may begin
  that enters the landing area. It stops at `T`, folds for 6 s, and has to be taxied clear before the next.
  **Its color, when a landing is near**: red — it would be blocked (`SIM.foul`); orange — somebody is still on it and will be off it in time
  (`SIM.leaving`; the user, 2026-12-29: it was green with an aircraft in it); green — clear. The lesson Landings says so.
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
  - **The stack**: 2:30 before `back` an event's aircraft are called (`airPlan`): who flies again soonest first, then the least fuel, the tanker
    last, a minute apart. `SIM.delta(S)` (key D) makes the whole stack wait 2:00 for 0.4 of fuel each — refused if
    one of them has no fuel to wait with. (The handler's; the page's D is the holding pattern.)
  - **A launch waits for late landings** (`slip`; the user, 2026-12-28: aircraft "want to launch though they are only just
    landing"): while one that is listed for it is still to land, its window closes no sooner than `K.TURN2` = 5:30 after that
    landing, at most `K.SLIP` = 4:00 later than planned (six were no better: the launch after it suffers); the missions' time and the shift's limit go with it.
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
  - **A burst tire** (a mark on a returning aircraft, `tire`): it stops in the wires `dead`, cannot be moved for
    `K.TIRE` = 40 s, then only by a tractor; down, minor. The landing area is foul meanwhile: the stack's wait (D)
    is what saves the next landing.
  - **A weapon that did not release** (`hung`, a mark too; 1 → 0): not below, and nobody works on it until a
    weapons team has made it safe (`K.SAFE` = 45 s) — which it does only at an edge place (`spot`), not in the pack
    or by a catapult.
  - `fuel { ac }` — **emergency fuel**: one that is away comes in at once (150 s) with fuel for one pass
    (`emerg`, fuel 2.5).
  - `mob { for }` — **man overboard** (`S.mob` = until): no launch (`why: 'man overboard: no flying'`), and the
    whole stack is pushed past the search, at the cost of the fuel it burns.
  - `fire {}` — **a fire** starts at an aircraft that is being fueled (`S.fire { ac, t0, left, spread }`, `burn`):
    it is down (major). The deck's repair team is the crash crew: 30 s of work puts it out; with nobody coming it
    burns out in 150 s. At `t0 + K.SPREAD` (40 s) whatever stands within `K.NEAR` = 16 m and is not already down
    is scorched (down, minor) — so the neighbors are moved away. No team fuels, arms or mends inside the ring
    (`SIM.nearFire`).
  - `alert { ac, n, for }` — **an alert launch** in the middle of the plan: an event of its own (`alert: true`,
    `back: null`, tab "A"), pilots at once, +100 each (`score.max` grows), missed 90 s after its window.
  - `helo { place, for }` — **supplies by helicopter** (`S.helo`, an aircraft of its own: `TYPES.mh60`, `helo`):
    the deck is told 180 s before, and from then until it is down the player can send it to another spot (below); it lands if its place (one on a bow catapult's
    track) is free, stays `for` s, waits up to 180 s for it, else goes back ashore (`score.lost`, −100).
  - **Weather** (`S.wx { night, sea, squalls: [{ from, to }] }`; `SIM.weather(S)` → `{ rain, night, sea, bolter,
    work }`): rain, night and a pitching deck make more landings miss the wires (8 % + 6 + 4 + 4 a sea state) and
    the deck's work slower (pumping, arming, repairs, walking, hooking up: −25 % rain, −20 % night). The bridge
    panel says both numbers; the time line shows the squalls.
  - `S.alarm` counts those that cannot wait (emergency fuel, man overboard, fire, alert): the page stops the clock
    for each, as for a collision.
  - **Dealing** (`SCENARIO.deal`): from a stream of its own, so the day is the same at every difficulty. `hard` 1:
    catapult, elevator, no start, tire, hung weapon; 2: + emergency fuel, helicopter, man overboard; 3: + fire,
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
  13:30–19:00) is those three and three that stand in the hangar unfueled and unarmed, with a spare beside them.
  Limit 23 minutes; played clean it is over at about 16. `?shift=first` is stage 1's short shift (one launch, one
  recovery, nothing to service). A seed changes side numbers, fuel, faults and bolters.

## Testing
No local Node on the first PC: everything runs in the Playwright Docker image. (On the second PC there is no Docker, but the
sibling Earth Fleet has the same versions of Playwright and Prettier: `NODE_PATH` to its `node_modules`, Node and the browsers
of `D:/projects/ace_step`; `tools/sound/record.js` is run that way.)
- `powershell -ExecutionPolicy Bypass -File tools/test.ps1` — the suite; `… tools/test.ps1 tests/sim.spec.js` — one
  file. `tools/format.ps1` — Prettier (the suite fails on an unformatted file). `tools/build_three.ps1` —
  `lib/three.min.js` anew, after a change to `tools/three-entry.js` or of three.js's version in `package.json`.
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
  itself. `tests/page.spec.js` — the page (its last test: V shows the deck in 3D and V again the board, an aircraft stands in the scene where the rules have it, one below is under the deck, a click on an aircraft and on a place gives the order, the hangar's button sends one below, a press that turns the camera chooses nothing, the day goes on under it, one that has left its catapult is seen climbing away — on WebGL 2; and a night shift's lamps, with a set of lights that never changes); `tests/repo.spec.js` — the repository; `tests/models.spec.js` — the models (size as `TYPES` has it, whole skins, parts and poses; every file made in Blender: its parts by name, an axis for whatever a pose turns, the two sides mirrored, what it offers to take off or to paint, the words it shows — written anew and read back off the plates' uv — its hard points and that every set of stores names stores the weapons' file has; the E-2D and the F-35C by sizes written in the test — the rules have no such types yet — with their wings folded each its own way; the F-4B the same way, with its outer wings, its two seats and the stores of its time, which are a file of their own; the A-6A with wings that fold inward, two side by side and a canopy that slides, and the EA-6A as the same aircraft with a pod on its fin, the same parts on the same places; the A-4E with a wing that does not fold, slats that slide, a turn that stands it nose high and hard points that say so; the E-1B with a radome that nothing turns, wings that fold aft beside its fins and propellers of three blades; the SH-3A with its mast at the origin, five blades that fold back over its tail, a tail that folds forward to starboard and a cargo door that slides; the KA-3B with outer wings that fold over its back about a hinge square to the leading edge, a fin that folds to starboard, slats that slide and brakes on its sides; the skin in layers: a livery and a wear that are two pictures, a template of every livery in `assets/skins/`, every skin the showroom offers of the same size; the words of every model out of the baked shadows; the ship: `tools/blender/deck.json` is the deck as it is now, the flight deck flat on y = 0 from the stern to the bow and as wide as `DECK` has it, every elevator the platform the rules have and sliding down to the hangar, every catapult's deflector on a hinge across its track and its shuttle on the track, the island on its place, the worn paint, the number and the name written anew; the ship of the 1960s the same way against `tools/blender/deck60.json`, which has to say of a deck what `deck.json` says: three elevators, the one in the middle of the deck a thin slab large enough for a folded KA-3B, three catapults whose deflectors are clear of whoever waits behind them, a lower ship with a narrower waterline, a funnel, horns ahead of the bow, six guns that are trained out over the sea in every pose and a crane, all on upright axes; her hangar's furniture inside her hangar, with nothing where the middle elevator comes down or before a door).
- **A second way to the pack** (2026-12-30, the user: "why was the path built like this?"): with a helicopter on Street 2 there is no room to turn at `T128`,
  and an aircraft went on to `T168`, turned round and came back. `link(a, b, true)` in a ship's file is a way for when the usual one is
  shut (`K1`–`T113`) or a long way round; it is taken by **the player's orders** alone (`opt.side`: a given order, the preview, the places that can be
  reached). The handler goes by the usual ways: with one more to go by it sent one below sooner, the others stood elsewhere, and those that had landed found no
  room at the edge (37 wave-offs in 40 shifts of `?shift=cycle` instead of 1; the days of `tools/balance.js` did not show it). Its days are what they were, move by move.
  A new way on a deck: compare whole days so. Where a way does turn right round, the plan and the 3D view draw an arrow that
  goes round there (`ROUTE.turns`, `ROUTE.loop`): the way out and the way back are one line.
- `tools/balance.js [days a cell] [first seed] [launches] [difficulties] [bad]` (run it with `node` inside the
  image; it shares the days out between the processors and loads the rules with `load({ fast: true })` — in
  Node's own context, several times faster than the bare one the tests use): the handler plays every length of
  day at every difficulty and the table gives the share of the points it made — mean, median, the worst tenth,
  the worst day — what it lost them on, and the seeds of the days under `bad` (0.7), to replay with
  `tools/play.js`. 1200 days take about five minutes.
  **The table on 2026-12-27** (100 days a cell; mean / worst tenth / worst day, % of the day's points):

  | launches | nothing | a little | a lot | everything |
  |---|---|---|---|---|
  | 2 | 100 / 100 / 90 | 98 / 96 / 88 | 95 / 88 / 52 | 91 / 79 / 48 |
  | 3 | 100 / 100 / 90 | 98 / 96 / 83 | 96 / 90 / 71 | 90 / 79 / 63 |
  | 4 | 97 / 93 / 78 | 94 / 86 / 49 | 90 / 76 / 42 | 83 / 65 / 2 |

  (taken again after the aircraft began to wait for their tractors, in the browser with the same code: as before
  but for four launches with a lot going wrong, some 1–3 % harder; the day at 2 % is seed 20.)
  Before the handler's mistakes were mended the same table had whole days lost (down to −46 %); what is left in
  the worst days is mostly a launch missed behind a trouble at a bad moment. Run it again after any change to the
  handler or to the rules, and look at the days it names.
- **GitHub runs the suite too** (`.github/workflows/tests.yml`, 2026-12-30, the user): at every push, in six parts, in the same image; the badge at the top of
  the README tells how `main` stands. A new version of Playwright is changed in three places: package.json, tools/test.ps1 and there. It does not replace the run before a push.
- Pictures to look at: `tools/test.ps1 -c tools/preview.config.js` → `review/*.png` (the handler plays in the page; a
  collision in three pictures; `30`–`38`: one of every trouble, at night; `41`–`42`: a hint, the end card; `50`–`54`: the F/A-18E in the showroom, `55`–`59`: the one made in Blender from the same places, `60`–`67`: the helicopter, the tractor, the deck's people, the weapons, `68`: the helicopter folded, `70`–`74`: the F/A-18F and the EA-18G with sets of stores and words written anew, `75`–`79`: the E-2D and the F-35C, `80`–`81`: another livery on the F/A-18E, `82`–`92`: the ship, `93`–`100`: the game in 3D — the day as it begins, the pack, the island's foot, a catapult with its deflector up, a landing, the deck later, an aircraft chosen with its places and a way, the ship from afar; `101`–`107`: what moves — on the stroke, off the bow, in the wires, the teams with their hose and their cart, the hangar with the deck cut away, a tractor at a nose wheel; `108`–`111`: a night shift — the ship, a launch, a landing, the pack; `112`–`115`: rain, by day and at night; `116`–`130`: the loading screen, the menu, its pages, a paused shift; `140`–`143`: the panels with everything wrong at once, on three screens and in 3D; `150`–`152`: missions, the map, the end card; `153`–`156`: an attack on the ship; `157`–`159`: the other types; `160`–`166`: the port, a deployment; the showroom's test has eight minutes, its forty pictures do not fit the usual two). `tools/play.js [seed] [day|day3|day4|cycle|first] [v|q|-] [0…3]` (the last: how much goes wrong) prints a shift played by the bot, its score and
  every event's (run it
  with `node` inside the image).
- **The PC is shared**: the Earth Fleet Task Force and Flight Level sessions run their own Docker tests (the user,
  2026-12-26: coordinate with them). Look at `docker ps` before a run and wait while another Playwright container is
  up; one run at a time; hold runs when one of them announces a frame-time measurement.
- Preview: `deck-ops` in `../.claude/launch.json` (`tools/serve.py`, port 8789). `?seed=N` picks the shift,
  `?shift=first` the short one, `?events=2…4` the day's length, `?hard=0…3` how much goes wrong, `?noloop` leaves the clock to the tests (`window.__t`: `G`, `step(sec)`,
  `render()`, `at(x, y)` / `at('HANGAR')`, `ac(id)`).

## The ships (12.1, built 2026-12-29)
The user: "make the ships and eras modular, so that more can easily be added later without breaking what is made".
- **A ship is one file** (`js/ship-now.js` is the pattern and says what each part means), handed over with `DECK.add`. Nothing
  outside these files may name a place, a catapult or an elevator (a test looks for it; the lessons, the first two shifts and
  the studio's one aircraft are today's ship's own). Common code asks `DECK.era` for lists and `DECK.bow`, `DECK.waist`,
  `DECK.tracks`, a node's `track` and `foul` for what can be worked out.
- **`DECK` is the deck of one ship at a time.** A scenario and a state say whose they are (`era`; none: today's). The modules
  hand over their functions through `DECK.bound`: each that is given a state switches to its deck first, so two states of two
  ships can be played in turns (a test). Code of the page that reads `DECK` without such a call says `DECK.of(S)` before.
  What is worked out once for a deck is kept by `DECK.era.id` (`ROUTE`).
- **To add a ship**: its file (an `id` that is never changed), a line in `index.html` after `ship-now`, in
  `tests/support/pure.js`, in the list of `tests/repo.spec.js` and in the script order above. The tests of the ships run over
  whatever `DECK.eras` has. `SHIP=<id>` before `tools/balance.js` and `tools/play.js`, `?ship=<id>` in the page.
- **Today's ship plays bit for bit as before** (144 whole days, shifts and deployments compared state by state). Do the
  same after a change to common code: `git archive main js tests/support` beside the working tree, both loaded with
  `load({ fast: true })`, the JSON of the states compared without `era`.
- **The ship of the 1960s** (`?ship=60`; a single shift): 295 m, seven bays, five aircraft a launch (`days.wave`; six choked it). The places aft are reached only
  across the landing area, so its handler (`tight`) crosses between two landings, sends whoever flies nothing below, gives up
  a catapult it does not need yet, and fills one track of the bow while the other stays open. Two places were moved for the
  F/A-18E's length: `S57` 0.7 m outward, `B3` and `B6` 0.5 m forward; and the crossing ahead of the island
  1.5 m aft (x 184.5), or nobody turns there while both holds are taken and the middle elevator is cut off; `E2` 1.5 m further
  out on its platform, or a KA-3B's nose there reaches into the lane (also in
  `tools/deck60.py`; the model shows neither places nor lanes, only faint wear along them).
- **The wing is the ship's too** (12.2, built 2026-12-29; `wing` in its file). Common code knows roles — `eyes` (the radar
  aircraft), `heli`, `jam`, `jets`, `extra` (who is aboard besides the launches' own) — and asks `MISSION.suits(kind, type)`,
  `best(kind)`, `only(kind)`, `called(kind)` (SEAD is "Jamming" here), `TYPES.arms(type, load)`, `TYPES[t].wide`. **Never write a
  type's key into common code.**
  - F-4B (intercept, patrol, escort, recon), A-4E (CAS, strikes, boats, and the tanker of a launch the KA-3B is not with), A-6A
    (strikes; `dark`: at night and in the rain the others lose 20 % on the ground and at sea), EA-6A (jamming), E-1B with launches 1
    and 3, KA-3B with 2 and 4 (twice the fuel to give), two SH-3A.
  - **Submarine hunt** (`sub`): the helicopter only, armed with torpedoes first. Not met or missed: torpedoes (`shot.torp` in `S.raid`,
    heard 26 s before; nothing stops them, 50 % hit), which put a catapult or an elevator out of order for half as long again. No radar
    sees a submarine.
  - **Operations** (`words` in the ship's file; `OPERATION.of(kind)`, `kinds()`): `blockade` and `hunt` in place of the no-fly zone and the
    pirates; whatever common ones say of today's things is said otherwise there. A test looks for words that did not exist yet.
  - What the handler learned from it, some of it for today's ship too: a wreck between two places is towed away (it closed the whole deck);
    whoever stands on a catapult without weapons for a new mission leaves it; the supply helicopter does not land on one that has only
    begun to leave. For a `tight` ship: the KA-3B comes up first and goes below between its launches, and never where its nose is on the
    landing area.
- **How it is drawn is the ship's, too** (12.3, built 2026-12-29; `three` in its file: the models' files, the stores for each load, the
  points of each type, the hangar's cut, the floodlights, the guns; what each means is said in `js/ship-now.js`).
  - `DECK3D.start(canvas, { era })` reads what that ship wants and nothing of another (some 16 MB for the 1960s, kept offline only as it is
    read); `DECK3D.has(era)` — is it there. All that belongs to one ship is a `kit`; `aboard(K)` puts one in the scene as another
    ship's shift is drawn: her model, her waterline, the sea's level (`sink` of `FLEET`, `NORTH`, `RAID`), her lamps (`LAMPS.rig`), her
    wires, shooters and hangar. Both may be read at once. The page asks `there()`, never `DECK3D.ready`, of the ship to be seen.
  - Only here: the bridle in place of a launch bar (`bridle` of a type's points), six single guns that turn at what comes and leave
    black puffs, the funnel's smoke, a torpedo's wake and the water it throws up, the KA-3B straight across its bay with its fin
    folded below.
  - **Its wing is painted as today's is** (12.5, built 2026-12-29): where the fins, the letters, the emblem and the undersides are on each
    type's picture is the ship file's `three.paint` (`js/ship-now.js` says what each number means), its squadrons and first emblems are
    `port.squadrons`. `js/paint.js`, `js/special.js` and `js/home.js` have no list of types any more: **a new ship brings its own**.
    `coats` in `js/deck3d.js` has a ship of each kind, painted apart (`runs`, `done`, `slates` by the kind).
    - A plate on the fin finds its place from the picture by the model's own points (`stand`: a plane through the fin's uv), so types that
      stand nose high need no numbers for it. On a KA-3B and an SH-3A it hangs on the part that folds (`on`).
    - The 1960s' models are gull gray over white: `gray` 0.655 and `flat`, so that a color covers the white too. As made, they keep the
      cap on the fin the file has; a special livery paints it over (`caps`). A KA-3B's undersides lie in a corner of the top view (`under`).
    - Found on the way: since the models were made to drawings, special liveries had painted only the foot of the fins
      (they took the first four points of `fin` for its corners): `corners` and `piece` now.
  - The SH-3A carries two torpedoes when it is armed for a submarine hunt, and nothing for a rescue (`stores` in its ship's file, 2026-12-29).
  - **Not done**: the frame has not been
    measured with this ship.
- **The player has a ship of each kind** (12.4, built 2026-12-29; `port` in the ship's file: whom a new one sails with, prices, whom
  the command lends, how many find room, names, who stands on deck in port).
  - `H.era`, `C.era`. **One of a kind at a time**; each has its own port, funds, wing, upgrades, crews, deployment and the shift of it that was
    left. One is **in hand** (`SAVE.at`, `SAVE.board(id)`): `SAVE.ship`, `tour`, `kept(true)` are that one's; `(…, id)` asks for another's.
    Today's are kept under the names there were (`deckops.ship`), another's with its kind after them (`deckops.ship.60`), so what was
    kept before goes on.
  - **What has been achieved is common** (`HOME.join`): each file has achievements, counts, earlier ships and lessons as they were when that
    ship was last kept; none of it is ever taken back, so of several files whatever is further on holds. `H.others`: the wins of the
    other ships. The row of landings is each ship's own. Always read a ship as `TOUR.ship()` does: `HOME.mend(SAVE.ship(), others)`.
  - **Pages**: the ships in a row over port, briefing and "New ship" (`VOYAGE.ships`; a click takes one in hand and shows what it is doing);
    "New ship" asks for the kind first (the one the player has none of is offered), and does not give up a ship that is on a deployment.
    A single shift has a choice of ship (`G.era`; the one in hand to begin with). Behind the menu the film and the port are those of the ship in
    hand (`behold` in `js/main.js` reads it in 3D; `reading` while that goes on).
  - The port in 3D moves to the ship (`HARBOR.sink`): water to water, the quay as near to her side as to today's.
  - Ask `DECK.ship(id)` for a kind's description without changing over to it, and `DECK.list` for their order (an object's keys put '60' first).
  - **Measured** (12.6, 2026-12-29; the handler, which trains the crews and buys nothing; deployments won, % of the points; today's ship in
    brackets): easy 10 of 10, 92 (7 of 7, 96), normal 10 of 10, 87 (7 of 7, 91), hard 10 of 10, 74 (6 of 6, 78), hardest 6 of 9, 67 (8 of 9, 74).
    The hardest was 7 of 16 at first, most of it lost to hits: a small deck gets an urgent launch of two away too late, and nothing
    stops a torpedo. So its urgent calls give a quarter more time (`wing.notice`), boats want one jet, a torpedo hits half the time,
    and a new ship has six F-4B and three A-6A (19 aircraft).
  - The way home with a wing bought full 44 % (today's 43). It fits 22 aircraft, not 24: with 24 three went ashore.
- Measured with missions (12 days a cell; today's ship from 5, so only roughly):

  | launches | nothing | a little | a lot | everything |
  |---|---|---|---|---|
  | 2 | 94 (today's 97) | 91 (84) | 81 (87) | 59 (76) |
  | 3 | 89 (97) | 81 (80) | 68 (78) | 51 (63) |
  | 4 | 90 (90) | 81 (76) | 70 (74) | 60 (56) |

## Missions (9.1, built 2026-12-28)
- **A launch is flights** (`S.missions.list`, `js/mission.js`; `S.missions` is null on a day without them, which
  plays as before): each has a kind (`KINDS`), the launch it goes with (`ev`), how many it needs, its aircraft
  (`ac`), the time it has to be off by. An aircraft is armed for its mission (`a.load`); put on another with other
  weapons it is armed anew (`assign`; two of one launch change places; `could` asks without doing).
- **How it goes** (`odds`): the kind's `base`, less for whoever is missing, late, or not supported. A target with
  air defenses (`sam`) wants SEAD and one with fighters (`cap`) an escort, launched no later than a minute after
  the flight they support. It is known `out` s after the last has gone. The chance has a stream of its own.
- **Urgent ones** come up in the middle of a shift (`calls`), with a launch of their own: intercept, CAS, combat
  rescue (after an aircraft was shot down). **Alert 5**: one kept ready on a catapult until a time (`ev.hold`); when
  a threat comes it is the one that goes. A day with calls is 150 s longer for each.
- **An urgent flight never comes empty** (the user got a recon with no aircraft, 2026-12-28): with nobody free one is taken
  from a launch at least `T.ahead` = 8:00 off and replaced there (`borrow`); with none of those either the message and the
  list say which type is wanted and the player assigns one; with no such type aboard it is not called at all.
- **What hangs under an aircraft** is told in its panel (the user, 2026-12-29; `MISSION.weapons(load)`, a ship's own words in `wing.loads`), and while it
  is armed anew what it had before (`a.had`, struck out). Not in a telephone's strip.
- **Nobody stays in the air** (the user lost a spare, 2026-12-28): an event's aircraft are called home once; whoever took off
  after that (an evacuation may be left late, its recovery is near) is called alone, `K.ALONE` later (`SIM.homeAt`). A spare
  that an urgent flight takes (`a.lent`) is the spare again when it is back or has missed it.
- **An intercept that fails** → `raid`: missiles from the side the threat came from (`missile(R, i, t)` is where one
  is, a function of the time), half of them stopped; a hit puts out a catapult, an elevator, a tractor, a crew, or
  sets a parked aircraft on fire. 3D: `js/raid.js`; on the plan: `BOARD`.
- **A spare on a catapult goes for whoever is damaged and will not make it** (`standIn`; the user, 2026-12-29), first of all for one whose mission
  and weapons are its own; failing that with the wrong type (its odds) or the wrong weapons (`m.odd`: 30 % less). With nobody in need of it
  it says "nobody to replace".
- **There is always a spare** (`reserve` in `js/sim.js`; the user, twice, 2026-12-29: theirs was gone and one that had just landed
  stood idle): when there is none that could fly, the best free jet is named — by what is still to be launched (`MISSION.reserve`) —
  and armed for it if its weapons fit nothing. The button "Make spare" (`SIM.spare`) names another. Only where there are missions.
- **Shot down** (state `lost`): never at `hard` 0. −200, a hit −300; a mission's points in `KINDS`.
- **The page**: the launch list has a column for each mission (red line: urgent; a red sign: it still wants SEAD or an
  escort); with an aircraft chosen the missions it can fly are green, and a click assigns it. The end card says how
  each went. **The map** (M; a sign stands wherever
  somebody flies to, for as long as they do): the coast and the targets are made from the seed (`MISSION.spot`, `threat`, `coast`).
- Not done: an escort does nothing by itself; the handler does not move aircraft
  between missions; the map does not show who waits to land.

## The air wing (9.2, built 2026-12-28)
- **Types** (`TYPES`): `fa18f` and `ea18g` take the room of the F/A-18E; `e2d` and `mh60s` have rectangles of their own
  for wings or rotor spread (`open`, `planOpen`); `jet`, `heli`, `bare` (carries no weapons). `mh60` is still the supply
  helicopter, which is nobody's to order.
- **Who flies what** (`MISSION.KINDS`: `by` — how well each type does it, `only` — nothing else can; `suits(kind, type)`,
  `best(kind)`): F/A-18F strikes, CAS, recon (only it); EA-18G SEAD; F/A-18E and F the rest; the wrong jet flies with
  worse odds ("no EA-18G"), and the list shows such a mission amber instead of green. New kinds: early warning, recon,
  combat rescue (the helicopter; `csar` is its escort), medevac, fast boats (missed: they fire at the ship).
- **`SCENARIO.tasks` deals the types**: whoever has a number in the 100s is an F/A-18F, the others get their type with
  their first mission and keep it (500s: EA-18G); an E-2D (600) goes with launches 1 and 3; two MH-60S (620 on deck at
  `S128`, 621 below) wait for calls.
- **An E-2D in the air** (`eyes`): threats are called 80 s earlier, the odds are 8 % better. It is wider than the gap
  between two catapults: on one it keeps its wings folded until there is room (`unfold`, "wings blocked by 207"). What
  touches what is asked of `TYPES.slim` (a jet's nose is a point), not of the boxes the ways keep to (`TYPES.foot`).
- **The player's helicopters** (`rotors` in `js/sim.js`): no catapult, no wires, no wind wanted. Always towed. One that is
  listed, fit and manned takes off **from the spot it stands on** once its rotor touches nobody (`crowded`; "rotor blocked
  by …"): `spool` 25 s → `airborne`; back at its event's `back`: `hover` → lands on the spot it was told (`a.after`) or
  finds one (`pads` in the ship's file, `pad`), waits while there is none, `settle` 20 s → `parked`.
  **Where a helicopter lands is the player's to choose** (the user, 2027-01-02), for the one with supplies as well
  (`SIM.guided`, `guide`): any spot with room for its rotor now (`pad`), and the one it was going to (`S.helo.plan`), which
  has to be cleared. Nobody chooses: yours takes a free spot 25 s before, the one with supplies goes where it was going.
  Near by already, it flies over there first (`over`, `K.OVER`, `a.slide`; in 3D `p.slip`). Chosen in the list on the
  right, by the alarm, and on a telephone, which has no such list, by a sign of its own ("620 · Choose spot"): without it
  nobody on a telephone could know that there was a choice.
  The point the rules move it by is 4.2 m behind its mast (`TYPES.mh60s.mast`), so that at the deck's edge its tail
  wheel stands on the deck (the user saw it hang over the sea); the model is drawn that much ahead.
- 3D: `MODEL`, `STORES` (what hangs under a jet for each load), `own`, `coming`, `leaving` in `js/deck3d.js`. The wing's
  models are 5.4 MB more to load.
- On the plan a type is known by its outline **and by what `TYPES.marks` draws on it** (the user found the first plain
  outlines of the folded E-2D and helicopter "not clear"): the dish and the propellers, the blades laid back.
- Not done: the frame has not been measured with the new models; the E-2D's crew is not seen; helicopters do not go
  round what flies; a helicopter's guns are not drawn.
- **Explosions and fires** (the user, the same day: "it looks like a sack, not very striking"; "at night it is as bright
  as by day and lights nothing"): a puff has a shape torn by a noise and, if it is a flame, cools from white to soot
  (`fogMake`: `heat`, `rough`, `drag`, `quick`); `burst` in `js/raid.js` is a flash, a ball, a ring, sparks, burning bits
  with smoke, smaller explosions after it. At night it lights the ship (points), has a glare (`T.glow`) and shines on the
  water (`shine`: a disc of light, as the sea takes no lamp's light).
- **A missile leaves with fire and smoke** (the user, 2026-12-29; `fired`, `flare` in `js/raid.js`): a second of flame out of the box or the
  escort's cell, a white cloud that hangs there some seconds, light on the hull at night. **No escort fires over the carrier** (the user saw it in the trailer, 2027-01-02; three
  bursts in ten went through her with two escorts): `RAID.free(p, q)`, a gun at p and the missile q, seen from above, 60 m clear of her outline for as far as a round flies;
  js/sound.js asks the same. The guns open up at `RAID.open` (2400 m, as soon
  as a missile is seen; at 1500 they began only when it had been met already); `js/sound.js` reads the same number.
- **A paused game stands still** (the user, the same day): the sea, radars, people and rain go by the game's clock; only
  the camera moves. A hit on the ship does not pause (it did, and nobody saw the explosion); the warning before it does.

## The deployment (9.3, built 2026-12-28)
- **`js/operation.js`** (pure): ten kinds of operation (`KINDS`: five names each, four lists of sentences the text is put
  together from, `likes` — which missions come more often —, `calls`, `lifts`, and its `task`: the special one, a list
  of calls at shares of the shift). `offer(seed, hard)` gives three of different kinds. No real country is named (a
  test). `target(kind, o, op)`: what a mission is sent against, in words (`m.what`).
- **`js/campaign.js`** (pure): `begin(op, seed, hard)` → C, plain data; `shift(C)` → the next scenario; `close(C, S)`.
  Length by difficulty (`LENGTH`: 4 shifts of 1–2 launches … 8–16 of 2–6, once in a while 8). `man` puts the wing's
  aircraft (20 to begin with: 10 E, 5 F, 2 G, the E-2D, 2 helicopters) into the places of the scenario: badly damaged ones stand below
  and are mended, a place nobody is left for is empty (`gone`).
- **Two scales** (9.5.1; there was one, "readiness", and the user asked what it was): **ship condition** (`C.hull`: hits,
  fires, collisions, `HULL`; +2 a night) and **command confidence** (`C.trust`: failed missions, losses, `COST`; won back by
  good shifts and the special task). At most −40 of each a shift; at 0 of either the deployment is lost (`C.cause`).
- **A poor shift costs confidence** (`POOR`, 14.5.3, 2026-12-31: under 40 % of the points −10, under 0 −25, before that nothing: whoever did nothing won on Easy, 5 of 5). Measured with a handler that gives an order every so
  many seconds, 5 deployments each: doing nothing loses on Easy and Normal; an order every 120 s wins on Easy (confidence 65 % at the end) and 2 of 5 on Normal; every 60 s always wins on both; Hard and Hardest are as they were.
- **A lost deployment says what it was lost by** (`C.toll` in `close`, `causes`): the three things that cost the most of that scale.
- **How well it is won pays** (`bonus`, `THANKS`): Accomplished ×0.6, Commended ×1, Outstanding ×1.5. **The table after a shift adds up**: a line for what is over the limit of 40, one for the repairs overnight.
- **SEAD is dealt from Normal up** (one way in four; about one mission a deployment). "No aircraft lost", "no hit" and "permadeath" count from Normal up. A single shift with "Incidents: None" has no urgent mission.
- **A wing larger than the deck has room to work with** is said in port (`HOME.crowd`: 3 under the most, more with the hangar's steps).
- **The handler takes whoever waits for a later launch off the landing area** before landings, as it did in Surge alone: with 31 aircraft (operation `nofly`, seeds 400–406, two shifts) its mean went from 62 to 86 %, 9.7 wave-offs to 4.1.
- **A mission given to another aircraft has a price** (the user: it was too easy). The new pilot is aboard after `K.BRIEF` = 3:00 — the spare's sits there already —, and once the pilots of that launch have boarded it costs
  `K.SWAP` points (`c.swaps`). Time alone was no price: with 3 or 5 minutes whoever swaps loses nothing (92.9 % and 92.9 % against 94.4 on Normal). At 100 points a swap is
  still right when a launch would be missed, no more when it would only be late: 91.3 % on Normal (94.4 for nothing, 87.6 without swaps), 83.5 on Hard (86.4, 81.3), 71.5 on Hardest (73.2, 64.9).
- **Losses stay**; now and then a new aircraft comes (`AGAIN`): the next shift begins with its landing (`arrive`: all of
  it is that much later, the first launch stands clear of the landing area).
- **The first shift** (`sc.ashore`; the user found it odd that others come back than were launched): whoever lands first flies
  in from shore, as an air wing does when its carrier has left port. The same aircraft as before, only told so.
- **The deck stays as it was left** (the user, 2026-12-28: every shift began with the same cork in the landing area): `left(S)`
  keeps where each of the wing is (`C.deck`), `stand` puts them there in the next shift. Who was still in the air lands first
  (they fill `recover` before anybody else), the first launch is made of those on deck where they are as good for it, one of
  it that stood below is brought up in the night; from a catapult or the wires an aircraft is put on a free spot. Everything is
  `TIDY` = 3:00 later, to put the deck in order. **A wing larger than the plan has places is aboard as a whole** (the rest was
  missing from the shift). A single day and the first shift begin in one of five ways (`days.layouts` in the ship's file, by the seed; the
  handler makes 92–95 % with three of them and about 85 % with the bow or its holds taken).
- **The way home** (`transit`; since 2026-12-28 only with 25 aircraft or more aboard, and then six times out of ten, `FULL`: the
  user found it dull with a small wing — else the deployment is won with its last shift): no launches; the whole wing lands 75 s apart and is put away. Goals: `SIM.packed` (all
  aboard, a fighter ready on a bow catapult, two elevators free, nothing moving), 150 points each; it ends when all four
  are met. The handler packs too (`pack`): 72–98 % of the points.
- **Pages**: `js/voyage.js` (the three cards, the briefing with the ship's way, the end), flow in `TOUR` (`js/main.js`).
  A deployment and its shift that was left are kept beside the single shift (`SAVE.tour`, `kept(true)`); a shift of a
  deployment cannot be started again.
- **Measured** with the handler that also trains its crews, after 9.5.1 (few runs: one takes a minute or two): hard 2 of 3
  won, the hardest 2 of 5; two of the three that were lost there reached their last shift. Easy and normal were always
  won before that (with one scale and a full wing) and have not been measured again.
- Not done: what the ship's own equipment suffered is mended between two shifts; the operation is not seen on the
  tactical map; the length of a shift of 5–8 launches is 75–110 minutes at 1×.

## The crews (9.4, built 2026-12-28)
- **Experience** (`C.xp`): 1 to 4 for a shift (more for a good one, and for the special task), spent on the page "Crews"
  (`VOYAGE.crews`, `CAMPAIGN.price`, `learn`). It belongs to the deployment.
- **Training** (`CREWS`, three steps for 1, 2, 3): `SIM.speed(S, kind)` — how much faster fuel, weapons, repair crews,
  tractor drivers, catapult and landing crews are (`S.skill`); a fourth tractor at the drivers' second step.
- **Initiative** (`HELP`): six jobs the crews do without being told — the handler cut into jobs (`think(S, log, only)`,
  `job`; `HANDLER.help(S)` twice a second from the page): `strike`, `park`, `bring`, `bridge`, `launch`. **Two at a time**
  (`MOST`): the five big ones together play exactly as the handler does, and the user does not want the game to play itself.
  Switched in the menu or by the buttons beside the crews on deck. **The player's word comes first** (9.6; the user asked
  whether they get in the way — they did: with `launch` on, a player who parked aircraft made 35 % of the points instead of
  92 %, now 91 %): an aircraft the player has sent, stopped or canceled is the player's (`a.mine`) until it has landed
  again or is given back (button "Leave to crews"); only the catapult crews take it, once it is parked, fueled and armed.
  Nobody touches a selected aircraft (`HANDLER.help(S, keep)`), and the bridge does not turn back the ship the player has
  turned (`S.ship.mine`).
- **`hold`, "Move up"** (the user, 2026-12-29; costs 1): whoever stands ready behind a catapult goes onto it as soon as it is free, whoever put
  it there; `moveUp` in `js/handler.js`, apart from the handler's own thinking.
- Only in a deployment: a single shift has neither. On the way home only the bridge does its job (the user, 2026-12-28).

## The player's ship (9.5, begun 2026-12-28)
The plan the user agreed to (four parts, a stop after each): **9.5.1** the two scales, the ship kept between deployments;
**9.5.2** the port: one resource (Funds), repairs, buying aircraft, upgrades (defense, damage control, hangar +2 bays a
step, elevators, radar, catapults that break down less), escorts, the F-35C; **9.5.3** looks: skins and colors by
squadron, names, the ship's name, number, the colors of her markings, island **and hull** — opened by deeds, never
sold; **9.5.4** permadeath (chosen when a ship is made, for good: at 0 condition she sinks; funds, aircraft, upgrades,
training are gone, skins, deeds and her name in the list of lost ships stay) and deeds.
- **Decided by the user**: the wing is not full at the start; without permadeath a ship at 0 loses the deployment and is
  repaired for most of the money; training is kept, but heavy damage may cost a crew a step; **the F-35C is a dear
  all-rounder** — the same good chance on every jet mission; **escorts are bought**, up to 8, each dearer than the last,
  2 to begin with (their worth, proposed: about 5 % each to stop a threat without an aircraft, which counts as a half
  success; they stop some missiles; they can be hit and sunk; drawn when 7.8 is done).
- **9.5.1 is built**: `js/home.js` (`HOME.create`, `take(H, C)` — what a deployment leaves of her, also one that was given
  up; never fewer than 14 jets: the command lends the rest), kept by `SAVE.ship`; `CAMPAIGN.begin(op, seed, hard, H)`
  sails with her. A shift that costs 12 or more of her condition may cost a crew a step of training (`GRAVE`).
- **9.5.2, the port, is built** (`VOYAGE.port`; `HOME.buy`, `sell`, `improve`, `hire`, `repair`; page `port` in the menu, where
  "Deployment" leads when none is under way, and every deployment ends). **Funds**: a shift brings its points / 100 (+10 %
  a difficulty), a deployment that is won 50 + 25 a difficulty (`CAMPAIGN.bonus`); one begins with 150. Prices:
  `port.price` of the ship's file (F/A-18E 60 … F-35C 220), steps of an upgrade 80, 140, 220, a percent of condition 1.2. Sold for half.
  A replacement in the middle of a deployment is paid for too. Out of action: repaired to 60 % for 70 % of the money.
  - **The F-35C** (`TYPES.f35c`, `STORES.f35c`): 96 % on every jet mission, recon and SEAD too. It has no cockpit to look into.
  - **Upgrades** (`S.up`): `guns` (+7 % missiles stopped), `dam` (fires, repairs, harm), `radar` (+25 s), `cats` (breakdowns
    −25 %), `lift` (15 % faster), `hangar` (two bays and two aircraft; `SIM.bays`: they stand closer, in 3D more slantwise).
  - **Escorts** (`S.escorts`, `ESCORT` in `js/mission.js`): 5 % each to stop a threat nobody has met (a half success) and
    5 % to take a missile, 40 % of which sink one. Drawn as dots on the tactical map only, until 7.8. None in a single shift.
  - **Measured** (the handler, training and buying): a deployment brings about 180 (easy), 320–550 (normal), 600–670
    (hard), up to 1850 (hardest); everything together costs some 5000–6000. All of easy, normal and the four of hard were
    won, the hardest 2 of 3.
- **9.5.3, colors, is built** (page `looks`, `VOYAGE.looks`; `HOME.dye`, `rename`, `renumber`, `COLORS`, `squad(type)`,
  `DEEDS`): for each type its squadron's name, the paint, the fins and their stripes; for the ship name, number, hull,
  island, deck lines. Six deeds open the locked colors; nothing is sold. A single shift is flown with them too.
  - `js/paint.js`: a livery is a picture of flat colors, painted anew on a canvas (`mix`: grays keep how light they are,
    rust and red warnings stay) and put under the model's own wear with `GLB.skin`; the ship's hull and island the same
    way; the deck's yellow is a uniform (`userData.tint`). `DECK3D.dress(H)`; only what has changed is painted.
  - **Camouflage** (9.7.1; `js/camo.js`): eight patterns of our own over the paint in a **second color** (`camo`, `second` of a
    squadron; the ship's are `pattern` — plain, two-tone, dazzle — and `shade`). A pattern is drawn once, in meters, and laid on
    every view of a type's picture so that it runs on from the back to the side (`views`, `sides` in `js/paint.js`; `low`,
    `turn`, `waist` in `FIN`). Winter is always white. Opened by achievements (`HOME.colors('camo')`). A new type wants its
    three numbers in its ship's file (`three.paint`). Painted again while it is being painted, the later colors win (`runs`).
  - **Special liveries** (9.7.2 and 9.7.3, eighteen, looked at on all six types; `js/special.js`; the page behind the button "Special livery" on Colors,
    `pictures` in `js/voyage.js`): painted on a type's picture by its shape (`body` there), for a squadron's **lead aircraft** or all
    of it (`special`, `all`, `lead` of a squadron: a side number, 0: whoever has flown most; `HOME.leads` says who it is now, so
    one that is shot down is followed by the next). In a single shift the first of its type leads. The lead has a picture and
    materials of its own (`fancy` in `js/paint.js`, `GLB.recoat`; about 20 MB, a quarter with low graphics); the others share
    theirs. **One wing red**: both sides share the picture, so where it is half seen through the material puts `SPECIAL.SIDE` to
    starboard alone (`across`, a number at every point of the painted parts: `GLB.across`).
  - **The achievements have a page of their own** in the main menu (the user, 2026-12-29: a telephone has no room for them under the
    colors; `VOYAGE.deeds`, `HOME.opens`): how far each is, what it unlocks, those that are done last. Colors has a button to it.
  - **What is counted for achievements** (`CAMPAIGN.TALLY`, `H.tally`): intercepts and SEAD that went well, night sorties,
    landings in a row with no wave-off (`S.row`; a bolter does not break it, it is chance), perfect shifts, attacks beaten off
    without a hit.  A deed is `ok(H)` or `far(H)` of `of`.
  - Behind the page a **studio** (`REEL.studio`): the ship at its quay, or one of its aircraft on deck there, turning slowly (it was at sea, and
    the user found it strange, 2026-12-29). A telephone has the quay with nobody at the pier.
  - **The fins** (the user: letters in place of the chevrons, and those smaller, as an emblem): `three.paint` in the ship's file has in
    meters where each type's fins, stripe, old marks, letters and emblem are (the numbers of the scripts in
    `tools/blender`), so all six types can be painted. **The two letters are the ship's** (`HOME.code`: out of the ship's
    name, or the player's own), as a real air wing's are; they lie on plates of their own on either side (`plate`: laid on
    the fin by rays; a type's picture is shared by both sides and would show them mirrored). **The emblem is the
    squadron's** (`EMBLEMS`), opened by the missions it has flown well (`H.merits`, `need`).
  - **The crests** (`js/crests.js`; the user found the first emblems, single icons, "very simple" and asked for a round
    patch with the squadron's name, in the manner of Ace Combat): sixteen pictures of our own (four open from the start), flat shapes in five colors made out
    of the squadron's fins and stripes (`CREST.of`), the name along the rim; 512² on a plate of its own. A picture
    generated on the second PC (Stable Diffusion, the user's idea) could take the place of one in the middle; the ring
    and the name stay the game's.
  - **The stars on a crest** (the user, 2026-12-28): how much this one aircraft has flown — `w.sorties`, one for each mission
    it was launched for; 1…5 stars at 2, 5, 10, 20, 35 (`CAMPAIGN.RANKS`), none on a new one. Also in the panel of the chosen
    aircraft and in the news after a shift. `sell` takes the one that has flown least. Aircraft of a single shift have none.
- **9.5.4, permadeath and deeds, is built** (page `commission`, `VOYAGE.commission`, `HOME.commission(was, { name, number,
  perma })`): **a ship is made** the first time, when the last one has sunk, or from the port ("New ship": the old one is
  retired). Permadeath is chosen there, or turned on later in port (the user; `HOME.harden`), for good. With it a ship at 0 condition sinks (`H.sunk`; aircraft, funds, upgrades,
  training gone) and the command repairs nothing for free. **Deeds, merits, colors and names of the squadrons go over to the
  next ship**; `H.fleet` is the list of earlier ships, shown on that page. Two deeds more: five stars on an aircraft, a win
  with permadeath on. A deployment abandoned in the middle of a shift is closed with what has happened in it (`TOUR.end`),
  so nobody leaves to undo a hit or a loss. **It is seen to go down** (14.2, `js/loss.js`): 45 s between the last shift's end card and the page that tells of it, to be left
  with a click, Esc, Space or Enter; `founder` in `js/main.js` puts a state of its own in the shift's place, `founder` in `js/deck3d.js` turns the ship about where it floats
  and stops the sea, the escorts lie still (`FLEET.calm`). It leans toward who looks at it, or its deck is not seen and the fire seems to hang over it (the user, 2026-12-30); the
  flames are tongues (`tall` of a puff) that stand on the deck where it is; its aircraft (`REEL.parked`) let go one after another, slide and fall over the side (`LOSS.wing`, `LOSS.sweep`). Not where there is no 3D view, nor under `?noloop` (`__t.founder(H)` there).

## The menu (8.1, built 2026-12-28)
- **The game opens with it** (`G.card` = `'menu'`; `'pause'` over a shift that waits, `'end'` the end card): main →
  Continue, New shift, How to play, Settings; Esc in a shift (once nothing is chosen) or the button "Menu" →
  Resume, Start again, …, Main menu. Under `?noloop` the page opens at "New shift" with no 3D and nothing kept.
  Arrows and Enter work; an item's aircraft goes off its catapult before the item is done (0.33 s).
- **The title comes first** (the user, 2027-01-02: a browser lets nothing be heard before the first touch, and sound that began late seemed odd):
  the same film with the game's name in the middle; a click, a touch or any key, and the name goes to its place on the left while the deck slides
  in from the edge, the items after it, and the picture moves over (`MENU.gate`, `REEL.clear`; classes `gate`, `come` on `#menu`). The name is the menu's own,
  only moved (`middle`). Once as the page opens: not on the way back from a shift, nor with a shift that goes on after a reload, nor with `?view=` in
  the address (the tests; `?title` shows it all the same). The full screen is offered after it;
  whoever has taken it before (`PREFS.now.whole`) has it again with that touch, and is not asked. After two minutes without a touch the main page goes back to the title the
  way it came (`LEFT` in js/main.js; only that page, and not under a question): the user wanted it, 2027-01-02. It is no Watch mode: the same film as behind the menu.
- **Its look** (the user found the first, a bare list, "too simple": "let us add style, decorations"): a slanted
  piece of the flight deck — non-skid, tie-downs, the foul line's red and white along its edge, the hull number —
  and to the right of it the ship's own camera: a frame, LIVE, the camera's name, what the deck does now. DIN
  letters (`Bahnschrift` on Windows), the title cut as a stencil. The loading screen is her plan on squared paper,
  drawn as the files are read, an aircraft moving up the deck and launched when all is there. Keep to these.
- **Behind it a shift plays by itself** (`REEL`; asked for: "let it launch and land aircraft too"): the handler
  plays a day at `hard` 0, cut like a film — the ship, a launch, the crews, a landing —, dark for a moment between
  two shots while the clock runs on to the next event (8 ms of work a frame); another sky each time the menu is
  opened. It is only the menu's background: **not a Watch mode**. It is in 3D whenever that is loaded, also when
  the shift was left on the board (the user's bug); the shift keeps its own view (`G.three`).
- **How to play is pictures** (the user: "still a mountain of text"): eleven leaves, few words (a test counts them).
  The lessons one plays are stage 10.
- **A shift is kept** every 10 s, when the page is hidden and when it is left for the menu; one only, dropped when
  it ends or another is begun.
- **The page must not hang** (the user's telephone did, 2026-12-29): an error in a frame is caught, said and reported, and the
  frames go on. Before each press the deck is written down (`SAVE.box`) and forgotten 1.5 s later if the game still runs; one
  found at the start is a report (`SAVE.report`), which Settings then offers as a file. A report: `{ about, state }`,
  `SAVE.unpack(state)`. `ROUTE.plan` never gives a way of endless length (the supply helicopter has no speed: a tap on it and
  then on a spot hung the page). **What the user met was a shift
  kept by an earlier version**: it had no `S.row`, and every landing threw. `SIM.mend(S)` gives such a state what it lacks: any
  field a state gains and the rules read without asking goes there, and `tests/support/old-shift.json` is played on in a test.
- **Pictures and films of the 3D deck** (`README.md`, `docs/pictures`): drawn frame by frame by a script in the page. three.js counts its frames in
  `requestAnimationFrame` and draws the shadows once a count: a script that switches that off, or a page in a tab behind another, has the shadows of its first frame for ever
  (the user saw it, 2026-12-30). Collect the callbacks and call them before every picture. 1920 × 1080, high graphics.
- **The speed test** (`js/speed.js`, 14.1; Settings of the main menu, not of a paused shift): `SPEED.SCENES`, ten of them, 2 s to settle and 5 s
  measured each: the plan, then today's ship by day, on deck, at night, in the rain, in snow, in port, the 1960s' by day and in the rain, and the first over again (a
  phone that is hot is slower). They are drawn by the game's own `render`, lists and all, with no limit of the frame rate; `measure` in
  `js/main.js` puts the shift there was back. The graphics card is asked for its own time (`DECK3D.gpu`: a clock of WebGPU's, or
  how long the frame took to finish). The report (`SPEED.text`, "Copy the report") is kept as `deckops.speed`, scene by scene, so
  that a page that is lost still has one. `?size=1920x1080` draws so many pixels whatever the window is: two machines compared.
  Serve a work tree on another port to measure it: another port has a store of its own.
- **Settings** (`PREFS`): graphics (`DECK3D.quality`: low 0.7 of the pixels, shadows 1024², a third of the rain;
  medium 1, 2048²; high up to 2, 4096²), **the frame limit** (30 / 60 / 120 / none; 60 to begin with), the view a
  shift opens in, the text's size (`--zoom`), the handler's hints, full screen.
- `?view=board` or `=3d`, `?night`, `?rain`, `?seed=` set what the menu begins with.

## The panels of a shift (8.2, built 2026-12-28)
Few words: an icon (`ICON(name)`, `js/icons.js`), a bar, a time; the whole sentence is the `title` (`UI.status`).
- **Below, three columns**: the launch, the recovery (`row`: number, `brief(S, a)` → `{ icon, text, tone, long }`,
  then two bars — fuel over weapons —, a red figure when there is no pilot, a tick when it lacks nothing) and
  **what is chosen** (`info`): what it is doing, its fuel and weapons, one line of what it wants next (`advice`) and
  the buttons for it (`data-act` → `ACTS` in `js/main.js`, the same as the keys).
- **At the right** (`#side`): the bridge — wind or none, the sea room, the weather's signs, W and D; the numbers when
  it is pointed at — and under it **those that come back as small aircraft** (`#stack`): the time, the fuel, the
  spot promised; chosen by a click (asked for: in 3D they are out of sight).
- **At the left**: what is wrong (`trouble`: an icon, who, the time there is, what to do in a few words); a click
  chooses the aircraft and in 3D looks at the place (`DECK3D.look`). Along the foot the crews, tractors and
  elevators (`#crew-list`), at the right the radio's last three lines — a click shows sixteen.
- **Nothing left to launch or land** (`SIM.quiet` → '', 'wait', 'end'; `#skip`, `skip` in `js/main.js`; the user, 2026-12-28: the
  deck was in order and the shift did not end — it waited for calls nobody knew of): a button plays on as fast as it goes until
  something comes up, or ends the shift where nothing can.
  On a telephone the button is in the bar above, never over the deck (the user, 2026-12-29: they were still parking aircraft).
- **When the game stops by itself it says why in large letters** (`#why`, `stop` in `js/main.js`; the user, 2026-12-28: "I am
  always lost why it paused"): the sign, the name, what to do, a button that selects the aircraft, Continue. It stays until
  the game goes on or the deck is clicked. A new alarm: one line of the radio with the tone `bad` and a colon, `S.alarm++`,
  its sign in `SIGN` (`js/ui.js`).
- **A panel is written with `UI.set`, never with `innerHTML`**: it changes only what is new, so what is under the mouse stays
  the same element (at 8× the light under it flickered, the user, 2026-12-28).
- The plan keeps clear of the right side and the foot (`BOARD.fit`).
- **No word may be cut**: tests look at three screens with everything wrong at once, and at 1280 px through four
  whole days at `hard` 3, whoever is chosen. Words come in short game English (8.4).

## The lessons (10.1 to 10.3 pushed 2026-12-29)
- **A lesson is a real, small shift** with one thing to do at a time; a step is over when it is done, there is no "next".
  `js/school.js` (`SCHOOL`, pure): what stands on deck (`deal`) and the steps (`says`, `note`, `mark`, `done`, `fail`, `begin`,
  `stop`, `look`, `show`); `js/coach.js` (`COACH`): the panel, the ring round a control, the menu's page. `G.school` is the
  lesson under way. `__t.lesson(i)`.
- **It cannot be lost**: the state is packed as a step begins (`SAVE.pack`), a collision or a window that closes says so and
  the step is taken again from there. "Repeat step" does the same at any time.
- **A step taken again brings back no wrong order** (`SCHOOL.again`; the user, 2026-12-29: aircraft drove off by themselves into the same
  collision): whoever has an order the lesson did not ask for (`sent` of its steps) stops; if it fails twice, everybody does.
- **The main menu ends it** (`openMenu`): it draws the page once more, as its own frames draw nothing of the shift; the panel
  once stayed beside the menu (the user, 2026-12-29).
- **Nothing of it is kept**, and a shift or a deployment that was left stays. Lessons played: `deckops.school`.
- Only the panels a lesson has come to are seen (`show` → `data-school` on the body). The plan leaves room for the panel
  (`BOARD.fit`): over the deck, on a telephone beside it.
- **What is pointed at must be safe to obey**: `tests/school.spec.js` has a pupil who does only that, in every lesson, without a
  collision. It found that 203 and 204 were sent into each other. A new lesson goes into `LIST` and is tested by the same.
- **Landings** (`lands`: a wave-off takes the step again; an aircraft's `miss` in a scenario says whether its hook misses the wires,
  so a bolter is no chance there) and **Turnaround** (Shift+click or Queue, Serve first, the hangar both ways). One that is not seen on deck is
  pointed at by its line in a list. Port 1 to 3 lie on the landing area: no lesson parks one there that has landed.
- **Incidents** (10.3): a fire (`SIM.burn`), a burst tire, a hung weapon, a catapult out of order. **Full cycle**: its steps are `free`:
  nothing is pointed at until no order was given for 30 s of the deck's time or of the player's (`watch`), then what the
  handler would do (`HANDLER.hints`), sooner the next time. **Ask `SCHOOL.points(R, S, u)` what is pointed at**, not a step's `mark`.
- **Changing the plan** (the user asked for it, 2026-12-29): another aircraft for a mission (select it, click the mission), the spare on a
  catapult, "Make spare". The only lesson with missions; `UI_AT.strike` points at the first of them.
- **All six** (`HOME.DEEDS.school.of` follows `SCHOOL.LIST`): the achievement `school` (`H.lessons`, told by `TOUR.taught`, also to a ship that is made later), which opens the
  emblem Deck boss — the only one an achievement opens (`deed` in `EMBLEMS`).
- **The first start** (`SAVE.fresh`: nothing of `deckops.` is stored): the menu opens at `hello`, which offers the first lesson, once.
  The tests begin as somebody who has been here (`storageState` in `playwright.config.js`).
- **The first time** something happens in a usual shift, or the port or the crews' page is opened, a line says what it is
  (`js/firsts.js`: `LIST`, `PAGES`; kept in `deckops.firsts`; `PREFS.now.tips`): one at a time, never over what has stopped the
  game. Under `?noloop` only with `?firsts`. A new thing in the game wants a line there.
- **Read over** (10.4, 2026-12-29): a lesson ends with "Now you know how to …"; "out of order", not broken; an urgent *mission*;
  "hung weapon: it did not release", said once in full; a check mark, not a tick; nothing is spoken of that cannot be seen on
  the plan (the hook). The emblem Deck boss is a figure with two raised wands: its first picture, a helmet, the user could not read.
- Words: `SCHOOL.words(touch, twice, phone)` — "Click" or "Tap", a key or a button; a telephone has buttons in place of the
  panels, so a step that speaks of a panel has to say something else there.

## The words (8.4 and 9.6, 2026-12-28)
The operations' descriptions are a briefing, not a tale (9.6; the user found the first ones "so-so"): what happened, where
it is hard, what we do, what decides it.
**American spelling in the whole project** (the user, 2026-12-28): the game, code, comments and documents; a test in
`tests/repo.spec.js` looks for the British one.
Plain, usual game English, as the user asked. **Whole sentences are short; no dashes; nothing bookish.** The same
thing has the same name everywhere:
| Say | Not |
|---|---|
| spot; path; blocked | place, way, foul |
| landed; **bolter**, going around (the user: "keep bolter, good slang"; How to play says what it is) | trapped |
| waiting to land; landings on hold / resumed; lands at 7:30 | the stack, at the ramp |
| needs repair (on deck / in the hangar): radio failure | down, mend, "a dead radio" |
| engine fault; hung weapon; out of order | will not start, did not release, down |
| hangar; bring it up | below |
| the selected aircraft | one, it that is chosen |
| orange (the color of what has to wait, 2026-12-29) | amber |
| landings 1 (panel, time line, radio); the computer's score (2026-12-30) | recovery; the handler |
| takes the long way around; may hit 102 | a long way round; would meet |
| solid spots (where crews work); under repair; brake failure (a small fault) | filled spots; in repair; flat tire |
| **tug** (the user; in code and in the docs it may still be the tractor) | tractor |
| Command (no article); achievements; unlocked | the command; deeds; open |
| turning into / away from the wind; sea room | coming off the wind |
Aircraft are "it", and so is the ship: "the ship", never "she" or "her" (the user, 2026-12-28; what is left of it goes
in 9.6). The radio starts with the aircraft's number or, when the
clock stops for it, with the alarm in capitals and a colon (`EMERGENCY FUEL: …` — the page shows what stands before
the colon). A refusal (`why`) begins in lower case: the page puts the number before it. `plural(n, 'mission')` (js/core.js) for
whatever can be one. `js/handler.js` looks for
"track" in `a.why`. A test reads the radio, the panels and the tips through four days for the old turns.

**All of it was read once more on 2026-12-30** (14.4): every string, and the pages, lessons and radio as the page shows them on a computer and on a
telephone; and every statement was held against the code. What that taught:
- **`<kbd>` is hidden with fingers**: a sentence built round a key falls apart there. Words for the hands come from `SCHOOL.words` (lessons, How to play: `LESSONS.says`,
  the last leaf is Keys or Gestures); on a telephone the ship's and the landings' buttons are in the wind panel, incidents at the top right.
- A number or a rule named in a text is checked in the code: "the least fuel lands first", "Every shift earns funds", "Nothing launches without wind" (helicopters do) were not true.
- The time beside "Landings on hold" was half as long again as it was (the stack's own burn was left out).

## Fingers (T1–T3, built 2026-12-28)
The plan the user agreed to, a stop after each: **T1** gestures; **T2** a tablet (targets of 44 px and more, no key names,
panels put otherwise, a button for whatever only a key does, touch noticed by the game); **T3** a telephone, landscape
only (held upright it asks to be turned): the deck on the whole screen, launches, recoveries and crews in panels that
slide out, what is selected in a narrow strip below; **T4** the menu's pages on a small screen, low graphics and 30 fps on
a telephone to begin with. The user tests on GitHub Pages with an **iQOO Neo 10** (no tablet: emulation), so a telephone
begins on the **plan**, not in 3D.
- **The same on the plan and in 3D** (`tap`, `stay`, `hand` in `js/main.js`): a tap selects; **the first tap on a place shows
  the way there, the second sends** (there is no hovering; `PREFS.taps` 1: the first one sends); a long press on an aircraft
  selects several; a tap beside the deck lets go. One finger turns the 3D camera (and moves an enlarged plan), two enlarge
  and move the plan, the 3D view and the map. `#hand`: the strip with Send, Queue (in place of Shift; the aircraft stays
  selected), Add, and deselect; there only while something is selected, and only once a finger has touched the page.
- A long press on anything with a `title` shows it (`#tip`) and does not press it. The bar's buttons are signs with no words
  (map, 3D or plan, menu, hints; the user): `data-tip` says what they are, under a mouse as well.
- The mouse is as it was: `js/touch.js` hears only fingers and pens, and stops the mouse events a browser plays after them.
- **The page's shape** (`TOUCH.shape`): `fingers` on the body where there are fingers (`?touch` anywhere), `phone` when its
  shorter side is 520 px or less, `upright` when that one is held upright (`#turn`; the game is paused). `TOUCH.phone`.
- **A tablet (T2)** is the usual page with everything pressed 40–44 px high and no key names; what only a key did has a
  button ("Hints").
- **A telephone (T3)**: the deck has the whole screen (`BOARD.fit` keeps clear of the bars), a thin bar above, `#dock` at
  the left — a button for each panel that says the most of it: launches, landings, crews, wind, radio, hints —, one panel
  slid out at a time (`G.drawer`, `data-drawer` on the body), and `#hand` along the foot with all of the selected aircraft
  (`UI.strip`). Incidents that can wait are a sign and a time. A shift asks for the full screen and lies on its side
  (`whole` in `js/main.js`). It begins with medium graphics, 30 fps and the plan (`js/save.js`); on a telephone (`PREFS.phone`) 1, 1.5 and 2 pixels are drawn for one of
  the page (`phone` in `FINE`, `js/deck3d.js`): the iQOO holds 60 with all three (14.1).
- **The menu (T4)**: a page has the whole width, its title stays at the top with what it leads to and the way back beside it;
  choices in two columns, a lesson's words beside its picture. `#menu` carries `p-<page>` for the styles. **Colors** has a
  narrow panel with the ship or the aircraft in the middle of what is free (`beside` in `js/menu.js`), and reads the 3D
  deck for it whatever the view.
- **The full screen** (`#offer`, `offer`, `lost` in `js/main.js`; the user's wishes): offered as the page opens and every time
  it was lost — a browser that was put away comes back without it —, with "Install as an app" where the browser would;
  "Don't ask again" (`PREFS.ask`) holds until it is turned on in Settings. Under Chrome's bars the user's iQOO leaves the
  page only about 760 × 260 px, 794 × 357 without them: both sizes are in the tests.
- Tests: `tests/touch.spec.js`, with real touch events through the browser's own protocol (`Input.dispatchTouchEvent`).

## The app (built 2026-12-28, asked for before T4)
- Installed from the browser (its own menu, or Settings → App → Install where the browser offers it), it opens on the whole
  screen, lying on its side. Icons: `assets/icons/`, drawn by `tools/icons.js` (run in the image).
- **`sw.js` has no list of files and no version of its own**: it reads the page for its scripts and `js/deck3d.js` for the
  models. The page is asked of the network first (four seconds), what carries `?v=N` is read from what is kept. So a push
  with a new `?v=N` is seen at the next start; **a file that changes without a new number is not** — bump it, models too
  (`lib/three.min.js?v=187`: three.js's number, in `index.html` and `models.html`).
- **What is kept is always one whole game** (`settle`, 14.5.1, 2026-12-31): a new page is kept only when every file it names is, and only then the older ones
  go (`tidy`). Before that the page was kept as it came and each new file pushed the older one out: an update that was late or broken off left a page and
  scripts of two versions, and the game did not start without a network.
- Installed, it also keeps the models (16 MB), all sounds (6 MB) and six pieces of music (`SOUND.offline`, `MUSIC.offline`); otherwise they are kept as they are read. The
  sounds have a number of their own (`VER` in js/sound.js, as `V` in js/music.js): raise it when one of them changes.
- `APP.awake(want)`: the screen stays on during a shift, not in menus, nor after three minutes of pause.

## When something fails (14.5.1, built 2026-12-31; tests/reliable.spec.js)
- `notice(head, text, no, yes, go)` in js/main.js (`#notice`, it looks like `#offer`): what the player has to know at once. It pauses the game.
- **The graphics are taken away** (a telephone does it to a page that was put away): `DECK3D.lost`, `blind()`. three.js cannot begin again on the same page, so the game goes on in the plan and
  offers to reload; `anew()` writes the shift down and `goOn()` takes it up after the reload (`sessionStorage`). Tried by losing a WebGL 2 context; a WebGPU device goes the same way through three.js
  (`renderer.onDeviceLost`), which has not been tried.
- **A save that cannot be written** is said once (`SAVE.full`); a report is thrown out first to make room.
- **A ship or a deployment that cannot be read** is set aside under its key + `.bad` before the game begins with it (`SAVE.sift`, `sift()`), and taken back as soon as it can be read, for instance by the next version. It
  used to throw in `start()`: no menu, and no way out.
- **A picture of a model is made once for each image** (`texture` in js/glb.js), not for each texture of the file: the ships' files name one picture of 4096 × 1024 ten times (679 MB of textures, 478 MB since).
- Registered over https only: nothing is kept on localhost (`?sw` there, for the tests, `tests/app.spec.js`).

## The sound (11.1 and 11.2 built 2026-12-29 on the second PC, on the branch `sound`)
- **Real recordings only**, cut out of videos made on real carriers (DVIDS, public domain), of Wikimedia Commons (CC BY) and
  BigSoundBank (CC0). `assets/audio/SOURCES.md` names each: **a new sound wants its line there** (a test). 58 files, 6.0 MB.
- **Sites that ask programs to stay away are left alone**: Freesound and OpenGameArt altogether; BigSoundBank's files are
  downloaded by the user by hand.
- `tools/sound/build.py [names]`: which seconds of which source, how it is filtered, how loud; the sources are in
  `review/sound/raw` on the second PC (not in git). It writes the mp3s and `js/sounds.js` (`loop`: where a loop begins and
  ends; `at`: where in a single sound the thing itself happens).
- `SOUND.frame(G, menu)` once a frame reads the state: `wanted` (engines, rotors, tugs, elevators: loops at a place, the few
  heard best of each kind), `beds` (sea, ship, wind, masts, the hangar when it is looked into), `happens` (a stroke, a
  landing, one that goes around, chains). A landing's recording begins with the approach, so it is started before `eta`.
- In 3D the nearer the louder and the brighter, from its side; on the plan even and quieter. At 4x and 8x only the beds;
  paused or under a card the deck is still. Nothing before the first touch or while the page is hidden.
- **Loud at moments, not always**: the first balance had the sea as loud as a launch. `tools/sound/record.js` records scenes
  out of the running game in real time (not while the tests run), to be measured and listened to.
- **The sea is what is heard when nothing else is going on** (the user missed it in the first cut): the open sea, a rough one
  over it as `S.wx.sea` grows, the wash beside the hull, single waves against it (`nowAndThen`), rain and far thunder in a
  squall. The even noises — the wind, the ship's own hum — are kept low, they had covered it. **Then it was too loud in every
  scene**, not at a launch alone (the user): it is some 8 dB lower than that now. **A shore is not a sea round a carrier**
  (the user: "static and calm, small"): `ocean` in build.py runs the same water at half its speed in three layers, with the
  rush of a real ship's foredeck; a better recording from a ship at sea would be welcome.
- **An attack** (`attack`) is worked out from `S.raid`, as js/raid.js draws it: missiles that come in (the jets' full power,
  higher), the guns of that side, the ship's own missiles, rounds of the escorts, every blast once. A fire burns where the
  aircraft stands; a collision is steel on steel; a burst tire screeches.
- **What is large has a shape, not added bass** (the user of three attacks in turn: "flat", then of an octave laid under the
  guns and the blasts "you turned the bass up, it only made the quality worse"): a video camera pulls an echo up until it is
  as loud as the blow. `fall` in build.py lets it fall again and the level is taken from the first half second; the blasts are
  charges set off in a wood, with their own roll. They go out by a bus of their own (`heavy`) and push the rest down for a
  moment (`big`, `dip`); the limiter only holds what is left. Leave quiet between the blows.
- **The close-in guns fire nearly without a pause** while a missile is within their range (`RAID.open`), and are still in the moment there is none (`cease`).
  Guns are 30 % quieter since 2026-12-30 (the user, with the music under them): `gun`, `cannon`, `round` in `ONCE`.
- **Make the thing be heard, not its machine** (the user heard "metal scraping" and "one strange repeated sound"): the launcher's
  signal and the breech's clank are cut out; the close-in gun is made of the recording in which its 76 rounds a second are
  heard, over as many short reports (`phalanx`). `record.js` prints what was begun when.
- **Burning fuel is not a bonfire** (the user of the first fire: "a campfire by a river"): an engine's roar without its whine
  and the breath of a flame that catches (`fuel_fire`); no crackling wood.
- **The engines run up for seven seconds before a stroke** (`runUp`; the user missed them), if it is really about to go.
- **Alarms and clicks have a bus of their own** (`calls`): an alarm stops the clock and with it the deck, but has to be heard.
  Electronic alarms made by build.py, one for missiles, one for fire (the Navy's recorded gong was "a church bell" to the
  user; a hi-lo siren for the fire was "an ambulance": now a low horn; an alarm runs down with an echo, cut off it sounded broken), a
  buzzer for emergency fuel, a man overboard and an aircraft lost, ZZ in Morse code (the user's idea; lower and hoarser on the ship of the 1960s: `sounds` in a ship's file) for whatever else stops the clock: an urgent mission (`TOLD`).
  There was a boatswain's pipe, also as a shift began: the user did not like it (2026-12-29).
- **Chosen by the user out of several, 2026-12-29**: the menu's press (`click2`: a small switch, 0.09 s; an industrial switch that hummed
  for a quarter of a second was "strange") and a collision (`crash`: a container set down and a fork lift's metal, 0.8 s, short and
  dull; steel bars that fall rang). What is sent to listen to must not repeat or go on in silence: they took it for the sound itself.
- **What has propellers has a stroke, a landing and a pass of its own** (`…Props` in `ONCE`: all three out of an E-2D's launch,
  which the user chose for its landing too: the video's own landing was mostly wind in the microphone).
- **A helicopter's blades** (`blades` in build.py; the user: "no sound of blades at all"): the camera had evened the beat out under the
  turbine's whine and the rotor was as quiet as the sea; its own beat is brought out again and it carries 190 m.
- **What happens once is read ahead** (`ONCE`, as the deck begins to be heard; the guns when an attack is dealt): the first
  launch was silent when its file was only asked for as it went.
- **No number of a ship is in js/sound.js**: `DECK.of(S)` first, then her length (`DECK.BOW`), guns (`RAID.guns()`), missile boxes
  and `turrets` (`DECK.era.three`), who is the radar aircraft (`DECK.era.wing.eyes`). A ship with `turrets` fires single shots
  (`cannon`), a torpedo (`shot.torp`) is heard where it hits and not before.
- Settings: `PREFS.now.deck` and `PREFS.now.alarms`, anything from 0 to 1 (`LOUD` in js/save.js), are sliders (`slider` in js/menu.js; the
  user, 2026-12-29): as one is let go `SOUND.test(key)` plays a short sound as loud as it stands. The music's (`music`) is heard by itself; the voices' comes with them.
- **All of it together, measured** (11.5, 2027-01-02; loudness as BS.1770 has it, every part by itself as it comes to the limiter): a calm deck lies at -28, with the
  music at -28 and the sea at -38; a launch is at -14 in its loudest tenth, an attack at -15; the limiter takes 5 dB at most, in an attack. The alarms were the quietest thing in their own scenes
  (-27, and then a voice at -19): 3 to 4 dB louder now. **It is the calm music all else is set against** (the user): a voice is some 4 dB over it, the music goes down only a little under one (`mood === 'calm'`), a launch is 14 dB over it
  and no longer 18. All thirteen pieces are equally loud by themselves (-16.5).
- **On a telephone** (`SMALL`, by `PREFS.phone`) what is quiet is louder — music 4 dB, the sea 3.5, voices and alarms 2 —, for its speakers give nothing of what is low (the calm
  music lost 5 dB with all under 400 Hz taken away); the deck stays as it is. Its sounds are kept at 24 kHz: 66 MB in memory in place of 132. Measured on a telephone's page,
  not heard on a real one by me.
- **The files**: 6 MB of sounds, 2.4 of voices, 24 of music (128 kbps; a piece, 1.5 to 3 MB, is read when it is its turn).
- Under automation it is off; `?sound=1` turns it on.
- **The film of a lost ship** (`SOUND.film(t, LOSS.heard())`, 14.3, 2026-12-30; `founder` in js/main.js calls it, `frame` is not called while `LOSS.on`):
  js/loss.js says what there is to hear (fires that burn now, blasts, a fire that goes under, an aircraft that goes into the water), js/sound.js
  only how. No new recordings, no alarms, no engines, and no chains as an aircraft breaks loose (the user: "coins poured from hand to hand", nobody knows what it is). Measured second by second: the fires lie at the level of the piano, the blasts 15 dB over it, and from
  27 s on, with the name on the screen, the music is alone in front of the sea.
- Not done: no sound of the crews (hoses, carts) nor of a fire being put out; behind the main menu only the sea; a
  helicopter's start is its loop turned slower; aircraft of the 1960s have the engines of today's (the E-1B's radials the
  Hawkeye's turboprops), and their bridle is not heard.

## The music (11.3, built 2026-12-30 on the second PC, on the branch `sound`)
- **Thirteen pieces of our own** (`assets/music/SOURCES.md`: which take each is), made with ACE-Step out of melodies of our own and chosen by the user by
  ear out of some 400 takes. **All but the film's are one melody**, the main theme, on the same bars.
- **The user's rules**: the piano for what is calm or sad; the electric guitar for the main theme and the battles; calm pieces are ordinary music — nothing
  eerie (held strings that tremble, something like a choir), nothing merry; a battle is epic, never a comic chase.
- `MUSIC.wish(S)`: `battle` under an attack that is known, `fast` for a fire, a man overboard, emergency fuel, an urgent launch not yet off, else `calm`; the
  menu has the main theme and nothing else, round and round (the user, 2026-12-31: "anything but the main theme there is strange"). Up at once, down after `HOLD` seconds of the player's.
- **One piece takes over at the bar the other has got to** (the user: "smooth, in step with the melody"): `GRID` says each one's pace and where its first bar
  is; the new one is begun unheard 0.7 s before, brought into step by its playing rate and heard from a beat (up) or a bar (down) of the old one. The test
  asks for less than 0.06 of a bar. **A new piece of the theme wants its line in `GRID`**; it is measured, not guessed.
- **In the menu, a chase or a battle the next piece comes in over the last chord of the one before** (`flow` in `MOOD`, `OUT`, 2026-12-31; the user: "the music may end in the
  menu and there is no smooth change"): every piece dies away for 2 to 6 s, and the next was read only after that and a breath. Now it is asked for `EARLY` seconds before and begins on the
  beat at which the chord starts to fade. All of them end and begin on E minor (measured), so the chords go together. **A new piece wants its line in `OUT` too.** Calm pieces in a shift keep their breath.
- Played by elements of the page, not decoded whole (three minutes would take 60 MB); read when wanted, `V` is their version: raise it when a file changes, the
  game's own number does not matter. Not kept for offline before they have been heard.
- **A piece that something has stopped goes on by itself** (`again` in `frame`, 2026-12-30; the user: "no music after a restart"): the page hidden as one piece took over, a call or
  another program's sound left it paused, and it was waited for for ever. Looked for with random restarts, menus, ends of pieces and pauses: a restart alone was never the cause.
- The film of a lost ship (`LOSS`) has `lost.mp3`, as long as the film. Its other sounds: `SOUND.film`, see "The sound".
- How the takes are made (`tools/sound/music.py` and lists of jobs on the second PC) and all the user has said of each number is in that PC's memory.

## The voices (11.4, built 2026-12-30 to 2027-01-02 on the second PC)
- **Seven who speak**, each heard by one way: `boss` (the Air Boss, over the deck's loudspeakers: launches, fire, a collision), `paddles` (the landing
  signal officer, by radio: landed, bolter, wave-off), `marshal` (the approach controller, by radio: on hold, emergency fuel, diverted, no tanker),
  `bridge` (the ship's loudspeakers: into the wind and away, man overboard, no sea room), `combat` (by radio: missiles, torpedoes, urgent missions,
  how they went, an aircraft lost), `deck` (deck control, by radio: catapult or elevator out of order, engine fault, burst tire), `pilot` (three of them, dealt
  to the aircraft by their numbers: airborne, low on fuel, a hung weapon).
- **Only what the player may not have noticed and has not asked for is spoken** (the user, having played with the first cut, 2027-01-02: "the bridge speaks of the turn though I have just
  asked for it myself"): a catapult out of order and working again, aircraft that come in, the first of a group above all, a pilot who has just been launched; not landings on hold, nor landings. The bridge speaks of a turn
  only when it turns by itself (the crews' initiative).
  The radio's log goes on saying everything. One at a time: what is urgent goes first and breaks in, what has waited more than some
  seconds is dropped. At 4x and 8x the alarms and what the player should know (a catapult, a fault, a bolter), but no take-offs and landings (`PASSING`). A phrase never says anything that is not in the log, in the game's own words ("The words").
- **Put together of pieces**: what happened (`tools/sound/spoken.py`, two or three ways to say it that take turns) after an aircraft's number, and **the number out of single
  digits** (the user), each recorded as it is said at the beginning, in the middle and at the end of a number. So any number can be spoken.
  The digits run into each other a little (`GAP`, `tight`): with the silence around them "everybody says them with too long a pause". **Nine is "niner"**, as on a real radio: through
  ours the user took 309 for 305.
- Made with Ming-3.0-tts-0.5B (MIT) by `tools/sound/voices.py`: each speaker is made up from words and cloned from one phrase of the model's own; nobody's voice
  is copied. Heard again by Whisper, a wrong one is made anew. The channel (radio, loudspeakers) is our own filter.
- **The cast** (the user, 2027-01-02, by ear out of 46; `CHOSEN` in `voices.py`): `boss` an old captain, deep and heavy ("it is more logical that the boss is older"),
  `paddles` a man in his thirties, `marshal` a calm woman with some noise on the line, `bridge` an old calm Briton, `deck` a chief petty officer heard badly, over
  the engines on deck (`air`: how bad each one's radio is), `combat` a gruff officer **a little afraid** ("he speaks so calmly of missiles that fly at us"), the pilots
  `young` (self-satisfied), `woman` (lively), `veteran` (dry). A voice is made up in the mood it has to have: a calm one pushed up and sped up, then cloned, spoke "like
  a robot" (the user).
- The user's taste, from Earth Fleet's five rounds: lively, not monotonous; no whispering, no panic, no shouting, not too fast. Alike in manner, but
  other voices than that game's.
- **In the game** (`js/voice.js`, 2027-01-02): what is spoken is read out of the radio's log (`VOICE.of(S, line)`, `LINES`: what a line looks like, who, which phrase, how much it
  matters: 3 stops the clock and breaks in, 2 waits its turn, 1 is let go when somebody else speaks). **A new line of the radio that matters wants a line there**, a new
  alarm above all (a test), and **who changes the words of the log looks there too**. Not in the log: a launch window that opens, an approach (`FINAL` s before the
  ramp; `GROUP`: the first after a while is told by the controller), an attack that is over (`sees`). `asked` knows what the player did: the bridge is heard only when it turns
  by itself. By measure somebody speaks 5 % of a calm shift at 1x and 10 % of one with everything going wrong.
- **A mission is told by its name as it ends** ("Strike mission successful"; the user: "mission successful" alone "sounds as if the player had won"): `DID` in js/voice.js, `MISSIONS` in
  spoken.py. A new kind of mission wants three phrases (a test).
- **How loud** (the user of the first balance: "really much louder than everything else"): measured as loudness (BS.1770), the game lies at some -24 between two blows and -16 in its
  loudest tenth; a voice is at -26 on a calm deck and at -20 beside an engine (`SPEAK`, by `SOUND.din`: "the launch window is open" was "very loud over calm music"), an alarm at -20 (`LOUD`, `vol` of `RANK`), over a deck and a music that go down under it. Understood so even under an attack (Whisper).
- **The files** (`assets/voices/`, 2.2 MB, `SOURCES.md`; `js/voices.js`): one a speaker, its pieces one after another; `tools/sound/voices.py pack` writes both out of the
  recordings on the second PC. The radio's hiss is a piece of its own, a loop under the whole message: in every piece one would hear where a number is put together.
  The files have a version of their own (`V` in js/voice.js).
- Settings: `PREFS.now.voices`. The music is lower under a voice. `tools/sound/record.js <folder> talk`: landings and an attack with voices and music, to be measured.
- Parts, a stop after each: **1** the cast, by samples (done); **2** all the lines and digits (done); **3** in the game (done); **4** the balance (done). **Finished 2027-01-02**: the user likes it, in main.

## Statistics (13.1, built 2026-12-29)
- `deckops.stats` (`SAVE.stats`): `{ ships: { now: {…}, 60: {…} }, last: [20] }`, common to all the player's ships. A shift is counted once, as
  its end card comes (`count` in `js/main.js`), a deployment's that was given up in the middle too; lessons and shifts in which
  nothing flew are not. Counting began with this version: nothing is made up for what was before, but the longest row of landings and
  the deployments are read from the ships' files (`HOME.career`).
- The rules count for it `S.sorties` (launches by type) and `score.stopped` (missiles).
- A new number is a line in `ZERO` and one on the page. A record is told on the end card once there are three shifts to compare with.

## The daily shift (13.2, built 2026-12-29)
- **A day is a number** (days since 1970-01-01; `today()` in `js/main.js`, by the player's own calendar; `?day=N`). `DAILY.of(n)` says seed, ship,
  length, incidents and sky. Whoever changes how a day is dealt (`SCENARIO`, `DAILY.of`, a third ship) changes today's shift for whoever has
  an older version: no harm, only their results are not of the same shift.
- Monday nothing goes wrong, Sunday everything (`WEEK`); the ships take turns.
- `G.daily`: the day the shift belongs to, also one that was left and is gone on with later; `G.own`: what was chosen for a shift of one's own.
  "Single shift" has both (`data-mode`: Custom, Daily; Surge and Sandbox come beside them).
- `deckops.daily`: for each of the last 60 days `{ first, best, tries, par, beat }`; the first try is the first shift that was *finished*. The
  handler's score is worked out once a day, behind the end card or the menu.
- Achievements `week` (seven days) and `beat` (more points than the handler): `H.daily`, told by `TOUR.taught` as the lessons are.

## Surge (13.3, built 2026-12-29)
- `SCENARIO.surge(seed, era)`: a day of two launches; `S.surge = { rs, hull, wave, gone, why }`, and `SURGE.step(S)` (out of `tick`, twice a second)
  makes the rest: two launches are always seen ahead. From the third on they are 750 s apart, 25 less each time, never under 420 (`PACE`).
- **It ends** with three aircraft that missed a launch of the plan (urgent ones do harm enough) or with the ship at 0: a hit 14, a fire 8, a
  collision 6 (`HARM`). What counts is how many were launched; there are no points (`score.max` means nothing here).
- An aircraft is booked for a launch while it still flies another (`MISSION.book`, `ready` guesses when it can be fit again). Who was lost or
  diverted is replaced from shore after four minutes (`SIM.arrive`). Urgent launches have events of their own in between, so **a launch's
  number is `SIM.no(ev)`, never `ev.n`, wherever it is told**.
- What goes wrong grows by the launch (`level`: 0 … 3): incidents, faults, calls, from the eighth on a second threat.
- For the handler, only in a surge: nobody waits for a later launch on the landing area or on a catapult others need, and the waist
  catapults are used when both tracks of the bow are stood on.
- Measured (the handler, eight seeds a ship): 12 to 64 launched, 37 in the middle, in 33 to 109 minutes of the deck's time.
- `G.surge`; `STATS.surge(T, era)` the record; the achievement `surge` (50 launched).

## The sandbox (13.4, built 2026-12-29)
- `SCENARIO.sandbox(seed, era, { wing, night, rain })`, `S.box = { rs }`. The aircraft are chosen by type (`G.wing`), as many as find room
  (`SANDBOX.most`): on deck, in the hangar, then in the pack and on the bow.
- **Free flights** are events that are always open (`ev.box`): everybody aboard is listed for one (`step`), so whoever is put on a catapult goes, comes
  home after ten minutes (`STAY`) or when called (`a.home`), and is listed for the next. A helicopter waits for "Take off". Such events have
  no tab and no place on the time line. Urgent calls and planned launches (`SURGE.make`) may take whoever is only listed for a free one.
- `ACTS`: the buttons, in the launch panel (`data-box`; tab 0). `can` says why one does not work now, `act` does it. With nothing selected
  that will do, one is picked. A new incident of the game wants a button here.
- The clock does not stop for what the player has asked for; nothing is counted (`count` in `js/main.js`), nobody is named the spare.

## What the interface answers to (14.5.2, built 2026-12-31; tests/interface.spec.js)
- **An alarm is not thrown away by a reflex**: for 0.7 s after the game has stopped itself (`stopped`), Space and the pause button do nothing (`pause` in js/main.js; not under `?noloop`).
- **What goes wrong without stopping the clock** (a wave-off, a missed launch: a `bad` line of the radio) is said over the deck, too (`news`); a telephone's radio button counts what has not been read (`G.unread`).
- **The last order is taken back** (`undo`): Ctrl+Z, or X with nothing selected, on a touch screen a button for some seconds and as long as the game is paused. While the clock stands the state is put back as it was, whole
  (`SAVE.pack` before each order); else the aircraft are told again what they had been told before, or stop. It holds for 20 s.
- **The labels in 3D are picked** like the aircraft they belong to (`el.box` in `settle`, asked first in `DECK3D.pick`). With nothing selected a finger within 22 px of an aircraft means it (`near`, on the plan and in 3D).
- **The wheel enlarges the plan and the map about the pointer, a drag moves them** (`mouse` in `wire`); a press that has moved is no click.
- **Numbers on the plan stand on plates** of the aircraft's color and are at least 9 to 10 px, as large as two side by side leave room for; names are at least 9 px; both grow with the Text setting (`least`).
- Larger text (`body.large`): the panels at the foot are higher, the plan keeps clear of the wind's panel, in a low window the radio has one line. Landing numbers on the air plan are written where there is room for them.
- **"To catapult"** (14.5.5; the button, key C; Shift+C queues it): each that is selected goes to the catapult that suits it best (`HANDLER.catapult`: queue, a clear way, out of order, a landing near), several to different ones. Still one order by the player.
- **A paused game that has not been touched for 2.5 s is drawn 8 times a second** (`REST`, `touched` in js/main.js), at once in full when it is; not in a lesson, where something always beats.
- **Progress goes into a file and comes back** (Settings; `SAVE.all`, `look`, `restore`): everything but the settings and the reports. Before it replaces anything it says what the file holds.
- The end card's buttons stand in a `footer`; on a telephone it stays at the foot.

## Signs on the deck (8.3, built 2026-12-28)
- **One word for both views** (`js/signs.js`, pure): `SIGNS.of(S, a)` says what stands over an aircraft — an icon, its
  tone, a time, how far the work is, or its fuel and weapons as bars —, drawn by `BOARD.drawAircraft` as a small
  plate and by `js/deck3d.js` as a label. A new state is added there, and its drawing to `js/icons.js` (a test asks
  for every one through four days).
- **Yellow is now** (the user, 2026-12-28): an aircraft listed for a later launch than the one the deck works for
  (`SIGNS.later(S, a)` → which) is hollow with a yellow edge and the launch's number at its nose; in 3D its label is dimmer
  with that number.
- **Where an aircraft is served** (`SIGNS.serves(S, a, place)`): with one chosen that wants fuel, weapons or a repair,
  the places where it gets them are filled, the others only outlined — the color still says whether it can go.
  A hung weapon fills the deck's edge, a major fault the elevators.
- **Labels in 3D do not lie on each other** (`tag` asks, `settle` places): by rank — what is chosen, pointed at or
  about to collide, a fire, what is wrong, what waits, the rest —; one that finds its place taken goes up over it,
  a line down to its aircraft, or is left out after four steps. Nothing is written under a panel; the chosen and
  the burning one are moved beside it. `rank` 0 and 1 are always written.

## The models made in Blender (built 2026-12-27 on the second PC; wait for the user)
The user compared the F/A-18E written as formulas with the same aircraft made in Blender, chose Blender, said to
finish it and go on to the other models (7.3), looked at those and asked for changes, twice (both lists are in
the status at the top). All of it is built, saved and shown in the showroom, and pushed when the user said so — **but the suite and
Prettier were not run before that push** (the second PC has no Docker and no Node: run `tools/format.ps1` and
the suite on the first PC — `js/glb.js`, `js/show.js`, `tests/models.spec.js` and `tools/preview.spec.js` were
written by hand in Prettier's style). What was run there: the eight tests of `tests/models.spec.js`, as they are
written, in the browser's console through a small stand-in for `require`, `test` and `expect` — all passed;
`tools/preview.spec.js` and the rest of the suite not at all.

**A model is a script that drives Blender**, not a hand-made file: do not edit a `.blend` by hand and expect it
to last, the next build makes everything anew.
- `tools/blender/lib.py` — what every model shares: the mesher (`Mesh`: `loft`, `spin`, `tube`, `path`, `ball`,
  `box`, `plate`, `take`, `turn`, `move`, `obj`; a face may carry uv of its own; `sides(r)` gives a thin bar
  fewer sides), materials, booleans and bevels, `wheel` (the tire is a shape, the hub's bolts a 256² picture —
  `hub_material`), `hard` (a hard point), poses, `join`, a fuselage as sections that are unions of shapes
  (`outline_of`, `hull`), wings (`wsect`, `panel`, `onchord`, `hinge`), `shade` (ambient shadows baked by Cycles
  into the corners' colors, `COLOR_0`; not on a part that carries words, nor on one a model names in `UNSHADED`), the atlas and the skin in layers (`skin_begin`, `skin_mark`,
  `skin_emblem`, `skin_end`, `skin_material`; see "The skin" below), the letters (`write`), the plates that
  carry them (`plate_on`, `decal_obj`) and the words the game writes anew (`glyph_image`, `letters`,
  `words_obj`), `shot` (a picture to look at), `save`.
- `tools/blender/overlay.py` — not part of a build: a drawing laid over an orthographic picture of the model
  (`load`, `shoot`, `overlay`, `section`), to compare the two view by view. **Do it for every aircraft that has
  drawings, before showing it**: the A-6A took four cuts because its lines were read off a drawing by eye.
- **How a model of something real is made** (the user, 2026-12-28, after the E-1B, which was right at its first
  showing: "a very effective method" — keep to it for whatever has a real pattern: aircraft, helicopters, ships):
  1. **Find a drawing with its views and printed dimensions** — a maker's or a service's general arrangement
     is best — and note where it is from and its license. It is looked at in the browser and kept as a picture
     in `review/` (not in git); nothing is downloaded without the user's word.
  2. **Find its scale from a printed dimension**, and what that dimension is measured along (the E-1B's length
     is along the fuselage's own line, its heights over a ground that slopes under it). Then **cut each view
     out with a grid in meters over it** (a mapping from meters to the drawing's pixels for each view) and
     read the lines off as numbers: the top and bottom of the body by station, half widths, where the wing's
     edges are, the fins, the wheels. If it stands tilted, read it level and turn it in the last stage.
  3. **Write the model from those numbers**, build it bare (no marks, no paint: it takes seconds), and **lay
     the drawing over it in every view** with the same mappings (`overlay.shoot`, `overlay.overlay`): from the
     side, from above, from ahead; folded too, if the drawing shows it folded. A view from above wants the
     level build (the points are on the camera's rays).
  4. **Correct to the overlay, not to the first reading**, and build again until the lines lie on each other.
     Where two views of one drawing disagree, say which was believed and why. What moves as the drawing shows
     (a fold, a leg) can be worked out from it: the E-1B's hinge is the turn that takes three corners of the
     spread panel to where they are drawn folded.
  5. Only then the marks, the paint, the stance, the file — and the overlays go to the user with the pictures.
- `tools/blender/build.py` — `MODELS` says which files make a model; its head says how to run it (in the open
  Blender over the MCP connection: `load("mh60s")["build"]()`, then `["save"]()`; headless was never tried). The
  files are run in one namespace, the library first; a model's own file sets `COLL` (its name: the collection,
  `assets/src/<name>.blend` — not in git, a build makes it anew — and `assets/models/<name>.glb`), `L`, `STAGES`, `POSES`, and what it wants of `HIDDEN`
  (parts a pose hides), `GHOSTS` (what casts no baked shadow), `SHOW` (what can be taken off), `TINTS` (materials
  that can be painted anew), `LOADOUTS` (sets of stores by hard point). A build takes from under a second (the
  crew) to 20 s (an F/A-18).
- **Axes** (decided): the scripts are written in model space, as `js/airframes.js` is (x forward, y up, z to
  starboard, stations `s` aft of the nose); in Blender a point (x, y, z) stands at (x, −z, y) — the nose to +X, port
  to +Y, Z up — and the exporter's +Y-up turns the file back into model space.
- **What a file tells the game**: every part is a node by its name, its origin is its pivot, and nothing is turned
  or scaled in the file. A node's `extras`: `axis` (model space) and, for a part that slides, `slide` — a pose's
  number is then meters along the axis; a hard point has `hard` and `roll`, a store `hang`, the part `names` its
  `words`. The scene's `extras`: `poses` (degrees by the kind of part — its name without the last L or R — or by
  its whole name, which wins), `hidden`, `show`, `tints` (hex strings by material and by name), `hard` (the hard
  points' names), `loadouts`.

| Model | Files | Triangles | Parts | What it has |
|---|---|---|---|---|
| F/A-18E | `fa18e_finish`, `_body`, `_wings`, `_cockpit`, `_gear`, `_stores`, `_paint`, `_marks`; 2.2 MB | 26 606 | 23 + 11 hard points | **its lines are a drawing's since 2026-12-29** ("The F/A-18s against a drawing" below); one skin for the fuselage (every section a smooth union of the core, the deck, the nacelles and the extensions), **an intake that is a box of its own with a lip that leans back and outward**, booleans for the cockpit's tub and the wheel wells (with their insides), a windscreen that begins as a shallow wedge at station `CAN_S0` (about 24° in the side view — the user found a steeper start abrupt), true wing sections, bevelled edges on what moves, nozzles of petals, three pylons under each wing and one on the center line, a 2048² atlas in layers, `names`; skin `cag` |
| F/A-18F | `fa18f` + the E's; 2.3 MB | 27 782 | 24 + 11 | the E with a second seat: a longer canopy, low over the rear seat and run into the spine by a long fairing (the user found the first one bulbous and cut off short), a second panel and seat set lower, `wso` whoever sits there |
| EA-18G | `ea18g` + the E's; 2.3 MB | 28 214 | 24 + 9 | the F with the receivers' pods on its wingtips in place of the rails (no `tip` hard points), more aerials, a dome on the spine, no gun |
| F-35C | `f35c`; 1.1 MB | 11 122 | 21 + 6 | **its lines are a drawing's since 2026-12-29** ("The F-35C against a drawing" below); 15.6 × 13.1 × 4.5 m (9.5 m folded): intakes with lips of their own that lean back from their outer corners; a nose and a body with the intakes' trunks at its sides (`hull`) and a rounded spine on its back that carries the canopy's line aft to the nozzle (`S_top`, `S_hw`; `F_top` is the shoulders beside it, `back(s)` the center line's height — the user found a flat back wrong), a dark tinted canopy with nobody seen under it, whose glass ends on the spine in a shallow point (`CAN_TRI`: from above a chevron about five times as wide as long — the user found a longer one too sharp, twice — the skin beside it in the canopy's own surface), outer panels that fold up (`wingL/R` with `ail`, `slat2` and the hard point `out`), `flap`, `slat`, `stab` that turn whole, canted fins with `rud`, `noseGear`, `gear`, `hook`, `pylons` that come off (`SHOW`) with `in` and `mid`; sets `clean`, `missiles`, `strike`; dark gray with lighter edges, low-contrast marks |
| E-2D | `e2d`; 1.1 MB | 11 064 | 15 | **its lines are drawings' since 2026-12-29** ("The E-2D against drawings" below); 17.6 × 24.6 × 5.6 m (the propellers' 10.7 m folded): `dome` — the dish, turns about its mast; `propL/R`, eight blades each; `wingL/R` fold aft along the fuselage onto their leading edges by one turn about a tilted axis (`wing_fold`, as the helicopter's blades), with `flap` and `ail` on them; four fins; `noseGear`, `gear`, `hook`, `names`; its own atlas layout and `uv_of` |
| F-4B | `fa18e_cockpit`, `f4b`; 1.4 MB | 14 248 | 24 + 13 hard points | the first of the 1960s' wing (see "The 1960s" below), **its lines a drawing's since 2026-12-29**: 17.75 × 11.71 × 5.0 m (8.2 m folded); a nose, a body with a trunk at either side that becomes an engine, a tail that runs on over the two nozzles (three skins of `hull`); `wingL/R` — the outer panels from 4.06 m out, leaning up 10.5°, their leading edge a step forward, folding up — with `slat2`; `slat`, `flap`, `ail` on the inner wing; `stabL/R` leaning down 23° and turning whole; `rud`; `canopy`, `canopy2`, `pilot`, `rio`; `gearL/R` fold inward, `noseGear` aft; `hook`; `pylons`; sets `fighter`, `strike`, `ferry`, `clean` of the stores of its own time |
| A-6A | `fa18e_cockpit`, `a6a`; 1.4 MB | 15 121 | 28 + 5 hard points | 16.69 × 16.15 × 4.97 m (7.7 m wide and 6.2 m high folded), **standing nose high** (2°): an egg of a radome, black as it was then, a low bubble of glass over two seats side by side (`pilot` to port, `bn`), a great bent fueling probe ahead of it, a keel under the nose with an engine at either side of it — its intake a tall oval that leans against the keel, top outboard, and leans back, with a thick lip; its nozzle under the wing —, the wing's root run forward over the trunk, a back that stays high to the fin and an underside that rises to the tail; **`wingL/R` — the outer panels from 3.86 m out, folding up and inward 118°** — each with `slat2`, `flap2` and the two leaves of the brake at its tip (`brakeUp`, `brakeDn`); `slat`, `flap` on the inner wing, no ailerons; `stabL/R`, `rud`; **`canopy` slides aft** (a pose gives meters); `noseGear` with the launch bar `bar`, `gearL/R` (hidden in flight), `hook`; `pylons`; hard points `inL/R`, `outL/R`, `center`; sets `strike`, `heavy`, `ferry`, `clean`; **its atlas is 92 px a meter** (`KX`), the wing being too long for 110 |
| EA-6A | `fa18e_cockpit`, `ea6a`, `a6a`; 1.4 MB | 15 385 | 28 + 5 hard points | the A-6A sent to jam radars (`VARIANT` "E"): 16.9 × 16.15 × 5.25 m with the receivers' pod on the fin's top; the same parts, places and poses; more aerials; sets `jamming`, `escort`, `clean` of `jampod` and `tank370`; the squadron WRYNECKS, number 613, the fin's cap dark red and white |
| A-4E | `fa18e_cockpit`, `a4e`; 1.3 MB | 12 911 | 22 + 5 hard points | 12.22 m long (13.26 m from its probe's tip to its fin as it stands), 8.38 m across, 4.59 m high: **a small delta that does not fold, standing 6.5° nose high on long legs**; a short dark radome, a bubble over one seat (`pilot`), an intake high on either side behind the cockpit with a red lip, a fueling probe along the starboard side of the nose; `wingL/R` — the whole wing from the body's side (0.62 m) out — each with `slat` (**it slides**: open on deck by its own weight, shut in flight), `flap` (a split flap under the wing), `ail`; `stabL/R`, `rud`; `brakeL/R` on the body's sides; **`canopy` opens upward about its rear**; `noseGear`, `gearL/R` (hidden in flight), `hook`; `pylons`; hard points `inL/R`, `outL/R`, `center`, each with a `pitch`; sets `strike`, `bombs`, `tanker`, `clean`; **its atlas is 150 px a meter along and 115 up** (`KX`, `KY`) |
| E-1B | `e1b`; 1.2 MB | 11 976 | 15 | 13.56 m long along its own line (13.65 m from nose to fins as it stands), 22.04 m across (9.4 m folded), 5.05 m to the radome's top: **the eyes of the 1960s' wing, standing 3.76° nose high**; a short round nose with dark glass (nobody is seen), a radial engine in a long nacelle on either wing with `propL/R` of three blades, **`radome` — the great fixed housing over its back, an airfoil from the side and an egg from above; a part and a material (`dome`) of its own, which nothing turns** — on a long fairing, two posts and a strut over either nacelle, its tail resting on a fin in the middle; a tailplane that rises to a fin at either tip; **`wingL/R` — the outer panels from 4.2 m out, folding aft about one leaning hinge to lie beside the fuselage on their leading edges, tips by the fins** — each with `flap` and `ail`; `noseGear` (two wheels), `gearL/R` (hidden in flight), `hook`; a small wheel under the tail; `names`; no hard points and no stores; **its atlas is 120 px a meter along and 110 up, the top view taking the wing whole** |
| SH-3A | `figure`, `sh3a`; 1.5 MB | 17 081 | 15 + 2 hard points | **the sub hunter of the 1960s' wing, in a helicopter's frame: the mast at x = 0**, the nose 5.09 m ahead of it; 16.69 m of fuselage, a rotor of 18.9 m, 5.13 m to the top of the rotor head's dome (the tail rotor's tip is higher still: 5.5 m at rest); a boat's hull with a chine and a step, a float on a stub at either side with two wheels under it and a small wheel under the step; two engines side by side over the cockpit, the gearbox's hump behind them; `rotor` (its shaft leans 2.5° forward) with `blade1`…`blade5`, each on its own hinge — **folded, the first stays aft and the other four lie beside it over the boom** —, **`pylon` — the tail from station 14.43, folding forward to starboard about an upright hinge (150°: 14.4 m long folded)** with `tailRotor` (five blades, on its port side) and the tailplane (to starboard only) on it; **`door` — the cargo door to starboard, slides aft** (a pose gives meters); `gearL/R` swing aft and up, the wheels half sunk in the floats; `glass`, `crew` (two pilots; can be taken off), `names` (`number` 2 places, `squadron` 8); hard points `strutL/R`, sets `torpedo`, `clean`; **its atlas is 120 px a meter both ways, the side view 5.2 m high** |
| KA-3B | `fa18e_cockpit`, `ka3b`; 1.6 MB | 18 452 | 23 | **the tanker of the 1960s' wing, and its largest aircraft**: 23.35 m from the probe's tip to the fin as it stands, 22.1 m across (14.7 m folded), 7.0 m to the fin's top (5.4 m with wings and fin folded); **standing 4.5° nose high**, a true turn as the A-4E's; a deep slab-sided body with a black radome, a framed cabin for the two seen (`pilot`, `bn`; can be taken off) that runs into the back, a fueling probe along the port side of the nose, a wing on the body's top swept 36° with an engine in a pod under either side on a pylon that sweeps forward; **`wingL/R` — the outer panels from the joint 7.3 m out at the leading edge and 6.35 m at the flap's line, folding up and over 157° about a hinge square to the leading edge, to lie over the inner wings** — each with `slat2` and `ail`; `slatL/R` on the inner wing (**they slide**, open on deck, shut in flight), `flapL/R`; **`fin` — from 2.66 m over the fuselage's line up, folds 80° to starboard over the tailplane (pose `stowed`)** with `rud` on it; `brakeL/R` on the body's sides; `noseGear`, `gearL/R` (hidden in flight), `hook`; `glass`, `names` (`number` 3 places, `squadron` 9, `ship` 10); no hard points and no stores; **its atlas is 92 px a meter along and 118 up, with the undersides of the wing, the pods and the tailplane in blocks of their own at 40 px a meter** |
| Weapons, 1960s | `ordnance`, `ordnance60`; 0.4 MB | 5 968 | 10 | `stand` with `sparrow`, `winder`, `mk82`, `bombs3` (three on a rack for one pylon), `tank370`, `tank600`, `jampod` (the pod that jams radars, a windmill on its nose), `buddy60` (the pod a tanker fuels others from), `torpedo` (2.59 m, its parachute packed on its tail: 2.86 m); nothing moves |
| MH-60S | `figure`, `mh60s`; 1.3 MB | 16 182 | 13 | **its lines are the UH-60's drawing's since 2026-12-29** ("The MH-60S against a drawing" below); the game's frame (`TYPES.mh60`: the mast at x = 0), the nose 4.66 m ahead of it; 15.44 m of fuselage, 3.76 m to the top of the rotor's head, 5.13 m to the top of the tail rotor's circle; `rotor` and `tailRotor` to spin about their shafts, `blade1`…`blade4` on the rotor, each on its own hinge (pose `folded` lays them aft along the tail), `stab`, `doorL`/`doorR` that slide (the cabin's door begins at the main leg, the gunner's window ahead of it), `glass`, `crew` (two pilots), an atlas of its own in layers, `names` |
| Tractor | `figure`, `tractor`; 0.5 MB | 5 940 | 8 | 3.2 × 1.66 × 1.0 m; four wheels that turn, `bar` (the tow bar, 4.5 m, swings at the hook), `driver`, `names` (its number); plain colors and baked shadows, no atlas |
| Deck crew | `figure`, `crew`; 0.1 MB | 2 576 | 9 | one figure 1.8 m tall: `body`, `armL/R` → `foreL/R`, `legL/R` → `shinL/R`; poses `stand`, `walk`, `walk2`, `work`, `signal`, `point`; the material `shirt` in seven colors (`TINTS`) |
| Weapons | `ordnance`; 0.5 MB | 7 372 | 12 | the armory: `skid` with `handle`, `bomb1`, `bomb2`; `rack` with `aam`, `aam2`; `stand` with `tank`, `buddy` (the tanker's pod), `jammer`, `harm` — each store a part of its own, lying along x through its origin |
| Hangar | `ordnance`, `hangar`; 2.8 MB | 34 782 | 5 | what stands about in the hangar, in the ship's own frame: `marks`, `walls`, `stores`, `works`, `truck`; clear of the bays, the lane and the elevators' doors |
| Ship | `ship`, `ship_island`, `ship_paint`; 2.9 MB | 18 503 | 23 | 333 × 81.5 m, the deck 19.5 m above the sea; in the deck's own frame (see "The ship"): `hull`, `deck`, `island` with `radar` and `radar2`, `liftE1`…`liftE4` that slide, `jbdC1`…`jbdC4` on hinges, `shuttleC1`…`shuttleC4` that slide, `wire1`…`wire4`, `rails` (rails, ladders and nets: flat faces with a see-through picture), `names` (`number` 2 places, `ship` 10) |
| Ship, 1960s | `steel`, `ship60`, `ship`, `ship_island`, `ship_paint`, `ship60_island`; 2.9 MB | 18 062 | 26 | 295 × 72.9 m, the deck 16.5 m above the sea, the hangar's deck 9 m under it (see "The 1960s"): today's ship's scripts with numbers of her own (`OWN`) — `hull`, `deck`, `island` with `radar` (a flat frame of bars over the bridge) and `radar2` (a dish on a foot), `liftE1` in the middle of the deck (a slab in a well), `liftE2` at the port edge, `liftE3` at the starboard edge ahead of the island, `jbdC1`…`jbdC3`, `shuttleC1`…`shuttleC3`, `wire1`…`wire4`, `rails`, `names` (`number` 2 places: 54; `ship` 10: HALVARD), **`gun1`…`gun6` and `crane`, which turn about an upright axis**; horns ahead of the bow catapults; an island of her time: a leaning oval funnel with a black cap (the material `stack`), a mast of three legs, two bridges, a crane behind it |
| Hangar, 1960s | `ordnance`, `hangar60`, `hangar`; 2.9 MB | 36 472 | 5 | what stands about in her hangar (x 40…222, 27 m wide, its deck at −9), in her own frame: the first hangar's parts by the same code (`ROOM`), clear of her two doors and of the place the middle elevator comes down on, which has red and yellow round it |
| Destroyer | `escort`, `destroyer`; 0.4 MB — and from near by `near`, `steel`, `escort`, `destroyer` → `destroyer_near.glb`; 2.0 MB | 6 038 / 17 786 | 4 (5 near) + 17 places | 155 × 20 m, the first of the escorts (see "The escorts"): `hull`, `radar1`, `radar2` that turn, `names` (`number`, 2 places, on either bow; `ship`, 10, across the stern), from near by `rails`; `gun1`, `ciws1`–`2`, `cell1`–`8`, `stack1`–`2`, the lamps `mast`, `port`, `starboard`, `stern` |
| Cruiser | `escort`, `cruiser`; 0.4 MB — near 2.1 MB | 6 950 / 19 444 | 5 (6 near) + 18 places | 173 × 21 m: a gun at either end (`gun1` forward, `gun2` aft), two fields of cells, two funnels, two masts of three legs, `radar1`…`radar3`; number 58, KELVARY |
| Frigate | `escort`, `frigate`; 0.3 MB — near 1.7 MB | 4 986 / 14 296 | 4 (5 near) + 11 places | 135 × 17 m: one gun, one field of cells (`cell1`–`4`), one close-in gun on the hangar, one funnel, a closed mast with `radar1` turning on its head; number 74, MERROW |
| Supply ship | `escort`, `supply`; 0.5 MB — near 2.3 MB | 7 522 / 21 684 | 4 (5 near) + 7 places | 230 × 32 m, the deck 10 m over the water: the house, the funnel and a helicopter's deck aft, three stations she fuels from (posts, a beam, arms with hoses), pipes and a walk along her deck, two cranes; **no `gun` and no `cell`**, `ciws1`–`2`, `stack1`; number 12, ORLEN |
| Escorts, 1960s | `escort`, `escort60`, then `destroyer60`, `cruiser60`, `frigate60` or `supply60`; 0.4–0.5 MB — near 1.7–2.3 MB | 6 094–7 622 / 15 194–20 912 | 4–5 (near one more) + places | read "The escorts of the 1960s" below: a missile destroyer (133 m, 22 HOLLIN), a missile cruiser (163 m, 19 ASTREY), an old gun destroyer in the frigate's place (119 m, 84 WENDRY), an oiler (200 m, 43 BRISKA) |
| Port | `escort`, `port`; 2.2 MB | 33 836 | 6 + 4 berths + 20 lamps | in the ship's own frame (see "The port"): `ground` (the quays, the yard, the hills), `port` (all that stands still, the woods too), `crane1`…`crane3` whose tops turn, `brows` (the stairs to her hangar; can be taken off); `berth1`…`berth4`, `lamp1`…`lamp20` |

- **The ship** (7.4, built 2026-12-27: a first cut, waits for the user):
  - **Her frame is the deck's**, not a model's about its middle: x from the stern (0) to the bow (333), z = the
    deck's y (starboard positive), y up with the flight deck on y = 0. So an aircraft `SIM` has at (x, y)
    stands on the model's (x, 0, y). The sea is 19.5 m below the deck (`SEA`), the hangar's deck 10.5 m
    (`HANGAR`); both travel in the file (`scene.extras.sea`, `.hangar`; `EXTRA` in a model's script), and so
    does her waterline for the sea's wash and wake (`.waterline { outline: [[x, half breadth], …], stern, stem }`
    — `HB_AT` in `ship.py`; the showroom had a table of its own).
  - **The deck is not drawn twice**: `tools/blender/deck.json` is `js/deck.js` as numbers — the edge, the
    landing area, the nodes and ways, the catapults, the elevators, the island. `tools/deck_json.js` writes it
    (`node tools/deck_json.js` inside the image) and a test fails while the two differ: **after any change to
    `js/deck.js` write the file anew and build the ship again.** On the second PC (no Node) it was written
    through the game's page in the browser.
  - **The hull** (`frame_at(x)`): one frame of 23 points every 3 m and at every corner of the deck's edge —
    the keel, each side up from the bottom's turn to the deck's edge — lofted into one skin; amidships the
    side stands straight (half the beam 20.4 m at the waterline) and the deck overhangs it on a sloping
    underside, forward the side flares out to the deck. Booleans cut the hangar (x 52…250, 30 m wide, 7.4 m
    high), a pocket for each elevator and a door from each pocket into the hangar. The black band at the
    waterline and the red under it are faces of their own.
  - **The flight deck is one flat layer** (`surface`): the outline and every marking go into one constrained
    triangulation (`mathutils.geometry.delaunay_2d_cdt`) and each triangle takes the material of the last
    marking it lies in — so a line is geometry with a sharp edge at any distance and nothing lies on top of
    anything. `markings()`: the edge's white line, the landing area (its edges, the center line, the foul
    lines in red and white, the ramp's stripes), red and yellow round each elevator, a catapult's track with
    its slot and the pit its deflector lies in, the wires' sheaves. An elevator's platform is made the same
    way, so the lines run on over it.
  - **Its materials**: `deck` is a 2.4 m tile of non-skid (color, roughness and metal, relief; an eye to
    chain an aircraft to in its middle) on the first uv; the paints (`white`, `yellow`, `red`, `track`, …;
    `PAINTS`) are plain colors. All are worn by **one gray picture over the whole deck** (4096 × 1024 on the
    second uv; `wear_image`: rubber where they land, the ways the aircraft taxi — drawn from the graph's
    edges — the catapults' burns, stains where they park), said in the file as an aircraft's wear is:
    the occlusion's picture (with `texCoord` 1) and the material's `wear`.
  - **She is closed but for what the deck lies on** (2027-01-02; a test): a boolean had left out a bent face where the side flares out — a hole under the forward
    elevator the user saw the sea through —, so the hull is in triangles before anything is cut out of it, and `build_hull` stops at a hole. Her sides end at the deck's own height:
    3 cm lower there was a slit, seen from astern. The ship of the 1960s is built by the same script: both files are new.
  - **Nothing lies nearly on anything** (the user saw the elevators flicker from 1 km): an elevator's body
    under its platform has no top face (it was 1 cm under the deck's layer). The showroom also moves the
    camera's near plane out with the eye for the ship (`look()`: 2 m close by, up to 80 m from afar, never
    past the water under it) — at near = 2 m the depth 1.3 km off told faces apart only by 5 cm. The game's
    camera (7.5) will need the same, or a reversed depth buffer.
  - **What moves**: `liftE1`…`liftE4` slide along (0, −1, 0) — pose `below` is 10.5 m; `jbdC1`…`jbdC4` turn
    on the hinge at their forward edge (`launch`: 50°), six panels each with its arm; `shuttleC1`…`C4` slide
    along the track (`stroke`); `radar`, `radar2` turn (`turn`). The names are the rules' ids.
  - **The island** (`ship_island.py`) stands on `DECK.island`: three tiers with the bridges' windows, the
    tower over the deck, a mast with its yards and domes. Along her sides: catwalks under the deck's edge,
    platforms with guns and launchers, the platform of the landing signal officers, the lens, whips,
    anchors, openings. `names`: her number on the island's two sides and on the deck at the bow, her name
    across the stern — flat plates (`word`), written anew as an aircraft's are.
  - **Her paint** (`ship_paint.py`; the user: plating, streaks and rust): the materials `hull` and `island`
    are skins in layers, as an aircraft's `paint` is — the color (gray, patches painted over at another
    time, rust), the wear it is multiplied by (the plates' seams, grime, the streaks rain leaves under every
    edge, salt above the waterline) and the relief (the seams, the plates dished in between the frames).
    `plating()` makes a piece of it; the pictures are laid on by where a face is and how it looks
    (`hull_px`: starboard and port seen from abeam at 12 px a meter, 4096 × 1024; `island_px`: its four walls
    side by side at 20 px a meter, 2048 × 512). The black band and the red under it stay plain colors.
  - **Rails, ladders, nets** (the user: "they can be see-through textures"): the part `rails`, one material
    whose picture (`rails_image`, a PNG with its alpha) is three bands that repeat along u — a rail on its
    stanchions, a net in its frame, a ladder on its side. `fence`, `ring_fence`, `round_fence`, `ladder` lay
    flat faces: round every ledge and roof of the island and the mast's platforms, ladders from tier to tier,
    the nets out from the catwalks' walls along both sides and across the bow and the stern, rails round the
    guns' platforms (`SPONSONS`) and the two at the port edge. In the file the material is `BLEND` and
    two-sided; the game draws it after everything solid, and it casts no shadow, baked or the sun's.
    Solid small things (`build_bits`): rafts in their canisters along the catwalks, lockers at the island's
    foot, lamps and trunks on it.
  - **Shadows**: baked lightly (`keep` 0.45: her sides are great flat faces); the deck has none of its own
    (`UNSHADED`), the hangar is lifted back to light after the bake. `shade` leaves every part that carries
    words out (the letters were once nearly black on every model).
  - **Not done**: the island is still houses and a mast (no stairs between its decks, no doors above the
    flight deck, few fittings); the paint is laid on by projection, so it runs stretched over faces that
    look up or down; no arresting gear below the wires, no barricade, no crane, no boats; the hangar is an empty room with
    lamps; no round-down at the stern, no sheer or camber; nothing under the waterline but the shape (no
    screws, rudders, bulb); the deck's wear is quiet and has no tie-down marks or foam; the deflectors'
    cooling pipes and the catapults' numbers are missing. The sea (`js/sea.js`) is a flat sheet: nothing
    rises against her side, no spray, no foam climbing the stem; her wake is for a straight course only;
    about eight texture reads a pixel, not measured on the UHD 770. Night's lights are 7.7.
- **Nothing is seen through** (2027-01-02, all models looked at from 42 to 560 sides): only fronts are drawn in the game, so a hole, an open band or a skin that is inside
  out lets one see through. Blender's own guess at the outside was wrong for a rotor's blades: `outward` in `lib.py` turns whatever closed skin has a negative
  volume (a test asks it of every file). A band that stands off what it lies round, or a short pipe one looks into, is a `hoop`, not a `spin` without caps; a section
  that is hollow (the catwalks) has `flat` ends; `path` is mitered at its corners, or a hose that doubles back is wrung inside out. The cabins of the two helicopters are linings,
  seen through on their near side on purpose.
- **The escorts** (7.8, built 2026-12-28 on the second PC: a destroyer, a cruiser, a frigate, a supply ship; the
  user saw the destroyer and said to make the other three): ships of our own with the proportions of today's
  types.
  - **Each is two files** (the user, 2026-12-28: an escort lies in port not far from the carrier — "two LODs, a
    far one and one for the port"). `destroyer.glb`, **seen from afar**: plain colors and baked shadows, no
    picture but the signs', 5 000–8 000 triangles, under 1 MB. `destroyer_near.glb`, **seen from near by**:
    a hull twice as fine, her sides and walls a skin in layers as the carrier's are (the materials `e_side` and
    `e_wall`, one 2048 × 1024 picture for both: plating, streaks, rust, relief), the part `rails` (rails, the
    helicopter deck's nets and ladders as see-through pictures), a pane beside a pane on the bridge, doors, the
    true count of missile cells, bitts, capstans and chains, vents, lockers, whips, searchlights; some 18 000
    triangles, 2 MB. `near.py` runs first and says `NEAR`; the scripts ask it. **Both files say the same of
    themselves** — the same places at the same points, poses, waterline, words (a test compares them) — so the
    game changes one for the other with nothing else to know.
  - **Their frame is not the carrier's**: x from the stern (0) to the bow, z to starboard, **the waterline on
    y = 0**. The scene says `sea` (0), `waterline` (as the carrier's), `kind`, `length`, `beam`.
  - `tools/blender/escort.py` is what they share: `Hull` (a hull by four lines along x — half the breadth at the
    deck and at the waterline, the deck's height, the keel with the stem's rake —, its deck a grid so that the
    baked shadows are fine enough), `house` (a deckhouse with leaning walls and cut corners, its roof a deck's
    color; `band`, `windows`, `door`, `louver`, `panel`, `ladder_on`, `roof_rails` lie on its walls and roof),
    `stack`, `gun`, `ciws`, `cells`, `dome`, `boat`, `canisters`, `tubes`, `rafts`, `pad` (a helicopter's deck),
    `radar` (a part that turns), `names` (the number's plates laid on the hull by rays, the name on the stern),
    `side_rails`, `bake`, `steel_skin`; `tripod` (a mast of three legs), `kingpost` (a fueling station), `crane`,
    `hangar_doors`, `wings`, `anchors`, `breakwater`, `staffs`, and from near by `tackle`, `deck_gear`. A ship's
    own file (`destroyer.py`, `cruiser.py`, `frigate.py`, `supply.py`) is her lines and what stands where.
  - `tools/blender/steel.py` is painted steel for every ship, taken out of the carrier's scripts as it was
    (`plating`, `skin_images`, `skin_uv`, `rails_image`, `fence`, `ladder`, …); `word` (a word's plates in a
    plane) went to `lib.py`. The carrier builds as before (18 503 triangles; its file was not written anew).
  - **An aerial comes round clear of its mast** (2027-01-02, the user saw the 1960s carrier's go through it; seven more ships had the same): `tripod`, `truss` and
    `mack` take how far ahead of the pole a platform holds what turns (`low`, `high`; an aerial's reach, the pole's half and 0.2 m), `truss` no pole under an aerial on
    its own head (`pole`). A test turns every `radar…` of every ship. Today's carrier's stands on the bridge's roof, under the mast's first platform.
  - **Places with no shape** (`point(name, at, kind)`; a node's `extras.point` is its kind), for whoever fires or
    lights her (`js/raid.js`, the lamps): `gun1`… a main gun's muzzle, `ciws1`… a close-in gun's, `cell1`… where
    missiles leave (four a field), `stack1`… where smoke leaves, and the lamps `mast`, `port`, `starboard`,
    `stern`.
  - **What aims is a part of its own** (2026-12-30, `mount` in `escort.py`, for 14.2): `mount_gun1`…, `mount_ciws1`…,
    `mount_cell1`… (a launcher with two arms carries `cell1` and `cell2`: `mount_cell1`, `mount_cell3`), near and far, both
    eras, a root like the radars; the pivot is on the upright axis at its foot, the ring or drum under it stays the
    hull's. In the file it lies as it is stowed: `bearing` (degrees about the axis: 0 the bow, 180 the stern, more is to
    port), `carries` (the points that go round with it; they are where they were). It casts no baked shadow. The cells of
    today's ships are let into the deck and do not turn; nor do the boxes of rockets, the directors, `supply60`.
    **Today's carrier** has `gun1`…`gun4` the same way, in the order of `three.guns`, children of `hull`; 0 (pose
    `ready`) is as the file has them, out over her side, `bearing` ∓79.
  - **Names are places of the game's own** (`js/operation.js`): TARSK 31, KELVARY 58, MERROW 74, ORLEN 12.
  - **How many of each place a ship has differs** (the supply ship fires only her two close-in guns): ask the
    file — `tests/models.spec.js` has the counts (`SHIPS`).
  - **In the game** (`js/fleet.js`, built 2026-12-28 on the first PC): `MISSION.fleet(S, h)` (pure) says who there is, where,
    who was hit. `STATIONS`: places ahead and to starboard of the carrier on the flying course; **all turn at once and keep
    their places over the water**, so off the wind they are seen elsewhere from the deck, and each has the carrier's own
    track for its wake (`SEA.off`). They stand in the sea's haze (`haze`), have lamps at night, fire when there is an attack
    (`js/raid.js`: close-in guns, main guns, a missile from a cell against every other that is stopped; two that go up when
    `S.fleet.shot` says that they met a threat). A missile that an escort draws is dealt when the attack begins
    (`shot.off`), so it is seen to fly there; the ship burns, or falls astern and goes down. A single shift has two that
    only sail along; low graphics show four at most. The far files only: the near ones are for the port.
  - What aims turns at what comes (14.2, `aim` in `js/fleet.js`: the mounts of "What aims is a part of its own"; `turrets` in `js/deck3d.js` for the carrier's): each at the missile nearest to
    its ship, no further from where it is stowed than `ARC`; it fires once it is trained (`on` of a point of `FLEET.company`), out of where the muzzle is then. Not done:
    from afar no rails and no picture on their sides; from near by the rails are as thin as the carrier's (they
    fade a ship's length away), the decks are one plain color, nobody is aboard; the supply ship rides high and
    empty, and her hoses are stiff bights.
- **The escorts of the 1960s** (built 2026-12-29 on the second PC; the user, having heard a close-in gun on an escort of
  that time: "make the escorts of the 1960s in Blender").
  - The same as today's in all that the game asks: two files each, the frame, `sea`, `waterline`, `kind`, `radar1`…,
    `names`, the lamps. Ships of our own; their proportions are from photographs and published sizes.
  - **What they fire with differs.** No ship has a `ciws`: there was none yet. `destroyer60`: `gun1`, `gun2` and `cell1`,
    `cell2`; `cruiser60`: `cell1`…`cell4` (two launchers) and **no `gun`**; `frigate60`: `gun1`, `gun2` (twin turrets) and
    **no `cell`**; `supply60`: neither. A `cell` is an arm of a launcher here, in the open: a missile leaves along it,
    not straight up. Ask the file, as ever.
  - **In the game** (2026-12-29): whom a carrier sails with is its own file's `three.escorts` (eight names, a file for afar and one for the
    port each; `arms`: open launchers, so many degrees up). `js/fleet.js`, `js/harbor.js` keep a fleet for each kind of carrier. A missile runs
    along the arm first (`along` in `js/raid.js`), its flames go back along it; without close-in guns the main guns' rounds go off in black
    puffs. The near files are not kept for offline (`sw.js`).
  - `tools/blender/escort60.py`: `truss` (a mast of lattice), `single` and `twin` (turrets), `arms` and `magazine` (a
    launcher and the house it is loaded from), `rockets` (the box of eight), `director` (the dish that leads a missile),
    `sight`, `frame_radar` (an open frame of bars), `mack` (a funnel that is the mast too), `ports` (from near by).
    `near.py` and `steel.py` run before it: `lattice` is a noise there, so the mast is a `truss`.
  - **A hull came out inside out** (the near destroyer: its near side was not drawn and one looked into it; the first
    thing seen was a second, mirrored number). Blender's own guess at the outside was wrong. `outside_out` in `escort.py`
    turns it, and a test asks of every escort that its sides look outward and its deck up.
  - Not done: from afar no rails; nobody aboard.
- **The port** (7.9, built 2026-12-28 on the second PC, a first cut: waits for the user): one model, seen
  behind the port's page. **The ship is not in it.**
  - **Its frame is the ship's own** — x from her stern (0) to her bow (333), z to starboard, her flight deck on
    y = 0 — so the ship's file is put into it as it is. The scene says `sea` (−19.5, as her file does), `quay`
    (the quays' top, −16.5), `face` (z of the quay she lies at, 23), `kind`. **No `waterline`**: it is no ship.
  - **She lies starboard side to** the long quay (her side 2.6 m off it, on rafts); the basin's head is ahead
    of her (x = 420), and across the water from her port side a pier (x −40…420, z −134…−110) for her escorts.
  - **Berths** (`berth1`…`berth4`: nodes with no shape, `extras.point` = `berth`): the node is where a ship's
    stern is, at the water's level, 0.6 m off the quay's fenders; `head` [dx, dz] is the way her bow looks,
    `out` [dx, dz] the way the water is, `room` the length it takes (190, 200, 245 — the supply ship's —, 160).
    A ship's own origin goes to the node + `out` × half her beam, turned by atan2(−head z, head x) about y, her
    waterline to `sea`. Two lie on the pier's near side and two on its far side, all bows toward the sea.
  - **Parts**: `ground` (the quays and the yard as slabs with walls down into the water, the hills behind; its
    concrete is the file's one picture, a 12 m tile laid by where a face is; no baked shadows), `port` (all
    that stands still: fenders, bollards, the yellow line, rafts, the cranes' rails and gates, pipes to her
    side, three sheds, a workshop, offices, a tower, fuel tanks, a yard of boxes, trucks, cars, fork lifts,
    crates, the town, a chimney, two harbor tugs, the pier's light, the woods and a village on the hills;
    plain colors and baked shadows),
    `crane1`, `crane2` (on her quay, clear of her deck's edge) and `crane3` (on the pier): the house and the
    jib, turning about the post (pose `turn`), `brows` — two stair towers with bridges to her side under
    elevators 1 and 3, at the hangar's height: they suppose those elevators up, so the part can be taken off
    (`show`). `lamp1`…`lamp20`: the heads of the light masts and the pier's light (`point` = `lamp`).
  - **The hills are not bare** (the user: "the land looks empty"): they are a height written as a formula
    (`hill(x, z)`, a 32 m grid; grass, dry grass or rock by slope and place, `cover`), with some 900 trees on
    them where `grove` says a wood grows — a fir is two cones, 10 triangles, a leafy tree a round crown of 16
    or 20 —, thick near the town and thinner behind, a village of some thirty houses on the lower slopes, a
    row of trees behind the sheds and trees between the town's houses. The trees are a third of the file's
    triangles: it is at 33 800 of the 35 000 it may have, so anything more wants something taken out.
  - `tools/blender/port.py`: `slab`, `along` (what stands along an edge, made along x and turned into place),
    `edge`, `mast`, `tug`, `crane_on_rails`, `shed`, `offices`, `truck`, `car`, `forklift`, `hill`, `terrain`,
    `height`, `steep`, `grove`, `cover`, `tree`; `BERTHS`, `BROWS`.
  - **The showroom shows it with its ships** (`FILES.port.guests`, `guests()` in `js/show.js`): the ship as she
    is and a near escort at every berth, by the rule above; `&alone` shows the port by itself. The sea stands
    still and is quieter there (`SEA.amp` 0.35, no hull, no way).
  - **A build writes only its own facts now** (`save` in `lib.py` clears the scene's properties first): the
    port's first file said it had the supply ship's waterline, and the sea made a wake for it. `hangar.glb`,
    built after the ship, still carries her `sea`, `hangar` and `waterline` (nobody reads them there).
  - **In the game** (`js/harbor.js`, built 2026-12-28 on the first PC): behind the menu's pages of a ship in port (port, new
    ship, permadeath, operations, crews; `REEL.studio('port')`), with twelve of the player's own aircraft on deck — one of
    every kind first —, the first four escorts at the pier from their near files, lines to the quay, cranes that swing,
    calm water and no wake. Read when first wanted; **not on a telephone**, where the pages cover it.
  - Not done: nobody is on the quay; the cranes' hooks hang at one length and the jibs
    do not luff; the town is boxes with window bands; the land ends in straight walls; no roads on the hills;
    nothing is lit (the lamps are
    places only); the water is the open sea's, only lower.
- **The 1960s** (plan 12; begun 2026-12-28 on the second PC with the F-4B, which the user saw and had
  pushed — in the showroom only): the wing of a ship of another era, made ahead of time. (**No F-8E**: the user saw one built, 2026-12-28, and had it taken out for the A-6; the others
  they looked through and kept). The A-6A and the EA-6A made from it are built the same day, in the showroom
  only; the user saw them through four cuts and had them pushed. The A-4E is built the same day and pushed. The E-1B is built the same
  day and pushed. The SH-3A is built (2026-12-29), in the showroom only, and pushed; the user then said to go no further for a while, and later to continue: **the KA-3B is built (2026-12-29), in the showroom only, and pushed**. Then the ship: her deck as numbers (`deck60.json`), which the user saw as a plan and answered "widen the elevator and begin the model" — **the ship is built (2026-12-29), in the showroom only**; the user asked for horns at the bow, for guns and a crane that can turn and for her hangar's furniture — made, and pushed the same day.
  - **The look of the time**: light gull gray over white (all that looks down, the body's sides below the
    wing's line, the control surfaces from above, the rudder), a black nose, bare metal round the nozzles, the
    squadron's colors on the fin's cap. Names of our own: the squadron SKUAS, the ship HALVARD.
  - **Stores of their own** (`ordnance60.glb`; `tools/blender/ordnance60.py`, which runs after `ordnance.py`
    for what makes a store): an aircraft says which file its stores are in — **its scene's `armory`**
    (`EXTRA` in its script; none: `ordnance`). The showroom reads it (`stores(g)`, `g.armory`); the game
    does not yet.
  - **The F-4B** (`f4b.py`, one file, after the F-35C's pattern; the glass, the seats and the two aboard are
    made by `fa18e_cockpit.py`'s functions, moved to its stations): `CAN_sill(s)` is where the body is as
    wide as the glass, `TOPLINE(s)` the height of the glass's top, `CAN_h` what is left between them. **Behind
    the second seat the back rises to the canopy's own height (3.28 m) and runs on level to the fin and under
    it**, as the drawing has it; the canopy's line runs into it as a short ridge (to `FAIR`, 7.5; the user found
    a fairing that ended 0.8 m behind the glass abrupt — the third aircraft this was said of: make every
    canopy's end long — and here the back itself is the long end). The ridge begins inside the last frame's
    thickness and is closed by a wall there: begun 2 cm behind the frame, it showed a slit.
    **Its lines are a drawing's since 2026-12-29** (the user: compare the models made before drawings were laid
    over them): the three-view with printed dimensions out of the U.S. Air Force's manual of the F-4C (Wikimedia
    Commons, "McDonnell F-4C Phantom II 3-view line drawing.png", public domain; `review/ref-f4.png`), which the
    F-4B was alike in all that is modeled. The scan is stretched (61.9 px a meter along, 59.7 up, 60 across:
    each from a printed dimension), and its printed 1.55 m under the tailplane's tip disagrees with both of its
    views (1.8 m): the views were believed. By eye the wing had been 0.75 m too far aft, the fin's leading edge
    too upright (its top 0.55 m too far forward), the tailplane 0.8 m too wide and 0.25 m too low, the back
    behind the glass 0.3 m too low, the nose's point 0.11 m too high, the nozzles 1 m too far aft, the glass
    0.2–0.3 m too far aft, the body 0.15 m too wide over the wing.
    **Stations aft of the nose, as they are now** (x = 8.875 − station): the radome to 1.62, the seeker's pod
    under it 0.26 to 1.5; the windscreen 2.44 to 3.38, the canopies 3.4 to 4.6 and 4.8 to 6.0, their top 3.385;
    the plates ahead of the intakes from 4.06, the intakes' faces 4.85 (`INTAKE`), the body widest (1.4 m) at
    5.5 and waisted (1.2 m) at 8 to 9; the nozzles from 13.15 to 13.85 (`END` 13.3), 1.79 m up and 0.64 m out;
    the tail runs on over them to 17.72, its underside 2.45 m up, its end a cone at 3.1.
    **The wing meets the body 1.22 m out, at stations 6.0 to 12.0** (leading edge 4.5 + 1.25 z, trailing edge
    11.69 + 0.236 z, its plane 1.52 m up); **the outer panels are nodes of their own from z = 4.06** (asked for by
    9.7: a wing of another color; the real fold, 160 in), their leading edge 0.33 m ahead of the inner wing's at
    the fold and 0.07 at the tip (`tooth`), leaning up 10.5° (the printed heights give that, not the 12° one
    reads elsewhere); the flap ends and the aileron begins 2.62 m out. The fin stands on the back: its foot's
    leading edge at station 12.68 and height 3.27, straight (2.21 m aft a meter up) to 16.19 at 4.86 and round
    to the top at 4.985; its trailing edge nearly upright at 17.45 to 17.52 (`fle`, `fte`); the rudder is the
    last fifth between heights 3.32 and 4.67 (`RUD_U`, `RUD_Y`). The tailplane: root (0.4 m out) from 14.86 to
    17.28 at height 2.74, tip (2.5 m out) from 16.96 to 17.54 at 1.84, leaning down 23.25°. The wheels: nose
    at 2.95 (x = 5.925), main at 10.04 (x = −1.165), 2.73 m out. Hard points: `in` 2.07 m out at station 8.8,
    `out` 3.36 at 9.85, `cheek` at 7.2, `well` at 11.1, `center` at 9.0. Marks: the number at station 2.12,
    height 1.74, the squadron's word from 5.3 at 2.0, the ship's from 11.55 at 1.85. The atlas is as it was.
    **What the game's side has to move** (when its rules and paint come to this type): nothing yet — the F-4B
    is in the showroom only.
    Hard points: `cheekL/R` and `wellL/R` (the four wells under the body: a `sparrow` lies half sunk in
    each), `center`, `inL/R` with a rail at either side (`rail1`, `rail2`: `roll` ±90, a `winder` each),
    `outL/R`. No launch bar: it was launched by a bridle.
  - **The A-6A** (`a6a.py`, the same pattern; asked for by the user in place of the F-8E): the body is three
    skins of `hull` — the nose, the middle with a trunk at either side (`T_*`: intake at station 2.75, nozzle
    at 9.0), the tail. **Its lines are measured off drawings of the real aircraft and checked by laying the
    drawings over the model in every view** (the user found the first nose too long and the intakes round, the
    second "still not right" and sent three drawings, the third "not like it from the front: the real intakes
    stand at an angle" and its cabin too high: "lay the drawings over it in every projection" —
    `tools/blender/overlay.py` does that, and is there for the aircraft to come):
    - the radome is an egg 1.7 m long whose point is below its middle, and fuller above than below;
    - **from the windscreen to the wing the body is wide above and a keel below** (`F_nd`: how full a section
      is under its widest), and **a trunk leans against the keel at either side**: at the lip an oval 1.2 m
      long and 0.54 wide, its top 30° outboard of its foot (`T_lean`; a section's shape may lean now: an
      eighth number, `sup` in `lib.py`), its foot under the keel; the mouth leans back 20° too (`RAKE`), the
      foot ahead of the top; half a meter aft the trunk is a round lobe that hangs a little below the keel;
      **just ahead of an intake the keel's side is nearly flat** (`F_nd` 1.12 at stations 2.4 to 3.0: the
      body is scalloped there), so that the whole lip stands 4 cm clear of the nose — fuller, the lip's inboard
      side was 8 cm inside it (the user: "the intakes clip into the nose"); and the lip begins on the trunk's
      own first frame: begun inside the trunk, the two skins lay in one another and showed a ragged seam;
    - **the glass is low**: the body's edge under it (`F_top`) sinks from the windscreen's foot (station 1.74)
      to station 2.8 and rises aft of it to the glass's end (4.08), so the glass is 0.9 m high at the most and
      as wide as the body (`CAN_hw`); `TOPLINE` is the height of the glass and of the back behind it, `CAN_h`
      what is left of it over the sill. The second cut had the sill sinking all the way aft, and the cabin
      stood 0.5 m too high at its end;
    - behind the glass a short fairing (to `FAIR`, 5.8) runs into the back, which is the body's own top from
      there, sinks slowly and stays 3 m up to the fin; the underside rises to the tail;
    - **the wing's root runs forward to the body**: inboard of z = 2.1 (`GLOVE`) the leading edge goes forward
      1.41 m a meter, a fixed fillet over the trunk; the slat begins there.
    Under the glass the body's shoulders are square (`F_nu`), so that a wide canopy stands
    on them; the two sit over a dark deck at the body's top.
    **All of it is written with the body level, its belly 0.95 m up; the last step leans it nose high about the
    main wheels** (`tilt` at the head of `build_finish`: a shear of `TILT` = 0.035 of every part, its pivot and
    its axis; `lean(s, y)` is a level height as it stands, `sd(pts)` the same for the side view's paint) — so a
    node's place in the file is the leaned one, the canopy slides along (−0.9994, −0.035, 0), and the nose
    wheels are made `DROP` lower than the deck. Level, the fin's top would be 5.24 m up, where the real
    aircraft is 4.93 high on its wheels: that is what the lean is for.
    **The wing is at mid height and meets the body 0.86 m out, at stations 3.1 (with the root's fillet) to 8.65** (level: its leading
    edge at station 3.76 + 0.529 z, its chord 4.78 m on the center line and 1.51 at the tip; height 2.35);
    **the outer panels are nodes of their own from z = 3.86** (`wingR` at x 1.095, y 2.444). The fin: root
    leading edge at station 12.78, height 2.95, tip at 15.0 and 5.24, trailing edge from station 16.6 to 16.3;
    the rudder is the last quarter between heights 3.2 and 4.95 — level heights: on the model `lean` adds
    0.035 × (7.35 − station), which is −0.2 to −0.3 m on the fin. **`KX` = 92, `KY` = 98, `Y_TOP` = 5.35** (the
    side view reaches up to the EA-6A's pod): whoever paints on its livery in meters has to know
    (`js/paint.js`).
    The brake's leaves are in `UNSHADED`: baked shut, their insides were black. The squadron is BITTERNS, the
    number 504. The main wheels' folding angle is worked out where `POSES` is written (`GEAR_TURN`): worked out
    during the build, a file saved after a fresh `load` carried the placeholder.
  - **The EA-6A** (`ea6a.py` sets `VARIANT` = "E" and `a6a.py` makes it, as the three F/A-18s are made; the
    user chose it over the four-seat EA-6B "for simplicity"): `EW` adds the pod on the fin (stations 14.4 to
    16.9, its middle at height 5.26 with the body level — 4.98 as it stands —, 0.27 m in radius, dark caps), aerials, its own sets of stores, squadron
    and colors. Longer by the pod, its middle is 0.105 m further aft: every node's x differs by that from the
    A-6A's, nothing else.
  - Not done on the A-6A: the intakes have a lip but no depth behind the mouth; the windscreen is one pane with no posts; the wheels' wells are lines and the wheels are
    simply not drawn in flight; the brakes on the body's sides are lines; the spoilers do not rise; no
    cockpit panels, only a hood; the bombs' rack is three bombs, where the real one carried six.
  - **The A-4E** (`a4e.py`, the same pattern; its lines measured off a three-view of the real aircraft and laid
    over the model from the side, from above and from ahead, `tools/blender/overlay.py`): the body is three
    skins of `hull` — the nose, the middle with a trunk high on either side (`T_*`: its lip at station `LIP` =
    4.0, behind the cockpit, leaning forward at the top), the tail to the tailpipe at station 11.85.
    - **It stands nose high, and that is a true turn, not the A-6A's shear**: everything is written with the
      body level, heights over the belly's line (`lvl`, `HB` = 1.02 m: where that line is over the ground at
      the main wheels), and the last stage, `stance`, turns every part, its pivot and its axis by `THETA` =
      6.5° about the main wheels' axle. So the words, the atlas and the baked shadows are made level, a node's
      place and axis in the file are the turned ones (the rudder's hinge leans aft), and `nose_axle()` says
      where the nose wheel has to be for it to stand on the deck. **To lay a drawing over it, build without the
      last stage** (`B["build"](B["STAGES"][:-1])`): `overlay.shoot` gives points on the camera's rays, which
      cannot be turned back.
    - **Stores lean with it**: every hard point says `pitch` (6.5), and `GLB.hang` leans what hangs there —
      rolled first, then leaned (`rotation.order` `ZYX`). A file with no `pitch` is read as before. The long
      `tank370` goes under the inner pylons only: the center line has too little room over the deck for it.
    - **The wing does not fold** and is still a node of its own at either side (asked for by 9.7): it meets the
      body 0.62 m out, at stations 4.33 to 8.62; level, its leading edge is at station 3.783 + 0.887 z, its
      trailing edge at 8.64, its height `HB` + 0.22 with 2.7° of dihedral. `wingR` stands at x −0.054, y 1.365
      as the file has it.
    - **The slats are not driven**: they hang open by their own weight on deck and are pushed shut by the air.
      A pose gives meters (`slat`: 0.13 in every pose on deck, none in `flight`), along the leading edge's
      normal, down and forward.
    - The fin, level and over the belly's line (add `HB` for a height): its leading edge at station 6.62 +
      1.143 h, its trailing edge upright at station 12.19 down to h = 2.52 and running forward to the tailpipe
      under that, its top at h = 4.15 (5.17 m level); the rudder is all of it aft of station 11.69. **`KX` =
      150, `KY` = 115, `Y_TOP` = 5.3**: whoever paints on its livery in meters has to know (`js/paint.js`).
    - The main legs stand outboard of their wheels (z 1.37, the wheels at 1.185) under a fairing on the wing,
      the nose leg's hinge is 1.6 m up. It was launched by a bridle: no bar.
    - The squadron is PLOVERS, the number 307, the fin's cap orange and black. The intakes' red is a material
      of its own (`lip`): painted in the skin, the body's side beside it went red too.
    - Not done: **no hump on its back** (the A-4E as it was built; many got the A-4F's avionics hump later —
      the user has not been asked which they want); no splitter plate between an intake and the body, and no
      depth behind the mouth; the split flaps are plates; the wheels' wells are lines and the wheels are simply
      not drawn in flight; the guns at the wing's roots are short tubes; no cockpit panels; the spoilers do not
      rise; the tailplane turns whole (the real one was trimmed whole and had elevators).
  - **The E-1B** (`e1b.py`, one file, after the E-2D's pattern with the A-4E's `stance`; its lines measured off
    the maker's three-view of the WF-2, as it was first called, and laid over the model from the side, from above
    and from ahead, `tools/blender/overlay.py`):
    - **Level and then turned**, as the A-4E: everything is written with the fuselage's own line level, heights
      over the line through the nose's point (`lvl`; that line is `HB` = 1.445 m over the ground at the main
      wheels), and `stance` turns it `THETA` = 3.76° nose up about the main wheels' axle — and moves it `SHIFT`
      = 0.14 m forward, so that the middle of its length as it stands is still x = 0. The drawing's length (534
      in) is along the fuselage's line; its heights are over the sloping ground. The drawing's front view has
      other heights than its side view: only what lies across was taken from it.
    - **The fold is worked out, not guessed** (`wing_fold`, `FOLD_TO`): the one turn that takes three corners
      of the spread panel to where the drawing has them folded — 114.9° about (0.358, −0.794, −0.492), level —
      and the hinge is where that axis meets the fold's rib: on the upper skin, 58 % of the chord back. Folded,
      a tip lies outboard of its fin and just ahead of it, 9.4 m across both.
    - The wing is on the fuselage's top, level out to the nacelles (2.82 m) and rising 5° from there; its
      leading edge at station 3.87 + 0.059 z, its trailing edge at 6.87 − 0.105 z. **The outer panels are nodes
      of their own from z = 4.2** (`wingR` at x 1.302, y 2.96 as the file has it). The flap is the last fifth
      of the chord out to 9.42 m, the small aileron beyond it (the real one rolled mostly by spoilers).
    - **The radome is in no skin**: a plain color of its own, so a livery paints the aircraft and not it. Ask
      before painting it with the rest.
    - The fins stand square to the tailplane, which rises 10.2°: they lean inward at the top. In the side view
      (level; add `HB` for a height) a fin runs from h 0.77 to 3.58, its leading edge at station 11.72 at h
      2.2 (`FIN`: how far up the fin from the tailplane, the leading edge's station, the chord), its trailing
      edge at 13.47; the rudders are lines, aft of station 12.86. **The fin in the middle shares the side view's picture
      with the two fins' feet** (stations 12.1 to 13.1 below h 1.5): nothing is painted there. **`KX` = 120,
      `KY` = 110, `Y_TOP` = 5.2; rows `ROW_TOP` 0, `ROW_BOT` 1340, `ROW_SIDE` 1470** — the top view takes the
      wing whole (both of its skins), and only the fuselage's belly (within 1 m of the middle) has the rows
      from `ROW_BOT`: whoever paints on its livery in meters has to know (`js/paint.js`).
    - The squadron is LAPWINGS, the number 711, the fins' caps green and yellow.
    - Not done: nobody is seen behind the dark glass; the rudders and the elevators do not turn; the engines are a dark disc in the cowl's mouth, with no
      cylinders and no cowl flaps; the wheels' wells are not hollow and the wheels are simply not drawn in
      flight (the small one under the tail stays); the spoilers and the slot along the outer leading edge are
      lines; the folded panel's root corner runs a hand's breadth into the fixed wing's end at the hinge; the
      wing's underside is gray as its top (they share the picture); no searchlight, no aerial wires; the
      radome stands 8 cm lower than the published height (5.13 m), as the drawing's lines have it.
  - **The SH-3A** (`sh3a.py`, one file, after the MH-60S's pattern: the same frame, the same way of folding a
    blade by one turn about a leaning axis, the same door that slides; the two aboard are `figure.py`'s):
    - **Its drawing has no printed dimensions** — none with dimensions was found. It is a three-view redrawn by
      an amateur (Wikimedia Commons, "Sikorksy SH-3 Sea King drawing.svg" by Jetijones, CC BY 3.0), read as
      numbers off the page (the lines' own coordinates: nothing was downloaded). Its scale is the published
      length of the fuselage (16.69 m), which then gives the published wheel base (7.15 for 7.18 m) and rotor
      (18.9 m). **Its three views disagree by 5–8 % in places**: the side view was believed for stations and
      heights, the view from below for half breadths, the front view only for the shape of a section. The
      floats are 0.3 m further aft and 0.6 m longer in the side view than from below: the side view's.
    - **It is set 0.2 m lower on its wheels than drawn** (they hang there, as in flight): that gives both
      published heights — 4.72 m to the rotor's hub, 5.13 m to the dome's top — and a keel 0.41 m over the deck.
      It stands level (the drawing's 0.8° is left out), and its wheels are the real size, not the drawing's.
    - The body is one skin of rings (`h_ring`: a superellipse above the chine, a shallow V under it; `H_top`,
      `H_keel`, `H_chine`, `H_hw` by station) from the nose to the fold, in five bands a side, of which the
      fourth is glass over the cockpit: **a windscreen of three panes** (posts 0.21 m either side of the
      middle), side windows, low windows by the pilots' feet and two overhead (`roof_slab`). The nose's top
      ahead of the windscreen is flat black, **a material of its own (`glare`)**: painted in the skin it ran in
      streaks down faces that look ahead.
    - Stations aft of the nose (x = 5.09 − station): the mast 5.09; the cockpit's glass 0.5 to 1.86; the crew's
      door to port 2.08 to 3.07 (lines only); the cabin's windows 3.89 to 4.54 and, to port, 5.74 to 6.37; the
      cargo door to starboard 4.95 to 6.65, under a hoist; the floats 3.19 to 6.42, their middle 1.96 m out,
      the main wheels at 3.71 and 1.98 m out, the tail wheel at 10.85; the hull's step 10.65 to 10.97; the fold
      14.43; the tail rotor's hub 16.29, 4.08 m up; the tailplane 15.3 to 16.4, 3.6 m up, 2.04 m out.
    - **Its torpedoes** (2026-12-29, asked for by the game's side): one hangs under either stub, between the hull and the float, as
      on the real one (the Navy's photographs on Wikimedia Commons, public domain): the gap is 0.45 m where the float is widest,
      a torpedo 0.324 m thick, so 6 to 7 cm are left at its sides. `strutL/R` at x 0.69, y 0.835, z ∓1.313, on a rack that stays;
      a torpedo's lowest point is 0.51 m over the deck. From abeam and from above the float and the stub hide most of it. Checked
      in every pose: 14 cm and more to the cargo door, 24 to the wheels. `armory` is `ordnance60`.
    - The squadron is DIPPERS, the number 52; light gray with a white back and cowls, a yellow band round the
      boom ahead of the tail rotor, the pylon's top blue and white.
    - Not done: the blades fold on edge and end within a meter of the middle line, which is tidier than the
      real bundle, and nothing holds them; the tail rotor's blades are not gathered when the pylon folds; the
      sonar's well in the hull's bottom is lines, and nothing is lowered from it; the cabin is a dark wall
      behind the open door; the crew's door to port does not open; no depth charges; the engines' intakes are
      rings with a bullet, the exhausts short pipes; no cockpit panels but a hood and a console; the rotor
      head is plates, arms and a dome, with no swashplate; the hull's chine is rounded (a real one is a hard
      edge); no rails, steps or handholds.
  - **The KA-3B** (`ka3b.py`, one file, after the A-6A's pattern with the A-4E's `stance`; the glass, the seats
    and the two aboard are `fa18e_cockpit.py`'s):
    - **Its drawing** is the U.S. Navy's own three-view of the A-3B (Bureau of Aeronautics, Standard Aircraft
      Characteristics, NAVAIR 00-110AA3-4, 1 July 1967; Wikimedia Commons, "Douglas A-3B Skywarrior 3-view
      drawing.png", public domain), which also shows the wings and the fin folded as dash-dot outlines. It has
      no printed dimensions: its scale is the published span (22.10 m), length (23.27 m) and height (6.95 m)
      together — the side view is taken as 52.98 px a meter both ways, which gives 23.12 m level from the
      probe's tip to the tailplane's tips and 7.0 m to the fin's top as it stands. **The plan view is drawn
      3.3 % longer along than the side view**: the side view was believed for stations, the plan for what lies
      across. It was laid over the model from the side, from above and from ahead, spread and folded.
    - **Level and then turned**, as the A-4E: everything is written with the fuselage's line level, heights
      over the line through the nose's point (`lvl`; `HB` = 1.94 m over the ground at the main wheels), and
      `stance` turns it `THETA` = 4.5° nose up about the main wheels' axle and centers its length anew. **To
      lay a drawing over it, build without the last stage.**
    - **The fold**: the joint runs from the leading edge 7.3 m out, aft and inboard to the flap's line 6.35 m
      out, and straight aft from there; the hinge is square to the leading edge (`HINGE`) on the upper skin,
      and `FOLD_DEG` = 157 puts the folded tip where the drawing has it — 2.4 m from the middle line, 5.4 m up.
      A folded panel lies over the inner wing, its leading edge over the inner wing's, white underside up.
      `wingR` stands at x −2.115, y 2.742, z 6.771 as the file has it. Level: the leading edge at station
      6.04 + 0.8 z, the trailing edge at 11.012 + 0.5 z, the wing's height `HB` + 1.1 falling 0.05 a meter
      from 1 m out. The slats are the first 15 % of the chord, the flaps and ailerons the last 22 %.
    - **The fin**, level and over the fuselage's line (add `HB` for a height): its leading edge from station
      12.36 at h 1.32 through 16.81 at 2.7 and 19.78 at 5.1 to the top at h 5.8; its trailing edge from
      station 20.68 at h 1.32 nearly straight to 21.83 at 5.6; the rudder is aft of station 19.633 + 0.452
      (h − 1.44) between h 2.7 and 5.3. **The part `fin` is all of it above h 2.66** (`FOLD_F`), on a hinge
      along the fuselage 9 cm to starboard; what is below stays with the body. The tailplane is 2.21 m over
      the line, rising 10°, 3.8 m out. **`KX` = 92, `KY` = 118, `Y_TOP` = 7.8; rows `ROW_TOP` 0, `ROW_BOT`
      1024, `ROW_SIDE` 1132**; the belly's rows take what looks down within 1.1 m of the middle (`BELLY`), and
      **whatever else looks down has blocks of its own in the top view's empty corner** (`t_under`, `KU` = 40
      px a meter: the wing's and the pods' undersides at x (station − 6) × 40, y 130 + (z − 1) × 40; the
      tailplane's at x (station − 16.9) × 40, y 560 + z × 40) — so the undersides are white where the top is
      gray: whoever paints on its livery in meters has to know (`js/paint.js`).
    - The pods: 4.15 m out, their middle 0.3 m under the fuselage's line, stations 6.9 to 11.7, a little
      narrower than high (`POD_W`). The main wheels fold aft into the body's sides; a door hinged along its top
      stands out from the side over each like a small wing (the front view has it so).
    - The squadron is FULMARS, the number 610, the fin's cap purple and gold. It was launched by a bridle: no bar.
    - Not done: **nothing of the tanker is seen but a fairing under the belly** — no hose, no drogue (a part
      that slides out would do); the cabin has two seats and a hood but no panels, and the third seat (it faced
      aft) is not there; the intakes have a lip and a bullet but no depth; the wheels' wells are lines and the
      wheels are simply not drawn in flight; the tail's end is a plain rounded fairing; nothing holds the folded
      fin; the elevators do not turn; the main wheels' doors stay open in every pose.
  - **The ship of the 1960s** (`ship60`; a ship of our own with the proportions of a large carrier rebuilt with an
    angled deck about 1960 — **no drawing was laid over her: she copies no real ship**, only two photographs of
    one were looked at for the island's and the bow's character):
    - **Her deck is numbers first**: `tools/deck60.py` (plain Python, no Node: `python tools/deck60.py`) writes
      `tools/blender/deck60.json` — the keys `deck.json` has, a test compares them —, checks it and draws
      `review/deck60.svg`. It checks with the F-4B's room (17.75 × 9.4 m) that no way runs through the island or
      over an elevator it does not end on, that no way touches an aircraft parked on a spot, and that the KA-3B
      folded (23.35 × 14.7 m) fits the middle elevator. **The rules have the same deck in `js/ship-60.js`, a test compares them: change both**
      (the first PC's): change the numbers in `deck60.py`, write the file anew, build the ship again.
    - **The deck**: 295 m long, 72.9 m wide; the landing area 7.5° to port, 176 m long, 24 m wide, four wires
      (x 30…57), the trap at x 116; **three catapults**: `C1`, `C2` on the bow at y ∓13.5 (x 228, 64 m; holds
      `H1`, `H2` at x 205, clear of the deflectors; bow spots `B1`…`B6`), `C3` on the angle (x 128, 46 m, no hold);
      **three elevators**: `E1` in the middle of the deck between the bow catapults' holds (x 195…220, y ±8 — 25 ×
      16 m, widened on the user's word so that the KA-3B goes down), `E2` at the port edge at the angle's end
      (x 178…194), `E3` at the starboard edge ahead of the island (x 119…135); the island at x 150…172, y 21…28.5;
      the pack `K1`…`K3` on the landing area's line, four spots along the angle's port edge (`P130`…`P161`), seven
      along the starboard edge (`S57`…`S142`), one crossing ahead of the island (x 186; 184.5 since the rules have it).
    - **The same scripts make both ships**: `ship60.py` runs first and says `OWN` — the collection's name, the
      deck's file, the heights (`SEA` −16.5, `HANGAR` −9, the hangar 6.4 m high), name and number, the deflector's
      size, the hangar's bay (x 40…222, 27 m wide), the waterline, the keel, the frames' levels and where the hull
      flares (`form`, `frames`) — and `ship.py`, `ship_island.py`, `ship_paint.py` ask it (`OWN.get(…)`, today's
      numbers when there is none). `ship60_island.py` runs last and makes her own `build_island`, `build_gear`,
      `build_names`, `island_skin`, `build_rails`, `build_bits` out of the helpers the shared scripts now have
      (`catwalks`, `lift_rails`, `lso`, `lens`, `whips`, `openings`, `anchors`, `hangar_lamps`, `edge_rails`,
      `rafts`). **After a change to the shared scripts build today's ship too and compare** (she was the same to
      the vertex after these: 18 503 triangles; her file was not written anew).
    - **An elevator in the middle of the deck** (`amid(q)`: its y0 < 0 < y1): no pocket in the side and no door —
      a well cut straight down into the hangar, and the platform a slab 0.5 m thick on three girders, so that the
      hangar is seen round it when it is down. The deck's markings, the rails round a pocket and the nets along
      the edge skip it.
    - **Her island**: a house of three tiers on the starboard edge with the flag and navigating bridges forward
      (windows as panes), a directors' house, primary flight control looking aft over the deck, **an oval funnel
      that leans aft, its cap black (the material `stack`: a plain color, in no skin) with three pipes**, a mast
      of three legs with platforms, a yard and a drum; `radar` is a flat frame of bars 12 m across on a post over the
      bridge, `radar2` a dish in a yoke on the roof of primary flight control: **both turn clear of all that stands** (on a bracket at the mast and beside the
      funnel they went through them, the user saw it; a test); a crane with its jib laid forward stands behind the island.
      Along her sides: six single guns in houses on sponsons (parts of their own, see below), catwalks, the landing signal officers' platform
      (x 20) and the lens (x 96) to port, whips, anchors, openings.
    - **Her guns and her crane turn** (the user: split them off the hull; the turning itself is the game's):
      `gun1`…`gun6` in the order of `GUNS` (starboard from aft, then port from aft) — the house and the barrel on
      a ring that stays the hull's, the node on the ring's middle, axis (0, 1, 0), a child of `hull`, **built
      looking at the bow, so a pose's number is the bearing** (negative is to starboard); `crane` — its house and
      jib on a post that stays the hull's, the jib forward at nought. **The file is written at rest, with nothing
      turned: whoever shows her has to set a pose** — every pose trains the guns as they are stowed (`STOW`: ±40°
      off the bow forward, ±140° aft), `turn` swings them abeam and the crane's jib over the side. They cast no
      baked shadow (`GHOSTS`). The barrels do not rise.
    - **Her hangar's furniture** (`assets/models/hangar60.glb`; the user asked for it with the ship):
      `hangar.py` furnishes any room now — a file that runs before it says `ROOM` (`hangar60.py`: the
      collection, the heights, the room, the doors, the bays, the lockers, `pit`, `hung`), and its own numbers
      are read by `AFT`, `FORE`, `WALL`, `MID` (today's hangar builds the same: 34 782 triangles, every part's
      box as its file has it; its file was not written anew). The same five parts. **Where her aircraft stand
      below is supposed, as her rules are not written**: slantwise to port in seven bays 17 m apart from x = 60,
      a lane to starboard (z 4.1) that ends at the middle elevator; so things stand along the port wall, hang on
      the starboard one, fill the after end, and stand beside the middle elevator's place. Whoever writes her
      rules keeps to that or changes `bays` and builds again.
    - **The stage's sea is made anew for each ship** (`ship.py`): made once, it stayed at today's ship's height,
      and the lower ship's first pictures had the sea over her deck's after end.
    - **Horns at the bow** (`horns`; the user: "add them then"): most of her wing is launched by a bridle, which
      slides off at the end of the stroke — a beam runs on from each bow catapult's track 9.6 m ahead and 2.2 m
      down, a dark strip on its top, two struts back to her stem (found on her skin by a ray). They are part of
      `hull`, so she is 301.6 m long over them and her deck still ends at 295. The catapult on the angle has
      none: its track ends 26 m short of the deck's edge.
    - Not done: her lines are today's ship's with other numbers, so the angle and the elevators hang on
      the same plain sloping undersides, and the stern is as square; the well's walls are bare, with no guides
      and nothing that closes the hangar off; the guns' barrels do not rise and the crane's jib does not luff; no boats, no barricade; the
      hangar's furniture is today's (the tanks on its racks are not of her time), and it is not in the showroom; nothing of her is in the
      game — no rules on `deck60.json`, no `TYPES` for her wing.
  - **A model taken out of `MODELS` leaves its collection in the open file**, and no build clears it: the next
    model's parts then get names ending in `.001` and nothing is joined. Remove the collection by hand first.
    **So does the model built before in the same open file** (the SH-3A's `body` was joined into the E-1B's):
    one model's collection at a time.
  - Not done on the F-4B: the intakes are flat dark mouths behind a plate, with no lips or ramps, and their faces stand upright (the real ones lean back); the canopies' sills are level (the real ones rise aft, with less glass over the second seat); the fin's cap has no aerial's fairing; the wells are lines in the
    skin, not hollows; the cockpits have a floor and seats but no panels; the ailerons turn both ways (the
    real ones only went down, with spoilers above); the main wheels' wells stay open in flight; no bridle
    hooks, no fuel probe; the bombs' rack is the same on every pylon.
- **The air wing** (the user: other versions meant other aircraft too, "there is surely somebody besides the
  Hornet"): a real wing has F/A-18E/F, EA-18G, F-35C, E-2D, MH-60R/S and a transport (C-2A, now CMV-22B). The
  E-2D and the F-35C were chosen as the two that look least like a Hornet on deck; the transport is not built.
  Neither has an entry in `TYPES` or a place in the rules yet — they are models only.
- **Lighter models** (the user, after the wheels: "do the same on the aircraft and the helicopter"): thin bars
  have as few sides as their width needs (`sides`), wheels are a tire and a plain drum, the nozzles and the
  wells' insides are simpler, seated figures are built coarser (`Coarse`, `fig_baked(keep=)`), the body has
  rings every 0.3 m. The F/A-18E went from 32 256 to about 25 900 triangles, the helicopter from 17 780 to 14 344, the
  tractor from 9 420 to 5 940, the weapons from 9 724 to 7 372; what reads from the deck is unchanged.
- **The skin** (the user: "while it is not too late, keep the livery apart from the other textures, so that
  skins are easy to add"): the material `paint` is four layers, and only the first is a skin.
  - **The livery** — the base color's picture: flat colors and marks, nothing else. `save` also writes it as
    `assets/skins/<model>.png`, the template to paint another on; a script may paint more (`skin_end(sk,
    {"cag": picture})` → `assets/skins/<model>_cag.png`: navy fins and spine with gold bands, on the three
    F/A-18s).
  - **The wear** — a gray picture the livery is multiplied by: the paint's wander of tone, grime, soot, the
    panel lines' dark. It is stored divided by `WEAR` = 1.25 so that it can lighten too, in the red channel of
    the picture whose green and blue are roughness and metal — the exporter writes that as the material's
    `occlusionTexture`, and the material's `extras.wear` is the number to multiply back by.
  - Roughness and metal; the normal map (the lines' relief). The shadows baked into the corners' colors lie
    over all of it.
  - Whatever is not paint has a material of its own and is in no skin: glass, the canopy, tires and hubs, rotor
    and propeller blades, the dish, lamps, the words (`names`).
  - `GLB.load` multiplies the two with TSL (`THREE.TSL.texture` — the bundle has no `THREE.texture`); the
    livery's node is kept in `material.userData.livery`, and `GLB.skin(g, url)` gives it another picture. In
    Blender the same product is a node; for the export `save` wires the base color to the livery alone
    (`skin_plain`) and back, because the exporter follows only a plain picture.
  - A skin is therefore one PNG of the atlas' size, painted over the template. The words stay the game's to
    write, on any skin.
- **One set of scripts makes the three F/A-18s**: `VARIANT` ("E", "F", "G"), set by `fa18f.py` / `ea18g.py`, which
  run before `fa18e_finish.py`; the other scripts read it (`TWO` for the two-seaters). The user asked for "a
  couple more versions, within realism" — read as the real sister aircraft, not as paint schemes.
- **The game's side is fitted to these models** (2026-12-29, measured off the files, not read off the lists below): the outlines in
  `js/types.js` (laid over each model from above, folded and spread), `wheel` (where a tug has the nose wheel), `POINT` in
  `js/deck3d.js` (nozzle, hook, launch bar, lamps, the fuel hose, by type), the fins, letters and emblems in `js/paint.js`, `BODY`
  in `js/special.js`. The shuttle comes back to the launch bar of whoever stands on the catapult. The F/A-18's boxes stayed: the new
  shape lies within them to a hand's breadth, and with truer ones two that had collided could not be pulled apart (a test).
- **The F/A-18s against a drawing** (2026-12-29; the user: compare the models made before drawings were laid over
  them, and correct them). Their numbers had been `js/airframes.js`'s, written by eye: the forward fuselage and the
  cockpit were 0.35–0.45 m too low, the wing 0.3–0.45 m too far forward, the fins 1.2–1.5 m and the wheels 0.5–0.64 m
  too far forward, the nose and the extensions too wide.
  - **The drawing**: a three-view of the F/A-18F with a view from below (the-blueprints.com, "Boeing F/A-18F Super
    Hornet"; a drawing that site sells — **a reference only, looked at in the browser, never in the repository**;
    `review/ref-fa18f.png` is its preview). No printed dimensions: its scale is the length (18.31 m = 990 px, 54.07 px
    a meter), which then gives the real wing's area from its planform (46.4 m² for 46.45), the span and the fin's
    20°. **Its front view is squashed in height**: only what lies across was taken from it. Its heights are over the
    ground under the main wheels, with the nose wheel hanging some 0.2 m clear: **the model stands level, and every
    drawn height is lowered by 0.08 m**, which puts the fins' tops at 4.87 m. **The single-seat E has no drawing**:
    its canopy (glass to station 6.9, its end at 7.4) and the back behind it are written by analogy.
  - **Stations aft of the nose, as they are now** (x = 9.15 − station): the windscreen from 3.2, the canopy's bow
    4.45, its end 8.5 (E: 7.4); the extension 4.45 to 10.6, its edge 1.92 m out at 9.3; the intake's lip 8.2 (top,
    inboard) to about 9.3 (bottom, outboard), the body's skin takes the nacelle in from 10.38 (`N_U`); the wing's
    leading edge at 8.03 + 0.595 z (the outer panel's 0.28 m ahead of that: `DOG`), its trailing edge at
    13.71 − 0.065 z, its height 2.45 at the root; **the fold 4.6 m out** (it was 4.4: folded, the hinge's fairing is
    the widest point, 9.3 m across), the tip's rail at 6.47; the fin's foot at height 2.47 and 1.14 m out, its
    leading edge at 12.6 + 0.946 (y − 2.47), **its trailing edge leaning aft: 15.65 + 0.27 (y − 2.47)**, its top
    4.87, the rudder the last 31 % of the chord; the tailplane 1.1 m out from 14.25 to 17.1, 3.1 m out from 16.47 to
    18.28, its tip (3.56 m out) cut off from 16.98 to 17.98, 1.99 m up; the nozzles from 16.6 (`END`) to 17.47,
    1.98 m up and 0.55 m out; **the nose wheel at 5.55 (x = 3.6; it was 4.04), the main wheels at 11.3 (x = −2.15),
    1.56 m out**; the hook from 14.2.
  - Hard points as the files have them (x, y, z): `center` −2.15, 1.12, 0; `in` −1.25, 1.95, 2.2; `mid` −1.4, 1.92,
    3.4; `out` −1.75, 2.03, 4.05; `cheek` −4.15, 1.28, 1.13; `tip` on the rail, 6.57 m out.
  - Marks: the fin's band at heights 4.48 to 4.7, the chevrons about station 14.75 (heights 3.28 to 4.02), the
    squadron's word from station 13.2 to 14.72 at height 2.72 (0.22 m letters: it has to end ahead of the rudder),
    the number at 2.72, 1.92, the ship's name at 9.95, 1.6. The atlas is as it was (`KX` 110, `KY` 104, rows 0, 760,
    1520, `Y_TOP` 5.0).
  - **What the game's side has moved** (done 2026-12-29) (the first PC's; said to it when this was built): `HORNET` in `js/paint.js`
    (the fin's edges — its `quad` supposes an upright trailing edge —, `old`, `code`, `emblem`) and in
    `js/special.js` (`wing`, `tail`), `NOZZLE` in `js/deck3d.js` (now −8.32, 1.98, 0.55), the nose wheel in
    `js/tow.js`, the outline and the boxes of `TYPES.fa18e`, and a new `?v=` for the three files.
  - `fa18e_cockpit.py`'s furniture and crew are written at the old heights and lifted by `CAB_Y` = 0.3 in the
    F/A-18s' own `build_cockpit`: the 1960s' aircraft use the same functions and must not move.
  - Not done: the nose leg is the old one stretched (`NOSE_K`), not the drawn one with its long drag brace; the
    wheels' wells and doors were moved, not redrawn; the pylons' places are read off small marks; the extension
    stands some centimeters proud of the wing's skin where it ends; the nacelles' undersides between the wheels'
    wells are simpler than drawn.
- **The F-35C against a drawing** (2026-12-29, the same request). Its numbers had been written by eye: the wing was
  1.2 m too far forward, the fins 0.8–1.3 m too far forward and too upright, the nozzle 1.3 m too far aft, the back
  0.2 m too high, the belly 0.15–0.4 m too shallow, the nose too wide, the canopy 0.5–1.1 m too far aft.
  - **The drawing**: a rendered three-view in flight (no wheels; Wikimedia Commons, "F-35C three-view.PNG", public
    domain; `review/ref-f35c.png`). No printed dimensions: its scale is the span (13.1 m = 565 px, 43 px a meter),
    which gives the length. **Heights are hung on the fins' tops at the published 4.48 m**: the belly is then 0.85 m
    over the deck under the bays and 0.61 m at the keel under the engine. The front view's heights were 0.11 m low
    against the side view's (the canopy's and the fins' tops): the side view was believed.
  - **Stations aft of the nose, as they are now** (x = 7.85 − station): the canopy 1.85 to 4.63, its glass ending in
    the point at 4.72 (`CAN`, `CAN_TRI`), the spine from 3.75 (`SPINE`); the intakes' faces 4.7 (`INTAKE`), a lip's
    outer corner 0.44 m ahead of that (`LIP`, `trunk_ring`: the part `body.intake`, its edge the material `edge`);
    the trunks lean 14° outward at the top (`T_ln`); the body ends at 13.2 (`END`), the nozzle at 14.0; a keel under
    the engine from 10.0 to 12.7 (`KEEL`, `K_bot`); the wing's leading edge at 5.985 + 0.671 z, its trailing edge at
    13.41 − 0.246 z, its height 1.9 (`W_Y`), leaving the body about 1.8 m out (`ROOT`); the fold still 4.735 m out;
    **the fins lean 21°** (`CANT`), their feet 1.42 m out at height 2.05, the leading edge at 11.48 + 0.885
    (y − 2.02), **the trailing edge leaning aft too: 13.91 + 0.483 (y − 2.07)**, the top 4.47, the rudder the last
    29 % of the chord; the tailplane 2.0 m up from 1.4 to 4.3 m out, its leading edge at 12.73 + 0.665 (z − 1.98),
    its trailing edge at 15.64 − 0.246 (z − 1.02), with a piece inboard of its root (to 0.92 m out) behind the
    booms' ends, which are at 14.25; the wheels where they were (main 9.4 and 1.95 m out, nose 3.55).
  - Hard points: `in` 2.9 m out at station 9.7, `mid` 3.85 at 10.0, `out` 5.3 at 10.5. Marks: the squadron's word
    from station 12.56 at height 2.9 (0.15 m letters), the ship's from 12.3 at 2.72, the fins' band at heights 4.12
    to 4.3, the chevron about station 13.5 (heights 3.5 to 3.88), the wing's ring at station 10.3, 3.5 m out.
  - The wheels are hidden in flight now (`HIDDEN`): they stood out of the body's sides.
  - **What the game's side has moved** (done 2026-12-29): `f35` in `js/paint.js` (the fin's edges: both lean now), `f35c` in
    `js/special.js` (`wing`, `tail`, `end`), the nozzle's place in `js/deck3d.js` (now x −6.15, y 1.8 on the middle
    line), and a new `?v=` for the file.
  - Not done: the wheels' places are not from a drawing (this one has none); the doors of the wheels' bays are
    plates; the control surfaces' hinges are at one share of the chord (the drawn ones are not); nothing of the
    weapons bays but lines.
- **The E-2D against drawings** (2026-12-29, the same request). Its numbers had been written by eye: the propellers
  and the nacelles were 1.3 m too far forward, the wing 0.65 m too far forward with too little sweep on its leading
  edge, the fuselage 0.35–0.5 m too high (and its rear top line 0.6 m), the nose wheel 0.85 m too far aft and the main
  wheels 1 m too far forward (a wheel base of 5.25 m for 7.1), the tailplane 0.27 m too high, and the outer fins
  reached too little below it.
  - **The drawings** (both Wikimedia Commons, looked at in the browser; `review/ref-e2-side.png`, `ref-e2-plan.png`):
    from the side a colored profile of the E-2C on its wheels ("Grumman E-2 Hawkeye.svg"), 70.8 px a meter by its
    length, which then gives the dish (7.26 for 7.32 m), the propellers (4.05 for 4.11 m) and the nose wheels —
    **it stands 0.2 m higher than the published 5.58 m, and its dish is drawn 0.11 m too thick: every height was taken
    0.2 m lower and the dish kept its true 0.76 m**. From above the plan of a line three-view ("Grumman E-2C Hawkeye
    0014.svg", GFDL), drawn turned 42.6°: **its plan is 4 % too long for its span** (its dish is an ellipse by
    that), so its stations were scaled to agree with the profile's (the nose, the propellers' plane, the dish's
    middle, the fins' trailing edge all do) and what lies across to the span of 24.56 m. **No front view was laid
    over**: that three-view's own is to yet another scale. The E-2D differs from the drawn E-2C in nothing that is
    modeled but its eight-bladed propellers.
  - **Stations aft of the nose, as they are now** (x = 8.8 − station): the windscreen 1.42 to 2.0, the roof 3.07 m
    up, the side windows to 2.72; the cooler's housing on the back 4.8 to 6.9, its top 3.33; the propellers' plane
    5.04, their shafts 2.76 m up and 3.3 m out; a nacelle 5.18 to 9.7, its top 3.18, its underside 1.7 forward and
    1.3 where the wheel goes in (6.6 to 8.8), its exhaust at 9.7 and 2.13 m up; the wing's leading edge at
    6.64 + 0.143 z, its trailing edge at 10.59 − 0.074 z, 3.1 m up at the root, **set 4° nose up at the root and 1°
    at the tip** (a section's `drop` in `lib.py`, new: how far its trailing edge lies under its leading edge);
    the fold still 4.25 m out, the flap ends and the aileron begins 7.0 m out; the dish's mast at 10.25, its middle
    5.19 m up; its pylon a housing from 9.5 to 11.76 under the dish on a post and four legs (to the back at 9.3
    and 12.6); the fuselage's top 2.86 under the wing, 2.7 at 12, 2.6 at 14, its belly 0.75, rising from 12; it ends
    at 16.6; the tailplane 2.78 m up on the middle line, rising 11°, from 15.4 + 0.1 z to 17.35; **an outer fin from
    1.47 to 4.82 m up** (2.1 m of it below the tailplane), its leading edge leaning aft both ways from station 15.62
    at the tailplane (`fin_le(y)`), its trailing edge at 17.55; an inner fin above the tailplane only, to 4.63;
    **the nose wheels at 1.5 (x = 7.3; it was 6.45), the main wheels at 8.63 (x = 0.17; it was 1.2)**, 3.3 m out;
    the hook 15.0 to 16.75.
  - Marks: the number at station 1.15, height 1.6 (0.32 m letters), the squadron's word from 12.6 at 2.2, the
    ship's from 12.7 at 1.92, the ring and diamond at 11.95, 1.4; the fins' band at heights 4.5 to 4.72, the
    chevron as it was. The atlas is as it was (`KX` 110, `KY` 91, rows 0, 1370, 1520, `Y_TOP` 5.8).
  - **What the game's side has moved** (done 2026-12-29): `TYPES.e2d` (its outline, its boxes and what `marks` draws: the
    propellers are 1.3 m further aft, the wing 0.65–1.0 m), the E-2D's numbers in `js/paint.js` (`FIN`: the fins
    are lower and reach from 1.47 to 4.82) and in `js/special.js` (`BODY`: wing, tail, nose), the nose wheel for
    `js/tow.js`, and a new `?v=` for the file.
  - Not done: no front view was laid over (the nacelles' breadth and how far out they hang are from the plan
    alone); the nacelles are one skin with a dark mouth, no cowl doors; the main wheels fold forward whole (the real
    ones turn flat) and their doors stay open; the cockpit is dark glass; the propellers' red line runs over the
    cooler's housing too (they share the top view); the dish's pylon legs are plain tubes.
- **The MH-60S against a drawing** (2026-12-29, the same request). Its numbers had been written by eye: the roof was
  0.2 m and the nose's point 0.3 m too high, the fairing over the gearbox 0.25 m too high, **the boom 0.3–0.5 m too
  high and half as deep as it is**, the pylon 0.5 m too tall and too upright, the tailplane 0.5 m too high and 0.3 m
  too far aft, both wheels 0.3 m too far aft, the cockpit's glass 0.8 m too far aft.
  - **The drawings**: the side view with printed dimensions out of the U.S. Army's operator's manual of the UH-60,
    whose airframe the MH-60S has (TM 1-1520-237-10; Wikimedia Commons, "Sikorsky UH-60 Black Hawk dimensions.png",
    public domain; `review/ref-uh60.png`): 48.4 px a meter by its four printed lengths (rotor, fuselage, wheel base,
    overall). **Its heights are 0.08 m lower than its own printed clearances** (the belly, the tail rotor): every
    height was taken 0.08 m higher, which gives the published depth of the fuselage (1.75 m) and height of the tail
    rotor (1.98 to 5.13 m). **Its rotor head is drawn 0.13 m lower still than the printed 3.76 m: the print was
    believed** (it is the published figure). Its front view is to no scale: laid over only to see that the track,
    the breadth and the engines agree. What lies across is from the plan of a three-view of the SH-60B, which has
    the same body and boom (Commons, "Sikorsky SH-60B Seahawk orthographical image.svg" by FOX 52, CC BY-SA 4.0; read
    by eye, not laid over). The drawn UH-60A carries stub wings with tanks, a jammer and a gun: none of it is modeled.
  - **Stations aft of the nose, as they are now** (x = 4.66 − station): the nose's point 1.0 m up; the window by a
    pilot's feet on the nose's side, 0.3 to 1.05 (`CHIN_LO`, `CHIN_HI`); the windscreen 0.88 to 1.26, the cockpit
    doors' windows 1.34 to 2.12 (sill 1.32, top 2.05), the seats at 1.7; the roof 2.25 m up from 2.1; the fairing
    over the gearbox from 1.92 to 8.0, 2.82 at its top; the engines 0.84 m out and 2.44 up, intakes at 4.05,
    exhausts at 6.45; `HUB` (the blades' plane) 3.5 m up; the gunner's window 2.76 to 3.38, **the cabin's door 3.42
    to 5.62** (`DOOR`; it slides 1.5 m), no window aft of it; the belly 0.47 m up to 7.5; the body narrows from
    6.2 to 8.2 into a boom 0.88 m wide and 1.5 m deep there (top 2.2, bottom 0.5), 0.48 m wide and 0.85 deep at
    12.4 (top 1.61, bottom 0.77), and ends as a cone at 14.12; **the pylon's leading edge at 12.55 + 1.03 (y − 1.58)**
    (`pylon_le`), its trailing edge from 14.37 at 1.63 to 14.72 at 2.1, upright to 2.5 and on to 15.47 at 3.48
    (`pylon_te`), its top 3.68; the tail rotor's hub at 14.565 (x = −9.905), 3.555 m up, 0.4 m to starboard, one
    blade upright at rest; the tailplane 1.5 m up (`STAB_Y`) from 13.5 to 14.58, its hinge at 13.95; **the main
    wheels at 3.5 (x = 1.16; it was 0.85), 1.35 m out, the tail wheel at 12.36 (x = −7.7; it was −7.93)**.
  - Marks: the number on the cockpit's door at station 1.38, foot 0.84, 0.32 m letters; the squadron's word on the
    boom from 9.1, foot 1.2; the emblem at 6.5, 1.35; the pylon's band at heights 3.1 to 3.3, its chevron about
    station 14.12 (heights 2.17 to 2.58); the red band round the boom at 11.9 to 12.12. The atlas is as it was
    (130 px a meter, rows 0, 310, 620, `Y_TOP` 4.45).
  - **The nose** (the user found its first cut "strangely crooked"): the anti-glare panel is a material of its own
    (`glare`, in no skin: a livery does not paint it) on the rings' own faces — painted in the skin, its edge was a
    stair where the top view and the side view meet on the nose's round — and the top view is as light as the side
    there, for the same reason. The rings' bands are not twisted any more where the glass begins: ahead of the
    windscreen (`SCREEN`, 0.88) the fourth band is the panel's half (`glare_hw`), whose edge runs into the
    windscreen's foot, and the fifth the strip that becomes the post; the band of the window by the feet comes to
    it over several rings. The nose has a ring every 4 to 10 cm.
  - **The user asked once for the door behind the main leg** (the leg stood in the door's middle): the real leg
    stands at the door's front edge — the wheel under the door's first step, the strut's top under the gunner's
    window just ahead of it — and so it is now. The test says so.
  - **What the game's side has moved** (done 2026-12-29): `mh60s` in `js/paint.js` (`half` 4.66, the pylon's edges, `band`, `old`,
    `code`, `emblem`, `waist`) and in `js/special.js` (`tail`, `nose`, `line`, `end`), the outline of `TYPES.mh60s`
    and `TYPES.mh60` (and whether `mast` 4.2 still puts the tail wheel on the deck), and a new `?v=` for the file
    in `js/deck3d.js`.
  - Not done: no plan and no true front view were laid over; the pylon and the tailplane still do not fold (the
    real MH-60S folds both); the rotor head is as it was, only lower; the main leg's strut is a plain tube; the
    windscreen is two panes with one post (the real one has two posts and a pane between); the window by the feet
    is a polygon with straight edges (the real one's corners are round); the anti-glare panel has no lines on it.
- **Words the game writes** (the user: names made to be changed in the game): the part `names` has a plate for
  every sign of every word, and its picture is a grid of all the signs (space, 0–9, A–Z, "-", "."; 8 × 5 cells).
  A plate's uv say which plate it is — the whole part of u is its place in the word, the whole part of v the
  word's number (the picture repeats, so it does not see them) — and the rest is the cell of the sign it shows.
  `GLB.write(g, word, text)` moves the uv by whole cells; a word is centered in its places and cut to their
  number. The F/A-18s have `number` (3 places), `squadron` (9), `ship` (10); the helicopter `number` (2) and
  `squadron` (8); the tractor `number` (2). The atlas itself still holds nothing that reads (both sides share
  its texels).
- **Hard points and stores** (the user: weapons made to be changed in the game): nothing hangs on an aircraft in
  its file. It has hard points — nodes with no shape: `tipL/R` (children of the folding wing; `roll` ±90, the
  rail holds from the side), `outL/R`, `midL/R`, `inL/R` at the pylons' feet, `cheekL/R` on the nacelles'
  corners (`roll` ±45, found on the skin by a ray), `center`. A store's `hang` = (along, up) is the point of it
  that comes to the hard point. `GLB.hang` hangs a copy that shares the store's geometry. `LOADOUTS`: the E and
  the F have `fighter`, `strike`, `tanker`, `clean`; the G `jamming`, `escort`, `clean` — by the kind of hard
  point or by its whole name. The pylons' hard points are well forward (stations 10.1–10.4) so that a tank's
  tail stays clear of the flap when that is down 38°.
- **Names are placeholders of our own** (no real unit's or ship's; the user has not chosen any — and the game can
  now write whatever it likes): the squadrons PETRELS (E), GANNETS (F), NIGHTJARS (G), MERLINS (the F-35C),
  CURLEWS (the E-2D), TERNS (the helicopters), the ship MERIDIAN. Constants at the top of `fa18e_marks.py`,
  `f35c.py`, `e2d.py` and `mh60s.py`. The marks painted in the atlas: a
  ring with a diamond, a dark band and chevrons on the fins, the anti-glare panel, walkways, the red warnings.
- `tools/blender/figure.py` is one person for all: `fig_objects(kit)` makes the parts that bend, `fig_baked(...)`
  puts a whole figure in a pose into another model's mesh (the pilots, the driver). Kits: `crew`, `pilot`. The
  face narrows to the chin and has a nose with a bridge (the user found the first one's flat nose comic).
- **The showroom reads all of it from the file**: the poses, a part that slides, what a pose hides, the SHOW
  buttons, the colors, the sets of stores (it reads the weapons' file once more as the armory), the words (a
  box to type each); the camera stands off by the model's size.
- **Found on the way**: in the formula model the leading-edge flaps turn **up** for a positive angle (their axis
  runs the same way as the trailing flaps'); the Blender model's axes run the other way, so the same `slat: 16`
  droops them, as it should. The formula model is left as it was (it still has its own tank and missiles).
- On the second PC: Blender must be open for the MCP tools; the preview is `deck-ops` in the repository's own
  `.claude/launch.json` there (not committed). Details of that machine are in the session's memory, not here.

## The game in 3D (7.5 pushed 2026-12-27, 7.6 on 2026-12-28)
`js/deck3d.js` draws what `SIM` has and says what is under the pointer; it changes nothing — the rules, the
orders and every panel stay the page's. **V** (or the button "3D", `?view=3d`) shows it in the board's place; V
again is the board. **The user looked at the first part (the state drawn, view only) and found four faults, all
mended the same day: a tow bar that did not bend, movement in jerks at 1×, tractors standing where an aircraft
stands, a ship that did not turn in 3D — and said to go on: picking and orders in the 3D view are built.**
- **Made when first asked for**: the renderer, the sky, the sun, the sea and six files (some 8 MB) — the board
  is drawn meanwhile with **the loading screen** over it (the user asked for one: `#loading`, a bar told by
  `start`'s `progress(done, of, what)`, eight steps). It cannot be made (no WebGPU and no WebGL 2) → the page
  says so and stays on the board.
- **The scene is the deck's frame**, as the ship's file is: an aircraft at (`a.x`, `a.y`) heading `a.h` stands
  at (x, 0, y) turned by −h. The ship is the file itself; every aircraft, tractor and figure is a `GLB.copy`.
- **Between two steps of the rules** (`glide`; the user: "movement is ragged at 1×"): the rules move things
  ten times a second, so everything they step — an aircraft's place and heading, the ship's course — is shown
  on its way from where the step before last left it to where the last one did: a step late, and smoothly.
  The page says how much of the next step has gone by (`G.part` → `V.part`); what is a function of the time
  (the approach, an elevator, a team's walk) is asked at the time shown (`now`). Under `?noloop` it is the
  rules' own state, exactly. **What moves by itself** (the sea past the ship, wings, radars, limbs) goes by
  the game's clock while that runs, at any speed, and by the page's own while the game is paused.
- **Where one is** (`where`: as the rules have it; `shown`: as it is drawn): on deck where the rules have it;
  riding an elevator at the platform's height (`down()`: the share of `K.LIFT` gone); in the hangar in its
  bay (`HANGAR`: bays along the center line, athwart); on the stroke along the catapult; coming in for its
  last `APPROACH.from` = 45 s down a 3.5° slope to the touch-down point, nose up. Away, in the stack,
  diverted: not drawn.
- **How one looks**: wings folded or spread by `a.spread`; on a catapult the pose `launch`; coming in and
  rolling out wheels, flaps and hook down (`LANDING`); the pilot seen only when `a.pilot`; stores once it is
  armed (or came back with a hung weapon) — the launch's tanker `tanker`, two of three others `strike`, the
  third `fighter`, by its id — and none (`clean`) before; its side number written (`GLB.number`). Parts turn
  to their pose at `RATE.part` °/s. The helicopter's rotor spins when it is not parked.
- **The deck's people**: three figures a team in the shirt's color (`SHIRT`: fuel purple, weapons red, repair
  green), where `SIM.teamAt` has them — walking, at work round their aircraft, or standing by the island.
- **Tractors** (`tractors`, `js/tow.js`; the user, twice: the bar "does not bend, as a lorry's does"; it "still
  drives crookedly"): the rules move the aircraft and say which tractor has it and when it has to be there; the
  tractor is drawn to fit. **Towing** (`TOW.track`, worked out for the whole move when it begins): a wheel goes
  where its bar points, so the bar lies along the nose wheel's path, and a tractor goes where it looks, so its
  heading lies along the path of its hook — each smoothed over some seconds before and after, so that it swings
  out before a turn. **By itself** (`TOW.drive`): arcs of 4.2 m and straights round the aircraft that stand, the
  island and an elevator that is down, the last meters astern to the nose wheel; where no such way is found in
  a short search, straight through. It is there when the rules say so: a way much longer than the straight one
  is driven fast (some 16 m/s, rarely). Those nobody needs stand in a row along the island's inboard wall
  (`tugs` in its file, `SIM.tugHome`).
- **The ship's course** (`course`; the user: "when she turns into the wind she does not turn in 3D"): the
  scene is her frame, so a ship that turns is a world turned about her. The sea runs from where the wind
  blows and the sun stands where it stands: on the flying course both are as the scene was made, on another
  they are turned by as much as she is off the wind (`SEA.turn(head, pivot)` about a point of her middle line,
  the water under it staying where it is; `SUN`). **Her wake bends**: the sea keeps her track and writes
  everything astern about it (`SEA.trail`, `track` — read `js/sea.js`); it is a function of the distance
  astern, so after more than a right angle it ends where her track comes back alongside, and grows again as
  she runs on.
- **The ship's parts**: the elevators go down with the rules' (`S.lift`), a catapult's deflector stands up
  behind whoever is hooked up, ready or on the stroke, its shuttle goes with the stroke, the radars turn.
- **Picking and orders** (the second part). `DECK3D.pick(S, px, py)` answers as `BOARD.pick` does: an
  aircraft — its model under the pointer (a ray against its triangles, asked only when the ray comes near
  it), or its room on the deck there — else the place nearest to the point of the deck, within 11 m. The
  page's clicks are the board's (`act`): an aircraft is chosen, a place sends what is chosen there,
  Shift+click adds one or queues, the right button lets go. **A press that moved the camera is no click**
  (`dragged()`: 5 px). The hangar is under the deck, so two buttons stand for it, bottom left: `#strike`
  sends what is chosen below (or says how one that is below comes up), `#below` looks inside.
- **Looking into the hangar** (`#below`, key **G**, `G.below` → `V.below`, `open`; the user's idea): the deck over
  the hangar is cut away — every material of the ship leaves out the box `HANGAR.cut` (`maskNode`: it casts no
  shadow either), a rust-red frame closes the cut, five lamps are lit (only then: elsewhere nobody pays for
  them) and the eye rises to where it sees in. Whatever stands on the deck there is not drawn: its outline is
  painted with its number over it. One below is chosen by a click, then an elevator or a place on deck; over
  each: BRING UP, MENDED IN 1:20, EL 3 IS COMING. The hangar's own team is seen at its work (`below`).
  The furniture is a file of its own (`assets/models/hangar.glb`, `tools/blender/hangar.py`: lines, frames and
  pipes, racks of tanks, engines on stands, benches, crates, a fork lift; 35 000 triangles), read after all
  else and shown only while the hangar is open.
- **What the board paints for the player**, flat on the deck (`ink`: one mesh of colored triangles written
  anew every frame — `tint`, `line` with dashes, `circle`, `outline`, `fill`): a ring under what is chosen,
  pointed at, or about to collide; the places the chosen aircraft can be sent to (green: now; amber: it
  would wait; red: no) and the one under the pointer; a place promised to one in the air; the way of
  everyone under way, the orders that wait, the orders kept for after; the way to the place under the
  pointer and who is in it; the handler's hints; a red line between two that will collide; the fire's ring;
  where the helicopter comes down.
- **Words over the scene** (`#tags`: a layer of the page over the canvas, `tag`): every aircraft's number in
  its role's color and — near by (under 260 m), or when it is chosen, pointed at or in trouble — what it is
  doing or lacks, as a sign (`SIGNS.of`, the same as the board's: "Signs on the deck" above); places' names; whom
  a way would meet and when; the time to a collision.
- **The camera** (`C`: az, el, d, the point looked at): drag turns, the right button or Shift+drag moves the
  point over the deck, the wheel comes nearer (8 m … 1.4 km). The near plane moves out with the eye, as in
  the showroom. A night shift has a dark sky, a moon for the sun and a dark sea (`mood`, `SEA.dusk`) and
  its lamps (`js/lamps.js`).
- **What moves** (7.6: what the rules do not follow is drawn by the clock — `shown`, not `where`; `at(id)`
  says it):
  - **A launch**: the stroke by the rules' own formula at the time shown, with flames in the nozzles
    (`burner`, `NOZZLE`) and steam out of the track; then `FLY.for` = 15 s of flight the rules know nothing
    of (`thrown`, `climb`) — up at 10 m/s, turning clear (the bow catapults away from each other, the waist
    ones to port), the wheels up after 3 s. The rules' `a.t0` is kept as `p.shot` with `p.cat`.
  - **The people at a catapult** (12.7; `js/catcrew.js`, `plan` is pure): in yellow a director, who calls the aircraft in, crosses his
    arms and hands it over, and the catapult's officer: a palm while they work at it, an arm that goes round, down on a knee with an arm
    along the track; in green two who hook it up at its nose wheel, run clear and put an arm up. They follow the rules' state and time, so a
    paused game stands still; they step aside for an aircraft that taxis through and crouch beside a launch. No rule knows of them.
    Two of the four with low graphics (`crew` in `FINE`). **Between two launches they wait** in a row close by, off the landing area and clear
    of every place and track (`rest`; the user, 2026-12-29: they vanished after each launch); farther than 380 m from the eye nobody is drawn.
  - **A landing**: the approach at 53 m/s, tire smoke, the run-out by the clock. **The wheels take the deck softly** (the user, 2027-01-02: from
    flight to the roll it was "too abrupt"; `TOUCH`, `runOut`, `squat`, `feetOf` in `js/deck3d.js`): the main wheels come down to the deck, not the
    model's middle; the legs give way and come back while the wheels stay on the deck (any model's `gearL`, `gearR`, `noseGear`); the nose comes
    down in 0.75 s; it rolls as fast as it came until the hook has its wire, and the braking comes and goes softly. From and to where the rules have
    it, in their three seconds: no rule knows of it. What lands or goes around goes on from when it was last seen, or it stands still for a frame.
    **The wire** its hook took (`wires`, `WIRE`: the second to the fourth, by its
    id) is hidden where it lay and drawn as two runs from its ends to the hook, and runs back when the
    aircraft folds. **One that was waved off or missed the wires goes round** (`p.away`: it was seen coming
    in, and now is neither coming nor down): from where it was, low over the deck and away — one that
    missed the wires runs on along the deck first.
  - **The helicopter** (`hover`, `HELO`): in over the port quarter to a hover 12 m over its place 4 s before
    the rules have it down, down at 2.5 m/s once they do (a few seconds after them), away over the port bow.
  - **Below** (`rolled`, `rollWay`): the aircraft stand slantwise to port and are rolled along a lane to
    starboard, nose first where they can, between an elevator and a bay; one going up sets off while its
    elevator is still coming down, one put away goes on to its bay after the elevator has left. Its label goes
    with it: none is written over one that is below the deck unless the hangar is open.
  - **One who walks** (`gait`): the legs go by the way that was gone, not by the clock (they stood still between two
    steps and the figure slid; the user, 2026-12-28).
  - **The teams at their work** (`WORK`, `JOB`): each of the three at a place of its own round the aircraft
    — on the side the rules send the trade to — and together again when it is done. The red shirts pull
    their cart (the armory's `skid`: two bombs that go as the arming does, one that comes back off a hung
    weapon); the purple have **a hose from the nearest point of the deck's edge** (`hoseTo`) while they
    pump — the rule "fuel and weapons on deck only" seen.
  - **Smoke** (`puff`, `fogDraw`: soft squares that face the eye, one mesh written every frame): the
    catapults' steam, the tires, and **a fire's flames and smoke** over the aircraft that burns.
- **A night shift's lamps** (7.7, `js/lamps.js`; `lanterns` in `js/deck3d.js` says what asks for one): eleven
  floodlights on the island (their strengths worked out together so that the deck is evenly lit), blue lamps
  along the deck's edge, the landing area's lines, the drop line at the stern; and what moves — full power's
  flames light the deck and the deflector, an aircraft with its pilot in wears red, green, white and a red
  beacon, one on the approach has its lamp, tractors their headlamps, a team at its work a lamp, the
  catapult's officer green wands, the director amber ones, a fire flickers, light comes out of the hangar where an elevator is down.
  - With WebGPU all of them are clustered (192 at most, 32 a cluster, 32 px tiles, 24 slices): they come and
    go with nothing compiled again. **Three.js sorts them as if the picture were not moved
    aside**, as the menu's is (dark squares on the deck, the user, 2026-12-28): mended in `tools/three-clustered.js`. With WebGL 2 the set is fixed for the night (the floodlights, 6 points and
    2 beams, unlit when nobody wants them — the strongest that are asked for win); the deck's edge only glows.
  - None but the moon casts a shadow: the floodlights shine through the aircraft. The sea takes nothing from
    them (her material asks only for the sun), so there are no lamps' reflections on the water.
  - The bundle is this project's own now: `tools/three-entry.js`, `tools/build_three.ps1` (Docker).
- **Rain** (7.7, `js/rain.js`; `weather`, `wetting`, `mood` in `js/deck3d.js`): the rules' squalls seen. The sky
  closes 45 s before one and opens after it (a gray sky, the sun dimmed, what is mirrored written anew in eight
  steps); 3600 streaks fall through a box about the eye, blown aft by the wind over the deck; a veil hides what
  is far (900 m); everything outside goes darker and shinier, **water stands in the deck's low places** — a mirror
  of the sky and, at night, of every lamp — ringed by the drops near the eye. The deck is soaked in 50 s and dries
  in four minutes. Below the deck it stays dry (by height: the materials are the same). Lamps have wider halos.
  The rain falls by the page's clock: not faster at 8×; it hangs in the air while the game is paused. The sea's state
  (`S.wx.sea`) makes the sea higher (`SEA.amp`). `?rain` makes it rain all day, to look at.
- **Snow** (7.10.1, pushed 2026-12-29; the user took all of the plan): `wx.snow` makes a day's squalls snow. **Rules** (`frost`,
  `hookedUp` in `js/sim.js`): work at 70 %, bolters as in rain; an aircraft 3:00 in falling snow on deck is **iced**
  (`SIM.iced`, `K.ICE`): its catapult takes 20 s more to spray the ice off; the hangar melts it, and it goes slowly by itself
  after the snow. Helicopters have none. Its sign is the flake beside the others (`SIGNS.ice`). **Drawn** (`js/rain.js`):
  flakes of their own (`FLAKES`), a white veil at 600 m, a pale sky (`daySnow`, `nightSnow`); it lies in drifts on the deck
  (`lie`, `LIE`), more toward the edges, less where they land, none on the catapults' tracks, and on each aircraft as much as
  it has caught (`p.frost`, asked for by every mesh: `onObjectUpdate`). Two of the crew spray it (`deice` in `js/deck3d.js`).
  `?snow` to look at. A single shift has it now and then, a deployment only in the north (7.10.2).
- **The north** (7.10.2, pushed 2026-12-29): three places of our own (`NORTH` in `js/operation.js`), one operation in five, a flake on its
  card (`op.north`). `weather` in `js/campaign.js`: snow for rain, about half of the shifts at night besides those dealt, falling
  more often (not on Easy). A single shift with snow is there, too; `?north`. **Drawn** by `wx.north`: a low sun (`LOW`), a colder
  sky (`dayNorth`, `nightNorth`) and sea (`SEA.cold`), and `js/north.js`: some 600 floes and a few bergs that lie still in the
  sea's frame and are pushed out of the ships' lanes (`aside`), no lamps and no shadows on them; on a clear night the northern
  lights, a wall 5.5 km off with two curtains in noise. **Not measured** on the UHD 770 (nor is the snow): with the next
  optimizing. Low graphics have a third of the floes.
  - Not done: no splashes thrown up and no spray behind what moves, no water running off, no wipers; nothing but
    the sky and the lamps is mirrored (no aircraft in the puddles); the ship does not pitch.
- **Measured** (2026-12-28, UHD 770, WebGPU, the Browser pane at 1920 × 1080 — the 3D view 1920 × 797; seed 1
  after 420 s, five views, the PC idle): **by day 56–69 fps**, 11–14 ms on the graphics card and 10–13 ms of the
  processor a frame. Of the card's time the sea is half (7 ms), the shadows 2.5, the aircraft 2; of the
  processor's the aircraft are half — 1600–2400 draw calls, half of them the shadows'.
  **At night, with some 80 lights: 37–47 fps**, 18–23 ms on the card (the lamps cost 5–9; sorting them 0.4–1).
  **With rain** (its materials and fog are paid for in all weathers): by day 53–59 fps dry, 46–57 in the rain;
  at night 35–43 dry, 33–41 in the rain (23–25 ms on the card at the worst).
  By day the clustered lighting costs next to nothing (0.3 ms). To be won, if wanted: fewer draw calls (small
  parts of an aircraft merged, no shadow from what is tiny), a cheaper sea.
- **Faster** (14.1, 2026-12-30). What was found with the speed test (below) on the UHD 770, medium graphics, 1920 × 1080:
  - The processor's time was nearly all draw calls, 2300 a frame: an aircraft had up to 100 pieces, a figure 18, each drawn once more
    for the shadows. Now **all of a kind are drawn at once** (`js/herd.js`, `HERD`): a model that is read becomes a few shapes, one a material
    (`paint`, `hub`, and one `plain` for all that has nothing but a color); every corner knows its part, and the parts' places are in a picture of numbers that is
    written every frame. 2300 → 200 calls, 17 → 4.3 ms, the same picture to the pixel (all 13 types, both ships, day, night, rain, snow, camouflage and
    special liveries). What to know of it:
    - `T[k]` is the file as it was read (js/paint.js measures it), `T[k].herd` what copies are made of (`thing`). The copy's tree has the nodes to turn and to
      hide, and stand-ins for the shapes, which no camera sees (`layers`); change a stand-in's material, and it is drawn with the others that wear it.
    - A color of one's own: `g.hue` (the deck's people); snow: `host.frost`. Another such thing wants room in the block's first point.
    - Glass, words, the letters and crests on the fins stay meshes of their own. So does the ship: what lies flat on her deck throws no shadow (`NOSHADE`).
    - Who stands `REACH` m out of the picture is not drawn.
    - A ray does not meet the shapes: a click asks `HERD.hit`.
    - `scene.matrixWorldAutoUpdate` is off: `HERD.muster` works the matrices out, last thing before the frame.
  - Frames piled up at the graphics card: 10 ms, 90, 10, 50 … at the same fps. The next one waits while more than one is under way
    (`DECK3D.late`, asked in `js/main.js`): 30, 40, 30, 30.
  - Every shift that was drawn, also those behind the main menu, left 2 to 4 MB behind: three.js holds on to a mesh that is taken off
    the scene while its material is still in use. An aircraft that goes is kept for the next of its kind (`gone`, `spare` in `js/deck3d.js`),
    a store that hung on a point stays with it (`GLB.hang`). 180 shifts in a row: 310–380 MB, before that 1130 and growing. **Do not
    make and drop meshes with shared materials**: keep them and hide them.
  - Tried and left: no smoothing of edges (−1 ms by day, −6 at night in the rain, but it shows), a smaller format of the picture (−1 ms, and it breaks
    what is half transparent). Next, if a phone wants it: fewer pixels when it gets slow.
- **Not done**: the teams' work is not said over an aircraft; the wind is not shown;
  a tractor does not go round one that is under way, nor round a deflector that is up; below nothing is
  towed (the aircraft roll by themselves) and two that are rolled at once may pass through each other;
  the pilots are in their aircraft or not, nobody walks to one; no wire is seen to lie
  slack, no barricade; the hose runs straight over whatever stands between the edge and the aircraft (and
  through the island for a place behind it); a figure at its work is one pose; the helicopter unloads
  nothing; in a turn of more than a right angle the wake is cut short; every aircraft is its own 26 000
  triangles and some 75 meshes with nothing merged or simplified by distance (see "Measured"); a tablet has no way to pan (two fingers).

**Not done, in the order it would be worth doing**
- The game draws the ship, the F/A-18E, the helicopter, the tractors, the people and the stores (7.5);
  the F/A-18F, the EA-18G, the F-35C and the E-2D are still only in the showroom. `GLB.copy` gives each aircraft
  its own `names` and each team its own shirt; aircraft that wear different skins would need `mats: ['paint']`.
- The E-2D and the F-35C are models only: no `TYPES` entry (their room on deck, their speeds), no place in the
  scenario. The F-35C has no cockpit under its dark canopy, no weapons bay that opens and no gun pod; the
  E-2D's cockpit is dark glass, its dish does not lower and its propellers are plain blades. The transport
  (C-2A or CMV-22B) is not built.
- The pictures inside a file are JPEG (the exporter's choice): the panel lines in the wear are a little soft
  close up. PNG would be sharper and several times larger.
- The F/A-18s: the atlas shows steps where its top and side views meet under the wing's root extension; the
  intakes' insides are light; in flight the wheel wells stay open (the doors are parts of the legs); the cheek
  hard points are aft of the wells, further back than on the real aircraft.
- The stores carry the shadows baked on their cart, and there is one bomb and no rack for two under one pylon.
- The figure is still simple (no fingers) and has no vest of its own for each trade; a fuel hose and its reel
  belong to the ship (7.4).
- The helicopter (now to the UH-60's drawing, see above): the tail pylon and the tailplane do not fold, and its cabin is only a dark opening behind the
  doors.
- Still the user's to say: our own reader, or three.js's `GLTFLoader` added to the bundle
  (`../pit-wall/tools/three-entry.js`, `build_three.ps1`); and the real names for the ship and the squadrons.

### Alive (14.5.6, built 2026-12-31)
- **She rolls, pitches and rises on the waves, and heels in a turn** (the user: without it "it looks a little strange"; `SWAY`, `swing`): by the sea's state, up to 1.8° and 0.8 m, with 3° of heel at her full rate of turn (never taken for faster than that: a turn made while the plan was looked at came as one frame's, and she went over by 45°). **The deck stays the frame of
  everything that is reckoned and clicked; the world is tilted against it**: the group `world` holds the sea, the sky, the escorts and the ice, and the eye is tilted with it, so the horizon is level and the ship moves. What
  the escorts let go (smoke, lamps) goes through `outside`; what flies is on the deck near the ship and in the world from 220 m off (`aloft`). It goes by the game's clock (no faster than twice), stands still when that does, and is
  nought in port, in the film, under an attack (missiles and tracers are reckoned about the ship), under `?noloop` and where the system asks for less motion.
- **The sky** (`heaven`): thin clouds out of the sea's soft noise, stars on a clear night, the glow round a low sun. Its material wants the sea's pictures, and those are made for a ship: `hullOf` before `stage`.
- **Two shifts in five are flown in the morning or the evening** (`dusk`, `SKY.dayLow`): by what the day was dealt, only looked at, no rule knows of it. Not at night, not in the north, not in the sandbox.
- **The fire crew fights**: two with a hose each, water in a bow onto the flames, one who points (`FIGHT`, `LANCE`, `WATER`). The flames sink and steam as `S.fire.left` runs down, so one sees how far it is.
- **Nobody stands like a toy soldier**: those who wait have six ways to (`IDLE`; at the catapults `ACT.rest`), change them now and then and are turned to each other.
- Not done: no landing signal officers; the clouds do not move with the wind; the sun of a morning is where an evening's is.

### What was wrong with the picture (14.5.4, built 2026-12-31)
- **The deck was so black that its wear and gray aircraft were lost on it**: for the material `deck` the wear counts as `wear^1.8 × 2.1` (js/glb.js).
- **Puddles looked like camouflage**: their edge is soft now and they mirror less (`pool`, roughness 0.24). **At night a wet deck was a white hole under the floodlights**: there it keeps most of its own roughness and is darker (`U.dark`, js/rain.js).
- **Snow on an aircraft lies in patches** that grow together, on what faces up, with the paint seen under it (`patch`, in the part's own frame: `positionGeometry`, so that it stays where it is as the aircraft rolls). It turned white altogether before (the user).
- **Lines stay to be read under the snow**: a third of it lies on white, yellow and red paint (`thin`).
- **Steam and smoke thin out where they go through the deck** (`fogMake`): they were cut off in steps.
- **The ship's shadow on the water is broken by the waves** (`receivedShadowPositionNode` in js/sea.js; not with low graphics, chosen when the sea is made).
- **An ice floe has a broken edge and one surface** (`plate` in js/north.js): it was a fan of eleven triangles, each of its own color.
- Not measured: what the two reads of the sea's shadow cost on the UHD 770 (it is on from medium up).

## The 3D deck (stage 7) — what the user asked for
- **Realistic, not stylised**: true proportions at 1 unit = 1 m; physically based materials (worn non-skid, painted
  lines, tire and oil marks, wet steel after rain); color management and tone mapping as Pit Wall has them; the
  aircraft modeled as the real types. **Concept first**: one aircraft and a piece of the deck, shown to the user,
  before the rest is built.
- **Many lights at night** (floodlights from the island, deck-edge and center-line lights, the wands, aircraft lights,
  afterburners). Two ways are known from the siblings. **The user (2026-12-27): clustered lighting "seems to
  work well and does not eat too many resources" — so the first way is the one to build in 7.7**; the UHD 770 is
  then a check of it, not a choice between the two (and WebGL 2 still needs its fixed pools):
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
when the user says so.** Stages 1–6 are gray-box on purpose: the game is proved before it is dressed.

0. ~~**Skeleton**~~ — done 2026-12-26: the folder, git, the stack, the tests in Docker, a launch config, the pure
   `SIM` and the seeded stream.
1. ~~**Gray-box of the loop — the gate**~~ — done 2026-12-26: the board, aircraft as outlines, places and ways, two
   catapults and the landing area, one launch and one recovery, active pause. The user played it: wants more depth
   (rearming, repair, hangars, elevators) and collisions.
2. ~~**Depth and collisions**~~ — done 2026-12-26, re-cut to what the user asked for: four elevators and the
   hangar, fuel and weapons teams, faults and repairs on deck and below, a spare, two launches in a shift; no
   automatic separation — warnings, hold / go, collisions. The user played it: "plays nicely, needs more work".
3. **The whole deck and its people** — built 2026-12-26: four catapults with their deflectors, the waist ones in
   the landing area, tractors as a resource, orders for after and for several aircraft, a place kept for the
   order that waits, the teams as figures by shirt color that walk to their work, pilots who man up before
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
   not start, a burst tire, a hung weapon, emergency fuel, man overboard, a fire, an alert launch, supplies by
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
   - 7.1 ~~**The F/A-18E**~~ — the showroom (`models.html`), the mesher, the airframe with what moves on it. Built
     and pushed 2026-12-27 (21 000 triangles, plain paint). The user looked at the pictures and asked for **the
     same model made in Blender**, to compare — and chose Blender.
   - 7.2 ~~Its surface~~: panel lines, markings of our own squadrons, wear; the pilot and the cockpit — done in
     the Blender model 2026-12-27, with the side number and the names ("The models made in Blender" above).
   - 7.3 **The other models**: the MH-60S, a tractor, the deck's people by shirt color, weapons and carts —
     built 2026-12-27 in Blender, in the showroom. The user looked and asked for changes, made the same day
     (faces, the helicopter's door and folding blades, the F/A-18F and the EA-18G, words and stores the game can
     change, wheels' bolts as a picture), and then for more (the two-seaters' canopy, the E-2D and the F-35C,
     lighter models, skins; then the F/A-18s' windscreen, the F-35C's back and canopy). Pushed 2026-12-27 when
     the user said to go on.
   - 7.4 **The ship**: the deck at 1 unit = 1 m with its markings, the island, catapults, deflectors, wires,
     elevators, the hangar; the sea and the sky. Built 2026-12-27 in Blender as a first cut, in the showroom
     (`models.html?m=ship`); then, as the user asked, her paint, rails and nets, and the sea from fishy.
     The user looked again: the elevators' flicker from afar and the foam, mended.
     Pushed 2026-12-27 when the user said to go on.
   - 7.5 The game drawn in 3D from the same state: aircraft where `SIM` has them, the free camera, picking
     and orders in the 3D view, the board kept as the second view. Cut into parts:
     - ~~the state drawn~~ — built 2026-12-27 (`js/deck3d.js`, key V, the loading screen): view only. The
       user looked: the tow bar, ragged movement, where tractors stand, the ship not turning — mended.
     - ~~picking and orders in the 3D view~~ — built 2026-12-27: the board's clicks, the places, a way's
       preview, the warnings' lines, words over every aircraft, a button for the hangar.
       Pushed 2026-12-27 when the user said to go on.
   - 7.6 **What moves** — built 2026-12-27: the launch (flames, steam, the climb away), the landing (the
     wire, going round again), the helicopter's flight, tractors that drive, the teams round their aircraft
     with a cart and a hose, the roll between an elevator and a bay, a fire's flames. The user looked: tractors
     that drive and tow along true curves with the aircraft waiting for them, no label over one gone below, the
     hangar opened by a button with its furniture — made the same day, pushed 2026-12-28. **The user put the
     next stage off: 7.7 only when they say so.**
   - 7.7 **Night and weather**, in parts (the user, 2026-12-28: "begin with the measuring, then the night's lights"):
     - the frame measured on the UHD 770, and the night's lights — built 2026-12-28 on the first PC ("A night
       shift's lamps", "Measured" above). The user looked at the pictures and said to push it and go on.
     - rain, a squall, the wet deck — built 2026-12-28 ("Rain" above), pushed the same day.
   - 7.8 **The escorts** (the user, 2026-12-28): the ships that sail with the carrier, seen far off — models of
     our own, not too detailed; their lamps at night. **Put off until the second PC is on: they are made in Blender like every other
     model** (the user, 2026-12-28: by code "would be illogical" when everything else is Blender's). They need
     named points where their guns and missile cells are: **they fire in the background** when the ship is
     attacked (the user, the same day; stage 9's failed intercept) — tracers, missiles going up, flashes.
     **The four models are built** (2026-12-28, the second PC: "The escorts" above), each from afar and from
     near by; putting them into the game is the first PC's.
   - 7.9 **The port** (the user, 2026-12-28): one model is enough — a dock with the ship lying in it, the escorts beside
     it, cranes, sheds and what else belongs there; seen behind the port's page (9.5.2). **In Blender, on the second PC.**
     **The model is built** (2026-12-28: "The port" above), with a berth for each escort; it waits for the user.
     Putting it behind the page is the first PC's.
   - 7.10 **Snow in place of rain** in some places, with a couple of northern ones added to `PLACES` (the user, the same
     day): flakes, a white veil, snow on the deck's edges, ice on the water perhaps. Needs no Blender.
   **Assets may be files** (the user: this is not a wallpaper and will not be run without a web server): models,
   textures, sounds need not be packed into scripts — `assets/` when there are any.
8. **The interface** — **a main menu for the game** (the user, 2026-12-28): what the start card does now — a
   new shift, its length and difficulty — and settings, in a place of its own before the deck; cards, state icons over aircraft, alerts, the radio's subtitles, shortcuts, speeds, settings;
   a tablet's layout. Where an aircraft can be served and where not must be seen at a glance (the user's ask).
   **The user (2026-12-28): there is too much text, some of it does not fit, above all when something breaks —
   to be mended after the main menu.** The plan the user agreed to the same day, in three parts, each with a
   report and a stop:
   - 8.1 **The main menu** — built 2026-12-28 ("The menu" above), the user: "otherwise good", pushed: over the ship in 3D that launches and lands by itself; New shift (length, difficulty,
     day or night, weather, seed), Continue (a shift is saved at once, not with the campaign), How to play (today's
     rules in short pages; the lessons with pictures stay stage 10), Settings (graphics quality **with a limit of
     the frame rate**, the view at the start, the text's size, hints), a pause menu on Esc; **a stylish loading
     screen** (the user: now it is only a bar in a box, and the menu needs all of it read at once). **The game
     opens in 3D**, the board stays on V.
   - 8.2 **Less text** — built 2026-12-28 ("The panels" above), the user: "the interface looks good"; pushed: three columns below (launches, landings, what is chosen), the crews and the radio as small
     blocks at the edges; the chosen aircraft's card with buttons in place of "Orders"; states as icons and bars;
     troubles as an icon, a number, a time and two to four words of what to do; **the aircraft
     that come back as small icons in a column at the side** (the user, 2026-12-28: in 3D they are out of sight and
     cannot be managed there — today only by their lines in the Recovery list); the bridge as an arrow, a yes or
     no and the sea room, numbers on pointing.
   - 8.3 **Plain on the deck** — built 2026-12-28 ("Signs on the deck" above), pushed: icons over the aircraft in place of words, where one can be served seen when a
     place is chosen, labels that neither show through panels nor lie on each other; a test that no text is cut
     at 1280, 1600 and 1920 px with everything going wrong at once.
   - 8.4 **Every word of the interface read over** — done 2026-12-28 ("The words" above), the user: "ok", pushed — (the user: "trouble", "shift no.",
     "advice" sound odd — those are Incidents, Seed, Hints now; "will not start" is an engine fault). How they want it: plain, usual game English — say
     "aircraft", not "one"; "queue a move order", "the selected aircraft"; no clipped or bookish turns.
9. **The campaign** — the deployment's shifts, the debrief and the score, experience and delegation, saves.
    **Missions** (the user, 2026-12-28): the aircraft are not just launched, they are sent for something, and some
    of it matters more — "it adds not only motive but depth". Their examples: a flight to intercept an aircraft
    that threatens the ship goes before a strike on distant positions; a flight scrambled at once to support
    allies on the ground. So a launch is made of flights, each with a mission, a priority, a time by which it
    must be off and what comes of being late; new ones come up in the middle of a shift.
    **The air wing's other types come in here** (not before, as had been proposed), **dealt out by mission**: the
    two-seat F/A-18F to strikes and support of the ground, the EA-18G (jamming, escort) and the single-seat E to
    intercepts and patrols; the E-2D as the eyes in the air and helicopters as aircraft of the player's own are
    wanted too. The F/A-18F, EA-18G, F-35C and E-2D models exist; each needs its `TYPES`, its crew and stores,
    its place in the scenario. **A plan of the stage goes to the user first**, as for stage 8.
    **The plan and the user's answers (2026-12-28)** — four parts, a report and a stop after each: 9.1 missions
    (a launch is made of flights of 1–4, each with a mission, a priority, a deadline, a load); 9.2 the new types on
    deck; 9.3 the deployment (a map, shifts one after another, a debrief, damage and losses carried over, the
    transit at the end); 9.4 the crews' experience and delegation. Decided:
    - **Combat is told by the radio and the map — but for an intercept that fails** (not launched, too late, or the
      fight lost): then it is seen at the ship — the close-in guns firing, missiles coming in, a hit, a fire, and
      something at random out of order; the escorts fire too once they are there (7.8). The effect is written so
      that any ship can fire: from a list of points, the carrier's first.
    - **A deployment can be lost**, not by one shift: the ship has a reserve that failed important missions eat.
    - **Who flies what is as real tactics have it** (so the EA-18G jams and suppresses air defenses with a strike;
      it does not intercept), in the new kinds of mission too.
    - **The length is by difficulty and chance**: the easiest 4 shifts of 1–2 launches; the hardest 8–16 shifts of
      2–6, even 8 launches, with harder missions.
    - **The missions** (the user agreed to the list): in 9.1 patrol, strike, CAS, intercept, tanker, Alert 5 (an
      interceptor ready on a catapult), SEAD, escort, anti-ship, combat rescue; in 9.2, with the types they want,
      early warning (E-2D), recon (F/A-18F), rescue, medevac, fast boats (MH-60S). A sub hunt waits for an MH-60R.
    - **An aircraft that is shot down is lost for the deployment**; now and then a replacement comes between
      shifts. **The next shift then begins with the new aircraft landing** (the user's idea): they come before the
      first launch — its window moves by that much and the shift is that much longer; nothing else of it changes.
    - **Every deployment has a name and an aim** (the user, 2026-12-28): "Operation Windbreaker: support the landing of
      allied troops, in order to …". **Countries are not named, or have names of our own.** There are to be many
      descriptions — put together from parts by the seed (who asks for help, where, what for, what stands against it,
      what has to be held or reached) — and **the aim decides what is played**: which missions come more often, and a
      special one of its own (covering the landing at its hour, an evacuation by helicopters, ships of a convoy to be
      guarded, …). The user took all ten
      (2026-12-28), **with several names for each kind, and one of three to choose**: Windbreaker (a landing: four aircraft
      overhead at its hour), Safe Harbor (rescue teams in an unstable region: fighters over their camp), Long Rope (a convoy through a strait), Glass
      Ceiling (a no-fly zone, relieved in the air), Broken Lantern (air defenses: one great night strike), Iron Tide (a
      fleet: find the flagship), Quiet Bridge (a truce: hardly a strike, always an alert), Safe Passage (pirates:
      ships under attack, then a strike on their base), Lost Shepherd (a crew to bring home), Last Light (cover a retreat: CAS after
      CAS). Places of our own: Tarsk Islands, Orlen Strait, Cape Merrow, Sable Coast, Republic of Kelvary; the enemy
      is "the coastal forces", "the northern fleet". **The wing is strike aircraft, so every operation is played with them** (the user,
      2026-12-29: evacuating a city and bringing help by two helicopters looked odd; the rescuers and the pirates took their
      places; `OPERATION.mend` gives a deployment that is under way the new one).
    **After 9.4, before the words are read over (9.6): 9.5, what stays between deployments** (the user, 2026-12-28).
    Surely wanted: **the aircraft and the ship can be customized** (skins: the livery is a layer of its own already;
    numbers, squadrons' and the ship's names are written by the game). Perhaps a little management of resources and
    upgrades. Perhaps a **permadeath mode**: with too much damage the ship sinks and all progress is lost — at least the
    resources; skins may stay. **A plan with proposals goes to the user before anything of it is built.**
    Also there (the user, the same day): **aircraft are bought, and losses stay from one deployment to the next**. The
    hardest difficulty is to be eased with it.
    **Readiness is split in two there** (agreed 2026-12-28; the user asked what it was: "a kind of HP?"): the ship's
    condition (hits, fires: at nought she sinks in the permadeath mode) and the command's confidence (missions: at
    nought the ship is called home).
    **9.6, the words**: also the operations' descriptions — the user finds them "so-so" —; **"tug" in place of
    "tractor"** everywhere; all texts of the crews' initiatives anew — and **how the initiatives work is looked at again:
    do they get in the way of playing?** And **the ship is "the ship", not "she"** in what the player reads (the user:
    right by grammar, but it sounds odd): "The ship is towed to port".
    **It ends with the transit** (the user's idea, 2026-12-27; 2026-12-28: it belongs at the campaign's end):
    after a long operation (several shifts) the ship leaves for another station and the whole air wing comes
    aboard — every aircraft lands and has to be put somewhere: a puzzle of packing the deck and the hangar
    tight (no launches; who goes below, who is chained down where, what must stay reachable). True to life: a
    carrier in transit carries its whole wing, the hangar holds less than half of it, and the deck is packed.
    **The plan of 9.7 the user agreed to (2026-12-28)**, a stop after each part: **9.7.1** the second color, eight patterns, the
    ship's camouflage — pushed; **9.7.2**, pushed: a lead aircraft for each squadron (it alone wears a
    special livery: at first the one that has flown most, the player may choose another; shot down, the next one has it), a
    switch for the whole squadron, the new achievements and the first nine liveries; **9.7.3**, pushed: the other nine, all of them
    looked at on all six types. Smaller pictures with low graphics. The liveries (what opens each; * a new achievement):
    Lone Wing, gray with one red wing (win with permadeath); Blue Wings (five stars); Ribbon, light gray with blue bands (25
    good intercepts*); Yellow Tips, camouflage with a yellow nose and wingtips (three aircraft with five stars*); Night Ghost,
    black and red (win on Hardest); Three Claws, dark gray with three light strokes on the fin (no aircraft lost on Hard*); Old
    King, dark with orange wingtips (100 sorties of one aircraft*); Airshow, blue and yellow (50 landings in a row with no
    wave-off*); Star Show, white with red and blue wedges (three wins); Red Show, red with a white stripe (a shift at
    100 %*); Independence, red, white and blue (win); Black Jet, black with a white stripe (50 night sorties*); Black Tail,
    gray with black fins edged in yellow (10 good SEAD missions*); Pacific, navy blue over white (an attack beaten off without
    a hit*); Stripes, gray with black and white bands (win operation Windbreaker*); Gull Gray, light gray and white with a
    bright fin (five wins*); Test Flight, white and orange (every upgrade of the ship*); Gold, dark with gold (all the rest*).
    **9.7, more to paint** (the user, 2026-12-28: **right after T4**, **more liveries than
    the examples below, and a plan of them goes to the user first**):
    - **Camouflage** and **a second color** on an aircraft: patterns (splinter, two-tone above and below, desert, sea, a
      winter one for the northern places of 7.10) drawn on the livery's canvas in the player's two colors (`livery` in
      `js/paint.js`), one more row on the page Colors.
    - **Special liveries** that nod to real life and to Ace Combat: the user's examples are a display team in blue and yellow
      like the Blue Angels, a gray jet with one red wing (Solo Wing Pixy, AC0) and a gray one with blue wings (Cipher, AC0).
      Colors and the idea of a scheme are taken; names, emblems and lettering are our own (the project's rule: nothing
      copied). Opened by achievements or by an aircraft's stars, so that they are something to earn.
    - To know beforehand: both sides of a model share one picture, so **one red wing cannot be painted in it** — it wants a
      mask by the side in the material (TSL: the sign of the model's z, within the wing) or another atlas from Blender.
      Every new livery has to be looked at on all six types, and later on the sixties' aircraft.
10. **Lessons** — the plan the user agreed to (2026-12-29), a stop after each part. **Five**: Moving and launch (they had the
    first two made one), Landings, Turnaround, Incidents, Full cycle. **10.1** the machinery, the page, the first — built
    ("The lessons" above); **10.2** Landings and Turnaround (Shift+click, to queue, belongs there); **10.3** Incidents and
    Full cycle (no pointing in it: a hint only when the player is stuck), the first lesson offered once when the game is
    opened for the first time, How to play leading to the lessons, short lines in the usual game the first time something
    happens (ice, an urgent mission, the port; `PREFS` to turn them off), an achievement with an emblem for all five;
    **10.4 all of the stage's texts read through once more** (the user asked for it as the last part). What was said of it
    before: hints from the handler. **With pictures** (the user, 2026-12-27: "now it
    is simply a great deal of text"): the start card's wall of text goes; each rule is shown — a picture or a
    short animation of the board with the thing pointed at — and tried by the player, one at a time.
11. **Sound** (11.1 and 11.2 built 2026-12-29, 11.2 waits for the user: "The sound" above) — the deck, the catapult, the wire, the radio; music. The user (2026-12-28):
    - **Real recordings only**: they have liked generated sounds in none of the projects. Generated ones may be there
      only as a background, and few. The sea's sound can be taken from `../fishy`. Every recording's source and license
      is written down (the repository is public, PolyForm Noncommercial: a recording has to allow that).
    - **Music and voices are made by us, as for the wallpapers, on the PC with the RTX 5080** (the second one).
    - **Voices**: new ones, alike in manner to those of `../Earth Fleet Task Force` (the user finds them great) but not
      the same: it should not repeat itself.
    - **Music**: inspired by the soundtrack of Space Battleship Yamato — its spirit (a full orchestra, brass, a march, a
      wide and somewhat sad melody), with melodies of our own: nothing quoted or copied. **Several themes are to be tried**
      (the user, 2026-12-29), for them to choose from; two more to be inspired by: the soundtrack of the film Top Gun (synthesizers
      and an electric guitar of the 1980s) and those of the Ace Combat games (an orchestra with a choir, rock, electronics). The
      same holds: the spirit only.
    - **Agreed with the user (2026-12-29); the whole stage is handed to the second PC's session**, on a branch `sound`, in parts with a
      stop after each: **11.1** the deck (engines at idle and at full power, the catapult, the hook in the wires, helicopters, tugs,
      elevators, the sea and the wind over the deck); **11.2** incidents, weather, the ship's alarms, quiet clicks of the interface;
      **11.3** music; **11.4** voices; **11.5** the balance of it all, the size of the files, the telephone.
      - **Music in a shift: always there, calm, almost ambient; at events it goes over into active music** (an attack, an incident, a
        busy recovery) and back. First three variants of a main theme to choose from (Yamato, Top Gun, Ace Combat), the rest after the
        choice.
      - **Voices: only what matters** (landed, bolter, wave-off, launch, the alarms), put together of pieces: a number, then what is said.
      - Every sound has its cause in the picture: the nearer the camera, the louder; on the plan all of it is even and quieter. At 1× and
        2× everything, at 4× and 8× the background, the alarms and the music. Paused, the deck is still.
      - Four volumes in Settings: deck, alarms, voices, music. Nothing sounds before the first touch, nor while the page is hidden; files are
        asked for when they are to be heard, music a track at a time.
      - Freesound (CC0 or CC BY, looked at one by one) and DVIDS (public domain, live sound only, never the music of a video). **A list with
        licenses and sizes goes to the user before anything is downloaded.** `assets/audio/SOURCES.md` names each: author, link, license.
      - **Whose is what**: the second PC — `js/sound.js`, `js/music.js`, `assets/audio/`, `tools/sound/`, `tests/sound.spec.js`; they read
        `G` and `S` once a frame and change nothing. In the shared files only a line or two: `js/main.js` (the call), `js/save.js` (`PREFS`),
        `js/menu.js` (Settings), `index.html`. The first PC goes on with 12 meanwhile and runs the suite on the branch before it goes to `main`.
12. **More to play** — what stage 9 leaves of helicopters and of more types in the air wing; surge days,
    a second ship with another puzzle. **The user (2026-12-28): a ship of another era, the sixties for example** — a smaller
    ship and other aircraft (the F-4E was their example; the carrier's own Phantoms were the F-4B and F-4J), and the rest
    of a wing of that time (A-4, A-6, F-8, E-1 or E-2A, SH-3), all real types made in Blender. It takes the place of the
    first idea, a smaller deck with vertical landings (the user agreed).
    **The F-4B is built** (2026-12-28: "The 1960s" in the models' section), with the stores of its time; pushed.
    **Its models are made ahead of time on the second PC** (the user, 2026-12-28), after the escorts and the port: F-4B, A-6A and the EA-6A (built; in place of the F-8E, which the user dropped), A-4E (built, pushed), E-1B (built, pushed), SH-3A (built, pushed),
    KA-3B (built, pushed), and the ship — a Midway-like deck of 295 m, three catapults, three elevators, one in the
    middle of the deck (**built and pushed 2026-12-29, in the showroom only**, with its hangar's furniture). **Its deck is numbers
    first** (`tools/blender/deck60.json`, written by `tools/deck60.py`): the rules are built on the same file.
    **The plan the user agreed to (2026-12-29), a stop after each part**: **12.1** the deck in the rules, ships as modules
    (built: "The ships" above); **12.2** (built 2026-12-29) wing and missions: F-4B, A-4E, A-6A, EA-6A, E-1B, KA-3B, SH-3A, a new mission,
    submarine hunt (missed: a torpedo hits the ship), the operations' words without modern things, the balance; **12.3** (built 2026-12-29) 3D:
    the ship, its hangar, aircraft and weapons, read only when it is played; **12.4** (built 2026-12-29) a second ship for the player: the era
    chosen when a ship is made, own port and funds, shared achievements, two ships kept at once, each with a deployment;
    **12.5** (built 2026-12-29) paint for the seven types; **12.6** (built 2026-12-29) the telephone, the words, the deployment's balance; **12.7** (built 2026-12-29; the user's idea) the people at the catapults, who signal to the pilots. The escorts of the time are in the game (2026-12-29);
    the lessons are on the modern deck only.
13. **Modes** (the plan agreed to 2026-12-29, a stop after each part): **13.1** statistics and records (built); **13.2** the daily shift: one a
    day from the date, the same for everybody, harder toward Sunday; as many tries as one likes, the first one goes into the row of days, the
    best beside it (built); **13.3** Surge: launches closer and closer, ends with three launches missed or the ship at 0, scored by sorties flown;
    (built 2026-12-29) **13.4** (built 2026-12-29) a sandbox: incidents and missions at a button, no points, no end. All four in a row on the page of the single shift. No
    funds and no experience from them; two or three achievements for the daily shift and Surge, none for the sandbox.
    **Touch** (the user, 2026-12-28: "ideally we add it"): an interface for tablets and telephones — a tap for a click,
    a long press or a button for Shift (queue, several aircraft), one finger turns the 3D camera, two move and zoom it,
    drag and pinch on the plan and the map, targets of a finger's size, nothing that only a hover says. **On a telephone
    landscape only**: held upright it asks to be turned. The old lines "a tablet's layout" (8) and "a telephone" (14) are
    this. **When: right after stage 9** (the user, 2026-12-28), before the lessons, which have to teach both.
    **Done 2026-12-29 and pushed the same day to the branch `models-to-drawings` (the user: "compare all the other aircraft with drawings and correct them"): the F/A-18E, F and G, the F-35C, the E-2D, the F-4B and the MH-60S are corrected, their files written anew. The game draws five of them from the same files: what its side moved for each is under "What the game's side has moved" in the models' section — done on that branch by the first PC the same day.** Later (the user, 2026-12-28): the models made before drawings were laid over them are to be compared with
    drawings the same way** ("How a model of something real is made" in the models' section) and corrected where
    they differ: the F/A-18E, F and G, the F-35C, the E-2D, the MH-60S, the F-4B; the tractor and the ships
    where they have a real pattern. The A-6A, the EA-6A, the A-4E, the E-1B and the KA-3B were made that way already; the SH-3A too, but from a drawing with
    no dimensions: a better one would be worth a second look.
14. **The finish** — performance on both PCs, the app (PWA), the README and a trailer; then, if wanted,
    a desktop build for a store. **Before the release (when the game is called finished) the speed test is hidden or taken out of Settings** (the user,
    2026-12-30). **Near its end every text of the game is read through once more** (the user, 2026-12-29), when nothing new is
    to come: all the lessons played on both kinds of page, How to play, the tips of the first time, the menu, the radio, the end cards; against
    "The words" and against what the game does by then.
    **14.5 What a look over the whole game found** (2026-12-31, the user: "look through the project, what can be added or improved"; agreed to in this order, a stop
    after each part; pictures of trials and the reports are not kept):
    - **14.5.1 It does not fail** (built 2026-12-31: "When something fails" above).
    - **14.5.2 The interface** (built 2026-12-31: "What the interface answers to" above): a reflex Space throws an alarm away unread; on a telephone a wave-off or a missed launch is seen only in the score; the labels in 3D look like buttons and are not; no Select for the
      helicopters of the 1960s in an alarm (two-digit numbers); the end card's text shows between its buttons on a telephone; the plan's numbers are small and the wheel does not enlarge it; large text
      breaks the panels at 1366 × 768; the last order cannot be undone; taps between two aircraft.
    - **14.5.3 The rules** (built 2026-12-31: "The deployment" above): Easy is won by doing nothing (5 of 5), Normal by an order every two minutes: a poor shift has to cost confidence; the reward does not depend on how well a deployment was won;
      SEAD is never dealt on Easy and Normal, so its achievement cannot be had there; a wing of 31 without a larger hangar plays worse (86 % → 72 %) and the port does not say so; the end table leaves out the limit of −40 and the
      repair overnight; "Incidents: None" has a Medevac; the computer can leave an aircraft in the landing area for a whole shift (operation `nofly`, seed 402, second shift, 31 aircraft). **Giving a mission to another aircraft seems to make the game too easy** (the user, 2026-12-31): `MISSION.assign` costs nothing
      today, the pilot is aboard at once. Measured the same day (16 days of two launches each, an order every 20 s, a swap only where the next minutes played both ways are better with it): about one a
      shift, worth 88 → 94 % on Normal, 81 → 86 % on Hard, 65 → 73 % on Hardest, with nearly half as many missed launches. The user's idea, a pilot who takes longer to get ready, does next to nothing at one or two
      minutes (93, 86, 71 %): it wants three or four, or some points, or both. The numbers go to the user before the rule is changed.
    - **14.5.4 The picture** (built 2026-12-31: "What was wrong with the picture" below "The game in 3D"), no new models: the deck is too black (its wear does not show: `wear^1.8 × 2.1` for the material `deck` was tried); puddles look like camouflage, and floodlights burn a white hole in the wet deck at
      night; steam ends in hard steps at the deck; snow hides the markings; **snow on the aircraft
      looks odd, they simply turn white** (the user, 2026-12-31: it should lie on what faces up, in patches, thin at the edges, and the paint be seen under it); the ship's shadow on the water is ruler-straight.
    - **14.5.5 Handier** (built 2026-12-31: "What the interface answers to", "The deployment"): a "To catapult" button and key; progress saved to a file and read from one; fewer frames while paused; what lost a deployment, said on its last page.
    - **14.5.6 Alive** (built 2026-12-31: "Alive" under "The game in 3D"): **the ship rolls and pitches on the waves and heels in a turn** (the user, 2026-12-31: "it looks a little strange" that she does not; near the end, after what matters more. The deck stays the frame of
      everything that is reckoned and clicked: the sea, the sky and the camera are tilted against it); clouds and stars, mornings and evenings; the fire crew with hoses and water; people in different poses.
    - **14.5.7 The models looked at once more** (the user, 2026-12-31), on the second PC, whose session is offline just now: **remind the user, and ask that session when it is back**. Seen by the user on today's
      carrier: a triangle is missing under the forward starboard elevator; seen from astern there is a narrow gap between the deck and the stern's plating. Then all the other models, the same way.
15. **After the release: a third era, the middle of the 1980s, the F-14's** (the user's wish, 2026-12-30: "the F-14 Tomcat, like Top Gun"; to be done after the
    release, as its first large update). A proposal, from memory: to be checked against sources before any of it is built.
    - Her wing: the F-14A, the A-7E (later the first F/A-18A), the A-6E, the EA-6B, the E-2C, the S-3A, the SH-3H, the KA-6D. New models: the F-14A, the A-7E,
      the S-3A and the EA-6B with its four seats; the A-6E, the KA-6D, the E-2C and the SH-3H out of those there are (A-6A, E-2D, SH-3A).
    - A ship of her own, not a copy of today's: the real ones of that time are nearly today's. Rather an older type, with an elevator at the forward end of
      the angled deck, in the way to its catapults: a puzzle of its own. A file of its own ("To add a ship").
    - What plays otherwise: the F-14 is large and does not fold its wings, it sweeps them back; bombers met far out, more hunting for submarines.
    - Names and emblems of our own; of the film only the mood.
16. **After the release, smaller things** (the user, 2026-12-31: "write it down so that it is not lost"), out of the same look over the game:
    - **A condition with each operation**, if the player wants one, paid in funds: no wave-offs in two shifts, no more than 18 aircraft, a win with more than 80 % confidence. A reason for the next deployment.
    - **Something to do with experience once everything is bought** (after 15 to 21 shifts, in the third or fourth deployment): a crew at its best for one shift, a faster repair, a fourth and dear step of training.
    - **The wind changes once during a shift**, by 30 to 60°, announced: then the course, the sea room and the time are a decision again. It wants a look at the handler and a balance run.
    - **A key for the camera** (C) that goes from the waist catapults to the bow's, to the landing area and home; on a telephone a gesture or nothing.
    - Also seen then: "Copy result" for the daily shift; a key that goes from one thing that wants attention to the next; keys that can be changed, a gamepad.
