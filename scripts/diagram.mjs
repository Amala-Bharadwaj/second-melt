import { chromium } from "playwright";
import { fileURLToPath } from "node:url";
const b = await chromium.launch({ channel: "msedge" });
const p = await b.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1.25 });
await p.goto(new URL("./diagram.html", import.meta.url).href);
await p.waitForTimeout(1500);
await p.screenshot({ path: fileURLToPath(new URL("../gallery/10-how-it-works.png", import.meta.url)) });
await b.close();
