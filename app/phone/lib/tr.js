// Know your data in the reader's language. The page is written in English; this swaps each piece of text for its
// translation as the page draws it. English loads nothing. The words live in ../lang/<code>.js as { "English": "translation" };
// a key with {0}, {1} stands for a sentence with changing parts, such as "Question {0} of {1}".
// Letters, the proof bundle and anything you type are never touched: they are built from data, not from the page.
const CODES = ["hi", "bn", "mr", "ta", "te", "kn", "ml", "ur", "es", "fr", "de"];
let lang = "en"; try { lang = localStorage.getItem("haq.lang") || "en"; } catch { /* stays English */ }
export const swAddress = CODES.includes(lang) ? `sw.js?lang=${lang}` : "sw.js"; // the offline copy keeps these words; common.js asks for the same address
const SKIP = "script,style,pre,code,textarea,[contenteditable],.notranslate,[translate=no]", ATTRS = ["placeholder", "aria-label", "title", "alt"];
const norm = (s) => s.replace(/\s+/g, " ").trim();
export async function startLanguage(root = document) {
  if (!CODES.includes(lang)) return;
  let dict; try { dict = (await import(`../lang/${lang}.js`)).default; } catch { return; } // no file yet: stay English
  document.documentElement.lang = lang; if (lang === "ur") document.documentElement.dir = "rtl";
  // A short frame such as "{0} and {1}" only takes short names, so it cannot swallow a whole sentence.
  const pats = Object.keys(dict).filter((k) => /\{\d+\}/.test(k)).sort((a, b) => b.length - a.length).map((k) => {
    const order = [], loose = k.replace(/\{\d+\}/g, "").replace(/[^\p{L}]/gu, "").length >= 12; const re = new RegExp("^" + k.split(/(\{\d+\})/).map((p) => { const m = /^\{(\d+)\}$/.exec(p); if (m) { order.push(+m[1]); return loose ? "([\\s\\S]+?)" : "([^.:;!?]{1,60}?)"; } return p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }).join("") + "$");
    return { re, order, to: dict[k], plural: new Set([...k.matchAll(/[a-z]\{(\d+)\}/g)].map((x) => +x[1])) }; }); // "app{1}" is an English plural ending, and a lone "is" or "are" is English grammar: both dropped
  const memo = new Map(), mine = new Set();
  const tr = (s, deep = 0) => {
    const k = norm(s); if (!k || !/\p{L}{2}/u.test(k)) return null; if (memo.has(k)) return memo.get(k);
    let out = Object.prototype.hasOwnProperty.call(dict, k) ? dict[k] : null;
    if (out == null && deep < 2) for (const p of pats) { const m = p.re.exec(k); if (!m) continue;
      const got = {}; p.order.forEach((n, i) => { got[n] = p.plural.has(n) || /^(is|are|was|were)$/.test(m[i + 1]) ? "" : tr(m[i + 1], deep + 1) ?? m[i + 1]; }); out = p.to.replace(/\{(\d+)\}/g, (x, n) => got[n] ?? x); break; }
    // A line glued together from several sentences ("How to find out: " + steps): translate it sentence by sentence.
    if (out == null && deep === 0) { const parts = k.split(/(?<=[.:;?!])\s+/); if (parts.length > 1) { let hit = 0; const done = parts.map((x) => { const t = tr(x, 1); if (t) hit++; return t ?? x; }); if (hit) out = done.join(" "); } }
    memo.set(k, out); if (out) mine.add(norm(out)); return out;
  };
  const text = (n) => { const p = n.parentElement; if (!p || p.closest(SKIP)) return; const s = n.nodeValue; if (mine.has(norm(s))) return;
    const t = tr(s); if (!t) return; const v = s.replace(/^(\s*)[\s\S]*?(\s*)$/, (x, a, b) => a + t + b); if (v !== s) n.nodeValue = v; }; // never write the same words twice: that would loop
  const attrs = (e) => { if (e.closest(".notranslate,[translate=no]")) return; for (const a of ATTRS) { const v = e.getAttribute(a); if (v && !mine.has(norm(v))) { const t = tr(v); if (t && t !== v) e.setAttribute(a, t); } } };
  const sweep = (node) => { if (node.nodeType === 3) return text(node); if (node.nodeType !== 1) return; attrs(node);
    const w = document.createTreeWalker(node, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT); let n; while ((n = w.nextNode())) n.nodeType === 3 ? text(n) : attrs(n); };
  sweep(root.body || root); const title = tr(document.title); if (title) document.title = title;
  new MutationObserver((list) => { for (const m of list) { if (m.type === "characterData") text(m.target); else if (m.type === "attributes") attrs(m.target); else m.addedNodes.forEach(sweep); } })
    .observe(root.body || root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}
