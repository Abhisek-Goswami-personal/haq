import { chromium, devices } from "playwright";
const b = await chromium.launch(); const leaks = {};
for (const where of ["summary", "result", "sos"]) {
  const p = await (await b.newContext(devices["iPhone 13"])).newPage();
  await p.addInitScript(() => localStorage.setItem("haq.lang", "hi"));
  let body = "";
  await p.route("https://libretranslate.com/**", async (r) => { body += r.request().postData() || ""; const q = JSON.parse(r.request().postData()).q; r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ translatedText: q }) }); });
  await p.goto("http://127.0.0.1:8801/report.html#example=uber-driver"); await p.waitForTimeout(1200);
  if (where === "summary") await p.evaluate(() => document.querySelector('[data-go="6"]').click());
  if (where === "result") await p.evaluate(() => { document.getElementById("confirm").checked = true; const g = document.getElementById("go"); g.hidden = false; g.click(); });
  if (where === "sos") await p.evaluate(() => { document.getElementById("sos-open")?.click(); for (const [id, v] of [["sos-name", "Didi Rina"], ["sos-me-name", "Asha Verma"]]) { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); } });
  await p.setInputFiles("#files", [{ name: "asha-private-photo.png", mimeType: "image/png", buffer: Buffer.from("x") }]).catch(() => {});
  await p.waitForTimeout(600);
  await p.evaluate(() => document.getElementById("mt-go")?.click()); await p.waitForTimeout(1500);
  leaks[where] = ["Asha Verma", "Ramesh", "98xxxxxx10", "Galleria", "obscene words", "asha-private-photo", "Didi Rina", "449128"].filter((w) => body.includes(w));
  leaks[where + "_sentChars"] = body.length;
  await p.context().close();
}
console.log(JSON.stringify(leaks)); await b.close();
