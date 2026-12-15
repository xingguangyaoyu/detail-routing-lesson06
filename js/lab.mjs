// The lab: different terminals from the film, same rules. Three guided steps:
//   1. Find the overflowing spans in column 6 by clicking them on the drawing.
//   2. Drag the three vertical runs (or arrow keys) until total overflow is 0.
//   3. Pick the sentence that explains why one move is enough; the result panel
//      then compares column 6 before and after with the student's own bends.
// Every click on the drawing gets a response; blank clicks nudge the targets.
// Reuses dr-model.mjs, so the arithmetic cannot disagree with the narration.

import {
  TL, NL, CAP, BEND_MIN, BEND_MAX, pathSegs, usageMap, overflow, DEFAULT_BENDS,
  columnSpans, vKey,
} from "./dr-model.mjs";
import { S, tpl } from "./i18n.mjs";

const NS = "http://www.w3.org/2000/svg";
const X0 = 40, TOP = 34, SC = 50;
const W = 12, H = 8;
const BOTTOM = TOP + H * SC;
const sx = (x) => X0 + x * SC;
const sy = (y) => BOTTOM - y * SC;
const r2 = (v) => Math.round(v * 10) / 10;

const color = {
  grid: "#e6dfd1",
  frame: "#b9b0a0",
  ink: "#1b2320",
  muted: "#8a938c",
  over: "#a33b3b",
  accent: "#0f6b5c",
  gold: "#946a17",
  net: { n1: "#0f6b5c", n2: "#946a17", n3: "#3d5a8a" },
};

let root = null;
let lang = "zh";
let svg = null;
let dyn = null;
let active = null;
let nudgeTimer = 0;

const freshState = () => ({
  bends: { ...DEFAULT_BENDS },
  picked: new Set(),
  step1Done: false,
  option: null,
  submitted: false,
  follow: false,
  msg: null,      // { text, kind }
});
let state = freshState();

const mapOf = (bends = state.bends) => usageMap(bends, NL, TL);
const ovOf = (bends = state.bends) => overflow(mapOf(bends));
const INITIAL_OV = () => overflow(usageMap(DEFAULT_BENDS, NL, TL));
const EXPECTED_KEYS = () =>
  columnSpans(usageMap(DEFAULT_BENDS, NL, TL), 6, 1, 7)
    .filter((s) => s.usage > CAP)
    .map((s) => vKey(6, s.y, s.y + 1));

function curStep() {
  if (!state.step1Done) return 1;
  if (ovOf().total > 0) return 2;
  if (!state.submitted) return 3;
  return 4;
}

const el = (tag, attrs = {}, text) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (text != null) n.textContent = text;
  return n;
};

/* ---------------- SVG ---------------- */

function buildSvg() {
  svg = el("svg", {
    id: "lab-svg",
    viewBox: "0 0 700 480",
    role: "group",
    "aria-label": S(lang).lab.ariaBoard,
  });
  for (let x = 0; x <= W; x++)
    svg.append(el("line", { x1: sx(x), y1: sy(0), x2: sx(x), y2: sy(H), stroke: color.grid, "stroke-width": 1 }));
  for (let y = 0; y <= H; y++)
    svg.append(el("line", { x1: sx(0), y1: sy(y), x2: sx(W), y2: sy(y), stroke: color.grid, "stroke-width": 1 }));
  svg.append(el("rect", { x: sx(0), y: sy(H), width: W * SC, height: H * SC, fill: "none", stroke: color.frame, "stroke-width": 1.6 }));
  for (let x = 0; x <= W; x += 2)
    svg.append(el("text", { x: sx(x), y: BOTTOM + 20, "text-anchor": "middle", "font-size": 11, fill: color.muted, "font-family": "ui-monospace,Consolas,monospace" }, String(x)));
  for (let y = 0; y <= H; y += 2)
    svg.append(el("text", { x: sx(0) - 11, y: sy(y) + 4, "text-anchor": "end", "font-size": 11, fill: color.muted, "font-family": "ui-monospace,Consolas,monospace" }, String(y)));
  // column 6 header
  svg.append(el("text", { x: sx(6), y: sy(8) - 12, "text-anchor": "middle", "font-size": 12, "font-weight": 600, fill: color.accent, "letter-spacing": "0.04em" }, S(lang).lab.col6));
  svg.append(el("line", { x1: sx(6) - 20, y1: sy(8) - 6, x2: sx(6) + 20, y2: sy(8) - 6, stroke: color.accent, "stroke-width": 1.4, opacity: 0.6 }));

  dyn = el("g");
  svg.append(dyn);

  svg.addEventListener("pointerdown", onDown);
  svg.addEventListener("pointermove", onMove);
  svg.addEventListener("pointerup", onUp);
  svg.addEventListener("pointercancel", onUp);
  svg.addEventListener("keydown", onKey);
  return svg;
}

