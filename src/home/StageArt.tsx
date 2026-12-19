import { PrologueSheet } from "@/posts/1-prologue/PrologueSheet";

function PrologueArt({ variant }: { variant: "stage" | "card" }) {
  return (
    <PrologueSheet
      variant={variant}
      filterId={variant === "stage" ? "paper-pencil" : "paper-pencil-prologue"}
    />
  );
}

export function artFor(id: string) {
  return id === "prologue" ? PrologueArt : undefined;
}
