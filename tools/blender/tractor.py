"""The deck's tractor: low enough to pass under a wing, with a tow bar behind it.

3.2 m long, 1.66 m wide, a meter high; it faces +x and stands on y = 0 with its middle at the origin.
Parts: the four wheels (`wheelFL`, `wheelFR`, `wheelRL`, `wheelRR`) turn about their axles, `bar` is the tow bar
(it swings about the hook at the back; the game can leave it out), `driver` whoever sits in it — in a blue
shirt, which the game may paint anew as it does the crews'; `names` its number, which the game can write anew."""

COLL = "tractor"
L = 0.0
STAGES = ["body", "bits", "wheels", "bar", "driver", "finish", "marks", "shadows"]
POSES = {"straight": {}, "turn": {"bar": 24}, "rest": {}}
GHOSTS = ("names",)
SHOW = ("bar", "driver")
TINTS = {"shirt": {"blue": 0x2F62AD, "yellow": 0xE5B92A}}
HX, HZ = 1.6, 0.83
WHEELS = {"wheelFR": (1.05, 0.74), "wheelFL": (1.05, -0.74), "wheelRR": (-1.05, 0.74), "wheelRL": (-1.05, -0.74)}
HOOK = (-1.74, 0.42, 0.0)
SEAT = (-0.25, 0.78, -0.44)
# the driver's well, between the axles on the port side: x from, to; z from, to
WELL = (-0.5, 0.52, -0.77, -0.12)
NUMBER = "07"


def hull(y, d, c=0.12):
    """The hull's outline at height y, drawn in by d, its corners cut by c."""
    hx, hz = HX - d, HZ - d
    return [(x, y, z) for x, z in ((-hx + c, -hz), (hx - c, -hz), (hx, -hz + c), (hx, hz - c), (hx - c, hz), (-hx + c, hz), (-hx, hz - c), (-hx, -hz + c))]


def build_body():
    clear()
    Y = mat("paint", 0xD6A51E, 0.5)
    mat("trim", 0x15171A, 0.6)
    mat("steel", 0xB9BCBD, 0.3, metal=1.0)
    mat("well", 0x2A2D30, 0.8)
    m = Mesh()
    m.use(Y)
    m.loft([hull(0.26, 0.08), hull(0.36, 0.0), hull(0.74, 0.0), hull(0.8, 0.03), hull(0.97, 0.03), hull(1.0, 0.07)])
    body = m.obj("body", sharp=25)
    # the arches over the wheels, the well the driver sits in
    for x, z in WHEELS.values():
        k = Mesh()
        k.use(mat("well"))
        sg = 1 if z > 0 else -1
        k.tube((x, 0.38, 0.5 * sg), (x, 0.38, 0.95 * sg), 0.425, 0.425, 28)
        boolean(body, k.obj("_arch", sharp=20))
    k = Mesh()
    k.use(mat("well"))
    k.plate([(WELL[0], 0.3, WELL[2]), (WELL[1], 0.3, WELL[2]), (WELL[1], 0.3, WELL[3]), (WELL[0], 0.3, WELL[3])], (0, 0.9, 0))
    boolean(body, k.obj("_well", sharp=20))
    finish(body.data, 25)


def build_bits():
    clear(["body."])
    Y, TR, ST = mat("paint"), mat("trim"), mat("steel")
    m = Mesh()
    for sg in (1, -1):
        # a bumper with its warning stripes, the hook in its middle
        m.use(TR)
        m.box((1.65 * sg, 0.44, 0), 0.06, 0.11, 0.76)
        m.use(Y)
        for i in range(6):
            z = -0.65 + i * 0.26
            m.plate([(1.712 * sg, 0.33, z - 0.03), (1.712 * sg, 0.33, z + 0.07), (1.712 * sg, 0.55, z + 0.03), (1.712 * sg, 0.55, z - 0.07)], (0.004 * sg, 0, 0))
        m.use(ST)
        m.tube((1.69 * sg, 0.42, 0), (1.78 * sg, 0.42, 0), 0.04, 0.035, 10)
        m.spin((1.8 * sg, 0.42, 0), (0, 1, 0), [(-0.02, 0.05), (0, 0.065), (0.02, 0.05), (0, 0.035), (-0.02, 0.05)], 12, capA=False, capB=False)
        # the lamps: white ahead, red astern
        col = 0xE9E6D8 if sg > 0 else 0xB5302A
        m.use(mat("lamp_%x" % col, col, 0.25, emit=1.5))
        for z in (-0.56, 0.56):
            m.ball((1.6 * sg, 0.64, z), 0.03, 0.06, 0.06, 10)
        # the rings the chains hook into
        m.use(TR)
        for z in (-0.72, 0.72):
            m.spin((1.3 * sg, 0.99, z), (0, 0, 1), [(-0.008, 0.035), (0, 0.045), (0.008, 0.035), (0, 0.025), (-0.008, 0.035)], 8, capA=False, capB=False)
    # the engine's slats on the deck, its exhaust, the filler, the extinguisher
    m.use(TR)
    for i in range(7):
        m.box((-1.25 + i * 0.14, 1.0, 0.3), 0.04, 0.006, 0.38)
    m.use(mat("nozzle", 0x4A443E, 0.45, metal=0.8))
    m.tube((-1.3, 0.98, -0.6), (-1.3, 1.24, -0.6), 0.045, 0.045, 10)
    m.tube((-1.3, 1.22, -0.6), (-1.36, 1.3, -0.6), 0.045, 0.05, 10)
    m.use(ST)
    m.tube((-0.25, 0.99, 0.55), (-0.25, 1.03, 0.55), 0.06, 0.06, 10)
    m.use(mat("red", 0xB5302A, 0.4))
    m.tube((0.7, 1.065, 0.4), (0.25, 1.065, 0.4), 0.06, 0.06, 12)
    m.use(TR)
    m.tube((0.7, 1.065, 0.4), (0.79, 1.065, 0.4), 0.025, 0.02, 8)
    for x in (0.35, 0.6):
        m.box((x, 1.02, 0.4), 0.015, 0.02, 0.07)
    # in the well: the seat, the panel, the wheel on its column
    m.use(mat("seat", 0x1C1E21, 0.85))
    m.box((SEAT[0], SEAT[1] - 0.04, SEAT[2]), 0.22, 0.04, 0.23)
    b = SEAT[0] - 0.22
    m.plate([(b, 0.74, SEAT[2] - 0.23), (b, 0.74, SEAT[2] + 0.23), (b - 0.03, 1.3, SEAT[2] + 0.21), (b - 0.03, 1.3, SEAT[2] - 0.21)], (0.07, 0, 0))
    m.use(mat("well"))
    m.box((SEAT[0], 0.52, SEAT[2]), 0.2, 0.2, 0.2)
    m.plate([(WELL[1], 0.6, WELL[2]), (WELL[1], 0.6, WELL[3]), (WELL[1] - 0.12, 1.02, WELL[3]), (WELL[1] - 0.12, 1.02, WELL[2])], (-0.03, 0, 0))
    m.use(TR)
    col0, col1 = (SEAT[0] + 0.7, 0.6, SEAT[2]), (SEAT[0] + 0.44, 1.07, SEAT[2])
    m.tube(col0, col1, 0.022, 0.022, 8)
    m.spin(col1, vsub(col1, col0), [(-0.012, 0.17), (0, 0.185), (0.012, 0.17), (0, 0.155), (-0.012, 0.17)], 18, capA=False, capB=False)
    for a in (0, 2.1, 4.2):
        u, w = frame(vsub(col1, col0))
        m.tube(col1, vadd(col1, vadd(vmul(u, 0.165 * math.cos(a)), vmul(w, 0.165 * math.sin(a)))), 0.01, 0.01, 5)
    m.obj("body.bits")


