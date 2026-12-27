# Deck Ops — design concept

Status (2026-12-26): the user has answered the main questions (§10) and the first stage — a grey-box of the loop — is
built; what is true of the code is in `CLAUDE.md`. **A game, not a wallpaper**: it is played with attention, has sound, sessions, a score and ways to
fail. Written from Carrier Strike Group (the ship, the air wing, the radio), Code 3 (units and a dispatcher on a graph),
Motherbase and Pit Wall (a pure `SIM`, saves, the frame's machinery).

## 1. Pitch

You run the flight deck of an aircraft carrier. The air plan says what must fly and when; the deck is too small for
all of it. Every aircraft is a piece on your board: bring it up on an elevator, have it fuelled and armed, get it to a
catapult through the others, launch it — and have the landing area clear when the last flight comes back low on fuel.

A management puzzle about **space and time**: a sliding puzzle whose pieces weigh thirty tons, on a clock.

## 2. Pillars

1. **Planning, not reflexes.** Active pause: orders are given with the game stopped; speeds ×1 / ×2 / ×4.
2. **Few rules, all visible.** (a) two aircraft never share a place; (b) an aircraft needs a free way; (c) a launch
   needs fuel, weapons, a pilot, a catapult; (d) a landing needs a clear landing area; (e) every job takes time and a
   crew. Everything else follows from these.
3. **The colours of the shirts are the interface.** Crews are teams in their real jersey colours — yellow directors,
   blue handlers and tractors, purple fuel, red ordnance, green catapults and wires, brown plane captains, white
   safety. One sees at once who is busy where.
4. **Failure is told as a story, not a screen**: a wave-off, a bolter, a tanker sent up, a diversion ashore — the
   score falls long before the shift is lost.
5. **Original work in its genre**: our own ship, squadrons, names and callsigns; nothing from any existing game.
6. **It looks real** (the user, 2026-12-26): the 3D deck is to look like a photograph of a flight deck, not like the
   stylised Carrier Strike Group — true proportions at 1 unit = 1 m, physically based materials (worn non-skid, painted
   lines, tyre marks, wet steel), real light: sun and sky by day, and by night the deck's own floodlights, wands and
   the aircraft's lights. Aircraft are the real types of an air wing.

## 3. The deck

- **Two views of one state**: the **deck** (the 3D isometric scene, alive) and the **board** (straight from above, flat
  outlines on a table — the handler's own planning board, which is what real flight-deck control uses). Orders work in
  both.
- **Places**: four catapults (two on the bow, two on the waist — the waist ones lie in the landing area), the landing
  area with its wires, four elevators to the hangar, parking rows (the bow, the "street" by the island, the stern, the
  sponsons), helicopter spots, the hangar below (a second, smaller board).
- **A piece**: its footprint with wings spread or folded, its state (fuel, weapons, pilot, up / down for repair),
  its task in the plan.
- **Moving**: click an aircraft, click a place. It goes by tractor or under its own power along a way that is
  reserved for it; a way that is blocked is shown, with what blocks it. Orders queue. A group can be sent at once
  ("park these forward").
- **Wind and the ship**: launches and landings need wind over the deck; you ask the bridge for the course, and the
  sea room on that course runs out — a clock of its own on bigger days.

## 4. A cycle

The air plan is a strip along the top: **events** as blocks on a time line, each with a launch window and, a cycle
later, its recovery. One event = one puzzle of five to eight minutes at ×1; a shift is two to five events.

1. **Respot** — set the deck for the launch: who stands behind which catapult, in what order.
2. **Service** — fuel, weapons from the magazines' elevators, pilots to their aircraft; aircraft that are down go below.
3. **Launch** — to the catapult, the blast deflector up, tension, away; the next one is already moving.
4. **Clear the landing area** — whatever stands or launches there must be gone before the recovery's time.
5. **Recovery** — the returning flight is a stack with fuel states; a landing every minute; each one must be taxied
   out of the landing area before the next. A foul deck is a wave-off; a wave-off costs fuel; low fuel wants the
   tanker, or an airfield ashore (lost for the day).
6. Meanwhile the next event's aircraft are wanted where the ones that just landed are parked.

## 5. What goes wrong (dealt in by the day's difficulty)

An aircraft that will not start on the catapult (pull it off: the catapult is blocked meanwhile); a catapult or an
elevator out of order; a burst tyre in the landing area; weapons that did not release (the aircraft parks apart);
emergency fuel; rain, a pitching deck and night (more bolters, slower work); a fire on deck; a man overboard (the
helicopter, and no flying meanwhile); an alert launch in the middle of a recovery; supplies arriving by helicopter on
the spots one needs.

## 6. Modes

- **Lessons**: five short ones — move, elevator, launch, recovery, a whole cycle.
- **Deployment** (the campaign): 12–20 shifts of 10–20 minutes, each harder — a fuller deck, night, weather, surge
  days. Between shifts: the debrief, the score (sorties on time, safety, moves saved), experience for the crews spent
  on abilities — and on **delegation** (auto-fuelling, an assistant who respots), so that a bigger deck does not mean
  more clicking.
- **Surge**: endless cycles until the deck collapses; the score is sorties flown.
- **The daily plan**: one seeded air plan a day, the same for everybody.
- ~~**Watch**: the built-in handler plays by itself~~ — dropped by the user on 2026-12-27 ("this is not a wallpaper"): the handler only advises.

## 7. Controls and platform

- Mouse first (and touch: a tablet suits it); keys as shortcuts only — pause, speeds, the two views, groups. The
  camera turns, moves and zooms freely: this is a game, the wallpapers' limits do not apply.
- A browser game on its own page, installable (PWA), like the siblings' browser versions. A desktop build for a store
  (a wrapper round the same page) only if the game proves good.
- **Sound** is part of it from the middle of the plan: the deck's noise, a catapult's shot, the wire, the radio.

## 8. Built on what there is

- **Reused**: three.js r187 and Pit Wall's frame machinery; Carrier Strike Group's water, sky, weather, airframes with
  folding wings, radio subtitles and callsigns, the tanker; Code 3's way of running units over a graph with
  reservations; Motherbase's instanced figures, pure `SIM`, saves.
- **New**: the deck itself — Carrier Strike Group's ship is a backdrop at a small scale with two catapults and seven
  parking places; the game needs a deck at 1 unit = 1 m with four catapults, four elevators, some forty places and a
  hangar. Also new: the places' graph and the swept-footprint reservation of ways, tractors, crews as a resource, the
  air plan's generator, the score, the handler that plays by itself, the lessons, the sound.
- **The rules are a pure `SIM`** from the first day (no three.js, no DOM, a seeded stream of chance): the board and the
  3D deck are two views of it, tests and the balance run without graphics, the built-in handler plays thousands of
  seeded shifts to tune the difficulty.

## 9. What is hard (and is tried first)

- **Is it fun?** The first stage is a grey-box of the board alone — outlines, no art — played by the user for ten
  minutes. If it is a chore, the design changes before anything else is built. The art is the smaller risk: most of
  it exists.
- **Ways on a crowded deck**: aircraft do not turn on the spot. Answer: a graph of places with ways drawn by hand and
  footprints swept along them, not free steering.
- **Click load** as the deck fills: groups, queues, delegation earned in the campaign.

## 10. Questions

Answered by the user (2026-12-26):
1. **The name**: Deck Ops (the working title was Cyclic Ops).
2. **Aircraft**: real types, as in Carrier Strike Group. (If the game is ever to be sold, real designations and
   likenesses become a licensing question — to be looked at then, not now.)
3. **Platform**: a browser game for now; a store is not a goal yet.
4. **Language**: English only.
5. **Graphics**: realistic, not Carrier Strike Group's style (pillar 6).

Still open — the proposed answer is what is built on until the user says otherwise:
6. **How deep**: the five rules of pillar 2 (proposed), or more of the real procedures (weights for the catapult, the
   wires' settings, the order of the landing pattern)?
7. **A session**: shifts of 10–20 minutes (proposed), or longer watches?
8. **Combat**: only as pressure from outside (alert launches, surge days — proposed), or seen on screen?