function draw() {
  const t = S(lang).lab;
  const map = mapOf();
  const ov = ovOf();
  const step = curStep();
  dyn.replaceChildren();

  // overflow wash on every span currently above capacity
  for (const bad of ov.bad) {
    const [layer, a, b] = bad.key.split("|");
    const [p, q] = b.split("-").map(Number);
    if (layer === "M1") dyn.append(el("rect", { x: sx(p), y: sy(Number(a)) - 9, width: (q - p) * SC, height: 18, fill: color.over, opacity: 0.14, rx: 4 }));
    else dyn.append(el("rect", { x: sx(Number(a)) - 9, y: sy(q), width: 18, height: (q - p) * SC, fill: color.over, opacity: 0.14, rx: 4 }));
  }

  // routes
  for (const net of NL) {
    const g = el("g");
    for (const seg of pathSegs(net, state.bends[net.id], TL)) {
      const rec = map.get(seg.key);
      const over = rec && rec.usage > CAP;
      const a = seg.layer === "M1"
        ? { x1: sx(seg.x1), y1: sy(seg.y), x2: sx(seg.x2), y2: sy(seg.y) }
        : { x1: sx(seg.x), y1: sy(seg.y1), x2: sx(seg.x), y2: sy(seg.y2) };
      const line = el("line", {
        ...a,
        stroke: over ? color.over : color.net[net.id],
        "stroke-width": over ? 7 : 4.5,
        "stroke-linecap": "round",
        opacity: 0.92,
      });
      line.append(el("title", {}, `${seg.layer} · ${seg.key.split("|").slice(1).join(" · ")} — usage ${rec ? rec.usage : 0} / cap ${CAP}`));
      g.append(line);
    }
    dyn.append(g);
  }

  // usage counts on tracks shared by two or more nets
  const badge = el("g", { "font-family": "ui-monospace,Consolas,monospace", "font-size": 12 });
  for (const [key, rec] of map) {
    if (rec.usage < 2) continue;
    const [layer, a, b] = key.split("|");
    const [p, q] = b.split("-").map(Number);
    const over = rec.usage > CAP;
    const tx = layer === "M1" ? (sx(p) + sx(q)) / 2 : sx(Number(a)) + 15;
    const ty = layer === "M1" ? sy(Number(a)) - 10 : (sy(p) + sy(q)) / 2 + 4;
    const tb = el("text", {
      x: r2(tx), y: r2(ty),
      "text-anchor": layer === "M1" ? "middle" : "start",
      fill: over ? color.over : color.muted,
      "font-weight": over ? 700 : 500,
    }, String(rec.usage));
    tb.setAttribute("paint-order", "stroke");
    tb.setAttribute("stroke", "#fffdf8");
    tb.setAttribute("stroke-width", "3");
    badge.append(tb);
  }
  dyn.append(badge);

  // terminals
  for (const [id, [x, y]] of Object.entries(TL)) {
    dyn.append(el("circle", { cx: sx(x), cy: sy(y), r: 7, fill: color.ink }));
    const lab = el("text", { x: sx(x), y: sy(y) - 14, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: color.ink }, id);
    lab.setAttribute("paint-order", "stroke");
    lab.setAttribute("stroke", "#fffdf8");
    lab.setAttribute("stroke-width", "3.4");
    dyn.append(lab);
  }

  // drag handles: the whole vertical run is a hit target.
  // Step 1: inert (so clicks reach the span overlay). Step 2+: active.
  for (const net of NL) {
    const a = TL[net.from], b = TL[net.to];
    const bend = state.bends[net.id];
    const x = sx(bend);
    const y1 = sy(Math.max(a[1], b[1])), y2 = sy(Math.min(a[1], b[1]));
    const interactive = step >= 2;
    const g = el("g", interactive
      ? { "data-net": net.id, tabindex: 0, role: "button", "aria-label": tpl(t.ariaNet, { a: net.from, b: net.to, bend }) }
      : { "pointer-events": "none", opacity: 0.55 });
    g.append(el("line", { x1: x, y1, x2: x, y2, stroke: "transparent", "stroke-width": 30, "stroke-linecap": "round" }));
    if (step === 2) {
      g.append(el("circle", { class: "handle-hint", cx: x, cy: sy(a[1]), r: 14, fill: "none", stroke: color.net[net.id], "stroke-width": 1.4, "stroke-dasharray": "3 4", opacity: 0.7 }));
    }
    g.append(el("circle", { class: "handle-ring", cx: x, cy: sy(a[1]), r: 10, fill: "#fffdf8", "fill-opacity": 0.95, stroke: color.net[net.id], "stroke-width": 2 }));
    g.append(el("path", {
      d: `M ${x - 6} ${sy(a[1]) - 1} L ${x - 1} ${sy(a[1]) + 4} L ${x + 4} ${sy(a[1]) - 1}`,
      fill: "none", stroke: color.net[net.id], "stroke-width": 1.6, "stroke-linecap": "round",
    }));
    dyn.append(g);
  }

  // Step 1 overlays: one clickable strip per vertical span of column 6
  if (step === 1) {
    for (let y = 1; y <= 6; y++) {
      const key = vKey(6, y, y + 1);
      const rec = map.get(key);
      const usage = rec ? rec.usage : 0;
      const picked = state.picked.has(key);
      const g = el("g", { "data-span": `${y}`, role: "button", tabindex: 0, "aria-label": tpl(t.ariaSpan, { y, y1: y + 1 }) });
      g.append(el("rect", { x: sx(6) - 22, y: sy(y + 1), width: 44, height: SC, fill: "transparent" }));
      g.append(el("rect", { class: "span-hover", x: sx(6) - 20, y: sy(y + 1) + 3, width: 40, height: SC - 6, rx: 5, fill: color.accent, opacity: 0, "pointer-events": "none" }));
      if (picked) {
        g.append(el("rect", { x: sx(6) - 20, y: sy(y + 1) + 3, width: 40, height: SC - 6, rx: 5, fill: color.over, opacity: 0.16, stroke: color.over, "stroke-width": 1.8, "stroke-dasharray": "5 4", "pointer-events": "none" }));
        g.append(el("text", { x: sx(6) + 26, y: sy(y + 1) + 20, "font-size": 12, fill: color.over, "font-weight": 700, "pointer-events": "none" }, "✓"));
      }
      dyn.append(g);
    }
  }
}