def build_wheels():
    clear(["wheel"])
    for name, (x, z) in WHEELS.items():
        m = Mesh()
        c = (x, 0.38, z)
        wheel(m, c, 0.38, 0.26, 26)
        m.obj(name, c, (0, 0, 1))


def build_bar():
    clear(["bar"])
    ST = mat("steel")
    m = Mesh()
    # the eye on the tractor's hook, the long tube, the fork that takes the nose wheel's axle
    m.use(ST)
    m.spin((HOOK[0] - 0.08, HOOK[1], 0), (0, 1, 0), [(-0.015, 0.06), (0, 0.075), (0.015, 0.06), (0, 0.045), (-0.015, 0.06)], 12, capA=False, capB=False)
    m.use(mat("gear", 0xD9DAD6, 0.35))
    m.tube((HOOK[0] - 0.15, HOOK[1], 0), (-5.7, 0.46, 0), 0.045, 0.045, 12)
    m.use(mat("red", 0xB5302A, 0.4))
    for x in (-2.1, -5.4):
        m.tube((x, HOOK[1] + (-x - 1.74) * 0.01, 0), (x - 0.25, HOOK[1] + (-x - 1.49) * 0.01, 0), 0.048, 0.048, 12)
    m.use(ST)
    for sg in (1, -1):
        m.path([(-5.6, 0.46, 0), (-5.95, 0.48, 0.24 * sg), (-6.3, 0.5, 0.3 * sg)], 0.03, 8)
        m.tube((-6.3, 0.5, 0.3 * sg), (-6.3, 0.5, 0.22 * sg), 0.022, 0.022, 8)
    m.tube((-5.95, 0.48, -0.24), (-5.95, 0.48, 0.24), 0.02, 0.02, 6)
    # the small wheels it rolls on when nothing carries it
    m.tube((-4.5, 0.15, -0.3), (-4.5, 0.15, 0.3), 0.02, 0.02, 6)
    for sg in (1, -1):
        m.use(ST)
        m.tube((-4.5, 0.44, 0), (-4.5, 0.16, 0.24 * sg), 0.018, 0.018, 6)
        wheel(m, (-4.5, 0.15, 0.33 * sg), 0.15, 0.07, 14)
    m.obj("bar", HOOK, (0, 1, 0))


def build_driver():
    clear(["driver"])
    # tractors are driven by the blue shirts
    mat("shirt", 0x2F62AD, 0.8)
    m = Mesh()
    fig_baked(m, (SEAT[0], SEAT[1] + 0.08 - 0.93, SEAT[2]), 0, {"leg": 75, "shin": -60, "arm": 38, "fore": 42}, "crew")
    m.obj("driver")


def build_finish():
    join("body")
    pose("straight")


def build_marks():
    clear(["names"])
    m = decal_material("marks", glyph_image(COLL + "_marks", 0x15171A, 512))
    body = bpy.data.objects["body"]
    bpy.context.evaluated_depsgraph_get().update()
    out = ([], [], [])
    words = {}
    for sgn, _ in SIDES:
        words["number"] = letters(body, out, sgn, 0, NUMBER, 2, -0.12, 0.4, 0.3)
    words_obj("names", out, m, words)


def build_shadows():
    shade(64, 0.75)
