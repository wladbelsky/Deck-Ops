"""The voices of the ship (stage 11.4), made on the second PC with Ming-3.0-tts-0.5B (MIT): nobody's voice is copied. A speaker is made up from
words, speaks one phrase, and that phrase of the model's own is what the rest is cloned from, so that the voice stays the same.

    <ACE>/app/python_embeded/python.exe tools/sound/voices.py try <name> ...

    … voices.py again <name>_<line> ...        … voices.py air <name> ...

Reads the cast below. `try` makes up a speaker (the best of a dozen takes), speaks the trial lines, hears them again with Whisper and makes a wrong one
anew; `again` makes a line anew; `air` only lays the channel over them anew: the radio, or the ship's loudspeakers;
`record` speaks all that is in spoken.py with the voices that were chosen, and `pack` makes the game's files of it. It writes
<ACE>/deck_ops/voices/<name>.wav (as it is heard), clean/<name>_<n>.wav and <name>.json (what was heard).
<ACE> is D:/projects/ace_step (or ACE_STEP). The model wants transformers 4.46.3, which lies in pylib_ming_tf."""
import json, os, re, subprocess, sys, time

HERE = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))).replace("\\", "/")
ACE = os.environ.get("ACE_STEP", "D:/projects/ace_step").replace("\\", "/")
OUT = ACE + "/deck_ops/voices/"
ARG = sys.argv[1:]
sys.argv = sys.argv[:1]
for i, p in enumerate((ACE + "/pylib_ming_tf", ACE + "/ming", ACE)):
    sys.path.insert(i, p)
sys.path.append(ACE + "/pylib_ming")
sys.path.append(HERE + "/tools/sound")
os.environ["HF_HUB_OFFLINE"] = "1"
import numpy as np, soundfile as sf, torch
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt

SR = 44100
FF = ACE + "/pytools/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v9.0.2.exe"


def person(sex, age, pitch, pace, sound, mood, tune, self, accent="标准美式英语"):
    """a speaker in the words Ming was taught with: a list of traits in Chinese. Told in English sentences it gave a girl for an old man half of the time;
    told like this it is who it should be nearly every time"""
    traits = {"性别": sex, "音高": pitch, "语速": pace, "音量": "声音清晰有力", "年龄": age, "清晰度": "吐字清晰", "口音": accent}
    traits |= {"音色质感": sound, "情绪": mood, "语调": tune, "性格": self}
    return ".\\n\\n".join(f"{k}: {v}" for k, v in traits.items()) + "."


