/* Eos 工具库：153 个纯前端工具。所有输入与计算均留在本机。 */
(function () {
  "use strict";

  var grid = document.getElementById("toolGrid");
  if (!grid) return;

  var CATS = {
    text: { name: "文本处理", code: "TXT", color: "#efa8ff" },
    dev: { name: "开发编码", code: "DEV", color: "#6de4d4" },
    math: { name: "数学计算", code: "MTH", color: "#91b5ff" },
    time: { name: "日期时间", code: "TIM", color: "#ffc66d" },
    life: { name: "生活金融", code: "LIF", color: "#ff8fa3" },
    unit: { name: "单位换算", code: "UNT", color: "#badc75" },
    color: { name: "颜色设计", code: "CLR", color: "#ff9d78" },
    random: { name: "随机生成", code: "RND", color: "#c5a7ff" }
  };
  var ICON_PATHS = {
    text: '<path d="M7 7h18M7 12h13M7 17h18M7 22h10"/><path d="M4 5v20"/>',
    dev: '<path d="m11 8-7 8 7 8M21 8l7 8-7 8M18 5l-4 22"/>',
    math: '<rect x="6" y="4" width="20" height="24" rx="3"/><path d="M10 9h12M11 15h2M19 15h2M11 21h2M19 21h2"/>',
    time: '<circle cx="16" cy="17" r="10"/><path d="M16 11v6l4 2M12 3h8M16 3v4"/>',
    life: '<path d="M16 27S5 21 5 13a6 6 0 0 1 11-3 6 6 0 0 1 11 3c0 8-11 14-11 14Z"/><path d="M8 16h5l2-4 3 8 2-4h4"/>',
    unit: '<path d="M6 9h20M22 5l4 4-4 4M26 23H6M10 19l-4 4 4 4M16 6v6M16 20v6"/>',
    color: '<path d="M16 4a12 12 0 1 0 0 24h2a3 3 0 0 0 0-6h-1a2 2 0 0 1 0-4h4a7 7 0 0 0 7-7c0-4-5-7-12-7Z"/><circle cx="10" cy="11" r="1.2" fill="currentColor" stroke="none"/><circle cx="17" cy="8" r="1.2" fill="currentColor" stroke="none"/><circle cx="23" cy="12" r="1.2" fill="currentColor" stroke="none"/>',
    random: '<rect x="5" y="5" width="22" height="22" rx="5" transform="rotate(8 16 16)"/><circle cx="11" cy="11" r="1.4" fill="currentColor" stroke="none"/><circle cx="21" cy="21" r="1.4" fill="currentColor" stroke="none"/><circle cx="16" cy="16" r="1.4" fill="currentColor" stroke="none"/>'
  };
  function iconSvg(cat) { return '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICON_PATHS[cat] || ICON_PATHS.random) + '</svg>'; }
  var tools = [];
  var SAMPLE = "Hello World\n你好，Eos\nHello World";
  var TODAY = new Date().toISOString().slice(0, 10);

  function field(key, label, value, type, options, full) {
    return { key: key, label: label, value: value == null ? "" : value, type: type || "text", options: options || [], full: !!full };
  }
  function area(key, label, value) { return field(key, label, value == null ? SAMPLE : value, "textarea", null, true); }
  function numField(key, label, value) { return field(key, label, value, "number"); }
  function select(key, label, value, options) { return field(key, label, value, "select", options); }
  function add(cat, name, desc, fields, run, keywords) {
    tools.push({ id: cat + "-" + (tools.filter(function (t) { return t.cat === cat; }).length + 1), cat: cat, name: name, desc: desc, fields: fields || [], run: run, keywords: keywords || "" });
  }
  function textTool(name, desc, fn, sample, extra, keywords) {
    add("text", name, desc, [area("text", "输入文本", sample)].concat(extra || []), function (v) { return fn(String(v.text), v); }, keywords);
  }
  function N(v) { var n = Number(v); if (!Number.isFinite(n)) throw new Error("请输入有效数字"); return n; }
  function fix(n, digits) { return Number(n.toFixed(digits == null ? 8 : digits)).toLocaleString("zh-CN", { maximumFractionDigits: digits == null ? 8 : digits }); }
  function lines(s) { return s.replace(/\r/g, "").split("\n"); }
  function nums(s) { var m = String(s).match(/-?\d+(?:\.\d+)?/g); if (!m) throw new Error("没有找到数字"); return m.map(Number); }
  function obj(title, value) { return title + "\n" + value; }
  function utf8b64encode(s) { var bytes = new TextEncoder().encode(s), bin = ""; bytes.forEach(function (b) { bin += String.fromCharCode(b); }); return btoa(bin); }
  function utf8b64decode(s) { var bin = atob(String(s).replace(/\s/g, "")), bytes = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i); return new TextDecoder().decode(bytes); }
  function sortKeys(value) { if (Array.isArray(value)) return value.map(sortKeys); if (value && typeof value === "object") { var o = {}; Object.keys(value).sort().forEach(function (k) { o[k] = sortKeys(value[k]); }); return o; } return value; }
  function csvParse(text) {
    var rows = [], row = [], cell = "", quoted = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (quoted) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') quoted = false; else cell += c; }
      else if (c === '"') quoted = true;
      else if (c === ",") { row.push(cell); cell = ""; }
      else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
      else if (c !== "\r") cell += c;
    }
    row.push(cell); if (row.length > 1 || row[0]) rows.push(row);
    return rows;
  }
  function csvCell(v) { var s = String(v == null ? "" : v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
  function csvStringify(rows) { return rows.map(function (r) { return r.map(csvCell).join(","); }).join("\n"); }
  function hexBytes(buffer) { return Array.prototype.map.call(new Uint8Array(buffer), function (b) { return b.toString(16).padStart(2, "0"); }).join(""); }
  function hash(name) { return function (v) { return crypto.subtle.digest(name, new TextEncoder().encode(v.text)).then(hexBytes); }; }
  function dateOf(s) { var d = new Date(s + (s.length === 10 ? "T00:00:00" : "")); if (isNaN(d.getTime())) throw new Error("日期格式不正确"); return d; }
  function isoDate(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function hexToRgb(hex) { var h = String(hex).trim().replace(/^#/, ""); if (h.length === 3) h = h.split("").map(function (c) { return c + c; }).join(""); if (!/^[0-9a-f]{6}$/i.test(h)) throw new Error("请输入 #RRGGBB 颜色"); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
  function rgbHex(rgb) { return "#" + rgb.map(function (n) { return Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0"); }).join("").toUpperCase(); }
  function rgbHsl(rgb) { var r = rgb[0] / 255, g = rgb[1] / 255, b = rgb[2] / 255, max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, h = 0, l = (max + min) / 2, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0; if (d) { if (max === r) h = 60 * (((g - b) / d) % 6); else if (max === g) h = 60 * ((b - r) / d + 2); else h = 60 * ((r - g) / d + 4); } return [(h + 360) % 360, s * 100, l * 100]; }
  function hslRgb(hsl) { var h = hsl[0] / 360, s = hsl[1] / 100, l = hsl[2] / 100; function f(n) { var k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); } return [f(0), f(8), f(4)]; }
  function lum(rgb) { var c = rgb.map(function (v) { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; }

  /* 文本处理：38 */
  textTool("文本统计分析", "字符、词数、行数、段落与阅读时长", function (s) { var words = (s.match(/[A-Za-z0-9]+|[\u3400-\u9fff]/g) || []).length; return obj("统计结果", "字符：" + s.length + "\n不含空格：" + s.replace(/\s/g, "").length + "\n词数：" + words + "\n行数：" + lines(s).length + "\n段落：" + s.split(/\n\s*\n/).filter(function (x) { return x.trim(); }).length + "\n预计阅读：" + Math.ceil(s.length / 400) + " 分钟"); });
  textTool("英文转大写", "把所有字母转换为大写", function (s) { return s.toUpperCase(); });
  textTool("英文转小写", "把所有字母转换为小写", function (s) { return s.toLowerCase(); });
  textTool("单词首字母大写", "Title Case 标题格式", function (s) { return s.replace(/[A-Za-z]+/g, function (w) { return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase(); }); });
  textTool("转驼峰命名", "hello world → helloWorld", function (s) { var a = s.toLowerCase().match(/[a-z0-9]+/g) || []; return a.map(function (w, i) { return i ? w[0].toUpperCase() + w.slice(1) : w; }).join(""); }, "hello world from eos");
  textTool("转蛇形命名", "hello world → hello_world", function (s) { return (s.match(/[A-Za-z0-9]+/g) || []).join("_").toLowerCase(); }, "hello world from eos");
  textTool("转短横线命名", "hello world → hello-world", function (s) { return (s.match(/[A-Za-z0-9]+/g) || []).join("-").toLowerCase(); }, "hello world from eos");
  textTool("转常量命名", "hello world → HELLO_WORLD", function (s) { return (s.match(/[A-Za-z0-9]+/g) || []).join("_").toUpperCase(); }, "hello world from eos");
  textTool("删除重复行", "保留每行第一次出现的位置", function (s) { var seen = {}; return lines(s).filter(function (l) { if (seen[l]) return false; seen[l] = true; return true; }).join("\n"); });
  textTool("行内容排序", "按当前语言规则逐行排序", function (s) { return lines(s).sort(function (a, b) { return a.localeCompare(b, "zh-CN"); }).join("\n"); });
  textTool("行顺序反转", "最后一行移动到第一行", function (s) { return lines(s).reverse().join("\n"); });
  textTool("随机打乱行", "Fisher–Yates 洗牌", function (s) { var a = lines(s); for (var i = a.length - 1; i; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a.join("\n"); });
  textTool("删除空白行", "移除空行和只含空格的行", function (s) { return lines(s).filter(function (l) { return l.trim(); }).join("\n"); }, "第一行\n\n   \n第二行");
  textTool("清除行尾空格", "保留缩进，仅删除行尾空白", function (s) { return lines(s).map(function (l) { return l.replace(/[ \t]+$/g, ""); }).join("\n"); });
  textTool("添加行号", "为每一行添加递增编号", function (s) { return lines(s).map(function (l, i) { return String(i + 1).padStart(3, " ") + ". " + l; }).join("\n"); });
  textTool("移除行号", "移除行首数字与分隔符", function (s) { return lines(s).map(function (l) { return l.replace(/^\s*\d+[.):|\s-]\s*/, ""); }).join("\n"); }, "1. 第一行\n2. 第二行");
  textTool("批量添加行前缀", "给所有行添加相同前缀", function (s, v) { return lines(s).map(function (l) { return v.prefix + l; }).join("\n"); }, SAMPLE, [field("prefix", "前缀", "- ")]);
  textTool("批量添加行后缀", "给所有行添加相同后缀", function (s, v) { return lines(s).map(function (l) { return l + v.suffix; }).join("\n"); }, SAMPLE, [field("suffix", "后缀", ";")]);
  textTool("多行合并为一行", "自定义行之间的连接符", function (s, v) { return lines(s).join(v.sep); }, SAMPLE, [field("sep", "连接符", " ")]);
  textTool("按分隔符拆行", "把分隔内容拆成多行", function (s, v) { return s.split(v.sep).join("\n"); }, "苹果,香蕉,橙子", [field("sep", "分隔符", ",")]);
  textTool("反转整段文本", "按 Unicode 字符反转文本", function (s) { return Array.from(s).reverse().join(""); });
  textTool("全角转半角", "转换全角字母、数字与标点", function (s) { return s.replace(/[\uff01-\uff5e]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 65248); }).replace(/\u3000/g, " "); }, "Ｈｅｌｌｏ　２０２６！");
  textTool("半角转全角", "转换半角 ASCII 字符", function (s) { return s.replace(/[\x21-\x7e]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) + 65248); }); }, "Hello 2026!");
  textTool("清理多余空格", "压缩连续空格并处理段落", function (s) { return s.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim(); }, "Hello    world\n\n\n\nEos");
  textTool("文本查找替换", "普通文本全局替换", function (s, v) { return s.split(v.find).join(v.replace); }, SAMPLE, [field("find", "查找", "Hello"), field("replace", "替换为", "Hi")]);
  textTool("正则查找替换", "支持分组引用，例如 $1", function (s, v) { return s.replace(new RegExp(v.find, v.flags), v.replace); }, "hello 123 world", [field("find", "正则表达式", "(\\d+)"), field("replace", "替换为", "[$1]"), field("flags", "修饰符", "g")]);
  textTool("提取邮箱地址", "提取并去重文本中的邮箱", function (s) { return Array.from(new Set(s.match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g) || [])).join("\n") || "未找到邮箱"; }, "联系 a@example.com 或 test@site.cn");
  textTool("提取网页链接", "提取并去重 HTTP(S) 链接", function (s) { return Array.from(new Set(s.match(/https?:\/\/[^\s<>"'）】]+/g) || [])).join("\n") || "未找到链接"; }, "访问 https://example.com/a 和 https://eos.space");
  textTool("提取所有数字", "提取整数、小数和负数", function (s) { return (s.match(/-?\d+(?:\.\d+)?/g) || []).join("\n") || "未找到数字"; }, "身高 175cm，体重 -0.5kg 变化，共 3 次");
  textTool("词语频率统计", "统计英文单词与中文单字频次", function (s) { var m = s.toLowerCase().match(/[a-z0-9]+|[\u3400-\u9fff]/g) || [], count = {}; m.forEach(function (w) { count[w] = (count[w] || 0) + 1; }); return Object.keys(count).sort(function (a, b) { return count[b] - count[a]; }).slice(0, 100).map(function (w) { return w + "  " + count[w]; }).join("\n"); });
  textTool("Markdown 转纯文本", "移除常见 Markdown 标记", function (s) { return s.replace(/```[\s\S]*?```/g, "").replace(/`([^`]+)`/g, "$1").replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/^\s{0,3}#{1,6}\s*/gm, "").replace(/[*_~>#-]/g, "").trim(); }, "# 标题\n这是 **加粗** 和 [链接](https://example.com)");
  textTool("文本转 HTML 段落", "转义特殊字符并生成段落", function (s) { return s.split(/\n\s*\n/).map(function (p) { return "<p>" + p.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>") + "</p>"; }).join("\n"); });
  textTool("HTML 转纯文本", "移除标签并还原本地实体", function (s) { var el = document.createElement("div"); el.innerHTML = s; return el.textContent || ""; }, "<h1>你好</h1><p>Eos &amp; Tools</p>");
  textTool("生成 URL Slug", "生成适合网址的短横线标识", function (s) { return s.normalize("NFKD").toLowerCase().replace(/[^a-z0-9\u3400-\u9fff]+/g, "-").replace(/^-+|-+$/g, ""); }, "你好，Eos Tools 2026!");
  textTool("字符频率分析", "按字符统计出现次数", function (s) { var c = {}; Array.from(s.replace(/\s/g, "")).forEach(function (x) { c[x] = (c[x] || 0) + 1; }); return Object.keys(c).sort(function (a, b) { return c[b] - c[a]; }).map(function (x) { return x + "  " + c[x]; }).join("\n"); });
  textTool("凯撒密码", "按指定位移加密英文字母", function (s, v) { var n = N(v.shift); return s.replace(/[a-z]/gi, function (c) { var base = c <= "Z" ? 65 : 97; return String.fromCharCode((c.charCodeAt(0) - base + n + 2600) % 26 + base); }); }, "Hello Eos", [numField("shift", "位移（1–25）", 3)]);
  textTool("ROT13 编解码", "ROT13 自逆变换，同一操作可还原", function (s) { return s.replace(/[a-z]/gi, function (c) { var b = c <= "Z" ? 65 : 97; return String.fromCharCode((c.charCodeAt(0) - b + 13) % 26 + b); }); }, "Hello Eos");
  textTool("逐行数字统计", "汇总每行数字与总计", function (s) { var total = 0; var out = lines(s).map(function (l, i) { var n = nums(l).reduce(function (a, b) { return a + b; }, 0); total += n; return "第 " + (i + 1) + " 行：" + n; }); return out.join("\n") + "\n总计：" + total; }, "苹果 2 个\n香蕉 3 个");

  /* 开发编码：27 */
  add("dev", "URL 编码", "encodeURIComponent 编码", [area("text", "文本", "你好 Eos?a=1")], function (v) { return encodeURIComponent(v.text); });
  add("dev", "URL 解码", "decodeURIComponent 解码", [area("text", "编码文本", "%E4%BD%A0%E5%A5%BD%20Eos%3Fa%3D1")], function (v) { return decodeURIComponent(v.text); });
  add("dev", "Base64 编码", "支持中文的 UTF-8 Base64", [area("text", "文本", "你好 Eos")], function (v) { return utf8b64encode(v.text); });
  add("dev", "Base64 解码", "UTF-8 Base64 还原为文本", [area("text", "Base64", "5L2g5aW9IEVvcw==")], function (v) { return utf8b64decode(v.text); });
  add("dev", "Unicode 转义", "文本转换为 \\uXXXX", [area("text", "文本", "你好 Eos")], function (v) { return Array.from(v.text).map(function (c) { var n = c.codePointAt(0); return n > 127 ? "\\u" + n.toString(16).padStart(4, "0") : c; }).join(""); });
  add("dev", "Unicode 还原", "\\uXXXX 转回文本", [area("text", "转义文本", "\\u4f60\\u597d Eos")], function (v) { return v.text.replace(/\\u([0-9a-f]{4})/gi, function (_, h) { return String.fromCharCode(parseInt(h, 16)); }); });
  add("dev", "HTML 实体编码", "转义 HTML 特殊字符", [area("text", "HTML 文本", "<div class=\"x\">Eos & Tools</div>")], function (v) { return v.text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;"); });
  add("dev", "HTML 实体解码", "常见命名与数字实体还原", [area("text", "实体文本", "&lt;div&gt;Eos &amp; Tools&lt;/div&gt;")], function (v) { var el = document.createElement("textarea"); el.innerHTML = v.text; return el.value; });
  add("dev", "JSON 格式化", "校验并美化 JSON", [area("text", "JSON", '{"name":"Eos","tags":["tools","web"]}')], function (v) { return JSON.stringify(JSON.parse(v.text), null, 2); }, "json format 美化");
  add("dev", "JSON 压缩", "移除 JSON 中无意义空白", [area("text", "JSON", '{\n "name": "Eos",\n "online": true\n}')], function (v) { return JSON.stringify(JSON.parse(v.text)); }, "json minify");
  add("dev", "JSON 键名排序", "递归排序对象键，便于比较", [area("text", "JSON", '{"z":1,"a":{"d":2,"b":3}}')], function (v) { return JSON.stringify(sortKeys(JSON.parse(v.text)), null, 2); });
  add("dev", "JSON 转 CSV", "对象数组转换为 CSV 表格", [area("text", "JSON 对象数组", '[{"name":"Eos","age":28},{"name":"Lin","age":30}]')], function (v) { var data = JSON.parse(v.text); if (!Array.isArray(data) || !data.length) throw new Error("需要非空对象数组"); var keys = []; data.forEach(function (o) { Object.keys(o).forEach(function (k) { if (keys.indexOf(k) < 0) keys.push(k); }); }); return csvStringify([keys].concat(data.map(function (o) { return keys.map(function (k) { return typeof o[k] === "object" ? JSON.stringify(o[k]) : o[k]; }); }))); });
  add("dev", "CSV 转 JSON", "第一行作为对象键名", [area("text", "CSV", "name,age\nEos,28\nLin,30")], function (v) { var rows = csvParse(v.text); if (rows.length < 2) throw new Error("CSV 至少需要表头和一行数据"); var keys = rows[0]; return JSON.stringify(rows.slice(1).map(function (r) { var o = {}; keys.forEach(function (k, i) { o[k] = r[i] == null ? "" : r[i]; }); return o; }), null, 2); });
  add("dev", "CSV 转 Markdown 表格", "生成可粘贴的 Markdown 表格", [area("text", "CSV", "name,age\nEos,28\nLin,30")], function (v) { var rows = csvParse(v.text); return "| " + rows[0].join(" | ") + " |\n| " + rows[0].map(function () { return "---"; }).join(" | ") + " |\n" + rows.slice(1).map(function (r) { return "| " + r.join(" | ") + " |"; }).join("\n"); });
  add("dev", "JSON 转查询字符串", "扁平对象转 URL Query", [area("text", "JSON 对象", '{"q":"你好","page":2}')], function (v) { var o = JSON.parse(v.text); return Object.keys(o).map(function (k) { return encodeURIComponent(k) + "=" + encodeURIComponent(o[k]); }).join("&"); });
  add("dev", "查询字符串转 JSON", "支持重复参数数组", [area("text", "Query", "q=Eos&tag=web&tag=tools")], function (v) { var p = new URLSearchParams(v.text.replace(/^\?/, "")), o = {}; p.forEach(function (value, key) { if (o[key] === undefined) o[key] = value; else if (Array.isArray(o[key])) o[key].push(value); else o[key] = [o[key], value]; }); return JSON.stringify(o, null, 2); });
  add("dev", "SQL IN 列表生成", "把多行值转成 SQL IN 条件", [area("text", "每行一个值", "Eos\nLin\nO'Neil")], function (v) { return "IN (" + lines(v.text).filter(function (x) { return x.trim(); }).map(function (x) { return "'" + x.trim().replace(/'/g, "''") + "'"; }).join(", ") + ")"; });
  add("dev", "正则表达式测试", "列出所有匹配与捕获组", [area("text", "测试文本", "Eos 2026, Web 42"), field("pattern", "正则", "\\d+"), field("flags", "修饰符", "g")], function (v) { var re = new RegExp(v.pattern, v.flags), out = [], m; if (!re.global) { m = re.exec(v.text); return m ? JSON.stringify(m, null, 2) : "无匹配"; } while ((m = re.exec(v.text))) { out.push("匹配：" + m[0] + " @ " + m.index + (m.length > 1 ? "\n分组：" + m.slice(1).join(" | ") : "")); if (!m[0]) re.lastIndex++; } return out.join("\n\n") || "无匹配"; });
  add("dev", "UUID 生成器", "生成一个 RFC 4122 UUID", [], function () { return crypto.randomUUID(); });
  add("dev", "UUID 批量生成", "一次生成 1–100 个 UUID", [numField("count", "数量", 10)], function (v) { var n = Math.min(100, Math.max(1, N(v.count))); return Array.from({ length: n }, function () { return crypto.randomUUID(); }).join("\n"); });
  add("dev", "SHA-256 哈希", "Web Crypto 安全摘要", [area("text", "文本", "Eos")], hash("SHA-256"));
  add("dev", "SHA-1 哈希", "适用于兼容性校验，不用于密码", [area("text", "文本", "Eos")], hash("SHA-1"));
  add("dev", "SHA-512 哈希", "生成 128 位十六进制摘要", [area("text", "文本", "Eos")], hash("SHA-512"));
  add("dev", "JWT 本地解析", "只解析 Header 与 Payload，不验证签名", [area("text", "JWT", "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0IiwibmFtZSI6IkVvcyJ9.signature")], function (v) { var p = v.text.trim().split("."); if (p.length < 2) throw new Error("JWT 格式不正确"); function dec(s) { return JSON.parse(utf8b64decode(s.replace(/-/g, "+").replace(/_/g, "/"))); } return JSON.stringify({ header: dec(p[0]), payload: dec(p[1]) }, null, 2); });
  add("dev", "文本转 Hex", "UTF-8 字节转十六进制", [area("text", "文本", "Eos 你好")], function (v) { return Array.from(new TextEncoder().encode(v.text)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join(" "); });
  add("dev", "Hex 转文本", "十六进制 UTF-8 字节还原", [area("text", "Hex", "45 6f 73 20 e4 bd a0 e5 a5 bd")], function (v) { var h = v.text.replace(/0x|\s/g, ""); if (!/^[0-9a-f]*$/i.test(h) || h.length % 2) throw new Error("Hex 格式不正确"); var a = new Uint8Array(h.length / 2); for (var i = 0; i < a.length; i++) a[i] = parseInt(h.slice(i * 2, i * 2 + 2), 16); return new TextDecoder().decode(a); });
  add("dev", "User-Agent 解析", "查看当前或指定 UA 的基础信息", [area("text", "User-Agent", navigator.userAgent)], function (v) { var ua = v.text, browser = /Edg\//.test(ua) ? "Edge" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "未知", os = /Windows/.test(ua) ? "Windows" : /Mac OS X/.test(ua) ? "macOS" : /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Linux/.test(ua) ? "Linux" : "未知"; return "浏览器：" + browser + "\n系统：" + os + "\n移动端：" + (/Mobile|Android|iPhone/.test(ua) ? "是" : "否"); });

  /* 数学计算：26 */
  add("math", "四则运算计算器", "支持 + − × ÷、括号与百分号", [area("text", "算式", "(12.5 + 7.5) * 3 / 2")], function (v) { var exp = v.text.replace(/×/g, "*").replace(/÷/g, "/"); if (!/^[\d+\-*/%().\s]+$/.test(exp)) throw new Error("算式包含不支持的字符"); var result = Function('"use strict";return (' + exp + ")")(); if (!Number.isFinite(result)) throw new Error("结果无效"); return fix(result, 10); });
  function statTool(name, desc, fn) { add("math", name, desc, [area("text", "数字（空格、逗号或换行分隔）", "12 18 24 18 30")], function (v) { return fn(nums(v.text)); }); }
  statTool("数字求和", "计算一组数字的总和", function (a) { return fix(a.reduce(function (x, y) { return x + y; }, 0)); });
  statTool("算术平均值", "总和除以样本数量", function (a) { return fix(a.reduce(function (x, y) { return x + y; }, 0) / a.length); });
  statTool("中位数", "排序后取中间值", function (a) { a.sort(function (x, y) { return x - y; }); var m = Math.floor(a.length / 2); return fix(a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2); });
  statTool("众数", "找出出现次数最多的数字", function (a) { var c = {}, max = 0; a.forEach(function (n) { c[n] = (c[n] || 0) + 1; max = Math.max(max, c[n]); }); return Object.keys(c).filter(function (k) { return c[k] === max; }).join(", ") + "（各 " + max + " 次）"; });
  statTool("最大值与最小值", "同时给出极值和范围", function (a) { var min = Math.min.apply(null, a), max = Math.max.apply(null, a); return "最小值：" + min + "\n最大值：" + max + "\n极差：" + (max - min); });
  statTool("样本方差", "使用 n−1 的无偏样本方差", function (a) { if (a.length < 2) throw new Error("至少需要两个数字"); var m = a.reduce(function (x, y) { return x + y; }, 0) / a.length; return fix(a.reduce(function (s, n) { return s + Math.pow(n - m, 2); }, 0) / (a.length - 1)); });
  statTool("样本标准差", "衡量数据的离散程度", function (a) { if (a.length < 2) throw new Error("至少需要两个数字"); var m = a.reduce(function (x, y) { return x + y; }, 0) / a.length; return fix(Math.sqrt(a.reduce(function (s, n) { return s + Math.pow(n - m, 2); }, 0) / (a.length - 1))); });
  add("math", "百分比计算", "求 A 的百分之 B", [numField("a", "数值 A", 200), numField("b", "百分比 B", 15)], function (v) { return fix(N(v.a) * N(v.b) / 100) + "% 对应值：" + fix(N(v.a) * N(v.b) / 100); });
  add("math", "百分比变化", "从旧值到新值的涨跌幅度", [numField("old", "旧值", 80), numField("next", "新值", 100)], function (v) { var old = N(v.old); if (!old) throw new Error("旧值不能为零"); return fix((N(v.next) - old) / Math.abs(old) * 100, 4) + "%"; });
  add("math", "折扣计算器", "原价与折扣计算应付金额", [numField("price", "原价", 399), numField("discount", "折扣（8.5 表示八五折）", 8.5)], function (v) { var pay = N(v.price) * N(v.discount) / 10; return "应付：" + fix(pay, 2) + "\n节省：" + fix(N(v.price) - pay, 2); });
  add("math", "折后价反推原价", "已知折后价与折扣求原价", [numField("pay", "折后价", 299), numField("discount", "折扣", 7.5)], function (v) { return fix(N(v.pay) * 10 / N(v.discount), 2); });
  add("math", "比例换算", "A:B = C:X，求 X", [numField("a", "A", 3), numField("b", "B", 4), numField("c", "C", 15)], function (v) { return fix(N(v.c) * N(v.b) / N(v.a)); });
  add("math", "最大公约数", "两个整数的最大公约数", [numField("a", "整数 A", 84), numField("b", "整数 B", 30)], function (v) { var a = Math.abs(Math.round(N(v.a))), b = Math.abs(Math.round(N(v.b))); while (b) { var t = a % b; a = b; b = t; } return String(a); });
  add("math", "最小公倍数", "两个整数的最小公倍数", [numField("a", "整数 A", 12), numField("b", "整数 B", 18)], function (v) { var a = Math.abs(Math.round(N(v.a))), b = Math.abs(Math.round(N(v.b))), x = a, y = b; while (y) { var t = x % y; x = y; y = t; } return String(a * b / x); });
  add("math", "质数判断", "试除法判断正整数是否为质数", [numField("n", "正整数", 97)], function (v) { var n = Math.round(N(v.n)); if (n < 2) return "不是质数"; for (var i = 2; i <= Math.sqrt(n); i++) if (n % i === 0) return "不是质数，可被 " + i + " 整除"; return n + " 是质数"; });
  add("math", "质因数分解", "把正整数拆成质因数乘积", [numField("n", "大于 1 的整数", 360)], function (v) { var n = Math.round(N(v.n)), out = []; if (n < 2) throw new Error("请输入大于 1 的整数"); for (var i = 2; i <= n; i++) while (n % i === 0) { out.push(i); n /= i; } return out.join(" × "); });
  add("math", "斐波那契数列", "生成前 N 项（最多 100 项）", [numField("n", "项数", 15)], function (v) { var n = Math.min(100, Math.max(1, Math.round(N(v.n)))), a = 0, b = 1, out = []; for (var i = 0; i < n; i++) { out.push(a); var t = a + b; a = b; b = t; } return out.join(", "); });
  add("math", "阶乘计算", "计算 0–170 的阶乘", [numField("n", "整数", 10)], function (v) { var n = Math.round(N(v.n)); if (n < 0 || n > 170) throw new Error("请输入 0–170"); var r = 1; for (var i = 2; i <= n; i++) r *= i; return String(r); });
  add("math", "排列数 A(n,r)", "从 n 个元素取 r 个排列", [numField("n", "n", 10), numField("r", "r", 3)], function (v) { var n = Math.round(N(v.n)), r = Math.round(N(v.r)); if (r < 0 || r > n) throw new Error("需要 0 ≤ r ≤ n"); var out = 1; for (var i = 0; i < r; i++) out *= n - i; return String(out); });
  add("math", "组合数 C(n,r)", "从 n 个元素取 r 个组合", [numField("n", "n", 10), numField("r", "r", 3)], function (v) { var n = Math.round(N(v.n)), r = Math.min(Math.round(N(v.r)), n - Math.round(N(v.r))); if (r < 0) throw new Error("参数不合法"); var out = 1; for (var i = 1; i <= r; i++) out = out * (n - r + i) / i; return String(out); });
  add("math", "二次方程求解", "求解 ax²+bx+c=0", [numField("a", "a", 1), numField("b", "b", -3), numField("c", "c", 2)], function (v) { var a = N(v.a), b = N(v.b), c = N(v.c), d = b * b - 4 * a * c; if (!a) return b ? "x = " + -c / b : "不是一元方程"; if (d < 0) return "无实数根；判别式 Δ = " + d; return "Δ = " + d + "\nx₁ = " + ((-b + Math.sqrt(d)) / (2 * a)) + "\nx₂ = " + ((-b - Math.sqrt(d)) / (2 * a)); });
  add("math", "圆的周长与面积", "输入半径计算周长和面积", [numField("r", "半径", 5)], function (v) { var r = N(v.r); return "周长：" + fix(2 * Math.PI * r) + "\n面积：" + fix(Math.PI * r * r); });
  add("math", "三角形面积", "海伦公式，根据三边求面积", [numField("a", "边 a", 3), numField("b", "边 b", 4), numField("c", "边 c", 5)], function (v) { var a = N(v.a), b = N(v.b), c = N(v.c); if (a + b <= c || a + c <= b || b + c <= a) throw new Error("三边不能组成三角形"); var p = (a + b + c) / 2; return fix(Math.sqrt(p * (p - a) * (p - b) * (p - c))); });
  add("math", "二维两点距离", "计算平面坐标间直线距离", [numField("x1", "x₁", 0), numField("y1", "y₁", 0), numField("x2", "x₂", 3), numField("y2", "y₂", 4)], function (v) { return fix(Math.hypot(N(v.x2) - N(v.x1), N(v.y2) - N(v.y1))); });
  add("math", "线性插值", "在两个数之间按 0–1 插值", [numField("a", "起点", 0), numField("b", "终点", 100), numField("t", "比例", 0.35)], function (v) { return fix(N(v.a) + (N(v.b) - N(v.a)) * N(v.t)); });

  /* 日期时间：15 */
  add("time", "时间戳转日期", "自动识别秒或毫秒时间戳", [field("ts", "Unix 时间戳", "1700000000", "text", null, true)], function (v) { var n = N(v.ts), d = new Date(Math.abs(n) < 1e11 ? n * 1000 : n); return "本地：" + d.toLocaleString("zh-CN", { hour12: false }) + "\nUTC：" + d.toISOString() + "\n毫秒：" + d.getTime(); });
  add("time", "日期转时间戳", "输出秒与毫秒时间戳", [field("date", "日期时间", "2026-01-01T08:00", "datetime-local", null, true)], function (v) { var d = new Date(v.date); if (isNaN(d)) throw new Error("日期无效"); return "秒：" + Math.floor(d.getTime() / 1000) + "\n毫秒：" + d.getTime(); });
  add("time", "两个日期相差", "计算天数、小时和周数", [field("a", "开始日期", "2026-01-01", "date"), field("b", "结束日期", TODAY, "date")], function (v) { var days = (dateOf(v.b) - dateOf(v.a)) / 86400000; return "相差 " + days + " 天\n" + fix(days / 7, 2) + " 周\n" + days * 24 + " 小时"; });
  add("time", "日期加减天数", "支持正负天数", [field("date", "基准日期", TODAY, "date"), numField("days", "加减天数", 30)], function (v) { var d = dateOf(v.date); d.setDate(d.getDate() + N(v.days)); return isoDate(d) + " " + ["周日", "周一", "周二", "周三", "周四", "周五", "周六"][d.getDay()]; });
  add("time", "精确年龄计算", "计算周岁、月数与总天数", [field("birth", "出生日期", "1998-06-15", "date", null, true)], function (v) { var b = dateOf(v.birth), now = new Date(), y = now.getFullYear() - b.getFullYear(), m = now.getMonth() - b.getMonth(); if (now.getDate() < b.getDate()) m--; if (m < 0) { y--; m += 12; } return "年龄：" + y + " 岁 " + m + " 个月\n已生活：" + Math.floor((now - b) / 86400000) + " 天"; });
  add("time", "星座查询", "根据生日计算西方星座", [field("date", "生日", TODAY, "date", null, true)], function (v) { var d = dateOf(v.date), md = (d.getMonth() + 1) * 100 + d.getDate(), names = ["摩羯座", "水瓶座", "双鱼座", "白羊座", "金牛座", "双子座", "巨蟹座", "狮子座", "处女座", "天秤座", "天蝎座", "射手座", "摩羯座"], cuts = [120, 219, 321, 420, 521, 621, 723, 823, 923, 1023, 1122, 1222, 1232], i = 0; while (md >= cuts[i] && i < cuts.length - 1) i++; return names[i]; });
  add("time", "生肖查询", "按公历年份计算生肖（简化版）", [numField("year", "出生年份", 1998)], function (v) { return ["鼠", "牛", "虎", "兔", "龙", "蛇", "马", "羊", "猴", "鸡", "狗", "猪"][((Math.round(N(v.year)) - 4) % 12 + 12) % 12]; });
  add("time", "星期查询", "查看任意日期是星期几", [field("date", "日期", TODAY, "date", null, true)], function (v) { return ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"][dateOf(v.date).getDay()]; });
  add("time", "一年中的第几天", "计算日期在当年的序号", [field("date", "日期", TODAY, "date", null, true)], function (v) { var d = dateOf(v.date); return "第 " + (Math.floor((d - new Date(d.getFullYear(), 0, 1)) / 86400000) + 1) + " 天"; });
  add("time", "ISO 周数计算", "计算 ISO-8601 周年与周数", [field("date", "日期", TODAY, "date", null, true)], function (v) { var d = dateOf(v.date), t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7)); var y = t.getUTCFullYear(), start = new Date(Date.UTC(y, 0, 1)); return y + " 年，第 " + Math.ceil(((t - start) / 86400000 + 1) / 7) + " 周"; });
  add("time", "工作日天数", "计算日期之间的周一至周五天数", [field("a", "开始", TODAY, "date"), field("b", "结束", TODAY, "date")], function (v) { var a = dateOf(v.a), b = dateOf(v.b), sign = 1, n = 0; if (a > b) { var t = a; a = b; b = t; sign = -1; } for (var d = new Date(a); d <= b; d.setDate(d.getDate() + 1)) if (d.getDay() > 0 && d.getDay() < 6) n++; return n * sign + " 个工作日（不含法定节假日）"; });
  add("time", "目标日倒计时", "距离某个日期还有多少天", [field("date", "目标日期", "2027-01-01", "date", null, true)], function (v) { var days = Math.ceil((dateOf(v.date) - new Date()) / 86400000); return days >= 0 ? "还有 " + days + " 天" : "已经过去 " + -days + " 天"; });
  add("time", "秒数转时长", "转换为天、时、分、秒", [numField("sec", "秒", 90061)], function (v) { var s = Math.floor(N(v.sec)), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); return (d ? d + " 天 " : "") + h + " 小时 " + m + " 分 " + (s % 60) + " 秒"; });
  add("time", "时分秒转秒", "把时、分、秒汇总为秒数", [numField("h", "小时", 1), numField("m", "分钟", 30), numField("s", "秒", 15)], function (v) { return String(N(v.h) * 3600 + N(v.m) * 60 + N(v.s)); });
  add("time", "每月日历概览", "生成指定月份的纯文本日历", [numField("year", "年", 2026), numField("month", "月", 12)], function (v) { var y = N(v.year), m = N(v.month), days = new Date(y, m, 0).getDate(), first = new Date(y, m - 1, 1).getDay(), out = "日 一 二 三 四 五 六\n" + "   ".repeat(first); for (var d = 1; d <= days; d++) { out += String(d).padStart(2, " ") + " "; if ((first + d) % 7 === 0) out += "\n"; } return out; });

  /* 生活金融：14 */
  add("life", "BMI 指数", "身体质量指数与通用参考范围", [numField("height", "身高（cm）", 170), numField("weight", "体重（kg）", 65)], function (v) { var bmi = N(v.weight) / Math.pow(N(v.height) / 100, 2), level = bmi < 18.5 ? "偏瘦" : bmi < 24 ? "正常" : bmi < 28 ? "超重" : "肥胖"; return "BMI：" + fix(bmi, 2) + "\n参考：" + level + "（成人通用范围）"; });
  add("life", "基础代谢 BMR", "Mifflin–St Jeor 公式", [numField("weight", "体重（kg）", 65), numField("height", "身高（cm）", 170), numField("age", "年龄", 30), select("sex", "生理性别", "male", [{ value: "male", label: "男" }, { value: "female", label: "女" }])], function (v) { return fix(10 * N(v.weight) + 6.25 * N(v.height) - 5 * N(v.age) + (v.sex === "male" ? 5 : -161), 0) + " kcal/天"; });
  add("life", "每日消耗 TDEE", "基础代谢乘活动系数", [numField("bmr", "BMR（kcal）", 1500), select("activity", "活动量", "1.375", [{ value: "1.2", label: "久坐 ×1.2" }, { value: "1.375", label: "轻度运动 ×1.375" }, { value: "1.55", label: "中度运动 ×1.55" }, { value: "1.725", label: "高强度 ×1.725" }])], function (v) { return fix(N(v.bmr) * N(v.activity), 0) + " kcal/天"; });
  add("life", "标准体重估算", "根据身高估算健康体重区间", [numField("height", "身高（cm）", 170)], function (v) { var h = N(v.height) / 100; return "BMI 18.5–23.9 对应体重：\n" + fix(18.5 * h * h, 1) + " – " + fix(23.9 * h * h, 1) + " kg"; });
  add("life", "每日饮水量估算", "按体重给出通用参考", [numField("weight", "体重（kg）", 65)], function (v) { return fix(N(v.weight) * 35, 0) + " ml/天（未计运动和气候因素）"; });
  add("life", "跑步配速", "根据距离和用时计算每公里配速", [numField("km", "距离（km）", 5), numField("minutes", "用时（分钟）", 30)], function (v) { var sec = N(v.minutes) * 60 / N(v.km); return Math.floor(sec / 60) + " 分 " + Math.round(sec % 60) + " 秒 / 公里"; });
  add("life", "跑步预计用时", "根据距离和目标配速估算", [numField("km", "距离（km）", 10), numField("pace", "配速（分钟/公里）", 6)], function (v) { var total = N(v.km) * N(v.pace) * 60; return Math.floor(total / 3600) + " 小时 " + Math.floor(total % 3600 / 60) + " 分 " + Math.round(total % 60) + " 秒"; });
  add("life", "小费计算", "按小费比例计算总额", [numField("bill", "账单金额", 200), numField("rate", "小费比例（%）", 15)], function (v) { var tip = N(v.bill) * N(v.rate) / 100; return "小费：" + fix(tip, 2) + "\n总计：" + fix(N(v.bill) + tip, 2); });
  add("life", "多人 AA 分账", "账单总额平均分摊", [numField("total", "总金额", 368), numField("people", "人数", 4)], function (v) { return "每人：" + fix(N(v.total) / N(v.people), 2); });
  add("life", "等额本息月供", "贷款本金、年利率和期数", [numField("principal", "本金", 1000000), numField("rate", "年利率（%）", 3.6), numField("months", "期数（月）", 360)], function (v) { var p = N(v.principal), r = N(v.rate) / 1200, n = N(v.months), pay = r ? p * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1) : p / n; return "月供：" + fix(pay, 2) + "\n总还款：" + fix(pay * n, 2) + "\n总利息：" + fix(pay * n - p, 2); });
  add("life", "复利计算器", "定期复利终值与收益", [numField("principal", "本金", 10000), numField("rate", "年利率（%）", 3), numField("years", "年数", 10)], function (v) { var p = N(v.principal), end = p * Math.pow(1 + N(v.rate) / 100, N(v.years)); return "到期金额：" + fix(end, 2) + "\n累计收益：" + fix(end - p, 2); });
  add("life", "单利计算器", "本金 × 利率 × 时间", [numField("principal", "本金", 10000), numField("rate", "年利率（%）", 3), numField("years", "年数", 3)], function (v) { var interest = N(v.principal) * N(v.rate) / 100 * N(v.years); return "利息：" + fix(interest, 2) + "\n本息合计：" + fix(N(v.principal) + interest, 2); });
  add("life", "油耗与行程成本", "百公里油耗、油价与里程", [numField("consumption", "油耗（L/100km）", 7.5), numField("price", "油价（元/L）", 8), numField("km", "里程（km）", 300)], function (v) { var fuel = N(v.km) * N(v.consumption) / 100; return "耗油：" + fix(fuel, 2) + " L\n油费：" + fix(fuel * N(v.price), 2) + " 元\n每公里：" + fix(fuel * N(v.price) / N(v.km), 2) + " 元"; });
  add("life", "睡眠周期估算", "以 90 分钟为一个周期，另计 15 分钟入睡", [field("wake", "起床时间", "07:00", "time", null, true)], function (v) { var p = v.wake.split(":").map(Number), wake = p[0] * 60 + p[1]; return [6, 5, 4].map(function (cycles) { var m = ((wake - cycles * 90 - 15) % 1440 + 1440) % 1440; return cycles + " 个周期：" + String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0") + " 入睡"; }).join("\n"); });

  /* 单位换算：12 */
  function unitTool(name, units, defFrom, defTo) { var keys = Object.keys(units); add("unit", name, "常用" + name + "双向换算", [numField("value", "数值", 1), select("from", "从", defFrom || keys[0], keys.map(function (k) { return { value: k, label: k }; })), select("to", "到", defTo || keys[1], keys.map(function (k) { return { value: k, label: k }; }))], function (v) { return fix(N(v.value) * units[v.from] / units[v.to], 10) + " " + v.to; }); }
  unitTool("长度换算", { "毫米": .001, "厘米": .01, "米": 1, "千米": 1000, "英寸": .0254, "英尺": .3048, "码": .9144, "英里": 1609.344 }, "米", "英尺");
  unitTool("重量换算", { "毫克": .000001, "克": .001, "千克": 1, "吨": 1000, "盎司": .028349523125, "磅": .45359237 }, "千克", "磅");
  unitTool("面积换算", { "平方米": 1, "平方千米": 1000000, "平方英尺": .09290304, "亩": 666.6666667, "公顷": 10000, "英亩": 4046.8564224 }, "平方米", "亩");
  unitTool("体积换算", { "毫升": .001, "升": 1, "立方米": 1000, "立方英尺": 28.316846592, "加仑(美)": 3.785411784 }, "升", "加仑(美)");
  unitTool("速度换算", { "米/秒": 1, "千米/时": 1 / 3.6, "英里/时": .44704, "节": .5144444444 }, "千米/时", "米/秒");
  unitTool("时间换算", { "毫秒": .001, "秒": 1, "分钟": 60, "小时": 3600, "天": 86400, "周": 604800 }, "小时", "分钟");
  unitTool("数据存储换算", { "Byte": 1, "KB": 1024, "MB": 1048576, "GB": 1073741824, "TB": 1099511627776 }, "GB", "MB");
  unitTool("压力换算", { "Pa": 1, "kPa": 1000, "bar": 100000, "psi": 6894.757293, "标准大气压": 101325 }, "bar", "psi");
  unitTool("能量换算", { "焦耳": 1, "千焦": 1000, "卡路里": 4.184, "千卡": 4184, "千瓦时": 3600000 }, "千卡", "千焦");
  unitTool("功率换算", { "瓦": 1, "千瓦": 1000, "马力": 745.699872 }, "千瓦", "马力");
  unitTool("角度换算", { "度": 1, "弧度": 180 / Math.PI, "梯度": .9, "角分": 1 / 60 }, "度", "弧度");
  add("unit", "温度换算", "摄氏度、华氏度与开尔文", [numField("value", "温度", 25), select("from", "从", "C", [{ value: "C", label: "摄氏度 ℃" }, { value: "F", label: "华氏度 ℉" }, { value: "K", label: "开尔文 K" }]), select("to", "到", "F", [{ value: "C", label: "摄氏度 ℃" }, { value: "F", label: "华氏度 ℉" }, { value: "K", label: "开尔文 K" }])], function (v) { var n = N(v.value), c = v.from === "C" ? n : v.from === "F" ? (n - 32) * 5 / 9 : n - 273.15, out = v.to === "C" ? c : v.to === "F" ? c * 9 / 5 + 32 : c + 273.15, suffix = { C: "℃", F: "℉", K: "K" }; return fix(out, 4) + " " + suffix[v.to]; });

  /* 颜色设计：12 */
  function colorTool(name, desc, fields, fn) { add("color", name, desc, fields, fn); }
  colorTool("HEX 转 RGB / HSL", "解析十六进制颜色", [field("hex", "HEX", "#7C5CFF")], function (v) { var rgb = hexToRgb(v.hex), hsl = rgbHsl(rgb); return "RGB：" + rgb.map(Math.round).join(", ") + "\nHSL：" + fix(hsl[0], 1) + "°, " + fix(hsl[1], 1) + "%, " + fix(hsl[2], 1) + "%"; });
  colorTool("RGB 转 HEX", "0–255 三通道转十六进制", [numField("r", "R", 124), numField("g", "G", 92), numField("b", "B", 255)], function (v) { return rgbHex([N(v.r), N(v.g), N(v.b)]); });
  colorTool("HSL 转 HEX / RGB", "色相、饱和度和亮度转换", [numField("h", "H（0–360）", 252), numField("s", "S（%）", 100), numField("l", "L（%）", 65)], function (v) { var rgb = hslRgb([N(v.h), N(v.s), N(v.l)]); return rgbHex(rgb) + "\nRGB：" + rgb.map(Math.round).join(", "); });
  colorTool("颜色变亮", "增加 HSL 亮度", [field("hex", "HEX", "#7C5CFF"), numField("amount", "增加亮度（百分点）", 12)], function (v) { var hsl = rgbHsl(hexToRgb(v.hex)); hsl[2] = Math.min(100, hsl[2] + N(v.amount)); return rgbHex(hslRgb(hsl)); });
  colorTool("颜色变暗", "降低 HSL 亮度", [field("hex", "HEX", "#7C5CFF"), numField("amount", "降低亮度（百分点）", 12)], function (v) { var hsl = rgbHsl(hexToRgb(v.hex)); hsl[2] = Math.max(0, hsl[2] - N(v.amount)); return rgbHex(hslRgb(hsl)); });
  colorTool("互补色", "色轮旋转 180°", [field("hex", "HEX", "#7C5CFF")], function (v) { var hsl = rgbHsl(hexToRgb(v.hex)); hsl[0] = (hsl[0] + 180) % 360; return rgbHex(hslRgb(hsl)); });
  colorTool("三角色搭配", "生成相隔 120° 的配色", [field("hex", "HEX", "#7C5CFF")], function (v) { var hsl = rgbHsl(hexToRgb(v.hex)); return [0, 120, 240].map(function (d) { return rgbHex(hslRgb([(hsl[0] + d) % 360, hsl[1], hsl[2]])); }).join("\n"); });
  colorTool("颜色对比度", "WCAG 对比度与可读性参考", [field("a", "前景色", "#FFFFFF"), field("b", "背景色", "#14162B")], function (v) { var l1 = lum(hexToRgb(v.a)), l2 = lum(hexToRgb(v.b)), ratio = (Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05); return "对比度：" + fix(ratio, 2) + ":1\nAA 正文：" + (ratio >= 4.5 ? "通过" : "不通过") + "\nAA 大字：" + (ratio >= 3 ? "通过" : "不通过") + "\nAAA 正文：" + (ratio >= 7 ? "通过" : "不通过"); });
  colorTool("两种颜色混合", "RGB 通道按比例插值", [field("a", "颜色 A", "#7C5CFF"), field("b", "颜色 B", "#22D3EE"), numField("ratio", "B 占比（0–100）", 50)], function (v) { var a = hexToRgb(v.a), b = hexToRgb(v.b), t = N(v.ratio) / 100; return rgbHex(a.map(function (n, i) { return n + (b[i] - n) * t; })); });
  colorTool("颜色灰度化", "按感知亮度转换灰色", [field("hex", "HEX", "#7C5CFF")], function (v) { var rgb = hexToRgb(v.hex), y = rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722; return rgbHex([y, y, y]); });
  colorTool("颜色反转", "生成 RGB 反色", [field("hex", "HEX", "#7C5CFF")], function (v) { return rgbHex(hexToRgb(v.hex).map(function (n) { return 255 - n; })); });
  colorTool("单色梯度色板", "生成 9 级明暗色阶", [field("hex", "基准色", "#7C5CFF")], function (v) { var hsl = rgbHsl(hexToRgb(v.hex)); return [95, 85, 75, 65, 55, 45, 35, 25, 15].map(function (l, i) { return (i + 1) * 100 + "  " + rgbHex(hslRgb([hsl[0], hsl[1], l])); }).join("\n"); });

  /* 随机生成：9 */
  add("random", "安全随机密码", "使用 crypto 生成可配置密码", [numField("length", "长度（8–128）", 20), select("symbols", "包含符号", "yes", [{ value: "yes", label: "包含" }, { value: "no", label: "不包含" }])], function (v) { var chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789" + (v.symbols === "yes" ? "!@#$%^&*_-+=?" : ""), n = Math.min(128, Math.max(8, N(v.length))), a = new Uint32Array(n); crypto.getRandomValues(a); return Array.from(a).map(function (x) { return chars[x % chars.length]; }).join(""); });
  add("random", "随机字符串", "生成指定长度的字母数字串", [numField("length", "长度", 16), numField("count", "数量", 5)], function (v) { var chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789", out = []; for (var j = 0; j < Math.min(100, N(v.count)); j++) { var s = ""; for (var i = 0; i < Math.min(256, N(v.length)); i++) s += chars[Math.floor(Math.random() * chars.length)]; out.push(s); } return out.join("\n"); });
  add("random", "随机整数", "在指定闭区间内生成整数", [numField("min", "最小值", 1), numField("max", "最大值", 100), numField("count", "个数", 5)], function (v) { var min = Math.ceil(N(v.min)), max = Math.floor(N(v.max)); if (max < min) throw new Error("最大值不能小于最小值"); return Array.from({ length: Math.min(100, N(v.count)) }, function () { return Math.floor(Math.random() * (max - min + 1)) + min; }).join("\n"); });
  add("random", "随机抽取一项", "从每行一个选项中随机决定", [area("text", "选项（每行一个）", "吃火锅\n去跑步\n读一本书\n早点睡觉")], function (v) { var a = lines(v.text).filter(function (x) { return x.trim(); }); if (!a.length) throw new Error("请提供选项"); return a[Math.floor(Math.random() * a.length)]; });
  add("random", "不重复抽奖", "随机抽取指定数量的不同选项", [area("text", "名单", "Eos\nLin\nSam\nMia\nAlex"), numField("count", "抽取人数", 2)], function (v) { var a = lines(v.text).filter(function (x) { return x.trim(); }); for (var i = a.length - 1; i; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a.slice(0, N(v.count)).join("\n"); });
  add("random", "随机分组", "把名单打乱并均分为若干组", [area("text", "名单", "Eos\nLin\nSam\nMia\nAlex\nKim"), numField("groups", "组数", 2)], function (v) { var a = lines(v.text).filter(function (x) { return x.trim(); }); for (var i = a.length - 1; i; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } var n = Math.max(1, N(v.groups)), out = []; for (var g = 0; g < n; g++) out.push("第 " + (g + 1) + " 组：" + a.filter(function (_, i) { return i % n === g; }).join("、")); return out.join("\n"); });
  add("random", "抛硬币", "模拟一次公平的正面/反面", [], function () { return Math.random() < .5 ? "正面" : "反面"; });
  add("random", "掷骰子", "自定义骰子面数与数量", [numField("sides", "面数", 6), numField("count", "骰子数", 2)], function (v) { var sides = Math.max(2, N(v.sides)), a = Array.from({ length: Math.min(100, N(v.count)) }, function () { return Math.floor(Math.random() * sides) + 1; }); return a.join(" + ") + "\n总计：" + a.reduce(function (x, y) { return x + y; }, 0); });
  add("random", "随机 GUID 短码", "生成 8 位安全十六进制标识", [numField("count", "数量", 10)], function (v) { var out = []; for (var i = 0; i < Math.min(100, N(v.count)); i++) { var a = new Uint32Array(1); crypto.getRandomValues(a); out.push(a[0].toString(16).padStart(8, "0")); } return out.join("\n"); });

  /* ---------------- 界面 ---------------- */
  var search = document.getElementById("toolSearch");
  var catsEl = document.getElementById("toolCats");
  var resultEl = document.getElementById("toolResult");
  var emptyEl = document.getElementById("toolEmpty");
  var favOnlyBtn = document.getElementById("toolFavOnly");
  var dialog = document.getElementById("toolDialog");
  var current = null;
  var category = "all";
  var favOnly = false;
  var runSerial = 0;
  var favorites = readStore("eos-tool-favorites", []);
  var recent = readStore("eos-tool-recent", []);

  function readStore(key, fallback) { try { var v = JSON.parse(localStorage.getItem(key)); return Array.isArray(v) ? v : fallback; } catch (e) { return fallback; } }
  function saveStore(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} }
  function toast(text) { var el = document.getElementById("toast"); if (!el) return; el.textContent = text; el.classList.add("show"); clearTimeout(toast.timer); toast.timer = setTimeout(function () { el.classList.remove("show"); }, 1800); }

  document.getElementById("toolTotal").textContent = tools.length;
  function buildCats() {
    var items = [{ id: "all", name: "全部", count: tools.length }, { id: "recent", name: "最近使用", count: recent.length }];
    Object.keys(CATS).forEach(function (id) { items.push({ id: id, name: CATS[id].name, count: tools.filter(function (t) { return t.cat === id; }).length }); });
    items.forEach(function (c) {
      var b = document.createElement("button"); b.type = "button"; b.className = "library-cat" + (c.id === category ? " active" : ""); b.dataset.cat = c.id;
      if (CATS[c.id]) b.style.setProperty("--cat-color", CATS[c.id].color);
      var span = document.createElement("span"); span.textContent = c.name; var num = document.createElement("b"); num.textContent = c.count; b.appendChild(span); b.appendChild(num);
      b.addEventListener("click", function () { category = c.id; render(); }); catsEl.appendChild(b);
    });
  }
  function filtered() {
    var q = (search.value || "").trim().toLowerCase();
    return tools.filter(function (t) {
      if (category === "recent" && recent.indexOf(t.id) < 0) return false;
      if (category !== "all" && category !== "recent" && t.cat !== category) return false;
      if (favOnly && favorites.indexOf(t.id) < 0) return false;
      return !q || (t.name + " " + t.desc + " " + t.keywords + " " + CATS[t.cat].name).toLowerCase().indexOf(q) >= 0;
    }).sort(function (a, b) { return (favorites.indexOf(b.id) >= 0) - (favorites.indexOf(a.id) >= 0); });
  }
  function render() {
    var list = filtered(); grid.textContent = "";
    Array.prototype.forEach.call(catsEl.children, function (b) { b.classList.toggle("active", b.dataset.cat === category); });
    list.forEach(function (t, index) {
      var b = document.createElement("button"); b.type = "button"; b.className = "tool-card"; b.dataset.cat = t.cat; b.style.setProperty("--cat-color", CATS[t.cat].color); b.setAttribute("aria-label", "打开" + t.name);
      if (index < 12) { b.classList.add("tool-card-enter"); b.style.setProperty("--i", index); }
      var top = document.createElement("span"); top.className = "tool-card-top";
      var icon = document.createElement("span"); icon.className = "tool-card-icon"; icon.innerHTML = iconSvg(t.cat);
      var code = document.createElement("span"); code.className = "tool-card-index"; code.textContent = CATS[t.cat].code + " / " + String(t.id.split("-")[1]).padStart(3, "0");
      top.appendChild(icon); top.appendChild(code);
      if (favorites.indexOf(t.id) >= 0) { var star = document.createElement("span"); star.className = "tool-card-star"; star.textContent = "★"; star.setAttribute("aria-hidden", "true"); top.appendChild(star); }
      var name = document.createElement("strong"); name.textContent = t.name;
      var desc = document.createElement("small"); desc.textContent = t.desc;
      var foot = document.createElement("span"); foot.className = "tool-card-foot";
      var kind = document.createElement("span"); kind.className = "tool-card-kind"; kind.textContent = CATS[t.cat].name;
      var open = document.createElement("span"); open.className = "tool-card-open"; open.textContent = "↗"; open.setAttribute("aria-hidden", "true");
      foot.appendChild(kind); foot.appendChild(open);
      b.appendChild(top); b.appendChild(name); b.appendChild(desc); b.appendChild(foot);
      b.addEventListener("click", function () { openTool(t); }); grid.appendChild(b);
    });
    resultEl.textContent = "显示 " + list.length + " / " + tools.length + " 个工具";
    emptyEl.hidden = list.length > 0;
  }
  function toggleFavorite() {
    if (!current) return;
    var i = favorites.indexOf(current.id); if (i >= 0) favorites.splice(i, 1); else favorites.unshift(current.id);
    saveStore("eos-tool-favorites", favorites); syncFavorite(); render();
  }
  function syncFavorite() { var active = current && favorites.indexOf(current.id) >= 0, b = document.getElementById("toolFavorite"); b.textContent = active ? "★" : "☆"; b.classList.toggle("active", !!active); b.setAttribute("aria-pressed", active ? "true" : "false"); }
  function makeControl(f) {
    var wrap = document.createElement("div"); wrap.className = "tool-field" + (f.full ? " full" : "") + (f.type === "checkbox" ? " tool-field-check" : "");
    var label = document.createElement("label"); label.textContent = f.label; label.htmlFor = "tf-" + f.key;
    var input = document.createElement(f.type === "textarea" ? "textarea" : f.type === "select" ? "select" : "input"); input.id = "tf-" + f.key; input.name = f.key;
    if (f.type === "select") f.options.forEach(function (o) { var option = document.createElement("option"); option.value = o.value; option.textContent = o.label; input.appendChild(option); });
    else if (f.type === "textarea") input.value = f.value;
    else { input.type = f.type; input.value = f.value; if (f.type === "number") input.step = "any"; }
    if (f.type === "select") input.value = f.value;
    input.addEventListener("input", calculate); if (f.type === "select") input.addEventListener("change", calculate);
    wrap.appendChild(label); wrap.appendChild(input); return wrap;
  }
  function values() { var v = {}; if (!current) return v; current.fields.forEach(function (f) { var el = document.getElementById("tf-" + f.key); v[f.key] = f.type === "checkbox" ? el.checked : el.value; }); return v; }
  function calculate() {
    if (!current) return;
    var serial = ++runSerial, out = document.getElementById("toolOutput"), state = document.getElementById("toolResultState");
    state.textContent = "计算中…"; out.classList.remove("error");
    Promise.resolve().then(function () { return current.run(values()); }).then(function (result) {
      if (serial !== runSerial) return;
      out.textContent = result == null ? "无结果" : typeof result === "string" ? result : JSON.stringify(result, null, 2); state.textContent = "已更新";
    }).catch(function (err) { if (serial !== runSerial) return; out.textContent = err.message || String(err); out.classList.add("error"); state.textContent = "请检查输入"; });
  }
  function openTool(t) {
    current = t; recent = [t.id].concat(recent.filter(function (id) { return id !== t.id; })).slice(0, 16); saveStore("eos-tool-recent", recent);
    document.getElementById("toolDialogTitle").textContent = t.name; document.getElementById("toolDialogDesc").textContent = t.desc; document.getElementById("toolDialogCat").textContent = CATS[t.cat].code + " / " + CATS[t.cat].name;
    document.getElementById("toolDialogIcon").innerHTML = iconSvg(t.cat); dialog.style.setProperty("--cat-color", CATS[t.cat].color);
    var fields = document.getElementById("toolFields"); fields.textContent = ""; t.fields.forEach(function (f) { fields.appendChild(makeControl(f)); });
    syncFavorite(); if (dialog.showModal) dialog.showModal(); else dialog.setAttribute("open", ""); calculate();
  }
  function closeTool() { if (dialog.close) dialog.close(); else dialog.removeAttribute("open"); current = null; buildCatsRefresh(); render(); }
  function buildCatsRefresh() { var buttons = catsEl.querySelectorAll('[data-cat="recent"] b'); if (buttons[0]) buttons[0].textContent = recent.length; }

  document.getElementById("toolForm").addEventListener("submit", function (e) { e.preventDefault(); calculate(); });
  document.getElementById("toolReset").addEventListener("click", function () { if (!current) return; current.fields.forEach(function (f) { document.getElementById("tf-" + f.key).value = f.value; }); calculate(); });
  document.getElementById("toolClose").addEventListener("click", closeTool);
  document.getElementById("toolFavorite").addEventListener("click", toggleFavorite);
  document.getElementById("toolCopy").addEventListener("click", function () { var text = document.getElementById("toolOutput").textContent; if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { toast("结果已复制"); }).catch(function () { toast("复制失败，请手动选择"); }); else toast("请手动选择结果复制"); });
  document.getElementById("toolDownload").addEventListener("click", function () { var blob = new Blob([document.getElementById("toolOutput").textContent], { type: "text/plain;charset=utf-8" }), a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = (current ? current.id : "result") + ".txt"; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000); });
  dialog.addEventListener("click", function (e) { var r = dialog.getBoundingClientRect(); if (e.target === dialog && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) closeTool(); });
  search.addEventListener("input", render);
  favOnlyBtn.addEventListener("click", function () { favOnly = !favOnly; favOnlyBtn.setAttribute("aria-pressed", favOnly ? "true" : "false"); render(); });

  buildCats(); render();
  window.EosTools = { tools: tools, categories: CATS, run: function (id, values) { var t = tools.filter(function (x) { return x.id === id; })[0]; if (!t) throw new Error("工具不存在"); return t.run(values || {}); } };
})();
