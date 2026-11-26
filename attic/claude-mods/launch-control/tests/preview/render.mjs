#!/usr/bin/env node
// A picture of the pane, for looking at while designing it. It reads the trees the dump test printed (trees.out.txt) and
// draws them as HTML in the way the Desktop app draws a tree: flex boxes sized in character cells, text in the app's type
// sizes, native-looking buttons. It is an approximation to judge layout, colour and weight by; the real pane is the truth.
//
//   claude-mods/launch-control/tests/preview/dump-and-render.ps1   (runs the tests, then this)
//   node claude-mods/launch-control/tests/preview/render.mjs [trees.out.txt] [preview.html]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const input = path.resolve(process.argv[2] || path.join(here, "trees.out.txt"));
const output = path.resolve(process.argv[3] || path.join(here, "preview.html"));

const CW = 8.2; // one column, px
const LH = 20; // one row, px
// On the desktop a step is a few pixels, not whole cells (the terminal's steps are 1/0, 1/0, 2/1, 3/1 and 4/2 cells).
const STEP_PX = { xs: 3, sm: 6, md: 10, lg: 14, xl: 22 };

const THEME = {
  light: { text: "#1f2328", inactive: "#8c959f", subtle: "#6e7781", success: "#1a7f37", error: "#cf222e", warning: "#9a6700", claude: "#c15f3c", suggestion: "#5252d4", permission: "#8250df", inverseText: "#ffffff", bg: "#ffffff", panel: "#f6f8fa", line: "#d0d7de", accent: "#0969da" },
  dark: { text: "#e6edf3", inactive: "#7d8590", subtle: "#8b949e", success: "#3fb950", error: "#f85149", warning: "#d29922", claude: "#e08a68", suggestion: "#9a9af7", permission: "#b392f0", inverseText: "#0d1117", bg: "#0d1117", panel: "#161b22", line: "#30363d", accent: "#4493f8" },
};

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const colorVar = (c) => (c && THEME.light[c] ? `var(--${c})` : c || "");

function space(v, axis) {
  if (v === undefined || v === null) return null;
  if (typeof v === "number") return axis === "x" ? v * CW : v * LH;
  return STEP_PX[v] ?? 0;
}

function boxStyle(p) {
  const css = ["display:flex", `flex-direction:${p.flexDirection || "row"}`, "box-sizing:border-box", "min-width:0"];
  if (p.flexWrap) css.push(`flex-wrap:${p.flexWrap}`);
  if (p.alignItems) css.push(`align-items:${p.alignItems === "flex-start" ? "flex-start" : p.alignItems === "flex-end" ? "flex-end" : p.alignItems}`);
  if (p.justifyContent) css.push(`justify-content:${p.justifyContent}`);
  const gx = space(p.columnGap ?? p.gap, "x");
  const gy = space(p.rowGap ?? p.gap, "y");
  if (gx !== null || gy !== null) css.push(`gap:${gy ?? 0}px ${gx ?? 0}px`);
  for (const [name, prop] of [["padding", "padding"], ["margin", "margin"]]) {
    const all = p[name];
    const px = p[`${name}X`] ?? all;
    const py = p[`${name}Y`] ?? all;
    const sides = { top: p[`${name}Top`] ?? py, bottom: p[`${name}Bottom`] ?? py, left: p[`${name}Left`] ?? px, right: p[`${name}Right`] ?? px };
    for (const [side, v] of Object.entries(sides)) {
      const n = space(v, side === "left" || side === "right" ? "x" : "y");
      if (n !== null) css.push(`${prop}-${side}:${n}px`);
    }
  }
  if (p.width !== undefined) css.push(`width:${typeof p.width === "number" ? p.width * CW + "px" : p.width}`);
  if (p.flexGrow) css.push(`flex-grow:${p.flexGrow}`);
  if (p.borderStyle) css.push(`border:1px solid ${colorVar(p.borderColor) || "var(--line)"}`, `border-radius:${p.borderStyle === "round" ? 8 : 2}px`);
  if (p.backgroundColor) css.push(`background:${colorVar(p.backgroundColor)}`);
  return css.join(";");
}