# what CLAP is asked about a take: is it more like the first than like the second
OLD = ("an old man with a deep gravelly voice talking", "a young man talking")
GROWN = ("a middle-aged man talking firmly", "a teenage boy talking")
YOUNG = ("a young man talking casually", "an old man talking")
WOMAN = ("a confident woman talking", "a little girl talking")
VETERAN = ("a tired older man with a rough voice talking", "a cheerful young man talking")
ALARM = ("a man shouting in panic", "a man talking calmly")
# role: what is heard of it (`radio` or `horn`: the loudspeakers), how bad its radio is (`air`: see radio()), its trial lines, `ref`: what the speaker is
# made up with (nothing shouted: a voice made up with an alarm is high), and who might be it: who it is, the pitch the voice may have (Hz), what it should
# be like, and how much larger a man than the model made him (1.1: his voice a tenth lower and slower). One who is chosen and was made before is only named
CAST = {
    "boss": dict(
        how="horn",
        ref="Good work, everybody. Get ready for the next launch, and keep the landing area clear.",
        lines=[
            "Stand clear of the landing area! Aircraft on final.",
            "Catapult two, launch when ready.",
            "Fire on the flight deck! Move all aircraft away from the fire.",
            "Good work, everybody. Get ready for the next launch.",
        ],
        who={
            "d": (person("男性", "老年，约七十岁", "男性低音，胸腔共鸣深厚", "语速偏慢，字字有分量", "苍老、低哑，像饱经风霜的老船长", "镇定而威严", "起伏自然，重音明显", "固执、威严、外冷内热的老船长"), (62, 112), OLD, 1.08),
        },
    ),
    "paddles": dict(
        how="radio",
        lines=[
            "Three zero seven, you're on glide path. Looking good.",
            "Bolter, bolter, bolter!",
            "Wave off, wave off! The landing area is blocked!",
            "Three zero seven, nice landing.",
        ],
        who={
            "a": "An American man in his thirties, a pilot who talks other pilots down onto a ship. Relaxed, warm, quick to raise his voice when it matters.",
        },
    ),
    "marshal": dict(
        how="radio",
        air=dict(hiss=2.6, crackle=3),
        lines=[
            "Three zero two, you are next to land.",
            "All aircraft, landings are on hold. Keep your position.",
            "Three zero two has emergency fuel. One attempt only. Clear the landing area.",
            "Four zero six is low on fuel and is diverting to shore.",
        ],
        who={
            "a": "An American woman in her forties, an air traffic controller. Low, calm, precise and reassuring, with a slight smile.",
        },
    ),
    "bridge": dict(
        how="horn",
        ref="This is the bridge. The ship is turning into the wind. Flight operations begin in two minutes.",
        lines=[
            "This is the bridge. The ship is turning into the wind.",
            "Man overboard! Man overboard! Stop all launches and landings.",
            "The man is safe on board. Resume flight operations.",
            "We are running out of sea room. Turning away from the wind.",
        ],
        who={
            "d": (person("男性", "老年，约六十五岁", "男中低音", "语速平稳，不慌不忙", "略带沙哑、成熟、清晰", "平静、克制", "文雅、自然起伏", "儒雅、冷静、彬彬有礼的老舰长", "标准英式英语"), (70, 130), OLD, 1.0),
        },
    ),
    "combat": dict(
        how="radio",
        # made up afraid (the user: "he speaks so calmly of missiles that fly at us"), which a voice then keeps in every line. Shouted words made a woman of
        # him, and a calm voice pushed up and sped up, then cloned, spoke like a robot: what is told here is alarming and has no exclamation mark
        ref="Combat to flight deck. We have missiles inbound, starboard side. I say again, missiles inbound. Brace for impact.",
        lines=[
            "Missiles inbound, starboard side! Brace for impact!",
            "Urgent mission. Launch an interceptor in the next four minutes.",
            "Target destroyed. The strike group is on its way home.",
            "We lost two zero four. The pilot ejected. Get the rescue helicopter ready.",
        ],
        who={
            "o": (person("男性", "中年，五十岁左右", "男中低音", "语速较快", "粗粝、沙哑", "惊慌、愤怒、焦急", "高声警告，起伏强烈", "火爆、吃惊的老军官"), (130, 190), ALARM, 1.0),
        },
    ),
    "deck": dict(
        how="radio",
        air=dict(hiss=2.6, crackle=4, deck=0.24, fade=0.4),
        lines=[
            "One zero eight has an engine fault on catapult one. Tow it clear.",
            "Elevator two is out of order.",
            "Four zero two is fueled, armed and ready.",
            "One zero five is on deck, elevator three.",
        ],
        who={
            "a": "An American man in his forties, a chief petty officer who moves aircraft around a deck. Husky, down to earth, busy, with a trace of the South.",
        },
    ),
    "pilot": dict(
        how="radio",
        ref="Two zero seven, I have the ship in sight. Coming in now, see you on deck.",
        lines=[
            "Two zero seven, airborne.",
            "Two zero seven, on final, coming in.",
            "Two zero seven, I'm low on fuel here.",
            "Two zero seven, I've got a hung weapon.",
        ],
        # a: young and cocky, b: the woman, c: the veteran (the user likes who they are; three voices of each to choose from)
        who={
            "a4": (person("男性", "成年，三十岁左右", "男中音", "语速适中，从容不迫", "清澈、饱满、有明星气质", "得意、胸有成竹", "抑扬顿挫，句尾带笑", "魅力十足、自负、爱出风头的王牌飞行员"), (100, 150), YOUNG, 1.0),
            "b3": (person("女性", "成年，三十岁左右", "女中音", "语速明快", "温暖、明亮、有个性", "活泼、自信", "语调生动，富有表现力", "机智、幽默、胆大的女战斗机飞行员"), (170, 245), WOMAN, 1.0),
            "c3": (person("男性", "中老年，五十多岁", "男中低音", "语速适中，简短干脆", "干涩、嘶哑、硬朗", "疲惫但坚定", "干脆，不带修饰", "冷硬、干练、毒舌的老飞行员"), (75, 135), VETERAN, 1.0),
        },
    ),
}


