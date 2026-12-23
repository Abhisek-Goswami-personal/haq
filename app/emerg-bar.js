// The emergency bar on every Haq page opened on its own: SOS, Cyber fraud and Data breach.
// A module of its own: pages include it with one <script>, nothing else changes. No phone numbers are shown
// (Haq is used worldwide). In India, Cyber fraud calls the national cyber crime helpline at once; elsewhere it opens Scam.
// The country comes from the phone's time zone, read on the device; nothing is sent anywhere.
import { here } from "./sos/lib/help.js";

const label = "Cyber fraud: call the cyber crime helpline"; // translated by i18n.js like any other label
if (here() === "IN") for (const a of document.querySelectorAll(".em-bar .em-fraud")) { a.href = "tel:1930"; a.setAttribute("aria-label", label); a.title = label; }
// Free legal aid (15100) is India's number, so the sentence that names it shows only there: data-in="IN" or "other".
for (const el of document.querySelectorAll("[data-in]")) el.hidden = (el.dataset.in === "IN") !== (here() === "IN");
