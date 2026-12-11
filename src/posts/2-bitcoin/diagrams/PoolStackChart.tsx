import { useMemo, useState } from "react";
import { UnitToggle } from "./UnitToggle";
import { formatHeight } from "../lib/bitcoin-timeline";
import { formatAxis, sweepDelay } from "../lib/onchain-revenue";
import {
  amountOf,
  axisMaxOf,
  axisTicks,
  formatMonth,
  formatShare,
  formatValue,
  grandTotalOf,
  lifetimeShareOf,
  poolTotal,
  position,
  shareOfMonth,
  stackOf,
  toBtc,
  totalOf,
  unitMark,
  type PoolSeries,
  type Segment,
  type StackRow,
  type Unit,
} from "../lib/pool-stack";

const PLOT_HEIGHT = 240;
const GAPLESS_ABOVE = 100;

export interface PoolStackChartProps {
  title: string;
  rows: StackRow[];
  pools: PoolSeries[];
  years: { index: number; year: string }[];
  describe: (unit: Unit) => string;
  allLabel?: string;
  rowNoun?: string;
  idle?: "total" | "latest";
  footnote?: string;
}

export interface Chart {
  rows: StackRow[];
  pools: PoolSeries[];
  allLabel: string;
  rowNoun: string;
}

export function PoolStackChart({
  title,
  rows,
  pools,
  years,
  describe,
  allLabel = "all months",
  rowNoun = "month",
  idle = "total",
  footnote,
}: PoolStackChartProps) {
  const [selected, setSelected] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [cursor, setCursor] = useState<number | null>(null);
  const [unit, setUnit] = useState<Unit>("btc");

  const shown = cursor ?? (idle === "latest" ? rows.length - 1 : null);
  const row = shown === null ? null : rows[shown];
  const chart: Chart = { rows, pools, allLabel, rowNoun };
  const stacks = useMemo(
    () => rows.map((entry) => stackOf(entry, pools, unit)),
    [rows, pools, unit],
  );
  const ceiling = useMemo(
    () => axisMaxOf(rows, selected, unit),
    [rows, selected, unit],
  );
  const ticks = useMemo(() => axisTicks(ceiling), [ceiling]);
  const toggle = (id: string) =>
    setSelected((current) => (current === id ? null : id));

  return (
    <figure className="not-prose my-10 w-full border border-ink-700 p-5 text-ink-300">
      <div className="flex flex-col gap-1 font-mono text-[10px] sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
        <span className="text-signal-500">{title}</span>
        <span className="whitespace-nowrap tabular-nums">
          {formatMonth(rows[0].month)} —{" "}
          {formatMonth(
            rows[rows.length - 1].endMonth ?? rows[rows.length - 1].month,
          )}
        </span>
      </div>

      <Readout
        chart={chart}
        selected={selected}
        row={row}
        unit={unit}
        onUnit={setUnit}
      />

      <div className="mt-5 flex gap-2">
        <div
          className="relative w-12 shrink-0 font-mono text-[9px] tabular-nums"
          style={{ height: PLOT_HEIGHT }}
          aria-hidden="true"
        >
          {ticks.map((tick, slot) => (
            <span
              key={slot}
              className="chart-move absolute right-0 translate-y-1/2 opacity-55"
              style={{ bottom: `${position(tick, ceiling) * 100}%` }}
            >
              {formatAxis(unit === "btc" ? toBtc(tick) : tick, unit)}
            </span>
          ))}
        </div>

        <div
          className="relative flex-1 touch-none select-none"
          style={{ height: PLOT_HEIGHT }}
          role="img"
          aria-label={`${describe(unit)}${selected ? ` Showing ${selected} alone.` : ""}`}
        >
          {ticks.map((tick, slot) => (
            <div
              key={slot}
              className="chart-move pointer-events-none absolute inset-x-0 h-px"
              style={{
                bottom: `${position(tick, ceiling) * 100}%`,
                background: "currentColor",
                opacity: tick === 0 ? 0.4 : 0.12,
              }}
              aria-hidden="true"
            />
          ))}

          <div className="absolute inset-0 flex">
            {rows.map((entry, index) => (
              <PoolColumn
                key={entry.key}
                stack={stacks[index]}
                count={rows.length}
                ceiling={ceiling}
                index={index}
                cursor={shown}
                selected={selected}
                focus={selected ?? hovered}
                unit={unit}
                onCursor={setCursor}
                onToggle={toggle}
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
              style={{ left: `${(index / rows.length) * 100}%` }}
            >
              {year}
            </span>
          ))}
        </div>
      </div>

      <PoolLegend
        chart={chart}
        selected={selected}
        focus={selected ?? hovered}
        row={row}
        unit={unit}
        onHover={setHovered}
        onToggle={toggle}
        onClear={() => setSelected(null)}
      />

      {footnote && (
        <div className="mt-4 font-mono text-[9px] opacity-70">{footnote}</div>
      )}
    </figure>
  );
}

