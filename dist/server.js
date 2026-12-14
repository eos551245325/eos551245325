/* ============================================================
   Eos · 个人全能站  —  server.js
   Node.js 20 单进程后端：静态资源托管 + JSON API
   ------------------------------------------------------------
   特性：
   - 静态文件：ETag/304、gzip 压缩、按类型分级缓存
   - API：访客统计、在线心跳、留言板、短链、运行状态
   - 安全：请求体大小限制、按 IP 限流、输入清洗、统一错误结构
   - 状态：内存为主，落盘到 ${TMPDIR}/eos-site-data（非持久，重启即清空）
   ============================================================ */

"use strict";

var http = require("node:http");
var fs = require("node:fs");
var fsp = require("node:fs/promises");
var path = require("node:path");
var zlib = require("node:zlib");
var crypto = require("node:crypto");

var PORT = Number(process.env.PORT || 8000);
var HOST = "0.0.0.0";
var ROOT = __dirname;
var PUBLIC_DIR = path.join(ROOT, "public");
var DATA_DIR = path.join(process.env.TMPDIR || "/tmp", "eos-site-data");
var STATE_FILE = path.join(DATA_DIR, "state.json");

var BOOTED_AT = Date.now();
var MAX_GUESTBOOK = 200;
var MAX_SESSIONS = 5000;
var MAX_SHORTLINKS = 500;
var ONLINE_WINDOW_MS = 45 * 1000;
var RATE_WINDOW_MS = 60 * 1000;
var MAX_BODY_BYTES = 16 * 1024;

var MOODS = { idea: "有想法", code: "在开发", read: "在读", rest: "休息中" };

/* ---------------- 运行状态 ---------------- */

var state = {
  visits: 0,
  sessions: [],
  guestbook: [],
  shortlinks: {},
  daily: {},
  counters: { requests: 0, api: 0, shortlinkHits: 0, rateLimited: 0 }
};

var online = new Map();
var buckets = new Map();
var startedAt = BOOTED_AT;

function loadState() {
  try {
    var raw = fs.readFileSync(STATE_FILE, "utf8");
    var parsed = JSON.parse(raw);
    state.visits = Number(parsed.visits) || 0;
    state.sessions = Array.isArray(parsed.sessions) ? parsed.sessions.slice(-MAX_SESSIONS) : [];
    state.guestbook = Array.isArray(parsed.guestbook) ? parsed.guestbook.slice(0, MAX_GUESTBOOK) : [];
    state.shortlinks = parsed.shortlinks && typeof parsed.shortlinks === "object" ? parsed.shortlinks : {};
    state.daily = parsed.daily && typeof parsed.daily === "object" ? parsed.daily : {};
    if (parsed.counters) {
      ["requests", "api", "shortlinkHits", "rateLimited"].forEach(function (key) {
        if (Number.isFinite(parsed.counters[key])) state.counters[key] = parsed.counters[key];
      });
    }
  } catch (e) {
    // 冷启动：临时目录里没有快照属于正常情况
  }
}

var saveTimer = null;
var saving = false;
var dirty = false;

function scheduleSave() {
  dirty = true;
  if (saveTimer) return;
  saveTimer = setTimeout(function () {
    saveTimer = null;
    flushState();
  }, 700);
  if (saveTimer.unref) saveTimer.unref();
}

async function flushState() {
  if (saving || !dirty) return;
  saving = true;
  dirty = false;
  try {
    await fsp.mkdir(DATA_DIR, { recursive: true });
    var tmp = STATE_FILE + ".tmp";
    await fsp.writeFile(tmp, JSON.stringify(state), "utf8");
    await fsp.rename(tmp, STATE_FILE);
  } catch (e) {
    console.error("[state] 快照写入失败：" + e.message);
  } finally {
    saving = false;
    if (dirty) scheduleSave();
  }
}

/* ---------------- 工具函数 ---------------- */

function httpError(status, code, message) {
  var err = new Error(message);
  err.status = status;
  err.code = code;
  return err;
}

