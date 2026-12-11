import assert from "node:assert/strict";
import { test } from "node:test";
import {
  decades,
  formatPower,
  formatSats,
  logPosition,
  quarterTicks,
  statsOf,
  topPools,
  type NonRelayableBar,
} from "./non-relayable";
import { readNonRelayable } from "./non-relayable-source";

function bar(first_block: number, sum: number, txs = 1): NonRelayableBar {
  return {
    first_block,
    last_block: first_block + 4374,
    blocks: 4375,
    first_time: first_block,
    last_time: first_block + 4374,
    txs,
    vbytes: 0,
    fee_sats: 0,
    pools: { A: sum - 1, B: 1 },
    dropped: 0,
    sum,
  };
}

test("decades cover the data", () => {
  assert.deepEqual(decades([1_200_000, 550_000_000]), [1e6, 1e7, 1e8, 1e9]);
  assert.deepEqual(decades([0]), [1]);
});

test("logPosition clamps to the axis", () => {
  const ticks = [1e3, 1e6];
  assert.equal(logPosition(1e3, ticks), 0);
  assert.equal(logPosition(1e6, ticks), 1);
  assert.equal(logPosition(10, ticks), 0);
  assert.ok(Math.abs(logPosition(31_623, ticks) - 0.5) < 1e-3);
});

test("stats sum bars and pick the largest", () => {
  const s = statsOf([bar(0, 10, 2), bar(4375, 30, 3), bar(8750, 20, 4)]);
  assert.equal(s.totalSats, 60);
  assert.equal(s.txs, 9);
  assert.equal(s.medianSats, 20);
  assert.equal(s.largest.first_block, 4375);
});

test("topPools sorts by sats", () => {
  assert.deepEqual(
    topPools(bar(0, 10), 2).map((p) => p.pool),
    ["A", "B"],
  );
});

test("quarterTicks lands on quarter starts", () => {
  const from = Date.UTC(2025, 0, 15) / 1000;
  const to = Date.UTC(2025, 11, 31) / 1000;
  assert.deepEqual(
    quarterTicks(from, to).map((t) => t.label),
    ["APR 25", "JUL 25", "OCT 25"],
  );
});

test("formatSats", () => {
  assert.equal(formatSats(551_270_448), "551.27M");
  assert.equal(formatSats(1_500_000_000), "1.50B");
});

test("real data: bars span bar_blocks, sum matches pools", () => {
  const { barBlocks, bars } = readNonRelayable();
  assert.ok(bars.length > 0);
  for (const b of bars) {
    assert.equal(b.last_block - b.first_block + 1, barBlocks);
    const pools = Object.values(b.pools).reduce((s, v) => s + v, 0);
    assert.equal(pools + b.dropped, b.sum);
  }
});

test("formatPower", () => {
  assert.deepEqual([1, 1e3, 1e5, 1e8, 1e9].map(formatPower), [
    "1",
    "1K",
    "100K",
    "100M",
    "1B",
  ]);
});
