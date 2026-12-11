import { useMemo, useRef, useState } from "react";
import {
  decades,
  formatCount,
  formatDate,
  formatPower,
  formatSats,
  logPosition,
  quarterTicks,
  SATS_PER_BTC,
  statsOf,
  topPools,
  type NonRelayableBar,
} from "../lib/non-relayable";

const VB_W = 640;
const VB_H = 244;
const PLOT_L = 44;
const PLOT_R = 632;
const PLOT_W = PLOT_R - PLOT_L;
const PLOT_TOP = 24;
const BASELINE = 168;
const PLOT_H = BASELINE - PLOT_TOP;
const RAIL_TOP = 196;
const RAIL_H = 28;

interface Placed extends NonRelayableBar {
  px: number;
  py: number;
  x0: number;
  x1: number;
}

export function NonRelayable({
  bars,
  barBlocks,
}: {
  bars: NonRelayableBar[];
  barBlocks: number;
}) {
  const [hover, setHover] = useState<Placed | null>(null);
  const [ledger, setLedger] = useState(false);
  const plotRef = useRef<SVGRectElement>(null);

  const t0 = bars[0]?.first_time ?? 0;
  const t1 = bars[bars.length - 1]?.last_time ?? 1;
  const x = (t: number) => PLOT_L + ((t - t0) / (t1 - t0)) * PLOT_W;

  const yTicks = useMemo(() => decades(bars.map((b) => b.sum)), [bars]);
  const railTicks = useMemo(() => decades(bars.map((b) => b.txs)), [bars]);
  const y = (sats: number) => BASELINE - logPosition(sats, yTicks) * PLOT_H;

  const placed = useMemo<Placed[]>(
    () =>
      bars.map((b) => ({
        ...b,
        px: x((b.first_time + b.last_time) / 2),
        py: y(b.sum),
        x0: x(b.first_time),
        x1: x(b.last_time),
      })),
    [bars, yTicks],
  );
  const stats = useMemo(() => statsOf(bars), [bars]);
  const months = useMemo(() => quarterTicks(t0, t1), [t0, t1]);
  const marked = useMemo(() => {
    const kept: Placed[] = [];
    for (const b of [...placed].sort((a, b) => b.sum - a.sum)) {
      if (kept.every((k) => Math.abs(k.px - b.px) > 110)) kept.push(b);
      if (kept.length === 3) break;
    }
    return kept;
  }, [placed]);

  function pickNearest(clientX: number) {
    const rect = plotRef.current?.getBoundingClientRect();
    if (!rect) return;
    const target = PLOT_L + ((clientX - rect.left) / rect.width) * PLOT_W;
    setHover(placed.find((b) => target >= b.x0 && target <= b.x1) ?? null);
  }

  if (bars.length === 0) return null;

  const first = bars[0];
  const last = bars[bars.length - 1];

  return (
    <figure
      id="non-relayable"
      className="not-prose my-10 w-full border border-ink-700 p-5"
    >
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-ink-800 pb-2 font-mono text-[10px]">
        <span className="chart-mark">non-relayable transactions</span>
        <span className="text-ink-400">
          {formatDate(first.first_time)} – {formatDate(last.last_time)} ·{" "}
          {bars.length} bars of {barBlocks.toLocaleString("en-US")} blocks
        </span>
        <button
          type="button"
          onClick={() => setLedger((v) => !v)}
          className="border border-ink-600 px-2 py-0.5 text-ink-300 hover:border-ink-300 hover:text-ink-100"
          aria-pressed={ledger}
        >
          {ledger ? "Chart" : "Ledger"}
        </button>
      </figcaption>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 py-4 sm:grid-cols-4">
        <Stat
          label="Implied total"
          value={(stats.totalSats / SATS_PER_BTC).toFixed(4)}
          unit="BTC"
        />
        <Stat
          label="Non-relayable txs"
          value={formatCount(stats.txs)}
          unit={`in ${bars.length} bars`}
        />
        <Stat
          label="Median bar"
          value={formatSats(stats.medianSats)}
          unit="sats"
        />
        <Stat
          label="Largest bar"
          value={formatSats(stats.largest.sum)}
          unit={`sats · ${stats.largest.first_block.toLocaleString("en-US")}`}
        />
      </dl>

      {ledger ? (
        <Ledger bars={[...bars].reverse()} />
      ) : (
        <div className="overflow-x-auto">
          <div className="relative min-w-[30rem]">
            <svg
              viewBox={`0 0 ${VB_W} ${VB_H}`}
              className="w-full"
              style={{ fontFamily: "var(--font-mono)" }}
              role="img"
              aria-label={`Implied off-chain income from non-relayable transactions, one mark per ${barBlocks}-block bar, ${formatDate(first.first_time)} to ${formatDate(last.last_time)}. ${(stats.totalSats / SATS_PER_BTC).toFixed(4)} BTC in total. Switch to the ledger view for the figures.`}
            >
              {yTicks.map((d) => (
                <g key={d}>
                  <line
                    x1={PLOT_L}
                    x2={PLOT_R}
                    y1={y(d)}
                    y2={y(d)}
                    className="stroke-ink-800"
                    strokeWidth={1}
                  />
                  <text
                    x={PLOT_L - 10}
                    y={y(d) + 3}
                    textAnchor="end"
                    fontSize={9}
                    className="fill-ink-400"
                  >
                    {formatPower(d)}
                  </text>
                </g>
              ))}

              {months.map((m) => (
                <line
                  key={m.t}
                  x1={x(m.t)}
                  x2={x(m.t)}
                  y1={PLOT_TOP}
                  y2={BASELINE}
                  className="stroke-ink-800"
                  strokeWidth={1}
                />
              ))}

              <text
                x={PLOT_L - 10}
                y={PLOT_TOP - 12}
                textAnchor="end"
                fontSize={9}
                className="fill-ink-400"
              >
                sats
              </text>

              {placed.map((b) => {
                const on = hover?.first_block === b.first_block;
                return (
                  <g key={b.first_block} className="chart-mark">
                    <line
                      x1={b.px}
                      x2={b.px}
                      y1={BASELINE}
                      y2={b.py}
                      strokeWidth={1}
                      stroke={on ? "var(--color-ink-100)" : "currentColor"}
                      opacity={on ? 1 : 0.5}
                    />
                    <rect
                      x={b.px - (on ? 2.5 : 1.8)}
                      y={b.py - (on ? 2.5 : 1.8)}
                      width={on ? 5 : 3.6}
                      height={on ? 5 : 3.6}
                      fill={on ? "var(--color-ink-100)" : "currentColor"}
                    />
                  </g>
                );
              })}

              {marked.map((b) => {
                const flip = b.px > PLOT_R - 130;
                return (
                  <g key={"m" + b.first_block}>
                    <line
                      x1={b.px}
                      x2={flip ? b.px - 8 : b.px + 8}
                      y1={b.py}
                      y2={b.py}
                      className="stroke-ink-600"
                      strokeWidth={1}
                    />
                    <text
                      x={flip ? b.px - 12 : b.px + 12}
                      y={b.py + 3}
                      textAnchor={flip ? "end" : "start"}
                      fontSize={9}
                      className="fill-ink-300"
                    >
                      {b.first_block.toLocaleString("en-US")} ·{" "}
                      {formatSats(b.sum)}
                    </text>
                  </g>
                );
              })}

              <line
                x1={PLOT_L}
                x2={PLOT_R}
                y1={BASELINE}
                y2={BASELINE}
                className="stroke-ink-600"
                strokeWidth={1}
              />

              {hover && (
                <line
                  x1={hover.px}
                  x2={hover.px}
                  y1={PLOT_TOP}
                  y2={RAIL_TOP + RAIL_H}
                  className="stroke-ink-600"
                  strokeWidth={1}
                  strokeDasharray="2 3"
                />
              )}

              <text
                x={PLOT_L}
                y={RAIL_TOP - 7}
                fontSize={9}
                className="fill-ink-400"
              >
                non-relayable txs per bar, log
              </text>
              <text
                x={PLOT_L - 10}
                y={RAIL_TOP + 4}
                textAnchor="end"
                fontSize={9}
                className="fill-ink-400"
              >
                {formatPower(railTicks[railTicks.length - 1])}
              </text>
              <text
                x={PLOT_L - 10}
                y={RAIL_TOP + RAIL_H}
                textAnchor="end"
                fontSize={9}
                className="fill-ink-400"
              >
                {formatPower(railTicks[0])}
              </text>
              {placed.map((b) => {
                const h = logPosition(b.txs, railTicks) * RAIL_H;
                const on = hover?.first_block === b.first_block;
                return (
                  <g key={"c" + b.first_block}>
                    <title>{`${b.first_block}–${b.last_block}: ${b.txs.toLocaleString("en-US")} non-relayable txs`}</title>
                    <rect
                      x={b.x0 + 1}
                      y={RAIL_TOP + RAIL_H - h}
                      width={Math.max(b.x1 - b.x0 - 2, 1)}
                      height={h}
                      className={on ? "fill-ink-100" : "fill-ink-600"}
                    />
                  </g>
                );
              })}
              <line
                x1={PLOT_L}
                x2={PLOT_R}
                y1={RAIL_TOP + RAIL_H}
                y2={RAIL_TOP + RAIL_H}
                className="stroke-ink-600"
                strokeWidth={1}
              />
              {months.map((m) => (
                <text
                  key={"d" + m.t}
                  x={x(m.t) + 2}
                  y={RAIL_TOP + RAIL_H + 14}
                  fontSize={9}
                  className="fill-ink-400"
                >
                  {m.label}
                </text>
              ))}

              <rect
                ref={plotRef}
                x={PLOT_L}
                y={PLOT_TOP}
                width={PLOT_W}
                height={BASELINE - PLOT_TOP}
                fill="transparent"
                onPointerMove={(e) => pickNearest(e.clientX)}
                onPointerLeave={() => setHover(null)}
              />
            </svg>

            {hover && <Tooltip bar={hover} />}
          </div>
        </div>
      )}

      <p className="mt-3 border-t border-ink-800 pt-2 text-xs leading-relaxed text-ink-400">
        One mark per {barBlocks.toLocaleString("en-US")}-block bar. Height is
        the sum over its non-relayable transactions of floor × vsize − fee, on a
        log scale: what the pool gave up publicly, and so the least it was
        likely paid privately. The strip below counts those transactions.
      </p>
    </figure>
  );
}

