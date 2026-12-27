"""The F/A-18E and its two-seat sisters: what the build is, its poses, and the stage that joins what is fixed.

One set of scripts makes three aircraft. `VARIANT` says which — fa18f.py and ea18g.py set it before this file
runs: "E"; "F", a second seat under a longer canopy; "G", the F with pods on its wingtips in place of the
missiles' rails, more aerials and no gun.

Nothing hangs under the aircraft in its file. It has hard points (`hard()` in lib.py: `tip`, `out`, `mid`, `in`,
`cheek` on each side and `centre`), and the stores are parts of ordnance.py's file; `LOADOUTS` names a few sets,
by the kind of hard point or by its whole name."""

VARIANT = globals().get("VARIANT", "E")
TWO = VARIANT != "E"
COLL = {"E": "fa18e", "F": "fa18f", "G": "ea18g"}[VARIANT]
L = 18.3
STAGES = ["body", "wings", "cockpit", "gear", "stores", "finish", "marks", "paint"]
# degrees by the kind of part (its name without the side), as js/airframes.js has them
POSES = {
    "parked": {"wing": 97, "flap": 38, "ail": 30, "slat": 6, "slat2": 6, "stab": -9},
    "spread": {"flap": 38, "ail": 30, "slat": 6, "slat2": 6, "stab": -9},
    "launch": {"flap": 30, "ail": 25, "slat": 16, "slat2": 16, "stab": -14, "rud": -30, "bar": 22},
    "flight": {"hook": 0},
    "rest": {},
}
HIDDEN = {"flight": ("noseGear", "bar", "gearL", "gearR")}
GHOSTS = ("canopy", "names")
SHOW = ("pilot", "wso", "canopy") if TWO else ("pilot", "canopy")
if VARIANT == "G":
    LOADOUTS = {
        "jamming": {"out": "harm", "mid": "jammer", "in": "tank", "cheek": "aam", "centre": "jammer"},
        "escort": {"out": "harm", "mid": "jammer", "cheek": "aam", "centre": "tank"},
        "clean": {},
    }
else:
    LOADOUTS = {
        "fighter": {"tip": "aam2", "out": "aam", "mid": "aam", "cheek": "aam", "centre": "tank"},
        "strike": {"tip": "aam2", "out": "aam", "mid": "bomb1", "in": "bomb1", "cheek": "aam", "centre": "tank"},
        "tanker": {"tip": "aam2", "mid": "tank", "in": "tank", "centre": "buddy"},
        "clean": {},
    }


def build_finish():
    for ob in coll(COLL).objects:
        if ob.type == "MESH" and "paint" in ob.data.materials and "Col" not in ob.data.color_attributes:
            paint(ob, body_paint)
    join("body")
    pose("parked")
