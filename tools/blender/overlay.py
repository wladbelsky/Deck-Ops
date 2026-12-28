"""A drawing laid over a picture of the model, to compare the two view by view (the user, 2026-12-28, of the
A-6A: "lay the drawings over it in every projection"). Not part of any build: run it in Blender on the scene a
build has left, `O = runpy.run_path(".../overlay.py")`.

    d, _ = O["load"](drawing)                         the drawing, rows from the top
    P = O["shoot"](B, png, az, el, target, width, size)   an orthographic picture `width` meters across, and
                                                      for every pixel of it the point of the scene it shows
    O["overlay"](png, P, d, fn, out)                  the drawing's lines in red over it; `fn(bx, by, bz)` says
                                                      where a point of the scene (Blender's axes) is on the
                                                      drawing, in its pixels
    O["section"](objects, xb)                         where the meshes cross the plane x = xb: (z, height)

A drawing shows the aircraft level: for one that stands nose high, `fn` takes the lean out again."""
import bpy, numpy as np


def load(path):
    """A picture as an array of rows from the top, 0..1, gray."""
    img = bpy.data.images.load(path, check_existing=False)
    w, h = img.size
    px = np.empty(w * h * 4, np.float32)
    img.pixels.foreach_get(px)
    bpy.data.images.remove(img)
    a = px.reshape(h, w, 4)[::-1]
    return a[:, :, :3].copy(), a[:, :, 3].copy()


def save(rgb, path):
    h, w = rgb.shape[:2]
    img = bpy.data.images.new("ov_tmp", w, h, alpha=False)
    out = np.ones((h, w, 4), np.float32)
    out[:, :, :3] = np.clip(rgb, 0, 1)
    img.pixels.foreach_set(out[::-1].ravel())
    img.filepath_raw = path
    img.file_format = "PNG"
    img.save()
    bpy.data.images.remove(img)


def sample(gray, px, py):
    """Bilinear, white outside."""
    h, w = gray.shape
    x0 = np.floor(px).astype(int)
    y0 = np.floor(py).astype(int)
    fx, fy = px - x0, py - y0
    ok = (x0 >= 0) & (y0 >= 0) & (x0 < w - 1) & (y0 < h - 1)
    x0c, y0c = np.clip(x0, 0, w - 2), np.clip(y0, 0, h - 2)
    v = gray[y0c, x0c] * (1 - fx) * (1 - fy) + gray[y0c, x0c + 1] * fx * (1 - fy) + gray[y0c + 1, x0c] * (1 - fx) * fy + gray[y0c + 1, x0c + 1] * fx * fy
    return np.where(ok, v, 1.0)


def shoot(B, path, az, el, target, width, size):
    """An orthographic picture, and for every pixel of it the point of the scene (Blender's axes)."""
    sc = bpy.context.scene
    keep = (sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage)
    sc.render.resolution_percentage = 100
    B["shot"](path, az=az, el=el, dist=60, target=target, ortho=width, size=size)
    cam = bpy.data.objects["ShotCam"]
    M = cam.matrix_world
    right, up, loc = np.array(M.col[0].xyz), np.array(M.col[1].xyz), np.array(cam.location)
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = keep
    w, h = size
    ppm = w / width
    v, u = np.mgrid[0:h, 0:w].astype(np.float32)
    dx, dy = (u + 0.5 - w / 2) / ppm, (h / 2 - v - 0.5) / ppm
    P = loc[None, None, :] + dx[:, :, None] * right[None, None, :] + dy[:, :, None] * up[None, None, :]
    return P


def overlay(render, P, drawing, fn, out, color=(1.0, 0.05, 0.0)):
    rgb, _ = load(render)
    gray = drawing.mean(axis=2) if drawing.ndim == 3 else drawing
    px, py = fn(P[:, :, 0], P[:, :, 1], P[:, :, 2])
    d = 1.0 - sample(gray, px, py)
    a = np.clip(d * 1.6, 0, 1)[:, :, None]
    base = rgb
    res = base * (1 - a) + np.array(color, np.float32)[None, None, :] * a
    save(res, out)


def section(names, xb):
    """Where the meshes of a collection cross the plane x = xb: points (model z, height)."""
    pts = []
    for ob in names:
        if ob.type != "MESH":
            continue
        me = ob.data
        n = len(me.vertices)
        co = np.empty(n * 3, np.float32)
        me.vertices.foreach_get("co", co)
        co = co.reshape(n, 3)
        W = np.array(ob.matrix_world)
        co = co @ W[:3, :3].T + W[:3, 3]
        e = np.empty(len(me.edges) * 2, np.int32)
        me.edges.foreach_get("vertices", e)
        e = e.reshape(-1, 2)
        a, b = co[e[:, 0]], co[e[:, 1]]
        da, db = a[:, 0] - xb, b[:, 0] - xb
        m = (da * db) < 0
        t = (da[m] / (da[m] - db[m]))[:, None]
        p = a[m] + (b[m] - a[m]) * t
        pts.append(np.stack([-p[:, 1], p[:, 2]], axis=1))
    return np.concatenate(pts) if pts else np.zeros((0, 2))
