import { chromium } from "playwright";
const [,, out, w = "1440", h = "900"] = process.argv;
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({ viewport: { width: +w, height: +h } });
await p.goto("http://localhost:3006/", { waitUntil: "networkidle" });
const total = await p.evaluate(() => document.body.scrollHeight);
let i = 0;
for (let y = 900; y < total; y += 900) {
  for (let s = y - 900; s <= y; s += 150) { await p.mouse.wheel(0, 150); await p.waitForTimeout(80); }
  await p.waitForTimeout(1200);
  await p.screenshot({ path: `${out}-${i++}.png` });
}
await b.close();
