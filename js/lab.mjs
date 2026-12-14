// The lab: different terminals from the film, same rules. The bend column of
// each net is the student's variable, and it is edited by dragging the vertical
// run itself — no sliders, so the eye and the hand stay on the drawing.
//
// Reuses dr-model.mjs, so the arithmetic cannot disagree with the narration.

import {
  TL, NL, CAP, BEND_MIN, BEND_MAX, pathSegs, usageMap, overflow, DEFAULT_BENDS,
} from "./dr-model.mjs";
import { S } from "./i18n.mjs";

const NS = "http://www.w3.org/2000/svg";
const X0 = 40, TOP = 34, SC = 50;
const W = 12, H = 8;
const BOTTOM = TOP + H * SC;
const sx = (x) => X0 + x * SC;
const sy = (y) => BOTTOM - y * SC;

const color = {
  grid: "#e4ddcf",
  frame: "#b9b0a0",
  ink: "#1b2320",
  muted: "#8a938c",
  over: "#a33b3b",
  net: { n1: "#0f6b5c", n2: "#946a17", n3: "#3d5a8a" },
};

let root = null;
let lang = "zh";
let svg = null;
let dyn = null;
let active = null;
let state = { bends: { ...DEFAULT_BENDS }, checked: false, follow: false, moved: false };

const el = (tag, attrs = {}, text) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (text != null) n.textContent = text;
  return n;
};
const r2 = (v) => Math.round(v * 10) / 10;

function buildSvg() {
  svg = el("svg", {
    id: "lab-svg",
    viewBox: "0 0 700 480",
    role: "group",
    "aria-label": "详细布线实验：拖动三条竖线改变拐点列",
  });
  // static ground
  for (let x = 0; x <= W; x++)
    svg.append(el("line", { x1: sx(x), y1: sy(0), x2: sx(x), y2: sy(H), stroke: color.grid, "stroke-width": 1 }));
  for (let y = 0; y <= H; y++)
    svg.append(el("line", { x1: sx(0), y1: sy(y), x2: sx(W), y2: sy(y), stroke: color.grid, "stroke-width": 1 }));
  svg.append(el("rect", { x: sx(0), y: sy(H), width: W * SC, height: H * SC, fill: "none", stroke: color.frame, "stroke-width": 1.6 }));
  for (let x = 0; x <= W; x += 2)
    svg.append(el("text", { x: sx(x), y: BOTTOM + 20, "text-anchor": "middle", "font-size": 11, fill: color.muted, "font-family": "ui-monospace,Consolas,monospace" }, String(x)));
  for (let y = 0; y <= H; y += 2)
    svg.append(el("text", { x: sx(0) - 11, y: sy(y) + 4, "text-anchor": "end", "font-size": 11, fill: color.muted, "font-family": "ui-monospace,Consolas,monospace" }, String(y)));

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
  const map = usageMap(state.bends, NL, TL);
  const ov = overflow(map);
  dyn.replaceChildren();

  // overflow wash under the strands
  for (const bad of ov.bad) {
    const [layer, a, b] = bad.key.split("|");
    const [p, q] = b.split("-").map(Number);
    if (layer === "M1") dyn.append(el("rect", { x: sx(p), y: sy(Number(a)) - 9, width: (q - p) * SC, height: 18, fill: color.over, opacity: 0.1 }));
    else dyn.append(el("rect", { x: sx(Number(a)) - 9, y: sy(q), width: 18, height: (q - p) * SC, fill: color.over, opacity: 0.1 }));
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
      line.append(el("title", {}, `${seg.layer} ${seg.key.split("|").slice(1).join(" · ")} — usage ${rec ? rec.usage : 0} / cap ${CAP}`));
      g.append(line);
    }
    dyn.append(g);
  }

  // usage counts on shared tracks
  const badge = el("g", { "font-family": "ui-monospace,Consolas,monospace", "font-size": 12 });
  for (const [key, rec] of map) {
    if (rec.usage < 2) continue;
    const [layer, a, b] = key.split("|");
    const [p, q] = b.split("-").map(Number);
    const over = rec.usage > CAP;
    // counts sit on the left of a vertical run, because the right side carries
    // the bend-column number of the drag handle
    const tx = layer === "M1" ? (sx(p) + sx(q)) / 2 : sx(Number(a)) + 13;
    const ty = layer === "M1" ? sy(Number(a)) - 10 : (sy(p) + sy(q)) / 2 + 4;
    badge.append(el("text", {
      x: tx, y: ty,
      "text-anchor": layer === "M1" ? "middle" : "start",
      fill: over ? color.over : color.muted,
      "font-weight": over ? 700 : 500,
    }, String(rec.usage)));
  }
  dyn.append(badge);

  // terminals
  for (const [id, [x, y]] of Object.entries(TL)) {
    dyn.append(el("circle", { cx: sx(x), cy: sy(y), r: 7, fill: color.ink }));
    dyn.append(el("text", { x: sx(x), y: sy(y) - 15, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: color.ink }, id));
  }

  // drag handles: the whole vertical run is a hit target
  for (const net of NL) {
    const a = TL[net.from], b = TL[net.to];
    const bend = state.bends[net.id];
    const x = sx(bend);
    const y1 = sy(Math.max(a[1], b[1])), y2 = sy(Math.min(a[1], b[1]));
    const g = el("g", {
      "data-net": net.id,
      tabindex: 0,
      role: "button",
      "aria-label": `${net.from} 到 ${net.to}：拐点在第 ${bend} 列，左右方向键可调`,
    });
    g.append(el("line", { x1: x, y1, x2: x, y2, stroke: "transparent", "stroke-width": 28, "stroke-linecap": "round" }));
    g.append(el("circle", { cx: x, cy: sy(a[1]), r: 10, fill: "#fffdf8", "fill-opacity": 0.9, stroke: color.net[net.id], "stroke-width": 2 }));
    g.append(el("path", {
      d: `M ${x - 6} ${sy(a[1]) - 1} L ${x - 1} ${sy(a[1]) + 4} L ${x + 4} ${sy(a[1]) - 1}`,
      fill: "none", stroke: color.net[net.id], "stroke-width": 1.6, "stroke-linecap": "round",
    }));
    dyn.append(g);
  }

  drawMetrics(ov);
}

