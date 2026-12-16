import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { UnitToggle } from "./UnitToggle";
import { BLOCKS_PER_HALVING, formatHeight } from "../lib/bitcoin-timeline";
import { formatAxis } from "../lib/onchain-revenue";
import {
  amountOf,
  axisMaxOf,
  axisTicks,
  formatMonth,
  formatValue,
  position,
  stackOf,
  toBtc,
  totalOf,
  type PoolSeries,
  type Unit,
} from "../lib/pool-stack";
import type { NonRelayableRow } from "../lib/non-relayable";
import {
  BarLabel,
  PoolColumn,
  PoolLegend,
  PoolsToggle,
  type Chart,
} from "./PoolStackChart";

const PLOT_HEIGHT = 220;
const SWAP_MS = 360;

interface NonRelayableProps {
  blocksPerBar: number;
  reasonRows: NonRelayableRow[];
  reasons: PoolSeries[];
  poolRows: NonRelayableRow[];
  pools: PoolSeries[];
  years: { index: number; year: string }[];
}

interface View {
  chart: Chart;
  rows: NonRelayableRow[];
  series: PoolSeries[];
}

export function NonRelayable({
  blocksPerBar,
  reasonRows,
  reasons,
  poolRows,
  pools,
  years,
}: NonRelayableProps) {
  const [unit, setUnit] = useState<Unit>("btc");
  const [cursor, setCursor] = useState<number | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);

  const views: Record<"reasons" | "pools", View> = {
    reasons: {
      chart: {
        rows: reasonRows,
        pools: reasons,
        allLabel: "all time",
        rowNoun: "bar",
      },
      rows: reasonRows,
      series: reasons,
    },
    pools: {
      chart: { rows: poolRows, pools, allLabel: "all time", rowNoun: "bar" },
      rows: poolRows,
      series: pools,
    },
  };
  const view = views[expanded ? "pools" : "reasons"];
  const selected = cursor ?? reasonRows.length - 1;
  const row = view.rows[selected];

  const reasonStacks = useMemo(
    () => reasonRows.map((entry) => stackOf(entry, reasons, unit)),
    [reasonRows, reasons, unit],
  );
  const poolStacks = useMemo(
    () => poolRows.map((entry) => stackOf(entry, pools, unit)),
    [poolRows, pools, unit],
  );
  const reasonCeiling = useMemo(
    () => axisMaxOf(reasonRows, expanded ? null : picked, unit),
    [reasonRows, expanded, picked, unit],
  );
  const poolCeiling = useMemo(
    () => axisMaxOf(poolRows, expanded ? picked : null, unit),
    [poolRows, expanded, picked, unit],
  );
  const ceiling = expanded ? poolCeiling : reasonCeiling;
  const ticks = useMemo(() => axisTicks(ceiling), [ceiling]);
  const axisLabel = (tick: number) =>
    formatAxis(unit === "btc" ? toBtc(tick) : tick, unit);
  const toggle = (id: string) =>
    setPicked((current) => (current === id ? null : id));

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
  const value = picked
    ? (amountOf(row, picked, unit) ?? 0)
    : totalOf(row, unit);

  const layer = (
    shown: boolean,
    rows: NonRelayableRow[],
    stacks: ReturnType<typeof stackOf>[],
    layerCeiling: number,
  ) => (
    <div
      className="absolute inset-0 flex"
      style={{
        opacity: shown ? 1 : 0,
        pointerEvents: shown ? undefined : "none",
        transition: `opacity ${SWAP_MS}ms ease`,
      }}
      aria-hidden={!shown}
    >
      {rows.map((entry, index) => (
        <PoolColumn
          key={entry.key}
          stack={stacks[index]}
          count={rows.length}
          ceiling={layerCeiling}
          index={index}
          cursor={shown ? selected : null}
          selected={shown ? picked : null}
          focus={shown ? (picked ?? hovered) : null}
          unit={unit}
          onCursor={setCursor}
          onToggle={toggle}
        />
      ))}
    </div>
  );

  return (
    <figure className="not-prose my-10 w-full border border-ink-700 p-5 text-ink-300">
      <div className="flex flex-col gap-1 font-mono text-[10px] sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
        <span className="text-signal-500">
          {expanded
            ? "BTC offchain miner income, non-relayable txs, by pool"
            : "BTC offchain miner income, non-relayable txs, by reason"}
        </span>
        <span className="whitespace-nowrap tabular-nums">
          {formatMonth(reasonRows[0].month)} —{" "}
          {formatMonth(reasonRows[reasonRows.length - 1].endMonth)}
        </span>
      </div>

      <div className="mt-4 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-3 font-[family-name:var(--font-display)] text-2xl font-semibold tabular-nums text-ink-50 sm:text-3xl">
            <UnitToggle unit={unit} onChange={setUnit} />
            <span>{formatValue(value, unit)}</span>
          </div>
          <div className="font-mono text-[9px] tabular-nums opacity-70">
            {row.txs.toLocaleString("en-US")} non-relayable txs; floor rate x
            size, less the fee paid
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
          aria-label={`Estimated offchain payment for non-relayable transactions per ${formatHeight(blocksPerBar)} blocks in ${unit === "btc" ? "BTC" : "US dollars"}, stacked by ${expanded ? "the pool that mined them" : "the reason a default node refuses them"}${picked ? `, showing ${picked} alone` : ""}.`}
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
          {layer(!expanded, reasonRows, reasonStacks, reasonCeiling)}
          {layer(expanded, poolRows, poolStacks, poolCeiling)}
        </div>
      </div>

      <div className="mt-1.5 flex gap-2">
        <div className="w-12 shrink-0" aria-hidden="true" />
        <div className="relative h-3 flex-1 font-mono text-[9px] tabular-nums">
          {years.map(({ index, year }) => (
            <span
              key={`${year}-${index}`}
              className="absolute opacity-60"
              style={{ left: `${(index / reasonRows.length) * 100}%` }}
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
          key={expanded ? "pools" : "reasons"}
          className="legend-swap flow-root"
        >
          <PoolLegend
            chart={view.chart}
            selected={picked}
            focus={picked ?? hovered}
            row={row}
            unit={unit}
            onHover={setHovered}
            onToggle={toggle}
          />
        </div>
      </div>

      <PoolsToggle
        expanded={expanded}
        onToggle={() => {
          setExpanded((open) => !open);
          setPicked(null);
          setHovered(null);
        }}
      />
    </figure>
  );
}

export default NonRelayable;
