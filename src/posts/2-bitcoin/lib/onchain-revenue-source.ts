import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import price from "../data/price.json";
import {
  toMonths,
  type RevenueMonth,
  type SourcePayload,
} from "./onchain-revenue";

export const ONCHAIN_REVENUE_PATH =
  "../bitcoin-private-blockspace/data/onchain_revenue.json";

export function loadOnchainRevenue(
  path: string = resolve(process.cwd(), ONCHAIN_REVENUE_PATH),
): { source: string; months: RevenueMonth[] } {
  const payload = JSON.parse(readFileSync(path, "utf8")) as SourcePayload;
  return {
    source: payload.source,
    months: toMonths(payload, price as Record<string, number>),
  };
}
