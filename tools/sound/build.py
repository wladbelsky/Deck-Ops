"""The game's recordings, cut out of the sources that assets/audio/SOURCES.md names.

    python tools/sound/build.py [name ...]

The sources are in review/sound/raw (not in git: 550 MB); the results are assets/audio/<name>.mp3 and the list
js/sounds.js, which says where a loop begins and ends. It wants numpy, scipy and ffmpeg: on the second PC
D:/projects/ace_step/app/python_embeded/python.exe, and FFMPEG is found by itself there (or set FFMPEG).

A loop is N seconds whose end is faded into what came before its beginning, so nothing is heard where it comes
round; before and after it the file goes on for PAD seconds, because an mp3 begins some milliseconds late.
"""
import base64, glob, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from scipy.signal import butter, sosfiltfilt

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
RAW = os.path.join(ROOT, "review", "sound", "raw")
OUT = os.path.join(ROOT, "assets", "audio")
FISHY = os.path.join(ROOT, "..", "fishy", "assets", "audio")
FF = os.environ.get("FFMPEG") or (glob.glob(r"D:\projects\ace_step\pytools\imageio_ffmpeg\binaries\ffmpeg*.exe") + ["ffmpeg"])[0]
SR = 44100
PAD = 0.15

# name: (source, from, to, { x: the crossfade, hp, lp: filters in Hz, db: its loudness, st: two channels })
LOOPS = {
    # a Super Hornet's engines at idle, a deck away
    "idle": ("dvids_300482", 36.0, 61.5, dict(x=2.5, hp=130, db=-23)),
    # the F-35C's one engine at idle
    "idle35": ("dvids_824121", 0.1, 6.9, dict(x=1.2, hp=110, db=-23)),
    # full power, held against the catapult
    "power": ("dvids_300482", 151.0, 177.5, dict(x=2.5, hp=45, db=-17)),
    # the Hawkeye's two turboprops
    "props": ("dvids_948606", 14.0, 28.2, dict(x=2.0, hp=60, db=-21)),
    # a Seahawk with its rotor turning, close by
    "rotor": ("dvids_792432", 22.0, 46.0, dict(x=2.0, hp=35, db=-20)),
    # a diesel fork lift: a tug
    "tug": ("WWS_Forklifttruck", 44.0, 57.3, dict(x=1.5, hp=70, db=-23)),
    # an aircraft elevator on its way, from the hangar
    "lift": ("dvids_839755", 0.2, 11.2, dict(x=1.5, hp=70, db=-22)),
    # the fans of a hangar at sea
    "hangar": ("dvids_973393", 34.0, 59.0, dict(x=2.5, hp=40, db=-25)),
    # wind over the deck, wind in the masts, a ship under way
    "wind": ("WIND_Strong wind 4", 24.0, 50.0, dict(x=3.0, hp=60, db=-24, st=True)),
    "masts": ("WINDTonl_Masts whistling 1", 12.0, 56.0, dict(x=3.0, hp=150, db=-26)),
    "way": ("BOATShip_Boat foredeck", 8.0, 40.0, dict(x=3.0, hp=30, db=-24)),
    # fishy's sea
    "sea": ("fishy:sea", 1.0, 45.0, dict(x=3.0, hp=40, db=-23, st=True)),
}
# name: (source, from, to, { a, r: fades in and out in s, at: where in the piece it happens, … })
SHOTS = {
    "stroke1": ("dvids_824121", 22.9, 27.95, dict(a=0.35, r=2.2, at=0.5, hp=40, db=-15)),
    "stroke2": ("dvids_948607", 27.55, 31.0, dict(a=0.25, r=1.8, at=0.4, hp=40, db=-15)),
    "trap1": ("dvids_360100", 7.2, 14.1, dict(a=0.8, r=1.6, at=2.0, hp=45, db=-16)),
    "trap2": ("dvids_360100", 40.9, 48.6, dict(a=0.8, r=2.4, at=1.85, hp=45, db=-16)),
    "trap3": ("dvids_824121", 28.45, 34.7, dict(a=0.4, r=2.0, at=1.7, hp=45, db=-16)),
    "flyby": ("dvids_769435", 140.1, 152.5, dict(a=0.5, r=3.0, at=0.5, hp=40, db=-18)),
    "steam": ("WWS_SteamlocomotiveS06-018Steamrelease", 47.0, 53.6, dict(a=0.05, r=2.5, at=0, hp=200, db=-22)),
    "chain1": ("CHAINMvmt_Heavy chain", 1.9, 3.7, dict(a=0.02, r=0.4, at=0.3, hp=200, db=-24)),
    "chain2": ("CHAINMvmt_Medium chain", 16.25, 19.4, dict(a=0.05, r=0.5, at=0.2, hp=300, db=-26)),
    "chain3": ("CHAINMvmt_Medium chain", 26.4, 28.6, dict(a=0.05, r=0.5, at=0.2, hp=300, db=-26)),
}


