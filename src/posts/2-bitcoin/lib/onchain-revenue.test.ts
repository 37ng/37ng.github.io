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
  toMonths,
  yearTicks,
  type SourcePayload,
} from "./onchain-revenue.ts";

const PAYLOAD: SourcePayload = {
  source: "test",
  months: [
    {
      month: "2024-01",
      first_block: 823786,
      last_block: 828307,
      blocks: 4522,
      subsidy_sats: 4522 * 625_000_000,
      fee_sats: 310_355_110_000,
    },
    {
      month: "2023-12",
      first_block: 819187,
      last_block: 823785,
      blocks: 4599,
      subsidy_sats: 4599 * 625_000_000,
      fee_sats: 791_371_170_000,
    },
  ],
};

const PRICE = { "2023-12": 42_000 };

test("months come out sorted, in BTC, with the month's price or null", () => {
  const months = toMonths(PAYLOAD, PRICE);
  assert.deepEqual(
    months.map((row) => row.month),
    ["2023-12", "2024-01"],
  );
  assert.equal(months[0].feeBtc, 7913.7117);
  assert.equal(months[0].subsidyBtc, 4599 * 6.25);
  assert.equal(months[0].btcUsd, 42_000);
  assert.equal(months[1].btcUsd, null);
});

test("fee mode leaves the subsidy out, total mode adds it", () => {
  const [row] = toMonths(PAYLOAD, PRICE);
  assert.equal(revenueBtc(row, "fee"), row.feeBtc);
  assert.equal(revenueBtc(row, "total"), row.feeBtc + row.subsidyBtc);
});

test("usd needs a price; without one the value is unknown, not zero", () => {
  const [priced, unpriced] = toMonths(PAYLOAD, PRICE);
  assert.equal(inUnit(2, priced, "usd"), 84_000);
  assert.equal(inUnit(2, unpriced, "usd"), null);
  assert.equal(inUnit(2, unpriced, "btc"), 2);
});

test("annualized share scales by blocks mined, so a partial month is fair", () => {
  const [row] = toMonths(PAYLOAD, PRICE);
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
  const [row] = toMonths(PAYLOAD, PRICE);
  assert.equal(
    feeShareOfRevenue(row),
    (row.feeBtc / (row.feeBtc + row.subsidyBtc)) * 100,
  );
});

test("the axis tops the tallest bar on a round step", () => {
  const months = toMonths(PAYLOAD, PRICE);
  assert.equal(axisMax(months, "fee", "btc"), 8000);
  assert.ok(axisMax(months, "total", "btc") >= 7913.7117 + 4599 * 6.25);
});

test("year ticks mark the first month and every january", () => {
  const months = toMonths(PAYLOAD, PRICE);
  assert.deepEqual(yearTicks(months), [
    { index: 0, year: "2023" },
    { index: 1, year: "2024" },
  ]);
});

test("a long history labels every few years, counted from the first", () => {
  const payload: SourcePayload = {
    source: "test",
    months: Array.from({ length: 18 * 12 - 1 }, (_, i) => ({
      month: `${2009 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}`,
      first_block: i,
      last_block: i,
      blocks: 1,
      subsidy_sats: 0,
      fee_sats: 0,
    })),
  };
  const years = yearTicks(toMonths(payload, {})).map((tick) => tick.year);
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
