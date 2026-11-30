// Voiceover + exact word timings for an episode. Provider chain (free-first):
//   node tools/voice.mjs <slug> --audition                  -> 20 s sample in 2-3 voices (assets/audition/), pick one
//   node tools/voice.mjs <slug>                             -> full voice with the provider/voice in episode.json (from niche.json)
//   node tools/voice.mjs <slug> --provider kokoro --voice bm_george [--speed 0.95]     local CPU, Apache-2.0
//   node tools/voice.mjs <slug> --provider qwen3 --voice Ryan [--instruct "..."]        free HF Space (ZeroGPU quota; HF_TOKEN optional)
//   node tools/voice.mjs <slug> --provider colab [--from-recording assets/colab-voice.wav]  Chatterbox via tools/colab/voice_batch.ipynb
//   node tools/voice.mjs <slug> --provider elevenlabs [--voice id] [--model m]          paid Starter+ for commercial use (key in .env.local)
//   node tools/voice.mjs <slug> --from-recording my.m4a                                 your own recording
// Reads voice-script.txt (direction tags) if present, else script.txt. Tags are stripped from captions.
// Direction tags: [pause 0.4] [short pause] [long pause] [beat] [slow] [fast]; mood tags (whispering, excited, serious, sighs, laughs...) are used by qwen3/elevenlabs/colab only.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { studio, epPaths, loadChannel, loadEnv, readJson, writeJson, run, probeDuration, HF_CLI } from "./common.mjs";

const args = process.argv.slice(2);
const slug = args[0];
const opt = (name, def) => {
  const i = args.indexOf("--" + name);
  return i >= 0 ? args[i + 1] : def;
};
if (!slug) throw new Error("usage: node tools/voice.mjs <slug> [--audition] [--provider kokoro|qwen3|colab|elevenlabs] [--voice name] [--from-recording file]");
loadEnv();
const ch = loadChannel();
const P = epPaths(slug, { create: true });
const dir = P.root;
const assets = P.takes; // scratch + every raw take live in 3-voice/takes/
const epPath = P.episode;
const ep = readJson(epPath, {});

const provider = opt("provider", opt("from-recording") ? "recording" : ep.voice?.provider || ch.narrator.provider);
const speed = +opt("speed", ep.voice?.speed || ch.narrator.speed || 1);
const instruct = opt("instruct", ch.narrator.style || "Calm, clear documentary narrator");

const venvPy = path.join(studio, ".venv-tts", process.platform === "win32" ? "Scripts" : "bin", process.platform === "win32" ? "python.exe" : "python");
const PY = fs.existsSync(venvPy) ? venvPy : "python";

const clean = (file) =>
  fs.readFileSync(file, "utf8").split(/\r?\n/).filter((l) => l.trim() && !l.trim().startsWith("#")).join(" ").replace(/\s+/g, " ").trim();
const scriptText = () => clean(P.script).replace(/\[[^\]]*\]/g, " ").replace(/\s+/g, " ").trim();
const hasDirected = fs.existsSync(P.voiceScript);
const directedText = () => (hasDirected ? clean(P.voiceScript) : scriptText());

