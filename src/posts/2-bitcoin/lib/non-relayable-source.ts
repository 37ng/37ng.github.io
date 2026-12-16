import price from "../data/price.json";
import { fetchBlockspace } from "./blockspace-data";
import {
  poolSeries,
  reasonSeries,
  toPoolRows,
  toReasonRows,
  yearTicks,
  type NonRelayablePayload,
} from "./non-relayable";

export const NON_RELAYABLE_PATH =
  "chain/non-relayable/non_relayable_by_height.json";

const PRICE = price as Record<string, number>;

export async function loadNonRelayable() {
  const payload =
    await fetchBlockspace<NonRelayablePayload>(NON_RELAYABLE_PATH);
  const reasonRows = toReasonRows(payload, PRICE);
  const poolRows = toPoolRows(payload, PRICE);
  return {
    blocksPerBar: payload.bar_blocks,
    reasonRows,
    reasons: reasonSeries(reasonRows),
    poolRows,
    pools: poolSeries(poolRows),
    years: yearTicks(reasonRows),
  };
}
