import type { CSSProperties } from "react";

export type Unit = "btc" | "usd";

function unitMark(active: boolean): CSSProperties {
  return active
    ? { color: "var(--color-ink-400)" }
    : {
        color: "var(--color-ink-950)",
        WebkitTextStroke: "1px var(--color-ink-400)",
      };
}

export function UnitToggle({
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
