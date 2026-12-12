import {
  BLOCKS_PER_HALVING,
  BLOCKS_PER_YEAR,
  formatBtc,
  formatShare,
  formatUsd,
  supplyAt,
} from "./bitcoin-timeline";

export const SATS_PER_BTC = 100_000_000;

export type Mode = "fee" | "subsidy" | "total";
export type Unit = "btc" | "usd";

export interface SourceShare {
  blocks: number;
  subsidy_sats: number;
  fee_sats: number;
}

export interface SourcePoolShare extends SourceShare {
  pool: string;
}

export interface SourceBar {
  first_block: number;
  last_block: number;
  blocks: number;
  first_time: number;
  last_time: number;
  subsidy_sats: number;
  fee_sats: number;
  pools?: SourcePoolShare[];
  dropped?: SourceShare;
}

export interface SourcePayload {
  source: string;
  bar_blocks: number;
  bars: SourceBar[];
}

export interface RevenueBar {
  month: string;
  endMonth: string;
  firstBlock: number;
  lastBlock: number;
  blocks: number;
  feeBtc: number;
  subsidyBtc: number;
  btcUsd: number | null;
}

export function toBars(
  payload: SourcePayload,
  price: Record<string, number>,
): RevenueBar[] {
  return [...payload.bars]
    .sort((a, b) => a.first_block - b.first_block)
    .map((row) => ({
      month: monthOf(row.first_time),
      endMonth: monthOf(row.last_time),
      firstBlock: row.first_block,
      lastBlock: row.last_block,
      blocks: row.blocks,
      feeBtc: row.fee_sats / SATS_PER_BTC,
      subsidyBtc: row.subsidy_sats / SATS_PER_BTC,
      btcUsd: price[monthOf(row.first_time)] ?? null,
    }));
}

export function monthOf(unixSeconds: number): string {
  return new Date(unixSeconds * 1000).toISOString().slice(0, 7);
}

export function revenueBtc(row: RevenueBar, mode: Mode): number {
  if (mode === "fee") return row.feeBtc;
  if (mode === "subsidy") return row.subsidyBtc;
  return row.feeBtc + row.subsidyBtc;
}

export function inUnit(
  btc: number,
  row: RevenueBar,
  unit: Unit,
): number | null {
  if (unit === "btc") return btc;
  return row.btcUsd === null ? null : btc * row.btcUsd;
}

export function annualizedShare(btc: number, row: RevenueBar): number {
  if (row.blocks === 0) return 0;
  const perYear = (btc * BLOCKS_PER_YEAR) / row.blocks;
  return (perYear / supplyAt(row.lastBlock + 1)) * 100;
}

export function feeShareOfRevenue(row: RevenueBar): number {
  const total = row.feeBtc + row.subsidyBtc;
  return total === 0 ? 0 : (row.feeBtc / total) * 100;
}

export function axisMax(bars: RevenueBar[], mode: Mode, unit: Unit): number {
  const top = bars.reduce(
    (max, row) => Math.max(max, inUnit(revenueBtc(row, mode), row, unit) ?? 0),
    0,
  );
  const step = axisStep(top);
  return Math.ceil(top / step) * step;
}

function axisStep(max: number): number {
  const rough = Math.max(max, 1) / 4;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const normal = rough / magnitude;
  const step = normal <= 1 ? 1 : normal <= 2 ? 2 : normal <= 5 ? 5 : 10;
  return step * magnitude;
}

export function axisTicks(max: number): number[] {
  const step = axisStep(max);
  const ticks: number[] = [];
  for (let value = 0; value <= max; value += step) ticks.push(value);
  return ticks;
}

export function formatAmount(value: number | null, unit: Unit): string {
  if (value === null) return "—";
  const text = unit === "btc" ? formatBtc(value) : formatDollars(value);
  return text.replace(/^[₿$]/, "");
}

export function formatAxis(value: number, unit: Unit): string {
  if (value === 0) return "0";
  return unit === "btc" ? formatBtc(value) : formatDollars(value);
}

const DOLLAR_STEPS: [number, string][] = [
  [1e9, "b"],
  [1e6, "m"],
  [1e3, "k"],
];

export function formatDollars(usd: number): string {
  for (const [divisor, suffix] of DOLLAR_STEPS) {
    if (Math.abs(usd) >= divisor) {
      const scaled = Number((usd / divisor).toPrecision(3));
      return `$${scaled}${suffix}`;
    }
  }
  return formatUsd(usd);
}

export { formatShare };

export function yearTicks(
  bars: RevenueBar[],
): { index: number; year: string }[] {
  const halvings = bars.flatMap((row, index) =>
    index === 0 || row.firstBlock % BLOCKS_PER_HALVING === 0
      ? [{ index, year: row.month.slice(0, 4) }]
      : [],
  );
  if (halvings.length > 1) return halvings;
  return bars.flatMap((row, index) => {
    const year = row.month.slice(0, 4);
    return index === 0 || bars[index - 1].month.slice(0, 4) !== year
      ? [{ index, year }]
      : [];
  });
}

export function sweepDelay(index: number, count: number): number {
  return Math.round(index * Math.min(6, 600 / Math.max(count, 1)));
}