export function PoolColumn({
  stack,
  count,
  ceiling,
  index,
  cursor,
  selected,
  focus,
  unit,
  onCursor,
  onToggle,
}: {
  stack: Segment[];
  count: number;
  ceiling: number;
  index: number;
  cursor: number | null;
  selected: string | null;
  focus: string | null;
  unit: Unit;
  onCursor: (index: number) => void;
  onToggle: (id: string) => void;
}) {
  return (
    <div
      className="relative h-full flex-1 cursor-pointer"
      onPointerEnter={() => onCursor(index)}
    >
      {cursor === index && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: "color-mix(in srgb, currentColor 8%, transparent)",
          }}
          aria-hidden="true"
        />
      )}
      {stack.map((segment) => {
        const alone = selected === segment.pool.id;
        const gone = selected !== null && !alone;
        const base = alone ? 0 : segment.base;
        const bottom = gone ? 0 : position(base, ceiling);
        const top = gone ? 0 : position(base + segment.value, ceiling);
        const sweep = `${sweepDelay(index, count)}ms`;
        return (
          <div
            key={segment.pool.id}
            className={`chart-move absolute ${count > GAPLESS_ABOVE ? "inset-x-0" : "inset-x-px"}`}
            title={`${segment.pool.id} · ${formatValue(segment.value, unit)} ${unitMark(unit)}`}
            onClick={() => onToggle(segment.pool.id)}
            style={{
              background: segment.pool.color,
              bottom: `${bottom * 100}%`,
              height: `${(top - bottom) * 100}%`,
              opacity: gone
                ? 0
                : !focus || focus === segment.pool.id
                  ? 1
                  : 0.12,
              pointerEvents: gone ? "none" : undefined,
              transitionDelay: `${sweep}, ${sweep}, 0ms`,
            }}
          />
        );
      })}
    </div>
  );
}

function Readout({
  chart,
  selected,
  row,
  unit,
  onUnit,
}: {
  chart: Chart;
  selected: string | null;
  row: StackRow | null;
  unit: Unit;
  onUnit: (unit: Unit) => void;
}) {
  const pool = selected
    ? chart.pools.find((entry) => entry.id === selected)
    : undefined;
  const value = row
    ? selected
      ? (amountOf(row, selected, unit) ?? 0)
      : totalOf(row, unit)
    : pool
      ? poolTotal(pool, unit)
      : grandTotalOf(chart.rows, unit);
  const share = selected
    ? row
      ? shareOfMonth(row, selected, unit)
      : pool
        ? lifetimeShareOf(chart.rows, pool, unit)
        : 0
    : null;

  return (
    <div className="mt-4 flex items-end justify-between gap-4">
      <div>
        <div className="font-[family-name:var(--font-display)] text-2xl font-semibold tabular-nums text-ink-50 sm:text-3xl">
          <UnitToggle unit={unit} onChange={onUnit} />
          <span className="ml-3">{formatValue(value, unit)}</span>
        </div>
        <div className="h-[1.2em] font-mono text-[9px] leading-[1.2em] whitespace-nowrap tabular-nums opacity-70">
          {selected ?? "all pools"}
          {share === null
            ? ""
            : `, ${formatShare(share)} of ${row ? `the ${chart.rowNoun}` : "the total"}`}
        </div>
      </div>
      {row ? (
        <BarLabel row={row} />
      ) : (
        <div className="text-right font-mono text-[10px] whitespace-nowrap text-ink-50 tabular-nums">
          {chart.allLabel}
        </div>
      )}
    </div>
  );
}

