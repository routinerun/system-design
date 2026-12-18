/* A design drawn from data: boxes on a grid of 5 columns and 3 rows, arrows between them.
   nodes = [[id, block, column, row]], edges = [[from, to]].
   opts.label(id, block)  the words in a box
   opts.path              [ids] in the order a request visits them: they get numbers, their arrows are drawn bold
   opts.holes             {id: true} boxes shown as a gap with "?", {id: "text"} a gap already answered
   opts.grey              {id: true} boxes of the frame the reader knows: drawn grey
   opts.now               the id of the gap asked now */
const GRID = { w: 150, h: 84, box: [124, 46], pad: 14 };
let drawn = 0;                                                   // arrowheads get ids of their own: an id in a hidden view would hide them
function diagram(nodes, edges, opts = {}) {
  const c0 = Math.min(...nodes.map((n) => n[2])), r0 = Math.min(...nodes.map((n) => n[3]));   // empty rows and columns are left out
  const at = Object.fromEntries(nodes.map(([id, block, c, r]) => [id, { id, block, x: GRID.pad + (c - c0) * GRID.w + GRID.box[0] / 2, y: GRID.pad + (r - r0) * GRID.h + GRID.box[1] / 2 }]));
  const cols = Math.max(...nodes.map((n) => n[2])) - c0 + 1, rows = Math.max(...nodes.map((n) => n[3])) - r0 + 1;
  const W = GRID.pad * 2 + (cols - 1) * GRID.w + GRID.box[0], H = GRID.pad * 2 + (rows - 1) * GRID.h + GRID.box[1];
  const path = opts.path ?? [], step = (id) => path.indexOf(id), tag = "d" + ++drawn;
  // The arrows a path goes along: from each visited node to the latest one before it that it is joined to.
  const bold = new Set(path.slice(1).map((b, i) => { const a = [...path.slice(0, i + 1)].reverse().find((x) => edges.some(([p, q]) => (p === x && q === b) || (p === b && q === x))); return a && `${a}>${b}`; }).filter(Boolean));
  const both = (a, b) => edges.some(([p, q]) => p === b && q === a);
  const seen = new Set();
  const lines = edges.map(([a, b]) => {
    if (seen.has(`${b}>${a}`)) return "";
    seen.add(`${a}>${b}`);
    const A = at[a], B = at[b], [x1, y1] = rim(A, B), [x2, y2] = rim(B, A), on = bold.has(`${a}>${b}`) || bold.has(`${b}>${a}`);
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="edge${on ? " on" : ""}" marker-end="url(#${tag}${on ? "on" : ""})"${both(a, b) ? ` marker-start="url(#${tag}${on ? "on" : ""}s)"` : ""}/>`;
  }).join("");
  const boxes = Object.values(at).map((n) => {
    const hole = opts.holes?.[n.id], gap = hole === true, x = n.x - GRID.box[0] / 2, y = n.y - GRID.box[1] / 2, k = step(n.id);
    const words = gap ? "?" : typeof hole === "string" ? hole : opts.label?.(n.id, n.block) ?? n.block;
    const cls = ["node", gap ? "hole" : "", typeof hole === "string" ? "filled" : "", opts.grey?.[n.id] ? "grey" : "", opts.now === n.id ? "now" : "", k >= 0 ? "on" : ""].filter(Boolean).join(" ");
    return `<g class="${cls}"><rect x="${x}" y="${y}" width="${GRID.box[0]}" height="${GRID.box[1]}" rx="10"/>${wrap(words, n.x, n.y)}${k >= 0 && !gap ? `<circle cx="${x + 2}" cy="${y + 2}" r="10" class="badge"/><text x="${x + 2}" y="${y + 6}" class="badge">${k + 1}</text>` : ""}</g>`;
  }).join("");
  const defs = ["", "on"].map((v) => `<marker id="${tag}${v}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" class="tip${v ? " on" : ""}"/></marker><marker id="${tag}${v}s" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" class="tip${v ? " on" : ""}"/></marker>`).join("");
  return `<div class="dscroll"><svg class="diagram" viewBox="0 0 ${W} ${H}" style="min-width:${Math.round(W * 0.72)}px" role="img" aria-label="${esc(nodes.map(([id, block]) => opts.holes?.[id] === true ? "?" : opts.label?.(id, block) ?? block).join(", "))}"><defs>${defs}</defs>${lines}${boxes}</svg></div>`;   // on a phone a wide diagram scrolls rather than shrinks past reading
}
// Where the line from the middle of box A towards B leaves A's border.
function rim(A, B) {
  const dx = B.x - A.x, dy = B.y - A.y, [w, h] = [GRID.box[0] / 2 + 4, GRID.box[1] / 2 + 4];
  const t = Math.min(dx ? w / Math.abs(dx) : Infinity, dy ? h / Math.abs(dy) : Infinity);
  return [A.x + dx * t, A.y + dy * t];
}
// Words in a box: two lines at most, split at a space near the middle.
function wrap(words, x, y) {
  const s = String(words);
  if (s.length <= 15) return `<text x="${x}" y="${y + 5}">${esc(s)}</text>`;
  const mid = s.length / 2, cut = [...s.matchAll(/ /g)].map((m) => m.index).sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid))[0];
  if (cut === undefined) return `<text x="${x}" y="${y + 5}" class="tight">${esc(s)}</text>`;
  return `<text x="${x}" y="${y - 3}" class="tight">${esc(s.slice(0, cut))}</text><text x="${x}" y="${y + 13}" class="tight">${esc(s.slice(cut + 1))}</text>`;
}
