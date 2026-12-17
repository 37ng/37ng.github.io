import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { fetchBlockspace } from "../src/posts/2-bitcoin/lib/blockspace-data.ts";
import {
  MEMPOOL_BASE_FEE,
  MEMPOOL_VSIZE_FEE,
  MEMPOOL_VSIZE_FEE_ABOVE,
} from "../src/posts/2-bitcoin/lib/fee-compare.ts";

const response = await fetch(
  "https://raw.githubusercontent.com/mempool/mining-pools/51347ee21f813d0a46f61b341f240f5ea00e83f3/pools-v2.json",
);
if (!response.ok) throw new Error(response.statusText);
const names = new Map(
  (await response.json()).map((pool) => [pool.id, pool.name]),
);
const { bar_blocks, bars } = await fetchBlockspace(
  "chain/onchain/onchain_revenue_by_height.json",
);
const seen = new Set();
const output = [];
for (const { first_block, last_block, first_time, last_time } of bars) {
  if (first_block < 831250) continue;
  const records = await fetchBlockspace(`broker/data/${first_block}.json`);
  const bar = {
    first_block,
    first_time,
    last_time,
    count: 0,
    zero: 0,
    pools: {},
    sum: 0,
    bid: 0,
    paid: 0,
  };
  for (const tx of records) {
    if (tx.status !== "completed" || tx.canceled || seen.has(tx.txid)) continue;
    assert(tx.blockHeight >= first_block && tx.blockHeight <= last_block);
    assert(
      [tx.feeDelta, tx.bidBoost, tx.effectiveVsize].every(
        (n) => Number.isSafeInteger(n) && n >= 0,
      ),
    );
    assert(tx.bidBoost <= tx.feeDelta);
    seen.add(tx.txid);
    bar.count++;
    bar.bid += tx.feeDelta;
    bar.paid +=
      tx.feeDelta +
      MEMPOOL_BASE_FEE +
      (tx.effectiveVsize > MEMPOOL_VSIZE_FEE_ABOVE ? MEMPOOL_VSIZE_FEE : 0);
    if (!tx.bidBoost) {
      bar.zero++;
      continue;
    }
    const name = names.get(tx.minedByPoolUniqueId) ?? "unattributed";
    bar.pools[name] = (bar.pools[name] ?? 0) + tx.bidBoost;
    bar.sum += tx.bidBoost;
  }
  output.push(bar);
}
await writeFile(
  new URL("../src/posts/2-bitcoin/data/accelerations.json", import.meta.url),
  JSON.stringify({ bar_blocks, bars: output }, null, 2) + "\n",
);
