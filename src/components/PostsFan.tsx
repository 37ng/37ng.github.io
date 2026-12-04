import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from "react";
import {
  getStage,
  setStage,
  stageServerSnapshot,
  subscribeStage,
} from "@/lib/stage";
import { PrologueSheet } from "@/posts/1-prologue/PrologueSheet";

export const CURATED_ORDER: string[] = ["prologue", "bitcoin", "rust-vecdb"];

const rankOf = (id: string) => {
  const rank = CURATED_ORDER.indexOf(id);
  return rank === -1 ? CURATED_ORDER.length : rank;
};

export function sortCurated<T extends { id: string; date: string }>(
  posts: T[],
): T[] {
  return [...posts].sort(
    (a, b) =>
      rankOf(a.id) - rankOf(b.id) ||
      new Date(b.date).getTime() - new Date(a.date).getTime(),
  );
}

export const cardNo = (i: number) => String(i).padStart(3, "0");

export interface PostSummary {
  id: string;
  title: string;
  description?: string;
  date: string;
  heroImage?: string;
}

interface PostsFanProps {
  posts: PostSummary[];
}

const TITLE_MAX_PX = 15;
const TITLE_MIN_PX = 9;
function fitTitleToOneLine(el: HTMLElement) {
  let size = TITLE_MAX_PX;
  el.style.fontSize = `${size}px`;
  while (el.scrollWidth > el.clientWidth && size > TITLE_MIN_PX) {
    size -= 0.5;
    el.style.fontSize = `${size}px`;
  }
}

export function PostsFan({ posts }: PostsFanProps) {
  const sorted = sortCurated(posts);
  const count = sorted.length;
  const mid = (count - 1) / 2;

  const [raised, setRaised] = useState(false);
  const dockRef = useRef<HTMLDivElement>(null);
  const fanRef = useRef<HTMLDivElement>(null);
  const sensorRef = useRef<HTMLDivElement>(null);
  const raisedRef = useRef(raised);
  const cardRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const titleRefs = useRef<Record<string, HTMLDivElement | null>>({});

  raisedRef.current = raised;

  const stageId = useSyncExternalStore(
    subscribeStage,
    getStage,
    stageServerSnapshot,
  );
  const found = sorted.findIndex((post) => post.id === stageId);
  const active = found === -1 ? Math.floor(mid) : found;
  const activePost = sorted[active];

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
    const refit = () => {
      for (const el of Object.values(titleRefs.current)) {
        if (el) fitTitleToOneLine(el);
      }
    };
    window.addEventListener("resize", refit);
    return () => window.removeEventListener("resize", refit);
  }, [sorted]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && /^(input|textarea|select)$/i.test(target.tagName)) return;
      if (!/^[0-9]$/.test(e.key)) return;
      const idx = Number(e.key);
      const post = sorted[idx];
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
  }, [sorted]);

  const guardTap = (e: { preventDefault: () => void }) => {
    if (!raisedRef.current) {
      e.preventDefault();
      setRaised(true);
    }
  };

  return (
    <div style={{ "--fan-count": count } as CSSProperties}>
      <div
        ref={sensorRef}
        aria-hidden="true"
        onClick={() => setRaised(true)}
        style={{ pointerEvents: raised ? "none" : "auto" }}
        className="posts-sensor"
      />

      <div
        ref={dockRef}
        onFocusCapture={() => setRaised(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) {
            setRaised(false);
          }
        }}
        className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col items-center px-6 pb-6 text-center"
      >
        <div
          style={{ pointerEvents: raised ? "auto" : "none" }}
          className={`mb-32 max-w-md transition-opacity duration-500 motion-reduce:duration-0 sm:mb-40 ${
            raised ? "opacity-100" : "opacity-0"
          }`}
        >
          {activePost && (
            <div>
              <p className="font-mono text-xs text-[var(--hero-accent,var(--color-signal-500))]">
                {cardNo(active)} · {activePost.date}
              </p>
              <h2 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-semibold text-[var(--stage-title,var(--color-ink-50))] sm:text-4xl">
                {activePost.title}
              </h2>
              {activePost.description && (
                <p className="mt-2 font-[family-name:var(--font-display)] text-[var(--stage-body,var(--color-ink-300))]">
                  {activePost.description}
                </p>
              )}
            </div>
          )}
        </div>

        <div ref={fanRef} data-raised={raised} className="posts-fan w-full">
          {sorted.map((post, i) => (
            <a
              key={post.id}
              ref={(el) => {
                cardRefs.current[post.id] = el;
              }}
              href={`/${post.id}`}
              onMouseEnter={() => setStage(post.id)}
              onFocus={() => setStage(post.id)}
              onClick={guardTap}
              data-active={active === i}
              style={{ "--d": i - mid, "--i": i } as CSSProperties}
              className="posts-fan-card pointer-events-auto block overflow-hidden bg-paper-200 no-underline"
            >
              <div className="relative px-3.5 pt-3">
                <div className="font-mono text-[9px] text-paper-muted">
                  {cardNo(i)}
                </div>
                <div
                  ref={(el) => {
                    titleRefs.current[post.id] = el;
                    if (el) fitTitleToOneLine(el);
                  }}
                  className="mt-0.5 overflow-hidden font-[family-name:var(--font-display)] text-[15px] leading-[1.12] font-semibold whitespace-nowrap text-ellipsis text-paper-ink"
                >
                  {post.title}
                </div>
              </div>
              <div className="relative m-3 aspect-square overflow-hidden">
                {post.heroImage ? (
                  <div
                    className="absolute inset-0 bg-cover bg-center"
                    style={{
                      backgroundImage: `url(${post.heroImage})`,
                      filter: "saturate(0.86) contrast(1.02)",
                    }}
                  />
                ) : post.id === "prologue" ? (
                  <PrologueSheet
                    filterId={`paper-pencil-${post.id}`}
                    grid="card"
                  />
                ) : (
                  <p className="absolute inset-0 overflow-hidden font-[family-name:var(--font-display)] text-[11px] leading-[1.35] text-paper-ink">
                    {post.description}
                  </p>
                )}
              </div>
              <div className="absolute right-3.5 bottom-3 left-3.5 font-mono text-[9px] text-paper-muted">
                {post.date}
              </div>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
