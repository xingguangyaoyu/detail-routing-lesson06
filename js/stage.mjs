// Film renderer for detail-routing-lesson06. A pure function of the audio clock:
// every visual step hangs on the measured time of the phrase that explains it.
//
// Each scene gets its own composition. The earlier build reused one 12×8 grid in
// five scenes, so nothing moved on screen except colours; the point of this file
// is that the shape of the picture changes with the argument.
//
// One model (dr-model.mjs) drives the film, the in-frame trial and the lab.

import {
  T, NETS, TL, NL, TS, NS, CAP, BEND_MIN, BEND_MAX,
  pathSegs, usageMap, overflow, columnSpans, DEFAULT_BENDS, crossFrac,
  SEARCH_BENDS, SEARCH_FIX,
} from "./dr-model.mjs";

const W = 12, H = 8;

const INK = "#ece8dc";
const MUTED = "#8fa8a2";
const GRID = "#244046";
const TEAL = "#87c6b1";
const GOLD = "#e2d2aa";
const BLUE = "#9fb8e0";
const RED = "#db7b72";
const IDLE = "#33525a";
const PANEL = "#122c33";
const BG = "#0d2025";

const NETC = { n1: TEAL, n2: GOLD, n3: BLUE, s1: TEAL, s2: GOLD, s3: BLUE, s4: "#c3a6d8" };
// A track carrying three nets is a bundle: draw each strand a hair off centre so
// the crowding is visible instead of three lines landing on the same pixels.
const OFF = { n1: -2.7, n2: 0, n3: 2.7, s1: -4.2, s2: -1.4, s3: 1.4, s4: 4.2 };

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const r2 = (v) => Math.round(v * 100) / 100;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));

/** A drawing window: unit coordinates in, canvas pixels out. */
function view(x0, sc, bottom) {
  const v = { x0, sc, bottom };
  v.sx = (x) => x0 + x * sc;
  v.sy = (y) => bottom - y * sc;
  return v;
}

const G = view(92, 40, 384);        // the 12 × 8 chip (caption sits below 470)
const TT = view(170, 40, 360);      // the 4 × 2 GCell map, balanced against the lens
const TV = view(-128, 60, 432);     // track window, unit x = 4..9
const OV = view(84, 46, 430);       // the same chip, cropped to the wired part

const L = {
  coarse: "上一课：GCell 之间的一条边",
  coarseSub: "一条边能过多几条线，超了怎么记",
  edge: "cap = 2",
  zoomNote: "同一个格子，放大之后",
  lensNote: "往下切一层：每一层、每一根轨道",
  ruler: "问题没变，尺子变小了",
  scaleCell: "1 格 = 3 个单位宽",
  scaleTrack: "1 道 = 1 个单位",
  dots: "格点：线只能落在这些点上",
  m1: "M1 只走水平",
  m2: "M2 只走垂直",
  unit: "一条轨道 = 相邻格点之间的一段",
  unitShort: "1 段",
  via: "拐弯 = 换层 = via",
  whole: "一段 M1 + 一段 M2",
  fromA: "从 A 来",
  pinNote: "A→F　C→D　B→E",
  ask: "第 6 列，被几条 net 走过？",
  bars: "第 6 列逐段 usage",
  notFit: "排不下",
  overName: "红色这段 = 排不下的条数，叫溢出",
  capLine: "cap 2",
  bottomUp: "从下往上数",
  cross: "3 个单位宽，两头各留 0.5",
  crossFit: "正好并排 2 根 → cap = 2",
  total: "总溢出",
  max: "最大溢出",
  count: "超标轨道",
  sameTotal: "总数都是 3，分布不一样",
  peak: "全压在一根上",
  spread: "摊在三根上",
  before: "原方案",
  after: "错开之后",
  shiftNote: "只动这一条：C→D，第 6 列 → 第 5 列",
  dragHint: "拖这条竖线",
  zeroNote: "用满，不溢出",
  lesson: "不是少走线，是把线错开",
  newPins: "换一组端子，同一种图",
  goal: "目标：总溢出 0",
  nowTotal: "现在",
  handoffHint: "三条竖线都能拖",
  lookFirst: "先看哪几段在堵，再决定动哪一条",
  qMark: "?",
  scaleEdge: "一条 GCell 边（示意）",
  scaleSpan: "30 µm",
  scalePitch: "每 10 根画一道 · 这一屏代表 750 根",
  scaleCount: "根轨道",
  scaleFormula: "cap = ⌊ (L + s) / (w + s) ⌋",
  scalePlug: "= ⌊ (30000 + 20) / (20 + 20) ⌋",
  scaleCommon: "GCell 常见",
  scaleCommonV: "10 根 / 20 根",
  scaleCourse: "本课",
  scaleCourseV: "3 个单位  →  cap 2",
  scaleM4: "M4 同一条边",
  scaleM4V: "pitch 80 nm  →  375",
  scaleSame: "同一个式子，缩小的版本",
  iterLabel: "迭代",
  totalLabel: "总溢出",
  costTitle: "重走时的代价",
  costFormula: "cost = (b + h) × p",
  costP: "p 拥挤度 = usage / cap",
  costH: "h 历史代价（每轮累加）",
  ripTag: "拆掉重走",
  colNow: "当前这一版：",
};

/* ---------------- primitives ---------------- */

function frame() {
  return `<rect x="0" y="0" width="960" height="540" fill="${BG}"/>`;
}

function grid(g, opts = {}) {
  const op = opts.opacity == null ? 1 : opts.opacity;
  // x1/x2 crop the window: the overflow scene only needs the part the wires reach,
  // otherwise half the chip is an empty rectangle.
  const x1 = opts.x1 == null ? 0 : opts.x1;
  const x2 = opts.x2 == null ? W : opts.x2;
  let out = `<g opacity="${r2(op)}">`;
  for (let x = x1; x <= x2; x++)
    out += `<line x1="${g.sx(x)}" y1="${g.sy(0)}" x2="${g.sx(x)}" y2="${g.sy(H)}" stroke="${GRID}" stroke-width="1"/>`;
  for (let y = 0; y <= H; y++)
    out += `<line x1="${g.sx(x1)}" y1="${g.sy(y)}" x2="${g.sx(x2)}" y2="${g.sy(y)}" stroke="${GRID}" stroke-width="1"/>`;
  out += `</g>`;
  out += `<rect x="${g.sx(x1)}" y="${g.sy(H)}" width="${(x2 - x1) * g.sc}" height="${H * g.sc}" fill="none" stroke="#5b7c80" stroke-width="1.6"/>`;
  if (opts.labels !== false) {
    out += `<g font-size="10.5" fill="${MUTED}" font-family="ui-monospace,Consolas,monospace">`;
    for (let x = x1; x <= x2; x += 2) out += `<text x="${g.sx(x)}" y="${g.sy(0) + 16}" text-anchor="middle">${x}</text>`;
    for (let y = 0; y <= H; y += 2) out += `<text x="${g.sx(x1) - 9}" y="${g.sy(y) + 4}" text-anchor="end">${y}</text>`;
    out += `</g>`;
  }
  return out;
}

function dots(g, opacity = 1) {
  let out = `<g opacity="${r2(opacity)}" fill="#7e9a95">`;
  for (let x = 0; x <= W; x++) for (let y = 0; y <= H; y++)
    out += `<circle cx="${g.sx(x)}" cy="${g.sy(y)}" r="1.8"/>`;
  return out + `</g>`;
}

/** Terminal dot + letter. Labels carry a halo so a route cannot erase them. */
function pin(g, id, pins, opacity = 1, opts = {}) {
  const [x, y] = pins[id];
  const col = opts.color || INK;
  // Two terminals can share a column (D, E and F do). Put each letter on the
  // outside of the figure instead of above the dot, so they cannot stack.
  const right = x > W / 2;
  const lx = right ? g.sx(x) + 15 : g.sx(x) - 15;
  return `<g opacity="${r2(opacity)}">
    <circle cx="${g.sx(x)}" cy="${g.sy(y)}" r="7" fill="${col}"/>
    <circle cx="${g.sx(x)}" cy="${g.sy(y)}" r="12" fill="none" stroke="${col}" stroke-width="1" opacity="0.22"/>
    <text x="${lx}" y="${g.sy(y) + 5}" font-size="13" font-weight="700" fill="${INK}" text-anchor="${right ? "start" : "end"}">${esc(id)}</text>
  </g>`;
}

function segLine(g, seg, color, width, opts = {}) {
  const dash = opts.dash ? ` stroke-dasharray="${opts.dash}"` : "";
  const cap = opts.cap || "round";
  const dx = opts.dx || 0, dy = opts.dy || 0;
  if (seg.layer === "M1")
    return `<line x1="${r2(g.sx(seg.x1) + dx)}" y1="${r2(g.sy(seg.y) + dy)}" x2="${r2(g.sx(seg.x2) + dx)}" y2="${r2(g.sy(seg.y) + dy)}" stroke="${color}" stroke-width="${width}" stroke-linecap="${cap}"${dash}/>`;
  return `<line x1="${r2(g.sx(seg.x) + dx)}" y1="${r2(g.sy(seg.y1) + dy)}" x2="${r2(g.sx(seg.x) + dx)}" y2="${r2(g.sy(seg.y2) + dy)}" stroke="${color}" stroke-width="${width}" stroke-linecap="${cap}"${dash}/>`;
}

function via(g, x, y, color = GOLD, r = 5.5) {
  return `<g><circle cx="${g.sx(x)}" cy="${g.sy(y)}" r="${r}" fill="${BG}" stroke="${color}" stroke-width="2.2"/>
    <circle cx="${g.sx(x)}" cy="${g.sy(y)}" r="1.8" fill="${color}"/></g>`;
}