def source(name):
    if name.startswith("fishy:"):
        # (fishy keeps an mp3 as a script, so that it can be read from the disk)
        s = open(os.path.join(FISHY, name[6:] + ".mp3.js"), encoding="utf-8").read()
        b = base64.b64decode(max(re.findall(r"[A-Za-z0-9+/=]{1000,}", s), key=len))
        return ["-i", "pipe:0"], b
    f = [p for p in os.listdir(RAW) if p.startswith(name)]
    assert len(f) == 1, (name, f)
    return ["-i", os.path.join(RAW, f[0])], None


def read(name, a, b):
    arg, data = source(name)
    r = subprocess.run([FF, "-loglevel", "error", *arg, "-ss", str(a), "-t", str(b - a), "-vn", "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], input=data, capture_output=True)
    x = np.frombuffer(r.stdout, np.float32).reshape(-1, 2).astype(np.float64)
    assert len(x) > 0.97 * (b - a) * SR, (name, len(x) / SR, r.stderr[:200])
    return x


def clean(x, o):
    if not o.get("st"):
        # (a pair of channels that cancel each other out: the louder one alone)
        m = x.mean(1)
        if np.sqrt(np.mean(m**2)) < 0.35 * np.sqrt(np.mean(x**2)):
            m = x[:, int(np.argmax((x**2).mean(0)))]
        x = m[:, None]
    if o.get("hp"):
        x = sosfiltfilt(butter(4, o["hp"], "hp", fs=SR, output="sos"), x, axis=0)
    if o.get("lp"):
        x = sosfiltfilt(butter(4, o["lp"], "lp", fs=SR, output="sos"), x, axis=0)
    return x


def loud(x):
    """How loud it is to the ear, roughly: without the lows, in dB."""
    y = sosfiltfilt(butter(2, 200, "hp", fs=SR, output="sos"), x, axis=0)
    return 10 * np.log10(np.mean(y**2) + 1e-12)


def level(x, db):
    x = x * 10 ** ((db - loud(x)) / 20)
    top = np.abs(x).max()
    # (peaks are bent, not cut)
    return np.where(np.abs(x) > 0.7, np.sign(x) * (0.7 + 0.25 * np.tanh((np.abs(x) - 0.7) / 0.25)), x) if top > 0.7 else x


def loop(x, xf):
    n = int(xf * SR)
    k = np.linspace(0, 1, n)[:, None]
    # what comes before the beginning fades in under the end
    body = x[n:].copy()
    body[-n:] = body[-n:] * np.cos(k * np.pi / 2) + x[:n] * np.sin(k * np.pi / 2)
    p = int(PAD * SR)
    return np.concatenate([body[-p:], body, body[:p]]), len(body) / SR


def write(name, x):
    os.makedirs(OUT, exist_ok=True)
    f = os.path.join(OUT, name + ".mp3")
    ch = x.shape[1]
    r = subprocess.run([FF, "-loglevel", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", str(ch), "-i", "-", "-map_metadata", "-1", "-c:a", "libmp3lame", "-q:a", "5", f], input=x.astype(np.float32).tobytes(), capture_output=True)
    assert r.returncode == 0, r.stderr
    return os.path.getsize(f)


def make(job):
    name, (src, a, b, o), want = job
    x = clean(read(src, a, b), o)
    if name in LOOPS:
        x, n = loop(x, o["x"])
        row = f"  {name}: {{ loop: [{PAD}, {round(PAD + n, 3)}] }},"
    else:
        k = np.ones(len(x))
        i, j = int(o["a"] * SR), int(o["r"] * SR)
        k[:i] = np.sin(np.linspace(0, np.pi / 2, i)) ** 2
        k[-j:] *= np.cos(np.linspace(0, np.pi / 2, j)) ** 2
        x = x * k[:, None]
        row = f"  {name}: {{ at: {o['at']} }},"
    if not want:
        return row, 0, ""
    x = level(x, o["db"])
    size = write(name, x)
    return row, size, f"{name:8} {len(x) / SR:5.1f} s  {size / 1024:5.0f} KB  {loud(x):6.1f} dB  peak {np.abs(x).max():.2f}"


def main():
    want = sys.argv[1:]
    with ThreadPoolExecutor(6) as ex:
        done = list(ex.map(make, [(n, d, not want or n in want) for n, d in {**LOOPS, **SHOTS}.items()]))
    print("\n".join(d[2] for d in done if d[2]))
    rows = [d[0] for d in done]
    with open(os.path.join(ROOT, "js", "sounds.js"), "w", encoding="utf-8", newline="\n") as f:
        f.write(
            "'use strict';\n/* the game's recordings (assets/audio/), written by tools/sound/build.py: where a loop begins and ends in its\n"
            "   file, and where in a single sound the thing itself happens, in s */\nconst SOUNDS = {\n" + "\n".join(rows) + "\n};\n"
        )
    print(f"{sum(d[1] for d in done) / 1e6:.2f} MB")


main()
