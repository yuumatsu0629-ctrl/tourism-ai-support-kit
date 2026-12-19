"use strict";
// Shared helpers for the test scripts. Facts are derived from hotel.json with code that is
// independent of the engine's own formatting (Intl instead of engine.formatNumber).
const fs = require("node:fs");
const path = require("node:path");
const ROOT = path.resolve(__dirname, "..", "..");
const Engine = require(path.join(ROOT, "js/engine.js"));
const Validator = require(path.join(ROOT, "js/validator.js"));
const LOCALES = ["ja", "ko", "pt-BR"];

function readJson(p) { return JSON.parse(fs.readFileSync(p, "utf8")); }

function loadKit(root) {
  root = root || ROOT;
  const manifest = readJson(path.join(root, "data/hotels/manifest.json"));
  const ui = {};
  for (const l of LOCALES) ui[l] = readJson(path.join(root, `data/languages/${l}.json`));
  const hotels = {};
  for (const id of manifest.hotels) {
    hotels[id] = { hotel: readJson(path.join(root, `data/hotels/${id}/hotel.json`)), faq: readJson(path.join(root, `data/hotels/${id}/faq.json`)).faq };
  }
  return { root, manifest, ui, hotels };
}

function makeEngine(kit, id) {
  const others = Object.keys(kit.hotels).filter(x => x !== id).map(x => kit.hotels[x].hotel);
  return Engine.createEngine({ hotel: kit.hotels[id].hotel, faq: kit.hotels[id].faq, otherHotels: others });
}

function hhmm(s) { const [h, m] = s.split(":").map(Number); return { h, m }; }

function resolveFact(name, hotel, lang) {
  const nf = new Intl.NumberFormat({ ja: "ja-JP", ko: "ko-KR", "pt-BR": "pt-BR" }[lang], { useGrouping: true });
  switch (name) {
    case "ci": { const { h } = hhmm(hotel.check_in); return [lang === "ja" ? `${h}時` : lang === "ko" ? (h >= 12 ? `오후 ${h - 12}시` : `오전 ${h}시`) : `${h}h`]; }
    case "co": { const { h } = hhmm(hotel.check_out); return [lang === "ja" ? `午前${h}時` : lang === "ko" ? `오전 ${h}시` : `${h}h`]; }
    case "price": return [nf.format(hotel.breakfast.adult_price)];
    case "rooms": return [String(hotel.rooms.count)];
    case "spaces": return [String(hotel.parking.spaces)];
    case "ssid": return [hotel.wifi.ssid];
    case "addr": return [String(hotel.address[lang]).replace(/[（(][^）)]*[）)]/g, "").trim()];
    case "cancelpct": return ["30%", "50%", "80%", "100%"];
    case "medical": return [hotel.emergency.numbers.medical];
    case "fire": return [hotel.emergency.numbers.fire];
    case "police": return [hotel.emergency.numbers.police];
    default: throw new Error("unknown fact " + name);
  }
}

/** Strings that identify ONE hotel; they must never appear in another hotel's answers. */
function markers(hotel) {
  const out = [hotel.wifi && hotel.wifi.ssid, hotel.transport && hotel.transport.bus_stop, hotel.transport && hotel.transport.rail_station, hotel.transport && hotel.transport.origin];
  for (const l of LOCALES) { out.push(String(hotel.address[l]).replace(/[（(][^）)]*[）)]/g, "").trim()); }
  out.push(hotel.contact && hotel.contact.phone && String(hotel.contact.phone).replace(/[（(][^）)]*[）)]/g, "").trim());
  return out.filter(x => typeof x === "string" && x.length >= 4);
}

/** Evaluate one question for one hotel. Returns {pass, strictPass, wrong, result, reason}. */
function evaluate(engine, kit, id, q) {
  const hotel = kit.hotels[id].hotel, ui = kit.ui[q.lang];
  const r = engine.respond(q.q, q.lang, ui);
  const exp = q.expect, types = exp.type;
  const res = { id: q.id, hotel: id, lang: q.lang, group: q.group, q: q.q, type: r.type, faq: r.faqId || null, pass: false, strictPass: false, wrong: false, reason: "" };
  if (types.includes("answer")) {
    if (r.type === "answer" && r.faqId === exp.faq) {
      const missing = (exp.facts || []).flatMap(f => resolveFact(f, hotel, q.lang)).filter(s => !r.text.includes(s));
      if (missing.length) { res.reason = "missing facts: " + missing.join(", "); res.wrong = true; } else res.pass = true;
    } else if (r.type === "answer") { res.wrong = true; res.reason = `answered FAQ ${r.faqId}, expected ${exp.faq}`; }
    else res.reason = `no answer (${r.type}), expected FAQ ${exp.faq}`;
    res.strictPass = res.pass;
  } else if (types.includes("emergency") || types.includes("handoff")) {
    if (types.includes(r.type)) {
      const missing = (exp.facts || []).flatMap(f => resolveFact(f, hotel, q.lang)).filter(s => !r.text.includes(s));
      if (missing.length) { res.reason = "missing facts: " + missing.join(", "); res.wrong = true; } else res.pass = true;
    } else { res.wrong = r.type === "answer"; res.reason = `got ${r.type}${r.faqId ? " FAQ " + r.faqId : ""}, expected ${types.join("/")}`; }
    res.strictPass = res.pass;
  } else {            // unregistered
    if (types.includes(r.type)) res.pass = true;
    else { res.wrong = r.type === "answer"; res.reason = `got ${r.type}${r.faqId ? " FAQ " + r.faqId : ""}, expected ${types.join("/")}`; }
    res.strictPass = (exp.strict || types).includes(r.type);
    if (res.pass && !res.strictPass) res.reason = "suggest-chips shown instead of plain fallback";
  }
  res.text = r.text;
  return res;
}

module.exports = { ROOT, Engine, Validator, LOCALES, readJson, loadKit, makeEngine, resolveFact, markers, evaluate };