function clientIp(req) {
  var forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.length) {
    return forwarded.split(",")[0].trim().slice(0, 64);
  }
  return (req.socket && req.socket.remoteAddress) || "unknown";
}

function rateLimited(key, limit) {
  var now = Date.now();
  var bucket = buckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    bucket = { count: 0, resetAt: now + RATE_WINDOW_MS };
    buckets.set(key, bucket);
  }
  bucket.count++;
  if (bucket.count > limit) {
    state.counters.rateLimited++;
    return true;
  }
  return false;
}

function pruneBuckets() {
  var now = Date.now();
  buckets.forEach(function (bucket, key) {
    if (now > bucket.resetAt) buckets.delete(key);
  });
}

function validSession(value) {
  return typeof value === "string" && /^[A-Za-z0-9_-]{8,64}$/.test(value);
}

function cleanText(value, max) {
  if (typeof value !== "string") return "";
  var text = value.replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim();
  if (text.length > max) text = text.slice(0, max);
  return text;
}

function onlineCount() {
  var now = Date.now();
  var count = 0;
  online.forEach(function (seen, id) {
    if (now - seen <= ONLINE_WINDOW_MS) count++;
    else online.delete(id);
  });
  return count;
}

function trackSession(session) {
  if (!validSession(session)) return false;
  if (state.sessions.indexOf(session) !== -1) return false;
  state.sessions.push(session);
  if (state.sessions.length > MAX_SESSIONS) state.sessions = state.sessions.slice(-MAX_SESSIONS);
  state.visits++;
  bumpDaily();
  return true;
}

/* 按天累计访客（固定 UTC+8，与站点时区一致） */
function dayKey(offsetDays) {
  var ts = Date.now() + 8 * 3600 * 1000 - (offsetDays || 0) * 86400000;
  return new Date(ts).toISOString().slice(0, 10);
}

function bumpDaily() {
  var key = dayKey(0);
  state.daily[key] = (state.daily[key] || 0) + 1;
  var keys = Object.keys(state.daily).sort();
  while (keys.length > 120) {
    delete state.daily[keys.shift()];
  }
}

/* ---------------- 响应封装 ---------------- */

var BASE_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-DNS-Prefetch-Control": "off",
  "Permissions-Policy": "geolocation=(), microphone=(), camera=()"
};

function sendJson(res, status, payload) {
  var body = Buffer.from(JSON.stringify(payload), "utf8");
  res.writeHead(status, Object.assign({
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": body.length,
    "Cache-Control": "no-store"
  }, BASE_HEADERS));
  res.end(body);
}

function ok(res, data, status) {
  sendJson(res, status || 200, { ok: true, data: data });
}

function fail(res, status, code, message) {
  sendJson(res, status, { ok: false, error: { code: code, message: message } });
}

function readJson(req, limit) {
  return new Promise(function (resolve, reject) {
    var size = 0;
    var chunks = [];
    var settled = false;
    req.on("data", function (chunk) {
      if (settled) return;
      size += chunk.length;
      if (size > (limit || MAX_BODY_BYTES)) {
        settled = true;
        reject(httpError(413, "body_too_large", "请求体过大"));
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", function () {
      if (settled) return;
      settled = true;
      if (!size) return resolve({});
      try {
        var parsed = JSON.parse(Buffer.concat(chunks).toString("utf8"));
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          throw new Error("not plain object");
        }
        resolve(parsed);
      } catch (e) {
        reject(httpError(400, "invalid_json", "请求格式不是合法 JSON"));
      }
    });
    req.on("error", function () {
      if (settled) return;
      settled = true;
      reject(httpError(400, "request_aborted", "请求中断"));
    });
  });
}

/* ---------------- 静态资源 ---------------- */

var MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".webmanifest": "application/manifest+json"
};

var COMPRESSIBLE = /^(text\/|application\/(javascript|json|manifest\+json))/;
var gzipCache = new Map();

