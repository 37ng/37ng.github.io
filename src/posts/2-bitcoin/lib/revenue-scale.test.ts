import assert from "node:assert/strict";
import { test } from "node:test";
import { loadRevenueScale, revenueScale } from "./revenue-scale";

test("averages per block over bars present in both series", () => {
  const onchain = [
    {
      first_block: 0,
      blocks: 2,
      first_time: 1,
      last_time: 2,
      subsidy_sats: 100,
      fee_sats: 10,
    },
    {
      first_block: 2,
      blocks: 2,
      first_time: 3,
      last_time: 4,
      subsidy_sats: 200,
      fee_sats: 30,
    },
  ];
  const scale = revenueScale(onchain, [{ first_block: 2, sum: 4 }]);
  assert.equal(scale.bars, 1);
  assert.equal(scale.firstBlock, 2);
  assert.equal(scale.lastBlock, 3);
  assert.equal(scale.subsidy, 100);
  assert.equal(scale.fee, 15);
  assert.equal(scale.offchain, 2);
});

test("real data: subsidy dwarfs fees, fees dwarf offchain", () => {
  const scale = loadRevenueScale();
  assert.ok(scale.bars > 0);
  assert.ok(scale.subsidy > scale.fee * 10);
  assert.ok(scale.fee > scale.offchain * 1000);
});
