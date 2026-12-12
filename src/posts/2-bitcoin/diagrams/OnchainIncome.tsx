import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { UnitToggle } from "./UnitToggle";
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
import {
  axisMaxOf,
  axisTicks as poolAxisTicks,
  stackOf,
  toBtc,
  type PoolSeries,
  formatMonth,
  type StackRow,
} from "../lib/pool-stack";
import {
  BarLabel,
  PoolColumn,
  PoolLegend,
  PoolsToggle,
  type Chart,
} from "./PoolStackChart";

const PLOT_HEIGHT = 220;
const SWAP_MS = 360;
const SUBSIDY_TONE = 0.6;
const SERIES = {
  subsidy: {
    color: "currentColor",
    tone: SUBSIDY_TONE,
    activeTone: SUBSIDY_TONE + 0.25,
    text: `color-mix(in srgb, var(--color-ink-300) ${SUBSIDY_TONE * 100}%, transparent)`,
  },
  fee: {
    color: "var(--color-signal-500)",
    tone: 1,
    activeTone: 1,
    text: "var(--color-signal-500)",
  },
};
const PARTS = [
  { id: "subsidy", label: "block subsidy", series: SERIES.subsidy },
  { id: "fee", label: "transaction fee", series: SERIES.fee },
] as const;
type Part = (typeof PARTS)[number]["id"];

interface OnchainIncomeProps {
  bars: RevenueBar[];
  poolRows: StackRow[];
  pools: PoolSeries[];
  blocksPerBar: number;
}

