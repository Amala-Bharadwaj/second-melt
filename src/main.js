import { ALLOYS, ELEMENTS, ELEMENT_NAMES, SOURCES } from "./alloys.js";
import { plan, soloLimit, minCostCharge } from "./solve.js";
import ibm from "../data/ibm_e20_0127.json";

const $ = s => document.querySelector(s);
const NS = "http://www.w3.org/2000/svg";
const fmt = (v, d = 0) => v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
const pct = v => (v >= 0.995 ? fmt(v * 100, 0) : v >= 0.1 ? fmt(v * 100, 1) : fmt(v * 100, 2));
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

const PRESETS = {
  shop: { label: "Mixed machine-shop scrap into 6061", target: "6061", pile: [["6063", 400], ["5052", 300], ["A380.0", 200], ["7075", 100]] },
  cans: { label: "Used cans (bodies and lids) into 3104", target: "3104", pile: [["3104", 750], ["5182", 250]] },
  car: { label: "Car teardown into 319 engine castings", target: "319.0", pile: [["6111", 250], ["5182", 150], ["A356.0", 300], ["A380.0", 300]] },
  frames: { label: "Window frames into new 6063 extrusions", target: "6063", pile: [["6063", 600], ["6061", 200], ["3105", 200]] },
};

const state = { target: "6061", batch: 1000, mode: "guaranteed", pile: PRESETS.shop.pile.map(([alloy, kg]) => ({ alloy, kg })) };

function seriesColor(alloy) {
  if (ALLOYS[alloy].kind === "cast") return { "A356.0": "#8a7562", "319.0": "#6a5d52", "A380.0": "#4a3f38" }[alloy];
  return { "2": "#b5652f", "3": "#8a6fb0", "5": "#2f8f86", "6": "#3f78c2", "7": "#7f9a2c" }[alloy[0]];
}

function el(tag, attrs = {}, parent) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  parent?.appendChild(n);
  return n;
}

function alloyOptions(sel, value, short = false) {
  sel.innerHTML = "";
  for (const kind of ["wrought", "cast"]) {
    const g = document.createElement("optgroup");
    g.label = kind === "wrought" ? "Wrought alloys" : "Casting alloys";
    for (const [k, a] of Object.entries(ALLOYS)) if (a.kind === kind) g.append(new Option(short ? k : `${k}  ${a.use}`, k, false, k === value));
    sel.append(g);
  }
  sel.value = value;
}

function renderPile() {
  const box = $("#pile");
  box.innerHTML = "";
  state.pile.forEach((p, i) => {
    const row = document.createElement("div");
    row.className = "scrap";
    row.style.setProperty("--c", seriesColor(p.alloy));
    const sel = document.createElement("select");
    sel.setAttribute("aria-label", "Scrap alloy");
    alloyOptions(sel, p.alloy, true);
    sel.onchange = () => { p.alloy = sel.value; renderPile(); update(); };
    const kg = document.createElement("input");
    Object.assign(kg, { type: "number", min: 0, step: 50, value: p.kg });
    kg.setAttribute("aria-label", "Kilograms available");
    kg.oninput = () => { p.kg = Math.max(0, +kg.value || 0); update(false); };
    const rm = document.createElement("button");
    rm.className = "x"; rm.textContent = "Remove"; rm.setAttribute("aria-label", `Remove ${p.alloy} scrap`);
    rm.onclick = () => { state.pile.splice(i, 1); renderPile(); update(); };
    const alone = document.createElement("small");
    alone.className = "alone";
    alone.textContent = `${ALLOYS[p.alloy].use}. On its own, up to ${pct(soloLimit(state.target, p.alloy, state.mode))}% of a ${state.target} melt`;
    const unit = document.createElement("span"); unit.className = "unit"; unit.textContent = "kg";
    row.append(sel, kg, unit, rm, alone);
    box.append(row);
  });
}

