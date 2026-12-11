import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import price from "../data/price.json";
import { poolSeries, toPoolRows } from "./onchain-pools";
import {
  toBars,
  yearTicks,
  type IncomeBar,
  type SourcePayload,
} from "./onchain-income";
import type { PoolSeries, StackRow } from "./pool-stack";

export const ONCHAIN_INCOME_PATH =
  "../bitcoin-private-blockspace/chain/onchain/onchain_revenue_by_height.json";

const PRICE = price as Record<string, number>;

function readPayload(path: string): SourcePayload {
  return JSON.parse(readFileSync(path, "utf8")) as SourcePayload;
}

export function loadOnchainIncome(
  path: string = resolve(process.cwd(), ONCHAIN_INCOME_PATH),
): { source: string; blocksPerBar: number; bars: IncomeBar[] } {
  const payload = readPayload(path);
  return {
    source: payload.source,
    blocksPerBar: payload.bar_blocks,
    bars: toBars(payload, PRICE),
  };
}

export function loadOnchainPools(
  path: string = resolve(process.cwd(), ONCHAIN_INCOME_PATH),
): {
  blocksPerBar: number;
  rows: StackRow[];
  pools: PoolSeries[];
  years: { index: number; year: string }[];
} {
  const payload = readPayload(path);
  const rows = toPoolRows(payload, PRICE);
  return {
    blocksPerBar: payload.bar_blocks,
    rows,
    pools: poolSeries(rows),
    years: yearTicks(toBars(payload, PRICE)),
  };
}