/* ---------- word alignment helpers ---------- */
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9\u0900-\u097f]/g, "");
/** Map script words onto transcript timings by LCS on normalised tokens; unmatched script words are interpolated. */
function alignWords(scriptWords, tr) {
  const a = scriptWords.map(norm), b = tr.map((w) => norm(w.text));
  // speech-to-text spells names differently (Ashwatthama / Ashwatama) or splits words (fingers / fing): match those too
  const lev = (x, y) => { const d = Array.from({ length: x.length + 1 }, (_, i) => [i, ...Array(y.length).fill(0)]); for (let k = 1; k <= y.length; k++) d[0][k] = k; for (let i = 1; i <= x.length; i++) for (let k = 1; k <= y.length; k++) d[i][k] = Math.min(d[i - 1][k] + 1, d[i][k - 1] + 1, d[i - 1][k - 1] + (x[i - 1] === y[k - 1] ? 0 : 1)); return d[x.length][y.length]; };
  const same = (x, y) => !!x && !!y && (x === y || (x.length >= 5 && y.length >= 5 && lev(x, y) <= 1) || (x.length >= 7 && y.length >= 7 && lev(x, y) <= 3) || (Math.min(x.length, y.length) >= 4 && (x.startsWith(y) || y.startsWith(x))));
  const n = a.length, m = b.length;
  const L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = same(a[i], b[j]) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = new Array(n).fill(null);
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (same(a[i], b[j]) && !(a[i].length <= 4 && L[i + 1][j] === L[i][j])) (out[i] = { start: tr[j].start, end: tr[j].end }), i++, j++;
    else if (L[i + 1][j] >= L[i][j + 1]) i++;
    else j++;
  }
  const total = tr.length ? tr[tr.length - 1].end : 0;
  for (let k = 0; k < n; k++) {
    if (out[k]) continue;
    let p = k - 1; while (p >= 0 && !out[p]) p--;
    let q = k + 1; while (q < n && !out[q]) q++;
    const t0 = p >= 0 ? Math.min(out[p].end, out[p].start + 0.12 + 0.075 * scriptWords[p].length) : 0, t1 = q < n ? out[q].start : total;
    const span = q - p;
    const s = t0 + ((t1 - t0) * (k - p - 1)) / (span - 1 || 1), e = t0 + ((t1 - t0) * (k - p)) / (span - 1 || 1);
    out[k] = { start: s, end: Math.max(s + 0.08, Math.min(e, t1)) };
  }
  const words = scriptWords.map((t, k) => ({ text: t, start: +out[k].start.toFixed(3), end: +out[k].end.toFixed(3) }));
  // speech engines stretch a word's end into the following pause; keep ends honest so captions do not linger
  words.forEach((w, k) => {
    const cap = w.start + 0.12 + 0.075 * w.text.length;
    const nextStart = words[k + 1]?.start ?? Infinity;
    if (w.end > cap && nextStart - w.end > 0.2) w.end = +Math.min(w.end, cap).toFixed(3);
  });
  return { words, matched: out.filter((x, k) => x && a[k]).length, unmatched: scriptWords.length - tr.length };
}

function transcribe(wav) {
  fs.rmSync(P.transcript, { force: true });
  run("node", [HF_CLI, "transcribe", wav, "--engine", "parakeet", "--dir", P.voiceDir]);
  if (!fs.existsSync(P.transcript)) throw new Error("transcription produced no transcript.json");
  return readJson(P.transcript, []);
}

/** normalise loudness + peak-limit a raw take into 3-voice/voice.wav (48 kHz mono) */
function finalizeAudio(rawFile, outName = "voice.wav", tempo = 1) {
  const out = path.join(P.voiceDir, outName);
  const tf = tempo > 1.001 ? `atempo=${tempo.toFixed(3)},` : "";
  run("ffmpeg", ["-y", "-v", "error", "-i", rawFile, "-af", `${tf}highpass=f=70,loudnorm=I=-16:TP=-1.5:LRA=9,alimiter=limit=0.89`, "-ar", "48000", "-ac", "1", out]);
  return out;
}

