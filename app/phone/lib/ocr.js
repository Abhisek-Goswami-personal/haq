// Reads the words in a picture on this device. Tesseract (Apache-2.0) is bundled in ./ocr/ and served from Haq's own
// site: no CDN, no account, no API and no cost per use. It loads only when someone asks, runs in a worker on this
// device, keeps no copy of its language file, and is dropped again after each job. The text it returns is a guess
// (OCR can misread letters), so every result is worded "reported as per the picture".
export const OCR_VERSION = "tesseract.js 7.0.0";
export const OCR_NOTE = "Read from the picture on this device. OCR can misread letters, so check it yourself.";
export const MAX_BYTES = 12e6;     // bigger pictures are refused, to protect a phone's memory
export const TIMEOUT_MS = 90000;   // first load can be slow on a weak phone; after this Haq stops and says so

const DIR = new URL("../ocr/", import.meta.url).href;
// Haq's languages and the Tesseract model for each (tessdata_fast, Apache-2.0). English is always read with it, since messages mix the two.
export const OCR_CODES = { en: "eng", hi: "hin", bn: "ben", mr: "mar", ta: "tam", te: "tel", kn: "kan", ml: "mal", ur: "urd", es: "spa", fr: "fra", de: "deu" };
export const ocrModels = (lang = "en") => (OCR_CODES[lang] && lang !== "en" ? [OCR_CODES[lang], "eng"] : ["eng"]);
export const ocrFiles = (lang = "en") => [DIR + "tesseract.esm.min.js", DIR + "worker.min.js", DIR + "core/", ...ocrModels(lang).map((m) => DIR + "lang/" + m + ".traineddata.gz")];
export const OCR_FILES = ocrFiles("en");

import { iconFindings, iconLines } from "./icons.js";
export class OcrError extends Error { constructor(code, plain) { super(plain); this.code = code; this.plain = plain; } }
export const ocrSupported = (g = globalThis) => typeof g.Worker === "function" && typeof g.WebAssembly === "object";

let lib = null, worker = null, workerLang = "";
const timeout = (ms) => new Promise((_, rej) => setTimeout(() => rej(new OcrError("slow", "Reading the picture took too long, so Haq stopped. Paste the text instead.")), ms));

export async function ocrClose() { const w = worker; worker = null; workerLang = ""; if (w) { try { await w.terminate(); } catch {} } }

// file: a Blob or File of an image. lang: one of Haq's language codes (default English). Returns { text, confidence }. Throws OcrError with a plain message.
export async function ocrImage(file, { onFiles, timeoutMs = TIMEOUT_MS, lang = "en" } = {}) {
  const models = ocrModels(lang).join("+");
  if (file.size > MAX_BYTES) throw new OcrError("big", "That picture is too big to read on a phone. Crop it or paste the text.");
  if (!ocrSupported()) throw new OcrError("unsupported", "This browser cannot read pictures here. Paste the text instead.");
  try {
    return await Promise.race([timeout(timeoutMs), (async () => {
      if (worker && workerLang !== models) await ocrClose(); // another language than last time
      if (!worker) {
        if (onFiles) onFiles(ocrFiles(lang));
        lib ||= await import(DIR + "tesseract.esm.min.js");
        worker = await (lib.default || lib).createWorker(models, 1, { workerPath: DIR + "worker.min.js", corePath: DIR + "core", langPath: DIR + "lang", workerBlobURL: false, cacheMethod: "none", logger: () => {} });
        workerLang = models;
      }
      const prep = await prepare(file);
      const { data } = await worker.recognize(prep.blob, {}, { text: true, blocks: true });
      let text = String(data.text || ""), icons = [];
      if (prep.img) { // the small permission icons next to each app name, read by shape (Samsung style screens)
        try { const lines = []; for (const b of data.blocks || []) for (const p of b.paragraphs || []) for (const l of p.lines || []) if (l.bbox) lines.push({ text: l.text || "", y0: l.bbox.y0 / prep.scale, y1: l.bbox.y1 / prep.scale });
          icons = iconFindings(prep.img, lines).filter((f) => f.kinds.length); const extra = iconLines(icons);
          if (icons.length >= 3) text = extra.join("\n"); // a screen of app rows with icons: the app and its icons are the whole story, the loose words would only confuse the matcher
          else if (extra.length) text += "\n" + extra.join("\n"); } catch {}
      }
      return { text, confidence: Math.round(data.confidence || 0), icons };
    })()]);
  } catch (e) {
    await ocrClose();
    if (e instanceof OcrError) throw e;
    const err = new OcrError("blocked", "Reading pictures did not start. It may be switched off or blocked on this site. Paste the text instead."); err.detail = String((e && e.message) || e).slice(0, 300); throw err;
  }
}

// Gets the picture ready for reading: grey, and light text on a dark screen turned the right way round, a little larger.
// Also keeps the original pixels so the permission icons can be looked at. Any problem falls back to the picture as it is.
async function prepare(file) {
  try {
    const bmp = await createImageBitmap(file), scale = Math.max(1, Math.min(1.7, 1800 / bmp.width)), W = Math.round(bmp.width * scale), H = Math.round(bmp.height * scale);
    const c = document.createElement("canvas"); c.width = bmp.width; c.height = bmp.height; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(bmp, 0, 0); const orig = x.getImageData(0, 0, c.width, c.height);
    const d = orig.data; let sum = 0; for (let i = 0; i < d.length; i += 4) sum += d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114; const dark = sum / (d.length / 4) < 110;
    const c2 = document.createElement("canvas"); c2.width = W; c2.height = H; const y = c2.getContext("2d", { willReadFrequently: true }); y.drawImage(bmp, 0, 0, W, H); const im = y.getImageData(0, 0, W, H), e = im.data;
    for (let i = 0; i < e.length; i += 4) { let v = (e[i] * 0.299 + e[i + 1] * 0.587 + e[i + 2] * 0.114) | 0; if (dark) v = 255 - v; e[i] = e[i + 1] = e[i + 2] = v; } y.putImageData(im, 0, 0);
    const blob = await new Promise((res) => c2.toBlob(res, "image/png")); if (!blob) throw new Error("no blob");
    return { blob, scale, img: { data: orig.data, width: orig.width, height: orig.height } };
  } catch { return { blob: file, scale: 1, img: null }; }
}
