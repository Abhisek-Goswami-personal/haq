import { chromium } from "playwright";
const b = await chromium.launch(); const p = await (await b.newContext()).newPage();
const failed = [], hit = [];
p.on("requestfailed", (r) => failed.push(`${r.url()} -> ${r.failure()?.errorText}`));
await p.route("https://evil.example/**", (r) => { hit.push(r.request().url()); r.fulfill({ status: 200, body: "" }); });
await p.goto("http://127.0.0.1:8804/evaltest.html"); await p.waitForTimeout(1200);
console.log("page result:", await p.title()); console.log("reached the network:", JSON.stringify(hit)); console.log("failed:", JSON.stringify(failed));
await b.close();
