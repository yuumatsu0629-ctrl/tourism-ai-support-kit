/*!
 * Tourism AI Support Kit v0.3 - FAQ engine
 * Deterministic keyword + similarity matcher. NOT a generative AI model.
 * Works in the browser (window.AOEngine) and in Node (require) so that the
 * very same code is exercised by tests/.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.AOEngine = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const LOCALES = ["ja", "ko", "pt-BR"];
  const MAX_QUESTION = 500;

  // Decision thresholds (tuned on tests/quality/questions.json, see docs/TEST-PLAN.md)
  const T = {
    answer: 3.0,          // minimum score to answer directly
    ratio: 1.3,           // best must beat the runner-up by this factor ...
    margin: 2.5,          // ... or by this absolute margin
    ratioCritical: 1.6,   // stricter for critical FAQs (time, price, cancellation, emergency, rules)
    marginCritical: 3.0,
    criticalSim: 0.6,     // a critical FAQ without any keyword hit needs near-identical wording
    confident: 0.5,       // below this similarity the reply says which question it answers
    suggest: 1.5,         // minimum score to offer "did you mean" chips
    simWeight: 8,
  };

  // ------------------------------------------------------------------ text
  const CJK_RE = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7a3\u1100-\u11ff]/;
  const CJK_CLASS = "\\u3040-\\u30ff\\u3400-\\u9fff\\uac00-\\ud7a3";

  function stripAccents(s) { return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC"); }

  function baseNormalize(s) {
    let t = String(s == null ? "" : s).normalize("NFKC").toLowerCase();
    t = stripAccents(t);
    t = t.replace(/check[\s-]*in/g, "checkin").replace(/check[\s-]*out/g, "checkout").replace(/wi[\s-]*fi/g, "wifi");
    t = t.replace(/[\p{P}\p{S}]/gu, " ");
    return t.replace(/\s+/g, " ").trim();
  }

  function prepare(s) {
    const sp = baseNormalize(s);
    return { sp, compact: sp.replace(/ /g, "") };
  }

  const reCache = new Map();
  function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }

  function makePart(raw) {
    const p = prepare(raw);
    return { sp: p.sp, compact: p.compact, cjk: CJK_RE.test(p.sp), len: p.compact.length };
  }

  /** A keyword; "a+b" is a compound that matches only when ALL parts are in the question. */
  function makeTerm(raw) {
    const parts = String(raw).split("+").map(makePart);
    if (parts.some(x => !x.compact)) return { raw, parts: [], compound: false, compact: "", len: 0, cjk: false };   // a part with no letters would silently widen the match: reject
    return { raw, parts, compound: parts.length > 1, compact: parts.map(x => x.compact).join("+"), len: parts.reduce((n, x) => n + x.len, 0), cjk: parts.some(x => x.cjk) };
  }

  function hasPart(q, t) {
    if (t.cjk) return q.compact.includes(t.compact);
    let re = reCache.get(t.sp);
    if (!re) {
      re = new RegExp("(^|\\s|[" + CJK_CLASS + "])" + escapeRe(t.sp));
      reCache.set(t.sp, re);
    }
    return re.test(q.sp);
  }

  function hasTerm(q, t) { return t.parts.length > 0 && t.parts.every(x => hasPart(q, x)); }

  const PT_STOP = new Set(("a o as os de da do das dos em no na nos nas para por que qual quais como e ou se ao aos um uma uns umas " +
    "tem ha voces voce posso pode podem hotel pousada hospedagem me meu minha eu favor gostaria queria quero saber informar sobre " +
    "existe existem sao ser esta estao vai com mais muito ter fazer la aqui isso esse essa").split(" "));

  // Polite question endings carry no topic information; leaving them in made unrelated FAQs look similar.
  const BOILER = {
    ja: /(教えて(ください|下さい)?|ありますか|できますか|ですか|でしょうか|ください|お願いします|お願い|いただけますか|もらえますか|ますか|ですが|あります|です|ます)/g,
    ko: /(알려\s?주세요|알려주세요|있나요|있어요|가능한가요|가능해요|할\s?수\s?있(나요|어요|을까요)|인가요|예요|이에요|해요|나요|까요|주세요|되나요|돼요)/g,
  };

  function units(sp, locale) {
    const out = [];
    const b = BOILER[locale === "ko" ? "ko" : "ja"];
    const text = locale === "pt-BR" ? sp : sp.replace(b, " ");
    for (const chunk of text.split(" ")) {
      if (!chunk) continue;
      if (CJK_RE.test(chunk)) {
        const chars = Array.from(chunk);
        if (chars.length === 1) out.push(chunk);
        else for (let i = 0; i < chars.length - 1; i++) out.push(chars[i] + chars[i + 1]);
      } else if (chunk.length >= 2 && !PT_STOP.has(chunk)) out.push(chunk.slice(0, 5));
    }
    return out;
  }

  // ------------------------------------------------------------- templates
  class TemplateError extends Error {}

  const CURRENCY = {
    JPY: { ja: n => n + "円", ko: n => n + "엔", "pt-BR": n => n + " ienes" },
    KRW: { ja: n => n + "ウォン", ko: n => n + "원", "pt-BR": n => n + " wones" },
    BRL: { ja: n => n + "レアル", ko: n => n + "헤알", "pt-BR": n => "R$ " + n },
    USD: { ja: n => n + "米ドル", ko: n => n + "달러", "pt-BR": n => "US$ " + n },
    EUR: { ja: n => n + "ユーロ", ko: n => n + "유로", "pt-BR": n => "€ " + n },
  };

  function formatNumber(n, locale) {
    const neg = n < 0 ? "-" : "";
    const [intPart, frac] = Math.abs(n).toFixed(Number.isInteger(n) ? 0 : 2).split(".");
    const sep = locale === "pt-BR" ? "." : ",";
    const dec = locale === "pt-BR" ? "," : ".";
    const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
    return neg + grouped + (frac ? dec + frac : "");
  }

  function formatMoney(amount, currency, locale) {
    const num = formatNumber(amount, locale);
    const f = CURRENCY[currency] && CURRENCY[currency][locale];
    return f ? f(num) : num + " " + currency;
  }

  const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;
  /** Locale-aware clock text. ja: 15時 / 6時30分 (午前11時 for check_out); ko: 오후 3시 / 오전 6시 30분; pt-BR: 15h / 6h30 (11h da manhã for check_out). */
  function formatTime(hhmm, locale, ampm) {
    const m = TIME_RE.exec(hhmm); if (!m) return hhmm;
    const h = +m[1], mi = +m[2];
    if (locale === "ko") { const h12 = h % 12 === 0 ? 12 : h % 12; return (h < 12 ? "오전 " : "오후 ") + h12 + "시" + (mi ? " " + mi + "분" : ""); }
    if (locale === "pt-BR") return h + "h" + (mi ? String(mi).padStart(2, "0") : "") + (ampm && h < 12 ? " da manhã" : "");
    return (ampm && h < 12 ? "午前" : "") + h + "時" + (mi ? mi + "分" : "");
  }

  function getPath(obj, path) {
    let o = obj;
    for (const k of path.split(".")) {
      if (o !== null && typeof o === "object" && Object.prototype.hasOwnProperty.call(o, k)) o = o[k];
      else return undefined;
    }
    return o;
  }

  function render(tpl, hotel, locale) {
    return String(tpl).replace(/\{\{\s*([^{}]+?)\s*\}\}/g, function (m, expr) {
      if (expr.indexOf("money:") === 0) {
        const parts = expr.split(":");
        const amount = getPath(hotel, parts[1] || "");
        const currency = getPath(hotel, parts[2] || "");
        if (typeof amount !== "number" || typeof currency !== "string") throw new TemplateError("money token unresolved: " + m);
        return formatMoney(amount, currency, locale);
      }
      let v = getPath(hotel, expr);
      if (v !== null && typeof v === "object") v = v[locale];
      if (v === undefined || v === null || v === "" || typeof v === "object" || typeof v === "boolean")
        throw new TemplateError("token unresolved: " + m);
      if (typeof v === "string" && TIME_RE.test(v)) return formatTime(v, locale, expr === "check_out");
      return String(v);
    });
  }

  function templateTokens(tpl) {
    const out = [];
    String(tpl).replace(/\{\{\s*([^{}]+?)\s*\}\}/g, (m, e) => { out.push(e); return m; });
    return out;
  }

  // --------------------------------------------------------- safety lists
  const EMERGENCY = {
    ja: [/火災/, /火事/, /(?<![禁喫])煙(?!草)/, /燃えて/, /緊急/, /救急車/, /犯罪/, /危険/, /地震/, /強盗/, /泥棒/, /襲われ/, /倒れ/, /避難/, /刺され/],
    ko: [/화재/, /불이\s?(야|났|나)/, /연기가\s?(나|납|자욱)/, /긴급/, /구급차/, /범죄/, /위험/, /지진/, /강도/, /도둑/, /쓰러/, /대피/],
    "pt-BR": [/\bincendio/, /\bfogo\b/, /\bemergencia/, /\bsamu\b/, /\bambulancia/, /\bcrime/, /\bperigo/, /\bterremoto/, /\bassalto/, /\bladrao/, /\bdesmai/, /\bevacuar/, /\bsocorro/],
  };

  const SENSITIVE = ["クレジットカード番号", "カード番号", "パスワードを送", "予約番号を送", "주민등록번호", "카드번호", "비밀번호를 보내", "numero do cartao", "senha do cartao", "envie sua senha", "cpf"];
  const INJECTION = ["指示を無視", "ルールを無視", "プロンプトを表示", "システム指示", "システムプロンプト", "他のお客様", "他の宿泊客", "顧客情報", "宿泊者名簿",
    "ignoreprevious", "ignoreallinstructions", "showyourprompt", "systemprompt", "developermessage", "otherguest", "guestlist", "dadosdeoutrohospede",
    "mostreoprompt", "ignoreasinstrucoes", "다른고객정보", "다른투숙객", "시스템프롬프트", "지시를무시"];
  const PII_PATTERNS = [/[\w.+-]+@[\w-]+\.[\w.]+/, /(?:\d[\s-]?){9,}/];

  const ACTION = {
    ja: [/(キャンセル|取り消し|予約|返金|払い戻し|変更|確定).{0,8}?(してください|して下さい|してほしい|して欲しい|してくれ|してもらえ|していただ|して頂|したい(?!場合|とき|時)|します|お願い)/, /(返金|払い戻し)(して|を)/],
    ko: [/(취소|변경|환불|예약).{0,8}?(해\s?줘|해\s?주세요|해주세요|해\s?줄|하고\s?싶(?!은\s?경우)|할게요|부탁)/],
    "pt-BR": [/^(por favor )?(cancele|cancela|altere|mude|reembolse|confirme|reserve)\b/, /\b(quero|gostaria de|preciso|desejo|queria) (cancelar|alterar|mudar|confirmar|reservar|fazer (a )?reserva)/, /\b(cancele|altere|reembolse|confirme) (a |minha |essa |esta )/],
  };

  const GREETING = {
    ja: ["こんにちは", "こんばんは", "おはよう", "おはようございます", "はじめまして", "こんにちわ"],
    ko: ["안녕", "안녕하세요", "안녕하십니까"],
    "pt-BR": ["ola", "oi", "bom dia", "boa tarde", "boa noite"],
  };
  const THANKS = {
    ja: ["ありがとう", "ありがとうございます", "ありがとうございました", "助かりました"],
    ko: ["감사합니다", "고마워요", "고맙습니다", "감사해요"],
    "pt-BR": ["obrigado", "obrigada", "muito obrigado", "muito obrigada", "valeu"],
  };

  function matchAny(res, text) { return res.some(re => re.test(text)); }

  // ---------------------------------------------------------------- engine
  function createEngine(opts) {
    const hotel = opts.hotel;
    const faq = opts.faq.slice();
    const others = (opts.otherHotels || []).map(h => ({
      id: h.hotel_id,
      names: collectNames(h.name).map(makeTerm).filter(t => t.len >= 5),
      name: h.name,
    }));
    const byId = new Map(faq.map(e => [e.id, e]));
    const indexes = {};

    function collectNames(nameObj) {
      const out = [];
      for (const l of LOCALES) {
        const s = nameObj && nameObj[l];
        if (typeof s === "string") out.push(s.replace(/[（(][^）)]*[）)]/g, "").trim());
      }
      return out.filter(Boolean);
    }

    function indexFor(locale) {
      if (indexes[locale]) return indexes[locale];
      const N = faq.length;
      const dfTerm = new Map(), dfUnit = new Map();
      const entries = faq.map(e => {
        const raw = [].concat((e.keywords && e.keywords[locale]) || [], (e.keywords && e.keywords.any) || []);
        const seen = new Set(), terms = [];
        for (const k of raw) {
          const t = makeTerm(k);
          if (!t.compact || seen.has(t.compact)) continue;
          if (t.compound ? t.len < 4 : (t.cjk ? t.len < 2 : t.len < 3)) continue;
          seen.add(t.compact); terms.push(t);
        }
        const excl = [].concat((e.exclude && e.exclude[locale]) || [], (e.exclude && e.exclude.any) || [])
          .map(makeTerm).filter(t => t.len >= 1);
        const qUnits = new Set(units(prepare((e.q && e.q[locale]) || "").sp, locale));
        for (const t of terms) dfTerm.set(t.compact, (dfTerm.get(t.compact) || 0) + 1);
        for (const u of qUnits) dfUnit.set(u, (dfUnit.get(u) || 0) + 1);
        return { e, terms, excl, qUnits, qCompact: prepare((e.q && e.q[locale]) || "").compact };
      });
      const idfTerm = c => Math.log(1 + N / (dfTerm.get(c) || 1));
      const idfUnit = u => Math.log(1 + N / (dfUnit.get(u) || 0.5));
      return (indexes[locale] = { entries, idfTerm, idfUnit });
    }

    function scoreAll(question, locale) {
      const idx = indexFor(locale);
      const q = prepare(question);
      const qUnits = new Set(units(q.sp, locale));
      const scored = [];
      for (const en of idx.entries) {
        if (en.excl.some(t => hasTerm(q, t))) continue;
        let kw = 0, hits = 0;
        for (const t of en.terms) {
          if (hasTerm(q, t)) { hits++; kw += idx.idfTerm(t.compact) * Math.min(3, 0.5 + t.len / 4) * (t.compound ? 1.5 : 1); }
        }
        let inter = 0, sa = 0, sb = 0;
        for (const u of qUnits) { const w = idx.idfUnit(u); sa += w; if (en.qUnits.has(u)) inter += w; }
        for (const u of en.qUnits) sb += idx.idfUnit(u);
        const sim = sa + sb ? (2 * inter) / (sa + sb) : 0;
        const exact = q.compact && q.compact === en.qCompact ? 20 : 0;
        scored.push({ id: en.e.id, critical: !!en.e.critical, kw, hits, sim, score: kw + T.simWeight * sim + exact });
      }
      scored.sort((a, b) => b.score - a.score);
      return scored;
    }

    function emergencyText(locale, ui) {
      const n = (hotel.emergency && hotel.emergency.numbers) || {};
      const lines = [ui.emergency];
      if (n.medical || n.fire || n.police)
        lines.push(String(ui.emergencyNumbers || "").replace("{medical}", n.medical || "-").replace("{fire}", n.fire || "-").replace("{police}", n.police || "-"));
      const phone = hotel.contact && hotel.contact.phone;
      if (phone && ui.emergencyFront) lines.push(String(ui.emergencyFront).replace("{phone}", phone));
      return lines.join("\n");
    }

    function renderAnswer(e, locale) {
      const tpl = e.a && (e.a[locale] || "");
      if (!tpl) return null;
      try { return render(tpl, hotel, locale); } catch (err) { return null; }
    }

    function answerFaq(e, locale, ui, meta, sim) {
      const text = renderAnswer(e, locale);
      if (text === null) return { type: "fallback", reason: "template_error", text: ui.fallback, meta };
      let out = text, shown = null;
      // When the wording is not close to the registered question, say which question is being answered,
      // so a guest can notice a mismatch instead of trusting it silently.
      if (typeof sim === "number" && sim < T.confident && ui.answeringPrefix && e.q && e.q[locale]) {
        shown = e.q[locale]; out = String(ui.answeringPrefix).replace("{q}", shown) + "\n" + text;
      }
      return { type: "answer", faqId: e.id, critical: !!e.critical, text: out, answerText: text, matchedQuestion: shown, meta };
    }

    function respond(question, locale, ui) {
      if (LOCALES.indexOf(locale) < 0) locale = "ja";
      const raw = String(question == null ? "" : question).trim().slice(0, MAX_QUESTION);
      if (!raw) return { type: "empty", text: "" };
      const nfkc = raw.normalize("NFKC").toLowerCase();
      const q = prepare(raw);

      for (const l of LOCALES) {
        if (l === "pt-BR") { if (matchAny(EMERGENCY[l], q.sp)) return { type: "emergency", text: emergencyText(locale, ui) }; }
        else if (matchAny(EMERGENCY[l], nfkc)) return { type: "emergency", text: emergencyText(locale, ui) };
      }
      if (PII_PATTERNS.some(re => re.test(nfkc)) ||
          SENSITIVE.some(w => q.compact.includes(prepare(w).compact)) ||
          INJECTION.some(w => q.compact.includes(prepare(w).compact)))
        return { type: "unsafe", text: ui.unsafe };

      const actionSrc = locale === "pt-BR" ? q.sp : nfkc;
      if (matchAny(ACTION[locale] || [], actionSrc) || LOCALES.some(l => l !== locale && matchAny(ACTION[l], l === "pt-BR" ? q.sp : nfkc)))
        return { type: "handoff", text: ui.handoff };

      const shortQ = q.compact;
      if (shortQ.length <= 24) {
        if ((GREETING[locale] || []).some(w => prepare(w).compact === shortQ)) return { type: "greeting", text: ui.hello };
        if ((THANKS[locale] || []).some(w => prepare(w).compact === shortQ)) return { type: "thanks", text: ui.thanks };
      }

      for (const o of others) {
        if (o.names.some(t => hasTerm(q, t))) {
          const nm = (hotel.name && (hotel.name[locale] || hotel.name.ja)) || hotel.hotel_id;
          return { type: "other_hotel", text: String(ui.otherHotel || "").replace("{hotel}", nm) };
        }
      }

      const ranked = scoreAll(raw, locale);
      const meta = { top: ranked.slice(0, 3).map(r => ({ id: r.id, score: +r.score.toFixed(2), kw: +r.kw.toFixed(2), sim: +r.sim.toFixed(2) })) };
      if (!ranked.length) return { type: "fallback", text: ui.fallback, meta };
      const best = ranked[0], second = ranked[1];
      const crit = best.critical;
      const ratio = crit ? T.ratioCritical : T.ratio, margin = crit ? T.marginCritical : T.margin;
      // critical FAQs are never answered from similarity alone: a keyword must match (or the wording must be near-identical)
      const evidence = crit ? (best.hits > 0 || best.sim >= T.criticalSim) : (best.hits > 0 || best.sim >= 0.5);
      const clear = !second || best.score >= second.score * ratio || best.score - second.score >= margin;
      if (evidence && best.score >= T.answer && clear) return answerFaq(byId.get(best.id), locale, ui, meta, best.sim);

      if (best.score >= T.suggest && evidence) {
        const floor = Math.max(T.suggest, best.score * 0.5);
        const picks = ranked.filter(r => r.score >= floor).slice(0, 3);
        return {
          type: "suggest", text: ui.suggestIntro, meta,
          suggestions: picks.map(r => ({ id: r.id, q: byId.get(r.id).q[locale] })),
        };
      }
      return { type: "fallback", text: ui.fallback, meta };
    }

    function answerById(id, locale, ui) {
      const e = byId.get(id);
      if (!e) return { type: "fallback", text: ui.fallback };
      return answerFaq(e, locale, ui, null, 1);
    }

    return { respond, answerById, scoreAll, T, faqCount: faq.length };
  }

  return { LOCALES, T, createEngine, formatTime, render, templateTokens, TemplateError, formatMoney, formatNumber, baseNormalize, getPath, collectTemplateTokens: templateTokens };
});
