// Ports in plain words. Picture a harbour: the address is which harbour a ship sails to, the port
// is the berth (dock number) where it ties up. Programs are the ships. Pure data, no network.
export const PORT_IDEA = "Think of the internet as a harbour. Every program that talks to it is a ship. The address says which harbour the ship sails to. The port is the berth number where the ship ties up. Most berths have a normal job, so a number alone is not a warning.";

const P = {
  443: ["Locked web door", "Websites and apps over a locked (encrypted) link. The most common one.", "normal"],
  80: ["Unlocked web door", "Websites with no lock. Anyone on the way can read what passes.", "check"],
  53: ["Address book lookups", "Your device asking 'where is this website?'.", "normal"],
  853: ["Private address book", "The same lookup, but locked.", "normal"],
  123: ["Clock check", "Setting the time.", "normal"],
  5228: ["Google message door", "How Google sends notifications to apps. Normal on Android and Chrome.", "normal"],
  5223: ["Apple message door", "How Apple sends notifications to apps.", "normal"],
  5222: ["Chat door", "Chat apps (like WhatsApp or Jabber).", "normal"],
  993: ["Mail in, locked", "Reading your email.", "normal"],
  587: ["Mail out, locked", "Sending your email.", "normal"],
  465: ["Mail out, locked", "Sending your email.", "normal"],
  143: ["Mail in, unlocked", "Reading email with no lock.", "check"],
  25: ["Mail out, unlocked", "Sending email with no lock.", "check"],
  22: ["Remote login", "Someone logging in to a computer from far away.", "check"],
  23: ["Old remote login", "Very old, unlocked remote login. Rarely a good sign.", "check"],
  3389: ["Remote desktop", "Someone controlling this computer's screen from far away.", "check"],
  5900: ["Screen sharing", "Someone viewing or controlling the screen.", "check"],
  445: ["File sharing", "Sharing files with computers on the same network.", "check"],
  5353: ["Nearby devices", "Finding printers and speakers on your own network.", "normal"],
  1900: ["Nearby devices", "Finding TVs and speakers on your own network.", "normal"],
  8080: ["Side web door", "A website on a different door. Often a test or app server.", "unknown"],
  8443: ["Side locked web door", "A locked website on a different door.", "unknown"],
  3478: ["Call door", "Video and voice calls (WebRTC).", "normal"],
  4244: ["WhatsApp calls", "Voice and video calls.", "normal"],
};

export function portInfo(n) {
  const k = Number(n);
  if (!Number.isFinite(k) || k <= 0) return { port: String(n || ""), name: "Unknown door", plain: "A door number that is not in Haq's short list. That alone proves nothing.", level: "unknown", label: "door " + (n || "?") };
  const hit = P[k];
  if (hit) return { port: k, name: hit[0], plain: hit[1], level: hit[2], label: `door ${k} (${hit[0].toLowerCase()})` };
  if (k >= 49152) return { port: k, name: "Temporary door", plain: "A throw-away door your own computer picked for this one conversation. Nothing to read into.", level: "normal", label: `door ${k} (temporary)` };
  return { port: k, name: "Unusual door", plain: "A door number that is not in Haq's short list. Look up the program name. If you know the program, it is probably fine.", level: "unknown", label: `door ${k} (not common)` };
}
export const levelWord = (l) => ({ normal: "Normal", check: "Worth a look", unknown: "Not in the list" }[l] || "Not in the list");
// Summarise a list of port numbers: how many are plain, how many deserve a look.
export function portSummary(ports) {
  const infos = [...new Set(ports.map(String))].map(portInfo);
  return { infos, check: infos.filter((i) => i.level === "check").length };
}

// Program names people see in the deeper check, in plain words. Only well-known names; anything else gets no guess.
const PROGRAMS = [
  [/^(google )?chrome|^chromium|^safari|^firefox|^msedge|^microsoft edge|^brave|^opera|^com\.apple\.webkit/i, "This is your web browser, or part of it."],
  [/^svchost|^system$|^lsass|^services|^wininit|^searchhost|^explorer|^runtimebroker|^msmpeng|^securityhealth/i, "This is part of Windows itself."],
  [/^mdnsresponder|^rapportd|^sharingd|^identityservicesd|^apsd|^cloudd|^nsurlsessiond|^trustd|^locationd|^controlcenter|^launchd|^kernel_task|^airportd|^configd|^symptomsd|^remoted|^assistantd|^softwareupdated|^bird$/i, "This is part of macOS itself."],
  [/^onedrive|^dropbox|^googledrive|^google drive|^icloud|^backblaze/i, "This is a file sync or backup app. It sends your files to its own cloud because you set it up to."],
  [/^whatsapp|^telegram|^signal|^slack|^discord|^teams|^ms-teams|^zoom|^skype|^messages|^facetime/i, "This is a chat or calling app."],
  [/^spotify|^music$|^itunes|^vlc|^netflix/i, "This is a music or video app."],
  [/^outlook|^mail$|^thunderbird/i, "This is your email app."],
  [/^code|^node|^python|^java|^docker|^git|^ssh$|^postgres|^mysqld|^nginx|^httpd/i, "This is a tool developers use. Expected if you write software; odd if you do not."],
  [/^anydesk|^teamviewer|^rustdesk|^vnc|^screensharing|^mstsc|^remoting|^ammyy/i, "This is a remote-control tool: it lets someone see or control this screen from elsewhere. Scammers ask people to install these. Keep it only if you use it yourself."],
];
export const programInfo = (name) => { const hit = PROGRAMS.find(([re]) => re.test(String(name || "").trim())); return hit ? hit[1] : ""; };
