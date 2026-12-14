// One model for the film and the lab: terminals, the bend-column path model,
// per-track usage and the three overflow statistics. Nothing here draws.
//
// The film uses T/NETS (crossed pairs A→F, C→D, B→E). The lab uses TL/NL, a
// different terminal set under the same rules, so the exercise transfers rather
// than replays the frame the student just watched.

export const CAP = 2;
export const BEND_MIN = 2;
export const BEND_MAX = 8;

/** Film terminals: three on the left edge column, three on column 6. */
export const T = {
  A: [1, 1], B: [1, 2], C: [1, 5],
  D: [6, 1], E: [6, 6], F: [6, 5],
};
export const NETS = [
  { id: "n1", from: "A", to: "F" },
  { id: "n2", from: "C", to: "D" },
  { id: "n3", from: "B", to: "E" },
];

/** Lab terminals: different rows, and column 6 is still the wrong place to bend. */
export const TL = {
  A: [2, 1], B: [2, 2], C: [2, 6],
  D: [9, 3], E: [9, 5], F: [9, 7],
};
export const NL = [
  { id: "n1", from: "A", to: "E" },
  { id: "n2", from: "B", to: "F" },
  { id: "n3", from: "C", to: "D" },
];

export const DEFAULT_BENDS = { n1: 6, n2: 6, n3: 6 };

export const COLORS = {
  M1: "#87c6b1",
  M2: "#e2d2aa",
  over: "#db7b72",
  idle: "#33525a",
  grid: "#2b4649",
  ink: "#ece8dc",
  muted: "#8fa8a2",
};

const span = (a, b) => (a <= b ? [a, b] : [b, a]);
export const hKey = (x1, x2, y) => { const [l, r] = span(x1, x2); return `M1|${y}|${l}-${r}`; };
export const vKey = (x, y1, y2) => { const [l, r] = span(y1, y2); return `M2|${x}|${l}-${r}`; };

/** One track is the span between two ADJACENT grid points, so a run of length n
 *  contributes n separate tracks. Matching on a whole run would let two nets
 *  cross the same track and never collide. */
function hRun(x1, x2, y) {
  const lo = Math.min(x1, x2), hi = Math.max(x1, x2), out = [];
  for (let x = lo; x < hi; x++) out.push({ layer: "M1", key: hKey(x, x + 1, y), x1: x, x2: x + 1, y });
  return out;
}
function vRun(x, y1, y2) {
  const lo = Math.min(y1, y2), hi = Math.max(y1, y2), out = [];
  for (let y = lo; y < hi; y++) out.push({ layer: "M2", key: vKey(x, y, y + 1), x, y1: y, y2: y + 1 });
  return out;
}

/** A net runs along its own row to column `bend`, turns, then runs to the far pin.
 *  bend === far pin x collapses to a plain L; anything else gives a Z. */
export function pathSegs(net, bend, pins = T) {
  const a = pins[net.from], b = pins[net.to];
  return [
    ...hRun(a[0], bend, a[1]),
    ...vRun(bend, a[1], b[1]),
    ...hRun(bend, b[0], b[1]),
  ];
}

export function usageMap(bends, nets = NETS, pins = T) {
  const map = new Map();
  for (const net of nets) {
    const bend = bends[net.id];
    for (const seg of pathSegs(net, bend, pins)) {
      const cur = map.get(seg.key) || { key: seg.key, layer: seg.layer, usage: 0, nets: [] };
      cur.usage += 1;
      cur.nets.push(net.id);
      map.set(seg.key, cur);
    }
  }
  return map;
}

export function overflow(map, cap = CAP) {
  let total = 0, max = 0, count = 0;
  const bad = [];
  for (const [key, rec] of map) {
    const ov = Math.max(0, rec.usage - cap);
    total += ov;
    if (ov > max) max = ov;
    if (ov > 0) { count += 1; bad.push({ ...rec, ov }); }
  }
  return { total, max, count, bad };
}

/** The vertical spans of one column, top row first (y descending). */
export function columnSpans(map, x, yFrom, yTo) {
  const out = [];
  for (let y = yTo - 1; y >= yFrom; y--) {
    const rec = map.get(vKey(x, y, y + 1));
    out.push({ y, usage: rec ? rec.usage : 0, nets: rec ? rec.nets : [] });
  }
  return out;
}

export function withBend(bends, id, value) {
  return { ...bends, [id]: value };
}

/** Where along a net's own path (0..1, by length) the pen enters the horizontal
 *  span y..y+1. The film uses this to fill a usage bar at the moment the line
 *  actually gets there, instead of all bars appearing at once. */
export function crossFrac(net, bend, y, pins = T) {
  const a = pins[net.from], b = pins[net.to];
  if (a[1] === b[1]) return 0;
  const h1 = Math.abs(bend - a[0]);
  const total = h1 + Math.abs(b[1] - a[1]) + Math.abs(b[0] - bend) || 1;
  const near = b[1] > a[1] ? y : y + 1;   // going up enters at y, going down at y+1
  return Math.max(0, Math.min(1, (h1 + Math.abs(near - a[1])) / total));
}

/** A harder instance for the search scene: four nets, two of them share column
 *  6 so a single bend move is not enough. Bends at column 2 clear the column. */
export const TS = {
  L1: [1, 1], L2: [1, 2], L3: [1, 3], L4: [1, 4],
  R1: [10, 1], R2: [10, 2], R3: [10, 4], R4: [10, 5],
};
export const NS = [
  { id: "s1", from: "L1", to: "R3" },
  { id: "s2", from: "L2", to: "R4" },
  { id: "s3", from: "L3", to: "R1" },
  { id: "s4", from: "L4", to: "R2" },
];
export const SEARCH_BENDS = { s1: 6, s2: 6, s3: 6, s4: 6 };
export const SEARCH_FIX = [
  { id: "s1", bend: 2 },   // iteration 1: total 3 -> 1
  { id: "s2", bend: 2 },   // iteration 2: total 1 -> 0
];
