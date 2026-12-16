import assert from "node:assert/strict";
import { test } from "node:test";
import {
  OTHER_POOLS,
  poolSeries,
  reasonSeries,
  toPoolRows,
  toReasonRows,
  UNATTRIBUTED,
  UNCLASSIFIED,
  type NonRelayablePayload,
} from "./non-relayable.ts";

type Bar = NonRelayablePayload["bars"][number];

const bar = (
  first: number,
  extra: Pick<Bar, "pools" | "sum"> & Partial<Bar>,
): Bar => ({
  first_block: first,
  last_block: first + 4374,
  first_time: 1735689600,
  last_time: 1738000000,
  txs: 3,
  dropped: 0,
  ...extra,
});

const PAYLOAD: NonRelayablePayload = {
  bar_blocks: 4375,
  bars: [
    bar(4375, {
      pools: { A: 50 },
      dropped: 10,
      sum: 60,
      reasons: { "fee rate": 40, dust: 20, "ancestor limit": 0 },
    }),
    bar(0, { pools: { A: 30, B: 20, C: 5 }, sum: 55 }),
  ],
};

test("reason rows sort by height and keep payment", () => {
  const rows = toReasonRows(PAYLOAD, { "2025-01": 100_000 });
  assert.deepEqual(
    rows.map((r) => r.firstBlock),
    [0, 4375],
  );
  assert.deepEqual(rows[1].pools, { dust: 20, "fee rate": 40 });
  assert.equal(rows[1].sum, 60);
  assert.equal(rows[1].btcUsd, 100_000);
});

test("a bar without reasons is unclassified", () => {
  const rows = toReasonRows(PAYLOAD, {});
  assert.deepEqual(rows[0].pools, { [UNCLASSIFIED]: 55 });
});

test("reason series follow precedence, not size", () => {
  const series = reasonSeries(toReasonRows(PAYLOAD, {}));
  assert.deepEqual(
    series.map((s) => s.id),
    ["dust", "fee rate", UNCLASSIFIED],
  );
});

test("pool rows fold the tail and keep unattributed", () => {
  const rows = toPoolRows(PAYLOAD, {}, 2);
  assert.deepEqual(rows[0].pools, { A: 30, B: 20, [OTHER_POOLS]: 5 });
  assert.deepEqual(rows[1].pools, { A: 50, [UNATTRIBUTED]: 10 });
  const series = poolSeries(rows);
  assert.deepEqual(
    series.map((s) => s.id),
    ["A", "B", UNATTRIBUTED, OTHER_POOLS],
  );
  assert.equal(series[2].color, "var(--color-ink-600)");
});
