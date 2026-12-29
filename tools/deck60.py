"""The flight deck of the 1960s' ship, as numbers: this writes tools/blender/deck60.json, in the form of
tools/blender/deck.json, checks it and draws it (review/deck60.svg, to look at).

    python tools/deck60.py

The deck is agreed on here before anything is modeled or ruled: the ship's model and the rules are both built on
the file. Once the rules have this deck as a script of their own, that script writes the file (as js/deck.js does
for today's ship through tools/deck_json.js) and this one goes.

A ship of our own with the proportions of a carrier of the Midway kind as it was about 1960: 295 m of deck, an
angled landing area, two catapults on the bow and a short one on the angle, three elevators — one in the middle
of the deck behind the bow catapults, one at the port edge where the angle ends, one at the starboard edge aft of
the island.

Axes as today's deck has them: x from the stern (0) to the bow, y across — port negative, starboard positive; a
heading of 0 looks at the bow, a positive turn is toward starboard. 1 unit = 1 m."""
import json
import math
import os

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILE = os.path.join(REPO, "tools", "blender", "deck60.json")
NOW = os.path.join(REPO, "tools", "blender", "deck.json")
PICTURE = os.path.join(REPO, "review", "deck60.svg")

BOW = 295
# the deck's edge, stern to bow: the starboard side swells for the island and its elevator, the port side for the
# angle, whose forward end carries the port elevator
STARBOARD = [[0, 17], [25, 19], [55, 20], [103, 21], [109, 30.5], [190, 30.5], [196, 19.5], [270, 19], [288, 17], [295, 12.5]]
# the landing area: a strip `half` wide each side of a line 7.5 degrees off the ship's own
ANGLE = 7.5
SLOPE = -math.tan(math.radians(ANGLE))
LA = {"x0": -2, "x1": 174, "half": 12, "y0": 1.0, "touch": 43, "wires": [30, 39, 48, 57]}


def la_y(x):
    return LA["y0"] + SLOPE * x


# the port edge follows the landing area's own, 1.4 m outside it; from 118 m on it stands 7 m further out: a row
# of aircraft parked along the angle then leaves the landing area's middle free to pass
def angle_edge(x, more=0.0):
    return la_y(x) - LA["half"] / math.cos(math.radians(ANGLE)) - 1.4 - more


PORT = [[0, -15], [20, -17], [45, angle_edge(45)], [110, angle_edge(110)], [118, angle_edge(118, 7)], [174, angle_edge(174, 7)], [177.5, -38], [194.5, -38], [201, -19.5], [270, -19], [288, -17], [295, -12.5]]
ISLAND = {"x0": 150, "x1": 172, "y0": 21, "y1": 28.5}
# how far a parked aircraft's middle stands in from the edge: its tail hangs over the water
INBOARD = 4.5
# the lanes forward: one along either side, clear of the elevator in the middle; the catapults are on them
SIDE = 13.5
# the lane along the starboard side aft of the island, between the landing area and the aircraft at the edge
STREET = 5

nodes, edges = [], []
at = {}


def r(v):
    v = round(v, 4)
    return int(v) if v == int(v) else v


def node(name, x, y, kind, h=0.0):
    nodes.append([name, r(x), r(y), kind, r(h)])
    at[name] = (x, y, kind, h)


def chain(*ids):
    for a, b in zip(ids, ids[1:]):
        edges.append([a, b])


def edge_at(side, x):
    for a, b in zip(side, side[1:]):
        if x <= b[0]:
            return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])
    return side[-1][1]


LA_H = math.atan(SLOPE)


def on_line(name, x, kind, off=0.0):
    """A node on the landing area's line, or `off` meters to starboard of it."""
    node(name, x - math.sin(LA_H) * off, la_y(x) + math.cos(LA_H) * off, kind, 0.0 if kind == "lane" else LA_H)


# --- the landing area's own lane: the pack stands on it, the landing ends on it ---
on_line("K3", 46.5, "pack")
on_line("L57", 57, "lane")
on_line("K2", 67.5, "pack")
on_line("L78", 78, "lane")
on_line("K1", 88.5, "pack")
on_line("L99", 99, "lane")
on_line("T", 116, "trap")
chain("K3", "L57", "K2", "L78", "K1", "L99", "T")
# --- on along the angle to its end, past the aircraft parked at its port edge ---
ANGLE_AT = [130, 140.5, 151, 161.5]
for x in ANGLE_AT:
    on_line("A%d" % x, x, "lane")
