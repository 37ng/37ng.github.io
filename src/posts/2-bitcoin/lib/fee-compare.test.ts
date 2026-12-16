import assert from "node:assert/strict";
import { test } from "node:test";
import {
  formatSats,
  logPosition,
  mempoolCost,
  SERIES,
  vsizeAt,
} from "./fee-compare";

test("mempool.space cost matches live estimate quotes", () => {
  assert.equal(mempoolCost(141), 76_000);
  assert.equal(mempoolCost(1_000), 80_000);
  assert.equal(mempoolCost(3_000), 140_000);
});

test("onchain typical fee for a 110 vB tx is 11 sats", () => {
  const onchain = SERIES.find((series) => series.id === "onchain")!;
  assert.equal(Math.round(onchain.cost(110)), 11);
});

test("log scale maps ends to 0 and 1", () => {
  assert.equal(logPosition(100, 100, 10_000), 0);
  assert.equal(logPosition(10_000, 100, 10_000), 1);
  assert.equal(logPosition(1_000, 100, 10_000), 0.5);
  assert.equal(vsizeAt(0.5), 1_000);
});

test("formatSats", () => {
  assert.equal(formatSats(11), "11");
  assert.equal(formatSats(76_000), "76k");
  assert.equal(formatSats(1_500), "1.5k");
  assert.equal(formatSats(2_560_000), "2.6M");
});

test("AntPool is a flat 50k service fee plus the bid", () => {
  const antpool = SERIES.find((series) => series.id === "antpool")!;
  assert.equal(antpool.cost(1_000), 50_050);
});