export function BarLabel({
  row,
}: {
  row: Pick<StackRow, "month" | "firstBlock">;
}) {
  return (
    <div className="text-right font-mono text-[10px] whitespace-nowrap text-ink-50 tabular-nums">
      <div>{formatMonth(row.month)}</div>
      <div className="text-[9px] opacity-60">
        #{formatHeight(row.firstBlock)}
      </div>
    </div>
  );
}

export function PoolLegend({
  chart,
  selected,
  focus,
  row,
  unit,
  onHover,
  onToggle,
  onClear,
}: {
  chart: Chart;
  selected: string | null;
  focus: string | null;
  row: StackRow | null;
  unit: Unit;
  onHover: (id: string | null) => void;
  onToggle: (id: string) => void;
  onClear: () => void;
}) {
  return (
    <div className="mt-5" onPointerLeave={() => onHover(null)}>
      <div className="flex h-[1.2em] items-baseline justify-end font-mono text-[9px] leading-[1.2em]">
        {selected && (
          <button
            type="button"
            onClick={onClear}
            className="cursor-pointer text-signal-500 uppercase"
          >
            show all
          </button>
        )}
      </div>

      <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 font-mono text-[10px] tabular-nums">
        {chart.pools.map((pool) => (
          <LegendItem
            key={pool.id}
            chart={chart}
            pool={pool}
            selected={selected}
            focus={focus}
            row={row}
            unit={unit}
            onHover={onHover}
            onToggle={onToggle}
          />
        ))}
      </ul>
    </div>
  );
}

function LegendItem({
  chart,
  pool,
  selected,
  focus,
  row,
  unit,
  onHover,
  onToggle,
}: {
  chart: Chart;
  pool: PoolSeries;
  selected: string | null;
  focus: string | null;
  row: StackRow | null;
  unit: Unit;
  onHover: (id: string | null) => void;
  onToggle: (id: string) => void;
}) {
  const paid = row === null ? undefined : amountOf(row, pool.id, unit);
  const absent = row !== null && paid === undefined;
  const value = row ? (paid ?? 0) : poolTotal(pool, unit);
  const share = row
    ? shareOfMonth(row, pool.id, unit)
    : lifetimeShareOf(chart.rows, pool, unit);
  const dim = focus !== null && focus !== pool.id;

  return (
    <li>
      <button
        type="button"
        aria-pressed={selected === pool.id}
        onPointerEnter={() => onHover(pool.id)}
        onFocus={() => onHover(pool.id)}
        onBlur={() => onHover(null)}
        onClick={() => onToggle(pool.id)}
        title={`${pool.id} · ${formatValue(value, unit)} ${unitMark(unit)} · ${formatShare(share)}`}
        className="flex w-full cursor-pointer items-baseline gap-2 py-0.5 text-left"
        style={{ opacity: dim ? 0.35 : 1, transition: "opacity 140ms linear" }}
      >
        <span
          className="h-2 w-2 shrink-0 translate-y-[-1px]"
          style={{ background: pool.color }}
          aria-hidden="true"
        />
        <span className="flex-1 truncate text-ink-200">{pool.id}</span>
        <span className="text-ink-100">
          {absent ? "—" : formatValue(value, unit)}
          {!absent && <span className="ml-1 opacity-50">{unitMark(unit)}</span>}
        </span>
        <span className="w-[7ch] shrink-0 text-right text-ink-200 opacity-70">
          {absent ? "" : formatShare(share)}
        </span>
      </button>
    </li>
  );
}

export default PoolStackChart;