chain("T", *["A%d" % x for x in ANGLE_AT])
# --- the waist catapult: on the landing area and along it, 3 m inboard of its middle. Nowhere to wait behind it ---
WAIST = {"from": 121, "at": 128, "end": 174, "off": 3.0}
on_line("W3", WAIST["from"], "lane", WAIST["off"])
on_line("C3", WAIST["at"], "cat", WAIST["off"])
chain("T", "W3", "C3")
# --- the street: along the starboard side from the after elevator to the island ---
for x in (112, 127, 142):
    node("T%d" % x, x, STREET, "lane")
# --- and on past the island to the starboard bow catapult ---
# (an aircraft turns there with others waiting at H1 and H2: 1.5 m aft of the port elevator's middle, or it does not
# get round, and nobody reaches the elevator in the middle)
CROSS = 184.5
LIFT2 = 186
# (past the island on a slant: the lane forward lies further out than the street)
node("T160", 160, 9, "lane")
node("T%d" % CROSS, CROSS, SIDE, "lane")
# (a hold stands clear of its catapult's deflector, which rises 9.5 to 13 m behind the catapult's point)
node("H1", 205, SIDE, "hold")
node("C1", 228, SIDE, "cat")
chain("T112", "T127", "T142", "T160", "T%d" % CROSS, "H1", "C1")
# --- the way to the port bow catapult ---
node("J2", CROSS, -SIDE, "lane")
node("H2", 205, -SIDE, "hold")
node("C2", 228, -SIDE, "cat")
chain("J2", "H2", "C2")
# --- the bow: places on the catapults' own tracks ---
for i, x in enumerate((247.5, 267, 286.5)):
    node("B%d" % (i + 1), x, SIDE, "bow")
    node("B%d" % (i + 4), x, -SIDE, "bow")
chain("C1", "B1", "B2", "B3")
chain("C2", "B4", "B5", "B6")
# --- the crossing: athwart the deck between the island and the elevator in the middle, which is entered from it ---
node("M", CROSS, 0, "lane")
chain("T%d" % CROSS, "M", "J2")
# --- other crossings ---
chain("L99", "T112")
chain("T", "T127")
chain("A%d" % ANGLE_AT[-1], "J2")


# --- places at the edge: nose inboard, backed in from the lane abeam ---
def side(name, x, chain_, sign, access, out=0.0):
    node(name, x, edge_at(chain_, x) - sign * (INBOARD - out), "spot", -sign * math.pi / 2)
    chain(access, name)


for x, access in ((57, "L57"), (67.5, "K2"), (78, "L78"), (88.5, "K1"), (99, "L99"), (112, "T112"), (142, "T142")):
    # (the aftmost stands further out: the landing area comes nearest to the edge there)
    side("S%d" % x, x, STARBOARD, 1, access, 0.7 if x == 57 else 0.0)
for x in ANGLE_AT:
    side("P%d" % x, x, PORT, -1, "A%d" % x)

# --- the elevators: the platform, and where an aircraft stands on it ---
lifts = []


def lift(n, x, y, h, access, x0, x1, y0, y1):
    node("E%d" % n, x, y, "lift", h)
    chain(access, "E%d" % n)
    lifts.append({"id": "E%d" % n, "n": n, "x0": r(x0), "x1": r(x1), "y0": r(y0), "y1": r(y1)})


# 1: in the middle of the deck behind the bow catapults; an aircraft is backed onto it from astern. It is as large
# as the largest aircraft of the wing wants, the KA-3B (the user, 2026-12-29: 23.35 m long, 14.7 folded)
lift(1, 207.5, 0, math.pi, "M", 195, 220, -8, 8)
# 2: at the port edge where the angle ends
# (1.5 m further out on its platform than others at an edge: a KA-3B's nose reached into the lane forward)
E2 = edge_at(PORT, CROSS) + INBOARD - 1.5
lift(2, CROSS, E2, math.pi / 2, "J2", LIFT2 - 8, LIFT2 + 8, E2 - 7.5, E2 + 11.5)
# 3: at the starboard edge aft of the island
E3 = edge_at(STARBOARD, 127) - INBOARD
lift(3, 127, E3, -math.pi / 2, "T127", 119, 135, E3 - 9.5, E3 + 9)

# --- the catapults: the place, the heading, where the track ends ---
cats = []


def cat(n, length, waist):
    x, y, _, h = at["C%d" % n]
    cats.append({"id": "C%d" % n, "n": n, "x": r(x), "y": r(y), "h": r(h), "len": r(length), "ex": r(x + math.cos(h) * length), "ey": r(y + math.sin(h) * length), "waist": waist})


