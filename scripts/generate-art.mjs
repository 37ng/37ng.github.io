import { mkdir, readdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const SRC_DIR = "art-src";
const OUT_DIR = "src/posts";
const DEFAULT_SIZES = [2560];
const DEFAULT_QUALITY = 90;
const MASTERS = /\.(png|jpe?g|tiff?|webp)$/i;

function parseArgs(argv) {
  const names = [];
  let quality = DEFAULT_QUALITY;
  let sizes = DEFAULT_SIZES;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--quality") {
      quality = Number(argv[(i += 1)]);
    } else if (arg === "--sizes") {
      sizes = argv[(i += 1)]
        .split(",")
        .map((value) => Number(value.trim()))
        .filter(Boolean);
    } else if (arg.startsWith("--")) {
      throw new Error(`unknown flag: ${arg}`);
    } else {
      names.push(arg);
    }
  }

  if (!Number.isFinite(quality) || quality < 1 || quality > 100) {
    throw new Error(`--quality must be 1..100, got ${quality}`);
  }
  if (sizes.length === 0) throw new Error("--sizes needs at least one width");

  return { names, quality, sizes };
}

const kb = (bytes) => `${Math.round(bytes / 1024)} KB`;

function outPath(name) {
  const [slug, ...rest] = name.split("/");
  if (rest.length === 0) {
    throw new Error(
      `${name}: a master must sit in a post folder, e.g. art-src/<slug>/${slug}.png`,
    );
  }
  return path.join(OUT_DIR, slug, "assets", ...rest);
}

const { names, quality, sizes } = parseArgs(process.argv.slice(2));

const entries = (await readdir(SRC_DIR, { recursive: true }))
  .map((file) => file.split(path.sep).join("/"))
  .filter((file) => {
    if (!MASTERS.test(file)) return false;
    if (names.length === 0) return true;
    const stem = file.replace(MASTERS, "");
    return names.some((name) => name === stem || name === path.basename(stem));
  });

if (entries.length === 0) {
  console.error(
    names.length > 0
      ? `no master in ${SRC_DIR}/ matching: ${names.join(", ")}`
      : `no masters in ${SRC_DIR}/`,
  );
  process.exit(1);
}

console.log(`webp q${quality} · widths ${sizes.join(", ")}`);

for (const file of entries) {
  const name = file.replace(MASTERS, "");
  const source = path.join(SRC_DIR, file);
  await mkdir(path.dirname(outPath(name)), { recursive: true });
  const master = await stat(source);
  console.log(`\n${name}  (master ${kb(master.size)})`);

  for (const width of sizes) {
    const buffer = await sharp(source)
      .resize({ width, withoutEnlargement: true })
      .webp({ quality })
      .toBuffer();

    const out = outPath(
      sizes.length === 1 ? `${name}.webp` : `${name}-${width}.webp`,
    );
    await writeFile(out, buffer);
    console.log(`  ${out}  ${kb(buffer.length)}`);
  }
}
