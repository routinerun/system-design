/* System Design: twelve problems, ten steps each. The engine (what is known, the check, the copy, sync) is core/; here is what is special:
   the steps of a problem, its diagram, its questions, and the pages of blocks, terms, numbers and patterns. */
const STEPS = D.steps.order;
const OWN = STEPS.filter((s) => D.steps[s].own);
const PROB = D.problems;
const W = () => X.problems;                                      // the words of the problems in the language of the page
const bname = (b) => X.blocks?.[b]?.name ?? b;
const pname = (p) => X.patterns?.[p]?.name ?? p;
const sname = (s) => txt(`step.${s}.name`);
const title = (pid) => W()[pid].title;
const num = (pid) => D.path.indexOf(pid) + 1;
const fmt = (value, unit) => `${new Intl.NumberFormat(U.lang, { maximumSignificantDigits: 3 }).format(value)} ${txt("units." + unit)}`;
const rule = (t) => t ? `<p class="rule"><b>${esc(txt("own.rule"))}</b> ${say(t)}</p>` : "";
const listOf = (items) => `<ul class="plain">${items.map((x) => `<li>${x}</li>`).join("")}</ul>`;

/* ---------- what there is to know ---------- */
const SHARED = {
  blocks: (pid) => PROB[pid].blocks.map((b) => "block-" + b),
  terms: (pid) => PROB[pid].terms.map((t) => "term-" + t),
  reqs: () => ["how-reqs"],
  scale: (pid) => ["how-scale", ...PROB[pid].numbers.map((n) => "num-" + n)],
  pattern: (pid) => ["how-pattern", "p-" + PROB[pid].main],
  api: () => ["how-api"],
  data: () => ["how-data"],
  design: (pid) => ["frame-" + PROB[pid].main],
  deep: (pid) => Object.keys(PROB[pid].deep.knobs).map((k) => "knob-" + k),
  talk: () => [],
};
// An address: block-<id>, term-<id>, num-<id>, how-<step>, p-<pattern>, frame-<pattern>, knob-<knob>, <problem>-<step>,
// or <problem>-<step>-<part>: the deep dive has a part per knob, the interview a part per question and per swap (s-<swap>).
const TALK = ["pattern", "scale-up", "trade-off", "failure"];
const partsOf = (pid, step) => step === "deep" ? Object.keys(PROB[pid].deep.knobs) : step === "talk" ? [...TALK, ...Object.keys(PROB[pid].swaps).map((x) => "s-" + x)] : [""];
const KINDS = ["block", "term", "num", "how", "p", "frame", "knob"];
function spot(id) {
  const own = id.match(new RegExp(`^(.+?)-(${OWN.join("|")})(?:-(.+))?$`));
  if (own && PROB[own[1]]) return { kind: "own", pid: own[1], step: own[2], part: own[3] ?? "" };
  const cut = id.indexOf("-"), kind = id.slice(0, cut), name = id.slice(cut + 1);
  return KINDS.includes(kind) ? { kind, name } : null;
}
const Sec = {
  path: D.path,
  steps: () => STEPS,
  items: (pid, step) => [...SHARED[step](pid), ...(D.steps[step].own ? partsOf(pid, step).map((x) => x ? `${pid}-${step}-${x}` : `${pid}-${step}`) : [])],
  group: (id) => { const s = spot(id); return s?.kind === "own" ? s.pid : s?.kind ?? id; },
  face, question, home,
  run: (pid) => ({ problem: pid, title: title(pid) }),                  // one run of the routine in Routine Run
  name: (g) => (PROB[g] ? title(g) : ""),
  summary: () => [`## ${txt("learn.met", { n: D.path.filter(passed).length, all: D.path.length })}`, D.path.filter((pid) => doneIn(pid).length).map((pid) => `- ${title(pid)}: ${passed(pid) ? txt("learn.passed") : txt("learn.steps", { n: doneIn(pid).length, all: STEPS.length })}`).join("\n")],
  redraw: () => route(),
};
redraw = () => route();
// The deep dive and the interview were one part each; now they are a part per knob, question and swap. A mark moves to all of them.
{ const k = { ...knownNow() }; let moved = false;
  for (const pid of D.path) for (const step of ["deep", "talk"]) if (k[`${pid}-${step}`]) { for (const x of partsOf(pid, step)) k[`${pid}-${step}-${x}`] ??= k[`${pid}-${step}`]; delete k[`${pid}-${step}`]; moved = true; }
  if (moved) keepKnown(k, false); }

