/**
 * Fetch ClariFi card images and write persistent WebP assets.
 *
 * Only the three permitted catalogue columns are selected from the source file.
 * Original PNG bytes stay in memory and are never written to disk. PostgreSQL
 * receives the resulting asset references through import-credit-card-images.py.
 */

import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const PERMITTED_COLUMNS = ["Card Name", "Issuer", "Link"];
const DISABLED_LINK = "Temporarily disabled";
const IMAGE_HOST = "clarifi.money";
const USER_AGENT = "DurzaBot/1.0 (+https://durza.in)";
const MAX_BYTES = 5 * 1024 * 1024;
const TIMEOUT_MS = 15_000;
const RETRIES = 2;
const CONCURRENCY = 4;
const GAP_MS = 200;
const ALLOWED_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
const DEFAULT_SOURCE =
  "/home/harsh-bansal/Downloads/clarifi_card-links_R9SVRZE3_2026-11-29.csv";
const ASSET_DIR = path.join(process.cwd(), "public", "media", "credit-cards");

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n") {
      row.push(field.replace(/\r$/, ""));
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }
  if (field || row.length) {
    row.push(field.replace(/\r$/, ""));
    rows.push(row);
  }
  return rows;
}

export function permittedRows(text) {
  const [header = [], ...data] = parseCsv(text);
  const missing = PERMITTED_COLUMNS.filter((name) => !header.includes(name));
  if (missing.length) throw new Error(`missing permitted columns: ${missing.join(", ")}`);
  const indexes = Object.fromEntries(
    PERMITTED_COLUMNS.map((name) => [name, header.indexOf(name)]),
  );
  return data
    .map((row) => ({
      name: (row[indexes["Card Name"]] ?? "").trim(),
      issuer: (row[indexes["Issuer"]] ?? "").trim(),
      link: (row[indexes["Link"]] ?? "").trim(),
    }))
    .filter((row) => row.name && row.issuer);
}

export function slugify(value) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function slugVariants(name) {
  if (!name.includes("+")) return [slugify(name)];
  return [
    slugify(name.replaceAll("+", "")),
    slugify(name.replaceAll("+", "plus")),
  ];
}

/**
 * A plus card and a plain card can collapse to the same base slug. In that
 * case try the explicit `plus` spelling first so both cards keep a distinct
 * asset; the remove variant remains the fallback.
 */
export function variantsForRow(row, plainSlugs) {
  const variants = slugVariants(row.name);
  if (!row.name.includes("+")) return variants;
  return plainSlugs.has(variants[0]) ? [variants[1], variants[0]] : variants;
}

export function imageUrl(slug) {
  return `https://${IMAGE_HOST}/cards/${slug}.png`;
}

function isValidImageUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && parsed.hostname === IMAGE_HOST;
  } catch {
    return false;
  }
}

async function fetchImage(url) {
  let lastReason = "fetch-failed";
  for (let attempt = 0; attempt <= RETRIES; attempt += 1) {
    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(TIMEOUT_MS),
        headers: { "user-agent": USER_AGENT, accept: [...ALLOWED_TYPES].join(", ") },
      });
      if (response.status === 404) return { ok: false, reason: "not-found" };
      if (!response.ok) {
        lastReason = `http-${response.status}`;
        continue;
      }
      const type = (response.headers.get("content-type") ?? "").split(";")[0].toLowerCase();
      if (!ALLOWED_TYPES.has(type)) return { ok: false, reason: "unsupported-type" };
      const declared = Number(response.headers.get("content-length") ?? 0);
      if (declared > MAX_BYTES) return { ok: false, reason: "too-large" };
      const chunks = [];
      let total = 0;
      for await (const chunk of response.body) {
        total += chunk.byteLength;
        if (total > MAX_BYTES) return { ok: false, reason: "too-large" };
        chunks.push(chunk);
      }
      if (!total) return { ok: false, reason: "empty-body" };
      return { ok: true, buffer: Buffer.concat(chunks), type };
    } catch (error) {
      lastReason =
        error?.name === "TimeoutError" || error?.name === "AbortError"
          ? "timeout"
          : "fetch-failed";
    }
  }
  return { ok: false, reason: lastReason };
}