export function OnchainIncome({
  bars,
  poolRows,
  pools,
  blocksPerBar,
}: OnchainIncomeProps) {
  const [unit, setUnit] = useState<Unit>("btc");
  const [cursor, setCursor] = useState<number | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [pool, setPool] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [part, setPart] = useState<Part | null>(null);
  const [partHovered, setPartHovered] = useState<Part | null>(null);

  const selected = cursor ?? bars.length - 1;
  const row = bars[selected];
  const chart: Chart = {
    rows: poolRows,
    pools,
    allLabel: "all time",
    rowNoun: "bar",
  };
  const stacks = useMemo(
    () => poolRows.map((entry) => stackOf(entry, pools, unit)),
    [poolRows, pools, unit],
  );
  const barCeiling = useMemo(
    () => axisMax(bars, part ?? "total", unit),
    [bars, part, unit],
  );
  const poolCeiling = useMemo(
    () => axisMaxOf(poolRows, pool, unit),
    [poolRows, pool, unit],
  );
  const ceiling = expanded ? poolCeiling : barCeiling;
  const ticks = useMemo(
    () => (expanded ? poolAxisTicks(ceiling) : axisTicks(ceiling)),
    [expanded, ceiling],
  );
  const axisLabel = (tick: number) =>
    formatAxis(expanded && unit === "btc" ? toBtc(tick) : tick, unit);
  const togglePool = (id: string) =>
    setPool((current) => (current === id ? null : id));
  const togglePart = (id: Part) =>
    setPart((current) => (current === id ? null : id));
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
  const years = useMemo(() => yearTicks(bars), [bars]);
  const footnote = `${formatHeight(blocksPerBar)} blocks (~1 month, 1/${BLOCKS_PER_HALVING / blocksPerBar} of a halving) per bar`;

  const amounts: Record<Part, number> = {
    subsidy: row.subsidyBtc,
    fee: row.feeBtc,
  };
  const parts = PARTS.filter((entry) => !part || entry.id === part).map(
    (entry) => ({ ...entry, btc: amounts[entry.id] }),
  );

  return (
    <figure className="not-prose my-10 w-full border border-ink-700 p-5 text-ink-300">
      <div className="flex flex-col gap-1 font-mono text-[10px] sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
        <span className="text-signal-500">BTC miner income, onchain</span>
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
                  aria-label={part.label}
                  style={{ color: part.series.text }}
                >
                  {formatAmount(inUnit(part.btc, row, unit), unit)}
                </span>
              </span>
            ))}
          </div>
          <div className="font-mono text-[9px] tabular-nums opacity-70">
            {formatShare(
              annualizedShare(
                parts.reduce((sum, entry) => sum + entry.btc, 0),
                row,
              ),
            )}{" "}
            of btc in circulation, annualized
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
              style={{ bottom: `${(tick / ceiling) * 100}%` }}
            >
              {axisLabel(tick)}
            </span>
          ))}
        </div>

        <div
          className="relative flex-1 touch-none select-none"
          style={{ height: PLOT_HEIGHT }}
          role="img"
          aria-label={`Onchain miner income per ${formatHeight(blocksPerBar)} blocks in ${unit === "btc" ? "BTC" : "US dollars"}, ${expanded ? `stacked by the pool that mined it${pool ? `, showing ${pool} alone` : ""}` : part ? `${PARTS.find((entry) => entry.id === part)?.label} alone` : "block subsidy with transaction fee stacked on top"}.`}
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

          <div
            className="absolute inset-0 flex"
            style={{
              opacity: expanded ? 0 : 1,
              pointerEvents: expanded ? "none" : undefined,
              transition: `opacity ${SWAP_MS}ms ease`,
            }}
            aria-hidden={expanded}
          >
            {bars.map((bar, index) => (
              <Column
                key={bar.firstBlock}
                row={bar}
                index={index}
                count={bars.length}
                unit={unit}
                ceiling={barCeiling}
                active={!expanded && selected === index}
                selected={part}
                focus={part ?? partHovered}
                onCursor={setCursor}
                onToggle={togglePart}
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
            {poolRows.map((entry, index) => (
              <PoolColumn
                key={entry.key}
                stack={stacks[index]}
                count={poolRows.length}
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
              className="absolute -translate-x-1/2 opacity-60"
              style={{ left: `${(index / bars.length) * 100}%` }}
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
              row={poolRows[selected]}
              unit={unit}
              onHover={setHovered}
              onToggle={togglePool}
              onClear={() => setPool(null)}
            />
          ) : (
            <Legend
              selected={part}
              focus={part ?? partHovered}
              onHover={setPartHovered}
              onToggle={togglePart}
              onClear={() => setPart(null)}
            />
          )}
        </div>
      </div>

      <PoolsToggle
        expanded={expanded}
        onToggle={() => {
          setExpanded((open) => !open);
          setPool(null);
          setHovered(null);
          setPart(null);
          setPartHovered(null);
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
  selected,
  focus,
  onCursor,
  onToggle,
}: {
  row: RevenueBar;
  index: number;
  count: number;
  unit: Unit;
  ceiling: number;
  active: boolean;
  selected: Part | null;
  focus: Part | null;
  onCursor: (index: number) => void;
  onToggle: (id: Part) => void;
}) {
  const fee = inUnit(row.feeBtc, row, unit) ?? 0;
  const subsidy = inUnit(row.subsidyBtc, row, unit) ?? 0;
  const feeGone = selected === "subsidy";
  const subsidyGone = selected === "fee";
  const feeHeight = ceiling === 0 || feeGone ? 0 : fee / ceiling;
  const subsidyHeight = ceiling === 0 || subsidyGone ? 0 : subsidy / ceiling;
  const sweep = `${sweepDelay(index, count)}ms`;
  const opacityOf = (id: Part, gone: boolean) => {
    const series = SERIES[id];
    if (gone) return 0;
    const tone = active ? series.activeTone : series.tone;
    return focus && focus !== id ? tone * 0.2 : tone;
  };

  return (
    <div
      className="relative h-full flex-1 cursor-pointer"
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
        onClick={() => onToggle("subsidy")}
        style={{
          height: `${subsidyHeight * 100}%`,
          background: SERIES.subsidy.color,
          opacity: opacityOf("subsidy", subsidyGone),
          pointerEvents: subsidyGone ? "none" : undefined,
          transitionDelay: `${sweep}, ${sweep}, 0ms`,
        }}
      />
      <div
        className="chart-move absolute inset-x-0"
        onClick={() => onToggle("fee")}
        style={{
          bottom: `${subsidyHeight * 100}%`,
          height: `${feeHeight * 100}%`,
          background: active ? "var(--color-signal-600)" : SERIES.fee.color,
          opacity: opacityOf("fee", feeGone),
          pointerEvents: feeGone ? "none" : undefined,
          transitionDelay: `${sweep}, ${sweep}, 0ms`,
        }}
      />
    </div>
  );
}

function Legend({
  selected,
  focus,
  onHover,
  onToggle,
  onClear,
}: {
  selected: Part | null;
  focus: Part | null;
  onHover: (id: Part | null) => void;
  onToggle: (id: Part) => void;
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
      <div className="mt-2 flex gap-4 font-mono text-[10px]">
        {PARTS.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={selected === item.id}
            onPointerEnter={() => onHover(item.id)}
            onFocus={() => onHover(item.id)}
            onBlur={() => onHover(null)}
            onClick={() => onToggle(item.id)}
            className="flex cursor-pointer items-baseline gap-1.5 py-0.5 text-ink-200"
            style={{
              opacity: focus && focus !== item.id ? 0.35 : 1,
              transition: "opacity 140ms linear",
            }}
          >
            <span
              className="h-2 w-2 shrink-0 translate-y-[-1px]"
              style={{
                background: item.series.color,
                opacity: item.series.tone,
              }}
              aria-hidden="true"
            />
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export default OnchainIncome;
