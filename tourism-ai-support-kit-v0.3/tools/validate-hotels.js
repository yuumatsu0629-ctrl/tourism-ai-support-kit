#!/usr/bin/env node
"use strict";
// Usage: node tools/validate-hotels.js [kit-root]
// Checks manifest.json and every hotel folder. Exit code 1 if any problem is found.
const fs = require("node:fs");
const path = require("node:path");
const V = require("../js/validator.js");
const root = path.resolve(process.argv[2] || path.join(__dirname, ".."));

function read(p) {
  try { return { ok: true, value: JSON.parse(fs.readFileSync(p, "utf8")) }; }
  catch (e) { return { ok: false, message: (e.code === "ENOENT" ? "ファイルがありません: " : "JSONの書き方に誤りがあります（カンマ・引用符・括弧を確認）: ") + path.relative(root, p) }; }
}

let problems = 0;
const m = read(path.join(root, "data/hotels/manifest.json"));
if (!m.ok) { console.error("✗ " + m.message); process.exit(1); }
const me = V.validateManifest(m.value);
for (const e of me) { console.error("✗ " + e.message); problems++; }
for (const id of Array.isArray(m.value.hotels) ? m.value.hotels : []) {
  if (!V.isHotelId(id)) continue;
  const h = read(path.join(root, `data/hotels/${id}/hotel.json`)), f = read(path.join(root, `data/hotels/${id}/faq.json`));
  const errs = [];
  if (!h.ok) errs.push(h.message); if (!f.ok) errs.push(f.message);
  if (h.ok) errs.push(...V.validateHotel(h.value, id).map(e => e.message));
  if (h.ok && f.ok) errs.push(...V.validateFaq(f.value, h.value, id).errors.map(e => e.message));
  if (errs.length) { problems += errs.length; console.error(`✗ ${id}: ${errs.length}件の問題`); for (const e of errs) console.error("    - " + e); }
  else console.log(`✓ ${id}: OK（FAQ ${f.value.faq.length}件）`);
}
console.log(problems ? `\n問題が ${problems} 件あります。上のメッセージに従って直してください。` : "\nすべてのホテルデータは正常です。");
process.exit(problems ? 1 : 0);
