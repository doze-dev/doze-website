// A small markdown renderer for the text the site pulls from the repositories (compatibility notes, module
// descriptions): paragraphs, bullet lists, **bold**, *italic*, `code` and [links](url). Anything richer belongs in the
// docs, not on a generated marketing page.
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function inline(s: string): string {
  return esc(s)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, "$1");
}

// A parenthesised run of more than eight `code` names (the operations a sentence is about) folds into a disclosure
// with its count, so a page of notes is not a wall of operation names; the names stay on the page.
function folds(html: string): string {
  return html.replace(/\(((?:<code>[^<]+<\/code>, ){8,}<code>[^<]+<\/code>)\)/g, (_, list: string) => {
    const n = (list.match(/<code>/g) ?? []).length;
    return `<details class="ops"><summary>The ${n} operations</summary><p>${list}</p></details>`;
  });
}

export function md(src: string): string {
  return folds(render(src));
}

function render(src: string): string {
  const out: string[] = [];
  let list: string[] = [];
  let para: string[] = [];
  const flush = () => {
    if (para.length) out.push(`<p>${inline(para.join(" "))}</p>`);
    if (list.length) out.push(`<ul>${list.map((i) => `<li>${inline(i)}</li>`).join("")}</ul>`);
    para = [];
    list = [];
  };
  for (const raw of src.split("\n")) {
    const line = raw.trimEnd();
    if (!line.trim()) {
      flush();
    } else if (/^\s*[-*] /.test(line) && !raw.startsWith("  ")) {
      if (para.length) flush();
      list.push(line.replace(/^\s*[-*] /, ""));
    } else if (list.length && /^\s{2,}/.test(raw)) {
      list[list.length - 1] += ` ${line.trim()}`;
    } else if (/^#{1,6} /.test(line)) {
      flush();
      out.push(`<h3>${inline(line.replace(/^#+ /, ""))}</h3>`);
    } else {
      if (list.length) flush();
      para.push(line.trim());
    }
  }
  flush();
  return out.join("\n");
}
