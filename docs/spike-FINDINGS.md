# Feasibility spike (2026-11-28)

Machine: i7-1265U, 16 GB RAM, Intel UHD iGPU only, no NVIDIA. HyperFrames 0.9.78.

## 3D (Three.js toon scene in HyperFrames) - `research/spike-3d/`
Scene: toon-shaded character (capsule/sphere primitives + back-face outline), 14 animated props, 4 camera presets (push-in, orbit, low angle, dutch), fake visemes, 1080x1920, 30 fps, 10 s = 300 frames. Integration is the built-in `hf-seek` event (no render loop, deterministic).

- `--no-browser-gpu` (SwiftShader software WebGL): 30.9 s render (capture 28.0 s)
- `--browser-gpu` (Intel iGPU, D3D11/ANGLE): 18.8 s render (capture 16.0 s)
- Extrapolated 55 s episode: about 100 s (software) / 60-100 s (hardware) for a light toon scene. Heavier scenes (many meshes, shadows, post effects) will scale up; the budget below keeps scenes light.
- Look: flat toon shading + ink outlines reads as a clean cartoon-3D style. Not path-traced/PBR; do not use `path-traced-3d` on this machine.
- Budget rules for the `toon3d` theme: < 40 meshes per shot, no real-time shadows, `MeshToonMaterial` only, 3-step gradient map, pixelRatio 1, preview at `--quality draft`, final at default.

## Voice - `research/spike-voice/`
Same 3-sentence suspense paragraph through each provider. I cannot listen to audio, so quality ranking is for you to judge (play the wavs):
- Kokoro-82M local (kokoro-onnx, CPU): voices `am_michael`, `af_heart`, `bm_george`, `am_adam`. ~12 s of audio in 7-10 s wall time, so a 55 s voiceover generates in about 35-50 s. Supports pause tags in our wrapper. No emotion control beyond voice choice and per-sentence speed.
- Qwen3-TTS via the free HF Space (`Qwen/Qwen3-TTS`, `/generate_custom_voice`, speaker `Ryan` + free-text `instruct`): worked, 24.5 s wall for 3 sentences. Free ZeroGPU quota (5 GPU-min/day logged in, 2 anonymous) means roughly a few episodes per day at most; style is controlled by plain-language instruction.
- Chatterbox-Turbo (tags like `[laugh]`, `[sigh]`): needs a GPU, run via `tools/colab/voice_batch.ipynb` on a free Colab T4 (not executed here; no Colab session available from this machine). Chatterbox is archived upstream, so the notebook pins the package version.

## Decisions
1. 3D is viable as a hybrid mode with a strict light-scene budget; 2D comic stays the fast default.
2. Voice: Kokoro is the zero-friction local default (drafts + final if you like it); Qwen3-TTS Space is the free expressive upgrade; Colab/Chatterbox for tagged expressive batches; ElevenLabs Starter optional swap-in.

## After implementation (same day)
- toon3d theme, full test episode (37 s, 9 shots, hybrid 2D shot, headlines, captions): final-pipeline draft render 64-70 s with the iGPU (hardware WebGL auto-selected); extrapolated 55 s episode about 1.7-2 min.
- Kokoro full pipeline (voice -> Parakeet word timing -> LCS alignment to script words): 94 words, 37 s, 0.39 s/word, 94/94 words matched; voice generation about 35-50 s per 55 s of speech.
- Qwen3-TTS via the HF Space worked in the spike (24.5 s for 3 sentences) but the anonymous ZeroGPU quota (2 GPU-min/day) was used up by the first test; voice.mjs reports the quota error and suggests kokoro or HF_TOKEN. Not re-verified end to end after the quota ran out.
- Colab/Chatterbox notebook: code cells syntax-checked locally only; never executed (needs a Colab session).
- SFXMint: search works with no key, but downloads return HTTP 429 download_limit without a free-account key (3 sounds/day), so the bulk SFX kit is synthesized locally instead (19 sounds, tools/sfx-synth.mjs). I could not listen to any audio; levels were measured with ffmpeg volumedetect, and sounds are untested by ear.