cat(1, BOW - 3 - 228, False)
cat(2, BOW - 3 - 228, False)
cat(3, (WAIST["end"] - WAIST["at"]) / math.cos(LA_H), True)


def la_poly():
    nx, ny = -math.sin(LA_H) * LA["half"], math.cos(LA_H) * LA["half"]
    a, b = (LA["x0"], la_y(LA["x0"])), (LA["x1"], la_y(LA["x1"]))
    return [a[0] + nx, a[1] + ny, b[0] + nx, b[1] + ny, b[0] - nx, b[1] - ny, a[0] - nx, a[1] - ny]


def deck():
    return {
        "BOW": BOW,
        "STARBOARD": [[r(a), r(b)] for a, b in STARBOARD],
        "PORT": [[r(a), r(b)] for a, b in PORT],
        "LA": {"x0": LA["x0"], "x1": LA["x1"], "half": LA["half"], "h": r(LA_H), "y0": r(la_y(0)), "slope": r(SLOPE), "touch": LA["touch"], "wires": LA["wires"], "poly": [r(v) for v in la_poly()]},
        "island": ISLAND,
        "cats": cats,
        "lifts": lifts,
        "nodes": nodes,
        "edges": edges,
    }


# ---------------------------------------------------------------------------------------------------------------
# checks: with the room an aircraft of the time takes — as long as the F-4B, as wide as the widest of them folded
LEN, WIDE, PAD = 17.75, 9.4, 0.5
# the largest of them: its length and its width folded
LARGEST = (23.35, 14.7)


def box(x, y, h, length=LEN, wide=WIDE, pad=0.0):
    c, s = math.cos(h), math.sin(h)
    a, b = length / 2 + pad, wide / 2 + pad
    return [(x + c * u - s * v, y + s * u + c * v) for u, v in ((a, b), (-a, b), (-a, -b), (a, -b))]


def overlap(p, q):
    """Do two convex polygons overlap (separating axes)."""
    for poly in (p, q):
        for i in range(len(poly)):
            x0, y0 = poly[i]
            x1, y1 = poly[(i + 1) % len(poly)]
            ax, ay = y1 - y0, x0 - x1
            a = [ax * x + ay * y for x, y in p]
            b = [ax * x + ay * y for x, y in q]
            if max(a) <= min(b) + 1e-9 or max(b) <= min(a) + 1e-9:
                return False
    return True


def shape(x, y, h, pad=0.0):
    """Nearer to an aircraft than a box: its body and its folded wings."""
    c, s = math.cos(h), math.sin(h)
    return [box(x, y, h, LEN, 3.4, pad), box(x - c * 1.5, y - s * 1.5, h, 6.5, WIDE, pad)]


def touch(a, b):
    return any(overlap(p, q) for p in a for q in b)


def pairs(flat):
    return [(flat[i], flat[i + 1]) for i in range(0, len(flat), 2)]


