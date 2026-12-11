import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { UnitToggle } from "./UnitToggle";
import { BLOCKS_PER_HALVING, formatHeight } from "../lib/bitcoin-timeline";
import { formatAxis, sweepDelay } from "../lib/onchain-revenue";
import {
  axisMaxOf,
  axisTicks,
  amountOf,
  formatMonth,
  formatShare,
  formatValue,
  position,
  shareOfMonth,
  stackOf,
  toBtc,
  totalOf,
  type PoolSeries,
  type Unit,
} from "../lib/pool-stack";
import type { AcceleratorRow } from "../lib/accelerator-pools";
import {
  BarLabel,
  PoolColumn,
  PoolLegend,
  PoolsToggle,
  type Chart,
} from "./PoolStackChart";

const PLOT_HEIGHT = 220;
const SWAP_MS = 360;

interface AcceleratorPoolsProps {
  rows: AcceleratorRow[];
  pools: PoolSeries[];
  years: { index: number; year: string }[];
  blocksPerBar: number;
  paidCeiling: Record<Unit, number>;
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
}: AcceleratorPoolsProps) {
  const [unit, setUnit] = useState<Unit>("btc");
  const [cursor, setCursor] = useState<number | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [pool, setPool] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);

  const selected = cursor ?? rows.length - 1;
  const row = rows[selected];
  const chart: Chart = { rows, pools, allLabel: "all time", rowNoun: "bar" };
  const stacks = useMemo(
    () => rows.map((entry) => stackOf(entry, pools, unit)),
    [rows, pools, unit],
  );
  const poolCeiling = useMemo(
    () => axisMaxOf(rows, pool, unit),
    [rows, pool, unit],
  );
  const barCeiling = paidCeiling[unit];
  const ceiling = expanded ? poolCeiling : barCeiling;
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
  const footnote = `${formatHeight(blocksPerBar)} blocks (~1 month, 1/${BLOCKS_PER_HALVING / blocksPerBar} of a halving) per bar`;

  const value = expanded
    ? pool
      ? (amountOf(row, pool, unit) ?? 0)
      : totalOf(row, unit)
    : inUnit(row.paid, row, unit);
  const caption = expanded
    ? pool
      ? `${pool}, ${formatShare(shareOfMonth(row, pool, unit))} of the bar`
      : "paid to pools"
    : "paid by users";

  return (
    <figure className="not-prose my-10 w-full border border-ink-700 p-5 text-ink-300">
      <div className="flex flex-col gap-1 font-mono text-[10px] sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
        <span className="text-signal-500">
          {expanded
            ? "BTC offchain miner income through mempool.space"
            : "BTC offchain fee, published by mempool.space"}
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
            <span>{formatValue(value, unit)}</span>
          </div>
          <div className="font-mono text-[9px] tabular-nums opacity-70">
            {caption}
          </div>
          <div className="font-mono text-[9px] opacity-70">{footnote}</div>
        </div>
        <BarLabel row={row} />
      </div>

      <div className="mt-5 flex gap-2">
        <div
          className="relative w-12 shrink-0 font-mono text-[9px] tabular-nums"
          style={{ height: PLOT_HEIGHT }}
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
          style={{ height: PLOT_HEIGHT }}
          role="img"
          aria-label={`Offchain fees per ${formatHeight(blocksPerBar)} blocks in ${unit === "btc" ? "BTC" : "US dollars"}, ${expanded ? `what mempool.space paid pools, stacked by pool${pool ? `, showing ${pool} alone` : ""}` : "what users paid mempool.space"}.`}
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

          <div
            className="absolute inset-0 flex"
            style={{
              opacity: expanded ? 0 : 1,
              pointerEvents: expanded ? "none" : undefined,
              transition: `opacity ${SWAP_MS}ms ease`,
            }}
            aria-hidden={expanded}
          >
            {rows.map((entry, index) => (
              <Column
                key={entry.key}
                row={entry}
                index={index}
                count={rows.length}
                unit={unit}
                ceiling={barCeiling}
                active={!expanded && selected === index}
                onCursor={setCursor}
              />
            ))}
          </div>
          <div
            className="absolute inset-0 flex"
            style={{
              opacity: expanded ? 1 : 0,
              pointerEvents: expanded ? undefined : "none",
              transition: `opacity ${SWAP_MS}ms ease`,
            }}
            aria-hidden={!expanded}
          >
            {rows.map((entry, index) => (
              <PoolColumn
                key={entry.key}
                stack={stacks[index]}
                count={rows.length}
                ceiling={poolCeiling}
                index={index}
                cursor={expanded ? selected : null}
                selected={pool}
                focus={pool ?? hovered}
                unit={unit}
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

      <div
        className="overflow-hidden"
        style={{
          height: legendHeight,
          transition: `height ${SWAP_MS}ms cubic-bezier(0.2, 0.8, 0.2, 1)`,
        }}
      >
        <div
          ref={legendRef}
          key={expanded ? "pools" : "parts"}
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
              onClear={() => setPool(null)}
            />
          ) : null}
        </div>
      </div>

      <PoolsToggle
        expanded={expanded}
        onToggle={() => {
          setExpanded((open) => !open);
          setPool(null);
          setHovered(null);
        }}
      />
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
  row: AcceleratorRow;
  index: number;
  count: number;
  unit: Unit;
  ceiling: number;
  active: boolean;
  onCursor: (index: number) => void;
}) {
  const height = position(inUnit(row.paid, row, unit), ceiling);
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
          height: `${height * 100}%`,
          background: active
            ? "var(--color-signal-600)"
            : "var(--color-signal-500)",
          transitionDelay: `${sweep}, ${sweep}, 0ms`,
        }}
      />
    </div>
  );
}

export default AcceleratorPools;
