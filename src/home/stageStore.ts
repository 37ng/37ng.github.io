export const SAVED_STAGE = "stage";
const EVENT = "stage:change";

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
