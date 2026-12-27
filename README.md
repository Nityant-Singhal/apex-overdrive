# APEX OVERDRIVE (PWA)

A sub-100 MB cross-platform (laptop + mobile offline PWA) 3D arcade hypercar racing game built with **TypeScript, Three.js, Vite, custom GLSL shaders, and procedural Web Audio synthesis**. Zero external assets, zero paywalls, zero fuel timers.

---

## Key Systems

- **Custom 60 Hz Spline-Hybrid Arcade Physics (`src/physics/`)**
  - Hyperbolic acceleration curve, **Air Top Speed Bonus** (`+48` to `+75 km/h`), steering drag, drift refill (`+16` to `+26/s`), **Floaty / Punch Drift** bonus, and off-road slowdown neutralized by **Blue Perfect Nitro**.
- **4-Tier Nitro & Shockwave FSM**
  - `YELLOW` (single tap), `BLUE` (**Perfect Nitro** inside glowing cyan zone), `ORANGE` (double-tap `< 100%`), **`SHOCKWAVE`** (double-tap at full `100%` — knockdown aura & ram immunity), plus **Nitro-Brake Cancel**.
- **Airborne Stunts & Combat**
  - Curved **Barrel-Roll Ramps**, **Flat Launch Ramps**, **360° Ground Spin / Airborne Flat Spin**, smart landing assist (`±65°`), wall-scrape/wallride, Tier 1–5 knockdown priority, destructible props, and civilian traffic **Near Misses** (`+12` nitro).
- **Dual Controls (Laptop + Mobile)**
  - **Manual** (Keyboard, Gamepad, Touch Pads, Gyro Tilt with calibration) **AND TouchDrive** (semi-auto spline follower with 3D-to-2D projected split-route branch icons!).
- **12 Hypercars (`D → S` Class) & 6 Global Circuits (12 Layouts)**
  - *Golden Bay, Giza Sands, Himalayan Ridge, Neon Pudong, Kyoto Harbor, Alpine Nightfall* (Normal & Reverse), with **Day / Sunset / Night / Dynamic** atmosphere transitions.
  - 8-stage upgrades per stat, 16 paints, 4 finishes (`GLOSS`, `METALLIC`, `MATTE`, `IRIDESCENT`), rims, calipers, underglow & livery.
- **5 Modes + 30-Event Offline Career + Ghost Replays**
  - `CLASSIC`, `TIME ATTACK` (15 Hz `Int16Array` quantized ghosts stored in `IndexedDB`), `KNOCKDOWN FRENZY`, `INTERCEPTOR PURSUIT`, and `SLIPSTREAM`.
- **Procedural Audio & Adaptive 132 BPM Synthwave Music**
  - Virtual 6-speed gearbox with upshift backfire pops, turbo whine, tire screech, Shockwave sub-bass drop, and 3-stem dynamic soundtrack.
- **Cross-Device Save Transfer**
  - Export/Import Base64 save codes in Settings to sync garage & career between laptop and mobile with zero backend.

---

## Commands

```bash
npm install
npm run dev      # Local dev server (http://localhost:5174)
npm test         # Vitest deterministic physics & spline tests
npm run build    # Type-check + production PWA build into dist/
npm run verify   # Verify dist/ stays strictly under 95 MB
```
