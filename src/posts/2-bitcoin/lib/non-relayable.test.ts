import assert from "node:assert/strict";
import { test } from "node:test";
import { OTHER_POOLS, UNATTRIBUTED } from "./onchain-pools.ts";
import {
  ANCESTOR_LIMIT,
  poolSeries,
  reasonSeries,
  toPoolRows,
  toReasonRows,
  type NonRelayablePayload,
} from "./non-relayable.ts";

const bar = (
  first: number,
  month: number,
  pools: Record<string, number>,
  dropped: number,
  reasons: Record<string, number>,
) => ({
  first_block: first,
  last_block: first + 4374,
  first_time: Date.UTC(2025, month, 2) / 1000,
  last_time: Date.UTC(2025, month, 28) / 1000,
  txs: 1,
  pools,
  dropped,
  sum: Object.values(pools).reduce((a, b) => a + b, 0) + dropped,
  reasons,
});

const PAYLOAD: NonRelayablePayload = {
  bar_blocks: 4375,
  bars: [
    bar(4375, 1, { A: 50, B: 30, C: 5 }, 15, {
      "fee rate": 60,
      dust: 30,
      [ANCESTOR_LIMIT]: 10,
      size: 0,
    }),
    bar(0, 0, { A: 10, C: 10 }, 0, { "fee rate": 5, [ANCESTOR_LIMIT]: 15 }),
  ],
};
const PRICE = { "2025-01": 100_000, "2025-02": 90_000 };

test("rows run oldest first and skip zero parts", () => {
  const rows = toReasonRows(PAYLOAD, PRICE);
  assert.deepEqual(
    rows.map((row) => row.firstBlock),
    [0, 4375],
  );
  assert.equal(rows[1].pools.size, undefined);
  assert.equal(rows[1].sum, 100);
  assert.equal(rows[0].btcUsd, 100_000);
});

test("the ancestor limit, a remainder, sits on top of every reason", () => {
  const series = reasonSeries(toReasonRows(PAYLOAD, PRICE));
  assert.deepEqual(
    series.map((s) => s.id),
    ["fee rate", "dust", ANCESTOR_LIMIT],
  );
});

test("pools beyond the named few fold into other pools, dropped blocks stay unattributed", () => {
  const rows = toPoolRows(PAYLOAD, PRICE, 1);
  assert.deepEqual(rows[1].pools, {
    A: 50,
    [OTHER_POOLS]: 35,
    [UNATTRIBUTED]: 15,
  });
  assert.equal(rows[1].sum, 100);
  assert.deepEqual(rows[0].pools, { A: 10, [OTHER_POOLS]: 10 });
  const ids = poolSeries(rows).map((s) => s.id);
  assert.deepEqual(ids, ["A", OTHER_POOLS, UNATTRIBUTED]);
});

test("a bar without reasons is refused", () => {
  const { reasons: _, ...bare } = PAYLOAD.bars[0];
  assert.throws(() => toReasonRows({ bar_blocks: 4375, bars: [bare] }, PRICE));
});