function finishFromAudio(rawFile, meta) {
  // a new voice invalidates trim-voice backups of the previous one
  for (const f of ["voice.untrimmed.wav", "voice.untrimmed.mp3"]) fs.rmSync(path.join(P.takes, f), { force: true });
  fs.rmSync(P.wordsUntrimmed, { force: true });
  // keep every take: takes/take-<time>-<provider>-<voice>.wav (the working copy is takes/voice.synth.wav)
  { const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, ""); const keep = path.join(P.takes, `take-${stamp}-${meta.provider}-${meta.id || "x"}${path.extname(rawFile)}`); if (!fs.existsSync(keep) && !reuse) fs.copyFileSync(rawFile, keep); }
  // Video length follows the audio. Only if you pass --fit <seconds> is the take sped up (pitch-preserving, max 1.3x).
  const fit = +opt("fit", 0);
  const rawDur = probeDuration(rawFile);
  let tempo = 1;
  if (fit && rawDur > fit + 0.5) {
    tempo = Math.min(1.3, rawDur / fit);
    console.log(`raw take ${rawDur.toFixed(1)} s > target ${fit} s: tempo x${tempo.toFixed(2)}` + (rawDur / tempo > fit + 1.5 ? `  (still ${(rawDur / tempo).toFixed(1)} s: shorten pauses/script)` : ""));
  }
  const wav = finalizeAudio(rawFile, "voice.wav", tempo);
  const tr = transcribe(wav);
  const sw = scriptText().split(" ");
  const { words, matched } = alignWords(sw, tr);
  if (matched < sw.length * 0.9) console.warn(`! only ${matched}/${sw.length} script words matched the transcript; check words.json and captions`);
  writeJson(P.words, words);
  const dur = probeDuration(wav);
  ep.voice = { ...ep.voice, ...meta, file: "voice.wav", secPerWord: +(((words.at(-1).end - words[0].start) / words.length) || 0.4).toFixed(3) };
  ep.duration = +(dur + 0.1).toFixed(2);
  console.log(`voice ok (${meta.provider}/${meta.id || "-"}): ${words.length} words, ${ep.duration}s, ${ep.voice.secPerWord}s/word, matched ${matched}/${sw.length}`);
}

/* ---------- providers ---------- */
function synthKokoro(textFile, out, voice, spd) {
  if (reuse) { fs.copyFileSync(path.resolve(dir, reuse), out); console.log("reusing take " + reuse); return; }
  if (!fs.existsSync(path.join(studio, "models", "kokoro-v1.0.onnx"))) throw new Error("Kokoro model missing. See README > Voice setup (models/kokoro-v1.0.onnx + voices-v1.0.bin).");
  run(PY, [path.join(studio, "tools", "tts", "kokoro_tts.py"), "--text-file", textFile, "--out", out, "--voice", voice, "--speed", String(spd)]);
}
function synthQwen3(textFile, out, voice, style) {
  const r = spawnSync(PY, [path.join(studio, "tools", "tts", "hf_space_tts.py"), "--text-file", textFile, "--out", out, "--speaker", voice, "--instruct", style], { stdio: "inherit" });
  if (r.status === 3) throw new Error("Hugging Face ZeroGPU quota used up for today. Set HF_TOKEN in .env.local (5 GPU-min/day), wait for the reset, or use --provider kokoro.");
  if (r.status !== 0) throw new Error("qwen3 synthesis failed (see output above); fallback: --provider kokoro");
}

const reuse = opt("reuse");
function synthGemini(textFile, out, voice, style, model) {
  if (reuse) { fs.copyFileSync(path.resolve(dir, reuse), out); console.log("reusing take " + reuse); return; }
  const r = spawnSync(PY, [path.join(studio, "tools", "tts", "gemini_tts.py"), "--text-file", textFile, "--out", out, "--voice", voice, "--style", style || "", "--model", model || "gemini-3.8-flash-tts"], { stdio: "inherit", env: process.env });
  if (r.status === 3) throw new Error("Gemini free quota / rate limit reached. Wait and retry, or use --provider kokoro / qwen3 meanwhile.");
  if (r.status !== 0) throw new Error("gemini synthesis failed (see output above); check GEMINI_API_KEY in .env.local");
}

