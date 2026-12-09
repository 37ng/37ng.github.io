import { useMemo, useState, type CSSProperties } from "react";
import { BLOCKS_PER_HALVING, formatHeight } from "../lib/bitcoin-timeline";
import {
  annualizedShare,
  axisMax,
  axisTicks,
  formatAmount,
  formatAxis,
  formatShare,
  inUnit,
  sweepDelay,
  yearTicks,
  type RevenueBar,
  type Unit,
} from "../lib/onchain-revenue";

const PLOT_HEIGHT = 220;
const SERIES = {
  subsidy: {
    color: "currentColor",
    tone: 0.3,
    activeTone: 0.55,
    text: "color-mix(in srgb, var(--color-ink-300) 30%, transparent)",
  },
  fee: {
    color: "var(--color-signal-500)",
    tone: 1,
    text: "var(--color-signal-500)",
  },
};

const MONTH_NAMES = [
  "jan",
  "feb",
  "mar",
  "apr",
  "may",
  "jun",
  "jul",
  "aug",
  "sep",
  "oct",
  "nov",
  "dec",
];

function formatMonth(month: string): string {
  const [year, index] = month.split("-");
  return `${MONTH_NAMES[Number(index) - 1]} ${year}`;
}

interface OnchainRevenueProps {
  bars: RevenueBar[];
  blocksPerBar: number;
}