function Stat({
  label,
  value,
  unit,
}: {
  label: string;
  value: string;
  unit: string;
}) {
  return (
    <div>
      <dt className="font-mono text-[9px] text-ink-400">{label}</dt>
      <dd className="mt-1 font-[family-name:var(--font-display)] text-xl font-semibold tabular-nums text-ink-100">
        {value}
      </dd>
      <dd className="font-mono text-[9px] whitespace-nowrap text-ink-400">
        {unit}
      </dd>
    </div>
  );
}

function Tooltip({ bar }: { bar: Placed }) {
  const left = (bar.px / VB_W) * 100;
  return (
    <div
      className="pointer-events-none absolute top-0 z-10 w-60 border border-ink-600 bg-ink-900 p-2 font-mono text-xs text-ink-300"
      style={{
        left: `${Math.min(Math.max(left, 15), 85)}%`,
        transform: "translateX(-50%)",
      }}
    >
      <div className="text-ink-100">
        {bar.first_block.toLocaleString("en-US")}–
        {bar.last_block.toLocaleString("en-US")}
      </div>
      <div className="text-ink-400">
        {formatDate(bar.first_time)} – {formatDate(bar.last_time)}
      </div>
      <Row k="txs" v={bar.txs.toLocaleString("en-US")} />
      <Row k="vsize" v={`${bar.vbytes.toLocaleString("en-US")} vB`} />
      <Row k="fees paid" v={`${bar.fee_sats.toLocaleString("en-US")} sats`} />
      {topPools(bar, 3).map((p) => (
        <Row key={p.pool} k={p.pool} v={`${formatSats(p.sats)} sats`} />
      ))}
      <div className="mt-1 flex justify-between border-t border-ink-700 pt-1 text-ink-100">
        <span>implied</span>
        <span>{bar.sum.toLocaleString("en-US")} sats</span>
      </div>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-2">
      <span className="truncate text-ink-400">{k}</span>
      <span className="whitespace-nowrap">{v}</span>
    </div>
  );
}

function Ledger({ bars }: { bars: NonRelayableBar[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full font-mono text-xs">
        <thead>
          <tr className="border-b border-ink-700 text-left text-ink-400">
            <th className="py-1 pr-3 font-normal">blocks</th>
            <th className="py-1 pr-3 font-normal">from</th>
            <th className="py-1 pr-3 text-right font-normal">txs</th>
            <th className="py-1 pr-3 font-normal">top pool</th>
            <th className="py-1 text-right font-normal">implied sats</th>
          </tr>
        </thead>
        <tbody>
          {bars.map((b) => (
            <tr
              key={b.first_block}
              className="border-b border-ink-800 text-ink-300"
            >
              <td className="py-1 pr-3">
                {b.first_block.toLocaleString("en-US")}
              </td>
              <td className="py-1 pr-3">{formatDate(b.first_time)}</td>
              <td className="py-1 pr-3 text-right">
                {b.txs.toLocaleString("en-US")}
              </td>
              <td className="py-1 pr-3">{topPools(b, 1)[0]?.pool ?? "—"}</td>
              <td className="py-1 text-right text-ink-100">
                {b.sum.toLocaleString("en-US")}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