/* ---------- the parts of a step: shared ones and the problem's own ---------- */
const kindOf = (b) => D.blocks[b]?.kind;
function blockBody(b) {
  const w = X.blocks?.[b] ?? {};
  const pic = D.pictures.includes(b) ? `<img class="pic" src="img/blocks/${b}.webp" alt="" loading="lazy" width="360" height="300">` : "";
  return `${pic}<p>${say(w.what)}</p><p><b>${esc(txt("blocks.when"))}</b> ${say(w.when)}</p><p><b>${esc(txt("blocks.cost"))}</b> ${say(w.cost)}</p>`;
}
const termBody = (t) => `<p>${say(X.terms?.[t]?.what)}</p><p class="soft">${say(X.terms?.[t]?.example)}</p>`;
const numberBody = (n) => `<p class="big">${esc(fmt(D.numbers[n].value, D.numbers[n].unit))}</p><p>${say(X.numbers?.[n]?.what)}</p>`;
const patternBody = (p) => `<p>${say(X.patterns?.[p]?.idea)}</p><p><b>${esc(txt("patterns.signs"))}</b> ${say(X.patterns?.[p]?.signs)}</p><p><b>${esc(txt("patterns.why"))}</b> ${say(X.patterns?.[p]?.why)}</p>`;
const frameDiagram = (p, opts = {}) => diagram(D.patterns[p].frame.nodes, D.patterns[p].frame.edges, { label: (_, b) => bname(b), ...opts });
const knobBody = (k, chosen) => `<p>${say(X.knobs?.[k]?.ask)}</p><dl class="values">${D.knobs[k].map((v) => `<div${v === chosen ? ' class="on"' : ""}><dt>${esc(X.knobs?.[k]?.[v]?.name ?? v)}</dt><dd>${say(X.knobs?.[k]?.[v]?.when)}</dd></div>`).join("")}</dl>`;
// The frame nodes of a problem: the same id and block as in its pattern's frame.
const frameOf = (pid) => { const f = Object.fromEntries(D.patterns[PROB[pid].main].frame.nodes.map(([id, b]) => [id, b])); return Object.fromEntries(PROB[pid].design.nodes.filter(([id, b]) => f[id] === b).map(([id]) => [id, true])); };
const labelIn = (pid) => (id, b) => W()[pid].design?.[id] ?? bname(b);

