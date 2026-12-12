# Smriti — स्मृति · ସ୍ମୃତି · ಸ್ಮೃತಿ

**Their voice. Their language. Forever in the family.**

Smriti is a voice-first family memory and endangered-language vault, built for **HackOdisha 6.0** by team **SisOps** (Nikitha & Nanditha Bharath).
Elders tap one large button and tell their stories in **Odia, Hindi, Kannada, English, Kui, or Ho**. Smriti keeps the **real voice**, turns each story into an illustrated storybook, prints an **heirloom QR card** that opens on any phone, and lets grandchildren **Ask Grandma** — answered only with her recorded words. No voice cloning, ever.

Live app: **[https://smriti-hackodisha.netlify.app](https://smriti-hackodisha.netlify.app)**

## Why
Every day, grandparents' recipes, songs, village histories and whole languages disappear because nobody pressed record. **Kui** (Kandha, Kandhamal) has no widely used script of its own. **Ho** (northern Odisha) lives in harvest songs and with elders. Smriti is built for a 75-year-old with a basic phone, and for the family who will still want those voices in fifty years.

## What a judge can try in one minute
Open the live URL. A dismissible **quick start** banner jumps straight to:

1. An **Odia storybook** (Dadi's monsoon Pakhala)
2. A **Kui lullaby** Language Keeper card
3. **Ask Grandma** ("How did Dadi make Pakhala?") — on-device, no key
4. The **family timeline** (Grandparents → Parents → Children → Future time capsules)
5. A **shareable QR card** you can scan with a second phone

No account and no API key are required. With keys, the same buttons start using Prune, Gemini, and Sarvam.

## Features
| | Feature | What it does |
|---|---|---|
| 🎙 | **Elder-friendly recorder** | Giant tap-to-record button, 18px+ type, 44–64px touch targets, UI in English / ଓଡ଼ିଆ / हिन्दी / ಕನ್ನಡ. Real `MediaRecorder` capture, live waveform, pause/resume, instant playback. Audio blobs live in **IndexedDB**. |
| 🧑‍🏫 | **AI interviewer** | Warm, culturally grounded prompts. Adaptive follow-ups through **Prune → Gemini**, a direct Gemini key, or a built-in multilingual interviewer when nothing is configured. |
| ✍ | **Transcription** | **Sarvam AI** (saarika) for Odia, Hindi, Kannada, and English, via the server proxy or a personal key. Live browser captions. Kui and Ho are typed by the family — that gap is the point of Language Keeper. |
| 🖼 | **Illustrated voice storybook** | Scene cards with warm SVG art or a photo, regional text and English, synced to the real recording. Samples are labelled device-TTS previews. Every storybook carries **Real Voice Only — No Voice Cloning**. |
| ▦ | **Cross-device QR tags** | A scannable card whose link is `?share=<id>`. On Netlify the recording and photo are stored in **Netlify Blobs**. The words also travel inside the QR as a compact snapshot, so a second phone can open the storybook with no account. `?memory=<id>` still opens a memory that already lives on the phone. |
| 🔎 | **Ask Grandma** | Retrieval only. Gemini embeddings through Prune when a key exists; otherwise an on-device cross-language scorer. Exact quotes, speaker, and a play button. Never invents an answer. |
| 🏺 | **Family vault** | Cards or a **generation timeline**. Filter by generation, language (including Kui and Ho), and time capsules. |
| 🪶 | **Language Keeper** | Odisha hub for Odia, Kui, and Ho beside Hindi and Kannada. Live counts (memories, languages, endangered entries, story minutes) and **Words Worth Keeping** — a family glossary with pronunciation and English meaning, seeded from the sample memories and editable on any story. |
| ⏳ | **Time capsules** | Seal a memory until a future date. The words stay hidden in the app, in search, and in shared QR cards. |
| 📦 | **Export & import** | One `.json` **Family Vault** file: memories, metadata, photos, and base64 audio. Import merges by id and does not overwrite what is already on the phone. |
| 🍃 | **Prune efficiency** | When Gemini traffic goes through [Prune](https://www.withprune.com/docs), Settings shows tokens saved, cache hits, and estimated cost kept. A small chip appears in the header once Prune has actually handled a call. |
| 📖 | **Family memoir** | Print / save-as-PDF keepsake with cover, photos, transcripts, and QR codes. |
| 🔐 | **Consent & ArgosX headers** | A memory cannot be saved without consent. Security headers live in `netlify.toml` (CSP, HSTS, `X-Frame-Options: DENY`, nosniff, referrer policy, microphone on self only). Imports and share payloads are validated. No secrets are hardcoded. |
| 📱 | **PWA** | Installable, offline app shell, mobile-first. |

Six **sample memories** (marked *Sample memory*) are preloaded: Dadi's Pakhala (Odia), Ajji's brass davara (Kannada), Nanaji's 1974 train (Hindi), a sealed 2030 letter (English), a Kui lullaby, and a Ho harvest song.

## Architecture
```
PWA (Vite + React + IndexedDB)
  ├─ on-device interviewer, search, TTS preview, vault file
  ├─ Settings: Server Proxy  |  Prune API  |  direct Gemini & Sarvam
  └─ /api/*  →  Netlify Functions
        ├─ gemini   text  → Prune (PRUNE_API_KEY) or Gemini (GEMINI_API_KEY)
        ├─ embed    vectors → the same gateway
        ├─ sarvam   speech-to-text → SARVAM_API_KEY
        └─ share    Netlify Blobs, or a pocket QR if Blobs is not configured
```

Personal keys, if a judge pastes them, stay in `localStorage` on that phone. Server keys are read only inside functions and are never returned to the browser.

## Tech stack
Vite · React 18 · TypeScript · Tailwind CSS · MediaRecorder + Web Audio · IndexedDB (`idb-keyval`) · `qrcode` · Web Speech API · Netlify Functions · Netlify Blobs · [Prune](https://api.withprune.com/v1) · Google Gemini · Sarvam AI · service worker PWA.

## Run locally
```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # tsc --noEmit && vite build
npm run preview
npm run smoke      # vault validation, QR snapshot round-trip, function status codes
```

Microphone access needs `localhost` or HTTPS. With no keys, recording, storybooks, Ask Grandma, the glossary, the timeline, vault import/export, and pocket QR cards all work. `/api/*` is absent under plain `vite`, so the app falls back on purpose.

To exercise the functions on your machine: [Netlify CLI](https://docs.netlify.com/cli/get-started/) `netlify dev` (it reads `.env` and serves `/api/*`).

## Deploy on Netlify
This repo is a Netlify site. Build command `npm run build`, publish `dist`, functions in `netlify/functions`. SPA traffic rewrites to `index.html`; `/api/*` is forced to the functions.

In the Netlify UI, set only the variables you have. All of them are optional.

| Variable | Purpose |
|---|---|
| `PRUNE_API_KEY` | Preferred. Gemini text and embeddings go through Prune. Create one at [app.withprune.com](https://app.withprune.com). |
| `PRUNE_BASE_URL` | Optional. Defaults to `https://api.withprune.com/v1`. Must be `https` on `withprune.com`. |
| `GEMINI_API_KEY` | Used when Prune is unset, and as a fallback if Prune cannot be reached. |
| `GEMINI_MODEL` | Optional. Defaults to `gemini-2.5-flash`. Only `gemini-*` model ids are accepted by the proxy. |
| `SARVAM_API_KEY` | Speech-to-text. Kui and Ho are not sent to Sarvam. |

Copy `.env.example` for local `netlify dev`. Do not commit a real `.env`.

## Privacy
- Recordings stay on the device unless the family exports a vault file or publishes a QR card.
- A sealed time capsule is stored and shared without its words, audio, or photo.
- Ask Grandma quotes the transcript. It does not write new memories and it does not clone a voice.
- The server proxy does not log prompts, keys, or audio.

## Sponsor tracks
- **Prune** — server proxy and the optional in-browser Prune key both call `https://api.withprune.com/v1`. Responses keep `prune_metadata` (tokens saved, cache hit, cost saved) and surface them in Settings.
- **ArgosX** — CSP (Google Fonts, this origin's functions, Gemini, Prune, Sarvam, `data:` and `blob:` media), HSTS, frame denial, nosniff, `strict-origin-when-cross-origin`, and a microphone permission limited to the site itself. Share and vault JSON are checked field by field.
