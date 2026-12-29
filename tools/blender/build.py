"""Builds a model in the open Blender, stage by stage.

In Blender's Python (the MCP connection, or the Scripting tab):

    import runpy; B = runpy.run_path(r"<repo>/tools/blender/build.py")["load"]("fa18e")
    B["build"]()                      # everything, in a file cleared of any other model
    B["build"](["body"])              # one stage again
    B["save"]()                       # assets/src/<model>.blend and assets/models/<model>.glb

Headless:  blender --background --python tools/blender/build.py -- fa18e [save]
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
# a model's own files, run after lib.py in one namespace
FA18 = ["fa18e_finish", "fa18e_body", "fa18e_wings", "fa18e_cockpit", "fa18e_gear", "fa18e_stores", "fa18e_paint", "fa18e_marks"]
MODELS = {
    "fa18e": FA18,
    # the same scripts, told which aircraft to make by the file that runs before them
    "fa18f": ["fa18f"] + FA18,
    "ea18g": ["ea18g"] + FA18,
    "e2d": ["e2d"],
    "f35c": ["f35c"],
    # the wing of the 1960s: the F/A-18's cockpit file gives the glass, the seats and whoever sits there
    "f4b": ["fa18e_cockpit", "f4b"],
    "a6a": ["fa18e_cockpit", "a6a"],
    "ea6a": ["fa18e_cockpit", "ea6a", "a6a"],
    "a4e": ["fa18e_cockpit", "a4e"],
    "e1b": ["e1b"],
    "sh3a": ["figure", "sh3a"],
    "ka3b": ["fa18e_cockpit", "ka3b"],
    "ordnance60": ["ordnance", "ordnance60"],
    "mh60s": ["figure", "mh60s"],
    "tractor": ["figure", "tractor"],
    "crew": ["figure", "crew"],
    "ordnance": ["ordnance"],
    "ship": ["steel", "ship", "ship_island", "ship_paint"],
    # the ship of the 1960s: the same scripts, told what differs by the file that runs before them, and given an
    # island and fittings of her own time by the file that runs after them
    "ship60": ["steel", "ship60", "ship", "ship_island", "ship_paint", "ship60_island"],
    "hangar": ["ordnance", "hangar"],
    # the hangar of the ship of the 1960s: the same furniture in another room
    "hangar60": ["ordnance", "hangar60", "hangar"],
    # the ships that sail with the carrier: what they share, then each one's own file
    # … each as she is seen from afar, and once more with what is seen from near by (the port): `near` says so
    "destroyer": ["escort", "destroyer"],
    "destroyer_near": ["near", "steel", "escort", "destroyer"],
    "cruiser": ["escort", "cruiser"],
    "cruiser_near": ["near", "steel", "escort", "cruiser"],
    "frigate": ["escort", "frigate"],
    "frigate_near": ["near", "steel", "escort", "frigate"],
    "supply": ["escort", "supply"],
    "supply_near": ["near", "steel", "escort", "supply"],
    # the escorts of the 1960s
    "destroyer60": ["escort", "escort60", "destroyer60"],
    "destroyer60_near": ["near", "steel", "escort", "escort60", "destroyer60"],
    "cruiser60": ["escort", "escort60", "cruiser60"],
    "cruiser60_near": ["near", "steel", "escort", "escort60", "cruiser60"],
    "frigate60": ["escort", "escort60", "frigate60"],
    "frigate60_near": ["near", "steel", "escort", "escort60", "frigate60"],
    "supply60": ["escort", "escort60", "supply60"],
    "supply60_near": ["near", "steel", "escort", "escort60", "supply60"],
    "port": ["escort", "port"],
}


def load(model):
    """Run the model's files in one namespace and return it."""
    ns = {"REPO": REPO, "MODELS": list(MODELS)}
    for p in ["lib"] + MODELS[model]:
        path = os.path.join(HERE, p + ".py")
        with open(path, encoding="utf-8") as f:
            exec(compile(f.read(), path, "exec"), ns)

    def build(stages=None):
        ns["stage"]()
        if stages is None:
            ns["reset"]()
        out = {}
        for st in stages or ns["STAGES"]:
            ns["build_" + st]()
            out[st] = ns["tris"]()
        return out

    ns["build"] = build
    return ns


if __name__ == "__main__" and "--" in sys.argv:
    args = sys.argv[sys.argv.index("--") + 1 :]
    B = load(args[0])
    print(B["build"]())
    if "save" in args:
        print(B["save"]())
