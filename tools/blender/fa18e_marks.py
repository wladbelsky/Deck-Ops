"""The marks that read: the side number, the squadron's and the ship's names.

Both sides of the aircraft share the atlas's texels, so nothing that reads is painted in it: these are small
plates laid on the skin, one for every sign, with a picture of all the signs (`letters` in lib.py). The part
`names` carries three words — `number` on the nose, `squadron` at the foot of each fin, `ship` on the nacelle
behind the intake — and the game writes its own into them (`GLB.write`): every aircraft has its number."""

# our own: no real unit's and no real ship's
NUMBER = {"E": "207", "F": "104", "G": "502"}[VARIANT]
SQUADRON = {"E": "PETRELS", "F": "GANNETS", "G": "NIGHTJARS"}[VARIANT]
SHIP = "MERIDIAN"


def build_marks():
    clear(["numbers", "names"])
    m = decal_material("marks", glyph_image(COLL + "_marks"))
    body = bpy.data.objects["body"]
    bpy.context.evaluated_depsgraph_get().update()
    out = ([], [], [])
    words = {}
    for sgn, _ in SIDES:
        words["number"] = letters(body, out, sgn, 0, NUMBER, 3, 2.72, 1.92, 0.38, 0.24, 0.3, na=3, nb=3)
        words["squadron"] = letters(body, out, sgn, 1, SQUADRON, 9, 13.2, 2.72, 0.22)
        words["ship"] = letters(body, out, sgn, 2, SHIP, 10, 9.95, 1.6, 0.15)
    words_obj("names", out, m, words)
