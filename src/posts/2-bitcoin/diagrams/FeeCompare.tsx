import { useMemo, useState } from "react";
import {
  formatSats,
  logPosition,
  SATS_MAX,
  SATS_MIN,
  SERIES,
  SIZE_MARKS,
  VSIZE_MAX,
  VSIZE_MIN,
  vsizeAt,
} from "../lib/fee-compare";

const PLOT_HEIGHT = 260;
const SAMPLES = 120;
const X_TICKS = [100, 300, 1_000, 3_000, 10_000];
const Y_TICKS = [10, 100, 1_000, 10_000, 100_000, 1_000_000, 10_000_000];
const DEFAULT_VSIZE = 110;
const LEGEND = [
  ...SERIES.filter((series) => series.id === "mempool"),
  ...SERIES.filter((series) => series.id !== "mempool"),
];

const x = (vsize: number) => logPosition(vsize, VSIZE_MIN, VSIZE_MAX) * 100;
const y = (sats: number) =>
  100 -
  logPosition(
    Math.min(Math.max(sats, SATS_MIN), SATS_MAX),
    SATS_MIN,
    SATS_MAX,
  ) *
    100;

function pathOf(cost: (vsize: number) => number): string {
  const sizes = new Set<number>([999.999, 1_000.001]);
  for (let i = 0; i <= SAMPLES; i++) sizes.add(vsizeAt(i / SAMPLES));
  return [...sizes]
    .sort((a, b) => a - b)
    .map(
      (vsize, i) =>
        `${i ? "L" : "M"}${x(vsize).toFixed(3)},${y(cost(vsize)).toFixed(3)}`,
    )
    .join("");
}

