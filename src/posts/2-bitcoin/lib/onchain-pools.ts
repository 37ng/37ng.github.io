import { monthOf, type SourcePayload } from "./onchain-revenue";
import {
  rankPools,
  SERIES_SLOTS,
  type PoolSeries,
  type StackRow,
} from "./pool-stack";

export const NAMED_POOLS = SERIES_SLOTS - 1;
export const OTHER_POOLS = "other pools";
export const UNATTRIBUTED = "unattributed";

const TAIL_COLORS: Record<string, string> = {
  [OTHER_POOLS]: `var(--series-${SERIES_SLOTS})`,
  [UNATTRIBUTED]: "var(--color-ink-600)",
};

export function toPoolRows(
  payload: SourcePayload,
  price: Record<string, number>,
  named: number = NAMED_POOLS,
): StackRow[] {
  const bars = [...payload.bars].sort((a, b) => a.first_block - b.first_block);
  const lifetime = new Map<string, number>();
  for (const bar of bars) {
    for (const share of bar.pools ?? []) {
      const sats = share.subsidy_sats + share.fee_sats;
      lifetime.set(share.pool, (lifetime.get(share.pool) ?? 0) + sats);
    }
  }
  const kept = new Set(
    [...lifetime.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, named)
      .map(([pool]) => pool),
  );

  return bars.map((bar) => {
    const pools: Record<string, number> = {};
    const add = (id: string, sats: number) => {
      if (sats > 0) pools[id] = (pools[id] ?? 0) + sats;
    };
    for (const share of bar.pools ?? []) {
      add(
        kept.has(share.pool) ? share.pool : OTHER_POOLS,
        share.subsidy_sats + share.fee_sats,
      );
    }
    const sum = bar.subsidy_sats + bar.fee_sats;
    const attributed = Object.values(pools).reduce((a, b) => a + b, 0);
    add(UNATTRIBUTED, sum - attributed);
    const month = monthOf(bar.first_time);
    return {
      key: String(bar.first_block),
      firstBlock: bar.first_block,
      month,
      endMonth: monthOf(bar.last_time),
      pools,
      sum,
      btcUsd: price[month] ?? 0,
    };
  });
}

export function poolSeries(rows: StackRow[]): PoolSeries[] {
  const ranked = rankPools(rows);
  const named = ranked.filter((pool) => !(pool.id in TAIL_COLORS));
  const tail = ranked.filter((pool) => pool.id in TAIL_COLORS);
  return [
    ...named.map((pool, rank) => ({
      ...pool,
      color: `var(--series-${(rank % (SERIES_SLOTS - 1)) + 1})`,
    })),
    ...tail
      .sort((a, b) =>
        a.id === OTHER_POOLS ? -1 : b.id === OTHER_POOLS ? 1 : 0,
      )
      .map((pool) => ({ ...pool, color: TAIL_COLORS[pool.id] })),
  ];
}
