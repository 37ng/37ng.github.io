import type { CSSProperties } from "react";
import { usePostsFan } from "./usePostsFan";
import { cardNo, type Stage } from "./catalog";
import { setStage } from "./stageStore";
import { artFor } from "./StageArt";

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
            return (
              <a
                key={post.id}
                ref={(el) => {
                  cardRefs.current[post.id] = el;
                }}
                href={`/${post.id}`}
                aria-label={post.title}
                onMouseEnter={() => setStage(post.id)}
                onFocus={() => setStage(post.id)}
                onClick={guardTap}
                data-active={active === i}
                style={{ "--d": i - mid, "--i": i } as CSSProperties}
                className="posts-fan-card pointer-events-auto block overflow-hidden bg-paper-200 no-underline"
              >
                {post.heroImage ? (
                  <div
                    className="absolute inset-0 bg-cover bg-center"
                    style={{
                      backgroundImage: `url(${post.heroImage})`,
                      filter: "saturate(0.86) contrast(1.02)",
                    }}
                  />
                ) : Art ? (
                  <Art variant="card" />
                ) : (
                  <p className="m-3 font-[family-name:var(--font-display)] text-[11px] leading-[1.35] text-paper-ink">
                    {post.description}
                  </p>
                )}
              </a>
            );
          })}
        </div>
      </div>
    </div>
  );
}
