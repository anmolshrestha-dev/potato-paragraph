// Allowlist sanitiser for article HTML.
//
// The body of a post is stored as HTML and rendered with
// `dangerouslySetInnerHTML`, so everything that reaches the database is run
// through here first: unknown tags are unwrapped, unknown attributes are
// dropped, and only http(s)/mailto/relative URLs survive.

const ALLOWED_TAGS = new Set([
  "p",
  "br",
  "hr",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "code",
  "pre",
  "blockquote",
  "h1",
  "h2",
  "h3",
  "h4",
  "ul",
  "ol",
  "li",
  "a",
  "img",
  "figure",
  "figcaption",
  "span",
]);

// Tags whose entire contents are discarded, not just the tag itself.
const DROP_WITH_CONTENT = ["script", "style", "iframe", "object", "embed"];

const ALLOWED_ATTRS: Record<string, Set<string>> = {
  a: new Set(["href", "target", "rel", "title"]),
  img: new Set(["src", "alt", "title", "width", "height"]),
};

const VOID_TAGS = new Set(["br", "hr", "img"]);

function isSafeUrl(url: string) {
  const value = url.trim();
  if (/^(https?:|mailto:)/i.test(value)) return true;
  // Relative paths and fragments are fine; everything else (javascript:,
  // data:, vbscript:) is not.
  return /^[/#]/.test(value);
}

function attributesFor(tag: string, raw: string) {
  const allowed = ALLOWED_ATTRS[tag];
  if (!allowed) return "";

  const out: string[] = [];
  const attrRe = /([a-zA-Z-]+)\s*=\s*("([^"]*)"|'([^']*)')/g;
  let match: RegExpExecArray | null;

  while ((match = attrRe.exec(raw)) !== null) {
    const name = match[1].toLowerCase();
    const value = (match[3] ?? match[4] ?? "").trim();
    if (!allowed.has(name)) continue;
    if ((name === "href" || name === "src") && !isSafeUrl(value)) continue;
    out.push(`${name}="${value.replace(/"/g, "&quot;")}"`);
  }

  // Links that open a new tab must not hand the opener over with them.
  if (tag === "a" && /target\s*=\s*["']_blank["']/i.test(raw)) {
    if (!out.some((attr) => attr.startsWith("rel="))) {
      out.push('rel="noopener noreferrer"');
    }
  }

  return out.length ? ` ${out.join(" ")}` : "";
}

export function sanitizeHtml(html: string): string {
  if (!html) return "";

  let out = html.replace(/<!--[\s\S]*?-->/g, "");

  for (const tag of DROP_WITH_CONTENT) {
    out = out.replace(new RegExp(`<${tag}\\b[\\s\\S]*?</${tag}>`, "gi"), "");
    out = out.replace(new RegExp(`<${tag}\\b[^>]*/?>`, "gi"), "");
  }

  return out.replace(/<\/?([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g, (_m, name: string, rest: string) => {
    const tag = name.toLowerCase();
    if (!ALLOWED_TAGS.has(tag)) return "";
    if (_m.startsWith("</")) return `</${tag}>`;
    if (VOID_TAGS.has(tag)) return `<${tag}${attributesFor(tag, rest)} />`;
    return `<${tag}${attributesFor(tag, rest)}>`;
  });
}