/** Every routed segment, coloured by net and by overflow. */
function routes(g, bends, pins, nets, opts = {}) {
  const map = usageMap(bends, nets, pins);
  let out = "";
  nets.forEach((net, i) => {
    const on = opts.netOn ? opts.netOn(i) : 1;
    if (on <= 0) return;
    const c = opts.mono ? IDLE : NETC[net.id];
    for (const seg of pathSegs(net, bends[net.id], pins)) {
      const rec = map.get(seg.key);
      const over = rec && rec.usage > CAP && !opts.plain;
      out += `<g opacity="${r2(on)}">${segLine(g, seg, over ? RED : c, over ? 7 : 4.6, { opacity: opts.dim ? 0.4 : 1, dash: opts.dash, dx: OFF[net.id], dy: OFF[net.id] })}</g>`;
    }
    const a = pins[net.from], b = pins[net.to];
    if (a[1] !== b[1]) out += `<g opacity="${r2(on)}">${via(g, bends[net.id], a[1], opts.mono ? IDLE : c)}</g>`;
  });
  return out;
}

/** Draw a net the way a pen draws it: segment by segment along the path, with
 *  `u` the fraction of the way already travelled. The line therefore arrives
 *  from one end instead of fading in whole.
 *  Returns the drawing and the pen tip, so a dot can ride at the head. */
function netRoute(g, net, pins, bend, u, color, opts = {}) {
  const segs = pathSegs(net, bend, pins);
  if (!segs.length || u <= 0) return { out: "", head: null };
  const w = opts.width ?? 4.6;
  const dx = opts.dx || 0, dy = opts.dy || 0;
  const n = segs.length, phase = clamp01(u) * n;
  let out = "", head = null;
  for (let k = 0; k < n; k++) {
    const local = clamp01(phase - k);
    if (local <= 0) break;
    const s = segs[k];
    const c = (opts.layerColors && opts.layerColors[s.layer]) || color;
    if (s.layer === "M1") {
      const x1 = g.sx(s.x1), x2 = g.sx(s.x1 + (s.x2 - s.x1) * local);
      out += `<line x1="${r2(x1 + dx)}" y1="${r2(g.sy(s.y) + dy)}" x2="${r2(x2 + dx)}" y2="${r2(g.sy(s.y) + dy)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
      head = [s.x1 + (s.x2 - s.x1) * local, s.y];
    } else {
      const y1 = g.sy(s.y1), y2 = g.sy(s.y1 + (s.y2 - s.y1) * local);
      out += `<line x1="${r2(g.sx(s.x) + dx)}" y1="${r2(y1 + dy)}" x2="${r2(g.sx(s.x) + dx)}" y2="${r2(y2 + dy)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
      head = [s.x, s.y1 + (s.y2 - s.y1) * local];
    }
  }
  if (opts.tip && head && u < 0.999)
    out += `<circle cx="${r2(g.sx(head[0]) + dx)}" cy="${r2(g.sy(head[1]) + dy)}" r="${opts.tipR || 4.2}" fill="${color}"/>`;
  return { out, head };
}

/** A route drawn as one polyline with a fractional bend column, so the vertical
 *  can slide from one column to the next instead of jumping. */
function floatRoute(g, net, pins, bendF, color, opts = {}) {
  const a = pins[net.from], b = pins[net.to];
  const w = opts.width ?? 4.6;
  const dx = opts.dx || 0, dy = opts.dy || 0;
  const dash = opts.dash ? ` stroke-dasharray="${opts.dash}"` : "";
  const pt = (x, y) => `${r2(g.sx(x))} ${r2(g.sy(y))}`;
  const parts = [];
  // horizontal on the source row, vertical at the bend, horizontal on the far row
  if (a[0] !== bendF) parts.push(`<line x1="${r2(g.sx(a[0]) + dx)}" y1="${r2(g.sy(a[1]) + dy)}" x2="${r2(g.sx(bendF) + dx)}" y2="${r2(g.sy(a[1]) + dy)}" stroke="${color}" stroke-width="${w}" stroke-linecap="round"${dash}/>`);
  if (a[1] !== b[1]) parts.push(`<line x1="${r2(g.sx(bendF) + dx)}" y1="${r2(g.sy(a[1]) + dy)}" x2="${r2(g.sx(bendF) + dx)}" y2="${r2(g.sy(b[1]) + dy)}" stroke="${opts.vColor || color}" stroke-width="${w}" stroke-linecap="round"${dash}/>`);
  if (bendF !== b[0]) parts.push(`<line x1="${r2(g.sx(bendF) + dx)}" y1="${r2(g.sy(b[1]) + dy)}" x2="${r2(g.sx(b[0]) + dx)}" y2="${r2(g.sy(b[1]) + dy)}" stroke="${color}" stroke-width="${w}" stroke-linecap="round"${dash}/>`);
  if (a[1] !== b[1]) parts.push(via(g, bendF, a[1], opts.vColor || color, 5));
  return parts.join("");
}

/** Grow an existing path from its first point. Works on any <path>, so the
 *  decorative wires in the opening can draw themselves without knowing lengths. */
function growPath(d, u, color, width, opacity = 1) {
  const k = clamp01(u);
  if (k <= 0) return "";
  return `<path d="${d}" pathLength="100" fill="none" stroke="${color}" stroke-width="${width}"
    stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="100"
    stroke-dashoffset="${r2(100 * (1 - k))}" opacity="${r2(opacity)}"/>`;
}

/** Usage bars for one bend column, aligned with the grid rows.
 *  `opts.netOn(i, span)` returns 0..1, so a bar can fill as a line passes it.
 *  `opts.rows` overrides the geometry with explicit {y, vis} pairs, which is how
 *  the shift scene morphs one set of bars into another. */
function usageBars(g, bends, pins, nets, base, unit, opts = {}) {
  const map = usageMap(bends, nets, pins);
  const spans = columnSpans(map, 6, 1, 7).slice().reverse(); // bottom row first
  const weight = (id, s) => {
    if (!opts.netOn) return 1;
    const i = nets.findIndex((n) => n.id === id);
    return i < 0 ? 1 : opts.netOn(i, s);
  };
  const rows = opts.rows || spans.map((s) => ({
    y: s.y,
    vis: s.nets.reduce((a, id) => a + weight(id, s), 0),
  }));
  let out = `<g font-family="ui-monospace,Consolas,monospace">`;
  for (const s of rows) {
    const y = g.sy(s.y + 0.5);
    const vis = s.vis;
    if (vis <= 0.001) continue;
    const w = Math.max(0, vis * unit);
    const over = vis > CAP + 0.01;
    const col = opts.mono ? "#5b7c84" : over && opts.flagOver ? RED : TEAL;
    out += `<rect x="${base}" y="${r2(y - 9)}" width="${r2(w)}" height="18" rx="3" fill="${col}" opacity="${r2(0.22 + 0.2 * (vis / 3))}"/>`;
    out += `<rect x="${base}" y="${r2(y - 9)}" width="${r2(w)}" height="18" rx="3" fill="none" stroke="${col}" stroke-width="1.1" opacity="0.7"/>`;
    if (opts.labels !== false)
      out += `<text x="${base - 10}" y="${r2(y + 4)}" text-anchor="end" font-size="11" fill="${MUTED}">${s.y}–${s.y + 1}</text>`;
    if (opts.numbers) out += `<text x="${r2(base + w + 9)}" y="${r2(y + 4)}" font-size="13" font-weight="600" fill="${over ? RED : INK}">${Math.round(vis)}</text>`;
  }
  // capacity line, only where the reader has to compare against it
  if (opts.capLine) {
    out += `<line x1="${base + CAP * unit}" y1="${g.sy(1) + 4}" x2="${base + CAP * unit}" y2="${g.sy(6) - 4}" stroke="${GOLD}" stroke-width="1.2" stroke-dasharray="4 4" opacity="0.8"/>`;
    out += `<text x="${base + CAP * unit + 6}" y="${g.sy(6) - 6}" font-size="10.5" fill="${GOLD}">${esc(L.capLine)}</text>`;
  }
  return out + `</g>`;
}

function bigNumber(x, y, label, value, opts = {}) {
  const n = Math.round(value);   // callers pass a float so the digit can count down
  return `<g opacity="${r2(opts.opacity == null ? 1 : opts.opacity)}">
    <text x="${x}" y="${y}" font-size="10.5" letter-spacing="1.6" fill="${MUTED}" font-family="ui-monospace,Consolas,monospace">${esc(label)}</text>
    <text x="${x}" y="${y + 30}" font-size="32" font-weight="500" fill="${n > 0 ? RED : TEAL}" font-family="ui-monospace,Consolas,monospace">${n}</text>
  </g>`;
}

/* ---------------- 1. inherit: the ruler shrinks ---------------- */