/* ---------- audition: first ~20 s of the script in 2-3 voices ---------- */
if (args.includes("--audition")) {
  const sentences = directedText().match(/[^.!?]+[.!?]+|\S+$/g) || [directedText()];
  let sample = "", n = 0;
  for (const s of sentences) { sample += s.trim() + " "; n += s.replace(/\[[^\]]*\]/g, "").split(/\s+/).filter(Boolean).length; if (n >= 48) break; }
  const ad = P.audition;
  fs.mkdirSync(ad, { recursive: true });
  const tf = path.join(ad, "sample.txt");
  fs.writeFileSync(tf, sample.trim());
  const hasGemini = !!process.env.GEMINI_API_KEY;
  const gv = (opt("gemini-voices") || "Algenib,Gacrux,Charon").split(",").map((x) => "gemini:" + x.trim());
  const set = hasGemini && !args.includes("--no-gemini") ? [...gv, "kokoro:bm_george"] : [`${ch.narrator.provider}:${ch.narrator.voice}`, "kokoro:am_michael", "kokoro:bm_george", "kokoro:am_adam", ...(args.includes("--include-qwen3") ? ["qwen3:Ryan"] : [])];
  const seen = new Set();
  const list = [];
  for (const e of set) if (!seen.has(e)) (seen.add(e), list.push(e));
  const picked = hasGemini && !args.includes("--no-gemini") ? list : args.includes("--include-qwen3") ? [...list.filter((x) => !x.startsWith("qwen3")).slice(0, 2), ...list.filter((x) => x.startsWith("qwen3"))] : list.slice(0, 3);
  const lines = [];
  for (const e of picked) {
    const [p, v] = e.split(":");
    const file = path.join(ad, `${p}-${v}.wav`);
    try {
      if (p === "kokoro") synthKokoro(tf, file, v, speed);
      else if (p === "qwen3") synthQwen3(tf, file, v, instruct);
      else if (p === "gemini") synthGemini(tf, file, v, ch.narrator.style, opt("model"));
      else if (p === "elevenlabs") { lines.push(`- ${e}: skipped (use full run with --provider elevenlabs)`); continue; }
      else continue;
      lines.push(`- ${path.relative(dir, file)}  (${probeDuration(file).toFixed(1)} s)  provider ${p}, voice ${v}`);
    } catch (err) {
      lines.push(`- ${e}: FAILED (${String(err.message).slice(0, 120)})`);
    }
  }
  fs.writeFileSync(path.join(ad, "AUDITION.md"), `# Voice audition: ${slug}\n\nSample text:\n> ${sample.trim()}\n\n${lines.join("\n")}\n\nPick one, then run:\n\`node tools/voice.mjs ${slug} --provider <p> --voice <v>\`\nFor more expressive delivery try \`--include-qwen3\` (free HF quota) or the Colab notebook (Chatterbox tags).\n`);
  console.log(lines.join("\n") + "\nplay the files above, then choose. Details: " + path.relative(process.cwd(), path.join(ad, "AUDITION.md")));
  process.exit(0);
}

