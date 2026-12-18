import { test } from "node:test";
import assert from "node:assert/strict";
import { COMMANDS, SAFETY, detect, parseAny, parseWinConn, parseLsof, parseAdapters, parseNetstatIb } from "../../app/phone/lib/terminal.js";
import { between, sentence } from "../../app/phone/lib/between.js";
import { TERMS, decode } from "../../app/phone/lib/glossary.js";
import { buildLetter, observedLines } from "../../app/phone/lib/proof.js";
import { parseText } from "../../app/phone/lib/report.js";
import { sampleReport } from "./fixtures.mjs";
import { score } from "../../app/phone/lib/risk.js";

const WIN = `"State","RemoteAddress","RemotePort","Process"
"Established","142.250.80.46","443","chrome"
"Established","142.250.80.47","443","chrome"
"Established","31.13.65.36","443","Teams"
"Established","192.168.1.20","445","System"
"Established","127.0.0.1","5000","node"
"Listen","0.0.0.0","0","svchost"
"Listen","::","0","svchost"
"Established","8.8.8.8","53",""
`;
const LSOF = `COMMAND     PID USER   FD   TYPE             DEVICE SIZE/OFF NODE NAME
Google     1234   me   30u  IPv4 0x1234abcd      0t0  TCP 192.168.1.5:54321->142.250.80.46:443 (ESTABLISHED)
Google     1234   me   31u  IPv4 0x1234abce      0t0  TCP 192.168.1.5:54322->142.250.80.47:443 (ESTABLISHED)
Slack\\x20H  2222   me   12u  IPv4 0x1234abcf      0t0  TCP 192.168.1.5:5555->34.1.2.3:443 (ESTABLISHED)
rapportd    400   me    8u  IPv4 0x1234abd0      0t0  TCP *:49152 (LISTEN)
mDNSRespo    99 _mdnsr   7u  IPv4 0x1234abd1      0t0  UDP *:5353
node       3000   me   20u  IPv6 0x1234abd2      0t0  TCP [::1]:3000->[::1]:60000 (ESTABLISHED)
`;
const NETSTAT = `Name       Mtu   Network       Address            Ipkts Ierrs     Ibytes    Opkts Oerrs     Obytes  Coll
lo0        16384 <Link#1>                         12345     0    9876543    12345     0    9876543     0
en0        1500  <Link#6>    a4:83:e7:00:00:01  5000000     0 6123456789  3000000     0 1234567890     0
en0        1500  192.168.1     192.168.1.5       5000000     -  6123456789  3000000     -  1234567890     -
`;
const ADAPT = `Name            : Wi-Fi
ReceivedBytes   : 5123456789
SentBytes       : 1234567890

Name            : Ethernet
ReceivedBytes   : 0
SentBytes       : 0
`;