function sceneInherit(time, cues) {
  const p = (k, d = 0.7) => clamp01((time - (cues[k] ?? -99)) / d);
  const zoom = ease(p("zoom", 1.2));
  const ruler = p("ruler", 0.7);
  // No fade-up on this scene: the poster frame has to show the map, otherwise the
  // page opens on an empty dark panel. The opening still reads as "a layout being
  // wired", because the nets below draw themselves one after another.
  const start = 1;
  // while the lens is the subject, the map steps back; it returns for the ruler
  const mapDim = 1 - 0.62 * zoom * (1 - clamp01((ruler - 0.1) / 0.8));
  let out = frame();

  // the previous lesson's object: a 4 × 2 map of GCell edges, already routed
  out += `<g opacity="${r2(start * mapDim)}">`;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
    const cx0 = TT.sx(3 * i), cy0 = TT.sy(4 * j + 4), cw = 3 * TT.sc, ch = 4 * TT.sc;
    out += `<rect x="${cx0}" y="${cy0}" width="${cw}" height="${ch}" fill="${(i + j) % 2 ? PANEL : "#16333c"}" stroke="${GRID}" stroke-width="1.2"/>`;
    // standard-cell rows, so the map reads as a layout and not as empty tiles
    for (let r = 1; r < 8; r++) {
      out += `<line x1="${cx0 + 6}" y1="${cy0 + (ch / 8) * r}" x2="${cx0 + cw - 6}" y2="${cy0 + (ch / 8) * r}" stroke="#1d4148" stroke-width="1" opacity="0.9"/>`;
    }
  }
  // nets already routed; three of them cross the edge between cells (1,0) and (2,0).
  // They draw themselves one after another, so the opening is a layout still being
  // wired rather than a picture that fades up.
  const nets = [
    [[0.2, 6.8], [6, 6.8], [6, 4.6], [11.8, 4.6]],
    [[0.2, 1.2], [6, 1.2], [11.8, 1.2]],
    [[0.2, 2.2], [6, 2.2], [6, 2.6], [11.8, 2.6]],
    [[0.2, 4.2], [4, 4.2], [4, 5.6], [11.8, 5.6]],
    [[7, 0.2], [7, 7.8]],
    [[9, 0.2], [9, 3.2], [11.8, 3.2]],
  ];
  nets.forEach((pts, i) => {
    const d = pts.map((q, k) => `${k ? "L" : "M"} ${r2(TT.sx(q[0]))} ${r2(TT.sy(q[1]))}`).join(" ");
    const u = clamp01((time - (0.5 + i * 0.26)) / 0.62);
    out += growPath(d, u, "#7e9a95", i < 3 ? 3.4 : 2.2, i < 3 ? 0.85 : 0.4);
  });
  // the crowded GCell edge draws last, upward, and stops being a hairline
  const edgeU = clamp01((time - 2.3) / 0.7);
  out += `<line x1="${TT.sx(6)}" y1="${TT.sy(4)}" x2="${TT.sx(6)}" y2="${r2(TT.sy(4) - (TT.sy(4) - TT.sy(0)) * edgeU)}" stroke="${GOLD}" stroke-width="4.5" stroke-linecap="round" opacity="${r2(start)}"/>`;
  out += `<text x="${TT.sx(0)}" y="${TT.sy(0) + 32}" font-size="13" fill="${MUTED}">${esc(L.coarse)}</text>`;
  out += `<text x="${TT.sx(0)}" y="${TT.sy(0) + 52}" font-size="11.5" fill="${MUTED}" opacity="0.8">${esc(L.coarseSub)}</text>`;
  const countFade = clamp01((time - 4.2) / 0.6);
  const ovFade = clamp01((time - 6.2) / 0.6);
  out += `<g opacity="${r2(countFade)}" font-family="ui-monospace,Consolas,monospace">
    <text x="${TT.sx(6) + 10}" y="${TT.sy(0) + 4}" font-size="12" fill="${GOLD}">3 条</text>
    <text x="${TT.sx(6) + 10}" y="${TT.sy(0) + 22}" font-size="11" fill="${MUTED}">cap 2</text>
  </g>`;
  if (ovFade > 0)
    out += `<g opacity="${r2(ovFade)}" font-family="ui-monospace,Consolas,monospace">
      <text x="${TT.sx(6) + 10}" y="${TT.sy(0) + 40}" font-size="11" fill="${RED}">多 1 条</text>
    </g>`;
  out += `</g>`;

  // a lens grows out of one cell and shows the same chip at track scale
  if (zoom > 0.001) {
    // the lens takes in half a unit around the cell, so its corner points are not
    // sliced by the clip edge, and draws the cell border inside
    const pad = 0.5 * TT.sc;
    const src = { x: TT.sx(3) - pad, y: TT.sy(4) - pad, w: 3 * TT.sc + 2 * pad, h: 4 * TT.sc + 2 * pad };
    const dst = { x: 686, y: 44, w: 254, h: 360 };
    const lens = {
      x: src.x + (dst.x - src.x) * zoom,
      y: src.y + (dst.y - src.y) * zoom,
      w: src.w + (dst.w - src.w) * zoom,
      h: src.h + (dst.h - src.h) * zoom,
    };
    const k = lens.w / src.w;
    out += `<defs><clipPath id="lensClip"><rect x="${r2(lens.x)}" y="${r2(lens.y)}" width="${r2(lens.w)}" height="${r2(lens.h)}"/></clipPath></defs>`;
    out += `<g clip-path="url(#lensClip)"><rect x="${r2(lens.x)}" y="${r2(lens.y)}" width="${r2(lens.w)}" height="${r2(lens.h)}" fill="#0b1c21"/>`;
    out += `<g transform="translate(${r2(lens.x - k * src.x)} ${r2(lens.y - k * src.y)}) scale(${r2(k)})">`;
    for (let x = 0; x <= W; x++) for (let y = 0; y <= H; y++)
      out += `<circle cx="${TT.sx(x)}" cy="${TT.sy(y)}" r="2.2" fill="#a9bab3"/>`;
    // The two layers arrive one after the other, row by row, so "切到每一层、
    // 每一根轨道" has something to look at instead of a static lattice.
    const uRow = clamp01((time - (cues.layers ?? 1e9)) / 2.6);
    const uCol = clamp01((time - (cues.tracks ?? 1e9)) / 2.6);
    for (let y = 0; y <= H; y++) {
      const t = clamp01((uRow * 9 - y) / 1.4);
      if (t <= 0) continue;
      out += `<line x1="${TT.sx(3)}" y1="${TT.sy(y)}" x2="${r2(TT.sx(3) + 3 * TT.sc * t)}" y2="${TT.sy(y)}" stroke="${TEAL}" stroke-width="1" stroke-dasharray="5 6" opacity="0.35"/>`;
    }
    for (let x = 3; x <= 6; x++) {
      const t = clamp01((uCol * 4 - (x - 3)) / 1.4);
      if (t <= 0) continue;
      out += `<line x1="${TT.sx(x)}" y1="${TT.sy(4)}" x2="${TT.sx(x)}" y2="${r2(TT.sy(4) - 4 * TT.sc * t)}" stroke="${GOLD}" stroke-width="1" stroke-dasharray="5 6" opacity="0.32"/>`;
    }
    // which track will the wire take? three candidates step by, then one stays
    const cand = [[3, 0.0], [2, 1.7], [1, 3.2]];
    for (const [cy, off] of cand) {
      const on = clamp01((time - ((cues.tracks ?? 1e9) + 2.0 + off)) / 0.5);
      if (on <= 0) continue;
      const landed = clamp01(1 - (time - (cues.land ?? 1e9)) / 0.5);
      const stay = (cy === 1 ? 1 : clamp01(1 - (time - ((cues.tracks ?? 1e9) + 2.0 + off + 1.4)) / 0.6)) * landed;
      if (stay <= 0) continue;
      out += `<g opacity="${r2(on * stay)}"><rect x="${TT.sx(3)}" y="${r2(TT.sy(cy) - 5)}" width="${3 * TT.sc}" height="10" fill="${GOLD}" opacity="0.16"/>
        <line x1="${TT.sx(3)}" y1="${TT.sy(cy)}" x2="${TT.sx(6)}" y2="${TT.sy(cy)}" stroke="${GOLD}" stroke-width="2.4" opacity="0.75"/></g>`;
    }
    // and then a wire actually lands on one of them
    const land = clamp01((time - (cues.land ?? 1e9)) / 1.9);
    if (land > 0) {
      const r2g = netRoute(TT, { from: "S", to: "E" }, { S: [3, 1], E: [6, 3] }, 5, land, TEAL,
        { width: 5, layerColors: { M2: GOLD }, tip: true, tipR: 4 });
      out += r2g.out;
    }
    out += `<rect x="${TT.sx(3)}" y="${TT.sy(4)}" width="${3 * TT.sc}" height="${4 * TT.sc}" fill="none" stroke="${GOLD}" stroke-width="1" stroke-dasharray="6 5" opacity="0.7"/>`;
    out += `</g></g>`;
    out += `<rect x="${r2(lens.x)}" y="${r2(lens.y)}" width="${r2(lens.w)}" height="${r2(lens.h)}" fill="none" stroke="${GOLD}" stroke-width="1.6" opacity="${r2(0.5 + 0.5 * zoom)}"/>`;
    // a dashed tie from the cell to its enlarged copy, so the lens reads as a zoom
    out += `<line x1="${r2(src.x + src.w)}" y1="${r2(src.y)}" x2="${r2(lens.x)}" y2="${r2(lens.y)}" stroke="${GOLD}" stroke-width="1" stroke-dasharray="3 5" opacity="${r2(0.45 * (1 - zoom))}"/>`;
    if (zoom > 0.55)
      out += `<text x="${r2(lens.x) + 10}" y="${r2(lens.y) + 18}" font-size="11.5" fill="${MUTED}" opacity="${r2((zoom - 0.55) / 0.45)}">${esc(L.lensNote)}</text>`;

    // the ruler: one cell against one track, at the lens's own scale. The labels
    // sit under their brackets so nothing runs into the right edge.
    if (ruler > 0) {
      const unit = k * TT.sc;                       // one grid unit inside the lens
      const gb = ease(clamp01((ruler - 0.1) / 0.9));
      const bx = r2(lens.x), by1 = r2(lens.y + lens.h + 18), by2 = r2(by1 + 34);
      const tick = (x, y) => `<line x1="${r2(x)}" y1="${r2(y - 5)}" x2="${r2(x)}" y2="${r2(y + 5)}" stroke-width="1.5"/>`;
      out += `<g opacity="${r2(clamp01(ruler * 2))}">
        <g stroke="${GOLD}" fill="none">
          <line x1="${bx}" y1="${by1}" x2="${r2(bx + 3 * unit * gb)}" y2="${by1}" stroke-width="2.2" stroke-linecap="round"/>
          <g stroke="${GOLD}">${tick(bx, by1)}</g>
          <g stroke="${GOLD}" opacity="${r2(gb)}">${tick(bx + 3 * unit, by1)}</g>
        </g>
        <text x="${r2(bx + 1.5 * unit)}" y="${r2(by1 - 10)}" font-size="11" fill="${GOLD}" text-anchor="middle">${esc(L.scaleCell)}</text>
        <g stroke="${TEAL}" fill="none">
          <line x1="${bx}" y1="${by2}" x2="${r2(bx + unit * gb)}" y2="${by2}" stroke-width="2.2" stroke-linecap="round"/>
          <g stroke="${TEAL}">${tick(bx, by2)}</g>
          <g stroke="${TEAL}" opacity="${r2(gb)}">${tick(bx + unit, by2)}</g>
        </g>
        <text x="${r2(bx + unit / 2)}" y="${r2(by2 + 14)}" font-size="11" fill="${TEAL}" text-anchor="middle">${esc(L.scaleTrack)}</text>
      </g>`;
    }
  }

  return out;
}

