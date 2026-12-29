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
from scipy.signal import butter, fftconvolve, sosfilt, sosfiltfilt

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
    # a Seahawk with its rotor turning, close by, its blades brought out again (`blades`)
    "rotor": ("made:blades", 0, 0, dict(x=0.35, hp=35, db=-20)),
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
    # the open sea round a large ship under way (see `ocean`); fishy's storm, the water along her side, its rain
    "sea": ("made:ocean", 0, 0, dict(x=4.0, hp=32, db=-23, st=True)),
    "rough": ("fishy:storm", 1.0, 37.0, dict(x=3.0, hp=50, db=-23, st=True)),
    "wash": ("fishy:hull", 0.5, 32.0, dict(x=2.5, hp=70, db=-21)),
    "rain": ("fishy:rain", 1.0, 36.0, dict(x=3.0, hp=80, db=-23)),
    # burning fuel (see `fuel_fire`): not wood, which crackles
    "fire": ("made:fuel_fire", 0, 0, dict(x=2.0, hp=35, db=-20)),
}
# name: (source, from, to, { a, r: fades in and out in s, at: where in the piece it happens, … })
SHOTS = {
    "stroke1": ("dvids_824121", 22.9, 27.95, dict(a=0.35, r=2.2, at=0.5, hp=40, db=-15, low=0.9, sat=1.4, tail=0.15, t60=1.8, ld=2.0)),
    "stroke2": ("dvids_948607", 27.55, 31.0, dict(a=0.25, r=1.8, at=0.4, hp=40, db=-15, low=0.9, sat=1.4, tail=0.15, t60=1.8, ld=2.0)),
    "trap1": ("dvids_360100", 7.2, 14.1, dict(a=0.8, r=1.6, at=2.0, hp=45, db=-16)),
    "trap2": ("dvids_360100", 40.9, 48.6, dict(a=0.8, r=2.4, at=1.85, hp=45, db=-16)),
    "trap3": ("dvids_824121", 28.45, 34.7, dict(a=0.4, r=2.0, at=1.7, hp=45, db=-16)),
    "flyby": ("dvids_769435", 140.1, 152.5, dict(a=0.5, r=3.0, at=0.5, hp=40, db=-18)),
    # a Hawkeye with its two propellers. All three are its launch: its landing in the same video is mostly wind in the
    # microphone (the user), so what comes into the wires is the launch with a rise before it, what goes around its end
    "stroke3": ("dvids_948606", 40.7, 48.7, dict(a=0.3, r=3.0, at=0.5, hp=50, db=-16)),
    "trap4": ("dvids_948606", 38.2, 46.2, dict(a=2.6, r=2.8, at=3, hp=50, db=-17)),
    "flyby2": ("dvids_948606", 42.6, 48.9, dict(a=0.6, r=2.6, at=0.3, hp=50, db=-18)),
    "steam": ("WWS_SteamlocomotiveS06-018Steamrelease", 47.0, 53.6, dict(a=0.05, r=2.5, at=0, hp=200, db=-22)),
    # a wave against her: out of fishy's sheet of twelve, the middling and the hard
    "wave1": ("fishy:bow", 13.13, 16.4, dict(a=0.02, r=1.6, at=0.4, hp=28, slow=0.55, db=-20)),
    "wave2": ("fishy:bow", 16.7, 20.0, dict(a=0.02, r=1.6, at=0.4, hp=28, slow=0.55, db=-20)),
    "wave3": ("fishy:bow", 24.38, 28.2, dict(a=0.02, r=1.6, at=0.4, hp=28, slow=0.55, db=-18)),
    "wave4": ("fishy:bow", 28.49, 32.3, dict(a=0.02, r=1.6, at=0.4, hp=28, slow=0.55, db=-18)),
    "thunder1": ("fishy:thunder", 0.2, 9.9, dict(a=0.02, r=2.0, at=0.2, hp=30, db=-20)),
    "thunder2": ("fishy:thunder", 10.15, 22.4, dict(a=0.02, r=2.5, at=0.2, hp=30, db=-20)),
    "thunder3": ("fishy:thunder", 22.7, 36.5, dict(a=0.02, r=2.5, at=0.2, hp=30, db=-20)),
    # a close-in gun, burst by burst; the ship's own missiles leaving their box; a round of an escort's main gun
    "burst1": ("made:gun1", 0, 0, dict(a=0.004, r=0.25, at=0, hp=45, db=-13, tail=0.25, t60=1.6)),
    "burst2": ("made:gun2", 0, 0, dict(a=0.004, r=0.25, at=0, hp=45, db=-13, tail=0.25, t60=1.6)),
    "burst3": ("made:gun3", 0, 0, dict(a=0.004, r=0.25, at=0, hp=45, db=-13, tail=0.25, t60=1.6)),
    "sam1": ("made:missile1", 0, 0, dict(a=0.004, r=2.5, at=0.02, hp=30, db=-14, low=1.4, sat=1.5, tail=0.25, t60=2.2, ld=1.2)),
    "sam2": ("made:missile2", 0, 0, dict(a=0.004, r=2.5, at=0.02, hp=30, db=-14, low=1.4, sat=1.5, tail=0.25, t60=2.2, ld=1.2)),
    "round1": ("dvids_959936", 42.835, 44.5, dict(a=0.002, r=1.0, at=0.01, hp=50, db=-13, fall=(0.3, 0.2), tail=0.25, t60=2.4)),
    "round2": ("dvids_959936", 38.545, 40.3, dict(a=0.002, r=1.1, at=0.01, hp=50, db=-13, fall=(0.3, 0.2), tail=0.25, t60=2.4)),
    # explosions, near and far off: charges set off in a wood, whose roll goes on for seconds — nothing is added to it
    "blast1": ("dvids_954143", 50.4, 57.4, dict(a=0.002, r=3.0, at=0.01, hp=26, db=-9, fall=(1.1, 0.25), tail=0.2, t60=4.0)),
    "blast2": ("dvids_954143", 33.3, 39.6, dict(a=0.002, r=3.0, at=0.01, hp=26, db=-9, fall=(1.1, 0.25), tail=0.2, t60=4.0)),
    "blast3": ("dvids_954143", 69.81, 72.6, dict(a=0.002, r=2.0, at=0.01, hp=26, db=-9, fall=(1.1, 0.25), tail=0.5, t60=5.0)),
    "boom1": ("dvids_954143", 9.17, 15.0, dict(a=0.004, r=3.0, at=0.03, hp=26, db=-12, fall=(0.9, 0.25))),
    "boom2": ("dvids_954143", 25.06, 31.5, dict(a=0.002, r=3.0, at=0.01, hp=26, db=-12, fall=(0.9, 0.25))),
    # a fire that starts; two aircraft that collide; a tire that bursts
    "ignite": ("FIREIgn_Gasoline fire 1", 0.0, 1.3, dict(a=0.01, r=0.6, at=0.1, hp=35, db=-14, low=1.5, sat=1.8, tail=0.3, t60=1.5, ld=0.6)),
    "crash": ("made:crash", 0, 0, dict(a=0.001, r=0.2, at=0, hp=40, db=-13)),
    "skid": ("VEHSkid_Screeching tires 1", 0.0, 1.95, dict(a=0.02, r=0.6, at=0.05, hp=150, db=-19)),
    # the alarms are electronic on a ship of today, and so are these: out of her loudspeakers (`alarm`)
    "whoop": ("made:whoop", 0, 0, dict(a=0.03, r=2.2, at=0, hp=300, db=-18, tail=0.5, t60=3.4, even=True)),
    "horn": ("made:horn", 0, 0, dict(a=0.02, r=0.1, at=0, hp=120, db=-18, tail=0.5, t60=3.4, even=True)),
    # an urgent mission: ZZ in Morse code, the Navy's sign for a message that goes before all others; an aircraft or a man in distress: a buzzer
    "call": ("made:call", 0, 0, dict(a=0.004, r=0.05, at=0, hp=200, db=-19)),
    "call60": ("made:call60", 0, 0, dict(a=0.004, r=0.05, at=0, hp=200, db=-19)),
    "buzz": ("made:buzz", 0, 0, dict(a=0.004, r=0.3, at=0, hp=150, db=-18, tail=0.3, t60=1.3, even=True)),
    # the page's own clicks
    "click1": ("MECHClik_Switch 5", 0.17, 0.34, dict(a=0.002, r=0.06, at=0, hp=200, db=-24)),
    "click2": ("made:tumbler", 0, 0, dict(a=0.001, r=0.045, at=0, hp=60, db=-20)),
    "chain1": ("CHAINMvmt_Heavy chain", 1.9, 3.7, dict(a=0.02, r=0.4, at=0.3, hp=200, db=-24)),
    "chain2": ("CHAINMvmt_Medium chain", 16.25, 19.4, dict(a=0.05, r=0.5, at=0.2, hp=300, db=-26)),
    "chain3": ("CHAINMvmt_Medium chain", 26.4, 28.6, dict(a=0.05, r=0.5, at=0.2, hp=300, db=-26)),
}