/* ---------- full voice ---------- */
const rec = opt("from-recording");
if (provider === "recording" || (provider === "colab" && (rec || fs.existsSync(path.join(assets, "colab-voice.wav"))))) {
  const src = rec || path.join(assets, "colab-voice.wav");
  if (!fs.existsSync(src)) throw new Error("recording not found: " + src);
  finishFromAudio(src, { provider: provider === "colab" ? "colab" : "recording", id: provider === "colab" ? "chatterbox" : undefined, source: provider });
} else if (provider === "colab") {
  const prompt = path.join(assets, "colab-script.txt");
  fs.writeFileSync(prompt, directedText());
  throw new Error(`Colab step needed: upload ${path.relative(process.cwd(), prompt)} to tools/colab/voice_batch.ipynb on a free Colab T4, run it, save the result as episodes/${slug}/assets/colab-voice.wav, then re-run this command.`);
} else if (provider === "gemini") {
  const tf = path.join(assets, "voice-input.txt");
  fs.writeFileSync(tf, directedText());
  const raw = path.join(assets, "voice.synth.wav");
  const v = opt("voice") || (ep.voice?.provider === "gemini" && ep.voice?.id) || (ch.narrator.provider === "gemini" ? ch.narrator.voice : "Algenib");
  synthGemini(tf, raw, v, ch.narrator.provider === "gemini" ? ch.narrator.style : opt("style", ""), opt("model"));
  finishFromAudio(raw, { provider: "gemini", id: v, source: "gemini", model: opt("model", "gemini-3.8-flash-tts") });
} else if (provider === "kokoro" || provider === "qwen3") {
  const tf = path.join(assets, "voice-input.txt");
  fs.writeFileSync(tf, directedText());
  const raw = path.join(assets, "voice.synth.wav");
  const v = opt("voice") || (ep.voice?.provider === provider && ep.voice?.id) || (provider === ch.narrator.provider ? ch.narrator.voice : provider === "kokoro" ? "bm_george" : "Ryan");
  if (provider === "kokoro") synthKokoro(tf, raw, v, speed);
  else synthQwen3(tf, raw, v, instruct);
  finishFromAudio(raw, { provider, id: v, speed, source: provider, instruct: provider === "qwen3" ? instruct : undefined });
} else if (provider === "elevenlabs") {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) throw new Error("ELEVENLABS_API_KEY not set (paid Starter plan or above is required for commercial use). Put it in shorts-studio-v1.1/.env.local, or use --provider kokoro (free).");
  const text = directedText();
  const voice = opt("voice", process.env.ELEVENLABS_VOICE_ID || "JBFqnCBsd6RMkjVDRZzb");
  const models = opt("model") ? [opt("model")] : hasDirected ? ["eleven_v3", "eleven_v4", "eleven_multilingual_v2"] : ["eleven_v4", "eleven_multilingual_v2"];
  const v3 = (m) => m === "eleven_v3";
  let json, used;
  for (const model of models) {
    const settings = v3(model)
      ? { stability: +opt("stability", 0.0), similarity_boost: 0.8, speed }
      : { stability: +opt("stability", 0.5), similarity_boost: 0.8, style: 0.2, speed };
    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}/with-timestamps?output_format=mp3_44100_128`, {
      method: "POST",
      headers: { "xi-api-key": key, "content-type": "application/json" },
      body: JSON.stringify({ text, model_id: model, voice_settings: settings }),
    });
    if (res.ok) { json = await res.json(); used = model; break; }
    console.warn(`model ${model} failed: ${res.status} ${(await res.text()).slice(0, 200)}`);
  }
  if (!json) throw new Error("ElevenLabs request failed for all models");
  if (hasDirected && !v3(used)) console.warn(`! ${used} does not understand audio tags; they may be spoken aloud. Remove voice-script.txt or use eleven_v3.`);
  const mp3 = path.join(P.voiceDir, "voice.mp3");
  fs.writeFileSync(mp3, Buffer.from(json.audio_base64, "base64"));
  const al = json.alignment || json.normalized_alignment;
  const raw = [];
  let cur = "", s = 0, e = 0;
  for (let i = 0; i < al.characters.length; i++) {
    const c = al.characters[i];
    if (/\s/.test(c)) { if (cur) raw.push({ text: cur, start: s, end: e }), (cur = ""); }
    else { if (!cur) s = al.character_start_times_seconds[i]; cur += c; e = al.character_end_times_seconds[i]; }
  }
  if (cur) raw.push({ text: cur, start: s, end: e });
  const words = [];
  let inTag = false;
  for (const w of raw) {
    if (inTag) { if (w.text.includes("]")) inTag = false; continue; }
    if (w.text.startsWith("[")) { if (!w.text.includes("]")) inTag = true; continue; }
    words.push(w);
  }
  const cleanCount = scriptText().split(" ").length;
  if (words.length !== cleanCount) console.warn(`! ${words.length} timed words vs ${cleanCount} script words; check words.json`);
  writeJson(P.words, words);
  ep.voice = { ...ep.voice, provider: "elevenlabs", file: "voice.mp3", source: "elevenlabs", id: voice, model: used, secPerWord: +(((words.at(-1).end - words[0].start) / words.length) || 0.4).toFixed(3) };
  ep.duration = +(probeDuration(mp3) + 0.3).toFixed(2);
  console.log(`voice ok: model ${used}, ${words.length} words, ${ep.duration}s`);
} else {
  throw new Error(`unknown provider "${provider}". Use kokoro | qwen3 | colab | elevenlabs | recording`);
}
writeJson(epPath, ep);
console.log("next: node tools/trim-voice.mjs " + slug + "   then   node tools/build.mjs " + slug + " --check");
