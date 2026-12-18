import test from "node:test";
import assert from "node:assert/strict";
import zlib from "node:zlib";
import { pdfText, textOps } from "../../app/phone/lib/pdftext.js";

const stream = (dict, bytes, n = 1) => Buffer.concat([Buffer.from(`${n} 0 obj\n<<${dict}>>\nstream\n`), bytes, Buffer.from("\nendstream\nendobj\n")]);
test("reads plain and compressed PDF text, in order", async () => {
  const content = "BT /F1 12 Tf (Blinkit Location accessed 34 times) Tj T* [(Zomato ) -20 (Camera)] TJ ET";
  const pdf = Buffer.concat([Buffer.from("%PDF-1.4\n"), stream(" /Length 10", Buffer.from(content)), stream(" /Filter /FlateDecode /Length 10", zlib.deflateSync(Buffer.from("BT (Compressed page: AppsFlyer) Tj ET")), 2)]);
  const t = await pdfText(new Uint8Array(pdf));
  assert.match(t, /Blinkit Location accessed 34 times/); assert.match(t, /Zomato Camera/); assert.match(t, /Compressed page: AppsFlyer/);
});
test("escaped brackets and no text gives empty", async () => { assert.equal(textOps("BT (a \\(b\\) c) Tj ET"), "a (b) c"); assert.equal(await pdfText(new Uint8Array(Buffer.from("%PDF-1.4\nnothing"))), ""); });

test("reads text shown with the quote operator (the kind Haq's own letter PDF uses)", async () => {
  const pdf = new TextEncoder().encode("%PDF-1.4\n6 0 obj\n<< /Length 60 >>\nstream\nBT /F1 11 Tf 15 TL 56 786 Td (First line) ' (Second line) ' ET\nendstream\nendobj\n");
  assert.equal(await pdfText(pdf), "First line\nSecond line");
});

// The kind of file a resume or a Word or Qt export makes: glyph codes in hex, turned back into letters by the font's ToUnicode map.
test("reads text from fonts that use a ToUnicode map, including letter-by-letter files", async () => {
  const cmap = "/CIDInit begin begincmap 1 begincodespacerange <0000> <FFFF> endcodespacerange 3 beginbfchar <0001> <0048> <0002> <0069> <0003> <0020> endbfchar 1 beginbfrange <0010> <0012> <0041> endbfrange endcmap";
  const content = "BT /F7 12 Tf 1 0 0 -1 0 0 Tm 0 -38 Td <0001> Tj 7 0 Td <0002> Tj 7 0 Td <0003> Tj 7 0 Td <0010> Tj 7 0 Td <0011> Tj ET BT /F7 12 Tf 0 -60 Td [<0010> -20 <0012>] TJ ET";
  const objs = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n", "2 0 obj\n<< /Type /Pages /Kids [ 3 0 R ] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /Contents 4 0 R /Resources 5 0 R >>\nendobj\n", "5 0 obj\n<< /Font << /F7 6 0 R >> >>\nendobj\n",
    "6 0 obj\n<< /Type /Font /Subtype /Type0 /Encoding /Identity-H /ToUnicode 7 0 R >>\nendobj\n",
  ];
  const pdf = Buffer.concat([Buffer.from("%PDF-1.4\n" + objs.join("")), stream(" /Filter /FlateDecode /Length 10", zlib.deflateSync(Buffer.from(content)), 4), stream(" /Length 10", Buffer.from(cmap), 7)]);
  const t = await pdfText(new Uint8Array(pdf));
  assert.match(t, /Hi AB/); assert.match(t, /AC/); assert.doesNotMatch(t, /H i/);
});
test("reads a page that sits inside an object stream", async () => {
  const inner = "3 0 obj\n<< /Type /Page /Contents 4 0 R /Resources << >> >>\nendobj\n";
  const objstm = "3 0 " + inner.replace("3 0 obj\n", "").replace("\nendobj\n", "");
  const first = "3 0 ".length;
  const pdf = Buffer.concat([Buffer.from("%PDF-1.5\n"), stream(` /Type /ObjStm /N 1 /First ${first}`, Buffer.from(objstm), 8), stream(" /Length 10", Buffer.from("BT (Packed page text) Tj ET"), 4)]);
  assert.match(await pdfText(new Uint8Array(pdf)), /Packed page text/);
});

// Some makers wrap the compressed stream in ASCII85 text first. It must be read, with no error left behind.
function a85(buf) { let out = ""; for (let i = 0; i < buf.length; i += 4) { const n = Math.min(4, buf.length - i); let v = 0; for (let j = 0; j < 4; j++) v = v * 256 + (j < n ? buf[i + j] : 0); if (n === 4 && v === 0) { out += "z"; continue; } const d = []; for (let k = 0; k < 5; k++) { d.unshift(v % 85); v = Math.floor(v / 85); } out += d.slice(0, n + 1).map((x) => String.fromCharCode(x + 33)).join(""); } return out + "~>"; }
test("a PDF whose streams are ASCII85 then Flate is read", async () => {
  const content = "BT /F1 12 Tf 50 700 Td (Camera: Safari allowed) Tj ET", enc = a85(zlib.deflateSync(Buffer.from(content)));
  const pdf = `%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R /Contents 4 0 R >>\nendobj\n4 0 obj\n<< /Filter [ /ASCII85Decode /FlateDecode ] /Length ${enc.length} >>\nstream\n${enc}\nendstream\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF`;
  assert.match(await pdfText(new TextEncoder().encode(pdf)), /Camera: Safari allowed/);
});
