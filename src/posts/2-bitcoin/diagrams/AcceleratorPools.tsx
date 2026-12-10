import { BLOCKS_PER_HALVING, formatHeight } from "../lib/bitcoin-timeline";
import type { PoolSeries, StackRow } from "../lib/pool-stack";
import { PoolStackChart } from "./PoolStackChart";

interface AcceleratorPoolsProps {
  rows: StackRow[];
  pools: PoolSeries[];
  years: { index: number; year: string }[];
  blocksPerBar: number;
}

export function AcceleratorPools({
  rows,
  pools,
  years,
  blocksPerBar,
}: AcceleratorPoolsProps) {
  return (
    <PoolStackChart
      title="BTC offchain fee, published by mempool.space"
      rows={rows}
      pools={pools}
      years={years}
      allLabel="all time"
      rowNoun="bar"
      footnote={`${formatHeight(blocksPerBar)} blocks (~1 month, 1/${BLOCKS_PER_HALVING / blocksPerBar} of a halving) per bar`}
      describe={(unit) =>
        `Offchain fees published by mempool.space, in ${unit === "btc" ? "BTC" : "US dollars"} per ${formatHeight(blocksPerBar)} blocks, stacked by the pool that took them.`
      }
    />
  );
}

export default AcceleratorPools;
