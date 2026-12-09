import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import price from "../data/price.json";
import { toBars, type RevenueBar, type SourcePayload } from "./onchain-revenue";

export const ONCHAIN_REVENUE_PATH =
  "../bitcoin-private-blockspace/data/onchain_revenue.json";

export function loadOnchainRevenue(
  path: string = resolve(process.cwd(), ONCHAIN_REVENUE_PATH),
): { source: string; blocksPerBar: number; bars: RevenueBar[] } {
  const payload = JSON.parse(readFileSync(path, "utf8")) as SourcePayload;
  return {
    source: payload.source,
    blocksPerBar: payload.blocks_per_bar,
    bars: toBars(payload, price as Record<string, number>),
  };
}
