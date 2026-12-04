import barData from "../data/pseudo-bars.json";

export interface Bar {
  startHeight: number;
  month: string;
  feeBtc: number;
  btcUsd: number;
}

export const BARS: Bar[] = barData.bars as Bar[];

export const BLOCKS_PER_BAR = barData.blocksPerBar;

export const BLOCKS_PER_HALVING = 210_000;
export const INITIAL_SUBSIDY_BTC = 50;

export function subsidyAt(height: number): number {
  const halvings = Math.floor(height / BLOCKS_PER_HALVING);
  return halvings >= 33 ? 0 : INITIAL_SUBSIDY_BTC / 2 ** halvings;
}

export function barAt(position: number, count: number = BARS.length): number {
  return Math.min(count - 1, Math.max(0, Math.floor(position * count)));
}

export function barX(index: number, count: number = BARS.length): number {
  return index / count;
}

export function halvingIndices(bars: Bar[] = BARS): number[] {
  return bars
    .map((bar, i) => i)
    .filter(
      (i) =>
        i === 0 ||
        subsidyAt(bars[i].startHeight) !== subsidyAt(bars[i - 1].startHeight),
    );
}

const SPINE_PAD = 4;

export function spineY(height: number): number {
  return SPINE_PAD + (100 - 2 * SPINE_PAD) * height;
}

export function usdWorth(btc: number, bar: Bar): number {
  return btc * bar.btcUsd;
}

export function feeWorth(bar: Bar): number {
  return usdWorth(bar.feeBtc, bar);
}

export function subsidyBtcOverBar(bar: Bar): number {
  return BLOCKS_PER_BAR * subsidyAt(bar.startHeight);
}

export function barWorth(bar: Bar): number {
  return usdWorth(bar.feeBtc + subsidyBtcOverBar(bar), bar);
}

export function subsidyWorth(bar: Bar): number {
  return usdWorth(subsidyBtcOverBar(bar), bar);
}

const COMPACT_BELOW = 0.01;

export function formatBtc(btc: number): string {
  if (btc > 0 && btc < COMPACT_BELOW) return `₿${compactExponent(btc, 3)}`;
  if (btc >= 1000) return `₿${compactSuffix(btc, 3)}`;
  return `₿${trimZeros(btc.toPrecision(3))}`;
}

function trimZeros(text: string): string {
  return text.includes(".") ? text.replace(/\.?0+$/, "") : text;
}

function compactExponent(value: number, sigFigs: number): string {
  const decimals = sigFigs - 1;
  const [mantissa, exponent] = value.toExponential(decimals).split("e");
  const digits = mantissa.replace(".", "").replace(/0+$/, "") || "0";
  return `${digits}e${Number(exponent) - decimals}`;
}

function compactSuffix(value: number, sigFigs: number): string {
  const [divisor, suffix] =
    Math.abs(value) >= 1_000_000 ? [1_000_000, "m"] : [1000, "k"];
  return `${trimZeros((value / divisor).toPrecision(sigFigs))}${suffix}`;
}

export function formatSubsidy(btc: number): string {
  return btc >= 0.01 ? `₿${btc}` : formatBtc(btc);
}

export function formatUsd(usd: number): string {
  if (usd >= 1000) return `$${compactSuffix(usd, 3)}`;
  if (usd >= 1) return `$${usd.toFixed(2)}`;
  if (usd > 0 && usd < COMPACT_BELOW) return `$${compactExponent(usd, 2)}`;
  return `$${trimZeros(usd.toPrecision(2))}`;
}

export function formatHeight(height: number): string {
  return Math.round(height).toLocaleString("en-US");
}

export function normalize(
  values: number[],
  { log = false, floor = 0.08 }: { log?: boolean; floor?: number } = {},
): number[] {
  const positive = values.filter((value) => value > 0);
  const smallest = positive.length > 0 ? Math.min(...positive) : 1;
  const scaled = log
    ? values.map((value) => Math.log(Math.max(value, smallest)))
    : values;
  const min = Math.min(...scaled);
  const max = Math.max(...scaled);
  if (max === min) return values.map(() => 1);
  return scaled.map((v) => floor + (1 - floor) * ((v - min) / (max - min)));
}

export const BLOCKS_PER_YEAR = 52_560;

export const BARS_PER_YEAR = BLOCKS_PER_YEAR / BLOCKS_PER_BAR;

export function supplyAt(height: number): number {
  const halvings = Math.floor(height / BLOCKS_PER_HALVING);
  let supply = 0;
  for (let epoch = 0; epoch < Math.min(halvings, 33); epoch += 1) {
    supply += BLOCKS_PER_HALVING * (INITIAL_SUBSIDY_BTC / 2 ** epoch);
  }
  return supply + (height % BLOCKS_PER_HALVING) * subsidyAt(height);
}

export function supplyAfter(bar: Bar): number {
  return supplyAt(bar.startHeight + BLOCKS_PER_BAR);
}

export function annualRevenueBtc(bar: Bar): number {
  return BARS_PER_YEAR * (bar.feeBtc + subsidyBtcOverBar(bar));
}

export function annualFeeRevenueBtc(bar: Bar): number {
  return BARS_PER_YEAR * bar.feeBtc;
}

export function onchainShare(bar: Bar): number {
  return (annualRevenueBtc(bar) / supplyAfter(bar)) * 100;
}

export function feeOnlyShare(bar: Bar): number {
  return (annualFeeRevenueBtc(bar) / supplyAfter(bar)) * 100;
}

export function formatShare(percent: number): string {
  if (percent >= 100) {
    return `${percent.toLocaleString("en-US", { maximumFractionDigits: 0 })}%`;
  }
  if (percent >= 1) return `${percent.toFixed(2)}%`;
  return `${trimZeros(percent.toPrecision(2))}%`;
}

export function formatBtcBulk(btc: number): string {
  if (btc < 10_000) {
    return `₿${btc.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
  }
  return `₿${btc.toLocaleString("en-US", { notation: "compact", maximumFractionDigits: 2 })}`;
}
