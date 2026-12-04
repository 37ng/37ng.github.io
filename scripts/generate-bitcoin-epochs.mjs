#!/usr/bin/env node
import { access, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const OUT = fileURLToPath(
  new URL("../src/posts/2-bitcoin/data/epochs.json", import.meta.url),
);
const HALVING_INTERVAL = 210000;
const INITIAL_SUBSIDY_BTC = 50;

async function getJson(url) {
  const res = await fetch(url, { headers: { accept: "application/json" } });
  if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
  return res.json();
}

async function getText(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
  return res.text();
}

async function blockTimestamp(height) {
  const hash = await getText(
    `https://mempool.space/api/block-height/${height}`,
  );
  const block = await getJson(`https://mempool.space/api/block/${hash.trim()}`);
  return block.timestamp;
}

function parseCsv(text) {
  return text
    .trim()
    .split("\n")
    .map((line) => {
      const [stamp, value] = line.split(",");
      return { at: Date.parse(stamp + "Z") / 1000, value: Number(value) };
    });
}

async function fetchSeries(chart) {
  const csv = await getText(
    `https://api.blockchain.info/charts/${chart}?timespan=all&format=csv&sampled=false`,
  );
  return parseCsv(csv);
}

function meanInRange(series, start, end) {
  const rows = series.filter((row) => row.at >= start && row.at < end);
  if (rows.length === 0) return 0;
  return rows.reduce((sum, row) => sum + row.value, 0) / rows.length;
}

function sumInRange(series, start, end) {
  return series
    .filter((row) => row.at >= start && row.at < end)
    .reduce((sum, row) => sum + row.value, 0);
}

async function readExistingEpochs() {
  try {
    const parsed = JSON.parse(await readFile(OUT, "utf8"));
    return Array.isArray(parsed) ? parsed : parsed.epochs;
  } catch {
    return [];
  }
}

async function fileExists(path) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

async function main() {
  const tipHeight = Number(
    (await getText("https://mempool.space/api/blocks/tip/height")).trim(),
  );

  const finishedCount = Math.floor(tipHeight / HALVING_INTERVAL);

  const onFile = await readExistingEpochs();
  const stale = onFile.some(
    (epoch) =>
      typeof epoch.avgBtcUsd !== "number" ||
      typeof epoch.usBigMacUsd === "number",
  );
  const existing = stale ? [] : onFile;
  if (stale) console.log("rebuilding: rows on file predate the current schema");

  if (existing.length >= finishedCount) {
    console.log(
      `up to date: ${existing.length} finished epochs on file, tip #${tipHeight} implies ${finishedCount}`,
    );
    return;
  }

  const boundaryHeights = Array.from(
    { length: finishedCount - existing.length + 1 },
    (_, k) => (existing.length + k) * HALVING_INTERVAL,
  );
  const boundaryTimes = await Promise.all(boundaryHeights.map(blockTimestamp));

  const [fees, difficulty, marketPrice] = await Promise.all([
    fetchSeries("transaction-fees"),
    fetchSeries("difficulty"),
    fetchSeries("market-price"),
  ]);

  const newEpochs = [];
  for (let i = existing.length; i < finishedCount; i++) {
    const k = i - existing.length;
    const startAt = boundaryTimes[k];
    const endAt = boundaryTimes[k + 1];
    const subsidyBtc = INITIAL_SUBSIDY_BTC / 2 ** i;

    const startHeight = i * HALVING_INTERVAL;
    const endHeight = (i + 1) * HALVING_INTERVAL;
    const totalFeesBtc = sumInRange(fees, startAt, endAt);
    const avgBtcUsd = meanInRange(marketPrice, startAt, endAt);

    newEpochs.push({
      id: `e${i}`,
      label: String(subsidyBtc),
      subsidyBtc,
      startHeight,
      endHeight,
      startDate: new Date(startAt * 1000).toISOString().slice(0, 10),
      endDate: new Date(endAt * 1000).toISOString().slice(0, 10),
      totalFeesBtc,
      avgDifficulty: meanInRange(difficulty, startAt, endAt),
      avgBtcUsd,
    });
  }

  const epochs = [...existing, ...newEpochs];

  await writeFile(OUT, JSON.stringify({ epochs }, null, 2) + "\n");
  console.log(
    `wrote ${epochs.length} epochs (${newEpochs.length} newly finished) to ${OUT}`,
  );
}

main().catch(async (error) => {
  if (await fileExists(OUT)) {
    console.warn(
      `[bitcoin-epochs] update failed, keeping committed data: ${error.message}`,
    );
    return;
  }
  console.error(error);
  process.exitCode = 1;
});
