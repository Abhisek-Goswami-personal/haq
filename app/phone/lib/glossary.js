// Plain-language reading of wording that often appears in app privacy notices. Not legal advice:
// what a phrase means in a particular notice depends on the whole notice. Haq reads pasted text on
// this device only.
export const TERMS = [
  { id: "anonymous", match: ["anonymised", "anonymized", "anonymous data", "pseudonymised", "pseudonymized", "de-identified", "aggregated data"], phrase: "anonymised / pseudonymised / de-identified",
    means: "Often means your name is replaced by a number. A number can still follow you from app to app, so it is not always anonymous in practice.", ask: "What identifier replaces my name, and is it shared with other companies?" },
  { id: "personalise", match: ["personalise", "personalize", "personalised", "personalized", "tailor your experience", "relevant ads", "interest-based"], phrase: "personalise your experience / relevant ads",
    means: "Can include building a profile of your interests from what you do, to choose what you see and which ads you get.", ask: "Is my activity used to build a profile, and can I switch that off?" },
  { id: "partners", match: ["trusted partners", "our partners", "third parties", "third-party partners", "affiliates", "service providers"], phrase: "trusted partners / third parties / affiliates",
    means: "Other companies receive some of your data. The words do not say which companies or how much.", ask: "Which companies receive my data, and for what purpose each?" },
  { id: "analytics", match: ["improve our services", "improve our products", "analytics", "usage data", "how you use"], phrase: "improve our services / analytics",
    means: "Tracks what you tap and view inside the app. Sometimes done by an outside analytics company.", ask: "Is my usage data sent to an outside company, and linked to my account?" },
  { id: "attribution", match: ["attribution", "measure the effectiveness", "campaign measurement", "ad measurement", "conversion"], phrase: "attribution / measuring ads",
    means: "Links an ad you saw or clicked to what you did later, such as installing or buying. It usually needs an identifier that follows you across apps and sites.", ask: "Which identifiers are used for measuring ads, and do you rely on my consent for this?" },
  { id: "identifiers", match: ["advertising id", "advertising identifier", "device identifier", "device id", "idfa", "gaid", "unique identifier"], phrase: "advertising ID / device identifiers",
    means: "A number tied to your device that apps can use to recognise you across apps.", ask: "Is my advertising ID collected, and with whom is it shared?" },
  { id: "inferences", match: ["inferences", "segments", "audience", "profile about you", "predict"], phrase: "inferences / segments / audiences",
    means: "Guesses about you (interests, age range, income) made from your activity and then used or shared.", ask: "What guesses do you hold about me, and who receives them?" },
  { id: "legit", match: ["legitimate interest", "legitimate interests"], phrase: "legitimate interest",
    means: "The company says it does not need your consent for this use. In some places (for example the EU) you can object to it.", ask: "Which uses rely on legitimate interest instead of my consent, and how do I object?" },
  { id: "consent", match: ["by using the app you agree", "by using our services you agree", "by continuing", "you consent by"], phrase: "by using the app you agree",
    means: "Consent by simply using the app. Many privacy laws expect clear, specific consent that you can refuse or withdraw.", ask: "Can I use the app without agreeing to the optional uses, and how do I withdraw?" },
  { id: "marketing", match: ["marketing purposes", "promotional", "send you offers", "marketing communications"], phrase: "marketing purposes",
    means: "Your data may be used or shared to send or target offers and ads.", ask: "Is my data shared with other companies for their marketing?" },
  { id: "sell", match: ["sell", "sale of personal", "share your information for"], phrase: "sell / share your information",
    means: "Some laws count sharing for ads as a \"sale\" or \"share\" and give you the right to opt out.", ask: "Do you sell or share my information, and how do I opt out?" },
  { id: "retain", match: ["as long as necessary", "as long as needed", "retain your data"], phrase: "as long as necessary",
    means: "No fixed time is given.", ask: "How long, exactly, do you keep each kind of data?" },
];

const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export function decode(text) {
  const src = String(text); const out = [];
  for (const t of TERMS) {
    for (const m of t.match) {
      const r = new RegExp(`(^|[^a-z])(${esc(m)})(?![a-z])`, "i").exec(src); if (!r) continue;
      const index = r.index + r[1].length; out.push({ ...t, found: src.slice(index, index + m.length), index }); break;
    }
  }
  return out.sort((a, b) => a.index - b.index);
}