async function resize(buffer, width) {
  return sharp(buffer)
    .resize({ width, withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer();
}

export function uniqueAssetSlug(base, used) {
  if (!used.has(base)) {
    used.add(base);
    return base;
  }
  let counter = 2;
  while (used.has(`${base}-${counter}`)) counter += 1;
  const slug = `${base}-${counter}`;
  used.add(slug);
  return slug;
}

export async function processRow(
  row,
  { write, variants = slugVariants(row.name), assetSlug = variants[0] },
) {
  const base = {
    slug: assetSlug,
    cardName: row.name,
    issuer: row.issuer,
  };
  if (row.link === DISABLED_LINK) {
    return { ...base, status: "missing", failureReason: "disabled-link" };
  }
  for (const imageSlug of variants) {
    const url = imageUrl(imageSlug);
    if (!isValidImageUrl(url)) {
      return { ...base, status: "invalid", failureReason: "invalid-image-host" };
    }
    const fetched = await fetchImage(url);
    if (!fetched.ok) continue;
    try {
      const large = await resize(fetched.buffer, 640);
      const small = await resize(fetched.buffer, 320);
      const metadata = await sharp(large).metadata();
      const asset640Path = `/media/credit-cards/${assetSlug}-640.webp`;
      const asset320Path = `/media/credit-cards/${assetSlug}-320.webp`;
      if (write) {
        await mkdir(ASSET_DIR, { recursive: true });
        await writeFile(path.join(process.cwd(), "public", `${asset640Path}`), large);
        await writeFile(path.join(process.cwd(), "public", `${asset320Path}`), small);
      }
      return {
        ...base,
        status: "ready",
        sourceUrl: url,
        asset640Path,
        asset320Path,
        width: metadata.width ?? null,
        height: metadata.height ?? null,
        fileSizeBytes: large.byteLength,
        checksumSha256: createHash("sha256").update(large).digest("hex"),
        fetchedAt: new Date().toISOString(),
      };
    } catch {
      return { ...base, status: "invalid", failureReason: "processing-failed" };
    }
  }
  return { ...base, status: "missing", failureReason: "not-found" };
}

async function main() {
  const args = process.argv.slice(2);
  const value = (flag, fallback) => {
    const index = args.indexOf(flag);
    return index >= 0 ? args[index + 1] : fallback;
  };
  const source = value("--source", DEFAULT_SOURCE);
  const out = value("--out", "/tmp/opencode/credit-card-images.json");
  const write = !args.includes("--dry-run");
  const limitArg = Number(value("--limit", "0"));
  let rows = permittedRows(await readFile(source, "utf8")).filter(
    (row) => row.link !== DISABLED_LINK,
  );
  if (limitArg > 0) rows = rows.slice(0, limitArg);

  const plainSlugs = new Set(
    rows.filter((row) => !row.name.includes("+")).map((row) => slugify(row.name)),
  );
  const usedAssetSlugs = new Set();
  const assetSlugs = rows.map((row) =>
    uniqueAssetSlug(variantsForRow(row, plainSlugs)[0], usedAssetSlugs),
  );
  const results = new Array(rows.length);
  let cursor = 0;
  let nextStart = Date.now();
  const worker = async () => {
    while (cursor < rows.length) {
      const index = cursor;
      cursor += 1;
      const start = Math.max(Date.now(), nextStart);
      nextStart = start + GAP_MS;
      if (start > Date.now()) await new Promise((resolve) => setTimeout(resolve, start - Date.now()));
      results[index] = await processRow(rows[index], {
        write,
        variants: variantsForRow(rows[index], plainSlugs),
        assetSlug: assetSlugs[index],
      });
    }
  };
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, rows.length) }, worker));

  await mkdir(path.dirname(out), { recursive: true });
  await writeFile(out, `${JSON.stringify(results, null, 2)}\n`, "utf8");
  const summary = results.reduce((counts, result) => {
    counts[result.status] = (counts[result.status] ?? 0) + 1;
    if (result.failureReason) {
      counts[result.failureReason] = (counts[result.failureReason] ?? 0) + 1;
    }
    return counts;
  }, {});
  console.log(`mode=${write ? "write" : "dry-run"} cards=${rows.length}`);
  console.log(JSON.stringify(summary));
  console.log(`metadata=${out}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  await main();
}
