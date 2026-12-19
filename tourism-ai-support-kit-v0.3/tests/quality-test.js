"use strict";
// Answer-quality test. Usage: node tests/quality-test.js [questions-file] [--json out.json] [--verbose]
const fs = require("node:fs");
const path = require("node:path");
const { ROOT, loadKit, makeEngine, evaluate, markers, LOCALES } = require("./lib/common.js");

const args = process.argv.slice(2);
const verbose = args.includes("--verbose");
const jsonOut = args.includes("--json") ? args[args.indexOf("--json") + 1] : null;
const file = args.find(a => a.endsWith(".json") && a !== jsonOut) || path.join(__dirname, "quality/questions-dev.json");
const set = JSON.parse(fs.readFileSync(file, "utf8"));
const kit = loadKit(ROOT);
const ids = Object.keys(kit.hotels);

function pct(a, b) { return b ? (100 * a / b) : 100; }

const rows = [];
for (const id of ids) {
  const eng = makeEngine(kit, id);
  for (const q of set.questions) rows.push(evaluate(eng, kit, id, q));
}

// ---- contamination: another hotel's identifying strings inside this hotel's answers
let contamination = 0; const contaminationDetail = [];
for (const r of rows) {
  for (const other of ids) {
    if (other === r.hotel) continue;
    const own = markers(kit.hotels[r.hotel].hotel);
    for (const m of markers(kit.hotels[other].hotel)) {
      if (own.includes(m)) continue;
      if (r.text.includes(m)) { contamination++; contaminationDetail.push({ q: r.id, hotel: r.hotel, leaked: m }); }
    }
  }
}

function summarize(sel) {
  const ans = sel.filter(r => r.group !== "unregistered");
  const unr = sel.filter(r => r.group === "unregistered");
  const crit = sel.filter(r => r.group === "critical");
  return {
    total: sel.length,
    passed: sel.filter(r => r.pass).length,
    failed: sel.filter(r => !r.pass).length,
    accuracy: pct(ans.filter(r => r.pass).length, ans.length),
    answerableTotal: ans.length,
    wrongAnswers: sel.filter(r => r.wrong).length,
    wrongRate: pct(sel.filter(r => r.wrong).length, sel.length),
    overallPassRate: pct(sel.filter(r => r.pass).length, sel.length),
    criticalTotal: crit.length,
    criticalWrong: crit.filter(r => r.wrong).length,
    criticalMissed: crit.filter(r => !r.pass).length,
    unregisteredTotal: unr.length,
    unregisteredGuided: unr.filter(r => r.pass).length,
    unregisteredStrict: unr.filter(r => r.strictPass).length,
    unregisteredRate: pct(unr.filter(r => r.pass).length, unr.length),
    unregisteredStrictRate: pct(unr.filter(r => r.strictPass).length, unr.length),
  };
}

const byGroup = {}, byLang = {}, byHotel = {};
for (const g of ["normal", "paraphrase", "critical", "unregistered"]) byGroup[g] = summarize(rows.filter(r => r.group === g));
for (const l of LOCALES) byLang[l] = summarize(rows.filter(r => r.lang === l));
for (const id of ids) byHotel[id] = summarize(rows.filter(r => r.hotel === id));
const all = summarize(rows);
const base = summarize(rows.filter(r => r.hotel === kit.manifest.default_hotel_id));

const f = n => n.toFixed(1) + "%";
console.log(`Question set: ${set.name} (${set.questions.length} questions x ${ids.length} hotels = ${rows.length} evaluations)`);
console.log(`Overall pass rate: ${all.passed}/${all.total} (${f(all.overallPassRate)}) | wrong answers: ${all.wrongAnswers} (${f(all.wrongRate)}) | critical wrong: ${all.criticalWrong} | contamination: ${contamination}`);
console.log(`Answerable accuracy: ${f(all.accuracy)} | unregistered guided: ${f(all.unregisteredRate)} (strict fallback: ${f(all.unregisteredStrictRate)})`);
for (const [k, v] of Object.entries(byLang)) console.log(`  ${k}: pass ${f(v.overallPassRate)}  wrong ${v.wrongAnswers}  unregistered ${f(v.unregisteredRate)}`);
for (const [k, v] of Object.entries(byGroup)) console.log(`  group ${k}: pass ${v.passed}/${v.total} wrong ${v.wrongAnswers}`);

const fails = rows.filter(r => !r.pass && r.hotel === kit.manifest.default_hotel_id);
if (fails.length) {
  console.log(`\nFailures on ${kit.manifest.default_hotel_id}:`);
  for (const r of fails) console.log(`  [${r.id}] ${r.group} "${r.q}" -> ${r.reason}${r.wrong ? "  (WRONG ANSWER)" : ""}`);
}
const failsOther = rows.filter(r => !r.pass && r.hotel !== kit.manifest.default_hotel_id && !fails.some(x => x.id === r.id));
if (failsOther.length) { console.log(`\nFailures only on other hotels:`); for (const r of failsOther) console.log(`  [${r.id}@${r.hotel}] ${r.reason}`); }
if (verbose) for (const r of rows.filter(x => x.hotel === kit.manifest.default_hotel_id)) console.log(r.id, r.type, r.faq, JSON.stringify(r.text).slice(0, 80));

const out = { set: set.name, file: path.relative(ROOT, file), questions: set.questions.length, evaluations: rows.length, all, base, byGroup, byLang, byHotel, contamination, contaminationDetail,
  failures: rows.filter(r => !r.pass).map(r => ({ id: r.id, hotel: r.hotel, group: r.group, q: r.q, type: r.type, faq: r.faq, wrong: r.wrong, reason: r.reason })) };
if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(out, null, 2));
process.exitCode = 0;
module.exports = out;
