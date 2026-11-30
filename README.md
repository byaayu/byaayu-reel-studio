# ByAayu AI Reel Studio — V1.0

Mobile-first, zero-cost automated Instagram Reel assembly studio built for Android Chrome browsers and hosted on Cloudflare Pages.

## Architecture
- `index.html` — Mobile-first multi-module UI (Dashboard, Script, Voice, Avatar, Video Maker, Settings)
- `css/style.css` — Dark Navy (`#101827`), Black (`#080808`), and Amber Gold (`#F59E0B`) responsive styling
- `js/storage.js` — Browser IndexedDB wrapper for offline-first project, avatar, and brand persistence
- `js/voice.js` — Android microphone recorder and Web Audio API voice + background music mixer
- `js/scenes.js` — Script-to-scene splitter, speaking duration estimator, and keyword highlighter
- `js/renderer.js` — 720×1280 (9:16) HTML5 Canvas + `captureStream()` + `MediaRecorder` renderer with Screen Wake Lock
- `js/app.js` — UI state controller connecting all modules

## Deployment (Cloudflare Pages)
1. Push repository to GitHub (`main` branch).
2. Connect GitHub repository to **Cloudflare Pages**.
3. Leave Build Command empty and set Build Output Directory to `/`.
4. Ensure HTTPS is active (required on Android Chrome for Microphone & Wake Lock APIs).

## V1 Scope & Constraints
- **Avatar Animation:** Image-based zoom/pan motion (realistic lip-sync reserved for V2).
- **Export Format:** Native browser `MediaRecorder` output (`.mp4` where supported, `.webm` fallback).
- **Recommended Video Length:** 15–45 seconds for optimal memory performance on Android devices.
- 
