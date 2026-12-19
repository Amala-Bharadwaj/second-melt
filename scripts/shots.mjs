import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";

const root = new URL("../docs/", import.meta.url).pathname.replace(/^\/(\w:)/, "$1");
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png" };
const server = createServer(async (req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]);
  if (p.endsWith("/")) p += "index.html";
  try { const body = await readFile(join(root, p)); res.writeHead(200, { "content-type": types[extname(p)] || "application/octet-stream" }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
}).listen(0);
const url = `http://localhost:${server.address().port}/`;

const shots = process.argv[2] ? JSON.parse(process.argv[2]) : null;
const browser = await chromium.launch({ channel: "msedge" });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1.25 });
const errors = [];
page.on("pageerror", e => errors.push(e.message));
page.on("console", m => m.type() === "error" && errors.push(m.text()));
const out = new URL("../gallery/", import.meta.url).pathname.replace(/^\/(\w:)/, "$1");

async function shot(name, fn) {
  await page.goto(url);
  await page.waitForTimeout(900);
  if (fn) await fn(page);
  await page.waitForTimeout(900);
  await page.screenshot({ path: join(out, name), fullPage: name.includes("map.png") });
  console.log("saved", name);
}

const sel = (s, v) => async p => { await p.selectOption(s, v); };
const all = {
  "01-plan-shop-scrap.png": null,
  "02-worst-vs-assayed.png": async p => { await p.click('[data-mode="nominal"]'); },
  "03-can-loop-3104.png": sel("#preset", "cans"),
  "04-car-teardown-319.png": sel("#preset", "car"),
  "05-window-frames-6063.png": sel("#preset", "frames"),
  "06-compatibility-map.png": async p => { await p.click('[data-tab="map"]'); await p.waitForTimeout(2500); await p.hover('.cell[data-s="7075"][data-t="6061"]'); },
  "07-ibm-known-answer.png": async p => { await p.click('[data-tab="check"]'); await p.click("#runIbm"); },
  "08-sources-and-limits.png": async p => { await p.click('[data-tab="sources"]'); },
  "09-map-pair-to-plan.png": async p => { await p.click('[data-tab="map"]'); await p.waitForTimeout(2500); await p.click('.cell[data-s="A380.0"][data-t="6063"]'); },
};
for (const [name, fn] of Object.entries(all)) if (!shots || shots.includes(name)) await shot(name, fn);
await browser.close();
server.close();
console.log(errors.length ? "ERRORS: " + errors.join(" | ") : "no console errors");
