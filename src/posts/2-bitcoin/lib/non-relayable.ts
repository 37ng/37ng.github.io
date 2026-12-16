import {
  rankPools,
  SERIES_SLOTS,
  type PoolSeries,
  type StackRow,
} from "./pool-stack";
import { monthOf } from "./onchain-revenue";

export const NON_RELAYABLE_PATH =
  "chain/non-relayable/non_relayable_by_height.json";

export const NAMED_POOLS = SERIES_SLOTS - 1;
export const OTHER_POOLS = "other pools";
export const UNATTRIBUTED = "unattributed";
export const UNCLASSIFIED = "unclassified";

// The pipeline's reason groups, in its order of precedence: a transaction
// failing several tests is credited to the first.
export const REASONS = [
  { id: "OP_RETURN", color: "var(--series-1)" },
  { id: "dust", color: "var(--series-2)" },
  { id: "script", color: "var(--series-3)" },
  { id: "size", color: "var(--series-4)" },
  { id: "version", color: "var(--series-5)" },
  { id: "fee rate", color: "var(--series-6)" },
  { id: "ancestor limit", color: "var(--series-7)" },
  { id: UNCLASSIFIED, color: "var(--color-ink-600)" },
] as const;

export interface NonRelayablePayload {
  bar_blocks: number;
  bars: {
    first_block: number;
    last_block: number;
    first_time: number;
    last_time: number;
    txs: number;
    pools: Record<string, number>;
    dropped: number;
    sum: number;
    reasons?: Record<string, number>;
  }[];
}

export interface NonRelayableRow extends StackRow {
  endMonth: string;
  txs: number;
}

function sorted(payload: NonRelayablePayload) {
  return [...payload.bars].sort((a, b) => a.first_block - b.first_block);
}

function rowOf(
  bar: NonRelayablePayload["bars"][number],
  pools: Record<string, number>,
  price: Record<string, number>,
): NonRelayableRow {
  const month = monthOf(bar.first_time);
  return {
    key: String(bar.first_block),
    firstBlock: bar.first_block,
    month,
    endMonth: monthOf(bar.last_time),
    pools,
    sum: Object.values(pools).reduce((sum, value) => sum + value, 0),
    btcUsd: price[month] ?? 0,
    txs: bar.txs,
  };
}

/** One row per bar whose "pools" are the reason groups. */
export function toReasonRows(
  payload: NonRelayablePayload,
  price: Record<string, number>,
): NonRelayableRow[] {
  return sorted(payload).map((bar) => {
    const reasons: Record<string, number> = {};
    for (const { id } of REASONS) {
      const value = bar.reasons?.[id];
      if (value) reasons[id] = value;
    }
    const covered = Object.values(reasons).reduce((sum, v) => sum + v, 0);
    if (bar.sum > covered) reasons[UNCLASSIFIED] = bar.sum - covered;
    return rowOf(bar, reasons, price);
  });
}

/** One row per bar by pool: the top pools by name, the rest folded. */
export function toPoolRows(
  payload: NonRelayablePayload,
  price: Record<string, number>,
  named: number = NAMED_POOLS,
): NonRelayableRow[] {
  const bars = sorted(payload);
  const lifetime = new Map<string, number>();
  for (const bar of bars) {
    for (const [pool, sats] of Object.entries(bar.pools)) {
      lifetime.set(pool, (lifetime.get(pool) ?? 0) + sats);
    }
  }
  const kept = new Set(
    [...lifetime.entries()]
      .filter(([, sats]) => sats > 0)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, named)
      .map(([pool]) => pool),
  );
  return bars.map((bar) => {
    const pools: Record<string, number> = {};
    const add = (id: string, sats: number) => {
      if (sats > 0) pools[id] = (pools[id] ?? 0) + sats;
    };
    for (const [pool, sats] of Object.entries(bar.pools)) {
      add(kept.has(pool) ? pool : OTHER_POOLS, sats);
    }
    add(UNATTRIBUTED, bar.dropped);
    return rowOf(bar, pools, price);
  });
}

const TAIL_COLORS: Record<string, string> = {
  [OTHER_POOLS]: `var(--series-${SERIES_SLOTS})`,
  [UNATTRIBUTED]: "var(--color-ink-600)",
};

export function poolSeries(rows: StackRow[]): PoolSeries[] {
  const ranked = rankPools(rows);
  const tail = (id: string) => (id in TAIL_COLORS ? 1 : 0);
  let rank = 0;
  return [...ranked]
    .sort((a, b) => tail(a.id) - tail(b.id))
    .map((pool) => ({
      ...pool,
      color:
        TAIL_COLORS[pool.id] ?? `var(--series-${(rank++ % SERIES_SLOTS) + 1})`,
    }));
}

/** The reason groups in precedence order, those with any payment only. */
export function reasonSeries(rows: StackRow[]): PoolSeries[] {
  const ranked = new Map(rankPools(rows).map((series) => [series.id, series]));
  return REASONS.flatMap(({ id, color }) => {
    const series = ranked.get(id);
    return series && series.total > 0 ? [{ ...series, color }] : [];
  });
}

export function yearTicks(
  rows: { month: string }[],
): { index: number; year: string }[] {
  const januaries = rows.flatMap((row, index) => {
    const year = row.month.slice(0, 4);
    return index > 0 && rows[index - 1].month.slice(0, 4) !== year
      ? [{ index, year }]
      : [];
  });
  const [firstYear] = rows[0].month.split("-");
  const crowded = januaries.length > 0 && januaries[0].index < 3;
  return crowded ? januaries : [{ index: 0, year: firstYear }, ...januaries];
}
