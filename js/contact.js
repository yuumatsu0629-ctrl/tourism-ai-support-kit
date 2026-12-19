/*!
 * Tourism AI Support Kit v0.3 - staff contact links
 * Builds wa.me / mailto: / tel: links. Nothing is sent by this code: the guest must
 * press the link, and the external app (WhatsApp / mail / phone) does the sending.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.AOContact = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const MAX_BODY = 600;
  const PII_PATTERNS = [/[\w.+-]+@[\w-]+\.[\w.]+/, /(?:\d[\s-]?){9,}/];

  function hasPii(text) { return PII_PATTERNS.some(re => re.test(String(text || ""))); }

  function cleanText(s) {
    // strip control characters except newline; cap the length
    return String(s == null ? "" : s).replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, "").slice(0, MAX_BODY);
  }

  function telDigits(phone) {
    const m = String(phone || "").match(/^\s*(\+?[0-9][0-9\s().-]{5,})/);
    if (!m) return "";
    const raw = m[1].trim();
    return (raw[0] === "+" ? "+" : "") + raw.replace(/[^0-9]/g, "");
  }

  /** @returns {{whatsapp?:string,email?:string,phone?:string}} only the channels that are configured and valid */
  function buildLinks(contact, text, subject) {
    const c = contact || {}, body = cleanText(text), out = {};
    if (/^[1-9]\d{6,14}$/.test(String(c.whatsapp || ""))) out.whatsapp = "https://wa.me/" + c.whatsapp + "?text=" + encodeURIComponent(body);
    if (/^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(String(c.email || "")))
      out.email = "mailto:" + c.email + "?subject=" + encodeURIComponent(cleanText(subject).slice(0, 150)) + "&body=" + encodeURIComponent(body);
    const t = telDigits(c.phone);
    if (t) out.phone = "tel:" + t;
    return out;
  }

  function draft(ui, hotelName, question) {
    const q = cleanText(question).trim();
    const tpl = q ? ui.contactDraft : ui.contactDraftEmpty;
    return cleanText(String(tpl).replace("{hotel}", hotelName).replace("{question}", q));
  }

  return { buildLinks, draft, hasPii, cleanText, telDigits, MAX_BODY };
});
