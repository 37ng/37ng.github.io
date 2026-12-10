export type Unit = "btc" | "usd";

export interface StackRow {
  key: string;
  firstBlock: number;
  month: string;
  endMonth?: string;
  pools: Record<string, number>;
  sum: number;
  btcUsd: number;
}

export interface PoolSeries {
  id: string;
  color: string;
  total: number;
  totalUsd: number;
}

export interface Segment {
  pool: PoolSeries;
  value: number;
  base: number;
}

export const SERIES_SLOTS = 14;
export const SATS_PER_BTC = 100_000_000;

export function rankPools(
  rows: StackRow[],
  colorOf: (id: string, rank: number) => string = (_, rank) =>
    `var(--series-${(rank % SERIES_SLOTS) + 1})`,
): PoolSeries[] {
  const totals = new Map<string, number>();
  const totalsUsd = new Map<string, number>();
  for (const row of rows) {
    for (const [pool, value] of Object.entries(row.pools)) {
      totals.set(pool, (totals.get(pool) ?? 0) + value);
      totalsUsd.set(pool, (totalsUsd.get(pool) ?? 0) + usdWorth(value, row));
    }
  }

  return [...totals.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([id, total], rank) => ({
      id,
      color: colorOf(id, rank),
      total,
      totalUsd: totalsUsd.get(id) ?? 0,
    }));
}

export function usdWorth(sats: number, row: StackRow): number {
  return toBtc(sats) * row.btcUsd;
}

export function amountOf(
  row: StackRow,
  pool: string,
  unit: Unit,
): number | undefined {
  const sats = row.pools[pool];
  if (sats === undefined) return undefined;
  return unit === "btc" ? sats : usdWorth(sats, row);
}

export function totalOf(row: StackRow, unit: Unit): number {
  return unit === "btc" ? row.sum : usdWorth(row.sum, row);
}

export function poolTotal(pool: PoolSeries, unit: Unit): number {
  return unit === "btc" ? pool.total : pool.totalUsd;
}

export function grandTotalOf(rows: StackRow[], unit: Unit): number {
  return rows.reduce((sum, row) => sum + totalOf(row, unit), 0);
}

export function shareOfMonth(
  row: StackRow,
  pool: string,
  unit: Unit = "btc",
): number {
  const value = amountOf(row, pool, unit);
  const total = totalOf(row, unit);
  if (value === undefined || total === 0) return 0;
  return (value / total) * 100;
}

export function lifetimeShareOf(
  rows: StackRow[],
  pool: PoolSeries,
  unit: Unit = "btc",
): number {
  const total = grandTotalOf(rows, unit);
  return total === 0 ? 0 : (poolTotal(pool, unit) / total) * 100;
}

export function stackOf(
  row: StackRow,
  pools: PoolSeries[],
  unit: Unit = "btc",
): Segment[] {
  let base = 0;
  return pools.flatMap((pool) => {
    const value = amountOf(row, pool.id, unit);
    if (value === undefined) return [];
    const segment = { pool, value, base };
    base += value;
    return [segment];
  });
}

export function axisMaxOf(
  rows: StackRow[],
  pool: string | null,
  unit: Unit = "btc",
): number {
  const top = rows.reduce(
    (max, row) =>
      Math.max(
        max,
        pool === null ? totalOf(row, unit) : (amountOf(row, pool, unit) ?? 0),
      ),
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

export function position(value: number, max: number): number {
  return max === 0 ? 0 : value / max;
}

export function toBtc(sats: number): number {
  return sats / SATS_PER_BTC;
}

export function formatBtc(sats: number): string {
  const btc = toBtc(sats);
  if (btc === 0) return "0";
  if (btc >= 100) return Math.round(btc).toLocaleString("en-US");
  const fixed = btc.toPrecision(3);
  return fixed.includes(".")
    ? fixed.replace(/0+$/, "").replace(/\.$/, "")
    : fixed;
}

export function formatUsd(usd: number): string {
  if (usd === 0) return "0";
  if (usd >= 1000) return Math.round(usd).toLocaleString("en-US");
  const fixed = usd.toPrecision(3);
  return fixed.includes(".")
    ? fixed.replace(/0+$/, "").replace(/\.$/, "")
    : fixed;
}

export function formatValue(value: number, unit: Unit): string {
  return unit === "btc" ? formatBtc(value) : formatUsd(value);
}

export function unitMark(unit: Unit): string {
  return unit === "btc" ? "₿" : "$";
}

export function formatShare(value: number): string {
  if (value === 0) return "0%";
  return value < 0.1 ? "<0.1%" : `${value.toFixed(1)}%`;
}

const MONTH_NAMES = [
  "jan",
  "feb",
  "mar",
  "apr",
  "may",
  "jun",
  "jul",
  "aug",
  "sep",
  "oct",
  "nov",
  "dec",
];

export function formatMonth(month: string): string {
  const [year, index] = month.split("-");
  return `${MONTH_NAMES[Number(index) - 1]} ${year}`;
}
