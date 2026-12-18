// Reads the report file in pieces so a big file never freezes the page. Nothing leaves the phone.
import { Aggregator } from "./lib/report.js";
self.onmessage = async (e) => {
  const { file, tz } = e.data; const g = new Aggregator({ tzOffsetMin: tz });
  try {
    const reader = file.stream().getReader(); const dec = new TextDecoder(); let buf = ""; let read = 0; let n = 0;
    for (;;) {
      const { done, value } = await reader.read(); if (done) break;
      read += value.length; buf += dec.decode(value, { stream: true });
      let start = 0, i;
      while ((i = buf.indexOf("\n", start)) !== -1) { g.addLine(buf.slice(start, i)); start = i + 1; }
      buf = buf.slice(start);
      if (buf.length > 5e6) throw new Error("This does not look like an App Privacy Report.");
      if (++n % 8 === 0) self.postMessage({ progress: Math.min(1, read / (file.size || 1)) });
    }
    buf += dec.decode(); if (buf.trim()) g.addLine(buf);
    self.postMessage({ result: g.result() });
  } catch (err) { self.postMessage({ error: String((err && err.message) || err) }); }
};