# who was chosen, by ear (the user, 2027-01-02): the voice's name in the game → the speaker it is cloned from. Their references cannot be made again and are
# kept in <ACE>/deck_ops/voices/clean
CHOSEN = {
    "boss": "boss_d",
    "paddles": "paddles_a",
    "marshal": "marshal_a",
    "bridge": "bridge_d",
    "combat": "combat_o3",
    "deck": "deck_a",
    "young": "pilot_a4",
    "woman": "pilot_b3",
    "veteran": "pilot_c3",
}


def band(y, a, b, n=4):
    return sosfilt(butter(n, [a, b], "band", fs=SR, output="sos"), y)


def even(y, k):
    """the quiet of a phrase brought up to its loud"""
    e = np.sqrt(np.convolve(y**2, np.ones(1323) / 1323, "same")) + 0.02
    return y * (e / e.max()) ** -k


def roar(n, R):
    """a piece of what is heard on the flight deck: the game's own engines, one at full power and one that idles"""
    o = np.zeros(n)
    for f, k in (("power", 1.0), ("idle", 0.8)):
        x, sr = sf.read(f"{HERE}/assets/audio/{f}.mp3")
        x = (x.mean(1) if x.ndim > 1 else x)[sr // 2 : -sr // 2]
        x = resample_poly(x, SR, sr) if sr != SR else x
        x = np.roll(np.tile(x, n // len(x) + 1), int(R.integers(len(x))))[:n]
        o += k * x / np.sqrt((x**2).mean())
    return o / np.sqrt((o**2).mean())


def radio(y, R, hiss=1, crackle=1, deck=0, fade=0):
    """over the air: a narrow band, a little hiss, a crackle; soft at both ends. `hiss` and `crackle`: how many times as much as usual; `deck`: how loud
    the engines are in the speaker's microphone (1: as the voice); `fade`: how deep the voice sinks now and then"""
    y = np.concatenate([np.zeros(int(0.08 * SR)), y / (np.abs(y).max() + 1e-9), np.zeros(int(0.12 * SR))])
    if deck:
        y = y + deck * np.sqrt((y**2).mean()) * band(roar(len(y), R), 250, 5000, 2) * 1.6
    x = even(band(y, 320, 3300), 0.35)
    x = np.tanh(2.2 * x / np.percentile(np.abs(x), 99.5)) * 0.8
    n = len(x)
    if fade:
        m = max(4, int(n / SR * 2.5))
        x *= 1 - fade * np.interp(np.arange(n), np.linspace(0, n, m), R.uniform(0, 1, m) ** 3)
    x += band(R.normal(0, 1, n), 400, 3400) * 0.012 * hiss * np.interp(np.arange(n), np.linspace(0, n, 9), R.uniform(0.6, 1.5, 9))
    c = np.zeros(n)
    at = R.integers(0, n, 14 * crackle)
    c[at] = R.uniform(-1, 1, 14 * crackle)
    x += band(c, 500, 3400) * 0.5
    return ends(x, 0.04, 0.09)


def horn(y, R):
    """over the ship's loudspeakers: hard and hollow, thrown back by the deck and the island"""
    y = np.concatenate([y / (np.abs(y).max() + 1e-9), np.zeros(int(0.9 * SR))])
    x = even(band(y, 380, 4600, 3), 0.3)
    f = butter(2, [900, 2300], "band", fs=SR, output="sos")
    x = np.tanh(2.6 * (x + 0.9 * sosfilt(f, x)) / np.percentile(np.abs(x), 99.5)) * 0.75
    o = x.copy()
    for ms, k in ((61, 0.34), (113, 0.26), (187, 0.17), (290, 0.1)):
        d = int(ms * SR / 1000)
        o[d:] += k * band(x, 400, 2600, 2)[:-d]
    m = int(0.8 * SR)
    r = R.normal(0, 1, m) * np.exp(-np.arange(m) / SR * 7)
    o += 0.11 * band(fftconvolve(x, r / np.sqrt((r**2).sum()))[: len(x)], 300, 2400, 2)
    return ends(o, 0.01, 0.35)


def pitch(y):
    """→ the voice's middle pitch, Hz, and how far it moves, semitones (little: monotonous)"""
    x, sr, F = y[::4], SR // 4, []
    for i in range(0, len(x) - 1024, 400):
        w = x[i : i + 1024] - x[i : i + 1024].mean()
        if np.sqrt((w**2).mean()) < 0.25 * np.sqrt((x**2).mean()):
            continue
        a = np.correlate(w, w, "full")[1023:]
        lo, hi = sr // 420, sr // 65
        k = lo + int(np.argmax(a[lo:hi]))
        if a[k] > 0.45 * a[0]:
            F.append(sr / k)
    if len(F) < 8:
        return 0.0, 0.0
    return float(np.median(F)), float(12 * np.log2(np.percentile(F, 90) / np.percentile(F, 10)))


def ends(x, a, b):
    i, j = int(a * SR), int(b * SR)
    x[:i] *= np.linspace(0, 1, i)
    x[-j:] *= np.linspace(1, 0, j) ** 2
    return x / np.abs(x).max() * 0.85


def cut(y):
    """without the silence at both ends"""
    e = np.sqrt(np.convolve(y**2, np.ones(882) / 882, "same"))
    k = np.where(e > 0.03 * e.max())[0]
    return y[max(0, k[0] - 1300) : k[-1] + 2600]


NUM = "zero one two three four five six seven eight nine ten".split()


def words(t):
    # (Whisper writes "niner" as "9er" or "9 or")
    t = re.sub(r"9[ -]?(er|or)\b", "9", t.lower())
    t = re.sub(r"\d", lambda m: " " + NUM[int(m[0])] + " ", t.lower().replace("-", " "))
    return re.sub(r"[^a-z ]", "", t.replace("'", "").replace("niner", "nine")).split()


def wrong(ref, hyp):
    a, b = words(ref), words(hyp)
    d = list(range(len(b) + 1))
    for i in range(1, len(a) + 1):
        p, d[0] = d[0], i
        for j in range(1, len(b) + 1):
            p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] != b[j - 1]))
    return d[len(b)] / max(1, len(a))