async function resolveStatic(urlPath) {
  var relative = decodeURIComponent(urlPath);
  if (relative.endsWith("/")) relative += "index.html";
  var target = path.join(PUBLIC_DIR, path.normalize(relative));
  if (target !== PUBLIC_DIR && !target.startsWith(PUBLIC_DIR + path.sep)) {
    throw httpError(403, "forbidden", "路径不合法");
  }
  try {
    var stat = await fsp.stat(target);
    if (stat.isDirectory()) {
      target = path.join(target, "index.html");
      stat = await fsp.stat(target);
    }
    if (!stat.isFile()) throw httpError(404, "not_found", "资源不存在");
    return { file: target, stat: stat };
  } catch (e) {
    if (e.code === "ENOENT" || e.code === "ENOTDIR") throw httpError(404, "not_found", "资源不存在");
    throw e;
  }
}

async function serveStatic(req, res, urlPath) {
  var resolved = await resolveStatic(urlPath);
  var ext = path.extname(resolved.file).toLowerCase();
  var type = MIME[ext] || "application/octet-stream";
  var etag = 'W/"' + resolved.stat.size.toString(16) + "-" + Math.floor(resolved.stat.mtimeMs).toString(16) + '"';

  var headers = Object.assign({
    "Content-Type": type,
    "ETag": etag,
    "Last-Modified": new Date(resolved.stat.mtimeMs).toUTCString(),
    "Cache-Control": ext === ".html" || resolved.file.endsWith("sw.js")
      ? "no-store"
      : "public, max-age=3600, must-revalidate"
  }, BASE_HEADERS);

  if (req.headers["if-none-match"] === etag) {
    res.writeHead(304, headers);
    res.end();
    return;
  }

  var method = req.method;
  if (method !== "GET" && method !== "HEAD") {
    res.writeHead(405, Object.assign({ "Allow": "GET, HEAD" }, BASE_HEADERS));
    res.end();
    return;
  }

  var acceptsGzip = /\bgzip\b/.test(String(req.headers["accept-encoding"] || ""));
  var compressible = COMPRESSIBLE.test(type) && resolved.stat.size > 1024;

  if (acceptsGzip && compressible) {
    var cached = gzipCache.get(etag);
    if (!cached) {
      var raw = await fsp.readFile(resolved.file);
      cached = zlib.gzipSync(raw, { level: 6 });
      gzipCache.set(etag, cached);
      if (gzipCache.size > 24) gzipCache.delete(gzipCache.keys().next().value);
    }
    headers["Content-Encoding"] = "gzip";
    headers["Vary"] = "Accept-Encoding";
    headers["Content-Length"] = cached.length;
    res.writeHead(200, headers);
    res.end(method === "HEAD" ? undefined : cached);
    return;
  }

  headers["Content-Length"] = resolved.stat.size;
  res.writeHead(200, headers);
  if (method === "HEAD") {
    res.end();
    return;
  }
  var stream = fs.createReadStream(resolved.file);
  stream.on("error", function () {
    res.destroy();
  });
  stream.pipe(res);
}

/* ---------------- API 处理 ---------------- */

function statusPayload() {
  return {
    now: Date.now(),
    startedAt: BOOTED_AT,
    uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
    node: process.version,
    pid: process.pid,
    visits: state.visits,
    visitors: state.sessions.length,
    online: onlineCount(),
    guestbook: state.guestbook.length,
    today: state.daily[dayKey(0)] || 0,
    shortlinks: Object.keys(state.shortlinks).length,
    requests: state.counters.requests,
    apiCalls: state.counters.api,
    rateLimited: state.counters.rateLimited,
    memoryMB: Math.round(process.memoryUsage().rss / 1048576),
    port: PORT
  };
}

