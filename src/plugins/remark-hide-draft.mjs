// Drops a "## draft" section (the heading and everything up to the next
// heading of the same or higher level) from rendered markdown/MDX.
// The text stays in the source file.

const toString = (node) =>
  "value" in node ? node.value : (node.children ?? []).map(toString).join("");

export default function remarkHideDraft() {
  return (tree) => {
    const out = [];
    let hideDepth = 0;
    for (const node of tree.children) {
      if (node.type === "heading") {
        if (hideDepth && node.depth <= hideDepth) hideDepth = 0;
        if (!hideDepth && toString(node).trim().toLowerCase() === "draft") {
          hideDepth = node.depth;
        }
      }
      if (!hideDepth) out.push(node);
    }
    tree.children = out;
  };
}