/* ---------------- side panels ---------------- */

function refresh() {
  const t = S(lang).lab;
  const map = mapOf();
  const ov = ovOf();
  const step = curStep();
  draw();

  // metrics
  const cards = [[t.metricTotal, ov.total, "total"], [t.metricMax, ov.max, "max"], [t.metricCount, ov.count, "count"]];
  for (const [label, value, k] of cards) {
    const card = root.querySelector(`.metric-card[data-m="${k}"]`);
    if (!card) continue;
    card.querySelector(".k").textContent = label;
    card.querySelector(".v").textContent = String(value);
    card.classList.toggle("is-bad", value > 0);
    card.classList.toggle("is-ok", value === 0);
  }

  // column 6 usage list (top row first, matching the drawing)
  const rowsHost = root.querySelector(".usage-rows");
  if (rowsHost) {
    const rows = columnSpans(map, 6, 1, 7);
    rowsHost.replaceChildren();
    for (const s of rows) {
      const key = vKey(6, s.y, s.y + 1);
      const over = s.usage > CAP;
      const row = document.createElement("div");
      row.className = "usage-row" + (over ? " is-over" : "") + (state.picked.has(key) && step === 1 ? " is-picked" : "");
      const lab = document.createElement("span");
      lab.textContent = `${s.y}–${s.y + 1}`;
      const track = document.createElement("span");
      track.className = "u-track";
      const fill = document.createElement("i");
      fill.className = "u-fill";
      fill.style.width = `${Math.min(100, (s.usage / 3) * 100)}%`;
      const cap = document.createElement("i");
      cap.className = "u-cap";
      cap.style.left = `${(CAP / 3) * 100}%`;
      track.append(fill, cap);
      const val = document.createElement("span");
      val.className = "u-val";
      val.textContent = String(s.usage);
      row.append(lab, track, val);
      rowsHost.append(row);
    }
  }
  const ut = root.querySelector(".usage-mini h3");
  if (ut) ut.textContent = t.usageTitle;

  // steps
  const stepEls = root.querySelectorAll(".lab-step");
  const badge = { now: t.statusNow, done: t.statusDone, locked: t.statusLocked };
  stepEls.forEach((card) => {
    const n = Number(card.dataset.step);
    let cls = "lab-step", b = badge.locked;
    if (n === 1) { cls += state.step1Done ? " is-done" : " is-current"; b = state.step1Done ? badge.done : badge.now; }
    if (n === 2) {
      if (step === 1) { cls += " is-locked"; b = badge.locked; }
      else if (ov.total === 0) { cls += " is-done"; b = badge.done; }
      else { cls += " is-current"; b = badge.now; }
    }
    if (n === 3) {
      if (step < 3) { cls += " is-locked"; b = badge.locked; }
      else if (step === 4) { cls += " is-done"; b = badge.done; }
      else { cls += " is-current"; b = badge.now; }
    }
    card.className = cls;
    const bd = card.querySelector(".step-badge");
    if (bd) bd.textContent = b;
  });

  const s1count = root.querySelector('[data-step="1"] .step-count');
  if (s1count) s1count.textContent = tpl(t.step1Count, { n: state.picked.size });
  const s2note = root.querySelector('[data-step="2"] .step-note');
  if (s2note) {
    s2note.textContent = step === 1 ? t.step2Locked : (ov.total === 0 ? t.step2Done : t.step2Hint);
    s2note.style.display = step === 2 ? "block" : "none";
  }
  const s3note = root.querySelector('[data-step="3"] .step-note');
  if (s3note) {
    s3note.textContent = step < 3 ? t.step3Locked : t.step3Hint;
    s3note.style.display = (step === 3) ? "block" : "none";
  }
  // choices: keep clickable always (locked clicks explain), but mark state
  root.querySelectorAll("[data-option]").forEach((b, i) => {
    b.setAttribute("aria-pressed", String(state.option === i));
    b.disabled = state.submitted;
    b.classList.toggle("is-locked", step < 3);
  });
  const submit = root.querySelector('[data-act="submit"]');
  if (submit) submit.disabled = state.submitted;

  // now bar
  const now = root.querySelector("#lab-now");
  if (now) {
    let txt;
    if (step === 1) txt = tpl(t.nowStep1, { n: state.picked.size });
    else if (step === 2) txt = tpl(t.nowStep2, { n: ov.total });
    else if (step === 3) txt = t.nowStep3;
    else txt = t.nowDone;
    now.textContent = txt;
    now.classList.toggle("is-done", step === 4);
  }

  // message
  const m = root.querySelector(".lab-msg");
  if (m) {
    const msg = state.msg || { text: t.msgStart, kind: "" };
    m.className = "lab-msg" + (msg.kind ? " " + msg.kind : "");
    m.textContent = msg.text;
  }

  // result panel (after the right conclusion with zero overflow)
  const res = root.querySelector(".lab-result");
  if (res) {
    const show = state.submitted && ov.total === 0;
    res.hidden = !show;
    if (show) res.innerHTML = resultHtml(t, map, ov);
  }
  // follow-up
  const fol = root.querySelector(".lab-follow");
  if (fol) {
    fol.hidden = !(state.submitted && ov.total === 0);
    const ans = fol.querySelector(".a");
    const btn = fol.querySelector('[data-act="follow"]');
    if (ans) ans.hidden = !state.follow;
    if (btn) btn.disabled = state.follow;
  }
}

