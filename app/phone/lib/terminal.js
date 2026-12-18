// Network and app statistics from a computer terminal. Haq never runs anything and never
// collects anything: it SHOWS read-only commands, the person runs them, and the output is read
// here on this device (a file or pasted text), then dropped. Parsers are tolerant: unknown lines are
// skipped. Formats come from common tool output and need testing on real devices.
export const SAFETY = [
  "Haq only shows text. It never runs anything.",
  "Every command here only reads. None changes a setting, installs, deletes or sends anything.",
  "Never run a command someone sent you, or one a website you did not open on purpose tells you to. Scammers use this trick.",
  "Check that what you press Enter on matches the box on this screen.",
  "The output lists app names and network addresses. Keep it private. Haq reads it here and never stores or sends it.",
];
export const COMMANDS = {
  win: [
    { id: "win-conn", title: "Who your computer is talking to right now", where: "PowerShell (not as administrator)",
      cmd: "Get-NetTCPConnection | Select-Object State,RemoteAddress,RemotePort,@{n='Process';e={(Get-Process -Id $_.OwningProcess -ErrorAction SilentlyContinue).ProcessName}} | ConvertTo-Csv -NoTypeInformation",
      save: "Get-NetTCPConnection | Select-Object State,RemoteAddress,RemotePort,@{n='Process';e={(Get-Process -Id $_.OwningProcess -ErrorAction SilentlyContinue).ProcessName}} | ConvertTo-Csv -NoTypeInformation > \"$HOME\\Desktop\\haq-connections.txt\"",
      does: "Lists current network connections and the program behind each.", shows: "A snapshot of right now, not a total over time." },
    { id: "win-adapters", title: "Data sent and received since the computer started", where: "PowerShell (not as administrator)",
      cmd: "Get-NetAdapterStatistics | Format-List Name,ReceivedBytes,SentBytes", does: "Shows bytes in and out for each network connection of this computer.", shows: "Totals per adapter, not per app." },
  ],
  mac: [
    { id: "mac-lsof", title: "Who your Mac is talking to right now", where: "Terminal", cmd: "lsof -i -nP", save: "lsof -i -nP > ~/Desktop/haq-lsof.txt",
      does: "Lists open network connections and the program behind each. It shows your own programs without needing a password.", shows: "A snapshot of right now. Addresses are numbers; Haq does not guess whose they are." },
    { id: "mac-netstat", title: "Data sent and received since the Mac started", where: "Terminal", cmd: "netstat -ib", does: "Shows bytes in and out for each network interface.", shows: "Totals per interface, not per app." },
  ],
};

