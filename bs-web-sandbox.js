/* BlackStroke v5.2 - Live HTML / CSS / JS Connected Sandbox (native UI match) */
(function () {
  "use strict";

  var STORAGE_KEY = "bs_web_sandbox_v1";
  var SCRIPT_CLOSE = "<" + "/script>";
  var STYLE_CLOSE = "<" + "/style>";

  var DEFAULT_FILES = {
    "index.html": [
      "<!DOCTYPE html>",
      "<html lang=\"en\">",
      "<head>",
      "  <meta charset=\"UTF-8\">",
      "  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">",
      "  <title>BlackStroke Web Lab</title>",
      "  <link rel=\"stylesheet\" href=\"style.css\">",
      "</head>",
      "<body>",
      "  <main class=\"card\">",
      "    <h1>BLACKSTROKE // WEB SANDBOX</h1>",
      "    <p>Edit <code>index.html</code>, <code>style.css</code>, and <code>script.js</code> — all three update live together.</p>",
      "    <button id=\"pingBtn\">Test Link</button>",
      "    <p id=\"status\">Waiting for click...</p>",
      "  </main>",
      "  <script src=\"script.js\">" + SCRIPT_CLOSE,
      "</body>",
      "</html>"
    ].join("\n"),
    "style.css": [
      "body {",
      "  margin: 0;",
      "  min-height: 100vh;",
      "  display: grid;",
      "  place-items: center;",
      "  font-family: 'Segoe UI', system-ui, sans-serif;",
      "  background: #0d111a;",
      "  color: #eef2f7;",
      "}",
      ".card {",
      "  width: min(90%, 420px);",
      "  padding: 20px 22px;",
      "  border: 1px solid rgba(255, 45, 85, 0.55);",
      "  border-radius: 10px;",
      "  background: rgba(20, 14, 24, 0.92);",
      "}",
      "h1 { margin: 0 0 8px; font-size: 1rem; letter-spacing: 0.08em; color: #ff5f7e; }",
      "p { margin: 8px 0; font-size: 0.9rem; color: #cbd5e1; }",
      "code { color: #fde68a; }",
      "button {",
      "  margin-top: 8px;",
      "  padding: 8px 14px;",
      "  border: 1px solid #ff2d55;",
      "  border-radius: 6px;",
      "  background: #ff2d55;",
      "  color: #fff;",
      "  font-weight: 700;",
      "  cursor: pointer;",
      "}"
    ].join("\n"),
    "script.js": [
      "console.log('Web Sandbox online: HTML + CSS + JS linked!');",
      "var count = 0;",
      "var btn = document.getElementById('pingBtn');",
      "var out = document.getElementById('status');",
      "if (btn && out) {",
      "  btn.addEventListener('click', function () {",
      "    count += 1;",
      "    out.textContent = 'JS linked OK — clicks: ' + count;",
      "    console.log('Button clicked #' + count);",
      "  });",
      "}"
    ].join("\n")
  };

  var state = {
    inited: false,
    active: false,
    view: "preview",
    autoRun: true,
    activeFile: "index.html",
    files: {},
    logs: [],
    runId: 0,
    debounce: null,
    suppressChange: false,
    savedHostCode: "",
    savedDetectedText: "",
    savedEngineText: "",
    hiddenConEls: [],
    hiddenDiagEls: [],
    tabObserver: null,
    parts: null,
    ui: null
  };

  function loadSavedFiles() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object" && Object.keys(parsed).length > 0) {
          return parsed;
        }
      }
    } catch (e) {}
    return {
      "index.html": DEFAULT_FILES["index.html"],
      "style.css": DEFAULT_FILES["style.css"],
      "script.js": DEFAULT_FILES["script.js"]
    };
  }

  function saveFiles() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state.files)); } catch (e) {}
  }

  function getExt(name) {
    var m = String(name || "").trim().toLowerCase().match(/\.([a-z0-9]+)$/);
    return m ? m[1] : "";
  }

  function normPath(p) {
    return String(p || "").trim().replace(/[?#].*$/, "").replace(/^\.\//, "").replace(/^\/+/, "").toLowerCase();
  }

  function escHtml(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function findCardByTitle(titleUpper) {
    var list = document.querySelectorAll(".card-title, h1, h2, h3, h4, span, div");
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (!el || el.children.length > 1) continue;
      var t = (el.textContent || "").replace(/\s+/g, " ").trim().toUpperCase();
      if (t !== titleUpper) continue;
      var card = el.closest ? el.closest(".card, section, article") : null;
      if (card && card !== document.body && card.getBoundingClientRect().width >= 160) {
        return { titleEl: el, card: card };
      }
      var cur = el.parentElement;
      for (var d = 0; d < 6 && cur && cur !== document.body; d++) {
        var r = cur.getBoundingClientRect();
        if (r.width >= 160 && r.height >= 80) return { titleEl: el, card: cur };
        cur = cur.parentElement;
      }
    }
    return null;
  }

  function directHeaderChild(card, titleEl) {
    var cur = titleEl;
    while (cur && cur.parentElement && cur.parentElement !== card) {
      cur = cur.parentElement;
    }
    return (cur && cur.parentElement === card) ? cur : null;
  }

  function findParts() {
    var ta = document.getElementById("codeInput");
    var edInfo = findCardByTitle("CODE EDITOR");
    var conInfo = findCardByTitle("LIVE OUTPUT CONSOLE");
    var diagInfo = findCardByTitle("STATIC DIAGNOSTICS");
    if (!ta || !edInfo || !conInfo) return null;

    var tabBar = document.getElementById("tabBar");
    var edWrap = ta.closest ? (ta.closest(".editor-wrap") || ta.parentElement) : ta.parentElement;
    var detectedPill = document.getElementById("langBadge");

    var conCard = conInfo.card;
    var conHeader = directHeaderChild(conCard, conInfo.titleEl) || conInfo.titleEl.parentElement;

    var engineBadge = null;
    var copyBtn = null;
    var conItems = (conHeader || conCard).querySelectorAll("span, div, button");
    for (var c = 0; c < conItems.length; c++) {
      var ci = conItems[c];
      if (ci.children.length > 1) continue;
      var ct = (ci.textContent || "").replace(/\s+/g, " ").trim();
      if (/ENGINE/i.test(ct) && !engineBadge) engineBadge = ci;
      if (/^Copy$/i.test(ct) && !copyBtn) copyBtn = ci;
    }
    var conCtrlBar = (copyBtn && copyBtn.parentElement) ? copyBtn.parentElement : (engineBadge ? engineBadge.parentElement : conHeader);

    var diagCard = diagInfo ? diagInfo.card : null;
    var diagHeader = (diagCard && diagInfo) ? (directHeaderChild(diagCard, diagInfo.titleEl) || diagInfo.titleEl.parentElement) : null;

    return {
      ta: ta,
      edCard: edInfo.card,
      edWrap: edWrap,
      tabBar: tabBar,
      detectedPill: detectedPill,
      conCard: conCard,
      conHeader: conHeader,
      conCtrlBar: conCtrlBar,
      engineBadge: engineBadge,
      diagCard: diagCard,
      diagHeader: diagHeader
    };
  }

  function injectStyles() {
    if (document.getElementById("bs-ws-style")) return;
    var st = document.createElement("style");
    st.id = "bs-ws-style";
    st.textContent =
      "/* Subtle native-matching controls */" +
      ".bs-ws-tab{display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:5px;border:1px solid rgba(255,255,255,.11);background:rgba(255,255,255,.03);color:#9ca3af;font-family:Consolas,'JetBrains Mono',ui-monospace,monospace;font-size:.74rem;font-weight:600;cursor:pointer;white-space:nowrap;line-height:1.3;transition:all .12s ease;}" +
      ".bs-ws-tab:hover{color:#f3f4f6;border-color:rgba(255,45,85,.45);background:rgba(255,45,85,.08);}" +
      ".bs-ws-tab.bs-ws-on{color:var(--accent-bright,#ff5f7e);border-color:rgba(255,45,85,.55);background:rgba(255,45,85,.13);}" +
      ".bs-ws-pill{display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border-radius:5px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.03);color:#cbd5e1;font-family:Consolas,'JetBrains Mono',ui-monospace,monospace;font-size:10px;font-weight:600;letter-spacing:.03em;cursor:pointer;white-space:nowrap;line-height:1.35;transition:all .12s ease;}" +
      ".bs-ws-pill:hover{border-color:rgba(255,45,85,.5);color:#fff;background:rgba(255,45,85,.10);}" +
      ".bs-ws-pill.bs-ws-on{border-color:var(--accent,#ff2d55);color:var(--accent-bright,#ff5f7e);background:rgba(255,45,85,.14);}" +
      ".bs-ws-badge{display:inline-flex;align-items:center;justify-content:center;min-width:13px;height:13px;padding:0 4px;border-radius:999px;background:#ef4444;color:#fff;font-size:9px;font-weight:700;margin-left:3px;}" +
      "#bs-ws-ctrl-group{display:none;align-items:center;gap:4px;flex-wrap:wrap;}" +
      "#bs-ws-ctrl-group.bs-ws-show{display:inline-flex;}" +
      "#bs-ws-tabs-bar{display:none;align-items:center;gap:6px;flex-wrap:wrap;}" +
      "#bs-ws-tabs-bar.bs-ws-show{display:flex;}" +
      "#bs-ws-launch-btn{margin-left:2px;}" +
      "/* Sibling live output panel (immune to host innerHTML writes) */" +
      "#bs-ws-output-panel{display:none;flex-direction:column;width:100%;min-height:240px;background:#070507;border:1px solid rgba(255,255,255,.08);border-radius:6px;overflow:hidden;box-sizing:border-box;}" +
      "#bs-ws-output-panel.bs-ws-show{display:flex;}" +
      "#bs-ws-preview-wrap{display:flex;width:100%;height:260px;min-height:240px;background:#ffffff;}" +
      "#bs-ws-preview-wrap.bs-ws-hide{display:none;}" +
      "#bs-ws-iframe{width:100%;height:100%;border:0;background:#ffffff;display:block;}" +
      "#bs-ws-console-wrap{display:none;flex-direction:column;width:100%;height:260px;min-height:240px;background:#060304;color:#e2e8f0;font-family:Consolas,'JetBrains Mono',ui-monospace,monospace;font-size:12px;}" +
      "#bs-ws-console-wrap.bs-ws-show{display:flex;}" +
      "#bs-ws-console-bar{display:flex;align-items:center;justify-content:space-between;padding:5px 10px;border-bottom:1px solid rgba(255,255,255,.09);font-size:10px;color:#94a3b8;}" +
      "#bs-ws-console-list{flex:1 1 auto;overflow-y:auto;padding:8px 10px;display:flex;flex-direction:column;gap:4px;}" +
      ".bs-ws-log{padding:4px 8px;border-radius:4px;border-left:2px solid #38bdf8;background:rgba(56,189,248,.07);white-space:pre-wrap;word-break:break-word;line-height:1.4;}" +
      ".bs-ws-log.warn{border-left-color:#fbbf24;background:rgba(251,191,36,.09);color:#fde68a;}" +
      ".bs-ws-log.error{border-left-color:#f87171;background:rgba(248,113,113,.11);color:#fecaca;}" +
      ".bs-ws-log.info{border-left-color:#a78bfa;background:rgba(167,139,250,.08);color:#ddd6fe;}" +
      ".bs-ws-log-empty{color:#64748b;font-style:italic;padding:6px 2px;}" +
      "/* Sibling diagnostics panel inside Static Diagnostics card */" +
      "#bs-ws-diag-panel{display:none;flex-direction:column;gap:8px;padding:4px 2px 6px;font-family:Consolas,'JetBrains Mono',ui-monospace,monospace;}" +
      "#bs-ws-diag-panel.bs-ws-show{display:flex;}" +
      ".bs-ws-dbar{width:100%;height:5px;border-radius:999px;background:rgba(255,255,255,.08);overflow:hidden;}" +
      ".bs-ws-dfill{height:100%;background:linear-gradient(90deg,var(--accent,#ff2d55),#fbbf24);transition:width .2s ease;}" +
      ".bs-ws-dstats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;}" +
      ".bs-ws-dstat{padding:6px 8px;border:1px solid rgba(255,255,255,.09);border-radius:5px;background:rgba(255,255,255,.02);}" +
      ".bs-ws-dstat span{display:block;font-size:9px;color:#94a3b8;letter-spacing:.08em;}" +
      ".bs-ws-dstat strong{font-size:15px;color:#f3f4f6;}" +
      ".bs-ws-dlist{display:flex;flex-direction:column;gap:4px;font-size:11px;max-height:140px;overflow-y:auto;}" +
      ".bs-ws-ditem{padding:4px 8px;border-radius:4px;border-left:2px solid #22c55e;background:rgba(34,197,94,.08);color:#bbf7d0;line-height:1.35;}" +
      ".bs-ws-ditem.err{border-left-color:#ef4444;background:rgba(239,68,68,.10);color:#fecaca;}" +
      ".bs-ws-ditem.warn{border-left-color:#f59e0b;background:rgba(245,158,11,.10);color:#fde68a;}" +
      ".bs-ws-ditem.sec{border-left-color:#fb7185;background:rgba(244,63,94,.14);color:#ffe4e6;}" +
      "[data-bs-ws-hidden='1']{display:none !important;}";
    (document.head || document.documentElement).appendChild(st);
  }

  function getCode() {
    return (state.parts && state.parts.ta) ? state.parts.ta.value : "";
  }

  function setCode(val, triggerHostSync) {
    if (!state.parts || !state.parts.ta) return;
    state.suppressChange = true;
    try {
      state.parts.ta.value = val;
      if (triggerHostSync) {
        try { state.parts.ta.dispatchEvent(new Event("input", { bubbles: true })); } catch (e) {}
      }
    } finally {
      setTimeout(function () {
        state.suppressChange = false;
        if (state.active) updateBadges();
      }, 40);
      setTimeout(function () {
        if (state.active) updateBadges();
      }, 160);
    }
  }

  function updateBadges() {
    if (!state.parts || !state.active) return;
    var ext = getExt(state.activeFile);
    if (state.parts.detectedPill) {
      var label = ext === "css" ? "CSS (WEB)" : (ext === "js" ? "JS (WEB)" : "HTML (WEB)");
      state.parts.detectedPill.textContent = "Detected: " + label;
    }
    if (state.parts.engineBadge) {
      state.parts.engineBadge.textContent = "LIVE WEB ENGINE";
    }
  }

  function ensureNativeLaunchBtn() {
    if (!state.parts || !state.parts.tabBar) return;
    var tb = state.parts.tabBar;
    if (tb.querySelector("#bs-ws-launch-btn")) return;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.id = "bs-ws-launch-btn";
    btn.className = "ed-tab-add";
    btn.title = "Open linked HTML + CSS + JS live sandbox";
    btn.textContent = "+ Web";
    btn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      enterWebMode();
    });
    tb.appendChild(btn);
  }

  function toggleSiblings(card, headerEl, panelEl, hideHost) {
    if (!card) return;
    var kids = card.children;
    for (var i = 0; i < kids.length; i++) {
      var el = kids[i];
      if (!el || el === headerEl || el === panelEl) continue;
      if (hideHost) {
        el.setAttribute("data-bs-ws-hidden", "1");
      } else {
        el.removeAttribute("data-bs-ws-hidden");
      }
    }
  }

  function renderTabs() {
    if (!state.ui || !state.ui.tabsBar || !state.parts) return;
    var bar = state.ui.tabsBar;
    bar.innerHTML = "";
    if (!state.active) {
      bar.classList.remove("bs-ws-show");
      if (state.parts.tabBar) state.parts.tabBar.removeAttribute("data-bs-ws-hidden");
      ensureNativeLaunchBtn();
      return;
    }

    // Hide host #tabBar (main.cpp / + New) while editing HTML/CSS/JS
    if (state.parts.tabBar) state.parts.tabBar.setAttribute("data-bs-ws-hidden", "1");
    bar.className = state.parts.tabBar && state.parts.tabBar.className ? state.parts.tabBar.className : "tab-bar";
    bar.classList.add("bs-ws-show");

    var names = Object.keys(state.files);
    for (var i = 0; i < names.length; i++) {
      (function (name) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "bs-ws-tab" + (state.activeFile === name ? " bs-ws-on" : "");
        b.textContent = name;
        b.addEventListener("click", function () {
          state.files[state.activeFile] = getCode();
          saveFiles();
          state.activeFile = name;
          setCode(state.files[name] || "", true);
          renderTabs();
          updateBadges();
          runDiagnostics();
        });
        bar.appendChild(b);
      })(names[i]);
    }

    var closeB = document.createElement("button");
    closeB.type = "button";
    closeB.className = "ed-tab-add";
    closeB.style.marginLeft = "auto";
    closeB.title = "Return to C/C++/Python tabs";
    closeB.textContent = "× Back";
    closeB.addEventListener("click", function () { exitWebMode(); });
    bar.appendChild(closeB);
  }

  function renderConsole() {
    if (!state.ui) return;
    var list = state.ui.consoleList;
    list.innerHTML = "";
    var errCount = 0;
    for (var i = 0; i < state.logs.length; i++) {
      var item = state.logs[i];
      if (item.level === "error" || item.level === "warn") errCount++;
      var div = document.createElement("div");
      div.className = "bs-ws-log " + (item.level || "log");
      div.textContent = "[" + (item.level || "log").toUpperCase() + "] " + item.text;
      list.appendChild(div);
    }
    if (state.logs.length === 0) {
      var emp = document.createElement("div");
      emp.className = "bs-ws-log-empty";
      emp.textContent = "Console ready — console.log(), warnings, and runtime errors appear here.";
      list.appendChild(emp);
    }
    state.ui.consoleBtn.innerHTML = "Console" + (errCount > 0 ? "<span class='bs-ws-badge'>" + errCount + "</span>" : "");
    list.scrollTop = list.scrollHeight;
  }

  function setView(v) {
    state.view = v;
    if (!state.ui) return;
    if (v === "console") {
      state.ui.previewWrap.classList.add("bs-ws-hide");
      state.ui.consoleWrap.classList.add("bs-ws-show");
      state.ui.previewBtn.classList.remove("bs-ws-on");
      state.ui.consoleBtn.classList.add("bs-ws-on");
    } else {
      state.ui.previewWrap.classList.remove("bs-ws-hide");
      state.ui.consoleWrap.classList.remove("bs-ws-show");
      state.ui.previewBtn.classList.add("bs-ws-on");
      state.ui.consoleBtn.classList.remove("bs-ws-on");
    }
  }

  function stripHtmlCommentsAndCode(h) {
    return String(h || "")
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(new RegExp("<script\\b[^>]*>[\\s\\S]*?" + SCRIPT_CLOSE, "gi"), "")
      .replace(new RegExp("<style\\b[^>]*>[\\s\\S]*?" + STYLE_CLOSE, "gi"), "");
  }

  function runDiagnostics() {
    var html = state.files["index.html"] || "";
    var activeExt = getExt(state.activeFile);
    if (activeExt === "html" || activeExt === "htm") html = state.files[state.activeFile] || html;

    var allNames = Object.keys(state.files);
    var normMap = {};
    for (var n = 0; n < allNames.length; n++) normMap[normPath(allNames[n])] = allNames[n];

    var errors = [];
    var warnings = [];
    var secFlags = [];

    if (html) {
      if (!/<!doctype\s+html/i.test(html)) warnings.push("HTML: Missing <!DOCTYPE html> declaration.");
      var stripped = stripHtmlCommentsAndCode(html);
      var voidTags = { area:1, base:1, br:1, col:1, embed:1, hr:1, img:1, input:1, link:1, meta:1, param:1, source:1, track:1, wbr:1 };
      var stack = [];
      var tagRe = /<\/?([a-zA-Z][a-zA-Z0-9-]*)\b[^>]*\/?>/g;
      var tm;
      while ((tm = tagRe.exec(stripped)) !== null) {
        var full = tm[0];
        var tn = tm[1].toLowerCase();
        if (voidTags[tn] || /\/>$/.test(full)) continue;
        if (full.charAt(1) === "/") {
          if (stack.length && stack[stack.length - 1] === tn) stack.pop();
          else if (stack.indexOf(tn) >= 0) {
            errors.push("HTML: Mismatched closing </" + tn + "> tag.");
            while (stack.length && stack.pop() !== tn) {}
          } else errors.push("HTML: Stray closing </" + tn + "> tag.");
        } else stack.push(tn);
      }
      if (stack.length > 0) errors.push("HTML: Unclosed tag(s): <" + stack.slice(-3).join(">, <") + ">.");

      var linkRe = /<link\b[^>]*href=["']([^"']+)["'][^>]*>/gi;
      var lm;
      while ((lm = linkRe.exec(html)) !== null) {
        var href = lm[1].trim();
        if (/^(https?:|data:|\/\/)/i.test(href)) {
          if (/^http:\/\//i.test(href) && !/localhost|127\.0\.0\.1/i.test(href)) secFlags.push("SEC: Plain HTTP stylesheet (" + href + ").");
          continue;
        }
        var nh = normPath(href);
        if (nh && getExt(nh) === "css" && !normMap[nh]) warnings.push("LINK: Stylesheet \"" + href + "\" not found in tabs.");
      }

      var scRe = /<script\b[^>]*src=["']([^"']+)["'][^>]*>/gi;
      var sm;
      while ((sm = scRe.exec(html)) !== null) {
        var src = sm[1].trim();
        if (/^(https?:|data:|\/\/)/i.test(src)) {
          if (/^http:\/\//i.test(src) && !/localhost|127\.0\.0\.1/i.test(src)) secFlags.push("SEC: Plain HTTP script (" + src + ").");
          continue;
        }
        var ns = normPath(src);
        if (ns && getExt(ns) === "js" && !normMap[ns]) warnings.push("LINK: Script \"" + src + "\" not found in tabs.");
      }

      for (var u = 0; u < allNames.length; u++) {
        var fn = allNames[u];
        var fExt = getExt(fn);
        if ((fExt === "css" || fExt === "js") && html.toLowerCase().indexOf(fn.toLowerCase()) < 0) {
          warnings.push("LINK: \"" + fn + "\" is open but not linked in HTML.");
        }
      }

      if (/\bon(click|error|load|mouseover|mouseenter|focus|blur|submit|change|input|keyup|keydown)\s*=/i.test(html)) {
        secFlags.push("SEC: Inline event handler detected (prefer addEventListener).");
      }
      if (/javascript\s*:/i.test(html)) secFlags.push("SEC: javascript: URI detected (XSS risk).");
      if (/<a\b[^>]*target=["']_blank["'](?![^>]*rel=["'][^"']*noopener)/i.test(html)) secFlags.push("SEC: target=\"_blank\" without rel=\"noopener\".");
      if (/<img\b(?![^>]*\balt=)/i.test(html)) warnings.push("HTML: <img> missing alt attribute.");
    }

    for (var ci = 0; ci < allNames.length; ci++) {
      var cn = allNames[ci];
      if (getExt(cn) !== "css") continue;
      var cssText = (state.files[cn] || "").replace(/\/\*[\s\S]*?\*\//g, "");
      var op = (cssText.match(/\{/g) || []).length;
      var cl = (cssText.match(/\}/g) || []).length;
      if (op !== cl) errors.push("CSS (" + cn + "): Unbalanced braces (" + op + " '{' vs " + cl + " '}').");
    }

    for (var ji = 0; ji < allNames.length; ji++) {
      var jn = allNames[ji];
      if (getExt(jn) !== "js") continue;
      var jsText = state.files[jn] || "";
      if (jsText.trim() && !/^\s*(import|export)\b/m.test(jsText)) {
        try { new Function(jsText); } catch (je) { errors.push("JS (" + jn + "): " + je.message); }
      }
      if (/\.(innerHTML|outerHTML)\s*=/.test(jsText) || /\bdocument\.write\s*\(/.test(jsText)) {
        secFlags.push("SEC (" + jn + "): DOM XSS sink (innerHTML / outerHTML / document.write).");
      }
      if (/\beval\s*\(|\bnew\s+Function\s*\(/.test(jsText)) {
        secFlags.push("SEC (" + jn + "): Dynamic code execution (eval / new Function).");
      }
    }

    if (!state.ui || !state.ui.diagPanel) return;
    var activeCode = state.files[state.activeFile] || "";
    var lineCount = activeCode ? activeCode.split("\n").length : 0;
    var score = Math.max(0, 100 - errors.length * 25 - warnings.length * 10 - secFlags.length * 8);
    var items = [];
    for (var e = 0; e < errors.length; e++) items.push("<div class='bs-ws-ditem err'>" + escHtml(errors[e]) + "</div>");
    for (var w = 0; w < warnings.length; w++) items.push("<div class='bs-ws-ditem warn'>" + escHtml(warnings[w]) + "</div>");
    for (var s = 0; s < secFlags.length; s++) items.push("<div class='bs-ws-ditem sec'>" + escHtml(secFlags[s]) + "</div>");
    if (items.length === 0) items.push("<div class='bs-ws-ditem'>Clean Pass — HTML, CSS &amp; JS linked cleanly.</div>");

    state.ui.diagPanel.innerHTML =
      "<div class='bs-ws-dbar'><div class='bs-ws-dfill' style='width:" + score + "%'></div></div>" +
      "<div class='bs-ws-dstats'>" +
        "<div class='bs-ws-dstat'><span>ERRORS</span><strong>" + errors.length + "</strong></div>" +
        "<div class='bs-ws-dstat'><span>WARNINGS</span><strong>" + (warnings.length + secFlags.length) + "</strong></div>" +
        "<div class='bs-ws-dstat'><span>LINES</span><strong>" + lineCount + "</strong></div>" +
      "</div>" +
      "<div class='bs-ws-dlist'>" + items.join("") + "</div>";
  }

  function buildSrcdoc(runId) {
    var htmlKey = "index.html";
    if (getExt(state.activeFile) === "html" || getExt(state.activeFile) === "htm") htmlKey = state.activeFile;
    var html = state.files[htmlKey] || "<!DOCTYPE html><html><head><meta charset='UTF-8'></head><body>No index.html found.</body></html>";

    var normMap = {};
    var names = Object.keys(state.files);
    for (var n = 0; n < names.length; n++) normMap[normPath(names[n])] = names[n];

    html = html.replace(/<link\b[^>]*href=["']([^"']+)["'][^>]*>/gi, function (match, href) {
      if (!/stylesheet/i.test(match) && getExt(href) !== "css") return match;
      var k = normMap[normPath(href)];
      return k ? ("<style data-bs-file=\"" + k + "\">\n" + (state.files[k] || "") + "\n" + STYLE_CLOSE) : match;
    });

    var scTagRe = new RegExp("<script\\b[^>]*src=[\"']([^\"']+)[\"'][^>]*>\\s*" + SCRIPT_CLOSE, "gi");
    html = html.replace(scTagRe, function (match, src) {
      var k = normMap[normPath(src)];
      if (!k) return match;
      var safeJs = String(state.files[k] || "").replace(new RegExp("<" + "\\/script", "gi"), "<\\/script");
      return "<script data-bs-file=\"" + k + "\">\n" + safeJs + "\n" + SCRIPT_CLOSE;
    });

    var bridge =
      "<script>(function(){var rid=" + runId + ";" +
      "function fmt(a){try{if(a instanceof Error)return a.name+': '+a.message;if(typeof a==='object'&&a!==null)return JSON.stringify(a);return String(a);}catch(e){return String(a);}}" +
      "function send(lv,args){var arr=[];for(var i=0;i<args.length;i++)arr.push(fmt(args[i]));try{parent.postMessage({__bsWebLog:true,runId:rid,level:lv,text:arr.join(' ')},'*');}catch(e){}}" +
      "['log','info','warn','error'].forEach(function(lv){var o=console[lv];console[lv]=function(){send(lv,arguments);try{if(o)o.apply(console,arguments);}catch(e){}};});" +
      "console.clear=function(){send('clear',[]);};" +
      "window.addEventListener('error',function(e){send('error',[e.message+(e.lineno?' (line '+e.lineno+')':'')]);});" +
      "window.addEventListener('unhandledrejection',function(e){send('error',['Unhandled Promise Rejection: '+fmt(e.reason)]);});" +
      "})();" + SCRIPT_CLOSE;

    if (/<head[^>]*>/i.test(html)) html = html.replace(/(<head[^>]*>)/i, "$1\n" + bridge);
    else if (/<html[^>]*>/i.test(html)) html = html.replace(/(<html[^>]*>)/i, "$1<head>" + bridge + "</head>");
    else html = bridge + "\n" + html;
    return html;
  }

  function runPreview() {
    if (!state.active || !state.ui) return;
    state.files[state.activeFile] = getCode();
    saveFiles();
    state.runId += 1;
    state.logs = [];
    renderConsole();
    runDiagnostics();
    updateBadges();
    state.ui.iframe.srcdoc = buildSrcdoc(state.runId);
  }

  function scheduleRun() {
    if (!state.active) return;
    state.files[state.activeFile] = getCode();
    saveFiles();
    runDiagnostics();
    setTimeout(updateBadges, 50);
    if (!state.autoRun) return;
    clearTimeout(state.debounce);
    state.debounce = setTimeout(runPreview, 240);
  }

  function enterWebMode() {
    if (!state.inited || !state.parts) return;
    if (!state.active) {
      state.savedHostCode = getCode();
      state.savedDetectedText = state.parts.detectedPill ? state.parts.detectedPill.textContent : "";
      state.savedEngineText = state.parts.engineBadge ? state.parts.engineBadge.textContent : "";
    }
    state.active = true;
    state.activeFile = state.activeFile || "index.html";
    if (typeof state.files[state.activeFile] !== "string") state.files[state.activeFile] = DEFAULT_FILES["index.html"];

    // Swap sibling console & diagnostics panels (immune to host innerHTML writes)
    toggleSiblings(state.parts.conCard, state.parts.conHeader, state.ui.outPanel, true);
    state.ui.outPanel.classList.add("bs-ws-show");
    state.ui.ctrlGroup.classList.add("bs-ws-show");
    if (state.parts.diagCard && state.ui.diagPanel) {
      toggleSiblings(state.parts.diagCard, state.parts.diagHeader, state.ui.diagPanel, true);
      state.ui.diagPanel.classList.add("bs-ws-show");
    }

    setCode(state.files[state.activeFile], true);
    renderTabs();
    setView(state.view);
    runPreview();
  }

  function exitWebMode() {
    if (!state.active) return;
    state.files[state.activeFile] = getCode();
    saveFiles();
    state.active = false;

    state.ui.outPanel.classList.remove("bs-ws-show");
    state.ui.ctrlGroup.classList.remove("bs-ws-show");
    toggleSiblings(state.parts.conCard, state.parts.conHeader, state.ui.outPanel, false);
    if (state.parts.diagCard && state.ui.diagPanel) {
      state.ui.diagPanel.classList.remove("bs-ws-show");
      toggleSiblings(state.parts.diagCard, state.parts.diagHeader, state.ui.diagPanel, false);
    }

    renderTabs();
    setCode(state.savedHostCode, true);
    if (state.parts.detectedPill && state.savedDetectedText) state.parts.detectedPill.textContent = state.savedDetectedText;
    if (state.parts.engineBadge && state.savedEngineText) state.parts.engineBadge.textContent = state.savedEngineText;
  }

  function mountUI(parts) {
    injectStyles();
    state.parts = parts;
    state.files = loadSavedFiles();

    // Native + Web tab button inside #tabBar (survives addTab innerHTML re-renders)
    ensureNativeLaunchBtn();
    if (parts.tabBar && window.MutationObserver) {
      state.tabObserver = new MutationObserver(function () {
        if (!state.active) ensureNativeLaunchBtn();
      });
      state.tabObserver.observe(parts.tabBar, { childList: true });
    }

    // Dedicated Web tab bar that replaces #tabBar while Web Mode is active
    var tabsBar = document.createElement("div");
    tabsBar.id = "bs-ws-tabs-bar";
    if (parts.tabBar && parts.tabBar.parentElement) {
      parts.tabBar.parentElement.insertBefore(tabsBar, parts.tabBar.nextSibling);
    } else if (parts.edWrap && parts.edWrap.parentElement) {
      parts.edWrap.parentElement.insertBefore(tabsBar, parts.edWrap);
    }

    // Subtle console header pills (matching Copy / + stdin)
    var ctrlGroup = document.createElement("span");
    ctrlGroup.id = "bs-ws-ctrl-group";

    var previewBtn = document.createElement("button");
    previewBtn.type = "button";
    previewBtn.className = "bs-ws-pill bs-ws-on";
    previewBtn.textContent = "Preview";
    previewBtn.addEventListener("click", function () { setView("preview"); });

    var consoleBtn = document.createElement("button");
    consoleBtn.type = "button";
    consoleBtn.className = "bs-ws-pill";
    consoleBtn.textContent = "Console";
    consoleBtn.addEventListener("click", function () { setView("console"); });

    var autoBtn = document.createElement("button");
    autoBtn.type = "button";
    autoBtn.className = "bs-ws-pill bs-ws-on";
    autoBtn.textContent = "Auto";
    autoBtn.addEventListener("click", function () {
      state.autoRun = !state.autoRun;
      autoBtn.classList.toggle("bs-ws-on", state.autoRun);
      if (state.autoRun) runPreview();
    });

    var runBtn = document.createElement("button");
    runBtn.type = "button";
    runBtn.className = "bs-ws-pill";
    runBtn.textContent = "Run";
    runBtn.addEventListener("click", runPreview);

    ctrlGroup.appendChild(previewBtn);
    ctrlGroup.appendChild(consoleBtn);
    ctrlGroup.appendChild(autoBtn);
    ctrlGroup.appendChild(runBtn);
    if (parts.conCtrlBar) {
      parts.conCtrlBar.insertBefore(ctrlGroup, parts.conCtrlBar.firstChild);
    }

    // Sibling output panel appended directly inside conCard (never inside host innerHTML box!)
    var outPanel = document.createElement("div");
    outPanel.id = "bs-ws-output-panel";

    var previewWrap = document.createElement("div");
    previewWrap.id = "bs-ws-preview-wrap";
    var iframe = document.createElement("iframe");
    iframe.id = "bs-ws-iframe";
    iframe.setAttribute("sandbox", "allow-scripts allow-forms");
    iframe.setAttribute("title", "Live HTML/CSS/JS Preview");
    previewWrap.appendChild(iframe);

    var consoleWrap = document.createElement("div");
    consoleWrap.id = "bs-ws-console-wrap";
    var consoleBar = document.createElement("div");
    consoleBar.id = "bs-ws-console-bar";
    consoleBar.innerHTML = "<span>BROWSER CONSOLE (ISOLATED SANDBOX)</span>";
    var clearBtn = document.createElement("button");
    clearBtn.type = "button";
    clearBtn.className = "bs-ws-pill";
    clearBtn.textContent = "Clear";
    clearBtn.addEventListener("click", function () { state.logs = []; renderConsole(); });
    consoleBar.appendChild(clearBtn);
    var consoleList = document.createElement("div");
    consoleList.id = "bs-ws-console-list";
    consoleWrap.appendChild(consoleBar);
    consoleWrap.appendChild(consoleList);

    outPanel.appendChild(previewWrap);
    outPanel.appendChild(consoleWrap);
    parts.conCard.appendChild(outPanel);

    // Sibling diagnostics panel inside Static Diagnostics card
    var diagPanel = null;
    if (parts.diagCard) {
      diagPanel = document.createElement("div");
      diagPanel.id = "bs-ws-diag-panel";
      parts.diagCard.appendChild(diagPanel);
    }

    parts.ta.addEventListener("input", function () {
      if (!state.suppressChange && state.active) scheduleRun();
    });
    parts.ta.addEventListener("compositionend", function () {
      if (!state.suppressChange && state.active) scheduleRun();
    });

    window.addEventListener("message", function (ev) {
      if (!state.active || !ev || ev.source !== iframe.contentWindow) return;
      var d = ev.data;
      if (!d || !d.__bsWebLog || d.runId !== state.runId) return;
      if (d.level === "clear") state.logs = [];
      else {
        state.logs.push({ level: d.level || "log", text: String(d.text || "") });
        if (state.logs.length > 200) state.logs.shift();
      }
      renderConsole();
    });

    state.ui = {
      tabsBar: tabsBar,
      ctrlGroup: ctrlGroup,
      previewBtn: previewBtn,
      consoleBtn: consoleBtn,
      autoBtn: autoBtn,
      runBtn: runBtn,
      outPanel: outPanel,
      previewWrap: previewWrap,
      iframe: iframe,
      consoleWrap: consoleWrap,
      consoleList: consoleList,
      diagPanel: diagPanel
    };
    state.inited = true;
    window.__bsWebSandbox = {
      open: enterWebMode,
      close: exitWebMode,
      run: runPreview,
      files: state.files
    };
  }

  function tryInit(attempt) {
    if (state.inited) return;
    var parts = findParts();
    if (parts) {
      mountUI(parts);
      return;
    }
    if ((attempt || 0) < 12) {
      setTimeout(function () { tryInit((attempt || 0) + 1); }, 250);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { tryInit(0); });
  } else {
    tryInit(0);
  }
  window.addEventListener("load", function () { tryInit(0); });
})();