# Deck Ops

[![Watch the trailer: 80 seconds, with sound](docs/pictures/trailer.jpg)](https://wladbelsky.github.io/Deck-Ops/docs/trailer.mp4)

[![tests](https://github.com/wladbelsky/Deck-Ops/actions/workflows/tests.yml/badge.svg?branch=main)](https://github.com/wladbelsky/Deck-Ops/actions/workflows/tests.yml)

**Run the flight deck of an aircraft carrier.** Launch on time, bring every aircraft back, and keep the landing area clear while you do it.

[**Play it in the browser**](https://wladbelsky.github.io/Deck-Ops/) (free, nothing to install, computer or phone)

![A modern carrier under way, its deck full of aircraft](docs/pictures/deck.jpg)

The deck is always too small. Aircraft have to be fueled, armed, repaired, towed, brought up from the hangar and lined up behind the catapults, while others are already on their way home, low on fuel, one minute apart. You decide which aircraft stands where and which one goes first. Pause whenever you like and give your orders in peace.

## In the game

- **Two carriers**: a modern one and one of the 1960s, each with its own deck, hangar, catapults and escorts.
- **13 real aircraft types**: F/A-18E, F/A-18F, EA-18G, F-35C, E-2D and MH-60S; F-4B, A-4E, A-6A, EA-6A, E-1B, KA-3B and SH-3A.
- **Missions** that need the right aircraft with the right weapons: strikes, escorts, tankers, early warning, submarine hunts, rescues, and urgent calls in the middle of it all.
- **Things that go wrong**: burst tires, hung weapons, catapults out of order, fires on deck, a man overboard, missiles and torpedoes. You can play without them, too.
- **Night, rain, snow and the far north**, and a ship that has to turn into the wind before jets can fly.
- **A plan of the deck and a full 3D view.** Play in either, switch at any time.

| | |
|---|---|
| ![A catapult launch with steam behind the jet](docs/pictures/launch.jpg) | ![A flight deck at night in the rain](docs/pictures/night.jpg) |
| ![The 1960s carrier with an A-6A on deck](docs/pictures/sixties.jpg) | ![The ship's guns firing at missiles at night](docs/pictures/attack.jpg) |

## Ways to play

- **Deployment**: 4 to 16 shifts in a row with the same ship. Crews learn, damage stays, and what you earn buys upgrades in port. Paint your ship and your squadrons, unlock liveries and emblems. Turn on permadeath if you want a lost ship to be lost for good.
- **Custom shift**: your ship, length, weather and incidents.
- **Daily shift**: the same one for everybody, new every day.
- **Surge**: launches come faster and faster. How many can you launch?
- **Sandbox**: call in landings, breakdowns, weather and attacks yourself.
- **Six short lessons** teach it all, from the first launch to a full cycle.

| | |
|---|---|
| ![The ship at the quay with its escorts](docs/pictures/port.jpg) | ![A burning carrier going down](docs/pictures/lost.jpg) |

## Controls

Select an aircraft, then a spot. Green means it goes now, orange that it waits, takes the long way around or may hit another aircraft, red that there is no path.

![The plan of the deck with an order being given](docs/pictures/plan.jpg)

| Computer | |
|---|---|
| Click an aircraft, then a spot | Move it there |
| `Shift` + click | Queue the next move |
| `Ctrl` + `Z` | Undo the last order |
| Wheel, drag | Zoom and move the plan or the 3D view |
| `Space`, `1` to `4` | Pause, speed |
| `V` | 3D view or plan |
| `G` | Look into the hangar (3D) |
| `C` | Send to the best catapult |
| `H`, `X`, `P` | Stop, cancel the order, serve first |
| `W`, `D` | Turn into the wind, hold landings |
| `M`, `Q` | Tactical map, hints |

**On a phone or tablet** tap an aircraft, tap a spot to see the path, and tap the spot again to send it. Hold a finger on an aircraft to select several. Two fingers zoom. Phones play sideways, and the browser can install the game as an app that works offline.

The 3D view looks and runs best in a browser with WebGPU, such as a current Chrome or Edge. Others get WebGL 2, and the plan runs anywhere. If 3D is slow, choose lower graphics in Settings.

## Run it yourself

There is no build step. Serve the folder and open it:

```
git clone https://github.com/wladbelsky/Deck-Ops.git
cd Deck-Ops
python tools/serve.py 8789
```

Then go to `http://localhost:8789`.

The tests need Docker, and nothing else:

```
powershell -ExecutionPolicy Bypass -File tools/test.ps1
```

The game is plain JavaScript with [three.js](https://threejs.org) for the 3D view. The models are made in Blender by scripts, which are in `tools/blender`.

## License

[PolyForm Noncommercial 1.0.0](LICENSE.md): play it, share it, change it, but not for money. three.js is under the MIT License.

The aircraft types are real. The ships, squadrons, operations and people are made up.
