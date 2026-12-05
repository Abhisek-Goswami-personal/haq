import { chromium } from "playwright";
const b = await chromium.launch(); const p = await (await b.newContext()).newPage();
await p.addInitScript(()=>{localStorage.setItem("haq.lang","hi")});
await p.goto("http://127.0.0.1:8801/report.html"); await p.waitForTimeout(900);
const r = await p.evaluate(async () => {
  const d = document.createElement("div"); d.innerHTML = "<p>toString</p><p>constructor</p><p>__proto__</p><p>hasOwnProperty</p><p>valueOf</p>"; document.querySelector("main").append(d);
  await new Promise((r) => setTimeout(r, 300));
  const { t } = await import("./i18n.js");
  return { dom: [...d.querySelectorAll("p")].map((x) => x.textContent), t: ["toString", "constructor", "__proto__"].map((k) => String(t(k))) };
});
console.log(JSON.stringify(r)); await b.close();
