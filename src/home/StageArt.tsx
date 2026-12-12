import { PrologueSheet } from "@/posts/1-prologue/PrologueSheet";

function PrologueArt({ grid }: { grid: "stage" | "card" }) {
  return (
    <PrologueSheet
      grid={grid}
      filterId={grid === "stage" ? "paper-pencil" : "paper-pencil-prologue"}
    />
  );
}

export function artFor(id: string) {
  return id === "prologue" ? PrologueArt : undefined;
}
