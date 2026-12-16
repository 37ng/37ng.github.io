import { monthOf } from "./onchain-revenue";
import { OTHER_POOLS, UNATTRIBUTED, poolSeries } from "./onchain-pools";
import {
  rankPools,
  SERIES_SLOTS,
  type PoolSeries,
  type StackRow,
} from "./pool-stack";

export interface NonRelayableBar {
  first_block: number;
  last_block: number;
  first_time: number;
  last_time: number;
  txs: number;
  pools: Record<string, number>;
  dropped: number;
  sum: number;
  reasons?: Record<string, number>;
  reason_txs?: Record<string, number>;
}

export interface NonRelayablePayload {
  bar_blocks: number;
  bars: NonRelayableBar[];
}

export const ANCESTOR_LIMIT = "ancestor limit";

const REASON_COLORS: Record<string, string> = {
  "fee rate": "var(--series-1)",
  OP_RETURN: "var(--series-2)",
  dust: "var(--series-3)",
  script: "var(--series-4)",
  size: "var(--series-5)",
  version: "var(--series-6)",
  [ANCESTOR_LIMIT]: "var(--color-ink-400)",
};

function sorted(payload: NonRelayablePayload): NonRelayableBar[] {
  return [...payload.bars].sort((a, b) => a.first_block - b.first_block);
}

function rowOf(
  bar: NonRelayableBar,
  parts: Record<string, number>,
  price: Record<string, number>,
): StackRow {
  const pools: Record<string, number> = {};
  for (const [id, sats] of Object.entries(parts)) {
    if (sats > 0) pools[id] = sats;
  }
  const month = monthOf(bar.first_time);
  return {
    key: String(bar.first_block),
    firstBlock: bar.first_block,
    month,
    endMonth: monthOf(bar.last_time),
    pools,
    sum: Object.values(pools).reduce((a, b) => a + b, 0),
    btcUsd: price[month] ?? 0,
  };
}

export function toReasonRows(
  payload: NonRelayablePayload,
  price: Record<string, number>,
): StackRow[] {
  return sorted(payload).map((bar) => {
    if (!bar.reasons) {
      throw new Error(`bar ${bar.first_block} has no "reasons"`);
    }
    return rowOf(bar, bar.reasons, price);
  });
}

export function reasonSeries(rows: StackRow[]): PoolSeries[] {
  const ranked = rankPools(rows, (id, rank) => {
    return REASON_COLORS[id] ?? `var(--series-${(rank % SERIES_SLOTS) + 1})`;
  });
  return [
    ...ranked.filter((reason) => reason.id !== ANCESTOR_LIMIT),
    ...ranked.filter((reason) => reason.id === ANCESTOR_LIMIT),
  ];
}

export function toPoolRows(
  payload: NonRelayablePayload,
  price: Record<string, number>,
  named: number = SERIES_SLOTS - 1,
): StackRow[] {
  const bars = sorted(payload);
  const lifetime = new Map<string, number>();
  for (const bar of bars) {
    for (const [pool, sats] of Object.entries(bar.pools)) {
      lifetime.set(pool, (lifetime.get(pool) ?? 0) + sats);
    }
  }
  const kept = new Set(
    [...lifetime.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, named)
      .map(([pool]) => pool),
  );
  return bars.map((bar) => {
    const parts: Record<string, number> = {};
    for (const [pool, sats] of Object.entries(bar.pools)) {
      const id = kept.has(pool) ? pool : OTHER_POOLS;
      parts[id] = (parts[id] ?? 0) + sats;
    }
    const attributed = Object.values(parts).reduce((a, b) => a + b, 0);
    parts[UNATTRIBUTED] = bar.sum - attributed;
    return rowOf(bar, parts, price);
  });
}

export { poolSeries };

export function yearTicks(rows: StackRow[]): { index: number; year: string }[] {
  const januaries = rows.flatMap((row, index) => {
    const year = row.month.slice(0, 4);
    return index > 0 && rows[index - 1].month.slice(0, 4) !== year
      ? [{ index, year }]
      : [];
  });
  const crowded = januaries.length > 0 && januaries[0].index < 3;
  return crowded
    ? januaries
    : [{ index: 0, year: rows[0].month.slice(0, 4) }, ...januaries];
}
