import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { UnitToggle } from "./UnitToggle";
import { BLOCKS_PER_HALVING, formatHeight } from "../lib/bitcoin-timeline";
import { formatAxis, sweepDelay } from "../lib/onchain-revenue";
import {
  axisMaxOf,
  axisTicks,
  formatMonth,
  formatValue,
  position,
  stackOf,
  toBtc,
  unitMark,
  type PoolSeries,
  type Segment,
  type Unit,
} from "../lib/pool-stack";
import type { AcceleratorRow } from "../lib/accelerator-pools";
import {
  BarLabel,
  PoolLegend,
  PoolsToggle,
  type Chart,
} from "./PoolStackChart";

const PLOT_HEIGHT = 220;
const STAGE_PLOT_HEIGHT = 120;
const SWAP_MS = 360;
const GAPLESS_ABOVE = 100;
const OUTLINE = "var(--color-ink-400)";
const OUTLINE_ACTIVE = "var(--color-ink-100)";
const SOLID = "var(--color-signal-500)";
const HATCH = `repeating-linear-gradient(135deg, color-mix(in srgb, ${OUTLINE} 70%, transparent) 0 1px, transparent 1px 4px)`;

const PARTS = [
  { id: "paid", label: "est. user payment" },
  { id: "bid", label: "feeDelta, max bid" },
  { id: "sum", label: "bidBoost, forgone fees" },
] as const;
type Part = (typeof PARTS)[number]["id"];

interface AcceleratorPoolsProps {
  rows: AcceleratorRow[];
  pools: PoolSeries[];
  years: { index: number; year: string }[];
  blocksPerBar: number;
  paidCeiling: Record<Unit, number>;
  variant?: "stage" | "post";
}

function inUnit(sats: number, row: AcceleratorRow, unit: Unit): number {
  return unit === "btc" ? sats : toBtc(sats) * row.btcUsd;
}

