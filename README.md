# FRACTURED

A 3D anime action RPG built with React Three Fiber.

Kael has a dual personality. **Rage** is reckless, loud and protective. **Sorrow** is quiet, gentle and full of grief. Switch between them mid-combo, and when they finally agree, Kael becomes **Harmony**.

## Features

- **Story campaign:** six chapters, from Lantern Crossing to Convergence, with cinematics.
- **Expedition:** replayable hunts across five living regions (Lantern Crossing, Moon Garden, Crimson Shrine, The Forgotten Station, Glass Sanctuary).
- **Titan Raid:** a 3-phase boss fight against the Shattered Seraph on Normal, Hard or Nightmare.
- **Warden Haven:** a creature-free home village to explore and restore.
- **Gear:** the Echo Katana and other weapons, Memory Fragments, Echo Imprints and techniques.

## Controls

| Input | Action |
|---|---|
| W A S D / arrow keys | Move |
| Left click | Attack combo |
| Right click / Shift | Heavy attack |
| Space | Dodge |
| Q | Switch personality (Emotional Counter during an enemy wind-up) |
| E / R | Rupture / Frenzy (Rage), Sanctuary / Lament (Sorrow) |
| T | Convergence |
| F | Interact |
| Esc | Pause menu |

Touch controls are supported on mobile.

## Run locally

Requires Node.js 20 or newer.

```bash
npm install
npm run dev
```

Then open the URL Vite prints (usually http://localhost:5173).

To make a production build:

```bash
npm run build
npm run preview
```

## Tech

React 19, three.js, @react-three/fiber, @react-three/drei, @react-three/rapier (physics) and @react-three/postprocessing. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for licenses.
