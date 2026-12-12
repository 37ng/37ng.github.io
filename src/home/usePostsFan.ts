import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  getStage,
  setStage,
  stageServerSnapshot,
  subscribeStage,
} from "./stageStore";
import type { Stage } from "./catalog";
export function usePostsFan(posts: Stage[]) {
  const count = posts.length;
  const mid = (count - 1) / 2;

  const [raised, setRaised] = useState(false);
  const dockRef = useRef<HTMLDivElement>(null);
  const fanRef = useRef<HTMLDivElement>(null);
  const sensorRef = useRef<HTMLDivElement>(null);
  const raisedRef = useRef(raised);
  const cardRefs = useRef<Record<string, HTMLAnchorElement | null>>({});

  raisedRef.current = raised;

  const stageId = useSyncExternalStore(
    subscribeStage,
    getStage,
    stageServerSnapshot,
  );
  const found = posts.findIndex((post) => post.id === stageId);
  const active = found === -1 ? Math.floor(mid) : found;
  const activePost = posts[active];

  useEffect(() => {
    let reach = sensorRef.current?.getBoundingClientRect() ?? null;
    const measure = () => {
      reach = sensorRef.current?.getBoundingClientRect() ?? null;
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      if (raisedRef.current) {
        const fan = fanRef.current;
        const lifted = fan?.querySelector<HTMLElement>('[data-active="true"]');
        const cards = (lifted ?? fan)?.getBoundingClientRect();
        if (!cards) return;
        const off =
          e.clientY < cards.top - 8 ||
          (reach !== null &&
            (e.clientX < reach.left || e.clientX > reach.right));
        if (off) setRaised(false);
        return;
      }
      if (
        reach &&
        e.clientY >= reach.top &&
        e.clientX >= reach.left &&
        e.clientX <= reach.right
      ) {
        setRaised(true);
      }
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      document.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", measure);
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.postsOpen = raised ? "true" : "false";
    if (!raised) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setRaised(false);
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse") return;
      if (!dockRef.current?.contains(e.target as Node)) setRaised(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [raised]);

  useEffect(() => {
    return () => {
      delete document.documentElement.dataset.postsOpen;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && /^(input|textarea|select)$/i.test(target.tagName)) return;
      if (!/^[0-9]$/.test(e.key)) return;
      const idx = Number(e.key);
      const post = posts[idx];
      if (!post) return;
      e.preventDefault();
      if (raisedRef.current && getStage() === post.id) {
        cardRefs.current[post.id]?.click();
        return;
      }
      setStage(post.id);
      setRaised(true);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [posts]);

  const guardTap = (e: { preventDefault: () => void }) => {
    if (!raisedRef.current) {
      e.preventDefault();
      setRaised(true);
    }
  };

  return {
    count,
    mid,
    raised,
    setRaised,
    dockRef,
    fanRef,
    sensorRef,
    cardRefs,
    active,
    activePost,
    guardTap,
  };
}
