"""Local Kokoro-82M narration (Apache-2.0, CPU). Used by tools/voice.mjs --provider kokoro.

  python tools/tts/kokoro_tts.py --text-file voice-script.txt --out voice.wav [--voice am_michael] [--speed 1.0]

Direction tags understood in the text (everything else in [brackets] is dropped):
  [pause 0.4]  [short pause]  [long pause]  [beat]   -> silence
  [slow] [fast]                                         -> speed of the NEXT sentence x0.9 / x1.1
Needs models/kokoro-v1.0.onnx and models/voices-v1.0.bin (see README, "Voice").
"""
import argparse, os, re, sys
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

here = os.path.dirname(os.path.abspath(__file__))
studio = os.path.abspath(os.path.join(here, "..", ".."))

ap = argparse.ArgumentParser()
ap.add_argument("--text-file", required=True)
ap.add_argument("--out", required=True)
ap.add_argument("--voice", default="am_michael")
ap.add_argument("--speed", type=float, default=1.0)
ap.add_argument("--lang", default="en-us")
args = ap.parse_args()

text = open(args.text_file, encoding="utf8").read()
lines = [l.strip() for l in text.splitlines() if l.strip() and not l.strip().startswith("#")]
text = " ".join(lines)

kokoro = Kokoro(os.path.join(studio, "models", "kokoro-v1.0.onnx"), os.path.join(studio, "models", "voices-v1.0.bin"))
SR = 24000
PAUSES = {"short pause": 0.25, "beat": 0.35, "long pause": 0.8}

# tokenise into (kind, value): text / pause / speedmod
tokens = []
pos = 0
for m in re.finditer(r"\[([^\]]+)\]", text):
    if m.start() > pos:
        tokens.append(("text", text[pos:m.start()]))
    tag = m.group(1).strip().lower()
    mp = re.match(r"pause\s+([0-9.]+)", tag)
    if mp:
        tokens.append(("pause", float(mp.group(1))))
    elif tag in PAUSES:
        tokens.append(("pause", PAUSES[tag]))
    elif tag == "slow":
        tokens.append(("speed", 0.9))
    elif tag == "fast":
        tokens.append(("speed", 1.1))
    pos = m.end()
if pos < len(text):
    tokens.append(("text", text[pos:]))

# Pronunciation lexicon (word -> IPA). Names that espeak mangles (Yudhishthira, Mahabharata...) are
# swapped in at phoneme level; everything else keeps the normal espeak phonemes.
import json
lex_path = os.path.join(here, "pronunciations.json")
LEX = {}
if os.path.exists(lex_path):
    LEX = {k.lower(): v for k, v in json.load(open(lex_path, encoding="utf8")).items() if not k.startswith("_")}


def lex_lookup(word):
    w = re.sub(r"^[^\w]+|[^\w']+$", "", word).lower()
    w = w.replace("\u2019", "'")
    if w in LEX:
        return LEX[w]
    if w.endswith("'s") and w[:-2] in LEX:
        return LEX[w[:-2]] + "z"
    return None


def synth(s, speed):
    words = s.split()
    hits = [lex_lookup(w) for w in words]
    if not any(hits):
        return kokoro.create(s, voice=args.voice, speed=speed, lang=args.lang)
    base = kokoro.tokenizer.phonemize(s, args.lang).split(" ")
    if len(base) != len(words):  # alignment lost: phonemise word by word
        base = [kokoro.tokenizer.phonemize(re.sub(r"[\"“”]", "", w), args.lang) for w in words]
    out = []
    for w, h, b in zip(words, hits, base):
        if h:
            tail = re.search(r"[.,!?;:]+$", w)
            out.append(h + (tail.group(0) if tail else ""))
        else:
            out.append(b)
    return kokoro.create(" ".join(out), voice=args.voice, speed=speed, lang=args.lang, is_phonemes=True)


chunks = []
mod = 1.0
for kind, val in tokens:
    if kind == "pause":
        chunks.append(np.zeros(int(SR * val), dtype=np.float32))
    elif kind == "speed":
        mod = val
    else:
        # split into sentences so that natural micro-pauses (0.12s) exist and speed tags apply per sentence
        for s in re.split(r"(?<=[.!?])\s+", val.strip()):
            s = s.strip()
            if not s:
                continue
            audio, sr = synth(s, args.speed * mod)
            assert sr == SR
            chunks.append(audio.astype(np.float32))
            chunks.append(np.zeros(int(SR * (0.30 if s[-1] in ".!?" else 0.10)), dtype=np.float32))
            mod = 1.0

out = np.concatenate(chunks) if chunks else np.zeros(SR, dtype=np.float32)
sf.write(args.out, out, SR)
print(f"kokoro ok: {len(out) / SR:.2f}s voice={args.voice}", file=sys.stderr)