function ownBody(pid, step, open = {}, part = "") {
  const P = PROB[pid], w = W()[pid];
  if (step === "reqs") return `${rule(w.reqs.rule)}<h3>${esc(txt("own.reqs"))}</h3>${listOf(P.reqs.core.map((r) => "✓ " + say(w.reqs[r])))}<h3>${esc(txt("own.out"))}</h3>${listOf(P.reqs.out.map((r) => "✗ " + say(w.reqs[r])))}<p>${say(w.reqs.why)}</p>`;
  if (step === "scale") return `${rule(w.scale.rule)}<h3>${esc(txt("own.estimates"))}</h3>${listOf(P.estimates.map((e) => `${say(w.scale[e.id])} <b>≈ ${esc(fmt(e.answer, e.unit))}</b>`))}<p>${say(w.scale.why)}</p>`;
  if (step === "pattern") return rule(w.pattern.rule) + asked(`${pid}-pattern`, `<p class="chip">${esc(pname(P.main))}</p><p>${say(w.pattern.why)}</p>`);
  if (step === "api") return `${rule(w.api.rule)}<h3>${esc(txt("own.entities"))}</h3>${listOf(P.entities.map((e) => `<b>${esc(e.id)}</b> <code>${esc(e.fields.join(", "))}</code><br><span class="soft">${say(w.entities[e.id])}</span>`))}<h3>${esc(txt("own.calls"))}</h3>${listOf(P.api.map((c) => `<code>${esc(c.right)}</code><br><span class="soft">${say(w.api[c.req])}</span>`))}${w.api.rules ? `<p>${say(w.api.rules)}</p>` : ""}`;
  if (step === "data") return rule(w.data.rule) + asked(`${pid}-data`, `<p><b>${esc(txt("own.store"))}:</b> ${esc(bname(P.data.store))}. <b>${esc(txt("own.key"))}:</b> <code>${esc(P.data.key)}</code></p><p>${say(w.data.why)}</p>${w.data.key ? `<p>${say(w.data.key)}</p>` : ""}`);
  if (step === "design") {
    const ways = Object.keys(P.design.paths), on = open.path || ways[0];
    return `${rule(w.design.rule)}<p class="tools paths" role="group" aria-label="${esc(txt("own.paths"))}">${ways.map((x) => `<button class="btn${x === on ? " main" : ""}" data-path="${x}">${esc(x === on ? "● " : "")}${esc(plain(w.design[x]).split(":")[0])}</button>`).join("")}</p>
      ${diagram(P.design.nodes, P.design.edges, { label: labelIn(pid), path: P.design.paths[on], grey: knows(knownNow()["frame-" + P.main]) ? frameOf(pid) : {} })}
      <p>${say(w.design[on])}</p><p>${say(w.design.why)}</p>`;
  }
  if (step === "deep") { const v = P.deep.knobs[part]; return `<span class="level">${esc(txt("level." + P.deep.levels[part]))}</span>${rule(w.deep[part].rule)}` + asked(`${pid}-deep-${part}`, `<p class="chip">${esc(X.knobs?.[part]?.[v]?.name ?? v)}</p><p>${say(w.deep[part].why)}</p><p class="small soft">${esc(txt("level.note"))}</p>`); }
  if (step === "talk" && part.startsWith("s-")) { const x = part.slice(2); return asked(`${pid}-talk-${part}`, `<p class="chip">${esc(txt(P.swaps[x].holds ? "own.holds" : "own.breaks"))}</p><p>${say(w.swap[x].why)}</p>`); }
  if (step === "talk") return asked(`${pid}-talk-${part}`, `<p>${say(w.talk[part].a)}</p>`);
  return "";
}
// A question shown with its answer asks first, with the options of its check. Known, it shows the answer at once.
function asked(id, body) {
  if (knows(knownNow()[id]) || !document.querySelector("#v-one.on")) return body;
  const s = spot(id), pick = ownQuestion(s.pid, s.step, id + today(), s.part).steps.find((x) => x.kind === "pick");
  return pick ? tryFirst(id, pick, body) : body;
}
// The title of a part: the step, a knob, a question, a swap.
function partName(pid, step, part) {
  const w = W()[pid];
  if (step === "deep") return `${title(pid)}: ${X.knobs?.[part]?.name ?? part}`;          // not the value: the block asks for it
  if (step === "talk" && part.startsWith("s-")) return `«${plain(w.swap[part.slice(2)].from)}» → «${plain(w.swap[part.slice(2)].to)}»`;
  if (step === "talk") return plain(w.talk[part].q);
  return `${title(pid)}: ${sname(step)}`;
}
// One part of a step, folded when known.
function part(id, pid) {
  const s = spot(id);
  if (s.kind === "block") return block(id, bname(s.name), blockBody(s.name));
  if (s.kind === "term") return block(id, X.terms?.[s.name]?.name ?? s.name, termBody(s.name));
  if (s.kind === "num") return block(id, X.numbers?.[s.name]?.name ?? s.name, numberBody(s.name));
  if (s.kind === "how") return block(id, txt("how.title"), `<p>${esc(txt(`step.${s.name}.how`))}</p>`);
  if (s.kind === "p") return block(id, pname(s.name), patternBody(s.name));
  if (s.kind === "frame") return block(id, txt("frame.title", { name: pname(s.name) }), `${frameDiagram(s.name)}<p class="small soft">${esc(txt("frame.note"))}</p>`);
  if (s.kind === "knob") return block(id, X.knobs?.[s.name]?.name ?? s.name, knobBody(s.name, PROB[pid].deep.knobs[s.name]));
  return block(id, partName(pid, s.step, s.part), ownBody(pid, s.step, O, s.part));
}

