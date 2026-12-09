import { MONTHS, POOLS, yearTicks } from "../lib/accelerator-pools";
import { PoolStackChart } from "./PoolStackChart";

const YEARS = yearTicks();

export function AcceleratorPools() {
  return (
    <PoolStackChart
      title="BTC offchain fee, published by mempool.space"
      rows={MONTHS}
      pools={POOLS}
      years={YEARS}
      describe={(unit) =>
        `Offchain fees published by mempool.space, in ${unit === "btc" ? "BTC" : "US dollars"} per month, stacked by the pool that took them.`
      }
    />
  );
}

export default AcceleratorPools;
