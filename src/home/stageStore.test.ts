import assert from "node:assert/strict";
import test from "node:test";
import { getStage, setStage, subscribeStage } from "./stageStore";

test("stage changes notify once, survive blocked storage and unsubscribe", () => {
  const globals = {
    document: { documentElement: { dataset: {} } },
    window: new EventTarget(),
    sessionStorage: {
      setItem(key: string, value: string) {
        writes.push([key, value]);
        if (value === "second") throw new Error("blocked");
      },
    },
  };
  const writes: string[][] = [];
  const seen: string[] = [];
  const previous: PropertyDescriptorMap =
    Object.getOwnPropertyDescriptors(globalThis);
  try {
    for (const [key, value] of Object.entries(globals))
      Object.defineProperty(globalThis, key, { value, configurable: true });
    const stop = subscribeStage(() => seen.push(getStage()));
    setStage("first");
    setStage("first");
    setStage("second");
    stop();
    setStage("third");
    assert.deepEqual(seen, ["first", "second"]);
    assert.deepEqual(writes, [
      ["stage", "first"],
      ["stage", "second"],
      ["stage", "third"],
    ]);
    assert.equal(getStage(), "third");
  } finally {
    for (const key of Object.keys(globals)) {
      if (previous[key]) Object.defineProperty(globalThis, key, previous[key]);
      else Reflect.deleteProperty(globalThis, key);
    }
  }
});
