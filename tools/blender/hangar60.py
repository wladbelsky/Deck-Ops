"""What stands about in the hangar of the ship of the 1960s (ship60.py): hangar.py furnishes it, from the numbers
here. It runs before hangar.py and after ordnance.py.

Her hangar runs from x 40 to 222 and from z -13.5 to 13.5, its deck at -9 and its roof 6.4 m over that. Two doors
open into it — the port elevator's at x 178 … 194, the starboard one's at 119 … 135 — and the elevator in the
middle of the deck comes down inside it, at x 195 … 220 and z -8 … 8: nothing stands there, and red and yellow is
painted round it.

**The rules for this ship are not written yet**, so where her aircraft stand below is supposed here as on today's
ship: slantwise to port in bays 17 m apart, seven of them from x = 60 on, rolled along a lane to starboard that
ends at the middle elevator. Whoever writes her rules either keeps to that or changes `bays` here and builds
again."""

ROOM = {
    "coll": "hangar60",
    "heights": (-9.0, -3.25),
    "room": (40, 222, 13.5),
    "doors": ((-1, 178, 194), (1, 119, 135)),
    "bays": [60 + 17 * i for i in range(7)],
    "lockers": ((58, 3), (66, 4), (92, 4), (100, 3), (144, 4), (152, 3), (170, 4), (186, 3), (205, 4), (211, 3)),
    "hung": 3,
    "pit": (195, 220, -8, 8),
}
