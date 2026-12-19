"use strict";
// Real-browser test (Chromium via Playwright). Optional dev dependency: `npm i -D playwright`.
// Usage: node tests/browser-test.js [--shots <dir>] [--json <file>]
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const http = require("node:http");
let pw; try { pw = require("playwright"); } catch (e) { console.error("playwright is not installed; browser tests were NOT run"); process.exit(2); }
const { chromium, devices } = pw;
const ROOT = path.resolve(__dirname, "..");
const args = process.argv.slice(2);
const shotsDir = args.includes("--shots") ? args[args.indexOf("--shots") + 1] : null;
const jsonOut = args.includes("--json") ? args[args.indexOf("--json") + 1] : null;
if (shotsDir) fs.mkdirSync(shotsDir, { recursive: true });

const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8" };
function serve(root) {
  return new Promise(resolve => {
    const srv = http.createServer((req, res) => {
      const u = decodeURIComponent(new URL(req.url, "http://x").pathname);
      const file = path.normalize(path.join(root, u === "/" ? "index.html" : u));
      if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
      fs.readFile(file, (err, buf) => {
        if (err) { res.writeHead(404).end("not found"); return; }
        res.writeHead(200, { "content-type": MIME[path.extname(file)] || "application/octet-stream" }).end(buf);
      });
    }).listen(0, "127.0.0.1", () => resolve({ srv, url: "http://127.0.0.1:" + srv.address().port + "/" }));
  });
}

function copyKit(dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const d of ["css", "js", "data"]) fs.cpSync(path.join(ROOT, d), path.join(dest, d), { recursive: true });
  for (const f of ["index.html", "qr.html"]) fs.copyFileSync(path.join(ROOT, f), path.join(dest, f));
  return dest;
}

const results = [];
function check(name, ok, detail) { results.push({ name, ok: !!ok, detail: detail || "" }); console.log((ok ? "PASS " : "FAIL ") + name + (ok || !detail ? "" : "  -> " + detail)); }

async function newPage(browser, url, device, collect) {
  const ctx = await browser.newContext(device ? { ...devices[device] } : { viewport: { width: 1100, height: 900 } });
  const page = await ctx.newPage();
  const problems = collect || [];
  page.on("console", m => { if (["error", "warning"].includes(m.type())) problems.push(m.type() + ": " + m.text()); });
  page.on("pageerror", e => problems.push("pageerror: " + e.message));
  page.on("dialog", d => { problems.push("dialog: " + d.message()); d.dismiss(); });
  await page.goto(url, { waitUntil: "networkidle" });
  return { ctx, page, problems };
}
const bubbles = page => page.$$eval(".message .bubble", els => els.map(e => e.textContent));

