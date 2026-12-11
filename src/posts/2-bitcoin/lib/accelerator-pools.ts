import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import priceRaw from "../data/price.json";
import { monthOf } from "./onchain-revenue";
import {
  axisMaxOf,
  axisTicks,
  grandTotalOf,
  lifetimeShareOf,
  rankPools,
  stackOf,
  type PoolSeries,
  type Segment,
  type StackRow,
  type Unit,
  usdWorth,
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

interface Raw {
  bar_blocks: number;
  bars: {
    first_block: number;
    first_time: number;
    last_time: number;
    pools: Record<string, number>;
    sum: number;
    paid: number;
  }[];
}

const PRICE = priceRaw as Record<string, number>;

export const ACCELERATOR_POOLS_PATH =
  "../bitcoin-private-blockspace/data/mempool_space_by_height.json";

const raw = JSON.parse(
  readFileSync(resolve(process.cwd(), ACCELERATOR_POOLS_PATH), "utf8"),
) as Raw;

if (raw.bars.some((bar) => typeof bar.paid !== "number")) {
  throw new Error(
    `${ACCELERATOR_POOLS_PATH} has bars without "paid"; pull bitcoin-private-blockspace main`,
  );
}

export const BLOCKS_PER_BAR = raw.bar_blocks;

export interface AcceleratorRow extends StackRow {
  endMonth: string;
  paid: number;
}

export const BARS: AcceleratorRow[] = [...raw.bars]
  .sort((a, b) => a.first_block - b.first_block)
  .map((bar) => {
    const month = monthOf(bar.first_time);
    return {
      key: String(bar.first_block),
      firstBlock: bar.first_block,
      month,
      endMonth: monthOf(bar.last_time),
      pools: bar.pools,
      sum: bar.sum,
      paid: bar.paid,
      btcUsd: PRICE[month] ?? 0,
    };
  });

export const POOLS: PoolSeries[] = rankPools(BARS);

export const GRAND_TOTAL = grandTotalOf(BARS, "btc");
export const GRAND_TOTAL_USD = grandTotalOf(BARS, "usd");

export function grandTotal(unit: Unit): number {
  return unit === "btc" ? GRAND_TOTAL : GRAND_TOTAL_USD;
}

export function lifetimeShare(pool: PoolSeries, unit: Unit = "btc"): number {
  return lifetimeShareOf(BARS, pool, unit);
}

export function segments(row: StackRow, unit: Unit = "btc"): Segment[] {
  return stackOf(row, POOLS, unit);
}

export function axisMax(pool: string | null, unit: Unit = "btc"): number {
  return axisMaxOf(BARS, pool, unit);
}

export function inUnit(sats: number, row: StackRow, unit: Unit): number {
  return unit === "btc" ? sats : usdWorth(sats, row);
}

export function brokerOf(row: AcceleratorRow, unit: Unit = "btc"): number {
  return inUnit(row.paid - row.sum, row, unit);
}

export function paidOf(row: AcceleratorRow, unit: Unit = "btc"): number {
  return inUnit(row.paid, row, unit);
}

export function paidAxisMax(unit: Unit = "btc"): number {
  const top = Math.max(...BARS.map((row) => paidOf(row, unit)));
  const step = axisTicks(top)[1] ?? top;
  return Math.ceil(top / step) * step;
}

export function yearTicks(): { index: number; year: string }[] {
  const januaries = BARS.flatMap((row, index) => {
    const year = row.month.slice(0, 4);
    return index > 0 && BARS[index - 1].month.slice(0, 4) !== year
      ? [{ index, year }]
      : [];
  });
  const [firstYear] = BARS[0].month.split("-");
  const crowded = januaries.length > 0 && januaries[0].index < 3;
  return crowded ? januaries : [{ index: 0, year: firstYear }, ...januaries];
}