test("every command is read-only: frozen list, no write or run verbs", () => {
  const cmds = Object.values(COMMANDS).flat().flatMap((c) => [c.cmd, c.save].filter(Boolean));
  const deny = /\b(sudo|rm|del|rmdir|Remove-\w+|Set-\w+|New-\w+|Start-\w+|Stop-\w+|Invoke-\w+|iex|curl|wget|chmod|chown|install|uninstall|push|pull|reboot|kill|taskkill|netsh|reg|dd|mkfs|Format-Volume|Format-Disk)\b|;|&&|\|\s*(sh|bash|cmd|powershell)\b|`|\$\(/i;
  const calc = /@\{n='Process';e=\{\(Get-Process -Id \$_\.OwningProcess -ErrorAction SilentlyContinue\)\.ProcessName\}\}/; // the one allowed PowerShell column
  for (const c of cmds) { assert.doesNotMatch(c.replace(calc, ""), deny, c); if (c.includes(">")) assert.match(c, /^[^>]+> ("\$HOME\\Desktop\\haq-[\w.-]+"|~\/Desktop\/haq-[\w.-]+|haq-[\w.-]+)$/, c);}
  assert.deepEqual(Object.values(COMMANDS).flat().map((c) => c.cmd).sort(), [
    "Get-NetAdapterStatistics | Format-List Name,ReceivedBytes,SentBytes",
    "Get-NetTCPConnection | Select-Object State,RemoteAddress,RemotePort,@{n='Process';e={(Get-Process -Id $_.OwningProcess -ErrorAction SilentlyContinue).ProcessName}} | ConvertTo-Csv -NoTypeInformation",
    "lsof -i -nP", "netstat -ib"].sort());
});
test("the safety text warns against commands from others and says Haq never runs anything", () => { const t = SAFETY.join(" "); assert.match(t, /never runs anything/i); assert.match(t, /someone sent you/i); assert.match(t, /never stores or sends/i); });
test("every command has a plain explanation and where to run it", () => { for (const c of Object.values(COMMANDS).flat()) { assert.ok(c.title && c.where && c.does && c.shows, c.id); } });
test("detect picks the right parser, or none", () => {
  assert.equal(detect(WIN), "winconn"); assert.equal(detect(LSOF), "lsof"); assert.equal(detect(NETSTAT), "netstatib"); assert.equal(detect(ADAPT), "adapters");
  assert.equal(detect("hello world"), null); assert.equal(detect("  "), null); assert.equal(parseAny("hello"), null);
});
test("Windows connections: per program, outside vs local, listeners", () => {
  const r = parseWinConn(WIN); const chrome = r.processes.find((p) => p.name === "chrome");
  assert.equal(chrome.external, 2); assert.equal(chrome.conns, 2); assert.equal(r.processes.find((p) => p.name === "System").lan, 1); assert.equal(r.processes.find((p) => p.name === "node").conns, 0);
  assert.deepEqual(r.listening.map((l) => l.name), ["svchost", "svchost"]); assert.ok(r.processes.some((p) => p.name === "(system or unnamed)"));
});
test("macOS lsof: remote addresses, listeners, escaped names, IPv6 loopback", () => {
  const r = parseLsof(LSOF); assert.equal(r.processes.find((p) => p.name === "Google").external, 2); assert.ok(r.processes.some((p) => p.name === "Slack H"));
  assert.ok(r.listening.some((l) => l.name === "rapportd" && l.port === "49152")); assert.equal(r.processes.find((p) => p.name === "node").conns, 0);
});
test("macOS netstat and Windows adapters give bytes in and out", () => {
  const n = parseNetstatIb(NETSTAT); assert.deepEqual(n.rows.map((x) => [x.name, x.rx, x.tx]), [["lo0", 9876543, 9876543], ["en0", 6123456789, 1234567890]]);
  const a = parseAdapters(ADAPT); assert.deepEqual(a.rows, [{ name: "Wi-Fi", rx: 5123456789, tx: 1234567890 }]);
});
test("garbage and hostile text never throw", () => { for (const t of ["", "\u0000\u0001", "Package [", '"State","RemoteAddress"', "COMMAND PID USER\n<script>"]) assert.doesNotThrow(() => parseAny(t)); });
test("parsers keep nothing: no storage or network in the module", async () => {
  const { readFile } = await import("node:fs/promises"); const s = await readFile(new URL("../../app/phone/lib/terminal.js", import.meta.url), "utf8");
  assert.doesNotMatch(s, /localStorage|sessionStorage|indexedDB|fetch\(|XMLHttpRequest|sendBeacon/);
});

const report = () => parseText(sampleReport(Date.parse("2026-12-12T12:00:00Z")), { tzOffsetMin: 0 });
test("between apps: a company seen by two apps is found, with 'could' wording and no guessing", () => {
  const b = between(report()); const g = b.rows.find((r) => r.company === "Google");
  assert.equal(g.shared, true); assert.equal(g.profiling, true); assert.equal(g.apps.length, 2); assert.ok(b.sharedProfiling >= 1);
  assert.ok(b.linked.some((p) => [p.a, p.b].sort().join() === "com.sample.flashlight,com.sample.shopping" && p.via.includes("Google")));
  assert.match(sentence(g), /could link what you do in each one/); assert.match(sentence(g), /not what was sent/); assert.doesNotMatch(sentence(g), /\b(is tracking you|illegal|spying)\b/i);
  assert.ok(!b.rows.some((r) => r.company === "unknown" || r.company.startsWith("unnamed")));
  const cdn = b.rows.find((r) => r.company === "Amazon CloudFront"); assert.equal(cdn.profiling, false); assert.match(sentence({ ...cdn, shared: true, apps: ["A", "B"] }), /common/);
});
test("between apps: the same company reached by one app is not called 'between'", () => { const b = between(report()); assert.equal(b.rows.find((r) => r.company === "Meta").shared, false); });
test("plain words: finds phrases in pasted text, whole words only, with something to ask", () => {
  const hits = decode("We share anonymised data with trusted partners. Our retailer does the selling. Cancel anytime. We may sell your data."); const ids = hits.map((h) => h.id);
  assert.ok(ids.includes("anonymous") && ids.includes("partners") && ids.includes("sell")); assert.equal(hits.filter((h) => h.id === "sell").length, 1);
  assert.deepEqual(decode("The counselling service is open."), []); assert.deepEqual(decode(""), []);
  for (const t of TERMS) { assert.ok(t.phrase && t.means && t.ask && t.match.length, t.id); assert.doesNotMatch(t.means + t.ask, /\billegal\b|\bscam\b|\bfraud\b|violat/i); }
});
test("letter asks whether data is shared with ad and measurement companies, and on what basis", () => {
  const t = buildLetter({ company: "X", lawId: "gdpr" }); assert.match(t, /attribution \(ad measurement\)/); assert.match(t, /consent or on another basis/);
});
test("app-specific lines name companies only as a best guess from a short list", () => {
  const r = report(); const l = observedLines(r, { appId: "com.sample.flashlight" }).join("\n");
  assert.match(l, /best guess from a short list, not a statement of what was sent/); assert.match(l, /Google/); assert.doesNotMatch(l, /203\.0\.113/); assert.deepEqual(observedLines(r, { appId: "nope" }), []);
});
