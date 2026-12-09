import type { PoolSeries, StackRow } from "../lib/pool-stack";
import { PoolStackChart } from "./PoolStackChart";

interface AcceleratorPoolsProps {
  rows: StackRow[];
  pools: PoolSeries[];
  years: { index: number; year: string }[];
}

export function AcceleratorPools({
  rows,
  pools,
  years,
}: AcceleratorPoolsProps) {
  return (
    <PoolStackChart
      title="BTC offchain fee, published by mempool.space"
      rows={rows}
      pools={pools}
      years={years}
      describe={(unit) =>
        `Offchain fees published by mempool.space, in ${unit === "btc" ? "BTC" : "US dollars"} per month, stacked by the pool that took them.`
      }
    />
  );
}

export default AcceleratorPools;
