"""Independent re-derivation of the lesson's numbers.

Deliberately does NOT import the page's dr-model.mjs: it recomputes the paths and
the usage table from the terminal coordinates alone, so a bug in the renderer
cannot certify itself.

Two geometries are checked, because the film and the lab use different terminals:
  film  A→F, C→D, B→E   (the worked example, bends at column 6)
  lab   A→E, B→F, C→D   (the exercise, same bend column, different rows)

Run: python -X utf8 authoring/model-check.py
"""
from __future__ import annotations

import json
from itertools import product
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CAP = 2

FILM = {"A": (1, 1), "B": (1, 2), "C": (1, 5), "D": (6, 1), "E": (6, 6), "F": (6, 5)}
FILM_NETS = {"n1": ("A", "F"), "n2": ("C", "D"), "n3": ("B", "E")}

LAB = {"A": (2, 1), "B": (2, 2), "C": (2, 6), "D": (9, 3), "E": (9, 5), "F": (9, 7)}
LAB_NETS = {"n1": ("A", "E"), "n2": ("B", "F"), "n3": ("C", "D")}

# third geometry: the search scene, four nets, two of them sharing column 6
SEARCH = {"L1": (1, 1), "L2": (1, 2), "L3": (1, 3), "L4": (1, 4),
          "R1": (10, 1), "R2": (10, 2), "R3": (10, 4), "R4": (10, 5)}
SEARCH_NETS = {"s1": ("L1", "R3"), "s2": ("L2", "R4"), "s3": ("L3", "R1"), "s4": ("L4", "R2")}
SEARCH_STEPS = [{"s1": 2}, {"s1": 2, "s2": 2}]


def segs(net: str, bend: int, pins: dict, nets: dict):
    """Run along the source row to `bend`, turn, run to the target row."""
    (x0, y0), (x1, y1) = pins[nets[net][0]], pins[nets[net][1]]
    out = []
    for x in range(min(x0, bend), max(x0, bend)):
        out.append(("M1", y0, x, x + 1))
    for y in range(min(y0, y1), max(y0, y1)):
        out.append(("M2", bend, y, y + 1))
    for x in range(min(bend, x1), max(bend, x1)):
        out.append(("M1", y1, x, x + 1))
    return out


def usage(bends, pins=FILM, nets=FILM_NETS):
    u = {}
    for net, bend in bends.items():
        for s in segs(net, bend, pins, nets):
            u[s] = u.get(s, 0) + 1
    return u


def overflow(u):
    total = sum(max(0, v - CAP) for v in u.values())
    mx = max([max(0, v - CAP) for v in u.values()] or [0])
    cnt = sum(1 for v in u.values() if v > CAP)
    return {"total": total, "max": mx, "count": cnt}


def column_six(bends, pins=FILM, nets=FILM_NETS, top=6):
    u = usage(bends, pins, nets)
    return [
        {"span": f"y{y}-{y + 1}", "usage": u.get(("M2", 6, y, y + 1), 0)}
        for y in range(top, 0, -1)
    ]


def moves_that_clear(pins, nets):
    default = {"n1": 6, "n2": 6, "n3": 6}
    out = []
    for combo in product(range(2, 9), repeat=3):
        b = {"n1": combo[0], "n2": combo[1], "n3": combo[2]}
        if overflow(usage(b, pins, nets))["total"] == 0:
            out.append(combo)
    single = [c for c in out if sum(1 for v in c if v == 6) == 2]
    return default, out, single


def main():
    f_default = {"n1": 6, "n2": 6, "n3": 6}
    f_base = overflow(usage(f_default))
    f_after = overflow(usage({**f_default, "n2": 5}))
    _, f_good, f_single = moves_that_clear(FILM, FILM_NETS)

    l_default = {"n1": 6, "n2": 6, "n3": 6}
    l_base = overflow(usage(l_default, LAB, LAB_NETS))
    _, l_good, l_single = moves_that_clear(LAB, LAB_NETS)

    # the sentence the narration now speaks: bottom 2, middle three at 3, top 1
    col = [r["usage"] for r in column_six(f_default) if r["usage"]]  # top first, occupied only
    spoken = {"topSegments": col[0], "middleThree": col[1:4], "bottom": col[-1]}

    # search scene: four nets, total 3 -> 1 -> 0 over two rip-up rounds
    ov_search0 = overflow(usage({k: 6 for k in SEARCH_NETS}, SEARCH, SEARCH_NETS))
    ov_steps = []
    for step in SEARCH_STEPS:
        bends = {k: 6 for k in SEARCH_NETS}
        bends.update(step)
        ov_steps.append(overflow(usage(bends, SEARCH, SEARCH_NETS)))

    report = {
        "cap": CAP,
        "film": {
            "pins": FILM,
            "nets": FILM_NETS,
            "defaultBends": f_default,
            "columnSixTopFirst": col,
            "defaultOverflow": f_base,
            "columnSixAfterN2Shift": [r["usage"] for r in column_six({**f_default, "n2": 5})],
            "overflowAfterN2Shift": f_after,
            "goodCombos": len(f_good),
            "singleMoveGoodCombos": [list(c) for c in f_single],
        },
        "lab": {
            "pins": LAB,
            "nets": LAB_NETS,
            "defaultBends": l_default,
            "columnSixTopFirst": [r["usage"] for r in column_six(l_default, LAB, LAB_NETS, 7)],
            "defaultOverflow": l_base,
            "goodCombos": len(l_good),
            "singleMoveGoodCombos": [list(c) for c in l_single],
        },
        "search": {
            "nets": SEARCH_NETS,
            "defaultBends": {k: 6 for k in SEARCH_NETS},
            "defaultOverflow": ov_search0,
            "stepOverflow": ov_steps,
        },
        "claims": {
            "searchDefaultIsThree": ov_search0 == {"total": 3, "max": 2, "count": 2},
            "searchNeedsTwoMoves": [x["total"] for x in ov_steps] == [1, 0],
            "filmDefaultIsThreeOneThree": f_base == {"total": 3, "max": 1, "count": 3},
            "narrationMatchesColumn": spoken == {"topSegments": 1, "middleThree": [3, 3, 3], "bottom": 2},
            "n2ShiftClearsFilm": f_after["total"] == 0,
            "oneMoveIsEnoughFilm": len(f_single) > 0,
            "labDefaultIsTwoOneTwo": l_base == {"total": 2, "max": 1, "count": 2},
            "oneMoveClearsLab": len(l_single) > 0,
            "labDiffersFromFilm": LAB != FILM and LAB_NETS != FILM_NETS,
        },
    }
    out = ROOT / "authoring" / "model-check.json"
    out.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")

    print(json.dumps(report["claims"], ensure_ascii=False, indent=1))
    print("film column 6 (top first):", col)
    print("film default:", f_base, "| after n2->5:", f_after)
    print("lab column 6 (top first):", report["lab"]["columnSixTopFirst"])
    print("lab default:", l_base)
    print("good combos film/lab:", len(f_good), len(l_good))


if __name__ == "__main__":
    main()
