import assert from "node:assert/strict";
import { test } from "node:test";
import { BLOCKS_PER_YEAR, supplyAt } from "./bitcoin-timeline.ts";
import {
  annualizedShare,
  axisMax,
  feeShareOfRevenue,
  formatAmount,
  formatDollars,
  inUnit,
  revenueBtc,
  sweepDelay,
  toBars,
  yearTicks,
  type SourcePayload,
} from "./onchain-revenue.ts";

const PAYLOAD: SourcePayload = {
  source: "test",
  bar_blocks: 4375,
  bars: [
    {
      first_block: 822500,
      last_block: 826874,
      blocks: 4375,
      first_time: Date.UTC(2024, 0, 2) / 1000,
      last_time: Date.UTC(2024, 0, 31) / 1000,
      subsidy_sats: 4375 * 625_000_000,
      fee_sats: 310_355_110_000,
    },
    {
      first_block: 818125,
      last_block: 822499,
      blocks: 4375,
      first_time: Date.UTC(2023, 11, 2) / 1000,
      last_time: Date.UTC(2024, 0, 1) / 1000,
      subsidy_sats: 4375 * 625_000_000,
      fee_sats: 791_371_170_000,
    },
  ],
};

const PRICE = { "2023-12": 42_000 };

test("bars come out sorted by height, in BTC, with their month's price or null", () => {
  const bars = toBars(PAYLOAD, PRICE);
  assert.deepEqual(
    bars.map((row) => row.firstBlock),
    [818125, 822500],
  );
  assert.deepEqual(
    bars.map((row) => row.month),
    ["2023-12", "2024-01"],
  );
  assert.equal(bars[0].endMonth, "2024-01");
  assert.equal(bars[0].feeBtc, 7913.7117);
  assert.equal(bars[0].subsidyBtc, 4375 * 6.25);
  assert.equal(bars[0].btcUsd, 42_000);
  assert.equal(bars[1].btcUsd, null);
});

test("fee and subsidy modes keep one part, total mode adds both", () => {
  const [row] = toBars(PAYLOAD, PRICE);
  assert.equal(revenueBtc(row, "fee"), row.feeBtc);
  assert.equal(revenueBtc(row, "subsidy"), row.subsidyBtc);
  assert.equal(revenueBtc(row, "total"), row.feeBtc + row.subsidyBtc);
});

test("usd needs a price; without one the value is unknown, not zero", () => {
  const [priced, unpriced] = toBars(PAYLOAD, PRICE);
  assert.equal(inUnit(2, priced, "usd"), 84_000);
  assert.equal(inUnit(2, unpriced, "usd"), null);
  assert.equal(inUnit(2, unpriced, "btc"), 2);
});

test("annualized share scales by blocks mined, so a short bar is fair", () => {
  const [row] = toBars(PAYLOAD, PRICE);
  const expected =
    ((row.feeBtc * BLOCKS_PER_YEAR) /
      row.blocks /
      supplyAt(row.lastBlock + 1)) *
    100;
  assert.equal(annualizedShare(row.feeBtc, row), expected);
  const half = { ...row, blocks: row.blocks / 2 };
  assert.equal(annualizedShare(row.feeBtc / 2, half), expected);
});

test("fee share of revenue is fees over fees plus subsidy", () => {
  const [row] = toBars(PAYLOAD, PRICE);
  assert.equal(
    feeShareOfRevenue(row),
    (row.feeBtc / (row.feeBtc + row.subsidyBtc)) * 100,
  );
});

test("the axis tops the tallest bar on a round step", () => {
  const bars = toBars(PAYLOAD, PRICE);
  assert.equal(axisMax(bars, "fee", "btc"), 8000);
  assert.ok(axisMax(bars, "total", "btc") >= 7913.7117 + 4375 * 6.25);
});

test("a short history without a halving marks each new year", () => {
  const bars = toBars(PAYLOAD, PRICE);
  assert.deepEqual(yearTicks(bars), [
    { index: 0, year: "2023" },
    { index: 1, year: "2024" },
  ]);
});

test("a long history marks the first bar and each halving, evenly spaced", () => {
  const day = 24 * 60 * 60;
  const payload: SourcePayload = {
    source: "test",
    bar_blocks: 4375,
    bars: Array.from({ length: 223 }, (_, i) => ({
      first_block: i * 4375,
      last_block: i * 4375 + 4374,
      first_time: Date.UTC(2009, 0, 3) / 1000 + i * 30 * day,
      last_time: Date.UTC(2009, 0, 3) / 1000 + (i + 1) * 30 * day - 1,
      blocks: 4375,
      subsidy_sats: 0,
      fee_sats: 0,
    })),
  };
  assert.deepEqual(yearTicks(toBars(payload, {})), [
    { index: 0, year: "2009" },
    { index: 48, year: "2012" },
    { index: 96, year: "2016" },
    { index: 144, year: "2020" },
    { index: 192, year: "2024" },
  ]);
});

test("the bar sweep stays under a second however many bars there are", () => {
  assert.equal(sweepDelay(10, 48), 60);
  assert.ok(sweepDelay(214, 215) <= 600);
});

test("the readout number drops the unit mark the toggle already shows", () => {
  assert.equal(formatAmount(36_700, "btc"), "36.7k");
  assert.equal(formatAmount(1_541_000_000, "usd"), "1.54b");
  assert.equal(formatAmount(null, "usd"), "—");
});

test("dollars stay readable from thousands to billions", () => {
  assert.equal(formatDollars(473_000), "$473k");
  assert.equal(formatDollars(12_340_000), "$12.3m");
  assert.equal(formatDollars(2_000_000_000), "$2b");
});
