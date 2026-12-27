"""One of the deck's people: a jersey, a float coat and a helmet in the colour of the job, goggles, boots.

The file holds one person in yellow; the game paints the material `shirt` in a team's colour (`TINTS`, kept in
the file) and turns the limbs: `arm` with `fore` on it and `leg` with `shin` on it, on each side."""

COLL = "crew"
L = 0.0
STAGES = ["figure", "finish"]
# the two steps of a walk are each other's mirror: the game goes from one to the other and back
POSES = {
    "stand": {"arm": 4, "fore": 8},
    "walk": {"armL": 26, "foreL": 24, "armR": -20, "foreR": 10, "legR": 25, "shinR": -8, "legL": -20, "shinL": -30},
    "walk2": {"armR": 26, "foreR": 24, "armL": -20, "foreL": 10, "legL": 25, "shinL": -8, "legR": -20, "shinR": -30},
    "work": {"arm": 42, "fore": 58, "leg": 6, "shin": -10},
    "signal": {"arm": 162, "fore": 14},
    "point": {"armR": 86, "foreR": 4, "armL": 4, "foreL": 8},
    "rest": {},
}
# the jobs by their shirts: who directs, who chocks and chains and drives, the catapults' and the wires' crews and
# those who mend, fuel, weapons and the crash crew, the aircraft's own captains, safety
TINTS = {
    "shirt": {
        "yellow": 0xE5B92A,
        "blue": 0x2F62AD,
        "green": 0x3C8C4C,
        "purple": 0x7C52B4,
        "red": 0xC63A30,
        "brown": 0x7B5433,
        "white": 0xE6E6E0,
    }
}


def build_figure():
    clear()
    fig_objects("crew")


def build_finish():
    shade(64, 0.75)
    pose("stand")
