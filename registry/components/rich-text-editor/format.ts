export function editorUrl(value: string) {
  const text = value.trim();
  // Browsers can silently encode whitespace in a pasted host. Keep spaces
  // in paths and queries, but reject malformed authorities consistently.
  const authority = text.replace(/^https?:\/\//i, "").split(/[/?#]/, 1)[0]!;
  if (!text || /\s/.test(authority)) return null;
  try {
    const parsed = new URL(
      /^[a-z][\w+.-]*:/i.test(text) ? text : "https://" + text,
    );
    return ["https:", "http:", "mailto:"].includes(parsed.protocol)
      ? parsed.href
      : null;
  } catch {
    return null;
  }
}
function escape(text: string) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
const tags = new Set(
  "p br strong em u s code pre blockquote h1 h2 h3 hr ol ul li a".split(" "),
);
const aliases: Record<string, string> = {
  b: "strong",
  i: "em",
  strike: "s",
  div: "p",
};
export function sanitizeEditorHtml(input: string) {
  const source = document.createElement("template");
  source.innerHTML = input;
  function visit(n: Node): string {
    if (n.nodeType === 3) return escape(n.textContent ?? "");
    if (!(n instanceof HTMLElement)) return "";
    const key = n.localName,
      tag = aliases[key] ?? key;
    if (["script", "style", "iframe", "template", "object"].includes(key))
      return "";
    const content = Array.from(n.childNodes, visit).join("");
    if (!tags.has(tag)) return content;
    if (tag === "hr" || tag === "br") return "<" + tag + ">";
    if (tag === "a") {
      const url = editorUrl(n.getAttribute("href") ?? "");
      return url
        ? '<a href="' + escape(url) + '">' + content + "</a>"
        : content;
    }
    return "<" + tag + ">" + content + "</" + tag + ">";
  }
  return Array.from(source.content.childNodes, visit).join("");
}
export function markdownToEditor(text: string) {
  const lines = text.split(/\r?\n/),
    result: string[] = [];
  let list = "",
    code = false;
  for (const line of lines) {
    if (line.startsWith("~~~") || line.startsWith("\x60\x60\x60")) {
      if (list) {
        result.push("</" + list + ">");
        list = "";
      }
      result.push(code ? "</pre>" : "<pre>");
      code = !code;
      continue;
    }
    if (code) {
      result.push(escape(line) + "\n");
      continue;
    }
    const prefix = line.match(/^(#{1,3} |[-*] |\d+\. |> )/)?.[0] ?? "";
    const block = prefix.startsWith("#")
      ? "h" + (prefix.length - 1)
      : prefix === "> "
        ? "blockquote"
        : prefix
          ? "li"
          : "p";
    const kind = block === "li" ? (/^\d/.test(prefix) ? "ol" : "ul") : "";
    if (list !== kind) {
      if (list) result.push("</" + list + ">");
      if (kind) result.push("<" + kind + ">");
      list = kind;
    }
    const body = escape(line.slice(prefix.length))
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*([^*]+)\*/g, "<em>$1</em>")
      .replace(/~~(.+?)~~/g, "<s>$1</s>")
      .replace(/\x60([^\x60]+)\x60/g, "<code>$1</code>")
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
    result.push(
      line === "---"
        ? "<hr>"
        : "<" + block + ">" + (body || "<br>") + "</" + block + ">",
    );
  }
  if (list) result.push("</" + list + ">");
  if (code) result.push("</pre>");
  return sanitizeEditorHtml(result.join(""));
}
export function editorMarkdown(html: string) {
  const root = document.createElement("template");
  root.innerHTML = sanitizeEditorHtml(html);
  function visit(n: Node): string {
    if (!(n instanceof HTMLElement)) return n.textContent ?? "";
    const body = Array.from(n.childNodes, visit).join("");
    switch (n.localName) {
      case "strong":
        return "**" + body + "**";
      case "em":
        return "*" + body + "*";
      case "s":
        return "~~" + body + "~~";
      case "a":
        return "[" + body + "](" + n.getAttribute("href") + ")";
      case "h1":
      case "h2":
      case "h3":
        return "#".repeat(Number(n.localName[1])) + " " + body + "\n";
      case "pre":
        return "\x60\x60\x60\n" + body.trimEnd() + "\n\x60\x60\x60\n";
      case "code":
        return "\x60" + body + "\x60";
      case "hr":
        return "---\n";
      case "p":
        return body.trimEnd() + "\n";
      case "li":
        return (
          (n.parentElement?.localName === "ol"
            ? Array.from(n.parentElement.children).indexOf(n) + 1 + ". "
            : "- ") +
          body.trimEnd() +
          "\n"
        );
      case "blockquote":
        return "> " + body.trimEnd() + "\n";
      case "br":
        return "\n";
      default:
        return body;
    }
  }
  return Array.from(root.content.childNodes, visit).join("").trimEnd();
}