function drawMetrics(ov) {
  const box = root.querySelector(".metrics-row");
  const t = S(lang).lab;
  const cards = [
    [t.metricTotal, ov.total],
    [t.metricMax, ov.max],
    [t.metricCount, ov.count],
  ];
  box.replaceChildren(
    ...cards.map(([k, v]) => {
      const d = document.createElement("div");
      d.className = "metric-card " + (v > 0 ? "is-bad" : "is-ok");
      const kk = document.createElement("div");
      kk.className = "k";
      kk.textContent = k;
      const vv = document.createElement("div");
      vv.className = "v";
      vv.textContent = String(v);
      d.append(kk, vv);
      return d;
    })
  );
}

function say(text, kind = "") {
  const m = root.querySelector(".lab-msg");
  m.className = "lab-msg" + (kind ? " " + kind : "");
  m.textContent = text;
}

function commit(netId, bend) {
  const clamped = Math.max(BEND_MIN, Math.min(BEND_MAX, bend));
  if (state.bends[netId] === clamped) return;
  state.bends[netId] = clamped;
  state.checked = false;
  state.moved = true;
  draw();
  const t = S(lang).lab;
  const ov = overflow(usageMap(state.bends, NL, TL));
  say(ov.total === 0 ? t.msgZero : `${t.metricTotal} ${ov.total} · ${t.metricCount} ${ov.count}`, ov.total === 0 ? "good" : "");
}

function bendAt(clientX) {
  const r = svg.getBoundingClientRect();
  if (!r.width) return 6;
  const vx = ((clientX - r.left) / r.width) * 700;
  return Math.max(BEND_MIN, Math.min(BEND_MAX, Math.round((vx - X0) / SC)));
}

function onDown(e) {
  const hit = e.target.closest?.("[data-net]");
  if (!hit) return;
  e.preventDefault();
  active = hit.dataset.net;
  hit.focus?.({ preventScroll: true });
  try { svg.setPointerCapture(e.pointerId); } catch {}
  svg.classList.add("is-dragging");
  commit(active, bendAt(e.clientX));
}

function onMove(e) {
  if (!active) return;
  commit(active, bendAt(e.clientX));
}

function onUp() {
  if (!active) return;
  active = null;
  svg.classList.remove("is-dragging");
}

function onKey(e) {
  const hit = e.target.closest?.("[data-net]");
  if (!hit) return;
  const id = hit.dataset.net;
  const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
  if (!step) return;
  e.preventDefault();
  commit(id, state.bends[id] + step);
  const again = dyn.querySelector(`[data-net="${id}"]`);
  again?.focus?.({ preventScroll: true });
}

function check() {
  const t = S(lang).lab;
  const ov = overflow(usageMap(state.bends, NL, TL));
  state.checked = true;
  if (ov.total === 0) {
    say(t.msgGood, "good");
    root.querySelector(".lab-follow").hidden = false;
  } else if (!state.moved) {
    say(t.msgSame, "bad");
  } else {
    say(t.msgBad(ov.total), "bad");
  }
}

export function initLab(container, language = "zh") {
  lang = language;
  const t = S(lang).lab;
  container.innerHTML = `
    <div class="section-head is-stacked">
      <div>
        <p class="eyebrow">${t.eyebrow}</p>
        <h2>${t.title}</h2>
      </div>
    </div>
    <p class="lab-intro">${t.intro}</p>
    <div class="lab-grid">
      <div class="lab-board"></div>
      <div class="lab-side">
        <p class="lab-hint">${t.hints}</p>
        <div class="metrics-row"></div>
        <p class="lab-msg"></p>
        <div class="lab-actions">
          <button class="primary" data-act="check">${t.check}</button>
          <button data-act="reset">${t.reset}</button>
        </div>
        <div class="lab-follow" hidden>
          <p class="q"><b>${t.followTag}</b> ${t.followQ}</p>
          <button data-act="follow">${t.followBtn}</button>
          <p class="a" hidden>${t.followA}</p>
        </div>
        <div class="legend">
          ${NL.map((n) => `<span><i style="background:${color.net[n.id]}"></i>${n.from}→${n.to}</span>`).join("")}
          <span><i style="background:${color.over}"></i>${t.legend[2]}</span>
        </div>
      </div>
    </div>`;

  root = container;
  container.querySelector(".lab-board").replaceChildren(buildSvg());
  draw();
  say(t.msgStart);

  container.addEventListener("click", (e) => {
    const act = e.target.dataset?.act;
    if (act === "check") check();
    if (act === "reset") {
      state.bends = { ...DEFAULT_BENDS };
      state.checked = false;
      state.moved = false;
      container.querySelector(".lab-follow").hidden = true;
      draw();
      say(S(lang).lab.msgStart);
    }
    if (act === "follow") {
      container.querySelector(".lab-follow .a").hidden = false;
      e.target.disabled = true;
    }
  });
}

export function setLabLang(language) {
  lang = language;
  if (root) initLab(root, language);
}