/* ---------------- 2. track: one GCell, enlarged ---------------- */

function sceneTrack(time, cues) {
  const p = (k, d = 0.7) => clamp01((time - (cues[k] ?? -99)) / d);
  const g = p("grid", 0.7), layers = p("layers", 0.7);
  const unit = p("unit", 0.7), whole = p("whole", 0.7);
  let out = frame();

  // window frame + unit lattice
  for (let x = 4; x <= 9; x++)
    out += `<line x1="${TV.sx(x)}" y1="${TV.sy(0)}" x2="${TV.sx(x)}" y2="${TV.sy(6)}" stroke="${GRID}" stroke-width="1" opacity="${r2(0.4 + 0.6 * g)}"/>`;
  for (let y = 0; y <= 6; y++)
    out += `<line x1="${TV.sx(4)}" y1="${TV.sy(y)}" x2="${TV.sx(9)}" y2="${TV.sy(y)}" stroke="${GRID}" stroke-width="1" opacity="${r2(0.4 + 0.6 * g)}"/>`;
  out += `<g fill="#8fa8a2" opacity="${r2(g)}">`;
  for (let x = 4; x <= 9; x++) for (let y = 0; y <= 6; y++)
    out += `<circle cx="${TV.sx(x)}" cy="${TV.sy(y)}" r="3"/>`;
  out += `</g>`;
  out += `<g font-size="10.5" fill="${MUTED}" font-family="ui-monospace,Consolas,monospace" opacity="${r2(g)}">`;
  for (let x = 4; x <= 9; x++) out += `<text x="${TV.sx(x)}" y="${TV.sy(0) + 18}" text-anchor="middle">${x}</text>`;
  for (let y = 0; y <= 6; y += 2) out += `<text x="${TV.sx(4) - 12}" y="${TV.sy(y) + 4}" text-anchor="end">${y}</text>`;
  out += `</g>`;
  out += `<text x="${TV.sx(4)}" y="${TV.sy(6) - 24}" font-size="12" fill="${MUTED}" opacity="${r2(g)}">${esc(L.dots)}</text>`;

  // layer guides
  if (layers > 0) {
    for (let y = 0; y <= 6; y++)
      out += `<line x1="${TV.sx(4)}" y1="${TV.sy(y)}" x2="${TV.sx(9)}" y2="${TV.sy(y)}" stroke="${TEAL}" stroke-width="1.4" stroke-dasharray="5 6" opacity="${r2(0.5 * layers)}"/>`;
    for (let x = 4; x <= 9; x++)
      out += `<line x1="${TV.sx(x)}" y1="${TV.sy(0)}" x2="${TV.sx(x)}" y2="${TV.sy(6)}" stroke="${GOLD}" stroke-width="1.4" stroke-dasharray="5 6" opacity="${r2(0.5 * clamp01((layers - 0.35) * 1.6))}"/>`;
  }

  // one track, singled out: the two unit segments grow out of their left/bottom end
  if (unit > 0) {
    // the unit is one filled band; it fades once the pen starts drawing along the
    // same span, so the two never stack into one wrong-looking wire
    const gu = clamp01((time - cues.unit) / 0.55);
    const k = unit * (1 - clamp01((time - (cues.via ?? 1e9)) / 0.45));
    if (k > 0.01) {
      out += `<g opacity="${r2(k)}">
        <rect x="${TV.sx(5)}" y="${TV.sy(1) - 13}" width="${r2(TV.sc * gu)}" height="26" rx="4" fill="${TEAL}" opacity="0.16" stroke="${TEAL}" stroke-width="1.2" stroke-dasharray="4 4"/>
        <line x1="${TV.sx(5)}" y1="${TV.sy(1)}" x2="${r2(TV.sx(5) + TV.sc * gu)}" y2="${TV.sy(1)}" stroke="${TEAL}" stroke-width="7" stroke-linecap="round"/>
        <rect x="${TV.sx(6) - 13}" y="${r2(TV.sy(2) - TV.sc * gu)}" width="26" height="${r2(TV.sc * gu)}" rx="4" fill="${GOLD}" opacity="0.16" stroke="${GOLD}" stroke-width="1.2" stroke-dasharray="4 4"/>
        <line x1="${TV.sx(6)}" y1="${TV.sy(2)}" x2="${TV.sx(6)}" y2="${r2(TV.sy(2) - TV.sc * gu)}" stroke="${GOLD}" stroke-width="7" stroke-linecap="round"/>
        <text x="${TV.sx(5) + 4}" y="${TV.sy(1) - 20}" font-size="12.5" fill="${TEAL}" font-family="ui-monospace,Consolas,monospace">${esc(L.unitShort)}</text>
      </g>`;
    }
  }

  // the corner: a pen runs one M1 track, changes layer at the via, runs one M2 track
  const pen = clamp01((time - (cues.via ?? 1e9)) / 1.6);
  if (pen > 0) {
    const r = netRoute(TV, { from: "S", to: "E" }, { S: [4, 1], E: [6, 5] }, 6, pen, TEAL,
      { width: 6, layerColors: { M2: GOLD }, tip: true, tipR: 5 });
    out += r.out;
    const at = clamp01((pen - 2 / 6) / 0.22);   // the via lands when the pen reaches it
    if (at > 0) {
      const cx = TV.sx(6), cy = TV.sy(1), k = 0.6 + 0.4 * at;
      out += `<g opacity="${r2(at)}" transform="translate(${r2(cx)} ${r2(cy)}) scale(${r2(k)}) translate(${r2(-cx)} ${r2(-cy)})">
        <circle cx="${r2(cx)}" cy="${r2(cy)}" r="7" fill="${BG}" stroke="${TEAL}" stroke-width="2.5"/>
        <circle cx="${r2(cx)}" cy="${r2(cy)}" r="2.4" fill="${TEAL}"/></g>`;
    }
  }
  if (whole > 0) {
    out += `<g opacity="${r2(whole)}">${pin(TV, "F", T, 1)}${via(TV, 6, 1, INK, 4)}
      <text x="${TV.sx(6) + 16}" y="${TV.sy(1) + 22}" font-size="12" fill="${MUTED}">${esc(L.via)}</text>
      <text x="${TV.sx(4) - 6}" y="${TV.sy(1) - 16}" font-size="11.5" fill="${TEAL}" text-anchor="end">${esc(L.fromA)}</text>
    </g>`;
  }

  // right-hand notes: one line per layer, no paragraph
  const nx = 470;
  out += `<g opacity="${r2(layers)}">
    <rect x="${nx}" y="120" width="10" height="10" fill="${TEAL}"/><text x="${nx + 20}" y="130" font-size="13.5" fill="${INK}">${esc(L.m1)}</text>
  </g>`;
  out += `<g opacity="${r2(clamp01((layers - 0.35) * 1.6))}">
    <rect x="${nx}" y="156" width="10" height="10" fill="${GOLD}"/><text x="${nx + 20}" y="166" font-size="13.5" fill="${INK}">${esc(L.m2)}</text>
  </g>`;
  if (unit > 0.2) {
    out += `<g opacity="${r2((unit - 0.2) / 0.8)}">
      <line x1="${nx}" y1="212" x2="${nx + 74}" y2="212" stroke="${TEAL}" stroke-width="7" stroke-linecap="round"/>
      <text x="${nx}" y="200" font-size="11" fill="${MUTED}" font-family="ui-monospace,Consolas,monospace">${esc(L.unitShort)}</text>
      <text x="${nx}" y="246" font-size="13.5" fill="${INK}">${esc(L.unit)}</text>
    </g>`;
  }
  if (whole > 0) {
    out += `<g opacity="${r2(whole)}">
      <text x="${nx}" y="300" font-size="13.5" fill="${INK}">${esc(L.whole)}</text>
    </g>`;
  }
  return out;
}

/* ---------------- 3. usage: bars fill as each net lands ---------------- */