def alarm(tones):
    """An electronic alarm: tones of (s, from Hz, to Hz), rich in overtones, through a horn loudspeaker."""
    f = np.concatenate([np.geomspace(a, b, int(s * SR)) for s, a, b in tones])
    p = 2 * np.pi * np.cumsum(f) / SR
    x = sum(np.sin(k * p) / k for k in range(1, 9))
    x = sosfiltfilt(butter(2, [420, 3400], "bp", fs=SR, output="sos"), np.tanh(1.5 * x))
    # (it runs down as it is switched off: cut at its loudest it sounded broken)
    n = int(1.9 * SR)
    x[-n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 1.5
    return np.stack([x, x], 1)


def speaker(x, lo=300, hi=3600):
    """As it comes out of a loudspeaker on a bulkhead."""
    x = sosfiltfilt(butter(2, [lo, hi], "bp", fs=SR, output="sos"), np.tanh(1.3 * x / np.abs(x).max()))
    return np.stack([x, x], 1)


CODE = {"Z": "--..", "X": "-..-", "D": "-..", "O": "---"}


def morse(text, dot, f, rough=0.0):
    """Letters in Morse code out of a radio receiver: a dash is three dots long, the noise of the air opens before the first
    and closes after the last. `rough`: how much of a buzzer there is in the tone, as an old transmitter had."""
    on = []
    for c in text:
        for q in CODE[c]:
            on += [1] * (1 if q == "." else 3) + [0]
        on += [0, 0]
    lead, gate = int(0.09 * SR), np.repeat(on[:-3], int(dot * SR)).astype(float)
    gate = np.concatenate([np.zeros(lead), gate, np.zeros(int(0.12 * SR))])
    # (a key that opens in some milliseconds: cut hard, each dot begins with a crack)
    w = np.hanning(int(0.007 * SR))
    gate = np.convolve(gate, w / w.sum(), "same")
    k = np.arange(len(gate)) / SR
    tone = np.sin(2 * np.pi * f * k) + rough * sum(np.sin(2 * np.pi * f * h * k) / h for h in (2, 3, 4, 5))
    # (a signal from far off never holds quite still)
    tone *= 1 + 0.08 * np.sin(2 * np.pi * 2.3 * k)
    air = sosfiltfilt(butter(2, [500, 2600], "bp", fs=SR, output="sos"), np.random.default_rng(5).standard_normal(len(k)))
    air = air / air.std() * 0.05 * np.minimum(1, np.minimum(k / 0.03, (k[-1] - k) / 0.09))
    return speaker(tone * gate + air * (1 - 0.5 * gate), 320, 3000)


def beeps(times, f, on, off, rough=0.0):
    """Short even tones; `rough`: Hz at which they are chopped, as a ship's telephone growls."""
    k = np.arange(int(on * SR)) / SR
    x = sum(np.sin(2 * np.pi * f * h * k) / h for h in (1, 2, 3, 5))
    if rough:
        x = x * (0.55 + 0.45 * np.sign(np.sin(2 * np.pi * rough * k)))
    x = x * np.minimum(1, np.minimum(k, on - k) / 0.006)
    return speaker(np.tile(np.concatenate([x, np.zeros(int(off * SR))]), times))


def horn(times):
    """A horn that says fire: long low blasts, two tones that rub on each other — nothing of an ambulance."""
    n, gap = int(0.85 * SR), np.zeros(int(0.4 * SR))
    k = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * h * f * k) / h**0.7 for f in (311, 329.6) for h in range(1, 12))
    x = np.tanh(1.2 * x / np.abs(x).max() * 2) * np.minimum(1, np.minimum(k / 0.02, (0.85 - k) / 0.16))
    x = sosfiltfilt(butter(2, [180, 3200], "bp", fs=SR, output="sos"), np.concatenate([x, gap]))
    x = np.tile(x, times)
    return np.stack([x, x], 1)


