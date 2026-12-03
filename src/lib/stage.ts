export type StageTone = "dark" | "light";

export interface StageSummary {
  id: string;
  title: string;
  description?: string;
  date: string;
  color?: string;
  stageImage?: string;
  stageTone?: StageTone;
}

export type Backdrop =
  | { kind: "art"; src: string; tone: StageTone }
  | { kind: "paper"; tone: "light" }
  | { kind: "plain"; tone: StageTone };

const PAPER = { kind: "paper", tone: "light" } as const satisfies Backdrop;

const PAPER_POST = "prologue";

export function backdropFor(stage: StageSummary): Backdrop {
  if (stage.stageImage)
    return {
      kind: "art",
      src: stage.stageImage,
      tone: stage.stageTone ?? "dark",
    };
  return stage.id === PAPER_POST
    ? PAPER
    : { kind: "plain", tone: stage.stageTone ?? "dark" };
}

const EVENT = "stage:change";
const SAVED_STAGE = "stage";

export function getStage(): string {
  if (typeof document === "undefined") return "";
  return document.documentElement.dataset.stage ?? "";
}

export function setStage(id: string): void {
  if (typeof document === "undefined" || getStage() === id) return;
  document.documentElement.dataset.stage = id;
  try {
    sessionStorage.setItem(SAVED_STAGE, id);
  } catch {}
  window.dispatchEvent(new Event(EVENT));
}

export function subscribeStage(onChange: () => void): () => void {
  window.addEventListener(EVENT, onChange);
  return () => window.removeEventListener(EVENT, onChange);
}

export const stageServerSnapshot = (): string => "";