function resultHtml(t, map, ov) {
  const before = mapOf({ ...DEFAULT_BENDS });
  const beforeOv = INITIAL_OV();
  const after = columnSpans(map, 6, 1, 7);
  const prev = columnSpans(before, 6, 1, 7);
  const rows = after.map((s, i) => {
    const b = prev[i];
    const ovA = Math.max(0, b.usage - CAP), ovB = Math.max(0, s.usage - CAP);
    return `<tr><td>${s.y}–${s.y + 1}</td><td>${b.usage}</td><td>${s.usage}</td>
      <td class="${ovA > 0 ? "over" : "ok"}">${ovA}</td><td class="${ovB > 0 ? "over" : "ok"}">${ovB}</td></tr>`;
  }).join("");
  const maxAfter = after.reduce((m, s) => Math.max(m, s.usage), 0);
  const line = maxAfter <= CAP ? t.resultMaxOk : tpl(t.resultMaxBad, { m: maxAfter, o: maxAfter - CAP });
  return `<h3>${t.resultTitle}</h3>
    <p class="sum">${esc(tpl(t.resultSum, { a: beforeOv.total, b: ov.total }))}</p>
    <table>
      <thead><tr>${t.resultHead.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <p>${esc(line)}</p>
    <p class="muted">${esc(t.resultNote)}</p>`;
}

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escAttr = (s) => esc(s).replace(/"/g, "&quot;");

/* ---------------- interactions ---------------- */

function say(text, kind = "") {
  state.msg = { text, kind };
  refresh();
}

function chooseSpan(key, usage) {
  const t = S(lang).lab;
  if (state.picked.has(key)) {
    state.picked.delete(key);
    say(state.picked.size ? tpl(t.msgPickMore, { n: state.picked.size }) : t.msgStart);
    return;
  }
  if (usage > CAP) {
    state.picked.add(key);
    const need = EXPECTED_KEYS();
    const all = need.every((k) => state.picked.has(k));
    if (all) {
      state.step1Done = true;
      say(t.msgSpanDone, "good");
    } else {
      say(tpl(t.msgSpanOk, {}) || tpl(t.msgPickMore, { n: state.picked.size }));
    }
    return;
  }
  if (usage === CAP) say(t.msgSpanAtCap);
  else say(tpl(t.msgSpanUnder, { n: usage }));
}

function commit(netId, bend) {
  const clamped = Math.max(BEND_MIN, Math.min(BEND_MAX, bend));
  if (state.bends[netId] === clamped) return;
  const wasZero = ovOf().total === 0;
  state.bends[netId] = clamped;
  const t = S(lang).lab;
  const ov = ovOf();
  if (ov.total > 0) {
    state.submitted = false;
    state.follow = false;
    state.msg = { text: tpl(t.msgMove, { total: ov.total }), kind: "" };
  } else if (!wasZero) {
    state.msg = { text: t.msgZero, kind: "good" };
  } else {
    state.msg = { text: t.msgZero, kind: "good" };
  }
  refresh();
}

function bendAt(clientX) {
  const r = svg.getBoundingClientRect();
  if (!r.width) return 6;
  const vx = ((clientX - r.left) / r.width) * 700;
  return Math.max(BEND_MIN, Math.min(BEND_MAX, Math.round((vx - X0) / SC)));
}

function nudge() {
  svg.classList.remove("nudge");
  void svg.getBoundingClientRect();
  svg.classList.add("nudge");
  clearTimeout(nudgeTimer);
  nudgeTimer = setTimeout(() => svg.classList.remove("nudge"), 750);
}

function localXY(e) {
  const r = svg.getBoundingClientRect();
  if (!r.width || !r.height) return null;
  return { vx: ((e.clientX - r.left) / r.width) * 700, vy: ((e.clientY - r.top) / r.height) * 480 };
}

function onDown(e) {
  const t = S(lang).lab;
  const step = curStep();
  const spanHit = e.target.closest?.("[data-span]");
  if (spanHit && step === 1) {
    e.preventDefault();
    const y = Number(spanHit.dataset.span);
    const rec = mapOf().get(vKey(6, y, y + 1));
    chooseSpan(vKey(6, y, y + 1), rec ? rec.usage : 0);
    return;
  }
  const netHit = e.target.closest?.("[data-net]");
  if (netHit && step >= 2) {
    e.preventDefault();
    active = netHit.dataset.net;
    netHit.focus?.({ preventScroll: true });
    try { svg.setPointerCapture(e.pointerId); } catch {}
    svg.classList.add("is-dragging");
    commit(active, bendAt(e.clientX));
    return;
  }
  // blank or non-target click: explain and nudge
  if (step === 1) {
    const xy = localXY(e);
    if (xy) {
      const gx = Math.round((xy.vx - X0) / SC), gy = Math.round((BOTTOM - xy.vy) / SC);
      const nearH = Math.abs(xy.vy - sy(gy)) < 15 && gx >= 0 && gx <= 12 && gy >= 0 && gy <= 8;
      const nearV = Math.abs(xy.vx - sx(gx)) < 15 && gy >= 0 && gy <= 8;
      if (nearH && !nearV) { say(t.msgSpanHorizontal); nudge(); return; }
      if (nearV && gx >= 0 && gx <= 12 && gx !== 6) { say(tpl(t.msgSpanWrongCol, { x: gx })); nudge(); return; }
    }
    say(t.msgBlank1);
    nudge();
    return;
  }
  if (step >= 2) {
    say(step === 2 ? t.msgBlank2 : t.msgBlank3);
    nudge();
  }
}

function onMove(e) {
  if (!active) return;
  commit(active, bendAt(e.clientX));
}

function onUp(e) {
  if (!active) return;
  active = null;
  svg.classList.remove("is-dragging");
  try { svg.releasePointerCapture(e.pointerId); } catch {}
}

function onKey(e) {
  if (e.key === "Enter" || e.key === " ") {
    const spanHit = e.target.closest?.("[data-span]");
    if (spanHit && curStep() === 1) {
      e.preventDefault();
      const y = Number(spanHit.dataset.span);
      const rec = mapOf().get(vKey(6, y, y + 1));
      chooseSpan(vKey(6, y, y + 1), rec ? rec.usage : 0);
      return;
    }
  }
  const hit = e.target.closest?.("[data-net]");
  if (!hit || curStep() < 2) return;
  const id = hit.dataset.net;
  const delta = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
  if (!delta) return;
  e.preventDefault();
  commit(id, state.bends[id] + delta);
  const again = dyn.querySelector(`[data-net="${id}"]`);
  again?.focus?.({ preventScroll: true });
}

function submit() {
  const t = S(lang).lab;
  const ov = ovOf();
  if (!state.step1Done) { say(t.msgStart); return; }
  if (ov.total > 0) { say(tpl(t.msgNeedZero, { total: ov.total }), "bad"); return; }
  if (state.option == null) { say(t.msgPickOption, "bad"); return; }
  if (state.option !== 1) { say(t.msgWrong, "bad"); return; }
  state.submitted = true;
  state.msg = { text: t.msgGood, kind: "good" };
  refresh();
}

function reset() {
  state = freshState();
  refresh();
}

/* ---------------- shell ---------------- */

function build() {
  const t = S(lang).lab;
  root.innerHTML = `
    <div class="section-head">
      <div>
        <p class="eyebrow">${t.eyebrow}</p>
        <h2>${t.title}</h2>
      </div>
      <p class="head-note">${t.headNote}</p>
    </div>
    <div class="lab-wrap">
      <div class="lab-stage">
        <div class="lab-board"></div>
        <div class="legend">
          ${NL.map((n) => `<span><i style="background:${color.net[n.id]}"></i>${n.from}→${n.to}</span>`).join("")}
          <span><i class="wash"></i>${t.legendOver}</span>
          <span><i class="dot"></i>${t.legendPin}</span>
        </div>
        <div class="usage-mini">
          <h3>${t.usageTitle}</h3>
          <div class="usage-rows"></div>
        </div>
      </div>
      <aside class="lab-side">
        <p class="lab-now" id="lab-now"></p>
        <div class="metrics-row">
          <div class="metric-card" data-m="total"><div class="k"></div><div class="v"></div></div>
          <div class="metric-card" data-m="max"><div class="k"></div><div class="v"></div></div>
          <div class="metric-card" data-m="count"><div class="k"></div><div class="v"></div></div>
        </div>
        <div class="lab-step" data-step="1">
          <div class="lab-step-head"><h3>${t.step1Title}</h3><span class="step-badge"></span></div>
          <p>${t.step1Hint}</p>
          <p class="step-count"></p>
        </div>
        <div class="lab-step" data-step="2">
          <div class="lab-step-head"><h3>${t.step2Title}</h3><span class="step-badge"></span></div>
          <p class="step-note"></p>
        </div>
        <div class="lab-step" data-step="3">
          <div class="lab-step-head"><h3>${t.step3Title}</h3><span class="step-badge"></span></div>
          <p class="step-note"></p>
          <div class="choice-list">
            <button type="button" data-option="0">A. ${escAttr(t.optA)}</button>
            <button type="button" data-option="1">B. ${escAttr(t.optB)}</button>
            <button type="button" data-option="2">C. ${escAttr(t.optC)}</button>
          </div>
          <div class="acts"><button type="button" class="primary" data-act="submit">${t.submit}</button></div>
        </div>
        <p class="lab-msg" aria-live="polite"></p>
        <div class="lab-actions"><button type="button" data-act="reset">${t.reset}</button></div>
        <div class="lab-result" hidden></div>
        <div class="lab-follow" hidden>
          <p class="q"><b>${t.followTag}</b> ${t.followQ}</p>
          <button type="button" data-act="follow">${t.followBtn}</button>
          <p class="a" hidden>${t.followA}</p>
        </div>
      </aside>
    </div>`;

  root.querySelector(".lab-board").replaceChildren(buildSvg());
  refresh();
}

export function initLab(container, language = "zh") {
  lang = language;
  root = container;
  state = freshState();
  build();

  container.addEventListener("click", (e) => {
    const opt = e.target.closest?.("[data-option]");
    if (opt) {
      const t = S(lang).lab;
      if (state.submitted) return;
      if (curStep() < 3) { say(tpl(t.msgNeedZero, { total: ovOf().total }), "bad"); return; }
      state.option = Number(opt.dataset.option);
      state.msg = { text: t.step3Hint, kind: "" };
      refresh();
      return;
    }
    const act = e.target.closest?.("[data-act]")?.dataset?.act;
    if (act === "submit") submit();
    if (act === "reset") reset();
    if (act === "follow") {
      state.follow = true;
      refresh();
    }
  });
}

export function setLabLang(language) {
  lang = language;
  if (root) build();
}
