# Gungeon-Style Boss Battle (Browser)

A fully playable bullet-hell boss fight built with React + Canvas.

## Controls
- **Move:** `WASD` or Arrow Keys
- **Shoot toward cursor:** Hold Left Mouse Button
- **Dodge roll (invincible):** `Space`

## Gameplay
- You fight a single boss with spread + radial bullet patterns.
- Rolling grants temporary invincibility frames and a burst of speed.
- HUD shows player HP, boss HP, score, and roll cooldown readiness.

## Asset generation with GPT-Image-2
This repository includes a script that generates all 2D assets via OpenAI Images API using **`gpt-image-2`**:

```bash
OPENAI_API_KEY=your_key node scripts/generate-gpt-image-assets.mjs
```

Generated files are written into `public/assets/`.

> Note: the project currently includes SVG fallback assets in `public/assets/` so the game runs immediately without API access.

## Run
```bash
npm start
```

## Build
```bash
npm run build
```
