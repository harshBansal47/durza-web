/**
 * Derive quiet, deterministic tints from the committed card artwork.
 *
 * Reads `public/media/credit-cards/*-640.webp`, samples a 32x20 downsample and
 * writes `lib/credit-card-accents.json`. The JSON is static build input: no
 * runtime image decoding and no remote request is involved.
 */

import { readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const ASSET_DIR = path.join(process.cwd(), "public", "media", "credit-cards");
const OUTPUT_FILE = path.join(process.cwd(), "lib", "credit-card-accents.json");
const SAMPLE_WIDTH = 32;
const SAMPLE_HEIGHT = 20;
const NEUTRAL_HEX = "#6b7280";

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function rgbToHsl(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;
  const l = (max + min) / 2;
  if (delta === 0) return { h: 0, s: 0, l };
  const s = delta / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (max === rn) h = ((gn - bn) / delta) % 6;
  else if (max === gn) h = (bn - rn) / delta + 2;
  else h = (rn - gn) / delta + 4;
  h *= 60;
  if (h < 0) h += 360;
  return { h, s, l };
}

function hslToHex(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const toHex = (value) =>
    Math.round(clamp(value + m, 0, 1) * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function accentFromPixels(data) {
  let valid = 0;
  let coloured = 0;
  let weightSum = 0;
  let redSum = 0;
  let greenSum = 0;
  let blueSum = 0;

  for (let i = 0; i < data.length; i += 4) {
    const alpha = data[i + 3];
    if (alpha < 160) continue;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    if (min >= 245 || max <= 30) continue;
    valid += 1;
    const hsl = rgbToHsl(r, g, b);
    if (hsl.s < 0.05) continue;
    coloured += 1;
    const weight = 0.2 + hsl.s;
    weightSum += weight;
    redSum += r * weight;
    greenSum += g * weight;
    blueSum += b * weight;
  }

  if (!weightSum || coloured / Math.max(valid, 1) < 0.05) {
    return { hex: NEUTRAL_HEX, tone: "dark" };
  }

  const r = redSum / weightSum;
  const g = greenSum / weightSum;
  const b = blueSum / weightSum;
  const hsl = rgbToHsl(r, g, b);
  const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return {
    hex: hslToHex(hsl.h, clamp(hsl.s, 0.1, 0.34), clamp(hsl.l, 0.7, 0.86)),
    tone: luminance < 0.45 ? "dark" : "light",
  };
}

async function buildAccents() {
  const files = (await readdir(ASSET_DIR))
    .filter((name) => name.endsWith("-640.webp"))
    .sort();

  const entries = [];
  for (const file of files) {
    const image = sharp(path.join(ASSET_DIR, file));
    const metadata = await image.metadata();
    const sampled = await image
      .clone()
      .rotate()
      .resize(SAMPLE_WIDTH, SAMPLE_HEIGHT, {
        fit: "contain",
        background: { r: 255, g: 255, b: 255, alpha: 0 },
      })
      .ensureAlpha()
      .raw()
      .toBuffer();
    const accent = accentFromPixels(sampled);
    const slug = file.slice(0, -"-640.webp".length);
    entries.push([
      slug,
      {
        ...accent,
        orientation: metadata.height && metadata.width && metadata.height > metadata.width ? "portrait" : "landscape",
      },
    ]);
  }

  const output = Object.fromEntries(entries.sort(([a], [b]) => a.localeCompare(b)));
  await writeFile(OUTPUT_FILE, `${JSON.stringify(output, null, 2)}\n`, "utf8");
  process.stdout.write(`Wrote ${entries.length} accents to ${path.relative(process.cwd(), OUTPUT_FILE)}\n`);
}

buildAccents().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
