// Syntax highlighting for every code block on the site, applied to the built HTML (src/middleware.ts): doze.hcl, shell
// commands and their output. Only bare text is coloured; anything a page already wrapped in a span is left as written.
// A block is read line by line, so a file followed by `$ doze trust` is coloured as both.
const BLOCKS = /<pre class="(term(?: session)?)"([^>]*)>([\s\S]*?)<\/pre>/g;
const COMMANDS = /^(doze|dzc|git|brew|curl|cd|aws|kcat|cargo|bun|bunx|export|eval|sh|make|docker|psql|valkey-cli|kafka-[a-z-]+\.sh|\.\/[\w./-]+)(?=\s|$)/;
const HCL_BLOCK = /^(\s*)(module|container|volume|mount|app|service|task|variable|defaults|stack|role|schema|extension|grant|topic|bucket|queue|table|function|rule|key|secret|parameter|state_machine|namespace|user|database|collection|index|subscribe)\b/;

const unesc = (s: string) => s.replace(/&#(\d+);/g, (_m, n) => String.fromCodePoint(Number(n))).replace(/&#x([0-9a-f]+);/gi, (_m, n) => String.fromCodePoint(Number.parseInt(n, 16))).replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const span = (cls: string, text: string) => (text ? `<span class="hl-${cls}">${esc(text)}</span>` : "");

// Splits `line` by `re` (one alternation of named groups) and wraps each match by its group's name.
function paint(line: string, re: RegExp): string {
  let out = "";
  let at = 0;
  for (const m of line.matchAll(re)) {
    out += esc(line.slice(at, m.index));
    const cls = Object.entries(m.groups ?? {}).find(([, v]) => v !== undefined)?.[0] ?? "";
    out += span(cls, m[0]);
    at = (m.index ?? 0) + m[0].length;
  }
  return out + esc(line.slice(at));
}

const HCL = /(?<c>(?:#|\/\/).*$)|(?<s>"(?:[^"\\]|\\.)*")|(?<r>\b(?:module|container|var|task|app|service)\.[\w-]+(?:\.[\w-]+)*)|(?<n>\b(?:true|false|null|\d+(?:\.\d+)?)\b)|(?<f>\b[a-z_]+(?=\())/g;
function hcl(line: string): string {
  const head = line.match(HCL_BLOCK);
  if (head && !/^\s*[\w-]+\s*=/.test(line.replace(/^\s*stack\s*=/, "x"))) {
    return esc(head[1]) + span("k", head[2]) + paint(line.slice(head[0].length), HCL);
  }
  const attr = line.match(/^(\s*)("?[\w.-]+"?)(\s*=)/);
  if (attr && !attr[2].startsWith('"')) return esc(attr[1]) + span("a", attr[2]) + esc(attr[3]) + paint(line.slice(attr[0].length), HCL);
  return paint(line, HCL);
}

const SHELL = /(?<c>(?<=^|\s)#.*$)|(?<s>"(?:[^"\\]|\\.)*"|'[^']*')|(?<f>(?<=\s)--?[A-Za-z][\w-]*)|(?<r>\$\([^)]*\)|\$\{?\w+\}?)|(?<n>\bhttps?:\/\/[^\s'"]+)/g;
function shell(line: string): string {
  const m = line.match(/^(\s*)(\$ )?/);
  const lead = (m?.[1] ?? "") + (m?.[2] ?? "");
  const rest = line.slice(lead.length);
  const cmd = rest.match(/^\S+/)?.[0] ?? "";
  return esc(m?.[1] ?? "") + span("p", m?.[2] ?? "") + span("k", cmd) + paint(rest.slice(cmd.length), SHELL);
}

function output(line: string): string | null {
  if (/^\s*✓/.test(line)) return span("ok", line);
  if (/^\s*(→|›|·)/.test(line)) return span("c", line);
  if (/^\s*(error|✗|!)/.test(line)) return span("bad", line);
  return null;
}

function text(src: string, state: { hcl: boolean }): string {
  return src
    .split("\n")
    .map((line) => {
      if (!line.trim()) return line;
      const raw = unesc(line);
      const t = raw.trimStart();
      if (/^(#|\/\/)/.test(t)) return span("c", raw);
      if (t.startsWith("$ ") || COMMANDS.test(t)) return shell(raw);
      const o = output(raw);
      if (o) return o;
      if (state.hcl) return hcl(raw);
      return esc(raw);
    })
    .join("\n");
}

// Markdown's fenced blocks (the documentation): ```sh and ```hcl are coloured as above, anything else is left plain.
const FENCES = /<pre><code(?: class="language-([\w-]+)")?>([\s\S]*?)<\/code><\/pre>/g;

export function highlight(page: string): string {
  const html = page.replace(FENCES, (_all, lang: string | undefined, body: string) => `<pre class="term${/^(sh|hcl)$/.test(lang ?? "") ? "" : " plain"}">${body.trimEnd()}</pre>`);
  return html.replace(BLOCKS, (_all, cls: string, attrs: string, body: string) => {
    const plain = unesc(body.replace(/<[^>]+>/g, ""));
    // doze.hcl (or a module's block) somewhere in it: a block header with a brace, or `name = value` lines.
    const state = { hcl: /^\s*(module|container|app|service|task|defaults|variable)\b.*\{\s*$/m.test(plain) || /^\s*stack\s*=/m.test(plain) || (plain.match(/^\s*[\w.-]+\s*=\s*\S/gm) ?? []).length >= 2 };
    // Spans a page wrote by hand keep their own colour, except a "cmd" span (a typed command line): that is coloured
    // as a command like any other.
    const open: boolean[] = [];
    const out = body
      .split(/(<[^>]+>)/)
      .map((part) => {
        if (part.startsWith("<")) {
          if (/^<span\b/.test(part)) open.push(!/class="[^"]*\bcmd\b/.test(part));
          else if (part === "</span>") open.pop();
          return part;
        }
        return open.some(Boolean) ? part : text(part, state);
      })
      .join("");
    return `<pre class="${cls}"${attrs}>${out}</pre>`;
  });
}