export function AcceleratorPools({
  rows,
  pools,
  years,
  blocksPerBar,
  paidCeiling,
  variant = "post",
}: AcceleratorPoolsProps) {
  const stage = variant === "stage";
  const [unit, setUnit] = useState<Unit>("btc");
  const [cursor, setCursor] = useState<number | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [pool, setPool] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [part, setPart] = useState<Part | null>(null);

  const selected = cursor ?? rows.length - 1;
  const row = rows[selected];
  const chart: Chart = { rows, pools, allLabel: "all time", rowNoun: "bar" };
  const stacks = useMemo(
    () => rows.map((entry) => stackOf(entry, pools, unit)),
    [rows, pools, unit],
  );
  const ceiling = useMemo(
    () => (expanded ? axisMaxOf(rows, pool, unit) : paidCeiling[unit]),
    [expanded, rows, pool, unit, paidCeiling],
  );
  const ticks = useMemo(() => axisTicks(ceiling), [ceiling]);
  const axisLabel = (tick: number) =>
    formatAxis(unit === "btc" ? toBtc(tick) : tick, unit);
  const togglePool = (id: string) =>
    setPool((current) => (current === id ? null : id));
  const legendRef = useRef<HTMLDivElement>(null);
  const [legendHeight, setLegendHeight] = useState<number | undefined>();
  useLayoutEffect(() => {
    const node = legendRef.current;
    if (!node) return;
    const measure = () => setLegendHeight(node.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [expanded]);
  const plotHeight = stage ? STAGE_PLOT_HEIGHT : PLOT_HEIGHT;
  const footnote = `${formatHeight(blocksPerBar)} blocks (~1 month, 1/${BLOCKS_PER_HALVING / blocksPerBar} of a halving) per bar`;

  return (
    <figure
      className={
        stage
          ? "pointer-events-auto w-full text-ink-300"
          : "not-prose my-10 w-full border border-ink-700 p-5 text-ink-300"
      }
    >
      <div className="flex flex-col gap-1 font-mono text-[10px] sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
        <span
          className="text-signal-500"
          style={stage ? { color: "var(--hero-accent)" } : undefined}
        >
          Transaction acceleration fees on mempool.space
        </span>
        <span className="whitespace-nowrap tabular-nums">
          {formatMonth(rows[0].month)} —{" "}
          {formatMonth(rows[rows.length - 1].endMonth)}
        </span>
      </div>

      <div className="mt-4 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-3 font-[family-name:var(--font-display)] text-2xl font-semibold tabular-nums text-ink-50 sm:text-3xl">
            <UnitToggle unit={unit} onChange={setUnit} />
            <span>
              {formatValue(
                inUnit(row[part ?? (expanded ? "sum" : "paid")], row, unit),
                unit,
              )}
            </span>
          </div>
          <div className="font-mono text-[9px] opacity-70">{footnote}</div>
        </div>
        <BarLabel row={row} />
      </div>

      <div className="mt-5 flex gap-2">
        <div
          className="relative w-12 shrink-0 font-mono text-[9px] tabular-nums"
          style={{ height: plotHeight }}
          aria-hidden="true"
        >
          {ticks.map((tick) => (
            <span
              key={tick}
              className="chart-move absolute right-0 translate-y-1/2 opacity-55"
              style={{ bottom: `${position(tick, ceiling) * 100}%` }}
            >
              {axisLabel(tick)}
            </span>
          ))}
        </div>

        <div
          className="relative flex-1 touch-none select-none"
          style={{ height: plotHeight }}
          role="img"
          aria-label={`Offchain fees per ${formatHeight(blocksPerBar)} blocks in ${unit === "btc" ? "BTC" : "US dollars"}: ${expanded ? `estimated forgone fees (bidBoost), stacked by pool${pool ? `, showing ${pool} alone` : ""}` : "outline shows estimated user payments, hatching shows maximum bids (feeDelta), solid shows estimated forgone fees (bidBoost)"}.`}
        >
          {ticks.map((tick) => (
            <div
              key={tick}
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
              <Column
                key={entry.key}
                row={entry}
                stack={stacks[index]}
                index={index}
                count={rows.length}
                unit={unit}
                ceiling={ceiling}
                active={selected === index}
                expanded={expanded}
                pool={pool}
                poolFocus={pool ?? hovered}
                part={part}
                onCursor={setCursor}
                onToggle={togglePool}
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

      {expanded ? null : (
        <PartLegend row={row} unit={unit} focus={part} onHover={setPart} />
      )}

      <div
        className="overflow-hidden"
        style={{
          height: legendHeight,
          transition: `height ${SWAP_MS}ms cubic-bezier(0.2, 0.8, 0.2, 1)`,
        }}
      >
        <div
          ref={legendRef}
          key={expanded ? "pools" : "none"}
          className="legend-swap flow-root"
        >
          {expanded ? (
            <PoolLegend
              chart={chart}
              selected={pool}
              focus={pool ?? hovered}
              row={rows[selected]}
              unit={unit}
              onHover={setHovered}
              onToggle={togglePool}
            />
          ) : null}
        </div>
      </div>

      <PoolsToggle
        expanded={expanded}
        label="bidBoost by pool"
        onToggle={() => {
          setExpanded((open) => !open);
          setPool(null);
          setHovered(null);
          setPart(null);
        }}
      />
    </figure>
  );
}

function PartSwatch({ id }: { id: Part }) {
  const style =
    id === "paid"
      ? { border: `1px solid ${OUTLINE}` }
      : id === "bid"
        ? { backgroundImage: HATCH, border: `1px solid ${OUTLINE}` }
        : { background: SOLID };
  return (
    <span
      className="h-2 w-2 shrink-0 translate-y-[-1px]"
      style={style}
      aria-hidden="true"
    />
  );
}

function PartLegend({
  row,
  unit,
  focus,
  onHover,
}: {
  row: AcceleratorRow;
  unit: Unit;
  focus: Part | null;
  onHover: (id: Part | null) => void;
}) {
  return (
    <div
      className="mt-5 flex flex-wrap gap-x-5 gap-y-1 font-mono text-[10px] tabular-nums"
      onPointerLeave={() => onHover(null)}
    >
      {PARTS.map((item) => (
        <button
          key={item.id}
          type="button"
          onPointerEnter={() => onHover(item.id)}
          onFocus={() => onHover(item.id)}
          onBlur={() => onHover(null)}
          className="flex cursor-default items-baseline gap-1.5 py-0.5 text-ink-200"
          style={{
            opacity: focus && focus !== item.id ? 0.35 : 1,
            transition: "opacity 140ms linear",
          }}
        >
          <PartSwatch id={item.id} />
          {item.label}
          <span className="text-ink-100">
            {formatValue(inUnit(row[item.id], row, unit), unit)}
            <span className="ml-1 opacity-50">{unitMark(unit)}</span>
          </span>
        </button>
      ))}
    </div>
  );
}

function Column({
  row,
  stack,
  index,
  count,
  unit,
  ceiling,
  active,
  expanded,
  pool,
  poolFocus,
  part,
  onCursor,
  onToggle,
}: {
  row: AcceleratorRow;
  stack: Segment[];
  index: number;
  count: number;
  unit: Unit;
  ceiling: number;
  active: boolean;
  expanded: boolean;
  pool: string | null;
  poolFocus: string | null;
  part: Part | null;
  onCursor: (index: number) => void;
  onToggle: (id: string) => void;
}) {
  const sweep = `${sweepDelay(index, count)}ms`;
  const delay = `${sweep}, ${sweep}, 0ms`;
  const dim = (id: Part) => (part && part !== id ? 0.2 : 1);
  const inset = count > GAPLESS_ABOVE ? "inset-x-0" : "inset-x-px";

  return (
    <div
      className={`relative h-full flex-1 ${expanded ? "cursor-pointer" : ""}`}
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
        className={`chart-move pointer-events-none absolute bottom-0 border border-b-0 ${inset}`}
        style={{
          height: expanded
            ? 0
            : `${position(inUnit(row.paid, row, unit), ceiling) * 100}%`,
          borderColor: active ? OUTLINE_ACTIVE : OUTLINE,
          opacity: expanded ? 0 : dim("paid"),
          transitionDelay: delay,
        }}
      />
      <div
        className={`chart-move pointer-events-none absolute bottom-0 ${inset}`}
        style={{
          height: expanded
            ? 0
            : `${position(inUnit(row.bid, row, unit), ceiling) * 100}%`,
          backgroundImage: HATCH,
          borderTop: `1px dashed ${active ? OUTLINE_ACTIVE : OUTLINE}`,
          opacity: expanded ? 0 : dim("bid"),
          transitionDelay: delay,
        }}
      />
      {stack.map((segment) => {
        const alone = pool === segment.pool.id;
        const gone = pool !== null && !alone;
        const base = alone ? 0 : segment.base;
        const bottom = gone ? 0 : position(base, ceiling);
        const top = gone ? 0 : position(base + segment.value, ceiling);
        const faded = expanded && poolFocus && poolFocus !== segment.pool.id;
        return (
          <div
            key={segment.pool.id}
            className={`chart-move absolute ${inset}`}
            title={
              expanded
                ? `${segment.pool.id} · ${formatValue(segment.value, unit)} ${unitMark(unit)}`
                : undefined
            }
            onClick={expanded ? () => onToggle(segment.pool.id) : undefined}
            style={{
              background: expanded ? segment.pool.color : SOLID,
              bottom: `${bottom * 100}%`,
              height: `${(top - bottom) * 100}%`,
              opacity: gone ? 0 : faded ? 0.12 : dim("sum"),
              pointerEvents: gone || !expanded ? "none" : undefined,
              transitionDelay: delay,
            }}
          />
        );
      })}
    </div>
  );
}

export default AcceleratorPools;
