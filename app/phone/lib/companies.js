// A small, hand-kept list of well-known domains and who runs them. Offline, dated, never
// guesses: anything not here is "unknown". The `role` is what the domain is generally used for.
export const COMPANIES_VERSION = "2026-12-12";
const L = [
  ["google-analytics.com", "Google", "analytics"], ["googletagmanager.com", "Google", "analytics"], ["app-measurement.com", "Google (Firebase)", "analytics"],
  ["doubleclick.net", "Google", "ads"], ["googleadservices.com", "Google", "ads"], ["googlesyndication.com", "Google", "ads"], ["crashlytics.com", "Google (Firebase)", "crash reports"],
  ["graph.facebook.com", "Meta", "ads and analytics"], ["connect.facebook.net", "Meta", "ads and analytics"], ["facebook.com", "Meta", "social"], ["instagram.com", "Meta", "social"],
  ["appsflyer.com", "AppsFlyer", "attribution (which ad brought you)"], ["adjust.com", "Adjust", "attribution (which ad brought you)"], ["branch.io", "Branch", "attribution (which ad brought you)"],
  ["mixpanel.com", "Mixpanel", "analytics"], ["amplitude.com", "Amplitude", "analytics"], ["segment.io", "Twilio Segment", "analytics"], ["segment.com", "Twilio Segment", "analytics"],
  ["braze.com", "Braze", "messaging and analytics"], ["clevertap.com", "CleverTap", "messaging and analytics"], ["moengage.com", "MoEngage", "messaging and analytics"],
  ["onesignal.com", "OneSignal", "push notifications"], ["sentry.io", "Sentry", "crash reports"], ["bugsnag.com", "Bugsnag", "crash reports"],
  ["applovin.com", "AppLovin", "ads"], ["unity3d.com", "Unity", "ads and analytics"], ["unityads.unity3d.com", "Unity", "ads"], ["ironsrc.com", "ironSource", "ads"], ["inmobi.com", "InMobi", "ads"],
  ["criteo.com", "Criteo", "ads"], ["taboola.com", "Taboola", "ads"], ["outbrain.com", "Outbrain", "ads"], ["adnxs.com", "Xandr (Microsoft)", "ads"], ["scorecardresearch.com", "Comscore", "audience measurement"],
  ["tiktokv.com", "TikTok", "app services"], ["byteoversea.com", "ByteDance", "app services"], ["snapchat.com", "Snap", "app services"], ["twitter.com", "X", "social"], ["x.com", "X", "social"],
  ["apple.com", "Apple", "system services"], ["icloud.com", "Apple", "system services"], ["cdn-apple.com", "Apple", "system services"],
  ["amazonaws.com", "Amazon Web Services", "hosting (the app's own server may be here)"], ["cloudfront.net", "Amazon CloudFront", "content delivery"], ["akamaized.net", "Akamai", "content delivery"],
  ["cloudflare.com", "Cloudflare", "content delivery"], ["fastly.net", "Fastly", "content delivery"], ["googleapis.com", "Google", "app services"], ["gstatic.com", "Google", "content delivery"],
];
export const COMPANY_LIST = L;
const MAP = new Map(L.map(([d, c, r]) => [d, [c, r]]));
export const isIp = (d) => /^\d{1,3}(\.\d{1,3}){3}$/.test(d) || /^\[?[0-9a-f:]+\]?$/i.test(d) && d.includes(":");

export function companyFor(domain, owner = null) {
  const d = String(domain).toLowerCase();
  if (isIp(d)) return { name: "unnamed (an IP address)", role: "unknown", confidence: "none" };
  const parts = d.split(".");
  for (let i = 0; i < parts.length - 1; i++) {
    const hit = MAP.get(parts.slice(i).join("."));
    if (hit) return { name: hit[0], role: hit[1], confidence: "likely" };
  }
  if (owner) return { name: owner, role: "unknown", confidence: "as reported by the device" };
  return { name: "unknown", role: "unknown", confidence: "none" };
}
