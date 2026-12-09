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
  blocks_per_bar: 4375,
  bars: [
    {
      month: "2024-01",
      start_height: 822500,
      end_height: 826874,
      blocks: 4375,
      subsidy_sats: 4375 * 625_000_000,
      fee_sats: 310_355_110_000,
    },
    {
      month: "2023-12",
      start_height: 818125,
      end_height: 822499,
      blocks: 4375,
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
  assert.equal(bars[0].feeBtc, 7913.7117);
  assert.equal(bars[0].subsidyBtc, 4375 * 6.25);
  assert.equal(bars[0].btcUsd, 42_000);
  assert.equal(bars[1].btcUsd, null);
});

test("fee mode leaves the subsidy out, total mode adds it", () => {
  const [row] = toBars(PAYLOAD, PRICE);
  assert.equal(revenueBtc(row, "fee"), row.feeBtc);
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

test("year ticks mark the first bar and each bar that starts a new year", () => {
  const bars = toBars(PAYLOAD, PRICE);
  assert.deepEqual(yearTicks(bars), [
    { index: 0, year: "2023" },
    { index: 1, year: "2024" },
  ]);
});

test("a long history labels every few years, counted from the first", () => {
  const payload: SourcePayload = {
    source: "test",
    blocks_per_bar: 1,
    bars: Array.from({ length: 18 * 12 - 1 }, (_, i) => ({
      month: `${2009 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}`,
      start_height: i,
      end_height: i,
      blocks: 1,
      subsidy_sats: 0,
      fee_sats: 0,
    })),
  };
  const years = yearTicks(toBars(payload, {})).map((tick) => tick.year);
  assert.deepEqual(years, ["2009", "2012", "2015", "2018", "2021", "2024"]);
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