class Studio:
    def __init__(self):
        from ming_tts import MingTTS
        from transformers import WhisperForConditionalGeneration, WhisperProcessor

        self.ear = WhisperForConditionalGeneration.from_pretrained(ACE + "/hf/whisper", torch_dtype=torch.float16).cuda().eval()
        self.wp = WhisperProcessor.from_pretrained(ACE + "/hf/whisper")
        self.m = MingTTS(ACE + "/hf/ming-3.0-tts-0.5b", text_normalization=False)

    def hear(self, y):
        x = resample_poly(y, 160, 441).astype(np.float32)[: 16000 * 30]
        f = self.wp(x, sampling_rate=16000, return_tensors="pt").input_features.cuda().half()
        return self.wp.batch_decode(self.ear.generate(f), skip_special_tokens=True)[0].strip()

    def say(self, text, seed, tries=4, **how):
        """the best of some takes: the right words, not run on past them → (wrong, sound, heard)"""
        best = None
        for k in range(tries):
            torch.manual_seed(seed + 1000 * k)
            w = self.m.synthesize(text=text, language_id="English", temperature=0.8, **how)
            y = w.detach().float().cpu().numpy().reshape(-1)
            y = cut(y) if np.abs(y).max() > 0.01 else y
            long = len(y) > SR * (1.0 + 0.085 * len(text))
            heard = self.hear(y)
            e = wrong(text, heard) + (0.5 if long else 0)
            if best is None or e < best[0]:
                best = (e, y, heard)
            if e < 0.01:
                break
        return best


class Judge:
    """who a take sounds like: CLAP on two descriptions, and the speaker's print that Ming itself goes by (both on the processor)"""

    def __init__(self):
        from transformers import ClapModel, ClapProcessor
        from spkemb_extractor import SpkembExtractor

        self.m = ClapModel.from_pretrained(ACE + "/hf/clap_fixed").eval()
        self.p = ClapProcessor.from_pretrained(ACE + "/hf/clap_fixed")
        self.x = SpkembExtractor(ACE + "/hf/ming-3.0-tts-0.5b/campplus.onnx")

    def like(self, y, two):
        """above 0: more like the first of the two"""
        unit = lambda v: torch.nn.functional.normalize(v, dim=-1)
        with torch.no_grad():
            t = unit(self.m.get_text_features(**self.p(text=list(two), return_tensors="pt", padding=True)))
            z = resample_poly(y / np.sqrt((y**2).mean()) * 0.1, 160, 147).astype(np.float32)
            a = unit(self.m.get_audio_features(**self.p(audios=z, sampling_rate=48000, return_tensors="pt")))
        k = (t @ a.T)[:, 0]
        return float(k[0] - k[1]) * 10

    def print(self, y):
        v = self.x(torch.tensor(resample_poly(y, 160, 441).astype(np.float32))[None])[0].numpy()
        return v / np.linalg.norm(v)


