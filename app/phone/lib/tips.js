// Tips window. Plain tips that hold anywhere, plus call-number tips for a country ONLY when an official page was opened.
// Every tip says where it comes from. kind: "official" (regulator or government), "explainer" (a news or security
// site, so read it as background), "advice" (Haq's own common sense, no source). Nothing here is legal advice.
export const TIPS_VERSION = "2026-12-12";
const T = (id, title, plain, kind, source) => ({ id, title, plain, kind, source: source || null });

export const UNIVERSAL = [
  T("mic", "Does my device listen for ads?",
    "Not proven. Phones ask before an app can use the microphone, and a recording dot shows when one does. Ads often feel exact because companies build a profile from what you search, where you go and which apps you use. A 2023 marketing claim of \"Active Listening\" was later looked at by the US FTC, which reported it involved data lists, not voice recordings. If you want to be sure, look at which apps have the microphone and turn off the ones that do not need it.",
    "explainer", { label: "Kaspersky: does your device listen to you", url: "https://usa.kaspersky.com/resource-center/threats/does-your-phone-listen-to-you" }),
  T("keyboard", "What you type can be seen by your keyboard",
    "A keyboard app handles every key you press. On iPhone, a third-party keyboard that has \"Allow Full Access\" can send what you type to its maker. On Android, the keyboard you pick sees every character in every app. A password manager's autofill fills a password without it passing through the keyboard. Prefer the keyboard that came with your device, and keep Full Access off.",
    "explainer", { label: "Zeltser: third-party keyboards", url: "https://zeltser.com/third-party-keyboards-security" }),
  T("adid", "Reset the advertising ID now and then",
    "Your device has an advertising ID that ad companies use to link what apps know about you. You can reset it or switch off personalised ads in the device's privacy settings. This does not stop ads, it makes them harder to tie to you.",
    "explainer", { label: "Kaspersky: reset your advertising ID", url: "https://usa.kaspersky.com/resource-center/threats/does-your-phone-listen-to-you" }),
  T("ask", "Ask the company what it holds",
    "A match in Haq is a reason to ask, not proof. You can ask an app maker what it collects and who gets it. Use the Proof and next step part of the full check to write that letter for your country's law.",
    "advice"),
  T("callback", "Never trust a number alone",
    "A number or a caller name can be faked. If a call or message asks for a code, a PIN or a payment, hang up and call the number printed on your bank card or the company's own website.",
    "advice"),
];

// Call-number tips. Add a country only after its regulator's page was opened and read.
export const REGIONS = {
  IN: {
    name: "India",
    note: "From TRAI, India's telecom regulator. Rules change, so check trai.gov.in for the latest.",
    tips: [
      T("in-1600", "1600 numbers: service calls from banks, insurers and government",
        "TRAI set the 1600 series for service and transactional calls from banks, financial firms, insurers and government bodies. A call from your bank on a 1600 number is the expected kind. Its purpose is to help you tell real service calls from spam. It is not a guarantee, so still never share an OTP or PIN.",
        "official", { label: "TRAI Direction, 19 Nov 2025", url: "https://www.trai.gov.in/sites/default/files/2025-11/Direction_19112025_0.pdf" }),
      T("in-1600b", "Calls from 1600 cannot be tagged or blocked",
        "Under TRAI's rules, calls from the 1600 series cannot be blocked, filtered or tagged by call-ID apps. So a 1600 call showing no spam tag does not mean it is safe.",
        "official", { label: "TRAI press release 91 of 2026", url: "https://trai.gov.in/sites/default/files/2026-07/PR_No91of2026.pdf" }),
      T("in-140", "140 numbers: sales and promotional calls",
        "The 140 series is for promotional calls. Companies must register to use it. You choose what you receive through the Do Not Disturb (DND) registry, by blocking some sectors or all of them.",
        "official", { label: "TRAI press release 91 of 2026", url: "https://trai.gov.in/sites/default/files/2026-07/PR_No91of2026.pdf" }),
      T("in-1601", "1601 numbers: a newer series for other sectors",
        "TRAI has directed a separate 1601 series for service and transactional calls from sectors other than banking, finance and insurance. Press reports say the first phase covers utilities, courier and logistics. It must not be used for promotional calls.",
        "official", { label: "TRAI press release 113 of 2026", url: "https://trai.gov.in/sites/default/files/2026-08/PR_No113of2026_1.pdf" }),
      T("in-10", "A bank call from an ordinary 10-digit number",
        "TRAI ordered banks and other regulated finance entities to move their service calls to 1600 numbers. A call that claims to be your bank but comes from an ordinary mobile number is a reason to hang up and call the bank yourself.",
        "official", { label: "TRAI press release 135 of 2025", url: "https://trai.gov.in/sites/default/files/2025-11/PR_No.135of2025.pdf" }),
    ],
  },
};

export const countryNote = "Call-number tips are added for a country only after its regulator's page has been read. If yours is not here, the tips above still apply.";

export function tipsFor(country) {
  const r = REGIONS[country];
  return { universal: UNIVERSAL, region: r ? r.tips : [], regionName: r ? r.name : "", regionNote: r ? r.note : countryNote };
}
export const sourceLine = (t) => (t.source ? `${t.source.label} (${t.source.url})` : "Haq's own advice, no outside source");
export const kindLabel = { official: "Official source", explainer: "Background reading", advice: "Haq's advice" };
