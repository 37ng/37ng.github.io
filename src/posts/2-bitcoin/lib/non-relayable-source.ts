import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { NonRelayableBar, NonRelayableData } from "./non-relayable";

export const NON_RELAYABLE_PATH =
  "../bitcoin-private-blockspace/chain/non-relayable/non_relayable_by_height.json";

export function readNonRelayable(
  path: string = resolve(process.cwd(), NON_RELAYABLE_PATH),
): NonRelayableData {
  const raw = JSON.parse(readFileSync(path, "utf8")) as {
    bar_blocks: number;
    bars: NonRelayableBar[];
  };
  return {
    barBlocks: raw.bar_blocks,
    bars: [...raw.bars].sort((a, b) => a.first_block - b.first_block),
  };
}
