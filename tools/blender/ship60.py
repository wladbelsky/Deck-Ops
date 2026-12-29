"""The ship of the 1960s: what differs from today's ship, said before ship.py runs (as fa18f.py says which F/A-18).

A ship of our own with the proportions of a carrier of the Midway kind as it was about 1960: 295 m of deck, an
angled landing area, two catapults on the bow and a short one on the angle, three elevators — one in the middle
of the deck, which goes down a well into the hangar, and one at either edge. Her deck is `deck60.json`
(tools/deck60.py writes it): the rules are built on the same file.

She is lower than today's ship: the flight deck 16.5 m over the sea, the hangar's deck 9 m under it and 6.4 m
high (the KA-3B is 5.4 m with its fin folded); her hull is 35 m broad at the waterline, with a rounded stern,
and the deck overhangs it far to port for the angle and to starboard for the island and its elevator.

ship60_island.py, which runs after the three files of the ship, gives her an island of her own time — a funnel,
a mast of three legs, the great aerials — guns on platforms along her sides and a crane."""

_SEA = -16.5
OWN = {
    "coll": "ship60",
    "deck": "deck60.json",
    # the sea and the hangar's deck, below the flight deck; the hangar's height; the foot of the deck's edge
    "heights": (_SEA, -9.0, 6.4, -2.4),
    # our own (no real ship's): the game can write others
    "name": ("HALVARD", "54"),
    # a deflector: narrower than today's, the catapults stand nearer the deck's edge and the elevator between them
    "jbd": (9.5, 13.0, 4.5),
    "bay": (40, 222, 13.5),
    "waterline": [[4, 7.5], [8, 11.5], [16, 14.8], [30, 16.8], [60, 17.6], [182, 17.6], [222, 15.7], [254, 9.8], [272, 3.9], [281, 1.0], [284, 0.2]],
    "ends": (4, 284),
    "keel": [[0, -3.0], [3.4, -3.8], [4.0, -5.5], [4.1, -18.0], [9, -22.5], [26, -26.5], [262, -26.5], [274, -26.0]]
    + [[280, -23.5], [284, -16.6], [289, -9.5], [293, -4.6], [295, -2.7]],
    "levels": [-26.1, -24.6, -22.6, -19.5, _SEA - 0.8, _SEA + 0.6, -12.5, -9.5],
    "form": {"flare": (205, 235), "rise": (222, 284), "full": (4, 35, 212, 281), "turn": -22, "shoulder": -14},
    "frames": ([0, 1.7, 3.4, 4.0, 4.1, 5.5, 7], (9, 284, 3), [284, 286.5, 289, 291, 293, 294.2, 295]),
}
