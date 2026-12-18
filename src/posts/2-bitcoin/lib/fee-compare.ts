export interface FeeSeries {
  id: string;
  label: string;
  source: string;
  color: string;
  dashed?: boolean;
  /** How the line is calculated, shown in the hover bubble. */
  note: string;
  cost: (vsize: number) => number;
}

export const MEMPOOL_BASE_FEE = 75_000;
export const MEMPOOL_VSIZE_FEE = 50_000;
export const MEMPOOL_VSIZE_FEE_ABOVE = 1_000;
export const MEMPOOL_MIN_BID = 1_000;
export const MEMPOOL_BID_RATE = 5;

export function mempoolCost(vsize: number): number {
  const sizeFee = vsize > MEMPOOL_VSIZE_FEE_ABOVE ? MEMPOOL_VSIZE_FEE : 0;
  const bid = Math.max(MEMPOOL_MIN_BID, MEMPOOL_BID_RATE * vsize);
  return MEMPOOL_BASE_FEE + sizeFee + bid;
}

export const SERIES: FeeSeries[] = [
  {
    id: "viabtc",
    note: "1,200 sat/vB × vsize, shown with a 5-30% discount. ~132,000 sats. 20 free slots per hour, only for transactions ≤ 0.5 KB that already pay ≥ 10 sat/vB.",
    label: "ViaBTC",
    source: "1,200 sat/vB, Dec 2026 quote",
    color: "var(--series-3)",
    cost: (vsize) => 1_200 * vsize,
  },
  {
    id: "f2pool",
    note: "800 sat/vB × vsize. ~88,000 sats.",
    label: "F2Pool",
    source: "800 sat/vB, Dec 2026 quote",
    color: "var(--series-5)",
    cost: (vsize) => 800 * vsize,
  },
  {
    id: "antpool",
    note: "a flat 50,000 sats service fee + (target − current fee rate) × vsize. ~50,000 sats.",
    label: "AntPool",
    source: "50k service fee + bid from 0.1 to 0.13 sat/vB, Dec 2026 quote",
    color: "var(--series-7)",
    cost: (vsize) => 50_000 + 0.03 * vsize,
  },
  {
    id: "mempool",
    note: "75,000 sats base + 50,000 sats above 1,000 vB + a bid of at least 1,000 sats (5 / 10 / 15 sat/vB × vsize). ~76,000 sats.",
    label: "mempool.space",
    source: "75k base + 50k above 1,000 vB + min bid, Dec 2026",
    color: "var(--color-signal-500)",
    cost: mempoolCost,
  },
  {
    id: "median",
    note: "fee rate × vsize. The minimum relay fee is 0.1 sat/vB, so ~11 sats; the Sep–Dec 2026 median is ~0.13 sat/vB, so ~14 sats.",
    label: "onchain, late 2026 median",
    source: "~0.13 sat/vB, tx-weighted median, Sep–Dec 2026",
    color: "var(--color-ink-200)",
    cost: (vsize) => 0.13 * vsize,
  },
  {
    id: "onchain",
    note: "fee rate × vsize. The minimum relay fee is 0.1 sat/vB, so ~11 sats; the Sep–Dec 2026 median is ~0.13 sat/vB, so ~14 sats.",
    label: "onchain, minimum",
    source: "0.1 sat/vB, minimum relay fee",
    color: "var(--color-ink-400)",
    cost: (vsize) => 0.1 * vsize,
  },
];

export const VSIZE_MIN = 100;
export const VSIZE_MAX = 10_000;
export const SATS_MIN = 10;
export const SATS_MAX = 20_000_000;

export const SIZE_MARKS = [
  { vsize: 110, label: "1-in-1-out" },
  { vsize: 141, label: "1-in-2-out" },
  { vsize: 3_000, label: "24-tx chain" },
  { vsize: 6_279, label: "200-output batch" },
];

export function logPosition(value: number, min: number, max: number): number {
  return (
    (Math.log10(value) - Math.log10(min)) / (Math.log10(max) - Math.log10(min))
  );
}

export function vsizeAt(fraction: number): number {
  const lo = Math.log10(VSIZE_MIN);
  const hi = Math.log10(VSIZE_MAX);
  return Math.round(10 ** (lo + fraction * (hi - lo)));
}

export function formatSats(sats: number): string {
  if (sats >= 1_000_000)
    return `${+(sats / 1_000_000).toFixed(sats >= 10_000_000 ? 0 : 1)}M`;
  if (sats >= 1_000)
    return `${+(sats / 1_000).toFixed(sats >= 10_000 ? 0 : 1)}k`;
  return `${+sats.toFixed(sats < 10 ? 1 : 0)}`;
}
