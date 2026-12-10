import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ONCHAIN_REVENUE_PATH } from "./onchain-revenue-source";
import { ACCELERATOR_POOLS_PATH } from "./accelerator-pools";

interface OnchainBar {
  first_block: number;
  blocks: number;
  first_time: number;
  last_time: number;
  subsidy_sats: number;
  fee_sats: number;
}

interface OffchainBar {
  first_block: number;
  sum: number;
}

export interface RevenueScale {
  bars: number;
  blocks: number;
  firstBlock: number;
  lastBlock: number;
  firstTime: number;
  lastTime: number;
  subsidy: number;
  fee: number;
  offchain: number;
}

export function revenueScale(
  onchain: OnchainBar[],
  offchain: OffchainBar[],
): RevenueScale {
  const byFirst = new Map(onchain.map((bar) => [bar.first_block, bar]));
  const pairs = offchain.flatMap((off) => {
    const on = byFirst.get(off.first_block);
    return on ? [{ on, off }] : [];
  });
  if (pairs.length === 0) throw new Error("no overlapping bars");
  const blocks = pairs.reduce((sum, { on }) => sum + on.blocks, 0);
  const total = (pick: (p: (typeof pairs)[number]) => number) =>
    pairs.reduce((sum, p) => sum + pick(p), 0) / blocks;
  const first = pairs[0].on;
  const last = pairs[pairs.length - 1].on;
  return {
    bars: pairs.length,
    blocks,
    firstBlock: first.first_block,
    lastBlock: last.first_block + last.blocks - 1,
    firstTime: first.first_time,
    lastTime: last.last_time,
    subsidy: total(({ on }) => on.subsidy_sats),
    fee: total(({ on }) => on.fee_sats),
    offchain: total(({ off }) => off.sum),
  };
}

export function loadRevenueScale(): RevenueScale {
  const read = (path: string) =>
    JSON.parse(readFileSync(resolve(process.cwd(), path), "utf8"));
  return revenueScale(
    read(ONCHAIN_REVENUE_PATH).bars,
    read(ACCELERATOR_POOLS_PATH).bars,
  );
}
