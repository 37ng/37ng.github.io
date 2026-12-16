export const BLOCKS_PER_HALVING = 210_000;
export const INITIAL_SUBSIDY_BTC = 50;

export function subsidyAt(height: number): number {
  const halvings = Math.floor(height / BLOCKS_PER_HALVING);
  return halvings >= 33 ? 0 : INITIAL_SUBSIDY_BTC / 2 ** halvings;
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

export function formatUsd(usd: number): string {
  if (usd >= 1000) return `$${compactSuffix(usd, 3)}`;
  if (usd >= 1) return `$${usd.toFixed(2)}`;
  if (usd > 0 && usd < COMPACT_BELOW) return `$${compactExponent(usd, 2)}`;
  return `$${trimZeros(usd.toPrecision(2))}`;
}

export function formatHeight(height: number): string {
  return Math.round(height).toLocaleString("en-US");
}

export const BLOCKS_PER_YEAR = 52_560;

export function supplyAt(height: number): number {
  const halvings = Math.floor(height / BLOCKS_PER_HALVING);
  let supply = 0;
  for (let epoch = 0; epoch < Math.min(halvings, 33); epoch += 1) {
    supply += BLOCKS_PER_HALVING * (INITIAL_SUBSIDY_BTC / 2 ** epoch);
  }
  return supply + (height % BLOCKS_PER_HALVING) * subsidyAt(height);
}

export function formatShare(percent: number): string {
  if (percent >= 100) {
    return `${percent.toLocaleString("en-US", { maximumFractionDigits: 0 })}%`;
  }
  if (percent >= 1) return `${percent.toFixed(2)}%`;
  return `${trimZeros(percent.toPrecision(2))}%`;
}
