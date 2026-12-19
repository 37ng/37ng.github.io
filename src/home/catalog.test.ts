import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PostsFan } from "./PostsFan";
import { landingStage, sortCurated, type Stage } from "./catalog";

function stage(id: string, date = "2026-01-01"): Stage {
  return { id, title: id, date, stageTone: "dark" };
}

test("manual order comes first and unlisted stages retain collection order", () => {
  const posts = [
    stage("old"),
    stage("bitcoin"),
    stage("new", "2026-12-01"),
    stage("prologue"),
  ];
  const ordered = sortCurated(posts, ["prologue", "bitcoin"]);
  assert.deepEqual(
    ordered.map((p) => p.id),
    ["prologue", "bitcoin", "old", "new"],
  );
  assert.equal(posts[0].id, "old");
  assert.equal(landingStage(ordered), "bitcoin");
  assert.equal(landingStage([posts[0]]), "old");
  assert.equal(landingStage([]), "");
});

test("cards follow supplied caption order and select thumbnail, full-face art or text", () => {
  const posts = [
    { ...stage("new"), description: "fallback copy" },
    { ...stage("bitcoin"), heroImage: "thumb.webp", stageImage: "full.webp" },
    stage("prologue"),
  ];
  const html = renderToStaticMarkup(createElement(PostsFan, { posts }));
  assert.deepEqual(
    [...html.matchAll(/href="\/([^"]+)"/g)].map((m) => m[1]),
    ["new", "bitcoin", "prologue"],
  );
  assert.match(
    html,
    /fallback copy.*thumb\.webp.*posts-fan-card-sheet.*paper-margin-card/s,
  );
  assert.equal(html.match(/aspect-square/g)?.length, 2);
  assert.doesNotMatch(html, /paper-grid/);
  assert.doesNotMatch(html, /full\.webp/);
});