let shown = null;
function tween(from, to, ms, step) {
  if (reduced || !from) return step(1);
  const t0 = performance.now();
  const frame = t => {
    const k = Math.min(1, (t - t0) / ms);
    step(1 - Math.pow(1 - k, 3));
    if (k < 1) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

function layersOf(p) {
  const out = p.charge.map(c => ({
    key: c.kind === "scrap" ? `s-${c.alloy}-${c.id}` : c.id,
    label: c.kind === "scrap" ? `${c.alloy} scrap` : c.kind === "primary" ? "Primary aluminium" : `Pure ${ELEMENT_NAMES[c.element].toLowerCase()}`,
    kg: c.kg,
    color: c.kind === "scrap" ? seriesColor(c.alloy) : c.kind === "primary" ? "url(#primaryFill)" : "#ffb020",
    kind: c.kind,
  }));
  const order = { scrap: 0, primary: 1, addition: 2 };
  return out.sort((a, b) => order[a.kind] - order[b.kind]);
}

function drawCrucible(p) {
  const svg = $("#crucible");
  svg.innerHTML = "";
  const defs = el("defs", {}, svg);
  const lg = el("linearGradient", { id: "primaryFill", x1: 0, x2: 1, y1: 0, y2: 0 }, defs);
  [["0", "#aeb6bd"], ["0.5", "#e3e7ea"], ["1", "#9aa3ab"]].forEach(([o, c]) => el("stop", { offset: o, "stop-color": c }, lg));
  const glow = el("radialGradient", { id: "glow", cx: "50%", cy: "50%", r: "50%" }, defs);
  [["0", "#ffd27a"], ["0.55", "#ff7a2a"], ["1", "#ff5a1f00"]].forEach(([o, c]) => el("stop", { offset: o, "stop-color": c }, glow));
  const hatch = el("pattern", { id: "hatch", width: 6, height: 6, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" }, defs);
  el("line", { x1: 0, y1: 0, x2: 0, y2: 6, stroke: "#1d1b1822", "stroke-width": 2 }, hatch);

  const inner = "M70 70 L310 70 L290 410 Q288 432 266 432 L114 432 Q92 432 90 410 Z";
  const clip = el("clipPath", { id: "inside" }, defs);
  el("path", { d: inner }, clip);

  el("path", { d: "M52 56 L328 56 L306 420 Q302 452 268 452 L112 452 Q78 452 74 420 Z", fill: "#2a2522", stroke: "#1d1b18", "stroke-width": 2 }, svg);
  el("path", { d: inner, fill: "#191512" }, svg);
  el("path", { d: inner, fill: "url(#hatch)", opacity: 0.6 }, svg);

  const top = 96, bottom = 432, H = bottom - top;
  const layers = layersOf(p);
  const g = el("g", { "clip-path": "url(#inside)" }, svg);
  const labels = el("g", {}, svg);
  const prev = shown;
  shown = Object.fromEntries(layers.map(l => [l.key, l.kg]));
  const rects = layers.map(l => ({ l, r: el("rect", { x: 60, width: 260, fill: l.color, stroke: "#14110f", "stroke-width": 1 }, g) }));
  const surface = el("ellipse", { cx: 190, rx: 118, ry: 9, fill: "url(#glow)", class: "surface" }, svg);

  const lead = [];
  tween(prev, shown, 650, k => {
    let y = bottom;
    rects.forEach(({ l, r }) => {
      const from = prev?.[l.key] ?? 0;
      const h = ((from + (l.kg - from) * k) / p.batch) * H;
      y -= h;
      r.setAttribute("y", y); r.setAttribute("height", Math.max(0, h));
      l.mid = y + h / 2; l.h = h;
    });
    surface.setAttribute("cy", y);
  });
  let y = bottom;
  layers.forEach(l => { const h = (l.kg / p.batch) * H; y -= h; l.mid = y + h / 2; l.h = h; });

  let lastY = 1e9;
  [...layers].sort((a, b) => b.mid - a.mid).forEach(l => {
    const ty = Math.min(l.mid, lastY - 34);
    lastY = ty;
    el("path", { d: `M300 ${l.mid} L326 ${l.mid} L340 ${ty} L346 ${ty}`, stroke: "#1d1b18", fill: "none", "stroke-width": 1 }, labels);
    const t = el("text", { x: 350, y: ty - 2, class: "lbl" }, labels);
    t.textContent = l.label;
    const t2 = el("text", { x: 350, y: ty + 12, class: "lblkg" }, labels);
    t2.textContent = `${fmt(l.kg, l.kg < 10 ? 1 : 0)} kg`;
  });
  svg.setAttribute("viewBox", `0 0 470 ${Math.max(470, bottom + 30)}`);
}

function drawGauges(p) {
  const box = $("#gaugeList");
  box.innerHTML = "";
  const hotSet = new Set(p.blockers.map(b => b.element));
  for (const e of ELEMENTS) {
    const m = p.melt[e];
    const [lo, hi] = m.window;
    const scale = Math.max(hi * 1.35, m.hi * 1.1, 0.05);
    const x = v => `${Math.min(100, (v / scale) * 100)}%`;
    const hot = hotSet.has(e);
    const row = document.createElement("div");
    row.className = "gauge" + (hot ? " hot" : "");
    row.innerHTML = `
      <div class="gname"><b>${e}</b><span>${ELEMENT_NAMES[e]}</span></div>
      <div class="track" title="Allowed ${lo > 0 ? `${lo} to ${hi}` : `up to ${hi}`} percent">
        <div class="win" style="left:${x(lo)};width:calc(${x(hi)} - ${x(lo)})"></div>
        <div class="melt" style="left:${x(m.lo)};width:max(3px, calc(${x(m.hi)} - ${x(m.lo)}))"></div>
      </div>
      <div class="gval">${fmt(m.lo, 2)}${p.mode === "guaranteed" ? `-${fmt(m.hi, 2)}` : ""}<small>${lo > 0 ? `${lo}-${hi}` : `max ${hi}`}${m.listed ? "" : " other"}</small>${hot ? '<em>at limit</em>' : ""}</div>`;
    box.append(row);
  }
}

function drawCharge(p) {
  const t = $("#chargeTable");
  const rows = layersOf(p).map(l => `<tr><td><i style="background:${l.color.startsWith("url") ? "#c9ced3" : l.color}"></i>${l.label}</td><td>${fmt(l.kg, 1)} kg</td><td>${pct(l.kg / p.batch)}%</td></tr>`).join("");
  t.innerHTML = `<thead><tr><th>Material</th><th>Charge</th><th>Share</th></tr></thead><tbody>${rows}</tbody>`;
}

function blockerText(p) {
  if (p.pileExhausted) return `Every kilogram of this pile fits. Add more scrap to find the element that stops it.`;
  const b = p.blockers[0];
  if (!b) return `The pile is limited by the batch size.`;
  const left = p.available - p.scrapKg;
  const others = p.blockers.slice(1).map(x => ELEMENT_NAMES[x.element].toLowerCase());
  return `<b>${ELEMENT_NAMES[b.element]}</b> is what stops more scrap. ${fmt(left, 0)} kg of the pile stays out. A ${ELEMENT_NAMES[b.element].toLowerCase()} limit 10 percent looser would let in ${fmt(b.extraKg, 1)} kg more.${others.length ? ` Also at its limit: ${others.join(", ")}.` : ""}`;
}

function update(redrawPile = true) {
  state.batch = Math.max(100, +$("#batch").value || 1000);
  const p = plan(state);
  if (!p) return;
  $("#share").textContent = `${pct(p.recycledShare)}%`;
  $("#co2").textContent = fmt(p.co2Saved, 2);
  $("#gTarget").textContent = state.target;
  $("#targetUse").textContent = `${ALLOYS[state.target].use}. Limits from the Aluminum Association ${ALLOYS[state.target].kind === "cast" ? "Pink" : "Teal"} Sheets.`;
  $("#modeNote").textContent = state.mode === "guaranteed"
    ? "Every scrap element sits at the edge of its alloy's spec, so the melt is in spec whatever the scrap really contains."
    : "Scrap sits in the middle of its alloy's spec, as if each lot had been measured.";
  $("#blocker").innerHTML = blockerText(p);
  drawCrucible(p);
  drawGauges(p);
  drawCharge(p);
  if (redrawPile) renderPile();
  else document.querySelectorAll(".scrap .alone").forEach((n, i) => {
    const a = state.pile[i]?.alloy;
    if (a) n.textContent = `${ALLOYS[a].use}. On its own, up to ${pct(soloLimit(state.target, a, state.mode))}% of a ${state.target} melt`;
  });
}

function loadPreset(key) {
  const pr = PRESETS[key];
  state.target = pr.target;
  state.pile = pr.pile.map(([alloy, kg]) => ({ alloy, kg }));
  $("#target").value = pr.target;
  shown = null;
  update();
}

let matrixDone = false;
function buildMatrix() {
  if (matrixDone) return;
  matrixDone = true;
  const names = Object.keys(ALLOYS);
  const grid = $("#matrix");
  grid.style.setProperty("--n", names.length);
  grid.innerHTML = `<div class="corner"><span>target</span><span>scrap</span></div>` + names.map(n => `<div class="colh">${n}</div>`).join("");
  const cells = [];
  names.forEach(s => {
    grid.insertAdjacentHTML("beforeend", `<div class="rowh" style="--c:${seriesColor(s)}">${s}</div>`);
    names.forEach(t => {
      const c = document.createElement("button");
      c.className = "cell";
      c.dataset.s = s; c.dataset.t = t;
      grid.append(c);
      cells.push(c);
    });
  });
  let i = 0;
  const chunk = () => {
    const end = Math.min(cells.length, i + 24);
    for (; i < end; i++) {
      const c = cells[i];
      const p = plan({ target: c.dataset.t, pile: [{ alloy: c.dataset.s, kg: 1000 }], batch: 1000, mode: "guaranteed" });
      const v = p.recycledShare;
      const b = p.blockers[0]?.element ?? "";
      c.style.setProperty("--v", v);
      c.innerHTML = `<span>${v >= 0.995 ? "100" : fmt(v * 100, v < 0.1 ? 1 : 0)}</span><small>${b}</small>`;
      c.setAttribute("aria-label", `${c.dataset.s} scrap into ${c.dataset.t}: up to ${pct(v)} percent${b ? `, limited by ${ELEMENT_NAMES[b].toLowerCase()}` : ""}`);
      c.dataset.note = v >= 0.995 ? `${c.dataset.s} scrap can make up the whole ${c.dataset.t} melt.` : `Up to ${pct(v)}% of a ${c.dataset.t} melt can be ${c.dataset.s} scrap. ${b ? `${ELEMENT_NAMES[b]} stops it.` : ""}`;
      const show = () => { $("#mapNote").textContent = c.dataset.note; grid.querySelectorAll(".cross").forEach(n => n.classList.remove("cross")); };
      c.onmouseenter = show; c.onfocus = show;
      c.onclick = () => {
        state.target = c.dataset.t;
        state.pile = [{ alloy: c.dataset.s, kg: 1000 }];
        $("#target").value = state.target;
        shown = null;
        selectTab("plan");
        update();
      };
    }
    if (i < cells.length) setTimeout(chunk, 0);
  };
  chunk();
  $("#mapNote").textContent = "Hover a cell to read it. Darker orange means more of that scrap can be reused.";
}

function runIbm() {
  const r = minCostCharge(ibm);
  const rows = Object.entries(ibm.published_solution_lb).map(([n, v]) => {
    const ours = r.amounts[n];
    return `<tr><td>${n}</td><td>${fmt(v, 3)}</td><td>${fmt(ours, 3)}</td><td class="${Math.abs(ours - v) < 0.001 ? "ok" : "bad"}">${fmt(Math.abs(ours - v), 3)}</td></tr>`;
  }).join("");
  $("#ibmTable").innerHTML = `<thead><tr><th>Material</th><th>IBM 1620 (lb)</th><th>This solver (lb)</th><th>Difference</th></tr></thead><tbody>${rows}
    <tr class="total"><td>Total cost</td><td>$${fmt(ibm.published_cost, 3)}</td><td>$${fmt(r.cost, 3)}</td><td class="${Math.abs(r.cost - ibm.published_cost) < 0.001 ? "ok" : "bad"}">${fmt(Math.abs(r.cost - ibm.published_cost), 3)}</td></tr></tbody>`;
}

function hand() {
  const cases = [["2024", "6063", 0.10, 4.9, "Cu"], ["2024", "5052", 0.10, 4.9, "Cu"], ["6111", "6063", 0.10, 0.9, "Cu"]];
  $("#handTable").innerHTML = `<thead><tr><th>Scrap into alloy</th><th>By hand</th><th>Solver</th></tr></thead><tbody>` + cases.map(([s, t, tmax, smax, e]) => {
    const want = tmax / smax, got = soloLimit(t, s);
    return `<tr><td>${s} into ${t} (${e} ${tmax} / ${smax})</td><td>${fmt(want * 100, 3)}%</td><td class="${Math.abs(got - want) < 1e-6 ? "ok" : "bad"}">${fmt(got * 100, 3)}%</td></tr>`;
  }).join("") + "</tbody>";
}

function selectTab(name) {
  document.querySelectorAll(".tabs button").forEach(b => b.setAttribute("aria-selected", b.dataset.tab === name));
  document.querySelectorAll(".panel").forEach(p => p.classList.toggle("active", p.id === name));
  if (name === "map") buildMatrix();
  history.replaceState(null, "", `#${name}`);
}

alloyOptions($("#target"), state.target);
$("#target").onchange = e => { state.target = e.target.value; update(); };
$("#batch").oninput = () => update(false);
document.querySelectorAll("#mode button").forEach(b => b.onclick = () => {
  state.mode = b.dataset.mode;
  document.querySelectorAll("#mode button").forEach(x => x.setAttribute("aria-checked", x === b));
  update();
});
$("#addScrap").onclick = () => { state.pile.push({ alloy: "6063", kg: 200 }); renderPile(); update(); };
for (const [k, pr] of Object.entries(PRESETS)) $("#preset").append(new Option(pr.label, k));
$("#preset").onchange = e => { if (e.target.value) loadPreset(e.target.value); e.target.value = ""; };
document.querySelectorAll(".tabs button").forEach(b => b.onclick = () => selectTab(b.dataset.tab));
$("#runIbm").onclick = runIbm;
$("#sourceList").innerHTML = SOURCES.map(s => `<li><b>${s.what}.</b> ${s.cite} <a href="${s.url}" target="_blank" rel="noopener">${s.url.replace(/^https:\/\//, "").slice(0, 60)}</a></li>`).join("");
hand();
update();
const start = location.hash.slice(1);
if (["plan", "map", "check", "sources"].includes(start)) selectTab(start);
