// Common apps by country, so a person can tap instead of typing. Hand-kept names, NOT a ranking and not a claim about
// any app. If yours is not listed, type its name or its website. Dated so it can be reviewed.
export const APPS_VERSION = "2026-12-12";
export const COUNTRIES = { IN: "India", DE: "Germany", GB: "United Kingdom", US: "United States (California law)", BR: "Brazil", GLOBAL: "Other country" };
const GLOBAL = ["WhatsApp", "Instagram", "Facebook", "Messenger", "YouTube", "Google Maps", "Gmail", "Chrome", "Telegram", "Snapchat", "TikTok", "X", "LinkedIn", "Spotify", "Netflix", "Uber", "Amazon", "Truecaller", "Hiya"];
export const APPS = {
  IN: [...GLOBAL, "Blinkit", "Zomato", "Swiggy", "Zepto", "Flipkart", "Myntra", "PhonePe", "Google Pay", "Paytm", "Ola", "Rapido", "Meesho", "Nykaa", "BigBasket", "Jio", "Airtel Thanks", "Hotstar", "ShareChat", "Moj", "Dream11", "BookMyShow", "MakeMyTrip", "IRCTC", "DigiLocker", "Aarogya Setu", "Tinder", "Bumble"],
  DE: [...GLOBAL, "DHL", "Deutsche Bahn", "Zalando", "Lieferando", "Flink", "Gorillas", "PayPal", "N26", "Klarna", "Tinder", "Bumble"],
  GB: [...GLOBAL, "Deliveroo", "Just Eat", "Monzo", "Revolut", "Tesco", "Citymapper", "Tinder", "Bumble"],
  US: [...GLOBAL, "DoorDash", "Instacart", "Lyft", "Venmo", "Cash App", "Walmart", "Target", "Tinder", "Bumble"],
  BR: [...GLOBAL, "iFood", "Mercado Livre", "Nubank", "PicPay", "Magalu", "99", "Shopee", "Tinder", "Bumble"],
  GLOBAL,
};
export const appsFor = (c) => [...new Set(APPS[c] || APPS.GLOBAL)].sort((a, b) => a.localeCompare(b));
// A typed website or name: keep only a readable name, never fetch anything.
export function typedApp(s = "") {
  const t = String(s).trim().replace(/^https?:\/\//i, "").replace(/^www\./i, "").split(/[/?#]/)[0];
  return t.slice(0, 60);
}

// The law Haq offers first for a country. The person can always pick another. Only laws Haq has read.
export const LAW_FOR_COUNTRY = { IN: "dpdp", DE: "gdpr", GB: "uk", US: "ccpa", BR: "lgpd" };
