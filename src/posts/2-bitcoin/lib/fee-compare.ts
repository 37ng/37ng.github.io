export interface FeeSeries {
  id: string;
  label: string;
  source: string;
  color: string;
  dashed?: boolean;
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
    label: "ViaBTC",
    source: "1,200 sat/vB, Dec 2026 quote",
    color: "var(--series-3)",
    dashed: true,
    cost: (vsize) => 1_200 * vsize,
  },
  {
    id: "f2pool",
    label: "F2Pool",
    source: "800 sat/vB, Dec 2026 quote",
    color: "var(--series-5)",
    dashed: true,
    cost: (vsize) => 800 * vsize,
  },
  {
    id: "antpool",
    label: "AntPool",
    source: "50k service fee + bid to 2 sat/vB, Dec 2026 quote",
    color: "var(--series-7)",
    dashed: true,
    cost: (vsize) => 50_000 + 2 * vsize,
  },
  {
    id: "mempool",
    label: "mempool.space",
    source: "75k base + 50k above 1,000 vB + min bid, Dec 2026",
    color: "var(--color-signal-500)",
    cost: mempoolCost,
  },
  {
    id: "next",
    label: "onchain, next block",
    source: "2 sat/vB, Dec 2026",
    color: "var(--color-ink-200)",
    cost: (vsize) => 2 * vsize,
  },
  {
    id: "onchain",
    label: "onchain, typical",
    source: "0.1 sat/vB, late 2026",
    color: "var(--color-ink-400)",
    cost: (vsize) => 0.1 * vsize,
  },
  {
    id: "mara",
    label: "MARA Slipstream",
    source: "max(2× priority, 2 sat/vB), no service fee, Dec 2026",
    color: "#2b4fc7",
    dashed: true,
    cost: (vsize) => 2 * vsize,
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
