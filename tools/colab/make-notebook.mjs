// Regenerates voice_batch.ipynb:  node tools/colab/make-notebook.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const code = (src) => ({ cell_type: "code", metadata: {}, execution_count: null, outputs: [], source: src.trim().split("\n").map((l, i, a) => (i < a.length - 1 ? l + "\n" : l)) });
const md = (src) => ({ cell_type: "markdown", metadata: {}, source: src.trim().split("\n").map((l, i, a) => (i < a.length - 1 ? l + "\n" : l)) });

const cells = [
  md(`# Shorts voice batch (Chatterbox) - free Colab T4
1. Runtime > Change runtime type > **T4 GPU**.
2. Run the cells in order. Upload \`colab-script.txt\` (made by \`node tools/voice.mjs <slug> --provider colab\`) and, for Turbo, a 10 s clean reference voice clip (your own voice or a voice you have the rights to).
3. Download \`colab-voice.wav\` and save it as \`episodes/<slug>/assets/colab-voice.wav\`, then re-run \`node tools/voice.mjs <slug> --provider colab\`.

Chatterbox (MIT) is archived upstream (no updates). Its package adds an inaudible PerTh watermark to audio. Direction tags: \`[pause 0.4] [short pause] [long pause] [beat]\` become silence; Turbo understands \`[laugh] [chuckle] [cough] [sigh] [gasp] [groan] [sniff] [shush] [clear throat]\`; other tags are dropped.`),
  code(`!pip -q install chatterbox-tts soundfile
import importlib.metadata as md
print("chatterbox-tts version (pin this in your notes):", md.version("chatterbox-tts"))`),
  code(`from google.colab import files
up = files.upload()  # upload colab-script.txt (and optionally ref.wav)
SCRIPT = next(k for k in up if k.endswith(".txt"))
REF = next((k for k in up if k.lower().endswith((".wav", ".mp3", ".m4a", ".flac"))), None)
print("script:", SCRIPT, "| reference:", REF)`),
  code(`import re, numpy as np, soundfile as sf, torch
ENGINE = "turbo" if REF else "original"   # Turbo needs a reference clip; the original model has a built-in voice
EXAGGERATION = 0.6   # original model only: 0.5 neutral, 0.7+ dramatic
CFG_WEIGHT = 0.4     # original model only: lower = slower, more deliberate pacing

if ENGINE == "turbo":
    from chatterbox.tts_turbo import ChatterboxTurboTTS
    model = ChatterboxTurboTTS.from_pretrained(device="cuda")
else:
    from chatterbox.tts import ChatterboxTTS
    model = ChatterboxTTS.from_pretrained(device="cuda")
SR = model.sr
print("engine:", ENGINE, "sample rate:", SR)

SUPPORTED = {"laugh", "chuckle", "cough", "sigh", "gasp", "groan", "sniff", "shush", "clear throat"}
PAUSES = {"short pause": 0.25, "beat": 0.35, "long pause": 0.8}
text = " ".join(l.strip() for l in open(SCRIPT, encoding="utf8").read().splitlines() if l.strip() and not l.strip().startswith("#"))

tokens, pos = [], 0
for m in re.finditer(r"\\[([^\\]]+)\\]", text):
    if m.start() > pos: tokens.append(("text", text[pos:m.start()]))
    tag = m.group(1).strip().lower()
    mp = re.match(r"pause\\s+([0-9.]+)", tag)
    if mp: tokens.append(("pause", float(mp.group(1))))
    elif tag in PAUSES: tokens.append(("pause", PAUSES[tag]))
    elif tag in SUPPORTED and ENGINE == "turbo": tokens.append(("inline", "[" + tag + "]"))
    pos = m.end()
if pos < len(text): tokens.append(("text", text[pos:]))

# merge inline paralinguistic tags into the neighbouring text so they are spoken in context
merged = []
for kind, val in tokens:
    if kind == "inline" and merged and merged[-1][0] == "text": merged[-1] = ("text", merged[-1][1].rstrip() + " " + val)
    elif kind == "inline": merged.append(("text", val))
    else: merged.append((kind, val))

def gen(t):
    if ENGINE == "turbo": wav = model.generate(t, audio_prompt_path=REF)
    else: wav = model.generate(t, audio_prompt_path=REF, exaggeration=EXAGGERATION, cfg_weight=CFG_WEIGHT)
    return wav.squeeze().cpu().numpy().astype("float32")

parts = []
for kind, val in merged:
    if kind == "pause":
        parts.append(np.zeros(int(SR * val), dtype="float32"))
    else:
        for s in re.split(r"(?<=[.!?])\\s+", val.strip()):
            if s.strip():
                parts.append(gen(s.strip()))
                parts.append(np.zeros(int(SR * 0.25), dtype="float32"))
out = np.concatenate(parts)
sf.write("colab-voice.wav", out, SR)
print("seconds:", round(len(out) / SR, 1))`),
  code(`from IPython.display import Audio
Audio("colab-voice.wav")`),
  code(`files.download("colab-voice.wav")`),
];

const nb = { nbformat: 4, nbformat_minor: 5, metadata: { accelerator: "GPU", colab: { provenance: [], gpuType: "T4" }, kernelspec: { name: "python3", display_name: "Python 3" }, language_info: { name: "python" } }, cells };
fs.writeFileSync(path.join(here, "voice_batch.ipynb"), JSON.stringify(nb, null, 1));
console.log("wrote voice_batch.ipynb");