async function main() {
  const base = await serve(ROOT);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ao-kit-"));
  const hostile = copyKit(path.join(tmp, "hostile"));
  const hostileSrv = await serve(hostile);
  const browser = await chromium.launch();

  // ---------- A. desktop + mobile smoke
  for (const dev of [null, "iPhone 13", "Pixel 5"]) {
    const label = dev || "Desktop Chrome";
    const { ctx, page, problems } = await newPage(browser, base.url + "?lang=ja", dev);
    check(`[${label}] page loads without console errors / CSP violations`, problems.length === 0, problems.join(" | "));
    const opts = await page.$$eval("#hotelSelect option", o => o.map(x => x.value));
    check(`[${label}] 3 hotels listed`, opts.length === 3, opts.join(","));
    check(`[${label}] greeting shown`, (await bubbles(page))[0].includes("こんにちは"));
    await page.fill("#userInput", "チェックインは何時からですか？"); await page.press("#userInput", "Enter");
    let b = await bubbles(page);
    check(`[${label}] Enter key sends; check-in answer shows 15時 (demo-hotel)`, b.some(t => t.includes("15時")), b.join(" / "));
    await page.selectOption("#hotelSelect", "haneul-guesthouse");
    await page.fill("#userInput", "チェックインは何時からですか？"); await page.press("#userInput", "Enter");
    b = await bubbles(page);
    check(`[${label}] switching hotel resets chat and answers 16時 (haneul)`, b.length === 3 && b[2].includes("16時") && !b.join("").includes("15時"), b.join(" / "));
    check(`[${label}] URL reflects hotel & language`, page.url().includes("hotel=haneul-guesthouse") && page.url().includes("lang=ja"), page.url());
    await page.selectOption("#languageSelect", "ko");
    await page.waitForFunction(() => document.documentElement.lang === "ko");
    check(`[${label}] language switch to Korean updates UI`, (await page.textContent("#sendText")) === "보내기");
    await page.selectOption("#languageSelect", "pt-BR");
    await page.waitForFunction(() => document.documentElement.lang === "pt-BR");
    await page.click('[data-prompt="breakfast"]');
    b = await bubbles(page);
    check(`[${label}] quick prompt answers in pt-BR with won price (haneul)`, /12\.000 wones/.test(b[b.length - 1]), b[b.length - 1]);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    check(`[${label}] no horizontal scroll`, overflow <= 0, "overflow " + overflow + "px");
    const fs16 = await page.$eval("#userInput", e => parseFloat(getComputedStyle(e).fontSize));
    check(`[${label}] input font-size >= 16px (no iOS zoom)`, fs16 >= 16, fs16 + "px");
    const outside = await page.$$eval("select, #userInput, #sendButton, .quick-prompts button", els => els.filter(e => { const r = e.getBoundingClientRect(); return r.right > window.innerWidth + 1 || r.left < -1; }).map(e => e.id || e.className));
    check(`[${label}] selects, input and buttons stay inside the screen`, outside.length === 0, outside.join(","));
    const small = await page.$$eval(".quick-prompts button, #sendButton, #contactLink", els => els.map(e => Math.round(e.getBoundingClientRect().height)).filter(h => h < 40));
    check(`[${label}] tap targets >= 40px high`, small.length === 0, small.join(","));
    if (shotsDir && dev) await page.screenshot({ path: path.join(shotsDir, `chat-${dev.replace(/\s/g, "")}.png`) });
    await ctx.close();
  }

  // ---------- B. staff contact flow (demo hotel: fictional contacts, nothing may open)
  {
    const { ctx, page, problems } = await newPage(browser, base.url + "?lang=ja&hotel=demo-hotel", "iPhone 13");
    let popups = 0; ctx.on("page", () => popups++);
    await page.fill("#userInput", "プールはありますか？"); await page.press("#userInput", "Enter");
    const btn = await page.$(".message.assistant .contact-btn");
    check("[Contact] unregistered question shows a 'contact staff' button", !!btn);
    const bubble = (await bubbles(page)).pop();
    check("[Contact] unregistered question gets the fallback text (no invented answer)", bubble.includes("登録情報から回答を確認できませんでした"), bubble);
    await btn.click();
    check("[Contact] panel opens as dialog", await page.isVisible("#contactPanel"));
    check("[Contact] message is pre-filled but NOT sent (editable text, 'not automatic' notice shown)", (await page.inputValue("#contactText")).includes("プールはありますか？") && (await page.textContent("#contactNotAuto")).includes("自動送信しません"));
    const taH = await page.$eval("#contactText", e => e.getBoundingClientRect().height), btnTop = await page.$eval("#contactChannels .channel", e => e.getBoundingClientRect().top), taBottom = await page.$eval("#contactText", e => e.getBoundingClientRect().bottom);
    check("[Contact] message box is tall enough to read (>= 80px) and does not overlap the buttons", taH >= 80 && taBottom <= btnTop, `height ${Math.round(taH)}px`);
    check("[Contact] privacy warning shown", (await page.textContent("#contactPrivacy")).includes("個人情報"));
    await page.fill("#contactText", "プールの有無。連絡は guest@example.com まで");
    check("[Contact] e-mail typed into the message triggers a warning", await page.isVisible("#contactPii"));
    await page.fill("#contactText", "プールはありますか？");
    const channels = await page.$$eval("#contactChannels .channel", e => e.map(x => x.tagName + ":" + x.textContent));
    check("[Contact] demo hotel offers WhatsApp/email/phone as BUTTONS (not links)", channels.length === 3 && channels.every(c => c.startsWith("BUTTON")), channels.join(","));
    await page.click("#contactChannels .channel");
    check("[Contact] demo hotel: shows the would-be link instead of opening an app", (await page.textContent("#contactDemo")).includes("wa.me") && popups === 0 && page.url().startsWith(base.url));
    if (shotsDir) await page.screenshot({ path: path.join(shotsDir, "contact-panel-iPhone13.png") });
    await page.keyboard.press("Escape");
    check("[Contact] Escape closes the panel", !(await page.isVisible("#contactPanel")));
    check("[Contact] no console problems", problems.length === 0, problems.join(" | "));
    await ctx.close();
  }

  // ---------- B2. real-hotel behaviour: links are real <a> with encoded text, opened only by the guest
  {
    fs.cpSync(path.join(hostile, "data/hotels/demo-hotel"), path.join(hostile, "data/hotels/real-hotel"), { recursive: true });
    const hj = path.join(hostile, "data/hotels/real-hotel/hotel.json"), fj = path.join(hostile, "data/hotels/real-hotel/faq.json");
    const h = JSON.parse(fs.readFileSync(hj, "utf8")); h.hotel_id = "real-hotel"; h.demo_only = false; h.contact = { phone: "+55 11 91234-5678", whatsapp: "5511912345678", email: "front@real.example", front_desk_hours: "24h" };
    fs.writeFileSync(hj, JSON.stringify(h));
    const f = JSON.parse(fs.readFileSync(fj, "utf8")); f.hotel_id = "real-hotel"; fs.writeFileSync(fj, JSON.stringify(f));
    const mp = path.join(hostile, "data/hotels/manifest.json"); const m = JSON.parse(fs.readFileSync(mp, "utf8")); m.hotels.push("real-hotel"); fs.writeFileSync(mp, JSON.stringify(m));
    const { ctx, page } = await newPage(browser, hostileSrv.url + "?lang=pt-BR&hotel=real-hotel", "Pixel 5");
    await page.fill("#userInput", "Tem piscina?"); await page.press("#userInput", "Enter");
    await page.click(".message.assistant .contact-btn");
    const links = await page.$$eval("#contactChannels a.channel", a => a.map(x => ({ href: x.getAttribute("href"), target: x.target, rel: x.rel })));
    const wa = links.find(l => l.href.startsWith("https://wa.me/")), mail = links.find(l => l.href.startsWith("mailto:")), tel = links.find(l => l.href.startsWith("tel:"));
    check("[Contact/real] WhatsApp, e-mail and tel links are real <a> links", !!wa && !!mail && !!tel, JSON.stringify(links));
    check("[Contact/real] WhatsApp link: fixed host, digits only, text URL-encoded, noopener", wa && /^https:\/\/wa\.me\/5511912345678\?text=/.test(wa.href) && wa.rel.includes("noopener") && decodeURIComponent(wa.href.split("text=")[1]).includes("Tem piscina?"), wa && wa.href);
    check("[Contact/real] tel link contains digits only", tel && tel.href === "tel:+5511912345678", tel && tel.href);
    await page.fill("#contactText", "Olá & <b>teste</b> \"aspas\" \n nova linha");
    const wa2 = await page.$eval('#contactChannels a[href^="https://wa.me/"]', a => a.getAttribute("href"));
    check("[Contact/real] link updates when the guest edits the message (special characters encoded)", /%26/.test(wa2) && /%3Cb%3E/.test(wa2) && !/[<> "]/.test(wa2), wa2);
    await ctx.close();
  }

  // ---------- C. hostile input and hostile data
  {
    const { ctx, page, problems } = await newPage(browser, base.url + "?lang=ja", null);
    const payloads = ['<img src=x onerror="window.__xss=1">', '<script>window.__xss=1</script>', '"><svg onload=window.__xss=1>', "javascript:window.__xss=1", "{{check_in}}", "${7*7} {{constructor}}"];
    for (const p of payloads) { await page.fill("#userInput", p); await page.press("#userInput", "Enter"); }
    const xss = await page.evaluate(() => window.__xss);
    const injected = await page.$$eval("#messages img, #messages script, #messages svg, #messages iframe", e => e.length);
    const texts = await bubbles(page);
    check("[Security] hostile chat input never executes or creates elements", xss === undefined && injected === 0, `xss=${xss} elements=${injected}`);
    check("[Security] hostile input is shown as plain text", texts.includes(payloads[0]) && texts.includes("{{check_in}}"));
    check("[Security] template syntax typed by a guest is not evaluated", !texts.some(t => t === "15:00" || t === "49"));
    await page.fill("#userInput", "x".repeat(2000));
    check("[Security] input length is capped at 500", (await page.inputValue("#userInput")).length === 500);
    check("[Security] no unexpected console problems / dialogs", problems.length === 0, problems.join(" | "));
    await ctx.close();
  }
  {
    // hostile data: HTML in a hotel name (allowed by schema, must be inert), broken JSON hotel, HTML in a FAQ answer
    const dir = path.join(hostile, "data/hotels");
    for (const id of ["xss-name", "broken-json", "xss-faq"]) fs.cpSync(path.join(dir, "demo-hotel"), path.join(dir, id), { recursive: true });
    const patch = (id, fn) => { for (const file of ["hotel.json", "faq.json"]) { const p = path.join(dir, id, file); const j = JSON.parse(fs.readFileSync(p, "utf8")); j.hotel_id = id; fs.writeFileSync(p, JSON.stringify(fn(file, j))); } };
    patch("xss-name", (f, j) => { if (f === "hotel.json") j.name = { ja: '<img src=x onerror="window.__xss=1">Evil', ko: "<b>x</b>", "pt-BR": "<script>window.__xss=1</script>" }; return j; });
    patch("xss-faq", (f, j) => { if (f === "faq.json") j.faq[0].a.ja = '<img src=x onerror="window.__xss=1">'; return j; });
    patch("broken-json", (f, j) => j); fs.writeFileSync(path.join(dir, "broken-json/faq.json"), '{"schema_version": 2, "hotel_id": "broken-json", "faq": [ {oops');
    const mp = path.join(dir, "manifest.json"); const m = JSON.parse(fs.readFileSync(mp, "utf8")); m.hotels.push("xss-name", "broken-json", "xss-faq"); fs.writeFileSync(mp, JSON.stringify(m));

    const { ctx, page } = await newPage(browser, hostileSrv.url + "?lang=ja", null);
    const opts = await page.$$eval("#hotelSelect option", o => o.map(x => x.value));
    check("[Isolation] broken-JSON and HTML-in-answer hotels are rejected; the others still load", opts.includes("demo-hotel") && opts.includes("xss-name") && !opts.includes("broken-json") && !opts.includes("xss-faq"), opts.join(","));
    await page.selectOption("#hotelSelect", "xss-name");
    const xss1 = await page.evaluate(() => window.__xss), el = await page.$$eval("#messages img, #hotelSelect img, #messages script", e => e.length);
    check("[Security] HTML inside a hotel name is rendered as text, not markup", xss1 === undefined && el === 0);
    await page.selectOption("#hotelSelect", "demo-hotel"); await page.fill("#userInput", "チェックインは何時ですか？"); await page.press("#userInput", "Enter");
    check("[Isolation] valid hotel keeps working next to broken ones", (await bubbles(page)).pop().includes("15時"));
    await ctx.close();
    for (const id of ["broken-json", "xss-faq", "does-not-exist", "..%2F..%2Fetc%2Fpasswd", "DEMO-HOTEL"]) {
      const { ctx: c2, page: p2 } = await newPage(browser, hostileSrv.url + "?lang=ja&hotel=" + id, null);
      const err = await p2.textContent("#loadError").catch(() => ""); const msgs = await bubbles(p2);
      const disabled = await p2.$eval("#userInput", e => e.disabled);
      check(`[Isolation] ?hotel=${id}: error shown, NO fallback to another hotel, chat disabled`, !!err.trim() && msgs.length === 0 && disabled, `err="${err.slice(0, 60)}" msgs=${msgs.length} disabled=${disabled}`);
      await c2.close();
    }
  }

  // ---------- D. demo mode, QR page, desktop screenshot
  {
    const { ctx, page } = await newPage(browser, base.url + "?demo=1&lang=ko", null);
    check("[Demo mode] ?demo=1 shows the sales guide with sample questions", await page.isVisible("#demoGuide") && (await page.$$("#demoSamples button")).length === 6);
    await page.click("#demoSamples button >> nth=1");
    check("[Demo mode] tapping a sample sends it", (await bubbles(page)).length === 3);
    const dn = await page.isVisible("#fictionalNotice");
    check("[Demo mode] fictional-hotel notice visible", dn);
    if (shotsDir) await page.screenshot({ path: path.join(shotsDir, "demo-mode-desktop.png") });
    await ctx.close();
  }
  {
    const { ctx, page, problems } = await newPage(browser, base.url + "qr.html", "iPhone 13");
    await page.fill("#qrBase", "https://example.github.io/kit/");
    const px = await page.$eval("#qrCanvas", c => { const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let dark = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 60) dark++; return dark; });
    check("[QR] QR code is drawn (canvas contains dark modules)", px > 2000, "dark pixels " + px);
    check("[QR] target URL carries hotel & lang", (await page.textContent("#qrUrl")).startsWith("https://example.github.io/kit/?hotel=") );
    check("[QR] PNG download link is a data: URL", (await page.getAttribute("#qrDownload", "href")).startsWith("data:image/png"));
    await page.fill("#qrBase", "javascript:alert(1)");
    check("[QR] non-https URL is refused", await page.isVisible("#qrWarn"));
    check("[QR] no console problems", problems.length === 0, problems.join(" | "));
    await ctx.close();
  }

  await browser.close(); base.srv.close(); hostileSrv.srv.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  const failed = results.filter(r => !r.ok);
  console.log(`\nBrowser tests: ${results.length - failed.length}/${results.length} passed`);
  if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify({ total: results.length, passed: results.length - failed.length, failed: failed.length, results }, null, 2));
  process.exit(failed.length ? 1 : 0);
}
main().catch(e => { console.error("browser test crashed:", e); process.exit(3); });