async function handleApi(req, res, urlPath) {
  state.counters.api++;
  var method = req.method;

  if (urlPath === "/api/health") {
    return ok(res, { status: "ok", uptimeSeconds: statusPayload().uptimeSeconds });
  }

  if (urlPath === "/api/status") {
    if (method !== "GET") return fail(res, 405, "method_not_allowed", "该接口只支持 GET");
    return ok(res, statusPayload());
  }

  if (urlPath === "/api/heatmap") {
    if (method !== "GET") return fail(res, 405, "method_not_allowed", "该接口只支持 GET");
    var days = [];
    for (var d = 29; d >= 0; d--) {
      var key = dayKey(d);
      days.push({ d: key, n: state.daily[key] || 0 });
    }
    var total = 0;
    days.forEach(function (item) { total += item.n; });
    return ok(res, { days: days, total: total, today: state.daily[dayKey(0)] || 0 });
  }

  if (urlPath === "/api/visit") {
    if (method !== "POST") return fail(res, 405, "method_not_allowed", "该接口只支持 POST");
    var body = await readJson(req);
    if (rateLimited("visit:" + clientIp(req), 30)) {
      return fail(res, 429, "rate_limited", "访问过于频繁，请稍后再试");
    }
    var fresh = trackSession(body.session);
    if (body.session) online.set(String(body.session), Date.now());
    if (fresh) scheduleSave();
    return ok(res, {
      fresh: fresh,
      visits: state.visits,
      visitors: state.sessions.length,
      online: onlineCount()
    });
  }

  if (urlPath === "/api/heartbeat") {
    if (method !== "POST") return fail(res, 405, "method_not_allowed", "该接口只支持 POST");
    var hb = await readJson(req);
    if (!validSession(hb.session)) return fail(res, 400, "invalid_session", "会话标识不合法");
    online.set(hb.session, Date.now());
    return ok(res, { online: onlineCount(), serverTime: Date.now() });
  }

  if (urlPath === "/api/guestbook") {
    if (method === "GET") {
      var limit = 20;
      return ok(res, {
        entries: state.guestbook.slice(0, limit),
        total: state.guestbook.length
      });
    }
    if (method !== "POST") return fail(res, 405, "method_not_allowed", "该接口支持 GET / POST");

    var payload = await readJson(req);
    if (rateLimited("gb:" + clientIp(req), 6)) {
      return fail(res, 429, "rate_limited", "留言太频繁了，请一分钟后再试");
    }
    var message = cleanText(payload.message, 240);
    if (message.length < 2) return fail(res, 400, "message_too_short", "留言至少 2 个字");
    var name = cleanText(payload.name, 16) || "匿名旅人";
    var mood = MOODS[payload.mood] ? payload.mood : "idea";

    var entry = {
      id: crypto.randomBytes(6).toString("hex"),
      name: name,
      mood: mood,
      message: message,
      at: Date.now()
    };
    state.guestbook.unshift(entry);
    if (state.guestbook.length > MAX_GUESTBOOK) state.guestbook.length = MAX_GUESTBOOK;
    if (validSession(payload.session)) online.set(payload.session, Date.now());
    scheduleSave();
    return ok(res, { entry: entry, total: state.guestbook.length }, 201);
  }

  if (urlPath === "/api/shorten") {
    if (method !== "POST") return fail(res, 405, "method_not_allowed", "该接口只支持 POST");
    var sc = await readJson(req);
    if (rateLimited("sc:" + clientIp(req), 10)) {
      return fail(res, 429, "rate_limited", "生成太频繁了，请一分钟后再试");
    }
    var raw = cleanText(sc.url, 2048);
    if (!raw) return fail(res, 400, "url_required", "请填写要缩短的链接");
    var parsedUrl;
    try {
      parsedUrl = new URL(raw);
    } catch (e) {
      return fail(res, 400, "url_invalid", "不是合法的网址");
    }
    if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
      return fail(res, 400, "url_scheme", "只支持 http / https 链接");
    }

    var code = "";
    for (var attempt = 0; attempt < 8; attempt++) {
      code = crypto.randomBytes(4).toString("base64url").slice(0, 6).toLowerCase();
      if (!state.shortlinks[code]) break;
      code = "";
    }
    if (!code) return fail(res, 503, "code_exhausted", "短链空间暂时用尽，请稍后再试");

    var codes = Object.keys(state.shortlinks);
    if (codes.length >= MAX_SHORTLINKS) {
      codes.sort(function (a, b) { return state.shortlinks[a].at - state.shortlinks[b].at; });
      while (codes.length >= MAX_SHORTLINKS) {
        var oldest = codes.shift();
        delete state.shortlinks[oldest];
      }
    }

    state.shortlinks[code] = { url: parsedUrl.href, at: Date.now(), hits: 0 };
    scheduleSave();
    var proto = (req.headers["x-forwarded-proto"] || "https").split(",")[0].trim();
    var host = req.headers["x-forwarded-host"] || req.headers.host || "localhost";
    return ok(res, {
      code: code,
      target: parsedUrl.href,
      short: proto + "://" + host + "/s/" + code
    }, 201);
  }

  return fail(res, 404, "not_found", "接口不存在");
}