/* ---------- the page of one problem ---------- */
const O = { pid: D.path[0], step: STEPS[0], path: "" };
const MARKS = { reqs: (k) => k === "req", scale: (k) => k === "scale", pattern: (k) => k === "p", deep: (k) => k.startsWith("k-"), talk: (k) => k.startsWith("s-") };
const marksFor = (pid, step) => W()[pid].marks.filter((m) => MARKS[step]?.(m.key));
const nextOf = (pid, step) => { const i = STEPS.indexOf(step); if (i < STEPS.length - 1) return `${pid}-${STEPS[i + 1]}`; const n = D.path[D.path.indexOf(pid) + 1]; return n ? n : ""; };
function drawOne() {
  const { pid, step } = O, P = PROB[pid], marks = marksFor(pid, step), next = nextOf(pid, step);
  const tabs = STEPS.map((s, i) => `<a href="#${pid}-${s}" class="tab${s === step ? " now" : ""}${!openIn(pid, s).length ? " done" : ""}${lostIn(pid).includes(s) ? " lost" : ""}"${s === step ? ' aria-current="step"' : ""}><span>${i + 1}</span>${esc(sname(s))}</a>`).join("");
  const sites = Object.entries(P.sites ?? {}).filter(([k]) => D.sites[k]).map(([k, slug]) => `<a href="${esc(D.sites[k].url.replace("{slug}", slug))}" target="_blank" rel="noopener">${esc(D.sites[k].name)}</a>`).join(" · ");
  $("one").innerHTML = `<div class="phead"><p class="small soft">${num(pid)} / ${D.path.length} · ${esc(txt("level." + P.level))} · ${esc(pname(P.main))}</p><h1>${esc(title(pid))}</h1></div>
    <nav class="tabs" aria-label="${esc(txt("problem.steps"))}">${tabs}</nav>
    <div class="two"><div class="left"><h3>${esc(txt("problem.statement"))}</h3><p class="sheet">${marked(W()[pid].text, marks)}</p>
      <p class="small soft">${esc(MARKS[step] ? (marks.length ? txt("problem.marked") : txt("problem.nomarks")) : "")}</p>${sites ? `<p class="small soft">${esc(txt("problem.also"))}: ${sites}</p>` : ""}</div>
    <div class="right"><h2>${esc(txt(`step.${step}.ask`))}</h2><div class="shares">${Sec.items(pid, step).map((id) => part(id, pid)).join("")}</div>
      ${passed(pid) && step === "talk" ? `<div class="note"><p>${esc(txt("learn.done"))}</p></div>` : ""}
      ${next ? `<p class="tools gap"><a class="btn main" href="#${next}">${esc(next.startsWith(pid + "-") ? txt("learn.next") + ": " + sname(next.slice(pid.length + 1)) : txt("learn.nextproblem") + ": " + title(next))}</a></p>` : ""}${runBox(pid)}</div></div>`;
  const now = document.querySelector(".tab.now"), bar = now?.parentElement;
  if (bar) bar.scrollLeft = now.offsetLeft - (bar.clientWidth - now.offsetWidth) / 2;   // the step stands in view on a phone
}
$("one").addEventListener("click", (e) => {
  const b = e.target.closest("[data-path]");
  if (!b) return;
  O.path = b.dataset.path;
  drawOne();
});

