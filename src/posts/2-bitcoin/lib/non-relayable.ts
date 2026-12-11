export const SATS_PER_BTC = 100_000_000;

export interface NonRelayableBar {
  first_block: number;
  last_block: number;
  blocks: number;
  first_time: number;
  last_time: number;
  txs: number;
  vbytes: number;
  fee_sats: number;
  pools: Record<string, number>;
  dropped: number;
  sum: number;
}

export interface NonRelayableData {
  barBlocks: number;
  bars: NonRelayableBar[];
}

export function decades(values: number[]): number[] {
  const positive = values.filter((v) => v > 0);
  if (positive.length === 0) return [1];
  const lo = Math.floor(Math.log10(Math.min(...positive)));
  const hi = Math.ceil(Math.log10(Math.max(...positive)));
  const out: number[] = [];
  for (let e = lo; e <= Math.max(hi, lo + 1); e++) out.push(10 ** e);
  return out;
}

export function logPosition(value: number, ticks: number[]): number {
  const lo = Math.log10(ticks[0]);
  const hi = Math.log10(ticks[ticks.length - 1]);
  const v = (Math.log10(Math.max(value, ticks[0])) - lo) / (hi - lo);
  return Math.min(Math.max(v, 0), 1);
}

export interface NonRelayableStats {
  totalSats: number;
  txs: number;
  medianSats: number;
  largest: NonRelayableBar;
}

export function statsOf(bars: NonRelayableBar[]): NonRelayableStats {
  const sorted = [...bars].sort((a, b) => a.sum - b.sum);
  return {
    totalSats: bars.reduce((s, b) => s + b.sum, 0),
    txs: bars.reduce((s, b) => s + b.txs, 0),
    medianSats: sorted[Math.floor(sorted.length / 2)]?.sum ?? 0,
    largest: sorted[sorted.length - 1],
  };
}

export function topPools(
  bar: NonRelayableBar,
  n: number,
): { pool: string; sats: number }[] {
  return Object.entries(bar.pools)
    .map(([pool, sats]) => ({ pool, sats }))
    .sort((a, b) => b.sats - a.sats || a.pool.localeCompare(b.pool))
    .slice(0, n);
}

export function quarterTicks(
  fromSeconds: number,
  toSeconds: number,
): { t: number; label: string }[] {
  const start = new Date(fromSeconds * 1000);
  let y = start.getUTCFullYear();
  let m = Math.ceil(start.getUTCMonth() / 3) * 3;
  const out: { t: number; label: string }[] = [];
  for (;;) {
    if (m >= 12) {
      y += 1;
      m -= 12;
    }
    const t = Date.UTC(y, m, 1) / 1000;
    if (t > toSeconds) break;
    if (t >= fromSeconds) out.push({ t, label: shortMonth(t) });
    m += 3;
  }
  return out;
}

export function shortMonth(seconds: number): string {
  const d = new Date(seconds * 1000);
  const month = d
    .toLocaleString("en-US", { month: "short", timeZone: "UTC" })
    .toUpperCase();
  return `${month} ${String(d.getUTCFullYear()).slice(2)}`;
}

export function formatDate(seconds: number): string {
  return new Date(seconds * 1000).toISOString().slice(0, 10);
}

export function formatSats(sats: number): string {
  if (sats >= 1e9) return (sats / 1e9).toFixed(2) + "B";
  if (sats >= 1e6) return (sats / 1e6).toFixed(2) + "M";
  if (sats >= 1e4) return Math.round(sats / 1e3) + "K";
  if (sats >= 1e3) return (sats / 1e3).toFixed(1) + "K";
  return String(sats);
}

export function formatCount(n: number): string {
  if (n >= 1e6) return (n / 1e6).toFixed(2) + "M";
  if (n >= 1e4) return Math.round(n / 1e3) + "K";
  return n.toLocaleString("en-US");
}

export function formatPower(n: number): string {
  if (n >= 1e9) return n / 1e9 + "B";
  if (n >= 1e6) return n / 1e6 + "M";
  if (n >= 1e3) return n / 1e3 + "K";
  return String(n);
}