const SIZE = { caption: "10.5px", footnote: "12px", body: "13.5px", heading: "16px", title: "20px" };
function textStyle(p, inherit) {
  const css = [];
  if (p.color) css.push(`color:${colorVar(p.color)}`);
  if (p.backgroundColor) css.push(`background:${colorVar(p.backgroundColor)}`, "border-radius:3px", "padding:0 1px");
  if (p.dimColor) css.push("opacity:.62");
  if (p.size) css.push(`font-size:${SIZE[p.size]}`);
  const w = p.weight || (p.bold ? "semibold" : null);
  if (w) css.push(`font-weight:${{ regular: 400, medium: 500, semibold: 650, bold: 700 }[w]}`);
  if (p.mono) css.push("font-family:var(--mono)");
  if (p.tabular) css.push("font-variant-numeric:tabular-nums");
  if (p.italic) css.push("font-style:italic");
  if (p.underline) css.push("text-decoration:underline");
  if (p.strikethrough) css.push("text-decoration:line-through");
  return css.join(";");
}

function md(text) {
  const lines = String(text).split("\n");
  const out = [];
  let list = false;
  const inline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\*(.+?)\*/g, "<i>$1</i>").replace(/`(.+?)`/g, "<code>$1</code>");
  for (const l of lines) {
    if (/^- /.test(l)) { if (!list) { out.push("<ul>"); list = true; } out.push(`<li>${inline(l.slice(2))}</li>`); continue; }
    if (list) { out.push("</ul>"); list = false; }
    if (/^### /.test(l)) out.push(`<h4>${inline(l.slice(4))}</h4>`);
    else if (/^## /.test(l)) out.push(`<h3>${inline(l.slice(3))}</h3>`);
    else if (/^# /.test(l)) out.push(`<h2>${inline(l.slice(2))}</h2>`);
    else if (/^> /.test(l)) out.push(`<blockquote>${inline(l.slice(2))}</blockquote>`);
    else if (l.trim()) out.push(`<p>${inline(l)}</p>`);
  }
  if (list) out.push("</ul>");
  return out.join("");
}

function render(node) {
  if (node === null || node === undefined || node === false) return "";
  if (typeof node === "string" || typeof node === "number") return esc(node);
  if (Array.isArray(node)) return node.map(render).join("");
  const p = node.props || {};
  const kids = () => (node.children || []).map(render).join("");
  switch (node.type) {
    case "Box":
      return `<div style="${boxStyle(p)}">${kids()}</div>`;
    case "Text":
      return `<span style="${textStyle(p)}">${kids()}</span>`;
    case "Button": {
      const label = (node.children && node.children.length ? kids() : esc(p.label || ""));
      const cls = ["btn", p.plain ? "plain" : "", p.variant === "primary" ? "primary" : "", p.dimColor ? "dim" : ""].join(" ");
      return `<button class="${cls}" title="${esc(p.key || "")}">${label}${p.hotkey ? `<kbd>${esc(p.hotkey)}</kbd>` : ""}</button>`;
    }
    case "Input":
      return `<label class="field"><span>${esc(p.label || "")}</span><input value="${esc(p.value || "")}" placeholder="${esc(p.placeholder || "")}"><em>${esc(p.submitLabel || "")}</em></label>`;
    case "Select": {
      const opts = (p.options || []).map((o) => `<option ${o.value === p.value ? "selected" : ""}>${esc(o.label)}</option>`).join("");
      return `<label class="field"><span>${esc(p.label || "")}</span><select>${opts}</select></label>`;
    }
    case "Svg": {
      const src = "data:image/svg+xml;utf8," + encodeURIComponent(p.source || "");
      return `<img alt="${esc(p.alt || "")}" src="${src}" width="${p.width || ""}" height="${p.height || ""}">`;
    }
    case "Markdown":
      return `<div class="md">${md(p.text || "")}</div>`;
    case "Link":
      return `<a href="${esc(p.href || "#")}">${esc(p.label || p.href || "")}</a>`;
    case "Code":
      return `<pre>${esc(p.source || "")}</pre>`;
    default:
      return `<span style="color:red">[${esc(node.type)}]</span>`;
  }
}

const raw = fs.readFileSync(input, "utf8");
const trees = [];
for (const line of raw.split(/\r?\n/)) {
  const m = line.match(/@@TREE (\S+) (\{.*\})\s*$/);
  if (m) trees.push({ label: m[1], tree: JSON.parse(m[2]) });
}
if (!trees.length) throw new Error(`no @@TREE lines in ${input}`);

const css = (name) => Object.entries(THEME[name]).map(([k, v]) => `--${k}:${v}`).join(";");
const frames = (themeName) =>
  trees
    .map(({ label, tree }) => {
      const [width, view] = label.split(":");
      const cols = width === "wide" ? 106 : width === "mid" || width === "real91" ? 91 : width === "real106" ? 106 : width === "narrow" ? 52 : 100;
      return `<section class="frame" data-label="${esc(label)}" style="width:${Math.round(cols * CW + 28)}px"><header>${esc(label)} <small>${cols} columns</small></header><div class="body">${render(tree)}</div></section>`;
    })
    .join("\n");

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Launch Control, as drawn</title>
<style>
:root{--mono:ui-monospace,SFMono-Regular,Consolas,monospace;--sans:ui-sans-serif,system-ui,"Segoe UI",sans-serif}
body{margin:0;font:13.5px/${LH}px var(--sans);}
.theme{padding:18px;display:flex;flex-wrap:wrap;gap:22px;align-items:flex-start;background:var(--bg);color:var(--text)}
.light{${css("light")}} .dark{${css("dark")}}
.frame{background:var(--panel);border:1px solid var(--line);border-radius:10px;overflow:hidden}
.frame>header{padding:4px 12px;font:600 11px var(--mono);border-bottom:1px solid var(--line);color:var(--subtle);text-transform:none}
.frame>header small{font-weight:400;opacity:.7}
.body{padding:12px 14px}
.btn{font:inherit;color:var(--text);background:var(--bg);border:1px solid var(--line);border-radius:6px;padding:1px 9px;cursor:pointer}
.btn.plain{border:0;background:none;padding:0 2px;text-align:left}
.btn.primary{background:var(--accent);color:#fff;border-color:var(--accent)}
.btn.dim{opacity:.6}
.btn kbd{font:10px var(--mono);margin-left:6px;opacity:.6}
.field{display:flex;gap:8px;align-items:center}
.field span{color:var(--subtle);font-size:12px}
.field input,.field select{font:inherit;background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:5px;padding:1px 6px;min-width:120px;flex:1}
.field em{font-size:11px;color:var(--subtle);font-style:normal}
.md h2,.md h3,.md h4{margin:6px 0 2px;font-size:14px}.md p{margin:4px 0}.md blockquote{margin:4px 0;padding-left:10px;border-left:3px solid var(--line);font-style:italic;color:var(--subtle)}.md ul{margin:2px 0;padding-left:18px}
a{color:var(--accent)} img{display:block;max-width:100%}
.title{padding:10px 18px;font:600 14px var(--sans)}
</style></head><body>
<div class="light"><div class="title">Light theme</div><div class="theme">${frames("light")}</div></div>
<div class="dark"><div class="title" style="background:var(--bg);color:var(--text)">Dark theme</div><div class="theme">${frames("dark")}</div></div>
<script>
// #wide:queue shows one frame; ?theme=dark shows only the dark set; no hash shows everything
const label = decodeURIComponent(location.hash.slice(1));
const theme = new URLSearchParams(location.search).get('theme');
if (theme) document.querySelector('.' + (theme === 'dark' ? 'light' : 'dark')).style.display = 'none';
if (label) document.querySelectorAll('.frame').forEach(f => { if (f.dataset.label !== label) f.style.display = 'none' });
</script></body></html>`;
fs.writeFileSync(output, html);
console.log(`drew ${trees.length} trees into ${output}`);
