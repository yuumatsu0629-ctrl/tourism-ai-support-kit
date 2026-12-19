/* Tourism AI Support Kit v0.3 - browser UI. All dynamic text goes through textContent (never innerHTML). */
(function () {
  "use strict";
  const E = window.AOEngine, V = window.AOValidator, C = window.AOContact;
  const LOCALES = ["ja", "ko", "pt-BR"];
  const $ = id => document.getElementById(id);
  const state = { locale: "ja", ui: null, manifest: null, hotels: new Map(), current: null, engine: null, seq: 0, lastQuestion: "", demo: false };

  const QUICK = {
    checkin: { ja: "チェックインは何時からですか？", ko: "체크인은 몇 시부터 가능한가요?", "pt-BR": "A partir de que horas posso fazer o check-in?" },
    breakfast: { ja: "朝食の料金はいくらですか？", ko: "조식 요금은 얼마인가요?", "pt-BR": "Quanto custa o café da manhã?" },
    wifi: { ja: "Wi-Fiの接続方法を教えてください。", ko: "Wi-Fi 접속 방법을 알려 주세요.", "pt-BR": "Como faço para me conectar ao Wi-Fi?" },
    parking: { ja: "駐車場はありますか？", ko: "주차장이 있나요?", "pt-BR": "O hotel tem estacionamento?" },
  };

  async function fetchJson(path) {
    const res = await fetch(path, { cache: "no-store" });
    if (!res.ok) throw new Error("HTTP " + res.status + ": " + path);
    return res.json();
  }

  function fill(tpl, map) { let s = String(tpl || ""); for (const [k, v] of Object.entries(map)) s = s.split("{" + k + "}").join(v); return s; }
  function hotelName(h, l) { return (h && h.name && (h.name[l] || h.name.ja)) || (h && h.hotel_id) || "Hotel"; }
  function showError(msg) { $("loadError").textContent = msg; $("loadError").hidden = false; }
  function hideError() { $("loadError").hidden = true; $("loadError").textContent = ""; }

  function detectLocale(params) {
    const p = params.get("lang");
    if (LOCALES.includes(p)) return p;
    const n = String((navigator.languages && navigator.languages[0]) || navigator.language || "ja").toLowerCase();
    if (n.startsWith("ko")) return "ko";
    if (n.startsWith("pt")) return "pt-BR";
    return "ja";
  }

  async function loadUi(locale) {
    try { state.ui = await fetchJson("data/languages/" + locale + ".json"); state.locale = locale; }
    catch (err) { state.ui = await fetchJson("data/languages/ja.json"); state.locale = "ja"; console.error("UI load failed", err); }
  }

  // ---- messages -------------------------------------------------------
  function addMessage(text, who, opts) {
    opts = opts || {};
    const article = document.createElement("article");
    article.className = "message " + who;
    if (who === "assistant") {
      const avatar = document.createElement("div"); avatar.className = "avatar"; avatar.textContent = "AO"; avatar.setAttribute("aria-hidden", "true");
      article.appendChild(avatar);
    }
    const col = document.createElement("div"); col.className = "bubble-col";
    const bubble = document.createElement("div"); bubble.className = "bubble"; bubble.textContent = String(text);
    col.appendChild(bubble);
    if (opts.note) { const n = document.createElement("div"); n.className = "verify-note"; n.textContent = opts.note; col.appendChild(n); }
    if (opts.suggestions && opts.suggestions.length) {
      const wrap = document.createElement("div"); wrap.className = "suggestions";
      for (const s of opts.suggestions) {
        const b = document.createElement("button"); b.type = "button"; b.className = "suggestion"; b.textContent = s.q;
        b.addEventListener("click", () => { addMessage(s.q, "user"); const r = state.engine.answerById(s.id, state.locale, state.ui); renderResult(r, s.q); });
        wrap.appendChild(b);
      }
      col.appendChild(wrap);
    }
    if (opts.contact) {
      const b = document.createElement("button"); b.type = "button"; b.className = "contact-btn"; b.textContent = state.ui.contactButton;
      b.addEventListener("click", () => openContact(opts.question || ""));
      col.appendChild(b);
    }
    article.appendChild(col);
    const box = $("messages"); box.appendChild(article); box.scrollTop = box.scrollHeight;
    return article;
  }

  function renderResult(r, question) {
    if (!r || r.type === "empty") return;
    const needContact = ["fallback", "suggest", "handoff", "emergency"].includes(r.type);
    const note = r.type === "answer" && r.critical ? state.ui.verifyNote : "";
    addMessage(r.text, "assistant", { suggestions: r.suggestions, contact: needContact, question: r.type === "emergency" ? "" : question, note });
  }

  function send(text) {
    const q = String(text || "").trim();
    if (!q || !state.engine) return;
    state.lastQuestion = q;
    addMessage(q, "user");
    renderResult(state.engine.respond(q, state.locale, state.ui), q);
  }

  function resetChat() {
    $("messages").replaceChildren();
    const h = state.current && state.current.hotel;
    addMessage(state.ui.hello + (h ? "\n" + hotelName(h, state.locale) : ""), "assistant");
  }

  // ---- contact panel ----------------------------------------------------
  let lastFocus = null;
  function openContact(question) {
    const ui = state.ui, hotel = state.current.hotel;
    lastFocus = document.activeElement;
    $("contactTitle").textContent = ui.contactTitle;
    $("contactIntro").textContent = ui.contactIntro;
    $("contactNotAuto").textContent = ui.contactNotAuto;
    $("contactPrivacy").textContent = ui.contactPrivacy;
    $("contactLabel").textContent = ui.contactMessageLabel;
    $("contactClose").textContent = ui.contactClose;
    const ta = $("contactText");
    ta.value = C.draft(ui, hotelName(hotel, state.locale), question);
    $("contactPanel").hidden = false;
    document.body.classList.add("modal-open");
    renderChannels();
    ta.focus();
  }
  function closeContact() {
    $("contactPanel").hidden = true;
    document.body.classList.remove("modal-open");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function renderChannels() {
    const ui = state.ui, hotel = state.current.hotel, text = $("contactText").value;
    const links = C.buildLinks(hotel.contact, text, fill(ui.contactSubject, { hotel: hotelName(hotel, state.locale) }));
    $("contactPii").hidden = !C.hasPii(text);
    $("contactPii").textContent = C.hasPii(text) ? ui.contactPiiWarn : "";
    const box = $("contactChannels"); box.replaceChildren();
    const defs = [["whatsapp", ui.channelWhatsapp], ["email", ui.channelEmail], ["phone", ui.channelPhone]];
    let n = 0;
    const demoOut = $("contactDemo"); demoOut.replaceChildren(); demoOut.hidden = true;
    for (const [key, label] of defs) {
      if (!links[key]) continue;
      n++;
      if (hotel.demo_only) {
        const b = document.createElement("button"); b.type = "button"; b.className = "channel"; b.textContent = label;
        b.addEventListener("click", () => {
          demoOut.replaceChildren();
          const p = document.createElement("p"); p.textContent = ui.contactDemoNote;
          const l = document.createElement("p"); l.className = "demo-link"; l.textContent = ui.contactDemoShown + links[key];
          demoOut.append(p, l); demoOut.hidden = false;
        });
        box.appendChild(b);
      } else {
        const a = document.createElement("a"); a.className = "channel"; a.textContent = label; a.href = links[key];
        if (key !== "phone") { a.target = "_blank"; a.rel = "noopener noreferrer"; }
        box.appendChild(a);
      }
    }
    if (!n) { const p = document.createElement("p"); p.textContent = ui.contactNoChannel; box.appendChild(p); }
  }

  // ---- ui ---------------------------------------------------------------
  function applyUi() {
    const ui = state.ui, hotel = state.current && state.current.hotel;
    const map = { subtitle: "subtitle", demoBadge: "demo", eyebrow: "eyebrow", welcomeTitle: "welcomeTitle", welcomeText: "welcomeText", assistantName: "assistantName",
      hotelLabel: "hotelLabel", languageLabel: "languageLabel", inputLabel: "inputLabel", sendText: "send", privacyNote: "privacyNote", contactLink: "contactButton", demoGuideTitle: "demoGuideTitle" };
    for (const [id, key] of Object.entries(map)) $(id).textContent = ui[key] || "";
    $("userInput").placeholder = ui.inputPlaceholder;
    document.documentElement.lang = state.locale;
    $("languageSelect").value = state.locale;
    const demoHotel = !!(hotel && hotel.demo_only);
    $("fictionalNotice").textContent = ui.fictionalNotice; $("fictionalNotice").hidden = !demoHotel;
    $("demoBadge").hidden = !demoHotel;
    $("footerNote").textContent = demoHotel ? ui.demoFooterNote : ui.footerNote;
    $("updatedNote").textContent = hotel && hotel.last_updated ? fill(ui.updated, { date: hotel.last_updated }) : "";
    document.title = ui.appTitle + " | " + (hotel ? hotelName(hotel, state.locale) : "AUTONOMOUS ONE");
    document.querySelectorAll("[data-prompt]").forEach((b, i) => { b.textContent = (ui.quick || [])[i] || b.dataset.prompt; });
    const samples = $("demoSamples"); samples.replaceChildren();
    for (const s of ui.demoSamples || []) {
      const b = document.createElement("button"); b.type = "button"; b.textContent = s; b.addEventListener("click", () => send(s)); samples.appendChild(b);
    }
  }

  function renderHotelOptions() {
    const sel = $("hotelSelect"); sel.replaceChildren();
    if (!state.current) { const o = document.createElement("option"); o.value = ""; o.disabled = true; o.selected = true; o.textContent = "—"; sel.appendChild(o); }
    for (const rec of state.hotels.values()) {
      if (!rec.ok) continue;
      const o = document.createElement("option"); o.value = rec.id;
      o.textContent = hotelName(rec.hotel, state.locale) + (rec.hotel.demo_only ? " · " + state.ui.hotelDemoLabel : "");
      sel.appendChild(o);
    }
    if (state.current) sel.value = state.current.id;
  }

  function updateUrl() {
    const u = new URL(location.href);
    if (state.current) u.searchParams.set("hotel", state.current.id);
    u.searchParams.set("lang", state.locale);
    try { history.replaceState(null, "", u); } catch (e) { /* ignore */ }
  }

  async function loadAllHotels() {
    state.hotels = new Map();
    await Promise.all(state.manifest.hotels.map(async id => {
      const rec = { id, ok: false, errors: [], hotel: null, faq: null };
      try {
        if (!V.isHotelId(id)) throw new Error("invalid hotel id");
        const [h, f] = await Promise.all([fetchJson("data/hotels/" + id + "/hotel.json"), fetchJson("data/hotels/" + id + "/faq.json")]);
        rec.errors = V.validateHotel(h, id).concat(V.validateFaq(f, h, id).errors);
        if (!rec.errors.length) { rec.ok = true; rec.hotel = h; rec.faq = f.faq; }
      } catch (err) { rec.errors = [{ code: "load", where: id, message: String(err && err.message || err) }]; }
      if (!rec.ok) console.warn("Hotel data rejected:", id, rec.errors);
      state.hotels.set(id, rec);
    }));
    // keep the manifest order
    state.hotels = new Map(state.manifest.hotels.map(id => [id, state.hotels.get(id)]));
  }

  function selectHotel(id, opts) {
    opts = opts || {};
    hideError();
    const rec = state.hotels.get(id);
    if (!V.isHotelId(id) || !rec) { showError(state.ui.loadError); return false; }
    if (!rec.ok) {
      const first = rec.errors.slice(0, 3).map(e => e.message).join("\n");
      showError(fill(state.ui.loadErrorHotel, { hotel: id }) + "\n" + first);
      return false;
    }
    state.current = rec;
    const others = [...state.hotels.values()].filter(r => r.ok && r.id !== id).map(r => r.hotel);
    state.engine = E.createEngine({ hotel: rec.hotel, faq: rec.faq, otherHotels: others });
    $("userInput").disabled = false;
    renderHotelOptions();
    applyUi(); resetChat();
    if (opts.updateUrl !== false) updateUrl();
    return true;
  }

  async function setLocale(next) {
    if (!LOCALES.includes(next)) return;
    await loadUi(next);
    applyUi(); renderHotelOptions(); resetChat(); updateUrl();
  }

  async function init() {
    const params = new URLSearchParams(location.search);
    state.demo = params.get("demo") === "1";
    document.body.classList.toggle("demo-mode", state.demo);
    $("demoGuide").hidden = !state.demo;
    await loadUi(detectLocale(params));
    applyUi();
    try {
      state.manifest = await fetchJson("data/hotels/manifest.json");
      const me = V.validateManifest(state.manifest);
      if (me.length) { showError(me.map(e => e.message).join("\n")); return; }
      await loadAllHotels();
      renderHotelOptions();
      const okIds = [...state.hotels.values()].filter(r => r.ok).map(r => r.id);
      if (!okIds.length) { showError(state.ui.noHotels); return; }
      const requested = params.get("hotel");
      // A requested hotel that is unknown or invalid is NEVER replaced by another hotel:
      // guests must not read the wrong hotel's data. The error is shown and the chat stays empty.
      const initial = requested !== null ? requested : state.manifest.default_hotel_id;
      const ok = selectHotel(initial, { updateUrl: false });
      if (!ok) { renderHotelOptions(); $("userInput").disabled = true; }
      afterInit();
    } catch (err) {
      console.error("init failed", err); showError(state.ui.loadError);
    }
  }

  function afterInit() {
    $("hotelSelect").addEventListener("change", e => selectHotel(e.target.value));
    $("languageSelect").addEventListener("change", e => setLocale(e.target.value));
    $("chatForm").addEventListener("submit", e => { e.preventDefault(); send($("userInput").value); $("userInput").value = ""; $("userInput").focus(); });
    document.querySelectorAll("[data-prompt]").forEach(b => b.addEventListener("click", () => send((QUICK[b.dataset.prompt] || {})[state.locale] || "")));
    $("contactLink").addEventListener("click", () => openContact(state.lastQuestion));
    $("contactText").addEventListener("input", renderChannels);
    $("contactClose").addEventListener("click", closeContact);
    $("contactPanel").addEventListener("click", e => { if (e.target === $("contactPanel")) closeContact(); });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("contactPanel").hidden) closeContact(); });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
