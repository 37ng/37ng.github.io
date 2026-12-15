# Posts and homepage stages

## Add a post

Create `src/posts/3-example/index.mdx` with this frontmatter.

```yaml
---
title: "Example"
date: "2026-12-11"
description: "Shown on the homepage."
feat: true
---
```

`src/content.config.ts` strips the numeric prefix and trailing index. Use a unique, single-segment slug. `src/pages/[slug].astro` renders every post through `src/layouts/PostLayout.astro` at its slug (here `/example`). Omit `feat` for a route without a homepage card. Keep assets, diagrams, data and tests under the post directory. Check its local AGENTS.md first.

Set `draft: true` to preview a post with `npm run dev`. Production builds omit its route and homepage card. The source is still tracked in Git.

## Change a stage

- A featured post gets a plain stage and a description card automatically. Set `stageImage: "./assets/bg.webp"` for full art and a generated thumbnail, `stageTone: "light"` for dark lettering on light art, and `color` for the accent.
- `src/pages/index.astro` passes one ordered list from `src/home/loadStages.ts` to the head, hero and fan. List featured slugs in `POST_ORDER` in `src/home/catalog.ts` to set card order. Unlisted featured posts follow in collection order. The default landing stage is set separately in `landingStage`. Card numbers and keyboard shortcuts start at zero.
- For custom React artwork, register the component in `src/home/StageArt.tsx` for both grid sizes. Images take precedence. For interactive overlays, follow `src/posts/2-bitcoin/StageOverlay.astro` and register the slug in the overlays map in `src/home/HeroStage.astro`. Keep island hydration directives in the post overlay.
- `src/home/StageHead.astro` restores a known session stage before paint and after Astro swaps. `src/home/PostsFan.tsx` selects stages on hover and focus. `src/home/usePostsFan.ts` manages the dock and keyboard. `src/home/stageStore.ts` updates the root data-stage attribute, saves it and notifies React. Stage rules and `src/styles/global.css` control layer visibility and fan transitions.

## Verify

Use Node 24.18.1 or newer and run `npm ci`. Bitcoin builds and data tests need network access. `src/posts/2-bitcoin/lib/blockspace-data.ts` fetches JSON from the main branch of `37ng/bitcoin-private-blockspace` on raw.githubusercontent.com. The paths live in `accelerator-pools.ts` and `onchain-revenue-source.ts` in the same directory.

Run `npm test` for unit tests or `node_modules/.bin/tsx --test src/home/*.test.ts` for the homepage. Run `npm run verify` for formatting, Astro diagnostics, the production build (including Bitcoin epoch generation) and tests.

With `npm run dev`, open / in a fresh tab. Check Bitcoin's coin and timeline, hover Prologue and confirm the paper background, then leave the fan and check its caption. Focus another card, press Escape, then press 0 twice to open Prologue. Escape should return home with Prologue selected. Reload to check persistence.