def cast(S, J, who, text, seed, others, tries=12):
    """a speaker made up from words: of some takes the one that is who it should be, says the words, is lively and unhurried, and is not like `others`"""
    desc, (a, b), two, big = who
    sex = ("a woman speaking", "a man speaking") if two is WOMAN else ("a man speaking", "a woman speaking")
    best = None
    for k in range(tries):
        e, y, heard = S.say(text, seed + 37 * k, 1, task="VOICE_DESIGN", controls={"style": desc}, use_zero_spk_emb=True)
        y = resample_poly(y, round(big * 100), 100) if big != 1 else y
        f, m = pitch(y)
        pace = len(text.split()) / (len(y) / SR)
        v, age = J.print(y), J.like(y, two)
        near = max([float(v @ o) for o in others] or [0])
        bad = 4 * e + max(0, a - f, f - b) / 12 + max(0, 4 - m) * 0.3 + max(0, m - 14) * 0.2 + max(0, pace - 3.7) + max(0, 1.9 - pace)
        bad += 3 * max(0, near - 0.5) - 0.5 * min(age, 2) + 2 * max(0, 0.5 - J.like(y, sex))
        print(f"  take {k}: bad {bad:.2f} wrong {e:.2f} {f:.0f} Hz {m:.1f} pace {pace:.1f} like {age:.2f} near {near:.2f}", flush=True)
        if best is None or bad < best[0]:
            best = (bad, e, y, heard, v, [k, round(f), round(m, 1), round(pace, 1), round(age, 2), round(near, 2)])
    return best[1:]


def source(name):
    """what a voice is cloned from: the sound and its words"""
    C, f = CAST[name.split("_")[0]], f"{OUT}clean/{name}_ref.wav"
    if not os.path.exists(f):
        return f"{OUT}clean/{name}_0.wav", C["lines"][0]
    # a take may have left some of the words out: then those that are in it stand beside it
    t = f[:-4] + ".txt"
    return f, open(t, encoding="utf8").read() if os.path.exists(t) else C["ref"]


def lay(name, parts, R):
    """the lines one after another as they are heard → each by itself"""
    C = CAST[name.split("_")[0]]
    how, air = C["how"], C.get("air", {})
    put = horn if how == "horn" else lambda y, R: radio(y, R, **air)
    gap = np.zeros(int((0.45 if how == "radio" else 0.1) * SR))
    out = [put(y.astype(np.float64), R) for y in parts]
    sf.write(f"{OUT}{name}.wav", np.concatenate([z for x in out for z in (x, gap)][:-1]).astype(np.float32), SR)
    return out


def air(which):
    """the channel anew over lines that there are"""
    for name in which:
        n = len(CAST[name.split("_")[0]]["lines"])
        lay(name, [sf.read(f"{OUT}clean/{name}_{i}.wav")[0] for i in range(n)], np.random.default_rng(5))
        print("AIR", name, flush=True)


def again(which):
    """some of the lines anew, by their names (pilot_c_2), with a voice's other lines left as they are"""
    S = Studio()
    for w in which:
        name, i = w.rsplit("_", 1)
        C, i = CAST[name.split("_")[0]], int(i)
        ref, first = source(name)
        f0 = pitch(sf.read(ref)[0])[0]
        best = None
        for k in range(8):
            e, y, heard = S.say(C["lines"][i], 9000 + 61 * k, 1, task="TTS", prompt_wav_path=ref, prompt_text=first, use_spk_emb=True)
            bad = 4 * e + abs(pitch(y)[0] - f0) / 40
            if best is None or bad < best[0]:
                best = (bad, y, heard, k)
            if bad < 0.4:
                break
        sf.write(f"{OUT}clean/{w}.wav", best[1], SR)
        lay(name, [sf.read(f"{OUT}clean/{name}_{n}.wav")[0] for n in range(len(C["lines"]))], np.random.default_rng(5))
        print("\nAGAIN", w, round(best[0], 2), round(pitch(best[1])[0]), best[2], flush=True)


