import { useMemo, useState } from "react";
import { formatHeight } from "../lib/bitcoin-timeline";
import {
  annualizedShare,
  axisMax,
  axisTicks,
  feeShareOfRevenue,
  formatAmount,
  formatAxis,
  formatShare,
  inUnit,
  isLatest,
  revenueBtc,
  yearTicks,
  type Mode,
  type RevenueMonth,
  type Unit,
} from "../lib/onchain-revenue";

const PLOT_HEIGHT = 220;
const SUBSIDY_TONE = 0.3;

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
  months: RevenueMonth[];
}

export function OnchainRevenue({ months }: OnchainRevenueProps) {
  const [mode, setMode] = useState<Mode>("fee");
  const [unit, setUnit] = useState<Unit>("btc");
  const [cursor, setCursor] = useState<number | null>(null);

  const selected = cursor ?? months.length - 1;
  const row = months[selected];
  const ceiling = useMemo(
    () => axisMax(months, mode, unit),
    [months, mode, unit],
  );
  const ticks = useMemo(() => axisTicks(ceiling), [ceiling]);
  const years = useMemo(() => yearTicks(months), [months]);

  const amount = revenueBtc(row, mode);
  const value = inUnit(amount, row, unit);
  const latest = isLatest(months, selected);

  return (
    <figure className="not-prose my-10 w-full border border-ink-700 p-5 text-ink-300">
      <div className="flex flex-col gap-1 font-mono text-[10px] sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
        <span className="text-signal-500">BTC miner revenue, onchain</span>
        <span className="whitespace-nowrap tabular-nums">
          {formatMonth(months[0].month)} —{" "}
          {formatMonth(months[months.length - 1].month)}
        </span>
      </div>

      <div className="mt-4 flex items-end justify-between gap-4">
        <div>
          <div className="font-[family-name:var(--font-display)] text-2xl font-semibold tabular-nums text-ink-50 sm:text-3xl">
            <UnitToggle unit={unit} onChange={setUnit} />
            <span className="ml-3">{formatAmount(value, unit)}</span>
          </div>
          <div className="font-mono text-[9px] whitespace-nowrap tabular-nums opacity-70">
            annualized {formatShare(annualizedShare(amount, row))} of supply
            {mode === "fee"
              ? ` · ${formatShare(feeShareOfRevenue(row))} of revenue`
              : ""}
          </div>
        </div>
        <div className="text-right font-mono text-[10px] whitespace-nowrap text-ink-50 tabular-nums">
          <div>{formatMonth(row.month)}</div>
          <div className="text-[9px] opacity-60">
            #{formatHeight(row.firstBlock)}
            {latest ? ` – #${formatHeight(row.lastBlock)} so far` : ""}
          </div>
        </div>
      </div>

      <ModeToggle mode={mode} onChange={setMode} />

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
          aria-label={`Onchain miner revenue per month in ${unit === "btc" ? "BTC" : "US dollars"}, ${mode === "fee" ? "transaction fees only" : "transaction fees and block subsidy"}.`}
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
            {months.map((month, index) => (
              <Column
                key={month.month}
                row={month}
                index={index}
                mode={mode}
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
              style={{ left: `${(index / months.length) * 100}%` }}
            >
              {year}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-4 font-mono text-[9px] opacity-70">
        bitcoin chain via bigquery · calendar month (utc) by block time ·{" "}
        {unit === "usd" ? "usd at the month's average price · " : ""}
        latest month in progress
      </div>
    </figure>
  );
}

function Column({
  row,
  index,
  mode,
  unit,
  ceiling,
  active,
  onCursor,
}: {
  row: RevenueMonth;
  index: number;
  mode: Mode;
  unit: Unit;
  ceiling: number;
  active: boolean;
  onCursor: (index: number) => void;
}) {
  const fee = inUnit(row.feeBtc, row, unit) ?? 0;
  const subsidy =
    mode === "total" ? (inUnit(row.subsidyBtc, row, unit) ?? 0) : 0;
  const feeHeight = ceiling === 0 ? 0 : fee / ceiling;
  const subsidyHeight = ceiling === 0 ? 0 : subsidy / ceiling;
  const sweep = `${index * 6}ms`;

  return (
    <div
      className="relative h-full flex-1"
      onPointerEnter={() => onCursor(index)}
    >
      {active && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "color-mix(in srgb, var(--color-signal-500) 9%, transparent)",
            boxShadow:
              "inset 1px 0 0 0 var(--color-signal-500), inset -1px 0 0 0 var(--color-signal-500)",
          }}
          aria-hidden="true"
        />
      )}
      <div
        className="chart-move absolute inset-x-px bottom-0"
        style={{
          height: `${feeHeight * 100}%`,
          background: active ? "var(--color-signal-500)" : "currentColor",
          transitionDelay: `${sweep}, ${sweep}, 0ms`,
        }}
      />
      <div
        className="chart-move absolute inset-x-px"
        style={{
          bottom: `${feeHeight * 100}%`,
          height: `${subsidyHeight * 100}%`,
          background: active ? "var(--color-signal-500)" : "currentColor",
          opacity: SUBSIDY_TONE,
          transitionDelay: `${sweep}, ${sweep}, 0ms`,
        }}
      />
    </div>
  );
}

function ModeToggle({
  mode,
  onChange,
}: {
  mode: Mode;
  onChange: (mode: Mode) => void;
}) {
  const options: { id: Mode; label: string }[] = [
    { id: "fee", label: "tx fees" },
    { id: "total", label: "tx fees + subsidy" },
  ];
  return (
    <div
      className="mt-4 flex gap-4 font-mono text-[10px]"
      role="group"
      aria-label="Revenue shown"
    >
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={mode === option.id}
          onClick={() => onChange(option.id)}
          className="flex cursor-pointer items-baseline gap-1.5"
          style={{ opacity: mode === option.id ? 1 : 0.45 }}
        >
          <span
            className="h-2 w-2 shrink-0 translate-y-[-1px]"
            style={{
              background: "currentColor",
              opacity: option.id === "fee" ? 1 : SUBSIDY_TONE,
            }}
            aria-hidden="true"
          />
          {option.label}
        </button>
      ))}
    </div>
  );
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
      <span style={{ opacity: unit === "btc" ? 1 : 0.35 }}>₿</span>
      <span className="opacity-35">/</span>
      <span style={{ opacity: unit === "usd" ? 1 : 0.35 }}>$</span>
    </button>
  );
}

export default OnchainRevenue;