/* ---------- learning: the path ---------- */
function drawLearn() {
  const first = firstOpen(), due = dueNow(Object.fromEntries(Object.entries(knownNow()).filter(([id]) => exists(id))), today()).length;
  $("today").innerHTML = `<p class="tools gap">${first ? `<a class="btn main" href="#${first}-${openStep(first)}">${esc(Object.keys(knownNow()).length ? txt("learn.go") : txt("learn.start"))}</a>` : ""}${due ? `<a class="btn" href="#check">${esc(txt("check.due", { n: due }))}</a>` : ""}</p>`;
  drawRoutine();
  drawRemind();
  $("path").innerHTML = D.path.map((pid) => `<li><a href="#${pid}"><span class="small soft">${num(pid)} · ${esc(txt("level." + PROB[pid].level))} · ${esc(pname(PROB[pid].main))}</span><b>${esc(title(pid))}</b>${dashes(STEPS.length, passed(pid) ? STEPS.length : STEPS.indexOf(openStep(pid)), txt("learn.steps", { n: doneIn(pid).length, all: STEPS.length }))}</a></li>`).join("");
  drawCopy();
  drawSync();
}

/* ---------- the pages of shared things ---------- */
const inProblems = (test) => D.path.filter(test).map((pid) => `<a href="#${pid}">${esc(title(pid))}</a>`).join(", ");
function drawBlocks() {
  const kinds = [...new Set(Object.values(D.blocks).map((b) => b.kind))];
  $("blocks").innerHTML = `<h1>${esc(txt("blocks.title"))}</h1><p class="lead">${esc(txt("blocks.lead"))}</p>` + kinds.map((k) => `<h2 class="gap">${esc(X.page.blocks.kinds[k])}</h2><div class="grid">${Object.keys(D.blocks).filter((b) => D.blocks[b].kind === k).map((b) => block("block-" + b, bname(b), blockBody(b) + `<p class="small soft">${esc(txt("blocks.in"))} ${inProblems((pid) => PROB[pid].blocks.includes(b))}</p>`)).join("")}</div>`).join("");
}
function drawTerms() {
  $("terms").innerHTML = `<h1>${esc(txt("terms.title"))}</h1><p class="lead">${esc(txt("terms.lead"))}</p>` + STEPS.filter((s) => Object.values(D.terms).some((t) => t.step === s)).map((s) => `<h2 class="gap">${esc(sname(s))}</h2><div class="grid">${Object.keys(D.terms).filter((t) => D.terms[t].step === s).map((t) => block("term-" + t, X.terms?.[t]?.name ?? t, termBody(t))).join("")}</div>`).join("");
}
function drawNumbers() {
  $("numbers").innerHTML = `<h1>${esc(txt("numbers.title"))}</h1><p class="lead">${esc(txt("numbers.lead"))}</p><div class="grid">${Object.keys(D.numbers).map((n) => block("num-" + n, X.numbers?.[n]?.name ?? n, numberBody(n))).join("")}</div>`;
}
function drawPatterns() {
  $("patterns").innerHTML = `<h1>${esc(txt("patterns.title"))}</h1><p class="lead">${esc(txt("patterns.lead"))}</p><div class="shares">${Object.keys(D.patterns).map((p) => block("p-" + p, pname(p), patternBody(p) + frameDiagram(p) + `<p class="small soft">${inProblems((pid) => PROB[pid].main === p)}</p>`)).join("")}</div>`;
}