def trial(want):
    os.makedirs(OUT + "clean", exist_ok=True)
    t0 = time.time()
    S, J = Studio(), Judge()
    print("READY", round(time.time() - t0), flush=True)
    for r, (role, C) in enumerate(CAST.items()):
        F = [f"{OUT}clean/{role}_{k}_ref.wav" for k in C["who"] if f"{role}_{k}" not in want]
        others = [J.print(sf.read(f)[0]) for f in F if os.path.exists(f) and any(w.startswith(role) for w in want)]
        for q, (k, who) in enumerate(C["who"].items()):
            name = f"{role}_{k}"
            if name not in want:
                continue
            R = np.random.default_rng([r, q])
            e, y, heard, v, how = cast(S, J, who, C["ref"], 20000 + 1000 * r + 400 * q, others)
            others.append(v)
            sf.write(f"{OUT}clean/{name}_ref.wav", y, SR)
            ref, first = source(name)
            rows, parts = [], []
            for i, text in enumerate(C["lines"]):
                e, y, heard = S.say(text, 100 * r + 10 * q + i, task="TTS", prompt_wav_path=ref, prompt_text=first, use_spk_emb=True)
                sf.write(f"{OUT}clean/{name}_{i}.wav", y, SR)
                rows.append([round(e, 2), text, heard])
                parts.append(y)
            far = [S.hear(x) for x in lay(name, parts, R)]
            for w, x in zip(rows, far):
                w.append(x)
            json.dump(dict(how=how, hz=[round(pitch(z)[0]) for z in parts], same=[round(float(v @ J.print(z)), 2) for z in parts], lines=rows), open(f"{OUT}{name}.json", "w"), indent=1)
            print("OK", name, how, [round(pitch(z)[0]) for z in parts], [w[0] for w in rows], "on air", [round(wrong(w[1], x), 2) for w, x in zip(rows, far)], round(time.time() - t0), flush=True)
    print("DONE", flush=True)


# s a digit takes, more or less
LONG = (0.43, 0.32, 0.31, 0.34, 0.34, 0.38, 0.42, 0.46, 0.28, 0.46)


def three(y, n):
    """a number `n` (its three digits) told one by one → where each of them stands in it, or None. The pauses alone do not say it: "six", "seven" and "eight" have
    one inside. So of all the quiet places the two are taken that leave each digit about as long as it should be"""
    e = np.sqrt(np.convolve(y**2, np.ones(882) / 882, "same"))[::220]
    e, step = e / e.max(), 220
    on = np.where(e > 0.045)[0]
    lo, hi = on[0], on[-1] + 1
    low = [i for i in range(lo + 8, hi - 8) if e[i] < 0.16 and e[i] <= e[max(0, i - 6) : i + 7].min()]
    best = None
    for i in low:
        for j in low:
            if j < i + 20:
                continue
            p = []
            for u, v in ((lo, i), (i, j), (j, hi)):
                k = on[(on >= u) & (on < v)]
                p.append((k[0], k[-1] + 1) if len(k) else (u, u + 1))
            # (told with pauses a digit is slower: only how long they are beside each other counts)
            r = np.log([(v - u) * step / SR / LONG[d] for (u, v), d in zip(p, n)])
            bad = np.abs(r - r.mean()).sum() + 4 * (e[i] + e[j]) - 1.5 * min(0.15, (p[1][0] - p[0][1]) * step / SR) - 1.5 * min(0.15, (p[2][0] - p[1][1]) * step / SR)
            if best is None or bad < best[0]:
                best = (bad, p, (i, j))
    if best is None or best[0] > 1.1:
        return None
    _, p, (i, j) = best
    return [(max(m, u * step - 500), min(q, v * step + 900)) for (u, v), m, q in zip(p, (0, i * step, j * step), (i * step, j * step, len(y)))]


def loud(y):
    """as loud as every other piece: by the louder half of it, so that pauses do not count"""
    e = np.sqrt(np.convolve(y**2, np.ones(882) / 882, "same"))
    return y * 0.12 / np.sqrt((y[e > np.median(e)] ** 2).mean())


def digits(who):
    """→ {(digit, place 0…2): its sound}, out of the ten numbers that were recorded"""
    from spoken import NUMBERS

    out = {}
    for n in NUMBERS:
        y = loud(sf.read(f"{OUT}lines/{who}/n{''.join(map(str, n))}.wav")[0])
        for place, (d, (a, b)) in enumerate(zip(n, three(y, n))):
            z = y[a:b].copy()
            z[:220] *= np.linspace(0, 1, 220)
            z[-660:] *= np.linspace(1, 0, 660)
            out[d, place] = z
    return out


