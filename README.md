# TOUGE: NIGHT RUN — v0.1.0

A browser-first Japanese mountain street-racing prototype built with Three.js.

## Current playable features
- Procedural mountain pass with hairpins, roadside trees, rocks and lamps
- Procedural sports car
- Arcade acceleration, braking, steering and handbrake drifting
- Chase camera with three camera distances (`C`)
- Free Drive, Drift Challenge and Street Race session selections
- Drift score, speedometer and session timer
- Keyboard and touch controls
- Responsive pit-lane start menu and pause menu

## Run locally
Requires Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

## Build for deployment
```bash
npm run build
```
Upload the generated `dist/` folder to Cloudflare Pages, or connect this repository to Pages and use:
- Build command: `npm run build`
- Build output directory: `dist`

## Controls
- W / ↑: accelerate
- S / ↓: brake / reverse
- A,D / ←,→: steer
- Space / Shift: handbrake drift
- C: cycle chase camera
- Esc: pause

On touch screens, use the on-screen steering, gas, brake and drift buttons.

## Architecture / next milestones
1. Replace arcade handling with a Rapier-backed vehicle controller (suspension, tire forces and collisions).
2. Add optimized GLB vehicle assets and a real garage/customization system.
3. Add checkpoints, AI opponent and race timing.
4. Add photo mode, lighting presets and screenshot export.
5. Add mobile performance tiers, PWA install support and Android packaging.

The current vehicle and environment are procedural placeholders. This is a playable foundation, not a finished realistic simulator.