/* ---------- faces and questions: what the check asks about every address ---------- */
function face(id) {
  const s = spot(id);
  if (!s) return null;
  const n = s.name;
  if (s.kind === "block") return D.blocks[n] && { name: bname(n), ask: txt("ask.block"), back: () => blockBody(n) };
  if (s.kind === "term") return D.terms[n] && { name: X.terms?.[n]?.name ?? n, ask: txt("ask.term"), back: () => termBody(n) };
  if (s.kind === "num") return D.numbers[n] && { name: X.numbers?.[n]?.name ?? n, ask: txt("ask.number"), back: () => numberBody(n) };
  if (s.kind === "how") return D.steps[n]?.own && n !== "design" && n !== "deep" && n !== "talk" ? { name: sname(n), ask: txt("ask.how"), back: () => `<p>${esc(txt(`step.${n}.how`))}</p>` } : null;
  if (s.kind === "p") return D.patterns[n] && { name: pname(n), ask: txt("ask.pattern"), back: () => patternBody(n) };
  if (s.kind === "frame") return D.patterns[n] && { name: txt("frame.title", { name: pname(n) }), ask: txt("ask.frame"), back: () => frameDiagram(n) };
  if (s.kind === "knob") return D.knobs[n] && { name: X.knobs?.[n]?.name ?? n, ask: plain(X.knobs?.[n]?.ask), back: () => knobBody(n) };
  if (!partsOf(s.pid, s.step).includes(s.part)) return null;            // an old address of a step that is now cut into parts
  const ask = s.step === "deep" ? plain(X.knobs?.[s.part]?.ask) : s.part.startsWith("s-") ? txt("ask.swap") : s.step === "talk" ? plain(W()[s.pid].talk[s.part].q) : txt(`step.${s.step}.ask`);
  return { name: s.part && s.step !== "deep" ? `${title(s.pid)}: ${partName(s.pid, s.step, s.part)}` : partName(s.pid, s.step, s.part), ask, back: () => ownBody(s.pid, s.step, {}, s.part) };
}
function home(id) {
  const s = spot(id);
  if (!s) return "learn";
  if (s.kind === "own") return id;
  if (["block", "term", "num", "p"].includes(s.kind)) return id;
  if (s.kind === "how") return `${D.path[0]}-${s.name}`;
  if (s.kind === "frame") return `${D.path.find((pid) => PROB[pid].main === s.name) ?? D.path[0]}-design`;
  return `${D.path.find((pid) => s.name in PROB[pid].deep.knobs) ?? D.path[0]}-deep`;
}
const textPick = (title, right, all, text, seed) => ({ kind: "pick", title, right, options: amongFour(right, all.filter((x) => x !== right), seed).map((v) => ({ v, label: text(v), long: true })) });
const namePick = (title, right, all, name, seed) => ({ kind: "pick", title, right, options: amongFour(right, all.filter((x) => x !== right), seed).map((v) => ({ v, label: name(v) })) });
const sizes = (value, unit, seed) => ({ kind: "pick", title: txt("check.estimate"), right: value, options: amongFour(value, [0.01, 0.1, 10, 100].map((f) => +(value * f).toPrecision(3)), seed).map((v) => ({ v, label: fmt(v, unit) })) });
const daily = (list) => list[today() % list.length];
function words(pid, test, title = "") {
  const all = W()[pid].marks, marks = all.filter((m) => test(m.key)), near = all.filter((m) => !test(m.key));
  return marks.length ? [{ kind: "words", title, marks, near, need: Math.min(2, marks.length) }] : [];
}
function question(id) {
  const s = spot(id), f = face(id), seed = id + today(), q = { name: f.name, ask: f.ask, back: f.back }, n = s.name;
  if (s.kind === "block") { const same = Object.keys(D.blocks).filter((b) => kindOf(b) === kindOf(n)); return { ...q, lead: `**${bname(n)}**`, steps: [textPick(q.ask, n, same.length > 3 ? same : Object.keys(D.blocks), (b) => plain(X.blocks?.[b]?.when ?? b), seed)] }; }
  if (s.kind === "term") { const same = Object.keys(D.terms).filter((t) => D.terms[t].step === D.terms[n].step); return { ...q, steps: [textPick(q.ask, n, same.length > 3 ? same : Object.keys(D.terms), (t) => plain(X.terms?.[t]?.what ?? t), seed)] }; }
  if (s.kind === "num") return { ...q, lead: plain(X.numbers?.[n]?.what), steps: [sizes(D.numbers[n].value, D.numbers[n].unit, seed)] };
  if (s.kind === "how") return { ...q, steps: [textPick(q.ask, n, ["reqs", "scale", "pattern", "api", "data"], (x) => txt(`step.${x}.how`), seed)] };
  if (s.kind === "p") return { ...q, steps: [textPick(txt("ask.pattern"), n, Object.keys(D.patterns), (p) => plain(X.patterns?.[p]?.idea ?? p), seed), textPick(txt("ask.signs"), n, Object.keys(D.patterns), (p) => plain(X.patterns?.[p]?.signs ?? p), seed + "s")] };
  if (s.kind === "frame") {
    const nodes = D.patterns[n].frame.nodes.filter(([, b]) => b !== "client"), [hole, right] = daily(nodes);
    return { ...q, figure: (Q) => frameDiagram(n, { holes: { [hole]: Q.over || Q.step > 0 ? bname(right) : true }, now: hole }), steps: [namePick(txt("ask.frame"), right, Object.keys(D.blocks), bname, seed)] };
  }
  if (s.kind === "knob") { const v = daily(D.knobs[n]); return { ...q, lead: plain(X.knobs?.[n]?.[v]?.when), steps: [namePick(plain(X.knobs?.[n]?.ask ?? n), v, D.knobs[n], (x) => X.knobs?.[n]?.[x]?.name ?? x, seed)] }; }
  return { ...q, ...ownQuestion(s.pid, s.step, seed, s.part) };
}
function ownQuestion(pid, step, seed, part = "") {
  const P = PROB[pid], w = W()[pid], text = w.text;
  if (step === "reqs") { const out = daily(P.reqs.out); return { text, steps: [...words(pid, (k) => k === "req"), textPick(txt("ask.reqs"), out, [...P.reqs.core, out], (r) => plain(w.reqs[r]), seed)] }; }
  if (step === "scale") { const e = daily(P.estimates); return { text, steps: [...words(pid, (k) => k === "scale"), { ...sizes(e.answer, e.unit, seed), title: plain(w.scale[e.id]) }] }; }
  if (step === "pattern") return { text, steps: [...words(pid, (k) => k === "p"), namePick(txt("ask.pick"), P.main, Object.keys(D.patterns), pname, seed)] };
  if (step === "api") return { steps: P.api.map((c) => ({ kind: "pick", title: plain(w.reqs[c.req]), right: c.right, why: plain(w.api[c.req]), options: mixUp([c.right, ...c.wrong], seed + c.req).map((v) => ({ v, code: v, label: v })) })) };
  if (step === "data") {
    const fields = [...new Set(P.entities.flatMap((e) => e.fields))];
    return { steps: [namePick(txt("ask.store"), P.data.store, P.data.stores, bname, seed), { ...namePick(txt("ask.key"), P.data.key, fields, (x) => x, seed + "k"), options: amongFour(P.data.key, fields.filter((x) => x !== P.data.key), seed + "k").map((v) => ({ v, code: v, label: v })) }] };
  }
  if (step === "design") {
    const frame = frameOf(pid), own = P.design.nodes.filter(([id]) => !frame[id]).slice(0, 2), way = Object.keys(P.design.paths)[0], label = labelIn(pid);
    const gaps = own.map(([id, b]) => ({ ...namePick(txt("ask.hole"), b, Object.keys(D.blocks), bname, seed + id), gap: id }));
    const route = P.design.paths[way].map((id) => label(id, P.design.nodes.find((n) => n[0] === id)[1])), rest = P.design.nodes.map(([id, b]) => label(id, b)).filter((x) => !route.includes(x));
    return { figure: (Q) => { const holes = {}; gaps.forEach((g, i) => { holes[g.gap] = Q.over || i < Q.step ? label(g.gap, g.right) : true; }); return diagram(P.design.nodes, P.design.edges, { label, holes, now: gaps[Q.step]?.gap }); },
      steps: [...gaps, { kind: "order", title: `${txt("ask.path")}: ${plain(w.design[way]).split(":")[0]}`, right: route, options: mixUp([...route, ...mixUp(rest, seed).slice(0, 2)], seed) }] };
  }
  if (step === "deep") { const v = P.deep.knobs[part]; return { text, steps: [...words(pid, (k) => k === "k-" + part, X.knobs?.[part]?.name), { ...namePick(plain(X.knobs?.[part]?.ask ?? part), v, D.knobs[part], (x) => X.knobs?.[part]?.[x]?.name ?? x, seed + part), why: plain(w.deep[part].why) }] }; }
  if (part.startsWith("s-")) { const x = part.slice(2); return { text, steps: [...words(pid, (k) => k === part), { kind: "pick", title: `«${plain(w.swap[x].from)}» → «${plain(w.swap[x].to)}». ${txt("ask.swap")}`, right: P.swaps[x].holds, why: plain(w.swap[x].why), options: [true, false].map((v) => ({ v, label: txt(v ? "own.holds" : "own.breaks") })) }] }; }
  const others = D.path.filter((x) => x !== pid && W()[x].talk?.[part]);
  return { lead: plain(w.talk[part].q), steps: [textPick(txt("ask.talk"), pid, [pid, ...others], (x) => plain(W()[x].talk[part].a), seed)] };
}

