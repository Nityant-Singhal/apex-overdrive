# APEX OVERDRIVE — Built by Nityant Singhal

[![Play Live](https://img.shields.io/badge/▶_Play_Live-GitHub_Pages-e5b869?style=for-the-badge)](https://nityant-singhal.github.io/apex-overdrive/)
[![Cars](https://img.shields.io/badge/Hypercars-12_(D_→_S)-2ec5ff?style=for-the-badge)](#garage--12-hypercars)
[![Circuits](https://img.shields.io/badge/Circuits-6_Global_(12_Layouts)-22c55e?style=for-the-badge)](#global-circuits--5-game-modes)
[![Bundle](https://img.shields.io/badge/PWA_Bundle-0.67_MB-a855f7?style=for-the-badge)](#technical-highlights)
[![Tests](https://img.shields.io/badge/Tests-12%2F12_Passing-16a34a?style=for-the-badge)](#how-to-run-locally)

A sleek, **sub-100 MB cross-platform 3D arcade hypercar racing game & offline PWA** built with **TypeScript, Three.js, Vite, custom GLSL shaders, and procedural Web Audio** — zero external asset downloads, zero paywalls, zero fuel timers, playable on **laptop & mobile**!

> 🎮 **Play Live Now:** **[nityant-singhal.github.io/apex-overdrive](https://nityant-singhal.github.io/apex-overdrive/)** *(Installable on mobile via "Add to Home Screen" for full-screen offline play!)*

---

## Preview

### Golden Bay Sunset Race
![APEX OVERDRIVE Gameplay](screenshots/apex-gameplay.png)

### Game Highlights
| Main Menu & 3D Showroom | Circuits & Modes (6 Tracks × 5 Modes) |
|---|---|
| ![APEX OVERDRIVE Home](screenshots/apex-home.png) | ![APEX OVERDRIVE Circuits & Modes](screenshots/apex-circuits.png) |

| 12-Car Garage & Customization |
|---|
| ![APEX OVERDRIVE Garage](screenshots/apex-garage.png) |

---

## Key Features
- **Custom 60 Hz Spline-Hybrid Arcade Physics:** Hyperbolic acceleration curve, **Air Top Speed Bonus** (`+48` to `+75 km/h`), drift-to-charge nitro (`+16` to `+26/s`), **Floaty / Punch Drift**, steering speed-loss control, and off-track run-offs neutralized by **Blue Perfect Nitro**.
- **4-Tier Nitro & Shockwave FSM:**
  - **Yellow (Single Tap)** — Longest steady burn & activates the dynamic **Blue Perfect Zone**
  - **Blue (Perfect Nitro)** — Tap inside the cyan zone to cut steering drag & ignore off-road slowdown
  - **Orange (Double-Tap < 100%)** — High-accel burst ideal for ramps & steep climbs
  - **Shockwave (Double-Tap at 100%)** — Full-bar plasma energy dome, max burst, and **knockdown immunity**
- **Airborne Stunts & Combat:** Curved **Barrel-Roll ramps**, **Flat Launch ramps**, **360° Ground Spin / Airborne Flat Spin**, smart landing assist (`±65°`), wall-scrape/wallride sparks, Tier 1–5 knockdown priority, destructible props, and **12-car traffic pool** with **Near Miss** (`+12` nitro).
- **Dual Controls (Laptop + Mobile):** Switch anytime between **Manual** (Keyboard, Gamepad, Touch Pads, Gyro Tilt with calibration) and **TouchDrive** (semi-auto spline pathing with projected split-route branch icons!).
- **Dynamic Day / Sunset / Night / Dynamic Sky:** Smooth live atmospheric transitions with sky-dome gradients, fog, ambient lighting, and illuminated city towers.
- **100% Fair Offline Progression:** Zero fuel limits, zero microtransactions, 30-event Career mode, **15 Hz `Int16Array` quantized Ghost Replays** (`IndexedDB`), and **Base64 Save Export/Import** for instant Laptop ↔ Mobile sync.

---

## Garage — 12 Hypercars
Classes **D → S**, each with **8-stage upgrades** (Speed, Acceleration, Handling, Nitro), **16 metallic paints**, **4 GLSL finishes** (`GLOSS`, `METALLIC`, `MATTE`, `IRIDESCENT`), rim/caliper/underglow colors, and livery stripes:

| Class | Cars |
|---|---|
| **D** | *Veloce E-Pulse* (Starter), *Zenith Type-X*, *Vortex Aero R* |
| **C** | *Corsa Stradale*, *Kurokai GT-R*, *Tempesta Evo* |
| **B** | *Solaris V10*, *Valkyrie Track* |
| **A** | *Hyperion RS*, *Phantom Chimera* |
| **S** | *Sovereign W16*, *Aether Nemesis* |

---

## Global Circuits & 5 Game Modes
**6 Circuits** (playable **Normal & Reverse** = **12 layouts**):
- **Golden Bay** (San Francisco) — Sunset bay bridges & waterfront pier shortcuts
- **Giza Sands** (Cairo) — Desert dunes, temple tunnels & sandy Blue-Nitro bypasses
- **Himalayan Ridge** (High Peaks) — Glacial cliffs, ice caves & chasm leaps
- **Neon Pudong** (Shanghai) — Rain-slicked skyscrapers & elevated decks
- **Kyoto Harbor** (Kansai) — Twilight sakura S-curves & dockland alleys
- **Alpine Nightfall** (Northern Fjords) — Moonlit aurora sky & 450 km/h tunnel straights

**5 Race Modes:** `CLASSIC` • `TIME ATTACK` *(with personal-best Ghost Car)* • `KNOCKDOWN FRENZY` • `INTERCEPTOR PURSUIT` • `SLIPSTREAM`  
**Career:** 5 progressive Chapters × 6 events = **30 Career Events** with 3 challenge flags each.

---

## Controls
| Action | Laptop Keyboard | Mobile / TouchDrive |
|---|---|---|
| **Steer** | `A / D` or `← / →` *(Auto-Accel ON by default)* | Touch pads / Tilt / Route tap |
| **Drift / Brake** | Hold `S / ↓ / Space` | Hold `DRIFT / 360` pad |
| **360° Spin / Flat Spin** | Double-tap Brake (or `C`) | Double-tap `DRIFT / 360` pad |
| **Nitro / Perfect Nitro** | `Shift` (or `N`) | Tap `NITRO` pad |
| **Shockwave (at 100%)** | Double-tap `Shift` | Double-tap `NITRO` pad |
| **Cycle Camera / Pause** | `V` / `Esc` or `P` | HUD buttons |

---

## Technical Highlights
- **Ultra-Light Footprint:** Total production PWA build is **`0.67 MB`** (gzipped **`~179 KB`**) — strictly gated under **95 MB** by `tests/verify-build.mjs`.
- **Custom GLSL Shaders:** Procedural clearcoat Fresnel car paint (`IRIDESCENT` shift), animated plasma exhaust cones, Shockwave energy sphere, and atmospheric sky domes.
- **Procedural Web Audio & Adaptive Music:** 6-speed virtual gearbox with upshift backfire pops, turbo whine, tire screech, Shockwave sub-bass drop, and a **132 BPM 3-stem synthwave sequencer** (`GARAGE` / `RACE` / `OVERDRIVE`).
- **Automated Verification:** Headless **Vitest** physics & spline suite (`12/12` passing) + **GitHub Actions CI/CD** auto-deploying to GitHub Pages on every push to `main`.

---

## How to Run Locally
```bash
git clone https://github.com/Nityant-Singhal/apex-overdrive.git
cd apex-overdrive
npm install
npm run dev      # Start local server (http://localhost:5174)
npm test         # Run 12 Vitest physics & spline tests
npm run build    # Type-check + production PWA build into dist/
npm run verify   # Verify dist/ stays strictly under 95 MB
```

---

## Connect with the Creator
- **GitHub:** [github.com/Nityant-Singhal](https://github.com/Nityant-Singhal)
- **Instagram:** [@nityant.singhal](https://www.instagram.com/nityant.singhal/?hl=en)
- **More Games:** [PocketPlay Arcade](https://nityant-singhal.github.io/pocketplay/) • [Mob Rules 3D](https://nityant-singhal.github.io/mob-rules-3d/)

---
*Copyright © 2026 **Nityant Singhal**. All Rights Reserved.*
