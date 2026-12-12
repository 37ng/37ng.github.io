import price from "../data/price.json";
import { fetchBlockspace } from "./blockspace-data";
import { poolSeries, toPoolRows } from "./onchain-pools";
import {
  toBars,
  yearTicks,
  type RevenueBar,
  type SourcePayload,
} from "./onchain-revenue";
import type { PoolSeries, StackRow } from "./pool-stack";

export const ONCHAIN_REVENUE_PATH =
  "chain/onchain/onchain_revenue_by_height.json";

const PRICE = price as Record<string, number>;

let payload: Promise<SourcePayload> | undefined;

function readPayload(): Promise<SourcePayload> {
  payload ??= fetchBlockspace<SourcePayload>(ONCHAIN_REVENUE_PATH);
  return payload;
}

export async function loadOnchainRevenue(): Promise<{
  source: string;
  blocksPerBar: number;
  bars: RevenueBar[];
}> {
  const payload = await readPayload();
  return {
    source: payload.source,
    blocksPerBar: payload.bar_blocks,
    bars: toBars(payload, PRICE),
  };
}

export async function loadOnchainPools(): Promise<{
  blocksPerBar: number;
  rows: StackRow[];
  pools: PoolSeries[];
  years: { index: number; year: string }[];
}> {
  const payload = await readPayload();
  const rows = toPoolRows(payload, PRICE);
  return {
    blocksPerBar: payload.bar_blocks,
    rows,
    pools: poolSeries(rows),
    years: yearTicks(toBars(payload, PRICE)),
  };
}