function sceneUsage(time, cues, scene, state) {
  const p = (k, d = 0.7) => clamp01((time - (cues[k] ?? -99)) / d);
  const pinsOn = p("pins", 0.7), ask = p("ask", 0.7), nums = p("count", 0.8);
  // Each net is drawn by a pen that walks its own path; a bar fills only once the
  // pen has actually entered that span, so the counts climb with the line.
  const T0 = cues.routes ?? 1e9, TRAVEL = 1.05, GAP = 0.28;
  const started = (i) => T0 + i * (TRAVEL + GAP);
  const travel = (i) => clamp01((time - started(i)) / TRAVEL);
  const netOn = (i, span) => {
    const net = NETS[i];
    const f = crossFrac(net, DEFAULT_BENDS[net.id], span.y, T);
    return clamp01((time - (started(i) + f * TRAVEL)) / 0.25);
  };

  let out = frame() + grid(G, { opacity: 0.8 });
  out += dots(G, 0.5);

  if (ask > 0) {
    out += `<g opacity="${r2(ask * 0.4)}"><rect x="${G.sx(6) - 7}" y="${G.sy(H)}" width="14" height="${H * G.sc}" fill="${GOLD}"/></g>`;
  }

  NETS.forEach((net, i) => {
    const u = travel(i);
    if (u <= 0) return;
    const a = T[net.from], b = T[net.to];
    out += netRoute(G, net, T, DEFAULT_BENDS[net.id], u, NETC[net.id],
      { width: 4.6, tip: u < 0.999, tipR: 4.4, dx: OFF[net.id], dy: OFF[net.id] }).out;
    const turn = Math.abs(DEFAULT_BENDS[net.id] - a[0]) /
      (Math.abs(DEFAULT_BENDS[net.id] - a[0]) + Math.abs(b[1] - a[1]) || 1);
    if (u > turn - 0.02) out += via(G, DEFAULT_BENDS[net.id], a[1], NETC[net.id]);
  });

  if (pinsOn > 0) {
    for (const id of Object.keys(T)) out += pin(G, id, T, pinsOn);
    let lx = 92;
    for (const n of NETS) {
      const a = T[n.from], b = T[n.to];
      out += `<g opacity="${r2(pinsOn)}" font-family="ui-monospace,Consolas,monospace" font-size="12">
        <rect x="${lx}" y="${G.sy(0) + 34}" width="16" height="3" fill="${NETC[n.id]}"/>
        <text x="${lx + 22}" y="${G.sy(0) + 40}" fill="${MUTED}">${n.from}→${n.to}</text></g>`;
      lx += 92;
    }
  }

  // usage bars, growing with the nets that have landed. While the checkpoint
  // waits for an answer the counts are withheld: the question is to compute
  // this segment, so printing it would answer it.
  const barBase = 712, barUnit = 44;
  const thinking = state?.qPhase === "thinking";
  if (!thinking) {
    out += usageBars(G, DEFAULT_BENDS, T, NETS, barBase, barUnit, {
      numbers: nums > 0.4,
      netOn,
      capLine: ask > 0.4,
    });
  }
  out += `<g opacity="${r2(ask)}">
    <text x="${barBase}" y="${G.sy(6) - 54}" font-size="14" fill="${GOLD}" font-family="'Noto Serif SC',serif">${esc(L.ask)}</text>
  </g>`;
  if (nums > 0 && !thinking) {
    out += `<g opacity="${r2(nums)}">
      <text x="${barBase}" y="${G.sy(1) + 34}" font-size="11" fill="${MUTED}">${esc(L.bars)}</text>
      <text x="${barBase}" y="${G.sy(1) + 52}" font-size="11" fill="${BLUE}">${esc(L.bottomUp)}</text>
    </g>`;
  }

  // The third wire has nowhere to go. The part of a bar past the cap line is
  // exactly the number of wires that do not fit, so it is cut out and turned red
  // as its own object — this is the thing that gets named in the next sentence.
  const overP = p("over", 0.7);
  if (overP > 0 && !thinking) {
    const spans = columnSpans(usageMap(DEFAULT_BENDS), 6, 1, 7);
    let idx = 0;
    for (const s of spans) {
      if (s.usage <= CAP) continue;
      const k = clamp01((time - ((cues.over ?? 1e9) + idx * 0.28)) / 0.45);
      idx += 1;
      if (k <= 0) continue;
      const y = G.sy(s.y + 0.5);
      const x0 = barBase + CAP * barUnit, x1 = barBase + s.usage * barUnit;
      const pulse = 0.6 + 0.4 * Math.sin(time * 2.6 + idx * 1.2);
      out += `<g opacity="${r2(k)}">
        <rect x="${r2(x0)}" y="${r2(y - 9)}" width="${r2((x1 - x0) * k)}" height="18" rx="3" fill="${RED}" opacity="${r2(0.5 * pulse)}"/>
        <rect x="${r2(x0)}" y="${r2(y - 9)}" width="${r2((x1 - x0) * k)}" height="18" rx="3" fill="none" stroke="${RED}" stroke-width="1.2" opacity="0.85"/>
      </g>`;
    }
    const nm = p("name", 0.6);
    if (nm > 0) {
      out += `<g opacity="${r2(nm)}">
        <rect x="${barBase}" y="${G.sy(1) + 74}" width="18" height="9" rx="2" fill="${RED}" opacity="0.55"/>
        <text x="${barBase + 26}" y="${G.sy(1) + 82}" font-size="11.5" fill="${RED}">${esc(L.overName)}</text>
      </g>`;
    }
  }
  return out;
}

/* ---------------- 4. overflow: one number, three questions ---------------- */

function sceneOverflow(time, cues) {
  const p = (k, d = 0.7) => clamp01((time - (cues[k] ?? -99)) / d);
  const cap = p("cap", 0.7), why = p("why", 0.8), three = p("three", 0.8);
  const mean = p("meaning", 0.7), peak = p("peak", 0.8);
  const ov = overflow(usageMap(DEFAULT_BENDS));

  let out = frame() + grid(OV, { opacity: 0.55, labels: true, x1: 0, x2: 8 });
  out += routes(OV, DEFAULT_BENDS, T, NETS, { dim: peak < 0.2 });
  for (const id of Object.keys(T)) out += pin(OV, id, T, 0.85);

  // column six, magnified: usage over cap, segment by segment. The tags arrive
  // bottom-up, one per beat, so the eye follows the same order as the narration.
  for (const s of columnSpans(usageMap(DEFAULT_BENDS), 6, 1, 7)) {
    if (!s.usage) continue;
    const y = OV.sy(s.y + 0.5);
    const over = Math.max(0, s.usage - CAP);
    const k = clamp01((time - ((cues.cap ?? 1e9) + (4 - s.y) * 0.18)) / 0.3);
    if (k <= 0) continue;
    out += `<g opacity="${r2(k)}">`;
    out += `<text x="${OV.sx(6) + 14}" y="${y + 4}" font-size="12" font-weight="700" font-family="ui-monospace,Consolas,monospace" fill="${over ? RED : MUTED}">${s.usage}</text>`;
    if (over) out += `<text x="${OV.sx(6) + 31}" y="${y + 4}" font-size="10" font-family="ui-monospace,Consolas,monospace" fill="${RED}">溢出 ${over}</text>`;
    out += `</g>`;
  }

  // cross-section: why the capacity is two
  if (why > 0) {
    const x = 486, y = 78, unit = 56;
    out += `<g opacity="${r2(why)}">
      <rect x="${x}" y="${y}" width="${3 * unit}" height="34" fill="${PANEL}" stroke="${GRID}"/>
      <rect x="${x + 0.5 * unit + 3}" y="${y + 7}" width="${unit - 6}" height="20" rx="2" fill="${TEAL}" opacity="0.85"/>
      <rect x="${x + 1.5 * unit + 3}" y="${y + 7}" width="${unit - 6}" height="20" rx="2" fill="${TEAL}" opacity="0.85"/>
      <rect x="${x}" y="${y + 44}" width="${3 * unit}" height="14" fill="#0b1c21" stroke="${GRID}"/>
      <text x="${x}" y="${y - 12}" font-size="11.5" fill="${MUTED}">${esc(L.cross)}</text>
      <text x="${x}" y="${y + 30}" font-size="10.5" fill="${MUTED}" font-family="ui-monospace,Consolas,monospace">0.5</text>
      <text x="${x + 3 * unit}" y="${y + 30}" font-size="10.5" fill="${MUTED}" text-anchor="end" font-family="ui-monospace,Consolas,monospace">0.5</text>
      <text x="${x}" y="${y + 82}" font-size="12" fill="${GOLD}">${esc(L.crossFit)}</text>
    </g>`;
  }

  // three numbers, counting up rather than appearing whole
  if (three > 0) {
    const cu = ease(three);
    out += `<g>
      ${bigNumber(712, 112, L.total, ov.total * cu)}
      ${bigNumber(812, 112, L.max, ov.max * cu)}
      ${bigNumber(892, 112, L.count, ov.count * cu)}
    </g>`;
  }
  if (mean > 0) {
    out += `<g opacity="${r2(mean)}" font-size="11" fill="${MUTED}">
      <text x="712" y="172">整体多堵</text>
      <text x="812" y="172">最糟一根</text>
      <text x="892" y="172">几处在堵</text>
    </g>`;
  }

  // the same total, two distributions
  if (peak > 0) {
    const by = 336, unit = 32;
    out += `<g opacity="${r2(peak)}">
      <text x="486" y="${by - 18}" font-size="12.5" fill="${INK}">${esc(L.sameTotal)}</text>
      <line x1="486" y1="${by}" x2="660" y2="${by}" stroke="${GRID}"/>
      <line x1="486" y1="${by + 76}" x2="660" y2="${by + 76}" stroke="${GRID}"/>
      <text x="668" y="${by + 6}" font-size="11.5" fill="${RED}">${esc(L.peak)}</text>
    </g>`;
    // A: five nets on one track, stacked one by one
    for (let i = 0; i < 5; i++) {
      const fill = i < CAP ? TEAL : RED;
      const gb = clamp01((time - ((cues.peak ?? 1e9) + i * 0.13)) / 0.26);
      if (gb <= 0) continue;
      out += `<rect x="${486 + i * unit}" y="${by + 14}" width="${r2((unit - 4) * gb)}" height="24" rx="2" fill="${fill}" opacity="0.9"/>`;
    }
    out += `<text x="668" y="${by + 32}" font-size="11" fill="${MUTED}" font-family="ui-monospace,Consolas,monospace">max 3</text>`;
    // B: three tracks at three, filling row by row
    for (let t = 0; t < 3; t++) {
      const y = by + 48 + t * 14;
      for (let i = 0; i < 3; i++) {
        const gb = clamp01((time - ((cues.peak ?? 1e9) + 0.55 + t * 0.12 + i * 0.07)) / 0.22);
        if (gb <= 0) continue;
        out += `<rect x="${486 + i * unit}" y="${y}" width="${r2((unit - 4) * gb)}" height="10" rx="2" fill="${i < CAP ? TEAL : RED}" opacity="0.9"/>`;
      }
    }
    out += `<text x="668" y="${by + 76}" font-size="11" fill="${MUTED}" font-family="ui-monospace,Consolas,monospace">max 1</text>`;
  }
  return out;
}

