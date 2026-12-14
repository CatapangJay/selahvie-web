import { chromium } from "playwright";
const [,, out, w = "1440", h = "900"] = process.argv;
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({ viewport: { width: +w, height: +h } });
await p.goto("http://localhost:3006/", { waitUntil: "networkidle" });
// scroll through to trigger reveals
const total = await p.evaluate(() => document.body.scrollHeight);
for (let y = 0; y < total; y += 600) { await p.evaluate((y) => scrollTo(0, y), y); await p.waitForTimeout(150); }
await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(1500);
await p.screenshot({ path: out + "-top.png" });
await p.screenshot({ path: out + "-full.png", fullPage: true });
await b.close();