def phalanx(sec, at, seed):
    """A burst of a close-in gun: the recording in which its 76 rounds a second are heard one by one, and under it as
    many reports of a large gun, shortened — a tone of 76 Hz with an edge, which is what one feels of the real thing."""
    r, n = np.random.default_rng(seed), int(sec * SR)
    x = np.resize(read("dvids_801656", at, at + min(sec, 48.4 - at)).mean(1), n)
    near = read("dvids_801656", 1.2, 3.2).mean(1)
    # (the one from further off has the rounds, the one close by the edge)
    near = np.roll(np.resize(np.concatenate([near, near[::-1]]), n), seed * 9000)
    x = (x / x.std() + 0.7 * near / near.std()) * 0.26
    shot = read("dvids_836211", 1.49, 1.62).mean(1)
    shot = np.interp(np.arange(0, len(shot) - 1, 1.5), np.arange(len(shot)), shot)
    shot = shot / np.abs(shot).max() * np.exp(-np.arange(len(shot)) / SR / 0.022)
    out = np.zeros(n + int(0.5 * SR))
    out[:n] += x
    t = 0.0
    while t < sec - 0.03:
        i = int(t * SR)
        out[i : i + len(shot)] += shot * r.uniform(0.75, 1.1)
        # (it spins up in a tenth of a second)
        t += (1 / 76) * r.uniform(0.97, 1.03) * (1.6 if t < 0.08 else 1)
    return np.stack([out, out], 1)