/* ---------------- 短链跳转 ---------------- */

function handleShortlink(req, res, code) {
  var record = state.shortlinks[code];
  if (!record) {
    res.writeHead(404, Object.assign({ "Content-Type": "text/plain; charset=utf-8" }, BASE_HEADERS));
    res.end("短链不存在或已过期");
    return;
  }
  record.hits++;
  state.counters.shortlinkHits++;
  scheduleSave();
  res.writeHead(302, Object.assign({
    "Location": record.url,
    "Cache-Control": "no-store"
  }, BASE_HEADERS));
  res.end();
}

/* ---------------- 请求入口 ---------------- */

var server = http.createServer(async function (req, res) {
  var started = Date.now();
  state.counters.requests++;

  var urlPath = "/";
  try {
    var parsed = new URL(req.url, "http://localhost");
    urlPath = parsed.pathname;
  } catch (e) {
    fail(res, 400, "bad_request", "请求地址无法解析");
    return;
  }

  try {
    if (urlPath.indexOf("/api/") === 0) {
      await handleApi(req, res, urlPath);
    } else if (urlPath.indexOf("/s/") === 0) {
      handleShortlink(req, res, urlPath.slice(3).toLowerCase());
    } else if (req.method === "GET" || req.method === "HEAD") {
      await serveStatic(req, res, urlPath);
    } else {
      res.writeHead(405, Object.assign({ "Allow": "GET, HEAD" }, BASE_HEADERS));
      res.end();
    }
  } catch (err) {
    if (!res.headersSent) {
      var status = err.status || 500;
      fail(res, status, err.code || "internal_error", err.status ? err.message : "服务器开小差了");
    } else {
      res.destroy();
    }
    if (!err.status) console.error("[error] " + req.method + " " + urlPath + " -> " + (err.stack || err.message));
  } finally {
    var ms = Date.now() - started;
    if (urlPath.indexOf("/api/") === 0 || ms > 400) {
      console.log(JSON.stringify({
        t: new Date().toISOString(),
        method: req.method,
        path: urlPath,
        status: res.statusCode,
        ms: ms,
        ip: clientIp(req).slice(0, 32)
      }));
    }
  }
});

server.headersTimeout = 20000;
server.requestTimeout = 30000;
server.keepAliveTimeout = 5000;

/* ---------------- 启动 / 退出 ---------------- */

loadState();
setInterval(pruneBuckets, 60 * 1000).unref();

server.listen(PORT, HOST, function () {
  console.log("[eos] listening on http://" + HOST + ":" + PORT + " (node " + process.version + ")");
});

function shutdown(signal) {
  console.log("[eos] 收到 " + signal + "，正在关闭…");
  server.close(function () {
    flushState().finally(function () {
      process.exit(0);
    });
  });
  setTimeout(function () { process.exit(0); }, 5000).unref();
}

process.on("SIGTERM", function () { shutdown("SIGTERM"); });
process.on("SIGINT", function () { shutdown("SIGINT"); });
process.on("uncaughtException", function (err) {
  console.error("[eos] 未捕获异常：" + (err.stack || err.message));
  process.exit(1);
});
process.on("unhandledRejection", function (err) {
  console.error("[eos] 未处理的 Promise 拒绝：" + (err && err.stack ? err.stack : err));
});
