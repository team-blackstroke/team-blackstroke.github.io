/* BlackStroke v5.3.1 - Adaptive VS Code Highlighting + Portaled Theme Switcher */
(function () {
  "use strict";

  var PALETTES = {
    crimson: {
      text:"#f0dfe4", caret:"#ff5f7e", sel:"rgba(255,45,85,0.28)",
      kw:"#ff7b9c", fn:"#79c0ff", str:"#f2cc8f", num:"#b5cea8",
      type:"#56d4dd", attr:"#c4b5fd", var:"#ffd580", pre:"#ff9e64",
      com:"#7d6b73", op:"#c9d1d9", hex:"#f59e0b"
    },
    cyan: {
      text:"#e6f1ff", caret:"#22d3ee", sel:"rgba(34,211,238,0.25)",
      kw:"#58a6ff", fn:"#d2a8ff", str:"#e5c07b", num:"#7ee787",
      type:"#56d4dd", attr:"#79c0ff", var:"#ffd580", pre:"#ffa657",
      com:"#627285", op:"#cbd5e1", hex:"#38bdf8"
    },
    green: {
      text:"#e4f7ea", caret:"#22c55e", sel:"rgba(34,197,94,0.24)",
      kw:"#4ade80", fn:"#56d4dd", str:"#e5c07b", num:"#86efac",
      type:"#38bdf8", attr:"#a7f3d0", var:"#fde68a", pre:"#fbbf24",
      com:"#5c7a66", op:"#d1fae5", hex:"#34d399"
    },
    violet: {
      text:"#ede9fe", caret:"#c084fc", sel:"rgba(168,85,247,0.28)",
      kw:"#c084fc", fn:"#67e8f9", str:"#f9e2af", num:"#f472b6",
      type:"#818cf8", attr:"#a5f3fc", var:"#fde047", pre:"#fb923c",
      com:"#73688d", op:"#e2e8f0", hex:"#d8b4fe"
    },
    amber: {
      text:"#fef3c7", caret:"#f59e0b", sel:"rgba(245,158,11,0.26)",
      kw:"#fbbf24", fn:"#7dd3fc", str:"#a7f3d0", num:"#fdba74",
      type:"#67e8f9", attr:"#fde68a", var:"#fca5a5", pre:"#fb7185",
      com:"#82745a", op:"#f3f4f6", hex:"#fcd34d"
    },
    darkplus: {
      text:"#d4d4d4", caret:"#569cd6", sel:"rgba(38,79,120,0.65)",
      kw:"#569cd6", fn:"#dcdcaa", str:"#ce9178", num:"#b5cea8",
      type:"#4ec9b0", attr:"#9cdcfe", var:"#ffd580", pre:"#c586c0",
      com:"#6a9955", op:"#d4d4d4", hex:"#f59e0b"
    },
    lightplus: {
      text:"#1f2328", caret:"#1f2328", sel:"rgba(0,95,184,0.20)",
      kw:"#0000ff", fn:"#795e26", str:"#a31515", num:"#098658",
      type:"#267f99", attr:"#001080", var:"#0070c1", pre:"#af00db",
      com:"#008000", op:"#24292f", hex:"#b45309"
    }
  };

  var lastPaletteKey = "";

  function parseRgb(str) {
    if (!str) return null;
    var m = str.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)/i);
    if (m) {
      if (m[4] !== undefined && parseFloat(m[4]) === 0) return null;
      return [parseInt(m[1], 10), parseInt(m[2], 10), parseInt(m[3], 10)];
    }
    var h = str.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (h) {
      var x = h[1];
      if (x.length === 3) x = x[0] + x[0] + x[1] + x[1] + x[2] + x[2];
      return [parseInt(x.substr(0, 2), 16), parseInt(x.substr(2, 2), 16), parseInt(x.substr(4, 2), 16)];
    }
    return null;
  }

  function rgbLum(rgb) {
    if (!rgb) return 0.05;
    return (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255;
  }

  function rgbToHue(rgb) {
    if (!rgb) return -1;
    var r = rgb[0] / 255, g = rgb[1] / 255, b = rgb[2] / 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b);
    if (max - min < 0.12) return -1;
    var d = max - min, h = 0;
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (max === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
    return h;
  }

  function swatchForName(name) {
    var s = String(name || "").toLowerCase();
    if (/crimson|red|rose|blood|ruby|magma|inferno|scarlet/.test(s)) return "#ff2d55";
    if (/cyan|blue|arctic|ice|cobalt|ocean|azure|sky|frost|neon/.test(s)) return "#22d3ee";
    if (/green|emerald|matrix|lime|hack|toxic|mint|terminal/.test(s)) return "#22c55e";
    if (/violet|purple|amethyst|synth|cyber|dracula|plum|magenta|pink/.test(s)) return "#a855f7";
    if (/amber|gold|orange|solar|ember|fire|copper|yellow|sand/.test(s)) return "#f59e0b";
    if (/light|white|paper|day|pearl/.test(s)) return "#e5e7eb";
    if (/mono|ghost|stealth|slate|graphite|obsidian|carbon|shadow|dark/.test(s)) return "#94a3b8";
    return "#ff2d55";
  }

  function pickPaletteKey(themeStr) {
    var root = document.documentElement;
    var bodyBg = document.body ? parseRgb(window.getComputedStyle(document.body).backgroundColor) : null;
    var edWrap = document.querySelector(".editor-wrap");
    var edBg = edWrap ? parseRgb(window.getComputedStyle(edWrap).backgroundColor) : null;
    if (rgbLum(edBg || bodyBg) > 0.58) return "lightplus";

    var t = String(themeStr || root.getAttribute("data-theme") || "").toLowerCase();
    if (/crimson|red|rose|blood|ruby|scarlet|inferno/.test(t)) return "crimson";
    if (/cyan|blue|arctic|ice|cobalt|ocean|azure|sky|frost/.test(t)) return "cyan";
    if (/green|emerald|matrix|lime|hack|toxic|mint/.test(t)) return "green";
    if (/violet|purple|amethyst|synth|dracula|magenta|plum/.test(t)) return "violet";
    if (/amber|gold|orange|solar|ember|fire|yellow/.test(t)) return "amber";
    if (/mono|ghost|stealth|slate|obsidian|carbon/.test(t)) return "darkplus";

    var rootCs = window.getComputedStyle(root);
    var acc = parseRgb(rootCs.getPropertyValue("--accent-bright") || rootCs.getPropertyValue("--accent"));
    var hue = rgbToHue(acc);
    if (hue < 0) return "darkplus";
    if (hue >= 325 || hue < 20) return "crimson";
    if (hue >= 20 && hue < 65) return "amber";
    if (hue >= 65 && hue < 165) return "green";
    if (hue >= 165 && hue < 250) return "cyan";
    return "violet";
  }

  function applyPalette(themeHint, force) {
    var key = pickPaletteKey(themeHint);
    if (!force && key === lastPaletteKey) return;
    lastPaletteKey = key;
    var pal = PALETTES[key] || PALETTES.darkplus;
    var rs = document.documentElement.style;
    rs.setProperty("--bs-syn-text", pal.text);
    rs.setProperty("--bs-syn-caret", pal.caret);
    rs.setProperty("--bs-syn-sel", pal.sel);
    rs.setProperty("--bs-syn-kw", pal.kw);
    rs.setProperty("--bs-syn-fn", pal.fn);
    rs.setProperty("--bs-syn-str", pal.str);
    rs.setProperty("--bs-syn-num", pal.num);
    rs.setProperty("--bs-syn-type", pal.type);
    rs.setProperty("--bs-syn-attr", pal.attr);
    rs.setProperty("--bs-syn-var", pal.var);
    rs.setProperty("--bs-syn-pre", pal.pre);
    rs.setProperty("--bs-syn-com", pal.com);
    rs.setProperty("--bs-syn-op", pal.op);
    rs.setProperty("--bs-syn-hex", pal.hex);
  }

  /* =========================================================
     1. SINGLE-PASS, XSS-SAFE VS CODE TOKENIZERS
     ========================================================= */
  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function sp(cls, raw) {
    return "<span class=\"bs-tok-" + cls + "\">" + esc(raw) + "</span>";
  }

  function mkSet(arr) {
    var o = Object.create(null);
    for (var i = 0; i < arr.length; i++) o[arr[i]] = 1;
    return o;
  }

  var CODE_KW = mkSet([
    "auto","break","case","catch","class","const","continue","debugger","default","delete",
    "do","else","enum","export","extends","extern","false","finally","for","from","function",
    "goto","if","implements","import","in","instanceof","interface","let","namespace","new",
    "null","nullptr","operator","package","private","protected","public","register","return",
    "sizeof","static","struct","super","switch","template","this","throw","throws","true",
    "try","typedef","typeof","union","using","var","virtual","volatile","while","yield","async","await"
  ]);
  var CODE_TYPE = mkSet([
    "bool","boolean","byte","char","double","float","int","long","short","signed","size_t",
    "string","String","unsigned","void","wchar_t","vector","map","set","pair","queue","stack",
    "Array","Object","Promise","Map","Set","RegExp","Error","Date","JSON","Math","std","cout",
    "cin","endl","cerr","document","window","console"
  ]);
  var PY_KW = mkSet([
    "and","as","assert","async","await","break","class","continue","def","del","elif","else",
    "except","False","finally","for","from","global","if","import","in","is","lambda","None",
    "nonlocal","not","or","pass","raise","return","True","try","while","with","yield","self"
  ]);
  var SQL_KW = mkSet([
    "ADD","ALL","ALTER","AND","AS","ASC","BETWEEN","BY","CASE","CHECK","COLUMN","CONSTRAINT",
    "CREATE","DATABASE","DEFAULT","DELETE","DESC","DISTINCT","DROP","ELSE","END","EXISTS",
    "FOREIGN","FROM","FULL","GROUP","HAVING","IN","INDEX","INNER","INSERT","INTO","IS","JOIN",
    "KEY","LEFT","LIKE","LIMIT","NOT","NULL","OFFSET","ON","OR","ORDER","OUTER","PRIMARY",
    "REFERENCES","RIGHT","SELECT","SET","TABLE","THEN","UNION","UNIQUE","UPDATE","VALUES",
    "VIEW","WHEN","WHERE"
  ]);
  var SHELL_KW = mkSet([
    "if","then","else","elif","fi","for","while","do","done","case","esac","in","function",
    "export","local","return","sudo","exit","true","false","and","or","not"
  ]);
  var SHELL_CMD = mkSet([
    "ls","cd","pwd","cat","grep","egrep","awk","sed","cut","sort","uniq","wc","head","tail",
    "find","locate","which","whoami","id","uname","env","chmod","chown","mkdir","rm","cp","mv",
    "touch","echo","printf","clear","man","help","history","ps","top","kill","netstat","ss",
    "ip","ifconfig","ping","traceroute","dig","nslookup","host","whois","curl","wget","ssh",
    "scp","nc","ncat","socat","nmap","masscan","sqlmap","gobuster","ffuf","dirb","nikto","hydra",
    "john","hashcat","msfconsole","burpsuite","wireshark","tcpdump","git","python","python3",
    "pip","pip3","node","npm","gcc","g++","javac","java","apt","apt-get","systemctl","service",
    "tar","unzip","zip","base64","xxd","strings","file","dir","cls","type","findstr","ipconfig",
    "powershell","Get-ChildItem","Get-Content","Select-String","Set-Location","Write-Host"
  ]);

  function tokenize(code, re, fn) {
    var out = "", last = 0, m;
    while ((m = re.exec(code)) !== null) {
      if (m.index > last) out += esc(code.slice(last, m.index));
      out += fn(m[0], code, m.index);
      last = re.lastIndex;
    }
    if (last < code.length) out += esc(code.slice(last));
    return out;
  }

  function highlightHtmlTag(tag) {
    if (/^<!--/.test(tag)) return sp("com", tag);
    if (/^<!DOCTYPE/i.test(tag)) return sp("pre", tag);
    return tag.replace(
      /(<\/?)([a-zA-Z][a-zA-Z0-9-]*)|(\s+)([a-zA-Z_:][a-zA-Z0-9_.:-]*)(?=\s*=)|("(?:\\.|[^"\\])*"|'[^']*')|(\/?>|=)/g,
      function (m, openBr, tagName, ws, attrName, strVal, punct) {
        if (openBr) return sp("op", openBr) + sp("type", tagName);
        if (attrName) return ws + sp("attr", attrName);
        if (strVal) return sp("str", strVal);
        if (punct) return sp("op", punct);
        return esc(m);
      }
    );
  }

  function hlHtml(code) {
    return code.replace(/<!--[\s\S]*?-->|<!DOCTYPE[^>]*>|<\/?[a-zA-Z][^>]*>|&[a-zA-Z0-9#]+;|[^<&]+|[<&]/gi, function (m) {
      if (m.charAt(0) === "<") return highlightHtmlTag(m);
      if (m.charAt(0) === "&" && m.length > 2) return sp("var", m);
      return esc(m);
    });
  }

  function hlCssExact(code) {
    var re = /\/\*[\s\S]*?\*\/|@[a-zA-Z-]+|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|#[0-9a-fA-F]{3,8}\b|[.#][a-zA-Z_-][a-zA-Z0-9_-]*|--[a-zA-Z0-9_-]+|\b[a-zA-Z-]+(?=\s*:)|\b[a-zA-Z_-][a-zA-Z0-9_-]*(?=\()|\b\d+(?:\.\d+)?(?:px|rem|em|vh|vw|vmin|vmax|%|s|ms|deg|fr)?\b|[{}();:,>+~*]/g;
    var out = "", last = 0, m;
    while ((m = re.exec(code)) !== null) {
      if (m.index > last) out += esc(code.slice(last, m.index));
      var t = m[0];
      var nextCh = code.charAt(m.index + t.length);
      if (/^\/\*/.test(t)) out += sp("com", t);
      else if (t.charAt(0) === "@") out += sp("pre", t);
      else if (t.charAt(0) === "\"" || t.charAt(0) === "'") out += sp("str", t);
      else if (/^#[0-9a-fA-F]{3,8}$/.test(t)) out += sp("hex", t);
      else if (/^--/.test(t)) out += sp("var", t);
      else if (t.charAt(0) === "." || t.charAt(0) === "#") out += sp("type", t);
      else if (/^\d/.test(t)) out += sp("num", t);
      else if (/^[{}();:,>+~*]$/.test(t)) out += sp("op", t);
      else if (nextCh === "(") out += sp("fn", t);
      else out += sp("attr", t);
      last = re.lastIndex;
    }
    if (last < code.length) out += esc(code.slice(last));
    return out;
  }

  function hlCLike(code) {
    var re = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|^\s*#[a-zA-Z_]+|`(?:\\.|[^`\\])*`|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b0[xX][0-9a-fA-F]+\b|\b\d+(?:\.\d+)?[fFuUlL]*\b|\b[a-zA-Z_]\w*\b|[{}()\[\];,.=+\-*\/%&|!<>?:~^]/gm;
    return tokenize(code, re, function (t, full, idx) {
      if (/^\/\//.test(t) || /^\/\*/.test(t)) return sp("com", t);
      if (/^\s*#/.test(t)) return sp("pre", t);
      if (t.charAt(0) === "\"" || t.charAt(0) === "'" || t.charAt(0) === "`") return sp("str", t);
      if (/^\d/.test(t)) return sp("num", t);
      if (/^[{}()\[\];,.=+\-*\/%&|!<>?:~^]$/.test(t)) return sp("op", t);
      if (CODE_KW[t]) return sp("kw", t);
      if (CODE_TYPE[t]) return sp("type", t);
      var after = full.slice(idx + t.length).match(/^\s*\(/);
      if (after) return sp("fn", t);
      return esc(t);
    });
  }

  function hlPython(code) {
    var re = /#[^\n]*|"""[\s\S]*?"""|'''[\s\S]*?'''|[rRfFbBuU]{0,2}"(?:\\.|[^"\\])*"|[rRfFbBuU]{0,2}'(?:\\.|[^'\\])*'|@[a-zA-Z_][\w.]*|\b\d+(?:\.\d+)?\b|\b[a-zA-Z_]\w*\b|[{}()\[\];,.=+\-*\/%&|!<>:~^@]/g;
    return tokenize(code, re, function (t, full, idx) {
      if (t.charAt(0) === "#") return sp("com", t);
      if (t.charAt(0) === "@") return sp("pre", t);
      if (/^[rRfFbBuU]{0,2}["']/.test(t)) return sp("str", t);
      if (/^\d/.test(t)) return sp("num", t);
      if (/^[{}()\[\];,.=+\-*\/%&|!<>:~^@]$/.test(t)) return sp("op", t);
      if (PY_KW[t]) return sp("kw", t);
      var after = full.slice(idx + t.length).match(/^\s*\(/);
      if (after) return sp("fn", t);
      return esc(t);
    });
  }

  function hlSql(code) {
    var re = /--[^\n]*|\/\*[\s\S]*?\*\/|'(?:''|\\.|[^'\\])*'|"(?:""|\\.|[^"\\])*"|\b\d+(?:\.\d+)?\b|\b[a-zA-Z_]\w*\b|[(),.;=*<>!+\-\/%]/g;
    return tokenize(code, re, function (t, full, idx) {
      if (/^--/.test(t) || /^\/\*/.test(t)) return sp("com", t);
      if (t.charAt(0) === "'" || t.charAt(0) === "\"") return sp("str", t);
      if (/^\d/.test(t)) return sp("num", t);
      if (/^[(),.;=*<>!+\-\/%]$/.test(t)) return sp("op", t);
      if (SQL_KW[t.toUpperCase()]) return sp("kw", t);
      var after = full.slice(idx + t.length).match(/^\s*\(/);
      if (after) return sp("fn", t);
      return esc(t);
    });
  }

  function hlShell(code) {
    var re = /#[^\n]*|"(?:\\.|[^"\\])*"|'[^']*'|\$\{[^}\n]+\}|\$[a-zA-Z_?@*#0-9]+|%[a-zA-Z_]\w*%|\|\||&&|>>|<<|[|><;\n]|\b\d{1,3}(?:\.\d{1,3}){3}(?:\/\d{1,2})?\b|\b\d+(?:\.\d+)?\b|--?[a-zA-Z0-9][a-zA-Z0-9-]*|\/[a-zA-Z0-9._\-\/]+|[a-zA-Z]:\\[a-zA-Z0-9._\-\\]+|[a-zA-Z_][a-zA-Z0-9_.-]*/g;
    var atCmd = true, out = "", last = 0, m;
    while ((m = re.exec(code)) !== null) {
      if (m.index > last) out += esc(code.slice(last, m.index));
      var t = m[0];
      var prevCh = m.index > 0 ? code.charAt(m.index - 1) : "\n";
      if (t === "\n") { out += "\n"; atCmd = true; }
      else if (t.charAt(0) === "#") { out += sp("com", t); atCmd = false; }
      else if (t.charAt(0) === "\"" || t.charAt(0) === "'") { out += sp("str", t); atCmd = false; }
      else if (t.charAt(0) === "$" || t.charAt(0) === "%") { out += sp("var", t); atCmd = false; }
      else if (/^(\|\||&&|>>|<<|[|><;])$/.test(t)) {
        out += sp("op", t);
        if (t === "|" || t === "&&" || t === "||" || t === ";") atCmd = true;
      } else if (/^\d/.test(t)) { out += sp("num", t); atCmd = false; }
      else if (t.charAt(0) === "-" && /\s/.test(prevCh)) { out += sp("attr", t); atCmd = false; }
      else if (t.charAt(0) === "/" || /^[a-zA-Z]:\\/.test(t)) { out += sp("str", t); atCmd = false; }
      else if (SHELL_KW[t]) { out += sp("kw", t); atCmd = (t === "sudo" || t === "do" || t === "then" || t === "else"); }
      else if (atCmd || SHELL_CMD[t]) { out += sp("fn", t); atCmd = false; }
      else { out += esc(t); atCmd = false; }
      last = re.lastIndex;
    }
    if (last < code.length) out += esc(code.slice(last));
    return out;
  }

  function detectLang(code, hint) {
    var h = String(hint || "").toLowerCase();
    if (/html/.test(h)) return "html";
    if (/css/.test(h)) return "css";
    if (/python|\bpy\b/.test(h)) return "py";
    if (/sql/.test(h)) return "sql";
    if (/bash|kali|shell|cmd|powershell|\bps\b/.test(h)) return "shell";
    if (/javascript|\bjs\b|\bc\+\+\b|\bcpp\b|java|\bc\b/.test(h)) return "clike";

    var c = String(code || "");
    if (/<!doctype\s+html|<\/?(html|head|body|div|main|script|style|section)\b/i.test(c)) return "html";
    if (/^\s*(SELECT|INSERT|UPDATE|DELETE|CREATE|DROP|ALTER)\b/im.test(c)) return "sql";
    if (/^\s*(def\s+\w+|import\s+\w+|from\s+\w+\s+import|print\s*\()/m.test(c)) return "py";
    if (/^\s*(#!\/bin\/|sudo\s+|nmap\s+|ls\s|cd\s|grep\s|cat\s|echo\s|curl\s|git\s)/m.test(c)) return "shell";
    if (/^\s*([.#][a-zA-Z_-][\w-]*|body|html|:root|@media)\s*\{/m.test(c) && !/function\s|int\s+main/.test(c)) return "css";
    return "clike";
  }

  function highlight(code, lang) {
    if (lang === "html") return hlHtml(code);
    if (lang === "css") return hlCssExact(code);
    if (lang === "py") return hlPython(code);
    if (lang === "sql") return hlSql(code);
    if (lang === "shell") return hlShell(code);
    return hlCLike(code);
  }

  function wrapLinesHtml(html) {
    var lines = String(html).split("\n");
    var open = [], out = [];
    for (var i = 0; i < lines.length; i++) {
      var ln = lines[i];
      var prefix = open.join("");
      var tags = ln.match(/<span class="[^"]*">|<\/span>/g) || [];
      for (var t = 0; t < tags.length; t++) {
        if (tags[t] === "</span>") open.pop();
        else open.push(tags[t]);
      }
      var suffix = "";
      for (var s = 0; s < open.length; s++) suffix += "</span>";
      out.push("<span class=\"bs-wl\">" + (ln === "" ? "\u200b" : (prefix + ln + suffix)) + "</span>");
    }
    return out.join("");
  }

  /* =========================================================
     2. PIXEL-LOCKED MIRROR OVERLAY (DESKTOP SCROLL + MOBILE WRAP)
     ========================================================= */
  var editors = [];

  function isMobileWrap(ed) {
    return ed.isMain && window.innerWidth <= 768;
  }

  function syncEditorMetrics(ed) {
    var cs = window.getComputedStyle(ed.ta);
    var p = ed.pre.style;
    p.fontFamily = cs.fontFamily;
    p.fontSize = cs.fontSize;
    p.fontWeight = cs.fontWeight;
    p.fontStyle = cs.fontStyle;
    p.fontVariant = cs.fontVariant;
    p.lineHeight = cs.lineHeight;
    p.letterSpacing = cs.letterSpacing;
    p.wordSpacing = cs.wordSpacing;
    p.textIndent = cs.textIndent;
    p.textAlign = cs.textAlign;
    p.tabSize = cs.tabSize || "4";
    p.paddingTop = cs.paddingTop;
    p.paddingRight = cs.paddingRight;
    p.paddingBottom = cs.paddingBottom;
    p.paddingLeft = cs.paddingLeft;
    p.borderTopWidth = cs.borderTopWidth;
    p.borderRightWidth = cs.borderRightWidth;
    p.borderBottomWidth = cs.borderBottomWidth;
    p.borderLeftWidth = cs.borderLeftWidth;

    var wrap = isMobileWrap(ed);
    if (wrap && ed.ta.clientWidth > 0) {
      p.setProperty("width", ed.ta.clientWidth + "px", "important");
      p.setProperty("right", "auto", "important");
    } else {
      p.removeProperty("width");
      p.removeProperty("right");
    }
    ed.lastSig = cs.fontSize + "|" + cs.lineHeight + "|" + cs.paddingLeft + "|" + cs.paddingTop + "|" + ed.ta.clientWidth + "|" + (wrap ? 1 : 0);
  }

  function syncLineNumberHeights(ed, wrapped) {
    if (!ed.isMain) return;
    var lnBox = document.getElementById("lineNumbers");
    if (!lnBox) return;
    var rows = lnBox.querySelectorAll(".ln-row");
    if (!rows || !rows.length) return;
    if (!wrapped) {
      if (ed.lnHeightsApplied) {
        for (var c = 0; c < rows.length; c++) rows[c].style.removeProperty("height");
        ed.lnHeightsApplied = false;
      }
      return;
    }
    var spans = ed.codeEl.querySelectorAll(".bs-wl");
    var n = Math.min(rows.length, spans.length);
    for (var i = 0; i < n; i++) {
      var h = spans[i].getBoundingClientRect().height;
      if (h > 0) rows[i].style.height = h + "px";
    }
    ed.lnHeightsApplied = true;
  }

  function renderEditor(ed, force) {
    var val = ed.ta.value || "";
    var badge = ed.isMain ? document.getElementById("langBadge") : null;
    var hint = ed.fixedLang || (badge ? badge.textContent : "");
    var lang = detectLang(val, hint);
    var wrap = isMobileWrap(ed);
    if (!force && val === ed.lastVal && lang === ed.lastLang && wrap === ed.lastWrap) {
      if (wrap) syncLineNumberHeights(ed, true);
      return;
    }
    ed.lastVal = val;
    ed.lastLang = lang;
    ed.lastWrap = wrap;

    var hl = highlight(val, lang);
    ed.codeEl.innerHTML = wrap ? wrapLinesHtml(hl) : (hl + "\n");
    ed.pre.scrollTop = ed.ta.scrollTop;
    ed.pre.scrollLeft = wrap ? 0 : ed.ta.scrollLeft;

    if (wrap) {
      requestAnimationFrame(function () { syncLineNumberHeights(ed, true); });
    } else {
      syncLineNumberHeights(ed, false);
    }
  }

  function attachCodeMirror(ta, isMain, fixedLang) {
    if (!ta || ta.getAttribute("data-bs-hl") === "1") return;
    if (ta.id === "notesArea" || ta.id === "stdinInput") return;
    var r = ta.getBoundingClientRect();
    if (!isMain && (r.width < 80 || r.height < 18)) return;

    var stage = document.createElement(isMain ? "div" : "span");
    if (isMain) {
      stage.id = "bs-hl-stage";
      stage.setAttribute("data-bs-editor", "1");
    } else {
      stage.className = "bs-term-hl-wrap";
      stage.setAttribute("data-bs-editor", "1");
      stage.style.display = ta.tagName === "TEXTAREA" ? "block" : "inline-block";
      stage.style.width = "100%";
    }

    var pre = document.createElement("pre");
    if (isMain) pre.id = "bs-hl-layer";
    else pre.className = "bs-term-hl-layer";
    pre.setAttribute("aria-hidden", "true");
    var codeEl = document.createElement("code");
    pre.appendChild(codeEl);

    ta.parentNode.insertBefore(stage, ta);
    stage.appendChild(pre);
    stage.appendChild(ta);
    ta.setAttribute("data-bs-hl", "1");
    ta.setAttribute("spellcheck", "false");
    ta.setAttribute("autocapitalize", "off");
    ta.setAttribute("autocorrect", "off");

    var ed = {
      ta: ta, stage: stage, pre: pre, codeEl: codeEl,
      isMain: !!isMain, fixedLang: fixedLang || "",
      lastVal: null, lastLang: null, lastWrap: null, lastSig: "",
      lnHeightsApplied: false
    };

    syncEditorMetrics(ed);
    renderEditor(ed, true);

    var syncScroll = function () {
      pre.scrollTop = ta.scrollTop;
      pre.scrollLeft = isMobileWrap(ed) ? 0 : ta.scrollLeft;
    };
    ta.addEventListener("input", function () { renderEditor(ed, false); syncScroll(); });
    ta.addEventListener("keyup", function () { syncScroll(); });
    ta.addEventListener("scroll", syncScroll);
    ta.addEventListener("change", function () { renderEditor(ed, false); syncScroll(); });
    ta.addEventListener("compositionend", function () { renderEditor(ed, true); syncScroll(); });
    if (window.ResizeObserver) {
      try {
        new ResizeObserver(function () {
          syncEditorMetrics(ed);
          renderEditor(ed, true);
          syncScroll();
        }).observe(ta);
      } catch (e) {}
    }
    editors.push(ed);
  }

  function scanCodeInputs() {
    var mainTa = document.getElementById("codeInput");
    if (mainTa) attachCodeMirror(mainTa, true, "");

    var inputs = document.querySelectorAll("input[type='text'], input:not([type]), textarea");
    for (var i = 0; i < inputs.length; i++) {
      var el = inputs[i];
      if (!el || el === mainTa || el.getAttribute("data-bs-hl") === "1") continue;
      if (el.id === "findQuery" || el.id === "replaceQuery" || el.id === "notesArea" || el.id === "stdinInput") continue;
      if (el.closest && el.closest("#findBar, #bs-p4-cs-bg, .bs-mnav-host")) continue;
      var ident = ((el.id || "") + " " + (typeof el.className === "string" ? el.className : "")).toLowerCase();
      var ph = (el.getAttribute("placeholder") || "").toLowerCase();
      if (/search|find|replace|note|comment|email|pass|name|title|filter|stdin/.test(ident + " " + ph)) continue;
      var isTerm = /term|cmd|shell|cli|bash|kali/.test(ident) ||
        /(type.*command|enter.*command|bash|kali|shell|try\s+help)/.test(ph);
      if (isTerm) {
        var cs = window.getComputedStyle(el);
        if (cs.display === "none" || cs.visibility === "hidden") continue;
        if (el.tagName === "INPUT" && el.parentElement && window.getComputedStyle(el.parentElement).display === "flex") continue;
        attachCodeMirror(el, false, "shell");
      }
    }
  }

  /* =========================================================
     3. PORTALED THEME LOGO SWITCHER (BODY-MOUNTED, CLICK-SAFE)
     ========================================================= */
  var themeWrapped = [];

  function findThemeSelects() {
    var out = [];
    var sels = document.querySelectorAll("#siteHeader select, header select, .topbar select, nav select");
    for (var i = 0; i < sels.length; i++) {
      var s = sels[i];
      if (!s || s.getAttribute("data-bs-th-done") === "1") continue;
      var ident = ((s.id || "") + " " + (s.name || "") + " " + (s.className || "") + " " + (s.getAttribute("aria-label") || "")).toLowerCase();
      var optTxt = "";
      for (var o = 0; o < s.options.length; o++) optTxt += " " + s.options[o].text + " " + s.options[o].value;
      if (/theme/.test(ident) || /crimson|cyan|emerald|matrix|violet|amber|stealth|neon|arctic/.test(optTxt.toLowerCase())) {
        out.push(s);
      }
    }
    return out;
  }

  function themeIconSvg(color) {
    return (
      "<svg viewBox=\"0 0 24 24\" fill=\"none\" aria-hidden=\"true\">" +
      "<circle cx=\"12\" cy=\"12\" r=\"9\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-dasharray=\"11 3.2\"/>" +
      "<circle cx=\"12\" cy=\"12\" r=\"4.4\" fill=\"" + color + "\"/>" +
      "<circle cx=\"12\" cy=\"3.2\" r=\"1.3\" fill=\"currentColor\"/>" +
      "</svg>"
    );
  }

  function closeAllThemeMenus() {
    for (var i = 0; i < themeWrapped.length; i++) {
      var tw = themeWrapped[i];
      tw.wrap.classList.remove("bs-th-open");
      tw.menu.classList.remove("bs-th-open");
      tw.btn.setAttribute("aria-expanded", "false");
    }
  }

  function positionThemeMenu(tw) {
    var r = tw.btn.getBoundingClientRect();
    var m = tw.menu;
    m.style.visibility = "hidden";
    m.classList.add("bs-th-open");

    var mw = m.offsetWidth || 180;
    var mh = m.offsetHeight || 220;
    var vw = window.innerWidth;
    var vh = window.innerHeight;

    var spaceBelow = vh - r.bottom;
    var top = (spaceBelow >= mh + 12) ? (r.bottom + 8) : Math.max(8, r.top - mh - 8);

    var left = r.right - mw;
    if (left < 8) left = r.left;
    left = Math.max(8, Math.min(vw - mw - 8, left));

    m.style.top = Math.round(top) + "px";
    m.style.left = Math.round(left) + "px";
    m.style.right = "auto";
    m.style.visibility = "visible";
  }

  function syncThemeUI(tw, forcePalette) {
    var sel = tw.sel;
    var activeVal = sel.value;
    var activeOpt = sel.options[sel.selectedIndex];
    var activeLabel = activeOpt ? (activeOpt.text || activeOpt.value) : activeVal;
    var dotColor = swatchForName(activeLabel + " " + activeVal);
    var stateKey = activeVal + "|" + activeLabel + "|" + dotColor;

    // Only rebuild button SVG if theme actually changed (prevents swallowing clicks!)
    if (tw.lastKey !== stateKey) {
      tw.lastKey = stateKey;
      tw.btn.innerHTML = themeIconSvg(dotColor);
      tw.btn.style.setProperty("color", dotColor, "important");
      tw.btn.title = "Theme: " + activeLabel + " (click to switch)";

      var btns = tw.menu.querySelectorAll("button.bs-th-opt");
      for (var i = 0; i < btns.length; i++) {
        btns[i].classList.toggle("bs-th-active", btns[i].getAttribute("data-val") === activeVal);
      }
    }
    applyPalette(activeLabel + " " + activeVal, !!forcePalette);
  }

  function wrapThemeSelect(sel) {
    sel.setAttribute("data-bs-th-done", "1");
    var wrap = document.createElement("div");
    wrap.className = "bs-th-wrap";

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "bs-th-trigger";
    btn.setAttribute("aria-label", "Switch site theme");
    btn.setAttribute("aria-haspopup", "menu");
    btn.setAttribute("aria-expanded", "false");

    var menu = document.createElement("div");
    menu.className = "bs-th-menu";
    menu.setAttribute("role", "menu");
    var head = document.createElement("div");
    head.className = "bs-th-head";
    head.textContent = "THEME";
    menu.appendChild(head);

    menu.addEventListener("click", function (ev) { ev.stopPropagation(); });

    for (var i = 0; i < sel.options.length; i++) {
      (function (opt) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "bs-th-opt";
        b.setAttribute("role", "menuitem");
        b.setAttribute("data-val", opt.value);
        var c = swatchForName(opt.text + " " + opt.value);
        b.style.setProperty("--bs-opt-c", c);
        b.innerHTML =
          "<span class=\"bs-th-dot\"></span>" +
          "<span class=\"bs-th-lbl\">" + esc(opt.text || opt.value) + "</span>" +
          "<span class=\"bs-th-chk\">&#10003;</span>";
        b.addEventListener("click", function (ev) {
          ev.preventDefault();
          ev.stopPropagation();
          sel.value = opt.value;
          try { sel.dispatchEvent(new Event("input", { bubbles: true })); } catch (e) {}
          try { sel.dispatchEvent(new Event("change", { bubbles: true })); } catch (e) {}
          closeAllThemeMenus();
          setTimeout(function () {
            for (var t = 0; t < themeWrapped.length; t++) syncThemeUI(themeWrapped[t], true);
          }, 30);
        });
        menu.appendChild(b);
      })(sel.options[i]);
    }

    var tw = { sel: sel, wrap: wrap, btn: btn, menu: menu, lastKey: "" };

    btn.addEventListener("click", function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      var willOpen = !menu.classList.contains("bs-th-open");
      closeAllThemeMenus();
      if (willOpen) {
        wrap.classList.add("bs-th-open");
        btn.setAttribute("aria-expanded", "true");
        positionThemeMenu(tw);
      }
    });

    sel.parentNode.insertBefore(wrap, sel);
    wrap.appendChild(btn);
    document.body.appendChild(menu);

    sel.classList.add("bs-th-native-hidden");
    sel.setAttribute("tabindex", "-1");
    sel.setAttribute("aria-hidden", "true");

    themeWrapped.push(tw);
    syncThemeUI(tw, false);
    sel.addEventListener("change", function () { syncThemeUI(tw, true); });
  }

  function initThemeSwitchers() {
    var sels = findThemeSelects();
    for (var i = 0; i < sels.length; i++) wrapThemeSelect(sels[i]);
    applyPalette("", false);
  }

  function boot() {
    initThemeSwitchers();
    scanCodeInputs();

    document.addEventListener("click", function (ev) {
      for (var i = 0; i < themeWrapped.length; i++) {
        var tw = themeWrapped[i];
        if (tw.wrap.contains(ev.target) || tw.menu.contains(ev.target)) return;
      }
      closeAllThemeMenus();
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") closeAllThemeMenus();
    });
    window.addEventListener("resize", function () {
      closeAllThemeMenus();
      for (var i = 0; i < editors.length; i++) {
        syncEditorMetrics(editors[i]);
        renderEditor(editors[i], true);
      }
    });
    window.addEventListener("scroll", function (ev) {
      for (var i = 0; i < themeWrapped.length; i++) {
        var m = themeWrapped[i].menu;
        if (m.classList.contains("bs-th-open") && !m.contains(ev.target)) {
          closeAllThemeMenus();
          break;
        }
      }
    }, true);

    // Watch ONLY data-theme (never style/class — prevents MutationObserver feedback loop)
    if (window.MutationObserver) {
      new MutationObserver(function () {
        for (var i = 0; i < themeWrapped.length; i++) syncThemeUI(themeWrapped[i], true);
        applyPalette("", true);
      }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    }

    // Light check for programmatic value/font/width changes (language buttons, + Web, A-/A+)
    setInterval(function () {
      for (var i = 0; i < editors.length; i++) {
        var ed = editors[i];
        var cs = window.getComputedStyle(ed.ta);
        var wrap = isMobileWrap(ed);
        var sig = cs.fontSize + "|" + cs.lineHeight + "|" + cs.paddingLeft + "|" + cs.paddingTop + "|" + ed.ta.clientWidth + "|" + (wrap ? 1 : 0);
        if (sig !== ed.lastSig) {
          syncEditorMetrics(ed);
          renderEditor(ed, true);
        } else {
          renderEditor(ed, false);
        }
      }
    }, 180);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { setTimeout(boot, 60); });
  } else {
    setTimeout(boot, 60);
  }
  window.addEventListener("load", function () {
    setTimeout(function () {
      initThemeSwitchers();
      scanCodeInputs();
      for (var i = 0; i < themeWrapped.length; i++) syncThemeUI(themeWrapped[i], false);
      for (var j = 0; j < editors.length; j++) { syncEditorMetrics(editors[j]); renderEditor(editors[j], true); }
    }, 220);
  });
})();