def told(who, name, n=None, D=None):
    """a line as the game puts it together: the aircraft's number out of digits, if there is one, and what happened to it (clean: no channel yet)"""
    y = loud(sf.read(f"{OUT}lines/{who}/{name}.wav")[0])
    if n is None:
        return y
    D, c, gap = D or digits(who), [int(x) for x in str(n)], lambda t: np.zeros(int(t * SR))
    parts = [D[d, 0 if i == 0 else 2 if i == len(c) - 1 else 1] for i, d in enumerate(c)]
    return np.concatenate([x for p in parts for x in (p, gap(0.03))] + [gap(0.08), y])


def record(which):
    """all the lines and digits of a voice, whatever is not there yet: <ACE>/deck_ops/voices/lines/<who>/<name>.wav, and what was heard of them in said.json.
    A few takes of each: the right words, still the same speaker, nothing tinny; for who is made up afraid, the more alarmed"""
    from spoken import jobs

    S, J, t0 = Studio(), Judge(), time.time()
    clean = ("a clean recording of a person", "metallic robotic vocoder voice")
    for who in which:
        D = f"{OUT}lines/{who}/"
        os.makedirs(D, exist_ok=True)
        said = json.load(open(D + "said.json")) if os.path.exists(D + "said.json") else {}
        ref, first = source(CHOSEN[who])
        y = sf.read(ref)[0]
        me, f0 = J.print(y), pitch(y)[0]
        for i, (name, text) in enumerate(jobs(who)):
            if name in said and said[name][4] == text and os.path.exists(D + name + ".wav"):
                continue
            best, count = None, name[0] == "n" and name[1:].isdigit()
            for k in range(14 if count else 6):
                # (digits that were run together: with longer pauses)
                told = text.replace(",", ("", "...", ".")[k // 2 % 3] or ",") if count else text
                e, y, heard = S.say(told, 50000 + 100 * i + k, 1, task="TTS", prompt_wav_path=ref, prompt_text=first, use_spk_emb=True)
                same, f = float(me @ J.print(y)), pitch(y)[0] or f0
                bad = 4 * e + 2 * max(0, 0.75 - same) + max(0, abs(12 * np.log2(f / f0)) - 5) * 0.1 - 0.15 * min(J.like(y, clean), 0)
                if count and not three(y, [int(c) for c in name[1:]]):
                    bad += 3
                if who == "combat":
                    bad -= 0.2 * min(J.like(y, ALARM), 1)
                if best is None or bad < best[0]:
                    best = (bad, e, y, heard, same, f)
                if k >= 1 and best[1] < 0.01 and best[0] < 0.6:
                    break
            sf.write(D + name + ".wav", best[2], SR)
            said[name] = [round(best[0], 2), round(best[1], 2), round(best[4], 2), round(best[5]), text, best[3]]
            json.dump(said, open(D + "said.json", "w"), indent=0)
            print("LINE", who, name, *said[name], round(time.time() - t0), flush=True)
        print("OK", who, len(said), flush=True)


# Hz of the game's files: nothing in them is higher than 4.6 kHz
RATE = 16000


def level(x, to):
    e = np.sqrt(np.convolve(x**2, np.ones(882) / 882, "same"))
    return x * to / np.sqrt((x[e > np.median(e)] ** 2).mean())


def tight(x):
    """a digit from where it is really heard to where it dies away: with the silence around it a number is told "with a long pause" (the user)"""
    e = np.sqrt(np.convolve(x**2, np.ones(441) / 441, "same"))
    k = np.where(e > 0.11 * e.max())[0]
    return x[max(0, k[0] - int(0.018 * SR)) : k[-1] + int(0.022 * SR)]


def bed(R, hiss=1, crackle=1, deck=0, fade=0, sec=6.0):
    """what is heard of a radio under a whole message, as a loop: its hiss and crackle, and the deck around the speaker. Were it in every piece, one would
    hear where a number is put together"""
    n, m = int(sec * SR), int(0.4 * SR)
    x = band(R.normal(0, 1, n + m), 400, 3400) * 0.0045 * hiss
    c = np.zeros(n + m)
    c[R.integers(0, n + m, int(6 * sec * crackle))] = R.uniform(-1, 1, int(6 * sec * crackle))
    x += band(c, 500, 3400) * 0.16
    if deck:
        x += 0.12 * deck * band(roar(n + m, R), 320, 3300)
    # its end runs into its beginning
    w = np.linspace(0, 1, m)
    x[:m] = x[:m] * np.sqrt(w) + x[n:] * np.sqrt(1 - w)
    return x[:n]


def pack():
    """all that was recorded, as the game wants it: assets/voices/<who>.mp3, one piece after another with a silence between, and js/voices.js, which says where
    each of them lies. A piece has its channel on, but not the hiss (`bed`); a digit is cut out of its number afterwards"""
    from spoken import COUNT, LINES, NUMBERS

    to, js, all = f"{HERE}/assets/voices/", [], 0
    os.makedirs(to, exist_ok=True)
    for w, who in enumerate(LINES):
        C, R = CAST[CHOSEN[who].split("_")[0]], np.random.default_rng([11, w])
        air, horned, put = C.get("air", {}), C["how"] == "horn", []
        silent = dict(hiss=0, crackle=0, fade=air.get("fade", 0))

        def on(name):
            y = sf.read(f"{OUT}lines/{who}/{name}.wav")[0].astype(np.float64)
            return y, level(horn(y, R) if horned else radio(y, R, **silent), 0.12)

        for key, ways in LINES[who].items():
            for i in range(len(ways)):
                name = f"{key.replace('#', '_')}{'' if key.endswith('#') else '-'}{i + 1}"
                x = on(name)[1]
                # (radio() leaves some silence at both ends)
                put.append((name, x if horned else x[int(0.07 * SR) : -int(0.06 * SR)]))
        if who in COUNT:
            for n in NUMBERS:
                y, x = on("n" + "".join(map(str, n)))
                for place, (d, (a, b)) in enumerate(zip(n, three(y, n))):
                    a, b = a + int(0.08 * SR), b + int(0.08 * SR)
                    put.append((f"d{d}{place}", tight(x[a:b])))
        if not horned:
            put.append(("bed", bed(R, **air)))
        at, out, t = {}, [np.zeros(int(0.1 * SR))], 0.1
        for name, x in put:
            x = x.copy()
            if name != "bed":
                n = 1300 if re.match(r"d\d\d$", name) else 662
                x[:132] *= np.linspace(0, 1, 132)
                x[-n:] *= np.linspace(1, 0, n)
            at[name] = (round(t, 3), round(len(x) / SR, 3))
            out += [x, np.zeros(int(round((t + len(x) / SR + 0.1) * SR)) - int(round(t * SR)) - len(x))]
            t += len(x) / SR + 0.1
        y = np.concatenate(out)
        y = resample_poly(y, 160, 441).astype(np.float32)
        f = f"{to}{who}.mp3"
        r = ["-loglevel", "error", "-nostdin", "-y", "-f", "f32le", "-ar", str(RATE), "-ac", "1", "-i", "-", "-map_metadata", "-1", "-c:a", "libmp3lame", "-b:a", "40k", f]
        subprocess.run([FF, *r], input=y.tobytes(), check=True)
        all += os.path.getsize(f)
        rows = ",\n".join(f"    {n if n.isidentifier() else repr(n)}: [{a:g}, {b:g}]" for n, (a, b) in at.items())
        js.append(f"  {who}: {{\n{rows},\n  }},")
        print(who, len(put), "pieces", round(t), "s", os.path.getsize(f) // 1024, "KB, peak", round(float(np.abs(y).max()), 2), flush=True)
    head = """'use strict';
/* the voices (assets/voices/), written by tools/sound/voices.py: where each piece lies in its speaker's file, [from, how long], in s. `landed_2` is the second way
   to say `landed` after a number, `fire-1` the first of one that stands alone; `d72`: the digit 7 as the last of a number (0: the first, 1: in the middle);
   `bed`: what is heard of the radio under it all, a loop */
const VOICES = {
"""
    open(f"{HERE}/js/voices.js", "w", encoding="utf8", newline="\n").write(head + "\n".join(js) + "\n};\n")
    print("in all", all // 1024, "KB")


if __name__ == "__main__":
    if ARG[:1] == ["try"]:
        trial(ARG[1:])
    elif ARG[:1] == ["again"]:
        again(ARG[1:])
    elif ARG[:1] == ["record"]:
        record(ARG[1:])
    elif ARG[:1] == ["pack"]:
        pack()
    elif ARG[:1] == ["air"]:
        air(ARG[1:])
    else:
        print(__doc__)