/* ---------------- 5. shift: drag the vertical, watch the bars ---------------- */

function sceneShift(time, cues, scene, state) {
  const p = (k, d = 0.7) => clamp01((time - (cues[k] ?? -99)) / d);
  const trial = state?.trial;
  // The bend column is a continuous quantity here: one second of narration slides
  // the vertical from column 6 to column 5, and everything that depends on it
  // (the bars, the two counts) moves with it instead of snapping.
  const mv = trial ? 1 : ease(p("move", 1.35));
  const extra = p("extra", 0.7), zero = p("zero", 0.8), lesson = p("lesson", 0.7);

  const beforeBends = { ...DEFAULT_BENDS };
  const afterBends = trial ? trial.bends : { ...DEFAULT_BENDS, n2: 5 };
  const bendOf = (id) => (trial ? (afterBends[id] ?? 6) : (id === "n2" ? 6 - mv : 6));
  const crowded = Math.abs(bendOf("n2") - 6) < 0.06;

  const beforeOv = overflow(usageMap(beforeBends));
  const afterOv = overflow(usageMap(afterBends));

  let out = frame() + grid(G, { opacity: 0.7 });
  NETS.forEach((net) => {
    const vertical = T[net.from][1] !== T[net.to][1];
    out += floatRoute(G, net, T, bendOf(net.id), NETC[net.id], {
      vColor: crowded && vertical ? RED : NETC[net.id],
      width: crowded && vertical ? 6.4 : 4.6,
      dx: OFF[net.id], dy: OFF[net.id],
    });
  });
  for (const id of Object.keys(T)) out += pin(G, id, T, 0.95);

  // before / after bars, rows lined up with the grid. The "after" set is not
  // swapped in: its lengths are interpolated, so the crowding visibly drains.
  const rowsAfter = columnSpans(usageMap(afterBends), 6, 1, 7).slice().reverse();
  const rowsBefore = columnSpans(usageMap(beforeBends), 6, 1, 7).slice().reverse();
  out += `<g opacity="${r2(Math.max(mv, 0.001))}">
    <text x="648" y="64" font-size="12.5" fill="${GOLD}">${esc(L.shiftNote)}</text></g>`;
  out += usageBars(G, beforeBends, T, NETS, 648, 30, { mono: true, numbers: true });
  out += usageBars(G, afterBends, T, NETS, 790, 30, {
    numbers: true, capLine: true, labels: false,
    rows: rowsAfter.map((s, i) => ({
      y: s.y,
      vis: rowsBefore[i].usage * (1 - mv) + s.usage * mv,
    })),
  });
  out += `<g font-size="11" fill="${MUTED}" font-family="ui-monospace,Consolas,monospace">
    <text x="648" y="${G.sy(6) - 16}">${esc(L.before)}</text>
    <text x="790" y="${G.sy(6) - 16}">${esc(L.after)}</text></g>`;

  // the numbers that matter, counting down with the same clock. They appear with
  // the move so the drop 3 → 0 happens on screen, not before the viewer looks.
  if (mv > 0 || zero > 0) {
    out += `<g opacity="${r2(zero)}">
      ${bigNumber(648, 400, L.total, beforeOv.total * (1 - mv) + afterOv.total * mv)}
      ${bigNumber(742, 400, L.count, beforeOv.count * (1 - mv) + afterOv.count * mv)}
    </g>`;
  }
  if (extra > 0) {
    const x1 = G.sx(Math.min(bendOf("n2"), 6)), x2 = G.sx(Math.max(bendOf("n2"), 6));
    out += `<g opacity="${r2(extra)}">
      <line x1="${r2(x1)}" y1="${G.sy(1) + 10}" x2="${r2(x2)}" y2="${G.sy(1) + 10}" stroke="${BLUE}" stroke-width="4" stroke-linecap="round"/>
      <text x="${r2(x1)}" y="${G.sy(1) + 30}" font-size="11" fill="${BLUE}" font-family="ui-monospace,Consolas,monospace">+1 段</text></g>`;
  }
  if (zero > 0) {
    out += `<g opacity="${r2(zero)}"><text x="648" y="446" font-size="12" fill="${TEAL}">${esc(L.zeroNote)}</text></g>`;
  }
  if (lesson > 0) {
    out += `<g opacity="${r2(lesson)}"><text x="648" y="452" font-size="12" fill="${GOLD}" font-family="'Noto Serif SC',serif">${esc(L.lesson)}</text></g>`;
  }

  // drag affordance: the whole vertical run of each net is a handle, and it
  // travels with the line so grabbing feels like moving the line itself
  NETS.forEach((net) => {
    const a = T[net.from], b = T[net.to];
    const x = G.sx(bendOf(net.id));
    const y1 = G.sy(Math.max(a[1], b[1])), y2 = G.sy(Math.min(a[1], b[1]));
    out += `<g data-drag="${net.id}" data-hit="point" role="button" tabindex="0" aria-label="拖动 ${net.from}→${net.to} 的拐点">
      <line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke="transparent" stroke-width="26" stroke-linecap="round"/>
      <circle cx="${x}" cy="${G.sy(a[1])}" r="${r2(trial ? 11 : 11 + 2.2 * (0.5 + 0.5 * Math.sin(time * 2.2)))}" fill="${trial ? NETC[net.id] : "none"}" fill-opacity="0.18" stroke="${NETC[net.id]}" stroke-width="1.4" stroke-dasharray="${trial ? "0" : "3 3"}"/>
      <path d="M ${x - 5} ${G.sy(a[1]) - 2} L ${x} ${G.sy(a[1]) + 2} L ${x + 5} ${G.sy(a[1]) - 2}" fill="none" stroke="${NETC[net.id]}" stroke-width="1.4"/>
    </g>`;
  });
  if (!trial) {
    out += `<g opacity="${r2(p("move", 1.2) * 0.9)}">
      <text x="${G.sx(bendOf("n2")) - 16}" y="${G.sy(5) - 22}" font-size="11.5" fill="${MUTED}" text-anchor="end">${esc(L.dragHint)}</text>
      <path d="M ${G.sx(bendOf("n2")) - 13} ${G.sy(5) - 17} L ${G.sx(bendOf("n2")) - 4} ${G.sy(5) - 9}" stroke="${MUTED}" stroke-width="1.2" fill="none"/></g>`;
  }
  return out;
}

/* ---------------- 6. handoff: same rules, new terminals ---------------- */

function sceneHandoff(time, cues) {
  const p = (k, d = 0.7) => clamp01((time - (cues[k] ?? -99)) / d);
  const g = p("newgrid", 0.8), drag = p("drag", 0.7), look = p("look", 0.7);
  const ov = overflow(usageMap(DEFAULT_BENDS, NL, TL));

  let out = frame() + grid(G, { opacity: 0.85 });
  out += dots(G, 0.45);
  out += routes(G, DEFAULT_BENDS, TL, NL, { mono: true, dash: "7 6", plain: true });
  for (const id of Object.keys(TL)) out += pin(G, id, TL, 0.95);

  // the decision is the bend column: three open circles breathe there, one after
  // another, so the eye lands on the only three things that can move
  if (drag > 0 || g > 0) {
    NL.forEach((net, i) => {
      const a = TL[net.from];
      const beat = 0.5 + 0.5 * Math.sin((time - i * 0.45) * 2.4);
      out += `<g opacity="${r2(Math.max(g * 0.6, drag))}">
        <circle cx="${G.sx(6)}" cy="${G.sy(a[1])}" r="${r2(12 + 4 * beat)}" fill="none" stroke="${GOLD}" stroke-width="1.5" stroke-dasharray="4 4" opacity="${r2(0.45 + 0.45 * beat)}"/>
        <circle cx="${G.sx(6)}" cy="${G.sy(a[1])}" r="10" fill="${BG}" opacity="0.8"/>
        <text x="${G.sx(6)}" y="${G.sy(a[1]) + 5}" font-size="14" font-weight="600" fill="${GOLD}" text-anchor="middle" font-family="ui-monospace,Consolas,monospace">${esc(L.qMark)}</text>
      </g>`;
    });
  }

  out += `<g opacity="${r2(g)}">
    <text x="608" y="${G.sy(6) - 22}" font-size="13.5" fill="${GOLD}" font-family="'Noto Serif SC',serif">${esc(L.newPins)}</text>
    <text x="608" y="${G.sy(6) + 8}" font-size="11.5" fill="${MUTED}">${esc(L.goal)}</text>
    <text x="608" y="${G.sy(6) + 52}" font-size="11" fill="${MUTED}" font-family="ui-monospace,Consolas,monospace">${esc(L.nowTotal)}</text>
    <text x="608" y="${G.sy(6) + 96}" font-size="34" fill="${RED}" font-family="ui-monospace,Consolas,monospace">${ov.total}</text>
    <text x="608" y="${G.sy(6) + 120}" font-size="11" fill="${MUTED}" font-family="ui-monospace,Consolas,monospace">${esc(L.count)} ${ov.count}</text>
  </g>`;
  if (drag > 0) {
    out += `<g opacity="${r2(drag)}">
      <line x1="608" y1="${G.sy(6) + 156}" x2="660" y2="${G.sy(6) + 156}" stroke="${TEAL}" stroke-width="2" stroke-dasharray="4 4"/>
      <text x="608" y="${G.sy(6) + 180}" font-size="12" fill="${TEAL}">${esc(L.handoffHint)}</text>
    </g>`;
  }
  if (look > 0) {
    out += `<g opacity="${r2(look)}"><text x="608" y="${G.sy(6) + 212}" font-size="11.5" fill="${MUTED}">${esc(L.lookFirst || "先看哪几段在堵，再决定动哪一条")}</text></g>`;
  }
  return out;
}