export function FeeCompare() {
  const [vsize, setVsize] = useState(DEFAULT_VSIZE);
  const [focus, setFocus] = useState<string | null>(null);
  const [pointer, setPointer] = useState<{ x: number; y: number } | null>(null);
  const paths = useMemo(() => SERIES.map((series) => pathOf(series.cost)), []);
  const onchain = SERIES.find((series) => series.id === "onchain")!.cost(vsize);

  const pick = (event: React.PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const fraction = Math.min(
      Math.max((event.clientX - box.left) / box.width, 0),
      1,
    );
    setVsize(vsizeAt(fraction));
  };

  const hoverLine =
    (id: string) => (event: React.PointerEvent<SVGPathElement>) => {
      const box = event.currentTarget.ownerSVGElement!.getBoundingClientRect();
      setFocus(id);
      setPointer({
        x: ((event.clientX - box.left) / box.width) * 100,
        y: ((event.clientY - box.top) / box.height) * 100,
      });
    };
  const leaveLine = () => {
    setFocus(null);
    setPointer(null);
  };

  const focused = SERIES.find((series) => series.id === focus);
  const bubbleAt = focused
    ? (pointer ?? { x: x(vsize), y: y(focused.cost(vsize)) })
    : null;

  return (
    <figure className="not-prose my-10 w-full border border-ink-700 p-5 text-ink-300">
      <div className="flex flex-col gap-1 font-mono text-[10px] sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
        <span className="text-signal-500">
          sats to get a transaction into the next block
        </span>
        <span className="whitespace-nowrap tabular-nums">log–log</span>
      </div>

      <div className="mt-4 flex flex-wrap items-baseline gap-x-3 font-[family-name:var(--font-display)] text-2xl font-semibold tabular-nums text-ink-50 sm:text-3xl">
        <span>{vsize.toLocaleString("en-US")} vB</span>
      </div>
      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[9px]">
        {SIZE_MARKS.map((mark) => (
          <button
            key={mark.vsize}
            type="button"
            onClick={() => setVsize(mark.vsize)}
            className={`underline-offset-2 hover:underline ${vsize === mark.vsize ? "text-ink-50" : "opacity-70"}`}
          >
            {mark.label} · {mark.vsize.toLocaleString("en-US")} vB
          </button>
        ))}
      </div>

      <div className="mt-5 flex gap-2">
        <div
          className="relative w-12 shrink-0 font-mono text-[9px] tabular-nums"
          style={{ height: PLOT_HEIGHT }}
          aria-hidden="true"
        >
          {Y_TICKS.map((tick) => (
            <span
              key={tick}
              className="absolute right-0 -translate-y-1/2 opacity-55"
              style={{ top: `${y(tick)}%` }}
            >
              {formatSats(tick)}
            </span>
          ))}
        </div>

        <div
          className="relative flex-1 touch-none select-none"
          style={{ height: PLOT_HEIGHT }}
          onPointerMove={pick}
          onPointerDown={pick}
          role="img"
          aria-label={`Cost in sats to confirm a transaction in the next block by size, ${VSIZE_MIN} to ${VSIZE_MAX.toLocaleString("en-US")} vB, on log scales: ${SERIES.map((series) => `${series.label} ${formatSats(series.cost(vsize))}`).join(", ")} at ${vsize} vB.`}
        >
          {Y_TICKS.map((tick) => (
            <div
              key={tick}
              className="pointer-events-none absolute inset-x-0 h-px"
              style={{
                top: `${y(tick)}%`,
                background: "currentColor",
                opacity: 0.12,
              }}
              aria-hidden="true"
            />
          ))}
          {X_TICKS.map((tick) => (
            <div
              key={tick}
              className="pointer-events-none absolute inset-y-0 w-px"
              style={{
                left: `${x(tick)}%`,
                background: "currentColor",
                opacity: 0.08,
              }}
              aria-hidden="true"
            />
          ))}
          <svg
            className="absolute inset-0 h-full w-full overflow-visible"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {SERIES.map((series, index) => (
              <path
                key={series.id}
                d={paths[index]}
                fill="none"
                stroke={series.color}
                strokeWidth={series.id === "mempool" ? 2.5 : 1.5}
                strokeDasharray={series.dashed ? "4 3" : undefined}
                vectorEffect="non-scaling-stroke"
                opacity={focus && focus !== series.id ? 0.15 : 1}
                style={{ transition: "opacity 140ms linear" }}
              />
            ))}
            {SERIES.map((series) => (
              <path
                key={`${series.id}-hit`}
                d={paths[SERIES.indexOf(series)]}
                fill="none"
                stroke="transparent"
                strokeWidth={12}
                vectorEffect="non-scaling-stroke"
                pointerEvents="stroke"
                onPointerEnter={hoverLine(series.id)}
                onPointerMove={hoverLine(series.id)}
                onPointerLeave={leaveLine}
              />
            ))}
          </svg>
          <div
            className="pointer-events-none absolute inset-y-0 w-px"
            style={{
              left: `${x(vsize)}%`,
              background: "var(--color-ink-100)",
              opacity: 0.6,
            }}
            aria-hidden="true"
          />
          {SERIES.map((series) => (
            <span
              key={series.id}
              className="pointer-events-none absolute h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full"
              style={{
                left: `${x(vsize)}%`,
                top: `${y(series.cost(vsize))}%`,
                background: series.color,
                opacity: focus && focus !== series.id ? 0.15 : 1,
              }}
              aria-hidden="true"
            />
          ))}
          {focused && bubbleAt ? (
            <div
              className="pointer-events-none absolute z-10 w-64 max-w-[80vw] border border-ink-700 bg-ink-950 px-2.5 py-2 font-mono text-[10px] normal-case leading-snug tracking-normal text-ink-200 shadow-lg"
              style={{
                left: `${bubbleAt.x}%`,
                top: `${bubbleAt.y}%`,
                transform: `translate(${bubbleAt.x > 55 ? "calc(-100% - 10px)" : "10px"}, ${bubbleAt.y > 45 ? "calc(-100% - 10px)" : "10px"})`,
              }}
              role="tooltip"
            >
              <span className="font-semibold text-ink-50">{focused.label}</span>
              : {focused.note}
            </div>
          ) : null}
        </div>
      </div>

      <div className="mt-1.5 flex gap-2">
        <div className="w-12 shrink-0" aria-hidden="true" />
        <div className="relative h-3 flex-1 font-mono text-[9px] tabular-nums">
          {X_TICKS.map((tick, index) => (
            <span
              key={tick}
              className={`absolute -translate-x-1/2 whitespace-nowrap opacity-60 first:translate-x-0 last:-translate-x-full ${index % 2 ? "hidden sm:inline" : ""}`}
              style={{ left: `${x(tick)}%` }}
            >
              {formatSats(tick)}
              {index === X_TICKS.length - 1 ? " vB" : ""}
            </span>
          ))}
        </div>
      </div>

      <div
        className="mt-5 grid gap-y-1 font-mono text-[10px] tabular-nums sm:grid-cols-2 sm:gap-x-6"
        onPointerLeave={() => setFocus(null)}
      >
        {LEGEND.map((series) => {
          const cost = series.cost(vsize);
          return (
            <button
              key={series.id}
              type="button"
              onPointerEnter={() => setFocus(series.id)}
              onFocus={() => setFocus(series.id)}
              onBlur={() => setFocus(null)}
              className="flex cursor-default items-baseline gap-1.5 py-0.5 text-left text-ink-200"
              style={{
                opacity: focus && focus !== series.id ? 0.35 : 1,
                transition: "opacity 140ms linear",
              }}
            >
              <span
                className="h-0 w-3 shrink-0 translate-y-[-3px] border-t-2"
                style={{
                  borderColor: series.color,
                  borderTopStyle: series.dashed ? "dashed" : "solid",
                }}
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1">
                {series.label}
                <span className="ml-1 opacity-50">{series.source}</span>
              </span>
              <span className="text-ink-100">
                {formatSats(cost)}
                {series.id !== "onchain" ? (
                  <span className="ml-1 opacity-50">
                    {formatSats(cost / onchain)}×
                  </span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>

      <figcaption className="mt-4 font-mono text-[9px] opacity-55">
        (quotes collected 2026-12-16)
      </figcaption>
    </figure>
  );
}

export default FeeCompare;
