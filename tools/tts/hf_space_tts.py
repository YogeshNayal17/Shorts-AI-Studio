"""Free expressive narration through a public Hugging Face Space (Qwen3-TTS, ZeroGPU). Used by tools/voice.mjs --provider qwen3.

  python tools/tts/hf_space_tts.py --text-file voice-script.txt --out voice.wav [--speaker Ryan] [--instruct "calm urgent narrator"]

Free quota: ~5 GPU-minutes/day when logged in (set HF_TOKEN in .env.local), ~2 minutes anonymous. A 55 s voiceover uses roughly 1-3 GPU-minutes.
Direction tags in the text: [pause 0.4] [short pause] [long pause] [beat] -> silence;
  [whispering] [excited] [serious] [slow] [fast] -> appended to the style instruction for the NEXT chunk; other [tags] dropped.
Exits with code 3 when the quota is exhausted (voice.mjs then suggests --provider kokoro).
"""
import argparse, os, re, shutil, sys, tempfile, time
import numpy as np
import soundfile as sf
from gradio_client import Client

ap = argparse.ArgumentParser()
ap.add_argument("--text-file", required=True)
ap.add_argument("--out", required=True)
ap.add_argument("--space", default="Qwen/Qwen3-TTS")
ap.add_argument("--speaker", default="Ryan")
ap.add_argument("--instruct", default="Calm, clear documentary narrator, measured pace")
ap.add_argument("--model-size", default="1.7B")
ap.add_argument("--max-chars", type=int, default=260)
args = ap.parse_args()

text = " ".join(l.strip() for l in open(args.text_file, encoding="utf8").read().splitlines() if l.strip() and not l.strip().startswith("#"))
PAUSES = {"short pause": 0.25, "beat": 0.35, "long pause": 0.8}
MOODS = {"whispering": "whispering softly", "excited": "excited and energetic", "serious": "serious and grave", "slow": "slower than usual", "fast": "slightly faster than usual"}

tokens, pos = [], 0
for m in re.finditer(r"\[([^\]]+)\]", text):
    if m.start() > pos:
        tokens.append(("text", text[pos:m.start()]))
    tag = m.group(1).strip().lower()
    mp = re.match(r"pause\s+([0-9.]+)", tag)
    if mp:
        tokens.append(("pause", float(mp.group(1))))
    elif tag in PAUSES:
        tokens.append(("pause", PAUSES[tag]))
    elif tag in MOODS:
        tokens.append(("mood", MOODS[tag]))
    pos = m.end()
if pos < len(text):
    tokens.append(("text", text[pos:]))

token = os.environ.get("HF_TOKEN") or None
client = Client(args.space, hf_token=token) if token else Client(args.space)

def synth(chunk, instruct):
    for attempt in range(3):
        try:
            wav, status = client.predict(text=chunk, language="English", speaker=args.speaker, instruct=instruct, model_size=args.model_size, api_name="/generate_custom_voice")
            return wav
        except Exception as e:  # quota / queue errors
            msg = str(e)
            if "quota" in msg.lower() or "gpu" in msg.lower() and "exceeded" in msg.lower():
                print("HF ZeroGPU quota exhausted: " + msg[:240], file=sys.stderr)
                sys.exit(3)
            print(f"retry {attempt + 1}: {msg[:160]}", file=sys.stderr)
            time.sleep(4 * (attempt + 1))
    sys.exit(4)

chunks, sr, mood = [], None, ""
for kind, val in tokens:
    if kind == "pause":
        chunks.append(("sil", val))
    elif kind == "mood":
        mood = val
    else:
        buf = ""
        for s in re.split(r"(?<=[.!?])\s+", val.strip()):
            if not s:
                continue
            if buf and len(buf) + len(s) > args.max_chars:
                chunks.append(("tts", buf, mood)); buf = ""; mood = ""
            buf = (buf + " " + s).strip()
        if buf:
            chunks.append(("tts", buf, mood)); mood = ""

parts = []
for c in chunks:
    if c[0] == "sil":
        parts.append(np.zeros(int((sr or 24000) * c[1]), dtype=np.float32))
        continue
    instruct = args.instruct + (". For this line: " + c[2] if c[2] else "")
    wav = synth(c[1], instruct)
    data, rate = sf.read(wav, dtype="float32")
    if data.ndim > 1:
        data = data.mean(axis=1)
    sr = sr or rate
    parts.append(data)
    parts.append(np.zeros(int(sr * 0.22), dtype=np.float32))

out = np.concatenate(parts) if parts else np.zeros(24000, dtype=np.float32)
sf.write(args.out, out, sr or 24000)
print(f"qwen3 ok: {len(out) / (sr or 24000):.2f}s speaker={args.speaker}", file=sys.stderr)
