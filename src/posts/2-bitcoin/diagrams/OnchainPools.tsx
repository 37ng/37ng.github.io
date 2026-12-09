import { BLOCKS_PER_HALVING, formatHeight } from "../lib/bitcoin-timeline";
import type { PoolSeries, StackRow } from "../lib/pool-stack";
import { PoolStackChart } from "./PoolStackChart";

interface OnchainPoolsProps {
  rows: StackRow[];
  pools: PoolSeries[];
  years: { index: number; year: string }[];
  blocksPerBar: number;
}

export function OnchainPools({
  rows,
  pools,
  years,
  blocksPerBar,
}: OnchainPoolsProps) {
  return (
    <PoolStackChart
      title="BTC miner revenue by pool, onchain"
      rows={rows}
      pools={pools}
      years={years}
      allLabel="all time"
      rowNoun="bar"
      idle="latest"
      footnote={`subsidy + tx fees · ${formatHeight(blocksPerBar)} blocks (~1 month, 1/${BLOCKS_PER_HALVING / blocksPerBar} of a halving) per bar`}
      describe={(unit) =>
        `Onchain miner revenue, block subsidy plus transaction fees, in ${unit === "btc" ? "BTC" : "US dollars"} per ${formatHeight(blocksPerBar)} blocks, stacked by the pool that mined them.`
      }
    />
  );
}

export default OnchainPools;