def ocean():
    """The sea from the deck of a large ship. A shore laps, small and even; here the same water runs at a half of its
    speed, so that a wave is long and deep, in three layers that never fall together; under it the rush of a hull that
    makes its way, recorded on the foredeck of a ship, and over all of it the slow heave of a swell."""
    n, r = int(48 * SR), np.random.default_rng(11)

    def slow(at, sec, rate, c):
        y = read("fishy:storm", at, at + sec)[:, c]
        y = np.interp(np.arange(0, len(y) - 1, rate), np.arange(len(y)), y)
        return np.resize(y, n) / y.std()

    deck = read("BOATShip_Boat foredeck", 6.0, 54.0)[:n]
    deck = np.pad(deck, ((0, n - len(deck)), (0, 0)), "wrap")
    # (somebody knocks and speaks on that deck: whatever stands out of it is held down to its even rush)
    env = np.sqrt(sosfiltfilt(butter(1, 6, "lp", fs=SR, output="sos"), (deck**2).mean(1)).clip(1e-12))
    deck = deck * np.minimum(1, 1.05 * np.median(env) / env)[:, None]
    hiss = sosfiltfilt(butter(2, 350, "hp", fs=SR, output="sos"), deck, axis=0)
    env = np.sqrt(sosfiltfilt(butter(1, 12, "lp", fs=SR, output="sos"), (hiss**2).mean(1)).clip(1e-12))
    hiss = hiss * np.minimum(1, np.median(env) / env)[:, None]
    out = np.zeros((n, 2))
    for c in (0, 1):
        s = np.roll(slow(2.0, 26.0, 0.5, c), int(3.1 * c * SR)) + 0.8 * np.roll(slow(8.0, 28.0, 0.61, 1 - c), int(17 * SR))
        s += 0.6 * np.roll(slow(4.0, 24.0, 0.44, c), int((31 + 5 * c) * SR))
        w = sosfiltfilt(butter(2, 0.16, "lp", fs=100, output="sos"), r.standard_normal(4800 + 2000))[1000:5800]
        w = np.interp(np.arange(n) / SR * 100, np.arange(4800), np.exp(0.35 * w / w.std()))
        out[:, c] = s * w + 0.5 * deck[:, c] / deck.std() + 0.6 * hiss[:, c] / hiss.std()
    return out


