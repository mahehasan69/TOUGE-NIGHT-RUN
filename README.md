# TOUGE: NIGHT RUN — v0.3.0

A browser-first Japanese mountain street-racing prototype built with Three.js.

## Current playable features
- Procedural mountain pass with hairpins, roadside trees, rocks and lamps
- Procedural sports car
- Arcade acceleration, braking, steering and handbrake drifting
- Chase camera with three camera distances (`C`)
- Free Drive, Drift Challenge and Street Race session selections
- Drift score, speedometer and session timer
- Keyboard and touch controls
- Cinematic Photo Studio with orbit camera, zoom, lens toggle, exposure adjustment and PNG export
- Neon Minato city blocks, emissive window textures, wet-look reflective asphalt and colored street lighting
- Five moving AI traffic vehicles, including a faster rival car in Street Race mode
- Reduced renderer pixel ratio and shared window texture for mobile performance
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
- P: enter / exit Photo Studio
- In Photo Studio: drag to orbit, scroll to zoom, B to toggle lens, + / - to adjust exposure, R to reset, H to hide controls
- Save PNG exports the current camera view

On touch screens, use the on-screen steering, gas, brake and drift buttons.

## Architecture / next milestones
1. Replace arcade handling with a Rapier-backed vehicle controller (suspension, tire forces and collisions).
2. Add optimized GLB vehicle assets and a real garage/customization system.
3. Add checkpoints, AI opponent and race timing.
4. Add photo mode, lighting presets and screenshot export.
5. Add mobile performance tiers, PWA install support and Android packaging.

The current vehicle and environment are procedural low-poly city and vehicle assets. Photo Studio is a camera and screenshot mode; it does not yet replace the arcade vehicle controller with realistic tire and suspension physics. This is a playable foundation, not a finished realistic simulator.