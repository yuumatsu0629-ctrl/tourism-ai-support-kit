#!/usr/bin/env node
"use strict";
// Usage: node tools/new-hotel.js <hotel-id>
// Creates data/hotels/<hotel-id>/ from templates/new-hotel/ and registers it in manifest.json.
// Existing hotels are never touched (only the hotel list in manifest.json grows by one line).
const fs = require("node:fs");
const path = require("node:path");
const V = require("../js/validator.js");
const root = path.resolve(__dirname, "..");
const id = process.argv[2];

function fail(msg) { console.error("✗ " + msg); process.exit(1); }
if (!id) fail("使い方: node tools/new-hotel.js <ホテルID>   例: node tools/new-hotel.js pousada-bela-vista");
if (!V.isHotelId(id)) fail(`ホテルID「${String(id).slice(0, 60)}」は使えません。半角の小文字・数字・ハイフンのみ、48文字以内です。`);
const manifestPath = path.join(root, "data/hotels/manifest.json");
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
const dest = path.join(root, "data/hotels", id);
if (manifest.hotels.includes(id) || fs.existsSync(dest)) fail(`ホテルID「${id}」はすでにあります。別のIDを使ってください（既存のデータは変更していません）。`);

fs.mkdirSync(dest, { recursive: true });
for (const file of ["hotel.json", "faq.json"]) {
  const j = JSON.parse(fs.readFileSync(path.join(root, "templates/new-hotel", file), "utf8"));
  j.hotel_id = id;
  fs.writeFileSync(path.join(dest, file), JSON.stringify(j, null, file === "faq.json" ? 1 : 2) + "\n", "utf8");
}
manifest.hotels.push(id);
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n", "utf8");
console.log(`✓ data/hotels/${id}/ を作成し、manifest.json に登録しました。`);
console.log("\n次にやること:");
console.log(`  1. data/hotels/${id}/hotel.json を開き、ホテル名・住所・時刻・料金・連絡先を実際の情報に書き換える（demo_only を false に）`);
console.log(`  2. data/hotels/${id}/faq.json を開き、回答文の住所・交通などを実際の情報に書き換える（docs/FAQ-EDITING.md）`);
console.log("  3. node tools/validate-hotels.js を実行して、問題が0件になることを確認する");
console.log(`  4. ブラウザで index.html?hotel=${id} を開いて、実際に質問して確認する`);
