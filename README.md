# GravityX

A cute, colorful one-tap gravity-flip arcade game built for **YouTube Playables**.

## How to Play
- **Tap / Click / `Space` / `↑` / `↓` / `W` / `S`**: Flip gravity instantly (even mid-air!).
- **Dodge** candy pillars, floating jelly blocks, moving gates, and spinning macaron bumpers.
- **Near-Miss Combos**: Zipping close to obstacles triggers **CLOSE! / SWOOSH! / WOW!** bonuses and builds your combo up to **FEVER x5** (rainbow aura + double stars + pitch-lifted music!).
- **Collect Gold Stars** to unlock 6 cute mascot skins (**Pip, Mochi, Yuzu, Matcha, Taro, Nova**).
- **Bubble Shields** protect you from 1 bonk.
- **Rainbow Boost Rings** award huge combo-multiplied bonus points.
- **`Esc` / `P`**: Pause / resume or close open modals (never calls `preventDefault()` on `Esc`, preserving browser fullscreen exit).

## Folder Structure
```text
01-gravityx/
├── index.html          # Shell + YouTube Playables SDK script + accessible overlays
├── styles.css          # Responsive candy UI (≥48dp targets, zero scrollbars)
├── js/
│   ├── yt-sdk.js       # YouTube Playables SDK wrapper + localStorage fallback
│   ├── skins.js        # 6 procedural vector mascot skins
│   ├── audio.js        # Procedural Web Audio BGM + SFX synthesizer
│   └── game.js         # Game engine, physics, patterns, biomes, attract mode
└── assets/
    ├── icon-512.png       # Store icon (1:1)
    ├── thumbnail-16x9.png # Cover thumbnail (16:9)
    └── audio/             # Original BGM loop + 15 SFX MP3s (~316 KB total)
```

## YouTube Playables Certification Checklist
- [x] Loads `https://www.youtube.com/game_api/v1` **before** game scripts.
- [x] Calls `ytgame.game.firstFrameReady()` immediately after first canvas render.
- [x] Calls `ytgame.game.gameReady()` when the start screen is interactive.
- [x] Respects `ytgame.system.isAudioEnabled()` & `onAudioEnabledChange()`.
- [x] Handles `ytgame.system.onPause()` & `onResume()` with clear **PAUSED** modal.
- [x] Sends integer scores via `ytgame.engagement.sendScore({ value })`.
- [x] Persists best score, stars, skins, and settings via `saveData()` / `loadData()` (<< 3 MiB).
- [x] Zero external fonts, CDNs, ads, quit buttons, or external links.
- [x] Works seamlessly in portrait (`9:16`), square (`1:1`), and landscape (`16:9`) without scrollbars or orientation locks.
- [x] Separate **Music**, **Sound FX**, and **Haptics** toggles.
- [x] Initial bundle size is tiny (~60 KB code + assets, well under the 15–30 MiB limit).

## Local Testing & Packaging
1. Serve `01-gravityx/` locally (e.g. `npx serve .` or VS Code Live Server) and open in desktop and mobile device emulation.
2. Validate using Google's official **YouTube Playables Test Suite** before submission.
3. Zip the **contents** of `01-gravityx/` (`index.html`, `styles.css`, `js/`, and `assets/audio/` — so `index.html` sits at the root of the zip) when uploading. Upload `assets/icon-512.png` and `assets/thumbnail-16x9.png` in the YouTube Playables portal metadata fields.
