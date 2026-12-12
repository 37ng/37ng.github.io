import { formatHeight } from "../lib/bitcoin-timeline";
import { sweepDelay } from "../lib/onchain-revenue";
import {
  amountOf,
  formatMonth,
  formatShare,
  formatValue,
  lifetimeShareOf,
  poolTotal,
  position,
  shareOfMonth,
  unitMark,
  type PoolSeries,
  type Segment,
  type StackRow,
  type Unit,
} from "../lib/pool-stack";

const GAPLESS_ABOVE = 100;

export interface Chart {
  rows: StackRow[];
  pools: PoolSeries[];
  allLabel: string;
  rowNoun: string;
}

export function PoolsToggle({
  expanded,
  onToggle,
}: {
  expanded: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      aria-expanded={expanded}
      onClick={onToggle}
      className="-mb-4 mt-4 flex w-full cursor-pointer flex-col items-center gap-0.5 py-1 opacity-60 hover:opacity-100"
    >
      <span className="font-mono text-[9px]">
        {expanded ? "hide pools" : "show pools"}
      </span>
      <svg
        viewBox="0 0 28 14"
        width="28"
        height="14"
        aria-hidden="true"
        className="transition-transform"
        style={{ transform: expanded ? "rotate(180deg)" : undefined }}
      >
        <polyline
          points="1,1 14,13 27,1"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </button>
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
  onClear?: () => void;
}) {
  return (
    <div className="mt-5" onPointerLeave={() => onHover(null)}>
      {onClear && (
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
      )}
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
