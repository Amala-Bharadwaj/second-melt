import solver from "javascript-lp-solver";
import { ALLOYS, ELEMENTS, ADDABLE, PRIMARY, CO2 } from "./alloys.js";

const EPS = 1e-6;

function window(spec, el) {
  if (spec.limits[el]) return spec.limits[el];
  const cap = spec.each ?? spec.total;
  return [0, cap ?? 0];
}

function composition(spec, el, mode) {
  const [lo, hi] = window(spec, el);
  if (mode === "nominal") return { lo: (lo + hi) / 2, hi: (lo + hi) / 2 };
  return { lo, hi };
}

function materials(pile, mode) {
  const list = pile
    .filter(p => p.kg > 0)
    .map((p, i) => ({ id: `scrap${i}`, kind: "scrap", alloy: p.alloy, available: p.kg, comp: Object.fromEntries(ELEMENTS.map(el => [el, composition(ALLOYS[p.alloy], el, mode)])) }));
  list.push({
    id: "primary", kind: "primary",
    comp: Object.fromEntries(ELEMENTS.map(el => [el, PRIMARY.limits[el] ? composition(PRIMARY, el, mode) : { lo: 0, hi: 0 }])),
  });
  for (const el of ADDABLE) {
    list.push({ id: `add${el}`, kind: "addition", element: el, comp: Object.fromEntries(ELEMENTS.map(e => [e, e === el ? { lo: 100, hi: 100 } : { lo: 0, hi: 0 }])) });
  }
  return list;
}

function targetWindows(target, relax = {}) {
  const spec = ALLOYS[target];
  return Object.fromEntries(ELEMENTS.map(el => {
    const [lo, hi] = window(spec, el);
    return [el, [lo, hi * (relax[el] ?? 1)]];
  }));
}

function solveOnce(target, mats, batch, relax = {}) {
  const win = targetWindows(target, relax);
  const constraints = { batch: { equal: batch } };
  const variables = {};
  for (const el of ELEMENTS) {
    constraints[`${el}_max`] = { max: win[el][1] * batch };
    if (win[el][0] > 0) constraints[`${el}_min`] = { min: win[el][0] * batch };
  }
  for (const m of mats) {
    const v = { batch: 1 };
    for (const el of ELEMENTS) {
      v[`${el}_max`] = m.comp[el].hi;
      if (win[el][0] > 0) v[`${el}_min`] = m.comp[el].lo;
    }
    if (m.available != null) {
      constraints[`cap_${m.id}`] = { max: m.available };
      v[`cap_${m.id}`] = 1;
    }
    v.score = m.kind === "scrap" ? 1 : m.kind === "addition" ? -1 : 0;
    variables[m.id] = v;
  }
  const res = solver.Solve({ optimize: "score", opType: "max", constraints, variables });
  if (!res.feasible) return null;
  return Object.fromEntries(mats.map(m => [m.id, Math.max(0, res[m.id] ?? 0)]));
}

export function plan({ target, pile, batch, mode = "guaranteed" }) {
  const mats = materials(pile, mode);
  const x = solveOnce(target, mats, batch);
  if (!x) return null;
  const win = targetWindows(target);
  const scrapKg = mats.filter(m => m.kind === "scrap").reduce((s, m) => s + x[m.id], 0);
  const primaryKg = x.primary;
  const additions = mats.filter(m => m.kind === "addition" && x[m.id] > EPS).map(m => ({ element: m.element, kg: x[m.id] }));
  const melt = Object.fromEntries(ELEMENTS.map(el => {
    const lo = mats.reduce((s, m) => s + x[m.id] * m.comp[el].lo, 0) / batch;
    const hi = mats.reduce((s, m) => s + x[m.id] * m.comp[el].hi, 0) / batch;
    return [el, { lo, hi, window: win[el], listed: !!ALLOYS[target].limits[el] }];
  }));
  const available = mats.filter(m => m.kind === "scrap").reduce((s, m) => s + m.available, 0);
  const pileExhausted = scrapKg >= available - 1e-3;
  const blockers = pileExhausted ? [] : ELEMENTS
    .filter(el => melt[el].window[1] > 0 && melt[el].hi >= melt[el].window[1] * (1 - 1e-6))
    .map(el => {
      const looser = solveOnce(target, mats, batch, { [el]: 1.1 });
      const more = looser ? mats.filter(m => m.kind === "scrap").reduce((s, m) => s + looser[m.id], 0) - scrapKg : 0;
      return { element: el, extraKg: Math.max(0, more) };
    })
    .sort((a, b) => b.extraKg - a.extraKg);
  const charge = mats.map(m => ({ ...m, kg: x[m.id] })).filter(m => m.kg > EPS);
  const co2 = (scrapKg * CO2.recycled + (batch - scrapKg) * CO2.primary) / 1000;
  const co2Primary = batch * CO2.primary / 1000;
  return { target, batch, mode, charge, scrapKg, primaryKg, additions, melt, blockers, pileExhausted, available, recycledShare: scrapKg / batch, co2, co2Primary, co2Saved: co2Primary - co2 };
}

export function soloLimit(target, alloy, mode = "guaranteed", batch = 1000) {
  const p = plan({ target, pile: [{ alloy, kg: batch }], batch, mode });
  return p ? p.scrapKg / batch : 0;
}

export function minCostCharge(problem) {
  const names = Object.keys(problem.materials);
  const constraints = { load: { min: problem.batch_lb } };
  for (const [el, [lo, hi]] of Object.entries(problem.limits_lb)) {
    constraints[`${el}_max`] = { max: hi };
    if (lo > 0) constraints[`${el}_min`] = { min: lo };
  }
  const variables = {};
  for (const n of names) {
    const m = problem.materials[n];
    const v = { cost: m.cost, load: 1 };
    for (const [el, [lo]] of Object.entries(problem.limits_lb)) {
      v[`${el}_max`] = m[el] ?? 0;
      if (lo > 0) v[`${el}_min`] = m[el] ?? 0;
    }
    if (problem.availability_lb?.[n] != null) {
      constraints[`cap_${n}`] = { max: problem.availability_lb[n] };
      v[`cap_${n}`] = 1;
    }
    variables[n] = v;
  }
  const res = solver.Solve({ optimize: "cost", opType: "min", constraints, variables });
  return { feasible: res.feasible, cost: res.result, amounts: Object.fromEntries(names.map(n => [n, res[n] ?? 0])) };
}
