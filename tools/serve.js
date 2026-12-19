#!/usr/bin/env node
"use strict";
// Local preview server (no dependencies, no internet). Usage: node tools/serve.js [port]
// index.html cannot be opened by double-click (browsers block reading the JSON files from file://).
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const port = Number(process.argv[2]) || 8080;
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".png": "image/png" };
http.createServer((req, res) => {
  let rel; try { rel = decodeURIComponent(new URL(req.url, "http://localhost").pathname); } catch (e) { res.writeHead(400).end(); return; }
  const file = path.normalize(path.join(root, rel === "/" ? "index.html" : rel));
  if (!file.startsWith(root + path.sep) && file !== root) { res.writeHead(403).end("forbidden"); return; }
  if (/\/(tests|tools|templates|docs)\//.test(file.replace(root, "")) ) { res.writeHead(404).end("not found"); return; }
  fs.readFile(file, (err, buf) => err ? res.writeHead(404).end("not found") : res.writeHead(200, { "content-type": MIME[path.extname(file)] || "application/octet-stream" }).end(buf));
}).listen(port, "127.0.0.1", () => console.log(`プレビュー: http://localhost:${port}/   （営業デモ: http://localhost:${port}/?demo=1 ／ 停止: Ctrl+C）`));
