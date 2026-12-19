import { readFileSync, writeFileSync } from "node:fs";
import { minCostCharge, plan, soloLimit } from "../src/solve.js";
import { ALLOYS, PRIMARY } from "../src/alloys.js";

let ok = true;
const ibm = JSON.parse(readFileSync(new URL("../data/ibm_e20_0127.json", import.meta.url)));
const r = minCostCharge(ibm);
ok &&= Math.abs(r.cost - ibm.published_cost) < 0.001;
console.log("IBM 1960s example: cost", r.cost.toFixed(3), "published", ibm.published_cost);
for (const [n, v] of Object.entries(ibm.published_solution_lb)) {
  const pass = Math.abs(r.amounts[n] - v) < 0.001;
  ok &&= pass;
  console.log(" ", n.padEnd(5), r.amounts[n].toFixed(3).padStart(9), String(v).padStart(9), pass ? "match" : "MISMATCH");
}
ok &&= Object.entries(r.amounts).every(([n, v]) => v < 1e-6 || n in ibm.published_solution_lb);

const hand = [
  ["6063", "2024", 0.10 / 4.9, "copper 0.10 / 4.9"],
  ["5052", "2024", 0.10 / 4.9, "copper 0.10 / 4.9"],
  ["6063", "6111", 0.10 / 0.9, "copper 0.10 / 0.9"],
];
for (const [t, s, want, why] of hand) {
  const got = soloLimit(t, s);
  const pass = Math.abs(got - want) < 1e-6;
  ok &&= pass;
  console.log(`${s} scrap into ${t}: ${(got * 100).toFixed(3)}% vs hand ${(want * 100).toFixed(3)}% (${why})`, pass ? "match" : "MISMATCH");
}

const names = Object.keys(ALLOYS);
const self = names.filter(a => Math.abs(soloLimit(a, a) - 1) > 1e-9);
ok &&= self.length === 0;
console.log("every alloy's own scrap fills 100% of it:", self.length === 0 ? "yes" : self.join(","));
let seed = 7;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const cases = [];
for (let i = 0; i < 200; i++) {
  const target = names[Math.floor(rand() * names.length)];
  const pile = Array.from({ length: 1 + Math.floor(rand() * 4) }, () => ({ alloy: names[Math.floor(rand() * names.length)], kg: Math.round(rand() * 800) }));
  const mode = rand() < 0.5 ? "guaranteed" : "nominal";
  const p = plan({ target, pile, batch: 1000, mode });
  for (const m of Object.values(p.melt)) ok &&= m.hi <= m.window[1] + 1e-7 && m.lo >= m.window[0] - 1e-7;
  cases.push({ target, pile, mode, scrapKg: p.scrapKg, additionsKg: p.additions.reduce((s, a) => s + a.kg, 0) });
}
writeFileSync(new URL("../test/cases.json", import.meta.url), JSON.stringify({ alloys: ALLOYS, primary: PRIMARY, cases }));
console.log("200 random piles solved, every melt inside its window:", ok);
process.exit(ok ? 0 : 1);