// ---------- helpers ----------
const csvLine = (l) => { const o = []; let c = "", q = false; for (let i = 0; i < l.length; i++) { const ch = l[i]; if (q) { if (ch === '"') { if (l[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; } else if (ch === '"') q = true; else if (ch === ",") { o.push(c); c = ""; } else c += ch; } o.push(c); return o; };
const hostPort = (s) => { const i = s.lastIndexOf(":"); return i < 0 ? [s, ""] : [s.slice(0, i).replace(/^\[|\]$/g, ""), s.slice(i + 1)]; };
export const isLocal = (a) => !a || a === "*" || a === "0.0.0.0" || a === "::" || a === "::1" || /^127\./.test(a) || /^fe80:/i.test(a);
export const isLan = (a) => /^10\./.test(a) || /^192\.168\./.test(a) || /^172\.(1[6-9]|2\d|3[01])\./.test(a) || /^169\.254\./.test(a) || /^f[cd][0-9a-f]{2}:/i.test(a);

function groupConns(rows) {
  const by = new Map(); const listening = [];
  for (const r of rows) {
    const p = by.get(r.proc) || { name: r.proc, conns: 0, external: new Set(), lan: 0, ports: new Set(), listen: new Set() };
    if (r.listen) { p.listen.add(r.port); if (r.all) listening.push({ name: r.proc, port: r.port }); by.set(r.proc, p); continue; }
    if (isLocal(r.remote)) { by.set(r.proc, p); continue; }
    p.conns++; if (isLan(r.remote)) p.lan++; else { p.external.add(r.remote); p.ports.add(r.port); } by.set(r.proc, p);
  }
  const processes = [...by.values()].map((p) => ({ name: p.name, conns: p.conns, external: p.external.size, lan: p.lan, ports: [...p.ports].slice(0, 6), listen: [...p.listen].slice(0, 8), sample: [...p.external].slice(0, 5) })).sort((a, b) => b.external - a.external || b.conns - a.conns);
  return { kind: "conn", total: rows.length, processes, listening };
}
export function parseWinConn(text) {
  const rows = []; let idx = null;
  for (const line of text.split("\n")) {
    if (!line.trim()) continue; const f = csvLine(line.trim());
    if (!idx) { const h = f.map((x) => x.toLowerCase()); if (h.includes("remoteaddress")) idx = { s: h.indexOf("state"), a: h.indexOf("remoteaddress"), p: h.indexOf("remoteport"), n: h.indexOf("process") }; continue; }
    const state = (f[idx.s] || "").toLowerCase(); const remote = f[idx.a] || ""; const proc = (f[idx.n] || "").trim() || "(system or unnamed)";
    rows.push({ proc, remote, port: f[idx.p] || "", listen: state === "listen", all: state === "listen" && (remote === "0.0.0.0" || remote === "::") });
  }
  return groupConns(rows);
}
export function parseLsof(text) {
  const rows = [];
  for (const line of text.split("\n")) {
    const m = /^(\S+)\s+(\d+)\s+\S+\s+\S+\s+(IPv4|IPv6)\s+\S+\s+\S+\s+(TCP|UDP)\s+(.+?)(?:\s+\((\w+)\))?\s*$/.exec(line); if (!m) continue;
    const proc = m[1].replace(/\\x20/g, " "); const name = m[5]; const st = m[6] || "";
    if (name.includes("->")) { const [, r] = name.split("->"); const [rh, rp] = hostPort(r); rows.push({ proc, remote: rh, port: rp, listen: false }); }
    else { const [lh, lp] = hostPort(name); const listen = st === "LISTEN" || m[4] === "UDP"; rows.push({ proc, remote: "", port: lp, listen, all: listen && (lh === "*" || lh === "0.0.0.0" || lh === "::") }); }
  }
  return groupConns(rows);
}
export function parseAdapters(text) {
  const rows = []; let cur = null;
  for (const line of text.split("\n")) {
    const m = /^\s*(\w+)\s*:\s*(.+?)\s*$/.exec(line); if (!m) continue;
    if (m[1] === "Name") { cur = { name: m[2], rx: 0, tx: 0 }; rows.push(cur); } else if (cur && m[1] === "ReceivedBytes") cur.rx = Number(m[2]) || 0; else if (cur && m[1] === "SentBytes") cur.tx = Number(m[2]) || 0;
  }
  return { kind: "adapters", rows: rows.filter((r) => r.rx || r.tx) };
}
export function parseNetstatIb(text) {
  const rows = []; const seen = new Set();
  for (const line of text.split("\n")) {
    const f = line.trim().split(/\s+/); if (f.length < 8 || f[0] === "Name") continue;
    if (!/^<Link#\d+>$/.test(f[2] || "")) continue; if (seen.has(f[0])) continue; seen.add(f[0]);
    const n = f.length; const rx = Number(f[n - 5]), tx = Number(f[n - 2]); if (Number.isFinite(rx) && Number.isFinite(tx) && (rx || tx)) rows.push({ name: f[0], rx, tx });
  }
  return { kind: "adapters", rows };
}

export function detect(text) {
  const t = String(text).trim(); if (!t) return null;
  if (/"State"\s*,\s*"RemoteAddress"/i.test(t)) return "winconn";
  if (/^COMMAND\s+PID\s+USER/m.test(t)) return "lsof";
  if (/^Name\s+Mtu\s+Network/m.test(t)) return "netstatib";
  if (/^\s*ReceivedBytes\s*:/m.test(t) && /^\s*Name\s*:/m.test(t)) return "adapters";
  return null;
}
export function parseAny(text) {
  const k = detect(text); if (!k) return null;
  return { winconn: parseWinConn, lsof: parseLsof, netstatib: parseNetstatIb, adapters: parseAdapters }[k](text);
}
export const fmtBytes = (n) => (n >= 1e9 ? (n / 1e9).toFixed(1) + " GB" : n >= 1e6 ? (n / 1e6).toFixed(1) + " MB" : (n / 1e3).toFixed(0) + " KB");

// What is in the paste box, in words a person can act on. Never throws.
export function diagnose(text) {
  const t = String(text || "").trim();
  if (!t) return { state: "empty", msg: "Waiting. Paste what appeared after you pressed Enter." };
  if (/command not found|is not recognized|not recognised|no such file/i.test(t) && t.length < 400) return { state: "notfound", msg: "Your computer did not understand the command. Copy the whole grey box again, with nothing missing." };
  if (/permission denied|operation not permitted|access is denied/i.test(t) && t.length < 600) return { state: "denied", msg: "Your computer said no. Close the window, open a normal one (not as administrator) and try again." };
  if (/^(lsof|netstat|Get-Net|Get-Process)/i.test(t) && t.split("\n").length < 3) return { state: "echo", msg: "That is the command, not the answer. Paste the command into the Terminal window, press Enter, then copy what appears there." };
  const r = parseAny(t);
  if (!r) return { state: "unknown", msg: "I cannot read this. It does not look like the answer to this check. Did everything that appeared get copied?" };
  const what = { conn: "a list of what your computer is talking to", adapters: "how much data went in and out" }[r.kind] || "a result";
  return { state: "ok", msg: "Got it. This looks like " + what + ".", result: r };
}