def check(D):
    N = {n[0]: n for n in D["nodes"]}
    la = pairs(D["LA"]["poly"])
    plat = {l["id"]: [(l["x0"], l["y0"]), (l["x1"], l["y0"]), (l["x1"], l["y1"]), (l["x0"], l["y1"])] for l in D["lifts"]}
    isl = D["island"]
    island = [(isl["x0"], isl["y0"]), (isl["x1"], isl["y0"]), (isl["x1"], isl["y1"]), (isl["x0"], isl["y1"])]
    out = []
    places = [n for n in D["nodes"] if n[3] not in ("lane", "trap")]
    # no two places take each other's room
    for i, a in enumerate(places):
        for b in places[i + 1 :]:
            if overlap(box(a[1], a[2], a[4], pad=PAD), box(b[1], b[2], b[4])):
                out.append("places overlap: %s %s" % (a[0], b[0]))
    # the largest aircraft on every elevator: all of it on the one in the middle; at the edge its tail may hang
    # over the water, as every aircraft's does there
    for l in D["lifts"]:
        n = N[l["id"]]
        along = abs(math.cos(n[4])) > 0.5
        long_, wide = (l["x1"] - l["x0"], l["y1"] - l["y0"]) if along else (l["y1"] - l["y0"], l["x1"] - l["x0"])
        if wide < LARGEST[1] + 1 or (along and long_ < LARGEST[0] + 1):
            out.append("too small for the largest aircraft: " + l["id"])
    # who stands on the landing area, who in the island
    foul = sorted(n[0] for n in places if overlap(box(n[1], n[2], n[4]), la))
    for n in places:
        if overlap(box(n[1], n[2], n[4], pad=PAD), island):
            out.append("in the island: " + n[0])
    # the ways: an aircraft going along one, every 2 m — over the landing area, over an elevator that is not its
    # own end, through the island
    over, holes, near = set(), {}, set()
    for a, b in D["edges"]:
        A, B = N[a], N[b]
        d = math.hypot(B[1] - A[1], B[2] - A[2])
        h = math.atan2(B[2] - A[2], B[1] - A[1])
        athwart = "spot" in (A[3], B[3]) or "lift" in (A[3], B[3])
        steps = max(1, int(d / 2))
        for k in range(steps + 1):
            f = k / steps
            x, y = A[1] + (B[1] - A[1]) * f, A[2] + (B[2] - A[2]) * f
            # into a place at the edge an aircraft goes tail first: its body lies along the way all the same
            body = box(x, y, h)
            if overlap(body, la):
                over.add("%s-%s" % (a, b))
            if overlap(body, island):
                out.append("a way through the island: %s-%s" % (a, b))
            for n in places:
                if n[0] not in (a, b) and n[3] in ("spot", "lift", "hold") and touch(shape(x, y, h, PAD), shape(n[1], n[2], n[4])):
                    near.add("%s-%s by %s" % (a, b, n[0]))
            for e, p in plat.items():
                if e not in (a, b) and overlap(body, p) and not athwart:
                    holes.setdefault(e, set()).add("%s-%s" % (a, b))
    # one graph
    seen, todo = set(), [D["nodes"][0][0]]
    while todo:
        k = todo.pop()
        if k in seen:
            continue
        seen.add(k)
        todo += [b if a == k else a for a, b in D["edges"] if k in (a, b)]
    if len(seen) != len(D["nodes"]):
        out.append("not one graph: " + ", ".join(sorted(set(N) - seen)))
    kinds = {}
    for n in D["nodes"]:
        kinds.setdefault(n[3], []).append(n[0])
    return {"faults": out, "on the landing area": foul, "ways over the landing area": sorted(over), "ways over an elevator": {k: sorted(v) for k, v in holes.items()}, "ways that touch a parked aircraft": sorted(near), "kinds": {k: len(v) for k, v in kinds.items()}}


# ---------------------------------------------------------------------------------------------------------------
# the drawing: the bow to the right, starboard down, as the board shows the deck
K, PADX, PADY = 4.6, 40, 70
COL = {"spot": "#2f7d4f", "pack": "#9a6b1e", "hold": "#6a52a3", "cat": "#b23a3a", "bow": "#2d6f9e", "lift": "#444", "trap": "#b23a3a"}


