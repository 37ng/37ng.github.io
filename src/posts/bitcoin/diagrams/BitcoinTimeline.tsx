import { useMemo, useRef, useState } from "react";
import {
  BARS,
  barAt,
  barX,
  BLOCKS_PER_BAR,
  feeOnlyShare,
  feeWorth,
  formatBtc,
  formatHeight,
  formatShare,
  formatUsd,
  halvingIndices,
  normalize,
  spineY,
  usdWorth,
} from "../lib/bitcoin-timeline";

const FAKE_OUT_OF_BAND_RATIO = 0.35;

const MIN_USD = 1;

function floorUsd(usd: number): number {
  return Math.max(usd, MIN_USD);
}

const BAR_TONE = 0.8;

const OFFCHAIN_TONE_RATIO = 0.5;

interface BitcoinTimelineProps {
  variant?: "stage" | "post";
}

export function BitcoinTimeline({ variant = "post" }: BitcoinTimelineProps) {
  const chartRef = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const selected = hovered ?? BARS.length - 1;
  const bar = BARS[selected];
  const halvings = useMemo(() => halvingIndices(BARS), []);

  const outOfBandBtc = bar.feeBtc * FAKE_OUT_OF_BAND_RATIO;
  const outOfBandUsd = usdWorth(outOfBandBtc, bar);
  const outOfBandShare = feeOnlyShare(bar) * FAKE_OUT_OF_BAND_RATIO;

  const barHeights = useMemo(() => {
    const totals = BARS.map((entry) =>
      floorUsd(feeWorth(entry) * (1 + FAKE_OUT_OF_BAND_RATIO)),
    );
    const totalHeights = normalize(totals, { log: true, floor: 0.03 });
    const onchainShare = 1 / (1 + FAKE_OUT_OF_BAND_RATIO);
    const onchain = totalHeights.map((height) => height * onchainShare);
    const offchain = totalHeights.map((height) => height * (1 - onchainShare));
    return { onchain, offchain };
  }, []);

  const readFromEvent = (clientX: number) => {
    const chart = chartRef.current;
    if (!chart) return;
    const { left, width } = chart.getBoundingClientRect();
    if (width === 0) return;
    setHovered(barAt((clientX - left) / width, BARS.length));
  };

  const stage = variant === "stage";
  const title = "var(--stage-title,var(--color-ink-50))";
  const accent = "var(--hero-accent,var(--accent,var(--color-signal-500)))";

  return (
    <div
      className={
        stage
          ? "pointer-events-auto w-full max-w-xl"
          : "not-prose my-10 w-full border border-ink-700 p-5"
      }
      style={{ color: title }}
    >
      <div className="flex items-baseline justify-between font-mono text-[10px]">
        <span style={{ color: accent }}>bitcoin tx fees</span>
        <span className="tabular-nums">
          {bar.month}{" "}
          <span className="inline-block w-[9ch] text-left">
            #{formatHeight(bar.startHeight)}
          </span>
        </span>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
        <Readout
          label="onchain"
          value={`${formatBtc(bar.feeBtc)} / ${formatUsd(feeWorth(bar))}`}
          sub={`annualized ${formatShare(feeOnlyShare(bar))}`}
          title={title}
        />
        <Readout
          label="offchain"
          value={`${formatBtc(outOfBandBtc)} / ${formatUsd(outOfBandUsd)}`}
          sub={`annualized ${formatShare(outOfBandShare)}`}
          title={title}
          opacity={OFFCHAIN_TONE_RATIO}
        />
      </dl>

      <div
        ref={chartRef}
        role="slider"
        tabIndex={0}
        aria-label="Block height"
        aria-valuemin={0}
        aria-valuemax={BARS.length - 1}
        aria-valuenow={selected}
        aria-valuetext={`${bar.month}, from block ${bar.startHeight}, ${formatBtc(bar.feeBtc)} fees over the period, ${formatShare(feeOnlyShare(bar))} of all BTC issued per year`}
        className="mt-4 cursor-crosshair touch-none select-none"
        onPointerMove={(event) => readFromEvent(event.clientX)}
        onKeyDown={(event) => {
          const next =
            event.key === "ArrowLeft"
              ? selected - 1
              : event.key === "ArrowRight"
                ? selected + 1
                : null;
          if (next === null) return;
          event.preventDefault();
          setHovered(Math.min(BARS.length - 1, Math.max(0, next)));
        }}
      >
        <div className="relative h-20">
          <svg
            viewBox={`0 0 ${BARS.length} 100`}
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            <g fill="currentColor">
              {barHeights.onchain.map((height, i) => (
                <rect
                  key={i}
                  x={i + 0.08}
                  width={0.84}
                  y={100 - spineY(height)}
                  height={spineY(height)}
                  opacity={BAR_TONE}
                />
              ))}
              {barHeights.offchain.map((height, i) => {
                const onchainTop = 100 - spineY(barHeights.onchain[i]);
                return (
                  <rect
                    key={i}
                    x={i + 0.08}
                    width={0.84}
                    y={onchainTop - spineY(height)}
                    height={spineY(height)}
                    opacity={BAR_TONE * OFFCHAIN_TONE_RATIO}
                  />
                );
              })}
            </g>
            <rect
              x={selected + 0.08}
              width={0.84}
              y={100 - spineY(barHeights.onchain[selected])}
              height={spineY(barHeights.onchain[selected])}
              style={{ fill: accent }}
            />
            <rect
              x={selected + 0.08}
              width={0.84}
              y={
                100 -
                spineY(barHeights.onchain[selected]) -
                spineY(barHeights.offchain[selected])
              }
              height={spineY(barHeights.offchain[selected])}
              style={{ fill: accent, opacity: OFFCHAIN_TONE_RATIO }}
            />
          </svg>
        </div>

        <div className="relative mt-1.5 h-8">
          <div
            className="absolute inset-x-0 top-0 h-px"
            style={{ background: "currentColor", opacity: 0.5 }}
          />
          {halvings.map((index, order) => (
            <div
              key={index}
              className="absolute top-0"
              style={{ left: `${barX(index, BARS.length) * 100}%` }}
            >
              <div
                className="w-px"
                style={{ height: 5, background: "currentColor", opacity: 0.7 }}
              />
              <span
                className={`absolute top-[9px] font-mono text-[9px] whitespace-nowrap ${
                  order === 0 ? "left-0" : "left-0 -translate-x-1/2"
                }`}
                style={{ opacity: 0.8 }}
              >
                {BARS[index].month.slice(0, 4)}
              </span>
            </div>
          ))}
          <div
            className="absolute top-0 w-px"
            style={{
              left: `${(barX(selected, BARS.length) + 0.5 / BARS.length) * 100}%`,
              height: 5,
              background: accent,
            }}
          />
        </div>
      </div>

      <div
        className="mt-1 font-mono text-[9px] whitespace-nowrap"
        style={{ opacity: 0.8 }}
      >
        pseudo data · {formatHeight(BLOCKS_PER_BAR)} blocks(~1 month) per bar
      </div>
      <div
        className="font-mono text-[9px] whitespace-nowrap"
        style={{ opacity: 0.8 }}
      >
        onchain, offchain(fake) · per bar total · usd of the day · log
      </div>
    </div>
  );
}

function Readout({
  label,
  value,
  sub,
  title,
  opacity = 1,
}: {
  label: string;
  value: string;
  sub: string;
  title: string;
  opacity?: number;
}) {
  return (
    <div style={{ opacity }}>
      <dt className="font-mono text-[9px]" style={{ opacity: 0.85 }}>
        {label}
      </dt>
      <dd
        className="mt-1 overflow-hidden font-[family-name:var(--font-display)] text-xl font-semibold tabular-nums whitespace-nowrap"
        style={{ color: title }}
      >
        {value}
      </dd>
      <dd
        className="font-mono text-[9px] whitespace-nowrap"
        style={{ opacity: 0.85 }}
      >
        {sub}
      </dd>
    </div>
  );
}
