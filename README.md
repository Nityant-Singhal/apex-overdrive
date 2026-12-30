<p align="center">
  <img src="screenshots/banner.svg" alt="APEX OVERDRIVE — 3D Arcade Hypercar Racing PWA" width="100%" />
</p>

<p align="center">
  <a href="https://nityant-singhal.github.io/apex-overdrive/"><img src="https://img.shields.io/badge/▶_Play_Live-E5B869?style=for-the-badge&logoColor=050814" alt="Play Live" /></a>
  <img src="https://img.shields.io/badge/12_Hypercars_(D_→_S)-0F172A?style=for-the-badge&color=0F172A" alt="12 Hypercars" />
  <img src="https://img.shields.io/badge/6_Circuits_(12_Layouts)-0F172A?style=for-the-badge&color=0F172A" alt="6 Circuits" />
  <img src="https://img.shields.io/badge/0.67_MB_Offline_PWA-0F172A?style=for-the-badge&color=0F172A" alt="0.67 MB PWA" />
  <img src="https://img.shields.io/badge/Tests-12%2F12_Passing-16A34A?style=for-the-badge" alt="12/12 Tests Passing" />
</p>

<p align="center">
  A sleek, zero-paywall <strong>3D arcade hypercar racing game &amp; offline PWA</strong> built with <strong>TypeScript, Three.js, Vite, custom GLSL shaders, and procedural Web Audio</strong> — zero external assets, playable on <strong>laptop &amp; mobile</strong>.
</p>

---

## Gallery

<p align="center">
  <img src="screenshots/apex-gameplay.png" alt="Golden Bay Sunset Race Gameplay" width="96%" />
  <br/><sub><strong>Golden Bay — Sunset Race</strong> · 4-tier nitro, ramps &amp; arcade spline physics</sub>
</p>

<table>
  <tr>
    <td width="50%" align="center">
      <img src="screenshots/apex-home.png" alt="APEX OVERDRIVE Main Menu & 3D Showroom" width="100%" />
      <br/><sub><strong>Main Menu &amp; 3D Showroom</strong></sub>
    </td>
    <td width="50%" align="center">
      <img src="screenshots/apex-circuits.png" alt="Circuits & Modes — 6 Tracks x 5 Modes" width="100%" />
      <br/><sub><strong>Circuits &amp; Modes</strong> · 6 global tracks × 5 modes</sub>
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <img src="screenshots/apex-garage.png" alt="12-Car Garage & Customization" width="84%" />
      <br/><sub><strong>12-Car Garage &amp; Customization</strong> · 16 paints, 4 GLSL finishes, rims, calipers &amp; underglow</sub>
    </td>
  </tr>
</table>

---

## Highlights

- **Custom 60 Hz Spline-Hybrid Physics** — Hyperbolic acceleration, **Air Top Speed Bonus** (`+48` to `+75 km/h`), drift-to-charge nitro, **Floaty / Punch Drift**, and Blue Perfect Nitro off-road immunity.
- **4-Tier Nitro & Shockwave FSM** — Yellow (steady burn) → Blue (Perfect Nitro) → Orange (high-accel burst) → **Shockwave** (full-bar plasma dome & knockdown immunity).
- **Airborne Stunts & Traffic** — Barrel-roll ramps, flat launch ramps, 360° spins, wallride sparks, Tier 1–5 knockdown priority, and 12-car traffic with Near Miss bonuses.
- **Dual Controls** — Switch anytime between **Manual** (Keyboard, Gamepad, Touch, Gyro Tilt) and **TouchDrive** (semi-auto spline routing with branch icons).
- **Dynamic Skies & Fair Progression** — Day / Sunset / Night transitions, 30 Career events, 15 Hz quantized **Ghost Replays** (`IndexedDB`), and Base64 Save Export/Import.

---

## Garage — 12 Hypercars

| Class | Cars |
| :--- | :--- |
| **D** | *Veloce E-Pulse* (Starter), *Zenith Type-X*, *Vortex Aero R* |
| **C** | *Corsa Stradale*, *Kurokai GT-R*, *Tempesta Evo* |
| **B** | *Solaris V10*, *Valkyrie Track* |
| **A** | *Hyperion RS*, *Phantom Chimera* |
| **S** | *Sovereign W16*, *Aether Nemesis* |

---

## Global Circuits & Modes

**6 Circuits** *(Normal & Reverse = 12 layouts)*: **Golden Bay** · **Giza Sands** · **Himalayan Ridge** · **Neon Pudong** · **Kyoto Harbor** · **Alpine Nightfall**

**5 Race Modes**: `CLASSIC` · `TIME ATTACK` *(Ghost Car)* · `KNOCKDOWN FRENZY` · `INTERCEPTOR PURSUIT` · `SLIPSTREAM`

---

## Controls

| Action | Laptop Keyboard | Mobile / TouchDrive |
| :--- | :--- | :--- |
| **Steer** | `A / D` or `← / →` *(Auto-Accel ON)* | Touch pads / Tilt / Route tap |
| **Drift / Brake** | Hold `S / ↓ / Space` | Hold `DRIFT / 360` pad |
| **360° Spin / Flat Spin** | Double-tap Brake (or `C`) | Double-tap `DRIFT / 360` pad |
| **Nitro / Perfect Nitro** | `Shift` (or `N`) | Tap `NITRO` pad |
| **Shockwave (at 100%)** | Double-tap `Shift` | Double-tap `NITRO` pad |
| **Camera / Pause** | `V` / `Esc` or `P` | HUD buttons |

---

## Technical Highlights

- **Ultra-Light Build** — `0.67 MB` total PWA (`~179 KB` gzipped), strictly gated under `95 MB` by `tests/verify-build.mjs`.
- **Custom GLSL & Audio** — Fresnel clearcoat car paint, animated plasma exhaust, Shockwave dome, 6-speed gearbox synth, and a 132 BPM 3-stem synthwave sequencer.
- **Verified CI/CD** — Headless **Vitest** suite (`12/12` passing) + auto-deploy to GitHub Pages via GitHub Actions.

```bash
git clone https://github.com/Nityant-Singhal/apex-overdrive.git
cd apex-overdrive
npm install
npm run dev      # http://localhost:5174
npm test         # 12 Vitest physics & spline tests
npm run build    # Type-check + production PWA build
npm run verify   # Enforce bundle size budget
```

---

<p align="center">
  <a href="https://github.com/Nityant-Singhal"><img src="https://img.shields.io/badge/GitHub-Nityant--Singhal-0F172A?style=flat-square&logo=github" alt="GitHub" /></a>
  <a href="https://www.instagram.com/nityant.singhal/?hl=en"><img src="https://img.shields.io/badge/Instagram-@nityant.singhal-0F172A?style=flat-square&logo=instagram&logoColor=F472B6" alt="Instagram" /></a>
  <a href="https://nityant-singhal.github.io/pocketplay/"><img src="https://img.shields.io/badge/More-PocketPlay_Arcade-0F172A?style=flat-square" alt="PocketPlay" /></a>
  <a href="https://nityant-singhal.github.io/mob-rules-3d/"><img src="https://img.shields.io/badge/More-Mob_Rules_3D-0F172A?style=flat-square" alt="Mob Rules 3D" /></a>
</p>

<p align="center"><sub>Copyright © 2026 <strong>Nityant Singhal</strong>. All Rights Reserved.</sub></p>
