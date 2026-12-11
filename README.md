# Smriti — स्मृति · ସ୍ମୃତି · ಸ್ಮೃತಿ

**Their voice. Their language. Forever in the family.**

Smriti is a voice-first family memory & legacy vault, built for **HackOdisha 6.0** by team **SisOps** (Nikitha & Nanditha Bharath).
Elders tap one huge button and tell their stories in Odia, Hindi, Kannada or English. Smriti keeps the **real voice**, turns each story into an
illustrated storybook, prints **QR memory tags** you can stick on the brass lamp or the recipe book, and lets grandchildren **"Ask Grandma"** —
answered only with her real recorded words. No voice cloning, ever.

## Why
Every day, grandparents' recipes, songs, village histories and whole languages (like **Kui** and **Ho** in Odisha) disappear because nobody pressed record.
Existing apps are English-first, typing-first and built for the young. Smriti is built for a 75-year-old with a basic phone.

## Features
| | Feature | What it does |
|---|---|---|
| 🎙 | **Elder-friendly recorder** | Giant tap-to-record button, 18px+ type, 44–64px touch targets, UI in English / ଓଡ଼ିଆ / हिन्दी / ಕನ್ನಡ. Real `MediaRecorder` capture, live Web-Audio waveform, timer, pause/resume/stop, instant playback. Audio blobs saved in **IndexedDB**, so voices survive reloads and work offline. |
| 🧑‍🏫 | **AI interviewer** | Warm, culturally grounded prompts (childhood, recipes, festivals, village life, heirlooms, advice) in 4 languages. Adaptive follow-ups via **Gemini**, with a built-in multilingual follow-up engine when no key is set. |
| ✍ | **Transcription** | **Sarvam AI** speech-to-text (saarika) for Odia/Hindi/Kannada/English, live browser captions (Web Speech API), or editable transcript. Optional Gemini translation to English. |
| 🖼 | **Illustrated voice storybook** | Each memory becomes scene-by-scene cards with warm SVG illustrations or the attached photo, regional-language + English captions, synced to the elder's real audio. Samples use a clearly labelled device-TTS demo preview. Every storybook carries a **Real Voice Only — No Voice Cloning** badge. |
| ▦ | **Heirloom QR tags** | Real scannable QR codes (`?memory=<id>` deep link) plus a printable heirloom card with PNG download and print. |
| 🔎 | **Ask Grandma** | Retrieval-only search across all memories by question, recipe, place, language or generation. Uses Gemini embeddings when configured, otherwise an on-device cross-language keyword/synonym scorer. Returns exact quotes + speaker + play button. Never invents answers. |
| 🏺 | **Family vault** | Filter by generation, language (incl. 🪶 Language Keeper: Kui, Ho) and time capsules. |
| ⏳ | **Time capsules** | Seal a memory until a future date; content stays hidden everywhere (including search) with a countdown badge. |
| 📖 | **Family memoir export** | Print / save-as-PDF keepsake book with cover, photos, transcripts, translations and QR codes. |
| 🔐 | **Consent first** | A memory can't be saved without the explicit "speaker consented" toggle. API keys live only in the browser's localStorage. |
| 📱 | **PWA** | Installable (`manifest.webmanifest`), offline-ready service worker, mobile-first. |

Five **sample family memories** (clearly marked *Sample memory*) are preloaded so every screen is alive on first open: Dadi's monsoon Pakhala & Badi Chura (Odia),
Ajji's filter coffee & brass davara (Kannada), Nanaji's 1974 train journey (Hindi), a sealed 2030 time-capsule letter (English) and a Kui lullaby Language Keeper card.

## Tech stack
Vite · React 18 · TypeScript · Tailwind CSS · MediaRecorder + Web Audio API · IndexedDB (`idb-keyval`) · `qrcode` · Web Speech API ·
Sarvam AI STT (optional) · Google Gemini generation + embeddings (optional) · Service worker PWA · Render static hosting.

## Run locally
```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build into dist/
npm run preview
```
Microphone access needs `localhost` or HTTPS. Optional: open ⚙ Settings and paste a free [Sarvam AI](https://dashboard.sarvam.ai/) key and/or a free
[Gemini](https://aistudio.google.com/apikey) key. Everything works without keys.

## Deploy
**Render (recommended)**: this repo includes `render.yaml` (Static Site, `npm install && npm run build`, publish `dist`, SPA rewrite `/* → /index.html`).
In Render: *New → Blueprint* → pick this repo → *Apply*. You get an HTTPS URL (needed for the microphone).

**Vercel**: *Add New Project* → import repo → Framework: Vite → Build `npm run build`, Output `dist`.

## Privacy & ethics
- Recordings stay on the device (IndexedDB) unless the family chooses to export.
- Retrieval-only answers; no voice cloning or synthetic "grandma".
- Explicit consent toggle on every memory; time capsules stay sealed until their date.

## Roadmap
Family sharing via Supabase, WhatsApp share of storybooks, scanned handwritten recipe/letter OCR, memory map, and community archives for endangered languages.
