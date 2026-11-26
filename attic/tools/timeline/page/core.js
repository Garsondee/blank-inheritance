// The Core (D116): one short document of the story's critical decisions, read whole and edited whole. Every line glows by
// how new it is (brightest today, gone after three weeks): amber for Ingram's lines, teal for Claude's, so a glance says
// what has changed since she last read it. The live page served from this PC can edit it; the claude.ai copy only reads.
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

/** Inline Markdown the Core uses: **bold**, *emphasis* and `code`, nothing else. */
export function inline(text) {
  return esc(text)
    .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
    .replace(/(^|[^*])\*([^*]+)\*/g, "$1<em>$2</em>")
    .replace(/`([^`]+)`/g, "<code>$1</code>");
}

const ago = (at) => {
  const days = Math.floor((Date.now() - new Date(at)) / 86400000);
  return days <= 0 ? "today" : days === 1 ? "yesterday" : `${days} days ago`;
};

/** Draw the Core into `root`. ctx: { snap, editing } (editing is null on the read-only copy). */
export function renderCore(root, { snap, editing, redraw = null }) {
  const core = snap.core;
  root.classList.add("coreview");
  if (!core) { root.append(el("p", "muted", "There is no Core yet (canon/core.md).")); return; }
  const head = el("div", "core-head");
  const fresh = core.blocks.filter((b) => b.glow > 0);
  head.innerHTML = `<h2>The Core</h2><p>The story's critical decisions, short enough to read whole. Claude reads it before every decision about the plot. `
    + `<span class="core-key"><span class="ck ingram">your change</span><span class="ck claude">Claude's change</span> glow brightest on the day they are made and fade over ${core.glowDays} days.</span></p>`
    + `<p class="muted">${core.words} words · ${fresh.length} of ${core.blocks.length} lines changed in the last ${core.glowDays} days</p>`;
  root.append(head);
  const doc = el("article", "core-doc");
  root.append(doc);

  const draw = () => {
    doc.innerHTML = "";
    let list = null;
    for (const b of core.blocks) {
      if (b.kind !== "bullet") list = null;
      if (b.kind === "h1") continue; // the title is the view's own heading
      let node;
      if (b.kind === "bullet") {
        if (!list) { list = el("ul"); doc.append(list); }
        node = el("li");
        list.append(node);
      } else {
        node = el(b.kind === "h2" ? "h3" : b.kind === "h3" ? "h4" : "p");
        doc.append(node);
      }
      node.innerHTML = inline(b.text);
      node.classList.add("cb", b.by === "ingram" ? "by-ingram" : "by-claude");
      node.style.setProperty("--g", String(b.glow));
      if (b.glow > 0) node.classList.add("glows");
      node.title = b.base ? `The first version (${String(b.at).slice(0, 10)})` : `${b.by === "ingram" ? "Ingram" : "Claude"} · ${ago(b.at)} (${String(b.at).slice(0, 10)})`;
    }
  };
  draw();

  if (!editing) return;
  const bar = el("div", "core-bar");
  const edit = el("button", "btn primary", "Edit the Core");
  bar.append(edit);
  head.append(bar);
  edit.addEventListener("click", () => {
    const box = editing.watch(el("div", "core-edit"));
    const area = el("textarea", "ed-text");
    area.value = core.text.replace(/\n+$/, "");
    area.rows = Math.min(48, Math.max(16, core.text.split("\n").length + 2));
    const row = el("div", "ed-row");
    const save = el("button", "btn primary", "Save");
    const cancel = el("button", "btn", "Cancel");
    row.append(save, cancel, el("span", "muted", "Markdown: ## for a section, - for a point, **bold**. Your changed lines glow amber."));
    const msg = el("div", "ed-msg");
    msg.hidden = true;
    box.append(row, area, msg);
    doc.replaceWith(box);
    edit.disabled = true;
    area.focus();
    const close = () => { editing.forget(); box.replaceWith(doc); edit.disabled = false; };
    cancel.addEventListener("click", close);
    save.addEventListener("click", async () => {
      save.disabled = true;
      const out = await editing.run(box, [{ op: "core", id: "core", before: core.text, value: area.value }], "edited the Core");
      save.disabled = false;
      // Saved: let go of the text box, so the page can draw the new Core (it never redraws under a box being typed in).
      if (out.ok) { area.blur(); editing.forget(); redraw?.(); }
    });
  });
}