/* ---------- routing: every view has an address ---------- */
const VIEWS = { learn: drawLearn, one: drawOne, check: drawCheck, blocks: drawBlocks, terms: drawTerms, numbers: drawNumbers, patterns: drawPatterns };
const PAGES = { block: "blocks", term: "terms", num: "numbers", p: "patterns" };
let shown = "";
function route() {
  const id = decodeURIComponent(location.hash.slice(1)) || "learn", s = spot(id), at = id.match(new RegExp(`^(.+?)-(${STEPS.join("|")})$`));
  let view = VIEWS[id] ? id : "learn", focus = "", scoped = "";
  if (id.startsWith("sync-")) { offerCode(readCode(id.slice(5))); view = "learn"; }
  else if (PROB[id] || PROB[id.replace(/^learn-/, "")]) { const pid = PROB[id] ? id : id.slice(6); Object.assign(O, { pid, step: openStep(pid) ?? STEPS[0] }); view = "one"; }   // #learn-<id>: Routine Run opens a problem so
  else if (PROB[id.replace(/^check-/, "")] && id.startsWith("check-")) { view = "check"; scoped = id.slice(6); }                                      // #check-<id>: a check of this problem only
  else if (at && PROB[at[1]]) { if (O.pid !== at[1] || O.step !== at[2]) O.path = ""; Object.assign(O, { pid: at[1], step: at[2] }); view = "one"; }   // a step with no part of its own: blocks, terms
  else if (s?.kind === "own") { if (O.pid !== s.pid || O.step !== s.step) O.path = ""; Object.assign(O, { pid: s.pid, step: s.step }); view = "one"; }
  else if (s && PAGES[s.kind]) { view = PAGES[s.kind]; focus = "b-" + id; }
  else if (s) { location.replace("#" + home(id)); return; }
  if (scoped && shown !== id) startCheck([...new Set(STEPS.flatMap((step) => Sec.items(scoped, step)))]);
  else if (view === "check" && !scoped && shown !== "check" && (!Q.q || Q.over)) startCheck();
  for (const el of document.querySelectorAll("main>section")) el.classList.toggle("on", el.id === "v-" + view);
  for (const a of document.querySelectorAll("nav a")) a.toggleAttribute("aria-current", a.getAttribute("href") === "#" + (view === "one" ? "learn" : view));
  VIEWS[view]();
  if (focus && $(focus)) { $(focus).querySelector("details").open = true; $(focus).scrollIntoView({ block: "start" }); }
  else if (shown !== view + O.pid + O.step) scrollTo(0, 0);
  shown = view === "one" ? view + O.pid + O.step : scoped ? id : view;
  document.title = view === "one" ? `${title(O.pid)}: ${sname(O.step)} | System Design` : txt("page.title");
}
addEventListener("hashchange", route);
drawRoutine();                                                   // "Back to Routine Run" on whatever page a run opens
route();
