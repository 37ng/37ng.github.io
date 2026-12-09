import assert from "node:assert/strict";
import { test } from "node:test";
import {
  OTHER_POOLS,
  poolSeries,
  toPoolRows,
  UNATTRIBUTED,
} from "./onchain-pools.ts";
import type { SourcePayload } from "./onchain-revenue.ts";
import { stackOf, totalOf } from "./pool-stack.ts";

const share = (pool: string, subsidy: number, fee: number) => ({
  pool,
  blocks: 1,
  subsidy_sats: subsidy,
  fee_sats: fee,
});

const PAYLOAD: SourcePayload = {
  source: "test",
  bar_blocks: 4375,
  bars: [
    {
      first_block: 4375,
      last_block: 8749,
      blocks: 4375,
      first_time: Date.UTC(2010, 7, 2) / 1000,
      last_time: Date.UTC(2010, 8, 1) / 1000,
      subsidy_sats: 1000,
      fee_sats: 100,
      pools: [share("A", 500, 50), share("B", 200, 20), share("C", 100, 10)],
    },
    {
      first_block: 0,
      last_block: 4374,
      blocks: 4375,
      first_time: Date.UTC(2009, 0, 3) / 1000,
      last_time: Date.UTC(2009, 1, 1) / 1000,
      subsidy_sats: 1000,
      fee_sats: 0,
      pools: [share("B", 300, 0)],
    },
  ],
};

const PRICE = { "2010-08": 0.07 };

test("bars come out by height, labeled and priced by their first month", () => {
  const rows = toPoolRows(PAYLOAD, PRICE, 2);
  assert.deepEqual(
    rows.map((row) => [row.key, row.month, row.btcUsd]),
    [
      ["0", "2009-01", 0],
      ["4375", "2010-08", 0.07],
    ],
  );
});

test("each bar is subsidy plus fees, split by pool down to the last sat", () => {
  for (const row of toPoolRows(PAYLOAD, PRICE, 2)) {
    const added = Object.values(row.pools).reduce((a, b) => a + b, 0);
    assert.equal(added, row.sum, row.key);
  }
  const [first, second] = toPoolRows(PAYLOAD, PRICE, 2);
  assert.equal(first.sum, 1000);
  assert.equal(second.sum, 1100);
});

test("small pools fold into other pools, unmatched blocks into unattributed", () => {
  const [first, second] = toPoolRows(PAYLOAD, PRICE, 2);
  assert.deepEqual(first.pools, { B: 300, [UNATTRIBUTED]: 700 });
  assert.deepEqual(second.pools, {
    A: 550,
    B: 220,
    [OTHER_POOLS]: 110,
    [UNATTRIBUTED]: 220,
  });
});

test("named pools rank by revenue, then other pools, then unattributed", () => {
  const pools = poolSeries(toPoolRows(PAYLOAD, PRICE, 2));
  assert.deepEqual(
    pools.map((pool) => pool.id),
    ["A", "B", OTHER_POOLS, UNATTRIBUTED],
  );
  assert.equal(new Set(pools.map((pool) => pool.color)).size, pools.length);
});

test("a bar's stack reaches its total in either unit", () => {
  const rows = toPoolRows(PAYLOAD, PRICE, 2);
  const pools = poolSeries(rows);
  for (const unit of ["btc", "usd"] as const) {
    for (const row of rows) {
      const stack = stackOf(row, pools, unit);
      const top = stack[stack.length - 1];
      assert.ok(Math.abs(top.base + top.value - totalOf(row, unit)) < 1e-9);
    }
  }
});
