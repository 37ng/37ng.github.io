import assert from "node:assert/strict";
import { test } from "node:test";
import {
  BLOCKS_PER_HALVING,
  formatBtc,
  formatShare,
  formatUsd,
  subsidyAt,
  supplyAt,
} from "./bitcoin-timeline.ts";

test("subsidyAt: halves at every 210,000th block, exactly on the boundary", () => {
  assert.equal(subsidyAt(0), 50);
  assert.equal(subsidyAt(209_999), 50);
  assert.equal(subsidyAt(210_000), 25);
  assert.equal(subsidyAt(419_999), 25);
  assert.equal(subsidyAt(420_000), 12.5);
  assert.equal(subsidyAt(840_000), 3.125);
});

test("subsidyAt: pays nothing from the 33rd halving on, where a satoshi rounds away", () => {
  assert.equal(subsidyAt(32 * 210_000) > 0, true);
  assert.equal(subsidyAt(33 * 210_000), 0);
});

test("formatBtc: three significant figures, so both ends of the range stay readable", () => {
  assert.equal(formatBtc(3.2), "₿3.2");
  assert.equal(formatBtc(0.0203), "₿0.0203");
  assert.equal(formatBtc(0.0000029), "₿29e-8");
  assert.equal(formatBtc(3380), "₿3.38k");
  assert.equal(formatBtc(1_240_000), "₿1.24m");
});

test("formatUsd: precision follows the size of the amount", () => {
  assert.equal(formatUsd(15530), "$15.5k");
  assert.equal(formatUsd(2_400_000), "$2.4m");
  assert.equal(formatUsd(412.5), "$412.50");
  assert.equal(formatUsd(0.0000024), "$24e-7");
});

test("supply follows the halving schedule exactly", () => {
  assert.equal(supplyAt(0), 0);
  assert.equal(supplyAt(1), 50);
  assert.equal(supplyAt(BLOCKS_PER_HALVING), 210_000 * 50);
  assert.equal(supplyAt(2 * BLOCKS_PER_HALVING), 210_000 * 50 + 210_000 * 25);
  assert.equal(
    supplyAt(2 * BLOCKS_PER_HALVING + 10),
    210_000 * 50 + 210_000 * 25 + 10 * 12.5,
  );
});

test("supply converges just under 21 million", () => {
  const final = supplyAt(33 * BLOCKS_PER_HALVING);
  assert.ok(final < 21_000_000);
  assert.ok(final > 20_999_999);
});

test("percentages keep precision at both ends", () => {
  assert.equal(formatShare(1204.7), "1,205%");
  assert.equal(formatShare(1.634), "1.63%");
  assert.equal(formatShare(0.0412), "0.041%");
});
