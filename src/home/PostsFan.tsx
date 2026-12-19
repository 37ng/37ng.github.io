import { useEffect, useRef, type CSSProperties } from "react";
import { usePostsFan } from "./usePostsFan";
import { cardNo, type Stage } from "./catalog";
import { setStage } from "./stageStore";
import { artFor } from "./StageArt";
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

export function PostsFan({ posts }: { posts: Stage[] }) {
  const {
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
  } = usePostsFan(posts);
  const titleRefs = useRef<Record<string, HTMLDivElement | null>>({});
  useEffect(() => {
    const refit = () => {
      for (const el of Object.values(titleRefs.current)) {
        if (el) fitTitleToOneLine(el);
      }
    };
    window.addEventListener("resize", refit);
    return () => window.removeEventListener("resize", refit);
  }, [posts]);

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
          {posts.map((post, i) => {
            const Art = artFor(post.id);
            const sheetFace = !post.heroImage && !!Art;
            return (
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
                className={`posts-fan-card pointer-events-auto block overflow-hidden no-underline ${
                  sheetFace ? "posts-fan-card-sheet" : "bg-paper-200"
                }`}
              >
                {sheetFace && Art && <Art variant="card" />}
                <div
                  className={`relative pt-3 ${sheetFace ? "pr-3.5 pl-[calc(14%+10px)]" : "px-3.5"}`}
                >
                  <div
                    ref={(el) => {
                      titleRefs.current[post.id] = el;
                      if (el) fitTitleToOneLine(el);
                    }}
                    className="overflow-hidden font-[family-name:var(--font-display)] text-[15px] leading-[1.12] font-semibold whitespace-nowrap text-ellipsis text-paper-ink"
                  >
                    {post.title}
                  </div>
                </div>
                {!sheetFace && (
                  <div className="relative m-3 aspect-square overflow-hidden">
                    {post.heroImage ? (
                      <div
                        className="absolute inset-0 bg-cover bg-center"
                        style={{
                          backgroundImage: `url(${post.heroImage})`,
                          filter: "saturate(0.86) contrast(1.02)",
                        }}
                      />
                    ) : (
                      <p className="absolute inset-0 overflow-hidden font-[family-name:var(--font-display)] text-[11px] leading-[1.35] text-paper-ink">
                        {post.description}
                      </p>
                    )}
                  </div>
                )}
              </a>
            );
          })}
        </div>
      </div>
    </div>
  );
}
