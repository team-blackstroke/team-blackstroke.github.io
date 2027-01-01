/* BlackStroke v5.4.1 - Clean Console Header + Share, Export, Import & Preview Suite */
(function () {
  "use strict";

  var WEB_STORAGE_KEY = "bs_web_sandbox_v1";
  var SCRIPT_CLOSE = "<" + "/script>";
  var STYLE_CLOSE = "<" + "/style>";
  var MAX_IMPORT_BYTES = 512 * 1024;
  var MAX_SHARE_FILES = 10;
  var MAX_SHARE_CHARS = 200000;

  var ICON = {
    share: "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"18\" cy=\"5\" r=\"3\"/><circle cx=\"6\" cy=\"12\" r=\"3\"/><circle cx=\"18\" cy=\"19\" r=\"3\"/><line x1=\"8.59\" y1=\"13.51\" x2=\"15.42\" y2=\"17.49\"/><line x1=\"15.41\" y1=\"6.51\" x2=\"8.59\" y2=\"10.49\"/></svg>",
    export: "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\"/><polyline points=\"7 10 12 15 17 10\"/><line x1=\"12\" y1=\"15\" x2=\"12\" y2=\"3\"/></svg>",
    import: "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\"/><polyline points=\"17 8 12 3 7 8\"/><line x1=\"12\" y1=\"3\" x2=\"12\" y2=\"15\"/></svg>",
    popout: "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6\"/><polyline points=\"15 3 21 3 21 9\"/><line x1=\"10\" y1=\"14\" x2=\"21\" y2=\"3\"/></svg>",
    expand: "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><polyline points=\"15 3 21 3 21 9\"/><polyline points=\"9 21 3 21 3 15\"/><line x1=\"21\" y1=\"3\" x2=\"14\" y2=\"10\"/><line x1=\"3\" y1=\"21\" x2=\"10\" y2=\"14\"/></svg>",
    shrink: "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><polyline points=\"4 14 10 14 10 20\"/><polyline points=\"20 10 14 10 14 4\"/><line x1=\"14\" y1=\"10\" x2=\"21\" y2=\"3\"/><line x1=\"3\" y1=\"21\" x2=\"10\" y2=\"14\"/></svg>"
  };

  var st = {
    inited: false,
    mobileView: false,
    fullscreen: false,
    portaled: false,
    portalAnchor: null,
    lastLoadedHash: "",
    customCodeName: "",
    savedHostPctText: null,
    savedHostPctColor: "",
    wasWebActive: null,
    toastTimer: null,
    shareFlashTimer: null,
    parts: null,
    ui: null
  };

  function escHtml(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function escAttr(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function normPath(p) {
    return String(p || "").trim().replace(/[?#].*$/, "").replace(/^\.\//, "").replace(/^\/+/, "").toLowerCase();
  }

  function getExt(name) {
    var m = String(name || "").trim().toLowerCase().match(/\.([a-z0-9]+)$/);
    return m ? m[1] : "";
  }

  function sanitizeFilename(name, fallback) {
    var clean = String(name || "")
      .replace(/^.*[\\\/]/, "")
      .replace(/[\x00-\x1f<>:"|?*]/g, "")
      .replace(/^\.+/, "")
      .trim();
    if (!clean || clean === "." || clean === "..") return fallback || "snippet.txt";
    return clean.slice(0, 60);
  }

  function detectCodeExt(langText, code) {
    var l = String(langText || "").toLowerCase();
    if (/c\+\+|cpp/.test(l)) return "cpp";
    if (/\bc\b/.test(l) && !/css/.test(l)) return "c";
    if (/python|\bpy\b/.test(l)) return "py";
    if (/javascript|\bjs\b/.test(l)) return "js";
    if (/\bjava\b/.test(l)) return "java";
    if (/sql/.test(l)) return "sql";
    if (/bash|kali|shell|powershell/.test(l)) return "sh";
    if (/html/.test(l)) return "html";
    if (/css/.test(l)) return "css";

    var c = String(code || "");
    if (/<!doctype\s+html|<\/?(html|head|body|div)\b/i.test(c)) return "html";
    if (/#include\s*<iostream>|\bstd::cout\b|\bcout\s*<</.test(c)) return "cpp";
    if (/#include\s*<stdio\.h>|\bprintf\s*\(/.test(c)) return "c";
    if (/^\s*(def\s+\w+|import\s+\w+|print\s*\()/m.test(c)) return "py";
    if (/\bpublic\s+class\b|\bSystem\.out\.print/.test(c)) return "java";
    if (/\bconsole\.log\s*\(|\bdocument\.getElementById/.test(c)) return "js";
    if (/^\s*(SELECT|INSERT|UPDATE|DELETE|CREATE)\b/im.test(c)) return "sql";
    if (/^#!\/bin\//.test(c)) return "sh";
    return "txt";
  }

  function isWebActive() {
    var op = document.getElementById("bs-ws-output-panel");
    return !!(op && op.classList.contains("bs-ws-show"));
  }

  function getActiveWebFile(filesMap) {
    var onBtn = document.querySelector("#bs-ws-tabs-bar .bs-ws-tab.bs-ws-on");
    if (onBtn) {
      var n = (onBtn.textContent || "").trim();
      if (n && typeof filesMap[n] === "string") return n;
    }
    return filesMap["index.html"] !== undefined ? "index.html" : (Object.keys(filesMap)[0] || "index.html");
  }

  function getCurrentWebFiles() {
    var ws = window.__bsWebSandbox;
    var out = {};
    if (ws && ws.files && typeof ws.files === "object") {
      var keys = Object.keys(ws.files);
      for (var i = 0; i < keys.length; i++) out[keys[i]] = String(ws.files[keys[i]] || "");
    } else {
      try {
        var raw = localStorage.getItem(WEB_STORAGE_KEY);
        if (raw) {
          var p = JSON.parse(raw);
          if (p && typeof p === "object") out = p;
        }
      } catch (e) {}
    }
    if (isWebActive() && st.parts && st.parts.ta) {
      var active = getActiveWebFile(out);
      out[active] = st.parts.ta.value;
    }
    return out;
  }

  function getActiveHostFilename() {
    var ta = st.parts ? st.parts.ta : document.getElementById("codeInput");
    var badge = document.getElementById("langBadge");
    var code = ta ? ta.value : "";
    var activeTab = document.querySelector("#tabBar .active, #tabBar .tab-btn.active, #tabBar [aria-selected='true']");
    if (activeTab) {
      var tabTxt = (activeTab.textContent || "").replace(/[×✕]/g, "").trim();
      if (/\.[a-z0-9]{1,8}$/i.test(tabTxt)) return sanitizeFilename(tabTxt, "main.txt");
    }
    if (st.customCodeName) return sanitizeFilename(st.customCodeName, "snippet.txt");
    var ext = detectCodeExt(badge ? badge.textContent : "", code);
    return "blackstroke-" + (ext === "txt" ? "snippet" : "main") + "." + ext;
  }

  /* =========================================================
     1. TOAST, CLIPBOARD, DOWNLOAD & COMPRESSION
     ========================================================= */
  function ensureToast() {
    var t = document.getElementById("bs-se-toast");
    if (t) return t;
    t = document.createElement("div");
    t.id = "bs-se-toast";
    t.innerHTML = "<div class='bs-se-tmsg'><strong></strong><span></span></div>";
    document.body.appendChild(t);
    return t;
  }

  function notify(title, msg, kind, undoFn) {
    if (!undoFn && window.BS5 && typeof window.BS5.toast === "function") {
      try {
        window.BS5.toast(title, msg, kind === "warn" ? "warn" : "", 3000);
        return;
      } catch (e) {}
    }
    var t = ensureToast();
    var oldBtn = t.querySelector(".bs-se-undo");
    if (oldBtn) oldBtn.remove();
    t.classList.toggle("bs-se-warn", kind === "warn");
    t.querySelector("strong").textContent = title || "BLACKSTROKE";
    t.querySelector("span").textContent = msg || "";
    if (typeof undoFn === "function") {
      var ub = document.createElement("button");
      ub.type = "button";
      ub.className = "bs-se-pill bs-se-undo";
      ub.textContent = "Undo";
      ub.addEventListener("click", function () {
        t.classList.remove("bs-se-show");
        undoFn();
      });
      t.appendChild(ub);
    }
    t.classList.add("bs-se-show");
    clearTimeout(st.toastTimer);
    st.toastTimer = setTimeout(function () {
      t.classList.remove("bs-se-show");
    }, undoFn ? 6500 : 3400);
  }

  function copyText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () {
        return legacyCopy(text);
      });
    }
    return Promise.resolve(legacyCopy(text));
  }

  function legacyCopy(text) {
    try {
      var tmp = document.createElement("textarea");
      tmp.value = text;
      tmp.setAttribute("readonly", "readonly");
      tmp.style.position = "fixed";
      tmp.style.left = "-9999px";
      tmp.style.top = "0";
      document.body.appendChild(tmp);
      tmp.select();
      var ok = document.execCommand("copy");
      document.body.removeChild(tmp);
      return !!ok;
    } catch (e) {
      return false;
    }
  }

  function downloadText(filename, content, mime) {
    var blob = new Blob([content], { type: (mime || "text/plain") + ";charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  function bytesToB64Url(bytes) {
    var bin = "";
    var chunk = 8192;
    for (var i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function b64UrlToBytes(str) {
    var b64 = String(str || "").replace(/-/g, "+").replace(/_/g, "/");
    while (b64.length % 4) b64 += "=";
    var bin = atob(b64);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  async function compressStr(text) {
    var raw = new TextEncoder().encode(text);
    if (typeof CompressionStream === "function" && typeof Blob.prototype.stream === "function") {
      try {
        var cs = new Blob([raw]).stream().pipeThrough(new CompressionStream("deflate-raw"));
        var buf = await new Response(cs).arrayBuffer();
        return "z." + bytesToB64Url(new Uint8Array(buf));
      } catch (e) {}
    }
    return "u." + bytesToB64Url(raw);
  }

  async function decompressStr(token) {
    var prefix = token.slice(0, 2);
    var body = token.slice(2);
    if (prefix === "z." && typeof DecompressionStream === "function" && typeof Blob.prototype.stream === "function") {
      var zBytes = b64UrlToBytes(body);
      var ds = new Blob([zBytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
      var buf = await new Response(ds).arrayBuffer();
      return new TextDecoder().decode(buf);
    }
    if (prefix === "u.") {
      return new TextDecoder().decode(b64UrlToBytes(body));
    }
    throw new Error("Unsupported share encoding");
  }

  /* =========================================================
     2. STANDALONE HTML BUNDLER + POP-OUT
     ========================================================= */
  function bundleHtml(filesMap, preferredHtml) {
    var htmlKey = "index.html";
    if (preferredHtml && (getExt(preferredHtml) === "html" || getExt(preferredHtml) === "htm") && typeof filesMap[preferredHtml] === "string") {
      htmlKey = preferredHtml;
    } else if (typeof filesMap["index.html"] !== "string") {
      var keys = Object.keys(filesMap);
      for (var i = 0; i < keys.length; i++) {
        if (getExt(keys[i]) === "html" || getExt(keys[i]) === "htm") { htmlKey = keys[i]; break; }
      }
    }
    var html = filesMap[htmlKey] || "<!DOCTYPE html><html><head><meta charset='UTF-8'></head><body></body></html>";

    var normMap = {};
    var names = Object.keys(filesMap);
    for (var n = 0; n < names.length; n++) normMap[normPath(names[n])] = names[n];

    html = html.replace(/<link\b[^>]*href=["']([^"']+)["'][^>]*>/gi, function (match, href) {
      if (!/stylesheet/i.test(match) && getExt(href) !== "css") return match;
      var k = normMap[normPath(href)];
      if (!k) return match;
      return "<style>\n" + String(filesMap[k] || "") + "\n" + STYLE_CLOSE;
    });

    var scRe = new RegExp("<script\\b[^>]*src=[\"']([^\"']+)[\"'][^>]*>\\s*" + SCRIPT_CLOSE, "gi");
    html = html.replace(scRe, function (match, src) {
      var k = normMap[normPath(src)];
      if (!k) return match;
      var safeJs = String(filesMap[k] || "").replace(new RegExp("<" + "\\/script", "gi"), "<\\/script");
      return "<script>\n" + safeJs + "\n" + SCRIPT_CLOSE;
    });
    return html;
  }

  function popOutPreview() {
    var files = getCurrentWebFiles();
    var active = getActiveWebFile(files);
    var bundled = bundleHtml(files, active);
    var titleMatch = bundled.match(/<title[^>]*>([^<]*)<\/title>/i);
    var docTitle = titleMatch ? titleMatch[1].trim() : "BlackStroke Web Preview";

    var shell =
      "<!DOCTYPE html><html lang=\"en\"><head><meta charset=\"UTF-8\">" +
      "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1.0\">" +
      "<title>" + escHtml(docTitle) + "</title>" +
      "<style>html,body{margin:0;height:100%;background:#080508;overflow:hidden}" +
      "iframe{display:block;width:100%;height:100%;border:0;background:#fff}</style>" +
      "</head><body>" +
      "<iframe sandbox=\"allow-scripts allow-forms\" title=\"" + escAttr(docTitle) + "\" srcdoc=\"" + escAttr(bundled) + "\"></iframe>" +
      "</body></html>";

    var blob = new Blob([shell], { type: "text/html;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var win = window.open(url, "_blank", "noopener,noreferrer");
    if (!win) {
      URL.revokeObjectURL(url);
      notify("POP-UP BLOCKED", "Allow pop-ups or use Export / Expand instead.", "warn");
      return;
    }
    notify("POPPED OUT", "Live preview opened in a sandboxed tab.");
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  }

  /* =========================================================
     3. SHARE & EXPORT ACTIONS
     ========================================================= */
  function flashShareCopied() {
    if (!st.ui || !st.ui.shareBtn) return;
    var btn = st.ui.shareBtn;
    var lbl = btn.querySelector("span");
    btn.classList.add("bs-se-copied");
    if (lbl) lbl.textContent = "Copied!";
    clearTimeout(st.shareFlashTimer);
    st.shareFlashTimer = setTimeout(function () {
      btn.classList.remove("bs-se-copied");
      if (lbl) lbl.textContent = "Share";
    }, 1600);
  }

  async function handleShare() {
    var payload;
    if (isWebActive()) {
      var files = getCurrentWebFiles();
      payload = { v: 1, mode: "web", activeFile: getActiveWebFile(files), files: files };
    } else {
      var ta = st.parts ? st.parts.ta : document.getElementById("codeInput");
      if (!ta || !ta.value.trim()) {
        notify("NOTHING TO SHARE", "Write or load some code first.", "warn");
        return;
      }
      payload = { v: 1, mode: "code", filename: getActiveHostFilename(), code: ta.value };
    }

    try {
      var json = JSON.stringify(payload);
      if (json.length > MAX_SHARE_CHARS) {
        notify("TOO LARGE", "Use Export to share projects over 200 KB.", "warn");
        return;
      }
      var token = await compressStr(json);
      var base = location.href.split("#")[0];
      var url = base + "#bs=" + token;
      st.lastLoadedHash = token;
      try { history.replaceState(null, "", "#bs=" + token); } catch (e) {}
      var ok = await copyText(url);
      var kb = (url.length / 1024).toFixed(1);
      if (url.length > 32000) {
        notify("LINK TOO LONG", "Copied (" + kb + " KB) — very long URLs may truncate in chat.", "warn");
      } else if (ok) {
        flashShareCopied();
        var note = location.protocol === "file:" ? "Copied local link (" + kb + " KB). Works live on GitHub Pages!" : "Share link copied (" + kb + " KB).";
        notify(payload.mode === "web" ? "WEB LINK COPIED" : "LINK COPIED", note);
      } else {
        notify("URL READY", "Share link placed in address bar (" + kb + " KB).", "warn");
      }
    } catch (e) {
      notify("SHARE FAILED", "Could not encode link.", "warn");
    }
  }

  function handleExport() {
    if (isWebActive()) {
      var files = getCurrentWebFiles();
      var bundled = bundleHtml(files, getActiveWebFile(files));
      downloadText("blackstroke-web-bundle.html", bundled, "text/html");
      notify("EXPORTED", "Saved standalone blackstroke-web-bundle.html");
      return;
    }
    var ta = st.parts ? st.parts.ta : document.getElementById("codeInput");
    if (!ta || !ta.value.trim()) {
      notify("NOTHING TO EXPORT", "Editor is empty.", "warn");
      return;
    }
    var fname = getActiveHostFilename();
    downloadText(fname, ta.value, "text/plain");
    notify("EXPORTED", "Saved " + fname);
  }

  /* =========================================================
     4. IMPORT (FILE PICKER + DRAG-AND-DROP)
     ========================================================= */
  function readFileSafe(file) {
    return new Promise(function (resolve, reject) {
      if (!file) return reject(new Error("Missing file"));
      if (file.size > MAX_IMPORT_BYTES) return reject(new Error(file.name + " exceeds 512 KB"));
      var r = new FileReader();
      r.onload = function () {
        var txt = String(r.result || "");
        if (txt.slice(0, 512).indexOf("\u0000") >= 0) {
          return reject(new Error(file.name + " looks like a binary file"));
        }
        resolve({ name: sanitizeFilename(file.name, "imported.txt"), ext: getExt(file.name), text: txt });
      };
      r.onerror = function () { reject(new Error("Could not read " + file.name)); };
      r.readAsText(file);
    });
  }

  function loadWebFiles(newFiles, switchToName) {
    var ws = window.__bsWebSandbox;
    try { localStorage.setItem(WEB_STORAGE_KEY, JSON.stringify(newFiles)); } catch (e) {}
    if (ws && ws.files && typeof ws.files === "object") {
      var oldKeys = Object.keys(ws.files);
      for (var i = 0; i < oldKeys.length; i++) delete ws.files[oldKeys[i]];
      var newKeys = Object.keys(newFiles);
      for (var j = 0; j < newKeys.length; j++) ws.files[newKeys[j]] = newFiles[newKeys[j]];
      ws.open();
      if (switchToName) {
        setTimeout(function () {
          var tabs = document.querySelectorAll("#bs-ws-tabs-bar .bs-ws-tab");
          for (var t = 0; t < tabs.length; t++) {
            if ((tabs[t].textContent || "").trim() === switchToName && !tabs[t].classList.contains("bs-ws-on")) {
              tabs[t].click();
              break;
            }
          }
          if (ws.run) ws.run();
        }, 70);
      }
    }
  }

  async function importFileList(fileList) {
    if (!fileList || !fileList.length) return;
    var arr = Array.prototype.slice.call(fileList, 0, MAX_SHARE_FILES);
    var loaded = [];
    for (var i = 0; i < arr.length; i++) {
      try { loaded.push(await readFileSafe(arr[i])); }
      catch (e) { notify("IMPORT SKIPPED", e.message, "warn"); }
    }
    if (!loaded.length) return;

    var webCount = 0;
    for (var w = 0; w < loaded.length; w++) {
      if (loaded[w].ext === "html" || loaded[w].ext === "htm" || loaded[w].ext === "css" || loaded[w].ext === "js") webCount++;
    }

    if (isWebActive() || (loaded.length > 1 && webCount === loaded.length)) {
      var merged = getCurrentWebFiles();
      var focus = "";
      for (var k = 0; k < loaded.length; k++) {
        var f = loaded[k];
        var target = f.name;
        if (!merged[target]) {
          if (f.ext === "html" || f.ext === "htm") target = "index.html";
          else if (f.ext === "css") target = "style.css";
          else if (f.ext === "js") target = "script.js";
        }
        merged[target] = f.text;
        if (!focus || target === "index.html") focus = target;
      }
      loadWebFiles(merged, focus);
      notify("IMPORTED WEB", "Loaded " + loaded.length + " file(s) into Web Sandbox.");
      return;
    }

    var first = loaded[0];
    var ta = st.parts ? st.parts.ta : document.getElementById("codeInput");
    if (!ta) return;
    if (isWebActive() && window.__bsWebSandbox) window.__bsWebSandbox.close();
    st.customCodeName = first.name;
    ta.value = first.text;
    try { ta.dispatchEvent(new Event("input", { bubbles: true })); } catch (e) {}
    notify("FILE LOADED", "Opened " + first.name);
  }

  function wireDropZone() {
    var edWrap = document.querySelector(".editor-wrap");
    if (!edWrap || edWrap.getAttribute("data-bs-se-drop") === "1") return;
    edWrap.setAttribute("data-bs-se-drop", "1");
    var hint = document.createElement("div");
    hint.id = "bs-se-drop-hint";
    hint.textContent = "DROP FILE TO LOAD";
    edWrap.appendChild(hint);

    var dragDepth = 0;
    function hasFiles(ev) {
      return ev && ev.dataTransfer && ev.dataTransfer.types &&
        Array.prototype.indexOf.call(ev.dataTransfer.types, "Files") >= 0;
    }

    edWrap.addEventListener("dragenter", function (ev) {
      if (!hasFiles(ev)) return;
      ev.preventDefault();
      dragDepth++;
      edWrap.classList.add("bs-se-drop-on");
    });
    edWrap.addEventListener("dragover", function (ev) {
      if (!hasFiles(ev)) return;
      ev.preventDefault();
      ev.dataTransfer.dropEffect = "copy";
    });
    edWrap.addEventListener("dragleave", function (ev) {
      if (!hasFiles(ev)) return;
      dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0) edWrap.classList.remove("bs-se-drop-on");
    });
    edWrap.addEventListener("drop", function (ev) {
      if (!hasFiles(ev)) return;
      ev.preventDefault();
      ev.stopPropagation();
      dragDepth = 0;
      edWrap.classList.remove("bs-se-drop-on");
      importFileList(ev.dataTransfer.files);
    });
  }

  /* =========================================================
     5. INCOMING #bs= HASH LOADER
     ========================================================= */
  async function checkIncomingHash(attempt) {
    var m = (location.hash || "").match(/#bs=([^&]+)/);
    if (!m) return;
    var token = m[1];
    if (token === st.lastLoadedHash) return;

    var ws = window.__bsWebSandbox;
    var ta = document.getElementById("codeInput");
    if (!ta || !ws) {
      if ((attempt || 0) < 20) setTimeout(function () { checkIncomingHash((attempt || 0) + 1); }, 180);
      return;
    }

    try {
      var json = await decompressStr(token);
      var data = JSON.parse(json);
      if (!data || data.v !== 1) throw new Error("Invalid share payload");
      st.lastLoadedHash = token;

      if (data.mode === "web" && data.files && typeof data.files === "object") {
        var cleanFiles = {};
        var keys = Object.keys(data.files).slice(0, MAX_SHARE_FILES);
        var total = 0;
        for (var i = 0; i < keys.length; i++) {
          var k = sanitizeFilename(keys[i], "");
          if (!k || typeof data.files[keys[i]] !== "string") continue;
          total += data.files[keys[i]].length;
          if (total > MAX_SHARE_CHARS) break;
          cleanFiles[k] = data.files[keys[i]];
        }
        if (!Object.keys(cleanFiles).length) throw new Error("Empty web bundle");

        var prevRaw = null;
        try { prevRaw = localStorage.getItem(WEB_STORAGE_KEY); } catch (e) {}
        var focus = (data.activeFile && cleanFiles[data.activeFile] !== undefined) ? data.activeFile : Object.keys(cleanFiles)[0];
        loadWebFiles(cleanFiles, focus);
        notify("SHARED WEB LOADED", "Loaded " + Object.keys(cleanFiles).length + " linked files.", "", prevRaw ? function () {
          try {
            var restored = JSON.parse(prevRaw);
            loadWebFiles(restored, Object.keys(restored)[0]);
          } catch (e) {}
        } : null);
        return;
      }

      if (data.mode === "code" && typeof data.code === "string") {
        if (isWebActive()) ws.close();
        var prevCode = ta.value;
        var prevName = st.customCodeName;
        st.customCodeName = sanitizeFilename(data.filename, "");
        ta.value = data.code;
        try { ta.dispatchEvent(new Event("input", { bubbles: true })); } catch (e) {}
        notify("SHARED CODE LOADED", st.customCodeName ? ("Loaded " + st.customCodeName) : "Loaded shared snippet.", "", prevCode ? function () {
          st.customCodeName = prevName;
          ta.value = prevCode;
          try { ta.dispatchEvent(new Event("input", { bubbles: true })); } catch (e) {}
        } : null);
      }
    } catch (e) {
      st.lastLoadedHash = token;
      notify("INVALID LINK", "Could not decode shared link.", "warn");
    }
  }

  /* =========================================================
     6. FULLSCREEN, MOBILE/DESKTOP & HEADER SYNC
     ========================================================= */
  function hasFixedTrap(el) {
    var cur = el.parentElement;
    while (cur && cur !== document.body && cur !== document.documentElement) {
      var cs = window.getComputedStyle(cur);
      if ((cs.transform && cs.transform !== "none") ||
          (cs.filter && cs.filter !== "none") ||
          (cs.backdropFilter && cs.backdropFilter !== "none") ||
          (cs.perspective && cs.perspective !== "none") ||
          (cs.contain && /layout|paint|strict|content/.test(cs.contain))) {
        return true;
      }
      cur = cur.parentElement;
    }
    return false;
  }

  function setMobileView(on) {
    st.mobileView = !!on;
    if (!st.ui) return;
    st.ui.stage.classList.toggle("bs-se-mob", st.mobileView);
    st.ui.mobBtn.classList.toggle("bs-se-on", st.mobileView);
    st.ui.deskBtn.classList.toggle("bs-se-on", !st.mobileView);
    st.ui.dim.textContent = st.mobileView ? "360px" : "100%";
  }

  function setFullscreen(on) {
    if (!st.ui || !st.ui.previewWrap) return;
    var wrap = st.ui.previewWrap;
    on = !!on;
    if (on === st.fullscreen) return;
    st.fullscreen = on;

    if (on) {
      if (hasFixedTrap(wrap) && !st.portaled) {
        st.portalAnchor = document.createComment("bs-se-preview-slot");
        wrap.parentNode.insertBefore(st.portalAnchor, wrap);
        document.body.appendChild(wrap);
        st.portaled = true;
        if (window.__bsWebSandbox && window.__bsWebSandbox.run) {
          setTimeout(function () { window.__bsWebSandbox.run(); }, 20);
        }
      }
      wrap.classList.add("bs-se-full");
      st.ui.fullBtn.innerHTML = ICON.shrink + "<span>Close</span>";
      st.ui.fullBtn.classList.add("bs-se-on");
    } else {
      wrap.classList.remove("bs-se-full");
      st.ui.fullBtn.innerHTML = ICON.expand + "<span>Expand</span>";
      st.ui.fullBtn.classList.remove("bs-se-on");
      if (st.portaled && st.portalAnchor && st.portalAnchor.parentNode) {
        st.portalAnchor.parentNode.insertBefore(wrap, st.portalAnchor);
        st.portalAnchor.parentNode.removeChild(st.portalAnchor);
        st.portalAnchor = null;
        st.portaled = false;
        if (window.__bsWebSandbox && window.__bsWebSandbox.run) {
          setTimeout(function () { window.__bsWebSandbox.run(); }, 20);
        }
      }
    }
  }

  function findCardByTitle(titleUpper) {
    var list = document.querySelectorAll(".card-title, h1, h2, h3, h4, span, div");
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (!el || el.children.length > 1) continue;
      if ((el.textContent || "").replace(/\s+/g, " ").trim().toUpperCase() !== titleUpper) continue;
      var card = el.closest ? el.closest(".card, section, article") : null;
      if (card && card !== document.body) return { titleEl: el, card: card };
    }
    return null;
  }

  function directHeaderChild(card, titleEl) {
    var cur = titleEl;
    while (cur && cur.parentElement && cur.parentElement !== card) cur = cur.parentElement;
    return (cur && cur.parentElement === card) ? cur : titleEl.parentElement;
  }

  function findDiagPctEl() {
    var info = findCardByTitle("STATIC DIAGNOSTICS");
    if (!info) return null;
    var hdr = info.titleEl.parentElement;
    if (!hdr) return null;
    var nodes = hdr.querySelectorAll("span, div, strong, b");
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.children.length === 0 && /^\d+\s*%$/.test((el.textContent || "").trim())) return el;
    }
    return null;
  }

  function syncModeAndDiag() {
    var active = isWebActive();
    var pctEl = findDiagPctEl();

    if (st.ui && st.ui.conHeader && active !== st.wasWebActive) {
      st.wasWebActive = active;
      st.ui.conHeader.classList.toggle("bs-se-web-on", active);

      // Place Copy cleanly beside Share in Web Mode, and beside + stdin in Code Mode
      if (st.ui.copyBtn && st.ui.hostGrp && st.ui.rightSlot) {
        if (active) {
          st.ui.rightSlot.insertBefore(st.ui.copyBtn, st.ui.rightSlot.firstChild);
        } else {
          st.ui.hostGrp.insertBefore(st.ui.copyBtn, st.ui.hostGrp.firstChild);
        }
      }

      if (active) {
        if (pctEl) {
          st.savedHostPctText = pctEl.textContent;
          st.savedHostPctColor = pctEl.style.color || "";
        }
      } else {
        if (st.fullscreen) setFullscreen(false);
        if (pctEl) {
          if (st.savedHostPctText !== null) pctEl.textContent = st.savedHostPctText;
          pctEl.style.color = st.savedHostPctColor;
        }
        st.savedHostPctText = null;
      }
    }

    if (active && pctEl) {
      var fill = document.querySelector("#bs-ws-diag-panel .bs-ws-dfill");
      if (fill && fill.style.width) {
        var num = Math.round(parseFloat(fill.style.width) || 0);
        var txt = num + "%";
        if (pctEl.textContent !== txt) pctEl.textContent = txt;
        pctEl.style.color = num >= 80 ? "#22c55e" : (num >= 50 ? "#fbbf24" : "#ff5f7e");
      }
    }
  }

  /* =========================================================
     7. MOUNT CLEAN 2-ROW CONSOLE HEADER & UI
     ========================================================= */
  function buildCleanConsoleHeader(conInfo, seBar) {
    var conCard = conInfo.card;
    var conHeader = directHeaderChild(conCard, conInfo.titleEl);
    if (!conHeader) return null;

    // Locate live nodes inside console card WITHOUT cloning (preserves all listeners!)
    var engineBadge = null;
    var leaves = conHeader.querySelectorAll("span, div");
    for (var i = 0; i < leaves.length; i++) {
      var el = leaves[i];
      if (el.children.length === 0 && /ENGINE/i.test((el.textContent || "").trim())) {
        engineBadge = el;
        break;
      }
    }

    var copyBtn = null;
    var stdinBtn = null;
    var btns = conCard.querySelectorAll("button");
    for (var b = 0; b < btns.length; b++) {
      var bt = (btns[b].textContent || "").replace(/\s+/g, " ").trim();
      if (btns[b].closest("#bs-ws-output-panel, #bs-ws-ctrl-group, #bs-se-bar")) continue;
      if (/^(Copy|Copied!?)$/i.test(bt) && !copyBtn) copyBtn = btns[b];
      if (/^([+\-\u2212]\s*)?stdin$/i.test(bt) && !stdinBtn) stdinBtn = btns[b];
    }

    var ctrlGroup = document.getElementById("bs-ws-ctrl-group");

    // Re-group Preview|Console into segmented toggle and Auto|Run beside it
    if (ctrlGroup) {
      var cgBtns = Array.prototype.slice.call(ctrlGroup.querySelectorAll("button"));
      var seg = document.createElement("div");
      seg.className = "bs-se-seg";
      var runGrp = document.createElement("div");
      runGrp.className = "bs-se-run-grp";
      for (var c = 0; c < cgBtns.length; c++) {
        var txt = (cgBtns[c].textContent || "").trim();
        if (/^(Preview|Console)/i.test(txt)) seg.appendChild(cgBtns[c]);
        else runGrp.appendChild(cgBtns[c]);
      }
      ctrlGroup.innerHTML = "";
      if (seg.children.length) ctrlGroup.appendChild(seg);
      if (runGrp.children.length) ctrlGroup.appendChild(runGrp);
    }

    // Build Row 1 (Title + single-line Engine Pill)
    var topRow = document.createElement("div");
    topRow.id = "bs-con-top";
    topRow.appendChild(conInfo.titleEl);
    if (engineBadge) {
      engineBadge.classList.add("bs-con-engine-badge");
      topRow.appendChild(engineBadge);
    }

    // Build Row 2 (Clean single-line action toolbar, INSIDE conHeader so Web Mode never hides it)
    var toolbar = document.createElement("div");
    toolbar.id = "bs-con-toolbar";

    var left = document.createElement("div");
    left.id = "bs-con-left";
    if (ctrlGroup) left.appendChild(ctrlGroup);

    var hostGrp = document.createElement("div");
    hostGrp.id = "bs-con-host-grp";
    if (copyBtn) {
      copyBtn.classList.add("bs-con-native-btn", "bs-con-copy-btn");
      copyBtn.title = "Copy output";
      hostGrp.appendChild(copyBtn);
    }
    if (stdinBtn) {
      stdinBtn.classList.add("bs-con-native-btn", "bs-con-stdin-btn");
      stdinBtn.title = "Toggle stdin input";
      hostGrp.appendChild(stdinBtn);
    }
    left.appendChild(hostGrp);

    var right = document.createElement("div");
    right.id = "bs-con-right";
    var divider = document.createElement("span");
    divider.className = "bs-se-div";
    right.appendChild(divider);
    right.appendChild(seBar);

    toolbar.appendChild(left);
    toolbar.appendChild(right);

    // Hide any old emptied wrapper containers inside conHeader
    var oldKids = Array.prototype.slice.call(conHeader.children);
    for (var k = 0; k < oldKids.length; k++) {
      var ok = oldKids[k];
      if (!ok.textContent.trim() && ok.querySelectorAll("button,input,select,svg").length === 0) {
        ok.style.display = "none";
      }
    }

    conHeader.classList.add("bs-con-hdr-clean");
    conHeader.insertBefore(toolbar, conHeader.firstChild);
    conHeader.insertBefore(topRow, toolbar);

    return { conHeader: conHeader, hostGrp: hostGrp, rightSlot: right, copyBtn: copyBtn };
  }

  function mount(attempt) {
    if (st.inited) return;
    var ta = document.getElementById("codeInput");
    var conInfo = findCardByTitle("LIVE OUTPUT CONSOLE");
    var previewWrap = document.getElementById("bs-ws-preview-wrap");
    var iframe = document.getElementById("bs-ws-iframe");
    if (!ta || !conInfo || !previewWrap || !iframe || !window.__bsWebSandbox) {
      if ((attempt || 0) < 20) setTimeout(function () { mount((attempt || 0) + 1); }, 200);
      return;
    }

    // Build Share / Export / Import bar with crisp inline SVG icons
    var seBar = document.createElement("span");
    seBar.id = "bs-se-bar";

    var shareBtn = document.createElement("button");
    shareBtn.type = "button";
    shareBtn.className = "bs-se-pill bs-se-share-btn";
    shareBtn.title = "Copy compressed share link (works for single files & + Web)";
    shareBtn.setAttribute("aria-label", "Copy share link");
    shareBtn.innerHTML = ICON.share + "<span>Share</span>";
    shareBtn.addEventListener("click", handleShare);

    var exportBtn = document.createElement("button");
    exportBtn.type = "button";
    exportBtn.className = "bs-se-pill bs-se-ico-btn";
    exportBtn.title = "Export bundled HTML (Web Mode) or source file";
    exportBtn.setAttribute("aria-label", "Export");
    exportBtn.innerHTML = ICON.export + "<span class=\"bs-se-lbl\">Export</span>";
    exportBtn.addEventListener("click", handleExport);

    var fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.id = "bs-se-file-input";
    fileInput.multiple = true;
    fileInput.accept = ".c,.cpp,.cc,.h,.hpp,.py,.java,.js,.ts,.sql,.sh,.bash,.html,.htm,.css,.txt,.md,.json";
    fileInput.addEventListener("change", function () {
      importFileList(fileInput.files);
      fileInput.value = "";
    });

    var importBtn = document.createElement("button");
    importBtn.type = "button";
    importBtn.className = "bs-se-pill bs-se-ico-btn";
    importBtn.title = "Import local file(s) — or drag & drop onto editor";
    importBtn.setAttribute("aria-label", "Import");
    importBtn.innerHTML = ICON.import + "<span class=\"bs-se-lbl\">Import</span>";
    importBtn.addEventListener("click", function () { fileInput.click(); });

    seBar.appendChild(shareBtn);
    seBar.appendChild(exportBtn);
    seBar.appendChild(importBtn);
    seBar.appendChild(fileInput);

    // Organize the LIVE OUTPUT CONSOLE header cleanly
    var hdrParts = buildCleanConsoleHeader(conInfo, seBar);

    // Build refined Web Preview bar (segmented Desktop|Mobile + Pop Out + Expand)
    var prevBar = document.createElement("div");
    prevBar.id = "bs-se-prevbar";

    var leftGrp = document.createElement("div");
    leftGrp.className = "bs-se-grp";

    var prevSeg = document.createElement("div");
    prevSeg.className = "bs-se-seg";

    var deskBtn = document.createElement("button");
    deskBtn.type = "button";
    deskBtn.className = "bs-se-on";
    deskBtn.textContent = "Desktop";
    deskBtn.addEventListener("click", function () { setMobileView(false); });

    var mobBtn = document.createElement("button");
    mobBtn.type = "button";
    mobBtn.textContent = "Mobile";
    mobBtn.addEventListener("click", function () { setMobileView(true); });

    prevSeg.appendChild(deskBtn);
    prevSeg.appendChild(mobBtn);

    var dim = document.createElement("span");
    dim.className = "bs-se-dim";
    dim.textContent = "100%";

    leftGrp.appendChild(prevSeg);
    leftGrp.appendChild(dim);

    var rightGrp = document.createElement("div");
    rightGrp.className = "bs-se-grp";

    var popBtn = document.createElement("button");
    popBtn.type = "button";
    popBtn.className = "bs-se-pill";
    popBtn.title = "Open live preview in a standalone sandboxed tab";
    popBtn.innerHTML = ICON.popout + "<span>Pop Out</span>";
    popBtn.addEventListener("click", popOutPreview);

    var fullBtn = document.createElement("button");
    fullBtn.type = "button";
    fullBtn.className = "bs-se-pill";
    fullBtn.title = "Toggle fullscreen preview (Esc to close)";
    fullBtn.innerHTML = ICON.expand + "<span>Expand</span>";
    fullBtn.addEventListener("click", function () { setFullscreen(!st.fullscreen); });

    rightGrp.appendChild(popBtn);
    rightGrp.appendChild(fullBtn);
    prevBar.appendChild(leftGrp);
    prevBar.appendChild(rightGrp);

    var stage = document.createElement("div");
    stage.id = "bs-se-frame-stage";
    previewWrap.insertBefore(prevBar, iframe);
    previewWrap.appendChild(stage);
    stage.appendChild(iframe);

    wireDropZone();

    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && st.fullscreen) setFullscreen(false);
    });
    window.addEventListener("hashchange", function () { checkIncomingHash(0); });

    st.parts = { ta: ta };
    st.ui = {
      conHeader: hdrParts ? hdrParts.conHeader : null,
      hostGrp: hdrParts ? hdrParts.hostGrp : null,
      rightSlot: hdrParts ? hdrParts.rightSlot : null,
      copyBtn: hdrParts ? hdrParts.copyBtn : null,
      shareBtn: shareBtn,
      previewWrap: previewWrap,
      stage: stage,
      deskBtn: deskBtn,
      mobBtn: mobBtn,
      dim: dim,
      fullBtn: fullBtn
    };
    st.inited = true;

    var diagPanel = document.getElementById("bs-ws-diag-panel");
    if (diagPanel && window.MutationObserver) {
      new MutationObserver(syncModeAndDiag).observe(diagPanel, { childList: true, subtree: true });
    }
    setInterval(syncModeAndDiag, 300);
    syncModeAndDiag();

    checkIncomingHash(0);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { setTimeout(function () { mount(0); }, 120); });
  } else {
    setTimeout(function () { mount(0); }, 120);
  }
  window.addEventListener("load", function () { setTimeout(function () { mount(0); }, 260); });
})();