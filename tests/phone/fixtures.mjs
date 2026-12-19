// A made-up App Privacy Report so people can see the screens without their own file.
// Apps and numbers are invented; the domains are real well-known ones, only to show the company map.
export function sampleReport(now = Date.now()) {
  let s = 12345; const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const lines = []; const iso = (t) => new Date(t).toISOString();
  const day = 864e5;
  const acc = (app, category, n, nightShare = 0) => {
    for (let i = 0; i < n; i++) {
      const night = rnd() < nightShare; const d = Math.floor(rnd() * 7);
      const base = now - d * day; const hr = night ? Math.floor(rnd() * 5) : 8 + Math.floor(rnd() * 13);
      const t0 = new Date(base); t0.setHours(hr, Math.floor(rnd() * 60), 0, 0); const t = t0.getTime();
      const id = `${app}-${category}-${i}`;
      lines.push({ type: "access", category, kind: "intervalBegin", identifier: id, accessor: { identifier: app, identifierType: "bundleID" }, timeStamp: iso(t) });
      lines.push({ type: "access", category, kind: "intervalEnd", identifier: id, accessor: { identifier: app, identifierType: "bundleID" }, timeStamp: iso(t + (20 + Math.floor(rnd() * 200)) * 1000) });
    }
  };
  acc("com.sample.chatapp", "microphone", 9, 0.1); acc("com.sample.chatapp", "camera", 6); acc("com.sample.chatapp", "contacts", 4);
  acc("com.sample.flashlight", "location", 21, 0.35); acc("com.sample.flashlight", "microphone", 7, 0.4); acc("com.sample.flashlight", "contacts", 3);
  acc("com.sample.shopping", "location", 5); acc("com.sample.shopping", "photos", 2);
  acc("com.sample.news", "location", 3); acc("com.apple.camera", "camera", 14);
  const long = now - 3 * day;
  lines.push({ type: "access", category: "camera", kind: "intervalBegin", identifier: "long-1", accessor: { identifier: "com.sample.chatapp", identifierType: "bundleID" }, timeStamp: iso(long) });
  lines.push({ type: "access", category: "camera", kind: "intervalEnd", identifier: "long-1", accessor: { identifier: "com.sample.chatapp", identifierType: "bundleID" }, timeStamp: iso(long + 20.7 * 3600e3) });
  const net = (app, domain, hits, tracker) => lines.push({ type: "networkActivity", bundleID: app, domain, hits, domainType: tracker ? 1 : 2, firstTimeStamp: iso(now - 6 * day), timeStamp: iso(now - day), initiatedType: "AppInitiated" });
  net("com.sample.chatapp", "graph.facebook.com", 120, true); net("com.sample.chatapp", "app-measurement.com", 80, true); net("com.sample.chatapp", "api.sample-chat.example", 400, false);
  net("com.sample.flashlight", "doubleclick.net", 90, true); net("com.sample.flashlight", "appsflyer.com", 40, true); net("com.sample.flashlight", "adjust.com", 33, true);
  net("com.sample.flashlight", "applovin.com", 51, true); net("com.sample.flashlight", "203.0.113.7", 12, false); net("com.sample.flashlight", "cdn.sample-flash.example", 60, false);
  net("com.sample.shopping", "google-analytics.com", 70, true); net("com.sample.shopping", "mixpanel.com", 45, true); net("com.sample.shopping", "d111.cloudfront.net", 200, false);
  net("com.sample.news", "taboola.com", 25, true); net("com.sample.news", "api.sample-news.example", 90, false);
  lines.push({ type: "unknown-future-line", note: "unknown lines are skipped" });
  lines.sort((a, b) => Date.parse(a.timeStamp || 0) - Date.parse(b.timeStamp || 0));
  return lines.map((o) => JSON.stringify(o)).join("\n") + "\nthis line is not json\n";
}

// Made-up texts so people can try the readers without their own data. Company and app names are invented.
export const SAMPLE_REPLY = `Dear customer,
Thank you for your request to Sample Foods Ltd (a made-up company). Your data is available in the attached export.
We use your data for delivery and for analytics. Details are shared with our service providers.
We cannot share internal scoring as it is confidential. For anything else, please refer to our privacy policy.
To go further, please send a copy of your government ID so we can verify you.`;
export const SAMPLE_NOTICE = `We may use your usage data to improve our services and show relevant ads. We share some details with trusted partners and affiliates. Anonymised data may be kept longer. We rely on legitimate interest for attribution and campaign measurement.`;
export const SAMPLE_PASTE = `SampleChat location 34 times
SampleChat microphone 12 times
SampleTorch contacts 5 times
Wi-Fi scanning is on for SampleTorch`;

// Test data only: not shipped in the page.
export const SAMPLE_LSOF = `COMMAND     PID USER   FD   TYPE DEVICE SIZE/OFF NODE NAME
Safari     411 you   22u  IPv4 0x1      0t0  TCP 192.168.1.20:52111->142.250.0.10:443 (ESTABLISHED)
Safari     411 you   23u  IPv4 0x2      0t0  TCP 192.168.1.20:52112->151.101.1.5:443 (ESTABLISHED)
Safari     411 you   24u  IPv4 0x3      0t0  TCP 192.168.1.20:52113->93.184.216.34:80 (ESTABLISHED)
Slack      522 you   30u  IPv4 0x4      0t0  TCP 192.168.1.20:52200->3.120.1.9:443 (ESTABLISHED)
Spotify    633 you   18u  IPv4 0x5      0t0  TCP 192.168.1.20:52300->35.186.2.4:443 (ESTABLISHED)
Spotify    633 you   19u  IPv4 0x6      0t0  TCP *:57621 (LISTEN)
mystery    777 you   10u  IPv4 0x7      0t0  TCP 192.168.1.20:52400->185.10.10.10:8081 (ESTABLISHED)
`;

