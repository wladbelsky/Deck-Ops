"""The game's music, made on the second PC with ACE-Step 1.5 XL (MIT: what it makes may be used), from words alone:
no one's recording is ever given to the model.

    <ACE>/app/python_embeded/python.exe tools/sound/music.py [list.json ...]

Loads the model (some minutes), works off the lists in the order given, then whatever turns up in <ACE>/deck_ops/queue
until a file `stop` lies there. A track is <ACE>/deck_ops/gen/<name>_<seed>.flac; one that is there is not made again.
A job: { name, caption, lyrics, dur, bpm, key, time, seeds: [...], steps, x: { any field of GenerationParams } }.
<ACE> is D:/projects/ace_step (or ACE_STEP).
"""
import glob, json, os, shutil, sys, time

ACE = os.environ.get("ACE_STEP", "D:/projects/ace_step").replace("\\", "/")
APP, HOME = ACE + "/app", ACE + "/deck_ops"
MODEL = "acestep-v15-xl-sft"
lists = [os.path.abspath(f) for f in sys.argv[1:]]
os.environ["HF_HOME"], os.environ["HF_HUB_OFFLINE"] = ACE + "/hf_cache", "1"
sys.path.insert(0, APP)
os.chdir(APP)
import torch
import acestep.handler as handler
from acestep.handler import AceStepHandler
from acestep.inference import GenerationConfig, GenerationParams, generate_music

free = handler.get_effective_free_vram_gb


# With less than 0.5 GB of video memory free the last step goes to the processor by itself, where one track takes over an
# hour (2026-12-29). What the model no longer uses is let go first, and the step stays on the graphics card.
def enough():
    torch.cuda.empty_cache()
    return max(free(), 0.51)


handler.get_effective_free_vram_gb = enough

for d in ("queue", "gen/tmp"):
    os.makedirs(f"{HOME}/{d}", exist_ok=True)
t0 = time.time()
dit = AceStepHandler()
print(dit.initialize_service(project_root=APP, config_path=MODEL, device="cuda", offload_to_cpu=True, prefer_source="huggingface"))
print("READY", round(time.time() - t0), "s", flush=True)


def make(j, seed):
    out = f"{HOME}/gen/{j['name']}_{seed}.flac"
    if os.path.exists(out):
        return "THERE"
    o = dict(
        caption=j["caption"], lyrics=j.get("lyrics", "[Instrumental]"), instrumental=True, bpm=j.get("bpm"), keyscale=j.get("key", ""),
        timesignature=j.get("time", "4"), duration=j["dur"], inference_steps=j.get("steps", 50), shift=j.get("shift", 3.0), seed=seed,
        thinking=False, use_cot_caption=False, vocal_language="unknown",
    )
    r = generate_music(dit, None, GenerationParams(**{**o, **j.get("x", {})}), GenerationConfig(batch_size=1, use_random_seed=False, seeds=[seed], audio_format="flac"), save_dir=HOME + "/gen/tmp")
    if not r.success:
        return "FAILED " + str(r.error)
    shutil.move(r.audios[0]["path"], out)
    return "OK"


def work(f):
    jobs = json.load(open(f, encoding="utf-8"))
    # (one of each first, so that there is something of everything soon)
    for k in range(max(len(j["seeds"]) for j in jobs)):
        for j in jobs:
            if k < len(j["seeds"]):
                t = time.time()
                try:
                    said = make(j, j["seeds"][k])
                except Exception as e:
                    said = "FAILED " + repr(e)
                print(said, j["name"], j["seeds"][k], round(time.time() - t, 1), flush=True)
    print("LIST", os.path.basename(f), flush=True)


for f in lists:
    work(f)
while not os.path.exists(HOME + "/queue/stop"):
    for f in sorted(glob.glob(HOME + "/queue/*.json")):
        work(f)
        os.replace(f, f + ".done")
    time.sleep(1)