def draw(D, title, top):
    def P(x, y):
        return (PADX + x * K, top + (y + 46) * K)

    def path(pts, close=True):
        return "M" + " L".join("%.1f %.1f" % P(*p) for p in pts) + (" Z" if close else "")

    N = {n[0]: n for n in D["nodes"]}
    out = ['<text x="%d" y="%d" class="t">%s</text>' % (PADX, top - 18, title)]
    outline = [tuple(p) for p in D["STARBOARD"]] + [tuple(p) for p in reversed(D["PORT"])]
    out.append('<path d="%s" fill="#5b6168" stroke="#1d2126" stroke-width="2"/>' % path(outline))
    out.append('<path d="%s" fill="#6d747b" stroke="#fff" stroke-width="1" stroke-dasharray="6 4"/>' % path(pairs(D["LA"]["poly"])))
    a, b = D["LA"]["x0"], D["LA"]["x1"]
    y = lambda x: D["LA"]["y0"] + D["LA"]["slope"] * x
    out.append('<path d="%s" stroke="#f2d24a" stroke-width="1.5" fill="none" stroke-dasharray="14 8"/>' % path([(a, y(a)), (b, y(b))], False))
    h = D["LA"]["h"]
    for w in D["LA"]["wires"]:
        dx, dy = -math.sin(h) * D["LA"]["half"] * 0.8, math.cos(h) * D["LA"]["half"] * 0.8
        out.append('<path d="%s" stroke="#111" stroke-width="1.6" fill="none"/>' % path([(w + dx, y(w) + dy), (w - dx, y(w) - dy)], False))
    for l in D["lifts"]:
        out.append('<rect x="%.1f" y="%.1f" width="%.1f" height="%.1f" fill="#8a9097" stroke="#f2d24a" stroke-width="1.5"/>' % (P(l["x0"], l["y0"]) + ((l["x1"] - l["x0"]) * K, (l["y1"] - l["y0"]) * K)))
    i = D["island"]
    out.append('<rect x="%.1f" y="%.1f" width="%.1f" height="%.1f" fill="#2b3036" stroke="#111"/>' % (P(i["x0"], i["y0"]) + ((i["x1"] - i["x0"]) * K, (i["y1"] - i["y0"]) * K)))
    out.append('<text x="%.1f" y="%.1f" class="s" fill="#ddd" text-anchor="middle">island</text>' % P((i["x0"] + i["x1"]) / 2, (i["y0"] + i["y1"]) / 2 + 1))
    for c in D["cats"]:
        out.append('<path d="%s" stroke="#e8e8e8" stroke-width="3" fill="none"/>' % path([(c["x"], c["y"]), (c["ex"], c["ey"])], False))
    for a, b in D["edges"]:
        out.append('<path d="%s" stroke="#bfe3ff" stroke-width="0.8" fill="none" opacity="0.75"/>' % path([N[a][1:3], N[b][1:3]], False))
    for n in D["nodes"]:
        name, x, y_, kind, hh = n
        if kind == "lane":
            out.append('<circle cx="%.1f" cy="%.1f" r="2.2" fill="#bfe3ff"/>' % P(x, y_))
            continue
        c, s = math.cos(hh), math.sin(hh)
        # an aircraft's room there: a body with a nose
        shape = [(8.9, 0), (5.5, 2.6), (-8.9, 4.2), (-8.9, -4.2), (5.5, -2.6)]
        pts = [(x + c * u - s * v, y_ + s * u + c * v) for u, v in shape]
        out.append('<path d="%s" fill="%s" fill-opacity="0.55" stroke="%s" stroke-width="1.2"/>' % (path(pts), COL[kind], COL[kind]))
        out.append('<text x="%.1f" y="%.1f" class="s" text-anchor="middle" fill="#fff">%s</text>' % (P(x, y_ + 0.9) + (name,)))
    # a scale: 50 m
    x0, y0 = P(0, 44)
    out.append('<path d="M%.1f %.1f h%.1f" stroke="#222" stroke-width="2"/><text x="%.1f" y="%.1f" class="s" fill="#222">50 m</text>' % (x0, y0, 50 * K, x0 + 50 * K + 6, y0 + 4))
    return "\n".join(out)


def picture(D, now):
    w, hgt = PADX * 2 + 333 * K, 2 * (PADY + 92 * K) + 30
    legend = "".join('<rect x="%d" y="12" width="14" height="10" fill="%s" fill-opacity="0.6" stroke="%s"/><text x="%d" y="21" class="s" fill="#222">%s</text>' % (430 + i * 130, c, c, 448 + i * 130, k) for i, (k, c) in enumerate((("edge spot", COL["spot"]), ("pack", COL["pack"]), ("hold", COL["hold"]), ("catapult / trap", COL["cat"]), ("bow spot", COL["bow"]), ("elevator", COL["lift"]))))
    body = [draw(D, "The 1960s: %d m, %d catapults, %d elevators" % (D["BOW"], len(D["cats"]), len(D["lifts"])), PADY)]
    if now:
        body.append(draw(now, "Today's deck, at the same scale: %d m" % now["BOW"], PADY * 2 + 92 * K + 10))
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d" width="%d" height="%d"><style>.t{font:600 17px Bahnschrift,Arial,sans-serif;fill:#111}.s{font:600 11px Bahnschrift,Arial,sans-serif}</style><rect width="100%%" height="100%%" fill="#cfd6dc"/>%s\n%s\n</svg>\n' % (w, hgt, w, hgt, legend, "\n".join(body))


if __name__ == "__main__":
    D = deck()
    with open(FILE, "w", encoding="utf-8", newline="\n") as f:
        f.write(json.dumps(D, indent=1) + "\n")
    print("written", FILE)
    for k, v in check(D).items():
        print(k + ":", v)
    width = max(p[1] for p in D["STARBOARD"]) - min(p[1] for p in D["PORT"])
    print("width: %.1f m; the angle ends %.1f m from the middle line; catapults: %s" % (width, -min(p[1] for p in D["PORT"]), ", ".join("%s %.1f m" % (c["id"], c["len"]) for c in D["cats"])))
    now = json.load(open(NOW, encoding="utf-8")) if os.path.exists(NOW) else None
    os.makedirs(os.path.dirname(PICTURE), exist_ok=True)
    with open(PICTURE, "w", encoding="utf-8", newline="\n") as f:
        f.write(picture(D, now))
    print("drawn", PICTURE)