/* ---------------- 5. scale: where cap comes from ---------------- */

function sceneScale(time, cues) {
  const p = (k, d = 0.7) => clamp01((time - (cues[k] ?? -99)) / d);
  const ticks = ease(clamp01(time / 1.5));
  const formula = p("formula", 0.8), plug = p("plug", 0.8);
  const real = ease(p("real", 1.5)), grid = p("grid", 0.8);
  const same = p("same", 0.8), layer = p("layer", 0.8);

  let out = frame();

  // the edge as a strip of tracks: every tenth track is drawn, so the strip can
  // stand for hundreds without turning into a grey block
  const bx = 78, bw = 380, by = 150, bh = 30;
  const N = 42;
  out += `<rect x="${bx}" y="${by}" width="${r2(bw * ticks)}" height="${bh}" fill="#122c33" stroke="${GRID}"/>`;
  for (let i = 0; i <= N; i++) {
    const x = bx + (bw / N) * i;
    if (x > bx + bw * ticks) break;
    out += `<line x1="${r2(x)}" y1="${by + 2}" x2="${r2(x)}" y2="${by + bh - 2}" stroke="#3f6068" stroke-width="1"/>`;
  }
  // four wires standing in the strip
  [0.14, 0.33, 0.58, 0.81].forEach((f, i) => {
    const x = bx + bw * f;
    if (f > ticks) return;
    out += `<line x1="${r2(x)}" y1="${by - 4}" x2="${r2(x)}" y2="${by + bh + 4}" stroke="${[TEAL, GOLD, BLUE, "#c3a6d8"][i]}" stroke-width="5" stroke-linecap="round" opacity="${r2(clamp01((ticks - f) * 6))}"/>`;
  });
  out += `<text x="${bx}" y="${by - 22}" font-size="13.5" fill="${INK}">${esc(L.scaleEdge)}</text>`;
  out += `<text x="${r2(bx + bw)}" y="${by - 22}" font-size="13" fill="${MUTED}" text-anchor="end">${esc(L.scaleSpan)}</text>`;
  out += `<text x="${bx}" y="${by + bh + 24}" font-size="11.5" fill="${MUTED}">${esc(L.scalePitch)}</text>`;

  // the strip stands for 750 tracks; the big 750 belongs to the formula, not here
  if (real > 0) {
    out += `<g opacity="${r2(clamp01(real * 2))}">
      <text x="${bx}" y="${by + bh + 96}" font-size="13" fill="${GOLD}" font-family="ui-monospace,Consolas,monospace">≈ 750 ${esc(L.scaleCount)}</text>
      <line x1="${bx}" y1="${by + bh + 108}" x2="${r2(bx + 120)}" y2="${by + bh + 108}" stroke="${GOLD}" stroke-width="1.2" opacity="0.5"/>
    </g>`;
  }

  // formula, substitution, result
  out += `<g opacity="${r2(formula)}" font-family="ui-monospace,Consolas,monospace">
    <text x="530" y="104" font-size="25" fill="${INK}">${esc(L.scaleFormula)}</text>
    <text x="890" y="130" font-size="11" fill="${MUTED}" text-anchor="end">⌊ ⌋ = 向下取整</text>
  </g>`;
  if (plug > 0)
    out += `<g opacity="${r2(plug)}" font-family="ui-monospace,Consolas,monospace">
      <text x="530" y="146" font-size="15" fill="${MUTED}">${esc(L.scalePlug)}</text>
    </g>`;
  if (real > 0)
    out += `<g opacity="${r2(clamp01(real * 3))}">
      <text x="530" y="212" font-size="40" fill="${GOLD}" font-family="ui-monospace,Consolas,monospace">750</text>
    </g>`;

  // what the three symbols mean on a cross-section: w is the wire, s is the gap
  if (formula > 0) {
    const k = clamp01(formula * 1.6) * (1 - clamp01((same - 0.35) / 0.4));
    if (k > 0.01) {
      const ix = 96, iy = 330, iw = 316, ih = 54, w1 = 52, gap = 44;
      const x1 = ix + 34, x2 = x1 + w1 + gap;
      out += `<g opacity="${r2(k)}">
        <text x="${ix}" y="${iy - 14}" font-size="12" fill="${MUTED}">一根轨道的剖面</text>
        <rect x="${ix}" y="${iy}" width="${iw}" height="${ih}" fill="#122c33" stroke="${GRID}"/>
        <rect x="${x1}" y="${iy + 6}" width="${w1}" height="${ih - 12}" rx="2" fill="${TEAL}" opacity="0.8"/>
        <rect x="${x2}" y="${iy + 6}" width="${w1}" height="${ih - 12}" rx="2" fill="${GOLD}" opacity="0.7"/>
        <line x1="${x1 + w1}" y1="${iy + ih + 10}" x2="${x2}" y2="${iy + ih + 10}" stroke="${MUTED}" stroke-width="1.2"/>
        <line x1="${x1 + w1}" y1="${iy + ih + 6}" x2="${x1 + w1}" y2="${iy + ih + 14}" stroke="${MUTED}" stroke-width="1.2"/>
        <line x1="${x2}" y1="${iy + ih + 6}" x2="${x2}" y2="${iy + ih + 14}" stroke="${MUTED}" stroke-width="1.2"/>
        <text x="${r2((x1 + w1 + x2) / 2)}" y="${iy + ih + 30}" font-size="12" fill="${MUTED}" text-anchor="middle">s 间距</text>
        <line x1="${x1}" y1="${iy + ih + 10}" x2="${x1 + w1}" y2="${iy + ih + 10}" stroke="${TEAL}" stroke-width="1.2"/>
        <text x="${r2(x1 + w1 / 2)}" y="${iy + ih + 30}" font-size="12" fill="${TEAL}" text-anchor="middle">w</text>
        <text x="${ix + 34}" y="${iy - 30}" font-size="12" fill="${MUTED}">pitch = w + s</text>
      </g>`;
    }
  }

  // three rows: what a real GCell uses, what the lesson uses, what M4 gives
  const rowY = [318, 368, 418];
  const rowIn = [grid, same, layer];
  const rows = [
    [L.scaleCommon, L.scaleCommonV, MUTED],
    [L.scaleCourse, L.scaleCourseV, TEAL],
    [L.scaleM4, L.scaleM4V, GOLD],
  ];
  rows.forEach((r, i) => {
    const k = clamp01(rowIn[i] * 2);
    if (k <= 0) return;
    const y = rowY[i];
    const on = i === 1;
    out += `<g opacity="${r2(k)}">
      <rect x="530" y="${y - 13}" width="${on ? 372 : 0}" height="26" rx="3" fill="${TEAL}" opacity="0.10"/>
      <rect x="530" y="${r2(y - 8)}" width="4" height="10" fill="${r[2]}"/>
      <text x="544" y="${y + 5}" font-size="14" fill="${on ? INK : MUTED}">${esc(r[0])}</text>
      <text x="892" y="${y + 5}" font-size="14" fill="${r[2]}" text-anchor="end" font-family="ui-monospace,Consolas,monospace">${esc(r[1])}</text>
    </g>`;
  });
  if (same > 0.4)
    out += `<g opacity="${r2(clamp01((same - 0.4) / 0.6))}">
      <text x="530" y="466" font-size="12" fill="${TEAL}">${esc(L.scaleSame)}</text>
    </g>`;
  return out;
}

/* ---------------- 7. search: rip up and reroute ---------------- */

