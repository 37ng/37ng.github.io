import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import priceRaw from "../data/price.json";
import {
  axisMaxOf,
  grandTotalOf,
  lifetimeShareOf,
  rankPools,
  stackOf,
  type PoolSeries,
  type Segment,
  type StackRow,
  type Unit,
} from "./pool-stack";

export {
  amountOf,
  axisTicks,
  formatBtc,
  formatMonth,
  formatShare,
  formatUsd,
  formatValue,
  poolTotal,
  position,
  SATS_PER_BTC,
  SERIES_SLOTS,
  shareOfMonth,
  toBtc,
  totalOf,
  unitMark,
  usdWorth,
  type PoolSeries,
  type Segment,
  type Unit,
} from "./pool-stack";

type Raw = Record<string, { pools: Record<string, number>; sum: number }>;

const PRICE = priceRaw as Record<string, number>;

export const ACCELERATOR_POOLS_PATH =
  "../bitcoin-private-blockspace/data/mempool_space_by_month.json";

const raw = JSON.parse(
  readFileSync(resolve(process.cwd(), ACCELERATOR_POOLS_PATH), "utf8"),
) as Raw;

export type MonthRow = StackRow;

export const MONTHS: MonthRow[] = Object.entries(raw)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([month, row]) => ({
    key: month,
    month,
    pools: row.pools,
    sum: row.sum,
    btcUsd: PRICE[month] ?? 0,
  }));

export const POOLS: PoolSeries[] = rankPools(MONTHS);

export const GRAND_TOTAL = grandTotalOf(MONTHS, "btc");
export const GRAND_TOTAL_USD = grandTotalOf(MONTHS, "usd");

export function grandTotal(unit: Unit): number {
  return unit === "btc" ? GRAND_TOTAL : GRAND_TOTAL_USD;
}

export function lifetimeShare(pool: PoolSeries, unit: Unit = "btc"): number {
  return lifetimeShareOf(MONTHS, pool, unit);
}

export function segments(row: MonthRow, unit: Unit = "btc"): Segment[] {
  return stackOf(row, POOLS, unit);
}

export function axisMax(pool: string | null, unit: Unit = "btc"): number {
  return axisMaxOf(MONTHS, pool, unit);
}

export function yearTicks(): { index: number; year: string }[] {
  const januaries = MONTHS.flatMap((row, index) => {
    const [year, month] = row.month.split("-");
    return month === "01" ? [{ index, year }] : [];
  });
  const [firstYear] = MONTHS[0].month.split("-");
  const crowded = januaries.length > 0 && januaries[0].index < 3;
  return crowded ? januaries : [{ index: 0, year: firstYear }, ...januaries];
}
