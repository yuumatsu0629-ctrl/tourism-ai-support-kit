/* QR page for hotel staff. The QR is drawn on a canvas (no innerHTML). Nothing is uploaded anywhere. */
(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const V = window.AOValidator;

  function currentBase() { const u = new URL(location.href); u.search = ""; u.hash = ""; return u.href.replace(/qr\.html$/, ""); }

  function draw(text) {
    const canvas = $("qrCanvas"), ctx = canvas.getContext("2d");
    const qr = window.qrcode(0, "M"); qr.addData(text); qr.make();
    const n = qr.getModuleCount(), quiet = 4, size = canvas.width, cell = Math.floor(size / (n + quiet * 2));
    const off = Math.floor((size - cell * n) / 2);
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, size, size); ctx.fillStyle = "#000";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) ctx.fillRect(off + c * cell, off + r * cell, cell, cell);
  }

  function update() {
    const base = $("qrBase").value.trim(), id = $("qrHotel").value, lang = $("qrLang").value;
    const warn = $("qrWarn"); warn.hidden = true; warn.textContent = "";
    let url;
    try {
      const u = new URL(base || currentBase());
      if (u.protocol !== "https:" && !(u.protocol === "http:" && /^(localhost|127\.0\.0\.1)$/.test(u.hostname))) throw new Error("scheme");
      u.search = ""; u.hash = "";
      if (!/\/$/.test(u.pathname)) u.pathname += "/";
      u.searchParams.set("hotel", id); if (lang) u.searchParams.set("lang", lang);
      url = u.href;
    } catch (e) { warn.textContent = "URLは https:// から始まる形で入力してください。"; warn.hidden = false; return; }
    if (/^http:\/\/(localhost|127\.0\.0\.1)/.test(url)) { warn.textContent = "これはこのパソコン内だけで使えるURLです。印刷用には、公開しているページのURLを入力してください。"; warn.hidden = false; }
    $("qrUrl").textContent = url;
    try { draw(url); $("qrDownload").href = $("qrCanvas").toDataURL("image/png"); $("qrDownload").download = "qr-" + id + (lang ? "-" + lang : "") + ".png"; }
    catch (e) { warn.textContent = "QRコードを作れませんでした（URLが長すぎる可能性があります）。"; warn.hidden = false; }
  }

  async function init() {
    $("qrBase").value = /^https:/.test(location.href) ? currentBase() : "";
    try {
      const m = await (await fetch("data/hotels/manifest.json", { cache: "no-store" })).json();
      const errs = V.validateManifest(m);
      if (errs.length) throw new Error("manifest");
      for (const id of m.hotels) {
        let label = id;
        try { const h = await (await fetch("data/hotels/" + id + "/hotel.json", { cache: "no-store" })).json(); label = (h.name && (h.name.ja || h.name.ko || h.name["pt-BR"])) || id; } catch (e) { /* keep id */ }
        const o = document.createElement("option"); o.value = id; o.textContent = label + "（" + id + "）"; $("qrHotel").appendChild(o);
      }
    } catch (e) { const w = $("qrWarn"); w.textContent = "ホテル一覧を読み込めませんでした。"; w.hidden = false; return; }
    for (const id of ["qrBase", "qrHotel", "qrLang"]) $(id).addEventListener("input", update);
    update();
  }
  document.addEventListener("DOMContentLoaded", init);
})();
