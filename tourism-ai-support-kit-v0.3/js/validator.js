/*!
 * Tourism AI Support Kit v0.3 - data validator
 * Shared by the browser app (runtime checks), tools/validate-hotels.js and the tests.
 * Every error is {code, where, message}; messages are Japanese so hotel staff can read them.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./engine.js"));
  else root.AOValidator = factory(root.AOEngine);
})(typeof self !== "undefined" ? self : this, function (Engine) {
  "use strict";

  const LOCALES = ["ja", "ko", "pt-BR"];
  const SCHEMA_VERSION = 2;
  const HOTEL_ID_RE = /^[a-z0-9](?:[a-z0-9-]{0,46}[a-z0-9])?$/;
  const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
  const CATS = ["basic", "checkin", "room", "food", "parking", "transport", "cancel", "emergency"];
  const SECRET_KEY_RE = /(pass(word|wd)?|secret|api[_-]?key|token|private[_-]?key|credential)/i;
  const SECRET_VALUE_RES = [/sk-[A-Za-z0-9]{16,}/, /AKIA[0-9A-Z]{12,}/, /\b[A-Fa-f0-9]{32,}\b/,
    /(password|passwd|senha|パスワード|비밀번호)\s*(?:は|[:：=])\s*[「"'『]?[A-Za-z0-9!@#$%^&*._-]{6,}/i];
  const MAX_FAQ = 300;

  function isHotelId(id) { return typeof id === "string" && HOTEL_ID_RE.test(id); }
  function isObj(x) { return x !== null && typeof x === "object" && !Array.isArray(x); }
  function stripParen(s) { return String(s).replace(/[（(][^）)]*[）)]/g, "").trim(); }
  function err(list, code, where, message) { list.push({ code, where, message }); }

  function localized(list, obj, where, label) {
    if (!isObj(obj)) { err(list, "localized_missing", where, `${label}は ja / ko / pt-BR をもつオブジェクトで指定してください。`); return; }
    for (const l of LOCALES) {
      if (typeof obj[l] !== "string" || !obj[l].trim())
        err(list, "localized_missing", where, `${label}に「${l}」の文章がありません。` + (l === "pt-BR" && typeof obj.pt === "string" ? "（v0.2の「pt」は「pt-BR」に書き換えてください）" : ""));
    }
  }

  function scanSecrets(value, where, list, path) {
    if (typeof value === "string") {
      for (const re of SECRET_VALUE_RES) if (re.test(value)) { err(list, "secret_like_value", where, `${path} に秘密情報らしき文字列があります。公開JSONには保存しないでください。`); break; }
    } else if (Array.isArray(value)) value.forEach((v, i) => scanSecrets(v, where, list, `${path}[${i}]`));
    else if (isObj(value)) {
      for (const [k, v] of Object.entries(value)) {
        if (SECRET_KEY_RE.test(k) && k !== "password_public" && !(typeof v === "boolean") && v !== "" && v !== null)
          err(list, "secret_like_key", where, `${path}.${k} は秘密情報用のキーに見えます。公開JSONには保存しないでください。`);
        scanSecrets(v, where, list, `${path}.${k}`);
      }
    }
  }

  function validateManifest(m) {
    const e = [];
    if (!isObj(m)) { err(e, "manifest_type", "manifest.json", "manifest.json の形式が正しくありません。"); return e; }
    if (m.schema_version !== SCHEMA_VERSION) err(e, "schema_version", "manifest.json", `schema_version は ${SCHEMA_VERSION} にしてください。`);
    if (!Array.isArray(m.hotels) || !m.hotels.length) { err(e, "hotels_empty", "manifest.json", "hotels に1件以上のホテルIDが必要です。"); return e; }
    const seen = new Set();
    for (const id of m.hotels) {
      if (!isHotelId(id)) err(e, "hotel_id_invalid", "manifest.json", `ホテルID「${String(id).slice(0, 60)}」は使えません。半角の小文字・数字・ハイフンのみ、48文字以内です。`);
      else if (seen.has(id)) err(e, "hotel_id_duplicate", "manifest.json", `ホテルID「${id}」が重複しています。`);
      seen.add(id);
    }
    if (!isHotelId(m.default_hotel_id) || !seen.has(m.default_hotel_id)) err(e, "default_hotel", "manifest.json", "default_hotel_id は hotels に含まれるIDにしてください。");
    return e;
  }

  function validateHotel(h, expectedId) {
    const e = [], w = `${expectedId}/hotel.json`;
    if (!isObj(h)) { err(e, "hotel_type", w, "hotel.json の形式が正しくありません。"); return e; }
    if (h.schema_version !== SCHEMA_VERSION) err(e, "schema_version", w, `schema_version は ${SCHEMA_VERSION} にしてください。`);
    if (!isHotelId(h.hotel_id)) err(e, "hotel_id_invalid", w, "hotel_id が不正です。");
    else if (h.hotel_id !== expectedId) err(e, "hotel_id_mismatch", w, `hotel_id「${h.hotel_id}」がフォルダ名「${expectedId}」と一致しません。`);
    if (h.last_updated !== undefined && !(typeof h.last_updated === "string" && /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(h.last_updated))) err(e, "last_updated", w, "last_updated は「2026-12-19」のような日付（YYYY-MM-DD）で指定してください。");
    if (typeof h.demo_only !== "boolean") err(e, "demo_only", w, "demo_only は true か false で指定してください。");
    localized(e, h.name, w, "name（ホテル名）");
    localized(e, h.address, w, "address（住所）");
    for (const k of ["check_in", "check_out"]) if (typeof h[k] !== "string" || !TIME_RE.test(h[k])) err(e, "time_format", w, `${k} は「15:00」のような24時間表記（HH:MM）で指定してください。`);
    const c = h.contact;
    if (!isObj(c)) err(e, "contact_missing", w, "contact（連絡先）がありません。");
    else {
      if (c.phone !== undefined && c.phone !== "" && !/^\+?[0-9][0-9\s().-]{5,}/.test(String(c.phone))) err(e, "phone_format", w, "contact.phone の形式が正しくありません。");
      if (c.whatsapp !== undefined && c.whatsapp !== "" && !/^[1-9]\d{6,14}$/.test(String(c.whatsapp))) err(e, "whatsapp_format", w, "contact.whatsapp は国番号から始まる数字のみ（例: 5511912345678）で指定してください。");
      if (c.email !== undefined && c.email !== "" && !/^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(String(c.email))) err(e, "email_format", w, "contact.email の形式が正しくありません。");
      if (!c.phone && !c.whatsapp && !c.email) err(e, "contact_empty", w, "contact に電話・WhatsApp・メールのいずれかが必要です。");
    }
    if (!isObj(h.breakfast) || typeof h.breakfast.available !== "boolean") err(e, "breakfast", w, "breakfast.available が必要です。");
    else if (h.breakfast.available) {
      for (const k of ["start", "end"]) if (!TIME_RE.test(String(h.breakfast[k]))) err(e, "time_format", w, `breakfast.${k} は HH:MM で指定してください。`);
      if (typeof h.breakfast.adult_price !== "number" || h.breakfast.adult_price < 0) err(e, "price", w, "breakfast.adult_price は0以上の数字で指定してください。");
      if (typeof h.breakfast.currency !== "string" || !/^[A-Z]{3}$/.test(h.breakfast.currency)) err(e, "currency", w, "breakfast.currency は JPY / KRW / BRL のような3文字コードで指定してください。");
    }
    if (!isObj(h.parking) || typeof h.parking.available !== "boolean") err(e, "parking", w, "parking.available が必要です。");
    else if (h.parking.available) {
      if (!Number.isInteger(h.parking.spaces) || h.parking.spaces < 0) err(e, "parking_spaces", w, "parking.spaces は0以上の整数で指定してください。");
      if (typeof h.parking.price !== "number" || h.parking.price < 0) err(e, "price", w, "parking.price は0以上の数字で指定してください。");
      if (typeof h.parking.currency !== "string" || !/^[A-Z]{3}$/.test(h.parking.currency)) err(e, "currency", w, "parking.currency は3文字の通貨コードで指定してください。");
    }
    if (!isObj(h.rooms) || !Number.isInteger(h.rooms.count) || h.rooms.count < 1) err(e, "rooms", w, "rooms.count は1以上の整数で指定してください。");
    if (!isObj(h.wifi) || h.wifi.password_public !== false) err(e, "wifi_password_public", w, "wifi.password_public は false にしてください（Wi-Fiパスワードは公開しません）。");
    if (!isObj(h.emergency) || !isObj(h.emergency.numbers) || !h.emergency.numbers.medical || !h.emergency.numbers.fire || !h.emergency.numbers.police)
      err(e, "emergency", w, "emergency.numbers に medical / fire / police の番号が必要です。");
    if (!isObj(h.cancellation)) err(e, "cancellation", w, "cancellation がありません。");
    scanSecrets(h, w, e, "hotel");
    return e;
  }

  function checkRender(list, w, id, tpl, hotel, locale) {
    try {
      const out = Engine.render(tpl, hotel, locale);
      if (/\{\{|\}\}/.test(out)) err(list, "template_leftover", w, `FAQ ${id}（${locale}）に未処理の {{ }} が残っています。`);
      return out;
    } catch (ex) {
      err(list, "template_unresolved", w, `FAQ ${id}（${locale}）の {{ }} の値が hotel.json にありません: ${ex.message}`);
      return null;
    }
  }

  /** Facts that must match hotel.json even when the answer is written as plain text. */
  function factChecks(hotel, rendered) {
    const e = [], w = `${hotel.hotel_id}/faq.json`;
    const inc = (id, locale, needle, label) => {
      const t = rendered[id] && rendered[id][locale];
      if (t === undefined || t === null) return;       // FAQ not present: handled elsewhere
      if (!String(t).includes(String(needle))) err(e, "fact_mismatch", w, `FAQ ${id}（${locale}）の回答に、hotel.json の${label}「${needle}」が含まれていません。`);
    };
    for (const l of LOCALES) {
      if (hotel.address && hotel.address[l]) inc(1, l, stripParen(hotel.address[l]), "住所");
      const c = hotel.cancellation || {};
      for (const [k, label] of [["free_until_days_before", "無料期限（日）"], ["days_6_to_3_percent", "キャンセル料率"], ["days_2_to_1_percent", "キャンセル料率"], ["same_day_percent", "キャンセル料率"], ["no_show_percent", "キャンセル料率"]])
        if (c[k] !== undefined) inc(27, l, c[k], label);
      const n = (hotel.emergency && hotel.emergency.numbers) || {};
      if (n.medical) inc(29, l, n.medical, "救急番号");
      if (n.fire) inc(30, l, n.fire, "消防番号");
      if (n.police) inc(30, l, n.police, "警察番号");
      const t = hotel.transport || {};
      if (t.bus_walk_minutes) inc(24, l, t.bus_walk_minutes, "バス停までの徒歩分数");
      if (t.rail_station && t.rail_walk_minutes) inc(25, l, t.rail_walk_minutes, "駅までの徒歩分数");
    }
    const t = hotel.transport || {};
    if (t.bus_stop) inc(24, "ja", t.bus_stop, "バス停名");
    if (t.rail_station) inc(25, "ja", t.rail_station, "最寄り駅名");
    return e;
  }

  function validateFaq(f, hotel, expectedId) {
    const e = [], w = `${expectedId}/faq.json`;
    if (!isObj(f)) { err(e, "faq_type", w, "faq.json の形式が正しくありません。"); return { errors: e, rendered: {} }; }
    if (f.schema_version !== SCHEMA_VERSION) err(e, "schema_version", w, `schema_version は ${SCHEMA_VERSION} にしてください。`);
    if (f.hotel_id !== expectedId) err(e, "hotel_id_mismatch", w, `faq.json の hotel_id「${String(f.hotel_id).slice(0, 60)}」がフォルダ名「${expectedId}」と一致しません。`);
    if (!Array.isArray(f.faq) || f.faq.length < 1) { err(e, "faq_empty", w, "faq に1件以上の質問が必要です。"); return { errors: e, rendered: {} }; }
    if (f.faq.length > MAX_FAQ) err(e, "faq_too_many", w, `FAQは${MAX_FAQ}件までです。`);
    const ids = new Set(), rendered = {};
    f.faq.forEach((it, idx) => {
      const tag = `FAQ #${idx + 1}`;
      if (!isObj(it)) { err(e, "faq_item", w, `${tag} の形式が正しくありません。`); return; }
      if (!Number.isInteger(it.id) || it.id < 1) err(e, "faq_id", w, `${tag} の id は1以上の整数にしてください。`);
      else if (ids.has(it.id)) err(e, "faq_id_duplicate", w, `FAQ id ${it.id} が重複しています。`);
      ids.add(it.id);
      const id = it.id;
      if (!CATS.includes(it.cat)) err(e, "faq_cat", w, `FAQ ${id} の cat は ${CATS.join(" / ")} のいずれかにしてください。`);
      if (typeof it.critical !== "boolean") err(e, "faq_critical", w, `FAQ ${id} の critical は true か false で指定してください。`);
      localized(e, it.q, w, `FAQ ${id} の q（質問）`);
      localized(e, it.a, w, `FAQ ${id} の a（回答）`);
      if (!isObj(it.keywords)) err(e, "faq_keywords", w, `FAQ ${id} の keywords がありません。`);
      else {
        for (const l of LOCALES) if (!Array.isArray(it.keywords[l]) || !it.keywords[l].length) err(e, "faq_keywords", w, `FAQ ${id} の keywords に「${l}」の言葉がありません。`);
        for (const l of [...LOCALES, "any"]) if (it.keywords[l] !== undefined && !(Array.isArray(it.keywords[l]) && it.keywords[l].every(x => typeof x === "string"))) err(e, "faq_keywords", w, `FAQ ${id} の keywords.${l} は文字列の一覧にしてください。`);
        for (const l of [...LOCALES, "any"]) for (const k of (Array.isArray(it.keywords[l]) ? it.keywords[l] : [])) {
          if (typeof k !== "string") continue;
          if (k.length > 60) err(e, "faq_keywords", w, `FAQ ${id} の keywords.${l} に長すぎる言葉があります（60文字まで）。`);
          if (k.indexOf("+") >= 0 && k.split("+").some(part => !/[\p{L}\p{N}]/u.test(part)))
            err(e, "faq_keywords", w, `FAQ ${id} の keywords.${l} の「${k.slice(0, 40)}」は「A+B」の形ですが、A・Bのどちらかに文字がありません。`);
          if (k.trim() === "") err(e, "faq_keywords", w, `FAQ ${id} の keywords.${l} に空の言葉があります。`);
        }
      }
      if (it.exclude !== undefined && !isObj(it.exclude)) err(e, "faq_exclude", w, `FAQ ${id} の exclude の形式が正しくありません。`);
      rendered[id] = {};
      for (const l of LOCALES) {
        if (isObj(it.a) && typeof it.a[l] === "string") {
          if (it.a[l].length > 1200) err(e, "faq_too_long", w, `FAQ ${id}（${l}）の回答が長すぎます（1200文字まで）。`);
          rendered[id][l] = checkRender(e, w, id, it.a[l], hotel, l);
          if (/<[a-z!\/][^>]*>/i.test(it.a[l])) err(e, "html_in_answer", w, `FAQ ${id}（${l}）の回答にHTMLタグらしき文字があります。文章のみで書いてください。`);
        }
      }
    });
    scanSecrets(f, w, e, "faq");
    if (!e.length) e.push(...factChecks(hotel, rendered));
    return { errors: e, rendered };
  }

  return { LOCALES, SCHEMA_VERSION, isHotelId, validateManifest, validateHotel, validateFaq, factChecks, stripParen, HOTEL_ID_RE };
});
