#!/usr/bin/env node

/**
 * Generates all 2D game assets using the OpenAI Images API (GPT-Image-2).
 *
 * Usage:
 *   OPENAI_API_KEY=... node scripts/generate-gpt-image-assets.mjs
 */

import fs from 'node:fs/promises';
import path from 'node:path';

const API_KEY = process.env.OPENAI_API_KEY;
const MODEL = 'gpt-image-2';
const OUTPUT_DIR = path.resolve('public/assets');

const ASSET_PROMPTS = [
  {
    file: 'player-gunslinger.png',
    size: '1024x1024',
    prompt:
      'Top-down 2D sprite for a nimble dungeon gunslinger hero, cel shaded, transparent background, blue cloak, compact pistol, readable silhouette, game-ready asset.'
  },
  {
    file: 'iron-overseer-boss.png',
    size: '1024x1024',
    prompt:
      'Top-down 2D sprite for a bullet-hell dungeon boss, iron automaton with red/orange armor core, menacing eyes, transparent background, clean edges, game-ready.'
  },
  {
    file: 'player-bullet.png',
    size: '512x512',
    prompt:
      'Top-down 2D projectile sprite, cyan magical bullet, glowing center, transparent background, clean icon style.'
  },
  {
    file: 'enemy-bullet.png',
    size: '512x512',
    prompt:
      'Top-down 2D projectile sprite, dangerous red-orange bullet orb with bright core, transparent background, game-ready icon style.'
  },
  {
    file: 'roll-effect.png',
    size: '512x512',
    prompt:
      'Top-down 2D dodge roll FX ring, arcane blue circular motion trails, transparent background, stylized VFX sprite.'
  },
  {
    file: 'arena-floor.png',
    size: '1536x1024',
    prompt:
      'Top-down 2D dungeon boss room floor texture, dark stone tiles with subtle cracks and decorative border arena, no characters.'
  }
];

async function createImage(prompt, size) {
  const response = await fetch('https://api.openai.com/v1/images/generations', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${API_KEY}`
    },
    body: JSON.stringify({
      model: MODEL,
      prompt,
      size
    })
  });

  if (!response.ok) {
    throw new Error(`OpenAI Images API error ${response.status}: ${await response.text()}`);
  }

  const payload = await response.json();
  return payload.data[0].b64_json;
}

async function main() {
  if (!API_KEY) {
    throw new Error('OPENAI_API_KEY is required.');
  }

  await fs.mkdir(OUTPUT_DIR, { recursive: true });

  for (const asset of ASSET_PROMPTS) {
    const b64 = await createImage(asset.prompt, asset.size);
    const filePath = path.join(OUTPUT_DIR, asset.file);
    await fs.writeFile(filePath, Buffer.from(b64, 'base64'));
    console.log(`Generated ${asset.file}`);
  }

  console.log('\nDone. Update src/App.js image paths from .svg to .png if needed.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
