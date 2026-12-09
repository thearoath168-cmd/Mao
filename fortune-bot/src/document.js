// Build a self-contained HTML reading that phones can open in any browser.
// HTML (not PDF) because browsers shape Khmer script correctly; the page has a
// "Save as PDF" button that opens the browser's print dialog.

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Inline Markdown: **bold**, *italic*, `code`, [text](https://link). Input must already be escaped. */
function inline(s) {
  return s
    .replace(/`([^`\n]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*\n][^\n]*?)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[\s(])\*([^*\n]+?)\*(?=[\s).,!?:;]|$)/g, "$1<em>$2</em>")
    .replace(/\[([^\]\n]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2">$1</a>');
}

/** Light Markdown → HTML blocks: headings, bullet/numbered lists, paragraphs. */
export function markdownToHtml(md) {
  const lines = String(md).replace(/\r\n?/g, "\n").split("\n");
  const out = [];
  let list = null; // "ul" | "ol"
  let para = [];
  const flushPara = () => {
    if (para.length) out.push(`<p>${para.map((l) => inline(esc(l))).join("<br>")}</p>`);
    para = [];
  };
  const closeList = () => {
    if (list) out.push(`</${list}>`);
    list = null;
  };
  for (const raw of lines) {
    const line = raw.trim();
    let m;
    if (!line) {
      flushPara();
      closeList();
    } else if ((m = line.match(/^(#{1,6})\s+(.*)$/))) {
      flushPara();
      closeList();
      const level = Math.min(m[1].length + 1, 4); // # → h2 (h1 is the title)
      out.push(`<h${level}>${inline(esc(m[2]))}</h${level}>`);
    } else if ((m = line.match(/^(?:[-*•]|\d+[.)])\s+(.*)$/))) {
      flushPara();
      const kind = /^\d/.test(line) ? "ol" : "ul";
      if (list !== kind) {
        closeList();
        out.push(`<${kind}>`);
        list = kind;
      }
      out.push(`<li>${inline(esc(m[1]))}</li>`);
    } else {
      closeList();
      para.push(line);
    }
  }
  flushPara();
  closeList();
  return out.join("\n");
}

/** Safe file name ending in .html (keeps Khmer letters, drops path characters). */
export function safeFileName(name, fallback = "reading") {
  let base = String(name || fallback)
    .replace(/\.(html?|pdf|txt|docx?)$/i, "")
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ")
    .replace(/\s+/g, "_")
    .replace(/^[._]+|[._]+$/g, "")
    .slice(0, 60);
  if (!base) base = fallback;
  return `${base}.html`;
}

/**
 * Full HTML page for a reading.
 * @param {{title: string, content: string, subtitle?: string, date?: string}} doc
 */
export function buildReadingHtml({ title, content, subtitle, date }) {
  const t = esc(title || "ហោរាខ្មែរ AI");
  return `<!doctype html>
<html lang="km">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${t}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Khmer:wght@400;700&family=Noto+Serif+Khmer:wght@700&display=swap" rel="stylesheet">
<style>
  :root { --ink:#2b2118; --muted:#7a6a58; --gold:#b07a1e; --paper:#fffaf1; --line:#ead9bd; }
  * { box-sizing: border-box; }
  body { margin:0; background:var(--paper); color:var(--ink);
    font-family:"Noto Sans Khmer","Khmer OS","Khmer OS System","Leelawadee UI",system-ui,sans-serif;
    font-size:17px; line-height:1.85; }
  main { max-width:760px; margin:0 auto; padding:28px 18px 48px; }
  header { border-bottom:2px solid var(--line); margin-bottom:20px; padding-bottom:14px; text-align:center; }
  .brand { color:var(--gold); font-weight:700; letter-spacing:.04em; font-size:14px; }
  h1 { font-family:"Noto Serif Khmer","Noto Sans Khmer",serif; font-size:26px; line-height:1.5; margin:6px 0; }
  .sub { color:var(--muted); font-size:15px; }
  h2 { font-size:20px; color:var(--gold); margin:26px 0 6px; border-left:4px solid var(--gold); padding-left:10px; }
  h3, h4 { font-size:18px; margin:20px 0 4px; }
  p { margin:8px 0 12px; }
  ul, ol { margin:6px 0 14px; padding-left:24px; }
  li { margin:4px 0; }
  strong { color:#5a3a10; }
  code { background:#f3e7d1; padding:1px 5px; border-radius:4px; font-size:.92em; }
  a { color:var(--gold); }
  .actions { text-align:center; margin:18px 0 0; }
  button { font:inherit; font-size:15px; background:var(--gold); color:#fff; border:0; border-radius:999px; padding:9px 20px; cursor:pointer; }
  footer { margin-top:32px; border-top:1px solid var(--line); padding-top:12px; color:var(--muted); font-size:13px; text-align:center; }
  @media print {
    body { background:#fff; font-size:13pt; }
    main { padding:0; max-width:none; }
    .actions { display:none; }
    h2 { break-after:avoid; }
  }
</style>
</head>
<body>
<main>
<header>
  <div class="brand">🔮 ហោរាខ្មែរ AI · Khmer Fortune Teller AI</div>
  <h1>${t}</h1>
  ${subtitle || date ? `<div class="sub">${[subtitle, date].filter(Boolean).map(esc).join(" · ")}</div>` : ""}
  <div class="actions"><button onclick="window.print()">🖨 រក្សាទុកជា PDF · Save as PDF</button></div>
</header>
<article>
${markdownToHtml(content)}
</article>
<footer>សម្រាប់ការយល់ដឹង និងកម្សាន្ត · For reflection and entertainment, not certain prediction.</footer>
</main>
</body>
</html>
`;
}
