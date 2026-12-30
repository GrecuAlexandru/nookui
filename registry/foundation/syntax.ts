// Keep grammar dependencies local to the two code viewers. The adapter only
// needs the text and classification of each token, never raw HTML.
type Node = {
  type: string;
  value?: unknown;
  properties?: { className?: unknown };
  children?: readonly Node[];
};
type Tree = Node & { data?: { language?: string | undefined } | undefined };
interface Grammars {
  registered(language: string): boolean;
  highlight(language: string, value: string): Tree;
  highlightAuto(value: string): Tree;
}
export type CodeToken = { text: string; kind: string };

export function highlightSource(
  engine: Grammars,
  source: string,
  language?: string,
  filename?: string,
) {
  const hint = language?.trim().toLowerCase();
  const ext = filename?.match(/\.([^.]+)$/)?.[1]?.toLowerCase();
  const requested = hint && hint !== "auto" ? hint : undefined;
  const name = requested ?? ext;
  const plain = (label = "text") => ({
    language: label,
    tokens: [{ text: source, kind: "" }],
  });
  if (name && ["text", "plain", "plaintext", "txt"].includes(name))
    return plain();
  // Avoid running detection across every grammar on a large pasted file.
  const known = name && engine.registered(name) ? name : undefined;
  if (requested && !known) return plain(requested);
  if (!source || source.length > 200000) return plain(known);
  const detected =
    known || engine.highlightAuto(source.slice(0, 4096)).data?.language;
  if (!detected) return plain();
  const root = engine.highlight(detected, source);
  const tokens: CodeToken[] = [];
  function visit(node: Node, context: string) {
    const classes = node.properties?.className;
    const cls = Array.isArray(classes) ? classes[0] : undefined;
    const kind = typeof cls === "string" ? cls.replace(/^hljs-/, "") : context;
    if (typeof node.value === "string" && node.value)
      tokens.push({ text: node.value, kind });
    for (const child of node.children ?? []) visit(child, kind);
  }
  visit(root, "");
  return { language: detected, tokens };
}

export function codeLines(tokens: CodeToken[]) {
  const lines: CodeToken[][] = [[]];
  for (const { text, kind } of tokens) {
    const parts = text.split(/\r\n?|\n/);
    parts.forEach((value, i) => {
      if (i) lines.push([]);
      if (value) lines.at(-1)!.push({ text: value, kind });
    });
  }
  return lines;
}
