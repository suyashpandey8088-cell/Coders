/**
 * Parse [mN] citation markers out of text for rendering as clickable chips.
 */

export interface CiteToken {
  kind: "text" | "cite";
  value: string; // text, or message id like "m14"
}

const CITE_RE = /\[(m\d+)\]/g;

export function parseCitations(text: string): CiteToken[] {
  const tokens: CiteToken[] = [];
  let last = 0;
  for (const match of text.matchAll(CITE_RE)) {
    const idx = match.index ?? 0;
    if (idx > last) tokens.push({ kind: "text", value: text.slice(last, idx) });
    tokens.push({ kind: "cite", value: match[1] });
    last = idx + match[0].length;
  }
  if (last < text.length) tokens.push({ kind: "text", value: text.slice(last) });
  return tokens;
}

/** All message IDs cited in a block of text (deduped, ordered). */
export function citedIds(text: string): string[] {
  return [...new Set([...text.matchAll(CITE_RE)].map((m) => m[1]))];
}

/** Strip citation markers for plain-text contexts (e.g. summary card). */
export function stripCitations(text: string): string {
  return text.replace(CITE_RE, "").replace(/\s{2,}/g, " ").trim();
}

/** Minimal Markdown → HTML for the rich-text document view. */
export function mdToHtml(md: string): string {
  const esc = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  const lines = md.split("\n");
  const out: string[] = [];
  let inList = false;
  let inTable = false;
  let tableRows: string[] = [];

  const closeList = () => {
    if (inList) {
      out.push("</ul>");
      inList = false;
    }
  };
  const closeTable = () => {
    if (inTable) {
      out.push("</table>");
      inTable = false;
    }
  };

  const inline = (s: string): string => {
    let h = esc(s);
    // bold / italic / code first on escaped text
    h = h.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    h = h.replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
    h = h.replace(/`([^`]+)`/g, "<code>$1</code>");
    // citations become interactive chips (data-cite)
    h = h.replace(
      /\[(m\d+)\]/g,
      '<span class="cite" contenteditable="false" data-cite="$1">$1</span>',
    );
    return h;
  };

  for (const raw of lines) {
    const line = raw.trimEnd();

    // table rows
    if (line.trim().startsWith("|")) {
      closeList();
      if (/^\s*\|[\s:-]+\|\s*$/.test(line)) continue; // separator
      if (!inTable) {
        inTable = true;
        out.push("<table>");
      }
      const cells = line
        .replace(/^\s*\|/, "")
        .replace(/\|\s*$/, "")
        .split("|")
        .map((c) => inline(c.trim()));
      const tag = tableRows.length === 0 ? "th" : "td";
      tableRows.push(
        `<tr>${cells.map((c) => `<${tag}>${c}</${tag}>`).join("")}</tr>`,
      );
      continue;
    } else if (inTable) {
      out.push(...tableRows, "</table>");
      tableRows = [];
      inTable = false;
    }

    if (/^###\s+/.test(line)) {
      closeList();
      out.push(`<h3>${inline(line.replace(/^###\s+/, ""))}</h3>`);
    } else if (/^##\s+/.test(line)) {
      closeList();
      out.push(`<h2>${inline(line.replace(/^##\s+/, ""))}</h2>`);
    } else if (/^#\s+/.test(line)) {
      closeList();
      out.push(`<h1>${inline(line.replace(/^#\s+/, ""))}</h1>`);
    } else if (/^[-*]\s+/.test(line)) {
      if (!inList) {
        out.push("<ul>");
        inList = true;
      }
      out.push(`<li>${inline(line.replace(/^[-*]\s+/, ""))}</li>`);
    } else if (/^\d+\.\s+/.test(line)) {
      closeList();
      out.push(`<p class="md-ordered">${inline(line)}</p>`);
    } else if (line === "") {
      closeList();
    } else {
      closeList();
      out.push(`<p>${inline(line)}</p>`);
    }
  }
  closeList();
  closeTable();
  return out.join("\n");
}

/** Serialize the edited document DOM back to Markdown (export path). */
export function htmlToMd(root: HTMLElement): string {
  const out: string[] = [];

  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      out.push(node.textContent ?? "");
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();

    if (el.classList.contains("cite") && el.dataset.cite) {
      out.push(`[${el.dataset.cite}]`);
      return;
    }

    switch (tag) {
      case "h1": out.push("\n# "); break;
      case "h2": out.push("\n## "); break;
      case "h3": out.push("\n### "); break;
      case "strong": case "b": out.push("**"); break;
      case "em": case "i": out.push("*"); break;
      case "code": out.push("`"); break;
      case "br": out.push("\n"); break;
      case "p": out.push("\n"); break;
      case "li": out.push("\n- "); break;
      case "ul": case "ol": out.push("\n"); break;
      case "tr": out.push("\n|"); break;
      case "th": case "td": out.push(" "); break;
      case "table": out.push("\n"); break;
      case "div": out.push("\n"); break;
      default: break;
    }

    for (const child of Array.from(el.childNodes)) walk(child);

    switch (tag) {
      case "strong": case "b": out.push("**"); break;
      case "em": case "i": out.push("*"); break;
      case "code": out.push("`"); break;
      case "th": case "td": out.push(" |"); break;
      case "h1": case "h2": case "h3": case "p": case "li": case "tr": out.push("\n"); break;
      default: break;
    }
  };

  for (const child of Array.from(root.childNodes)) walk(child);
  return out.join("").replace(/\n{3,}/g, "\n\n").trim() + "\n";
}