function sceneSearch(time, cues) {
  const p = (k, d = 0.7) => clamp01((time - (cues[k] ?? -99)) / d);
  const it1 = p("iter1", 0.9);
  const cost = p("cost", 0.8), histP = p("hist", 0.9);
  const run = clamp01((time - (cues.run ?? 1e9)) / 1.5);
  const curve = p("curve", 0.9);

  // iteration 1 starts when the narration says "拆线重布"; iteration 2 at "第二轮"
  const r1 = clamp01((time - (cues.rip ?? 1e9)) / 2.4);
  const bends = { ...SEARCH_BENDS };
  if (r1 > 0.55) bends.s1 = 2;
  if (run > 0.55) bends.s2 = 2;

  let out = frame() + grid(G, { opacity: 0.8 });
  out += dots(G, 0.4);

  // the crowded column keeps a wash for as long as any of its spans is over cap
  const colMax = columnSpans(usageMap(bends, NS, TS), 6, 1, 7).reduce((a, q) => Math.max(a, q.usage), 0);
  if (colMax > CAP && it1 > 0)
    out += `<g opacity="${r2(0.42 * clamp01(it1 * 2))}"><rect x="${G.sx(6) - 8}" y="${G.sy(H)}" width="16" height="${H * G.sc}" fill="${RED}"/></g>`;

  // nets: the one being ripped turns dashed and vanishes, then redraws elsewhere
  NS.forEach((net) => {
    const isA = net.id === "s1", isB = net.id === "s2";
    const phase = isA ? r1 : isB ? run : 1;
    const moved = isA ? bends.s1 : isB ? bends.s2 : bends[net.id];
    const c = NETC[net.id];
    if ((isA || isB) && phase > 0.12 && phase < 0.62) {
      // ripped: the old route stays as a dashed ghost, so the viewer can see what
      // the router gave up before the new route arrives
      out += `<g opacity="${r2(0.55 * (1 - (phase - 0.12) / 0.55))}">${floatRoute(G, net, TS, 6, c, { dx: OFF[net.id], dy: OFF[net.id], width: 3.4, vColor: c, dash: "6 6" })}</g>`;
      return;
    }
    if ((isA || isB) && phase >= 0.62) {
      out += floatRoute(G, net, TS, moved, c, { dx: OFF[net.id], dy: OFF[net.id], width: 4.8, vColor: c });
      return;
    }
    out += floatRoute(G, net, TS, moved, c, { dx: OFF[net.id], dy: OFF[net.id], width: 4.4, vColor: c });
  });
  for (const id of Object.keys(TS)) out += pin(G, id, TS, 0.95);

  const ovNow = overflow(usageMap(bends, NS, TS));

  // right: the two cost terms, then the iteration curve
  if (cost > 0) {
    out += `<g opacity="${r2(cost)}">
      <text x="624" y="70" font-size="12" letter-spacing="1.4" fill="${MUTED}" font-family="ui-monospace,Consolas,monospace">${esc(L.costTitle)}</text>
      <text x="624" y="102" font-size="21" fill="${INK}" font-family="ui-monospace,Consolas,monospace">${esc(L.costFormula)}</text>
    </g>`;
    const colUse = columnSpans(usageMap(bends, NS, TS), 6, 1, 7).reduce((a, s2) => Math.max(a, s2.usage), 0);
    const pNow = colUse / CAP;
    const hNow = 0.4 + 0.5 * (r1 > 0.55 ? 1 : 0) + 0.5 * (run > 0.55 ? 1 : 0) + 0.4 * histP;
    const barW = (v, max) => Math.min(240, (v / max) * 240);
    out += `<g opacity="${r2(cost)}" font-family="ui-monospace,Consolas,monospace" font-size="11.5">
      <text x="624" y="146" fill="${BLUE}">${esc(L.costP)}</text>
      <rect x="624" y="154" width="${r2(barW(pNow, 3))}" height="12" rx="2" fill="${BLUE}" opacity="0.7"/>
      <text x="${r2(624 + barW(pNow, 3) + 8)}" y="164" fill="${BLUE}">${pNow.toFixed(1)}</text>
      <text x="624" y="196" fill="${GOLD}">${esc(L.costH)}</text>
      <rect x="624" y="204" width="${r2(barW(hNow, 3))}" height="12" rx="2" fill="${GOLD}" opacity="${r2(0.35 + 0.45 * histP)}"/>
      <text x="${r2(624 + barW(hNow, 3) + 8)}" y="214" fill="${GOLD}">${hNow.toFixed(1)}</text>
    </g>`;
  }

  // step curve of total overflow: three iterations, 3 -> 1 -> 0
  const pts = [[0, 3], [1, 1], [2, 0]];
  const cx = (i) => 668 + i * 104, cy = (v) => 424 - v * 46;
  const seen = [clamp01(it1 * 1.4), r1 > 0.55 ? 1 : 0, (run > 0.55 || curve > 0.3) ? 1 : 0];
  out += `<g font-family="ui-monospace,Consolas,monospace">
    <text x="624" y="264" font-size="11" letter-spacing="1.4" fill="${MUTED}">${esc(L.totalLabel)}</text>
    <line x1="644" y1="${cy(0)}" x2="888" y2="${cy(0)}" stroke="${GRID}"/>
    <text x="894" y="${cy(0) + 4}" font-size="10.5" fill="${MUTED}">0</text>
    <line x1="644" y1="${cy(3)}" x2="888" y2="${cy(3)}" stroke="${GRID}" stroke-dasharray="3 5"/>
    <text x="894" y="${cy(3) + 4}" font-size="10.5" fill="${MUTED}">3</text>
    <text x="${cx(0)}" y="${cy(0) + 20}" font-size="10.5" fill="${MUTED}" text-anchor="middle">${esc(L.iterLabel)} 0</text>
    <text x="${cx(2)}" y="${cy(0) + 20}" font-size="10.5" fill="${MUTED}" text-anchor="middle">${esc(L.iterLabel)} 2</text>
  </g>`;
  for (let i = 1; i < 3; i++) {
    const k = seen[i];
    if (k <= 0.05) continue;
    const x0 = cx(pts[i - 1][0]), y0 = cy(pts[i - 1][1]);
    const x1 = cx(pts[i][0]), y1 = cy(pts[i][1]);
    out += `<line x1="${x0}" y1="${y0}" x2="${r2(x0 + (x1 - x0) * k)}" y2="${r2(y0 + (y1 - y0) * k)}" stroke="${pts[i][1] > 0 ? RED : TEAL}" stroke-width="2.2" stroke-linecap="round"/>`;
  }
  for (let i = 0; i < 3; i++) {
    const k = seen[i];
    if (k <= 0.05) continue;
    out += `<circle cx="${cx(pts[i][0])}" cy="${cy(pts[i][1])}" r="${r2(3.6 + 2 * k)}" fill="${pts[i][1] > 0 ? RED : TEAL}" opacity="${r2(k)}"/>`;
    out += `<text x="${cx(pts[i][0])}" y="${cy(pts[i][1]) - 12}" font-size="12" fill="${pts[i][1] > 0 ? RED : TEAL}" text-anchor="middle" opacity="${r2(k)}">${pts[i][1]}</text>`;
  }

  // what is being ripped
  if (r1 > 0.04 && r1 < 0.7)
    out += `<g opacity="${r2(clamp01(r1 * 6) * (1 - clamp01((r1 - 0.45) / 0.25)))}">
      <text x="${G.sx(6) + 30}" y="${G.sy(4) - 22}" font-size="12" fill="${RED}" font-family="ui-monospace,Consolas,monospace">${esc(L.ripTag)}</text>
    </g>`;

  out += `<g opacity="${r2(clamp01(it1 * 1.2))}" font-size="12.5" font-family="ui-monospace,Consolas,monospace">
    <text x="92" y="452" fill="${MUTED}">${esc(L.colNow)}</text>
    <text x="92" y="476" font-size="16" fill="${ovNow.total > 0 ? RED : TEAL}">${ovNow.total}</text>
    <text x="112" y="476" fill="${MUTED}">总溢出 · 超标 ${ovNow.count} 段</text>
  </g>`;
  return out;
}

/* ---------------- adapter ---------------- */

const VIEWS = {
  inherit: sceneInherit,
  track: sceneTrack,
  usage: sceneUsage,
  overflow: sceneOverflow,
  scale: sceneScale,
  shift: sceneShift,
  search: sceneSearch,
  handoff: sceneHandoff,
};

let API = null;
let drag = null;

const HALO = `<style>#stage text{paint-order:stroke;stroke:${BG};stroke-width:2.6;stroke-linejoin:round}</style>`;

export const adapter = {
  renderScene(scene, time, state) {
    const cues = {};
    for (const c of scene.cues || []) cues[c.action] = c.at;
    const fn = VIEWS[scene.view] || sceneInherit;
    return HALO + fn(time, cues, scene, state);
  },
  stageNote() { return ""; },
  trialBaseline(scene) {
    return scene.view === "shift" ? { bends: { ...DEFAULT_BENDS } } : null;
  },
  defaultSel() { return "n2"; },
  reportTrial(state) {
    if (!state.trial) return "";
    const ov = overflow(usageMap(state.trial.bends));
    return `总溢出 ${ov.total} · 超标 ${ov.count}`;
  },
  trialBad(state) {
    return !!(state.trial && overflow(usageMap(state.trial.bends)).total > 0);
  },
  wire(api) { API = api; },
  applyI18n() {},
  wireDynamic(stage, api) {
    if (stage.__dragWired) return;
    stage.__dragWired = true;
    const bendAt = (clientX) => {
      const r = stage.getBoundingClientRect();
      if (!r.width) return 6;
      const vx = ((clientX - r.left) / r.width) * 960;
      return Math.max(BEND_MIN, Math.min(BEND_MAX, Math.round((vx - G.x0) / G.sc)));
    };
    stage.addEventListener("pointerdown", (e) => {
      const hit = e.target.closest?.("[data-drag]");
      if (!hit) return;
      const scene = api.sceneAt(api.state.time);
      if (scene.view !== "shift") return;
      e.preventDefault();
      if (!api.state.trial) api.beginTrial(scene, hit.dataset.drag);
      drag = { id: hit.dataset.drag };
      try { stage.setPointerCapture(e.pointerId); } catch {}
    });
    stage.addEventListener("pointermove", (e) => {
      if (!drag) return;
      const b = bendAt(e.clientX);
      api.editTrial((t) => { t.bends[drag.id] = b; });
    });
    const stop = (e) => {
      if (!drag) return;
      drag = null;
      try { stage.releasePointerCapture(e.pointerId); } catch {}
    };
    stage.addEventListener("pointerup", stop);
    stage.addEventListener("pointercancel", stop);
  },
};

export function seekTo(t) {
  if (!API) return;
  API.pause();
  API.locate(t);
  API.play();
}

export function locateTo(t) {
  if (!API) return;
  API.pause();
  try {
    API.locate(t);
  } catch (err) {
    // audio metadata may not be decoded yet; state.time is already set
  }
  API.render();
}

export function currentData() {
  return API ? API.data : null;
}