def leaving(at, seed):
    """A missile of the ship's own: the blast out of its box — a second of it, before the launcher's signal rings —
    and the roar that goes away, duller and lower the further it is."""
    blast = read("dvids_801656", at, at + 1.35).mean(1)
    blast = blast / np.abs(blast).max() * np.minimum(1, (len(blast) - np.arange(len(blast))) / (0.9 * SR))
    n = int(5.5 * SR)
    k = np.arange(n) / SR
    roar = np.resize(read("dvids_300482", 151 + 6 * seed, 157 + 6 * seed).mean(1), n)
    roar = roar / roar.std() * 0.3
    x = np.zeros(n)
    for f, a, b in ((6000, 0.0, 0.9), (2500, 0.5, 2.2), (900, 1.6, 5.5)):
        y = sosfiltfilt(butter(2, f, "lp", fs=SR, output="sos"), roar)
        w = np.clip((k - a) / 0.4 if a else 1, 0, 1) * np.clip((b - k) / 0.6, 0, 1)
        x += y * w
    x *= np.minimum(1, k / 0.05) * np.exp(-k / 1.7)
    x[: len(blast)] += blast
    return np.stack([x, x], 1)


def blades():
    """A helicopter whose blades are heard: they beat 17 times a second in the recording as on the real one, but the video
    camera evened them out under the turbine's whine (the user: "no sound of blades at all"). Each beat is made as much
    louder than what is between as it was before, from the recording's own swell; the whine is put back."""
    x = read("dvids_792432", 22.0, 46.0).mean(1)
    flt = lambda y, f, kind, n=2: sosfiltfilt(butter(n, f, kind, fs=SR, output="sos"), y)
    swell = np.maximum(flt(np.abs(flt(x, [60, 1500], "bp")), 45, "lp"), 0)
    r = swell / np.maximum(flt(swell, 5, "lp"), 1e-6)
    beat = np.clip(r, 0.35, 2.2) ** 2.6
    low, mid = flt(x, 380, "lp"), flt(x, [380, 1800], "bp")
    y = 1.5 * low * beat + 1.0 * mid * beat + 0.3 * flt(x, 1800, "hp") * beat**0.4
    y = np.tanh(y / (3.2 * y.std()))
    # (the loop's end lies on its beginning beat on beat)
    n = int(0.35 * SR)
    e = flt(np.abs(y), 45, "lp")
    ends = range(len(y) - int(0.13 * SR), len(y) - 200, 40)
    end = max(ends, key=lambda q: np.corrcoef(e[:n], e[q - n : q])[0, 1])
    y = y[:end]
    return np.stack([y, y], 1)