export function OnchainRevenue({ bars, blocksPerBar }: OnchainRevenueProps) {
  const [unit, setUnit] = useState<Unit>("btc");
  const [cursor, setCursor] = useState<number | null>(null);

  const selected = cursor ?? bars.length - 1;
  const row = bars[selected];
  const ceiling = useMemo(() => axisMax(bars, "total", unit), [bars, unit]);
  const ticks = useMemo(() => axisTicks(ceiling), [ceiling]);
  const years = useMemo(() => yearTicks(bars), [bars]);
  const firstPriced = bars.find((bar) => bar.btcUsd !== null);

  const parts = [
    { label: "subsidy", btc: row.subsidyBtc, series: SERIES.subsidy },
    { label: "fees", btc: row.feeBtc, series: SERIES.fee },
  ];

  return (
    <figure className="not-prose my-10 w-full border border-ink-700 p-5 text-ink-300">
      <div className="flex flex-col gap-1 font-mono text-[10px] sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
        <span className="text-signal-500">BTC miner revenue, onchain</span>
        <span className="whitespace-nowrap tabular-nums">
          {formatMonth(bars[0].month)} —{" "}
          {formatMonth(bars[bars.length - 1].endMonth)}
        </span>
      </div>

      <div className="mt-4 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-3 font-[family-name:var(--font-display)] text-2xl font-semibold tabular-nums text-ink-50 sm:text-3xl">
            <UnitToggle unit={unit} onChange={setUnit} />
            {parts.map((part, index) => (
              <span
                key={part.label}
                className="inline-flex items-baseline whitespace-nowrap"
              >
                {index > 0 && <span className="mr-3 opacity-35">+</span>}
                <span
                  className="mr-1.5 h-2.5 w-2.5 shrink-0 self-center"
                  style={{
                    background: part.series.color,
                    opacity: part.series.tone,
                  }}
                  aria-hidden="true"
                />
                <span
                  aria-label={part.label}
                  style={{ color: part.series.text }}
                >
                  {formatAmount(inUnit(part.btc, row, unit), unit)}
                </span>
              </span>
            ))}
          </div>
          <div className="font-mono text-[9px] tabular-nums opacity-70">
            {formatShare(annualizedShare(row.subsidyBtc + row.feeBtc, row))} of
            btc in circulation, annualized
          </div>
        </div>
        <div className="text-right font-mono text-[10px] whitespace-nowrap text-ink-50 tabular-nums">
          <div>{formatMonth(row.month)}</div>
          <div className="text-[9px] opacity-60">
            #{formatHeight(row.firstBlock)}
          </div>
        </div>
      </div>

      <Legend />

      <div className="mt-3 flex gap-2" onPointerLeave={() => setCursor(null)}>
        <div
          className="relative w-12 shrink-0 font-mono text-[9px] tabular-nums"
          style={{ height: PLOT_HEIGHT }}
          aria-hidden="true"
        >
          {ticks.map((tick) => (
            <span
              key={tick}
              className="chart-move absolute right-0 translate-y-1/2 opacity-55"
              style={{ bottom: `${(tick / ceiling) * 100}%` }}
            >
              {formatAxis(tick, unit)}
            </span>
          ))}
        </div>

        <div
          className="relative flex-1 touch-none select-none"
          style={{ height: PLOT_HEIGHT }}
          role="img"
          aria-label={`Onchain miner revenue per ${formatHeight(blocksPerBar)} blocks in ${unit === "btc" ? "BTC" : "US dollars"}, block subsidy with transaction fees stacked on top.`}
        >
          {ticks.map((tick) => (
            <div
              key={tick}
              className="chart-move pointer-events-none absolute inset-x-0 h-px"
              style={{
                bottom: `${(tick / ceiling) * 100}%`,
                background: "currentColor",
                opacity: tick === 0 ? 0.4 : 0.12,
              }}
              aria-hidden="true"
            />
          ))}

          <div className="absolute inset-0 flex">
            {bars.map((bar, index) => (
              <Column
                key={bar.firstBlock}
                row={bar}
                index={index}
                count={bars.length}
                unit={unit}
                ceiling={ceiling}
                active={cursor === index}
                onCursor={setCursor}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="mt-1.5 flex gap-2">
        <div className="w-12 shrink-0" aria-hidden="true" />
        <div className="relative h-3 flex-1 font-mono text-[9px] tabular-nums">
          {years.map(({ index, year }) => (
            <span
              key={`${year}-${index}`}
              className="absolute opacity-60"
              style={{ left: `${(index / bars.length) * 100}%` }}
            >
              {year}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-4 font-mono text-[9px] opacity-70">
        {formatHeight(blocksPerBar)} blocks (~1 month, 1/
        {BLOCKS_PER_HALVING / blocksPerBar} of a halving) per bar
        {unit === "usd"
          ? " · usd at the average price of the bar's first month"
          : ""}
        {unit === "usd" && firstPriced && firstPriced !== bars[0]
          ? `, from ${formatMonth(firstPriced.month)}`
          : ""}
      </div>
    </figure>
  );
}

function Column({
  row,
  index,
  count,
  unit,
  ceiling,
  active,
  onCursor,
}: {
  row: RevenueBar;
  index: number;
  count: number;
  unit: Unit;
  ceiling: number;
  active: boolean;
  onCursor: (index: number) => void;
}) {
  const fee = inUnit(row.feeBtc, row, unit) ?? 0;
  const subsidy = inUnit(row.subsidyBtc, row, unit) ?? 0;
  const feeHeight = ceiling === 0 ? 0 : fee / ceiling;
  const subsidyHeight = ceiling === 0 ? 0 : subsidy / ceiling;
  const sweep = `${sweepDelay(index, count)}ms`;

  return (
    <div
      className="relative h-full flex-1"
      onPointerEnter={() => onCursor(index)}
    >
      {active && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: "color-mix(in srgb, currentColor 8%, transparent)",
          }}
          aria-hidden="true"
        />
      )}
      <div
        className="chart-move absolute inset-x-0 bottom-0"
        style={{
          height: `${subsidyHeight * 100}%`,
          background: SERIES.subsidy.color,
          opacity: active ? SERIES.subsidy.activeTone : SERIES.subsidy.tone,
          transitionDelay: `${sweep}, ${sweep}, 0ms`,
        }}
      />
      <div
        className="chart-move absolute inset-x-0"
        style={{
          bottom: `${subsidyHeight * 100}%`,
          height: `${feeHeight * 100}%`,
          background: active ? "var(--color-signal-600)" : SERIES.fee.color,
          transitionDelay: `${sweep}, ${sweep}, 0ms`,
        }}
      />
    </div>
  );
}

function Legend() {
  const items = [
    { label: "block subsidy", series: SERIES.subsidy },
    { label: "tx fees", series: SERIES.fee },
  ];
  return (
    <div className="mt-4 flex gap-4 font-mono text-[10px]">
      {items.map((item) => (
        <span key={item.label} className="flex items-baseline gap-1.5">
          <span
            className="h-2 w-2 shrink-0 translate-y-[-1px]"
            style={{
              background: item.series.color,
              opacity: item.series.tone,
            }}
            aria-hidden="true"
          />
          {item.label}
        </span>
      ))}
    </div>
  );
}

function unitMark(active: boolean): CSSProperties {
  return active
    ? { color: "var(--color-ink-50)" }
    : {
        color: "var(--color-ink-950)",
        WebkitTextStroke: "1px var(--color-ink-50)",
      };
}

function UnitToggle({
  unit,
  onChange,
}: {
  unit: Unit;
  onChange: (unit: Unit) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(unit === "btc" ? "usd" : "btc")}
      aria-label={`Showing ${unit === "btc" ? "BTC" : "US dollars"}, switch to ${unit === "btc" ? "US dollars" : "BTC"}`}
      className="mr-4 inline-flex cursor-pointer items-baseline gap-0.5 font-mono text-[1em] font-normal"
    >
      <span style={unitMark(unit === "btc")}>₿</span>
      <span className="opacity-35">/</span>
      <span style={unitMark(unit === "usd")}>$</span>
    </button>
  );
}

export default OnchainRevenue;
