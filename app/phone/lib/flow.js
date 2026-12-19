// The guided flow: pick the device, pick the system version, and Haq says which privacy reports that
// device can give. Version tips are paraphrased from the makers' own help pages (Apple HT201685 and HT201260,
// Google Android help 7680439, Microsoft help 13443). Report windows come from Apple 102188 and Google 13530434.
import { parseAgent } from "./live.js";

export const DEVICES = [
  { id: "ios", label: "iPhone or iPad", sub: "Apple" },
  { id: "android", label: "Android phone", sub: "Samsung, Pixel and others" },
  { id: "mac", label: "Mac", sub: "MacBook, iMac" },
  { id: "win", label: "Windows PC", sub: "Laptop or desktop" },
];

export const FIND = {
  ios: "Open Settings, tap General, tap About, and read iOS Version (it says iPadOS Version on an iPad).",
  android: "Open Settings, go to About phone (About tablet on a tablet), and open Android version.",
  mac: "Click the Apple menu at the top left, choose About This Mac, and read the macOS name and number.",
  win: "Right-click Start, open Windows Settings, choose System, then About, and look under Windows specifications.",
};

export const VERSIONS = {
  ios: [["new", "15.2 or newer"], ["old", "Older than 15.2"], ["unsure", "Not sure"]],
  android: [["15", "Android 15 or newer"], ["13", "Android 13 or 14"], ["12", "Android 12"], ["old", "Android 11 or older"], ["unsure", "Not sure"]],
  mac: [["any", "Any macOS version"]],
  win: [["11", "Windows 11"], ["10", "Windows 10"], ["unsure", "Not sure"]],
};

const R = {
  ios: { name: "App Privacy Report", where: "Settings, Privacy & Security, App Privacy Report, then Turn on", window: "the last 7 days, starting from the moment you turn it on", gives: "how many times and when each app used your location, camera, microphone, photos or contacts, and which web domains it contacted", file: "Save it as a file with the share button, then add it here. Haq reads that file on your device." },
  a7: { name: "Privacy dashboard", where: "Settings, Security and privacy (or Privacy), Privacy dashboard", window: "the last 7 days", gives: "which apps used each permission and when", file: "Android has no export. Take a screenshot of each permission page and tap the app names in Haq." },
  a15: { name: "Privacy dashboard", where: "Settings, Security and privacy, Privacy dashboard, then the three-dot menu, Show 7 days", window: "the last 7 days (the Show 7 days option came with a Google Play system update on Android 15)", gives: "which apps used location, camera and microphone, and when", file: "Android has no export. Take a screenshot of each permission page and tap the app names in Haq." },
  a12: { name: "Privacy dashboard", where: "Settings, Privacy, Privacy dashboard", window: "the last 24 hours only", gives: "which apps used each permission and when", file: "Android has no export. Take a screenshot of each page and tap the app names in Haq." },
  win11: { name: "Recent activity", where: "Settings, Privacy & security, App permissions, then pick Camera, Microphone or Location and open Recent activity", window: "recent use, per permission", gives: "which apps recently used the camera, microphone or location", file: "Windows has no export. Take a screenshot and tap the app names in Haq." },
};

// What the chosen device and version can give. Never promises more than the maker's page says.
export function plan(device, ver) {
  const out = { reports: [], terminal: device === "mac" || device === "win", notes: [] };
  if (device === "ios") {
    if (ver === "new") out.reports.push(R.ios);
    else out.notes.push(ver === "old" ? "This version has no App Privacy Report. Updating to 15.2 or newer adds it." : "Find your version first. App Privacy Report needs iOS 15.2 or newer.");
    out.reports.push({ name: "Apple data copy", where: "privacy.apple.com, then Get a copy of your data", window: "what Apple holds on your Apple Account", gives: "your Apple data in files, with PDF guides. You have 14 days to download it once it is ready", file: "Add the files or PDFs here." });
  } else if (device === "android") {
    if (ver === "15") out.reports.push(R.a15);
    else if (ver === "13") out.reports.push(R.a7);
    else if (ver === "12") out.reports.push(R.a12);
    else out.notes.push(ver === "old" ? "Android 11 and older have no Privacy dashboard. The Permission manager (Settings, Apps, Permission manager) still lists what each app may use, but not when." : "Find your version first. The Privacy dashboard starts at Android 12.");
  } else if (device === "win") {
    if (ver === "11") out.reports.push(R.win11);
    else out.notes.push(ver === "10" ? "Microsoft ended support for Windows 10 on 14 October 2025. The Recent activity list is a Windows 11 feature in what I checked." : "Find your version first. Recent activity is a Windows 11 feature in what I checked.");
  } else if (device === "mac") {
    out.notes.push("I found no activity report on a Mac. The command-line step below shows which apps hold open network connections right now, and System Settings, Privacy & Security lists what each app may use.");
  }
  return out;
}

// A guess from the browser, shown as a suggestion the person confirms. Chrome hides the real Android version in the old
// user-agent string, so we ask the browser's newer data when it offers it.
export async function guess(env) {
  const n = env.navigator || {}, a = parseAgent(n.userAgent || "", n.platform || "");
  const device = { iOS: "ios", Android: "android", macOS: "mac", Windows: "win" }[a.os] || "";
  let ver = "";
  try {
    const hv = n.userAgentData && n.userAgentData.getHighEntropyValues && await n.userAgentData.getHighEntropyValues(["platformVersion"]);
    const major = hv && parseInt(String(hv.platformVersion).split(".")[0], 10);
    if (device === "android" && major) ver = major >= 15 ? "15" : major >= 13 ? "13" : major === 12 ? "12" : "old";
        if (device === "mac") ver = "any";
  } catch {}
  if (device === "ios") { const m = /OS (\d+)[_.](\d+)/.exec(n.userAgent || ""); if (m) ver = +m[1] > 15 || (+m[1] === 15 && +m[2] >= 2) ? "new" : "old"; }
  return { device, ver };
}

export const STEPS = ["Your device", "Its version", "Check the device", "Add your evidence", "Match and score", "Proof and next step", "All clear"];
export const percent = (step) => Math.round((Math.max(1, Math.min(STEPS.length, step)) - 1) / (STEPS.length - 1) * 100);