def fuel_fire():
    """Burning jet fuel: the roar of an engine without its whine, that swells and falls as flames do, the hiss of
    burning gasoline over it, and again and again the breath of a flame that catches."""
    r, n = np.random.default_rng(7), int(16 * SR)
    lp = lambda x, f: sosfiltfilt(butter(3, f, "lp", fs=SR, output="sos"), x)

    def swell(hz, deep):
        w = lp(r.standard_normal(n + SR), hz)[:n]
        return np.exp(deep * w / w.std())

    roar = read("dvids_300482", 152.0, 168.0).mean(1)[:n]
    roar = lp(np.resize(roar, n), 480)
    hiss = np.resize(read("FIREIgn_Gasoline fire 1", 1.2, 8.9).mean(1), n)
    hiss = hiss - lp(hiss, 500)
    hiss = np.clip(hiss, -3 * hiss.std(), 3 * hiss.std())
    x = roar / roar.std() * swell(2.2, 0.45) + 0.26 * hiss / hiss.std() * swell(3.5, 0.5)
    puff = read("FIREIgn_Gasoline fire 1", 0.0, 1.2).mean(1)
    puff = puff / np.abs(puff).max() * np.hanning(len(puff)) ** 0.5
    t = 0.0
    while t < 16:
        s = r.uniform(0.35, 0.7)
        y = np.interp(np.arange(0, len(puff) - 1, s), np.arange(len(puff)), puff) * r.uniform(1.0, 3.2)
        x[(int(t * SR) + np.arange(len(y))) % n] += y
        t += r.uniform(0.25, 0.8)
    # (what stands out is bent, so that it is dense and not a row of thumps)
    deep = lp(x, 150)
    x = np.tanh(0.75 * (x + 1.6 * deep) / x.std())
    return np.stack([x, x], 1)


