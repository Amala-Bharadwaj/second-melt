import json
import sys
from pathlib import Path

from scipy.optimize import linprog

EL = ["Si", "Fe", "Cu", "Mn", "Mg", "Cr", "Ni", "Zn", "Ti"]
ADD = ["Si", "Cu", "Mn", "Mg", "Cr", "Zn", "Ti"]
data = json.loads((Path(__file__).parent / "cases.json").read_text())
alloys, primary = data["alloys"], data["primary"]


def win(spec, el):
    if el in spec["limits"]:
        return spec["limits"][el]
    cap = spec.get("each") if spec.get("each") is not None else spec.get("total")
    return [0, cap or 0]


def comp(spec, el, mode):
    lo, hi = win(spec, el)
    return ((lo + hi) / 2,) * 2 if mode == "nominal" else (lo, hi)


worst = 0
for c in data["cases"]:
    t = alloys[c["target"]]
    pile = [p for p in c["pile"] if p["kg"] > 0]
    cols = [[comp(alloys[p["alloy"]], el, c["mode"]) for el in EL] for p in pile]
    cols.append([comp(primary, el, c["mode"]) if el in primary["limits"] else (0, 0) for el in EL])
    cols += [[(100, 100) if el == a else (0, 0) for el in EL] for a in ADD]
    n = len(cols)
    obj = [-1] * len(pile) + [0] + [1] * len(ADD)
    A, b = [], []
    for k, el in enumerate(EL):
        lo, hi = win(t, el)
        A.append([col[k][1] for col in cols]); b.append(hi * 1000)
        if lo > 0:
            A.append([-col[k][0] for col in cols]); b.append(-lo * 1000)
    bounds = [(0, p["kg"]) for p in pile] + [(0, None)] * (n - len(pile))
    r = linprog(obj, A_ub=A, b_ub=b, A_eq=[[1] * n], b_eq=[1000], bounds=bounds, method="highs")
    ours = c["scrapKg"] - c["additionsKg"]
    worst = max(worst, abs(-r.fun - ours))
print(f"{len(data['cases'])} cases, largest objective gap between the browser solver and SciPy HiGHS: {worst:.2e} kg")
sys.exit(0 if worst < 1e-3 else 1)
