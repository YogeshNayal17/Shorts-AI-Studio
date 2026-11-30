"""Expressive narration with Gemini 3.8 TTS (free tier of the Gemini Developer API). Used by tools/voice.mjs --provider gemini.

  python tools/tts/gemini_tts.py --text-file voice-script.txt --out voice.wav [--voice Algenib] [--model gemini-3.8-flash-tts] [--style "base direction"]

Key: GEMINI_API_KEY in the environment (voice.mjs loads shorts-studio/.env.local). Free tier: Google may use submitted text to improve its products.
Direction in the script (each [style: ...] applies to the text after it, until the next one - this is per-line acting):
  [style: hushed, awed, slow]   [style: grave, flat]   [style: guilty, almost swallowed whisper, fading] ...
Shorthand tags:
  [short pause] [beat] -> <short pause>      [long pause] [pause N] -> <medium pause> (the model has no <long pause>; it would be read aloud)
  [sighs] -> <sigh>   [gasp] -> <gasp>   [laughs] [chuckle] -> <laugh>
  [whispering] [excited] [serious] [slow] [fast] -> sets the style until the next style tag
Capitalised words are stressed by the model; IPA in /slashes/ fixes pronunciation (see PRON below).
Exit codes: 3 = quota / rate limit, 4 = other failure.
"""
import argparse, base64, os, re, sys, time

ap = argparse.ArgumentParser()
ap.add_argument("--text-file", required=True)
ap.add_argument("--out", required=True)
ap.add_argument("--voice", default="Algenib")
ap.add_argument("--model", default="gemini-3.8-flash-tts")
ap.add_argument("--style", default="")
args = ap.parse_args()

key = os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")
if not key:
    print("GEMINI_API_KEY not set (free key: https://aistudio.google.com/apikey -> shorts-studio/.env.local)", file=sys.stderr)
    sys.exit(4)

text = " ".join(l.strip() for l in open(args.text_file, encoding="utf8").read().splitlines() if l.strip() and not l.strip().startswith("#"))

# pronunciation fixes (IPA). Applied to whole words, longest first; a trailing 's stays outside the slashes.
PRON = {
    "Yudhishthira": "/juːˈdɪʃtɪrə/",
    "Ashwatthama": "/əʃˈwʌtθɑːmɑː/",
    "Mahabharata": "/məhɑːˈbɑːrətə/",
}
for word, ipa in sorted(PRON.items(), key=lambda kv: -len(kv[0])):
    text = re.sub(r"\b" + word + r"\b", ipa, text)

MOOD = {"whispering": "whispering softly", "excited": "excited and energetic", "serious": "serious and grave", "slow": "speaking slowly", "fast": "speaking rapidly"}
INLINE = {"sighs": "<sigh>", "sigh": "<sigh>", "gasp": "<gasp>", "laughs": "<laugh>", "laugh": "<laugh>", "chuckle": "<laugh>"}

segments = []  # (style, text)
cur_style, buf = args.style, ""
def flush():
    global buf
    t = re.sub(r"\s+", " ", buf).strip()
    if t:
        segments.append((cur_style, t))
    buf = ""

pos = 0
for m in re.finditer(r"\[([^\]]+)\]", text):
    buf += text[pos:m.start()]
    pos = m.end()
    tag = m.group(1).strip()
    low = tag.lower()
    if low.startswith("style:"):
        flush(); cur_style = tag[6:].strip() or args.style
    elif low in ("short pause", "beat"):
        buf += " <short pause> "
    elif low == "long pause":
        buf += " <medium pause> "
    elif low.startswith("pause"):
        try:
            secs = float(low.split()[1])
        except Exception:
            secs = 0.4
        buf += " <short pause> " if secs < 0.5 else " <medium pause> " if secs < 1.0 else " <medium pause> <short pause> "
    elif low in INLINE:
        buf += " " + INLINE[low] + " "
    elif low in MOOD:
        flush(); cur_style = MOOD[low]
buf += text[pos:]
flush()
if not segments:
    print("empty script", file=sys.stderr); sys.exit(4)

from google import genai
client = genai.Client(api_key=key, http_options={"api_version": "v1beta"})
content = []
for style, t in segments:
    item = {"type": "text", "text": t}
    if style:
        item["annotations"] = [{"type": "speech_metadata", "style": style}]
    content.append(item)

last = None
for attempt in range(3):
    try:
        it = client.interactions.create(
            model=args.model,
            input=[{"type": "user_input", "content": content}],
            response_format={"type": "audio"},
            generation_config={"speech_config": [{"voice": args.voice}]},
        )
        data = base64.b64decode(it.output_audio.data)
        open(args.out, "wb").write(data)
        print(f"gemini ok: model={args.model} voice={args.voice} parts={len(segments)} bytes={len(data)}", file=sys.stderr)
        sys.exit(0)
    except SystemExit:
        raise
    except Exception as e:
        last = str(e)
        if "429" in last or "RESOURCE_EXHAUSTED" in last or "quota" in last.lower():
            print("Gemini quota / rate limit: " + last[:300], file=sys.stderr)
            sys.exit(3)
        print(f"retry {attempt + 1}: {last[:200]}", file=sys.stderr)
        time.sleep(3 * (attempt + 1))
print("Gemini TTS failed: " + (last or "")[:300], file=sys.stderr)
sys.exit(4)