def part(name, a, b, rate, hp, lp, db, rel):
    """A piece of a recording for a sound made of several: slowed (`rate` below 1), filtered gently, so loud, faded out."""
    x = read(name, a, b).mean(1)
    x = np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x)
    for f, kind in ((hp, "hp"), (lp, "lp")):
        x = sosfilt(butter(2, f, kind, fs=SR, output="sos"), x)
    n = min(int(rel * SR), len(x))
    x[-n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2
    w = int(0.05 * SR)
    return x * 10 ** (db / 20) / np.sqrt(np.convolve(x**2, np.ones(w) / w, "same").max())


def collide():
    """Two aircraft that run into each other at a walk (the user chose it out of three, 2026-12-29; steel bars that fall had
    sounded like a bell): a container set down on a ship, short and dull, and a fork lift's metal giving after it."""
    crane, lift = "WWS_Containershipgantrycrane", "WWS_Forklifttruck"
    x = np.zeros(int(1.05 * SR))
    for at, y in (
        (0, part(crane, 56.97, 57.6, 0.85, 90, 2500, -12, 0.44)),
        (0, part(crane, 56.97, 57.6, 0.85, 300, 4000, -18, 0.44)),
        (0.03, part(lift, 71.2, 71.6, 0.8, 120, 2200, -17, 0.3)),
        (0.22, part(lift, 71.96, 72.4, 0.7, 120, 1800, -20, 0.3)),
    ):
        i = int(at * SR)
        x[i : i + len(y)] += y[: len(x) - i]
    x = np.tanh(1.4 * x) / 1.4
    # (nothing after the last of it: it ends where it is no longer heard)
    x = x[: int(np.flatnonzero(np.abs(x) > 0.003 * np.abs(x).max())[-1])]
    return np.stack([x, x], 1)


def tumbler():
    """One press of a small switch, its edge taken off: what the menu's buttons sound like (the user chose it out of five)."""
    x = read("MECHClik_Switch 5", 0.24, 0.42).mean(1)
    i = int(np.argmax(np.abs(x))) - int(0.012 * SR)
    x = x[i : i + int(0.09 * SR)]
    for f, kind in ((3200, "lp"), (180, "hp")):
        x = sosfilt(butter(2, f, kind, fs=SR, output="sos"), x)
    return np.stack([x, x], 1)


MADE = {
    "blades": blades,
    "crash": collide,
    "tumbler": tumbler,
    "ocean": ocean,
    "fuel_fire": fuel_fire,
    "whoop": lambda: alarm([(0.85, 480, 1150), (0.05, 480, 480)] * 5),
    "horn": lambda: horn(3),
    "call": lambda: morse("ZZ", 0.052, 780),
    # (the same from a transmitter of the 1960s)
    "call60": lambda: morse("ZZ", 0.06, 560, 0.8),
    "buzz": lambda: beeps(2, 392, 0.34, 0.12),
    "gun1": lambda: phalanx(4.4, 44.0, 1),
    "gun2": lambda: phalanx(3.4, 44.8, 2),
    "gun3": lambda: phalanx(3.9, 44.4, 3),
    "missile1": lambda: leaving(9.92, 1),
    "missile2": lambda: leaving(27.26, 2),
}


def weight(x, o):
    """What a small loudspeaker and a video camera have taken away: the same recording an octave lower under itself
    (`low`), driven until its lows have overtones that a telephone can play (`sat`), and the echo of a ship and the
    sea around it (`tail`, `t60`), which is what makes a blast large."""
    m = x[:, 0] / (np.abs(x[:, 0]).max() + 1e-9)
    if o.get("low"):
        y = np.interp(np.arange(len(m)) / 2, np.arange(len(m)), m)
        y = sosfiltfilt(butter(3, 170, "lp", fs=SR, output="sos"), y)
        # (`ld`: s in which it dies away, or a blow becomes a hum)
        y = y / (np.abs(y).max() + 1e-9) * np.exp(-np.arange(len(m)) / SR / o.get("ld", 9))
        m = m + o["low"] * y
    if o.get("sat"):
        m = np.tanh(o["sat"] * m / np.abs(m).max())
    out = np.stack([m, m], 1)
    if o.get("tail"):
        n, r = int(o["t60"] * SR), np.random.default_rng(3)
        k = np.arange(n) / SR
        m = np.concatenate([m, np.zeros(int(0.6 * n))])
        out = np.stack([m, m], 1)
        for c in (0, 1):
            h = r.standard_normal(n) * 10 ** (-3 * k / o["t60"])
            # (the highs die first)
            h = 0.5 * h * np.exp(-6 * k) + sosfiltfilt(butter(2, 900, "lp", fs=SR, output="sos"), h)
            h[: int(0.012 * SR)] = 0
            w = fftconvolve(m, h)[: len(m)]
            # (`even`: a tone that goes on, whose echo is measured by how loud it is and not by its peak)
            out[:, c] += o["tail"] * w * (m.std() / w.std() if o.get("even") else 1 / (np.abs(w).max() + 1e-9))
    return out


def source(name):
    if name.startswith("fishy:"):
        # (fishy keeps an mp3 as a script, so that it can be read from the disk)
        s = open(os.path.join(FISHY, name[6:] + ".mp3.js"), encoding="utf-8").read()
        b = base64.b64decode(max(re.findall(r"[A-Za-z0-9+/=]{1000,}", s), key=len))
        return ["-i", "pipe:0"], b
    f = [p for p in os.listdir(RAW) if p.replace("_", " ").startswith(name.replace("_", " "))]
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


def level(x, db, first=None):
    x = x * 10 ** ((db - loud(x[:first])) / 20)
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
    x = clean(MADE[src[5:]]() if src.startswith("made:") else read(src, a, b), o)
    if o.get("slow"):
        # (as if what made it were larger)
        x = np.stack([np.interp(np.arange(0, len(y) - 1, o["slow"]), np.arange(len(y)), y) for y in x.T], 1)
    if o.get("fall"):
        # (a camera pulls the echo up until it is as loud as the blow, and it sounds flat: s in which it falls, to what)
        k = np.arange(len(x)) / SR
        x = x * (o["fall"][1] + (1 - o["fall"][1]) * np.exp(-np.maximum(0, k - 0.06) / o["fall"][0]))[:, None]
    if o.get("low") or o.get("tail"):
        x = weight(x, o)
    if name in LOOPS:
        x, n = loop(x, o["x"])
        row = f"  {name}: {{ loop: [{PAD}, {round(PAD + n, 3)}] }},"
    else:
        k = np.ones(len(x))
        i, j = int(o["a"] * SR), int(o["r"] * SR)
        k[:i] = np.sin(np.linspace(0, np.pi / 2, i)) ** 2
        k[-j:] *= np.cos(np.linspace(0, np.pi / 2, j)) ** 2
        x = np.tile(x * k[:, None], (o.get("rep", 1), 1))
        row = f"  {name}: {{ at: {o['at']} }},"
    if not want:
        return row, 0, ""
    # (a blow is measured by its first half second, not by the length of its echo)
    x = level(x, o["db"], int(0.5 * SR) if o.get("fall") else None)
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
